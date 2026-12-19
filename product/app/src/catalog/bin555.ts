import type { LocalRecord } from '../../../shared/src/protocol/store';
import type { Fields } from '../../../shared/src/protocol/types';
import { activeDuplicate555, chargesAdvanceAgain555, foldText555, isBinned555, reactivationState555, refundablePayments555, REFUND_NOTE555, type BinKind555, type RefundPayment555 } from '../../../shared/src/domain/bin555';
import { localDate } from '../../../shared/src/domain/quote';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import type { CancelOutcome, OrderState, StateChange } from '../../../shared/src/domain/order';
import type { CatalogDeps } from './repository';
import type { Model } from '../../../shared/src/domain/catalog';

/**
 * Papelera del taller (#555): what the bin lists and its three writes. Moving and recovering write only `binnedAt117`
 * on the revision this phone read; reactivating a cancelled order appends one entry to its history. The server repeats
 * every check (who recovers, duplicates, retired delivery data), so these are the phone's first line, not the rule.
 */

export type BinFilter555 = 'all' | 'client' | 'order' | 'model' | 'material';
export type BinEntity555 = BinKind555 | 'order';

export type BinEntry555 = {
  kind: BinEntity555;
  id: string;
  /** Client, bouquet or supply name; for an order, its description. */
  name: string;
  /** Folio of an order. */
  folio: string | null;
  /** Recipient of an order, searched with the folio. */
  recipient: string | null;
  /** When it went to the bin: `binnedAt117`, or `cancelledAt` for an order. */
  since: string;
  /** An order whose delivery data the retention already retired: it is not reactivated. */
  retired: boolean;
  /** What the cancellation recorded: a refund or a credit is named before reactivating. */
  outcome: CancelOutcome | null;
  /** The state a cancelled order returns to. */
  returnsTo: OrderState | null;
  /** The cancellation refunded the money: reactivating asks for the advance again (M2). */
  advanceAgain: boolean;
  /** Cancelled with a refund: what reactivating writes down as given back, one reversal per payment (M2, vuelta 3). */
  refundCents: number;
  deliveryDate: string | null;
};

export const BIN_LABELS555: Record<BinEntity555, string> = {
  client: 'Cliente',
  order: 'Pedido',
  model: 'Ramo',
  material: 'Insumo',
};

export const BIN_FILTERS555: readonly { id: BinFilter555; label: string }[] = [
  { id: 'all', label: 'Todo' },
  { id: 'client', label: 'Clientes' },
  { id: 'order', label: 'Pedidos' },
  { id: 'model', label: 'Ramos' },
  { id: 'material', label: 'Insumos' },
];

const text = (value: unknown): string | null => (typeof value === 'string' && value.trim().length > 0 ? value.trim() : null);

type StoredPayment555 = RefundPayment555 & { method: string };

/** Payments as the store holds them, enough to know which ones a refund gave back. */
function paymentsOf555(records: readonly LocalRecord[]): StoredPayment555[] {
  return records.flatMap(({ entity, id, deleted, fields }) => {
    if (entity !== 'payment' || deleted || validateRecord('payment', fields)) return [];
    return [{
      id, orderId: String(fields.orderId), amountCents: Number(fields.amountCents), method: String(fields.method),
      reverses: typeof fields.reverses === 'string' ? fields.reverses : null,
      replaces: typeof fields.replaces === 'string' ? fields.replaces : null,
    }];
  });
}

