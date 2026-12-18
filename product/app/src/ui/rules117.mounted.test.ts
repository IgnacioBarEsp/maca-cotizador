import { act, createElement, type ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import { readRules117 } from '../order/rules117';
import { Rules117 } from './Rules117.web';

// ── DOM falso mínimo: React DOM monta de verdad y aquí se leen props, atributos y foco.
let focused: Record<string, any> | null = null;
function makeNode(nodeType: number, tagName = ''): Record<string, any> {
  const attrs = new Map<string, string>();
  const node: Record<string, any> = {
    nodeType, tagName, nodeValue: '', childNodes: [], style: {}, namespaceURI: 'http://www.w3.org/1999/xhtml',
    ownerDocument: null, parentNode: null, attributes: attrs,
    appendChild(child: Record<string, any>) { child.parentNode = node; node.childNodes.push(child); return child; },
    insertBefore(child: Record<string, any>, before: Record<string, any> | null) {
      child.parentNode = node;
      const at = before ? node.childNodes.indexOf(before) : -1;
      if (at >= 0) node.childNodes.splice(at, 0, child); else node.childNodes.push(child);
      return child;
    },
    removeChild(child: Record<string, any>) { const at = node.childNodes.indexOf(child); if (at >= 0) node.childNodes.splice(at, 1); child.parentNode = null; return child; },
    addEventListener() {}, removeEventListener() {},
    setAttribute(name: string, value: unknown) { attrs.set(name, String(value)); },
    removeAttribute(name: string) { attrs.delete(name); },
    getAttribute(name: string) { return attrs.has(name) ? attrs.get(name)! : null; },
    hasAttribute(name: string) { return attrs.has(name); },
    focus() { focused = node; fakeDoc.activeElement = node; },
  };
  return node;
}
const fakeDoc: Record<string, any> = {
  nodeType: 9, activeElement: null, body: null,
  addEventListener() {}, removeEventListener() {},
  createElement: (tag: string) => {
    const node = Object.assign(makeNode(1, tag.toUpperCase()), { ownerDocument: fakeDoc });
    if (tag === 'body') fakeDoc.body = node;
    return node;
  },
  createElementNS: (_ns: string, tag: string) => Object.assign(makeNode(1, tag.toUpperCase()), { ownerDocument: fakeDoc }),
  createTextNode: (text: string) => Object.assign(makeNode(3), { nodeValue: text, ownerDocument: fakeDoc }),
  createComment: () => Object.assign(makeNode(8), { ownerDocument: fakeDoc }),
};
const globals = globalThis as Record<string, unknown>;
const previous = { act: globals.IS_REACT_ACT_ENVIRONMENT, document: globals.document, window: globals.window };
let createRoot: (target: unknown) => { render(node: ReactNode): void; unmount(): void };
let root: { render(node: ReactNode): void; unmount(): void } | null = null;

beforeAll(async () => {
  globals.IS_REACT_ACT_ENVIRONMENT = true;
  globals.document = fakeDoc;
  globals.window = { document: fakeDoc, HTMLIFrameElement: function FakeIframe() {} };
  const clientModule: string = 'react-dom/client';
  ({ createRoot } = await import(clientModule));
});
afterAll(() => {
  Object.assign(globals, { IS_REACT_ACT_ENVIRONMENT: previous.act, document: previous.document, window: previous.window });
});
afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = null;
  focused = null;
  fakeDoc.activeElement = null;
});

function nodesOf(node: Record<string, any>): Record<string, any>[] {
  return [node, ...node.childNodes.flatMap((child: Record<string, any>) => nodesOf(child))];
}
function propsOf(node: Record<string, any> | undefined): Record<string, any> | null {
  if (!node) return null;
  const key = Object.keys(node).find((name) => name.startsWith('__reactProps$'));
  return key ? node[key] : null;
}
function byTestId(container: Record<string, any>, testId: string): Record<string, any> | undefined {
  return nodesOf(container).find((node) => propsOf(node)?.['data-testid'] === testId || node.getAttribute?.('data-testid') === testId);
}
function byId(container: Record<string, any>, id: string): Record<string, any> | undefined {
  return nodesOf(container).find((node) => propsOf(node)?.id === id || node.getAttribute?.('id') === id);
}
function textOf(node: Record<string, any> | undefined): string {
  if (!node) return '';
  if (node.nodeType === 3) return String(node.nodeValue ?? '');
  if (node.childNodes.length === 0 && typeof node.textContent === 'string') return node.textContent;
  return node.childNodes.map((child: Record<string, any>) => textOf(child)).join('');
}

