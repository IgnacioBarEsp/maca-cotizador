// Public order tracking of web v1.17 (#560, #561; change connect-workshop-order-tracking-web-v117). Two routes without a
// device: POST /api/v1/public/track answers the tracking of one order, and POST /api/v1/public/track/photo its chosen
// photo. Both take `{ folio, code }` in the body (the code travels in the link's fragment, never in a URL the server
// logs) and answer the same 404 for everything that does not open. The rules are in shared/src/domain/tracking117.ts;
// this module only reads D1 and KV for them. index.ts, env.ts, sync.ts and migration 0009 are wired in hot-patch.md.

import type { AccountRights } from '../../shared/src/domain/accounts';
import { SETTING_ID } from '../../shared/src/domain/seed';
import {
  buildPublicTrack117,
  checkTrackWrite117,
  encodeTrack117,
  normalizeFolio117,
  normalizeTrackCode117,
  readTrack117,
  shiftNames117,
  trackImageKeys117,
  trackOpen117,
  trackPhotoKey117,
  trackPhotoSources117,
  type RandomFill,
  type TrackOrder117,
  type TrackWrite117,
} from '../../shared/src/domain/tracking117';
import type { Fields } from '../../shared/src/protocol/types';
import type { Env } from './env';
import { readJson } from './http';
import { IMAGE_KEY } from './images';
import { ipKey } from './rate-limit';

export const TRACK_PATH = '/api/v1/public/track';
export const TRACK_PHOTO_PATH = '/api/v1/public/track/photo';
/** Requests per minute and address (TRACK_RATE_LIMITER, hot-patch.md P5). */
export const TRACK_LIMIT_PER_MINUTE = 10;
/** Failed attempts per folio and hour, counted in `track_failures` (migration 0009). */
export const TRACK_FAILURES_PER_HOUR = 20;
/** The body is `{ folio, code }`: a few dozen bytes. */
const TRACK_BODY_MAX_BYTES = 1024;

/** Migration 0009 (hot-patch.md P3). The tests create the table from this text until the migration is in main. */
export const TRACK_FAILURES_SQL = `CREATE TABLE IF NOT EXISTS track_failures (
  folio TEXT NOT NULL,
  hour TEXT NOT NULL,
  failures INTEGER NOT NULL,
  PRIMARY KEY (folio, hour)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS track_failures_hour ON track_failures (hour);
CREATE INDEX IF NOT EXISTS records_order_folio ON records (json_extract(fields, '$.folio')) WHERE entity = 'order';`;

/** What these routes read of the Worker's environment; env.ts gains the last two in hot-patch.md P5. */
export type TrackEnv = Pick<Env, 'DB' | 'KV' | 'DIAGNOSTICS'> & {
  /** "1" turns the public routes on; anything else answers 404 (the rollback switch). */
  PUBLIC_TRACK?: string;
  TRACK_RATE_LIMITER?: RateLimit;
};

export function isPublicTrackPath(pathname: string): boolean {
  return pathname === TRACK_PATH || pathname === TRACK_PHOTO_PATH;
}

const PRIVATE_HEADERS = {
  'cache-control': 'no-store',
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
  'x-robots-tag': 'noindex, nofollow',
} as const;

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...PRIVATE_HEADERS } });
}

/** The one answer for every request that does not open: unknown folio, wrong code, off, expired, removed or broken. */
export const notFound = (): Response => json(404, { error: 'not_found' });
const tooMany = (): Response => json(429, { error: 'rate_limited', message: 'Demasiados intentos; espera un momento.' });
/** Seconds the page waits before asking again when D1 cannot answer. */
export const TRACK_RETRY_AFTER_SECONDS = 60;
/** D1 failed or migration 0009 is missing: not a limit, so not 429. Says nothing about the folio. */
const unavailable = (): Response => {
  const response = json(503, { error: 'unavailable', message: 'Intenta más tarde.' });
  response.headers.set('retry-after', String(TRACK_RETRY_AFTER_SECONDS));
  return response;
};

