// Apartar el pedido (P-52, QA m1 del #408): la pantalla montada de verdad (react-dom/client sobre un DOM falso) y
// manejada como la florista: chips, campos, la hoja de fecha y el botón del pie. Se lee lo que llega a `convertOrder`.
// Los componentes del sistema son dobles que guardan sus props por etiqueta; los datos son ficticios.
import { act, createElement, type ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

type Props = Record<string, any>;
const ui = vi.hoisted(() => {
  const state = {
    chips: new Map<string, Record<string, any>>(),
    fields: new Map<string, Record<string, any>>(),
    buttons: new Map<string, Record<string, any>>(),
    sheets: new Map<string, Record<string, any>>(),
    segmented: new Map<string, Record<string, any>>(),
    /** Los grupos de opciones (`accessibilityRole="radiogroup"`): qué componente los dibuja y con qué estilo. */
    groups: new Map<string, { component: string; style: Record<string, unknown> }>(),
    topBar: null as Record<string, any> | null,
    /** Dónde se dibuja cada cosa: dentro del ScrollView o no, y bajo qué testID. Lo crea el doble de react-native. */
    place: null as unknown as import('react').Context<{ scroll: boolean; ids: string[] }>,
    notices: [] as Record<string, any>[],
    texts: [] as string[],
    footer: null as Record<string, any> | null,
    confirm: null as Record<string, any> | null,
    back: null as (() => void) | null,
    // useBack corre una vez en el cuerpo de la pantalla, antes que sus hijos: cada render empieza con el registro limpio.
    reset() {
      state.chips.clear(); state.fields.clear(); state.buttons.clear(); state.sheets.clear(); state.segmented.clear(); state.groups.clear();
      state.topBar = null; state.notices = []; state.texts = []; state.footer = null; state.confirm = null;
    },
  };
  return state;
});

const { textOf, pass } = vi.hoisted(() => {
  const textOf = (children: unknown): string => Array.isArray(children) ? children.map(textOf).join('') : children == null || children === false ? '' : String(children);
  const pass = ({ children }: { children?: ReactNode }) => children ?? null;
  return { textOf, pass };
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
vi.mock('lucide-react-native', () => ({ Calendar: () => null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id-ficticio' }));
vi.mock('../platform/haptics', () => ({ successHaptic() {} }));
vi.mock('../platform/sounds', () => ({ playSound() {} }));
vi.mock('./kit', () => ({ useBack: (fn: () => void) => { ui.reset(); ui.back = fn; } }));
vi.mock('./quoteCardParts', () => ({ CardTopBar: (props: Props) => { ui.topBar = props; return null; } }));
vi.mock('./quoteScheme', () => ({ EDITOR_SCHEME: 'claro' }));
vi.mock('./StaleViewNotice', () => ({ StaleViewNotice: () => null, screenMessage: (message: string) => message }));
vi.mock('./system/tokens', () => ({ spacing: new Proxy({}, { get: () => 8 }) }));
// P-53 (5A): el papel es solo fondo; aquí basta con su contenido.
vi.mock('./system/Paper', async () => { const { createElement, Fragment } = await import('react'); return { Paper: ({ children }: { children?: unknown }) => createElement(Fragment, null, children as never) }; });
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
vi.mock('./system/Button', () => ({ SystemButton: (props: Props) => { ui.buttons.set(props.label, props); return null; } }));
vi.mock('./system/BottomSheet', async () => {
  const { createElement: h, Fragment } = await import('react');
  return { SystemSheet: (props: Props) => { ui.sheets.set(props.title, props); return h(Fragment, null, props.children, props.footer); } };
});
vi.mock('./system/ConfirmSheet', () => ({ ConfirmSheet: (props: Props) => { ui.confirm = props; return null; } }));
vi.mock('./system/Notice', async () => {
  const { useContext } = await import('react');
  return { Notice: (props: Props) => { ui.notices.push({ ...props, where: useContext(ui.place) }); return null; } };
});
vi.mock('./system/Surface', () => ({ Surface: pass }));
vi.mock('./system/Switch', () => ({ SystemSwitch: () => null }));
vi.mock('../order/repository', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../order/repository')>()),
  convertOrder: vi.fn(async (_deps: unknown, orderId: string) => ({ id: orderId, folio: 'L0-ficticio' })),
}));

import type { DeliveryInput } from '../order/repository';
import { convertOrder } from '../order/repository';
import type { SessionApi } from '../shell/useSession';
import { OrderWizard } from './OrderWizard';

const convert = vi.mocked(convertOrder);
// Martes 15 de diciembre de 2026, mediodía en la tienda.
const NOW = new Date('2026-12-15T18:00:00Z');
const quote = { id: 'cot-aceptada', status: 'aceptada', clientId: 'cli-1', modelId: null, title: 'Ramo Primaveral', finalPriceCents: 104000, lines: [] };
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
  const api = {
    phase: 'lista', message: '', setMessage() {}, ordersEnabled: true, viewStale: false, busy: false, reread: async () => true, conflicts: [],
    change: change ?? vi.fn(async (task: (deps: unknown) => unknown) => task({ deps: 'ficticios' })),
    quoteData: { depositPercent, quotes: [{ ...quote, shareDepositPercent }], clients: [{ id: 'cli-1', name: 'Lía Ficticia' }] },
    orderData: { orders: [], payments: [], shifts: [shift], zones: [zone], noDeliveryDates: [] },
  } as unknown as SessionApi;
  const container = Object.assign(makeNode(1, 'DIV'), { ownerDocument: fakeDoc });
  root = createRoot(container);
  const draw = (current: SessionApi) => act(async () => {
    root?.render(createElement(OrderWizard, { api: current, source: { kind: 'quote', id: quote.id }, orderId: 'pedido-nuevo', onBack, onSaved }));
  });
  await draw(api);
  /** La sesión cambia (por ejemplo, su mensaje) y la pantalla se vuelve a dibujar con ella. */
  const rerender = (patch: Partial<SessionApi>) => draw({ ...api, ...patch } as SessionApi);
  return { api, onBack, onSaved, rerender };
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
const save = () => act(async () => { await ui.footer!.action.onPress(); });
const reason = () => ui.footer!.action.reason ?? null;
const saved = (): DeliveryInput => {
  expect(convert).toHaveBeenCalledTimes(1);
  return convert.mock.calls[0]![3] as DeliveryInput;
};
const selected = () => [...ui.chips.values()].filter((props) => props.selected).map((props) => props.label as string);

describe('P-52 · lo que la pantalla de apartar manda a guardar', () => {
  it('no anota dinero hasta elegir la forma de pago, incluso con anticipo sugerido', async () => {
    const { onSaved } = await mount();
    expect(selected()).toEqual(['Anticipo 50 % · $520.00']);
    expect(reason()).toBe('Elige la fecha de entrega para apartar el pedido.');
    await tap('Mañana 16 dic');
    expect(reason()).toBe('Elige la forma de pago.');
    await save();
    expect(convert).not.toHaveBeenCalled();
    await tap('Efectivo');
    expect(reason()).toBeNull();
    expect(ui.footer!.action.label).toBe('Apartar con $520.00');
    await save();
    const input = saved();
    expect(convert.mock.calls[0]![1]).toBe('pedido-nuevo');
    expect(input).toMatchObject({ modality: 'recoleccion', deliveryDate: '2026-12-16', shippingCents: 0, advanceReason: undefined });
    expect(input.payment).toEqual({ amountCents: 52000, method: 'efectivo', effectiveDate: '2026-12-15' });
    expect(onSaved).toHaveBeenCalledTimes(1);
  });

  it('«Otro importe» guarda lo escrito, no el sugerido, con la forma de pago elegida', async () => {
    await mount();
    await tap('Hoy 15 dic');
    await tap('Otro importe');
    expect(reason()).toBe('Escribe el importe del anticipo.');
    await save();
    expect(convert).not.toHaveBeenCalled();
    await write('Importe del anticipo', '300');
    await blur('Importe del anticipo');
    expect(field('Importe del anticipo').value).toBe('300.00');
    await tap('Transferencia');
    expect(reason()).toBeNull();
    expect(ui.footer!.action.label).toBe('Apartar con $300.00');
    await save();
    expect(saved().payment).toEqual({ amountCents: 30000, method: 'transferencia', effectiveDate: '2026-12-15' });
  });

  it('«Todo» guarda el total completo', async () => {
    await mount();
    await tap('Hoy 15 dic');
    await tap('Todo · $1,040.00');
    await tap('Tarjeta');
    expect(ui.footer!.label).toBe('Quedará pagado');
    await save();
    expect(saved().payment?.amountCents).toBe(104000);
  });

  it('a domicilio pide turno y domicilio; la zona pone su costo y el envío se suma al total guardado', async () => {
    await mount({ depositPercent: 75, shareDepositPercent: 50 });
    await tap('Mañana 16 dic');
    await deliver();
    expect(reason()).toBe('Elige el turno de envío.');
    await tap('Tarde');
    expect(reason()).toBe('Escribe el domicilio de entrega.');
    await save();
    expect(convert).not.toHaveBeenCalled();
    await write('Domicilio de entrega', 'Calle Ficticia 12, Centro');
    await tap('Transferencia');
    expect(reason()).toBeNull();
    await write('Costo del envío', 'veinte');
    expect(reason()).toBe('Revisa el costo del envío.');
    expect(field('Costo del envío').error).toBe('Escribe el costo como 20.00.');
    await save();
    expect(convert).not.toHaveBeenCalled();
    await tap('Centro');
    expect(field('Costo del envío').value).toBe('80.00');
    expect(reason()).toBeNull();
    expect(selected()).toContain('Anticipo 50 % · $520.00');
    expect(ui.chips.has('Todo · $1,120.00')).toBe(true);
    expect(ui.footer!.figure).toBe('$600.00');
    await save();
    const input = saved();
    expect(input).toMatchObject({
      modality: 'envio', deliveryDate: '2026-12-16', shiftId: 'turno-tarde', zoneId: 'zona-centro', shippingCents: 8000, address: 'Calle Ficticia 12, Centro',
    });
    expect(input.payment).toEqual({ amountCents: 52000, method: 'transferencia', effectiveDate: '2026-12-15' });
  });

  it('cambiar la fecha borra el turno elegido', async () => {
    await mount();
    await tap('Mañana 16 dic');
    await deliver();
    await tap('Tarde');
    expect(chip('Tarde').selected).toBe(true);
    await tap('Jue 17 dic');
    expect(chip('Tarde').selected).toBe(false);
    expect(reason()).toBe('Elige el turno de envío.');
  });

  it('«Sin anticipo» sin motivo queda apagado; con motivo guarda el motivo y ningún pago; «Forma de pago» se va', async () => {
    await mount();
    await tap('Hoy 15 dic');
    expect(ui.chips.has('Efectivo')).toBe(true);
    await tap('Sin anticipo');
    expect(ui.chips.has('Efectivo')).toBe(false);
    expect(ui.texts).not.toContain('Forma de pago');
    expect(ui.footer!.action.label).toBe('Apartar sin anticipo');
    expect(reason()).toBe('Escribe el motivo para apartar sin anticipo.');
    await save();
    expect(convert).not.toHaveBeenCalled();
    await write('Motivo para apartar sin anticipo · obligatorio', '   ');
    expect(reason()).toBe('Escribe el motivo para apartar sin anticipo.');
    await write('Motivo para apartar sin anticipo · obligatorio', 'Clienta frecuente');
    expect(reason()).toBeNull();
    await save();
    const input = saved();
    expect(input.advanceReason).toBe('Clienta frecuente');
    expect(input.payment).toBeUndefined();
  });

  it('descarta la forma anterior al pasar por «Sin anticipo»', async () => {
    await mount();
    await tap('Hoy 15 dic');
    await tap('Transferencia');
    await tap('Sin anticipo');
    await tap('Anticipo 50 % · $520.00');
    expect(chip('Transferencia').selected).toBe(false);
    expect(reason()).toBe('Elige la forma de pago.');
    await save();
    expect(convert).not.toHaveBeenCalled();
  });

  it('un importe de más pide «Sí, anotar de más» antes de guardar, y cambiarlo vuelve a pedirlo', async () => {
    await mount();
    await tap('Hoy 15 dic');
    await tap('Otro importe');
    await write('Importe del anticipo', '1500');
    await tap('Depósito');
    expect(reason()).toBe('Confirma el importe de más.');
    const extra = () => ui.notices.find((notice) => notice.action?.label === 'Sí, anotar de más');
    expect(extra()?.text).toBe('Es más de lo que falta: quedan $460.00 a favor de la clienta.');
    await save();
    expect(convert).not.toHaveBeenCalled();
    await act(async () => { extra()!.action.onPress(); });
    expect(reason()).toBeNull();
    await write('Importe del anticipo', '1600');
    expect(reason()).toBe('Confirma el importe de más.');
    await act(async () => { extra()!.action.onPress(); });
    await save();
    expect(saved().payment?.amountCents).toBe(160000);
  });

  it('«Otra fecha…»: una fecha pasada da error y no se toma; una futura queda elegida y se guarda', async () => {
    await mount();
    expect(chip('Otra fecha…').selected).toBe(false);
    await tap('Otra fecha…');
    expect(ui.sheets.get('Otra fecha de entrega')!.open).toBe(true);
    await write('Fecha de entrega', '10 de diciembre');
    await act(async () => { ui.buttons.get('Listo')!.onPress(); });
    expect(field('Fecha de entrega').error).toBe('Elige una fecha de entrega de hoy en adelante.');
    expect(ui.sheets.get('Otra fecha de entrega')!.open).toBe(true);
    expect(reason()).toBe('Elige la fecha de entrega para apartar el pedido.');
    expect(selected().filter((label) => /dic|fecha/.test(label))).toEqual([]);
    await write('Fecha de entrega', '20 de diciembre');
    await act(async () => { ui.buttons.get('Listo')!.onPress(); });
    expect(ui.sheets.get('Otra fecha de entrega')!.open).toBe(false);
    expect(chip('20 de diciembre').selected).toBe(true);
    await tap('Hoy 15 dic');
    expect(chip('Otra fecha…').selected).toBe(false);
    expect(chip('Hoy 15 dic').selected).toBe(true);
    await tap('Otra fecha…');
    await write('Fecha de entrega', '20 de diciembre');
    await act(async () => { ui.buttons.get('Listo')!.onPress(); });
    await tap('Efectivo');
    await save();
    expect(saved().deliveryDate).toBe('2026-12-20');
  });

  it('si pasa la medianoche con «Hoy» elegido, guardar no aparta con una fecha ya pasada', async () => {
    await mount();
    await tap('Hoy 15 dic');
    await tap('Efectivo');
    expect(reason()).toBeNull();
    vi.setSystemTime(new Date('2026-12-16T18:00:00Z'));
    await save();
    expect(convert).not.toHaveBeenCalled();
  });

  it('el doble toque en «Apartar» guarda una sola vez', async () => {
    let finish: (value: unknown) => void = () => {};
    const change = vi.fn((task: (deps: unknown) => unknown) => new Promise((resolve) => { finish = resolve; }).then(() => task({ deps: 'ficticios' })));
    await mount({ change: change as unknown as SessionApi['change'] });
    await tap('Hoy 15 dic');
    await tap('Transferencia');
    await act(async () => {
      const press = ui.footer!.action.onPress;
      void press();
      void press();
    });
    expect(change).toHaveBeenCalledTimes(1);
    expect(ui.footer!.action.busy).toBe(true);
    await act(async () => { finish(undefined); });
    expect(convert).toHaveBeenCalledTimes(1);
  });

  it('con 0 % no hay sugerido ni nada elegido: el botón pide elegir el anticipo', async () => {
    await mount({ shareDepositPercent: 0 });
    await tap('Hoy 15 dic');
    expect([...ui.chips.keys()].some((label) => label.startsWith('Anticipo'))).toBe(false);
    expect(selected()).toEqual(['Hoy 15 dic']);
    expect(ui.chips.has('Efectivo')).toBe(false);
    expect(reason()).toBe('Elige el anticipo para apartar.');
    expect(ui.footer!.action.label).toBe('Apartar');
    await save();
    expect(convert).not.toHaveBeenCalled();
    await tap('Todo · $1,040.00');
    expect(reason()).toBe('Elige la forma de pago.');
    await tap('Efectivo');
    expect(reason()).toBeNull();
  });

  it('con 100 % el sugerido es «Todo», sin un chip repetido', async () => {
    await mount({ depositPercent: 100 });
    expect([...ui.chips.keys()].some((label) => label.startsWith('Anticipo'))).toBe(false);
    expect(selected()).toEqual(['Todo · $1,040.00']);
    await tap('Mañana 16 dic');
    await deliver();
    await tap('Tarde');
    await write('Domicilio de entrega', 'Calle Ficticia 12');
    await tap('Centro');
    expect(selected()).toContain('Anticipo 100 % · $1,040.00');
    expect(chip('Todo · $1,120.00').selected).toBe(false);
    await tap('Transferencia');
    await save();
    expect(saved().payment?.amountCents).toBe(104000);
  });

  it('salir sin cambios vuelve; con cambios pregunta «¿Salir sin guardar este pedido?» y solo descartar sale', async () => {
    const clean = await mount();
    expect(ui.confirm!.open).toBe(false);
    await act(async () => { ui.back!(); });
    expect(clean.onBack).toHaveBeenCalledTimes(1);
    await act(async () => root?.unmount());
    root = null;

    const { onBack } = await mount();
    await tap('Mañana 16 dic');
    await act(async () => { ui.back!(); });
    expect(onBack).not.toHaveBeenCalled();
    expect(ui.confirm!.open).toBe(true);
    expect(ui.confirm!.question).toBe('¿Salir sin guardar este pedido?');
    await act(async () => { ui.confirm!.onCancel(); });
    expect(ui.confirm!.open).toBe(false);
    expect(onBack).not.toHaveBeenCalled();
    await act(async () => { ui.back!(); });
    await act(async () => { ui.confirm!.onConfirm(); });
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(convert).not.toHaveBeenCalled();
  });
  it('si apartar falla, el aviso terracota queda junto al pie, fuera del ScrollView (M1 del #408)', async () => {
    const failure = 'No pudimos apartar el pedido. Revisa la conexión e inténtalo otra vez.';
    const change = vi.fn(async () => null);
    const { onSaved, rerender } = await mount({ change: change as unknown as SessionApi['change'] });
    const saveError = () => ui.notices.find((notice) => notice.where.ids.includes('error-apartar'));
    expect(saveError()).toBeUndefined();
    await tap('Hoy 15 dic');
    await tap('Tarjeta');
    await save();
    expect(change).toHaveBeenCalledTimes(1);
    expect(onSaved).not.toHaveBeenCalled();
    await rerender({ message: failure });
    expect(saveError()).toMatchObject({ tone: 'terracota', text: failure });
    expect(saveError()!.where.scroll).toBe(false);
    expect(ui.footer!.action.disabled).toBe(false);
  });

  it('al cerrar la hoja de fecha, el foco vuelve al chip «Otra fecha…» (m3)', async () => {
    await mount();
    const focus = vi.fn();
    chip('Otra fecha…').controlRef.current = { focus };
    await tap('Otra fecha…');
    await act(async () => { ui.buttons.get('Cancelar')!.onPress(); });
    expect(ui.sheets.get('Otra fecha de entrega')!.open).toBe(false);
    await act(async () => { ui.sheets.get('Otra fecha de entrega')!.onClosed(); });
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it('la fecha escrita y elegida lleva la palomita, sin el calendario; sin elegir, el calendario (m4)', async () => {
    await mount();
    expect(chip('Otra fecha…').icon).toBeDefined();
    await tap('Otra fecha…');
    await write('Fecha de entrega', '20 de diciembre');
    await act(async () => { ui.buttons.get('Listo')!.onPress(); });
    expect(chip('20 de diciembre').selected).toBe(true);
    expect(chip('20 de diciembre').icon).toBeUndefined();
    await tap('Mañana 16 dic');
    expect(chip('Otra fecha…').icon).toBeDefined();
  });

  it('cada grupo de opciones se envuelve en renglones: un View con flexWrap, nunca una fila que se desliza (Fable 1)', async () => {
    await mount();
    await tap('Mañana 16 dic');
    await deliver();
    expect([...ui.groups.keys()].sort()).toEqual(['Anticipo para apartar', 'Fecha de entrega', 'Forma de pago', 'Turno de envío', 'Zona de envío']);
    for (const [label, group] of ui.groups) {
      expect({ label, component: group.component, flexWrap: group.style.flexWrap, flexDirection: group.style.flexDirection })
        .toEqual({ label, component: 'View', flexWrap: 'wrap', flexDirection: 'row' });
    }
  });

  it('el turno dice sus horas con a. m. y p. m. (Fable 5)', async () => {
    await mount();
    await tap('Mañana 16 dic');
    await deliver();
    expect(chip('Tarde').detail).toBe('11:30\u00a0a.\u00a0m. – 2:30\u00a0p.\u00a0m.');
  });

  it('con 100 %, salir sin tocar nada vuelve sin preguntar', async () => {
    const { onBack } = await mount({ depositPercent: 100 });
    await act(async () => { ui.back!(); });
    expect(ui.confirm!.open).toBe(false);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('la entrega se elige entre «En tienda» y «A domicilio» (Fable 3)', async () => {
    await mount();
    expect(ui.segmented.get('Entrega')!.options).toEqual([{ value: 'recoleccion', label: 'En tienda' }, { value: 'envio', label: 'A domicilio' }]);
    expect(ui.segmented.get('Entrega')!.value).toBe('recoleccion');
  });

  it('«Cancelar» en «¿Salir sin guardar este pedido?» devuelve el foco a «‹ Cotización» (W9)', async () => {
    const { onBack } = await mount();
    expect(ui.topBar).toMatchObject({ backLabel: 'Cotización', title: 'Apartar pedido' });
    const focus = vi.fn();
    ui.topBar!.backRef.current = { focus };
    await tap('Mañana 16 dic');
    await act(async () => { ui.topBar!.onBack(); });
    expect(ui.confirm!.open).toBe(true);
    await act(async () => { ui.confirm!.onCancel(); });
    expect(focus).toHaveBeenCalledTimes(1);
    expect(onBack).not.toHaveBeenCalled();
  });
});
