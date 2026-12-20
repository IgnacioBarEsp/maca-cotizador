// Papelera montada (#555) sobre un DOM falso, como Dates117.test.ts. Datos ficticios.
import { act, createElement, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  MERGED_MATERIAL_NOTICE555, binTrackerForScope555, initialBinTracker555,
  type BinEntry555, type BinPort555, type BinScreenPort555, type BinTrackerState555, type BinTrackerTransact555,
  type ReactivateResult555, type ReactivateState555,
  type ReactivateTrack555, type RestoreResult555, type RestoreState555, type RestoreTrack555,
} from '../catalog/bin555';
import { Bin555 } from './Bin555.web';
import { BIN_UNDO_LATE555, useBinMove555 } from './MoveToBin555.web';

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
    focus() { node.focusCalls = (node.focusCalls ?? 0) + 1; }, scrollIntoView() {},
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
  fakeDoc.activeElement = null;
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
  retired: false, outcome: null, returnsTo: null, advanceAgain: false, refundCents: 0, refundReceipts: [],
  revision: 3, state: null, deliveryDate: null, ...patch,
});

const ORDER = entry({ kind: 'order', id: 'o-1', name: 'Ramo ficticio', folio: 'D3-0007', recipient: 'Alma Ficticia', returnsTo: 'pendiente_anticipo', outcome: 'reembolso', advanceAgain: true, refundCents: 30000, refundReceipts: [{ id: 'p-1', amountCents: 30000 }], revision: 3, state: 'cancelado', deliveryDate: '2026-12-01' });
const RETIRED = entry({ kind: 'order', id: 'o-2', name: 'Ramo retirado', folio: 'D3-0008', retired: true });
const SUPPLY = entry({ kind: 'material', id: 'm-1', name: 'Rosa ficticia' });
const PRESENTATION = entry({
  kind: 'material', id: 'm-1:p-x10', name: 'Rosa ficticia', state: 'retirada',
  materialId: 'm-1', presentationId: 'p-x10', presentationName: 'Paquete x10',
  packagePriceCents: 22000, unitsPerPackage: 10, fingerprint: '[{"id":"p-x10"}]',
});
const PRESENTATION_B = entry({
  kind: 'material', id: 'm-1:p-grande', name: 'Rosa ficticia', state: 'retirada',
  materialId: 'm-1', presentationId: 'p-grande', presentationName: 'Grande',
  packagePriceCents: 30000, unitsPerPackage: 12, fingerprint: '[{"id":"p-grande"}]',
});

type MountOptions = {
  admin?: boolean;
  load?: () => Promise<BinEntry555[]>;
  restore?: (e: BinEntry555) => Promise<RestoreResult555>;
  restoreState?: (track: RestoreTrack555) => Promise<RestoreState555>;
  reactivate?: (entry: BinEntry555) => Promise<ReactivateResult555>;
  reactivateState?: (track: ReactivateTrack555) => Promise<ReactivateState555>;
};

function makePort(entries: BinEntry555[], options: MountOptions = {}): BinScreenPort555 {
  return {
    load: options.load ?? vi.fn(async () => entries),
    admin: options.admin ?? true,
    restore: options.restore ?? vi.fn(async () => ({ status: 'restored' }) as const),
    ...(options.restoreState ? { restoreState: options.restoreState } : {}),
    reactivate: options.reactivate ?? vi.fn(async () => ({ status: 'reactivated', returnsTo: 'pendiente_anticipo' }) as const),
    ...(options.reactivateState ? { reactivateState: options.reactivateState } : {}),
  };
}

async function mountBin(entries: BinEntry555[], options: MountOptions = {}) {
  const port = makePort(entries, options);
  container = Object.assign(makeNode(1, 'DIV'), { ownerDocument: fakeDoc });
  root = createRoot(container);
  await act(async () => { root?.render(createElement(Bin555, { port, snapshot: '1', back() {} })); });
  await settle();
  return port;
}

async function renderSnapshot(port: BinScreenPort555, snapshot: string) {
  await act(async () => { root?.render(createElement(Bin555, { port, snapshot, back() {} })); });
  await settle();
}

type TrackerControl555 = {
  transact: BinTrackerTransact555;
  state: () => BinTrackerState555;
};
type TrackerControlRef555 = { current: TrackerControl555 | null };

function useSyncTracker555(scope: string) {
  const [stored, setStored] = useState<BinTrackerState555>(() => initialBinTracker555(scope));
  const owner = useRef<{ scope: string; state: BinTrackerState555 }>({ scope, state: stored });
  if (owner.current.scope !== scope) owner.current = { scope, state: initialBinTracker555(scope) };
  useEffect(() => {
    setStored((previous) => (previous.scope === scope ? previous : initialBinTracker555(scope)));
  }, [scope]);
  const transact = useCallback((updater: (previous: BinTrackerState555) => BinTrackerState555 | null) => {
    const current = owner.current;
    if (current.scope !== scope) return null;
    const next = updater(current.state);
    if (!next || next.scope !== scope) return null;
    owner.current = { scope, state: next };
    setStored(next);
    return next;
  }, [scope]);
  const update = useCallback((updater: (previous: BinTrackerState555) => BinTrackerState555) => {
    transact(updater);
  }, [transact]);
  return { state: binTrackerForScope555(stored, scope), owner, update, transact };
}

function TrackerHost({ port, snapshot, show, scope, control }: {
  port: BinScreenPort555;
  snapshot: string;
  show: boolean;
  scope: string;
  control?: TrackerControlRef555;
}) {
  const tracker = useSyncTracker555(scope);
  if (control) control.current = { transact: tracker.transact, state: () => tracker.owner.current.state };
  if (!show) return createElement('div', { 'data-testid': 'elsewhere' });
  return createElement(Bin555, {
    port,
    snapshot,
    back() {},
    tracker: { scope, state: tracker.state, update: tracker.update, transact: tracker.transact },
  });
}

async function mountHost(port: BinScreenPort555, options: { show?: boolean; scope?: string; snapshot?: string; control?: TrackerControlRef555 } = {}) {
  container = Object.assign(makeNode(1, 'DIV'), { ownerDocument: fakeDoc });
  root = createRoot(container);
  await renderHost(port, options);
}

async function renderHost(port: BinScreenPort555, options: { show?: boolean; scope?: string; snapshot?: string; control?: TrackerControlRef555 } = {}) {
  const { show = true, scope = 'w1\u0002s1', snapshot = '1', control } = options;
  await act(async () => { root?.render(createElement(TrackerHost, { port, snapshot, show, scope, control })); });
  await settle();
}

function MoveTrackerHarness({ base, tick, scope }: { base: Omit<BinPort555, 'tracker'>; tick: number; scope: string }) {
  const tracker = useSyncTracker555(scope);
  const move = useBinMove555({
    ...base,
    tracker: { scope, state: tracker.state, update: tracker.update, transact: tracker.transact },
  });
  return createElement('div', null,
    createElement('button', { 'data-testid': 'bin-open-move', onClick: () => move.open('material', 'm-1', 'Rosa ficticia') }, 'Abrir'),
    createElement('div', { 'data-testid': 'bin-tracker-state' }, JSON.stringify(tracker.state)),
    move.sheet,
    move.notice,
  );
}

function MoveBinHarness({ base, binPort, scope }: {
  base: Omit<BinPort555, 'tracker'>;
  binPort: BinScreenPort555;
  scope: string;
}) {
  const tracker = useSyncTracker555(scope);
  const binding = { scope, state: tracker.state, update: tracker.update, transact: tracker.transact };
  const move = useBinMove555({ ...base, tracker: binding });
  return createElement('div', null,
    createElement('button', { 'data-testid': 'bin-open-move', onClick: () => move.open('material', 'm-1', 'Rosa ficticia') }, 'Abrir'),
    createElement('div', { 'data-testid': 'bin-tracker-state' }, JSON.stringify(tracker.state)),
    move.sheet,
    move.notice,
    createElement(Bin555, { port: binPort, snapshot: '1', back() {}, tracker: binding }),
  );
}

async function renderMove(base: Omit<BinPort555, 'tracker'>, options: { tick?: number; scope?: string } = {}) {
  const { tick = 0, scope = 'w1\u0002s1' } = options;
  await act(async () => { root?.render(createElement(MoveTrackerHarness, { base, tick, scope })); });
  await settle();
}

async function mountMove(base: Omit<BinPort555, 'tracker'>, options: { tick?: number; scope?: string } = {}) {
  container = Object.assign(makeNode(1, 'DIV'), { ownerDocument: fakeDoc });
  root = createRoot(container);
  await renderMove(base, options);
}

function byTestId(id: string): NodeT[] {
  const found: NodeT[] = [];
  walk(container, (node) => { if (node.nodeType === 1 && node.attributes['data-testid'] === id) found.push(node); });
  return found;
}

function isDisabled555(node: NodeT | undefined): boolean {
  if (!node) return false;
  return Boolean(node.disabled) || node.getAttribute('disabled') !== null
    || Object.prototype.hasOwnProperty.call(node.attributes, 'disabled');
}

