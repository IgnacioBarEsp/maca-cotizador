// Paso 4 de la cotización (#416): ¿para quién? Montada con react-dom de verdad y el almacén en memoria. Datos ficticios.
import { act, createElement, useState, type ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

type Props = Record<string, any>;
const ui = vi.hoisted(() => ({ rows: [] as Record<string, any>[], buttons: [] as Record<string, any>[], fields: [] as Record<string, any>[], notices: [] as string[], open: false, close: undefined as undefined | (() => void) }));
const pass = vi.hoisted(() => ({ children }: { children?: ReactNode }) => children ?? null);
vi.mock('react-native', () => ({ StyleSheet: { create: <T,>(styles: T) => styles }, View: pass, ScrollView: pass, Text: () => null }));
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 0 }) }));
vi.mock('lucide-react-native', () => ({ Store: () => null, UserRoundPlus: () => null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id-ficticio' }));
vi.mock('./QuotePhotos', () => ({ QuotePhotos: () => null }));
vi.mock('./kit', () => ({ useBack: () => { ui.rows = []; ui.buttons = []; ui.fields = []; ui.notices = []; } }));
vi.mock('./system/SystemProvider', () => ({ useSystem: () => ({ c: {}, t: {} }) }));
vi.mock('./system/TopBar', () => ({ TopBar: () => null }));
vi.mock('./system/SearchField', () => ({ SystemSearch: () => null }));
vi.mock('./system/ListRow', () => ({ ListRow: (props: Props) => { ui.rows.push(props); return null; } }));
vi.mock('./system/Button', () => ({ SystemButton: (props: Props) => { ui.buttons.push(props); return null; } }));
vi.mock('./system/TextField', () => ({ SystemField: (props: Props) => { ui.fields.push(props); return null; } }));
vi.mock('./system/Notice', () => ({ Notice: (props: Props) => { ui.notices.push(props.text); return null; } }));
vi.mock('./system/BottomSheet', async () => {
  const { createElement: h, Fragment } = await import('react');
  return { SystemSheet: (props: Props) => { ui.open = props.open; ui.close = props.onClose; return props.open ? h(Fragment, null, props.children, props.footer) : null; } };
});

import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { loadCatalog, saveMaterial, type CatalogDeps } from '../catalog/repository';
import { loadQuotes, openScratchQuote, saveClient, saveDraft, type QuoteRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { UnlinkedTransport } from '../sync/http-transport';
import type { NewClientDraft } from '../quote/newClient';
import { ClientStep } from './ClientStep';

// ── DOM falso mínimo, como OrderWizard.save.test.ts: los dobles no dibujan nodos, solo hace falta que react-dom monte.
function makeNode(nodeType: number, tagName = ''): Record<string, any> {
  const node: Record<string, any> = {
    nodeType, tagName, childNodes: [], style: {}, namespaceURI: 'http://www.w3.org/1999/xhtml', ownerDocument: null, parentNode: null,
    appendChild(child: Record<string, any>) { child.parentNode = node; node.childNodes.push(child); return child; },
    insertBefore(child: Record<string, any>, before: Record<string, any> | null) {
      child.parentNode = node;
      const at = before ? node.childNodes.indexOf(before) : -1;
      if (at >= 0) node.childNodes.splice(at, 0, child); else node.childNodes.push(child);
      return child;
    },
    removeChild(child: Record<string, any>) { const at = node.childNodes.indexOf(child); if (at >= 0) node.childNodes.splice(at, 1); child.parentNode = null; return child; },
    addEventListener() {}, removeEventListener() {}, setAttribute() {}, removeAttribute() {},
  };
  return node;
}
const fakeDoc: Record<string, any> = {
  nodeType: 9, addEventListener() {}, removeEventListener() {},
  createElement: (tag: string) => Object.assign(makeNode(1, tag.toUpperCase()), { ownerDocument: fakeDoc }),
  createElementNS: (_ns: string, tag: string) => Object.assign(makeNode(1, tag.toUpperCase()), { ownerDocument: fakeDoc }),
  createTextNode: () => Object.assign(makeNode(3), { ownerDocument: fakeDoc }),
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
  globals.IS_REACT_ACT_ENVIRONMENT = previous.act;
  globals.document = previous.document;
  globals.window = previous.window;
});
afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = null;
});

// ── Una cotización lista para enviar, guardada de verdad, y la tarjeta montada sobre lo que el almacén tiene.
async function mount(memory: { form: NewClientDraft | null } = { form: null }) {
  const store = new MemoryRecordStore();
  let nextId = 0;
  const newId = () => `id-${++nextId}`;
  const deps: CatalogDeps = { store, engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId),
    author: 'uid-ficticio', now: () => new Date().toISOString(), newId };
  const rose = await saveMaterial(deps, null, { name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 1000, unitsPerPackage: 1,
    seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true });
  const catalog = await loadCatalog(store);
  const known = await saveClient(deps, null, { name: 'Lía Ficticia', channel: 'whatsapp', phone: '5550000001', notes: '' });
  if (known.status !== 'saved') throw new Error('sin clienta');
  const quote = await saveDraft(deps, openScratchQuote(catalog.materials, catalog.factors, [{ materialId: rose.id, qty: '12' }]));
  const first = await loadQuotes(store);
  const next: (string | null)[] = [];
  const control = { fail: false };
  function Session() {
    const [book, setBook] = useState(first);
    const api = { phase: 'lista', message: '', quoteData: book,
      change: async (task: (deps: CatalogDeps) => Promise<unknown>) => {
        if (control.fail) return null;
        const result = await task(deps);
        setBook(await loadQuotes(store));
        return result;
      } } as unknown as SessionApi;
    return createElement(ClientStep, { api, kept: memory.form, onKeep: (form: NewClientDraft | null) => { memory.form = form; }, quote: quote as QuoteRecord, backLabel: 'Receta', onBack() {}, onNext: (saved: QuoteRecord) => { next.push(saved.clientId); } });
  }
  root = createRoot(Object.assign(makeNode(1, 'DIV'), { ownerDocument: fakeDoc }));
  await act(async () => { root?.render(createElement(Session)); });
  const read = async () => { const book = await loadQuotes(store); return { clients: book.clients, quote: book.quotes.find(({ id }) => id === quote.id)! }; };
  return { next, control, read, known: known.id };
}
const settle = async () => { for (let round = 0; round < 30; round += 1) await act(async () => { await Promise.resolve(); }); };
const press = async (list: Props[], match: (item: Props) => boolean) => {
  const item = list.find(match);
  if (!item) throw new Error(`No está. Hay: ${list.map((each) => each.label ?? each.title).join(' | ')}`);
  await act(async () => { item.onPress(); });
  await settle();
};
const button = (label: string) => press(ui.buttons, (item) => item.label === label);
const type = async (label: string, text: string) => { await act(async () => { ui.fields.find((field) => field.label === label)!.onChangeText(text); }); };

