import type { Fields } from '../protocol/types';
import { normalizePhone } from '../protocol/types';
import { ORDER_STATES, type OrderState, type StateChange } from './order';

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
  const before = stateBeforeCancel555(fields);
  if (before === null) return null;
  return fields.cancelOutcome === 'reembolso' ? 'pendiente_anticipo' : before;
}

/** Whether reactivating asks for the advance again: the money was refunded and the order had left «Falta anticipo». */
export function chargesAdvanceAgain555(fields: Fields): boolean {
  const before = stateBeforeCancel555(fields);
  return fields.cancelOutcome === 'reembolso' && before !== null && before !== 'pendiente_anticipo';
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
