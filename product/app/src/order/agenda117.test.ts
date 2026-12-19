import { describe, expect, it, vi } from 'vitest';
import {
  filterAgenda117,
  ORDER_CHANGED_CONFLICT_117,
  PAYMENT_REPLACED_CONFLICT_117,
  PAYMENT_REVERSED_CONFLICT_117,
  PAYMENT_REVIEW_CONFLICT_117,
  PAYMENT_REVIEW_KEPT_CONFLICT_117,
  paymentConflictNotice117,
  readAgenda117,
} from './agenda117';
import type { Payment } from './payments';
import { applyOrder117 } from './actions117';
import type { AgendaItem117, OrderAction117, OrdersProps117 } from './orderTypes117';
import type { OrderRecord } from './repository';

const CANCELLED = 'cancelado' as unknown as OrderRecord['state'];

function order(over: Partial<OrderRecord> = {}): OrderRecord {
  const base: OrderRecord = {
    id: 'o1', quoteId: 'q1', clientId: 'c1', modelId: null, origin: 'propio',
    description: 'café', folio: 'AB-12', folioReview: false, itemsCents: 1000,
    shippingCents: 0, totalCents: 1000, state: 'pendiente' as unknown as OrderRecord['state'],
    stateHistory: [] as unknown as OrderRecord['stateHistory'],
    modality: 'entrega' as unknown as OrderRecord['modality'],
    deliveryDate: '2026-01-31', shiftId: null, deliveryTime: '10:00',
    createdAt: '2026-01-01T00:00:00.000Z', createdBy: 'u1', pending: false,
    practice: false, lines: [] as unknown as OrderRecord['lines'],
    fields: {} as unknown as OrderRecord['fields'],
  };
  return { ...base, ...over };
}

function item(d: Partial<OrderRecord> = {}, over: Partial<AgendaItem117> = {}): AgendaItem117 {
  const o = order(d);
  return {
    order: o, meta: {} as AgendaItem117['meta'], payments: [], paid: 0,
    balance: o.totalCents, turn: '1', stage: '', photoKey: null, blocked: false,
    ...over,
  };
}

const ids = (rows: readonly AgendaItem117[]): string[] => rows.map((r) => r.order.id);

function makeProps(over: Partial<OrdersProps117> = {}): OrdersProps117 {
  return {
    port: {} as OrdersProps117['port'], ctx: {} as OrdersProps117['ctx'],
    photos: {} as OrdersProps117['photos'], current: () => true,
    mutate: async () => null, home: () => {}, ...over,
  } as unknown as OrdersProps117;
}

describe('filterAgenda117', () => {
  it('rolls month boundaries', () => {
    const rows = [
      item({ id: 'a', deliveryDate: '2026-01-31' }),
      item({ id: 'b', deliveryDate: '2026-02-01' }, { turn: '2' }),
      item({ id: 'c', deliveryDate: '2026-02-06' }),
      item({ id: 'd', deliveryDate: '2026-02-07' }),
    ];
    expect(ids(filterAgenda117(rows, '2026-01-31', 0, '', '', ''))).toEqual(['a']);
    expect(ids(filterAgenda117(rows, '2026-01-31', 1, '', '', ''))).toEqual(['b']);
    expect(ids(filterAgenda117(rows, '2026-01-31', 2, '', '', ''))).toEqual(['a', 'b', 'c']);
  });

  it('prefers exact date over period and mode', () => {
    const rows = [
      item({ id: 'a', deliveryDate: '2026-01-31' }),
      item({ id: 'b', deliveryDate: '2026-02-01' }),
    ];
    expect(ids(filterAgenda117(rows, '2026-01-31', 0, '2026-02-01', '', 'Cancelados'))).toEqual(['b']);
  });

  it('matches accents and compact folios', () => {
    const rows = [
      item({ id: 'x', description: 'Café', folio: 'AB-12' }),
      item({ id: 'y', description: 'Té', folio: 'ZZ-99' }),
    ];
    expect(ids(filterAgenda117(rows, '2026-01-31', 3, '', 'cafe', ''))).toEqual(['x']);
    expect(ids(filterAgenda117(rows, '2026-01-31', 3, '', 'ab12', ''))).toEqual(['x']);
  });

  it('handles cancellation, Por cobrar and Atrasados only in period 3', () => {
    const rows = [
      item({ id: 'a', totalCents: 500, deliveryDate: '2026-01-31' }),
      item({ id: 'z', totalCents: 500, deliveryDate: '2026-01-31' }, { paid: 500, balance: 0 }),
      item({ id: 'c', state: CANCELLED, totalCents: 500, deliveryDate: '2026-01-31' }),
    ];
    expect(ids(filterAgenda117(rows, '2026-01-31', 3, '', '', 'Por cobrar'))).toEqual(['a']);
    expect(ids(filterAgenda117(rows, '2026-01-31', 3, '', '', 'Cancelados'))).toEqual(['c']);
    expect(ids(filterAgenda117(rows, '2026-01-31', 0, '', '', 'Por cobrar'))).toEqual(['a', 'z', 'c']);

    const late = [
      item({ id: 'o', deliveryDate: '2026-01-30' }),
      item({ id: 'k', state: CANCELLED, deliveryDate: '2026-01-29' }),
      item({ id: 't', deliveryDate: '2026-01-31' }),
      item({ id: 'f', deliveryDate: '2026-02-01' }),
    ];
    expect(ids(filterAgenda117(late, '2026-01-31', 3, '', '', 'Atrasados'))).toEqual(['o']);
    expect(ids(filterAgenda117(late, '2026-01-31', 0, '', '', 'Atrasados'))).toEqual(['t']);
  });
});

