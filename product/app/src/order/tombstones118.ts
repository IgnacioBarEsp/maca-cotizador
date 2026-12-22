import { retentionTombstoneSummary118 } from '../../../shared/src/domain/retention118';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import type { DeliveryMode, OrderState } from '../../../shared/src/domain/order';
import type { OrderRecord } from './repository';
import { readOrders } from './repository';
import { paymentSummary, readPayments, type Payment } from './payments';
import type { AgendaItem117, OrdersProps117 } from './orderTypes117';

/** Minimal, non-personal projection of a purged/deleted order kept for sales, purchases and payment books. */
export type OrderTombstoneSummary118 = {
  id: string;
  folio: string;
  createdAt: string;
  state: OrderState;
  deliveryDate: string;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancelOutcome: string | null;
  modality: DeliveryMode | null;
  origin: string | null;
  quoteId: string | null;
  itemsCents: number;
  shippingCents: number;
  totalCents: number;
  paymentChecks117: string | null;
};

const text = (value: unknown): string | null => (typeof value === 'string' && value.length > 0 ? value : null);
const cents = (value: unknown): number | null => (
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null
);

/**
 * Reads deleted order tombstones after a real sync/reload. Only the sanitized whitelist is used; a tombstone
 * lacking the minimum bookkeeping fields is skipped and never fabricated.
 */
export function readOrderTombstones118(records: readonly LocalRecord[]): OrderTombstoneSummary118[] {
  const out: OrderTombstoneSummary118[] = [];
  for (const record of records) {
    if (record.entity !== 'order' || !record.deleted) continue;
    const fields = retentionTombstoneSummary118('order', record.fields);
    const folio = text(fields.folio);
    const createdAt = text(fields.createdAt);
    const deliveryDate = text(fields.deliveryDate);
    const state = text(fields.state) as OrderState | null;
    const itemsCents = cents(fields.itemsCents);
    const shippingCents = cents(fields.shippingCents);
    const totalCents = cents(fields.totalCents);
    if (!folio || !createdAt || !deliveryDate || !state || itemsCents === null || shippingCents === null || totalCents === null) continue;
    out.push({
      id: record.id,
      folio,
      createdAt,
      state,
      deliveryDate,
      deliveredAt: text(fields.deliveredAt),
      cancelledAt: text(fields.cancelledAt),
      cancelOutcome: text(fields.cancelOutcome),
      modality: text(fields.modality) as DeliveryMode | null,
      origin: text(fields.origin),
      quoteId: text(fields.quoteId),
      itemsCents,
      shippingCents,
      totalCents,
      paymentChecks117: text(fields.paymentChecks117),
    });
  }
  return out;
}

/** Converts a sanitized tombstone into the minimal order shape read by sales/history/payment aggregations. */
export function orderRecordFromTombstone118(entry: OrderTombstoneSummary118, revision = 0): OrderRecord {
  return {
    id: entry.id,
    quoteId: entry.quoteId ?? '',
    clientId: null,
    modelId: null,
    origin: (entry.origin === 'mostrador' || entry.origin === 'plataforma' ? entry.origin : 'propio'),
    description: `Pedido ${entry.folio}`,
    folio: entry.folio,
    folioReview: false,
    itemsCents: entry.itemsCents,
    shippingCents: entry.shippingCents,
    totalCents: entry.totalCents,
    state: entry.state,
    stateHistory: [],
    modality: entry.modality ?? 'recoleccion',
    deliveryDate: entry.deliveryDate,
    shiftId: null,
    deliveryTime: null,
    createdAt: entry.createdAt,
    createdBy: '',
    revision,
    pending: false,
    practice: entry.folio.startsWith('L0-'),
    lines: [],
    fields: {
      folio: entry.folio,
      createdAt: entry.createdAt,
      state: entry.state,
      deliveryDate: entry.deliveryDate,
      itemsCents: entry.itemsCents,
      shippingCents: entry.shippingCents,
      totalCents: entry.totalCents,
      ...(entry.modality ? { modality: entry.modality } : {}),
      ...(entry.origin ? { origin: entry.origin } : {}),
      ...(entry.quoteId ? { quoteId: entry.quoteId } : {}),
      ...(entry.paymentChecks117 ? { paymentChecks117: entry.paymentChecks117 } : {}),
    },
  };
}

export type PaymentBookRow118 = {
  orderId: string;
  folio: string;
  day: string;
  state: OrderState;
  totalCents: number;
  paidCents: number;
  balanceCents: number;
  deleted: boolean;
};

