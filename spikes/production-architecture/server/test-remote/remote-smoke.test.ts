import fs from 'node:fs';
import path from 'node:path';
import { SignJWT, generateKeyPair } from 'jose';
import { beforeAll, describe, expect, it } from 'vitest';
import { HttpTransport } from '../../client/src/sync/http-transport';
import { MemoryRecordStore, SyncEngine } from '../../protocol/src/index';
import { PROTOCOL_VERSION, type Operation, type PushResponse } from '../../protocol/src/types';
// @ts-expect-error -- plain ESM helper shared with the seed and teardown scripts.
import { query } from './wrangler-remote.mjs';

// Runs only on purpose: REMOTE_URL and REMOTE_SEED_DIR point to the deployed dev Worker and to the
// seeded credentials outside the repository. Without them the suite is skipped, which is not a pass.
const BASE = process.env.REMOTE_URL ?? '';
const SEED_DIR = process.env.REMOTE_SEED_DIR ?? '';

interface Seed {
  epoch: string;
  devices: Array<{ deviceId: string; deviceCode: string; credential: string }>;
}

function client(seed: Seed, index: number) {
  const device = seed.devices[index];
  if (!device) throw new Error('Falta un dispositivo sembrado.');
  const store = new MemoryRecordStore();
  const engine = new SyncEngine(store, new HttpTransport(BASE, () => device.credential), device, () => crypto.randomUUID());
  return { device, store, engine };
}

interface PushReply {
  status: number;
  body: PushResponse;
  /** D1 statements the request prepared, from the spike diagnostic header. */
  statements: number;
  /** Batches that aborted and were retried (the changes() guard, in these checks). */
  retries: number;
}

async function push(credential: string, epoch: string, ops: Operation[]): Promise<PushReply> {
  const response = await fetch(`${BASE}/api/v1/push`, {
    method: 'POST',
    headers: { authorization: `Device ${credential}`, 'content-type': 'application/json' },
    body: JSON.stringify({ protocolVersion: PROTOCOL_VERSION, epoch, ops }),
  });
  return {
    status: response.status,
    body: (await response.json()) as PushResponse,
    statements: Number(response.headers.get('x-spike-d1-statements')),
    retries: Number(response.headers.get('x-spike-batch-retries')),
  };
}

function quoteOp(deviceId: string, entityId: string, kind: 'create' | 'update', fields: Operation['fields'], baseRevision: number): Operation {
  return { opId: crypto.randomUUID(), deviceId, entity: 'quote', entityId, kind, fields, baseRevision, prevOpId: null, protocolVersion: PROTOCOL_VERSION };
}

