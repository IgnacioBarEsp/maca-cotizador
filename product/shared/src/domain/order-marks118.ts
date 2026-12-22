import type { Fields } from '../protocol/types';

/**
 * #648 · marcas reversibles de archivo, Papelera y cancelación v1.18 de un pedido.
 *
 * Es la extensión del mismo patrón de `quoteMarks118` (#647): una fila lateral sincronizada por pedido
 * (`id = orderId`), sin tocar el registro canónico `order` que valida el lector v1.17. La app v1.18
 * proyecta estas marcas sobre el pedido; `binnedAt117` conserva el nombre y la semántica de Bin555.
 * `cancelledAt118` sólo identifica los cancelados nuevos para que no caigan solos en la Papelera; los
 * cancelados antiguos sin fila lateral siguen siendo legibles y recuperables por compatibilidad.
 */
export const ORDER_MARKS_ENTITY118 = 'orderMarks118' as const;
export const ORDER_ARCHIVED_FIELD118 = 'archivedAt118' as const;
export const ORDER_BINNED_FIELD117 = 'binnedAt117' as const;
export const ORDER_CANCELLED_FIELD118 = 'cancelledAt118' as const;
export const ORDER_AUTO_ARCHIVE_EXCLUDED_FIELD118 = 'autoArchiveExcludedFor118' as const;
export const ORDER_MARKS_PATCH_FIELDS118 = [ORDER_ARCHIVED_FIELD118, ORDER_BINNED_FIELD117] as const;
export const ORDER_MARKS_CREATE_FIELDS118 = [ORDER_ARCHIVED_FIELD118, ORDER_BINNED_FIELD117, ORDER_CANCELLED_FIELD118] as const;

export type OrderMarkPatchField118 = (typeof ORDER_MARKS_PATCH_FIELDS118)[number];
export type OrderMarkCreateField118 = (typeof ORDER_MARKS_CREATE_FIELDS118)[number];

export type OrderMarksRecord118 = {
  orderId: string;
  archivedAt: string | null;
  binnedAt: string | null;
  cancelledAt: string | null;
  /**
   * Effective delivery key (instant of the real delivery) for which manual unarchive exempts #651 from automatic
   * re-archive; null/absent otherwise. A scheduled day is not enough when two real deliveries share that day.
   */
  autoArchiveExcludedFor: string | null;
};

export type OrderMarksInput118 = {
  orderId: string;
  archivedAt118?: string | null;
  binnedAt117?: string | null;
  cancelledAt118?: string | null;
  autoArchiveExcludedFor118?: string | null;
};

const ID118 = /^[A-Za-z0-9_-]{1,64}$/;
const ISO_INSTANT118 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

const asRecord = (value: unknown): Record<string, unknown> | null =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : null;

const instantText = (value: unknown): string | null =>
  typeof value === 'string' && ISO_INSTANT118.test(value) && Number.isFinite(Date.parse(value)) ? value : null;

const textOrNull = (value: unknown): string | null =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= 64 ? value : null;

export function orderMarkValue118(value: unknown): string | null | undefined {
  if (value === undefined || value === null) return null;
  const parsed = instantText(value);
  return parsed === null ? undefined : parsed;
}

/**
 * Effective delivery identity for #651: the real delivery instant (`deliveredAt`, or the latest event in
 * `deliveryHistory` when the canonical field is absent). Two deliveries on the same scheduled day differ here.
 */
export function effectiveDeliveryKey118(fields: Fields | null | undefined): string | null {
  const raw = asRecord(fields);
  if (!raw) return null;
  const direct = instantText(raw.deliveredAt);
  if (direct !== null) return direct;
  const history = raw.deliveryHistory;
  if (typeof history !== 'string' || history.length === 0) return null;
  try {
    const parsed: unknown = JSON.parse(history);
    if (!Array.isArray(parsed)) return null;
    for (let index = parsed.length - 1; index >= 0; index -= 1) {
      const event = asRecord(parsed[index]);
      const deliveredAt = event ? instantText(event.deliveredAt) : null;
      if (deliveredAt !== null) return deliveredAt;
    }
  } catch {
    return null;
  }
  return null;
}

/** #651 reads this: manual unarchive exempts automatic re-archive only for the same effective delivery. */
export function orderAutoArchiveExcluded118(
  marks: OrderMarksRecord118 | null | undefined,
  orderFields: Fields | null | undefined,
): boolean {
  const excluded = marks?.autoArchiveExcludedFor ?? null;
  const effective = effectiveDeliveryKey118(orderFields);
  return excluded !== null && effective !== null && excluded === effective;
}

export function parseOrderMarks118(fields: Fields | null | undefined, expectedOrderId?: string): OrderMarksRecord118 | null {
  const raw = asRecord(fields);
  if (!raw) return null;
  const orderId = textOrNull(raw.orderId);
  if (orderId === null || (expectedOrderId !== undefined && orderId !== expectedOrderId)) return null;
  const archivedRaw = raw[ORDER_ARCHIVED_FIELD118];
  const binnedRaw = raw[ORDER_BINNED_FIELD117];
  const cancelledRaw = raw[ORDER_CANCELLED_FIELD118];
  const excludedRaw = raw[ORDER_AUTO_ARCHIVE_EXCLUDED_FIELD118];
  if (archivedRaw !== undefined && archivedRaw !== null && instantText(archivedRaw) === null) return null;
  if (binnedRaw !== undefined && binnedRaw !== null && instantText(binnedRaw) === null) return null;
  if (cancelledRaw !== undefined && cancelledRaw !== null && instantText(cancelledRaw) === null) return null;
  if (excludedRaw !== undefined && excludedRaw !== null && instantText(excludedRaw) === null) return null;
  return {
    orderId,
    archivedAt: archivedRaw == null ? null : instantText(archivedRaw),
    binnedAt: binnedRaw == null ? null : instantText(binnedRaw),
    cancelledAt: cancelledRaw == null ? null : instantText(cancelledRaw),
    autoArchiveExcludedFor: excludedRaw == null ? null : instantText(excludedRaw),
  };
}

