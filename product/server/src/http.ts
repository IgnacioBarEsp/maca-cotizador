import type { ErrorBody, ErrorCode } from '../../shared/src/protocol/types';

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}

const STATUS: Record<ErrorCode, number> = {
  bad_request: 400,
  unauthenticated: 401,
  device_expired: 401,
  device_revoked: 401,
  not_allowed: 403,
  epoch_changed: 409,
  protocol_unsupported: 426,
  rate_limited: 429,
  not_found: 404,
  payload_too_large: 413,
  server_error: 500,
};

export function errorResponse(error: ErrorCode, extra: Omit<ErrorBody, 'error'> = {}): Response {
  return json({ error, ...extra } satisfies ErrorBody, STATUS[error]);
}

export class HttpError extends Error {
  constructor(
    readonly code: ErrorCode,
    readonly extra: Omit<ErrorBody, 'error'> = {},
  ) {
    super(code);
    this.name = 'HttpError';
  }
}

/** JSON bodies without a credential (link, revoke) only carry an ID token: 64 KB is plenty (X-02 m4). */
export const SMALL_JSON_MAX_BYTES = 64 * 1024;
/**
 * A push holds at most PUSH_BATCH_LIMIT operations; the dictionary keeps each JSON field under 16 KB, so a real batch
 * stays well under 4 MB even with escaping. Above that the body is refused before it is parsed (X-02 m4).
 */
export const PUSH_JSON_MAX_BYTES = 4 * 1024 * 1024;

/**
 * Reads the body and stops as soon as it passes `maxBytes`, whatever content-length said. A declared length above the
 * limit is refused before reading anything.
 */
export async function readLimited(request: Request, maxBytes: number, message: string): Promise<Uint8Array> {
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > maxBytes) throw new HttpError('payload_too_large', { message });
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array(0);
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw new HttpError('payload_too_large', { message });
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

export async function readJson<T>(request: Request, maxBytes = SMALL_JSON_MAX_BYTES): Promise<T> {
  const bytes = await readLimited(request, maxBytes, `El cuerpo pasa de ${Math.round(maxBytes / 1024)} KB.`);
  try {
    const body: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(bytes));
    if (body !== null && typeof body === 'object' && !Array.isArray(body)) return body as T;
  } catch {
    // Invalid JSON and invalid UTF-8 share the same response.
  }
  throw new HttpError('bad_request', { message: 'Se espera un objeto JSON válido.' });
}
