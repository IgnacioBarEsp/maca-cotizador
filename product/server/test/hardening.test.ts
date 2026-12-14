import { SELF, env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { PROTOCOL_VERSION } from '../../shared/src/protocol/types';
import type { Env } from '../src/env';
import { PUSH_JSON_MAX_BYTES, SMALL_JSON_MAX_BYTES } from '../src/http';
import worker from '../src/index';
import { ipKey } from '../src/rate-limit';
import { BASE_URL, linkDevice } from './helpers';

/** Hardening after the final security audit (X-02, #247): body caps, rate limit and diagnostics headers. */

const padded = (bytes: number) => JSON.stringify({ idToken: 'x'.repeat(bytes) });

/** In-memory stand-in for the Workers Rate Limiting binding: `allowed` tokens per key, then refusals. */
function fakeLimiter(allowed: number) {
  const used = new Map<string, number>();
  const keys: string[] = [];
  const limiter = {
    async limit({ key }: { key: string }) {
      keys.push(key);
      const count = (used.get(key) ?? 0) + 1;
      used.set(key, count);
      return { success: count <= allowed };
    },
  } as unknown as RateLimit;
  return { limiter, keys };
}

const call = (request: Request, overrides: Partial<Env>) =>
  worker.fetch(request as Request<unknown, IncomingRequestCfProperties>, { ...(env as unknown as Env), ...overrides } as Env);

describe('tope de cuerpo JSON (X-02 m4)', () => {
  it('link sin credencial rechaza con 413 un cuerpo que pasa de 64 KB, aunque no declare content-length', async () => {
    const body = new TextEncoder().encode(padded(SMALL_JSON_MAX_BYTES));
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(body);
        controller.close();
      },
    });
    const response = await SELF.fetch(`${BASE_URL}/api/v1/link`, { method: 'POST', body: stream, headers: { 'content-type': 'application/json' } });
    expect(response.status).toBe(413);
    expect(await response.json()).toMatchObject({ error: 'payload_too_large' });
  });

  it('un content-length declarado por encima del tope se rechaza antes de leer', async () => {
    const response = await SELF.fetch(`${BASE_URL}/api/v1/link`, {
      method: 'POST',
      body: padded(SMALL_JSON_MAX_BYTES + 10),
      headers: { 'content-type': 'application/json' },
    });
    expect(response.status).toBe(413);
  });

  it('un push que pasa de 4 MB recibe 413 y uno normal sigue pasando', async () => {
    const device = await linkDevice();
    const headers = { authorization: `Device ${device.credential}`, 'content-type': 'application/json' };
    const big = JSON.stringify({ protocolVersion: PROTOCOL_VERSION, epoch: 'x', ops: [], pad: 'x'.repeat(PUSH_JSON_MAX_BYTES) });
    const refused = await SELF.fetch(`${BASE_URL}/api/v1/push`, { method: 'POST', body: big, headers });
    expect(refused.status).toBe(413);
    expect(await refused.json()).toMatchObject({ error: 'payload_too_large' });

    // Under the cap the body is parsed as before: a wrong epoch answers 409, not 413.
    const small = JSON.stringify({ protocolVersion: PROTOCOL_VERSION, epoch: 'otra', ops: [] });
    expect((await SELF.fetch(`${BASE_URL}/api/v1/push`, { method: 'POST', body: small, headers })).status).toBe(409);
  });

  it('un JSON inválido dentro del tope sigue siendo 400', async () => {
    const response = await SELF.fetch(`${BASE_URL}/api/v1/link`, { method: 'POST', body: '{no', headers: { 'content-type': 'application/json' } });
    expect(response.status).toBe(400);
  });

  it.each(['null', '[]', 'true', '42', '"texto"'])('link rechaza el cuerpo %s', async (body) => {
    const response = await SELF.fetch(`${BASE_URL}/api/v1/link`, { method: 'POST', body });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: 'bad_request' });
  });

  it('push rechaza un cuerpo nulo y un lote vacío', async () => {
    const device = await linkDevice();
    const headers = { authorization: `Device ${device.credential}` };
    const emptyBatch = JSON.stringify({ protocolVersion: PROTOCOL_VERSION, epoch: device.epoch, ops: [] });
    for (const body of ['null', emptyBatch]) {
      const response = await SELF.fetch(`${BASE_URL}/api/v1/push`, { method: 'POST', headers, body });
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ error: 'bad_request' });
    }
  });
});