export function createOrderMarks118(
  orderId: string,
  createdBy: string,
  createdAt: string,
  marks: Partial<Pick<OrderMarksInput118, 'archivedAt118' | 'binnedAt117' | 'cancelledAt118' | 'autoArchiveExcludedFor118'>> = {},
): Fields {
  const fields: Fields = { createdBy, createdAt, orderId };
  if (marks.archivedAt118 !== undefined) fields[ORDER_ARCHIVED_FIELD118] = marks.archivedAt118;
  if (marks.binnedAt117 !== undefined) fields[ORDER_BINNED_FIELD117] = marks.binnedAt117;
  if (marks.cancelledAt118 !== undefined) fields[ORDER_CANCELLED_FIELD118] = marks.cancelledAt118;
  if (marks.autoArchiveExcludedFor118 !== undefined) fields[ORDER_AUTO_ARCHIVE_EXCLUDED_FIELD118] = marks.autoArchiveExcludedFor118;
  return fields;
}

export function hasOrderMark118(value: unknown): boolean {
  return instantText(value) !== null;
}

export function readOrderMarks118(
  records: readonly { entity: string; id: string; deleted?: boolean; fields: Fields }[],
  orderId: string,
): OrderMarksRecord118 {
  for (const record of records) {
    if (record.entity !== ORDER_MARKS_ENTITY118 || record.id !== orderId || record.deleted === true) continue;
    const parsed = parseOrderMarks118(record.fields, orderId);
    if (parsed) return parsed;
  }
  return { orderId, archivedAt: null, binnedAt: null, cancelledAt: null, autoArchiveExcludedFor: null };
}

export function readOrderMarksIndex118(
  records: readonly { entity: string; id: string; deleted?: boolean; fields: Fields }[],
): Map<string, OrderMarksRecord118> {
  const out = new Map<string, OrderMarksRecord118>();
  for (const record of records) {
    if (record.entity !== ORDER_MARKS_ENTITY118 || record.deleted === true) continue;
    const parsed = parseOrderMarks118(record.fields, record.id);
    if (parsed) out.set(record.id, parsed);
  }
  return out;
}

export function isOrderBinned118(fields: Fields | null | undefined): boolean {
  const raw = asRecord(fields);
  return raw !== null && hasOrderMark118(raw[ORDER_BINNED_FIELD117]);
}

export function isOrderArchived118(fields: Fields | null | undefined): boolean {
  const raw = asRecord(fields);
  return raw !== null && hasOrderMark118(raw[ORDER_ARCHIVED_FIELD118]);
}

/** Valida la forma de una operación `orderMarks118` create/update más allá del diccionario. */
export function orderMarksPatchProblem118(fields: Fields, kind: 'create' | 'update'): string | null {
  const keys = Object.keys(fields);
  if (kind === 'update') {
    if (keys.length === 1 && (ORDER_MARKS_PATCH_FIELDS118 as readonly string[]).includes(keys[0] ?? '')) {
      const value = fields[keys[0]!];
      if (value !== null && orderMarkValue118(value) === undefined) return `bad_fields:${keys[0]}:instante`;
      return null;
    }
    if (keys.length === 1 && keys[0] === ORDER_CANCELLED_FIELD118) {
      if (orderMarkValue118(fields[ORDER_CANCELLED_FIELD118]) == null) return `bad_fields:${ORDER_CANCELLED_FIELD118}:instante`;
      return null;
    }
    // #651 coordination: manual unarchive + exemption for the same effective delivery is one atomic sidecar write.
    if (keys.length === 2 && keys.includes(ORDER_ARCHIVED_FIELD118) && keys.includes(ORDER_AUTO_ARCHIVE_EXCLUDED_FIELD118)) {
      if (fields[ORDER_ARCHIVED_FIELD118] !== null) return 'bad_fields:archivedAt118:instante';
      if (orderMarkValue118(fields[ORDER_AUTO_ARCHIVE_EXCLUDED_FIELD118]) === null || orderMarkValue118(fields[ORDER_AUTO_ARCHIVE_EXCLUDED_FIELD118]) === undefined) {
        return 'bad_fields:autoArchiveExcludedFor118:instante';
      }
      return null;
    }
    return 'bad_fields:orderMarks118:solo';
  }
  for (const key of keys) {
    if (key === 'createdBy' || key === 'createdAt' || key === 'orderId') continue;
    if (key === ORDER_AUTO_ARCHIVE_EXCLUDED_FIELD118) {
      if (orderMarkValue118(fields[key]) === undefined) return `bad_fields:${key}:instante`;
      continue;
    }
    if (!(ORDER_MARKS_CREATE_FIELDS118 as readonly string[]).includes(key)) return `bad_fields:${key}:desconocido`;
    if (fields[key] !== null && orderMarkValue118(fields[key]) === undefined) return `bad_fields:${key}:instante`;
  }
  const marks = ORDER_MARKS_CREATE_FIELDS118.filter((key) => hasOrderMark118(fields[key])).length;
  if (marks !== 1) return marks === 0 ? 'bad_fields:orderMarks118:marca' : 'bad_fields:orderMarks118:solo';
  return null;
}

export function isOrderId118(value: unknown): value is string {
  return typeof value === 'string' && ID118.test(value);
}

export function orderMarkField118(kind: 'archive' | 'bin'): OrderMarkPatchField118 {
  return kind === 'archive' ? ORDER_ARCHIVED_FIELD118 : ORDER_BINNED_FIELD117;
}
