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

export async function readJson<T>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new HttpError('bad_request', { message: 'JSON inválido.' });
  }
}
