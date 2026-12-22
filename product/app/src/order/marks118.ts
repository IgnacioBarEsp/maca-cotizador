import type { CatalogDeps } from '../catalog/repository';
import type { Fields, Operation } from '../../../shared/src/protocol/types';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import {
  ORDER_ARCHIVED_FIELD118,
  ORDER_AUTO_ARCHIVE_EXCLUDED_FIELD118,
  ORDER_BINNED_FIELD117,
  ORDER_MARKS_ENTITY118,
  createOrderMarks118,
  effectiveDeliveryKey118,
  isOrderArchived118,
  isOrderBinned118,
  parseOrderMarks118,
  readOrderMarks118,
  readOrderMarksIndex118,
  type OrderMarksRecord118,
} from '../../../shared/src/domain/order-marks118';

export {
  ORDER_ARCHIVED_FIELD118,
  ORDER_AUTO_ARCHIVE_EXCLUDED_FIELD118,
  ORDER_BINNED_FIELD117,
  ORDER_MARKS_ENTITY118,
  readOrderMarks118,
  readOrderMarksIndex118,
};
export type { OrderMarksRecord118 };

/**
 * #648 · proyección de las marcas laterales de pedido (archivo, Papelera y cancelación nueva).
 *
 * El registro canónico `order` no cambia: v1.17 lo sigue leyendo y editando con su diccionario estricto. La app
 * v1.18 proyecta `orderMarks118` sobre el pedido para Agenda, Mis pedidos y la Papelera única de Más.
 */
export type OrderProjection118 = {
  archivedAt: string | null;
  binnedAt: string | null;
  cancelledAt: string | null;
  autoArchiveExcludedFor: string | null;
  archived: boolean;
  binned: boolean;
  /** True when the order is cancelled and already carries the v1.18 cancellation mark. */
  markedCancelled: boolean;
  /** Legacy cancelled orders without sidecar still appear in the old Papelera for recovery. */
  legacyCancelled: boolean;
  /** Visible in Agenda: not archived and not in Papelera. */
  visibleInAgenda: boolean;
};

export function projectOrderMarks118(
  orderFields: Fields | null | undefined,
  marks: OrderMarksRecord118 | null | undefined,
): OrderProjection118 {
  const archivedAt = marks?.archivedAt ?? null;
  const binnedAt = marks?.binnedAt ?? null;
  const cancelledAt = marks?.cancelledAt ?? null;
  const autoArchiveExcludedFor = marks?.autoArchiveExcludedFor ?? null;
  const state = String(orderFields?.state ?? '');
  const binned = binnedAt !== null;
  const archived = archivedAt !== null && !binned;
  const markedCancelled = cancelledAt !== null;
  return {
    archivedAt,
    binnedAt,
    cancelledAt,
    autoArchiveExcludedFor,
    archived,
    binned,
    markedCancelled,
    legacyCancelled: state === 'cancelado' && !markedCancelled && !binned,
    visibleInAgenda: !binned && !archived,
  };
}

export type OrderMarkAction118 = 'archive' | 'unarchive' | 'bin' | 'restore' | 'cancel';

function liveOrder118(record: LocalRecord | null): record is LocalRecord {
  return record !== null && !record.deleted && record.entity === 'order';
}

async function markOperation118(
  deps: CatalogDeps,
  orderId: string,
  patch: Fields,
  live: () => boolean,
  options: { createMarks?: Fields; undoPrevOpId?: string; check?: (order: LocalRecord, existing: LocalRecord | null) => void } = {},
): Promise<Operation | null> {
  if (!live()) return null;
  const order = await deps.store.getRecord('order', orderId);
  if (!liveOrder118(order)) return null;
  if (typeof order.fields.anonymizedAt === 'string' && order.fields.anonymizedAt.length > 0) return null;
  const existing = await deps.store.getRecord(ORDER_MARKS_ENTITY118, orderId);
  const current = existing && !existing.deleted ? existing : null;
  options.check?.(order, current);
  if (!current) {
    if (Object.keys(patch).length === 0 || options.createMarks === undefined) return null;
    if (!live()) return null;
    const now = deps.now();
    const fields = createOrderMarks118(orderId, deps.author, now, options.createMarks);
    return deps.engine.create(ORDER_MARKS_ENTITY118, orderId, fields, async () => {
      if (!live()) throw new Error('La sesión cambió.');
    });
  }
  if (Object.keys(patch).length === 0) return null;
  if (options.undoPrevOpId !== undefined) {
    return deps.engine.undoAfter555(ORDER_MARKS_ENTITY118, orderId, patch, options.undoPrevOpId, (record) => {
      if (!live()) throw new Error('La sesión cambió.');
      if (record.deleted) throw new Error('Este pedido ya no está disponible.');
    });
  }
  return deps.engine.update(ORDER_MARKS_ENTITY118, orderId, patch, (record) => {
    if (!live()) throw new Error('La sesión cambió.');
    if (record.deleted) throw new Error('Este pedido ya no está disponible.');
  });
}