function paymentsByOrder118(payments: readonly Payment[]): Map<string, Payment[]> {
  const byOrder = new Map<string, Payment[]>();
  for (const payment of payments) {
    const list = byOrder.get(payment.orderId);
    if (list) list.push(payment);
    else byOrder.set(payment.orderId, [payment]);
  }
  return byOrder;
}

function summaryCents118(totalCents: number, payments: readonly Payment[]): { paid: number; balance: number } | null {
  const summary = paymentSummary(totalCents, payments);
  const paid = Number(summary.paid);
  const balance = Number(summary.balance);
  return Number.isSafeInteger(paid) && Number.isSafeInteger(balance) ? { paid, balance } : null;
}

/**
 * Payment book rows: live orders plus sanitized tombstones, deduped by order id (live wins) and net of reversals.
 * Used by the real payment-review mount and by readers that keep totals/folio after a purge.
 */
export function readPaymentBook118(records: readonly LocalRecord[]): PaymentBookRow118[] {
  const payments = paymentsByOrder118(readPayments([...records]));
  const seen = new Set<string>();
  const rows: PaymentBookRow118[] = [];
  for (const order of readOrders([...records]).orders) {
    if (seen.has(order.id)) continue;
    seen.add(order.id);
    if (order.practice) continue;
    const summary = summaryCents118(order.totalCents, payments.get(order.id) ?? []);
    if (!summary) continue;
    rows.push({
      orderId: order.id, folio: order.folio, day: order.deliveryDate, state: order.state,
      totalCents: order.totalCents, paidCents: summary.paid, balanceCents: summary.balance, deleted: false,
    });
  }
  for (const entry of readOrderTombstones118(records)) {
    if (seen.has(entry.id)) continue;
    seen.add(entry.id);
    if (entry.folio.startsWith('L0-')) continue;
    const summary = summaryCents118(entry.totalCents, payments.get(entry.id) ?? []);
    if (!summary) continue;
    rows.push({
      orderId: entry.id, folio: entry.folio, day: entry.deliveryDate, state: entry.state,
      totalCents: entry.totalCents, paidCents: summary.paid, balanceCents: summary.balance, deleted: true,
    });
  }
  return rows.sort((a, b) => b.day.localeCompare(a.day) || a.folio.localeCompare(b.folio));
}

/** Merges the real payment-review rows with tombstones, deduped by order id and with balances net of reversals. */
export function mergePaymentBookRows118(
  liveRows: readonly AgendaItem117[],
  records: readonly LocalRecord[],
): AgendaItem117[] {
  const payments = readPayments([...records]);
  const uniquePayments = [...new Map(payments.map((payment) => [payment.id, payment])).values()];
  const byOrder = paymentsByOrder118(uniquePayments);
  const merged = new Map<string, AgendaItem117>();
  for (const row of liveRows) {
    if (merged.has(row.order.id)) continue;
    const own = byOrder.get(row.order.id) ?? [];
    const summary = summaryCents118(row.order.totalCents, own);
    merged.set(row.order.id, summary ? { ...row, payments: own, paid: summary.paid, balance: summary.balance } : row);
  }
  for (const entry of readOrderTombstones118(records)) {
    if (merged.has(entry.id)) continue;
    const order = orderRecordFromTombstone118(entry);
    const own = byOrder.get(order.id) ?? [];
    const summary = summaryCents118(order.totalCents, own);
    if (!summary) continue;
    merged.set(order.id, {
      order,
      meta: {} as AgendaItem117['meta'],
      payments: own,
      paid: summary.paid,
      balance: summary.balance,
      turn: '',
      stage: '',
      photoKey: null,
      blocked: false,
    });
  }
  return [...merged.values()];
}

/** Store-backed read used by the orders hook so the real Pagos por revisar book also sees tombstones. */
export async function readPaymentBookRows118(
  props: Pick<OrdersProps117, 'port' | 'current'>,
  liveRows: readonly AgendaItem117[],
): Promise<AgendaItem117[]> {
  try {
    const store = props.port?.deps?.store as { listRecords?: () => Promise<LocalRecord[]> } | undefined;
    if (typeof store?.listRecords !== 'function') return [...liveRows];
    const records = await store.listRecords();
    if (!props.current()) return [...liveRows];
    return mergePaymentBookRows118(liveRows, records);
  } catch {
    // The agenda keeps its own error path; tombstones only enrich the payment book.
    return [...liveRows];
  }
}
