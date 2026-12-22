import { describe, expect, it } from 'vitest';
import type { OrderRecord } from './repository';
import { paymentSummary, type Payment } from './payments';
import { sales117, salesBuckets117, salesRows117, salesTop117, startSales117, type Sale543 } from './sales117';

type OrderSeed = Partial<OrderRecord> & { id: string };

function line(quantity: number): OrderRecord['lines'][number] {
  return {
    quantity,
    qty: quantity,
    count: quantity,
    units: quantity,
    itemCount: quantity,
    description: 'Ramo',
  } as unknown as OrderRecord['lines'][number];
}

function order(seed: OrderSeed): OrderRecord {
  const itemsCents = seed.itemsCents ?? 1000;
  const shippingCents = seed.shippingCents ?? 0;
  return {
    description: 'Ramo',
    itemsCents,
    shippingCents,
    totalCents: seed.totalCents ?? itemsCents + shippingCents,
    state: 'confirmado' as OrderRecord['state'],
    deliveryDate: '2026-01-15',
    practice: false,
    lines: [line(1)],
    ...seed,
  } as unknown as OrderRecord;
}

function payment(seed: Partial<Payment> & Pick<Payment, 'id' | 'orderId' | 'amountCents'>): Payment {
  return {
    method: 'efectivo',
    effectiveDate: '2026-01-10',
    createdAt: '2026-01-10T12:00:00.000Z',
    createdBy: 'tester',
    note: null,
    reverses: null,
    ...seed,
  } as Payment;
}

function saleRow(
  day: string,
  label: string,
  total: number,
  items: number,
  paid = 0,
  balance = total - paid,
): Sale543 {
  return { day, label, total, items, paid, balance };
}

function requireRow(rows: readonly Sale543[], label: string): Sale543 {
  const row = rows.find((r) => r.label === label);
  if (!row) throw new Error(`missing row ${label}`);
  return row;
}