async function mount(element: ReactNode): Promise<Record<string, any>> {
  const container = Object.assign(makeNode(1, 'DIV'), { ownerDocument: fakeDoc });
  root = createRoot(container);
  await act(async () => { root?.render(element); });
  return container;
}
async function rerender(element: ReactNode): Promise<void> {
  await act(async () => { root?.render(element); });
}

describe('Rules117 montada', () => {
  it('con conflictos deja una sola alerta, describe cada fila, nombra los botones, explica Guardar y enfoca el primer conflicto', async () => {
    const initial = readRules117({
      ...SEED_SETTINGS,
      zones: JSON.stringify([{ id: 'z1', name: 'Norte', suggestedCents: 9000 }]),
    }, 1);
    const fresh = readRules117({
      ...SEED_SETTINGS,
      zones: JSON.stringify([{ id: 'z1', name: 'Centro', suggestedCents: 9000 }]),
    }, 2);
    const onSave = vi.fn(() => undefined);
    const container = await mount(createElement(Rules117, { valores: initial, onSave }));

    const zoneInput = byTestId(container, 'rules-zone0')!;
    await act(async () => { propsOf(zoneInput)!.onChange({ target: { value: 'Sur' } }); });
    focused = null;
    await rerender(createElement(Rules117, { valores: fresh, onSave }));

    const alerts = nodesOf(container).filter((node) => propsOf(node)?.role === 'alert' || node.getAttribute?.('role') === 'alert');
    expect(alerts).toHaveLength(1);
    expect(textOf(alerts[0])).toContain('Hay 1 cambio por elegir antes de guardar.');

    const block = byTestId(container, 'rules-conflict-zones:z1')!;
    expect(propsOf(block)?.['aria-describedby']).toBe('rules-conflict-notice-zones-z1');
    const notice = byId(container, 'rules-conflict-notice-zones-z1')!;
    expect(textOf(notice)).toContain('La otra: Centro');
    expect(textOf(notice)).toContain('El tuyo: Sur');
    expect(propsOf(byTestId(container, 'rules-theirs-zones:z1'))?.['aria-label']).toBe('Conservar la otra: zona Centro');
    expect(propsOf(byTestId(container, 'rules-mine-zones:z1'))?.['aria-label']).toBe('Usar la mía: zona Sur');

    const save = byTestId(container, 'rules-save')!;
    expect(propsOf(save)?.disabled).toBe(true);
    expect(propsOf(save)?.['aria-describedby']).toBe('rules-save-cause');
    expect(textOf(byId(container, 'rules-save-cause'))).toBe('Elige primero en las filas marcadas.');

    const focusTarget = focused as Record<string, any> | null;
    expect(focusTarget).toBe(block);
    expect(focusTarget?.tagName).not.toBe('BUTTON');
  });

  it('si el resultado es noop avisa que no había cambios que guardar', async () => {
    const values = readRules117(SEED_SETTINGS, 1);
    const onSave = vi.fn(async () => ({ status: 'noop' as const }));
    const container = await mount(createElement(Rules117, { valores: values, onSave }));

    const advance = byTestId(container, 'rules-advance')!;
    await act(async () => { propsOf(advance)!.onChange({ target: { value: '60' } }); });
    const save = byTestId(container, 'rules-save')!;
    await act(async () => {
      propsOf(save)!.onClick();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(onSave).toHaveBeenCalledTimes(1);
    const status = byTestId(container, 'rules-status')!;
    expect(textOf(status)).toBe('No había cambios que guardar.');
  });
});