describe('paymentConflictNotice117', () => {
  const base: Payment = {
    id: 'p1', orderId: 'o1', amountCents: 500, method: 'efectivo', effectiveDate: '2026-01-30',
    createdAt: '2026-01-30T10:00:00.000Z', createdBy: 'u1', note: null, reverses: null, replaces: null,
  };
  const conflict = (opId: string, fields: Record<string, unknown>) => ({
    opId, op: { entity: 'payment', kind: 'append', entityId: 'otro', fields },
  });

  it('distingue un reemplazo ya hecho de un pago ya anulado', () => {
    const replaced = [base, { ...base, id: 'p2', effectiveDate: '2026-01-29', replaces: 'p1' }];
    expect(paymentConflictNotice117([conflict('c1', { replaces: 'p1' })], replaced)).toEqual({
      notice: PAYMENT_REPLACED_CONFLICT_117, conflictOpId: 'c1',
    });
    expect(PAYMENT_REPLACED_CONFLICT_117).toBe('Otra persona corrigió este pago primero. Revisa la fecha.');

    const reversed = [base, { ...base, id: 'r1', amountCents: -500, reverses: 'p1' }];
    expect(paymentConflictNotice117([conflict('c2', { replaces: 'p1' })], reversed)).toEqual({
      notice: PAYMENT_REVERSED_CONFLICT_117, conflictOpId: 'c2',
    });
    expect(paymentConflictNotice117([conflict('c3', { reverses: 'p1' })], reversed)).toEqual({
      notice: PAYMENT_REVERSED_CONFLICT_117, conflictOpId: 'c3',
    });
    expect(PAYMENT_REVERSED_CONFLICT_117).toBe('Otra persona anuló este pago primero. Revisa el saldo.');
  });

  it('Minor: anular un pago que otra persona ya corrigió avisa de la corrección, no de una anulación', () => {
    const replaced = [base, { ...base, id: 'p2', effectiveDate: '2026-01-29', replaces: 'p1' }];
    expect(paymentConflictNotice117([conflict('c5', { reverses: 'p1' })], replaced)).toEqual({
      notice: PAYMENT_REPLACED_CONFLICT_117, conflictOpId: 'c5',
    });
  });

  it('Minor: avisa de cualquier conflicto de pedido con el texto genérico', () => {
    const orderConflict = (opId: string, fields: Record<string, unknown>) => ({
      opId, op: { entity: 'order', kind: 'update', entityId: 'o1', fields },
    });
    const expected = { notice: ORDER_CHANGED_CONFLICT_117, conflictOpId: 'c4' };
    expect(ORDER_CHANGED_CONFLICT_117).toBe('Otra persona cambió este pedido. Revisa los datos.');
    expect(paymentConflictNotice117([orderConflict('c4', { folio: 'F-1' })], [base])).toEqual(expected);
  });

  it('Minor: una revisión de pago rechazada lo dice con su texto', () => {
    const orderConflict = { opId: 'c6', op: { entity: 'order', kind: 'update', entityId: 'o1', fields: { paymentChecks117: '{}' } } };
    expect(PAYMENT_REVIEW_CONFLICT_117).toBe('No se guardó tu revisión del pago. Otra persona cambió este pedido.');
    expect(paymentConflictNotice117([orderConflict], [base])).toEqual({ notice: PAYMENT_REVIEW_CONFLICT_117, conflictOpId: 'c6' });
  });

  it('M1: si la reversa ya lleva motivo y resultado, el aviso dice que la revisión quedó guardada en el pago', () => {
    const at = '2026-01-30T10:00:00.000Z';
    const trace = JSON.stringify({ p1: { issue: 'duplicado', by: 'u1', at, result: 'anulado', resolvedAt: at, resolvedBy: 'u1' } });
    const orderConflict = { opId: 'c8', op: { entity: 'order', kind: 'update', entityId: 'o1', fields: { paymentChecks117: trace } } };
    const reversal = { ...base, id: 'r1', amountCents: -base.amountCents, reverses: 'p1', reviewIssue117: 'duplicado' as const, reviewResult117: 'anulado' as const };
    expect(paymentConflictNotice117([orderConflict], [base, reversal])).toEqual({ notice: PAYMENT_REVIEW_KEPT_CONFLICT_117, conflictOpId: 'c8' });
    // A legacy reversal without its reason keeps the plain notice: the reason really was not saved.
    const legacy = { ...reversal, reviewIssue117: undefined, reviewResult117: undefined };
    expect(paymentConflictNotice117([orderConflict], [base, legacy])).toEqual({ notice: PAYMENT_REVIEW_CONFLICT_117, conflictOpId: 'c8' });
  });

  it('Minor 2: nombra el campo de la edición propia rechazada (estado, entrega o nota)', () => {
    const orderConflict = (opId: string, fields: Record<string, unknown>) => ({
      opId, op: { entity: 'order', kind: 'update', entityId: 'o1', fields },
    });
    expect(paymentConflictNotice117([orderConflict('c5', { state: 'listo' })], [base])).toEqual({
      notice: 'No se guardó tu cambio en estado. Otra persona cambió este pedido.', conflictOpId: 'c5',
    });
    expect(paymentConflictNotice117([orderConflict('c6', {
      state: 'entregado', deliveryHistory: '[]', deliveredAt: '2026-01-30T10:00:00.000Z',
    })], [base])).toEqual({
      notice: 'No se guardó tu cambio en entrega. Otra persona cambió este pedido.', conflictOpId: 'c6',
    });
    expect(paymentConflictNotice117([orderConflict('c7', {
      state: 'cancelado', cancelNote: 'Nota ficticia', cancelOutcome: 'ninguno',
    })], [base])).toEqual({
      notice: 'No se guardó tu cambio en nota. Otra persona cambió este pedido.', conflictOpId: 'c7',
    });
  });

  it('Minor 2: un conflicto de quote también muestra aviso', () => {
    const quoteConflict = {
      opId: 'q-conflict',
      op: { entity: 'quote', kind: 'update', entityId: 'q1', fields: { draft117: '{}' } },
    };
    expect(paymentConflictNotice117([quoteConflict], [base])).toEqual({
      notice: ORDER_CHANGED_CONFLICT_117, conflictOpId: 'q-conflict',
    });
  });
});

