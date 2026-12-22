// Daily retention (D-019, D-029, D-044; 10-data-model §6; ADR 5.5). It runs as steps of the backup Workflow, before
// the backup, and writes each anonymization as a server change: a new revision, a change_log entry and a new seq, so
// devices receive it on their next pull. Nothing personal leaves this module: the status holds counts only.
import { anonymizeFields, IMAGE_KEY_FIELDS } from '../../shared/src/domain/dictionary';
import { SETTING_ID } from '../../shared/src/domain/seed';
import type { EntityName, Fields } from '../../shared/src/protocol/types';
import type { Env } from './env';

export const RETENTION_STATUS_KEY = 'retencion/estado';
/**
 * Records per Workflow step: 3 reads, 5 statements per record (the client check or the pending images) and 2 for the
 * images stay under the 50 queries of Workers Free: 3 + 8 × 5 + 2 = 45.
 */
export const RETENTION_PAGE = 8;
/** Pages per kind and day; whatever is left waits for the next run. */
export const RETENTION_MAX_PAGES = 40;
/** Image deletions per run: KV Free allows 1,000 writes a day, shared with the backup chunks (#97 review). */
export const RETENTION_MAX_IMAGE_DELETES = 300;
export const RETENTION_ACTOR = 'retencion';

export type RetentionKind = 'order' | 'quote' | 'client';
export const RETENTION_KINDS: readonly RetentionKind[] = ['order', 'quote', 'client'];

export interface RetentionPeriods {
  clientMonths: number;
  recipientDays: number;
  openQuoteDays: number;
}

/** The three instants before which a record is past its period, in ISO form. */
export interface RetentionCutoffs {
  recipient: string;
  openQuote: string;
  client: string;
}

export interface RetentionPage {
  anonymized: number;
  skipped: number;
  lastRowid: number;
  full: boolean;
  /** Image deletions attempted in KV in this page; they count against the budget of the run. */
  deleted: number;
  /** The image budget of the run ran out, or a KV deletion failed: records or images wait for the next run. */
  outOfBudget: boolean;
}

export type RetentionStatus =
  | { estado: 'ok' | 'incompleto'; en: string; clientas: number; pedidos: number; cotizaciones: number }
  | { estado: 'sin_plazos'; en: string }
  /** Migration 0004 is there without its tracking mark (an older 0004, or a restore by an older restorer): paused. */
  | { estado: 'sin_marcador'; en: string }
  | { estado: 'error'; en: string };

