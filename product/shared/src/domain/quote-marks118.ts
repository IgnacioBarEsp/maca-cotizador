import type { Fields } from '../protocol/types';

/**
 * #647 · marcas reversibles de archivo y Papelera de una cotización.
 *
 * La cotización canónica (`quote`) no cambia de forma: los clientes v1.17 la validan con su diccionario estricto.
 * Las marcas viven en una entidad lateral sincronizada, una fila por cotización (`id = quoteId`), y la app v1.18 las
 * proyecta sobre la cotización. `binnedAt117` conserva el nombre y la semántica de la Papelera de #555 para que la
 * única Papelera de Más (F10, #648) comparta el contrato.
 */
export const QUOTE_MARKS_ENTITY118 = 'quoteMarks118' as const;
export const QUOTE_ARCHIVED_FIELD118 = 'archivedAt118' as const;
export const QUOTE_BINNED_FIELD117 = 'binnedAt117' as const;
export const QUOTE_MARKS_MARK_FIELDS118 = [QUOTE_ARCHIVED_FIELD118, QUOTE_BINNED_FIELD117] as const;

export type QuoteMarkField118 = (typeof QUOTE_MARKS_MARK_FIELDS118)[number];

export type QuoteMarksRecord118 = {
  quoteId: string;
  archivedAt: string | null;
  binnedAt: string | null;
};

export type QuoteMarksInput118 = {
  quoteId: string;
  archivedAt118?: string | null;
  binnedAt117?: string | null;
};

const ID118 = /^[A-Za-z0-9_-]{1,64}$/;
const ISO_INSTANT118 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

const asRecord = (value: unknown): Record<string, unknown> | null =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : null;

const instantText = (value: unknown): string | null =>
  typeof value === 'string' && ISO_INSTANT118.test(value) && Number.isFinite(Date.parse(value)) ? value : null;

const textOrNull = (value: unknown): string | null =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= 64 ? value : null;

/** A mark field accepts a real instant or null/absent; other shapes are invalid. */
export function quoteMarkValue118(value: unknown): string | null | undefined {
  if (value === undefined || value === null) return null;
  const parsed = instantText(value);
  return parsed === null ? undefined : parsed;
}

/** Reads a sidecar row into its public marks, or null when the row is malformed or belongs to another quote. */
export function parseQuoteMarks118(fields: Fields | null | undefined, expectedQuoteId?: string): QuoteMarksRecord118 | null {
  const raw = asRecord(fields);
  if (!raw) return null;
  const quoteId = textOrNull(raw.quoteId);
  if (quoteId === null || (expectedQuoteId !== undefined && quoteId !== expectedQuoteId)) return null;
  const archivedRaw = raw[QUOTE_ARCHIVED_FIELD118];
  const binnedRaw = raw[QUOTE_BINNED_FIELD117];
  if (archivedRaw !== undefined && archivedRaw !== null && instantText(archivedRaw) === null) return null;
  if (binnedRaw !== undefined && binnedRaw !== null && instantText(binnedRaw) === null) return null;
  return {
    quoteId,
    archivedAt: archivedRaw == null ? null : instantText(archivedRaw),
    binnedAt: binnedRaw == null ? null : instantText(binnedRaw),
  };
}

/** Builds a fresh sidecar row. `createdBy`/`createdAt` are the common immutable fields of the synced records. */
export function createQuoteMarks118(
  quoteId: string,
  createdBy: string,
  createdAt: string,
  marks: Partial<Pick<QuoteMarksInput118, 'archivedAt118' | 'binnedAt117'>> = {},
): Fields {
  const fields: Fields = { createdBy, createdAt, quoteId };
  if (marks.archivedAt118 !== undefined) fields[QUOTE_ARCHIVED_FIELD118] = marks.archivedAt118;
  if (marks.binnedAt117 !== undefined) fields[QUOTE_BINNED_FIELD117] = marks.binnedAt117;
  return fields;
}

/** True when a valid sidecar field value carries a mark. */
export function hasQuoteMark118(value: unknown): boolean {
  return instantText(value) !== null;
}

/** Reads the single sidecar row for a quote from a list of records; malformed or deleted rows are ignored. */
export function readQuoteMarks118(
  records: readonly { entity: string; id: string; deleted?: boolean; fields: Fields }[],
  quoteId: string,
): QuoteMarksRecord118 {
  for (const record of records) {
    if (record.entity !== QUOTE_MARKS_ENTITY118 || record.id !== quoteId || record.deleted === true) continue;
    const parsed = parseQuoteMarks118(record.fields, quoteId);
    if (parsed) return parsed;
  }
  return { quoteId, archivedAt: null, binnedAt: null };
}

/** Index all valid sidecar rows by quote id for a projection pass; malformed/orphan rows are skipped. */
export function readQuoteMarksIndex118(
  records: readonly { entity: string; id: string; deleted?: boolean; fields: Fields }[],
): Map<string, QuoteMarksRecord118> {
  const out = new Map<string, QuoteMarksRecord118>();
  for (const record of records) {
    if (record.entity !== QUOTE_MARKS_ENTITY118 || record.deleted === true) continue;
    const parsed = parseQuoteMarks118(record.fields, record.id);
    if (parsed) out.set(record.id, parsed);
  }
  return out;
}

export function isQuoteBinned118(fields: Fields | null | undefined): boolean {
  const raw = asRecord(fields);
  return raw !== null && hasQuoteMark118(raw[QUOTE_BINNED_FIELD117]);
}

export function isQuoteArchived118(fields: Fields | null | undefined): boolean {
  const raw = asRecord(fields);
  return raw !== null && hasQuoteMark118(raw[QUOTE_ARCHIVED_FIELD118]);
}

/** Validates the shape of a `quoteMarks118` create/update operation beyond the shared dictionary. */
export function quoteMarksPatchProblem118(fields: Fields, kind: 'create' | 'update'): string | null {
  const keys = Object.keys(fields);
  if (kind === 'update') {
    if (keys.length !== 1 || !(QUOTE_MARKS_MARK_FIELDS118 as readonly string[]).includes(keys[0] ?? '')) {
      return 'bad_fields:quoteMarks118:solo';
    }
    const value = fields[keys[0]!];
    if (value !== null && quoteMarkValue118(value) === undefined) return `bad_fields:${keys[0]}:instante`;
    return null;
  }
  for (const key of keys) {
    if (key === 'createdBy' || key === 'createdAt' || key === 'quoteId') continue;
    if (!(QUOTE_MARKS_MARK_FIELDS118 as readonly string[]).includes(key)) return `bad_fields:${key}:desconocido`;
    if (fields[key] !== null && quoteMarkValue118(fields[key]) === undefined) return `bad_fields:${key}:instante`;
  }
  const marks = QUOTE_MARKS_MARK_FIELDS118.filter((key) => hasQuoteMark118(fields[key])).length;
  if (marks === 0) return 'bad_fields:quoteMarks118:marca';
  return marks === 1 ? null : 'bad_fields:quoteMarks118:solo';
}

export function isQuoteId118(value: unknown): value is string {
  return typeof value === 'string' && ID118.test(value);
}

/** Stable field name for the mark alternative in UI/domain; useful for writers and tests. */
export function quoteMarkField118(kind: 'archive' | 'bin'): QuoteMarkField118 {
  return kind === 'archive' ? QUOTE_ARCHIVED_FIELD118 : QUOTE_BINNED_FIELD117;
}
