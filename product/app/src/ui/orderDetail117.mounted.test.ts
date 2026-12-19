import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { Payment } from '../order/payments';
import type { OrderRecord } from '../order/repository';
import { OrderDetail117 } from './OrderDetail117.web';
import type { useOrders117 } from './useOrders117';
import { allByTag, byTestId, byText, change, click, propsOf, settle, webScreen } from '../test/webDom';

const payment: Payment = {
  id: 'p1', orderId: 'o1', amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10',
  createdAt: '2026-12-10T18:00:00Z', createdBy: 'u1', note: null, reverses: null, replaces: null,
};

function makeItem(fields: OrderRecord['fields'] = {}): AgendaItem117 {
  const order: OrderRecord = {
    id: 'o1', quoteId: 'q1', clientId: null, modelId: null, origin: 'propio', description: 'Ramo ficticio', folio: 'D1-0001',
    folioReview: false, itemsCents: 1000, shippingCents: 0, totalCents: 1000, state: 'confirmado', stateHistory: [],
    modality: 'recoleccion', deliveryDate: '2026-12-20', shiftId: null, deliveryTime: '12:00',
    createdAt: '2026-12-18T18:00:00Z', createdBy: 'u1', pending: false, practice: false, lines: [], fields,
  };
  return {
    order,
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

function makeH() {
  return {
    rows: [], selected: null, busy: false, error: '', notice: '', conflictId: '',
    open: vi.fn(), back: vi.fn(), refresh: vi.fn(), dismissNotice: vi.fn(async () => true),
    run: vi.fn(async () => true), runOn: vi.fn(async () => true), lastError: () => '',
    writeDeferred: vi.fn(async () => true), lost: '', dismissLost: vi.fn(),
  } as unknown as ReturnType<typeof useOrders117>;
}

function makeProps(): OrdersProps117 {
  return {
    port: { deps: { author: 'u1', now: () => '2026-12-18T18:00:00.000Z' } },
    ctx: {}, photos: {}, current: () => true, mutate: vi.fn(async () => null), home: vi.fn(),
    recorder: 'Ana Ficticia', receivers: ['Ana Ficticia'],
  } as unknown as OrdersProps117;
}

const screen = webScreen();

describe('OrderDetail117 montado', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('Major 4: «Anular pago» directo exige motivo sin preselección, deshabilita con causa y deja el rastro', async () => {
    const h = makeH();
    const item = makeItem();
    await screen.mount(() => createElement(OrderDetail117, { props: makeProps(), h, item }));

    await click(byText(screen.container, 'Anular pago', 'button')!);
    const dialog = allByTag(screen.container, 'dialog')[0]!;
    expect(dialog.open).toBe(true);

    const reason = byTestId(screen.container, 'order-void-reason')!;
    const confirm = byTestId(screen.container, 'order-void-confirm')!;
    expect(propsOf(reason)?.value).toBe('');
    expect(propsOf(confirm)?.disabled).toBe(true);
    expect(byTestId(screen.container, 'order-void-cause')?.textContent).toContain('Elige el motivo de la anulación.');

    await change(reason, 'rechazado');
    expect(propsOf(byTestId(screen.container, 'order-void-confirm')!)?.disabled).toBe(false);
    expect(byTestId(screen.container, 'order-void-cause')).toBeNull();

    await click(byTestId(screen.container, 'order-void-confirm')!);
    expect(byTestId(screen.container, 'order-void-notice')?.textContent).toContain('Pago anulado.');
    expect(byTestId(screen.container, 'order-undo')).toBeTruthy();
    expect(h.writeDeferred).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(8000);
    await settle();
    expect(h.writeDeferred).toHaveBeenCalledTimes(1);
    expect(h.writeDeferred).toHaveBeenCalledWith('o1', { kind: 'reverse', paymentId: 'p1', reason: 'rechazado' }, false);
    expect(byTestId(screen.container, 'order-void-notice')).toBeNull();
  });

  it('#574: sin el permiso «pedidos» se ocultan «Anular pago» y «Revisar pago»', async () => {
    const h = makeH();
    const props = { ...makeProps(), canWrite: (permission: string | null) => permission !== 'pedidos' } as unknown as OrdersProps117;
    await screen.mount(() => createElement(OrderDetail117, { props, h, item: makeItem() }));
    expect(byText(screen.container, 'Anular pago', 'button')).toBeNull();
    expect(byTestId(screen.container, 'order-pay-review')).toBeNull();
    expect(allByTag(screen.container, 'dialog')).toHaveLength(0);
  });

  it('Major 5: Deshacer cancela el «Anular pago» directo sin escribir', async () => {
    const h = makeH();
    await screen.mount(() => createElement(OrderDetail117, { props: makeProps(), h, item: makeItem() }));

    await click(byText(screen.container, 'Anular pago', 'button')!);
    await change(byTestId(screen.container, 'order-void-reason')!, 'duplicado');
    await click(byTestId(screen.container, 'order-void-confirm')!);
    await click(byTestId(screen.container, 'order-undo')!);
    expect(byTestId(screen.container, 'order-void-notice')).toBeNull();

    await vi.advanceTimersByTimeAsync(20000);
    await settle();
    expect(h.writeDeferred).not.toHaveBeenCalled();
  });

  it('Major 5: al desmontar con el aviso abierto encola la anulación una sola vez', async () => {
    const h = makeH();
    await screen.mount(() => createElement(OrderDetail117, { props: makeProps(), h, item: makeItem() }));

    await click(byText(screen.container, 'Anular pago', 'button')!);
    await change(byTestId(screen.container, 'order-void-reason')!, 'rechazado');
    await click(byTestId(screen.container, 'order-void-confirm')!);
    expect(h.writeDeferred).not.toHaveBeenCalled();

    await screen.unmount();
    await settle();
    // Leaving: the hook writes straight with the guard of the moment, without needing Pedidos mounted.
    expect(h.writeDeferred).toHaveBeenCalledTimes(1);
    expect(h.writeDeferred).toHaveBeenCalledWith('o1', { kind: 'reverse', paymentId: 'p1', reason: 'rechazado' }, true);
  });

  it('M2: al ocultar o cerrar la pestaña con el aviso abierto encola la anulación de inmediato', async () => {
    const listeners: Record<string, Array<() => void>> = {};
    const win = (globalThis as unknown as { window: Record<string, unknown> }).window;
    const saved = { add: win.addEventListener, remove: win.removeEventListener };
    win.addEventListener = (type: string, listener: () => void) => { (listeners[type] ??= []).push(listener); };
    win.removeEventListener = (type: string, listener: () => void) => {
      listeners[type] = (listeners[type] ?? []).filter((entry) => entry !== listener);
    };
    try {
      const h = makeH();
      await screen.mount(() => createElement(OrderDetail117, { props: makeProps(), h, item: makeItem() }));
      await click(byText(screen.container, 'Anular pago', 'button')!);
      await change(byTestId(screen.container, 'order-void-reason')!, 'duplicado');
      await click(byTestId(screen.container, 'order-void-confirm')!);
      expect(listeners.pagehide).toHaveLength(1);

      for (const listener of [...listeners.pagehide!]) listener();
      await settle();
      expect(h.writeDeferred).toHaveBeenCalledTimes(1);
      expect(h.writeDeferred).toHaveBeenCalledWith('o1', { kind: 'reverse', paymentId: 'p1', reason: 'duplicado' }, false);
      expect(listeners.pagehide).toHaveLength(0);

      await vi.advanceTimersByTimeAsync(20000);
      await screen.unmount();
      await settle();
      expect(h.writeDeferred).toHaveBeenCalledTimes(1);
    } finally {
      win.addEventListener = saved.add;
      win.removeEventListener = saved.remove;
    }
  });

  it('M1: un pago anulado muestra su motivo aunque el rastro del pedido se haya perdido en un conflicto', async () => {
    const h = makeH();
    const item = makeItem({
      // The order still holds the open mark of another account: its update won, ours lost the conflict.
      paymentChecks117: JSON.stringify({ p1: { issue: 'rechazado', by: 'u2', at: '2026-12-10T18:00:00Z' } }),
    });
    const reversal: Payment = {
      ...payment, id: 'r1', amountCents: -400, reverses: 'p1', createdAt: '2026-12-18T18:00:00Z',
      reviewIssue117: 'duplicado', reviewResult117: 'anulado',
    };
    item.payments = [reversal, payment];
    item.paid = 0;
    item.balance = 1000;
    await screen.mount(() => createElement(OrderDetail117, { props: makeProps(), h, item }));
    expect(byTestId(screen.container, 'order-pay-outcome')?.textContent).toBe('Pago anulado · Motivo: Duplicado.');
    // Neither «Resolver» nor «Revisar pago» is offered again for the voided payment.
    expect(byTestId(screen.container, 'order-pay-review')).toBeNull();
  });

  it('Minor: tras resolver un pago el foco va al resumen del pedido, no a body', async () => {
    const h = makeH();
    const item = makeItem({
      paymentChecks117: JSON.stringify({ p1: { issue: 'duplicado', by: 'u1', at: '2026-12-10T18:00:00Z' } }),
    });
    await screen.mount(() => createElement(OrderDetail117, { props: makeProps(), h, item }));

    const trigger = byTestId(screen.container, 'order-pay-review')!;
    trigger.focus();
    expect(screen.document.activeElement).toBe(trigger);
    await click(trigger);
    expect(byTestId(screen.container, 'issue-sheet')?.open).toBe(true);

    await click(byTestId(screen.container, 'issue-ok')!);
    await settle();
    expect(h.run).toHaveBeenCalledWith({ kind: 'confirm', paymentId: 'p1' });
    const last = screen.focusLog.at(-1);
    expect(last?.getAttribute('data-testid')).toBe('order-summary');
  });
});