describe('¿Para quién?', () => {
  it('tocar a una clienta la guarda en la cotización y sigue', async () => {
    const screen = await mount();
    await press(ui.rows, (row) => row.title === 'Lía Ficticia');
    expect(screen.next).toEqual([screen.known]);
    expect((await screen.read()).quote.clientId).toBe(screen.known);
  });

  it('«Listo» guarda la clienta nueva y la vincula antes de cerrar', async () => {
    const screen = await mount();
    await button('Nueva clienta');
    await type('Nombre', 'Rosa Ficticia');
    await type('Teléfono', '5550001234');
    await button('Listo');
    const saved = await screen.read();
    const rosa = saved.clients.find(({ name }) => name === 'Rosa Ficticia');
    expect(rosa?.phone).toContain('5550001234');
    expect(saved.quote.clientId).toBe(rosa!.id);
    expect(screen.next).toEqual([rosa!.id]);
    expect(ui.open).toBe(false);
  });

  it('si no se pudo guardar, la hoja sigue abierta con lo escrito y lo dice', async () => {
    const screen = await mount();
    screen.control.fail = true;
    await button('Nueva clienta');
    await type('Nombre', 'Rosa Ficticia');
    await type('Teléfono', '5550001234');
    await button('Listo');
    expect(ui.open).toBe(true);
    expect(screen.next).toEqual([]);
    expect(ui.fields.map((field) => field.value)).toEqual(['Rosa Ficticia', '5550001234']);
    expect(ui.fields[1]!.error).toContain('Lo que escribiste sigue aquí');
    // Y al quitarse el problema, el mismo botón la guarda.
    screen.control.fail = false;
    await button('Listo');
    expect(screen.next).toHaveLength(1);
  });

  it('un teléfono que ya es de alguien ofrece su ficha en vez de repetirla', async () => {
    const screen = await mount();
    await button('Nueva clienta');
    await type('Nombre', 'Otra Ficticia');
    await type('Teléfono', '5550000001');
    expect(ui.buttons.some((item) => item.label === 'Listo')).toBe(false);
    await button('Usar la ficha de Lía Ficticia');
    expect(screen.next).toEqual([screen.known]);
    expect((await screen.read()).clients).toHaveLength(1);
  });

  it('lo escrito en «Nueva clienta» sigue ahí al ir a la receta y volver', async () => {
    const memory = { form: null as NewClientDraft | null };
    await mount(memory);
    await button('Nueva clienta');
    await type('Nombre', 'Rosa Ficticia');
    await type('Teléfono', '555000');
    await act(async () => { ui.close!(); });
    await act(async () => root?.unmount());
    root = null;
    await mount(memory);
    await button('Nueva clienta');
    expect(ui.fields.map((field) => field.value)).toEqual(['Rosa Ficticia', '555000']);
  });

  it('«Después» sigue sin clienta y la cotización queda guardada', async () => {
    const screen = await mount();
    await button('Después');
    expect(screen.next).toEqual([null]);
    expect((await screen.read()).quote.clientId).toBeNull();
  });
});