interface Candidate {
  rowid__: number;
  id: string;
  revision: number;
  fields: string;
  /** The date entries of #268, and the time of the record's last write (see lastWriteAfterTracking and lastWrite). */
  received: string | null;
  received_fallback: string | null;
  last_write: string | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The dates the retention counts from (#268). Each one comes from the phone, so the server also keeps, in the
 * `received` column, the instant at which it received each of them; the period runs from the later of the two.
 */
export const RETENTION_DATE_FIELDS: Partial<Record<EntityName, readonly string[]>> = {
  // #651: `binnedAt117` server receipt is the only reliable entry instant for the 30-day purge; client ISO marks are ignored.
  client: ['createdAt', 'binnedAt117'],
  model: ['binnedAt117'],
  material: ['binnedAt117'],
  quote: ['createdAt', 'sentAt', 'acceptedAt', 'closedAt'],
  quoteMarks118: ['binnedAt117'],
  order: ['createdAt', 'deliveredAt', 'cancelledAt'],
  orderMarks118: ['binnedAt117'],
};

/**
 * The transition that stamps each date. Entering it again (a second delivery after «En camino», a new send after
 * P-06 took the quote back) is a new arrival even when the phone repeats the same date, so its instant is renewed.
 */
const STAMPED_BY: Readonly<Record<string, readonly [string, readonly string[]]>> = {
  'order.deliveredAt': ['state', ['entregado']],
  'order.cancelledAt': ['state', ['cancelado']],
  'quote.sentAt': ['status', ['enviada']],
  'quote.acceptedAt': ['status', ['aceptada']],
  'quote.closedAt': ['status', ['rechazada', 'cancelada']],
};

/** Meta key with MAX(change_log.seq) when migration 0004 ran: records last written at or before it are legacy. */
export const RECEIVED_SINCE_SEQ = 'received_since_seq';

/**
 * One date in `received`: the phone's value it belongs to (`v`) and the server instant it arrived (`at`). An entry
 * whose `v` no longer matches the record was left behind by code that does not keep the column (a reverted
 * Worker), so it no longer counts. An entry without `at` marks a date that predates #268: it keeps today's rule.
 */
interface ReceivedEntry {
  v: string;
  at?: string;
}

/**
 * The `received` value of a record after a write accepted at `nowIso`. A date that is new, changed or stamped again
 * by its transition gets that instant; an unchanged one keeps its entry. When the entry is missing or no longer
 * matches, the date arrived through code that did not keep the column: `fallbackAt` is the server instant of the
 * record's last write when that write came after migration 0004 (a reverted Worker), and null for a record last
 * written before it, whose date keeps today's rule. So an ordinary edit never stretches a period, and neither does
 * the retention's own write.
 *
 * Two cases have no reliable time, and the period then runs once from `nowIso`, which the entry keeps: a record of a
 * reverted Worker whose change_log time cannot be read (`fallbackAt` is ''), and a phone date that cannot be read
 * as an instant, kept from before validation refused them, when `lastWriteAt` (the record's last write, by any code)
 * cannot be read either. With a readable `lastWriteAt`, such a date counts from that write.
 */
export function receivedInstants(
  entity: EntityName, before: Fields | null, after: Fields, previous: string | null | undefined, nowIso: string,
  fallbackAt: string | null = null, lastWriteAt: string | null = null,
): string | null {
  const fields = RETENTION_DATE_FIELDS[entity];
  if (!fields) return null;
  const known = parseReceived(previous);
  const next: Record<string, ReceivedEntry> = {};
  for (const field of fields) {
    const value = after[field];
    if (typeof value !== 'string') continue;
    const stamp = STAMPED_BY[`${entity}.${field}`];
    const stampedAgain = stamp !== undefined && before !== null && before[stamp[0]] !== after[stamp[0]] && stamp[1].includes(String(after[stamp[0]]));
    const entry = known[field];
    if (!before || before[field] !== value || stampedAgain) next[field] = { v: value, at: nowIso };
    else if (entry && entry.v === value && (entry.at !== undefined || readable(value))) next[field] = entry;
    else if (fallbackAt !== null) next[field] = { v: value, at: readable(fallbackAt) ? fallbackAt : nowIso };
    else if (readable(value)) next[field] = { v: value };
    else next[field] = { v: value, at: lastWriteAt !== null && readable(lastWriteAt) ? lastWriteAt : nowIso };
  }
  return Object.keys(next).length ? JSON.stringify(next) : null;
}

/**
 * Whether the value is a real instant: it reads as a time and writes back the same. A date that does not exist is not
 * one, whether the reader refuses it (hour 25) or moves it to another day (31 February, hour 24), so it never counts on
 * its own. The SQL of `since` applies the same test.
 */
function readable(value: string): boolean {
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 19) === value.slice(0, 19);
}

function parseReceived(value: string | null | undefined): Record<string, ReceivedEntry> {
  if (!value) return {};
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const entries: Record<string, ReceivedEntry> = {};
    for (const [field, entry] of Object.entries(parsed as Record<string, unknown>)) {
      if (!entry || typeof entry !== 'object') continue;
      const { v, at } = entry as { v?: unknown; at?: unknown };
      if (typeof v === 'string') entries[field] = typeof at === 'string' ? { v, at } : { v };
    }
    return entries;
  } catch {
    return {};
  }
}

/**
 * SQL, for a records row alias: the server instant of its last write when that write came after migration 0004; ''
 * when it came after 0004 but its time cannot be read; NULL for a record last written before 0004.
 */
export function lastWriteAfterTracking(row: string): string {
  return `CASE WHEN ${row}.seq > (SELECT CAST(value AS INTEGER) FROM meta WHERE key = '${RECEIVED_SINCE_SEQ}')
    THEN COALESCE((SELECT at FROM change_log WHERE change_log.seq = ${row}.seq AND julianday(at) IS NOT NULL), '') END`;
}

/** SQL, for a records row alias: the server instant of its last write, whatever code made it, or NULL. */
export function lastWrite(row: string): string {
  return `(SELECT at FROM change_log WHERE change_log.seq = ${row}.seq AND julianday(at) IS NOT NULL)`;
}

