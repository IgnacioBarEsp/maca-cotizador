import { createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { OrderRecord } from '../order/repository';
import { alcancePedido118, type OrderDetailIntent118 } from '../order/orderIntent118';
import { AppLocked117 } from './appLock117';
import { OrderDetail117 } from './OrderDetail117.web';
import type { useOrders117 } from './useOrders117';
import { allByTag, byTestId, click, settle, webScreen } from '../test/webDom';

const screen = webScreen();
const now = '2026-12-21T18:00:00.000Z';

function makeItem(
  state: OrderRecord['state'] = 'listo',
  modality: OrderRecord['modality'] = 'envio',
  balance = 600,
): AgendaItem117 {
  const order: OrderRecord = {
    id: 'o1', quoteId: 'q1', clientId: null, modelId: null, origin: 'propio', description: 'Ramo ficticio',
    folio: 'D1-0001', folioReview: false, itemsCents: 1000, shippingCents: 0, totalCents: 1000,
    state, stateHistory: [], modality, deliveryDate: '2026-12-21', shiftId: null, deliveryTime: '12:00',
    createdAt: '2026-12-18T18:00:00Z', createdBy: 'u1', pending: false, practice: false, lines: [], fields: {},
  };
  return {
    order, meta: { buyer: 'Rosa Ficticia' } as AgendaItem117['meta'], payments: [],
    paid: 1000 - balance, balance, turn: '12:00', stage: state, photoKey: null, blocked: false,
  };
}

function makeH() {
  return {
    rows: [], selected: null, busy: false, error: '', notice: '', conflictId: '',
    open: vi.fn(), back: vi.fn(), refresh: vi.fn(), dismissNotice: vi.fn(async () => true),
    run: vi.fn(async () => true), runOn: vi.fn(async () => true), runOnResult: vi.fn(async () => ({ ok: true })),
    lastError: () => '', writeDeferred: vi.fn(async () => true), lost: '', dismissLost: vi.fn(),
  } as unknown as ReturnType<typeof useOrders117>;
}

function makeProps(): OrdersProps117 {
  return {
    port: { deps: { author: 'u1', now: () => now }, current: () => true },
    ctx: { data: { workshop: 'w', sessionKey: 's' } }, photos: {}, current: () => true,
    mutate: vi.fn(async () => null), home: vi.fn(), recorder: 'Ana Ficticia', receivers: ['Ana Ficticia'],
  } as unknown as OrdersProps117;
}

function intent(kind: OrderDetailIntent118['kind'], over: Partial<OrderDetailIntent118> = {}): OrderDetailIntent118 {
  return {
    token: 1, orderId: 'o1', kind, scope: alcancePedido118(makeProps()), ...over,
  };
}

describe('OrderDetail118 · Major 3 y Major 2', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('listo + envío con saldo: no ofrece Salir a ruta y Cobrar abre Liquidar pedido sin ejecutar route', async () => {
    const h = makeH();
    const item = makeItem('listo', 'envio', 600);
    await screen.mount(() => createElement(OrderDetail117, { props: makeProps(), h, item }));
    expect(byTestId(screen.container, 'order-next')).toBeNull();
    const pay = byTestId(screen.container, 'order-pay')!;
    expect(pay.textContent).toContain('Cobrar');
    await click(pay);
    const dialog = allByTag(screen.container, 'dialog').find((entry) => entry.open);
    expect(dialog?.textContent).toContain('Liquidar pedido');
    expect(h.run).not.toHaveBeenCalledWith(expect.objectContaining({ kind: 'route' }));
  });

  it('listo + envío sin saldo: Salir a ruta ejecuta route', async () => {
    const h = makeH();
    const item = makeItem('listo', 'envio', 0);
    await screen.mount(() => createElement(OrderDetail117, { props: makeProps(), h, item }));
    const next = byTestId(screen.container, 'order-next')!;
    expect(next.textContent).toContain('Salir a ruta');
    await click(next);
    expect(h.run).toHaveBeenCalledWith({ kind: 'route' });
  });

  it('intent pay abre cobro solo en la fila exacta, con alcance vigente y sin bloqueo', async () => {
    const h = makeH();
    const props = makeProps();
    const consumed = vi.fn();
    await screen.mount(() => createElement(OrderDetail117, {
      props, h, item: makeItem('confirmado', 'recoleccion', 600), detailIntent: intent('pay'), onDetailIntentConsumed: consumed,
    }));
    await settle(4);
    expect(allByTag(screen.container, 'dialog').some((entry) => entry.open)).toBe(true);
    expect(consumed).toHaveBeenCalledWith(1);

    const other = vi.fn();
    await screen.mount(() => createElement(OrderDetail117, {
      props, h, item: makeItem('confirmado', 'recoleccion', 600),
      detailIntent: intent('pay', { token: 2, orderId: 'otra-fila' }), onDetailIntentConsumed: other,
    }));
    await settle(4);
    expect(allByTag(screen.container, 'dialog').some((entry) => entry.open)).toBe(false);
    expect(other).not.toHaveBeenCalled();

    const staleConsumed = vi.fn();
    await screen.mount(() => createElement(OrderDetail117, {
      props, h, item: makeItem('confirmado', 'recoleccion', 600),
      detailIntent: intent('pay', { token: 3, scope: 'otra-cuenta' }), onDetailIntentConsumed: staleConsumed,
    }));
    await settle(4);
    expect(allByTag(screen.container, 'dialog').some((entry) => entry.open)).toBe(false);
    expect(staleConsumed).toHaveBeenCalledWith(3);
  });

  it('intent no actúa con AppLock activo y se consume sin abrir hojas', async () => {
    const h = makeH();
    const consumed = vi.fn();
    await screen.mount(() => createElement(AppLocked117.Provider, { value: true },
      createElement(OrderDetail117, {
        props: makeProps(), h, item: makeItem('confirmado', 'recoleccion', 600),
        detailIntent: intent('pay', { token: 7 }), onDetailIntentConsumed: consumed,
      })));
    await settle(4);
    expect(allByTag(screen.container, 'dialog').some((entry) => entry.open)).toBe(false);
    expect(consumed).toHaveBeenCalledWith(7);
  });

  it('intent receipt abre el comprobante de la fila exacta', async () => {
    const h = makeH();
    const consumed = vi.fn();
    const item = makeItem('confirmado', 'recoleccion', 600);
    await screen.mount(() => createElement(OrderDetail117, {
      props: makeProps(), h, item, detailIntent: intent('receipt', { token: 8 }), onDetailIntentConsumed: consumed,
    }));
    await settle(4);
    expect(byTestId(screen.container, 'order-paper')).toBeTruthy();
    expect(consumed).toHaveBeenCalledWith(8);
  });
});
