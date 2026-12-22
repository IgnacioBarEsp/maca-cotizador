import type { Port117 } from './saveEditor117';
import type { Catalog117 } from './openEditor117';
import { mxn117 } from '../ui/budgetPanel117';
import { readPaired117 } from '../../../shared/src/domain/paired-quote117';
import { parseDiscard117 } from '../../../shared/src/domain/dictionary';
import { reviewPair117 } from '../../../shared/src/domain/quote-options117';
import { readSentFields117 } from '../../../shared/src/domain/sent-fields117';
import { readQuotes } from './repository';
import { readQuoteMarksIndex118 } from './marks118';
import { foldQuoteText118 } from './marks118';

export type DraftRow117 = {
  id: string;
  clientId?: string;
  title: string;
  detail: string;
  when: string;
  search: string;
  day: string;
  sent?: true;
  answer?: 'accepted' | 'declined';
  booked?: boolean;
  orderId?: string;
  hasPayments?: boolean;
  status?: string;
  expired?: boolean;
  archived?: boolean;
  binned?: boolean;
  discarded?: boolean;
  reviewPrice?: true;
  sortDay?: string;
  createdAt?: string;
};

type PairName117 = { option: string; name: string };
type Bouquet117 = { id: string; name: string };
type LocalDate117 = {
  day: string;
  when: string;
  longDate: string;
  ddmm: string;
  ddmmyyyy: string;
};
type DraftEntry117 = { row: DraftRow117; time: number };