/**
 * SQL for the day a retention date counts from: the later of the phone's date and the instant the server received
 * it, as a julianday. Without a matching entry, a record written after migration 0004 by code that did not keep the
 * column counts from its last write in change_log, and if that time could not be read it is not cleared at all; a
 * record last written before 0004 uses the phone's date, as before #268. A phone date that cannot be read counts
 * (or does not exist, like 31 February, which SQLite would move to March) counts from the server's instant, or from
 * the record's last write when there is none, so it expires once; with neither it
 * gives NULL, which never expires. A missing date is NULL and never counts.
 */
function since(row: string, field: string): string {
  const value = `json_extract(${row}.fields, '$.${field}')`;
  // SQLite reads 31 February as 3 March and hour 24 as the next day: a date counts only if, through its julianday, it
  // writes back the same.
  const phone = `CASE WHEN strftime('%Y-%m-%dT%H:%M:%S', julianday(${value})) = substr(${value}, 1, 19) THEN julianday(${value}) END`;
  const matches = `json_extract(${row}.received, '$.${field}.v') = ${value}`;
  const server = `CASE WHEN ${matches} THEN julianday(json_extract(${row}.received, '$.${field}.at'))
    WHEN ${row}.seq > (SELECT CAST(value AS INTEGER) FROM meta WHERE key = '${RECEIVED_SINCE_SEQ}')
    THEN COALESCE(julianday((SELECT at FROM change_log WHERE change_log.seq = ${row}.seq)), julianday('now')) END`;
  const unreadable = `CASE WHEN ${value} IS NOT NULL THEN COALESCE(${server}, julianday(${lastWrite(row)})) END`;
  return `COALESCE(MAX(${phone}, COALESCE(${server}, ${phone})), ${unreadable})`;
}

/** The periods of setting/global, or null when they are missing or out of the dictionary range. */
export async function readPeriods(env: Env): Promise<RetentionPeriods | null> {
  const row = await env.DB.prepare("SELECT fields FROM records WHERE entity = 'setting' AND id = ? AND deleted_at IS NULL")
    .bind(SETTING_ID)
    .first<{ fields: string }>();
  if (!row) return null;
  const fields = JSON.parse(row.fields) as Fields;
  const whole = (value: unknown, max: number) => (Number.isInteger(value) && (value as number) >= 1 && (value as number) <= max ? (value as number) : null);
  const clientMonths = whole(fields.retentionClientMonths, 240);
  const recipientDays = whole(fields.retentionRecipientDays, 3650);
  const openQuoteDays = whole(fields.retentionOpenQuoteDays, 3650);
  return clientMonths && recipientDays && openQuoteDays ? { clientMonths, recipientDays, openQuoteDays } : null;
}

export function retentionCutoffs(periods: RetentionPeriods, now: Date): RetentionCutoffs {
  // Calendar months back, clamped to the last day: 31 March minus one month is 28 February, never 3 March.
  const client = new Date(now.getTime());
  const day = client.getUTCDate();
  client.setUTCDate(1);
  client.setUTCMonth(client.getUTCMonth() - periods.clientMonths);
  client.setUTCDate(Math.min(day, new Date(Date.UTC(client.getUTCFullYear(), client.getUTCMonth() + 1, 0)).getUTCDate()));
  return {
    recipient: new Date(now.getTime() - periods.recipientDays * DAY_MS).toISOString(),
    openQuote: new Date(now.getTime() - periods.openQuoteDays * DAY_MS).toISOString(),
    client: client.toISOString(),
  };
}

const NOT_ANONYMIZED = "deleted_at IS NULL AND json_extract(fields, '$.anonymizedAt') IS NULL";

async function orderCandidates(env: Env, cut: RetentionCutoffs, after: number): Promise<Candidate[]> {
  const { results } = await env.DB.prepare(
    `SELECT rowid AS rowid__, id, revision, fields, received, ${lastWriteAfterTracking('records')} AS received_fallback,
       ${lastWrite('records')} AS last_write FROM records
     WHERE entity = 'order' AND ${NOT_ANONYMIZED} AND rowid > ?2
       AND ((json_extract(fields, '$.state') = 'entregado' AND ${since('records', 'deliveredAt')} < julianday(?1))
         OR (json_extract(fields, '$.state') = 'cancelado' AND ${since('records', 'cancelledAt')} < julianday(?1)))
     ORDER BY rowid LIMIT ?3`,
  ).bind(cut.recipient, after, RETENTION_PAGE).all<Candidate>();
  return results;
}