describe('readAgenda117', () => {
  it('Minor (#574): returns [] when the catalog of the screen is no longer the current one (port.current)', async () => {
    const listRecords = vi.fn(async () => [order()]);
    const props = makeProps({
      current: () => true,
      port: {
        current: () => false,
        deps: { store: { listRecords, listFailed: vi.fn(async () => []), listConflicts: vi.fn(async () => []) } },
      } as unknown as OrdersProps117['port'],
    });
    await expect(readAgenda117(props)).resolves.toEqual([]);
    expect(listRecords).not.toHaveBeenCalled();
  });

  it('returns [] when stale before listRecords', async () => {
    const listRecords = vi.fn(async () => [order()]);
    const listFailed = vi.fn(async () => []);
    const listConflicts = vi.fn(async () => []);
    const props = makeProps({
      current: () => false,
      port: {
        current: () => true,
        deps: { store: { listRecords, listFailed, listConflicts } },
      } as unknown as OrdersProps117['port'],
    });
    await expect(readAgenda117(props)).resolves.toEqual([]);
    expect(listRecords).not.toHaveBeenCalled();
  });

  it('returns [] when stale after listRecords without processing old records', async () => {
    let read = false;
    const listRecords = vi.fn(async () => {
      read = true;
      return [order({ id: 'old' })];
    });
    const listFailed = vi.fn(async () => []);
    const listConflicts = vi.fn(async () => []);
    const photos = new Proxy({}, {
      get: () => { throw new Error('processed old records'); },
    }) as unknown as OrdersProps117['photos'];
    const props = makeProps({
      current: () => !read, photos,
      port: {
        current: () => true,
        deps: { store: { listRecords, listFailed, listConflicts } },
      } as unknown as OrdersProps117['port'],
    });
    await expect(readAgenda117(props)).resolves.toEqual([]);
    expect(listRecords).toHaveBeenCalledTimes(1);
  });
});

describe('applyOrder117', () => {
  it('rejects stale session before payment append', async () => {
    const appendPayment = vi.fn();
    const deps = {
      store: {},
      engine: { appendPayment },
      author: {},
    };
    const props = {
      ...makeProps(),
      port: { deps } as unknown as OrdersProps117['port'],
      current: () => false,
      mutate: async (work: (d: unknown) => Promise<unknown>) => work(deps),
    } as unknown as OrdersProps117;
    const action = {
      kind: 'pay', cents: 500, method: 'efectivo',
      at: '2026-01-31T12:00:00.000Z', receiver: 'Ana',
    } as unknown as OrderAction117;

    await expect(applyOrder117(props, item({ id: 'a' }), action)).rejects.toThrow();
    expect(appendPayment).not.toHaveBeenCalled();
  });
});
