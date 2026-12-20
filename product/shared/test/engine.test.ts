import { describe, expect, it, vi } from 'vitest';
import { giftOrderIdFor, redemptionId } from '../src/domain/club-florece';
import { discardErases, erasingNotices, LocalWriteScopeError, META, NetworkError, SyncEngine, type Transport } from '../src/protocol/engine';
import { MemoryRecordStore } from '../src/protocol/memory-store';
import { ORDERS_CAPABILITY, PROTOCOL_VERSION, type Operation, type RemoteRecord } from '../src/protocol/types';

const revoked = { status: 401, body: { error: 'device_revoked' } } as const;

function linkedEngine(store: MemoryRecordStore, pull: Transport['pull']) {
  const transport = { push: async () => revoked, pull };
  let ops = 0;
  const engine = new SyncEngine(store, transport, { deviceId: 'linked-fixture', deviceCode: 'A1' }, () => 'fixture-op' + (ops++ || ''));
  return { engine, transport };
}

function gate() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => { resolve = done; });
  return { promise, resolve };
}

describe('reserva de folios 117', () => {
  function reservationEngine(store = new MemoryRecordStore()) {
    const transport: Transport = {
      push: async () => revoked,
      pull: async () => {
        throw new Error('No hay transporte real.');
      },
    };
    let ops = 0;
    const engine = new SyncEngine(store, transport, { deviceId: 'reservation-fixture', deviceCode: 'D42' }, () => 'reservation-op' + (ops++ || ''));
    return { engine, store };
  }

  it('reutiliza el folio de una reserva concurrente para el mismo ámbito, propuesta y versión', async () => {
    const { engine } = reservationEngine();
    const current = () => true;
    const [first, second] = await Promise.all([
      engine.reserveQuoteFolio117('taller-a', 'propuesta-1', 'v1', current),
      engine.reserveQuoteFolio117('taller-a', 'propuesta-1', 'v1', current),
    ]);
    expect(first).toBe('D42-0001');
    expect(second).toBe('D42-0001');
  });

  it('incrementa el folio de forma única al cambiar ámbito, propuesta o versión', async () => {
    const { engine } = reservationEngine();
    const current = () => true;
    const folios = [
      await engine.reserveQuoteFolio117('taller-a', 'propuesta-1', 'v1', current),
      await engine.reserveQuoteFolio117('taller-b', 'propuesta-1', 'v1', current),
      await engine.reserveQuoteFolio117('taller-a', 'propuesta-2', 'v1', current),
      await engine.reserveQuoteFolio117('taller-a', 'propuesta-1', 'v2', current),
    ];
    expect(folios).toEqual(['D42-0001', 'D42-0002', 'D42-0003', 'D42-0004']);
    expect(new Set(folios).size).toBe(folios.length);
  });

  it('rechaza una reserva que ya no está vigente', async () => {
    const { engine, store } = reservationEngine();
    await expect(engine.reserveQuoteFolio117('taller-a', 'propuesta-1', 'v1', () => false))
      .rejects.toThrow('La reserva de folio ya no está vigente.');
    expect((await store.getMeta('quoteReservation117')) ?? null).toBeNull();
  });

  it('respeta el contador alto del servidor', async () => {
    const { engine, store } = reservationEngine();
    await store.setMeta({ [META.folioServerHigh]: '7' });
    await expect(engine.reserveQuoteFolio117('taller-a', 'propuesta-1', 'v1', () => true))
      .resolves.toBe('D42-0008');
  });

  it('rechaza una reserva de folio corrupta', async () => {
    const { engine, store } = reservationEngine();
    await store.setMeta({ quoteReservation117: 'no-es-json' });
    await expect(engine.reserveQuoteFolio117('taller-a', 'propuesta-1', 'v1', () => true))
      .rejects.toThrow('Reserva de folio corrupta.');
  });
});
describe('vigencia de las escrituras del motor', () => {
  it('no guarda la actualización rechazada por la guardia y sí la siguiente en cola', async () => {
    const store = new MemoryRecordStore();
    const { engine } = linkedEngine(store, async () => revoked);
    await engine.create('quote', 'q-guardia', {});
    const persist = vi.spyOn(store, 'saveLocalMutation');
    const blocked = gate();
    const entered = gate();
    const first = engine.update('quote', 'q-guardia', {}, undefined, undefined, async () => {
      entered.resolve();
      await blocked.promise;
      throw new Error('guardia');
    });

    await entered.promise;
    expect(persist).not.toHaveBeenCalled();

    const queued = engine.update('quote', 'q-guardia', {});
    blocked.resolve();
    await expect(first).rejects.toThrow('guardia');
    await expect(queued).resolves.toMatchObject({ entityId: 'q-guardia' });
    expect(persist).toHaveBeenCalledTimes(1);
  });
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

  it('una cuenta que sale del allowlist borra lo suyo y deja lo apartado de otras cuentas (D-054)', async () => {
    const store = new MemoryRecordStore();
    const removed = { status: 401, body: { error: 'device_revoked', revoked: 'account' } } as const;
    const engine = new SyncEngine(store, { push: async () => removed, pull: async () => removed }, { deviceId: 'linked-fixture', deviceCode: 'A1' }, () => 'fixture-op');
    await engine.create('quote', 'borrador-de-bety', {});
    await store.setAside('lo-apartado-de-ana');

    await expect(engine.sync()).resolves.toMatchObject({ state: 'revoked', revoked: 'account' });
    expect(await store.listRecords()).toEqual([]);
    expect(await store.listPending()).toEqual([]);
    expect(await store.getMeta(META.syncState)).toBe('revoked');
    expect(await store.getAside()).toBe('lo-apartado-de-ana');
    // A second pass on the same engine keeps the scope.
    await expect(engine.sync()).resolves.toMatchObject({ state: 'revoked', revoked: 'account' });
    expect((await engine.sync()).revokedReason).toBeUndefined();
  });

  it('una cuenta borrada desde otro teléfono llega con revokedReason deleted y lo conserva (#557 m4)', async () => {
    const store = new MemoryRecordStore();
    const deleted = { status: 401, body: { error: 'device_revoked', revoked: 'account', reason: 'deleted' } } as const;
    const engine = new SyncEngine(store, { push: async () => deleted, pull: async () => deleted }, { deviceId: 'linked-fixture', deviceCode: 'A1' }, () => 'fixture-op');
    await engine.create('quote', 'borrador-de-bety', {});
    await store.setAside('lo-apartado-de-ana');

    await expect(engine.sync()).resolves.toMatchObject({ state: 'revoked', revoked: 'account', revokedReason: 'deleted' });
    expect(await store.getAside()).toBe('lo-apartado-de-ana');
    await expect(engine.sync()).resolves.toMatchObject({ state: 'revoked', revoked: 'account', revokedReason: 'deleted' });
  });

  it('un dispositivo revocado borra también lo apartado (D-053)', async () => {
    const store = new MemoryRecordStore();
    const { engine } = linkedEngine(store, async () => revoked);
    await store.setAside('lo-apartado-de-ana');

    await expect(engine.sync()).resolves.toMatchObject({ state: 'revoked', revoked: 'device' });
    expect(await store.getAside()).toBeNull();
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
    const rest = { records: [local], pending: [], failed: [], conflicts: [] };
    const later = { ...entry, op: { ...entry.op, opId: 'later' } };
    const conflict = { opId: 'later', op: later.op, current: { ...local, seq: 4 } };
    expect(discardErases([failed(entry)], local, rest)).toBe(true);
    expect(discardErases([failed(entry)], local, { ...rest, pending: [later] })).toBe(false);
    expect(discardErases([failed(entry)], local, { ...rest, failed: [failed(entry), failed(later)] })).toBe(false);
    expect(discardErases([failed(entry)], local, { ...rest, conflicts: [conflict] })).toBe(false);
    expect(discardErases([failed(entry), failed(later)], local, { ...rest, failed: [failed(entry), failed(later)] })).toBe(true);
    expect(discardErases([failed(entry)], { ...local, seq: 4 }, rest)).toBe(false);
    expect(discardErases([failed(entry, 'unknown_record')], { ...local, seq: 4 }, rest)).toBe(true);
    expect(discardErases([failed(entry)], null, rest)).toBe(false);
    expect(discardErases([failed(entry)], { ...local, deleted: true }, rest)).toBe(false);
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

  it('nunca borra los precios y las reglas: quitar su aviso solo quita el aviso (r2-5)', async () => {
    const store = new MemoryRecordStore();
    const { engine } = linkedEngine(store, async () => revoked);
    await engine.create('setting', 'global', { pricingMode: 'factor' } as never);
    const [entry] = await store.listPending();
    await store.applyPushResults({ records: [], removeOpIds: [], failed: [failed(entry!)], conflicts: [] });
    const traces = { records: await store.listRecords(), pending: [], failed: await store.listFailed(), conflicts: [] };
    expect(discardErases(traces.failed, traces.records[0]!, traces)).toBe(false);
    expect(erasingNotices(traces).size).toBe(0);
    await engine.discardFailed(entry!.op.opId, true);
    expect(await store.listFailed()).toEqual([]);
    expect(await store.getRecord('setting', 'global')).toMatchObject({ deleted: false });
  });

  it('nunca borra una clienta o un ramo que una cotización o un pedido todavía nombra', async () => {
    const rest = { pending: [], conflicts: [] };
    for (const [entity, user, fields] of [
      ['client', 'quote', { title: 'Cotización ficticia', clientId: 'ficha-1' }],
      ['client', 'order', { clientId: 'ficha-1' }],
      ['material', 'model', { name: 'Ramo ficticio', lines: JSON.stringify([{ materialId: 'ficha-1', quantity: 2 }]) }],
    ] as const) {
      const store = new MemoryRecordStore();
      const { engine } = linkedEngine(store, async () => revoked);
      await store.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY });
      await engine.create(entity, 'ficha-1', { name: 'Ficha ficticia' });
      const [entry] = await store.listPending();
      await engine.create(user, 'la-usa', fields as never);
      await store.applyPushResults({ records: [], removeOpIds: [], failed: [failed(entry!)], conflicts: [] });
      const traces = { ...rest, records: await store.listRecords(), failed: await store.listFailed() };
      expect(erasingNotices(traces).size).toBe(0);
      await engine.discardFailed(entry!.op.opId, true);
      expect(await store.listFailed()).toEqual([]);
      expect(await store.getRecord(entity, 'ficha-1')).toMatchObject({ deleted: false });
      // Without the record that names it, it can go.
      const alone = { ...traces, records: traces.records.filter(({ id }) => id === 'ficha-1') };
      expect(erasingNotices(alone).size).toBe(1);
    }
  });

  describe('con dos avisos de la misma ficha', () => {
    // The create and a later edit, both refused: the florist saved the bouquet again before the first answer came.
    async function twice() {
      const { store, engine } = await rejected();
      await engine.update('model', 'ramo-luna', { name: 'Ramo Luna grande' });
      const [create, edit] = await store.listPending();
      await store.applyPushResults({ records: [], removeOpIds: [], conflicts: [],
        failed: [failed(create!), failed(edit!, 'unknown_record')] });
      const kept = async () => (await store.getRecord('model', 'ramo-luna'))?.deleted === false;
      const left = async () => (await store.listFailed()).map(({ op }) => op.opId);
      return { store, engine, create: create!.op.opId, edit: edit!.op.opId, kept, left };
    }

    it('quitar uno conserva la ficha y el otro aviso, en cualquier orden', async () => {
      for (const first of ['create', 'edit'] as const) {
        const setup = await twice();
        await setup.engine.discardFailed(setup[first]);
        expect(await setup.kept()).toBe(true);
        expect(await setup.left()).toEqual([setup[first === 'create' ? 'edit' : 'create']]);
      }
    });
    it('quitar los dos juntos borra la ficha una sola vez', async () => {
      const { engine, create, edit, kept, left } = await twice();
      await engine.discardFailed([create, edit], true);
      expect(await kept()).toBe(false);
      expect(await left()).toEqual([]);
    });
    it('si se volvió a guardar, quitar los dos conserva la ficha y lo que va en camino', async () => {
      const { store, engine, create, edit, kept, left } = await twice();
      await engine.update('model', 'ramo-luna', { name: 'Ramo Luna nuevo' });
      await engine.discardFailed([create, edit], true);
      expect(await kept()).toBe(true);
      expect(await left()).toEqual([]);
      expect(await store.listPending()).toHaveLength(1);
    });
    it('un aviso que llegó después del toque impide borrar la ficha', async () => {
      const { store, engine, create, edit, kept, left } = await twice();
      await engine.update('model', 'ramo-luna', { name: 'Ramo Luna nuevo' });
      const [later] = await store.listPending();
      await store.applyPushResults({ records: [], removeOpIds: [], conflicts: [], failed: [failed(later!, 'unknown_record')] });
      await engine.discardFailed([create, edit], true);
      expect(await kept()).toBe(true);
      expect(await left()).toEqual([later!.op.opId]);
    });
    it('sin haberlo dicho, quitar los dos no borra nada', async () => {
      const { engine, create, edit, kept, left } = await twice();
      await engine.discardFailed([create, edit], false);
      expect(await kept()).toBe(true);
      expect(await left()).toHaveLength(2);
    });
  });
});