async function press(node: NodeT | undefined) {
  if (!node) throw new Error('No se encontró el botón');
  await act(async () => { reactProps(node)?.onClick?.({ preventDefault() {}, currentTarget: node }); });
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
    expect(byTestId('bin-alert')[0]?.textContent).toBe('Ya hay otra ficha igual: Inés Activa. La copia sigue en la papelera.');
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

  it('al recuperar muestra pendiente hasta el acuse y solo entonces dice recuperado', async () => {
    let acked = false;
    const restore = vi.fn(async () => ({ status: 'pending', opId: 'op-1' }) as const);
    const restoreState = vi.fn(async (track: RestoreTrack555): Promise<RestoreState555> => (
      acked ? { status: 'restored' } : { status: 'pending', opId: track.opId }
    ));
    const port = await mountBin([SUPPLY], { restore, restoreState });
    await press(byTestId('bin-restore')[0]);
    expect(restore).toHaveBeenCalledTimes(1);
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperación pendiente: Rosa ficticia. Te avisaremos cuando quede guardada.');
    expect(byTestId('bin-status')[0]?.textContent).not.toContain('Recuperado');
    expect(restoreState).toHaveBeenCalledWith({ opId: 'op-1', kind: 'material', id: 'm-1' });
    acked = true;
    await renderSnapshot(port, '2');
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperado: Rosa ficticia.');
    expect(byTestId('bin-alert')).toHaveLength(0);
  });

  it('mantiene la fila pendiente deshabilitada con Recuperando aunque el puerto deje de devolverla, sin duplicar ni reintentar', async () => {
    let rows: BinEntry555[] = [SUPPLY];
    let acked = false;
    const restore = vi.fn(async () => ({ status: 'pending', opId: 'op-1' }) as const);
    const restoreState = vi.fn(async (track: RestoreTrack555): Promise<RestoreState555> => (
      acked ? { status: 'restored' } : { status: 'pending', opId: track.opId }
    ));
    const port = await mountBin([], { load: async () => rows, restore, restoreState });
    await press(byTestId('bin-restore')[0]);
    expect(byTestId('bin-row')).toHaveLength(1);
    rows = [];
    await renderSnapshot(port, '2');
    expect(byTestId('bin-row')).toHaveLength(1);
    expect(byTestId('bin-row')[0]?.textContent).toContain('Rosa ficticia');
    const pendingButton = byTestId('bin-restore')[0];
    if (!pendingButton) throw new Error('No se encontró el botón pendiente');
    expect(isDisabled555(pendingButton)).toBe(true);
    expect(pendingButton.textContent).toBe('Recuperando…');
    expect(pendingButton.attributes['aria-label']).toBe('Recuperando Rosa ficticia');
    await press(pendingButton);
    expect(restore).toHaveBeenCalledTimes(1);
    await press(byTestId('bin-filter-client')[0]);
    expect(byTestId('bin-row')).toHaveLength(0);
    await press(byTestId('bin-filter-material')[0]);
    expect(byTestId('bin-row')).toHaveLength(1);
    await press(byTestId('bin-filter-all')[0]);
    await type(byTestId('bin-search')[0], 'rosa');
    expect(byTestId('bin-row')).toHaveLength(1);
    await type(byTestId('bin-search')[0], 'nadie');
    expect(byTestId('bin-empty')[0]?.textContent).toBe('Sin resultados para esa búsqueda.');
    await type(byTestId('bin-search')[0], '');
    acked = true;
    await renderSnapshot(port, '3');
    expect(byTestId('bin-row')).toHaveLength(0);
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperado: Rosa ficticia.');
  });

  it('al rechazar la recuperación descarta la entrada pendiente y la lista canónica vuelve con reload', async () => {
    let rows: BinEntry555[] = [SUPPLY];
    let outcome: RestoreState555 = { status: 'pending', opId: 'op-1' };
    const restore = vi.fn(async () => ({ status: 'pending', opId: 'op-1' }) as const);
    const port = await mountBin([], { load: async () => rows, restore, restoreState: vi.fn(async () => outcome) });
    await press(byTestId('bin-restore')[0]);
    rows = [];
    await renderSnapshot(port, '2');
    expect(byTestId('bin-row')).toHaveLength(1);
    expect(byTestId('bin-restore')[0]?.textContent).toBe('Recuperando…');
    outcome = { status: 'rejected', reason: 'forbidden' };
    rows = [SUPPLY];
    await renderSnapshot(port, '3');
    expect(byTestId('bin-alert')[0]?.textContent).toBe('Rosa ficticia: Pide a una administradora que recupere la ficha.');
    expect(byTestId('bin-status')).toHaveLength(0);
    expect(byTestId('bin-row')).toHaveLength(1);
    expect(byTestId('bin-restore')[0]?.textContent).toBe('Recuperar');
    expect(isDisabled555(byTestId('bin-restore')[0])).toBe(false);
  });

  it('mantiene la fila mientras espera aunque el puerto deje de listarla y la devuelve al fallar', async () => {
    let rows: BinEntry555[] = [SUPPLY];
    let fail: (cause: Error) => void = () => {};
    const restore = vi.fn(() => new Promise<RestoreResult555>((_, reject) => { fail = reject; }));
    const port = await mountBin([], { load: async () => rows, restore });
    await press(byTestId('bin-restore')[0]);
    expect(restore).toHaveBeenCalledTimes(1);
    rows = [];
    await renderSnapshot(port, '2');
    expect(byTestId('bin-row')).toHaveLength(1);
    const pendingButton = byTestId('bin-restore')[0];
    if (!pendingButton) throw new Error('No se encontró el botón pendiente');
    expect(isDisabled555(pendingButton)).toBe(true);
    expect(pendingButton.textContent).toBe('Recuperando…');
    await press(pendingButton);
    expect(restore).toHaveBeenCalledTimes(1);
    rows = [SUPPLY];
    await act(async () => { fail(new Error('Falló la recuperación.')); });
    await settle();
    expect(byTestId('bin-row')).toHaveLength(1);
    expect(isDisabled555(byTestId('bin-restore')[0])).toBe(false);
    expect(byTestId('bin-restore')[0]?.textContent).toBe('Recuperar');
    expect(byTestId('bin-alert')[0]?.textContent).toBe('Falló la recuperación.');
  });

  it('si el servidor rechaza duplicate_active tras encolar, no anuncia éxito y avisa el duplicado', async () => {
    let outcome: RestoreState555 = { status: 'pending', opId: 'op-1' };
    const restore = vi.fn(async () => ({ status: 'pending', opId: 'op-1' }) as const);
    const restoreState = vi.fn(async () => outcome);
    const port = await mountBin([entry({})], { restore, restoreState });
    await press(byTestId('bin-restore')[0]);
    expect(byTestId('bin-status')[0]?.textContent).not.toContain('Recuperado');
    outcome = { status: 'duplicate', name: 'Inés Activa' };
    await renderSnapshot(port, '2');
    expect(byTestId('bin-alert')[0]?.textContent).toBe('Ya hay otra ficha igual: Inés Activa. La copia sigue en la papelera.');
    expect(byTestId('bin-status')).toHaveLength(0);
  });

  it('si el servidor niega la recuperación o se descarta, no la anuncia como recuperada', async () => {
    let outcome: RestoreState555 = { status: 'pending', opId: 'op-1' };
    const restore = vi.fn(async () => ({ status: 'pending', opId: 'op-1' }) as const);
    const port = await mountBin([SUPPLY], { restore, restoreState: vi.fn(async () => outcome) });
    await press(byTestId('bin-restore')[0]);
    outcome = { status: 'rejected', reason: 'forbidden' };
    await renderSnapshot(port, '2');
    expect(byTestId('bin-alert')[0]?.textContent).toBe('Rosa ficticia: Pide a una administradora que recupere la ficha.');
    expect(byTestId('bin-status')).toHaveLength(0);
    outcome = { status: 'rejected', reason: 'discarded' };
    await press(byTestId('bin-restore')[0]);
    expect(byTestId('bin-alert')[0]?.textContent).toBe('Rosa ficticia: No se pudo recuperar. La copia sigue en la papelera.');
    expect(byTestId('bin-status')).toHaveLength(0);
  });

  it('sin cuenta el puerto devuelve recuperado local y se anuncia al momento', async () => {
    const restore = vi.fn(async () => ({ status: 'restored' }) as const);
    await mountBin([SUPPLY], { restore });
    await press(byTestId('bin-restore')[0]);
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperado: Rosa ficticia.');
  });

  it('un pedido con datos retirados no ofrece reactivar', async () => {
    await mountBin([RETIRED]);
    expect(container.textContent).toContain('Se retiraron los datos de entrega por privacidad.');
    expect(byTestId('bin-reactivate')).toHaveLength(0);
  });

  it('reactivar con reembolso dice que se cobrará el anticipo otra vez antes de escribir y confirma Agenda solo con el acuse canónico', async () => {
    let acked = false;
    const reactivate = vi.fn(async () => ({ status: 'pending', opId: 'op-r', returnsTo: 'pendiente_anticipo' }) as const);
    const reactivateState = vi.fn(async (track: ReactivateTrack555) => (acked
      ? { status: 'reactivated' } as const
      : { status: 'pending', opId: track.opId } as const));
    const port = await mountBin([ORDER], { reactivate, reactivateState });
    await press(byTestId('bin-reactivate')[0]);
    expect(reactivate).not.toHaveBeenCalled();
    expect(container.textContent).toContain('como «Falta anticipo»');
    expect(byTestId('bin-outcome')[0]?.textContent).toBe('Al cancelar se devolvió el dinero. Reactivar anota $300.00 como devuelto y el pedido vuelve a «Falta anticipo»: se cobrará el anticipo otra vez.');
    await press(byTestId('bin-reactivate-confirm')[0]);
    expect(reactivate).toHaveBeenCalledWith(ORDER);
    expect(reactivateState).toHaveBeenCalledWith({ opId: 'op-r', kind: 'order', id: 'o-1', returnsTo: 'pendiente_anticipo' });
    expect(byTestId('bin-status')[0]?.textContent).toBe('Reactivación pendiente: Pedido D3-0007. Te avisaremos cuando quede confirmada.');
    expect(container.textContent).not.toContain('Volvió a Agenda');
    acked = true;
    await renderSnapshot(port, '2');
    expect(byTestId('bin-status')[0]?.textContent).toBe('Pedido D3-0007 reactivado. Volvió a Agenda.');
  });

  it('mantiene la fila del pedido pendiente visible y deshabilitada con Reactivando aunque deje de listarse, y la descarta al confirmar', async () => {
    let rows: BinEntry555[] = [ORDER];
    let acked = false;
    const reactivate = vi.fn(async () => ({ status: 'pending', opId: 'op-r', returnsTo: 'pendiente_anticipo' }) as const);
    const reactivateState = vi.fn(async (track: ReactivateTrack555): Promise<ReactivateState555> => (
      acked ? { status: 'reactivated' } : { status: 'pending', opId: track.opId }
    ));
    const port = await mountBin([], { load: async () => rows, reactivate, reactivateState });
    await press(byTestId('bin-reactivate')[0]);
    await press(byTestId('bin-reactivate-confirm')[0]);
    expect(reactivate).toHaveBeenCalledTimes(1);
    rows = [];
    await renderSnapshot(port, '2');
    expect(byTestId('bin-row')).toHaveLength(1);
    const pendingButton = byTestId('bin-reactivate')[0];
    if (!pendingButton) throw new Error('No se encontró el botón pendiente');
    expect(isDisabled555(pendingButton)).toBe(true);
    expect(pendingButton.textContent).toBe('Reactivando…');
    expect(pendingButton.attributes['aria-label']).toBe('Reactivando pedido D3-0007');
    await press(pendingButton);
    expect(reactivate).toHaveBeenCalledTimes(1);
    expect(byTestId('bin-reactivate-confirm')).toHaveLength(0);
    acked = true;
    await renderSnapshot(port, '3');
    expect(byTestId('bin-row')).toHaveLength(0);
    expect(byTestId('bin-status')[0]?.textContent).toBe('Pedido D3-0007 reactivado. Volvió a Agenda.');
  });

  it('al rechazar la reactivación descarta la entrada pendiente y el pedido canónico vuelve con reload', async () => {
    let rows: BinEntry555[] = [ORDER];
    let outcome: ReactivateState555 = { status: 'pending', opId: 'op-r' };
    const reactivate = vi.fn(async () => ({ status: 'pending', opId: 'op-r', returnsTo: 'pendiente_anticipo' }) as const);
    const port = await mountBin([], { load: async () => rows, reactivate, reactivateState: vi.fn(async () => outcome) });
    await press(byTestId('bin-reactivate')[0]);
    await press(byTestId('bin-reactivate-confirm')[0]);
    rows = [];
    await renderSnapshot(port, '2');
    expect(byTestId('bin-row')).toHaveLength(1);
    expect(byTestId('bin-reactivate')[0]?.textContent).toBe('Reactivando…');
    outcome = { status: 'rejected', reason: 'forbidden' };
    rows = [ORDER];
    await renderSnapshot(port, '3');
    expect(byTestId('bin-row')).toHaveLength(1);
    expect(byTestId('bin-reactivate')[0]?.textContent).toBe('Reactivar');
    expect(isDisabled555(byTestId('bin-reactivate')[0])).toBe(false);
    expect(byTestId('bin-alert')[0]?.textContent).toBe('Pedido D3-0007: Pide a una administradora que recupere la ficha.');
    expect(byTestId('bin-status')).toHaveLength(0);
  });

  it('sin cuenta la reactivación local se confirma al momento', async () => {
    const reactivate = vi.fn(async () => ({ status: 'reactivated', returnsTo: 'pendiente_anticipo' }) as const);
    await mountBin([ORDER], { reactivate });
    await press(byTestId('bin-reactivate')[0]);
    await press(byTestId('bin-reactivate-confirm')[0]);
    expect(reactivate).toHaveBeenCalledWith(ORDER);
    expect(byTestId('bin-status')[0]?.textContent).toBe('Pedido D3-0007 reactivado. Volvió a Agenda.');
  });

  it('si entra un pago nuevo entre abrir la hoja y confirmar, rechaza, reabre con el monto nuevo y no encola', async () => {
    const updated = entry({
      ...ORDER, refundCents: 40000, refundReceipts: [{ id: 'p-1', amountCents: 30000 }, { id: 'p-2', amountCents: 10000 }],
    });
    let rows: BinEntry555[] = [ORDER];
    let first = true;
    const reactivate = vi.fn(async (shown: BinEntry555): Promise<ReactivateResult555> => {
      if (first) {
        first = false;
        rows = [updated];
        throw new Error('Los pagos de este pedido cambiaron. Vuelve a intentarlo.');
      }
      return { status: 'pending', opId: 'op-r2', returnsTo: shown.returnsTo ?? 'pendiente_anticipo' };
    });
    const reactivateState = vi.fn(async (track: ReactivateTrack555): Promise<ReactivateState555> => ({ status: 'pending', opId: track.opId }));
    await mountBin([], { load: async () => rows, reactivate, reactivateState });
    await press(byTestId('bin-reactivate')[0]);
    expect(byTestId('bin-outcome')[0]?.textContent).toContain('$300.00');
    await press(byTestId('bin-reactivate-confirm')[0]);
    expect(reactivate).toHaveBeenCalledTimes(1);
    expect(reactivate).toHaveBeenCalledWith(ORDER);
    expect(byTestId('bin-outcome')[0]?.textContent).toContain('$400.00');
    expect(byTestId('bin-alert')[0]?.textContent).toContain('$400.00');
    expect(byTestId('bin-status')).toHaveLength(0);
    expect(reactivateState).not.toHaveBeenCalled();
    await press(byTestId('bin-reactivate-confirm')[0]);
    expect(reactivate).toHaveBeenCalledTimes(2);
    expect(reactivate).toHaveBeenLastCalledWith(updated);
    expect(byTestId('bin-status')[0]?.textContent).toBe('Reactivación pendiente: Pedido D3-0007. Te avisaremos cuando quede confirmada.');
  });

  it('dos acuses concurrentes de éxito y duplicado muestran el duplicado con nombre y no lo pisa el éxito', async () => {
    let ready = false;
    const restore = vi.fn(async (e: BinEntry555) => ({ status: 'pending', opId: `op-${e.id}` }) as const);
    const restoreState = vi.fn(async (track: RestoreTrack555): Promise<RestoreState555> => {
      if (!ready) return { status: 'pending', opId: track.opId };
      return track.opId === 'op-c-1'
        ? { status: 'restored' }
        : { status: 'duplicate', name: 'Copia Ficticia' };
    });
    const port = await mountBin([entry({}), SUPPLY], { restore, restoreState });
    await press(byTestId('bin-restore')[0]);
    await press(byTestId('bin-restore')[1]);
    expect(restoreState).toHaveBeenCalledWith({ opId: 'op-c-1', kind: 'client', id: 'c-1' });
    expect(restoreState).toHaveBeenCalledWith({ opId: 'op-m-1', kind: 'material', id: 'm-1' });
    ready = true;
    await renderSnapshot(port, '2');
    expect(byTestId('bin-alert')[0]?.textContent).toContain('Copia Ficticia');
    expect(byTestId('bin-alert')[0]?.textContent).toContain('Ya hay otra ficha igual');
    expect(byTestId('bin-status')).toHaveLength(0);
    expect(container.textContent).not.toContain('Recuperado:');
  });

  it('si llegan varios rechazos y duplicados juntos muestra todos con su nombre', async () => {
    let ready = false;
    const restore = vi.fn(async (e: BinEntry555) => ({ status: 'pending', opId: `op-${e.id}` }) as const);
    const restoreState = vi.fn(async (track: RestoreTrack555): Promise<RestoreState555> => {
      if (!ready) return { status: 'pending', opId: track.opId };
      return track.opId === 'op-c-1'
        ? { status: 'duplicate', name: 'Copia Ficticia' }
        : { status: 'rejected', reason: 'forbidden' };
    });
    const port = await mountBin([entry({}), SUPPLY], { restore, restoreState });
    await press(byTestId('bin-restore')[0]);
    await press(byTestId('bin-restore')[1]);
    ready = true;
    await renderSnapshot(port, '2');
    const alert = byTestId('bin-alert')[0]?.textContent ?? '';
    expect(alert).toContain('Copia Ficticia');
    expect(alert).toContain('Rosa ficticia');
    expect(alert).toContain('Pide a una administradora que recupere la ficha.');
  });

  it('si B recibe opId mientras se lee el acuse de A en el mismo snapshot, ambos se confirman sin otro refresh', async () => {
    let rows: BinEntry555[] = [SUPPLY, ORDER];
    let resolveRestoreState!: (state: RestoreState555) => void;
    let resolveReactivateState!: (state: ReactivateState555) => void;
    const restore = vi.fn(async () => ({ status: 'pending', opId: 'op-a' }) as const);
    const restoreState = vi.fn((_track: RestoreTrack555) => new Promise<RestoreState555>((resolve) => {
      resolveRestoreState = resolve;
    }));
    const reactivate = vi.fn(async () => ({ status: 'pending', opId: 'op-b', returnsTo: 'pendiente_anticipo' }) as const);
    const reactivateState = vi.fn((_track: ReactivateTrack555) => new Promise<ReactivateState555>((resolve) => {
      resolveReactivateState = resolve;
    }));
    const port = await mountBin([], { load: async () => rows, restore, restoreState, reactivate, reactivateState });
    await press(byTestId('bin-restore')[0]);
    expect(restoreState).toHaveBeenCalledWith({ opId: 'op-a', kind: 'material', id: 'm-1' });
    expect(reactivateState).not.toHaveBeenCalled();
    await press(byTestId('bin-reactivate')[0]);
    await press(byTestId('bin-reactivate-confirm')[0]);
    expect(reactivate).toHaveBeenCalledTimes(1);
    rows = [];
    await act(async () => { resolveRestoreState({ status: 'restored' }); });
    await settle();
    expect(reactivateState).toHaveBeenCalledWith({
      opId: 'op-b', kind: 'order', id: 'o-1', returnsTo: 'pendiente_anticipo',
    });
    await act(async () => { resolveReactivateState({ status: 'reactivated' }); });
    await settle();
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperado: Rosa ficticia. Pedido D3-0007 reactivado. Volvió a Agenda.');
    expect(byTestId('bin-row')).toHaveLength(0);
    expect(byTestId('bin-alert')).toHaveLength(0);
    expect(restoreState).toHaveBeenCalledTimes(1);
    expect(reactivateState).toHaveBeenCalledTimes(1);
  });

  it('si la lectura del acuse falla de forma transitoria sigue pendiente y reintenta al siguiente snapshot', async () => {
    let calls = 0;
    const restore = vi.fn(async () => ({ status: 'pending', opId: 'op-1' }) as const);
    const restoreState = vi.fn(async (): Promise<RestoreState555> => {
      calls += 1;
      if (calls === 1) return { status: 'pending', opId: 'op-1' };
      if (calls === 2) throw new Error('La lectura falló por un momento.');
      return { status: 'restored' };
    });
    const port = await mountBin([SUPPLY], { restore, restoreState });
    await press(byTestId('bin-restore')[0]);
    expect(restoreState).toHaveBeenCalledTimes(1);
    await renderSnapshot(port, '2');
    expect(restoreState).toHaveBeenCalledTimes(2);
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperación pendiente: Rosa ficticia. Te avisaremos cuando quede guardada.');
    expect(byTestId('bin-alert')).toHaveLength(0);
    await renderSnapshot(port, '3');
    expect(restoreState).toHaveBeenCalledTimes(3);
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperado: Rosa ficticia.');
    expect(byTestId('bin-alert')).toHaveLength(0);
  });

  it('al volver y reabrir la papelera conserva el seguimiento y confirma con el siguiente snapshot', async () => {
    let acked = false;
    const restore = vi.fn(async () => ({ status: 'pending', opId: 'op-1' }) as const);
    const restoreState = vi.fn(async (track: RestoreTrack555): Promise<RestoreState555> => (
      acked ? { status: 'restored' } : { status: 'pending', opId: track.opId }
    ));
    const port = makePort([SUPPLY], { restore, restoreState });
    await mountHost(port, { scope: 'w1\u0002s1', snapshot: '1' });
    await press(byTestId('bin-restore')[0]);
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperación pendiente: Rosa ficticia. Te avisaremos cuando quede guardada.');
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '1', show: false });
    expect(byTestId('bin-screen')).toHaveLength(0);
    acked = true;
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '2', show: true });
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperado: Rosa ficticia.');
    // El aviso y el seguimiento resueltos persisten al volver a abrir la papelera.
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '2', show: false });
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '2', show: true });
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperado: Rosa ficticia.');
  });

  it('al volver y reabrir la papelera la entrada pendiente sigue visible y deshabilitada; el scope la descarta', async () => {
    let rows: BinEntry555[] = [SUPPLY];
    const restore = vi.fn(async () => ({ status: 'pending', opId: 'op-1' }) as const);
    const restoreState = vi.fn(async (track: RestoreTrack555): Promise<RestoreState555> => ({ status: 'pending', opId: track.opId }));
    const port = makePort([], { load: async () => rows, restore, restoreState });
    await mountHost(port, { scope: 'w1\u0002s1', snapshot: '1' });
    await press(byTestId('bin-restore')[0]);
    rows = [];
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '2', show: false });
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '2', show: true });
    expect(byTestId('bin-row')).toHaveLength(1);
    expect(isDisabled555(byTestId('bin-restore')[0])).toBe(true);
    expect(byTestId('bin-restore')[0]?.textContent).toBe('Recuperando…');
    await renderHost(port, { scope: 'w2\u0002s2', snapshot: '3', show: true });
    expect(byTestId('bin-row')).toHaveLength(0);
    expect(byTestId('bin-restore')).toHaveLength(0);
    expect(byTestId('bin-status')).toHaveLength(0);
  });

  it('al volver y reabrir la papelera el pedido pendiente sigue visible y deshabilitado', async () => {
    let rows: BinEntry555[] = [ORDER];
    const reactivate = vi.fn(async () => ({ status: 'pending', opId: 'op-r', returnsTo: 'pendiente_anticipo' }) as const);
    const reactivateState = vi.fn(async (track: ReactivateTrack555): Promise<ReactivateState555> => ({ status: 'pending', opId: track.opId }));
    const port = makePort([], { load: async () => rows, reactivate, reactivateState });
    await mountHost(port, { scope: 'w1\u0002s1', snapshot: '1' });
    await press(byTestId('bin-reactivate')[0]);
    await press(byTestId('bin-reactivate-confirm')[0]);
    rows = [];
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '2', show: false });
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '2', show: true });
    expect(byTestId('bin-row')).toHaveLength(1);
    expect(isDisabled555(byTestId('bin-reactivate')[0])).toBe(true);
    expect(byTestId('bin-reactivate')[0]?.textContent).toBe('Reactivando…');
  });

  it('conserva el seguimiento si se vuelve antes de que port.reactivate devuelva el opId', async () => {
    let rows: BinEntry555[] = [ORDER];
    let resolveReactivate!: (result: ReactivateResult555) => void;
    const reactivate = vi.fn(() => new Promise<ReactivateResult555>((resolve) => { resolveReactivate = resolve; }));
    let acked = false;
    const reactivateState = vi.fn(async (track: ReactivateTrack555): Promise<ReactivateState555> => (
      acked ? { status: 'reactivated' } : { status: 'pending', opId: track.opId }
    ));
    const port = makePort([], { load: async () => rows, reactivate, reactivateState });
    await mountHost(port, { scope: 'w1\u0002s1', snapshot: '1' });
    await press(byTestId('bin-reactivate')[0]);
    await press(byTestId('bin-reactivate-confirm')[0]);
    expect(reactivate).toHaveBeenCalledTimes(1);
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '1', show: false });
    expect(byTestId('bin-screen')).toHaveLength(0);
    await act(async () => { resolveReactivate({ status: 'pending', opId: 'op-r', returnsTo: 'pendiente_anticipo' }); });
    await settle();
    rows = [];
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '2', show: true });
    expect(reactivateState).toHaveBeenCalledWith({ opId: 'op-r', kind: 'order', id: 'o-1', returnsTo: 'pendiente_anticipo' });
    expect(byTestId('bin-row')).toHaveLength(1);
    expect(byTestId('bin-status')[0]?.textContent).toBe('Reactivación pendiente: Pedido D3-0007. Te avisaremos cuando quede confirmada.');
    const pendingButton = byTestId('bin-reactivate')[0];
    if (!pendingButton) throw new Error('No se encontró el botón pendiente');
    expect(isDisabled555(pendingButton)).toBe(true);
    expect(pendingButton.textContent).toBe('Reactivando…');
    await press(pendingButton);
    expect(reactivate).toHaveBeenCalledTimes(1);
    expect(byTestId('bin-reactivate-confirm')).toHaveLength(0);
    acked = true;
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '3', show: true });
    expect(byTestId('bin-status')[0]?.textContent).toBe('Pedido D3-0007 reactivado. Volvió a Agenda.');
    expect(byTestId('bin-row')).toHaveLength(0);
  });

  it('conserva el aviso de reactivado si port.reactivate confirma después de volver', async () => {
    let resolveReactivate!: (result: ReactivateResult555) => void;
    const reactivate = vi.fn(() => new Promise<ReactivateResult555>((resolve) => { resolveReactivate = resolve; }));
    const reactivateState = vi.fn(async (track: ReactivateTrack555): Promise<ReactivateState555> => ({ status: 'pending', opId: track.opId }));
    const port = makePort([ORDER], { reactivate, reactivateState });
    await mountHost(port, { scope: 'w1\u0002s1', snapshot: '1' });
    await press(byTestId('bin-reactivate')[0]);
    await press(byTestId('bin-reactivate-confirm')[0]);
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '1', show: false });
    await act(async () => { resolveReactivate({ status: 'reactivated', returnsTo: 'pendiente_anticipo' }); });
    await settle();
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '2', show: true });
    expect(byTestId('bin-status')[0]?.textContent).toBe('Pedido D3-0007 reactivado. Volvió a Agenda.');
    expect(reactivateState).not.toHaveBeenCalled();
  });

  it('al volver y reentrar antes de que port.reactivate resuelva la fila sigue reservada y no se reintenta', async () => {
    let rows: BinEntry555[] = [ORDER];
    let resolveReactivate!: (result: ReactivateResult555) => void;
    const reactivate = vi.fn(() => new Promise<ReactivateResult555>((resolve) => { resolveReactivate = resolve; }));
    let acked = false;
    const reactivateState = vi.fn(async (track: ReactivateTrack555): Promise<ReactivateState555> => (
      acked ? { status: 'reactivated' } : { status: 'pending', opId: track.opId }
    ));
    const port = makePort([], { load: async () => rows, reactivate, reactivateState });
    await mountHost(port, { scope: 'w1\u0002s1', snapshot: '1' });
    await press(byTestId('bin-reactivate')[0]);
    await press(byTestId('bin-reactivate-confirm')[0]);
    expect(reactivate).toHaveBeenCalledTimes(1);
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '1', show: false });
    expect(byTestId('bin-screen')).toHaveLength(0);
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '1', show: true });
    expect(byTestId('bin-row')).toHaveLength(1);
    const pendingButton = byTestId('bin-reactivate')[0];
    if (!pendingButton) throw new Error('No se encontró el botón pendiente');
    expect(isDisabled555(pendingButton)).toBe(true);
    expect(pendingButton.textContent).toBe('Reactivando…');
    expect(pendingButton.attributes['aria-label']).toBe('Reactivando pedido D3-0007');
    expect(byTestId('bin-status')[0]?.textContent).toBe('Reactivación pendiente: Pedido D3-0007. Te avisaremos cuando quede confirmada.');
    expect(byTestId('bin-reactivate-confirm')).toHaveLength(0);
    await press(pendingButton);
    await press(pendingButton);
    expect(reactivate).toHaveBeenCalledTimes(1);
    expect(reactivateState).not.toHaveBeenCalled();
    await act(async () => { resolveReactivate({ status: 'pending', opId: 'op-r', returnsTo: 'pendiente_anticipo' }); });
    await settle();
    expect(reactivateState).toHaveBeenCalledWith({ opId: 'op-r', kind: 'order', id: 'o-1', returnsTo: 'pendiente_anticipo' });
    expect(byTestId('bin-status')[0]?.textContent).toBe('Reactivación pendiente: Pedido D3-0007. Te avisaremos cuando quede confirmada.');
    acked = true;
    rows = [];
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '2', show: true });
    expect(byTestId('bin-status')[0]?.textContent).toBe('Pedido D3-0007 reactivado. Volvió a Agenda.');
    expect(byTestId('bin-row')).toHaveLength(0);
    expect(reactivate).toHaveBeenCalledTimes(1);
  });

  it('al volver y reentrar antes de que port.restore resuelva la fila sigue reservada y no se reintenta', async () => {
    let rows: BinEntry555[] = [SUPPLY];
    let resolveRestore!: (result: RestoreResult555) => void;
    const restore = vi.fn(() => new Promise<RestoreResult555>((resolve) => { resolveRestore = resolve; }));
    let acked = false;
    const restoreState = vi.fn(async (track: RestoreTrack555): Promise<RestoreState555> => (
      acked ? { status: 'restored' } : { status: 'pending', opId: track.opId }
    ));
    const port = makePort([], { load: async () => rows, restore, restoreState });
    await mountHost(port, { scope: 'w1\u0002s1', snapshot: '1' });
    await press(byTestId('bin-restore')[0]);
    expect(restore).toHaveBeenCalledTimes(1);
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '1', show: false });
    expect(byTestId('bin-screen')).toHaveLength(0);
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '1', show: true });
    expect(byTestId('bin-row')).toHaveLength(1);
    const pendingButton = byTestId('bin-restore')[0];
    if (!pendingButton) throw new Error('No se encontró el botón pendiente');
    expect(isDisabled555(pendingButton)).toBe(true);
    expect(pendingButton.textContent).toBe('Recuperando…');
    expect(pendingButton.attributes['aria-label']).toBe('Recuperando Rosa ficticia');
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperación pendiente: Rosa ficticia. Te avisaremos cuando quede guardada.');
    await press(pendingButton);
    await press(pendingButton);
    expect(restore).toHaveBeenCalledTimes(1);
    expect(restoreState).not.toHaveBeenCalled();
    await act(async () => { resolveRestore({ status: 'pending', opId: 'op-1' }); });
    await settle();
    expect(restoreState).toHaveBeenCalledWith({ opId: 'op-1', kind: 'material', id: 'm-1' });
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperación pendiente: Rosa ficticia. Te avisaremos cuando quede guardada.');
    acked = true;
    rows = [];
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '2', show: true });
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperado: Rosa ficticia.');
    expect(byTestId('bin-row')).toHaveLength(0);
    expect(restore).toHaveBeenCalledTimes(1);
  });

  it('un intento viejo del mismo scope no pisa el aviso de una reactivación posterior', async () => {
    let resolveFirst!: (result: ReactivateResult555) => void;
    let calls = 0;
    const reactivate = vi.fn((_entry: BinEntry555) => {
      calls += 1;
      if (calls === 1) return new Promise<ReactivateResult555>((resolve) => { resolveFirst = resolve; });
      return Promise.resolve<ReactivateResult555>({ status: 'reactivated', returnsTo: 'pendiente_anticipo' });
    });
    const reactivateState = vi.fn(async (track: ReactivateTrack555): Promise<ReactivateState555> => ({
      status: 'pending', opId: track.opId,
    }));
    const port = makePort([ORDER], { reactivate, reactivateState });
    await mountHost(port, { scope: 'w1\u0002s1', snapshot: '1' });
    await press(byTestId('bin-reactivate')[0]);
    await press(byTestId('bin-reactivate-confirm')[0]);
    expect(reactivate).toHaveBeenCalledTimes(1);
    await renderHost(port, { scope: 'w2\u0002s2', snapshot: '2', show: true });
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '3', show: true });
    expect(byTestId('bin-status')).toHaveLength(0);
    expect(isDisabled555(byTestId('bin-reactivate')[0])).toBe(false);
    await press(byTestId('bin-reactivate')[0]);
    await press(byTestId('bin-reactivate-confirm')[0]);
    expect(reactivate).toHaveBeenCalledTimes(2);
    expect(byTestId('bin-status')[0]?.textContent).toBe('Pedido D3-0007 reactivado. Volvió a Agenda.');
    await act(async () => { resolveFirst({ status: 'pending', opId: 'op-old', returnsTo: 'pendiente_anticipo' }); });
    await settle();
    expect(byTestId('bin-status')[0]?.textContent).toBe('Pedido D3-0007 reactivado. Volvió a Agenda.');
    expect(byTestId('bin-alert')).toHaveLength(0);
    expect(reactivateState).not.toHaveBeenCalled();
  });

  it('una reactivación retenida no cruza de scope ni vuelve al anterior', async () => {
    let resolveFirst!: (result: ReactivateResult555) => void;
    let calls = 0;
    const reactivate = vi.fn((_entry: BinEntry555) => {
      calls += 1;
      if (calls === 1) return new Promise<ReactivateResult555>((resolve) => { resolveFirst = resolve; });
      return Promise.resolve<ReactivateResult555>({ status: 'reactivated', returnsTo: 'pendiente_anticipo' });
    });
    const reactivateState = vi.fn(async (track: ReactivateTrack555): Promise<ReactivateState555> => ({
      status: 'pending', opId: track.opId,
    }));
    const port = makePort([ORDER], { reactivate, reactivateState });
    await mountHost(port, { scope: 'w1\u0002s1', snapshot: '1' });
    await press(byTestId('bin-reactivate')[0]);
    await press(byTestId('bin-reactivate-confirm')[0]);
    expect(reactivate).toHaveBeenCalledTimes(1);
    await renderHost(port, { scope: 'w2\u0002s2', snapshot: '2', show: true });
    expect(byTestId('bin-status')).toHaveLength(0);
    expect(byTestId('bin-alert')).toHaveLength(0);
    expect(isDisabled555(byTestId('bin-reactivate')[0])).toBe(false);
    await press(byTestId('bin-reactivate')[0]);
    await press(byTestId('bin-reactivate-confirm')[0]);
    expect(reactivate).toHaveBeenCalledTimes(2);
    expect(byTestId('bin-status')[0]?.textContent).toBe('Pedido D3-0007 reactivado. Volvió a Agenda.');
    await act(async () => { resolveFirst({ status: 'pending', opId: 'op-old', returnsTo: 'pendiente_anticipo' }); });
    await settle();
    expect(byTestId('bin-status')[0]?.textContent).toBe('Pedido D3-0007 reactivado. Volvió a Agenda.');
    expect(reactivateState).not.toHaveBeenCalled();
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '3', show: true });
    expect(byTestId('bin-status')).toHaveLength(0);
    expect(byTestId('bin-alert')).toHaveLength(0);
    expect(isDisabled555(byTestId('bin-reactivate')[0])).toBe(false);
    expect(byTestId('bin-reactivate')[0]?.textContent).toBe('Reactivar');
  });

  it('el seguimiento está ligado al scope de taller y sesión y no se fuga al cambiar de scope', async () => {
    const restore = vi.fn(async () => ({ status: 'pending', opId: 'op-1' }) as const);
    const restoreState = vi.fn(async (track: RestoreTrack555): Promise<RestoreState555> => ({ status: 'pending', opId: track.opId }));
    const port = makePort([SUPPLY], { restore, restoreState });
    await mountHost(port, { scope: 'w1\u0002s1', snapshot: '1' });
    await press(byTestId('bin-restore')[0]);
    expect(byTestId('bin-status')[0]?.textContent).toContain('Recuperación pendiente');
    await renderHost(port, { scope: 'w2\u0002s2', snapshot: '2', show: true });
    expect(byTestId('bin-status')).toHaveLength(0);
    expect(byTestId('bin-alert')).toHaveLength(0);
    expect(byTestId('bin-restore')[0]?.textContent).toBe('Recuperar');
    const state = { ...initialBinTracker555('w1\u0002s1'), tracks: [{ action: 'restore' as const, track: { opId: 'op-1', kind: 'material' as const, id: 'm-1' }, name: 'Rosa ficticia' }], status: 'Recuperación pendiente: Rosa ficticia.' };
    expect(binTrackerForScope555(state, 'w1\u0002s1')).toBe(state);
    expect(binTrackerForScope555(state, 'w2\u0002s2')).toEqual(initialBinTracker555('w2\u0002s2'));
  });

  it('anuncia pending sin aria-busy en la región viva y no roba el foco al buscador al llegar el acuse', async () => {
    let acked = false;
    const restore = vi.fn(async () => ({ status: 'pending', opId: 'op-1' }) as const);
    const restoreState = vi.fn(async (track: RestoreTrack555): Promise<RestoreState555> => (
      acked ? { status: 'restored' } : { status: 'pending', opId: track.opId }
    ));
    const port = await mountBin([SUPPLY], { restore, restoreState });
    const button = byTestId('bin-restore')[0];
    fakeDoc.activeElement = button;
    await press(button);
    let statusNode: NodeT | undefined;
    walk(container, (node) => { if (node.nodeType === 1 && node.attributes.role === 'status') statusNode = node; });
    expect(statusNode?.attributes['aria-busy']).toBeUndefined();
    expect(statusNode?.focusCalls ?? 0).toBe(0);
    acked = true;
    fakeDoc.activeElement = byTestId('bin-search')[0];
    await renderSnapshot(port, '2');
    let notice: NodeT | undefined;
    walk(container, (node) => { if (node.nodeType === 1 && node.attributes.role === 'status') notice = node; });
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperado: Rosa ficticia.');
    expect(notice?.focusCalls ?? 0).toBe(0);
  });

  it('solo enfoca el aviso si la usuaria sigue en el control de la acción', async () => {
    let acked = false;
    const restore = vi.fn(async () => ({ status: 'pending', opId: 'op-1' }) as const);
    const restoreState = vi.fn(async (track: RestoreTrack555): Promise<RestoreState555> => (
      acked ? { status: 'restored' } : { status: 'pending', opId: track.opId }
    ));
    const port = await mountBin([SUPPLY], { restore, restoreState });
    const button = byTestId('bin-restore')[0];
    fakeDoc.activeElement = button;
    await press(button);
    acked = true;
    await renderSnapshot(port, '2');
    let statusNode: NodeT | undefined;
    walk(container, (node) => { if (node.nodeType === 1 && node.attributes.role === 'status') statusNode = node; });
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperado: Rosa ficticia.');
    expect(statusNode?.focusCalls ?? 0).toBe(1);
  });

  it('un error de scope en el acuse sí es rechazo y se muestra con el nombre', async () => {
    const restore = vi.fn(async () => ({ status: 'pending', opId: 'op-1' }) as const);
    const restoreState = vi.fn(async () => { throw new Error('La sesión cambió.'); });
    const port = await mountBin([SUPPLY], { restore, restoreState });
    await press(byTestId('bin-restore')[0]);
    await renderSnapshot(port, '2');
    expect(byTestId('bin-alert')[0]?.textContent).toBe('Rosa ficticia: La sesión cambió. Vuelve a abrir la papelera.');
    expect(byTestId('bin-status')).toHaveLength(0);
  });

  it('conserva el seguimiento si se vuelve antes de que port.restore devuelva el opId', async () => {
    let resolveRestore!: (result: RestoreResult555) => void;
    const restore = vi.fn(() => new Promise<RestoreResult555>((resolve) => { resolveRestore = resolve; }));
    let acked = false;
    const restoreState = vi.fn(async (track: RestoreTrack555): Promise<RestoreState555> => (
      acked ? { status: 'restored' } : { status: 'pending', opId: track.opId }
    ));
    const port = makePort([SUPPLY], { restore, restoreState });
    await mountHost(port, { scope: 'w1\u0002s1', snapshot: '1' });
    await press(byTestId('bin-restore')[0]);
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '1', show: false });
    expect(byTestId('bin-screen')).toHaveLength(0);
    await act(async () => { resolveRestore({ status: 'pending', opId: 'op-1' }); });
    await settle();
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '2', show: true });
    expect(restoreState).toHaveBeenCalledWith({ opId: 'op-1', kind: 'material', id: 'm-1' });
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperación pendiente: Rosa ficticia. Te avisaremos cuando quede guardada.');
    expect(isDisabled555(byTestId('bin-restore')[0])).toBe(true);
    acked = true;
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '3', show: true });
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperado: Rosa ficticia.');
  });

  it('no registra el resultado tardío en otro scope ni lo recupera al volver al anterior', async () => {
    let resolveRestore!: (result: RestoreResult555) => void;
    const restore = vi.fn(() => new Promise<RestoreResult555>((resolve) => { resolveRestore = resolve; }));
    const restoreState = vi.fn(async (track: RestoreTrack555): Promise<RestoreState555> => ({ status: 'pending', opId: track.opId }));
    const port = makePort([SUPPLY], { restore, restoreState });
    await mountHost(port, { scope: 'w1\u0002s1', snapshot: '1' });
    await press(byTestId('bin-restore')[0]);
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '1', show: false });
    await renderHost(port, { scope: 'w2\u0002s2', snapshot: '2', show: true });
    await act(async () => { resolveRestore({ status: 'pending', opId: 'op-1' }); });
    await settle();
    expect(byTestId('bin-status')).toHaveLength(0);
    expect(byTestId('bin-restore')[0]?.textContent).toBe('Recuperar');
    expect(restoreState).not.toHaveBeenCalled();
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '3', show: true });
    expect(byTestId('bin-status')).toHaveLength(0);
    expect(restoreState).not.toHaveBeenCalled();
  });

  it('un guardado externo síncrono no se pierde al remontar cuando termina una recuperación atrasada', async () => {
    let resolveRestore!: (result: RestoreResult555) => void;
    const restore = vi.fn(() => new Promise<RestoreResult555>((resolve) => { resolveRestore = resolve; }));
    const restoreState = vi.fn(async (track: RestoreTrack555): Promise<RestoreState555> => (
      { status: 'pending', opId: track.opId }
    ));
    const port = makePort([SUPPLY], { restore, restoreState });
    const control: TrackerControlRef555 = { current: null };
    await mountHost(port, { scope: 'w1\u0002s1', snapshot: '1', control });
    await press(byTestId('bin-restore')[0]);
    expect(restore).toHaveBeenCalledTimes(1);
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '1', show: false, control });
    let external: BinTrackerState555 | null = null;
    const readExternal = (): BinTrackerState555 | null => external;
    await act(async () => {
      external = control.current?.transact((previous) => ({
        ...previous,
        tracks: [
          ...previous.tracks,
          {
            action: 'restore',
            track: { opId: 'op-externo', kind: 'client', id: 'c-1' },
            name: 'Inés Ficticia',
          },
        ],
        status: 'Guardado externo pendiente.',
      })) ?? null;
    });
    expect(readExternal()?.tracks.map((item) => item.track.opId)).toContain('op-externo');
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '1', show: true, control });
    expect(byTestId('bin-status')[0]?.textContent).toBe('Guardado externo pendiente.');
    await act(async () => { resolveRestore({ status: 'pending', opId: 'op-1' }); });
    await settle();
    expect(control.current?.state().tracks.map((item) => item.track.opId).sort())
      .toEqual(['op-1', 'op-externo']);
  });

  it('varias transacciones síncronas seguidas leen el estado actual y una transacción no cambia el scope', async () => {
    const port = makePort([SUPPLY]);
    const control: TrackerControlRef555 = { current: null };
    await mountHost(port, { scope: 'w1\u0002s1', snapshot: '1', control });
    let results: (BinTrackerState555 | null)[] = [];
    await act(async () => {
      const first = control.current?.transact((previous) => ({ ...previous, status: `${previous.status}uno` })) ?? null;
      const second = control.current?.transact((previous) => ({ ...previous, status: `${previous.status} dos` })) ?? null;
      const rejected = control.current?.transact((previous) => ({ ...previous, scope: 'w2\u0002s2' })) ?? null;
      results = [first, second, rejected];
    });
    expect(results[0]?.status).toBe('uno');
    expect(results[1]?.status).toBe('uno dos');
    expect(results[2]).toBeNull();
    expect(control.current?.state().status).toBe('uno dos');
    expect(control.current?.state().scope).toBe('w1\u0002s1');
  });

  it('un material origen de unión se lista como Unido con su indicación y sin Recuperar genérico; ordinario y presentación sí', async () => {
    const MERGED = entry({
      kind: 'material', id: 'm-src', name: 'Rosa origen', mergedInto117: 'm-dest',
    });
    await mountBin([MERGED, SUPPLY, PRESENTATION]);
    const rows = byTestId('bin-row');
    expect(rows).toHaveLength(3);
    const mergedRow = rows.find((row) => row.textContent.includes('Rosa origen'));
    if (!mergedRow) throw new Error('No se encontró la fila del material unido.');
    expect(mergedRow.textContent).toContain('Unido');
    expect(mergedRow.textContent).toContain(MERGED_MATERIAL_NOTICE555);
    expect(mergedRow.textContent).toContain('Abre Ver recibo de unión en la ficha que quedó para deshacer.');
    expect(byTestId('bin-merged-notice')[0]?.textContent).toBe(MERGED_MATERIAL_NOTICE555);
    expect(byTestId('bin-restore')).toHaveLength(2);
    expect(byTestId('bin-restore').map((button) => button.attributes['aria-label']).sort()).toEqual([
      'Recuperar Rosa ficticia',
      'Restaurar Rosa ficticia · Paquete x10',
    ]);
  });

  it('sin administración el material unido tampoco ofrece recuperación ni pide administradora', async () => {
    const MERGED = entry({
      kind: 'material', id: 'm-src', name: 'Rosa origen', mergedInto117: 'm-dest',
    });
    await mountBin([MERGED], { admin: false });
    expect(byTestId('bin-row')[0]?.textContent).toContain('Unido');
    expect(byTestId('bin-merged-notice')[0]?.textContent).toBe(MERGED_MATERIAL_NOTICE555);
    expect(byTestId('bin-restore')).toHaveLength(0);
    expect(byTestId('bin-presentation-permission')).toHaveLength(0);
  });

  it('una presentación retirada se ve en Insumos con ficha, presentación, precio por paquete y estado', async () => {
    await mountBin([PRESENTATION]);
    const row = byTestId('bin-row')[0];
    expect(byTestId('bin-row')).toHaveLength(1);
    expect(row?.textContent).toContain('Rosa ficticia');
    expect(row?.textContent).toContain('Paquete x10');
    expect(row?.textContent).toContain('$220.00 por paquete de 10');
    expect(row?.textContent).toContain('Retirada');
    expect(byTestId('bin-restore')[0]?.textContent).toBe('Restaurar');
    expect(byTestId('bin-restore')[0]?.attributes['aria-label']).toBe('Restaurar Rosa ficticia · Paquete x10');
    await press(byTestId('bin-filter-material')[0]);
    expect(byTestId('bin-row')).toHaveLength(1);
    await press(byTestId('bin-filter-client')[0]);
    expect(byTestId('bin-row')).toHaveLength(0);
    await press(byTestId('bin-filter-material')[0]);
    await type(byTestId('bin-search')[0], 'paquete');
    expect(byTestId('bin-row')).toHaveLength(1);
  });

  it('una operadora consulta la presentación retirada con texto de permiso y sin botón', async () => {
    await mountBin([PRESENTATION], { admin: false });
    expect(byTestId('bin-row')).toHaveLength(1);
    expect(byTestId('bin-row')[0]?.textContent).toContain('Rosa ficticia');
    expect(byTestId('bin-row')[0]?.textContent).toContain('Paquete x10');
    expect(byTestId('bin-presentation-permission')[0]?.textContent).toBe('Pide a una administradora que la restaure.');
    expect(byTestId('bin-ask-admin')[0]?.textContent).toContain('administradora');
    expect(byTestId('bin-restore')).toHaveLength(0);
  });

  it('restaurar una presentación reusa el pendiente y el acuse con IDs estables', async () => {
    let acked = false;
    const restore = vi.fn(async () => ({ status: 'pending', opId: 'op-p' }) as const);
    const restoreState = vi.fn(async (track: RestoreTrack555): Promise<RestoreState555> => (
      acked ? { status: 'restored' } : { status: 'pending', opId: track.opId }
    ));
    const port = await mountBin([PRESENTATION], { restore, restoreState });
    await press(byTestId('bin-restore')[0]);
    expect(restore).toHaveBeenCalledWith(PRESENTATION);
    expect(restoreState).toHaveBeenCalledWith({
      opId: 'op-p', kind: 'material', id: 'm-1', materialId: 'm-1', presentationId: 'p-x10',
      fingerprint: PRESENTATION.fingerprint,
    });
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperación pendiente: Rosa ficticia · Paquete x10. Te avisaremos cuando quede guardada.');
    expect(byTestId('bin-restore')[0]?.textContent).toBe('Restaurando…');
    expect(byTestId('bin-restore')[0]?.attributes['aria-label']).toBe('Restaurando Rosa ficticia · Paquete x10');
    acked = true;
    await renderSnapshot(port, '2');
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperado: Rosa ficticia · Paquete x10.');
    expect(byTestId('bin-alert')).toHaveLength(0);
  });

  it('si la presentación cambió conserva la fila retirada y explica el conflicto', async () => {
    const restore = vi.fn(async () => {
      throw new Error('La lista de presentaciones cambió; vuelve a abrir la ficha antes de reintentar.');
    });
    await mountBin([PRESENTATION], { restore });
    await press(byTestId('bin-restore')[0]);
    expect(byTestId('bin-row')).toHaveLength(1);
    expect(byTestId('bin-row')[0]?.textContent).toContain('Paquete x10');
    expect(byTestId('bin-alert')[0]?.textContent).toContain('cambió');
    expect(byTestId('bin-alert')[0]?.textContent).toContain('vuelve a abrir la ficha');
    expect(byTestId('bin-status')).toHaveLength(0);
    expect(byTestId('bin-restore')[0]?.textContent).toBe('Restaurar');
    expect(isDisabled555(byTestId('bin-restore')[0])).toBe(false);
  });

  it('el pendiente de una presentación queda ligado al scope y conserva la fila al volver a Papelera', async () => {
    let rows: BinEntry555[] = [PRESENTATION];
    const restore = vi.fn(async () => ({ status: 'pending', opId: 'op-p' }) as const);
    const restoreState = vi.fn(async (track: RestoreTrack555): Promise<RestoreState555> => ({ status: 'pending', opId: track.opId }));
    const port = makePort([], { load: async () => rows, restore, restoreState });
    await mountHost(port, { scope: 'w1\u0002s1', snapshot: '1' });
    await press(byTestId('bin-restore')[0]);
    rows = [];
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '2', show: false });
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '2', show: true });
    expect(byTestId('bin-row')).toHaveLength(1);
    expect(byTestId('bin-restore')[0]?.textContent).toBe('Restaurando…');
    expect(isDisabled555(byTestId('bin-restore')[0])).toBe(true);
    await renderHost(port, { scope: 'w2\u0002s2', snapshot: '3', show: true });
    expect(byTestId('bin-row')).toHaveLength(0);
    expect(byTestId('bin-restore')).toHaveLength(0);
    expect(byTestId('bin-status')).toHaveLength(0);
  });

  it('dos presentaciones retiradas del mismo insumo se muestran, buscan y reservan por separado', async () => {
    let rows: BinEntry555[] = [PRESENTATION, PRESENTATION_B];
    let resolveRestore!: (result: RestoreResult555) => void;
    const restore = vi.fn(() => new Promise<RestoreResult555>((resolve) => { resolveRestore = resolve; }));
    let acked = false;
    const restoreState = vi.fn(async (track: RestoreTrack555): Promise<RestoreState555> => (
      acked && track.presentationId === 'p-x10' ? { status: 'restored' } : { status: 'pending', opId: track.opId }
    ));
    const port = await mountBin([], { load: async () => rows, restore, restoreState });
    expect(byTestId('bin-row')).toHaveLength(2);
    expect(container.textContent).toContain('Rosa ficticia · Paquete x10');
    expect(container.textContent).toContain('Rosa ficticia · Grande');
    expect(byTestId('bin-restore')).toHaveLength(2);
    await type(byTestId('bin-search')[0], 'grande');
    expect(byTestId('bin-row')).toHaveLength(1);
    expect(byTestId('bin-restore')[0]?.attributes['aria-label']).toBe('Restaurar Rosa ficticia · Grande');
    await type(byTestId('bin-search')[0], '');
    await press(byTestId('bin-restore')[0]);
    expect(restore).toHaveBeenCalledWith(PRESENTATION);
    expect(byTestId('bin-restore')[0]?.textContent).toBe('Restaurando…');
    expect(isDisabled555(byTestId('bin-restore')[0])).toBe(true);
    expect(byTestId('bin-restore')[1]?.textContent).toBe('Restaurar');
    expect(isDisabled555(byTestId('bin-restore')[1])).toBe(true);
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperación pendiente: Rosa ficticia · Paquete x10. Te avisaremos cuando quede guardada.');
    expect(byTestId('bin-status')[0]?.textContent).not.toContain('Grande');
    await act(async () => { resolveRestore({ status: 'pending', opId: 'op-p' }); });
    await settle();
    expect(restoreState).toHaveBeenCalledWith({
      opId: 'op-p', kind: 'material', id: 'm-1', materialId: 'm-1', presentationId: 'p-x10',
      fingerprint: PRESENTATION.fingerprint,
    });
    expect(byTestId('bin-restore')[0]?.textContent).toBe('Restaurando…');
    expect(isDisabled555(byTestId('bin-restore')[0])).toBe(true);
    expect(byTestId('bin-restore')[1]?.textContent).toBe('Restaurar');
    expect(isDisabled555(byTestId('bin-restore')[1])).toBe(false);
    acked = true;
    rows = [PRESENTATION_B];
    await renderSnapshot(port, '2');
    expect(byTestId('bin-row')).toHaveLength(1);
    expect(byTestId('bin-row')[0]?.textContent).toContain('Grande');
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperado: Rosa ficticia · Paquete x10.');
  });

  it('la fila pendiente de una presentación no se duplica si el puerto todavía la devuelve y no se reintenta', async () => {
    let rows: BinEntry555[] = [PRESENTATION];
    let acked = false;
    const restore = vi.fn(async () => ({ status: 'pending', opId: 'op-p' }) as const);
    const restoreState = vi.fn(async (track: RestoreTrack555): Promise<RestoreState555> => (
      acked ? { status: 'restored' } : { status: 'pending', opId: track.opId }
    ));
    const port = await mountBin([], { load: async () => rows, restore, restoreState });
    await press(byTestId('bin-restore')[0]);
    expect(byTestId('bin-row')).toHaveLength(1);
    await renderSnapshot(port, '2');
    expect(byTestId('bin-row')).toHaveLength(1);
    const pendingButton = byTestId('bin-restore')[0];
    if (!pendingButton) throw new Error('No se encontró el botón pendiente de la presentación');
    expect(isDisabled555(pendingButton)).toBe(true);
    expect(pendingButton.textContent).toBe('Restaurando…');
    await press(pendingButton);
    expect(restore).toHaveBeenCalledTimes(1);
    acked = true;
    rows = [];
    await renderSnapshot(port, '3');
    expect(byTestId('bin-row')).toHaveLength(0);
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperado: Rosa ficticia · Paquete x10.');
  });

  it('la reserva de Recuperar una presentación sobrevive el remontaje y no se reintenta', async () => {
    let rows: BinEntry555[] = [PRESENTATION];
    let resolveRestore!: (result: RestoreResult555) => void;
    const restore = vi.fn(() => new Promise<RestoreResult555>((resolve) => { resolveRestore = resolve; }));
    let acked = false;
    const restoreState = vi.fn(async (track: RestoreTrack555): Promise<RestoreState555> => (
      acked ? { status: 'restored' } : { status: 'pending', opId: track.opId }
    ));
    const port = makePort([], { load: async () => rows, restore, restoreState });
    await mountHost(port, { scope: 'w1\u0002s1', snapshot: '1' });
    await press(byTestId('bin-restore')[0]);
    expect(restore).toHaveBeenCalledTimes(1);
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '1', show: false });
    expect(byTestId('bin-screen')).toHaveLength(0);
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '1', show: true });
    expect(byTestId('bin-row')).toHaveLength(1);
    const pendingButton = byTestId('bin-restore')[0];
    if (!pendingButton) throw new Error('No se encontró el botón reservado de la presentación');
    expect(isDisabled555(pendingButton)).toBe(true);
    expect(pendingButton.textContent).toBe('Restaurando…');
    expect(pendingButton.attributes['aria-label']).toBe('Restaurando Rosa ficticia · Paquete x10');
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperación pendiente: Rosa ficticia · Paquete x10. Te avisaremos cuando quede guardada.');
    await press(pendingButton);
    await press(pendingButton);
    expect(restore).toHaveBeenCalledTimes(1);
    expect(restoreState).not.toHaveBeenCalled();
    await act(async () => { resolveRestore({ status: 'pending', opId: 'op-p' }); });
    await settle();
    expect(restoreState).toHaveBeenCalledWith({
      opId: 'op-p', kind: 'material', id: 'm-1', materialId: 'm-1', presentationId: 'p-x10',
      fingerprint: PRESENTATION.fingerprint,
    });
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperación pendiente: Rosa ficticia · Paquete x10. Te avisaremos cuando quede guardada.');
    acked = true;
    rows = [];
    await renderHost(port, { scope: 'w1\u0002s1', snapshot: '2', show: true });
    expect(byTestId('bin-status')[0]?.textContent).toBe('Recuperado: Rosa ficticia · Paquete x10.');
    expect(byTestId('bin-row')).toHaveLength(0);
    expect(restore).toHaveBeenCalledTimes(1);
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

