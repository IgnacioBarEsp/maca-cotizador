// Pedidos montado de verdad (#416, 5.1): las pestañas, el buscador, el calendario, «Por cobrar» y lo que la cuenta no tomó,
// sobre un DOM falso. Los componentes del sistema son dobles que guardan sus props. Datos ficticios.
import { act, createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// useTextScale mide 1 rem con getComputedStyle; el DOM falso de estas pruebas no lo trae.
(globalThis as Record<string, unknown>).getComputedStyle = () => ({ fontSize: '16px' });

type Props = Record<string, any>;
const ui = vi.hoisted(() => ({
  lines: [] as string[], rows: new Map<string, Record<string, any>>(), buttons: new Map<string, Record<string, any>>(), notices: [] as Record<string, any>[],
  search: null as Record<string, any> | null, tabs: null as Record<string, any> | null, calendar: null as Record<string, any> | null, confirm: null as Record<string, any> | null,
  back: null as (() => void) | null,
  fontScale: 1,
  reset() { this.lines = []; this.rows.clear(); this.buttons.clear(); this.notices = []; this.tabs = null; this.calendar = null; this.confirm = null; this.back = null; },
}));
const textOf = vi.hoisted(() => {
  const read = (children: unknown): string => Array.isArray(children) ? children.map(read).join('') : children == null || typeof children === 'boolean' ? '' : String(children);
  return (children: unknown) => read(children).replace(/\u00a0/g, ' ');
});

vi.mock('react-native', async () => {
  const { createElement: h, Fragment } = await import('react');
  const box = ({ children }: Props) => h(Fragment, null, children);
  return {
    Platform: { OS: 'android' }, StyleSheet: { create: <T,>(styles: T) => styles }, View: box,
    useWindowDimensions: () => ({ width: 360, height: 800, fontScale: ui.fontScale, scale: 1 }),
    FlatList: ({ data, renderItem, ListHeaderComponent }: Props) => h(Fragment, null, ListHeaderComponent,
      data.map((item: { key: string }, index: number) => h(Fragment, { key: item.key }, renderItem({ item, index })))),
    Text: ({ children }: Props) => { ui.lines.push(textOf(children)); return null; },
  };
});
vi.mock('lucide-react-native', () => ({ CalendarDays: () => null, Plus: () => null }));
vi.mock('./back', () => ({ useBack: (onBack: () => void, active: boolean) => { if (active) ui.back = onBack; } }));
vi.mock('../quote/useQuoteClock', () => ({ useQuoteClock: () => new Date('2026-11-29T18:00:00.000Z') }));
// Qué captura es un pedido rechazado se prueba en repository.test.ts; aquí, lo que la florista hace con él.
vi.mock('../order/repository', async (original) => ({ ...await original<object>(), rejectedOrderCapture: ({ captured }: Props) => captured ?? null }));
vi.mock('./useImage', () => ({ useImageSource: () => ({ uri: null, pending: false }) }));
vi.mock('./OrderPayments', () => ({ PaymentReview: () => null }));
vi.mock('./kit', () => ({
  Body: () => null, Notice: ({ children }: Props) => { ui.notices.push({ text: textOf(children) }); return null; },
  Button: (props: Props) => { ui.buttons.set(props.label, props); return null; },
}));
vi.mock('./system/SystemProvider', () => ({ useSystem: () => ({ c: new Proxy({}, { get: () => '#000' }), t: new Proxy({}, { get: () => ({}) }) }) }));
vi.mock('./system/PhotoCard', () => ({ PhotoFrame: () => null }));
vi.mock('./system/SearchField', () => ({ SystemSearch: (props: Props) => { ui.search = props; return null; } }));
vi.mock('./system/Tabs', () => ({ Tabs: (props: Props) => { ui.tabs = props; return null; } }));
vi.mock('./system/Notice', () => ({ Notice: (props: Props) => { ui.notices.push(props); return null; } }));
vi.mock('./system/IconButton', () => ({ IconButton: (props: Props) => { ui.buttons.set(props.label, props); return null; } }));
vi.mock('./system/Button', () => ({ SystemButton: (props: Props) => { ui.buttons.set(props.label, props); return null; } }));
vi.mock('./system/Chips', () => ({ ActionChip: (props: Props) => { ui.buttons.set(props.label, props); return null; } }));
vi.mock('./system/ListRow', () => ({ ListRow: (props: Props) => {
  ui.rows.set(props.title, props);
  ui.lines.push([props.title, ...[props.meta].flat(), props.value].filter(Boolean).join(' | ').replace(/\u00a0/g, ' '));
  return null;
} }));
vi.mock('./system/CalendarPicker', () => ({ CalendarPicker: (props: Props) => { ui.calendar = props; return null; } }));
vi.mock('./system/ConfirmSheet', () => ({ ConfirmSheet: (props: Props) => { if (props.open) ui.confirm = props; return null; } }));
vi.mock('./system/BottomSheet', async () => {
  const { createElement: h, Fragment } = await import('react');
  return { SystemSheet: (props: Props) => (props.open ? h(Fragment, null, props.children) : null) };
});

import type { Payment } from '../order/payments';
import type { OrderRecord } from '../order/repository';
import type { QuoteRecord } from '../quote/repository';
import { REFRESH_FAILED } from '../shell/session-action';
import type { SessionApi } from '../shell/useSession';
import { fakeScreen } from './mountedDom';
import { agendaAmount } from './OrderRow';
import { OrdersScreen, type OrdersScreenProps } from './OrdersScreen';

const now = new Date('2026-11-29T18:00:00.000Z');
const base: OrderRecord = {
  id: 'envio', quoteId: 'cotizacion', folio: 'D4-0142-B', folioReview: true, state: 'confirmado', origin: 'propio',
  modelId: null, clientId: 'c-1', description: 'Ramo de envío', lines: [], stateHistory: [], itemsCents: 800, shippingCents: 200,
  totalCents: 1000, modality: 'envio', deliveryDate: '2026-11-29', deliveryTime: '13:00', shiftId: 't1', pending: false, practice: false,
  createdAt: now.toISOString(), createdBy: 'cuenta-ficticia', fields: { address: 'CALLE_CENTINELA 13, Col. Ficticia, Zamora' },
};
const order = (id: string, changes: Partial<OrderRecord> = {}): OrderRecord => ({ ...base, id, folio: `D4-${id}`, description: `Ramo ${id}`, quoteId: `q-${id}`, ...changes });
const pay = (orderId: string, amountCents: number): Payment => ({
  id: `p-${orderId}-${amountCents}`, orderId, amountCents, method: 'efectivo', effectiveDate: '2026-11-29', createdAt: now.toISOString(), createdBy: 'cuenta-ficticia', note: null, reverses: null,
});
const quote = (id: string, status: string, changes: object = {}) => ({
  id, clientId: 'c-1', modelId: null, title: `Cotización ${id}`, status, validUntil: '2099-12-31', finalPriceCents: 68000, createdAt: now.toISOString(), createdBy: 'cuenta-ficticia', ...changes,
}) as unknown as QuoteRecord;

function shop(orders: OrderRecord[], { payments = [], quotes = [], ...changes }: { payments?: Payment[]; quotes?: QuoteRecord[] } & Record<string, unknown> = {}) {
  return {
    phase: 'lista', message: '', ordersEnabled: true, failed: [], conflicts: [], viewStale: false, busy: false, reread: async () => true, discardFailed: vi.fn(async () => true),
    catalog: { models: [] }, quoteData: { clients: [{ id: 'c-1', name: 'Rosa Ficticia' }], quotes, unreadable: 0 },
    orderData: { orders, payments, zones: [], shifts: [{ id: 't1', label: 'Turno 1', start: '12:30', end: '14:30', weekdays: [0] }], unreadable: 0 }, ...changes,
  } as unknown as SessionApi;
}

const screen = fakeScreen(() => ui.reset());
const spies = { onQuote: vi.fn(), onSale: vi.fn(), onOpen: vi.fn(), onOpenQuote: vi.fn(), onRecover: vi.fn(), onRequestSeen: vi.fn() };
const show = (api: SessionApi, extra: Partial<OrdersScreenProps> = {}) => screen.mount(() => createElement(OrdersScreen, { api, ...spies, ...extra }));
const press = async (run: () => void) => { await act(async () => run()); await screen.redraw(); };
const tap = (label: string) => press(() => (ui.buttons.get(label) ?? ui.rows.get(label))!.onPress());
const tab = (id: string) => press(() => ui.tabs!.onChange(id));
const type = (text: string) => press(() => ui.search!.onChangeText(text));
const all = () => ui.lines.join('\n');
beforeEach(() => { Object.values(spies).forEach((spy) => spy.mockClear()); ui.fontScale = 1; });

describe('Pedidos: por entregar', () => {
  it('pone los atrasados primero, con su fecha, y después un título por día', async () => {
    await show(shop([
      order('sabado', { deliveryDate: '2026-12-05' }), order('hoy'), order('manana', { deliveryDate: '2026-11-30' }),
      order('viejo', { deliveryDate: '2026-11-20', state: 'listo' }), order('ya', { state: 'entregado' }), order('no', { state: 'cancelado' }),
    ]));
    expect(ui.lines.filter((line) => /^(\d+ atrasado|Hoy$|Mañana$|Sábado|Ramo )/.test(line)).map((line) => line.split(' | ')[0]))
      .toEqual(['1 atrasado', 'Ramo viejo', 'Hoy', 'Ramo hoy', 'Mañana', 'Ramo manana', 'Sábado 5 de diciembre', 'Ramo sabado']);
    expect(all()).toContain('Ramo viejo | 20 de noviembre · Rosa Ficticia');
  });

  it('dice «Por guardar» en el renglón solo lo que espera a la cuenta: la práctica lo reemplaza y sin cuenta no se promete', async () => {
    const meta = (title: string) => [ui.rows.get(title)!.meta].flat().join(' · ');
    await show(shop([order('sin', { pending: true }), order('practica', { pending: true, practice: true, folio: 'L0-204' }), order('guardado')],
      { session: { dataScope: 'scope-1', linkedCode: 'D4' } }));
    expect(meta('Ramo sin')).toContain('Por guardar');
    expect(meta('Ramo practica')).toContain('Práctica');
    expect(meta('Ramo practica')).not.toContain('Por guardar');
    expect(meta('Ramo guardado')).not.toContain('Por guardar');
    // Sin cuenta los pedidos también viven con seq 0, pero no hay a dónde guardarlos.
    await show(shop([order('sin', { pending: true })]));
    expect(meta('Ramo sin')).not.toContain('Por guardar');
  });

  it('trunca calle o número si una colonia no tiene coma separadora y evita confundir turno con hora acordada', async () => {
    await show(shop([order('x', { deliveryTime: null, fields: { address: 'Col. Ficticia Calle Oculta 99' } }), order('y', { deliveryTime: null, shiftId: null })]));
    expect(all()).toContain('Ramo x | Turno 1 · Rosa Ficticia | Envío · Col. Ficticia | Apartado · Falta $10.00');
    expect(all()).toContain('Ramo y | Sin hora');
    expect(all()).not.toMatch(/Calle Oculta|12:30/);
  });

  it('muestra la modalidad de recolección en su fila', async () => {
    await show(shop([order('x', { modality: 'recoleccion', state: 'en_produccion' })], { payments: [pay('x', 1000)] }));
    expect(all()).toContain('Ramo x | 1:00 p. m. · Rosa Ficticia | Recoge en tienda | Armando · Pagado');
  });

  it('sin pedidos lo dice y deja cotizar y vender', async () => {
    await show(shop([]));
    expect(all()).toContain('No hay pedidos por entregar.');
    await tap('Nueva cotización');
    await tap('Venta en tienda');
    expect([spies.onQuote, spies.onSale].map((spy) => spy.mock.calls.length)).toEqual([1, 1]);
    await show(shop([], { ordersEnabled: false }));
    expect(ui.buttons.has('Venta en tienda')).toBe(false);
    expect(ui.notices).toHaveLength(1);
  });

  it('dice cuánto falta, si está pagado o si se pagó de más; un cancelado no habla de dinero', () => {
    for (const state of ['pendiente_anticipo', 'confirmado', 'en_produccion', 'listo', 'en_camino', 'entregado'] as const) {
      expect([600n, 0n, -200n].map((balance) => agendaAmount(state, balance)?.replace(/\u00a0/g, ' '))).toEqual(['Falta $6.00', 'Pagado', 'Pagado de más $2.00']);
      expect(agendaAmount(state, 600n, true)).toBe('Saldo por leer');
    }
    expect([agendaAmount('cancelado', 600n), agendaAmount('cancelado', 0n, true)]).toEqual([null, null]);
  });
});

describe('Pedidos: entregados, por cobrar y calendario', () => {
  const orders = [
    order('nov', { state: 'entregado', deliveryDate: '2026-11-28' }), order('oct', { state: 'entregado', deliveryDate: '2026-10-03' }),
    order('canc', { state: 'cancelado', deliveryDate: '2026-11-01' }), order('abierto', { deliveryDate: '2026-12-05' }),
  ];

  it('agrupa lo entregado por mes y deja los cancelados en su renglón', async () => {
    await show(shop(orders));
    await tab('entregados');
    expect(ui.lines.map((line) => line.split(' | ')[0])).toEqual(expect.arrayContaining(['Noviembre 2026', 'Ramo nov', 'Octubre 2026', 'Ramo oct']));
    expect(all()).not.toMatch(/Ramo canc|Ramo abierto/);
    expect(ui.rows.get('Cancelados')!.value).toBe('1');
    await tap('Cancelados');
    expect(all()).toContain('Ramo canc | 1 de noviembre · Rosa Ficticia | Cancelado');
  });

  it('«Por cobrar» suma lo que falta, primero lo ya entregado, y Atrás regresa a la lista', async () => {
    await show(shop(orders, { payments: [pay('oct', 1000), pay('nov', 400)] }));
    expect(ui.rows.get('Por cobrar')).toMatchObject({ meta: '2 pedidos' });
    expect(textOf(ui.rows.get('Por cobrar')!.value)).toBe('$16.00');
    await tap('Por cobrar');
    expect(ui.lines.map((line) => line.split(' | ')[0])).toEqual(['Pedidos', 'Por cobrar', '$16.00 en 2 pedidos', 'Ya entregados', 'Ramo nov', 'Por entregar', 'Ramo abierto']);
    expect(ui.tabs).toBeNull();
    await press(ui.back!);
    expect(ui.tabs!.value).toBe('entregar');
    expect(ui.back).toBeNull();
  });

  it('el calendario cuenta los pedidos de cada día y al tocar uno enseña solo los suyos', async () => {
    await show(shop(orders));
    await tap('Ver un día en el calendario');
    expect(ui.calendar!.counts).toEqual({ '2026-11-28': 1, '2026-10-03': 1, '2026-12-05': 1 });
    await press(() => ui.calendar!.onChange('2026-11-28'));
    expect(ui.lines.map((line) => line.split(' | ')[0])).toEqual(['Pedidos', 'Sábado 28 de noviembre', 'Ramo nov']);
    await tap('Ver un día en el calendario');
    await press(() => ui.calendar!.onChange('2026-11-27'));
    expect(all()).toContain('No hay pedidos ese día.');
    await tap('Ver todos');
    expect(ui.tabs).not.toBeNull();
  });

  it('Atrás cierra «Cancelados» después de la búsqueda y del día del calendario, en ese orden', async () => {
    await show(shop(orders));
    await tab('entregados');
    await type('rosa');
    expect(ui.tabs).toBeNull();
    await press(ui.back!);
    expect(ui.search!.value).toBe('');
    expect(ui.tabs!.value).toBe('entregados');
    await tap('Cancelados');
    expect(all()).toContain('Ramo canc');
    await press(ui.back!);
    expect(ui.rows.has('Cancelados')).toBe(true);
    expect(all()).not.toContain('Ramo canc');
    // Con el día abierto desde el calendario, Atrás vuelve a la pestaña y deja «Cancelados» como estaba; otro Atrás lo cierra.
    await tap('Cancelados');
    await tap('Ver un día en el calendario');
    await press(() => ui.calendar!.onChange('2026-11-28'));
    expect(ui.tabs).toBeNull();
    await press(ui.back!);
    expect(ui.tabs!.value).toBe('entregados');
    expect(all()).toContain('Ramo canc');
    await press(ui.back!);
    expect(all()).not.toContain('Ramo canc');
    expect(ui.rows.has('Cancelados')).toBe(true);
  });

  it('Y: la agenda con «Saldo por leer» lleva el mismo aviso fijo con «Volver a leer»', async () => {
    const api = shop(orders, { viewStale: true, reread: vi.fn(async () => true) });
    await show(api);
    expect(all()).toContain('Saldo por leer');
    expect(all()).not.toMatch(/Falta \$|Pagado/);
    expect(ui.rows.has('Por cobrar')).toBe(false);
    expect(ui.notices.map(({ text }) => text)).toContain(REFRESH_FAILED);
    const notice = ui.notices.find(({ text }) => text === REFRESH_FAILED)!;
    expect(notice.action.label).toBe('Volver a leer');
    await press(() => notice.action.onPress());
    expect(api.reread).toHaveBeenCalled();
    await show(shop(orders));
    expect(ui.notices).toEqual([]);
  });
});

describe('Pedidos: cotizaciones y búsqueda', () => {
  const quotes = [
    quote('enviada', 'enviada'), quote('aceptada', 'aceptada'), quote('conpedido', 'aceptada'), quote('vencida', 'enviada', { validUntil: '2026-11-01' }),
    quote('borrador', 'borrador', { clientId: null }), quote('no', 'rechazada'),
  ];
  const orders = [order('1', { quoteId: 'conpedido', deliveryDate: '2026-12-03' })];

  it('ordena las cotizaciones por lo que esperan y guarda aparte las anteriores', async () => {
    await show(shop(orders, { quotes }));
    await tab('cotizaciones');
    expect(ui.lines.map((line) => line.split(' | ')[0])).toEqual(['Pedidos', 'Falta apartar', 'Cotización aceptada', 'Sin respuesta', 'Cotización enviada',
      'Vencidas', 'Cotización vencida', 'Borradores', 'Cotización borrador', 'Anteriores']);
    expect(all()).toContain('Cotización borrador | Sin clienta');
    await tap('Cotización aceptada');
    expect(spies.onOpenQuote).toHaveBeenCalledWith(quotes[1]);
    await tap('Anteriores');
    expect(all()).toMatch(/Cotización conpedido \| Rosa Ficticia \| Con pedido/);
    expect(all()).toMatch(/Cotización no \| Rosa Ficticia \| Rechazada/);
  });

  it('Atrás cierra «Anteriores» y deja la pestaña de cotizaciones', async () => {
    await show(shop(orders, { quotes }));
    await tab('cotizaciones');
    await tap('Anteriores');
    expect(all()).toContain('Cotización no');
    await press(ui.back!);
    expect(all()).not.toContain('Cotización no');
    expect(ui.rows.has('Anteriores')).toBe(true);
    expect(ui.tabs!.value).toBe('cotizaciones');
  });

  it('«Ver todas» en Hoy abre la pestaña de cotizaciones', async () => {
    await show(shop(orders, { quotes }), { requested: 'cotizaciones' });
    expect(ui.tabs!.value).toBe('cotizaciones');
    expect(spies.onRequestSeen).toHaveBeenCalled();
  });

  it.each(['D4-0142', 'd4-0142-b'])('filtra los pedidos por %s y muestra zona y saldo en tinta sin domicilio completo', async (query) => {
    await show(shop([base, order('0199')], { payments: [pay('envio', 400)] }));
    await type(query);
    expect(all()).toContain('Ramo de envío | Hoy · Rosa Ficticia | Envío · Col. Ficticia | Apartado · Falta $6.00');
    expect(all()).not.toMatch(/CALLE_CENTINELA|Ramo 0199/);
  });

  it('busca en todas las pestañas: de otro día, cancelados y cotizaciones, sin repetir la que ya es pedido', async () => {
    await show(shop([...orders, order('canc', { state: 'cancelado', deliveryDate: '2026-12-02' })], { quotes }));
    await tab('entregados');
    await type('rosa');
    expect(ui.tabs).toBeNull();
    expect(all()).toContain('Ramo 1 | 3 de diciembre');
    expect(all()).toContain('Ramo canc | 2 de diciembre · Rosa Ficticia | Cancelado');
    expect(all()).toMatch(/Cotización enviada \| Rosa Ficticia \| Sin respuesta/);
    expect(all()).not.toContain('Cotización conpedido');
    await type('nadie');
    expect(all()).toContain('No encontré «nadie».');
    await press(ui.back!);
    expect(ui.search!.value).toBe('');
    expect(ui.tabs!.value).toBe('entregados');
  });
});

describe('Pedidos: teclado en las pestañas', () => {
  const orders = [order('hoy')];

  async function tabKey(key: string, modifiers: { altKey?: boolean; ctrlKey?: boolean; metaKey?: boolean } = {}) {
    const preventDefault = vi.fn();
    await press(() => ui.tabs!.onKeyDown(ui.tabs!.value as string, { key, preventDefault, ...modifiers }));
    return preventDefault;
  }
  const focusNodes = () => {
    const focused: string[] = [];
    for (const id of ['entregar', 'cotizaciones', 'entregados']) {
      ui.tabs!.tabRef(id, { focus: () => focused.push(id) });
    }
    return focused;
  };

  it('en fila mueve con izquierda/derecha, Home/End y enfoca la elegida; ignora arriba/abajo', async () => {
    await show(shop(orders));
    const focused = focusNodes();
    expect(ui.tabs!.stack).toBe(false);
    expect(await tabKey('ArrowRight')).toHaveBeenCalled();
    expect(ui.tabs!.value).toBe('cotizaciones');
    expect(focused).toEqual(['cotizaciones']);
    await tabKey('ArrowRight');
    expect(ui.tabs!.value).toBe('entregados');
    await tabKey('ArrowRight');
    expect(ui.tabs!.value).toBe('entregar');
    await tabKey('ArrowLeft');
    expect(ui.tabs!.value).toBe('entregados');
    await tabKey('Home');
    expect(ui.tabs!.value).toBe('entregar');
    await tabKey('End');
    expect(ui.tabs!.value).toBe('entregados');
    expect(focused).toEqual(['cotizaciones', 'entregados', 'entregar', 'entregados', 'entregar', 'entregados']);
    expect(await tabKey('ArrowDown')).not.toHaveBeenCalled();
    expect(ui.tabs!.value).toBe('entregados');
  });

  it('en columna mueve con arriba/abajo, Home/End y enfoca la elegida; ignora izquierda/derecha', async () => {
    ui.fontScale = 1.5;
    await show(shop(orders));
    const focused = focusNodes();
    expect(ui.tabs!.stack).toBe(true);
    expect(await tabKey('ArrowDown')).toHaveBeenCalled();
    expect(ui.tabs!.value).toBe('cotizaciones');
    expect(focused).toEqual(['cotizaciones']);
    await tabKey('ArrowDown');
    expect(ui.tabs!.value).toBe('entregados');
    await tabKey('ArrowUp');
    expect(ui.tabs!.value).toBe('cotizaciones');
    await tabKey('Home');
    expect(ui.tabs!.value).toBe('entregar');
    await tabKey('End');
    expect(ui.tabs!.value).toBe('entregados');
    expect(focused).toEqual(['cotizaciones', 'entregados', 'cotizaciones', 'entregar', 'entregados']);
    expect(await tabKey('ArrowLeft')).not.toHaveBeenCalled();
    expect(ui.tabs!.value).toBe('entregados');
  });

  it('con Alt no cambia de pestaña, no enfoca ni cancela la tecla', async () => {
    await show(shop(orders));
    const focused = focusNodes();
    expect(await tabKey('ArrowRight', { altKey: true })).not.toHaveBeenCalled();
    expect(ui.tabs!.value).toBe('entregar');
    expect(focused).toEqual([]);
  });
});

describe('Pedidos por revisar', () => {
  const failed = [{ captured: order('perdido'), reason: 'gone', op: { opId: 'op-1', kind: 'create', entity: 'order', entityId: 'perdido', fields: {} } }];

  it('un pedido que la cuenta no tomó se recupera, o se descarta después de confirmar', async () => {
    const api = shop([], { failed });
    await show(api);
    expect(all()).toContain('Pedidos por revisar');
    expect(all()).toContain('D4-perdido · Ramo perdido');
    await tap('Recuperar en una cotización');
    expect(spies.onRecover.mock.calls[0]![0]).toMatchObject({ id: 'perdido' });
    await tap('Descartar captura');
    expect(api.discardFailed).not.toHaveBeenCalled();
    await press(() => ui.confirm!.onCancel());
    expect(ui.confirm).toBeNull();
    await tap('Descartar captura');
    await press(() => ui.confirm!.onConfirm());
    expect(api.discardFailed).toHaveBeenCalledWith('op-1');
  });
});
