// Read-only public data of Mi página (#565, design «Vía de publicación»). The only routes without a device besides
// /health: GET /api/v1/public/page and GET /api/v1/public/page/img/<key>. Both answer 404 unless PUBLIC_PAGE_WORKSHOP
// names the published workshop. The answer is built field by field (buildPublicPage117), cached 5 minutes in the
// Worker cache, and its images are served only when their key is in that answer.

import { SETTING_ID } from '../../shared/src/domain/seed';
import {
  buildPublicPage117,
  candidatePageImageKeys117,
  publicPageImageKeys117,
  type PageRecord117,
  type PublicPage117,
} from '../../shared/src/domain/public-page117';
import type { CostReview117 } from '../../shared/src/domain/page-prices117';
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

/**
 * One token per request: the page JSON from PUBLIC_RATE_LIMITER, an image from PUBLIC_IMAGE_RATE_LIMITER, each with
 * its own key. Fails closed like the main limiter, except with DIAGNOSTICS=1.
 */
async function limitPublic(env: Env, request: Request, image: boolean): Promise<void> {
  let success = env.DIAGNOSTICS === '1';
  const limiter = image ? env.PUBLIC_IMAGE_RATE_LIMITER : env.PUBLIC_RATE_LIMITER;
  const address = ipKey(request.headers.get('cf-connecting-ip'));
  try {
    if (limiter) ({ success } = await limiter.limit({ key: `${image ? 'public-img' : 'public'}:${address}` }));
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
  const setting = await env.DB.prepare("SELECT fields FROM records WHERE entity = 'setting' AND id = ? AND deleted_at IS NULL")
    .bind(SETTING_ID).first<{ fields: string }>();
  const materialRows = await env.DB.prepare(
    "SELECT id, json_extract(fields, '$.costChecked117') AS checked FROM records WHERE entity = 'material' AND deleted_at IS NULL",
  ).all<{ id: string; checked: unknown }>();

  const records: PageRecord117[] = models.results.map((row) => ({ id: row.id, fields: parseFields(row.fields) }));
  const materials = new Map<string, CostReview117>(
    materialRows.results.map((row) => [row.id, { costChecked117: typeof row.checked === 'string' ? row.checked : null }]),
  );
  const base = { models: records, setting: setting ? parseFields(setting.fields) : null, materials, now };

  const blockedKeys = await referencePhotoKeys(env, candidatePageImageKeys117(base));
  return buildPublicPage117({ ...base, blockedKeys });
}

const cacheKey = (workshop: string) => new Request(`https://pagina-publica.maca.invalid/${workshop}/pagina.json`);

/** The current answer: from the Worker cache when it is there, else built and kept for PUBLIC_PAGE_MAX_AGE seconds. */
async function currentPage(env: Env, workshop: string, now: string): Promise<PublicPage117> {
  const cache = typeof caches === 'undefined' ? undefined : caches.default;
  const key = cacheKey(workshop);
  const hit = await cache?.match(key);
  if (hit) {
    try {
      return (await hit.json()) as PublicPage117;
    } catch {
      // A broken entry is rebuilt below.
    }
  }
  const page = await readPage(env, now);
  await cache?.put(key, new Response(JSON.stringify(page), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': `public, max-age=${PUBLIC_PAGE_MAX_AGE}` },
  }));
  return page;
}

/**
 * Answers the public routes, or returns null for any other path. Read-only: no write, no device, no personal data.
 * Any method other than GET, an unpublished key and a missing variable all answer 404 without saying more.
 */
export async function publicPage(request: Request, env: Env, url: URL, now = new Date().toISOString()): Promise<Response | null> {
  if (!isPublicPagePath(url.pathname)) return null;
  const workshop = publishedWorkshop(env);
  if (workshop === null || request.method !== 'GET') notFound();
  await limitPublic(env, request, url.pathname !== PUBLIC_PAGE_PATH);
  const page = await currentPage(env, workshop!, now);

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
  if (!IMAGE_KEY.test(key) || !publicPageImageKeys117(page).has(key)) notFound();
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