const parseObject = (text: unknown): Record<string, unknown> | null => {
  if (typeof text !== 'string') return null;
  try {
    const parsed: unknown = JSON.parse(text);
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
};

// ---------------------------------------------------------------------------------------------------------------
// Reading D1
// ---------------------------------------------------------------------------------------------------------------

const ENDED_FIELD = { entregado: 'deliveredAt', cancelado: 'cancelledAt' } as const;

/**
 * When a delivered or cancelled order ended, as the daily retention counts it: the later of the phone's date and the
 * instant the server received that date (`records.received`, #268). Without a readable instant it is null, and the
 * tracking stays closed: stricter than the retention, which falls back to the last write.
 */
export function endedAt(fields: Fields, received: unknown): string | null {
  const field = ENDED_FIELD[fields.state as keyof typeof ENDED_FIELD];
  if (field === undefined) return null;
  const value = fields[field];
  const phone = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) ? Date.parse(value) : Number.NaN;
  const entry = parseObject(received)?.[field];
  const server = typeof entry === 'object' && entry !== null && (entry as { v?: unknown }).v === value
    ? Date.parse(String((entry as { at?: unknown }).at)) : Number.NaN;
  const later = Math.max(Number.isFinite(phone) ? phone : -Infinity, Number.isFinite(server) ? server : -Infinity);
  return Number.isFinite(later) ? new Date(later).toISOString() : null;
}

/** Every order with this folio, deleted ones included (they answer 404 too). Usually one. */
export async function readTrackOrders(db: D1Database, folio: string): Promise<(TrackOrder117 & { id: string })[]> {
  const { results } = await db.prepare(
    "SELECT id, fields, received, deleted_at FROM records WHERE entity = 'order' AND json_extract(fields, '$.folio') = ? LIMIT 8",
  ).bind(folio).all<{ id: string; fields: string; received: unknown; deleted_at: string | null }>();
  return results.flatMap((row) => {
    const fields = parseObject(row.fields);
    return fields ? [{ id: row.id, fields: fields as Fields, deleted: row.deleted_at !== null, endedAt: endedAt(fields as Fields, row.received) }] : [];
  });
}

async function readSetting(db: D1Database): Promise<Fields | null> {
  const row = await db.prepare("SELECT fields FROM records WHERE entity = 'setting' AND id = ? AND deleted_at IS NULL").bind(SETTING_ID).first<{ fields: string }>();
  return (parseObject(row?.fields) as Fields | null) ?? null;
}

/** `retentionRecipientDays` of Reglas y precios (#549), or null when it is missing or out of range. */
export function recipientDays(setting: Fields | null): number | null {
  const days = setting?.retentionRecipientDays;
  return Number.isInteger(days) && (days as number) >= 1 && (days as number) <= 3650 ? (days as number) : null;
}

/**
 * The keys among `keys` that any quote or order lists in `imageKeys`, deleted or not: reference photos, never public.
 * One statement; none when `keys` is empty.
 */
export async function readReferenceKeys(db: D1Database, keys: readonly string[]): Promise<Set<string>> {
  if (keys.length === 0) return new Set();
  // Still scans quotes/orders (JSON arrays are not indexable by SQLite), but pre-filters rows without imageKeys.
  const { results } = await db.prepare(
    `SELECT DISTINCT item.value AS key FROM records,
       json_each(CASE WHEN json_valid(json_extract(records.fields, '$.imageKeys')) THEN json_extract(records.fields, '$.imageKeys') ELSE '[]' END) AS item
     WHERE records.entity IN ('quote', 'order') AND instr(records.fields, 'imageKeys') > 0
       AND item.value IN (SELECT value FROM json_each(?1))`,
  ).bind(JSON.stringify(keys)).all<{ key: unknown }>();
  return new Set(results.map(({ key }) => key).filter((key): key is string => typeof key === 'string'));
}

/**
 * The photos an order's tracking may show: its quote's `sharePhotoKey` when the quote shares an image (what the
 * receipt already uses), and the photo of the order's bouquet. Once #565 is in main, the bouquet photo counts only
 * when Mi página publishes it (hot-patch.md P4.3).
 */
