import { paymentSummary } from './payments';
import type { Payment } from './payments';
import type { OrderRecord } from './repository';
import { splitItems545 } from './bundle117';
import { readBooking117 } from '../../../shared/src/domain/booking-fields117';

export type Sale543 = {
  day: string;
  label: string;
  total: number;
  items: number;
  paid: number;
  balance: number;
  bouquets?: { label: string; price: number }[];
};

export type SalesView543 =
  | { kind: 'invalid' | 'empty' | 'error' }
  | {
      kind: 'ok';
      count: number;
      total: number;
      average: number;
      paid: number;
      balance: number;
      percent: number;
      ranking: { label: string; count: number; total: number }[];
    };

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function parseIsoDate(value: string): { year: number; month: number; day: number } | null {
  const match = ISO_DATE.exec(value);
  if (match === null) return null;
  const yearText = match[1];
  const monthText = match[2];
  const dayText = match[3];
  if (yearText === undefined || monthText === undefined || dayText === undefined) return null;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
  if (year < 1 || year > 9999 || month < 1 || month > 12) return null;
  let maxDay = MONTH_DAYS[month - 1] ?? 0;
  if (month === 2 && isLeapYear(year)) maxDay = 29;
  if (day < 1 || day > maxDay) return null;
  return { year, month, day };
}

function bigToSafeNumber(value: bigint): number | null {
  if (value > 9007199254740991n || value < -9007199254740991n) return null;
  return Number(value);
}

function requireSafeBigNumber(value: bigint): number {
  const result = bigToSafeNumber(value);
  if (result === null) throw new RangeError('Amount overflow');
  return result;
}

function requireSafeCents(value: number, nonNegative: boolean): number {
  if (!Number.isSafeInteger(value)) throw new RangeError('Invalid amount');
  if (nonNegative && value < 0) throw new RangeError('Invalid amount');
  return value;
}

function roundedHalfUp(value: bigint, divisor: bigint): bigint {
  return (value * 2n + divisor) / (divisor * 2n);
}

function isValidRow(row: Sale543): boolean {
  if (parseIsoDate(row.day) === null) return false;
  if (typeof row.label !== 'string') return false;
  if (!Number.isSafeInteger(row.total) || row.total < 0) return false;
  if (!Number.isSafeInteger(row.items) || row.items < 0) return false;
  if (!Number.isSafeInteger(row.paid)) return false;
  if (!Number.isSafeInteger(row.balance)) return false;
  if (row.bouquets !== undefined) {
    if (!Array.isArray(row.bouquets)) return false;
    let bouquetSum = 0n;
    for (const bouquet of row.bouquets) {
      if (typeof bouquet?.label !== 'string' || bouquet.label.trim() === '') return false;
      if (!Number.isSafeInteger(bouquet.price) || bouquet.price < 0) return false;
      bouquetSum += BigInt(bouquet.price);
      if (bouquetSum > BigInt(row.items)) return false;
    }
  }
  return BigInt(row.balance) === BigInt(row.total) - BigInt(row.paid);
}

