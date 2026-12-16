// Apartar en tres pasos (#416, F3): las pantallas montadas de verdad (react-dom/client sobre un DOM falso) y recorridas
// como la florista, del día al anticipo. Se lee lo que llega a `convertOrder`. Los componentes del sistema son dobles que
// guardan sus props por etiqueta; los datos son ficticios.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, createElement, useState, type ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

type Props = Record<string, any>;
const ui = vi.hoisted(() => {
  const state = {
    chips: new Map<string, Record<string, any>>(),
    fields: new Map<string, Record<string, any>>(),
    segmented: new Map<string, Record<string, any>>(),
    /** Los grupos de opciones (`accessibilityRole="radiogroup"`): qué componente los dibuja y con qué estilo. */
    groups: new Map<string, { component: string; style: Record<string, unknown> }>(),
    topBar: null as Record<string, any> | null,
    calendar: null as Record<string, any> | null,
    days: null as Record<string, any> | null,
    /** Dónde se dibuja cada cosa: dentro del ScrollView o no, y bajo qué testID. Lo crea el doble de react-native. */
    place: null as unknown as import('react').Context<{ scroll: boolean; ids: string[] }>,
    notices: [] as Record<string, any>[],
    texts: [] as string[],
    footer: null as Record<string, any> | null,
    reread: null as Record<string, any> | null,
    back: null as (() => void) | null,
    // useBack corre una vez en el cuerpo de la pantalla, antes que sus hijos: cada render empieza con el registro limpio.
    reset() {
      state.chips.clear(); state.fields.clear(); state.segmented.clear(); state.groups.clear();
      state.topBar = null; state.notices = []; state.texts = []; state.footer = null; state.calendar = null; state.days = null; state.reread = null;
    },
  };
  return state;
});

const { textOf } = vi.hoisted(() => {
  const textOf = (children: unknown): string => Array.isArray(children) ? children.map(textOf).join('') : children == null || children === false ? '' : String(children);
  return { textOf };
});

vi.mock('react-native', async () => {
  const { createContext, createElement: h, useContext } = await import('react');
  ui.place = createContext({ scroll: false as boolean, ids: [] as string[] });
  const flat = (style: unknown): Record<string, unknown> => Array.isArray(style) ? Object.assign({}, ...style.map(flat)) : style && typeof style === 'object' ? style as Record<string, unknown> : {};
  const box = (component: string) => (props: Props) => {
    const where = useContext(ui.place);
    if (props.accessibilityRole === 'radiogroup') {
      ui.groups.set(props.accessibilityLabel, { component: props.horizontal ? component + ' horizontal' : component, style: flat(props.contentContainerStyle ?? props.style) });
    }
    const next = { scroll: where.scroll || component === 'ScrollView', ids: props.testID ? [...where.ids, props.testID] : where.ids };
    return h(ui.place.Provider, { value: next }, props.children);
  };
  return {
  StyleSheet: { create: <T,>(styles: T) => styles },
  View: box('View'),
  ScrollView: box('ScrollView'),
  Text: ({ children }: { children?: ReactNode }) => { ui.texts.push(textOf(children)); return null; },
  };
});
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id-ficticio' }));
vi.mock('../platform/haptics', () => ({ successHaptic() {} }));
vi.mock('../platform/sounds', () => ({ playSound() {} }));
vi.mock('./kit', async () => {
  const { useContext } = await import('react');
  return {
    useBack: (fn: () => void) => { ui.reset(); ui.back = fn; },
    Notice: ({ children }: Props) => { ui.notices.push({ text: textOf(children), where: useContext(ui.place) }); return null; },
    Body: ({ children }: Props) => { ui.texts.push(textOf(children)); return null; },
    Button: (props: Props) => { ui.reread = props; return null; },
  };
});
vi.mock('./system/TopBar', () => ({ TopBar: (props: Props) => { ui.topBar = props; return null; } }));
vi.mock('./system/CalendarPicker', () => ({
  CalendarPicker: (props: Props) => { ui.calendar = props; return null; },
  DayChips: (props: Props) => { ui.days = props; return null; },
}));
vi.mock('./system/tokens', () => ({ spacing: new Proxy({}, { get: () => 8 }) }));
vi.mock('./system/SystemProvider', () => ({
  SystemProvider: ({ children }: { children?: ReactNode }) => children ?? null,
  useSystem: () => ({ c: new Proxy({}, { get: () => '#000' }), t: new Proxy({}, { get: () => ({}) }) }),
}));
vi.mock('./system/Chips', () => ({
  Chip: (props: Props) => { ui.chips.set(props.label, props); return null; },
  Segmented: (props: Props) => { ui.segmented.set(props.label, props); return null; },
}));
vi.mock('./system/TextField', () => ({ SystemField: (props: Props) => { ui.fields.set(props.label, props); return null; } }));
vi.mock('./system/ActionFooter', () => ({ ActionFooter: (props: Props) => { ui.footer = props; return null; } }));
vi.mock('./system/Notice', async () => {
  const { useContext } = await import('react');
  return { Notice: (props: Props) => { ui.notices.push({ ...props, where: useContext(ui.place) }); return null; } };
});
vi.mock('../order/repository', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../order/repository')>()),
  convertOrder: vi.fn(async (_deps: unknown, orderId: string) => ({ id: orderId, folio: 'L0-ficticio' })),
}));

