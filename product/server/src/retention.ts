// Daily retention (D-019, D-029, D-044; 10-data-model §6; ADR 5.5). It runs as steps of the backup Workflow, before
// the backup, and writes each anonymization as a server change: a new revision, a change_log entry and a new seq, so
// devices receive it on their next pull. Nothing personal leaves this module: the status holds counts only.
import { anonymizeFields } from '../../shared/src/domain/dictionary';
import { SETTING_ID } from '../../shared/src/domain/seed';
import type { Fields } from '../../shared/src/protocol/types';
import type { Env } from './env';

export const RETENTION_STATUS_KEY = 'retencion/estado';
/** Records per Workflow step: 2 reads plus 4 statements per record stay under the 50 queries of Workers Free. */
export const RETENTION_PAGE = 8;
/** Pages per kind and day; whatever is left waits for the next run. */
export const RETENTION_MAX_PAGES = 40;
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
}

export type RetentionStatus =
  | { estado: 'ok'; en: string; clientas: number; pedidos: number; cotizaciones: number }
  | { estado: 'sin_plazos'; en: string }
  | { estado: 'error'; en: string };

interface Candidate {
  rowid__: number;
  id: string;
  revision: number;
  fields: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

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
       AND ((json_extract(fields, '$.state') = 'entregado' AND julianday(json_extract(fields, '$.deliveredAt')) < julianday(?1))
         OR (json_extract(fields, '$.state') = 'cancelado' AND julianday(json_extract(fields, '$.cancelledAt')) < julianday(?1)))
     ORDER BY rowid LIMIT ?3`,
  ).bind(cut.recipient, after, RETENTION_PAGE).all<Candidate>();
  return results;
}

async function quoteCandidates(env: Env, cut: RetentionCutoffs, after: number): Promise<Candidate[]> {
  const { results } = await env.DB.prepare(
    `SELECT rowid AS rowid__, id, revision, fields FROM records AS quote
     WHERE entity = 'quote' AND ${NOT_ANONYMIZED} AND rowid > ?3
       AND json_array_length(json_extract(fields, '$.imageKeys')) > 0
       AND ((json_extract(fields, '$.status') IN ('rechazada', 'cancelada') AND julianday(json_extract(fields, '$.closedAt')) < julianday(?1))
         OR (json_extract(fields, '$.status') = 'enviada' AND julianday(json_extract(fields, '$.sentAt')) < julianday(?2))
         OR (json_extract(fields, '$.status') = 'borrador' AND julianday(json_extract(fields, '$.createdAt')) < julianday(?2))
         OR (json_extract(fields, '$.status') = 'aceptada' AND EXISTS (
           SELECT 1 FROM records AS ord WHERE ord.entity = 'order' AND json_extract(ord.fields, '$.quoteId') = quote.id
             AND json_extract(ord.fields, '$.anonymizedAt') IS NOT NULL)))
     ORDER BY rowid LIMIT ?4`,
  ).bind(cut.recipient, cut.openQuote, after, RETENTION_PAGE).all<Candidate>();
  return results;
}

/**
 * Clients created before the period whose merge group has no open order and no order or quote created, sent or
 * delivered within it. The group is the main client and every client merged into it, so a merged-away duplicate is
 * cleared under the same rule. Counting recent quotes is more conservative than «sin compras».
 */
async function clientCandidates(env: Env, cut: RetentionCutoffs, after: number): Promise<{ page: Candidate[]; idle: Candidate[] }> {
  const { results: page } = await env.DB.prepare(
    `SELECT rowid AS rowid__, id, revision, fields FROM records
     WHERE entity = 'client' AND ${NOT_ANONYMIZED} AND rowid > ?2
       AND julianday(json_extract(fields, '$.createdAt')) < julianday(?1)
     ORDER BY rowid LIMIT ?3`,
  ).bind(cut.client, after, RETENTION_PAGE).all<Candidate>();
  if (page.length === 0) return { page, idle: [] };
  const { results: aliases } = await env.DB.prepare('SELECT alias_id, target_id FROM client_alias').all<{ alias_id: string; target_id: string }>();
  const target = new Map(aliases.map(({ alias_id, target_id }) => [alias_id, target_id]));
  const rootOf = (id: string): string => {
    const seen = new Set<string>();
    let current = id;
    while (target.has(current) && !seen.has(current)) {
      seen.add(current);
      current = target.get(current) as string;
    }
    return current;
  };
  const roots = new Set(page.map(({ id }) => rootOf(id)));
  const members = new Map<string, string>();
  for (const id of new Set([...roots, ...target.keys()])) {
    const root = rootOf(id);
    if (roots.has(root)) members.set(id, root);
  }
  const { results: active } = await env.DB.prepare(
    `SELECT DISTINCT json_extract(fields, '$.clientId') AS client FROM records
     WHERE entity IN ('order', 'quote') AND deleted_at IS NULL
       AND json_extract(fields, '$.clientId') IN (SELECT value FROM json_each(?1))
       AND ((entity = 'order' AND json_extract(fields, '$.state') NOT IN ('entregado', 'cancelado'))
         OR julianday(json_extract(fields, '$.createdAt')) >= julianday(?2)
         OR julianday(json_extract(fields, '$.sentAt')) >= julianday(?2)
         OR julianday(json_extract(fields, '$.deliveredAt')) >= julianday(?2))`,
  ).bind(JSON.stringify([...members.keys()]), cut.client).all<{ client: string }>();
  const busy = new Set(active.map(({ client }) => members.get(client)));
  return { page, idle: page.filter(({ id }) => !busy.has(rootOf(id))) };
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
  } catch {
    // Changed meanwhile, by a device or a restore: the next run reads it again.
    return false;
  }
}

/** One page of one kind: reads candidates after a rowid, purges their images, then anonymizes each one. */
export async function retentionPage(env: Env, kind: RetentionKind, cut: RetentionCutoffs, after: number, at: string): Promise<RetentionPage> {
  let page: Candidate[];
  let chosen: Candidate[];
  if (kind === 'client') {
    ({ page, idle: chosen } = await clientCandidates(env, cut, after));
  } else {
    page = kind === 'order' ? await orderCandidates(env, cut, after) : await quoteCandidates(env, cut, after);
    chosen = page;
  }
  const images = chosen.flatMap((candidate) => imageKeysOf(JSON.parse(candidate.fields) as Fields));
  const keep = await protectedKeys(env, images);
  // Images first: if the record batch fails afterwards, the record points to a missing image, the safe side.
  for (const key of new Set(images)) if (!keep.has(key)) await env.KV.delete(`img:${key}`);
  let anonymized = 0;
  for (const candidate of chosen) if (await anonymizeRecord(env, kind, candidate, at)) anonymized += 1;
  return {
    anonymized,
    skipped: page.length - anonymized,
    lastRowid: page.at(-1)?.rowid__ ?? after,
    full: page.length === RETENTION_PAGE,
  };
}

export async function writeRetentionStatus(env: Env, status: RetentionStatus): Promise<void> {
  await env.KV.put(RETENTION_STATUS_KEY, JSON.stringify(status));
}
