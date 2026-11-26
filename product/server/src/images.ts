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
  uploadedAt: string;
}

/**
 * Stores one image under a random key chosen by the device. Keys are write-once: a second upload of the same key is
 * accepted only when it has the same size and type (a retry after a lost response), so one device cannot overwrite
 * another device's photo.
 */
export async function putImage(env: Env, key: string, request: Request): Promise<{ key: string; size: number }> {
  if (!IMAGE_KEY.test(key)) throw new HttpError('bad_request', { message: 'Llave de imagen inválida.' });
  const type = (request.headers.get('content-type') ?? '').split(';')[0]?.trim() ?? '';
  if (!TYPES.has(type)) throw new HttpError('bad_request', { message: 'La imagen debe ser JPEG, WebP o PNG.' });
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > IMAGE_MAX_BYTES) throw new HttpError('payload_too_large', { message: 'La imagen pasa de 400 KB.' });
  const body = await request.arrayBuffer();
  if (body.byteLength === 0) throw new HttpError('bad_request', { message: 'La imagen está vacía.' });
  if (body.byteLength > IMAGE_MAX_BYTES) throw new HttpError('payload_too_large', { message: 'La imagen pasa de 400 KB.' });

  const existing = await env.KV.getWithMetadata<ImageMeta>(kvKey(key), 'stream');
  if (existing.value !== null) {
    await existing.value.cancel();
    if (existing.metadata?.size === body.byteLength && existing.metadata.type === type) return { key, size: body.byteLength };
    throw new HttpError('not_allowed', { message: 'Esa llave ya tiene otra imagen.' });
  }
  const meta: ImageMeta = { type, size: body.byteLength, uploadedAt: new Date().toISOString() };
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
      // Keys never change content, so the device may keep its copy; the response is private to the linked device.
      'cache-control': 'private, max-age=31536000, immutable',
    },
  });
}