async function quoteCandidates(env: Env, cut: RetentionCutoffs, after: number): Promise<Candidate[]> {
  const { results } = await env.DB.prepare(
    `SELECT rowid AS rowid__, id, revision, fields, received, ${lastWriteAfterTracking('quote')} AS received_fallback,
       ${lastWrite('quote')} AS last_write FROM records AS quote
     WHERE entity = 'quote' AND ${NOT_ANONYMIZED} AND rowid > ?3
       AND json_array_length(json_extract(fields, '$.imageKeys')) > 0
       AND ((json_extract(fields, '$.status') IN ('rechazada', 'cancelada') AND ${since('quote', 'closedAt')} < julianday(?1))
         OR (json_extract(fields, '$.status') = 'enviada' AND ${since('quote', 'sentAt')} < julianday(?2))
         OR (json_extract(fields, '$.status') = 'borrador' AND ${since('quote', 'createdAt')} < julianday(?2))
         OR (json_extract(fields, '$.status') = 'aceptada' AND EXISTS (
           SELECT 1 FROM records AS ord WHERE ord.entity = 'order' AND json_extract(ord.fields, '$.quoteId') = quote.id
             AND json_extract(ord.fields, '$.anonymizedAt') IS NOT NULL))
         -- Accepted without a live order (never converted, or the order was deleted): the recipient period runs from acceptance.
         OR (json_extract(fields, '$.status') = 'aceptada'
           AND COALESCE(${since('quote', 'acceptedAt')}, ${since('quote', 'createdAt')}) < julianday(?1)
           AND NOT EXISTS (
             SELECT 1 FROM records AS ord WHERE ord.entity = 'order' AND ord.deleted_at IS NULL
               AND json_extract(ord.fields, '$.quoteId') = quote.id AND json_extract(ord.fields, '$.anonymizedAt') IS NULL)))
     ORDER BY rowid LIMIT ?4`,
  ).bind(cut.recipient, cut.openQuote, after, RETENTION_PAGE).all<Candidate>();
  return results;
}

/**
 * The merge groups of clients (each member with its root) and the roots that are busy: an open order, or an order or
 * quote created, sent or delivered after the cutoff bound at that parameter number. Shared by the candidate query and
 * the check inside the anonymizing write, so a quote that arrives while the cleanup runs keeps its client.
 */
function clientGroupsSql(cutParam: number): string {
  return `WITH RECURSIVE
       all_edges(source, target) AS (
         SELECT alias_id, target_id FROM client_alias
         UNION
         SELECT member.value, json_extract(r.fields, '$.primaryId')
         FROM records AS r, json_each(json_extract(r.fields, '$.memberIds')) AS member
         WHERE r.entity = 'reserved' AND r.deleted_at IS NULL
           AND json_extract(r.fields, '$.kind') = 'client-profile-group'
           AND json_extract(r.fields, '$.active') = 1
       ),
       hop(start, node, depth) AS (
         SELECT source, target, 1 FROM all_edges
         UNION
         SELECT hop.start, edge.target, hop.depth + 1 FROM hop JOIN all_edges AS edge ON edge.source = hop.node WHERE hop.depth < 32
       ),
       group_root(member, root) AS (SELECT start, node FROM hop WHERE node NOT IN (SELECT source FROM all_edges)),
       busy(root) AS (
         SELECT COALESCE(group_root.root, json_extract(work.fields, '$.clientId')) FROM records AS work
         LEFT JOIN group_root ON group_root.member = json_extract(work.fields, '$.clientId')
         WHERE work.entity IN ('order', 'quote') AND work.deleted_at IS NULL AND json_extract(work.fields, '$.clientId') IS NOT NULL
           AND ((work.entity = 'order' AND json_extract(work.fields, '$.state') NOT IN ('entregado', 'cancelado'))
             OR ${since('work', 'createdAt')} >= julianday(?${cutParam})
             OR ${since('work', 'sentAt')} >= julianday(?${cutParam})
             OR ${since('work', 'deliveredAt')} >= julianday(?${cutParam}))
       )`;
}

/**
 * Clients created before the period whose merge group has no open order and no order or quote created, sent or
 * delivered within it. The group is the main client and every client merged into it, so a merged-away duplicate is
 * cleared under the same rule. Counting recent quotes is more conservative than «sin compras». The group check runs in
 * SQL, so a page holds only clients to clear: active ones never fill the pages and hide inactive ones behind them.
 */
