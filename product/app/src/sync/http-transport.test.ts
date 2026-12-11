// What the app does when the Worker refuses a push with 413 or 429 (X-02, #247): the change stays in the queue, the
// florist sees it as pending, and a later sync sends it once.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { META, SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { PushRequest, RemoteRecord } from '../../../shared/src/protocol/types';
import { saveStatus } from '../ui/saveStatus';
import { HttpTransport } from './http-transport';

const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/** Fake Worker behind `fetch`: refuses the first pushes, then applies each opId once, as the real one does. */
function fakeWorker(refusals: { status: number; error: string }[]) {
  const applied = new Map<string, RemoteRecord>();
  const received: string[][] = [];
  const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    if (!String(input).includes('/api/v1/push')) {
      return reply(200, { epoch: 'e1', records: [...applied.values()], nextCursor: applied.size, hasMore: false, folioHighWater: 0 });
    }
    const { ops } = JSON.parse(String(init?.body)) as PushRequest;
    received.push(ops.map((op) => op.opId));
    const refusal = refusals.shift();
    if (refusal) return reply(refusal.status, { error: refusal.error });
    const results = ops.map((op) => {
      const status = applied.has(op.opId) ? 'duplicate' : 'applied';
      const record = applied.get(op.opId) ?? {
        id: op.entityId, entity: op.entity, revision: 1, seq: applied.size + 1, fields: op.fields, deleted: false, lastOpId: op.opId, updatedBy: 'A1',
      };
      applied.set(op.opId, record as RemoteRecord);
      return { opId: op.opId, status, record };
    });
    return reply(200, { epoch: 'e1', results });
  });
  vi.stubGlobal('fetch', fetchMock);
  return { applied, received };
}

async function linkedDevice() {
  const store = new MemoryRecordStore();
  await store.setMeta({ [META.epoch]: 'e1' });
  const transport = new HttpTransport('https://app.example', () => 'credencial-ficticia');
  let next = 0;
  return { store, engine: new SyncEngine(store, transport, { deviceId: 'dispositivo-ficticio', deviceCode: 'A1' }, () => `op-${++next}`) };
}

afterEach(() => vi.unstubAllGlobals());

describe('el servidor rechaza un envío', () => {
  it.each([
    { status: 413, error: 'payload_too_large' },
    { status: 429, error: 'rate_limited' },
  ])('con $status el cambio sigue en la cola, se ve pendiente y después se envía una sola vez', async (refusal) => {
    const server = fakeWorker([refusal, refusal]);
    const { store, engine } = await linkedDevice();
    await engine.create('quote', 'cotizacion-ficticia', { note: 'ramo ficticio' });

    for (let attempt = 0; attempt < 2; attempt++) {
      const report = await engine.sync();
      expect(report).toMatchObject({ state: 'backoff', pending: 1 });
      expect((await store.listPending()).map(({ op }) => op.opId)).toEqual(['op-1']);
      expect(await store.listFailed()).toEqual([]);
      expect(saveStatus({ linked: true, state: report.state, pending: report.pending, notices: 0 }).label).toBe('1 por enviar al tener internet');
    }
    expect(server.applied.size).toBe(0);

    const done = await engine.sync();
    expect(done).toMatchObject({ state: 'synced', pending: 0 });
    expect(saveStatus({ linked: true, state: done.state, pending: done.pending, notices: 0 }).label).toBe('Todo guardado');
    await engine.sync();
    // The same opId every time, so the server can only apply it once; nothing is sent after the ack.
    expect(server.received).toEqual([['op-1'], ['op-1'], ['op-1']]);
    expect([...server.applied.keys()]).toEqual(['op-1']);
    expect((await store.listRecords()).map(({ id }) => id)).toEqual(['cotizacion-ficticia']);
  });

  it('una foto que recibe 429 queda para después y una de 413 se queda solo en el dispositivo', async () => {
    const transport = new HttpTransport('https://app.example', () => 'credencial-ficticia');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(reply(429, {})).mockResolvedValueOnce(reply(413, {})));
    expect(await transport.putImage('a'.repeat(32), 'image/jpeg', new Uint8Array(1))).toBe('limited');
    expect(await transport.putImage('a'.repeat(32), 'image/jpeg', new Uint8Array(1))).toBe('rejected');
  });
});
