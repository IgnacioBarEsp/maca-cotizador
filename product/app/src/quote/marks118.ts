import type { CatalogDeps } from '../catalog/repository';
import type { Fields, Operation } from '../../../shared/src/protocol/types';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import { parseDiscard117 } from '../../../shared/src/domain/dictionary';
import {
  QUOTE_ARCHIVED_FIELD118,
  QUOTE_BINNED_FIELD117,
  QUOTE_MARKS_ENTITY118,
  createQuoteMarks118,
  isQuoteArchived118,
  isQuoteBinned118,
  parseQuoteMarks118,
  readQuoteMarks118,
  readQuoteMarksIndex118,
  type QuoteMarksRecord118,
} from '../../../shared/src/domain/quote-marks118';

export { QUOTE_MARKS_ENTITY118, readQuoteMarks118, readQuoteMarksIndex118 };
export type { QuoteMarksRecord118 };

/**
 * Rollout switch: only the exact literal `true` enables the v1.18 writer. Readers and server guards always
 * project/detect existing sidecar marks so a disabled writer never hides rows already marked.
 */
export function quoteMarks118WriterEnabled(): boolean {
  return process.env.EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED === 'true';
}

/** Exact F5 filters of the v1.18 canon, in order. No seventh filter is added. */
export const QUOTE_FILTERS_118 = ['Todas', 'Esperan respuesta', 'Sin compartir', 'Vencidas', 'Apartadas', 'Archivadas'] as const;
export type QuoteFilter118 = (typeof QUOTE_FILTERS_118)[number];

export type QuoteProjection118 = {
  archivedAt: string | null;
  binnedAt: string | null;
  archived: boolean;
  binned: boolean;
  discarded: boolean;
  /** Visible in Mis cotizaciones (active or archived): not in Papelera and not discarded. */
  visible: boolean;
};

export function projectQuoteMarks118(quoteFields: Fields | null | undefined, marks: QuoteMarksRecord118 | null | undefined): QuoteProjection118 {
  const archivedAt = marks?.archivedAt ?? null;
  const binnedAt = marks?.binnedAt ?? null;
  const discarded = quoteFields != null && parseDiscard117(quoteFields.discard117) !== null;
  const binned = binnedAt !== null;
  return {
    archivedAt,
    binnedAt,
    archived: archivedAt !== null && !binned,
    binned,
    discarded,
    visible: !binned && !discarded,
  };
}

/** Local record projection helper for readers/tests. */
export function projectQuoteRecord118(record: LocalRecord, marks: QuoteMarksRecord118 | null | undefined): QuoteProjection118 {
  return projectQuoteMarks118(record.fields, marks);
}

export type QuoteRow118 = {
  id: string;
  title: string;
  detail: string;
  when: string;
  search: string;
  day: string;
  sent?: true;
  answer?: 'accepted' | 'declined';
  booked?: boolean;
  /** #657: pedido vinculado (solo lectura/navegación) y si ya tiene pagos para su comprobante. */
  orderId?: string;
  hasPayments?: boolean;
  status?: string;
  expired?: boolean;
  createdAt?: string;
  sortDay?: string;
  archived?: boolean;
  binned?: boolean;
  discarded?: boolean;
  quoteRevision?: number;
  marksRevision?: number | null;
  marksQuoteId?: string;
};

