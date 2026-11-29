import type { Env } from './env';
import { HttpError } from './http';

/** Photos of catalog bouquets (D-044, ADR-001 §5.1): compressed on the device, at most 400 KB, stored in Workers KV. */
export const IMAGE_MAX_BYTES = 400 * 1024;
export const IMAGE_KEY = /^[0-9a-f]{32}$/;
const TYPES = new Set(['image/jpeg', 'image/webp', 'image/png']);
// At most 960 scheduled deletions per day under the 1,000-delete Workers KV free quota.
const SWEEP_PAGE_SIZE = 40;
const SWEEP_CURSOR = 'photo_sweep_cursor';
export const IMAGE_GRACE_MS = 7 * 24 * 60 * 60 * 1000;
const kvKey = (key: string) => `img:${key}`;

interface ImageMeta {
  type: string;
  size: number;
  sha256: string;
  uploadedAt: string;
}

/** Reads the body and stops as soon as it passes the limit, whatever content-length said (review minor). */
async function readLimited(request: Request): Promise<Uint8Array> {
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array(0);
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > IMAGE_MAX_BYTES) {
      await reader.cancel();
      throw new HttpError('payload_too_large', { message: 'La imagen pasa de 400 KB.' });
    }
    chunks.push(value);
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

async function sha256(bytes: Uint8Array): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Stores one image under a random key chosen by the device. Keys are write-once: a second upload of the same key is
 * accepted only with the same bytes (SHA-256) and type, a retry after a lost response, so one device cannot overwrite
 * another device's photo.
 */
export async function putImage(env: Env, key: string, request: Request): Promise<{ key: string; size: number }> {
  if (!IMAGE_KEY.test(key)) throw new HttpError('bad_request', { message: 'Llave de imagen inválida.' });
  const type = (request.headers.get('content-type') ?? '').split(';')[0]?.trim() ?? '';
  if (!TYPES.has(type)) throw new HttpError('bad_request', { message: 'La imagen debe ser JPEG, WebP o PNG.' });
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > IMAGE_MAX_BYTES) throw new HttpError('payload_too_large', { message: 'La imagen pasa de 400 KB.' });
  const body = await readLimited(request);
  if (body.byteLength === 0) throw new HttpError('bad_request', { message: 'La imagen está vacía.' });
  const retired = await env.DB.prepare('SELECT 1 FROM photo_retirement WHERE key = ? AND retired_at IS NOT NULL').bind(key).first();
  if (retired) throw new HttpError('not_allowed', { message: 'Esa llave de foto ya fue retirada.' });
  const hash = await sha256(body);

  // Write-once is best effort: KV has no compare-and-set, so two first uploads of one key at the same instant could
  // both pass this check. Keys are 128 random bits chosen by each device, so that only happens with a retry of the
  // same photo; the hash makes the retry the only overwrite accepted.
  const existing = await env.KV.getWithMetadata<ImageMeta>(kvKey(key), 'stream');
  if (existing.value !== null) {
    await existing.value.cancel();
    if (existing.metadata?.sha256 === hash && existing.metadata.type === type) return { key, size: body.byteLength };
    throw new HttpError('not_allowed', { message: 'Esa llave ya tiene otra imagen.' });
  }
  const meta: ImageMeta = { type, size: body.byteLength, sha256: hash, uploadedAt: new Date().toISOString() };
  await env.KV.put(kvKey(key), body, { metadata: meta });
  return { key, size: body.byteLength };
}

export async function getImage(env: Env, key: string): Promise<Response> {
  if (!IMAGE_KEY.test(key)) throw new HttpError('bad_request', { message: 'Llave de imagen inválida.' });
  const found = await env.KV.getWithMetadata<ImageMeta>(kvKey(key), 'arrayBuffer');
  if (found.value === null) throw new HttpError('not_found');
  return new Response(found.value, {
    status: 200,
    headers: {
      'content-type': found.metadata?.type ?? 'image/jpeg',
      // The device keeps its own encrypted copy, so the browser must not keep an unencrypted one in its HTTP cache.
      'cache-control': 'private, no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}


/** One bounded page per run. D1 serializes the final reference check with record writes. */
export async function sweepImages(env: Env, now: number): Promise<void> {
  const saved = await env.DB.prepare('SELECT value FROM meta WHERE key = ?').bind(SWEEP_CURSOR).first<string>('value');
  const page = await env.KV.list<ImageMeta>({ prefix: 'img:', limit: SWEEP_PAGE_SIZE, ...(saved ? { cursor: saved } : {}) });
  const candidates = page.keys.flatMap((entry) => {
    const key = entry.name.slice(4);
    const uploadedAt = Date.parse(entry.metadata?.uploadedAt ?? '');
    return IMAGE_KEY.test(key) && Number.isFinite(uploadedAt) && now - uploadedAt >= IMAGE_GRACE_MS ? [key] : [];
  });
  if (candidates.length > 0) {
    const keys = JSON.stringify(candidates);
    const [retired] = await env.DB.batch<{ key: string }>([
      env.DB.prepare(
        `UPDATE photo_retirement SET retired_at = COALESCE(retired_at, ?)
         WHERE key IN (SELECT value FROM json_each(?))
           AND (retired_at IS NOT NULL OR unreferenced_since <= ?)
           AND key NOT IN (SELECT key FROM photo_references)
         RETURNING key`,
      ).bind(now, keys, now - IMAGE_GRACE_MS),
      env.DB.prepare(
        `INSERT OR IGNORE INTO photo_retirement (key, unreferenced_since)
         SELECT value, ? FROM json_each(?) WHERE value NOT IN (SELECT key FROM photo_references)`,
      ).bind(now, keys),
    ]);
    for (const { key } of retired?.results ?? []) {
      // A failed delete keeps the D1 reservation. The next sweep can safely retry.
      try {
        await env.KV.delete(kvKey(key));
      } catch {
        console.warn('photo_cleanup_retry');
      }
    }
  }
  const next = page.list_complete ? '' : page.cursor;
  if (next !== (saved ?? '')) {
    await env.DB.prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
      .bind(SWEEP_CURSOR, next).run();
  }
}
