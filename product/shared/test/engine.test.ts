import { describe, expect, it, vi } from 'vitest';
import { LocalWriteScopeError, META, SyncEngine, type Transport } from '../src/protocol/engine';
import { MemoryRecordStore } from '../src/protocol/memory-store';

const revoked = { status: 401, body: { error: 'device_revoked' } } as const;

function linkedEngine(store: MemoryRecordStore, pull: Transport['pull']) {
  const transport = { push: async () => revoked, pull };
  const engine = new SyncEngine(store, transport, { deviceId: 'linked-fixture', deviceCode: 'A1' }, () => 'fixture-op');
  return { engine, transport };
}

function gate() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => { resolve = done; });
  return { promise, resolve };
}

describe('vigencia de las escrituras del motor', () => {
  it('rechaza escrituras en cola al revocar y deja vacío el almacén', async () => {
    const store = new MemoryRecordStore();
    const persist = vi.spyOn(store, 'saveLocalMutation');
    const { engine, transport } = linkedEngine(store, async () => revoked);

    const sync = engine.sync();
    await expect(engine.create('quote', 'old-draft', {})).rejects.toBeInstanceOf(LocalWriteScopeError);
    await expect(sync).resolves.toMatchObject({ state: 'revoked', pending: 0 });
    expect(persist).not.toHaveBeenCalled();
    expect(await store.listRecords()).toEqual([]);
    expect(await store.listPending()).toEqual([]);
    expect(await store.getMeta(META.syncState)).toBe('revoked');

    const local = new SyncEngine(store, transport, { deviceId: 'local-fixture', deviceCode: 'L0' }, () => 'new-op');
    await expect(local.create('quote', 'new-draft', {})).resolves.toMatchObject({ entityId: 'new-draft' });
    await expect(engine.create('quote', 'another-old-draft', {})).rejects.toBeInstanceOf(LocalWriteScopeError);
    expect((await store.listRecords()).map(({ id }) => id)).toEqual(['new-draft']);
    expect((await store.listPending()).map(({ op }) => op.entityId)).toEqual(['new-draft']);
  });

  it('honra la marca de revocación persistida antes de sincronizar', async () => {
    const store = new MemoryRecordStore();
    const pull = vi.fn(async () => revoked);
    const { engine } = linkedEngine(store, pull);
    await store.setMeta({ [META.syncState]: 'revoked' });

    await expect(engine.create('quote', 'stale-draft', {})).rejects.toBeInstanceOf(LocalWriteScopeError);
    await expect(engine.sync()).resolves.toMatchObject({ state: 'revoked', pending: 0 });
    expect(pull).not.toHaveBeenCalled();
    expect(await store.listRecords()).toEqual([]);
    expect(await store.listPending()).toEqual([]);
  });

  it('da turno a los guardados válidos al renovar una credencial en la misma cola', async () => {
    const store = new MemoryRecordStore();
    const { engine } = linkedEngine(store, async () => revoked);
    const renewing = gate();
    const finishRenewal = gate();
    await store.setMeta({ [META.syncState]: 'needs_password' });
    const renewal = engine.renewCredential(async () => {
      renewing.resolve();
      await finishRenewal.promise;
    });
    const saved = engine.create('quote', 'valid-draft', {});
    await renewing.promise;
    expect(await store.listPending()).toEqual([]);
    finishRenewal.resolve();

    await renewal;
    expect(await store.getMeta(META.syncState)).toBeNull();
    await expect(saved).resolves.toMatchObject({ entityId: 'valid-draft' });
    expect((await store.listPending()).map(({ op }) => op.entityId)).toEqual(['valid-draft']);
  });

  it('mantiene cerradas las escrituras mientras se reintenta una limpieza interrumpida', async () => {
    const store = new MemoryRecordStore();
    vi.spyOn(store, 'wipe').mockRejectedValueOnce(new Error('No se pudo limpiar el almacén de prueba.'));
    const pull = vi.fn(async () => revoked);
    const { engine } = linkedEngine(store, pull);
    await engine.create('quote', 'fixture-draft', {});

    await expect(engine.sync()).rejects.toThrow('No se pudo limpiar el almacén de prueba.');
    await expect(engine.update('quote', 'fixture-draft', {})).rejects.toBeInstanceOf(LocalWriteScopeError);
    await expect(engine.sync()).resolves.toMatchObject({ state: 'revoked', pending: 0 });
    expect(pull).not.toHaveBeenCalled();
    expect(await store.listRecords()).toEqual([]);
    expect(await store.listPending()).toEqual([]);
  });
});
