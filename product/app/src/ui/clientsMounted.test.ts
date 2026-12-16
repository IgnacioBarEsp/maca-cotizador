// Clientas montada de verdad (#416, 5.2): la lista, la ficha y el formulario sobre un DOM falso, con el repositorio real en
// memoria. Los componentes del sistema son dobles que guardan sus props por etiqueta. Datos ficticios.
import { act, createElement, type ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

type Props = Record<string, any>;
const ui = vi.hoisted(() => {
  const kinds = ['rows', 'buttons', 'fields', 'chips', 'sheets', 'notices', 'empties'] as const;
  const maps = Object.fromEntries(kinds.map((kind) => [kind, new Map<string, Record<string, any>>()])) as Record<(typeof kinds)[number], Map<string, Record<string, any>>>;
  return {
    ...maps, texts: [] as string[], search: null as Record<string, any> | null, create: null as Record<string, any> | null, toasts: [] as { text: string }[],
    reset() { for (const kind of kinds) maps[kind].clear(); this.texts = []; this.create = null; },
  };
});
const opened = vi.hoisted(() => vi.fn(async (_url: string) => undefined));
const textOf = vi.hoisted(() => {
  const read = (children: unknown): string => Array.isArray(children) ? children.map(read).join('')
    : children == null || typeof children === 'boolean' ? '' : typeof children === 'object' ? read((children as { props?: { children?: unknown } }).props?.children) : String(children);
  return read;
});

vi.mock('react-native', async () => {
  const { createElement: h, Fragment } = await import('react');
  const box = ({ children }: Props) => h(Fragment, null, children);
  return {
    Platform: { OS: 'android' }, StyleSheet: { create: <T,>(styles: T) => styles }, Linking: { openURL: opened },
    View: box, ScrollView: box,
    FlatList: ({ data, renderItem, ListHeaderComponent, ListFooterComponent }: Props) => h(Fragment, null, ListHeaderComponent,
      data.map((item: { id: string }, index: number) => h(Fragment, { key: item.id }, renderItem({ item, index }))), ListFooterComponent),
    Text: ({ children }: Props) => { ui.texts.push(textOf(children).replace(/\u00a0/g, ' ')); return null; },
  };
});
vi.mock('react-native-svg', () => ({ default: () => null, Circle: () => null, Ellipse: () => null }));
vi.mock('lucide-react-native', () => ({ Plus: () => null, Phone: () => null, MessageCircle: () => null }));
vi.mock('./system/SystemProvider', () => ({ useSystem: () => ({ c: new Proxy({}, { get: () => '#000' }), t: new Proxy({}, { get: () => ({}) }), reduced: true, scheme: 'dia' }) }));
vi.mock('./system/Toast', () => ({ useReserveToastSpace: () => () => undefined, useToast: () => ({ show: (request: { text: string }) => ui.toasts.push(request) }) }));
vi.mock('./system/TopBar', () => ({ TopBar: ({ trailing }: Props) => trailing ?? null }));
vi.mock('./system/SearchField', () => ({ SystemSearch: (props: Props) => { ui.search = props; return null; }, SearchCreateRow: (props: Props) => { ui.create = props; return null; } }));
vi.mock('./system/Skeleton', () => ({ SkeletonRows: () => null }));
vi.mock('./system/EmptyState', () => ({ EmptyState: (props: Props) => { ui.empties.set(props.title, props); return null; } }));
vi.mock('./system/Notice', () => ({ Notice: (props: Props) => { ui.notices.set(props.text, props); return null; } }));
vi.mock('./system/ListRow', () => ({ ListRow: (props: Props) => { ui.rows.set(props.title, props); return null; } }));
vi.mock('./system/Button', () => ({ SystemButton: (props: Props) => { ui.buttons.set(props.label, props); return null; } }));
vi.mock('./system/Chips', () => ({ Chip: (props: Props) => { ui.chips.set(props.label, props); return null; } }));
vi.mock('./system/TextField', () => ({ SystemField: (props: Props) => { ui.fields.set(props.label, props); return null; } }));
vi.mock('./system/BottomSheet', async () => {
  const { createElement: h, Fragment } = await import('react');
  return { SystemSheet: (props: Props) => { if (!props.open) return null; ui.sheets.set(props.title, props); return h(Fragment, null, props.children, props.footer); } };
});

import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { CatalogDeps } from '../catalog/repository';
import { clientInputOf, loadQuotes, saveClient, type ClientInput } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { UnlinkedTransport } from '../sync/http-transport';
import { ClientaFormScreen } from './ClientaFormScreen';
import { ClientaScreen } from './ClientaScreen';
import { ClientsScreen } from './ClientsScreen';

/** Un taller en memoria con Rosa Linda Peña; `api.change` escribe de verdad y vuelve a leer. */
async function taller(orders: object[] = []) {
  const store = new MemoryRecordStore();
  let next = 0;
  const newId = () => `id-${++next}`;
  const deps: CatalogDeps = {
    store, newId, author: 'uid-ficticio', now: () => '2026-12-10T18:00:00.000Z',
    engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId),
  };
  const add = async (input: Partial<ClientInput>) => {
    const saved = await saveClient(deps, null, { ...clientInputOf(), ...input });
    if (saved.status !== 'saved') throw new Error('No se creó la ficha ficticia.');
    return saved.id;
  };
  const rosaId = await add({ name: 'Rosa Linda Peña', phone: '55 0000 0142', notes: 'Nota ficticia' });
  const api = {
    message: '', session: null, ordersEnabled: true, pending: 0, quoteData: await loadQuotes(store),
    orderData: { orders, payments: [], unreadableClientIds: new Set(), unreadableWithoutClient: false },
  } as unknown as { message: string; quoteData: Awaited<ReturnType<typeof loadQuotes>>; change: ReturnType<typeof vi.fn> };
  const reload = async () => { api.quoteData = await loadQuotes(store); };
  api.change = vi.fn(async (task: (value: CatalogDeps) => Promise<unknown>) => { const result = await task(deps); await reload(); return result; });
  const people = async () => (await loadQuotes(store)).clients;
  return { deps, add, reload, rosaId, people, api: api as unknown as SessionApi, data: api };
}