export function sales117(rows: readonly Sale543[], from: string, to: string): SalesView543 {
  if (parseIsoDate(from) === null || parseIsoDate(to) === null || from > to) {
    return { kind: 'invalid' };
  }

  let count = 0;
  let totalSum = 0n;
  let paidSum = 0n;
  let balanceSum = 0n;
  let orderIndex = 0;
  const byLabel = new Map<string, { count: number; total: bigint; order: number }>();

  for (const row of rows) {
    if (!isValidRow(row)) return { kind: 'error' };
    if (row.day < from || row.day > to) continue;

    const rowTotal = BigInt(row.total);
    totalSum += rowTotal;
    paidSum += BigInt(row.paid);
    balanceSum += BigInt(row.balance);
    count += 1;

    const bouquets = row.bouquets ?? [{ label: row.label, price: row.items }];
    for (const bouquet of bouquets) {
      const entry = byLabel.get(bouquet.label);
      if (entry === undefined) {
        byLabel.set(bouquet.label, { count: 1, total: BigInt(bouquet.price), order: orderIndex });
        orderIndex += 1;
      } else {
        entry.count += 1;
        entry.total += BigInt(bouquet.price);
      }
    }
  }

  if (count === 0) return { kind: 'empty' };

  const total = bigToSafeNumber(totalSum);
  if (total === null) return { kind: 'error' };
  const paid = bigToSafeNumber(paidSum);
  if (paid === null) return { kind: 'error' };
  const balance = bigToSafeNumber(balanceSum);
  if (balance === null) return { kind: 'error' };
  const average = bigToSafeNumber(roundedHalfUp(totalSum, BigInt(count)));
  if (average === null) return { kind: 'error' };

  let percent = 0;
  if (totalSum > 0n) {
    let amount = paidSum;
    if (amount < 0n) amount = 0n;
    else if (amount > totalSum) amount = totalSum;
    const tenths = roundedHalfUp(amount * 1000n, totalSum);
    percent = Number(tenths) / 10;
  }

  const ranked = Array.from(byLabel, ([label, value]) => ({
    label,
    count: value.count,
    total: value.total,
    order: value.order,
  }));
  ranked.sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    if (b.total !== a.total) return b.total > a.total ? 1 : -1;
    return a.order - b.order;
  });

  const ranking: { label: string; count: number; total: number }[] = [];
  for (const item of ranked) {
    const itemTotal = bigToSafeNumber(item.total);
    if (itemTotal === null) return { kind: 'error' };
    ranking.push({ label: item.label, count: item.count, total: itemTotal });
  }

  return { kind: 'ok', count, total, average, paid, balance, percent, ranking };
}

export function startSales117(today: string, days: number): string {
  const parsed = parseIsoDate(today);
  if (parsed === null) throw new RangeError('Invalid date');
  if (!Number.isSafeInteger(days) || days < 1) throw new RangeError('Invalid days');

  const date = new Date(0);
  date.setUTCFullYear(parsed.year, parsed.month - 1, parsed.day);
  date.setUTCDate(date.getUTCDate() - (days - 1));
  if (Number.isNaN(date.getTime())) throw new RangeError('Invalid date');

  const year = date.getUTCFullYear();
  if (year < 1 || year > 9999) throw new RangeError('Invalid date');

  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${String(year).padStart(4, '0')}-${month}-${day}`;
}

export type SalesBucket543 = {
  /** Start day of the bucket (`AAAA-MM-DD`, Monday for weekly buckets). */
  key: string;
  label: string;
  paid: number;
  balance: number;
  total: number;
  orders: number;
};

export type SalesChart543 = {
  kind: 'day' | 'week';
  buckets: SalesBucket543[];
};

const MONTHS_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'] as const;

function utcDate(value: string): Date | null {
  const parsed = parseIsoDate(value);
  if (parsed === null) return null;
  const date = new Date(0);
  date.setUTCFullYear(parsed.year, parsed.month - 1, parsed.day);
  date.setUTCHours(0, 0, 0, 0);
  return Number.isNaN(date.getTime()) ? null : date;
}

function isoOf(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${String(y).padStart(4, '0')}-${m}-${d}`;
}

