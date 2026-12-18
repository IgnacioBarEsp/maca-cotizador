import { describe, expect, it, vi } from 'vitest';
import { filterAgenda117, readAgenda117 } from './agenda117';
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

describe('readAgenda117', () => {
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