import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { useReserveDrafts } from '../nav/reserveDrafts';
import { convertOrder, type DeliveryInput } from '../order/repository';
import { REFRESH_FAILED } from '../shell/session-action';
import type { SessionApi } from '../shell/useSession';
import type { ReserveDraft } from './orderReserveView';
import { ReserveDay, ReserveDelivery, ReserveDeposit } from './ReserveSteps';

const convert = vi.mocked(convertOrder);
// Martes 15 de diciembre de 2026, mediodía en la tienda.
const NOW = new Date('2026-12-15T18:00:00Z');
const quote = { id: 'cot-aceptada', status: 'aceptada', clientId: 'cli-1', modelId: null, title: 'Ramo Primaveral', finalPriceCents: 108000, lines: [] };
const secondQuote = { ...quote, id: 'otra-cot-aceptada', title: 'Otro ramo' };
const shift = { id: 'turno-tarde', label: 'Tarde', start: '11:30', end: '14:30', weekdays: [0, 1, 2, 3, 4, 5, 6] };
const zone = { id: 'zona-centro', name: 'Centro', suggestedCents: 8000 };

// ── DOM falso mínimo, como OrdersComponents.test.ts: los dobles no dibujan nodos, solo hace falta que react-dom monte.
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
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  convert.mockClear();
});
afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = null;
  vi.useRealTimers();
});

