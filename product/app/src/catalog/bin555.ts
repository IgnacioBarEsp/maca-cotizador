import type { LocalRecord } from '../../../shared/src/protocol/store';
import type { Fields } from '../../../shared/src/protocol/types';
import { activeDuplicate555, foldText555, isBinned555, reactivationState555, type BinKind555 } from '../../../shared/src/domain/bin555';
import type { CancelOutcome, OrderState, StateChange } from '../../../shared/src/domain/order';
import type { CatalogDeps } from './repository';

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

export function readBin555(records: readonly LocalRecord[]): BinEntry555[] {
  const entries: BinEntry555[] = [];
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

export const BIN_EMPTY555: Record<NonNullable<BinView555['empty']>, string> = {
  bin: 'La papelera está vacía.',
  kind: 'No hay registros de este tipo.',
  search: 'Sin resultados para esa búsqueda.',
};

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
  throw new Error('Este registro ya no está disponible.');
};

/** Moves a client, bouquet or supply to the bin on the revision this phone has. Returns the instant it wrote. */
export async function moveToBin555(deps: CatalogDeps, live: () => boolean, entity: BinKind555, id: string): Promise<string> {
  if (!live()) return sessionChanged();
  const record = await deps.store.getRecord(entity, id);
  if (!record || record.deleted || isBinned555(record.fields)) return gone();
  const at = deps.now();
  await deps.engine.update(entity, id, { binnedAt117: at }, (current) => {
    if (!live()) sessionChanged();
    if (current.deleted || isBinned555(current.fields)) gone();
  });
  return at;
}

export type RestoreResult555 = { status: 'restored' } | { status: 'duplicate'; name: string };

/**
 * Takes a record out of the bin. Before writing it looks for an active record it would duplicate (client by phone, or
 * by name without phone; bouquet or supply by name) and, if there is one, writes nothing.
 */
export async function restoreFromBin555(deps: CatalogDeps, live: () => boolean, entity: BinKind555, id: string): Promise<RestoreResult555> {
  if (!live()) return sessionChanged();
  const records = await deps.store.listRecords();
  const record = records.find((entry) => entry.entity === entity && entry.id === id);
  if (!record || record.deleted || !isBinned555(record.fields)) return gone();
  const duplicate = activeDuplicate555(record, records);
  if (duplicate) return { status: 'duplicate', name: String(duplicate.fields.name ?? '') };
  if (!live()) return sessionChanged();
  await deps.engine.update(entity, id, { binnedAt117: null }, (current) => {
    if (!live()) sessionChanged();
    if (current.deleted || !isBinned555(current.fields)) gone();
  });
  return { status: 'restored' };
}

/** Returns a cancelled order to the state it left, with a new entry in its history. */
export async function reactivateOrder555(deps: CatalogDeps, live: () => boolean, id: string): Promise<OrderState> {
  if (!live()) return sessionChanged();
  const record = await deps.store.getRecord('order', id);
  if (!record || record.deleted) return gone();
  const target = reactivationState555(record.fields);
  if (target === null) throw new Error(record.fields.anonymizedAt != null ? 'Se retiraron los datos de entrega por privacidad.' : 'Este pedido ya no se puede reactivar.');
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

/** What a screen needs to move one of its records to the bin and take it back with Deshacer. */
export type BinPort555 = {
  move: (entity: BinKind555, id: string) => Promise<void>;
  /** Deshacer right after moving; throws with the text to show when it cannot. */
  undo: (entity: BinKind555, id: string) => Promise<void>;
};

/** What the Papelera screen reads and writes. */
export type BinScreenPort555 = {
  load: () => Promise<BinEntry555[]>;
  /** An administrator recovers and reactivates; anyone else reads the bin with the text that asks for one. */
  admin: boolean;
  restore: (entry: BinEntry555) => Promise<RestoreResult555>;
  reactivate: (id: string) => Promise<void>;
};