async function clientCandidates(env: Env, cut: RetentionCutoffs, after: number): Promise<Candidate[]> {
  const { results } = await env.DB.prepare(
    `${clientGroupsSql(1)}
     SELECT client.rowid AS rowid__, client.id, client.revision, client.fields, client.received,
       ${lastWriteAfterTracking('client')} AS received_fallback, ${lastWrite('client')} AS last_write FROM records AS client
     LEFT JOIN group_root ON group_root.member = client.id
     WHERE client.entity = 'client' AND client.deleted_at IS NULL AND json_extract(client.fields, '$.anonymizedAt') IS NULL
       AND client.rowid > ?2 AND ${since('client', 'createdAt')} < julianday(?1)
       AND COALESCE(group_root.root, client.id) NOT IN (SELECT root FROM busy)
     ORDER BY client.rowid LIMIT ?3`,
  ).bind(cut.client, after, RETENTION_PAGE).all<Candidate>();
  return results;
}

function imageKeysOf(fields: Fields): string[] {
  if (typeof fields.imageKeys !== 'string') return [];
  try {
    const keys = JSON.parse(fields.imageKeys) as unknown;
    return Array.isArray(keys) ? keys.filter((key): key is string => typeof key === 'string' && /^[0-9a-f]{32}$/.test(key)) : [];
  } catch {
    return [];
  }
}

/**
 * Keys that a live record still holds in any image field (IMAGE_KEY_FIELDS): a catalog photo, the shared photo of a
 * quote, or the images of another quote or order, such as a new draft that reuses a photo. They are never purged.
 * `except` names records about to be anonymized, whose own image lists do not protect their keys.
 */
export async function protectedKeys(env: Env, keys: string[], except: readonly number[] = []): Promise<Set<string>> {
  if (keys.length === 0) return new Set();
  // D1 admite como mucho cinco términos en un compound SELECT; los dos campos `single` van en uno solo con json_each.
  const single = [`SELECT item.value AS key FROM records, json_each(json_array(${IMAGE_KEY_FIELDS.single
    .map((field) => `json_extract(fields, '$.${field}')`).join(', ')})) AS item WHERE deleted_at IS NULL`];
  const lists = IMAGE_KEY_FIELDS.list.map((field) => `SELECT item.value AS key FROM records,
       json_each(CASE WHEN json_valid(json_extract(records.fields, '$.${field}')) THEN json_extract(records.fields, '$.${field}') ELSE '[]' END) AS item
     WHERE records.deleted_at IS NULL AND records.rowid NOT IN (SELECT value FROM json_each(?2))`);
  // Mi página (#565): Nosotras, reseñas (también ocultas) y fotos de entradas del ajuste.
  const pageJson = (path: string) => `CASE WHEN json_valid(json_extract(fields, '$.page117')) THEN json_extract(json_extract(fields, '$.page117'), '${path}') END`;
  const page = [
    `SELECT item.value AS key FROM records, json_each(COALESCE(${pageJson('$.nosotras')}, '{}')) AS item WHERE entity = 'setting' AND deleted_at IS NULL`,
    `SELECT json_extract(item.value, '$.key') AS key FROM records, json_each(COALESCE(${pageJson('$.reviews')}, '[]')) AS item WHERE entity = 'setting' AND deleted_at IS NULL`,
    `SELECT json_extract(item.value, '$.photoKey') AS key FROM records,
       json_each(CASE WHEN json_valid(json_extract(fields, '$.pagePosts117')) THEN json_extract(fields, '$.pagePosts117') ELSE '[]' END) AS item
     WHERE entity = 'setting' AND deleted_at IS NULL`,
  ];
  const { results } = await env.DB.prepare(
    `SELECT DISTINCT key FROM (${[...single, ...lists, ...page].join(' UNION ALL ')}) WHERE key IN (SELECT value FROM json_each(?1))`,
  ).bind(JSON.stringify(keys), JSON.stringify(except)).all<{ key: unknown }>();
  return new Set(results.map(({ key }) => key).filter((key): key is string => typeof key === 'string'));
}

/**
 * Meta key with the images of anonymized records still to delete from KV: content keys, never personal data. Each
 * entry is one annotation, `<key>.<annotation id>`, so a run takes off the list only the annotations it read, never
 * one that another run added for the same key meanwhile (#268). A bare `<key>` is an annotation from before that.
 */