// ── Montar y manejar la pantalla.
async function mount({ depositPercent = 50, shareDepositPercent, change }: {
  depositPercent?: number; shareDepositPercent?: number; change?: SessionApi['change'];
} = {}) {
  const onBack = vi.fn();
  const onSaved = vi.fn();
  let gestureEnabled = true;
  const onSavingChange = vi.fn((saving: boolean) => { gestureEnabled = !saving; });
  let open: (id: string) => void;
  let edgeBack: () => void;
  // Los pasos se desmontan al salir. La captura vive en el mismo hook que usa el navegador.
  function Flow({ api }: { api: SessionApi }) {
    const [step, setStep] = useState(0);
    const [quoteId, setQuoteId] = useState<string | null>(quote.id);
    const reserve = useReserveDrafts();
    open = (id) => { setQuoteId(id); setStep(0); };
    edgeBack = () => { if (gestureEnabled) setStep((current) => Math.max(0, current - 1)); };
    if (quoteId === null) return null;
    const leave = () => { onBack(); setQuoteId(null); };
    const props = { api, source: { kind: 'quote' as const, id: quoteId }, backLabel: 'Atrás', draft: reserve.get(quoteId),
      onDraft: (next: Partial<ReserveDraft>) => reserve.update(quoteId, next), onBack: () => (step === 0 ? leave() : setStep(step - 1)) };
    return step === 0 ? createElement(ReserveDay, { ...props, onNext: () => setStep(1) })
      : step === 1 ? createElement(ReserveDelivery, { ...props, onNext: () => setStep(2) })
        : createElement(ReserveDeposit, { ...props, orderId: 'pedido-nuevo', onSavingChange, onSaved: (order) => { reserve.forget(quoteId); onSaved(order); } });
  }
  const api = {
    phase: 'lista', message: '', setMessage() {}, ordersEnabled: true, viewStale: false, busy: false, reread: async () => true, conflicts: [],
    change: change ?? vi.fn(async (task: (deps: unknown) => unknown) => task({ deps: 'ficticios' })),
    quoteData: { depositPercent, quotes: [{ ...quote, shareDepositPercent }, secondQuote], clients: [{ id: 'cli-1', name: 'Lía Ficticia' }] },
    orderData: { orders: [{ state: 'confirmado', deliveryDate: '2026-12-19' }, { state: 'cancelado', deliveryDate: '2026-12-19' }], payments: [], shifts: [shift], zones: [zone], noDeliveryDates: ['2026-12-25'] },
  } as unknown as SessionApi;
  const container = Object.assign(makeNode(1, 'DIV'), { ownerDocument: fakeDoc });
  root = createRoot(container);
  const draw = (current: SessionApi) => act(async () => {
    root?.render(createElement(Flow, { api: current }));
  });
  await draw(api);
  /** La sesión cambia (por ejemplo, su mensaje) y la pantalla se vuelve a dibujar con ella. */
  const rerender = (patch: Partial<SessionApi>) => draw({ ...api, ...patch } as SessionApi);
  return { api, onBack, onSaved, rerender, onSavingChange,
    reopen: (id: string) => act(async () => { open(id); }),
    edgeBack: () => act(async () => { edgeBack(); }),
  };
}
function chip(label: string) {
  const found = ui.chips.get(label);
  if (!found) throw new Error(`No está el chip «${label}». Hay: ${[...ui.chips.keys()].join(' | ')}`);
  return found;
}
function field(label: string) {
  const found = ui.fields.get(label);
  if (!found) throw new Error(`No está el campo «${label}».`);
  return found;
}
const tap = (label: string) => act(async () => { chip(label).onPress(); });
const write = (label: string, text: string) => act(async () => { field(label).onChangeText(text); });
const blur = (label: string) => act(async () => { field(label).onBlur?.(); });
const deliver = () => act(async () => { ui.segmented.get('Entrega')!.onChange('envio'); });
const press = () => act(async () => { await ui.footer!.action.onPress(); });
const day = (date: string) => act(async () => { ui.calendar!.onChange(date); });
const answer = (value: 'si' | 'no') => act(async () => { [...ui.segmented.values()][0]!.onChange(value); });
const back = () => act(async () => { ui.back!(); });
const has = (text: string) => ui.texts.some((line) => line.includes(text));
const notices = () => ui.notices.map(({ text }) => text as string);
/** Hasta el anticipo, recogiendo en la tienda. */
const toDeposit = async (date = '2026-12-19') => { await day(date); await press(); await press(); };
const reason = () => ui.footer!.action.reason ?? null;
const saved = (): DeliveryInput => {
  expect(convert).toHaveBeenCalledTimes(1);
  return convert.mock.calls[0]![3] as DeliveryInput;
};
const selected = () => [...ui.chips.values()].filter((props) => props.selected).map((props) => props.label as string);

