import { act, createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { Payment } from '../order/payments';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import { retentionTombstoneSummary118 } from '../../../shared/src/domain/retention118';
import {
  deferredPaymentScope117,
  deferredPaymentStorageKey117,
  readDeferredPaymentIntents117,
  saveDeferredPaymentIntent117,
} from '../order/deferredPayment117';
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
const scope = deferredPaymentScope117('u1', 'taller-ficticio');

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    key: (index: number) => [...values.keys()][index] ?? null,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, String(value)); },
    removeItem: (key: string) => { values.delete(key); },
    clear: () => { values.clear(); },
  };
}

const globals = globalThis as Record<string, unknown>;
const previousStorage = globals.localStorage;
const storage = () => globals.localStorage as ReturnType<typeof memoryStorage>;

describe('Orders117 · Pagos por revisar', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-18T18:00:00.000Z'));
    mocks.readAgenda.mockReset();
    mocks.applyOrder.mockReset();
    mocks.readAgenda.mockResolvedValue([row()]);
    globals.localStorage = memoryStorage();
  });
  afterEach(() => {
    vi.useRealTimers();
    globals.localStorage = previousStorage;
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

  it('Minor: «Recibió» no inventa ni repite a quien anotó el pago', async () => {
    await screen.mount(() => createElement(Orders117, props()));
    await settle(20);
    await click(byTestId(screen.container, 'order-pay-review')!);
    await click(byText(screen.container, 'Ver pagos por revisar', 'button')!);
    await click(byTestId(screen.container, 'review-row')!);
    const sheet = byTestId(screen.container, 'issue-sheet')!;
    expect(sheet.textContent).toContain('Lo anotó Otra persona.');
    expect(sheet.textContent).not.toContain('Recibió');
    expect(sheet.textContent).not.toContain('Recibió Otra persona');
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
    expect(readDeferredPaymentIntents117(scope)).toHaveLength(1);

    await screen.mount(() => createElement(Orders117, props()));
    await settle(20);
    expect(mocks.applyOrder).toHaveBeenCalledTimes(1);
    const pending = byTestId(screen.container, 'orders-pending')!;
    expect(pending.textContent).toContain('Rosa Ficticia');
    expect(pending.textContent).toContain('Folio D1-0001');
    expect(pending.textContent).toContain('$4.00 · 10 de diciembre');
    expect(pending.textContent).toContain('La anulación del pago no alcanzó a guardarse.');
    expect(byText(screen.container, 'Anular ahora', 'button')).toBeTruthy();
    expect(byText(screen.container, 'Descartar', 'button')).toBeTruthy();
    await click(byTestId(screen.container, 'orders-pending-discard')!);
    expect(byTestId(screen.container, 'orders-pending')).toBeNull();
    expect(readDeferredPaymentIntents117(scope)).toEqual([]);
  });

  it('Minor 2: el aviso muestra importe y fecha leídos del pedido, no repite el folio y usa role=status sin alert', async () => {
    const stored = JSON.stringify([{
      paymentId: 'p1', orderId: 'o1', folio: 'D1-0001', kind: 'void', reason: 'duplicado',
      at: '2026-12-18T18:00:00Z', buyer: 'Clienta falsa', amountCents: 999999, effectiveDate: '1999-01-01',
    }]);
    storage().setItem(deferredPaymentStorageKey117(scope), stored);
    await screen.mount(() => createElement(Orders117, props()));
    await settle(30);

    const pending = byTestId(screen.container, 'orders-pending')!;
    expect(pending.getAttribute('role')).toBe('status');
    expect(pending.querySelector('[role="alert"]')).toBeNull();
    expect(pending.querySelector('[role="status"]')).toBeNull();
    expect(pending.textContent).toContain('Rosa Ficticia');
    expect(pending.textContent).toContain('$4.00 · 10 de diciembre');
    expect(pending.textContent).not.toContain('Clienta falsa');
    expect(pending.textContent).not.toContain('999999');
    expect(pending.textContent).not.toContain('1999');
    expect((pending.textContent ?? '').split('D1-0001')).toHaveLength(2);
  });

  it('Major: programar guarda la intención en localStorage sin datos personales y «Deshacer» la borra', async () => {
    await screen.mount(() => createElement(Orders117, props()));
    await settle(20);
    await click(byText(screen.container, 'Anular pago', 'button')!);
    await change(byTestId(screen.container, 'order-void-reason')!, 'duplicado');
    await click(byTestId(screen.container, 'order-void-confirm')!);

    expect(readDeferredPaymentIntents117(scope)).toMatchObject([
      { paymentId: 'p1', orderId: 'o1', folio: 'D1-0001', kind: 'void', reason: 'duplicado' },
    ]);
    const stored = storage().getItem(deferredPaymentStorageKey117(scope)) ?? '';
    expect(stored).not.toContain('Rosa Ficticia');
    expect(stored).not.toContain('400');

    await click(byTestId(screen.container, 'order-undo')!);
    expect(readDeferredPaymentIntents117(scope)).toEqual([]);
    expect(storage().getItem(deferredPaymentStorageKey117(scope))).toBeNull();
  });

  it('Major v10: «Anular ahora» abre la confirmación con motivo y saldo resultante, y nada se escribe todavía', async () => {
    saveDeferredPaymentIntent117(scope, {
      paymentId: 'p1', orderId: 'o1', folio: 'D1-0001', kind: 'void', reason: 'duplicado', at: '2026-12-18T18:00:00Z',
    });
    await screen.mount(() => createElement(Orders117, props()));
    await settle(30);

    await click(byTestId(screen.container, 'orders-pending-apply')!);
    const sheet = byTestId(screen.container, 'issue-sheet')!;
    expect(sheet.open).toBe(true);
    expect(sheet.textContent).toContain('¿Anular pago?');
    expect(sheet.textContent).toContain('Motivo: Duplicado');
    expect(sheet.textContent).toContain('Quedarán por cobrar $10.00. El pago original seguirá en el historial.');
    expect(byText(screen.container, 'Confirmar anulación', 'button')).toBeTruthy();
    expect(mocks.applyOrder).not.toHaveBeenCalled();
    expect(readDeferredPaymentIntents117(scope)).toHaveLength(1);
  });

  it('Major v10: confirmar muestra «Pago anulado.» con «Deshacer» de 8 s y «Deshacer» no escribe y descarta la intención', async () => {
    saveDeferredPaymentIntent117(scope, {
      paymentId: 'p1', orderId: 'o1', folio: 'D1-0001', kind: 'void', reason: 'duplicado', at: '2026-12-18T18:00:00Z',
    });
    await screen.mount(() => createElement(Orders117, props()));
    await settle(30);

    await click(byTestId(screen.container, 'orders-pending-apply')!);
    await click(byTestId(screen.container, 'issue-confirm-void')!);
    expect(byTestId(screen.container, 'issue-voided')?.textContent).toContain('Pago anulado.');
    expect(byTestId(screen.container, 'issue-undo')).toBeTruthy();
    expect(mocks.applyOrder).not.toHaveBeenCalled();
    expect(readDeferredPaymentIntents117(scope)).toHaveLength(1);

    // Same as the normal flow: «Deshacer» drops the saved intention too.
    await click(byTestId(screen.container, 'issue-undo')!);
    expect(mocks.applyOrder).not.toHaveBeenCalled();
    expect(readDeferredPaymentIntents117(scope)).toEqual([]);
    expect(storage().getItem(deferredPaymentStorageKey117(scope))).toBeNull();
    expect(byTestId(screen.container, 'orders-pending')).toBeNull();
    await act(async () => { await vi.advanceTimersByTimeAsync(8000); });
    await settle(30);
    expect(mocks.applyOrder).not.toHaveBeenCalled();
  });

  it('Major v10: pasados los 8 s, la anulación confirmada escribe una vez y borra la intención', async () => {
    saveDeferredPaymentIntent117(scope, {
      paymentId: 'p1', orderId: 'o1', folio: 'D1-0001', kind: 'void', reason: 'duplicado', at: '2026-12-18T18:00:00Z',
    });
    mocks.applyOrder.mockResolvedValue(row());
    await screen.mount(() => createElement(Orders117, props()));
    await settle(30);

    const pending = byTestId(screen.container, 'orders-pending')!;
    expect(pending.textContent).toContain('Rosa Ficticia');
    expect(pending.textContent).toContain('La anulación del pago no alcanzó a guardarse.');
    await click(byTestId(screen.container, 'orders-pending-apply')!);
    await click(byTestId(screen.container, 'issue-confirm-void')!);
    expect(mocks.applyOrder).not.toHaveBeenCalled();
    await act(async () => { await vi.advanceTimersByTimeAsync(8000); });
    await settle(30);

    expect(mocks.applyOrder).toHaveBeenCalledTimes(1);
    expect(mocks.applyOrder.mock.calls[0]![2]).toEqual({ kind: 'reverse', paymentId: 'p1', reason: 'duplicado' });
    expect(readDeferredPaymentIntents117(scope)).toEqual([]);
    expect(byTestId(screen.container, 'orders-pending')).toBeNull();
  });

  it('Major: «Descartar» borra la intención sin escribir', async () => {
    saveDeferredPaymentIntent117(scope, {
      paymentId: 'p1', orderId: 'o1', folio: 'D1-0001', kind: 'void', reason: 'duplicado', at: '2026-12-18T18:00:00Z',
    });
    await screen.mount(() => createElement(Orders117, props()));
    await settle(30);
    expect(byTestId(screen.container, 'orders-pending')).toBeTruthy();

    await click(byTestId(screen.container, 'orders-pending-discard')!);
    expect(mocks.applyOrder).not.toHaveBeenCalled();
    expect(readDeferredPaymentIntents117(scope)).toEqual([]);
    expect(byTestId(screen.container, 'orders-pending')).toBeNull();
  });

  it('Major v10: una intención de corrección abre la confirmación con la fecha guardada y al vencer los 8 s escribe esa fecha', async () => {
    saveDeferredPaymentIntent117(scope, {
      paymentId: 'p1', orderId: 'o1', folio: 'D1-0001', kind: 'correct', reason: 'fecha_incorrecta', date: '2026-12-09',
      at: '2026-12-18T18:00:00Z',
    });
    mocks.applyOrder.mockResolvedValue(row());
    await screen.mount(() => createElement(Orders117, props()));
    await settle(30);

    const pending = byTestId(screen.container, 'orders-pending')!;
    expect(pending.textContent).toContain('La corrección de la fecha del pago no alcanzó a guardarse.');
    const apply = byText(screen.container, 'Corregir ahora', 'button')!;
    await click(apply);
    const sheet = byTestId(screen.container, 'issue-sheet')!;
    expect(sheet.textContent).toContain('¿Corregir fecha?');
    expect(sheet.textContent).toContain('Fecha correcta: 9 de diciembre');
    expect(mocks.applyOrder).not.toHaveBeenCalled();
    await click(byTestId(screen.container, 'issue-confirm-correct')!);
    expect(byTestId(screen.container, 'issue-corrected')?.textContent).toContain('Fecha corregida.');
    expect(byTestId(screen.container, 'issue-undo')).toBeTruthy();
    await act(async () => { await vi.advanceTimersByTimeAsync(8000); });
    await settle(30);
    expect(mocks.applyOrder.mock.calls[0]![2]).toEqual({ kind: 'correctDate', paymentId: 'p1', date: '2026-12-09' });
    expect(readDeferredPaymentIntents117(scope)).toEqual([]);
  });

  it('Major: otra cuenta o taller no ve la intención guardada', async () => {
    saveDeferredPaymentIntent117(scope, {
      paymentId: 'p1', orderId: 'o1', folio: 'D1-0001', kind: 'void', reason: 'duplicado', at: '2026-12-18T18:00:00Z',
    });
    const base = props();
    const otherAccount = {
      ...base,
      port: { ...base.port, deps: { ...base.port.deps, author: 'u2' } },
    } as unknown as OrdersProps117;
    await screen.mount(() => createElement(Orders117, otherAccount));
    await settle(30);
    expect(byTestId(screen.container, 'orders-pending')).toBeNull();

    const otherWorkshop = {
      ...base,
      ctx: { data: { workshop: 'otro-taller', sessionKey: 's1' } },
    } as unknown as OrdersProps117;
    await screen.mount(() => createElement(Orders117, otherWorkshop));
    await settle(30);
    expect(byTestId(screen.container, 'orders-pending')).toBeNull();
    expect(readDeferredPaymentIntents117(scope)).toHaveLength(1);
  });

  it('#651: el libro real de Pagos por revisar monta readOrderTombstones118, deduplica por pedido y conserva folio', async () => {
    const liveOrder = row();
    const tombstoneFields = retentionTombstoneSummary118('order', {
      createdBy: 'u2', createdAt: '2026-12-10T10:00:00.000Z', quoteId: 'q-tomb', folio: 'D1-0300',
      origin: 'propio', description: 'Ramo privado ficticio', lines: '[]', itemsCents: 1000, shippingCents: 0,
      totalCents: 1000, state: 'entregado', stateHistory: '[]', modality: 'recoleccion', deliveryDate: '2026-12-21',
      paymentChecks117: JSON.stringify({ pt: { issue: 'rechazado', by: 'u2', at: '2026-12-18T18:00:00.000Z' } }),
      recipientName: 'No debe salir', notes: 'Tampoco',
    });
    const records: LocalRecord[] = [
      { entity: 'order', id: 'o1', revision: 1, lastOpId: null, updatedBy: 'u2', seq: 1, deleted: false, fields: liveOrder.order.fields },
      { entity: 'payment', id: 'p1', revision: 1, lastOpId: null, updatedBy: 'u2', seq: 2, deleted: false, fields: {
        createdBy: 'u2', createdAt: '2026-12-10T18:00:00Z', orderId: 'o1', amountCents: 400,
        method: 'efectivo', effectiveDate: '2026-12-10', reverses: null, note: null,
      } },
      { entity: 'order', id: 'o-tomb', revision: 3, lastOpId: null, updatedBy: 'limpieza', seq: 3, deleted: true, fields: tombstoneFields },
      { entity: 'payment', id: 'pt', revision: 1, lastOpId: null, updatedBy: 'u2', seq: 4, deleted: false, fields: {
        createdBy: 'u2', createdAt: '2026-12-10T18:00:00Z', orderId: 'o-tomb', amountCents: 600,
        method: 'efectivo', effectiveDate: '2026-12-10', reverses: null, note: null,
      } },
      // A duplicated live id in a stale tombstone must never replace or repeat the live order.
      { entity: 'order', id: 'o1', revision: 4, lastOpId: null, updatedBy: 'limpieza', seq: 5, deleted: true, fields: retentionTombstoneSummary118('order', {
        createdBy: 'u2', createdAt: '2026-12-10T10:00:00.000Z', quoteId: 'q-dup', folio: 'D1-9999',
        origin: 'propio', description: 'Duplicado', lines: '[]', itemsCents: 9999, shippingCents: 0,
        totalCents: 9999, state: 'entregado', stateHistory: '[]', modality: 'recoleccion', deliveryDate: '2026-12-21',
      }) },
    ];
    const base = props();
    const withBook = {
      ...base,
      reviewInbox: true,
      initialId: undefined,
      port: { ...base.port, deps: { ...base.port.deps, store: { listRecords: vi.fn(async () => records) } } },
    } as unknown as OrdersProps117;

    await screen.mount(() => createElement(Orders117, withBook));
    await settle(30);
    const rows = screen.container.querySelectorAll('[data-testid="review-row"]');
    expect(rows).toHaveLength(2);
    const text = [...rows].map((node) => node.textContent ?? '').join(' | ');
    expect(text).toContain('D1-0001');
    expect(text).toContain('D1-0300');
    expect(text).not.toContain('D1-9999');
    expect(text).not.toContain('No debe salir');
  });
});