// ── DOM falso mínimo: los dobles no dibujan nodos, solo hace falta que react-dom monte.
function makeNode(nodeType: number, tagName = ''): Record<string, any> {
  const node: Record<string, any> = {
    nodeType, tagName, childNodes: [], style: {}, namespaceURI: 'http://www.w3.org/1999/xhtml', ownerDocument: null, parentNode: null,
    appendChild(child: Record<string, any>) { child.parentNode = node; node.childNodes.push(child); return child; },
    insertBefore(child: Record<string, any>) { child.parentNode = node; node.childNodes.push(child); return child; },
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
const previous = { act: globals.IS_REACT_ACT_ENVIRONMENT, document: globals.document, window: globals.window, raf: globals.requestAnimationFrame, caf: globals.cancelAnimationFrame };
let createRoot: (target: unknown) => { render(node: ReactNode): void; unmount(): void };
let root: { render(node: ReactNode): void; unmount(): void } | null = null;

beforeAll(async () => {
  globals.IS_REACT_ACT_ENVIRONMENT = true;
  globals.document = fakeDoc;
  globals.window = { document: fakeDoc, HTMLIFrameElement: function FakeIframe() {} };
  globals.requestAnimationFrame = (fn: () => void) => setTimeout(fn, 0);
  globals.cancelAnimationFrame = (id: ReturnType<typeof setTimeout>) => clearTimeout(id);
  const clientModule: string = 'react-dom/client';
  ({ createRoot } = await import(clientModule));
});
afterAll(() => {
  Object.assign(globals, { IS_REACT_ACT_ENVIRONMENT: previous.act, document: previous.document, window: previous.window, requestAnimationFrame: previous.raf, cancelAnimationFrame: previous.caf });
});
beforeEach(() => { opened.mockClear(); ui.toasts = []; });
afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = null;
});

/** Dibuja de nuevo desde cero, para que los mapas digan solo lo que está a la vista. */
let redraw: () => Promise<void> = async () => undefined;
async function mount(element: () => ReactNode) {
  root = createRoot(Object.assign(makeNode(1, 'DIV'), { ownerDocument: fakeDoc }));
  redraw = () => act(async () => { ui.reset(); root?.render(element()); });
  await redraw();
}
async function tap(props: Record<string, any> | undefined, what: string) {
  if (!props) throw new Error(`No está «${what}».`);
  await act(async () => { await props.onPress(); });
  await redraw();
}
const button = (label: string) => tap(ui.buttons.get(label), label);
const row = (label: string) => tap(ui.rows.get(label), label);
async function write(label: string, text: string) {
  const field = ui.fields.get(label);
  if (!field) throw new Error(`No está el campo «${label}».`);
  await act(async () => { field.onChangeText(text); });
  await redraw();
}