describe('límite de tasa (X-02 m3)', () => {
  it('sin credencial, la IP agotada recibe 429 antes de tocar D1', async () => {
    const { limiter, keys } = fakeLimiter(1);
    const request = () => new Request(`${BASE_URL}/api/v1/pull`, { headers: { 'cf-connecting-ip': '203.0.113.7' } });
    expect((await call(request(), { RATE_LIMITER: limiter })).status).toBe(401);
    const limited = await call(request(), { RATE_LIMITER: limiter });
    expect(limited.status).toBe(429);
    expect(await limited.json()).toMatchObject({ error: 'rate_limited' });
    expect(keys).toEqual(['ip:203.0.113.7', 'ip:203.0.113.7']);
  });

  it('con credencial también cuenta la cuenta, no solo la IP', async () => {
    const device = await linkDevice();
    const { limiter, keys } = fakeLimiter(1);
    const pull = (ip: string) =>
      new Request(`${BASE_URL}/api/v1/pull?cursor=0&epoch=x`, {
        headers: { authorization: `Device ${device.credential}`, 'x-protocol-version': String(PROTOCOL_VERSION), 'cf-connecting-ip': ip },
      });
    expect((await call(pull('198.51.100.1'), { RATE_LIMITER: limiter })).status).toBe(409);
    // Another IP, same account: the account key is already spent.
    expect((await call(pull('198.51.100.2'), { RATE_LIMITER: limiter })).status).toBe(429);
    expect(keys).toEqual(['ip:198.51.100.1', `uid:${device.uid}`, 'ip:198.51.100.2', `uid:${device.uid}`]);
  });

  it('IPv6 cuenta por /64, para que cambiar de dirección no estrene límite', () => {
    expect(ipKey('2001:db8:1:2:aaaa::1')).toBe('ip:2001:db8:1:2::/64');
    expect(ipKey('2001:0DB8:0001:0002:ffff:1:2:3')).toBe(ipKey('2001:db8:1:2::9'));
    expect(ipKey('2001:db8::1')).toBe('ip:2001:db8:0:0::/64');
    expect(ipKey('2001:db8:1:3::1')).not.toBe(ipKey('2001:db8:1:2::1'));
    expect(ipKey('::1')).toBe('ip:0:0:0:0::/64');
    expect(ipKey('203.0.113.7')).toBe('ip:203.0.113.7');
    expect(ipKey(null)).toBe('ip:desconocida');
  });

  it('/health sigue disponible con el limitador agotado o ausente', async () => {
    const { limiter } = fakeLimiter(0);
    expect((await call(new Request(`${BASE_URL}/health`), { RATE_LIMITER: limiter })).status).toBe(200);
    expect((await call(new Request(`${BASE_URL}/health`), { RATE_LIMITER: undefined, DIAGNOSTICS: undefined })).status).toBe(200);
  });

  it('sin limitador operativo, el API solo continúa con diagnósticos activos', async () => {
    const broken = { limit: () => Promise.reject(new Error('caído')) } as unknown as RateLimit;
    const request = () => new Request(`${BASE_URL}/api/v1/pull`);
    for (const RATE_LIMITER of [undefined, broken]) {
      const refused = await call(request(), { RATE_LIMITER, DIAGNOSTICS: undefined });
      expect(refused.status).toBe(429);
      expect(await refused.json()).toMatchObject({ error: 'rate_limited' });
      expect((await call(request(), { RATE_LIMITER, DIAGNOSTICS: '1' })).status).toBe(401);
    }
  });
});

describe('cabeceras de diagnóstico (X-02 m7)', () => {
  it('solo salen con DIAGNOSTICS=1', async () => {
    const device = await linkDevice();
    const pull = () =>
      new Request(`${BASE_URL}/api/v1/pull?cursor=0&epoch=${device.epoch}`, {
        headers: { authorization: `Device ${device.credential}`, 'x-protocol-version': String(PROTOCOL_VERSION) },
      });
    const { limiter } = fakeLimiter(2);
    const off = await call(pull(), { DIAGNOSTICS: undefined, RATE_LIMITER: limiter });
    expect(off.status).toBe(200);
    expect(off.headers.get('x-d1-statements')).toBeNull();
    expect(off.headers.get('x-batch-retries')).toBeNull();
    const on = await call(pull(), { DIAGNOSTICS: '1' });
    expect(on.headers.get('x-d1-statements')).not.toBeNull();
  });
});