export const PENDING_IMAGES_KEY = 'retencion_imagenes_pendientes';
const PENDING_ENTRY = /^[0-9a-f]{32}(?:\.[0-9a-f]{32})?$/;
const keyOfEntry = (entry: string): string => entry.slice(0, 32);

export function pendingImageStatements(env: Env, entries: readonly string[]): D1PreparedStatement[] {
  if (entries.length === 0) return [];
  return [env.DB.prepare(
    `INSERT INTO meta (key, value) VALUES (?1, ?2)
     ON CONFLICT (key) DO UPDATE SET value = (
       SELECT json_group_array(value) FROM (SELECT value FROM json_each(meta.value) UNION SELECT value FROM json_each(excluded.value)))`,
  ).bind(PENDING_IMAGES_KEY, JSON.stringify(entries))];
}

export async function pendingImages(env: Env): Promise<string[]> {
  const row = await env.DB.prepare('SELECT value FROM meta WHERE key = ?').bind(PENDING_IMAGES_KEY).first<{ value: string }>();
  if (!row) return [];
  try {
    const entries = JSON.parse(row.value) as unknown;
    return Array.isArray(entries) ? entries.filter((entry): entry is string => typeof entry === 'string' && PENDING_ENTRY.test(entry)) : [];
  } catch {
    return [];
  }
}

/** Whether migration 0004 left its tracking mark; without it the retention cannot tell old data from new and pauses. */
export async function hasTrackingMark(env: Env): Promise<boolean> {
  const row = await env.DB.prepare('SELECT value FROM meta WHERE key = ?').bind(RECEIVED_SINCE_SEQ).first<{ value: string }>();
  return row !== null && /^\d+$/.test(row.value);
}

/**
 * One record in its own batch: the guard aborts it when the record changed after it was read. A client is cleared
 * only if, inside this same write, its merge group is still not busy, so an order or quote that arrived while the
 * cleanup ran keeps it. The images of the record join the pending list in the same write, so they are deleted from
 * KV only once the record no longer points to them, and a failed deletion is retried by the next run.
 */
async function anonymizeRecord(env: Env, entity: RetentionKind, candidate: Candidate, at: string, cut: RetentionCutoffs, images: readonly string[]): Promise<string[] | null> {
  const before = JSON.parse(candidate.fields) as Fields;
  const fields = anonymizeFields(entity, before, at);
  // Anonymizing is not activity (#268): each date keeps the time it already counted from, so the new seq of this write
  // does not restart the period of the client's group. Only a date with no reliable time counts once from now.
  const received = receivedInstants(entity, before, fields, candidate.received, at, candidate.received_fallback, candidate.last_write);
  const statements = entity === 'client' ? [env.DB.prepare(
    `${clientGroupsSql(1)}
     INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE COALESCE((SELECT root FROM group_root WHERE member = ?2), ?2) IN (SELECT root FROM busy)`,
  ).bind(cut.client, candidate.id)] : [];
  statements.push(
    env.DB.prepare(
      'UPDATE records SET fields = ?, received = ?, revision = revision + 1, last_op_id = NULL, updated_by = ? WHERE entity = ? AND id = ? AND revision = ? AND deleted_at IS NULL',
    ).bind(JSON.stringify(fields), received, RETENTION_ACTOR, entity, candidate.id, candidate.revision),
    env.DB.prepare('INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE changes() = 0'),
    env.DB.prepare('INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES (?, ?, ?, ?, ?)').bind(entity, candidate.id, 'update', RETENTION_ACTOR, at),
    // Must directly follow the change_log insert so that last_insert_rowid() is that row's seq.
    env.DB.prepare('UPDATE records SET seq = last_insert_rowid() WHERE entity = ? AND id = ?').bind(entity, candidate.id),
  );
  const annotation = crypto.randomUUID().replaceAll('-', '');
  const entries = images.map((key) => `${key}.${annotation}`);
  if (entries.length) statements.push(...pendingImageStatements(env, entries));
  try {
    await env.DB.batch(statements);
    return entries;
  } catch (error) {
    // Changed meanwhile, by a device or a restore, or the client became busy: the guard aborted the batch and the
    // next run reads it again. Any other failure (a D1 limit, a transient error) stops the run, so the status says
    // «error» instead of «ok».
    if (String(error).includes('abort_guard')) return null;
    throw error;
  }
}

