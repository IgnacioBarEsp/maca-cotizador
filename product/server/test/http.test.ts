import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { errorResponse, HttpError, json, readJson, readLimited } from '../src/http';
import { countingDb, D1_QUERY_LIMIT, QueryBudget } from '../src/db-budget';

const post = (body: BodyInit | null, headers: Record<string, string> = {}) =>
  new Request('https://example.test/x', { method: 'POST', body, headers });

describe('cuerpos acotados (X-02 m4)', () => {
  it('readLimited acepta un cuerpo justo en el límite y rechaza uno de un byte más', async () => {
    expect((await readLimited(post('abcd'), 4, 'm')).byteLength).toBe(4);
    await expect(readLimited(post('abcde'), 4, 'm')).rejects.toMatchObject({ code: 'payload_too_large' });
  });

  it('rechaza por content-length declarado antes de leer', async () => {
    const request = post('a', { 'content-length': '999' });
    await expect(readLimited(request, 10, 'm')).rejects.toBeInstanceOf(HttpError);
  });

  it('un content-length que miente a la baja no evita el límite real', async () => {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(6));
        controller.enqueue(new Uint8Array(6));
        controller.close();
      },
    });
    const request = new Request('https://example.test/x', { method: 'POST', body: stream, headers: { 'content-length': '1' }, duplex: 'half' } as RequestInit);
    await expect(readLimited(request, 10, 'm')).rejects.toMatchObject({ code: 'payload_too_large' });
  });

  it('sin cuerpo devuelve cero bytes', async () => {
    expect((await readLimited(new Request('https://example.test/x'), 10, 'm')).byteLength).toBe(0);
  });

  it('readJson solo acepta un objeto JSON', async () => {
    expect(await readJson<{ a: number }>(post('{"a":1}'))).toEqual({ a: 1 });
    for (const body of ['[1]', 'null', '"x"', '12', '{', '', 'true']) {
      await expect(readJson(post(body)), body).rejects.toMatchObject({ code: 'bad_request' });
    }
  });

  it('readJson rechaza UTF-8 inválido y el límite tiene su mensaje', async () => {
    await expect(readJson(post(new Uint8Array([0x7b, 0xff, 0x7d])))).rejects.toMatchObject({ code: 'bad_request' });
    await expect(readJson(post('{"a":"' + 'x'.repeat(100) + '"}'), 10)).rejects.toMatchObject({ code: 'payload_too_large' });
  });

  it('errorResponse asigna el estado HTTP de cada código y no cachea', async () => {
    const expected: Record<string, number> = {
      bad_request: 400, unauthenticated: 401, device_expired: 401, device_revoked: 401, not_allowed: 403, not_found: 404,
      epoch_changed: 409, payload_too_large: 413, protocol_unsupported: 426, rate_limited: 429, server_error: 500,
    };
    for (const [code, status] of Object.entries(expected)) {
      const response = errorResponse(code as never, { message: 'm' });
      expect(response.status, code).toBe(status);
      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(await response.json()).toEqual({ error: code, message: 'm' });
    }
    expect(json({ ok: true }, 201, { 'x-a': '1' }).headers.get('x-a')).toBe('1');
  });
});

describe('presupuesto de consultas D1', () => {
  it('canSpend es inclusivo en el límite', () => {
    const budget = new QueryBudget(3);
    budget.used = 2;
    expect(budget.canSpend(1)).toBe(true);
    expect(budget.canSpend(2)).toBe(false);
    expect(new QueryBudget().limit).toBe(D1_QUERY_LIMIT);
  });

  it('cada prepare cuenta, aun si la sentencia se descarta, y el resto del binding sigue funcionando', async () => {
    const budget = new QueryBudget();
    const db = countingDb(env.DB, budget);
    db.prepare('SELECT 1');
    const row = await db.prepare('SELECT 2 AS n').first<{ n: number }>();
    expect(row?.n).toBe(2);
    expect(budget.used).toBe(2);
    await db.batch([db.prepare('SELECT 3'), db.prepare('SELECT 4')]);
    expect(budget.used).toBe(4);
  });
});
