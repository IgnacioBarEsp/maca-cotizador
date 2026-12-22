/// <reference types="vite/client" />
import { env } from 'cloudflare:test';
import { afterEach, describe, expect, it, vi } from 'vitest';
import migrationSource from '../migrations/0009_track_failures.sql?raw';
import { FULL_RIGHTS, type AccountRights } from '../../shared/src/domain/accounts';
import { PERSONAL_FIELDS } from '../../shared/src/domain/dictionary';
import { encodeTrack117 } from '../../shared/src/domain/tracking117';
import type { Fields } from '../../shared/src/protocol/types';
import type { Env } from '../src/env';
import worker from '../src/index';
import {
  TRACK_FAILURES_PER_HOUR,
  TRACK_FAILURES_SQL,
  TRACK_PATH,
  TRACK_PHOTO_PATH,
  TRACK_RETRY_AFTER_SECONDS,
  endedAt,
  folioFailures,
  hourOf,
  prepareTrackWrite,
  publicTrack,
  readTrackOrders,
  recordFolioFailure,
  type TrackEnv,
} from '../src/tracking';

// #561 (change connect-workshop-order-tracking-web-v117), tasks 2.2 and 2.3, server side: the public route by folio and
// code, its limits and expiry, and the Worker's part of a tracking write. Rows are put directly, as club.test.ts does,
// and removed after each test. Fictitious data only.

const NOW = '2026-12-18T18:00:00.000Z';
const CODE = 'B2C3D4F5G6';
const SHARE = 'a'.repeat(32);
const REFERENCE = 'b'.repeat(32);
const MODEL_PHOTO = 'd'.repeat(32);
const ORIGIN = 'https://maca.invalid';

async function apply0009(): Promise<void> {
  for (const statement of migrationSource.split(';').map((s) => s.trim()).filter(Boolean)) await env.DB.prepare(statement).run();
}

async function put(entity: string, id: string, fields: Fields, options: { deleted?: boolean; received?: unknown } = {}): Promise<void> {
  await env.DB.batch([
    env.DB.prepare("INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES (?, ?, 'create', 'prueba', ?)").bind(entity, id, NOW),
    env.DB.prepare(
      "INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields, received) VALUES (?, ?, 1, NULL, 'D0', last_insert_rowid(), last_insert_rowid(), ?, ?, ?)",
    ).bind(entity, id, options.deleted ? NOW : null, JSON.stringify(fields), options.received === undefined ? null : JSON.stringify(options.received)),
  ]);
}

afterEach(async () => {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM records WHERE id LIKE 'seg-%'"),
    env.DB.prepare("DELETE FROM change_log WHERE actor = 'prueba' AND entity_id LIKE 'seg-%'"),
    env.DB.prepare('DELETE FROM track_failures'),
  ]);
});

function orderFields(patch: Fields = {}): Fields {
  return {
    createdBy: 'uid-ficticio-seg', createdAt: '2026-12-10T18:00:00.000Z', folio: 'D3-0142', origin: 'propio',
    description: 'Ramo ficticio de girasoles', lines: '[]', itemsCents: 80_000, shippingCents: 5_000, totalCents: 85_000,
    modality: 'envio', deliveryDate: '2026-12-20', shiftId: 't1', deliveryTime: '12:15', state: 'en_produccion', stateHistory: '[]',
    address: 'Calle ficticia 123', addressRefs: 'Portón ficticio', recipientName: 'Destinataria ficticia', recipientPhone: '5550001111',
    cardMessage: 'Dedicatoria ficticia', notes: 'Nota interna ficticia', clientId: 'seg-cliente', quoteId: 'seg-cot',
    cancelNote: 'Acuerdo ficticio', imageKeys: JSON.stringify([REFERENCE]),
    track117: encodeTrack117({ on: true, photoKey: SHARE }), trackCode117: CODE, trackSince117: '2026-12-11T18:00:00.000Z',
    ...patch,
  };
}

const trackEnv = (extra: Partial<TrackEnv> = {}): TrackEnv => ({ DB: env.DB, KV: env.KV, DIAGNOSTICS: '1', PUBLIC_TRACK: '1', ...extra });

function ask(body: unknown, options: { path?: string; method?: string; ip?: string; raw?: string } = {}): Request {
  const method = options.method ?? 'POST';
  return new Request(ORIGIN + (options.path ?? TRACK_PATH), {
    method,
    headers: { 'content-type': 'application/json', 'cf-connecting-ip': options.ip ?? '203.0.113.7' },
    body: method === 'GET' ? undefined : options.raw ?? JSON.stringify(body),
  });
}

