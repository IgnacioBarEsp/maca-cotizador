import { act, createElement, type ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

type Props = Record<string, any>;

vi.mock('react-native', async () => {
  const { createElement: h } = await import('react');
  const Box = ({ children }: Props) => h('div', null, children);
  return {
    Platform: { OS: 'web' },
    StyleSheet: { create: <T,>(styles: T) => styles },
    useWindowDimensions: () => ({ width: 390, fontScale: 1 }),
    Image: () => null,
    ScrollView: Box,
    View: Box,
    Text: ({ children }: Props) => h('span', null, children),
    Pressable: ({ children, onPress, testID }: Props) =>
      h('button', { type: 'button', 'data-testid': testID, onClick: onPress }, children),
  };
});
vi.mock('expo-font', () => ({ useFonts: () => [true, null] }));
vi.mock('react-native-svg', () => ({ SvgXml: () => null }));
vi.mock('./AndroidDownload', () => ({ AndroidDownload: () => null }));
vi.mock('./MoreGlyph117', () => ({ MoreGlyph117: () => null }));
vi.mock('./WelcomeBackground117', () => ({ WelcomeBackground117: () => null }));

import { More117 } from './More117';

type NodeT = Record<string, any>;

function makeNode(nodeType: number, tagName = ''): NodeT {
  const node: NodeT = {
    nodeType, tagName, childNodes: [], style: {}, namespaceURI: 'http://www.w3.org/1999/xhtml',
    ownerDocument: null, parentNode: null, attributes: {}, nodeValue: nodeType === 3 ? '' : null,
    get textContent(): string {
      if (node.nodeType === 3) return String(node.nodeValue ?? '');
      return node.childNodes.map((child: NodeT) => child.textContent).join('');
    },
    set textContent(value: string) {
      if (node.nodeType === 3) { node.nodeValue = String(value); return; }
      for (const child of node.childNodes) child.parentNode = null;
      node.childNodes = [];
      if (value !== '' && value != null) {
        const text = makeNode(3);
        text.nodeValue = String(value);
        text.ownerDocument = node.ownerDocument;
        text.parentNode = node;
        node.childNodes.push(text);
      }
    },
    appendChild(child: NodeT) { child.parentNode = node; node.childNodes.push(child); return child; },
    insertBefore(child: NodeT, before: NodeT | null) {
      child.parentNode = node;
      const at = before ? node.childNodes.indexOf(before) : -1;
      if (at >= 0) node.childNodes.splice(at, 0, child); else node.childNodes.push(child);
      return child;
    },
    removeChild(child: NodeT) {
      const at = node.childNodes.indexOf(child);
      if (at >= 0) node.childNodes.splice(at, 1);
      child.parentNode = null;
      return child;
    },
    addEventListener() {}, removeEventListener() {},
    setAttribute(name: string, value: unknown) { node.attributes[name] = String(value); node[name] = value; },
    getAttribute(name: string) { return node.attributes[name] ?? null; },
    removeAttribute(name: string) { delete node.attributes[name]; delete node[name]; },
    querySelector() { return null; },
    focus() {}, scrollIntoView() {},
  };
  return node;
}

const fakeDoc: NodeT = {
  nodeType: 9, activeElement: null, addEventListener() {}, removeEventListener() {},
  createElement: (tag: string) => Object.assign(makeNode(1, tag.toUpperCase()), { ownerDocument: fakeDoc }),
  createElementNS: (_ns: string, tag: string) => Object.assign(makeNode(1, tag.toUpperCase()), { ownerDocument: fakeDoc }),
  createTextNode: (text = '') => Object.assign(makeNode(3), { ownerDocument: fakeDoc, nodeValue: String(text) }),
  createComment: (text = '') => Object.assign(makeNode(8), { ownerDocument: fakeDoc, nodeValue: String(text) }),
};

const globals = globalThis as Record<string, unknown>;
const previous = { act: globals.IS_REACT_ACT_ENVIRONMENT, document: globals.document, window: globals.window };
let createRoot: (target: unknown) => { render(node: ReactNode): void; unmount(): void };
let root: { render(node: ReactNode): void; unmount(): void } | null = null;
let container: NodeT;

beforeAll(async () => {
  globals.IS_REACT_ACT_ENVIRONMENT = true;
  globals.document = fakeDoc;
  globals.window = { document: fakeDoc, HTMLIFrameElement: function FakeIframe() {} };
  const nodeModule = await import('node:module');
  const extensions = (nodeModule as unknown as { _extensions: Record<string, (mod: { exports: unknown }) => void> })._extensions;
  extensions['.ttf'] = (mod) => { mod.exports = 'font'; };
  const clientModule: string = 'react-dom/client';
  ({ createRoot } = await import(clientModule));
});

afterAll(() => {
  globals.IS_REACT_ACT_ENVIRONMENT = previous.act;
  globals.document = previous.document;
  globals.window = previous.window;
});

afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = null;
});

function walk(node: NodeT, visit: (node: NodeT) => void): void {
  visit(node);
  for (const child of node.childNodes) walk(child, visit);
}

function reactProps(node: NodeT): Record<string, any> | null {
  const key = Object.keys(node).find((name) => name.startsWith('__reactProps$'));
  return key ? node[key] as Record<string, any> : null;
}

function byTestId(id: string): NodeT {
  let found: NodeT | null = null;
  walk(container, (node) => {
    if (node.nodeType === 1 && (node.getAttribute('data-testid') ?? node.attributes['data-testid']) === id) found = node;
  });
  if (!found) throw new Error(`No está «${id}».`);
  return found;
}

async function mountMore(canEditCatalog: boolean) {
  const onOpen = vi.fn();
  container = Object.assign(makeNode(1, 'DIV'), { ownerDocument: fakeDoc });
  root = createRoot(container);
  await act(async () => {
    root?.render(createElement(More117, {
      access: { admin: false, canEditCatalog, hasBin: false, pending: 0, accountName: null },
      night: false,
      installed: '0.6.3',
      onOpen,
    }));
  });
  return { onOpen };
}

describe('Más: abrir Mi página', () => {
  it('muestra la fila «Mi página» y al tocarla abre manage con permiso de catálogo', async () => {
    const { onOpen } = await mountMore(true);
    const row = byTestId('more-manage');
    expect(String(row.textContent)).toContain('Mi página');
    await act(async () => { reactProps(row)?.onClick(); });
    expect(onOpen).toHaveBeenCalledWith('manage');
  });

  it('sin permiso de catálogo explica el permiso en lugar de abrir Mi página', async () => {
    const { onOpen } = await mountMore(false);
    const row = byTestId('more-manage');
    expect(String(row.textContent)).toContain('Mi página');
    await act(async () => { reactProps(row)?.onClick(); });
    expect(onOpen).toHaveBeenCalledWith('catalogPermission');
  });
});