const on = { open: vi.fn(), add: vi.fn(), done: vi.fn(), dirty: vi.fn(), stay: vi.fn(), leave: vi.fn(), edit: vi.fn(), order: vi.fn(), quote: vi.fn(), newQuote: vi.fn() };
beforeEach(() => Object.values(on).forEach((spy) => spy.mockClear()));
const search = async (text: string) => { await act(async () => { ui.search!.onChangeText(text); }); await redraw(); };

describe('lista de Clientas montada', () => {
  const show = (api: SessionApi) => mount(() => createElement(ClientsScreen, { api, onOpen: on.open, onNew: on.add }));

  it('encuentra por nombre o por teléfono y abre la ficha', async () => {
    const shop = await taller();
    await shop.add({ name: 'Carmen Ficticia' });
    await shop.reload();
    await show(shop.api);
    expect([...ui.rows.keys()]).toEqual(['Carmen Ficticia', 'Rosa Linda Peña']);
    await search('0000 0142');
    expect([...ui.rows.keys()]).toEqual(['Rosa Linda Peña']);
    await row('Rosa Linda Peña');
    expect(on.open).toHaveBeenCalledWith(shop.rosaId);
  });

  it('a quien no está la agrega con lo que se buscó, sea nombre o teléfono', async () => {
    const shop = await taller();
    await show(shop.api);
    await search('Lía Ficticia');
    await tap(ui.create!, 'Crear');
    expect(on.add).toHaveBeenLastCalledWith({ name: 'Lía Ficticia', phone: '' });
    await search('55 0000 0199');
    await tap(ui.create!, 'Crear');
    expect(on.add).toHaveBeenLastCalledWith({ name: '', phone: '55 0000 0199' });
    await search('rosa linda pena');
    expect(ui.create).toBeNull();
    await button('Agregar clienta');
    expect(on.add).toHaveBeenLastCalledWith({ name: '', phone: '' });
  });

  it('sin clientas dice cómo empezar, con un solo botón', async () => {
    const shop = await taller();
    shop.data.quoteData = { ...shop.data.quoteData, clients: [] };
    await show(shop.api);
    expect(ui.empties.get('Aún no hay clientas')?.action.label).toBe('Agregar clienta');
    expect(ui.buttons.size).toBe(0);
  });
});