describe('Deshacer de «Mover a la papelera» (#555)', () => {
  it('conserva el aviso pendiente hasta el acuse y muestra el rechazo tardío tras encolar', async () => {
    const clock = vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
    try {
      let outcome: RestoreState555 = { status: 'pending', opId: 'op-u1' };
      const restoreState = vi.fn(async () => outcome);
      const undo = vi.fn(async () => ({ status: 'pending', opId: 'op-u1' }) as const);
      const move = vi.fn(async () => 'move-1');
      const base: Omit<BinPort555, 'tracker'> = { move, undo, affected: () => [], admin: false, restoreState };
      await mountMove(base, { scope: 'w1\u0002s1' });
      await press(byTestId('bin-open-move')[0]);
      await press(byTestId('bin-move')[0]);
      expect(byTestId('bin-notice')).toHaveLength(1);
      await press(byTestId('bin-undo')[0]);
      expect(undo).toHaveBeenCalledWith('material', 'm-1', 'move-1');
      expect(restoreState).toHaveBeenCalledWith({ opId: 'op-u1', kind: 'material', id: 'm-1' });
      expect(byTestId('bin-notice')).toHaveLength(1);
      expect(byTestId('bin-undo')[0]?.getAttribute('aria-busy')).toBe('true');
      expect(byTestId('bin-alert')).toHaveLength(0);
      const pendingTracker = JSON.parse(byTestId('bin-tracker-state')[0]?.textContent ?? '{}') as BinTrackerState555;
      expect(pendingTracker.tracks).toHaveLength(1);
      clock.mockReturnValue(1_000_000 + 15 * 60 * 1000 + 1);
      outcome = { status: 'rejected', reason: 'forbidden' };
      await renderMove(base, { tick: 1, scope: 'w1\u0002s1' });
      expect(byTestId('bin-notice')).toHaveLength(1);
      expect(byTestId('bin-alert')[0]?.textContent).toBe(BIN_UNDO_LATE555);
      expect(isDisabled555(byTestId('bin-undo')[0])).toBe(false);
    } finally {
      clock.mockRestore();
    }
  });

  it('reserva Deshacer antes del await para que Papelera no muestre Recuperar, y la libera al rechazar', async () => {
    let rejectUndo!: (cause: Error) => void;
    const undo = vi.fn(() => new Promise<RestoreResult555>((_, reject) => { rejectUndo = reject; }));
    const base: Omit<BinPort555, 'tracker'> = {
      move: async () => 'move-1',
      undo,
      affected: () => [],
      admin: true,
    };
    const binPort = makePort([SUPPLY]);
    const scope = 'w1\u0002s1';
    container = Object.assign(makeNode(1, 'DIV'), { ownerDocument: fakeDoc });
    root = createRoot(container);
    await act(async () => { root?.render(createElement(MoveBinHarness, { base, binPort, scope })); });
    await settle();
    await press(byTestId('bin-open-move')[0]);
    await press(byTestId('bin-move')[0]);
    expect(byTestId('bin-row')).toHaveLength(1);
    expect(byTestId('bin-restore')[0]?.textContent).toBe('Recuperar');
    await press(byTestId('bin-undo')[0]);
    expect(undo).toHaveBeenCalledTimes(1);
    const reserved = JSON.parse(byTestId('bin-tracker-state')[0]?.textContent ?? '{}') as BinTrackerState555 & { attempts?: unknown[] };
    expect(reserved.tracks).toHaveLength(0);
    expect(reserved.attempts).toHaveLength(1);
    expect(byTestId('bin-restore')).toHaveLength(1);
    expect(byTestId('bin-restore')[0]?.textContent).toBe('Recuperando…');
    expect(isDisabled555(byTestId('bin-restore')[0])).toBe(true);
    expect(byTestId('bin-restore')[0]?.textContent).not.toBe('Recuperar');
    await act(async () => { rejectUndo(new Error('No se pudo deshacer.')); });
    await settle();
    const released = JSON.parse(byTestId('bin-tracker-state')[0]?.textContent ?? '{}') as BinTrackerState555 & { attempts?: unknown[] };
    expect(released.tracks).toHaveLength(0);
    expect(released.attempts).toBeUndefined();
    expect(released.status).toBe('');
    expect(released.alert).toBe('');
    expect(byTestId('bin-restore')[0]?.textContent).toBe('Recuperar');
    expect(isDisabled555(byTestId('bin-restore')[0])).toBe(false);
    expect(byTestId('bin-alert')[0]?.textContent).toBe('No se pudo deshacer.');
  });

  it('sin red sigue pendiente y al llegar el acuse de éxito retira el aviso', async () => {
    let outcome: RestoreState555 = { status: 'pending', opId: 'op-u1' };
    const restoreState = vi.fn(async () => outcome);
    const base: Omit<BinPort555, 'tracker'> = {
      move: async () => 'move-1',
      undo: async () => ({ status: 'pending', opId: 'op-u1' }) as const,
      affected: () => [],
      admin: false,
      restoreState,
    };
    await mountMove(base, { scope: 'w1\u0002s1' });
    await press(byTestId('bin-open-move')[0]);
    await press(byTestId('bin-move')[0]);
    await press(byTestId('bin-undo')[0]);
    restoreState.mockRejectedValueOnce(new Error('Sin conexión.'));
    await renderMove(base, { tick: 1, scope: 'w1\u0002s1' });
    expect(byTestId('bin-notice')).toHaveLength(1);
    expect(byTestId('bin-undo')[0]?.getAttribute('aria-busy')).toBe('true');
    outcome = { status: 'restored' };
    await renderMove(base, { tick: 2, scope: 'w1\u0002s1' });
    expect(byTestId('bin-notice')).toHaveLength(0);
    const tracker = JSON.parse(byTestId('bin-tracker-state')[0]?.textContent ?? '{}') as BinTrackerState555;
    expect(tracker.tracks).toHaveLength(0);
    expect(tracker.status).toBe('Recuperado: Rosa ficticia.');
  });
});