export async function readAllowedPhotos(db: D1Database, order: Fields): Promise<Set<string>> {
  const [quoteRow, modelRow] = await Promise.all([
    typeof order.quoteId === 'string'
      ? db.prepare("SELECT fields FROM records WHERE entity = 'quote' AND id = ? AND deleted_at IS NULL").bind(order.quoteId).first<{ fields: string }>()
      : Promise.resolve(null),
    typeof order.modelId === 'string'
      ? db.prepare("SELECT fields FROM records WHERE entity = 'model' AND id = ? AND deleted_at IS NULL").bind(order.modelId).first<{ fields: string }>()
      : Promise.resolve(null),
  ]);
  return trackPhotoSources117(parseObject(quoteRow?.fields) as Fields | null, parseObject(modelRow?.fields) as Fields | null);
}

/**
 * The Worker's side of an order write that touches tracking, for sync.ts (hot-patch.md P4): reads the reference and
 * allowed photos, then applies `checkTrackWrite117`. `extra` goes into the same stored write, so the code and its
 * instant land with the revision that turned tracking on; two sessions that turn it on at once meet the usual
 * `stale_revision` and only one code is ever stored.
 */
export async function prepareTrackWrite(
  db: D1Database,
  input: { before: Fields | null; patch: Fields; rights: AccountRights; now: string; fill?: RandomFill },
): Promise<TrackWrite117> {
  const touches = input.patch.track117 !== undefined || input.patch.trackCode117 !== undefined || input.patch.trackSince117 !== undefined;
  if (!touches) return { ok: true, extra: {} };
  const merged: Fields = { ...(input.before ?? {}), ...input.patch };
  const chosen = typeof input.patch.track117 === 'string' ? parseObject(input.patch.track117)?.photoKey : undefined;
  const candidates = typeof chosen === 'string' ? [chosen] : [];
  const [referenceKeys, allowedPhotos] = await Promise.all([readReferenceKeys(db, candidates), readAllowedPhotos(db, merged)]);
  // The order's own reference photos count even before they reach D1 (a create that lists them).
  for (const key of trackImageKeys117(merged)) referenceKeys.add(key);
  const first = checkTrackWrite117({ ...input, referenceKeys, allowedPhotos });
  if (first.ok) return first;
  // A new order with a photo that cannot be published is still created, without the tracking photo (#560 review M3).
  if (input.before !== null || (first.refusal !== 'foto_no_permitida' && first.refusal !== 'foto_referencia')) return first;
  const track = typeof input.patch.track117 === 'string' ? readTrack117(input.patch.track117) : null;
  if (!track || track.photoKey === undefined) return first;
  const clean = encodeTrack117({ on: track.on });
  const retried = checkTrackWrite117({ ...input, patch: { ...input.patch, track117: clean }, referenceKeys, allowedPhotos });
  return retried.ok ? { ok: true, extra: { ...retried.extra, track117: clean } } : retried;
}

// ---------------------------------------------------------------------------------------------------------------
// Limits
// ---------------------------------------------------------------------------------------------------------------

/** One token per request and address. Fails closed like index.ts, except with DIAGNOSTICS=1. */
async function limitAddress(env: TrackEnv, request: Request): Promise<boolean> {
  let success = env.DIAGNOSTICS === '1';
  try {
    if (env.TRACK_RATE_LIMITER) ({ success } = await env.TRACK_RATE_LIMITER.limit({ key: `track:${ipKey(request.headers.get('cf-connecting-ip'))}` }));
  } catch {
    // A failing limiter answers 429.
  }
  return success;
}

export const hourOf = (now: string): string => now.slice(0, 13);

/** Failed attempts on this folio in the current hour. */
export async function folioFailures(db: D1Database, folio: string, now: string): Promise<number> {
  const row = await db.prepare('SELECT failures FROM track_failures WHERE folio = ? AND hour = ?').bind(folio, hourOf(now)).first<{ failures: number }>();
  return row?.failures ?? 0;
}

/** Counts one failed attempt and drops the hours that no longer count. */
export async function recordFolioFailure(db: D1Database, folio: string, now: string): Promise<void> {
  const hour = hourOf(now);
  await db.batch([
    db.prepare(`INSERT INTO track_failures (folio, hour, failures) VALUES (?1, ?2, 1)
      ON CONFLICT (folio, hour) DO UPDATE SET failures = failures + 1`).bind(folio, hour),
    db.prepare('DELETE FROM track_failures WHERE hour < ?').bind(hour),
  ]);
}

// ---------------------------------------------------------------------------------------------------------------
// The routes
// ---------------------------------------------------------------------------------------------------------------