describe.skipIf(!BASE || !SEED_DIR)('spike desplegado en workers.dev (datos ficticios)', () => {
  let seed: Seed;

  beforeAll(async () => {
    seed = JSON.parse(fs.readFileSync(path.join(SEED_DIR, 'remote-devices.json'), 'utf8')) as Seed;
    for (const index of [0, 1]) await client(seed, index).store.setMeta({ epoch: seed.epoch });
  });

  it('sirve la web estática con CSP y el service worker sin caché', async () => {
    const page = await fetch(`${BASE}/`);
    expect(page.status).toBe(200);
    expect(await page.text()).toContain('MACA spike');
    expect(page.headers.get('content-security-policy')).toContain("default-src 'self'");
    const worker = await fetch(`${BASE}/sw.js`);
    expect(worker.status).toBe(200);
    expect(worker.headers.get('cache-control')).toContain('no-cache');
  });

  it('rechaza vínculos con un token mal formado o firmado por una llave desconocida', async () => {
    const malformed = await fetch(`${BASE}/api/v1/link`, { method: 'POST', body: JSON.stringify({ idToken: 'no-es-un-jwt' }) });
    expect(malformed.status).toBe(401);
    const { privateKey } = await generateKeyPair('RS256');
    const forged = await new SignJWT({ auth_time: Math.floor(Date.now() / 1000) })
      .setProtectedHeader({ alg: 'RS256', kid: 'llave-desconocida' })
      .setSubject('uid-prueba-remota')
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(privateKey);
    const response = await fetch(`${BASE}/api/v1/link`, { method: 'POST', body: JSON.stringify({ idToken: forged }) });
    expect(response.status).toBe(401);
  });

  it('sin credencial o con un secreto equivocado no hay acceso', async () => {
    expect((await fetch(`${BASE}/api/v1/pull?cursor=0&epoch=${seed.epoch}`, { headers: { 'x-protocol-version': '1' } })).status).toBe(401);
    const device = seed.devices[0];
    const wrong = await fetch(`${BASE}/api/v1/pull?cursor=0&epoch=${seed.epoch}`, {
      headers: { authorization: `Device ${device?.deviceId}.${'A'.repeat(43)}`, 'x-protocol-version': '1' },
    });
    expect(wrong.status).toBe(401);
  });

  it('en D1 real, la guarda deshace el lote que pierde una carrera entre pushes concurrentes', async () => {
    const [first, second] = seed.devices;
    if (!first || !second) throw new Error('Faltan los dispositivos sembrados.');
    let guardAborts = 0;
    // Bursts of concurrent edits with the same base revision; repeated until one batch loses the race
    // after its pre-check, so the changes() guard (not the pre-check) is what rejects it.
    for (let burst = 1; burst <= 5 && guardAborts === 0; burst += 1) {
      const quoteId = `remoto-${crypto.randomUUID()}`;
      const created = await push(first.credential, seed.epoch, [quoteOp(first.deviceId, quoteId, 'create', { totalCents: 1000 }, 0)]);
      expect(created.body.results[0]?.status).toBe('applied');
      const edits = Array.from({ length: 6 }, (_, index) => {
        const device = index % 2 === 0 ? first : second;
        return { device, op: quoteOp(device.deviceId, quoteId, 'update', { totalCents: 2000 + index }, 1) };
      });
      const replies = await Promise.all(edits.map(({ device, op }) => push(device.credential, seed.epoch, [op])));
      const statuses = replies.map((reply) => reply.body.results[0]?.status);
      expect(statuses.filter((status) => status === 'applied')).toHaveLength(1);
      expect(statuses.filter((status) => status === 'conflict')).toHaveLength(5);
      const ids = edits.map(({ op }) => `'${op.opId}'`).join(',');
      expect(query(`SELECT COUNT(*) AS n FROM applied_ops WHERE op_id IN (${ids})`)[0].n).toBe(1);
      expect(query(`SELECT COUNT(*) AS n FROM change_log WHERE entity_id = '${quoteId}' AND kind = 'update'`)[0].n).toBe(1);
      expect(query(`SELECT revision FROM records WHERE entity = 'quote' AND id = '${quoteId}'`)[0].revision).toBe(2);
      guardAborts += replies.reduce((sum, reply) => sum + reply.retries, 0);
    }
    expect(guardAborts, 'ninguna ráfaga hizo perder la carrera a un lote después de su verificación previa').toBeGreaterThan(0);
  });

  it('en D1 real, un push de 20 pedidos no pasa de 50 sentencias por petición', async () => {
    const a = client(seed, 0);
    await a.store.setMeta({ epoch: seed.epoch });
    const quotes = Array.from({ length: 20 }, () => `remoto-${crypto.randomUUID()}`);
    for (const quote of quotes) await a.engine.create('quote', quote, { totalCents: 1000 });
    expect((await a.engine.sync()).state).toBe('synced');
    let remaining: Operation[] = quotes.map((quoteId, index) => ({
      opId: crypto.randomUUID(),
      deviceId: a.device.deviceId,
      entity: 'order',
      entityId: `remoto-${crypto.randomUUID()}`,
      kind: 'create',
      fields: { quoteId, state: 'nuevo', folio: `${a.device.deviceCode}-${9000 + index}` },
      baseRevision: 0,
      prevOpId: null,
      protocolVersion: PROTOCOL_VERSION,
    }));
    const statements: number[] = [];
    while (remaining.length > 0 && statements.length < 20) {
      const reply = await push(a.device.credential, seed.epoch, remaining);
      expect(reply.status).toBe(200);
      statements.push(reply.statements);
      expect(reply.body.results.length).toBeGreaterThan(0);
      expect(reply.body.results.every((result) => result.status === 'applied')).toBe(true);
      remaining = remaining.slice(reply.body.results.length);
    }
    expect(remaining).toHaveLength(0);
    expect(statements.length, JSON.stringify(statements)).toBeGreaterThan(1);
    expect(Math.max(...statements), JSON.stringify(statements)).toBeLessThanOrEqual(50);
  });

  it('en D1 real, un duplicado y un conflicto se rechazan antes del lote, sin escrituras', async () => {
    const device = seed.devices[0];
    if (!device) throw new Error('Falta un dispositivo sembrado.');
    const quoteId = `remoto-${crypto.randomUUID()}`;
    const create: Operation = {
      opId: crypto.randomUUID(),
      deviceId: device.deviceId,
      entity: 'quote',
      entityId: quoteId,
      kind: 'create',
      fields: { totalCents: 100000 },
      baseRevision: 0,
      prevOpId: null,
      protocolVersion: PROTOCOL_VERSION,
    };
    const first = await push(device.credential, seed.epoch, [create]);
    const second = await push(device.credential, seed.epoch, [create]);
    expect(first.body.results[0]?.status).toBe('applied');
    expect(second.body.results[0]?.status).toBe('duplicate');
    expect(query(`SELECT COUNT(*) AS n FROM applied_ops WHERE op_id = '${create.opId}'`)[0].n).toBe(1);

    const stale: Operation = { ...create, opId: crypto.randomUUID(), kind: 'update', fields: { totalCents: 1 }, baseRevision: 99, prevOpId: null };
    const conflict = await push(device.credential, seed.epoch, [stale]);
    expect(conflict.body.results[0]?.status).toBe('conflict');
    expect(query(`SELECT COUNT(*) AS n FROM applied_ops WHERE op_id = '${stale.opId}'`)[0].n).toBe(0);
    expect(query(`SELECT revision FROM records WHERE entity = 'quote' AND id = '${quoteId}'`)[0].revision).toBe(1);
  });

  it('dos dispositivos: conflicto, folio, anticipos y el borrado gana', async () => {
    const a = client(seed, 0);
    const b = client(seed, 1);
    for (const c of [a, b]) await c.store.setMeta({ epoch: seed.epoch });
    const quote = `remoto-${crypto.randomUUID()}`;
    await a.engine.create('quote', quote, { totalCents: 90000 });
    expect((await a.engine.sync()).state).toBe('synced');
    expect((await b.engine.sync()).state).toBe('synced');

    await a.engine.update('quote', quote, { totalCents: 95000 });
    await b.engine.update('quote', quote, { totalCents: 99000 });
    await a.engine.sync();
    expect((await b.engine.sync()).conflicts).toBe(1);

    const order = `remoto-${crypto.randomUUID()}`;
    await a.engine.createOrder(order, { quoteId: quote, state: 'nuevo' });
    await a.engine.sync();
    expect(String((await a.store.getRecord('order', order))?.fields.folio)).toMatch(new RegExp(`^${a.device.deviceCode}-\\d{4}`));

    await b.engine.sync();
    const payA = `remoto-${crypto.randomUUID()}`;
    const payB = `remoto-${crypto.randomUUID()}`;
    await a.engine.appendPayment(payA, { orderId: order, amountCents: 30000, reference: payA });
    await b.engine.appendPayment(payB, { orderId: order, amountCents: 20000, reference: payB });
    await a.engine.sync();
    await b.engine.sync();
    expect(query(`SELECT COUNT(*) AS n FROM records WHERE entity = 'payment' AND json_extract(fields, '$.orderId') = '${order}'`)[0].n).toBe(2);

    await a.engine.remove('order', order);
    const late = `remoto-${crypto.randomUUID()}`;
    await b.engine.appendPayment(late, { orderId: order, amountCents: 5000, reference: late });
    await a.engine.sync();
    expect((await b.engine.sync()).gone).toBe(1);
  });

  it('la revocación y la caducidad las aplica el servidor', async () => {
    const a = client(seed, 0);
    const b = client(seed, 1);
    for (const c of [a, b]) await c.store.setMeta({ epoch: seed.epoch });

    await a.engine.create('material', `remoto-${crypto.randomUUID()}`, { name: 'Material ficticio' });
    const old = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000).toISOString();
    query(`UPDATE devices SET last_seen = '${old}' WHERE id = '${a.device.deviceId}'`);
    const expired = await a.engine.sync();
    expect(expired).toMatchObject({ state: 'needs_password', pending: 1 });
    query(`UPDATE devices SET last_seen = '${new Date().toISOString()}' WHERE id = '${a.device.deviceId}'`);

    query(`UPDATE devices SET revoked_at = '${new Date().toISOString()}' WHERE id = '${b.device.deviceId}'`);
    await b.engine.create('material', `remoto-${crypto.randomUUID()}`, { name: 'Material ficticio' });
    expect((await b.engine.sync()).state).toBe('revoked');
    expect(await b.store.listRecords()).toEqual([]);
  });
});
