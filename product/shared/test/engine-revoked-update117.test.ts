import { describe, expect, it, vi } from 'vitest';
import { LocalWriteScopeError, META, NetworkError, SyncEngine, type Transport, type TransportResponse } from '../src/protocol/engine';
import { MemoryRecordStore } from '../src/protocol/memory-store';
import { PROTOCOL_VERSION, type ErrorBody, type PullResponse, type PushResponse, type RemoteRecord } from '../src/protocol/types';

const IDENTITY = { deviceId: 'dev-594-rev', deviceCode: 'D5' };
const HOLD_MIN = PROTOCOL_VERSION + 1;
const LOCAL_FIELDS = { title: 'Cotización local' };
const ASIDE = 'trabajo-de-otra-cuenta';

function unsupported<T = PullResponse>(min?: number): TransportResponse<T> {
  return {
    status: 426,
    body: {
      error: 'protocol_unsupported',
      ...(min !== undefined ? { minProtocolVersion: min } : {}),
    } as ErrorBody,
  };
}

async function seedHeld() {
  const store = new MemoryRecordStore();
  await store.setMeta({ [META.cursor]: '7' });
  const engine = new SyncEngine(store, {
    async push() {
      return unsupported<PushResponse>(HOLD_MIN);
    },
    async pull() {
      return { status: 503, body: { error: 'server_error' } };
    },
  }, IDENTITY, () => 'seed-op');
  await engine.create('quote', 'q-local', LOCAL_FIELDS);
  await store.setAside(ASIDE);
  await expect(engine.sync()).resolves.toMatchObject({
    state: 'update_required',
    pending: 1,
    minProtocolVersion: HOLD_MIN,
  });
  const pending = await store.listPending();
  expect(pending).toHaveLength(1);
  expect(JSON.parse((await store.getMeta(META.updateRequired117))!)).toEqual({
    deviceId: IDENTITY.deviceId,
    deviceCode: IDENTITY.deviceCode,
    minProtocolVersion: HOLD_MIN,
  });
  return { store, pending };
}

function probeEngine(store: MemoryRecordStore, pull: Transport['pull']) {
  const push = vi.fn<Transport['push']>();
  push.mockImplementation(async () => {
    throw new Error('La cola no debe enviarse mientras el build sigue retenido.');
  });
  const pullSpy = vi.fn<Transport['pull']>();
  pullSpy.mockImplementation(pull);
  let ops = 0;
  const engine = new SyncEngine(store, { push, pull: pullSpy }, IDENTITY, () => `reopen-op-${++ops}`);
  return { engine, push, pull: pullSpy };
}

