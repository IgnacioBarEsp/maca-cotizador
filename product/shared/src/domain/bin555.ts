import type { Fields } from '../protocol/types';
import { normalizePhone } from '../protocol/types';
import { ORDER_STATES, type OrderState, type StateChange } from './order';
import { readCounterReversalMarker117 } from './counter-quote117';

/**
 * Papelera del taller (#555). A client, bouquet or supply is in the bin while `binnedAt117` holds an instant; a cancelled
 * order is in the bin by its state. Nothing here writes: it reads records and answers what the bin may do with them.
 */

export type BinKind555 = 'client' | 'model' | 'material';

export function isBinned555(fields: Fields | null | undefined): boolean {
  return fields != null && typeof fields.binnedAt117 === 'string' && fields.binnedAt117.length > 0;
}

/** Name or folio without capitals, accents or repeated spaces, for the search «Nombre o folio». */
export function foldText555(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const historyOf = (fields: Fields): StateChange[] | null => {
  try {
    const parsed: unknown = JSON.parse(String(fields.stateHistory ?? '[]'));
    return Array.isArray(parsed) ? (parsed as StateChange[]) : null;
  } catch {
    return null;
  }
};

/** The state an order left when it was last cancelled, by its `stateHistory`, or null. */
function stateBeforeCancel555(fields: Fields): OrderState | null {
  const history = historyOf(fields);
  if (!history) return null;
  for (let index = history.length - 1; index >= 0; index -= 1) {
    const entry = history[index];
    if (entry && entry.to === 'cancelado') {
      const from = entry.from;
      return (ORDER_STATES as readonly string[]).includes(from) && from !== 'cancelado' && from !== 'entregado' ? from : null;
    }
  }
  return null;
}

/**
 * The state a cancelled order returns to (#555): the state it left when it was last cancelled. When the cancellation
 * refunded the money, the advance is charged again, so it returns to «Falta anticipo» and confirming it later asks for
 * a payment or a reason like any other order. Null when the order is not cancelled, its history does not say, or the
 * retention already retired its delivery data.
 */
export function reactivationState555(fields: Fields): OrderState | null {
  if (fields.state !== 'cancelado' || fields.anonymizedAt != null) return null;
  // #624: only a counter sale undone through its compensatory reversal is omitted; legacy orders have no mark.
  if (readCounterReversalMarker117(fields) !== null) return null;
  const before = stateBeforeCancel555(fields);
  if (before === null) return null;
  return fields.cancelOutcome === 'reembolso' ? 'pendiente_anticipo' : before;
}

/** Whether reactivating asks for the advance again: the money was refunded and the order had left «Falta anticipo». */
export function chargesAdvanceAgain555(fields: Fields): boolean {
  const before = stateBeforeCancel555(fields);
  return fields.cancelOutcome === 'reembolso' && before !== null && before !== 'pendiente_anticipo';
}

/** Deshacer without being an administrator works this long after the move (m2, vuelta 3). The server keeps its clock. */
export const UNDO_WINDOW_555_MS = 15 * 60 * 1000;

/** The note on each reversal written when an order cancelled with a refund is reactivated (M2, vuelta 3). */
export const REFUND_NOTE555 = 'Reembolso al cancelar';

export type RefundPayment555 = { id: string; orderId: string; amountCents: number; reverses?: string | null; replaces?: string | null };

/**
 * The payments of an order that a refund at cancellation gave back and that still count as received (M2): positive,
 * not a reversal, and neither reversed nor replaced by another payment. Reactivating the order writes the reversal of
 * each of them before it returns to «Falta anticipo», so «Recibido» reads 0 and confirming asks for the advance again.
 */
export function refundablePayments555<T extends RefundPayment555>(orderId: string, payments: readonly T[]): T[] {
  const mine = payments.filter((payment) => payment.orderId === orderId);
  const closed = new Set(mine.flatMap((payment) => [payment.reverses, payment.replaces].filter((value): value is string => typeof value === 'string')));
  return mine.filter((payment) => payment.amountCents > 0 && payment.reverses == null && !closed.has(payment.id));
}

/** A client with this phone (normalized) or, without phone, this name; a bouquet or supply with this name. */
export type BinRecord555 = { entity: string; id: string; deleted?: boolean; fields: Fields };

const activeOf = (record: BinRecord555): boolean =>
  !record.deleted && !isBinned555(record.fields) && record.fields.mergedInto == null && record.fields.anonymizedAt == null
  && record.fields.active !== false;

/**
 * The active record that recovering `target` would duplicate, or null (#555). Clients match by normalized phone, or
 * by folded name when the one in the bin has no phone; bouquets and supplies match by folded name.
 */
export function activeDuplicate555(target: BinRecord555, records: readonly BinRecord555[]): BinRecord555 | null {
  const phone = typeof target.fields.phone === 'string' ? normalizePhone(target.fields.phone) : '';
  const name = foldText555(String(target.fields.name ?? ''));
  for (const record of records) {
    if (record.entity !== target.entity || record.id === target.id || !activeOf(record)) continue;
    if (target.entity === 'client' && phone) {
      if (typeof record.fields.phone === 'string' && normalizePhone(record.fields.phone) === phone) return record;
      continue;
    }
    if (name && foldText555(String(record.fields.name ?? '')) === name) return record;
  }
  return null;
}
