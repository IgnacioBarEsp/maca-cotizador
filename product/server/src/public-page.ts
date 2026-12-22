// Read-only public data of Mi página (#565, design «Vía de publicación»). The only routes without a device besides
// /health: GET /api/v1/public/page and GET /api/v1/public/page/img/<key>. Both answer 404 unless PUBLIC_PAGE_WORKSHOP
// names the published workshop. The answer is built field by field (buildPublicPage117) and kept in KV under the
// records revision (caches.default does nothing on workers.dev), and its images are served only when their key is in
// that answer.

import { SETTING_ID } from '../../shared/src/domain/seed';
import {
  buildPublicPage117,
  candidatePageImageKeys117,
  publicPageImageKeys117,
  type PageRecord117,
  type PublicPage117,
} from '../../shared/src/domain/public-page117';
import type { CostReview117 } from '../../shared/src/domain/page-prices117';
import type { Fields } from '../../shared/src/protocol/types';
import type { Env } from './env';
import { HttpError } from './http';
import { IMAGE_KEY } from './images';
import { ipKey } from './rate-limit';

export const PUBLIC_PAGE_PATH = '/api/v1/public/page';
const PUBLIC_IMAGE_PATH = /^\/api\/v1\/public\/page\/img\/([^/]+)$/;
const WORKSHOP_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;
export const PUBLIC_PAGE_MAX_AGE = 300;
export const PUBLIC_IMAGE_MAX_AGE = 3600;
/** Requests per minute and address for the page JSON (PUBLIC_RATE_LIMITER, hot-patch.md, parche 4). */
export const PUBLIC_PAGE_LIMIT_PER_MINUTE = 60;
/**
 * Requests per minute and address for its images (PUBLIC_IMAGE_RATE_LIMITER): one visit loads many photos, and the
 * browser keeps each one an hour, so images have their own, wider limit and never use up the page's.
 */
export const PUBLIC_IMAGE_LIMIT_PER_MINUTE = 240;
/**
 * Seconds a built answer stays in KV. Its key carries the records revision (MAX(seq)), so a saved change is read at
 * once; the TTL only bounds what depends on the clock (a cost review that expires) or on a purge. 300 s is the JSON's
 * own max-age. Writes: one per revision that is viewed, at most one every 300 s per revision («una escritura por
 * revisión vista, como máximo una cada 300 s por revisión»); a revision nobody views costs none.
 */
export const PUBLIC_PAGE_KV_TTL = 300;
const PUBLIC_PAGE_KV_PREFIX = 'public-page:v1:';
/** Retries when a save or a D1 restore commits between the snapshot's reads; never caches a mixed history. */
const SNAPSHOT_ATTEMPTS = 4;

/**
 * Headers of the landing's Pages function (landing/functions/datos/[[ruta]].js). From Pages to workers.dev every
 * request carries Cloudflare's address in cf-connecting-ip, so the function forwards the visitor's address in
 * PROXY_CLIENT_IP_HEADER, signed with the shared PUBLIC_PAGE_PROXY_SECRET. Without that secret, or with a wrong one, the
 * header is ignored and cf-connecting-ip counts, as before.
 */
export const PROXY_SECRET_HEADER = 'x-maca-pagina-secreto';
export const PROXY_CLIENT_IP_HEADER = 'x-maca-ip-cliente';
/** A shorter secret is treated as unset: the forwarded address would be too easy to forge. */
export const PROXY_SECRET_MIN_LENGTH = 32;
const IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const IPV6 = /^[0-9a-f:.]{2,45}$/i;

/** True for the two public paths: the caller answers them before any authentication. */
export function isPublicPagePath(pathname: string): boolean {
  return pathname === PUBLIC_PAGE_PATH || PUBLIC_IMAGE_PATH.test(pathname);
}

/**
 * Workshop published by this Worker, or null when the route is off. With the isolated entry (E-443) it must also be
 * the workshop this Worker serves, so a copied variable cannot expose another deployment's name.
 */
export function publishedWorkshop(env: Env): string | null {
  const id = env.PUBLIC_PAGE_WORKSHOP;
  if (typeof id !== 'string' || !WORKSHOP_PATTERN.test(id)) return null;
  if (env.isolatedWorkshop !== undefined && env.isolatedWorkshop.id !== id) return null;
  return id;
}

function notFound(): never {
  throw new HttpError('not_found');
}

/** Same length and bytes, compared without stopping at the first difference. */
function sameSecret(given: string, secret: string): boolean {
  const a = new TextEncoder().encode(given);
  const b = new TextEncoder().encode(secret);
  let diff = a.length ^ b.length;
  for (let i = 0; i < b.length; i += 1) diff |= (a[i] ?? 0) ^ b[i]!;
  return diff === 0;
}

/**
 * Client address for the rate limits. Only on the two public paths, and only with the shared secret, the address the
 * landing's Pages function forwards replaces cf-connecting-ip; any other path, a missing or short secret, a wrong
 * secret or a malformed address keeps cf-connecting-ip.
 */
