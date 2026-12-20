// Minimal DOM for mounting real React DOM screens in Vitest without a browser (#550).
// Elements keep their text, attributes, focus and open <dialog> state so mounted tests can inspect them.
import { act, type ReactNode } from 'react';
import { afterAll, afterEach, beforeAll } from 'vitest';

export type WebNode = Record<string, any>;

function matches(node: WebNode, selector: string): boolean {
  if (node.nodeType !== 1) return false;
  const attr = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(selector.trim());
  if (attr) {
    const name = attr[1] ?? '';
    const value = attr[2];
    const raw = node.getAttribute?.(name);
    return value === undefined ? raw !== null && raw !== undefined : raw === value;
  }
  if (selector.startsWith('.')) return String(node.className ?? node.getAttribute?.('class') ?? '').split(/\s+/).includes(selector.slice(1));
  if (selector.startsWith('#')) return node.getAttribute?.('id') === selector.slice(1);
  return node.tagName === selector.toUpperCase();
}

function descendants(node: WebNode, visit: (node: WebNode) => void): void {
  for (const child of node.childNodes ?? []) {
    visit(child);
    descendants(child, visit);
  }
}

function makeNode(nodeType: number, tagName: string, doc: WebNode): WebNode {
  const node: WebNode = {
    nodeType,
    tagName,
    nodeName: tagName,
    childNodes: [],
    style: {},
    namespaceURI: 'http://www.w3.org/1999/xhtml',
    ownerDocument: doc,
    parentNode: null,
    attributes: {},
    nodeValue: nodeType === 3 ? '' : null,
    open: false,
    get options(): WebNode[] {
      return node.childNodes.filter((child: WebNode) => child.tagName === 'OPTION');
    },
    get textContent(): string {
      if (node.nodeType === 3) return String(node.nodeValue ?? '');
      return node.childNodes.map((child: WebNode) => child.textContent).join('');
    },
    set textContent(value: string) {
      if (node.nodeType === 3) {
        node.nodeValue = String(value);
        return;
      }
      for (const child of node.childNodes) child.parentNode = null;
      node.childNodes = [];
      if (value !== '' && value != null) {
        const text = makeNode(3, '', doc);
        text.nodeValue = String(value);
        text.ownerDocument = doc;
        text.parentNode = node;
        node.childNodes.push(text);
      }
    },
    get className(): string {
      return String(node.attributes.class ?? '');
    },
    set className(value: string) {
      node.attributes.class = String(value);
    },
    appendChild(child: WebNode) {
      child.parentNode = node;
      node.childNodes.push(child);
      return child;
    },
    insertBefore(child: WebNode, before: WebNode | null) {
      child.parentNode = node;
      const at = before ? node.childNodes.indexOf(before) : -1;
      if (at >= 0) node.childNodes.splice(at, 0, child);
      else node.childNodes.push(child);
      return child;
    },
    removeChild(child: WebNode) {
      const at = node.childNodes.indexOf(child);
      if (at >= 0) node.childNodes.splice(at, 1);
      child.parentNode = null;
      return child;
    },
    addEventListener() {},
    removeEventListener() {},
    setAttribute(name: string, value: unknown) {
      node.attributes[name] = String(value);
      node[name] = value;
    },
    getAttribute(name: string) {
      return Object.prototype.hasOwnProperty.call(node.attributes, name) ? node.attributes[name] : null;
    },
    removeAttribute(name: string) {
      delete node.attributes[name];
      delete node[name];
    },
    hasAttribute(name: string) {
      return Object.prototype.hasOwnProperty.call(node.attributes, name);
    },
    querySelector(selector: string) {
      let found: WebNode | null = null;
      descendants(node, (child) => {
        if (found === null && matches(child, selector)) found = child;
      });
      return found;
    },
    querySelectorAll(selector: string) {
      const found: WebNode[] = [];
      descendants(node, (child) => {
        if (matches(child, selector)) found.push(child);
      });
      return found;
    },
    contains(other: WebNode) {
      let current = other;
      while (current) {
        if (current === node) return true;
        current = current.parentNode;
      }
      return false;
    },
    get isConnected(): boolean {
      let current: WebNode | null = node;
      while (current) {
        if (current === doc._root) return true;
        current = current.parentNode;
      }
      return false;
    },
    focus() {
      doc.activeElement = node;
      doc.focusLog.push(node);
    },
    blur() {
      if (doc.activeElement === node) doc.activeElement = null;
    },
    scrollIntoView() {},
    showModal() {
      node.open = true;
      node.attributes.open = '';
    },
    close() {
      node.open = false;
      delete node.attributes.open;
    },
  };
  return node;
}