/**
 * Deletes from KV the pending images, within the image budget of the run, and takes off the list the annotations it
 * read for each image deleted or that a live record holds again. A deletion that fails stays on the list for the next
 * run, and so does any annotation another run added meanwhile.
 */
export async function drainImages(env: Env, entries: readonly string[], budget: number): Promise<{ deleted: number; left: number }> {
  if (entries.length === 0) return { deleted: 0, left: 0 };
  const byKey = new Map<string, string[]>();
  for (const entry of entries) byKey.set(keyOfEntry(entry), [...(byKey.get(keyOfEntry(entry)) ?? []), entry]);
  const keys = [...byKey.keys()];
  const keep = await protectedKeys(env, keys);
  const done: string[] = keys.filter((key) => keep.has(key)).flatMap((key) => byKey.get(key) ?? []);
  let deleted = 0;
  let left = 0;
  for (const key of keys) {
    if (keep.has(key)) continue;
    if (deleted >= budget) {
      left += 1;
      continue;
    }
    deleted += 1;
    try {
      await env.KV.delete(`img:${key}`);
    } catch {
      left += 1 + keys.slice(keys.indexOf(key) + 1).filter((rest) => !keep.has(rest)).length;
      break;
    }
    done.push(...(byKey.get(key) ?? []));
  }
  if (done.length) {
    await env.DB.prepare(
      'UPDATE meta SET value = (SELECT json_group_array(value) FROM json_each(meta.value) WHERE value NOT IN (SELECT value FROM json_each(?1))) WHERE key = ?2',
    ).bind(JSON.stringify(done), PENDING_IMAGES_KEY).run();
  }
  return { deleted, left };
}

/**
 * One page of one kind: reads candidates after a rowid, anonymizes each one, then deletes from KV the images that no
 * record points to any more. A record is anonymized only when its images fit in the image budget of the run, after
 * the images still pending from an earlier run; the ones that do not fit wait for the next run.
 */
export async function retentionPage(
  env: Env, kind: RetentionKind, cut: RetentionCutoffs, after: number, at: string, imageBudget = RETENTION_MAX_IMAGE_DELETES,
): Promise<RetentionPage> {
  const pending = await pendingImages(env);
  const page = kind === 'client' ? await clientCandidates(env, cut, after)
    : kind === 'order' ? await orderCandidates(env, cut, after) : await quoteCandidates(env, cut, after);
  const imagesOf = new Map(page.map((candidate) => [candidate, imageKeysOf(JSON.parse(candidate.fields) as Fields)]));
  const keep = await protectedKeys(env, [...imagesOf.values()].flat(), page.map((candidate) => candidate.rowid__));
  const queued = new Set(pending.map(keyOfEntry));
  const room = Math.max(0, imageBudget - queued.size);
  const added = new Set<string>();
  const chosen: Candidate[] = [];
  let outOfBudget = false;
  for (const candidate of page) {
    const fresh = new Set((imagesOf.get(candidate) ?? []).filter((key) => !keep.has(key) && !queued.has(key) && !added.has(key)));
    if (added.size + fresh.size > room) {
      outOfBudget = true;
      break;
    }
    for (const key of fresh) added.add(key);
    chosen.push(candidate);
  }
  let anonymized = 0;
  const toDrain = new Set(pending);
  for (const candidate of chosen) {
    const images = [...new Set((imagesOf.get(candidate) ?? []).filter((key) => !keep.has(key)))];
    const entries = await anonymizeRecord(env, kind, candidate, at, cut, images);
    if (entries) {
      anonymized += 1;
      for (const entry of entries) toDrain.add(entry);
    }
  }
  const drained = await drainImages(env, [...toDrain], imageBudget);
  // Images still pending (no budget left, or KV failed) wait for the next run, which reads them first.
  const stopped = outOfBudget;
  if (drained.left > 0) outOfBudget = true;
  return {
    anonymized,
    skipped: chosen.length - anonymized,
    lastRowid: (stopped ? chosen : page).at(-1)?.rowid__ ?? after,
    full: !stopped && page.length === RETENTION_PAGE,
    deleted: drained.deleted,
    outOfBudget,
  };
}

export async function writeRetentionStatus(env: Env, status: RetentionStatus): Promise<void> {
  await env.KV.put(RETENTION_STATUS_KEY, JSON.stringify(status));
}
