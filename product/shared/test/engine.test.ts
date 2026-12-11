import { describe, expect, it, vi } from 'vitest';
import { discardErases, LocalWriteScopeError, META, SyncEngine, type Transport } from '../src/protocol/engine';
import { MemoryRecordStore } from '../src/protocol/memory-store';
import { ORDERS_CAPABILITY, PROTOCOL_VERSION, type Operation, type RemoteRecord } from '../src/protocol/types';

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

  it('serializa reconcilePaymentWrite con sync()', async () => {
    const store = new MemoryRecordStore();
    await store.setMeta({ ordersCapability: 'orders-v1' });
    await store.applyPullPage([
      { id: 'pedido-a', entity: 'order', revision: 1, seq: 1, fields: {}, deleted: false, lastOpId: null, updatedBy: null },
      { id: 'pedido-b', entity: 'order', revision: 1, seq: 2, fields: {}, deleted: false, lastOpId: null, updatedBy: null },
    ], {});
    const canonical = {
      id: 'pago-1', entity: 'payment' as const, revision: 1, seq: 3, lastOpId: 'op-a', updatedBy: 'A1', deleted: false,
      fields: { orderId: 'pedido-a', amountCents: 8800, effectiveDate: '2026-11-27', createdAt: '2026-11-27T12:00:00Z', createdBy: 'u1', method: 'efectivo', reverses: null, note: null },
    };
    const { engine } = linkedEngine(store, async () => ({
      status: 200,
      body: { epoch: 'e1', records: [canonical], nextCursor: 3, hasMore: false, folioHighWater: 0 },
    }));

    // Con la sincronización ejecutando un pull que ya trae el pago de A, la conciliación encola B cero veces.
    const syncing = engine.sync();
    const outcome = await engine.reconcilePaymentWrite(['pago-1', 'op-perdida'], 'op-perdida', () => ({
      orderId: 'pedido-b', amountCents: 1200, effectiveDate: '2026-11-29', createdAt: '2026-11-29T12:00:00Z', createdBy: 'u1', method: 'efectivo', reverses: null, note: null,
    }));
    await syncing;
    expect(outcome).toMatchObject({ status: 'already_recorded', record: { id: 'pago-1', fields: { orderId: 'pedido-a', amountCents: 8800 } } });
    expect(await store.listPending()).toEqual([]);
  });

  it.each([true, false])('reconcilia el anticipo tras una colisión (respuesta incluye related: %s)', async (withRelated) => {
    const store = new MemoryRecordStore();
    const canonical: RemoteRecord = {
      id: 'pago-1', entity: 'payment', revision: 1, seq: 3, lastOpId: 'op-a', updatedBy: 'A1', deleted: false,
      fields: { orderId: 'pedido-a', amountCents: 8800, effectiveDate: '2026-11-27', createdAt: '2026-11-27T12:00:00Z', createdBy: 'u1', method: 'efectivo', reverses: null, note: null },
    };
    const attemptedFields = { ...canonical.fields, orderId: 'pedido-b', amountCents: 1200 };
    const attempt: Operation = {
      opId: 'op-b', deviceId: 'linked-fixture', entity: 'order', entityId: 'pedido-b', kind: 'create',
      protocolVersion: PROTOCOL_VERSION, fields: {}, baseRevision: 0, prevOpId: null,
      initialPayment: { id: canonical.id, fields: attemptedFields },
    };
    await store.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY });
    await store.saveLocalMutation(
      { id: 'pedido-b', entity: 'order', revision: 0, seq: 0, fields: {}, deleted: false, lastOpId: null, updatedBy: null },
      attempt,
      {},
      [{ ...canonical, revision: 0, seq: 0, lastOpId: null, updatedBy: null, fields: attemptedFields }],
    );
    const push = vi.fn<Transport['push']>().mockResolvedValue({
      status: 200,
      body: {
        epoch: 'e1',
        results: [{ opId: 'op-b', status: 'invalid', reason: 'payment_id_in_use', record: null, ...(withRelated && { related: [canonical] }) }],
      },
    });
    const pull = vi.fn<Transport['pull']>()
      .mockResolvedValueOnce({ status: 200, body: { epoch: 'e1', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0, capabilities: [ORDERS_CAPABILITY] } })
      .mockResolvedValue({ status: 200, body: { epoch: 'e1', records: [canonical], nextCursor: 3, hasMore: false, folioHighWater: 0, capabilities: [ORDERS_CAPABILITY] } });
    const transport = { push, pull };
    const identity = { deviceId: 'linked-fixture', deviceCode: 'B1' };
    await expect(new SyncEngine(store, transport, identity, () => 'op-not-allowed').sync())
      .resolves.toMatchObject({ state: 'synced', failed: 1 });
    expect(await store.listPending()).toEqual([]);
    expect(await store.listFailed()).toMatchObject([{ op: { opId: 'op-b' }, reason: 'payment_id_in_use' }]);
    expect(await store.getRecord('payment', canonical.id)).toMatchObject(withRelated
      ? { deleted: false, fields: { orderId: 'pedido-a', amountCents: 8800 } }
      : { deleted: true });

    const reopened = new SyncEngine(store, transport, identity, () => 'op-not-allowed');
    await expect(reopened.sync()).resolves.toMatchObject({ state: 'synced', pending: 0 });
    const buildFields = vi.fn(() => ({ orderId: 'pedido-b', amountCents: 1200 }));
    await expect(reopened.reconcilePaymentWrite([canonical.id], 'op-b', buildFields)).resolves.toMatchObject({
      status: 'already_recorded', record: { id: canonical.id, fields: { orderId: 'pedido-a', amountCents: 8800 } },
    });
    expect(buildFields).not.toHaveBeenCalled();
    expect(push).toHaveBeenCalledTimes(1);
    expect(await store.listPending()).toEqual([]);
  });
});