export function readBin555(records: readonly LocalRecord[]): BinEntry555[] {
  const entries: BinEntry555[] = [];
  const payments = paymentsOf555(records);
  for (const record of records) {
    if (record.deleted) continue;
    const f = record.fields;
    if (record.entity === 'order') {
      if (f.state !== 'cancelado') continue;
      const outcome = f.cancelOutcome === 'credito' || f.cancelOutcome === 'reembolso' || f.cancelOutcome === 'ninguno' ? f.cancelOutcome : null;
      entries.push({
        kind: 'order',
        id: record.id,
        name: text(f.description) ?? 'Pedido',
        folio: text(f.folio),
        recipient: text(f.recipientName),
        since: text(f.cancelledAt) ?? text(f.createdAt) ?? '',
        retired: f.anonymizedAt != null,
        outcome,
        returnsTo: reactivationState555(f),
        advanceAgain: chargesAdvanceAgain555(f),
        refundCents: outcome === 'reembolso'
          ? refundablePayments555(record.id, payments).reduce((sum, payment) => sum + payment.amountCents, 0)
          : 0,
        deliveryDate: text(f.deliveryDate),
      });
      continue;
    }
    if (record.entity !== 'client' && record.entity !== 'model' && record.entity !== 'material') continue;
    if (!isBinned555(f)) continue;
    // A client the retention anonymized has no name to show or search (#555 design).
    if (record.entity === 'client' && (f.anonymizedAt != null || f.mergedInto != null)) continue;
    const name = text(f.name);
    if (name === null) continue;
    entries.push({
      kind: record.entity,
      id: record.id,
      name,
      folio: null,
      recipient: null,
      since: String(f.binnedAt117),
      retired: false,
      outcome: null,
      returnsTo: null,
      advanceAgain: false,
      refundCents: 0,
      deliveryDate: null,
    });
  }
  return entries.sort((a, b) => b.since.localeCompare(a.since) || a.name.localeCompare(b.name, 'es'));
}

export type BinView555 = {
  rows: BinEntry555[];
  /** Which empty text applies, or null when there are rows. */
  empty: 'bin' | 'kind' | 'search' | null;
};

/** The empty text of the bin, by what is missing; with a filter it names the type (m7). */
export function binEmptyText555(empty: NonNullable<BinView555['empty']>, filter: BinFilter555): string {
  if (empty === 'bin') return 'La papelera está vacía.';
  if (empty === 'search') return 'Sin resultados para esa búsqueda.';
  switch (filter) {
    case 'client': return 'No hay clientes en la papelera.';
    case 'order': return 'No hay pedidos cancelados.';
    case 'model': return 'No hay ramos en la papelera.';
    case 'material': return 'No hay insumos en la papelera.';
    default: return 'La papelera está vacía.';
  }
}

export function viewBin555(entries: readonly BinEntry555[], filter: BinFilter555, query: string): BinView555 {
  if (entries.length === 0) return { rows: [], empty: 'bin' };
  const ofKind = filter === 'all' ? [...entries] : entries.filter((entry) => entry.kind === filter);
  if (ofKind.length === 0) return { rows: [], empty: 'kind' };
  const needle = foldText555(query);
  if (!needle) return { rows: ofKind, empty: null };
  const rows = ofKind.filter((entry) => [entry.name, entry.folio, entry.recipient].some((value) => value !== null && foldText555(value).includes(needle)));
  return { rows, empty: rows.length === 0 ? 'search' : null };
}

const sessionChanged = (): never => {
  throw new Error('La sesión cambió. Vuelve a abrir la papelera.');
};

const gone = (): never => {
  throw new Error('Ya no está disponible.');
};

/**
 * Moves a client, bouquet or supply to the bin on the revision this phone has. Returns the id of the operation, which
 * Deshacer names as its predecessor.
 */
export async function moveToBin555(deps: CatalogDeps, live: () => boolean, entity: BinKind555, id: string): Promise<string> {
  if (!live()) return sessionChanged();
  const record = await deps.store.getRecord(entity, id);
  if (!record || record.deleted || isBinned555(record.fields)) return gone();
  const op = await deps.engine.update(entity, id, { binnedAt117: deps.now() }, (current) => {
    if (!live()) sessionChanged();
    if (current.deleted || isBinned555(current.fields)) gone();
  });
  return op.opId;
}

export type RestoreResult555 = { status: 'restored' } | { status: 'duplicate'; name: string };

/**
 * Takes a record out of the bin. Before writing it looks for an active record it would duplicate (client by phone, or
 * by name without phone; bouquet or supply by name) and, if there is one, writes nothing. Deshacer passes the move's
 * operation, so the server takes it from this phone without an administrator while nothing else was written (m4).
 */
export async function restoreFromBin555(deps: CatalogDeps, live: () => boolean, entity: BinKind555, id: string, moveOpId?: string): Promise<RestoreResult555> {
  if (!live()) return sessionChanged();
  const records = await deps.store.listRecords();
  const record = records.find((entry) => entry.entity === entity && entry.id === id);
  if (!record || record.deleted || !isBinned555(record.fields)) return gone();
  const duplicate = activeDuplicate555(record, records);
  if (duplicate) return { status: 'duplicate', name: String(duplicate.fields.name ?? '') };
  if (!live()) return sessionChanged();
  const check = (current: LocalRecord) => {
    if (!live()) sessionChanged();
    if (current.deleted || !isBinned555(current.fields)) gone();
  };
  if (moveOpId !== undefined) await deps.engine.undoAfter555(entity, id, { binnedAt117: null }, moveOpId, check);
  else await deps.engine.update(entity, id, { binnedAt117: null }, check);
  return { status: 'restored' };
}