export function clientAddress(request: Request, env: Pick<Env, 'PUBLIC_PAGE_PROXY_SECRET'>, pathname: string): string | null {
  const direct = request.headers.get('cf-connecting-ip');
  if (!isPublicPagePath(pathname)) return direct;
  const secret = env.PUBLIC_PAGE_PROXY_SECRET;
  if (typeof secret !== 'string' || secret.length < PROXY_SECRET_MIN_LENGTH) return direct;
  const given = request.headers.get(PROXY_SECRET_HEADER);
  if (given === null || !sameSecret(given, secret)) return direct;
  const forwarded = (request.headers.get(PROXY_CLIENT_IP_HEADER) ?? '').trim();
  const valid = IPV4.test(forwarded) || (forwarded.includes(':') && IPV6.test(forwarded));
  return valid ? forwarded : direct;
}

/**
 * One token per request: the page JSON from PUBLIC_RATE_LIMITER, an image from PUBLIC_IMAGE_RATE_LIMITER, each with
 * its own key. Fails closed like the main limiter, except with DIAGNOSTICS=1.
 */
async function limitPublic(env: Env, address: string | null, image: boolean): Promise<void> {
  let success = env.DIAGNOSTICS === '1';
  const limiter = image ? env.PUBLIC_IMAGE_RATE_LIMITER : env.PUBLIC_RATE_LIMITER;
  const key = ipKey(address);
  try {
    if (limiter) ({ success } = await limiter.limit({ key: `${image ? 'public-img' : 'public'}:${key}` }));
  } catch {
    // A failing limiter answers 429 below, as in index.ts.
  }
  if (!success) throw new HttpError('rate_limited', { message: 'Demasiadas solicitudes; se reintenta en un minuto.' });
}