describe('#594 D-053: un build v4 retenido consulta autenticación antes de 426 sin enviar la cola', () => {
  it.each([
    {
      name: 'dispositivo',
      body: { error: 'device_revoked' } as ErrorBody,
      scope: 'device' as const,
      reason: undefined,
      keepsAside: false,
    },
    {
      name: 'cuenta',
      body: { error: 'device_revoked', revoked: 'account' } as ErrorBody,
      scope: 'account' as const,
      reason: undefined,
      keepsAside: true,
    },
    {
      name: 'cuenta borrada',
      body: { error: 'device_revoked', revoked: 'account', reason: 'deleted' } as ErrorBody,
      scope: 'account' as const,
      reason: 'deleted' as const,
      keepsAside: true,
    },
  ])('426 -> reconectar -> revocar ($name) sin actualizar v4', async (entry) => {
    const { store, pending } = await seedHeld();
    const before = JSON.parse(JSON.stringify(pending)) as typeof pending;
    const rawHold = await store.getMeta(META.updateRequired117);

    // Primer reconecte sin actualizar: el servidor vuelve a responder 426 y nada local cambia.
    const again = probeEngine(store, async () => unsupported());
    await expect(again.engine.sync()).resolves.toMatchObject({
      state: 'update_required',
      pending: 1,
      minProtocolVersion: HOLD_MIN,
    });
    expect(again.push).not.toHaveBeenCalled();
    expect(again.pull).toHaveBeenCalledTimes(1);
    expect(again.pull).toHaveBeenCalledWith(0, '');
    expect(await store.getMeta(META.updateRequired117)).toBe(rawHold);
    expect(await store.listPending()).toEqual(before);
    expect(await store.getAside()).toBe(ASIDE);

    // Segundo reconecte con la misma build: el Worker autentica antes del 426 y revela la revocación.
    const reconnect = probeEngine(store, async () => ({
      status: 401,
      body: entry.body,
    }));
    await expect(reconnect.engine.heldUpdateRequiredReport117()).resolves.toMatchObject({
      state: 'update_required',
      pending: 1,
      minProtocolVersion: HOLD_MIN,
    });
    await expect(reconnect.engine.sync()).resolves.toMatchObject({
      state: 'revoked',
      revoked: entry.scope,
      pending: 0,
      ...(entry.reason ? { revokedReason: entry.reason } : {}),
    });
    expect(reconnect.push).not.toHaveBeenCalled();
    expect(reconnect.pull).toHaveBeenCalledTimes(1);
    expect(reconnect.pull).toHaveBeenCalledWith(0, '');
    expect(await store.listRecords()).toEqual([]);
    expect(await store.listPending()).toEqual([]);
    expect(await store.getMeta(META.updateRequired117)).toBeNull();
    expect(await store.getMeta(META.syncState)).toBe('revoked');
    expect(await store.getAside()).toBe(entry.keepsAside ? ASIDE : null);
    await expect(reconnect.engine.create('quote', 'despues-de-revocar', LOCAL_FIELDS))
      .rejects.toBeInstanceOf(LocalWriteScopeError);

    // Un reconecte posterior conserva el alcance y no vuelve a consultar ni limpia de más.
    await expect(reconnect.engine.sync()).resolves.toMatchObject({
      state: 'revoked',
      revoked: entry.scope,
      ...(entry.reason ? { revokedReason: entry.reason } : {}),
    });
    expect(reconnect.pull).toHaveBeenCalledTimes(1);
    expect(await store.getAside()).toBe(entry.keepsAside ? ASIDE : null);
  });

  it.each([
    {
      name: '426 sin mínimo en el cuerpo conserva el guardado',
      response: async () => unsupported(),
    },
    {
      name: 'offline conserva el guardado y la cola',
      response: async () => {
        throw new NetworkError();
      },
    },
    {
      name: 'backoff conserva el guardado y la cola',
      response: async () => ({ status: 503, body: { error: 'server_error' } }) as TransportResponse<PullResponse>,
    },
    {
      name: '200 de un servidor legado no adopta datos ni levanta la barrera',
      response: async () => ({
        status: 200,
        body: {
          epoch: 'legado',
          records: [
            {
              entity: 'quote',
              id: 'q-local',
              revision: 99,
              lastOpId: 'legacy-op',
              updatedBy: 'OTRO',
              seq: 99,
              deleted: false,
              fields: { title: 'Dato legado que no debe adoptarse' },
            },
            {
              entity: 'client',
              id: 'cliente-legado',
              revision: 4,
              lastOpId: 'legacy-op-2',
              updatedBy: 'OTRO',
              seq: 100,
              deleted: false,
              fields: { name: 'Clienta que no debe aparecer' },
            },
          ] satisfies RemoteRecord[],
          nextCursor: 99,
          hasMore: false,
          folioHighWater: 99,
          capabilities: ['orders-v1'],
        },
      }) as TransportResponse<PullResponse>,
    },
    {
      name: 'unauthenticated no pide reautenticación',
      response: async () => ({ status: 401, body: { error: 'unauthenticated' } }) as TransportResponse<PullResponse>,
    },
    {
      name: 'device_expired no pide reautenticación',
      response: async () => ({ status: 401, body: { error: 'device_expired' } }) as TransportResponse<PullResponse>,
    },
  ])('$name', async (entry) => {
    const { store, pending } = await seedHeld();
    const before = JSON.parse(JSON.stringify(pending)) as typeof pending;
    const rawHold = await store.getMeta(META.updateRequired117);
    const local = await store.getRecord('quote', 'q-local');
    const probe = probeEngine(store, entry.response as Transport['pull']);

    await expect(probe.engine.sync()).resolves.toMatchObject({
      state: 'update_required',
      pending: 1,
      minProtocolVersion: HOLD_MIN,
    });
    expect(probe.push).not.toHaveBeenCalled();
    expect(probe.pull).toHaveBeenCalledTimes(1);
    expect(probe.pull).toHaveBeenCalledWith(0, '');
    expect(await store.getMeta(META.updateRequired117)).toBe(rawHold);
    expect(await store.getMeta(META.syncState)).toBeNull();
    expect(await store.getMeta(META.cursor)).toBe('7');
    expect(await store.listPending()).toEqual(before);
    expect(await store.getRecord('quote', 'q-local')).toEqual(local);
    expect(await store.listRecords()).toEqual([local]);
    expect(await store.getAside()).toBe(ASIDE);
  });
});
