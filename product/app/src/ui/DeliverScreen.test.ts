// Entregar (#416, F4, paso 12): la pantalla montada de verdad sobre un DOM falso. Se lee lo que llega a `handOver`. Los
// componentes del sistema son dobles que guardan sus props por etiqueta; los datos son ficticios.
import { act, createElement, type ReactNode } from 'react';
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
    back: null as (() => void) | null,
    // useBack corre una vez en el cuerpo de la pantalla, antes que sus hijos: cada render empieza con el registro limpio.
    reset() {
      state.chips.clear(); state.fields.clear(); state.segmented.clear(); state.groups.clear();
      state.topBar = null; state.notices = []; state.texts = []; state.footer = null; state.calendar = null; state.days = null;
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
vi.mock('./kit', () => ({ useBack: (fn: () => void) => { ui.reset(); ui.back = fn; } }));
vi.mock('./system/Button', () => ({ SystemButton: () => null }));
vi.mock('./system/TopBar', () => ({ TopBar: (props: Props) => { ui.topBar = props; return null; } }));
vi.mock('./system/CalendarPicker', () => ({
  CalendarPicker: (props: Props) => { ui.calendar = props; return null; },
  DayChips: (props: Props) => { ui.days = props; return null; },
}));
vi.mock('./StaleViewNotice', () => ({ StaleViewNotice: () => null, screenMessage: (message: string) => message }));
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
const guard = vi.hoisted(() => ({ blocking: false, liftedWhileStillHere: false, exits: 0 }));
vi.mock('@react-navigation/native', () => ({
  usePreventRemove(preventRemove: boolean) {
    if (guard.blocking && !preventRemove) guard.liftedWhileStillHere = guard.exits === 0;
    guard.blocking = preventRemove;
  },
}));
vi.mock('../order/advance', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../order/advance')>()),
  handOver: vi.fn(async () => true),
}));

import { handOver } from '../order/advance';
import type { OrderRecord } from '../order/repository';
import type { SessionApi } from '../shell/useSession';
import { DeliverScreen } from './DeliverScreen';

const save = vi.mocked(handOver);
// Martes 15 de diciembre de 2026, mediodía en la tienda.
const NOW = new Date('2026-12-15T18:00:00Z');
const order = { id: 'pedido-1', clientId: 'cli-1', description: 'Ramo Primaveral', totalCents: 86000, modality: 'envio', state: 'listo',
  fields: { recipientName: 'Luis Ficticio' } } as unknown as OrderRecord;
const paid = (amountCents: number) => ({ id: 'pago-1', orderId: 'pedido-1', amountCents });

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
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  save.mockClear();
  guard.blocking = false;
  guard.liftedWhileStillHere = false;
  guard.exits = 0;
});
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  vi.useRealTimers();
});

const delivered = vi.fn();
function open(over: Partial<OrderRecord> = {}, payments = [paid(39000)], api: Props = {}, hooks: { onBack?: () => void; onSavingChange?: (saving: boolean) => void } = {}) {
  delivered.mockClear();
  const session = { phase: 'lista', message: '', setMessage() {}, ordersEnabled: true, viewStale: false, quoteData: { clients: [{ id: 'cli-1', name: 'Rosa Ficticia' }] },
    orderData: { orders: [], payments }, change: async (work: (deps: unknown) => Promise<unknown>) => work({}), ...api } as unknown as SessionApi;
  root = createRoot(makeNode(1, 'DIV'));
  act(() => root!.render(createElement(DeliverScreen, {
    api: session, order: { ...order, ...over }, backLabel: 'Pedido', onBack: hooks.onBack ?? (() => {}), onSavingChange: hooks.onSavingChange,
    onDelivered: () => { guard.exits += 1; delivered(); },
  })));
}
const pay = (answer: 'si' | 'no') => act(() => ui.segmented.get('Pago de lo que falta')!.onChange(answer));
const tap = (label: string) => act(() => ui.chips.get(label)!.onPress());
const finish = () => act(async () => { await ui.footer!.action.onPress(); });
const sent = () => save.mock.calls[0]![2];