function dayDistance(from: string, to: string): number | null {
  const a = utcDate(from);
  const b = utcDate(to);
  if (a === null || b === null) return null;
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

function bucketLabel(key: string): string {
  const parsed = parseIsoDate(key);
  if (parsed === null) return key;
  return `${parsed.day} ${MONTHS_SHORT[parsed.month - 1] ?? ''}`;
}

/** Orders by delivery day, or by week starting Monday when the inclusive range is longer than 10 days. */
export function salesBuckets117(
  rows: readonly Sale543[],
  from: string,
  to: string,
): SalesChart543 | null {
  const distance = dayDistance(from, to);
  if (distance === null || distance < 0) return null;
  if (!rows.every(isValidRow)) return null;
  const kind: 'day' | 'week' = distance + 1 <= 10 ? 'day' : 'week';
  const map = new Map<string, { paid: bigint; balance: bigint; total: bigint; orders: number }>();
  const start = utcDate(from)!;
  const end = utcDate(to)!;
  const cursor = new Date(start.getTime());
  if (kind === 'week') {
    const weekday = (cursor.getUTCDay() + 6) % 7;
    cursor.setUTCDate(cursor.getUTCDate() - weekday);
  }
  while (cursor.getTime() <= end.getTime()) {
    map.set(isoOf(cursor), { paid: 0n, balance: 0n, total: 0n, orders: 0 });
    cursor.setUTCDate(cursor.getUTCDate() + (kind === 'day' ? 1 : 7));
  }
  for (const row of rows) {
    if (row.day < from || row.day > to) continue;
    let key = row.day;
    if (kind === 'week') {
      const date = utcDate(row.day)!;
      date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
      key = isoOf(date);
    }
    const bucket = map.get(key);
    if (bucket === undefined) continue;
    bucket.paid += BigInt(row.paid);
    bucket.balance += BigInt(row.balance);
    bucket.total += BigInt(row.total);
    bucket.orders += 1;
  }
  const buckets: SalesBucket543[] = [];
  for (const [key, value] of map) {
    const paid = bigToSafeNumber(value.paid);
    const balance = bigToSafeNumber(value.balance);
    const total = bigToSafeNumber(value.total);
    if (paid === null || balance === null || total === null) return null;
    buckets.push({ key, label: bucketLabel(key), paid, balance, total, orders: value.orders });
  }
  return { kind, buckets };
}

type RankingRow543 = Extract<SalesView543, { kind: 'ok' }>['ranking'][number];

/** Top five bouquets plus an aggregated «Otros» bucket, preserving sales117's ranking order. */
export function salesTop117(ranking: readonly RankingRow543[]): RankingRow543[] {
  if (ranking.length <= 5) return ranking.map((row) => ({ ...row }));
  const top = ranking.slice(0, 5).map((row) => ({ ...row }));
  const rest = ranking.slice(5);
  let count = 0;
  let total = 0;
  for (const row of rest) {
    count += row.count;
    total += row.total;
  }
  top.push({ label: 'Otros', count, total });
  return top;
}

export function salesRows117(
  orders: readonly OrderRecord[],
  payments: readonly Payment[],
  sizes: ReadonlyMap<string, string>,
): Sale543[] {
  const paymentsByOrder = new Map<string, Payment[]>();
  for (const payment of payments) {
    const list = paymentsByOrder.get(payment.orderId);
    if (list === undefined) paymentsByOrder.set(payment.orderId, [payment]);
    else list.push(payment);
  }

  const rows: Sale543[] = [];
  for (const order of orders) {
    if (order.practice || order.state === 'cancelado') continue;

    const total = requireSafeCents(order.totalCents, true);
    const items = requireSafeCents(order.itemsCents, true);
    const orderPayments = paymentsByOrder.get(order.id) ?? [];
    for (const payment of orderPayments) {
      if (!Number.isSafeInteger(payment.amountCents)) {
        throw new RangeError('Invalid payment amount');
      }
    }

    const summary = paymentSummary(total, orderPayments);
    const paid = requireSafeBigNumber(summary.paid);
    const balance = requireSafeBigNumber(summary.balance);
    const description = order.description.trim() || 'Ramo a medida';
    const size = sizes.get(order.id);
    const label = [description, size].filter(Boolean).join(' · ');

    const row: Sale543 = {
      day: order.deliveryDate,
      label,
      total,
      items,
      paid,
      balance,
    };
    const extras = readBooking117(order.fields?.booking117)?.extras;
    if (extras !== undefined && extras.length > 0) {
      row.bouquets = splitItems545(items, description, size ?? '', extras)
        .filter((line) => line.kind !== 'detail')
        .map((line) => ({ label: line.label, price: line.price }));
    }
    rows.push(row);
  }
  return rows;
}