/** Returns a cancelled order to the state it left, with a new entry in its history. */
export async function reactivateOrder555(deps: CatalogDeps, live: () => boolean, id: string): Promise<OrderState> {
  if (!live()) return sessionChanged();
  const record = await deps.store.getRecord('order', id);
  if (!record || record.deleted) return gone();
  const target = reactivationState555(record.fields);
  if (target === null) throw new Error(record.fields.anonymizedAt != null ? 'Se retiraron los datos de entrega por privacidad.' : 'Este pedido ya no se puede reactivar.');
  // M2 (vuelta 3): a refund at cancellation gave the money back. Before the order returns to «Falta anticipo», each
  // payment that still counts as received gets its reversal, in the same queue and ahead of the order, so the server
  // sees them first and «Recibido» reads 0. A reversal already written by an earlier attempt is not written twice.
  if (record.fields.cancelOutcome === 'reembolso') {
    for (const payment of refundablePayments555(id, paymentsOf555(await deps.store.listRecords()))) {
      const createdAt = deps.now();
      const fields: Fields = {
        orderId: id, amountCents: -payment.amountCents, method: payment.method, effectiveDate: localDate(new Date(createdAt)),
        note: REFUND_NOTE555, createdAt, createdBy: deps.author, reverses: payment.id,
      };
      await deps.engine.appendPayment(deps.newId(), fields, async () => {
        if (!live()) sessionChanged();
        const current = await deps.store.getRecord('order', id);
        if (!current || current.deleted || current.fields.state !== 'cancelado' || reactivationState555(current.fields) !== target) gone();
        if (paymentsOf555(await deps.store.listRecords()).some((entry) => entry.reverses === payment.id || entry.replaces === payment.id)) {
          throw new Error('Los pagos de este pedido cambiaron. Vuelve a intentarlo.');
        }
      });
    }
  }
  const history = JSON.parse(String(record.fields.stateHistory ?? '[]')) as StateChange[];
  const patch: Fields = {
    state: target,
    stateHistory: JSON.stringify([...history, { from: 'cancelado', to: target, at: deps.now(), by: deps.author }]),
  };
  await deps.engine.update('order', id, patch, (current) => {
    if (!live()) sessionChanged();
    if (current.deleted || current.fields.state !== 'cancelado' || reactivationState555(current.fields) !== target) gone();
  });
  return target;
}

/**
 * The active bouquets that lose their price while this supply is in the bin (m4, vuelta 3): a recipe line or a size
 * recipe line that uses it as its own supply. A line that only lists it among its alternatives keeps its price.
 */
export function bouquetsLosingPrice555(models: readonly Model[], materialId: string): string[] {
  const uses = (lines: readonly { materialId: string }[] | undefined) => (lines ?? []).some((line) => line.materialId === materialId);
  return models
    .filter((model) => model.active && (uses(model.recipe) || model.variants.some((variant) => uses(variant.recipe117))))
    .map((model) => model.name);
}

/** What a screen needs to move one of its records to the bin and take it back with Deshacer. */
export type BinPort555 = {
  /** Returns the operation that moved it, for Deshacer. */
  move: (entity: BinKind555, id: string) => Promise<string>;
  /** Deshacer right after moving; throws with the text to show when it cannot. */
  undo: (entity: BinKind555, id: string, moveOpId: string) => Promise<void>;
  /** Names of the active bouquets left to review when this supply goes to the bin (M3). */
  affected: (entity: BinKind555, id: string) => string[];
  /** Only an administrator recovers from the bin; anyone else is told so on the sheet (m6). */
  admin: boolean;
};

/** What the Papelera screen reads and writes. */
export type BinScreenPort555 = {
  load: () => Promise<BinEntry555[]>;
  /** An administrator recovers and reactivates; anyone else reads the bin with the text that asks for one. */
  admin: boolean;
  restore: (entry: BinEntry555) => Promise<RestoreResult555>;
  reactivate: (id: string) => Promise<void>;
};