describe('Entregar (paso 12)', () => {
  it('pregunta por lo que falta, pide cómo pagó y guarda el cobro con la entrega', async () => {
    open();
    expect(ui.texts).toContain('Cobra $470.00');
    expect(ui.footer).toMatchObject({ label: 'Falta', figure: '$470.00', action: { label: 'Entregado', disabled: true, reason: '¿Ya te pagó lo que falta?' } });
    pay('si');
    expect(ui.footer!.action).toMatchObject({ disabled: true, reason: 'Elige cómo pagó' });
    tap('Efectivo');
    tap('Luis Ficticio');
    expect(ui.footer).toMatchObject({ label: 'Pagado', figure: '$860.00', action: { disabled: false } });
    await finish();
    expect(sent()).toEqual({ date: '2026-12-15', time: '12:00', receiver: { name: 'Luis Ficticio', relation: 'Quien lo esperaba' }, collected: { balance: 47000n, method: 'efectivo' } });
    expect(delivered).toHaveBeenCalledOnce();
  });

  it('«Todavía no» entrega sin anotar un pago, y no hace falta decir quién recibió', async () => {
    open();
    pay('no');
    await finish();
    expect(sent()).toMatchObject({ receiver: null, collected: null });
  });

  it('ya pagado no pregunta por dinero: se entrega en un toque', async () => {
    open({}, [paid(86000)]);
    expect(ui.segmented.size).toBe(0);
    expect(ui.footer!.action.disabled).toBe(false);
    await finish();
    expect(sent().collected).toBeNull();
  });

  it('«Otra persona» guarda el nombre escrito; tocar la misma opción la quita', async () => {
    open({}, [paid(86000)]);
    tap('Otra persona');
    act(() => ui.fields.get('Su nombre')!.onChangeText('Marta Ficticia'));
    await finish();
    expect(sent().receiver).toEqual({ name: 'Marta Ficticia', relation: 'Otra persona' });
    save.mockClear();
    tap('Otra persona');
    await finish();
    expect(sent().receiver).toBeNull();
  });

  it('con la vista sin releer no dice un saldo ni deja entregar', () => {
    open({}, [paid(39000)], { viewStale: true });
    expect(ui.texts.join(' ')).not.toContain('$');
    expect(ui.footer!.figure).toBeUndefined();
    expect(ui.footer!.action).toMatchObject({ disabled: true, reason: 'Se activa al volver a leer el pedido' });
  });

  it('si no se guarda, se queda en la pantalla y deja volver a intentar', async () => {
    const change = vi.fn(async () => null);
    open({}, [paid(39000)], { change });
    pay('no');
    const { onPress } = ui.footer!.action;
    await act(async () => { await onPress(); });
    await act(async () => { await onPress(); });
    expect(change).toHaveBeenCalledTimes(2);
    expect(delivered).not.toHaveBeenCalled();
  });

  it('si solo se guardó el pago, aclara lo ocurrido y no sale de Entregar', async () => {
    const setMessage = vi.fn();
    save.mockResolvedValueOnce('payment-saved');
    open({}, [paid(39000)], { setMessage });
    pay('si');
    tap('Efectivo');
    await finish();
    expect(setMessage).toHaveBeenCalledWith('El pago quedó anotado en este teléfono. No pude guardar la entrega. Revisa el pedido y vuelve a intentarlo.');
    expect(delivered).not.toHaveBeenCalled();
  });

  it('mientras guarda, atrás no sale; el éxito sigue solo cuando el guard ya se levantó', async () => {
    let release!: (value: true) => void;
    const gate = new Promise<true>((resolve) => { release = resolve; });
    const onBack = vi.fn();
    const trail: string[] = [];
    open({}, [paid(86000)], { change: () => gate }, {
      onBack,
      onSavingChange: (saving) => { trail.push(saving ? 'guardando' : 'libre'); },
    });
    act(() => { ui.footer!.action.onPress(); });
    expect(guard.blocking).toBe(true);
    expect(trail).toEqual(['guardando']);
    act(() => ui.back!());
    expect(onBack).not.toHaveBeenCalled();
    expect(delivered).not.toHaveBeenCalled();
    await act(async () => { release(true); await gate; });
    expect(guard.blocking).toBe(false);
    expect(guard.liftedWhileStillHere).toBe(true);
    expect(trail).toEqual(['guardando', 'libre']);
    expect(delivered).toHaveBeenCalledOnce();
  });
});