async function call(body: unknown, options: Parameters<typeof ask>[1] & { env?: TrackEnv; now?: string } = {}): Promise<Response> {
  const request = ask(body, options);
  const response = await publicTrack(request, options.env ?? trackEnv(), new URL(request.url), options.now ?? NOW);
  if (response === null) throw new Error('la ruta no respondió');
  return response;
}

async function expectNotFound(response: Response): Promise<void> {
  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ error: 'not_found' });
  expect(response.headers.get('cache-control')).toBe('no-store');
}

describe('POST /api/v1/public/track', () => {
  it('opens with folio and code, field by field', async () => {
    await put('quote', 'seg-cot', { shareImage: true, sharePhotoKey: SHARE });
    await put('order', 'seg-1', orderFields());
    const response = await call({ folio: ' d3-0142 ', code: 'b2c3 d4f5 g6' });
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('referrer-policy')).toBe('no-referrer');
    expect(response.headers.get('x-robots-tag')).toContain('noindex');
    const body = await response.json<Record<string, unknown>>();
    expect(body).toMatchObject({
      brand: "MACA D'tallitos florales", folio: 'D3-0142', description: 'Ramo ficticio de girasoles', stage: 'En preparación',
      modality: 'Envío', date: '2026-12-20', shift: 'Turno 1', photo: true,
    });
    expect(Object.keys(body).sort()).toEqual(['brand', 'date', 'description', 'folio', 'modality', 'photo', 'shift', 'stage', 'steps']);
  });

  it('never sends money, time, people, notes, codes or photo keys', async () => {
    const fields = orderFields({ state: 'cancelado', cancelledAt: '2026-12-17T18:00:00.000Z', cancelOutcome: 'reembolso' });
    await put('order', 'seg-1', fields);
    const response = await call({ folio: 'D3-0142', code: CODE });
    expect(response.status).toBe(200);
    const text = await response.text();
    expect(JSON.parse(text).stage).toBe('Pedido cancelado');
    for (const key of PERSONAL_FIELDS.order ?? []) {
      const value = fields[key];
      if (typeof value === 'string' && value.length > 3) expect(text).not.toContain(value);
    }
    for (const leak of ['85000', '80000', '5000', '12:15', 'Nota interna', 'Acuerdo ficticio', 'reembolso', 'seg-cliente', 'seg-cot', 'uid-ficticio', CODE, SHARE, REFERENCE, 'trackSince']) {
      expect(text).not.toContain(leak);
    }
  });

  it('reads the pickup labels', async () => {
    await put('order', 'seg-1', orderFields({ modality: 'recoleccion', state: 'listo', shiftId: null }));
    const body = await (await call({ folio: 'D3-0142', code: CODE })).json<Record<string, unknown>>();
    expect(body).toMatchObject({ stage: 'Listo para recoger', modality: 'Recogen en tienda', shift: null });
  });

  it('answers the same 404 to everything that does not open', async () => {
    await put('order', 'seg-1', orderFields());
    await put('order', 'seg-off', orderFields({ folio: 'D3-0143', track117: '{"on":false}' }));
    await put('order', 'seg-anon', orderFields({ folio: 'D3-0144', anonymizedAt: NOW }));
    await put('order', 'seg-del', orderFields({ folio: 'D3-0145' }), { deleted: true });
    await put('order', 'seg-old', orderFields({ folio: 'D3-0146', state: 'entregado', deliveredAt: '2026-11-10T18:00:00.000Z' }));
    await put('order', 'seg-nocode', orderFields({ folio: 'D3-0147', trackCode117: null }));
    // A quote is never tracked, even if a field looks like a folio and a code.
    await put('quote', 'seg-cot', { folio: 'D3-0148', track117: '{"on":true}', trackCode117: CODE });

    const cases: unknown[] = [
      { folio: 'D3-9999', code: CODE },
      { folio: 'D3-0142' },
      { folio: 'D3-0142', code: '' },
      { folio: 'D3-0142', code: 'B2C3D4F5G7' },
      { folio: 'D3-0143', code: CODE },
      { folio: 'D3-0144', code: CODE },
      { folio: 'D3-0145', code: CODE },
      { folio: 'D3-0146', code: CODE },
      { folio: 'D3-0147', code: CODE },
      { folio: 'D3-0148', code: CODE },
      { folio: 'MA-103', code: CODE },
      { code: CODE },
      ['D3-0142', CODE],
    ];
    for (const body of cases) await expectNotFound(await call(body));
    await expectNotFound(await call(null, { raw: '{"folio": "D3-0142", "code": ' }));
    await expectNotFound(await call(null, { method: 'GET' }));
    await expectNotFound(await call({ folio: 'D3-0142', code: CODE }, { env: trackEnv({ PUBLIC_TRACK: undefined }) }));
  });

  it('answers null for any other path', async () => {
    const request = new Request(`${ORIGIN}/api/v1/public/page`, { method: 'POST' });
    expect(await publicTrack(request, trackEnv(), new URL(request.url), NOW)).toBeNull();
  });

  it('is mounted in index.ts before device authentication', async () => {
    const request = new Request(`${ORIGIN}${TRACK_PATH}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    });
    const response = await worker.fetch(request as Request<unknown, IncomingRequestCfProperties>, { ...(env as unknown as Env), PUBLIC_TRACK: '1' } as Env);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'not_found' });
  });

  it('expires with the workshop retention days, counting from the later receipt', async () => {
    // Delivered 20 days ago: inside the 30 days of the seeded setting.
    await put('order', 'seg-1', orderFields({ state: 'entregado', deliveredAt: '2026-11-28T18:00:00.000Z' }));
    expect((await call({ folio: 'D3-0142', code: CODE })).status).toBe(200);
    // The phone says 40 days ago, but the server received that date 10 days ago: it still opens.
    const late = '2026-11-08T18:00:00.000Z';
    await put('order', 'seg-2', orderFields({ folio: 'D3-0150', state: 'entregado', deliveredAt: late }), { received: { deliveredAt: { v: late, at: '2026-12-08T18:00:00.000Z' } } });
    expect((await call({ folio: 'D3-0150', code: CODE })).status).toBe(200);
    // Ten days later it does not.
    await expectNotFound(await call({ folio: 'D3-0150', code: CODE }, { now: '2027-01-08T18:00:00.000Z' }));
  });

  it('opens the right order when two share a folio', async () => {
    await put('order', 'seg-1', orderFields({ trackCode117: 'B2C3D4F5G7', description: 'Otro ramo ficticio' }));
    await put('order', 'seg-2', orderFields());
    const body = await (await call({ folio: 'D3-0142', code: CODE })).json<Record<string, unknown>>();
    expect(body.description).toBe('Ramo ficticio de girasoles');
  });
});

describe('limits', () => {
  it('only limits wrong codes: the right code still opens after the folio limit', async () => {
    await put('order', 'seg-1', orderFields());
    for (let n = 0; n < TRACK_FAILURES_PER_HOUR; n += 1) await expectNotFound(await call({ folio: 'D3-0142', code: 'B2C3D4F5G7' }, { ip: `203.0.113.${n}` }));
    const wrong = await call({ folio: 'D3-0142', code: 'B2C3D4F5G7' }, { ip: '198.51.100.1' });
    expect(wrong.status).toBe(429);
    expect(wrong.headers.get('cache-control')).toBe('no-store');
    const right = await call({ folio: 'D3-0142', code: CODE }, { ip: '198.51.100.2' });
    expect(right.status).toBe(200);
    expect(right.headers.get('cache-control')).toBe('no-store');
    // An unknown folio is limited the same way, so 429 says nothing about existence.
    for (let n = 0; n < TRACK_FAILURES_PER_HOUR; n += 1) await call({ folio: 'D3-9999', code: CODE });
    expect((await call({ folio: 'D3-9999', code: CODE })).status).toBe(429);
    // The next hour starts over.
    expect((await call({ folio: 'D3-0142', code: CODE }, { now: '2026-12-18T19:00:00.000Z' })).status).toBe(200);
  });

  it('does not count a successful request, a query without code, and drops old hours', async () => {
    await put('order', 'seg-1', orderFields());
    await recordFolioFailure(env.DB, 'D3-0999', '2026-12-18T16:30:00.000Z');
    await call({ folio: 'D3-0142', code: CODE });
    expect(await folioFailures(env.DB, 'D3-0142', NOW)).toBe(0);
    await expectNotFound(await call({ folio: 'D3-0142' }));
    await expectNotFound(await call({ folio: 'D3-0142', code: '' }));
    expect(await folioFailures(env.DB, 'D3-0142', NOW)).toBe(0);
    await call({ folio: 'D3-0142', code: 'B2C3D4F5G7' });
    expect(await folioFailures(env.DB, 'D3-0142', NOW)).toBe(1);
    const left = await env.DB.prepare('SELECT COUNT(*) AS n FROM track_failures WHERE folio = ?').bind('D3-0999').first<{ n: number }>();
    expect(left?.n).toBe(0);
  });

  it('answers 429 when the address limiter says no or fails', async () => {
    await put('order', 'seg-1', orderFields());
    const keys: string[] = [];
    const refuse = { limit: async ({ key }: { key: string }) => (keys.push(key), { success: false }) } as RateLimit;
    expect((await call({ folio: 'D3-0142', code: CODE }, { env: trackEnv({ TRACK_RATE_LIMITER: refuse }) })).status).toBe(429);
    expect(keys).toEqual(['track:ip:203.0.113.7']);
    const broken = { limit: async () => { throw new Error('limitador caído'); } } as unknown as RateLimit;
    expect((await call({ folio: 'D3-0142', code: CODE }, { env: trackEnv({ TRACK_RATE_LIMITER: broken, DIAGNOSTICS: undefined }) })).status).toBe(429);
    expect((await call({ folio: 'D3-0142', code: CODE }, { env: trackEnv({ DIAGNOSTICS: undefined }) })).status).toBe(429);
  });

  it('looks the folio up through its index', async () => {
    const plan = await env.DB.prepare("EXPLAIN QUERY PLAN SELECT id FROM records WHERE entity = 'order' AND json_extract(fields, '$.folio') = ?").bind('D3-0142').all<{ detail: string }>();
    expect(plan.results.map((row) => row.detail).join(' ')).toContain('records_order_folio');
  });

  it('deletes old hours through the hour index', async () => {
    const plan = await env.DB.prepare('EXPLAIN QUERY PLAN DELETE FROM track_failures WHERE hour < ?').bind(hourOf(NOW)).all<{ detail: string }>();
    expect(plan.results.map((row) => row.detail).join(' ')).toContain('track_failures_hour');
  });
});

describe('storage failures', () => {
  async function expectUnavailable(response: Response): Promise<void> {
    expect(response.status).toBe(503);
    expect(response.headers.get('retry-after')).toBe(String(TRACK_RETRY_AFTER_SECONDS));
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ error: 'unavailable', message: 'Intenta más tarde.' });
  }

  /** A D1 whose every statement fails, as when the database is down. */
  const brokenDb = { prepare: () => { throw new Error('D1 caído'); }, batch: async () => { throw new Error('D1 caído'); } } as unknown as D1Database;

  it('answers 503, not 429, when migration 0009 is missing', async () => {
    await put('order', 'seg-1', orderFields());
    await env.DB.prepare('DROP TABLE track_failures').run();
    try {
      await expectUnavailable(await call({ folio: 'D3-0142', code: CODE }));
      await expectUnavailable(await call({ folio: 'D3-9999', code: CODE }));
    } finally {
      for (const statement of TRACK_FAILURES_SQL.split(';').map((s) => s.trim()).filter(Boolean)) await env.DB.prepare(statement).run();
    }
    expect((await call({ folio: 'D3-0142', code: CODE })).status).toBe(200);
  });

  it('answers 503 when D1 is down, for the tracking and its photo', async () => {
    await expectUnavailable(await call({ folio: 'D3-0142', code: CODE }, { env: trackEnv({ DB: brokenDb }) }));
    await expectUnavailable(await call({ folio: 'D3-0142', code: CODE }, { env: trackEnv({ DB: brokenDb }), path: TRACK_PHOTO_PATH }));
  });

  it('answers 503 when KV fails while serving the photo', async () => {
    await put('quote', 'seg-cot', { shareImage: true, sharePhotoKey: SHARE });
    await put('order', 'seg-1', orderFields());
    const brokenKv = { getWithMetadata: async () => { throw new Error('KV caído'); } } as unknown as KVNamespace;
    await expectUnavailable(await call({ folio: 'D3-0142', code: CODE }, { env: trackEnv({ KV: brokenKv }), path: TRACK_PHOTO_PATH }));
  });

  it('does not touch photo storage when there is no eligible photo candidate', async () => {
    // No chosen photo: the tracking answer still opens and /photo answers not-found even if photo-source queries fail.
    await put('order', 'seg-nophoto', orderFields({ folio: 'D3-0190', track117: '{"on":true}' }));
    const brokenKv = { getWithMetadata: async () => { throw new Error('KV caído'); } } as unknown as KVNamespace;
    const photoBrokenDb = {
      prepare(sql: string) {
        if (/imageKeys|entity = 'quote'|entity = 'model'/.test(sql)) throw new Error('photo storage unavailable');
        return env.DB.prepare(sql);
      },
      batch: (...args: Parameters<D1Database['batch']>) => env.DB.batch(...args),
    } as unknown as D1Database;
    const response = await call({ folio: 'D3-0190', code: CODE }, { env: trackEnv({ DB: photoBrokenDb, KV: brokenKv }) });
    expect(response.status).toBe(200);
    expect((await response.json<{ photo: boolean }>()).photo).toBe(false);
    await expectNotFound(await call({ folio: 'D3-0190', code: CODE }, { env: trackEnv({ DB: photoBrokenDb, KV: brokenKv }), path: TRACK_PHOTO_PATH }));
    // Pending order with an allowed-looking key is also ineligible before reading photo sources.
    await put('order', 'seg-pending', orderFields({ folio: 'D3-0191', state: 'pendiente_anticipo' }));
    const pendingResponse = await call({ folio: 'D3-0191', code: CODE }, { env: trackEnv({ DB: photoBrokenDb, KV: brokenKv }) });
    expect(pendingResponse.status).toBe(200);
    expect((await pendingResponse.json<{ photo: boolean }>()).photo).toBe(false);
    await expectNotFound(await call({ folio: 'D3-0191', code: CODE }, { env: trackEnv({ DB: photoBrokenDb, KV: brokenKv }), path: TRACK_PHOTO_PATH }));
  });

  it('keeps 404 and 429 apart from 503', async () => {
    await expectNotFound(await call({ folio: 'D3-0142', code: CODE }, { env: trackEnv({ DB: brokenDb, PUBLIC_TRACK: undefined }) }));
    const refuse = { limit: async () => ({ success: false }) } as unknown as RateLimit;
    expect((await call({ folio: 'D3-0142', code: CODE }, { env: trackEnv({ DB: brokenDb, TRACK_RATE_LIMITER: refuse }) })).status).toBe(429);
  });
});

describe('POST /api/v1/public/track/photo', () => {
  it('serves only the chosen photo, with the same folio and code', async () => {
    await put('quote', 'seg-cot', { shareImage: true, sharePhotoKey: SHARE });
    await put('order', 'seg-1', orderFields());
    await env.KV.put(`img:${SHARE}`, new Uint8Array([1, 2, 3]), { metadata: { type: 'image/png' } });
    const response = await call({ folio: 'D3-0142', code: CODE }, { path: TRACK_PHOTO_PATH });
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/png');
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([1, 2, 3]);
    await expectNotFound(await call({ folio: 'D3-0142', code: 'B2C3D4F5G7' }, { path: TRACK_PHOTO_PATH }));
    await env.KV.delete(`img:${SHARE}`);
  });

  it('re-checks shareImage and the model on every public read', async () => {
    await put('quote', 'seg-cot', { shareImage: true, sharePhotoKey: SHARE });
    await put('order', 'seg-1', orderFields());
    await env.KV.put(`img:${SHARE}`, new Uint8Array([1]), { metadata: { type: 'image/png' } });
    expect((await (await call({ folio: 'D3-0142', code: CODE })).json<{ photo: boolean }>()).photo).toBe(true);
    // Turning shareImage off removes the photo from both reads.
    await env.DB.prepare("UPDATE records SET fields = ? WHERE entity = 'quote' AND id = 'seg-cot'").bind(JSON.stringify({ shareImage: false, sharePhotoKey: SHARE })).run();
    expect((await (await call({ folio: 'D3-0142', code: CODE })).json<{ photo: boolean }>()).photo).toBe(false);
    await expectNotFound(await call({ folio: 'D3-0142', code: CODE }, { path: TRACK_PHOTO_PATH }));
    // A deleted model removes its bouquet photo too.
    await put('model', 'seg-modelo', { photoKey: MODEL_PHOTO });
    await put('order', 'seg-2', orderFields({ folio: 'D3-0151', modelId: 'seg-modelo', track117: encodeTrack117({ on: true, photoKey: MODEL_PHOTO }) }));
    expect((await (await call({ folio: 'D3-0151', code: CODE })).json<{ photo: boolean }>()).photo).toBe(true);
    await env.DB.prepare("UPDATE records SET deleted_at = ? WHERE entity = 'model' AND id = 'seg-modelo'").bind(NOW).run();
    expect((await (await call({ folio: 'D3-0151', code: CODE })).json<{ photo: boolean }>()).photo).toBe(false);
    await expectNotFound(await call({ folio: 'D3-0151', code: CODE }, { path: TRACK_PHOTO_PATH }));
    await env.KV.delete(`img:${SHARE}`);
  });

  it('serves nothing without a chosen photo, or when the key is a reference photo anywhere', async () => {
    await put('order', 'seg-1', orderFields({ track117: '{"on":true}' }));
    await expectNotFound(await call({ folio: 'D3-0142', code: CODE }, { path: TRACK_PHOTO_PATH }));
    const own = orderFields({ folio: 'D3-0160', track117: encodeTrack117({ on: true, photoKey: REFERENCE }) });
    await put('order', 'seg-2', own);
    await env.KV.put(`img:${REFERENCE}`, new Uint8Array([9]));
    await expectNotFound(await call({ folio: 'D3-0160', code: CODE }, { path: TRACK_PHOTO_PATH }));
    // A key listed as a reference photo by another quote is refused too, and the JSON says there is no photo.
    await put('order', 'seg-3', orderFields({ folio: 'D3-0161', imageKeys: null, track117: encodeTrack117({ on: true, photoKey: MODEL_PHOTO }) }));
    await put('quote', 'seg-cot-ajena', { imageKeys: JSON.stringify([MODEL_PHOTO]) });
    await expectNotFound(await call({ folio: 'D3-0161', code: CODE }, { path: TRACK_PHOTO_PATH }));
    expect((await (await call({ folio: 'D3-0161', code: CODE })).json<{ photo: boolean }>()).photo).toBe(false);
    await env.KV.delete(`img:${REFERENCE}`);
  });

  it('never serves or marks a photo for pending —including Falta apartar—, cancelled, delivered, or expired orders', async () => {
    await put('quote', 'seg-cot', { shareImage: true, sharePhotoKey: SHARE });
    await env.KV.put(`img:${SHARE}`, new Uint8Array([7]), { metadata: { type: 'image/jpeg' } });
    const cases: Array<[string, string, Fields, string]> = [
      ['seg-pend', 'D3-0180', orderFields({ folio: 'D3-0180', state: 'pendiente_anticipo' }), 'Aceptada · Falta apartar'],
      ['seg-canc', 'D3-0181', orderFields({ folio: 'D3-0181', state: 'cancelado', cancelledAt: '2026-12-17T18:00:00.000Z' }), 'Pedido cancelado'],
      ['seg-entr', 'D3-0182', orderFields({ folio: 'D3-0182', state: 'entregado', deliveredAt: '2026-12-15T18:00:00.000Z' }), 'Entregado'],
    ];
    for (const [id, folio, fields, stage] of cases) {
      await put('order', id, fields);
      const tracked = await call({ folio, code: CODE });
      expect(tracked.status).toBe(200);
      const body = await tracked.json<{ photo: boolean; stage: string }>();
      expect(body.stage).toBe(stage);
      expect(body.photo).toBe(false);
      await expectNotFound(await call({ folio, code: CODE }, { path: TRACK_PHOTO_PATH }));
    }
    // The same active state still serves the allowed photo; turning opt-in off removes it from both routes.
    await put('order', 'seg-active', orderFields({ folio: 'D3-0183' }));
    expect((await (await call({ folio: 'D3-0183', code: CODE })).json<{ photo: boolean }>()).photo).toBe(true);
    expect((await call({ folio: 'D3-0183', code: CODE }, { path: TRACK_PHOTO_PATH })).status).toBe(200);
    await env.DB.prepare("UPDATE records SET fields = ? WHERE entity = 'order' AND id = 'seg-active'")
      .bind(JSON.stringify(orderFields({ folio: 'D3-0183', track117: encodeTrack117({ on: false, photoKey: SHARE }) }))).run();
    await expectNotFound(await call({ folio: 'D3-0183', code: CODE }));
    await expectNotFound(await call({ folio: 'D3-0183', code: CODE }, { path: TRACK_PHOTO_PATH }));
    // Expired order closes both routes.
    await put('order', 'seg-exp', orderFields({ folio: 'D3-0184', state: 'entregado', deliveredAt: '2026-11-01T18:00:00.000Z' }));
    await expectNotFound(await call({ folio: 'D3-0184', code: CODE }));
    await expectNotFound(await call({ folio: 'D3-0184', code: CODE }, { path: TRACK_PHOTO_PATH }));
    await env.KV.delete(`img:${SHARE}`);
  });

  it('keeps the access code out of logs, diagnostics, URLs, headers and responses even on errors', async () => {
    const SENTINEL = 'Z9Y8X7W6V5';
    const spies = (['log', 'warn', 'error', 'info', 'debug'] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => undefined));
    try {
      await put('quote', 'seg-cot', { shareImage: true, sharePhotoKey: SHARE });
      await put('order', 'seg-1', orderFields({ trackCode117: SENTINEL }));
      await env.KV.put(`img:${SHARE}`, new Uint8Array([1]), { metadata: { type: 'image/png' } });
      const ok = await call({ folio: 'D3-0142', code: SENTINEL });
      expect(ok.status).toBe(200);
      const photo = await call({ folio: 'D3-0142', code: SENTINEL }, { path: TRACK_PHOTO_PATH });
      expect(photo.status).toBe(200);
      await expectNotFound(await call({ folio: 'D3-0142', code: 'B2C3D4F5G6' }));
      const brokenDb = { prepare: () => { throw new Error('D1 caído'); }, batch: async () => { throw new Error('D1 caído'); } } as unknown as D1Database;
      expect((await call({ folio: 'D3-0142', code: SENTINEL }, { env: trackEnv({ DB: brokenDb }) })).status).toBe(503);
      const output = [
        ...spies.flatMap((spy) => spy.mock.calls.map((args) => args.map((arg) => String(arg)).join(' '))),
        ...spies.flatMap((spy) => spy.mock.results.map((result) => String(result.value ?? ''))),
      ].join('\n');
      expect(output).not.toContain(SENTINEL);
      for (const response of [ok, photo]) {
        expect([...response.headers.values()].join('\n')).not.toContain(SENTINEL);
      }
      const clientLink = new URL(`${ORIGIN}${TRACK_PATH}`);
      clientLink.hash = `acceso=${SENTINEL}`;
      expect(clientLink.hash).toContain(SENTINEL);
      const requestUrl = `${clientLink.origin}${clientLink.pathname}`;
      const request = new Request(requestUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ folio: 'D3-0142', code: SENTINEL }) });
      expect(request.url).not.toContain(SENTINEL);
      expect(request.url).not.toContain('#');
      expect(JSON.stringify([...request.headers])).not.toContain(SENTINEL);
      expect(request.headers.get('referer')).toBeNull();
      await env.KV.delete(`img:${SHARE}`);
    } finally {
      for (const spy of spies) spy.mockRestore();
    }
  });
});

describe('prepareTrackWrite', () => {
  const PEDIDOS: AccountRights = { role: 'colaboradora', permissions: ['pedidos'] };
  const write = (before: Fields | null, patch: Fields, rights: AccountRights = PEDIDOS) => prepareTrackWrite(env.DB, { before, patch, rights, now: NOW });

  it('adds a new code and its instant when tracking turns on', async () => {
    const before = orderFields({ track117: '{"on":false}' });
    const first = await write(before, { track117: '{"on":true}' });
    const second = await write(before, { track117: '{"on":true}' });
    expect(first.ok && first.extra.trackSince117).toBe(NOW);
    expect(first.ok && second.ok && first.extra.trackCode117 !== second.extra.trackCode117).toBe(true);
    expect(first.ok && first.extra.trackCode117 !== CODE).toBe(true);
  });

  it('lets other writes pass without reading D1 for tracking', async () => {
    expect(await write(orderFields(), { notes: 'Otra nota ficticia' }, { role: 'colaboradora', permissions: [] })).toEqual({ ok: true, extra: {} });
  });

  it('refuses a device that sets the code', async () => {
    expect(await write(orderFields(), { trackCode117: CODE })).toEqual({ ok: false, refusal: 'solo_servidor' });
  });

  it('accepts the photo the receipt shares, and the bouquet photo', async () => {
    await put('quote', 'seg-cot', { shareImage: true, sharePhotoKey: SHARE });
    await put('model', 'seg-modelo', { photoKey: MODEL_PHOTO });
    const before = orderFields({ track117: '{"on":true}', imageKeys: null, modelId: 'seg-modelo' });
    expect(await write(before, { track117: encodeTrack117({ on: true, photoKey: SHARE }) })).toEqual({ ok: true, extra: {} });
    expect(await write(before, { track117: encodeTrack117({ on: true, photoKey: MODEL_PHOTO }) }, FULL_RIGHTS)).toEqual({ ok: true, extra: {} });
  });

  it('refuses a photo the quote does not share', async () => {
    await put('quote', 'seg-cot', { shareImage: false, sharePhotoKey: SHARE });
    const result = await write(orderFields({ track117: '{"on":true}' }), { track117: encodeTrack117({ on: true, photoKey: SHARE }) });
    expect(result).toEqual({ ok: false, refusal: 'foto_no_permitida' });
  });

  it('refuses a reference photo of this order or of any other record', async () => {
    await put('quote', 'seg-cot', { shareImage: true, sharePhotoKey: SHARE });
    expect(await write(orderFields({ track117: '{"on":true}' }), { track117: encodeTrack117({ on: true, photoKey: REFERENCE }) }))
      .toEqual({ ok: false, refusal: 'foto_referencia' });
    await put('order', 'seg-ajeno', orderFields({ folio: 'D3-0170', imageKeys: JSON.stringify([SHARE]) }));
    expect(await write(orderFields({ track117: '{"on":true}', imageKeys: null }), { track117: encodeTrack117({ on: true, photoKey: SHARE }) }))
      .toEqual({ ok: false, refusal: 'foto_referencia' });
  });

  it('refuses an account without «pedidos»', async () => {
    expect(await write(orderFields(), { track117: '{"on":false}' }, { role: 'colaboradora', permissions: ['catalogo'] }))
      .toEqual({ ok: false, refusal: 'sin_permiso' });
  });

  it('creates a new order without a disallowed photo instead of rejecting it', async () => {
    const fields = orderFields({ imageKeys: null, track117: encodeTrack117({ on: true, photoKey: SHARE }) });
    delete fields.trackCode117;
    delete fields.trackSince117;
    const result = await write(null, fields);
    expect(result).toMatchObject({ ok: true, extra: { track117: '{"on":true}' } });
    expect(result.ok && result.extra.trackCode117).toBeTruthy();
  });
});

describe('migration 0009', () => {
  const ROLLBACK_0009 = [
    'DROP INDEX IF EXISTS track_failures_hour',
    'DROP TABLE track_failures',
    'DROP INDEX IF EXISTS records_order_folio',
    "DELETE FROM d1_migrations WHERE name = '0009_track_failures.sql'",
  ];

  it('applies forward with the failure counter and its indexes', async () => {
    const applied = await env.DB.prepare("SELECT name FROM d1_migrations WHERE name = '0009_track_failures.sql'").first<{ name: string }>();
    expect(applied?.name).toBe('0009_track_failures.sql');
    const objects = await env.DB.prepare(
      "SELECT type, name FROM sqlite_master WHERE name IN ('track_failures', 'track_failures_hour', 'records_order_folio') ORDER BY name",
    ).all<{ type: string; name: string }>();
    expect(objects.results).toEqual([
      { type: 'index', name: 'records_order_folio' },
      { type: 'table', name: 'track_failures' },
      { type: 'index', name: 'track_failures_hour' },
    ]);
  });

  it('rolls back table, indexes and migration row without touching records, and can be applied forward again', async () => {
    await put('order', 'seg-1', orderFields());
    try {
      await env.DB.batch(ROLLBACK_0009.map((statement) => env.DB.prepare(statement)));
      const left = await env.DB.prepare(
        "SELECT name FROM sqlite_master WHERE name IN ('track_failures', 'track_failures_hour', 'records_order_folio')",
      ).all<{ name: string }>();
      expect(left.results).toEqual([]);
      expect(await env.DB.prepare("SELECT name FROM d1_migrations WHERE name = '0009_track_failures.sql'").first()).toBeNull();
      expect((await env.DB.prepare("SELECT id FROM records WHERE id = 'seg-1'").first<{ id: string }>())?.id).toBe('seg-1');
    } finally {
      await apply0009();
      await env.DB.prepare("INSERT OR IGNORE INTO d1_migrations (name) VALUES ('0009_track_failures.sql')").run();
    }
    expect(await folioFailures(env.DB, 'D3-0142', NOW)).toBe(0);
    expect((await env.DB.prepare("SELECT name FROM sqlite_master WHERE name IN ('track_failures', 'track_failures_hour', 'records_order_folio')").all<{ name: string }>()).results)
      .toHaveLength(3);
  });
});

describe('reading orders', () => {
  it('reads every order of the folio, deleted ones marked', async () => {
    await put('order', 'seg-1', orderFields());
    await put('order', 'seg-2', orderFields(), { deleted: true });
    const orders = await readTrackOrders(env.DB, 'D3-0142');
    expect(orders.map((o) => [o.id, o.deleted]).sort()).toEqual([['seg-1', false], ['seg-2', true]]);
  });

  it('takes the later of the phone date and the received instant', () => {
    const fields = orderFields({ state: 'entregado', deliveredAt: '2026-12-01T00:00:00.000Z' });
    expect(endedAt(fields, null)).toBe('2026-12-01T00:00:00.000Z');
    expect(endedAt(fields, JSON.stringify({ deliveredAt: { v: '2026-12-01T00:00:00.000Z', at: '2026-12-05T00:00:00.000Z' } }))).toBe('2026-12-05T00:00:00.000Z');
    // An entry left for another value does not count.
    expect(endedAt(fields, JSON.stringify({ deliveredAt: { v: '2026-10-01T00:00:00.000Z', at: '2026-12-05T00:00:00.000Z' } }))).toBe('2026-12-01T00:00:00.000Z');
    expect(endedAt(orderFields({ state: 'entregado', deliveredAt: 'ayer' }), null)).toBeNull();
    expect(endedAt(orderFields(), null)).toBeNull();
  });
});