describe('quitar un cambio rechazado (#256)', () => {
  const name = { name: 'Ramo Luna' };
  async function rejected() {
    const store = new MemoryRecordStore();
    const { engine } = linkedEngine(store, async () => revoked);
    await engine.create('model', 'ramo-luna', name);
    const [entry] = await store.listPending();
    return { store, engine, entry: entry! };
  }
  const failed = (entry: { localSeq: number; op: Operation }, reason = 'bad_fields:name:texto', record: RemoteRecord | null = null) => ({ ...entry, reason, record });

  it('anuncia que borra la ficha solo si la cuenta no la tiene y nada suyo sigue en camino', async () => {
    const { store, entry } = await rejected();
    const local = (await store.getRecord('model', 'ramo-luna'))!;
    expect(discardErases(failed(entry), local, [])).toBe(true);
    expect(discardErases(failed(entry), local, [entry])).toBe(false);
    expect(discardErases(failed(entry), { ...local, seq: 4 }, [])).toBe(false);
    expect(discardErases(failed(entry, 'unknown_record'), { ...local, seq: 4 }, [])).toBe(true);
    expect(discardErases(failed(entry), null, [])).toBe(false);
    expect(discardErases(failed(entry), { ...local, deleted: true }, [])).toBe(false);
  });
  it('no borra la ficha si el aviso no lo decía, y la borra solo con ese aviso', async () => {
    const { store, engine, entry } = await rejected();
    await store.applyPushResults({ records: [], removeOpIds: [], failed: [failed(entry)], conflicts: [] });
    await engine.discardFailed(entry.op.opId, false);
    expect(await store.listFailed()).toHaveLength(1);
    expect(await store.getRecord('model', 'ramo-luna')).toMatchObject({ deleted: false, fields: name });
    await engine.discardFailed(entry.op.opId, true);
    expect(await store.listFailed()).toEqual([]);
    expect(await store.getRecord('model', 'ramo-luna')).toMatchObject({ deleted: true });
  });
});
