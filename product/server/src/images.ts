import type { Env } from './env';
import { HttpError } from './http';

/** Photos of catalog bouquets (D-044, ADR-001 §5.1): compressed on the device, at most 400 KB, stored in Workers KV. */
export const IMAGE_MAX_BYTES = 400 * 1024;
export const IMAGE_KEY = /^[0-9a-f]{32}$/;
const TYPES = new Set(['image/jpeg', 'image/webp', 'image/png']);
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