describe('leer la cuenta tras restaurar (re-revisión 2 nube 262a, m3)', () => {
  const order = (seq: number): RemoteRecord => ({ entity: 'order', id: 'o1', revision: 1, lastOpId: null, updatedBy: 'D1', seq, deleted: false,
    fields: { folio: 'D1-0007' } as never });

  async function restore(pages: { hasMore: boolean }[]) {
    const store = new MemoryRecordStore();
    await store.applyPullPage([order(5)], { [META.epoch]: 'copia-1', [META.cursor]: '9' });
    let pulls = 0;
    const transport: Transport = {
      async push() { return { status: 200, body: { epoch: 'copia-2', results: [] } }; },
      async pull() {
        pulls++;
        if (pulls === 1) return { status: 409, body: { error: 'epoch_changed', epoch: 'copia-2', restoredAtSeq: 3 } };
        const page = pages[pulls - 2];
        return page ? { status: 200, body: { epoch: 'copia-2', records: [], nextCursor: pulls, hasMore: page.hasMore, folioHighWater: 0 } }
          : { status: 503, body: {} } as never;
      },
    };
    await new SyncEngine(store, transport, { deviceId: 'dev-1', deviceCode: 'D1' }, () => crypto.randomUUID()).sync();
    return store;
  }

  it('el cambio de copia deja anotado que falta leer la cuenta completa mientras el pull no termine', async () => {
    expect(await (await restore([])).getMeta(META.restorePull)).toBe('1');
    expect(await (await restore([{ hasMore: true }])).getMeta(META.restorePull)).toBe('1');
  });

  it('un pull que llega a la última página lo quita', async () => {
    expect(await (await restore([{ hasMore: true }, { hasMore: false }])).getMeta(META.restorePull)).toBeNull();
  });
});

