// Daily retention (D-019, D-029, D-044; 10-data-model §6; ADR 5.5). It runs as steps of the backup Workflow, before
// the backup, and writes each anonymization as a server change: a new revision, a change_log entry and a new seq, so
// devices receive it on their next pull. Nothing personal leaves this module: the status holds counts only.
import { anonymizeFields } from '../../shared/src/domain/dictionary';
import { SETTING_ID } from '../../shared/src/domain/seed';
import type { EntityName, Fields } from '../../shared/src/protocol/types';
import type { Env } from './env';

export const RETENTION_STATUS_KEY = 'retencion/estado';
/** Records per Workflow step: 2 reads plus 4 statements per record stay under the 50 queries of Workers Free. */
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
  /** Images deleted from KV in this page. */
  deleted: number;
  /** The page stopped early because the image budget of the run ran out; the rest waits for the next run. */
  outOfBudget: boolean;
}

export type RetentionStatus =
  | { estado: 'ok' | 'incompleto'; en: string; clientas: number; pedidos: number; cotizaciones: number }
  | { estado: 'sin_plazos'; en: string }
  | { estado: 'error'; en: string };

interface Candidate {
  rowid__: number;
  id: string;
  revision: number;
  fields: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The dates the retention counts from (#268). Each one comes from the phone, so the server also keeps, in the
 * `received` column, the instant at which it received each of them; the period runs from the later of the two.
 */
export const RETENTION_DATE_FIELDS: Partial<Record<EntityName, readonly string[]>> = {
  client: ['createdAt'],
  quote: ['createdAt', 'sentAt', 'acceptedAt', 'closedAt'],
  order: ['createdAt', 'deliveredAt', 'cancelledAt'],
};

/**
 * The `received` value of a record after a write accepted at `nowIso`: a date that is new or changed gets that
 * instant, an unchanged one keeps the instant it already had, and a removed one loses it. A date the record already
 * held before #268 (no instant) does not get one when another field changes, so an edit never stretches a period.
 */
export function receivedInstants(entity: EntityName, before: Fields | null, after: Fields, previous: string | null | undefined, nowIso: string): string | null {
  const fields = RETENTION_DATE_FIELDS[entity];
  if (!fields) return null;
  const known = parseReceived(previous);
  const next: Record<string, string> = {};
  for (const field of fields) {
    const value = after[field];
    if (value === undefined || value === null) continue;
    if (before && before[field] === value) {
      if (known[field]) next[field] = known[field];
    } else {
      next[field] = nowIso;
    }
  }
  return Object.keys(next).length ? JSON.stringify(next) : null;
}

function parseReceived(value: string | null | undefined): Record<string, string> {
  if (!value) return {};
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter((entry): entry is [string, string] => typeof entry[1] === 'string'));
  } catch {
    return {};
  }
}

/**
 * SQL for the day a retention date counts from: the later of the phone's date and the instant the server received
 * it, as a julianday. A row without that instant (written before #268) uses the phone's date, as before.
 */
function since(row: string, field: string): string {
  const phone = `julianday(json_extract(${row}.fields, '$.${field}'))`;
  const server = `julianday(json_extract(${row}.received, '$.${field}'))`;
  return `MAX(COALESCE(${phone}, ${server}), COALESCE(${server}, ${phone}))`;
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
    `SELECT rowid AS rowid__, id, revision, fields FROM records
     WHERE entity = 'order' AND ${NOT_ANONYMIZED} AND rowid > ?2
       AND ((json_extract(fields, '$.state') = 'entregado' AND ${since('records', 'deliveredAt')} < julianday(?1))
         OR (json_extract(fields, '$.state') = 'cancelado' AND ${since('records', 'cancelledAt')} < julianday(?1)))
     ORDER BY rowid LIMIT ?3`,
  ).bind(cut.recipient, after, RETENTION_PAGE).all<Candidate>();
  return results;
}