export function webScreen(beforePass: () => void = () => undefined) {
  const globals = globalThis as Record<string, unknown>;
  const names = ['IS_REACT_ACT_ENVIRONMENT', 'document', 'window', 'requestAnimationFrame', 'cancelAnimationFrame'];
  const previous = Object.fromEntries(names.map((name) => [name, globals[name]]));
  let createRoot: (target: unknown) => { render(node: ReactNode): void; unmount(): void };
  let root: { render(node: ReactNode): void; unmount(): void } | null = null;
  let element: () => ReactNode = () => null;
  let container: WebNode | null = null;

  const focusLog: WebNode[] = [];
  const doc: WebNode = {
    nodeType: 9,
    activeElement: null,
    focusLog,
    _root: null,
    addEventListener() {},
    removeEventListener() {},
    createElement: (tag: string) => makeNode(1, tag.toUpperCase(), doc),
    createElementNS: (_ns: string, tag: string) => makeNode(1, tag.toUpperCase(), doc),
    createTextNode: (text = '') => Object.assign(makeNode(3, '', doc), { nodeValue: String(text) }),
    createComment: (text = '') => Object.assign(makeNode(8, '#comment', doc), { nodeValue: String(text) }),
    querySelector(selector: string) {
      return container ? container.querySelector(selector) : null;
    },
    querySelectorAll(selector: string) {
      return container ? container.querySelectorAll(selector) : [];
    },
  };

  const unmount = async () => {
    if (root) await act(async () => root?.unmount());
    root = null;
    container = null;
    doc._root = null;
  };

  const redraw = async () => {
    for (let pass = 0; pass < 2; pass += 1) {
      await act(async () => {
        beforePass();
        root?.render(element());
      });
    }
  };

  beforeAll(async () => {
    globals.IS_REACT_ACT_ENVIRONMENT = true;
    globals.document = doc;
    const windowEvents = new EventTarget();
    globals.window = {
      document: doc,
      HTMLIFrameElement: function FakeIframe() {},
      addEventListener: windowEvents.addEventListener.bind(windowEvents),
      removeEventListener: windowEvents.removeEventListener.bind(windowEvents),
      dispatchEvent: windowEvents.dispatchEvent.bind(windowEvents),
    };
    globals.requestAnimationFrame = (fn: () => void) => setTimeout(fn, 0);
    globals.cancelAnimationFrame = (id: ReturnType<typeof setTimeout>) => clearTimeout(id);
    const clientModule: string = 'react-dom/client';
    ({ createRoot } = await import(clientModule));
  });
  afterEach(unmount);
  afterAll(() => { Object.assign(globals, previous); });

  return {
    document: doc,
    focusLog,
    unmount,
    redraw,
    get container(): WebNode {
      if (!container) throw new Error('webScreen is not mounted');
      return container;
    },
    async mount(next: () => ReactNode) {
      await unmount();
      element = next;
      container = makeNode(1, 'DIV', doc);
      doc._root = container;
      focusLog.length = 0;
      doc.activeElement = null;
      root = createRoot(container);
      await redraw();
    },
  };
}

export function propsOf(node: WebNode): Record<string, any> | null {
  const key = Object.keys(node).find((name) => name.startsWith('__reactProps$'));
  return key ? node[key] as Record<string, any> : null;
}

export function walk(root: WebNode, visit: (node: WebNode) => void): void {
  visit(root);
  for (const child of root.childNodes ?? []) walk(child, visit);
}

export function allByTag(root: WebNode, tag: string): WebNode[] {
  const found: WebNode[] = [];
  walk(root, (node) => {
    if (node.nodeType === 1 && node.tagName === tag.toUpperCase()) found.push(node);
  });
  return found;
}

export function allButtons(root: WebNode): WebNode[] {
  return allByTag(root, 'button');
}

export function byTestId(root: WebNode, id: string): WebNode | null {
  return root.querySelector(`[data-testid="${id}"]`);
}

export function byText(root: WebNode, text: string, tag?: string): WebNode | null {
  let found: WebNode | null = null;
  walk(root, (node) => {
    if (found !== null || node.nodeType !== 1) return;
    if (tag && node.tagName !== tag.toUpperCase()) return;
    if (String(node.textContent).trim() === text) found = node;
  });
  return found;
}

export async function settle(rounds = 12): Promise<void> {
  for (let round = 0; round < rounds; round += 1) await act(async () => { await Promise.resolve(); });
}

export async function click(node: WebNode): Promise<void> {
  const props = propsOf(node);
  if (!props?.onClick) throw new Error(`Node ${String(node.tagName)} ${String(node.textContent)} has no onClick`);
  await act(async () => { await props.onClick({ currentTarget: node, preventDefault() {}, stopPropagation() {} }); });
  await settle();
}

export async function change(node: WebNode, value: string): Promise<void> {
  const props = propsOf(node);
  if (!props?.onChange) throw new Error(`Node ${String(node.tagName)} has no onChange`);
  await act(async () => { await props.onChange({ currentTarget: { ...node, value }, target: { ...node, value } }); });
  await settle();
}