describe('canje que el servidor guarda con los ids del grupo (#566 m-c)', () => {
  it('pone lápida al regalo y al canje locales con el id viejo y se queda con los del servidor', async () => {
    // Datos ficticios. El teléfono, sin su grupo guardado, nombra la ficha fusionada; el Worker guarda el canje y su
    // regalo con la titular del grupo (la ficha de id menor) y responde `applied` con esos ids.
    const store = new MemoryRecordStore();
    await store.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY, [META.epoch]: 'e1' });
    const alias = 'cli-ficticia-b';
    const holder = 'cli-ficticia-a';
    const localRedemption = redemptionId(alias, 1);
    const localGift = giftOrderIdFor(localRedemption, 1);
    const canonicalRedemption = redemptionId(holder, 1);
    const canonicalGift = giftOrderIdFor(canonicalRedemption, 1);
    const at = '2026-12-14T18:00:00.000Z';
    const gift = {
      createdBy: 'uid-ficticio', createdAt: at, gift: true, clientId: alias, description: 'Arreglo sorpresa · Club Florece',
      lines: JSON.stringify([{ type: 'ajuste', label: 'Arreglo sorpresa · Club Florece', amountCents: 0, applyFactor: false }]),
      itemsCents: 0, shippingCents: 0, totalCents: 0, modality: 'recoleccion', deliveryDate: '2026-12-16', deliveryTime: '12:00',
      origin: 'propio', state: 'confirmado', stateHistory: '[]',
    };
    const redemption = {
      createdBy: 'uid-ficticio', createdAt: at, clientId: alias, cardNumber: 1, attempt: 1, giftOrderId: localGift,
      redeemedAt: at, redeemedBy: 'uid-ficticio', undoneAt: null,
    };
    const push = vi.fn<Transport['push']>(async (request) => {
      const op = request.ops[0]!;
      const base = { revision: 1, lastOpId: op.opId, updatedBy: 'D7', deleted: false };
      const record: RemoteRecord = { ...base, entity: 'order', id: canonicalGift, seq: 5, fields: { ...op.fields, clientId: holder } };
      const stored: RemoteRecord = {
        ...base, entity: 'redemption', id: canonicalRedemption, seq: 4,
        fields: { ...op.redemption!.fields, clientId: holder, giftOrderId: canonicalGift },
      };
      return { status: 200, body: { epoch: 'e1', results: [{ opId: op.opId, status: 'applied', record, related: [stored] }] } };
    });
    const pull = vi.fn<Transport['pull']>(async () => { throw new NetworkError(); });
    let ops = 0;
    const engine = new SyncEngine(store, { push, pull }, { deviceId: 'canje-fixture', deviceCode: 'D7' }, () => `canje-op-${ops++}`);
    await engine.createRedemptionGift(localGift, gift, { id: localRedemption, kind: 'create', fields: redemption });

    await expect(engine.sync()).resolves.toMatchObject({ pushed: 1, failed: 0, conflicts: 0 });
    expect(push.mock.calls[0]![0].ops[0]).toMatchObject({ entityId: localGift, redemption: { id: localRedemption } });
    expect(await store.getRecord('order', localGift)).toMatchObject({ deleted: true });
    expect(await store.getRecord('redemption', localRedemption)).toMatchObject({ deleted: true });
    expect(await store.getRecord('order', canonicalGift)).toMatchObject({ deleted: false, revision: 1, fields: { clientId: holder } });
    expect(await store.getRecord('redemption', canonicalRedemption)).toMatchObject({
      deleted: false, revision: 1, fields: { clientId: holder, giftOrderId: canonicalGift },
    });
    const live = (await store.listRecords()).filter((item) => !item.deleted);
    expect(live.filter((item) => item.entity === 'order')).toHaveLength(1);
    expect(live.filter((item) => item.entity === 'redemption')).toHaveLength(1);
    expect(await store.listPending()).toHaveLength(0);
  });
});