async function quoteCandidates(env: Env, cut: RetentionCutoffs, after: number): Promise<Candidate[]> {
  const { results } = await env.DB.prepare(
    `SELECT rowid AS rowid__, id, revision, fields FROM records AS quote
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
 * Clients created before the period whose merge group has no open order and no order or quote created, sent or
 * delivered within it. The group is the main client and every client merged into it, so a merged-away duplicate is
 * cleared under the same rule. Counting recent quotes is more conservative than «sin compras». The group check runs in
 * SQL, so a page holds only clients to clear: active ones never fill the pages and hide inactive ones behind them.
 */
async function clientCandidates(env: Env, cut: RetentionCutoffs, after: number): Promise<Candidate[]> {
  const { results } = await env.DB.prepare(
    `WITH RECURSIVE
       hop(start, node, depth) AS (
         SELECT alias_id, target_id, 1 FROM client_alias
         UNION ALL
         SELECT hop.start, link.target_id, hop.depth + 1 FROM hop JOIN client_alias AS link ON link.alias_id = hop.node WHERE hop.depth < 32
       ),
       group_root(member, root) AS (SELECT start, node FROM hop WHERE node NOT IN (SELECT alias_id FROM client_alias)),
       busy(root) AS (
         SELECT COALESCE(group_root.root, json_extract(work.fields, '$.clientId')) FROM records AS work
         LEFT JOIN group_root ON group_root.member = json_extract(work.fields, '$.clientId')
         WHERE work.entity IN ('order', 'quote') AND work.deleted_at IS NULL AND json_extract(work.fields, '$.clientId') IS NOT NULL
           AND ((work.entity = 'order' AND json_extract(work.fields, '$.state') NOT IN ('entregado', 'cancelado'))
             OR ${since('work', 'createdAt')} >= julianday(?1)
             OR ${since('work', 'sentAt')} >= julianday(?1)
             OR ${since('work', 'deliveredAt')} >= julianday(?1))
       )
     SELECT client.rowid AS rowid__, client.id, client.revision, client.fields FROM records AS client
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

/** Keys used as a catalog photo or as the shared photo of a quote: never purged, even if a reference lists them. */
async function protectedKeys(env: Env, keys: string[]): Promise<Set<string>> {
  if (keys.length === 0) return new Set();
  const { results } = await env.DB.prepare(
    `SELECT json_extract(fields, '$.photoKey') AS photo, json_extract(fields, '$.sharePhotoKey') AS shared FROM records
     WHERE deleted_at IS NULL
       AND (json_extract(fields, '$.photoKey') IN (SELECT value FROM json_each(?1))
         OR json_extract(fields, '$.sharePhotoKey') IN (SELECT value FROM json_each(?1)))`,
  ).bind(JSON.stringify(keys)).all<{ photo: string | null; shared: string | null }>();
  return new Set(results.flatMap(({ photo, shared }) => [photo, shared].filter((key): key is string => typeof key === 'string')));
}

/** One record in its own batch: the guard aborts it when the record changed after it was read. */
async function anonymizeRecord(env: Env, entity: RetentionKind, candidate: Candidate, at: string): Promise<boolean> {
  const fields = anonymizeFields(entity, JSON.parse(candidate.fields) as Fields, at);
  try {
    await env.DB.batch([
      env.DB.prepare(
        'UPDATE records SET fields = ?, revision = revision + 1, last_op_id = NULL, updated_by = ? WHERE entity = ? AND id = ? AND revision = ? AND deleted_at IS NULL',
      ).bind(JSON.stringify(fields), RETENTION_ACTOR, entity, candidate.id, candidate.revision),
      env.DB.prepare('INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE changes() = 0'),
      env.DB.prepare('INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES (?, ?, ?, ?, ?)').bind(entity, candidate.id, 'update', RETENTION_ACTOR, at),
      // Must directly follow the change_log insert so that last_insert_rowid() is that row's seq.
      env.DB.prepare('UPDATE records SET seq = last_insert_rowid() WHERE entity = ? AND id = ?').bind(entity, candidate.id),
    ]);
    return true;
  } catch (error) {
    // Changed meanwhile, by a device or a restore: the guard aborted the batch and the next run reads it again. Any
    // other failure (a D1 limit, a transient error) stops the run, so the status says «error» instead of «ok».
    if (String(error).includes('abort_guard')) return false;
    throw error;
  }
}

/**
 * One page of one kind: reads candidates after a rowid, purges their images, then anonymizes each one. A record is
 * anonymized only when all its images fit in the image budget of the run; the ones that do not wait for the next run.
 */
export async function retentionPage(
  env: Env, kind: RetentionKind, cut: RetentionCutoffs, after: number, at: string, imageBudget = RETENTION_MAX_IMAGE_DELETES,
): Promise<RetentionPage> {
  const page = kind === 'client' ? await clientCandidates(env, cut, after)
    : kind === 'order' ? await orderCandidates(env, cut, after) : await quoteCandidates(env, cut, after);
  const imagesOf = new Map(page.map((candidate) => [candidate, imageKeysOf(JSON.parse(candidate.fields) as Fields)]));
  const keep = await protectedKeys(env, [...imagesOf.values()].flat());
  const purge = new Set<string>();
  const chosen: Candidate[] = [];
  let outOfBudget = false;
  for (const candidate of page) {
    const fresh = (imagesOf.get(candidate) ?? []).filter((key) => !keep.has(key) && !purge.has(key));
    if (purge.size + new Set(fresh).size > imageBudget) {
      outOfBudget = true;
      break;
    }
    for (const key of fresh) purge.add(key);
    chosen.push(candidate);
  }
  // Images first: if the record batch fails afterwards, the record points to a missing image, the safe side.
  for (const key of purge) await env.KV.delete(`img:${key}`);
  let anonymized = 0;
  for (const candidate of chosen) if (await anonymizeRecord(env, kind, candidate, at)) anonymized += 1;
  return {
    anonymized,
    skipped: chosen.length - anonymized,
    lastRowid: (outOfBudget ? chosen : page).at(-1)?.rowid__ ?? after,
    full: !outOfBudget && page.length === RETENTION_PAGE,
    deleted: purge.size,
    outOfBudget,
  };
}

export async function writeRetentionStatus(env: Env, status: RetentionStatus): Promise<void> {
  await env.KV.put(RETENTION_STATUS_KEY, JSON.stringify(status));
}
