import { createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { Payment } from '../order/payments';
import { byTestId, byText, change, click, settle, webScreen } from '../test/webDom';

const mocks = vi.hoisted(() => ({ readAgenda: vi.fn(), applyOrder: vi.fn() }));
vi.mock('../order/agenda117', async (original) => ({ ...await original<object>(), readAgenda117: mocks.readAgenda }));
vi.mock('../order/actions117', async (original) => ({ ...await original<object>(), applyOrder117: mocks.applyOrder }));

import { Orders117 } from './Orders117.web';

const payment: Payment = {
  id: 'p1', orderId: 'o1', amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10',
  createdAt: '2026-12-10T18:00:00Z', createdBy: 'u2', note: null, reverses: null, replaces: null,
};

function row(): AgendaItem117 {
  return {
    order: {
      id: 'o1', quoteId: 'q1', clientId: null, modelId: null, origin: 'propio', description: 'Ramo ficticio', folio: 'D1-0001',
      folioReview: false, itemsCents: 1000, shippingCents: 0, totalCents: 1000, state: 'confirmado', stateHistory: [],
      modality: 'recoleccion', deliveryDate: '2026-12-20', shiftId: null, deliveryTime: '12:00',
      createdAt: '2026-12-18T18:00:00Z', createdBy: 'u2', pending: false, practice: false, lines: [],
      fields: { paymentChecks117: JSON.stringify({ p1: { issue: 'duplicado', by: 'u2', at: '2026-12-18T18:00:00Z' } }) },
    },
    meta: { buyer: 'Rosa Ficticia' } as AgendaItem117['meta'],
    payments: [payment],
    paid: 400,
    balance: 600,
    turn: '12:00',
    stage: 'Confirmado',
    photoKey: null,
    blocked: false,
  };
}

function props(): OrdersProps117 {
  return {
    port: { deps: { author: 'u1', now: () => '2026-12-18T18:00:00.000Z', store: {}, engine: {} }, current: () => true },
    ctx: { data: { workshop: 'taller-ficticio', sessionKey: 's1' } },
    photos: {},
    current: () => true,
    mutate: vi.fn(async () => null),
    home: vi.fn(),
    initialId: 'o1',
    recorder: 'Ana Ficticia',
    receivers: ['Ana Ficticia'],
  } as unknown as OrdersProps117;
}

const screen = webScreen();

describe('Orders117 · Pagos por revisar', () => {
  beforeEach(() => {
    mocks.readAgenda.mockReset();
    mocks.applyOrder.mockReset();
    mocks.readAgenda.mockResolvedValue([row()]);
  });

  it('Major 3: «Ver pagos por revisar» abre PaymentReview117 y «Volver» regresa al pedido', async () => {
    await screen.mount(() => createElement(Orders117, props()));
    await settle(20);
    expect(byTestId(screen.container, 'order-detail')).toBeTruthy();

    await click(byTestId(screen.container, 'order-pay-review')!);
    expect(byTestId(screen.container, 'issue-sheet')?.open).toBe(true);

    await click(byText(screen.container, 'Ver pagos por revisar', 'button')!);
    const page = byTestId(screen.container, 'review-page');
    expect(page).toBeTruthy();
    const reviewRow = byTestId(screen.container, 'review-row');
    expect(reviewRow?.textContent).toContain('Duplicado');
    expect(reviewRow?.textContent).toContain('Rosa Ficticia');
    expect(byTestId(screen.container, 'order-detail')).toBeNull();

    await click(byTestId(screen.container, 'review-back')!);
    expect(byTestId(screen.container, 'review-page')).toBeNull();
    expect(byTestId(screen.container, 'order-detail')).toBeTruthy();
  });

  it('Minor: «Recibió» nombra a quien anotó el pago, no a la usuaria que revisa', async () => {
    await screen.mount(() => createElement(Orders117, props()));
    await settle(20);
    await click(byTestId(screen.container, 'order-pay-review')!);
    await click(byText(screen.container, 'Ver pagos por revisar', 'button')!);
    await click(byTestId(screen.container, 'review-row')!);
    const sheet = byTestId(screen.container, 'issue-sheet')!;
    expect(sheet.textContent).toContain('Recibió Otra persona. Lo anotó Otra persona.');
    expect(sheet.textContent).not.toContain('Recibió Ana Ficticia');
  });

  it('M2: salir de Pedidos con «Deshacer» abierto encola la anulación igual; si se rechaza, la próxima vez lo avisa', async () => {
    mocks.applyOrder.mockRejectedValueOnce(new Error('Ya se anuló este pago.'));
    const live = props();
    await screen.mount(() => createElement(Orders117, live));
    await settle(20);
    await click(byText(screen.container, 'Anular pago', 'button')!);
    const reason = byTestId(screen.container, 'order-void-reason')!;
    await change(reason, 'duplicado');
    await click(byTestId(screen.container, 'order-void-confirm')!);
    expect(byTestId(screen.container, 'order-void-notice')?.textContent).toContain('Pago anulado.');
    expect(mocks.applyOrder).not.toHaveBeenCalled();

    // Leaving Pedidos unmounts the detail and the hook at once: the write still goes out with the guard of the moment.
    await screen.unmount();
    await settle(20);
    expect(mocks.applyOrder).toHaveBeenCalledTimes(1);
    expect((mocks.applyOrder.mock.calls[0]![0] as OrdersProps117).mutate).toBe(live.mutate);
    expect(mocks.applyOrder.mock.calls[0]![2]).toEqual({ kind: 'reverse', paymentId: 'p1', reason: 'duplicado' });

    await screen.mount(() => createElement(Orders117, props()));
    await settle(20);
    expect(byTestId(screen.container, 'orders-lost')?.textContent).toContain('No se anuló el pago de $4. Ya se anuló este pago.');
    await click(byTestId(screen.container, 'orders-lost-dismiss')!);
    expect(byTestId(screen.container, 'orders-lost')).toBeNull();
  });
});
