// Papelera montada (#555) sobre un DOM falso, como Dates117.test.ts. Datos ficticios.
import { act, createElement, type ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { BinEntry555, BinScreenPort555, RestoreResult555 } from '../catalog/bin555';
import { Bin555 } from './Bin555.web';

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
      if (node.nodeType === 3) {
        node.nodeValue = String(value);
        return;
      }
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
  querySelector() { return null; },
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

const settle = async () => {
  for (let round = 0; round < 20; round += 1) await act(async () => { await Promise.resolve(); });
};

function walk(node: NodeT, visit: (node: NodeT) => void): void {
  visit(node);
  for (const child of node.childNodes) walk(child, visit);
}

function reactProps(node: NodeT): Record<string, any> | null {
  const key = Object.keys(node).find((name) => name.startsWith('__reactProps$'));
  return key ? node[key] as Record<string, any> : null;
}

const entry = (patch: Partial<BinEntry555>): BinEntry555 => ({
  kind: 'client', id: 'c-1', name: 'Inés Ficticia', folio: null, recipient: null, since: '2026-11-28T18:00:00Z',
  retired: false, outcome: null, returnsTo: null, advanceAgain: false, refundCents: 0, deliveryDate: null, ...patch,
});

const ORDER = entry({ kind: 'order', id: 'o-1', name: 'Ramo ficticio', folio: 'D3-0007', recipient: 'Alma Ficticia', returnsTo: 'pendiente_anticipo', outcome: 'reembolso', advanceAgain: true, refundCents: 30000, deliveryDate: '2026-12-01' });
const RETIRED = entry({ kind: 'order', id: 'o-2', name: 'Ramo retirado', folio: 'D3-0008', retired: true });
const SUPPLY = entry({ kind: 'material', id: 'm-1', name: 'Rosa ficticia' });

async function mountBin(entries: BinEntry555[], options: { admin?: boolean; restore?: (e: BinEntry555) => Promise<RestoreResult555>; reactivate?: (id: string) => Promise<void> } = {}) {
  const port: BinScreenPort555 = {
    load: vi.fn(async () => entries),
    admin: options.admin ?? true,
    restore: options.restore ?? vi.fn(async () => ({ status: 'restored' }) as const),
    reactivate: options.reactivate ?? vi.fn(async () => undefined),
  };
  container = Object.assign(makeNode(1, 'DIV'), { ownerDocument: fakeDoc });
  root = createRoot(container);
  await act(async () => { root?.render(createElement(Bin555, { port, snapshot: '1', back() {} })); });
  await settle();
  return port;
}

function byTestId(id: string): NodeT[] {
  const found: NodeT[] = [];
  walk(container, (node) => { if (node.nodeType === 1 && node.attributes['data-testid'] === id) found.push(node); });
  return found;
}

async function press(node: NodeT | undefined) {
  if (!node) throw new Error('No se encontró el botón');
  await act(async () => { reactProps(node)?.onClick?.({ preventDefault() {} }); });
  await settle();
}

async function type(node: NodeT | undefined, value: string) {
  if (!node) throw new Error('No se encontró el campo');
  await act(async () => { reactProps(node)?.onChange?.({ currentTarget: { value }, target: { value } }); });
  await settle();
}

describe('Papelera web (#555)', () => {
  it('sin nada dice que la papelera está vacía', async () => {
    await mountBin([]);
    expect(byTestId('bin-empty')[0]?.textContent).toBe('La papelera está vacía.');
  });

  it('filtra por tipo y busca por nombre o folio sin acentos, con su vacío', async () => {
    await mountBin([entry({}), ORDER, SUPPLY]);
    expect(byTestId('bin-row')).toHaveLength(3);
    await press(byTestId('bin-filter-model')[0]);
    expect(byTestId('bin-empty')[0]?.textContent).toBe('No hay ramos en la papelera.');
    await press(byTestId('bin-filter-client')[0]);
    expect(byTestId('bin-row')).toHaveLength(1);
    await press(byTestId('bin-filter-all')[0]);
    await type(byTestId('bin-search')[0], 'ines');
    expect(byTestId('bin-row').map((row) => row.textContent)).toEqual([expect.stringContaining('Inés Ficticia')]);
    await type(byTestId('bin-search')[0], 'd3-0007');
    expect(byTestId('bin-row')).toHaveLength(1);
    await type(byTestId('bin-search')[0], 'nadie');
    expect(byTestId('bin-empty')[0]?.textContent).toBe('Sin resultados para esa búsqueda.');
  });

  it('una administradora recupera y, con un duplicado activo, lo avisa sin escribir', async () => {
    const restore = vi.fn(async () => ({ status: 'duplicate', name: 'Inés Activa' }) as const);
    await mountBin([entry({})], { restore });
    await press(byTestId('bin-restore')[0]);
    expect(restore).toHaveBeenCalledTimes(1);
    expect(byTestId('bin-alert')[0]?.textContent).toBe('Ya existe «Inés Activa». La copia sigue en la papelera.');
    let alerts = 0;
    walk(container, (node) => { if (node.nodeType === 1 && node.attributes.role === 'alert') alerts += 1; });
    expect(alerts).toBe(1);
  });

  it('quien no es administradora ve la papelera sin recuperar ni reactivar', async () => {
    await mountBin([entry({}), ORDER], { admin: false });
    expect(byTestId('bin-ask-admin')[0]?.textContent).toBe('Pide a una administradora que lo recupere.');
    expect(byTestId('bin-restore')).toHaveLength(0);
    expect(byTestId('bin-reactivate')).toHaveLength(0);
  });

  it('un pedido con datos retirados no ofrece reactivar', async () => {
    await mountBin([RETIRED]);
    expect(container.textContent).toContain('Se retiraron los datos de entrega por privacidad.');
    expect(byTestId('bin-reactivate')).toHaveLength(0);
  });

  it('reactivar con reembolso dice que se cobrará el anticipo otra vez antes de escribir y luego escribe', async () => {
    const reactivate = vi.fn(async () => undefined);
    await mountBin([ORDER], { reactivate });
    await press(byTestId('bin-reactivate')[0]);
    expect(reactivate).not.toHaveBeenCalled();
    expect(container.textContent).toContain('como «Falta anticipo»');
    expect(byTestId('bin-outcome')[0]?.textContent).toBe('Al cancelar se devolvió el dinero. Reactivar anota $300.00 como devuelto y el pedido vuelve a «Falta anticipo»: se cobrará el anticipo otra vez.');
    await press(byTestId('bin-reactivate-confirm')[0]);
    expect(reactivate).toHaveBeenCalledWith('o-1');
    expect(byTestId('bin-status')[0]?.textContent).toBe('Pedido D3-0007 reactivado. Volvió a Agenda.');
  });
});

describe('Ramos por revisar (m4, vuelta 3)', () => {
  it('nombra hasta 3 ramos y cuenta el resto con «y N más»', async () => {
    const { affectedText555 } = await import('./MoveToBin555.web');
    expect(affectedText555([])).toBeNull();
    expect(affectedText555(['Luna'])).toBe('1 ramo queda por revisar: Luna.');
    expect(affectedText555(['Luna', 'Sol', 'Mar'])).toBe('3 ramos quedan por revisar: Luna, Sol y Mar.');
    expect(affectedText555(['Luna', 'Sol', 'Mar', 'Brisa', 'Nube'])).toBe('5 ramos quedan por revisar: Luna, Sol, Mar y 2 más.');
  });
});

describe('Hoja «Mover a la papelera» (#555)', () => {
  it('ofrece conservar con el nombre del tipo, el enlace rojo y la nota de v1.17', async () => {
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { MoveToBin555, BinNotice555 } = await import('./MoveToBin555.web');
    const client = renderToStaticMarkup(createElement(MoveToBin555, { kind: 'client', name: 'Inés Ficticia', keep() {}, move: async () => undefined }));
    expect(client).toContain('Conservar ficha');
    expect(client).toContain('class="link red"');
    expect(client).toContain('Se conservan pedidos, pagos y cotizaciones. Puedes recuperar este cliente en Más → Papelera.');
    expect(client).not.toContain('data-testid="bin-only-admin"');
    const supply = renderToStaticMarkup(createElement(MoveToBin555, { kind: 'material', name: 'Rosa', keep() {}, move: async () => undefined, affected: ['Luna', 'Sol', 'Mar'], admin: false }));
    expect(supply).toContain('3 ramos quedan por revisar: Luna, Sol y Mar.');
    expect(supply).toContain('Puedes deshacerlo durante 15 minutos. Después, solo una administradora puede recuperarlo.');
    expect(supply).toContain('Puedes recuperar este insumo en Más → Papelera.');
    expect(renderToStaticMarkup(createElement(MoveToBin555, { kind: 'model', name: 'Ramo', keep() {}, move: async () => undefined }))).toContain('Conservar ramo');
    expect(renderToStaticMarkup(createElement(MoveToBin555, { kind: 'material', name: 'Rosa', keep() {}, move: async () => undefined }))).toContain('Conservar insumo');
    const notice = renderToStaticMarkup(createElement(BinNotice555, { undo() {}, busy: false, error: '' }));
    expect(notice).toContain('En Más → Papelera.');
    expect(notice).toContain('Deshacer');
  });
});