describe('paso 7 · cuándo', () => {
  it('el calendario dice cuántos pedidos hay y apaga los días sin envío; sin día no deja seguir', async () => {
    await mount();
    expect(reason()).toBe('Elige el día');
    expect(ui.calendar).toMatchObject({ today: '2026-12-15', min: '2026-12-15', counts: { '2026-12-19': 1 } });
    expect(ui.calendar!.noDelivery('2026-12-25')).toBe(true);
    expect(ui.calendar!.noDelivery('2026-12-19')).toBe(false);
    await day('2026-12-19');
    expect(has('Sábado 19 de diciembre')).toBe(true);
    expect(has('Ya hay 1 pedido ese día.')).toBe(true);
    expect(notices()).toEqual([]);
    expect(reason()).toBeNull();
  });

  it('con menos de 48 horas avisa y deja seguir; un día sin envío también', async () => {
    await mount();
    await day('2026-12-16');
    expect(notices()).toEqual(['Faltan menos de 48 horas para la entrega.']);
    expect(reason()).toBeNull();
    await day('2026-12-25');
    expect(notices()).toEqual(['Ese día no hay envíos. Puede recoger en la tienda.']);
    expect(reason()).toBeNull();
  });
});

describe('paso 8 · cómo se entrega', () => {
  it('en tienda no pide domicilio y entiende la hora como se dice', async () => {
    await mount();
    await day('2026-12-19');
    await press();
    expect([...ui.fields.keys()]).toEqual(['Hora (opcional)', 'Si recoge otra persona, ¿quién? (opcional)', 'Mensaje para la tarjeta (opcional)']);
    await write('Hora (opcional)', 'en la tarde');
    expect(reason()).toBe('Revisa la hora');
    await write('Hora (opcional)', '5:30 pm');
    await write('Si recoge otra persona, ¿quién? (opcional)', 'Ana Ficticia');
    await press();
    await answer('no');
    await press();
    expect(saved()).toMatchObject({ modality: 'recoleccion', deliveryTime: '17:30', pickupByOther: true, recipientName: 'Ana Ficticia', shippingCents: 0 });
  });

  it('a domicilio pide turno y calle; el envío se suma a lo que falta y no al anticipo', async () => {
    await mount();
    await day('2026-12-19');
    await press();
    await deliver();
    expect(reason()).toBe('Elige el turno');
    await tap('Tarde');
    expect(reason()).toBe('Escribe la calle');
    await write('Calle, número y colonia', 'Calle Ficticia 12, Centro');
    await tap('Centro');
    expect(field('Costo del envío').value).toBe('80.00');
    await press();
    expect(has('Lía debe dar $540.00')).toBe(true);
    await answer('si');
    expect(chip('Anticipo').detail).toBe('$540.00');
    await tap('Efectivo');
    expect(ui.footer).toMatchObject({ label: 'Falta', figure: '$620.00' });
    await press();
    expect(saved()).toMatchObject({ modality: 'envio', shiftId: 'turno-tarde', zoneId: 'zona-centro', shippingCents: 8000, address: 'Calle Ficticia 12, Centro',
      payment: { amountCents: 54000, method: 'efectivo', effectiveDate: '2026-12-15' } });
  });

  it('un día sin envíos lo dice y ofrece cambiarlo; cambiar el día quita el turno', async () => {
    await mount();
    await day('2026-12-25');
    await press();
    await deliver();
    expect(reason()).toBe('Ese día no hay envíos');
    await act(async () => { ui.notices.at(-1)!.action.onPress(); });
    await day('2026-12-19');
    await press();
    await tap('Tarde');
    await back();
    await day('2026-12-20');
    await press();
    expect(selected()).toEqual([]);
  });

  it('quien recoge y quien recibe conservan sus nombres por separado al cambiar de modalidad', async () => {
    await mount();
    await day('2026-12-19');
    await press();
    await deliver();
    await tap('Tarde');
    await write('Quién recibe (opcional)', 'Ana Ficticia');
    const pickupLabel = 'Si recoge otra persona, ¿quién? (opcional)';
    const pickup = () => act(async () => { ui.segmented.get('Entrega')!.onChange('recoleccion'); });
    await pickup();
    expect(field(pickupLabel).value).toBe('');
    await write(pickupLabel, 'Luz Ficticia');
    await deliver();
    expect(field('Quién recibe (opcional)').value).toBe('Ana Ficticia');
    await pickup();
    expect(field(pickupLabel).value).toBe('Luz Ficticia');
    await write(pickupLabel, '');
    await press();
    await answer('no');
    await press();
    expect(saved()).toMatchObject({ modality: 'recoleccion', recipientName: '', pickupByOther: false });
  });

  it('un costo mal escrito no pasa como cero', async () => {
    await mount();
    await day('2026-12-19');
    await press();
    await deliver();
    await tap('Tarde');
    await write('Calle, número y colonia', 'Calle Ficticia 12');
    await write('Costo del envío', 'ochenta');
    expect(reason()).toBe('Revisa el costo del envío');
  });
});