describe('ficha de la clienta montada', () => {
  const show = (shop: Awaited<ReturnType<typeof taller>>, id: string) => mount(() => createElement(ClientaScreen, {
    api: shop.api, client: shop.data.quoteData.clients.find((client) => client.id === id)!, backLabel: 'Clientas', onBack() {}, onEdit: on.edit,
    onOpenOrder: on.order, onOpenQuote: on.quote, onNewQuote: on.newQuote,
  }));

  it('con teléfono llama, y «Escribir» pregunta por dónde: no supone WhatsApp', async () => {
    const shop = await taller();
    await show(shop, shop.rosaId);
    expect(ui.texts).toContain('55 0000 0142');
    expect(ui.texts.join(' ')).not.toContain('WhatsApp');
    await button('Llamar');
    expect(opened).toHaveBeenLastCalledWith('tel:+525500000142');
    await button('Escribir');
    expect(opened).toHaveBeenCalledTimes(1);
    await row('Mensaje de texto');
    expect(opened).toHaveBeenLastCalledWith('sms:+525500000142');
    expect(ui.sheets.size).toBe(0);
  });

  it('si la florista anotó WhatsApp, «Escribir» lo abre directo; si no se pudo, lo dice', async () => {
    const shop = await taller();
    const id = await shop.add({ name: 'Carmen Ficticia', phone: '55 0000 0177', channel: 'whatsapp' });
    await shop.reload();
    await show(shop, id);
    expect(ui.texts).toContain('Te contacta por WhatsApp');
    opened.mockRejectedValueOnce(new Error('sin app'));
    await button('Escribir');
    expect(opened).toHaveBeenLastCalledWith('https://wa.me/525500000177');
    expect(ui.toasts).toEqual([{ text: 'No se pudo abrir el mensaje' }]);
  });

  it('sin teléfono, «Llamar» y «Escribir» se apagan y una línea dice por qué, con su arreglo', async () => {
    const shop = await taller();
    const id = await shop.add({ name: 'Carmen Ficticia' });
    await shop.reload();
    await show(shop, id);
    expect([ui.buttons.get('Llamar')?.disabled, ui.buttons.get('Escribir')?.disabled]).toEqual([true, true]);
    await tap(ui.notices.get('Falta su teléfono para llamarle o escribirle.')?.action, 'Agregar');
    expect(on.edit).toHaveBeenCalled();
  });

  it('sus pedidos dicen qué fue y cuándo, sin importes ni estados (C-04); los de más esperan en «Ver los 7 pedidos»', async () => {
    const shop = await taller(Array.from({ length: 7 }, (_, index) => ({
      id: `p${index}`, clientId: 'id-1', quoteId: null, practice: false, state: 'entregado', description: `Ramo ficticio ${index}`, totalCents: 68000, createdAt: `2026-12-0${index + 1}T18:00:00Z`,
    })));
    const real = shop.data as unknown as { orderData: { orders: { clientId: string }[] } };
    real.orderData.orders.forEach((order) => { order.clientId = shop.rosaId; });
    await show(shop, shop.rosaId);
    expect(ui.texts).toContain('Clienta de casa · 7 pedidos');
    const listed = () => [...ui.rows.keys()].filter((title) => title.startsWith('Ramo'));
    expect(listed()).toHaveLength(5);
    expect(listed()[0]).toBe('Ramo ficticio 6');
    expect(JSON.stringify([...ui.rows.values()].map(({ title, meta, value }) => [title, meta, value])) + ui.texts.join(' ')).not.toMatch(/\$|entregad|cancelad|saldo/i);
    await button('Ver los 7 pedidos');
    expect(listed()).toHaveLength(7);
    await row('Ramo ficticio 6');
    expect(on.order).toHaveBeenCalledWith('p6');
    await button('Nueva cotización');
    expect(on.newQuote).toHaveBeenCalled();
  });
});