/** Normalizes search text without capitals, accents or repeated spaces. */
export function foldQuoteText118(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function quoteRowSearch118(row: Pick<QuoteRow118, 'title' | 'detail' | 'search' | 'when' | 'id'>): string {
  return [row.title, row.detail, row.search, row.when, row.id].filter(Boolean).join(' ');
}

export function quoteMatchesQuery118(row: QuoteRow118, query: string): boolean {
  const needle = foldQuoteText118(query);
  if (!needle) return true;
  const haystack = foldQuoteText118(quoteRowSearch118(row));
  return needle.split(' ').filter(Boolean).every((token) => haystack.includes(token));
}

/** Whether a projected row belongs to one of the six filters. `Archivadas` is separate from `Todas`. */
export function quoteMatchesFilter118(row: QuoteRow118, filter: QuoteFilter118): boolean {
  if (row.binned || row.discarded) return false;
  const archived = row.archived === true;
  if (filter === 'Archivadas') return archived;
  if (archived) return false;
  if (filter === 'Todas') return true;
  if (filter === 'Esperan respuesta') return row.sent === true && row.answer === undefined && row.expired !== true;
  if (filter === 'Sin compartir') return row.sent !== true && row.status === 'borrador';
  if (filter === 'Vencidas') return row.sent === true && row.answer === undefined && row.expired === true;
  if (filter === 'Apartadas') return row.booked === true;
  return false;
}

export function selectQuoteRows118(
  rows: readonly QuoteRow118[],
  query: string,
  filter: QuoteFilter118,
): QuoteRow118[] {
  return rows.filter((row) => quoteMatchesQuery118(row, query) && quoteMatchesFilter118(row, filter));
}

export function quoteFilterCounts118(rows: readonly QuoteRow118[], query: string): Record<QuoteFilter118, number> {
  const counts = {} as Record<QuoteFilter118, number>;
  for (const filter of QUOTE_FILTERS_118) counts[filter] = selectQuoteRows118(rows, query, filter).length;
  return counts;
}

/** Groups a filtered list in `Esta semana` (last six days, inclusive) and `Antes`, preserving order. */
export function groupQuoteRows118(
  rows: readonly QuoteRow118[],
  todayIso: string,
): { title: 'Esta semana' | 'Antes'; rows: QuoteRow118[] }[] {
  const today = new Date(`${todayIso}T00:00:00Z`).getTime();
  const week = Number.isFinite(today) ? today - 6 * 24 * 60 * 60 * 1000 : Number.NEGATIVE_INFINITY;
  const recent: QuoteRow118[] = [];
  const before: QuoteRow118[] = [];
  for (const row of rows) {
    const day = row.sortDay ?? row.day;
    const time = Date.parse(`${day}T00:00:00Z`);
    if (Number.isFinite(time) && time >= week) recent.push(row);
    else before.push(row);
  }
  const out: { title: 'Esta semana' | 'Antes'; rows: QuoteRow118[] }[] = [];
  if (recent.length > 0) out.push({ title: 'Esta semana', rows: recent });
  if (before.length > 0) out.push({ title: 'Antes', rows: before });
  return out;
}

export function quoteStatusText118(row: Pick<QuoteRow118, 'archived' | 'binned' | 'discarded' | 'status' | 'sent' | 'answer' | 'expired' | 'booked'>): string {
  if (row.binned) return 'En Papelera';
  if (row.discarded) return 'Descartada';
  if (row.archived) return 'Archivada';
  if (row.booked) return 'Apartada';
  if (row.answer === 'declined') return 'No le interesó';
  if (row.answer === 'accepted') return row.booked ? 'Apartada' : 'Aceptada';
  if (row.sent !== true || row.status === 'borrador') return 'Sin compartir';
  if (row.expired) return 'Vencida';
  if (row.status === 'aceptada') return 'Aceptada';
  if (row.status === 'rechazada') return 'Rechazada';
  if (row.status === 'cancelada') return 'Cancelada';
  if (row.status === 'enviada') return 'Espera';
  return row.status ?? 'Sin compartir';
}

const MARKS_MARK_FIELDS = [QUOTE_ARCHIVED_FIELD118, QUOTE_BINNED_FIELD117] as const;

function markPatch118(key: (typeof MARKS_MARK_FIELDS)[number], value: string | null): Fields {
  return { [key]: value };
}

function isLiveQuote118(record: LocalRecord | null): record is LocalRecord {
  if (!record || record.deleted) return false;
  if (typeof record.fields.anonymizedAt === 'string' && record.fields.anonymizedAt.length > 0) return false;
  return true;
}

function hasDiscard118(record: LocalRecord): boolean {
  return parseDiscard117(record.fields.discard117) !== null;
}

async function markOperation118(
  deps: CatalogDeps,
  quoteId: string,
  key: (typeof MARKS_MARK_FIELDS)[number],
  value: string | null,
  live: () => boolean,
  undoPrevOpId?: string,
): Promise<Operation | null> {
  if (!live()) return null;
  const quote = await deps.store.getRecord('quote', quoteId);
  if (!isLiveQuote118(quote)) return null;
  if (hasDiscard118(quote)) return null;
  const existing = await deps.store.getRecord(QUOTE_MARKS_ENTITY118, quoteId);
  if (!existing || existing.deleted) {
    if (value === null) return null;
    if (!live()) return null;
    const now = deps.now();
    const fields = createQuoteMarks118(quoteId, deps.author, now, {
      ...(key === QUOTE_ARCHIVED_FIELD118 ? { archivedAt118: value } : { binnedAt117: value }),
    });
    return deps.engine.create(QUOTE_MARKS_ENTITY118, quoteId, fields, async () => { if (!live()) throw new Error('La sesión cambió.'); });
  }
  const patch = markPatch118(key, value);
  if (undoPrevOpId !== undefined) {
    return deps.engine.undoAfter555(QUOTE_MARKS_ENTITY118, quoteId, patch, undoPrevOpId, (current) => {
      if (!live()) throw new Error('La sesión cambió.');
      if (current.deleted) throw new Error('Esta cotización ya no está disponible.');
    });
  }
  return deps.engine.update(QUOTE_MARKS_ENTITY118, quoteId, patch, (current) => {
    if (!live()) throw new Error('La sesión cambió.');
    if (current.deleted) throw new Error('Esta cotización ya no está disponible.');
  });
}

/** Sets/clears `archivedAt118` on the sidecar; `quote` is never touched. */
export function archiveQuote118(deps: CatalogDeps, live: () => boolean, quoteId: string, archived: boolean): Promise<Operation | null> {
  return markOperation118(deps, quoteId, QUOTE_ARCHIVED_FIELD118, archived ? deps.now() : null, live);
}

/** Moves a quote to the single Papelera of Más: returns the queued operation (its opId is the undo predecessor). */
export async function moveQuoteToBin118(deps: CatalogDeps, live: () => boolean, quoteId: string): Promise<Operation | null> {
  return markOperation118(deps, quoteId, QUOTE_BINNED_FIELD117, deps.now(), live);
}

/** Recovers a quote from Papelera. No prevOpId: only an administrator may recover outside Deshacer. */
export function restoreQuoteFromBin118(deps: CatalogDeps, live: () => boolean, quoteId: string): Promise<Operation | null> {
  return markOperation118(deps, quoteId, QUOTE_BINNED_FIELD117, null, live);
}

/** Deshacer right after moving: names the move op as predecessor; server enforces the 15 minute window. */
export function undoMoveQuoteToBin118(
  deps: CatalogDeps, live: () => boolean, quoteId: string, moveOpId: string,
): Promise<Operation | null> {
  return markOperation118(deps, quoteId, QUOTE_BINNED_FIELD117, null, live, moveOpId);
}

/** Named contract actions from design.md: archive/unarchive/moveToBin/restoreFromBin. */
export const archive = archiveQuote118;
export const unarchive = (deps: CatalogDeps, live: () => boolean, quoteId: string): Promise<Operation | null> =>
  archiveQuote118(deps, live, quoteId, false);
export const moveToBin = moveQuoteToBin118;
export const restoreFromBin = restoreQuoteFromBin118;

export function isQuoteBinnedRecord118(record: LocalRecord | null): boolean {
  return record !== null && !record.deleted && isQuoteBinned118(record.fields);
}

export function isQuoteArchivedRecord118(record: LocalRecord | null): boolean {
  return record !== null && !record.deleted && isQuoteArchived118(record.fields);
}

/** Contract entry for the single F10 Papelera (#648): never rendered by a second destination here. */
export type QuoteBinEntry118 = {
  kind: 'quote';
  id: string;
  name: string;
  folio: null;
  recipient: null;
  since: string;
  status: string;
  /** Canonical quote revision used by the #651 manual-action selection. */
  revision?: number;
};

/**
 * Reads quote entries in the shared Papelera contract. #648 consumes this from the single Más › Papelera view;
 * #647 does not modify that view. Orphan marks (missing/deleted/anonymized quote) are ignored.
 */
export function readQuoteBinEntries118(records: readonly LocalRecord[]): QuoteBinEntry118[] {
  const marks = readQuoteMarksIndex118(records);
  const out: QuoteBinEntry118[] = [];
  for (const record of records) {
    if (record.entity === 'quote' && !record.deleted && marks.get(record.id)?.binnedAt) {
      const fields = record.fields;
      if (typeof fields.anonymizedAt === 'string' && fields.anonymizedAt.length > 0) continue;
      if (parseDiscard117(fields.discard117) !== null) continue;
      const title = typeof fields.title === 'string' && fields.title.trim() ? fields.title.trim() : 'Cotización';
      const status = typeof fields.status === 'string' ? fields.status : 'borrador';
      out.push({
        kind: 'quote',
        id: record.id,
        name: title,
        folio: null,
        recipient: null,
        since: marks.get(record.id)!.binnedAt as string,
        status,
        revision: record.revision,
      });
    }
  }
  return out.sort((a, b) => b.since.localeCompare(a.since) || a.name.localeCompare(b.name, 'es'));
}

/** Validates a sidecar row with the shared parser; exposes the schema to readers/tests. */
export function readQuoteMarksRecord118(record: LocalRecord | null): QuoteMarksRecord118 | null {
  if (!record || record.deleted || record.entity !== QUOTE_MARKS_ENTITY118) return null;
  return parseQuoteMarks118(record.fields, record.id);
}