/** Sets/clears `archivedAt118`; the canonical order is never touched. */
export function archiveOrder118(deps: CatalogDeps, live: () => boolean, orderId: string, archived: boolean): Promise<Operation | null> {
  const value = archived ? deps.now() : null;
  return markOperation118(deps, orderId, { [ORDER_ARCHIVED_FIELD118]: value }, live, {
    createMarks: archived ? { archivedAt118: value } : undefined,
    check: (order) => {
      if (archived && order.fields.state !== 'entregado') throw new Error('Solo un pedido entregado se puede archivar.');
    },
  });
}

/**
 * Takes a delivered order out of the archive. The same atomic sidecar write records the EFFECTIVE delivery key
 * (`deliveredAt` instant or latest delivery event, not the scheduled day) so #651 does not automatically re-archive
 * that same real delivery. Re-archiving later preserves the exclusion field.
 */
export function unarchiveOrder118(
  deps: CatalogDeps,
  live: () => boolean,
  orderId: string,
): Promise<Operation | null> {
  const patch: Fields = { [ORDER_ARCHIVED_FIELD118]: null };
  let excludedFor: string | null = null;
  return markOperation118(deps, orderId, patch, live, {
    check: (order) => {
      excludedFor = effectiveDeliveryKey118(order.fields);
      if (excludedFor !== null) patch[ORDER_AUTO_ARCHIVE_EXCLUDED_FIELD118] = excludedFor;
      if (order.fields.state !== 'entregado') throw new Error('Solo un pedido entregado está en el archivo.');
    },
  });
}

/** Moves a delivered or cancelled order to the single Papelera of Más. */
export function moveOrderToBin118(deps: CatalogDeps, live: () => boolean, orderId: string): Promise<Operation | null> {
  const value = deps.now();
  return markOperation118(deps, orderId, { [ORDER_BINNED_FIELD117]: value }, live, {
    createMarks: { binnedAt117: value },
    check: (order) => {
      if (order.fields.state !== 'entregado' && order.fields.state !== 'cancelado') {
        throw new Error('Solo un pedido entregado o cancelado se puede mandar a la Papelera.');
      }
    },
  });
}

/** Recovers an order from Papelera. Without `undoPrevOpId` only an administrator may recover (server rechecks). */
export function restoreOrderFromBin118(
  deps: CatalogDeps,
  live: () => boolean,
  orderId: string,
  undoPrevOpId?: string,
): Promise<Operation | null> {
  return markOperation118(deps, orderId, { [ORDER_BINNED_FIELD117]: null }, live, {
    ...(undoPrevOpId !== undefined ? { undoPrevOpId } : {}),
  });
}

export function isOrderBinnedRecord118(record: LocalRecord | null): boolean {
  return record !== null && !record.deleted && isOrderBinned118(record.fields);
}

export function isOrderArchivedRecord118(record: LocalRecord | null): boolean {
  return record !== null && !record.deleted && isOrderArchived118(record.fields);
}

export function readOrderMarksRecord118(record: LocalRecord | null): OrderMarksRecord118 | null {
  if (!record || record.deleted || record.entity !== ORDER_MARKS_ENTITY118) return null;
  return parseOrderMarks118(record.fields, record.id);
}

/** The single F10 Papelera reads these sidecar-binned orders; legacy cancelled rows stay under Bin555's own read. */
export type OrderBinEntry118 = {
  kind: 'order';
  id: string;
  name: string;
  folio: string | null;
  recipient: string | null;
  since: string;
  deliveryDate: string | null;
  state: string | null;
};

export function readOrderBinEntries118(records: readonly LocalRecord[]): OrderBinEntry118[] {
  const marks = readOrderMarksIndex118(records);
  const out: OrderBinEntry118[] = [];
  for (const record of records) {
    if (record.entity !== 'order' || record.deleted) continue;
    const mark = marks.get(record.id);
    if (!mark?.binnedAt) continue;
    if (typeof record.fields.anonymizedAt === 'string' && record.fields.anonymizedAt.length > 0) continue;
    out.push({
      kind: 'order',
      id: record.id,
      name: typeof record.fields.description === 'string' && record.fields.description.trim() ? record.fields.description.trim() : 'Pedido',
      folio: typeof record.fields.folio === 'string' && record.fields.folio.trim() ? record.fields.folio.trim() : null,
      recipient: typeof record.fields.recipientName === 'string' && record.fields.recipientName.trim() ? record.fields.recipientName.trim() : null,
      since: mark.binnedAt,
      deliveryDate: typeof record.fields.deliveryDate === 'string' ? record.fields.deliveryDate : null,
      state: typeof record.fields.state === 'string' ? record.fields.state : null,
    });
  }
  return out.sort((a, b) => b.since.localeCompare(a.since) || a.name.localeCompare(b.name, 'es'));
}