describe('datos de la clienta, montados', () => {
  let leaving = false;
  beforeEach(() => { leaving = false; });
  const PHONE = 'Teléfono (opcional)';
  const show = async (shop: Awaited<ReturnType<typeof taller>>, start: { name?: string; phone?: string } = {}, id: string | null = null) => {
    const client = id ? shop.data.quoteData.clients.find((entry) => entry.id === id)! : null;
    await mount(() => createElement(ClientaFormScreen, {
      api: shop.api, client, start, backLabel: 'Clientas', onBack() {}, onDirtyChange: on.dirty, leaving, onStay: on.stay, onLeave: on.leave, onOpen: on.open, onDone: on.done,
    }));
  };

  it('nada se escribe hasta «Guardar», y dos toques crean una sola ficha con un canal sin suponer', async () => {
    const shop = await taller();
    await show(shop, { name: 'Lía Ficticia', phone: '55 0000 0199' });
    expect(on.dirty).toHaveBeenLastCalledWith(true);
    expect(shop.api.change).not.toHaveBeenCalled();
    const save = ui.buttons.get('Guardar')!;
    await act(async () => { await Promise.all([save.onPress(), save.onPress()]); });
    const people = await shop.people();
    expect(people).toHaveLength(2);
    expect(people.find(({ id }) => id === on.done.mock.calls[0]![0])).toMatchObject({ name: 'Lía Ficticia', phone: '+525500000199', channel: 'otro' });
    expect(on.done).toHaveBeenCalledTimes(1);
  });

  it('un teléfono que ya es de alguien nombra de quién y solo ofrece su ficha, sin mostrar sus datos', async () => {
    const shop = await taller();
    await show(shop, { name: 'Lía Ficticia', phone: '(55) 0000-0142' });
    expect(ui.rows.has('Ese teléfono ya es de Rosa Linda Peña')).toBe(true);
    expect(JSON.stringify([...ui.rows.values()])).not.toMatch(/\+52|Nota ficticia/);
    expect(ui.buttons.has('Guardar')).toBe(false);
    await button('Usar la ficha de Rosa Linda Peña');
    expect(on.done).toHaveBeenCalledWith(shop.rosaId);
    expect(shop.api.change).not.toHaveBeenCalled();
  });

  it('un teléfono que sin el «+» es de alguien avisa, y deja guardar un número de otro país', async () => {
    const shop = await taller();
    await show(shop, { name: 'Lía Ficticia', phone: '+55 0000 0142' });
    await row('Sin el «+», es el teléfono de Rosa Linda Peña');
    expect(on.open).toHaveBeenCalledWith(shop.rosaId);
    await button('Guardar');
    expect((await shop.people()).map(({ phone }) => phone).sort()).toEqual(['+525500000142', '+5500000142']);
  });

  it('un nombre igual avisa y deja guardar', async () => {
    const shop = await taller();
    await show(shop, { name: 'rosa linda peña' });
    await row('Ya tienes a Rosa Linda Peña');
    expect(on.open).toHaveBeenCalledWith(shop.rosaId);
    expect(ui.buttons.get('Guardar')?.disabled).toBe(false);
  });

  it('si la dueña del teléfono llega justo antes de guardar, no se crea la repetida', async () => {
    const shop = await taller();
    const known = shop.data.quoteData;
    shop.data.quoteData = { ...known, clients: [] };
    shop.data.change = vi.fn(async (task: (deps: CatalogDeps) => Promise<unknown>) => task(shop.deps));
    await show(shop, { name: 'Lía Ficticia', phone: '55 0000 0142' });
    await button('Guardar');
    expect(on.done).not.toHaveBeenCalled();
    expect(await shop.people()).toHaveLength(1);
    expect(ui.buttons.has('Usar la ficha de Rosa Linda Peña')).toBe(true);
  });

  it('sin nombre o con el teléfono a medias no se escribe, y el botón dice qué falta', async () => {
    const shop = await taller();
    await show(shop, { phone: '55 0000 0199' });
    expect(ui.buttons.get('Guardar')).toMatchObject({ disabled: true, reason: 'Escribe su nombre para guardarla.' });
    await write('Nombre', 'Lía Ficticia');
    for (const phone of ['55 00', '0000 0142', '55 0000 014', '55 0000 01421']) {
      await write(PHONE, phone);
      expect(ui.buttons.get('Guardar'), phone).toMatchObject({ disabled: true, reason: 'Completa el teléfono o déjalo vacío.' });
      // El error del campo espera a que se termine de escribir.
      expect(ui.fields.get(PHONE)?.error).toBeNull();
      await expect(saveClient(shop.deps, null, { ...clientInputOf(), name: 'Lía Ficticia', phone })).rejects.toThrow('Revisa el número de teléfono.');
    }
    await act(async () => { ui.fields.get(PHONE)!.onBlur(); });
    await redraw();
    expect(ui.fields.get(PHONE)?.error).toBe('Revisa el número o deja el campo vacío.');
  });

  it('editar guarda solo lo que cambió, y salir con cambios ofrece guardar', async () => {
    const shop = await taller();
    await show(shop, {}, shop.rosaId);
    expect(ui.buttons.get('Guardar')?.disabled).toBe(true);
    expect(ui.fields.get(PHONE)?.value).toBe('55 0000 0142');
    await tap(ui.chips.get('WhatsApp'), 'WhatsApp');
    leaving = true;
    await redraw();
    expect(ui.sheets.has('¿Guardar los cambios?')).toBe(true);
    await button('Guardar');
    expect(on.done).toHaveBeenCalledWith(shop.rosaId);
    expect((await shop.people())[0]).toMatchObject({ channel: 'whatsapp', phone: '+525500000142', notes: 'Nota ficticia' });
  });

  it('si alguien más cambió lo mismo, lo dice y no lo pisa hasta que se guarda otra vez', async () => {
    const shop = await taller();
    await show(shop, {}, shop.rosaId);
    await write('Nota (opcional)', 'Le gustan las peonías');
    await saveClient(shop.deps, shop.rosaId, { ...clientInputOf(shop.data.quoteData.clients[0]), notes: 'Le gustan los lirios' });
    await button('Guardar');
    expect(on.done).not.toHaveBeenCalled();
    expect(ui.notices.has('Alguien más cambió la nota mientras editabas. Si guardas otra vez, queda lo tuyo.')).toBe(true);
    expect((await shop.people())[0]?.notes).toBe('Le gustan los lirios');
    await button('Guardar');
    expect((await shop.people())[0]?.notes).toBe('Le gustan las peonías');
    expect(on.done).toHaveBeenCalledTimes(1);
  });
});