const FALLBACK_NAME_117 = 'Ramo a medida';
const MONTHS_SHORT_117 = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sept',
  'oct',
  'nov',
  'dic',
] as const;
const MONTHS_LONG_117 = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const;
const ISO_UTC_117 =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;
const DATE_TOKEN_117 = /^(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?$/;

function pad2_117(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

function pad4_117(value: number): string {
  return String(value).padStart(4, '0');
}

function normalize117(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function localDate117(date: Date): LocalDate117 {
  const year = date.getFullYear();
  const monthIndex = date.getMonth();
  const dayNumber = date.getDate();
  const monthLong = MONTHS_LONG_117[monthIndex] ?? '';
  const monthShort = MONTHS_SHORT_117[monthIndex] ?? '';
  const monthNumber = monthIndex + 1;
  const dd = pad2_117(dayNumber);
  const mm = pad2_117(monthNumber);
  const hh = pad2_117(date.getHours());
  const mi = pad2_117(date.getMinutes());
  return {
    day: `${pad4_117(year)}-${mm}-${dd}`,
    when: `${dayNumber} ${monthShort} ${year} · ${hh}:${mi}`,
    longDate: `${dayNumber} de ${monthLong} de ${year}`,
    ddmm: `${dd}/${mm}`,
    ddmmyyyy: `${dd}/${mm}/${year}`,
  };
}

function parseIso117(value: unknown): Date | null {
  if (typeof value !== 'string' || !ISO_UTC_117.test(value)) return null;
  const milliseconds = Date.parse(value);
  if (!Number.isFinite(milliseconds)) return null;
  const date = new Date(milliseconds);
  return Number.isNaN(date.getTime()) ? null : date;
}

function isRecord117(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function field117(fields: unknown, key: string): unknown {
  if (!isRecord117(fields)) return undefined;
  return fields[key];
}

function validAuthor117(author: unknown): boolean {
  if (typeof author !== 'string') return false;
  const trimmed = author.trim();
  if (trimmed === '') return false;
  return trimmed.toLowerCase() !== 'local';
}

function canRun117(port: Port117, ctx: Catalog117): boolean {
  try {
    return port.current(ctx) && validAuthor117(port.deps.author);
  } catch {
    return false;
  }
}

function customName117(
  option: string,
  names: readonly PairName117[],
): string | null {
  for (const item of names) {
    if (item.option === option && item.name.trim() !== '') return item.name;
  }
  return null;
}

function bouquetName117(
  model: string | null,
  bouquets: readonly Bouquet117[],
): string | null {
  if (model === null || model === '') return null;
  for (const bouquet of bouquets) {
    if (bouquet.id === model && bouquet.name.trim() !== '') {
      return bouquet.name;
    }
  }
  return null;
}

function optionName117(
  option: string,
  model: string | null,
  names: readonly PairName117[],
  bouquets: readonly Bouquet117[],
): string | null {
  return customName117(option, names) ?? bouquetName117(model, bouquets);
}

function buildSearch117(
  name: string,
  optionNames: readonly string[],
  job: string,
  channel: string,
  date: LocalDate117,
  today: string,
): string {
  const chunks: string[] = [
    name,
    ...optionNames,
    job,
    channel,
    date.when,
    date.day,
    date.longDate,
    date.ddmm,
    date.ddmmyyyy,
  ];
  if (date.day === today) chunks.push('hoy');
  if (date.day !== today && date.day === tomorrowIso117(today)) {
    chunks.push('mañana');
  }
  return chunks.filter((chunk) => chunk.trim() !== '').join(' ');
}

function parseDay117(
  day: string,
): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return null;
  const yearText = match[1];
  const monthText = match[2];
  const dayText = match[3];
  if (
    yearText === undefined ||
    monthText === undefined ||
    dayText === undefined
  ) {
    return null;
  }
  const year = Number(yearText);
  const month = Number(monthText);
  const dayNumber = Number(dayText);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(dayNumber)
  ) {
    return null;
  }
  return { year, month, day: dayNumber };
}

function matchesDate117(
  day: string,
  dd: number,
  mm: number,
  yearSuffix: string | null,
): boolean {
  const parsed = parseDay117(day);
  if (!parsed) return false;
  if (parsed.day !== dd || parsed.month !== mm) return false;
  return yearSuffix === null || String(parsed.year).endsWith(yearSuffix);
}
function tomorrowIso117(today: string): string {
  const tomorrow = new Date(`${today}T00:00:00`);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;
}


function tokenizeQuery117(query: string): string[] {
  const normalized = normalize117(query).trim();
  if (normalized === '') return [];
  return normalized.split(/\s+/);
}

function matchesQuery117(
  row: DraftRow117,
  tokens: readonly string[],
  today: string,
): boolean {
  if (tokens.length === 0) return true;
  const haystack = normalize117(`${row.search} ${row.day}`);
  for (const token of tokens) {
    if (token === 'hoy') {
      if (row.day !== today) return false;
      continue;
    }
    if (token === 'manana' || token === 'mañana') {
      if (row.day === today || row.day !== tomorrowIso117(today)) {
        return false;
      }
      continue;
    }
    const dateMatch = DATE_TOKEN_117.exec(token);
    if (dateMatch) {
      const ddText = dateMatch[1];
      const mmText = dateMatch[2];
      if (ddText === undefined || mmText === undefined) return false;
      const yearText = dateMatch[3];
      if (
        !matchesDate117(
          row.day,
          Number(ddText),
          Number(mmText),
          yearText ?? null,
        )
      ) {
        return false;
      }
      continue;
    }
    if (!haystack.includes(token)) return false;
  }
  return true;
}

export function selectDrafts117(
  rows: readonly DraftRow117[],
  query: string,
  category: number,
  lastId: string | null,
): { resume: DraftRow117 | null; rest: DraftRow117[] } {
  if (category < 0 || category > 5) {
    return { resume: null, rest: [] };
  }
  const tokens = tokenizeQuery117(query);
  const today = localDate117(new Date()).day;
  const matched: DraftRow117[] = [];
  for (const row of rows) {
    if (
      matchesQuery117(row, tokens, today) &&
      (category === 0 ||
        (category === 1 && row.sent !== true) ||
        (category === 2 && row.sent === true && row.answer === undefined) ||
        (category === 3 &&
          row.sent === true &&
          row.answer === 'accepted') ||
        (category === 5 &&
          row.sent === true &&
          row.answer === 'accepted' &&
          row.booked !== true) ||
        (category === 4 && row.sent === true && row.answer === 'declined'))
    ) {
      matched.push(row);
    }
  }
  if (lastId === null) {
    return { resume: null, rest: matched };
  }
  const resumeIndex = matched.findIndex((row) => row.id === lastId && row.sent !== true);
  if (resumeIndex < 0) {
    return { resume: null, rest: matched };
  }
  const resume = matched[resumeIndex];
  if (!resume) {
    return { resume: null, rest: matched };
  }
  return {
    resume,
    rest: [
      ...matched.slice(0, resumeIndex),
      ...matched.slice(resumeIndex + 1),
    ],
  };
}

/**
 * #647 · v1.18 reader: projects the sidecar `quoteMarks118` marks without rewriting `quote`, keeps archived
 * rows available for the `Archivadas` filter and excludes binned/discarded rows from Mis cotizaciones. Legacy
 * quotes (without `draft117`) are read with their real status instead of disappearing.
 */
export async function listDrafts117(
  port: Port117,
  ctx: Catalog117,
): Promise<DraftRow117[] | null> {
  if (!canRun117(port, ctx)) return null;
  try {
    const records = await port.deps.store.listRecords();
    if (!canRun117(port, ctx)) return null;
    if (!Array.isArray(records)) return null;

    const today = localDate117(new Date()).day;
    const entries: DraftEntry117[] = [];
    const linkedQuoteIds = new Set<string>();
    const orderIdByQuoteId = new Map<string, string>();
    const orderIdsWithPayments = new Set<string>();
    const marks = readQuoteMarksIndex118(records);
    const clientNames = new Map<string, string>(
      readQuotes(records.filter(r => r && r.entity === 'client')).clients.map(c => [c.id, c.name] as const),
    );

    for (const record of records) {
      if (!record || record.deleted || record.entity !== 'payment') continue;
      const orderId = record.fields.orderId;
      if (typeof orderId === 'string' && orderId.trim() !== '') orderIdsWithPayments.add(orderId);
    }

    for (const record of records) {
      if (!record || record.deleted) continue;
      if (record.entity !== 'order') continue;
      const fields = record.fields;
      if (!isRecord117(fields)) continue;
      if (field117(fields, 'state') === 'cancelado') continue;
      const quoteId = fields.quoteId;
      if (typeof quoteId === 'string' && quoteId.trim() !== '') {
        linkedQuoteIds.add(quoteId);
        if (!orderIdByQuoteId.has(quoteId)) orderIdByQuoteId.set(quoteId, record.id);
      }
    }

    for (const record of records) {
      if (!record || record.deleted) continue;
      if (record.entity !== 'quote') continue;
      const id = record.id;
      if (typeof id !== 'string' || id.trim() === '') continue;
      const fields = record.fields;
      if (!isRecord117(fields)) continue;
      if (parseDiscard117(field117(fields, 'discard117')) !== null) continue;
      const marksRow = marks.get(id);
      if (marksRow?.binnedAt) continue;

      const basePrice = field117(fields, 'finalPriceCents');
      const clientIdValue = field117(fields, 'clientId');
      const clientId = typeof clientIdValue === 'string' ? clientIdValue : undefined;
      const statusValue = field117(fields, 'status');
      const status = typeof statusValue === 'string' ? statusValue : 'borrador';
      const validUntil = field117(fields, 'validUntil');
      const created = parseIso117(field117(fields, status !== 'borrador' ? 'sentAt' : 'createdAt')) ?? parseIso117(field117(fields, 'createdAt'));
      if (!created) continue;
      const date = localDate117(created);
      const clientLabel = clientId
        ? clientNames.get(clientId) ?? 'Ficha no disponible'
        : 'Sin cliente';
      const archived = marksRow?.archivedAt != null;
      const archivedFields = archived ? { archived: true as const } : {};

      if (typeof field117(fields, 'draft117') === 'string') {
        const sent = status === 'enviada';
        const owner = { workshop: ctx.data.workshop, session: ctx.data.sessionKey, proposal: id };
        const sentData = sent ? readSentFields117(fields, owner) : null;
        const pair = sent ? sentData?.pair : readPaired117(fields, owner);
        if (!pair) continue;
        const chosen = sentData?.answer?.kind === 'accepted' || sentData?.answer?.kind === 'declined';
        const optionId = sentData?.answer?.option ?? pair.scope.option;
        const selectedPrice = chosen
          ? reviewPair117(pair, pair.scope, sentData.confirmation.version)?.options.find((opt) => opt.optionId === optionId)?.priceCents
          : undefined;
        const price = chosen ? selectedPrice : basePrice;
        if (chosen && typeof selectedPrice !== 'number') continue;
        const reviewPrice = status === 'borrador' && price === null;
        const priceText = typeof price === 'number' && Number.isFinite(price) ? mxn117(price) : null;
        if (priceText === null && !reviewPrice) continue;
        const names = pair.details?.names ?? [];
        const job = pair.details?.job ?? '';
        const channel = pair.details?.channel ?? '';
        const activePart = pair.parts.find((part) => part.id === optionId);
        const activeModel = activePart?.model ?? null;
        const name = customName117(optionId, names) ?? bouquetName117(activeModel, ctx.data.bouquets) ?? FALLBACK_NAME_117;
        const optionNames: string[] = [name];
        for (const item of names) optionNames.push(item.name);
        for (const part of pair.parts) {
          const optionName = optionName117(part.id, part.model, names, ctx.data.bouquets) ?? FALLBACK_NAME_117;
          optionNames.push(optionName);
        }
        const title = priceText === null ? (job || name) : `${job || name} · ${priceText}`;
        const detail = job ? `${clientLabel} · ${name}` : clientLabel;
        const search = `${buildSearch117(name, clientId && clientNames.has(clientId) ? [...optionNames, clientLabel] : optionNames, job, channel, date, today)} ${id} ${status}`;
        const expired = status === 'enviada' && typeof validUntil === 'string' && validUntil < today;
        const linkedOrderId = linkedQuoteIds.has(id) ? orderIdByQuoteId.get(id) : undefined;
        entries.push({
          row: {
            id,
            ...(clientId !== undefined ? { clientId } : {}),
            title,
            detail,
            when: date.when,
            search,
            day: date.day,
            sortDay: date.day,
            createdAt: created.toISOString(),
            status,
            ...(sent ? { sent: true as const } : {}),
            ...(reviewPrice ? { reviewPrice: true as const } : {}),
            ...(sentData?.answer ? { answer: sentData.answer.kind } : {}),
            ...(linkedQuoteIds.has(id) ? { booked: true as const } : {}),
            ...(linkedOrderId !== undefined ? { orderId: linkedOrderId } : {}),
            ...(linkedOrderId !== undefined && orderIdsWithPayments.has(linkedOrderId) ? { hasPayments: true as const } : {}),
            ...(expired ? { expired: true } : {}),
            ...archivedFields,
          },
          time: created.getTime(),
        });
        continue;
      }

      const titleValue = field117(fields, 'title');
      const baseTitle = typeof titleValue === 'string' && titleValue.trim() ? titleValue.trim() : FALLBACK_NAME_117;
      const priceText = typeof basePrice === 'number' && Number.isFinite(basePrice) ? ` · ${mxn117(basePrice)}` : '';
      const title = `${baseTitle}${priceText}`;
      const answerKind = status === 'aceptada' ? 'accepted' : status === 'rechazada' ? 'declined' : undefined;
      const sent = status !== 'borrador';
      const expired = status === 'enviada' && typeof validUntil === 'string' && validUntil < today;
      const search = `${foldQuoteText118(`${baseTitle} ${clientLabel} ${id} ${status}`)} ${buildSearch117(baseTitle, [baseTitle, clientLabel], '', '', date, today)}`;
      const linkedOrderId = linkedQuoteIds.has(id) ? orderIdByQuoteId.get(id) : undefined;
      entries.push({
        row: {
          id,
          ...(clientId !== undefined ? { clientId } : {}),
          title,
          detail: clientLabel,
          when: date.when,
          search,
          day: date.day,
          sortDay: date.day,
          createdAt: created.toISOString(),
          status,
          ...(sent ? { sent: true as const } : {}),
          ...(answerKind ? { answer: answerKind } : {}),
          ...(linkedQuoteIds.has(id) ? { booked: true as const } : {}),
          ...(linkedOrderId !== undefined ? { orderId: linkedOrderId } : {}),
          ...(linkedOrderId !== undefined && orderIdsWithPayments.has(linkedOrderId) ? { hasPayments: true as const } : {}),
          ...(expired ? { expired: true } : {}),
          ...archivedFields,
        },
        time: created.getTime(),
      });
    }

    entries.sort((a, b) => b.time - a.time);
    return entries.map((entry) => entry.row);
  } catch {
    return null;
  }
}

export const listDrafts118 = listDrafts117;