type Opened = { kind: 'open'; order: TrackOrder117 & { id: string }; setting: Fields | null } | { kind: 'closed' } | { kind: 'limited' };

async function openFromBody(request: Request, env: TrackEnv, now: string): Promise<Opened> {
  let body: Record<string, unknown>;
  try {
    body = await readJson<Record<string, unknown>>(request, TRACK_BODY_MAX_BYTES);
  } catch {
    return { kind: 'closed' };
  }
  const folio = normalizeFolio117(body.folio);
  // A text that is not a folio never reaches D1 and counts against no folio; the address limit still applies.
  if (folio === null) return { kind: 'closed' };
  // «Abrir consulta de folio» and «Consultar otro folio» carry no code: they never spend attempts (#560 review).
  const given = body.code;
  if (given === undefined || given === null || (typeof given === 'string' && given.trim() === '')) return { kind: 'closed' };

  const code = normalizeTrackCode117(given);
  if (code !== null) {
    const [orders, setting, failures] = await Promise.all([
      readTrackOrders(env.DB, folio),
      readSetting(env.DB),
      folioFailures(env.DB, folio, now),
    ]);
    const days = recipientDays(setting);
    let codeMatched = false;
    for (const order of orders) {
      const opened = trackOpen117(order, code, days, now);
      if (opened.open) return { kind: 'open', order, setting };
      if (opened.why !== 'codigo') codeMatched = true;
    }
    // A correct code for a closed order is not a wrong attempt; only a wrong code spends the folio's attempts.
    if (codeMatched) return { kind: 'closed' };
    // The code is compared first (constant time); the folio limit only stops wrong attempts.
    if (failures >= TRACK_FAILURES_PER_HOUR) return { kind: 'limited' };
  } else if ((await folioFailures(env.DB, folio, now)) >= TRACK_FAILURES_PER_HOUR) {
    return { kind: 'limited' };
  }
  await recordFolioFailure(env.DB, folio, now);
  return { kind: 'closed' };
}

/**
 * Answers the two public routes, or returns null for any other path. Read-only on records: the only write is the
 * failure counter. The response is built field by field (buildPublicTrack117); the record itself never leaves.
 */
export async function publicTrack(request: Request, env: TrackEnv, url: URL, now = new Date().toISOString()): Promise<Response | null> {
  if (!isPublicTrackPath(url.pathname)) return null;
  if (env.PUBLIC_TRACK !== '1' || request.method !== 'POST') return notFound();
  if (!(await limitAddress(env, request))) return tooMany();

  let opened: Opened;
  try {
    opened = await openFromBody(request, env, now);
  } catch {
    // D1 failed, or migration 0009 is missing: 503 with Retry-After. 429 stays for the real limits only.
    return unavailable();
  }
  if (opened.kind === 'limited') return tooMany();
  if (opened.kind === 'closed') return notFound();

  const { order, setting } = opened;
  const chosen = trackPhotoKey117(order.fields);
  let references: Set<string>;
  let allowedPhotos: Set<string>;
  try {
    // Re-check the allowed sources on every public read: shareImage off or a deleted model removes the photo.
    [references, allowedPhotos] = await Promise.all([
      readReferenceKeys(env.DB, chosen ? [chosen] : []),
      readAllowedPhotos(env.DB, order.fields),
    ]);
  } catch {
    return unavailable();
  }

  if (url.pathname === TRACK_PATH) {
    try {
      return json(200, buildPublicTrack117(order.fields, shiftNames117(setting), references, allowedPhotos));
    } catch {
      return notFound();
    }
  }

  const key = trackPhotoKey117(order.fields, references, allowedPhotos);
  if (key === null || !IMAGE_KEY.test(key)) return notFound();
  let found: KVNamespaceGetWithMetadataResult<ArrayBuffer, { type?: string }>;
  try {
    found = await env.KV.getWithMetadata<{ type?: string }>(`img:${key}`, 'arrayBuffer');
  } catch {
    return unavailable();
  }
  if (found.value === null) return notFound();
  const type = found.metadata?.type;
  return new Response(found.value, {
    status: 200,
    headers: { 'content-type': type === 'image/png' || type === 'image/webp' ? type : 'image/jpeg', ...PRIVATE_HEADERS },
  });
}