const parseFields = (text: unknown): Record<string, unknown> => {
  if (typeof text !== 'string') return {};
  try {
    const parsed: unknown = JSON.parse(text);
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};

/**
 * The keys among `keys` that any quote or order lists in imageKeys, deleted or not: reference photos, never public.
 * One D1 statement; none when `keys` is empty. sync.ts uses it to refuse such a key in Mi página (hot-patch.md, parche 2).
 */
export async function referencePhotoKeys(env: Pick<Env, 'DB'>, keys: readonly string[]): Promise<Set<string>> {
  if (keys.length === 0) return new Set();
  const { results } = await env.DB.prepare(
    `SELECT DISTINCT item.value AS key FROM records,
       json_each(CASE WHEN json_valid(json_extract(records.fields, '$.imageKeys')) THEN json_extract(records.fields, '$.imageKeys') ELSE '[]' END) AS item
     WHERE records.entity IN ('quote', 'order') AND item.value IN (SELECT value FROM json_each(?1))`,
  ).bind(JSON.stringify(keys)).all<{ key: unknown }>();
  return new Set(results.map(({ key }) => key).filter((key): key is string => typeof key === 'string'));
}

/** Reads only what the builder needs: live bouquets, the setting, the review instant of each material. */
async function readPage(env: Env, now: string): Promise<PublicPage117> {
  const models = await env.DB.prepare(
    "SELECT id, fields FROM records WHERE entity = 'model' AND deleted_at IS NULL ORDER BY created_seq, id",
  ).all<{ id: string; fields: string }>();
  // Canonical setting and its v1.18 page sidecar come from one statement so a concurrent save can never mix revisions.
  const settingRow = await env.DB.prepare(
    `SELECT s.fields AS setting_fields, m.fields AS meta_fields
       FROM records s
       LEFT JOIN records m
         ON m.entity = 'pageMeta118' AND m.id = 'global' AND m.deleted_at IS NULL
      WHERE s.entity = 'setting' AND s.id = ? AND s.deleted_at IS NULL`,
  ).bind(SETTING_ID).first<{ setting_fields: string; meta_fields: string | null }>();
  const materialRows = await env.DB.prepare(
    "SELECT id, fields FROM records WHERE entity = 'material' AND deleted_at IS NULL",
  ).all<{ id: string; fields: string }>();

  const records: PageRecord117[] = models.results.map((row) => ({ id: row.id, fields: parseFields(row.fields) }));
  const materials = new Map<string, CostReview117>(
    materialRows.results.map((row) => [row.id, parseFields(row.fields) as CostReview117]),
  );
  const base = {
    models: records,
    setting: settingRow ? parseFields(settingRow.setting_fields) : null,
    materials,
    ...(settingRow?.meta_fields != null ? { pageMeta: parseFields(settingRow.meta_fields) as Fields } : {}),
    now,
  };

  const blockedKeys = await referencePhotoKeys(env, candidatePageImageKeys117(base));
  return buildPublicPage117({ ...base, blockedKeys });
}

type PageRevision117 = { epoch: string; seq: number };
type CachedPage117 = { page: PublicPage117; imageKeys: string[]; epoch: string; seq: number };

const isCachedPage = (value: unknown, revision: PageRevision117): value is CachedPage117 => {
  if (typeof value !== 'object' || value === null) return false;
  const { page, imageKeys, epoch, seq } = value as Partial<CachedPage117>;
  return typeof page === 'object' && page !== null && Array.isArray(imageKeys) && imageKeys.every((key) => typeof key === 'string')
    && epoch === revision.epoch && seq === revision.seq;
};

const sameRevision = (a: PageRevision117, b: PageRevision117): boolean => a.epoch === b.epoch && a.seq === b.seq;

/**
 * Revision of everything the answer reads: any write moves MAX(seq) and every restore rotates meta.epoch, so a
 * restored history with the same sequence is still a different cache entry. records_seq answers MAX(seq) from the index.
 */
async function pageRevision(env: Env): Promise<PageRevision117> {
  const row = await env.DB.prepare(
    "SELECT COALESCE(MAX(seq), 0) AS seq, COALESCE((SELECT value FROM meta WHERE key = 'epoch'), '') AS epoch FROM records",
  ).first<{ seq: unknown; epoch: unknown }>();
  const seq = row?.seq;
  return {
    epoch: typeof row?.epoch === 'string' ? row.epoch : '',
    seq: typeof seq === 'number' && Number.isSafeInteger(seq) && seq >= 0 ? seq : 0,
  };
}

function cacheKey(workshop: string, revision: PageRevision117): string {
  return `${PUBLIC_PAGE_KV_PREFIX}${workshop}:${revision.epoch}:${revision.seq}`;
}

/**
 * The current answer and its allowed image keys: from KV when this epoch and revision were built in the last
 * PUBLIC_PAGE_KV_TTL seconds, else built (reference photo check included) and kept. The snapshot is read between two
 * revision probes; if a save or restore commits in between, it is discarded and read again, so a mixed history is never
 * cached or returned. A KV failure, a full write quota included, only costs the rebuild.
 */
async function currentPage(env: Env, workshop: string, now: string): Promise<{ page: PublicPage117; imageKeys: Set<string> }> {
  for (let attempt = 0; attempt < SNAPSHOT_ATTEMPTS; attempt += 1) {
    const revision = await pageRevision(env);
    const key = cacheKey(workshop, revision);
    try {
      const hit: unknown = await env.KV.get(key, 'json');
      if (isCachedPage(hit, revision)) {
        // Confirm the cache hit still belongs to the current epoch and sequence before answering.
        if (sameRevision(await pageRevision(env), revision)) return { page: hit.page, imageKeys: new Set(hit.imageKeys) };
        continue;
      }
    } catch {
      // A broken or unreadable entry is rebuilt below.
    }
    const page = await readPage(env, now);
    const after = await pageRevision(env);
    if (!sameRevision(after, revision)) continue;
    const imageKeys = publicPageImageKeys117(page);
    try {
      const entry: CachedPage117 = { page, imageKeys: [...imageKeys], epoch: revision.epoch, seq: revision.seq };
      await env.KV.put(key, JSON.stringify(entry), { expirationTtl: PUBLIC_PAGE_KV_TTL });
    } catch {
      // Without the entry the next request builds again.
    }
    return { page, imageKeys };
  }
  throw new HttpError('server_error');
}

/**
 * Gate of the public routes, before any D1 or KV read (guardIsolatedWorkshop included): null for any other path, else
 * the published workshop. A missing variable or any method other than GET answers 404 without saying more; then
 * comes the route's own rate limit.
 */
export async function openPublicPage(request: Request, env: Env, url: URL, address: string | null): Promise<string | null> {
  if (!isPublicPagePath(url.pathname)) return null;
  const workshop = publishedWorkshop(env);
  if (workshop === null || request.method !== 'GET') notFound();
  await limitPublic(env, address, url.pathname !== PUBLIC_PAGE_PATH);
  return workshop;
}

/** Answers a public route already opened by openPublicPage. Read-only: no write, no device, no personal data. */
export async function answerPublicPage(env: Env, url: URL, workshop: string, now = new Date().toISOString()): Promise<Response> {
  const { page, imageKeys } = await currentPage(env, workshop, now);

  if (url.pathname === PUBLIC_PAGE_PATH) {
    return new Response(JSON.stringify(page), {
      status: 200,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': `public, max-age=${PUBLIC_PAGE_MAX_AGE}`,
        'x-content-type-options': 'nosniff',
      },
    });
  }

  const key = PUBLIC_IMAGE_PATH.exec(url.pathname)?.[1] ?? '';
  if (!IMAGE_KEY.test(key) || !imageKeys.has(key)) notFound();
  const found = await env.KV.getWithMetadata<{ type?: string }>(`img:${key}`, 'arrayBuffer');
  if (found.value === null) notFound();
  const type = found.metadata?.type;
  return new Response(found.value, {
    status: 200,
    headers: {
      'content-type': type === 'image/png' || type === 'image/webp' ? type : 'image/jpeg',
      'cache-control': `public, max-age=${PUBLIC_IMAGE_MAX_AGE}`,
      'x-content-type-options': 'nosniff',
    },
  });
}