describe('sales117', () => {
  it('builds rows from non-practice non-cancelled orders, ignores orphan payments, and nets reversals across dates', () => {
    const p1 = payment({ id: 'p1', orderId: 'o1', amountCents: 6000, effectiveDate: '2026-01-10' });
    const rev = payment({
      id: 'r1',
      orderId: 'o1',
      amountCents: -6000,
      effectiveDate: '2026-01-12',
      reverses: 'p1',
    });
    const p2 = payment({ id: 'p2', orderId: 'o1', amountCents: 4000, effectiveDate: '2026-01-14' });
    const orphan = payment({ id: 'px', orderId: 'missing', amountCents: 9000, effectiveDate: '2026-01-13' });

    const orders: OrderRecord[] = [
      order({ id: 'o1', deliveryDate: '2026-01-15', itemsCents: 10000, shippingCents: 0, totalCents: 10000, lines: [line(1)] }),
      order({ id: 'op', deliveryDate: '2026-01-15', itemsCents: 5000, totalCents: 5000, practice: true }),
      order({
        id: 'oc',
        deliveryDate: '2026-01-15',
        itemsCents: 7000,
        totalCents: 7000,
        state: 'cancelado' as OrderRecord['state'],
      }),
      order({ id: 'of', deliveryDate: '2026-02-01', itemsCents: 2000, totalCents: 2000, lines: [line(1)] }),
    ];
    const sizes = new Map<string, string>([
      ['o1', 'Grande'],
      ['op', 'Prueba'],
      ['oc', 'Cancelado'],
      ['of', 'Futuro'],
    ]);

    const rows = salesRows117(orders, [p1, rev, p2, orphan], sizes);
    expect(rows).toHaveLength(2);

    const expected = paymentSummary(10000, [p1, rev, p2]);
    expect(Number(expected.paid)).toBe(4000);
    expect(Number(expected.balance)).toBe(6000);

    expect(requireRow(rows, 'Ramo · Grande')).toMatchObject({
      day: '2026-01-15',
      label: 'Ramo · Grande',
      total: 10000,
      items: 10000,
      paid: 4000,
      balance: 6000,
    });
    expect(requireRow(rows, 'Ramo · Futuro')).toMatchObject({
      day: '2026-02-01',
      label: 'Ramo · Futuro',
      total: 2000,
      items: 2000,
    });
  });

  it('excludes shipping from bouquet total, separates same-name sizes, and accepts an empty sizes map', () => {
    const grande = order({
      id: 'g',
      description: 'Ramo',
      deliveryDate: '2026-01-20',
      itemsCents: 10000,
      shippingCents: 1500,
      totalCents: 11500,
      lines: [line(2)],
    });
    const chico = order({
      id: 'c',
      description: 'Ramo',
      deliveryDate: '2026-01-21',
      itemsCents: 2000,
      shippingCents: 0,
      totalCents: 2000,
      lines: [line(1)],
    });
    const sizes = new Map<string, string>([
      ['g', 'Grande'],
      ['c', 'Chico'],
    ]);

    const rows = salesRows117([grande, chico], [], sizes);
    expect(rows.map((r) => r.label).sort()).toEqual(['Ramo · Chico', 'Ramo · Grande']);
    expect(requireRow(rows, 'Ramo · Grande')).toMatchObject({ total: 11500, items: 10000, paid: 0 });
    expect(requireRow(rows, 'Ramo · Chico')).toMatchObject({ total: 2000, items: 2000 });

    const loose = salesRows117([chico], [], new Map<string, string>());
    expect(loose).toHaveLength(1);
    expect(loose[0]?.total).toBe(2000);
  });

  it('aggregates inclusive date ends, excludes future rows, and rounds 0.5 cents up', () => {
    const rows: Sale543[] = [
      saleRow('2026-01-01', 'A', 100, 100, 40, 60),
      saleRow('2026-01-31', 'A', 101, 101, 101, 0),
      saleRow('2026-02-01', 'B', 999, 999, 0, 999),
    ];

    const view = sales117(rows, '2026-01-01', '2026-01-31');
    expect(view).toMatchObject({
      kind: 'ok',
      count: 2,
      total: 201,
      average: 101,
      paid: 141,
      balance: 60,
      percent: 70.1,
      ranking: [{ label: 'A', count: 2, total: 201 }],
    });
  });

  it('ranks by item count then amount, counting items only', () => {
    const rows: Sale543[] = [
      saleRow('2026-01-02', 'Chico', 1000, 900),
      saleRow('2026-01-03', 'Chico', 1000, 900),
      saleRow('2026-01-04', 'Grande', 3000, 2700),
      saleRow('2026-01-05', 'Mini', 100, 100),
    ];

    const view = sales117(rows, '2026-01-01', '2026-01-31');
    expect(view.kind).toBe('ok');
    if (view.kind !== 'ok') throw new Error('expected ok');

    expect(view.count).toBe(4);
    expect(view.total).toBe(5100);
    expect(view.ranking).toEqual([
      { label: 'Chico', count: 2, total: 1800 },
      { label: 'Grande', count: 1, total: 2700 },
      { label: 'Mini', count: 1, total: 100 },
    ]);
  });

  it('handles a leap-day range and zero totals without NaN', () => {
    const rows: Sale543[] = [saleRow('2024-02-29', 'Cero', 0, 0, 0, 0)];
    const view = sales117(rows, '2024-02-29', '2024-02-29');

    expect(view).toMatchObject({
      kind: 'ok',
      count: 1,
      total: 0,
      average: 0,
      paid: 0,
      balance: 0,
      percent: 0,
      ranking: [{ label: 'Cero', count: 1, total: 0 }],
    });
  });

  it('rejects invalid dates and reports empty ranges', () => {
    expect(sales117([], '2026-02-29', '2026-03-01')).toEqual({ kind: 'invalid' });
    expect(sales117([], '2026-04-31', '2026-05-01')).toEqual({ kind: 'invalid' });
    expect(sales117([], '2026-01-31', '2026-01-01')).toEqual({ kind: 'invalid' });
    expect(sales117([], '2026-01-01', '2026-01-31')).toEqual({ kind: 'empty' });
    expect(sales117([saleRow('2026-02-01', 'A', 1, 1)], '2026-01-01', '2026-01-31')).toEqual({
      kind: 'empty',
    });
  });

  it('fails closed on unsafe aggregation', () => {
    const max = Number.MAX_SAFE_INTEGER;
    const rows: Sale543[] = [
      saleRow('2026-01-01', 'A', max, 1, 0, max),
      saleRow('2026-01-02', 'B', 1, 1, 0, 1),
    ];

    expect(sales117(rows, '2026-01-01', '2026-01-31')).toEqual({ kind: 'error' });
  });

  it('agrupa la gráfica por día hasta 10 días y por semana desde 11, sin sacar el rango', () => {
    const rows = [
      saleRow('2026-12-18', 'A', 100, 80, 60, 40),
      saleRow('2026-12-22', 'B', 200, 200, 50, 150),
      saleRow('2026-12-23', 'C', 999, 999, 0, 999),
    ];
    const day = salesBuckets117(rows, '2026-12-18', '2026-12-22');
    expect(day?.kind).toBe('day');
    expect(day?.buckets.map((bucket) => bucket.key)).toEqual([
      '2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22',
    ]);
    expect(day?.buckets[0]).toMatchObject({ key: '2026-12-18', orders: 1, paid: 60, balance: 40, total: 100 });
    expect(day?.buckets[4]).toMatchObject({ key: '2026-12-22', orders: 1, paid: 50, balance: 150, total: 200 });

    const week = salesBuckets117([
      saleRow('2026-12-01', 'A', 100, 100, 100, 0),
      saleRow('2026-12-06', 'B', 200, 200, 0, 200),
      saleRow('2026-12-07', 'C', 50, 50, 50, 0),
    ], '2026-12-01', '2026-12-21');
    expect(week?.kind).toBe('week');
    expect(week?.buckets.map((bucket) => bucket.key)).toEqual([
      '2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21',
    ]);
    expect(week?.buckets[0]).toMatchObject({ key: '2026-11-30', orders: 2, paid: 100, balance: 200, total: 300 });
    expect(week?.buckets[1]).toMatchObject({ key: '2026-12-07', orders: 1, paid: 50, balance: 0, total: 50 });
    expect(salesBuckets117(rows, '2026-12-22', '2026-12-18')).toBeNull();
  });

  it('deja cinco ramos y agrupa el resto en «Otros»', () => {
    const ranking = Array.from({ length: 6 }, (_, index) => ({
      label: `Ramo ${index + 1}`, count: index + 1, total: (index + 1) * 100,
    }));
    expect(salesTop117(ranking)).toEqual([
      ...ranking.slice(0, 5),
      { label: 'Otros', count: 6, total: 600 },
    ]);
    expect(salesTop117(ranking.slice(0, 5))).toEqual(ranking.slice(0, 5));
  });

  it('computes inclusive window starts for 7, 30, 90, and initial 31', () => {
    expect(startSales117('2026-12-31', 7)).toBe('2026-12-25');
    expect(startSales117('2026-12-31', 30)).toBe('2026-12-02');
    expect(startSales117('2026-12-31', 90)).toBe('2026-10-03');
    expect(startSales117('2026-12-31', 31)).toBe('2026-12-01');
    expect(startSales117('2024-03-01', 7)).toBe('2024-02-24');
  });
});