describe('paso 9 · anticipo', () => {
  it('nadie contesta por ella: sin decir si lo recibió no aparta', async () => {
    await mount();
    await toDeposit();
    expect(reason()).toBe('Di si ya lo recibiste');
    expect(ui.segmented.get('¿Ya recibiste el anticipo?')!.value).toBeNull();
    await press();
    expect(convert).not.toHaveBeenCalled();
  });

  it('«Todavía no» aparta sin pago ni motivo', async () => {
    const { onSaved } = await mount();
    await toDeposit();
    await answer('no');
    expect(ui.footer).toMatchObject({ label: 'Falta', figure: '$1,080.00' });
    await press();
    expect(saved().payment).toBeUndefined();
    expect(saved().advanceReason).toBeUndefined();
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ id: 'pedido-nuevo' }));
  });

  it('«Ya lo recibí» pide la forma de pago y el día sin escribir', async () => {
    await mount();
    await toDeposit();
    await answer('si');
    expect(selected()).toEqual(['Anticipo']);
    expect(reason()).toBe('Elige cómo pagó');
    await tap('Transferencia');
    await act(async () => { ui.days!.onChange('2026-12-14'); });
    await press();
    expect(saved().payment).toEqual({ amountCents: 54000, method: 'transferencia', effectiveDate: '2026-12-14' });
  });

  it('«Todo» deja el pedido pagado; otra cantidad de más pide confirmarla, y cambiarla la vuelve a pedir', async () => {
    await mount();
    await toDeposit();
    await answer('si');
    await tap('Efectivo');
    await tap('Todo');
    expect(ui.footer).toMatchObject({ label: 'Pagado', figure: '$1,080.00' });
    await tap('Otra cantidad');
    expect(reason()).toBe('Escribe cuánto recibiste');
    await write('Cantidad recibida', '1100');
    expect(reason()).toBe('Confirma la cantidad de más');
    expect(notices()).toEqual(['Es más de lo que falta: quedan $20.00 a favor de la clienta.']);
    await act(async () => { ui.notices.at(-1)!.action.onPress(); });
    expect(reason()).toBeNull();
    await write('Cantidad recibida', '1200');
    expect(reason()).toBe('Confirma la cantidad de más');
    await write('Cantidad recibida', '300');
    await press();
    expect(saved().payment).toMatchObject({ amountCents: 30000 });
  });

  it('una cotización sin anticipo no lo inventa: «Todavía no» guarda por qué, y recibido se elige cuánto', async () => {
    await mount({ shareDepositPercent: 0 });
    await toDeposit();
    expect(has('¿Ya pagó algo?')).toBe(true);
    await answer('si');
    expect(selected()).toEqual([]);
    expect(reason()).toBe('Escribe cuánto recibiste');
    await answer('no');
    await press();
    expect(saved()).toMatchObject({ advanceReason: 'La cotización no pide anticipo', payment: undefined });
  });

  it('con 100 % el anticipo es «Todo», sin dos fichas iguales', async () => {
    await mount({ shareDepositPercent: 100 });
    await toDeposit();
    await answer('si');
    expect([...ui.chips.keys()].slice(0, 2)).toEqual(['Todo', 'Otra cantidad']);
    expect(selected()).toEqual(['Todo']);
    await tap('Efectivo');
    await press();
    expect(saved().payment).toMatchObject({ amountCents: 108000 });
  });

  it('con 100 % recibido en tienda, añadir envío conserva el anticipo y deja el envío por cobrar', async () => {
    await mount({ shareDepositPercent: 100 });
    await toDeposit();
    await answer('si');
    expect(selected()).toEqual(['Todo']);
    await tap('Transferencia');
    await back();
    await deliver();
    await tap('Tarde');
    await write('Calle, número y colonia', 'Calle Ficticia 12');
    await tap('Centro');
    await press();
    expect(chip('Anticipo').detail).toBe('$1,080.00');
    expect(chip('Todo').detail).toBe('$1,160.00');
    expect(selected()).toEqual(['Anticipo', 'Transferencia']);
    expect(ui.footer).toMatchObject({ label: 'Falta', figure: '$80.00' });
    await press();
    expect(saved()).toMatchObject({ shippingCents: 8000, payment: { amountCents: 108000 } });
  });

  it('si cambia el precio del envío después de elegir «Todo», conserva las cifras recibidas', async () => {
    await mount();
    await day('2026-12-19');
    await press();
    await deliver();
    await tap('Tarde');
    await write('Calle, número y colonia', 'Calle Ficticia 12');
    await tap('Centro');
    await press();
    await answer('si');
    await tap('Todo');
    await tap('Efectivo');
    expect(ui.footer).toMatchObject({ label: 'Pagado', figure: '$1,160.00' });
    await back();
    await write('Costo del envío', '40');
    await press();
    expect(reason()).toBe('Confirma la cantidad de más');
    expect(notices()).toContain('Es más de lo que falta: quedan $40.00 a favor de la clienta.');
    await press();
    expect(convert).not.toHaveBeenCalled();
    await back();
    await write('Costo del envío', '120');
    await press();
    expect(selected()).toEqual(['Otra cantidad', 'Efectivo']);
    expect(field('Cantidad recibida').value).toBe('1,160.00');
    expect(ui.footer).toMatchObject({ label: 'Falta', figure: '$40.00' });
    await press();
    expect(saved()).toMatchObject({ shippingCents: 12000, payment: { amountCents: 116000 } });
  });

  it('regresar conserva todo, y el doble toque guarda una sola vez', async () => {
    let finish: (() => void) | null = null;
    const change = vi.fn((task: (deps: unknown) => unknown) => new Promise((resolve) => { finish = () => resolve(task({})); })) as unknown as SessionApi['change'];
    await mount({ change });
    await toDeposit();
    await answer('si');
    await tap('Efectivo');
    await back();
    await back();
    expect(ui.calendar!.value).toBe('2026-12-19');
    await press();
    await press();
    expect(selected()).toEqual(['Anticipo', 'Efectivo']);
    await act(async () => { ui.footer!.action.onPress(); ui.footer!.action.onPress(); });
    await back();
    expect(ui.segmented.has('¿Ya recibiste el anticipo?')).toBe(true);
    await act(async () => { finish?.(); });
    expect(convert).toHaveBeenCalledTimes(1);
  });

  it('el gesto del borde se bloquea mientras se guarda y se habilita tras un fallo', async () => {
    let finish: (() => void) | undefined;
    const change = vi.fn(() => new Promise((resolve) => { finish = () => resolve(null); })) as unknown as SessionApi['change'];
    const { edgeBack, onSavingChange, onSaved } = await mount({ change });
    await toDeposit();
    await answer('no');
    await press();
    expect(onSavingChange).toHaveBeenLastCalledWith(true);
    await edgeBack();
    expect(ui.footer!.action.label).toBe('Apartar');
    await act(async () => { finish?.(); });
    expect(onSavingChange.mock.calls).toEqual([[true], [false]]);
    expect(onSaved).not.toHaveBeenCalled();
    await edgeBack();
    expect(ui.segmented.has('Entrega')).toBe(true);
  });

  it('la ruta conecta el guardado con el gesto de la pila nativa', () => {
    const navigator = readFileSync(join(__dirname, '../nav/Navigator.tsx'), 'utf8');
    expect(navigator).toContain('onSavingChange={(saving) => navigation.setOptions({ gestureEnabled: !saving })}');
  });

  it('salir de Apartar y guardar otra cotización conserva la captura de la primera', async () => {
    const { onBack, reopen } = await mount();
    await day('2026-12-19');
    await press();
    await write('Hora (opcional)', '5 pm');
    await press();
    await answer('si');
    await tap('Efectivo');
    await back();
    await back();
    await back();
    expect(onBack).toHaveBeenCalledTimes(1);
    await reopen(quote.id);
    expect(ui.calendar!.value).toBe('2026-12-19');
    await back();
    await reopen(secondQuote.id);
    expect(ui.calendar!.value).toBeNull();
    await toDeposit('2026-12-20');
    await answer('no');
    await press();
    expect(convert.mock.calls[0]![2]).toMatchObject({ id: secondQuote.id });
    await reopen(quote.id);
    expect(ui.calendar!.value).toBe('2026-12-19');
    await press();
    expect(field('Hora (opcional)').value).toBe('5 pm');
    await press();
    expect(selected()).toEqual(['Anticipo', 'Efectivo']);
    await reopen(secondQuote.id);
    expect(ui.calendar!.value).toBeNull();
  });

  it('si pasa la medianoche con hoy elegido, no guarda con un día pasado', async () => {
    await mount();
    await toDeposit('2026-12-15');
    await answer('no');
    vi.setSystemTime(new Date('2026-12-16T18:00:00Z'));
    await press();
    expect(convert).not.toHaveBeenCalled();
    expect(notices()).toContain('Ese día ya pasó. Regresa y elige otro.');
  });

  it.each([false, true])('tras medianoche conserva el día del pago (tocó Hoy: %s)', async (choseToday) => {
    await mount();
    await toDeposit();
    await answer('si');
    expect(ui.days!.value).toBe('2026-12-15');
    if (choseToday) await act(async () => { ui.days!.onChange('2026-12-15'); });
    await tap('Efectivo');
    vi.setSystemTime(new Date('2026-12-16T06:01:00Z'));
    await press();
    expect(saved().payment).toMatchObject({ effectiveDate: '2026-12-15' });
  });

  it('si no se pudo guardar, lo dice junto al botón y sigue ahí', async () => {
    const { rerender, onSaved } = await mount({ change: vi.fn(async () => null) as unknown as SessionApi['change'] });
    await toDeposit();
    await answer('no');
    await press();
    await rerender({ message: 'No pude guardar el pedido.' });
    expect(onSaved).not.toHaveBeenCalled();
    expect(ui.notices.find(({ text }) => text === 'No pude guardar el pedido.')?.where.scroll).toBe(false);
    expect(reason()).toBeNull();
  });

  it('la vista desactualizada mantiene un solo aviso y permite volver a leer sin perder la captura', async () => {
    const { rerender } = await mount();
    await toDeposit();
    await answer('no');
    const reread = vi.fn(async () => false);
    await rerender({ viewStale: true, message: REFRESH_FAILED, reread });
    expect(ui.notices.filter(({ text }) => text === REFRESH_FAILED)).toEqual([expect.objectContaining({ where: expect.objectContaining({ scroll: true }) })]);
    expect(ui.reread).toMatchObject({ label: 'Volver a leer', disabled: false });
    await act(async () => { ui.reread!.onPress(); });
    expect(reread).toHaveBeenCalledTimes(1);
    expect(has('No se pudo volver a leer. Prueba otra vez.')).toBe(true);
    expect(notices()).toContain(REFRESH_FAILED);
    await back();
    expect(notices()).toContain(REFRESH_FAILED);
    await rerender({ viewStale: false });
    expect(notices()).not.toContain(REFRESH_FAILED);
    await press();
    expect(ui.segmented.get('¿Ya recibiste el anticipo?')!.value).toBe('no');
  });

  it('si se pausan los pedidos durante Apartar, avisa e impide guardar', async () => {
    const { rerender } = await mount();
    await toDeposit();
    await answer('no');
    await rerender({ ordersEnabled: false });
    expect(notices()).toContain(ORDERS_PAUSED);
    expect(reason()).toBe('Los pedidos están en pausa');
    await press();
    expect(convert).not.toHaveBeenCalled();
  });
});
