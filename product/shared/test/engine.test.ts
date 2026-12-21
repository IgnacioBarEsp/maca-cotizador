import { describe, expect, it, vi } from 'vitest';
import { giftOrderIdFor, redemptionId } from '../src/domain/club-florece';
import {
  CLUB_ACK_117, discardErases, erasingNotices, LocalWriteScopeError, META, NetworkError, SyncEngine, type Transport,
} from '../src/protocol/engine';
import { MemoryRecordStore } from '../src/protocol/memory-store';
import {
  CLUB_REDEMPTION_HOLD_REASON, ORDERS_CAPABILITY, PRESENTATIONS_HOLD_REASON, PROTOCOL_VERSION,
  type Fields, type Operation, type RemoteRecord,
} from '../src/protocol/types';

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

  it('reconcilia el canje provisional con la identidad durable aunque el estado ya cambió y no haya related', async () => {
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
      const record: RemoteRecord = {
        entity: 'order', id: canonicalGift, revision: 2, lastOpId: 'op-otra-florista', updatedBy: 'D9', seq: 6, deleted: false,
        fields: { ...op.fields, clientId: holder, state: 'cancelado' },
      };
      return {
        status: 200,
        body: {
          epoch: 'e1',
          results: [{
            opId: op.opId,
            status: 'duplicate',
            record,
            canonical: [{ entity: 'order', id: canonicalGift }, { entity: 'redemption', id: canonicalRedemption }],
          }],
        },
      };
    });
    const pull = vi.fn<Transport['pull']>(async () => { throw new NetworkError(); });
    let ops = 0;
    const engine = new SyncEngine(store, { push, pull }, { deviceId: 'canje-fixture', deviceCode: 'D7' }, () => `canje-op-${ops++}`);
    await engine.createRedemptionGift(localGift, gift, { id: localRedemption, kind: 'create', fields: redemption });

    await expect(engine.sync()).resolves.toMatchObject({ pushed: 1, failed: 0, conflicts: 0 });
    expect(await store.getRecord('order', localGift)).toMatchObject({ deleted: true });
    expect(await store.getRecord('redemption', localRedemption)).toMatchObject({ deleted: true });
    expect(await store.getRecord('order', canonicalGift)).toMatchObject({
      deleted: false, revision: 2, fields: { clientId: holder, state: 'cancelado' },
    });
    expect(await store.getRecord('redemption', canonicalRedemption)).toBeNull();
    expect((await store.listRecords()).filter((item) => !item.deleted).map((item) => `${item.entity}:${item.id}`))
      .toEqual([`order:${canonicalGift}`]);
    expect(await store.listPending()).toHaveLength(0);
  });
});

describe('deshacer y rehacer un canje sin proyección optimista (#566)', () => {
  const CLIENT = 'cli-ficticia-566';
  const AUTHOR = 'uid-ficticio';
  const AT = '2026-12-14T18:00:00.000Z';
  const UNDONE = '2026-12-14T18:05:00.000Z';
  const LATER = '2026-12-14T18:30:00.000Z';
  const REDEMPTION = redemptionId(CLIENT, 1);
  const GIFT = giftOrderIdFor(REDEMPTION, 1);
  const REDO_GIFT = giftOrderIdFor(REDEMPTION, 2);

  const giftFields = (overrides: Fields = {}): Fields => ({
    createdBy: AUTHOR, createdAt: AT, gift: true, clientId: CLIENT, description: 'Arreglo sorpresa · Club Florece',
    lines: JSON.stringify([{ type: 'ajuste', label: 'Arreglo sorpresa · Club Florece', amountCents: 0, applyFactor: false }]),
    itemsCents: 0, shippingCents: 0, totalCents: 0, modality: 'recoleccion', deliveryDate: '2026-12-16', deliveryTime: '12:00',
    origin: 'propio', state: 'confirmado', stateHistory: '[]', ...overrides,
  });
  const redemptionFields = (overrides: Fields = {}): Fields => ({
    createdBy: AUTHOR, createdAt: AT, clientId: CLIENT, cardNumber: 1, attempt: 1, giftOrderId: GIFT,
    redeemedAt: AT, redeemedBy: AUTHOR, undoneAt: null, ...overrides,
  });

  async function seeded(redemption: Fields = redemptionFields(), gift: Fields = giftFields()) {
    const store = new MemoryRecordStore();
    await store.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY, [META.epoch]: 'e1', [META.cursor]: '2' });
    const canonicalGift: RemoteRecord = {
      entity: 'order', id: GIFT, revision: 2, lastOpId: 'op-regalo', updatedBy: 'A1', seq: 1, deleted: false, fields: gift,
    };
    const canonicalRedemption: RemoteRecord = {
      entity: 'redemption', id: REDEMPTION, revision: 3, lastOpId: 'op-canje', updatedBy: 'A1', seq: 2, deleted: false,
      fields: redemption,
    };
    await store.applyPullPage([canonicalGift, canonicalRedemption], {});
    return { store, canonicalGift, canonicalRedemption };
  }

  function engineFor(store: MemoryRecordStore, pushImpl: Transport['push']) {
    const push = vi.fn<Transport['push']>(pushImpl);
    const pull = vi.fn<Transport['pull']>(async () => ({
      status: 200,
      body: { epoch: 'e1', records: [], nextCursor: 2, hasMore: false, folioHighWater: 0 },
    }));
    let ops = 0;
    const engine = new SyncEngine(store, { push, pull }, { deviceId: 'canje-566', deviceCode: 'D7' }, () => `canje-566-op-${ops++}`);
    return { engine, push, pull };
  }

  it('undo rechazado sin related tras sync conserva el canje y el regalo intactos', async () => {
    const { store, canonicalGift, canonicalRedemption } = await seeded();
    const cancelFields: Fields = {
      state: 'cancelado', cancelledAt: LATER,
      stateHistory: JSON.stringify([{ at: LATER, by: AUTHOR, state: 'cancelado' }]),
    };
    const { engine, pull } = engineFor(store, async (request) => {
      const op = request.ops[0]!;
      return {
        status: 200,
        body: {
          epoch: 'e1',
          results: [{ opId: op.opId, status: 'invalid' as const, reason: 'regalo_entregado', record: canonicalRedemption }],
        },
      };
    });
    const op = await engine.undoRedemption(REDEMPTION, { undoneAt: LATER }, { orderId: GIFT, fields: cancelFields });
    expect(op).toMatchObject({
      entity: 'redemption', entityId: REDEMPTION, kind: 'update', fields: { undoneAt: LATER }, baseRevision: 3,
      giftCancel: { orderId: GIFT, baseRevision: 2, fields: cancelFields },
    });
    expect(await store.getRecord('redemption', REDEMPTION)).toEqual(canonicalRedemption);
    expect(await store.getRecord('order', GIFT)).toEqual(canonicalGift);

    await expect(engine.sync()).resolves.toMatchObject({ state: 'synced', pushed: 0, failed: 1, pending: 0 });
    expect(pull).toHaveBeenCalledWith(2, 'e1');
    expect(await store.getRecord('redemption', REDEMPTION)).toEqual(canonicalRedemption);
    expect(await store.getRecord('order', GIFT)).toEqual(canonicalGift);
    expect(await store.listPending()).toEqual([]);
    expect(await store.listFailed()).toMatchObject([{ op: { opId: op.opId }, reason: 'regalo_entregado' }]);
  });

  it('undo aplicado con related actualiza el canje y el regalo con la respuesta del servidor', async () => {
    const { store, canonicalGift, canonicalRedemption } = await seeded();
    const cancelFields: Fields = {
      state: 'cancelado', cancelledAt: LATER,
      stateHistory: JSON.stringify([{ at: LATER, by: AUTHOR, state: 'cancelado' }]),
    };
    const { engine, push } = engineFor(store, async (request) => {
      const op = request.ops[0]!;
      const redemption: RemoteRecord = {
        ...canonicalRedemption, revision: 4, lastOpId: op.opId, updatedBy: 'D7',
        fields: { ...canonicalRedemption.fields, undoneAt: LATER },
      };
      const gift: RemoteRecord = {
        ...canonicalGift, revision: 3, lastOpId: op.opId, updatedBy: 'D7', seq: 3, fields: { ...canonicalGift.fields, ...cancelFields },
      };
      return {
        status: 200,
        body: { epoch: 'e1', results: [{ opId: op.opId, status: 'applied' as const, record: redemption, related: [gift] }] },
      };
    });
    const op = await engine.undoRedemption(REDEMPTION, { undoneAt: LATER }, { orderId: GIFT, fields: cancelFields });
    expect(await store.getRecord('redemption', REDEMPTION)).toEqual(canonicalRedemption);
    expect(await store.getRecord('order', GIFT)).toEqual(canonicalGift);

    await expect(engine.sync()).resolves.toMatchObject({ state: 'synced', pushed: 1, failed: 0, pending: 0 });
    expect(push.mock.calls[0]![0].ops[0]).toMatchObject({
      opId: op.opId, entity: 'redemption', entityId: REDEMPTION, kind: 'update', fields: { undoneAt: LATER },
      baseRevision: 3, giftCancel: { orderId: GIFT, baseRevision: 2, fields: cancelFields },
    });
    expect(await store.getRecord('redemption', REDEMPTION)).toMatchObject({
      revision: 4, lastOpId: op.opId, fields: { undoneAt: LATER },
    });
    expect(await store.getRecord('order', GIFT)).toMatchObject({
      revision: 3, lastOpId: op.opId, deleted: false, fields: { state: 'cancelado', cancelledAt: LATER },
    });
  });

  it('redo rechazado sin related tras sync conserva el canje deshecho y limpia la orden provisional', async () => {
    const { store, canonicalGift, canonicalRedemption } = await seeded(
      redemptionFields({ undoneAt: UNDONE }),
      giftFields({ state: 'cancelado' }),
    );
    const redoFields = redemptionFields({ attempt: 2, giftOrderId: REDO_GIFT, undoneAt: null });
    const { engine, pull } = engineFor(store, async (request) => {
      const op = request.ops[0]!;
      return {
        status: 200,
        body: { epoch: 'e1', results: [{ opId: op.opId, status: 'invalid' as const, reason: 'conflicto', record: null }] },
      };
    });
    const op = await engine.createRedemptionGift(REDO_GIFT, giftFields(), {
      id: REDEMPTION, kind: 'update', baseRevision: 3, fields: redoFields,
    });
    expect(op).toMatchObject({
      entity: 'order', entityId: REDO_GIFT, kind: 'create',
      redemption: { id: REDEMPTION, kind: 'update', baseRevision: 3, fields: { attempt: 2, giftOrderId: REDO_GIFT, undoneAt: null } },
    });
    expect(await store.getRecord('redemption', REDEMPTION)).toEqual(canonicalRedemption);
    expect(await store.getRecord('order', GIFT)).toEqual(canonicalGift);
    expect(await store.getRecord('order', REDO_GIFT)).toMatchObject({ deleted: false, revision: 0, fields: { gift: true, state: 'confirmado' } });

    await expect(engine.sync()).resolves.toMatchObject({ state: 'synced', pushed: 0, failed: 1, pending: 0 });
    expect(pull).toHaveBeenCalledWith(2, 'e1');
    expect(await store.getRecord('redemption', REDEMPTION)).toEqual(canonicalRedemption);
    expect(await store.getRecord('order', GIFT)).toEqual(canonicalGift);
    expect(await store.getRecord('order', REDO_GIFT)).toMatchObject({ deleted: true });
    expect(await store.listPending()).toEqual([]);
    expect(await store.listFailed()).toMatchObject([{ op: { opId: op.opId }, reason: 'conflicto' }]);
  });

  it('redo aplicado con related actualiza el canje y guarda la orden nueva', async () => {
    const { store, canonicalRedemption } = await seeded(
      redemptionFields({ undoneAt: UNDONE }),
      giftFields({ state: 'cancelado' }),
    );
    const redoFields = redemptionFields({ attempt: 2, giftOrderId: REDO_GIFT, undoneAt: null });
    const { engine, push } = engineFor(store, async (request) => {
      const op = request.ops[0]!;
      const gift: RemoteRecord = {
        entity: 'order', id: REDO_GIFT, revision: 1, lastOpId: op.opId, updatedBy: 'D7', seq: 3, deleted: false, fields: { ...op.fields },
      };
      const redemption: RemoteRecord = {
        ...canonicalRedemption, revision: 4, lastOpId: op.opId, updatedBy: 'D7',
        fields: { ...canonicalRedemption.fields, ...redoFields },
      };
      return {
        status: 200,
        body: { epoch: 'e1', results: [{ opId: op.opId, status: 'applied' as const, record: gift, related: [redemption] }] },
      };
    });
    const op = await engine.createRedemptionGift(REDO_GIFT, giftFields(), {
      id: REDEMPTION, kind: 'update', baseRevision: 3, fields: redoFields,
    });
    expect(await store.getRecord('redemption', REDEMPTION)).toEqual(canonicalRedemption);

    await expect(engine.sync()).resolves.toMatchObject({ state: 'synced', pushed: 1, failed: 0, pending: 0 });
    expect(push.mock.calls[0]![0].ops[0]).toMatchObject({
      opId: op.opId, entity: 'order', entityId: REDO_GIFT, kind: 'create',
      redemption: { id: REDEMPTION, kind: 'update', baseRevision: 3, fields: { attempt: 2, giftOrderId: REDO_GIFT, undoneAt: null } },
    });
    expect(await store.getRecord('redemption', REDEMPTION)).toMatchObject({
      revision: 4, lastOpId: op.opId, deleted: false, fields: { attempt: 2, giftOrderId: REDO_GIFT, undoneAt: null },
    });
    expect(await store.getRecord('order', REDO_GIFT)).toMatchObject({
      revision: 1, lastOpId: op.opId, deleted: false, fields: { gift: true, state: 'confirmado' },
    });
  });
});

describe('#594: barrera durable de entrada v1.17 entre 426, offline y recarga', () => {
  const IDENTITY = { deviceId: 'dev-594', deviceCode: 'D5' };

  function heldTransport(mode: { value: '426' | 'offline' | 'ok' }, min: number, sent: Operation[] = []): Transport {
    const unsupported = { status: 426, body: { error: 'protocol_unsupported', minProtocolVersion: min } } as const;
    return {
      async push(request) {
        if (mode.value === 'offline') throw new NetworkError();
        if (mode.value === '426') return unsupported;
        sent.push(...request.ops.map((op) => JSON.parse(JSON.stringify(op)) as Operation));
        return {
          status: 200,
          body: {
            epoch: '',
            results: request.ops.map((op) => ({
              opId: op.opId,
              status: 'applied' as const,
              record: {
                entity: op.entity, id: op.entityId, revision: 1, lastOpId: op.opId, updatedBy: 'D5', seq: 1, deleted: false,
                fields: { ...op.fields },
              },
            })),
          },
        };
      },
      async pull() {
        if (mode.value === 'offline') throw new NetworkError();
        if (mode.value === '426') return unsupported;
        return { status: 200, body: { epoch: '', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0 } };
      },
    };
  }

  it('426 -> cortar -> rehidratar -> 200 conserva la cola intacta, limpia la señal y no la hereda otra identidad', async () => {
    const store = new MemoryRecordStore();
    const mode = { value: '426' as '426' | 'offline' | 'ok' };
    const sent: Operation[] = [];
    const transport = heldTransport(mode, PROTOCOL_VERSION, sent);
    let ops = 0;
    const engine = new SyncEngine(store, transport, IDENTITY, () => `op-594-${++ops}`);
    await engine.create('quote', 'cotizacion-594', { title: 'Cotización ficticia' });
    const before = await store.listPending();
    expect(before).toHaveLength(1);

    expect(await engine.sync()).toMatchObject({ state: 'update_required', pending: 1, minProtocolVersion: PROTOCOL_VERSION });
    expect(await store.listPending()).toEqual(before);
    const raw = await store.getMeta(META.updateRequired117);
    expect(JSON.parse(raw!)).toEqual({ deviceId: 'dev-594', deviceCode: 'D5', minProtocolVersion: PROTOCOL_VERSION });
    expect(raw).not.toMatch(/credencial|token|@/);

    // Offline/backoff no levanta la barrera ni toca la cola.
    mode.value = 'offline';
    expect(await engine.sync()).toMatchObject({ state: 'update_required', pending: 1 });
    expect(await store.listPending()).toEqual(before);

    // Otra identidad no hereda la señal y un sync completo suyo no la borra.
    const otherStore = new MemoryRecordStore();
    await otherStore.setMeta({ [META.updateRequired117]: raw! });
    const other = new SyncEngine(otherStore, transport, { deviceId: 'otro-dev', deviceCode: 'E9' }, () => 'otro-op');
    expect(await other.heldUpdateRequiredReport117()).toBeNull();
    mode.value = 'ok';
    expect(await other.sync()).toMatchObject({ state: 'synced' });
    expect(await otherStore.getMeta(META.updateRequired117)).toBe(raw);
    expect(await store.listPending()).toEqual(before);

    // Cortar y rehidratar: un motor nuevo sobre el mismo almacén conserva barrera y cola.
    mode.value = 'offline';
    const reopened = new SyncEngine(store, transport, IDENTITY, () => `op-594-reabierto-${++ops}`);
    expect(await reopened.heldUpdateRequiredReport117()).toMatchObject({ state: 'update_required', pending: 1 });
    expect(await reopened.sync()).toMatchObject({ state: 'update_required', pending: 1 });
    expect(await store.listPending()).toEqual(before);

    // Un 200 completo y compatible sí confirma: envía la cola intacta y recién entonces quita la barrera.
    mode.value = 'ok';
    expect(await reopened.sync()).toMatchObject({ state: 'synced', pending: 0 });
    expect(await store.listPending()).toEqual([]);
    expect(await store.getMeta(META.updateRequired117)).toBeNull();
    expect(await reopened.heldUpdateRequiredReport117()).toBeNull();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ entityId: 'cotizacion-594', fields: { title: 'Cotización ficticia' } });
  });

  it('un JS anterior al protocolo mínimo guardado hace solo el pull de autorización, no envía la cola y sigue bloqueado', async () => {
    const store = new MemoryRecordStore();
    const mode = { value: '426' as '426' | 'offline' | 'ok' };
    const transport = heldTransport(mode, PROTOCOL_VERSION + 1);
    let ops = 0;
    const engine = new SyncEngine(store, transport, IDENTITY, () => `op-594-viejo-${++ops}`);
    await engine.create('client', 'clienta-594', { name: 'Clienta ficticia' });
    const before = await store.listPending();
    expect(await engine.sync()).toMatchObject({ state: 'update_required', pending: 1, minProtocolVersion: PROTOCOL_VERSION + 1 });

    let pulls = 0;
    let pushes = 0;
    const untouched: Transport = {
      async push() { pushes += 1; return { status: 200, body: { epoch: '', results: [] } }; },
      async pull() { pulls += 1; return { status: 200, body: { epoch: '', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0 } }; },
    };
    const metaBefore = await store.getMeta(META.updateRequired117);
    const old = new SyncEngine(store, untouched, IDENTITY, () => 'no-debe-usarse');
    expect(await old.sync()).toMatchObject({ state: 'update_required', pending: 1, minProtocolVersion: PROTOCOL_VERSION + 1 });
    expect(pulls).toBe(1);
    expect(pushes).toBe(0);
    expect(await store.listPending()).toEqual(before);
    expect(await store.getMeta(META.updateRequired117)).toBe(metaBefore);
    expect(JSON.parse(metaBefore!)).toMatchObject({ minProtocolVersion: PROTOCOL_VERSION + 1 });
  });
});

describe('presentaciones de material con revisión (#611)', () => {
  const materialFields = (presentations: string | null) => ({ name: 'Material ficticio', presentations });

  async function seededMaterial() {
    const store = new MemoryRecordStore();
    const { engine } = linkedEngine(store, async () => revoked);
    await store.applyPullPage([{
      entity: 'material',
      id: 'mat-presentaciones',
      revision: 3,
      seq: 1,
      lastOpId: 'op-remoto',
      updatedBy: 'B2',
      deleted: false,
      fields: materialFields(JSON.stringify([])),
    }], {});
    return { store, engine };
  }

  it('encadena dos cambios pendientes de presentaciones con base y antecedente', async () => {
    const { store, engine } = await seededMaterial();
    const first = await engine.update('material', 'mat-presentaciones', { presentations: JSON.stringify([{ id: 'pre-uno' }]) });
    const second = await engine.update('material', 'mat-presentaciones', { presentations: JSON.stringify([{ id: 'pre-dos' }]) });
    expect(first).toMatchObject({ baseRevision: 3, prevOpId: null });
    expect(second).toMatchObject({ baseRevision: 3, prevOpId: first.opId });
    const pending = await store.listPending();
    expect(pending.map(({ op }) => ({ opId: op.opId, baseRevision: op.baseRevision, prevOpId: op.prevOpId }))).toEqual([
      { opId: first.opId, baseRevision: 3, prevOpId: null },
      { opId: second.opId, baseRevision: 3, prevOpId: first.opId },
    ]);
  });

  it('deja sin revisión los cambios de otros campos y la creación', async () => {
    const { engine } = await seededMaterial();
    const other = await engine.update('material', 'mat-presentaciones', { name: 'Material ficticio actualizado' });
    expect(other.baseRevision).toBeUndefined();
    expect(other.prevOpId).toBeUndefined();
    const created = await engine.create('material', 'mat-nuevo', materialFields(JSON.stringify([])));
    expect(created.baseRevision).toBeUndefined();
    expect(created.prevOpId).toBeUndefined();
  });

  it('protege el lote de Excel cuando cambia presentaciones', async () => {
    const { store, engine } = await seededMaterial();
    const previous = await engine.update('material', 'mat-presentaciones', { presentations: JSON.stringify([{ id: 'pre-uno' }]) });
    await engine.materialBatch117(
      () => [{ id: 'mat-presentaciones', create: false, fields: { presentations: null } }],
      {},
      () => true,
    );
    const pending = await store.listPending();
    expect(pending).toHaveLength(2);
    expect(pending[1]?.op).toMatchObject({
      entity: 'material',
      entityId: 'mat-presentaciones',
      kind: 'update',
      fields: { presentations: null },
      baseRevision: 3,
      prevOpId: previous.opId,
    });
  });

  it('encadena una edición de presentaciones al último op pendiente aunque sea un renombre ordinario', async () => {
    const { store, engine } = await seededMaterial();
    const rename = await engine.update('material', 'mat-presentaciones', { name: 'Material renombrado' });
    expect(rename.baseRevision).toBeUndefined();
    expect(rename.prevOpId).toBeUndefined();
    const listed = await engine.update('material', 'mat-presentaciones', { presentations: JSON.stringify([{ id: 'pre-uno' }]) });
    expect(listed).toMatchObject({ baseRevision: 3, prevOpId: rename.opId });
    const pending = await store.listPending();
    expect(pending.map(({ op }) => ({ kind: op.kind, baseRevision: op.baseRevision, prevOpId: op.prevOpId }))).toEqual([
      { kind: 'update', baseRevision: undefined, prevOpId: undefined },
      { kind: 'update', baseRevision: 3, prevOpId: rename.opId },
    ]);
  });

  it('el lote de Excel de presentaciones usa el último op pendiente aunque sea un renombre ordinario', async () => {
    const { store, engine } = await seededMaterial();
    const rename = await engine.update('material', 'mat-presentaciones', { name: 'Material renombrado' });
    await engine.materialBatch117(
      () => [{ id: 'mat-presentaciones', create: false, fields: { presentations: null } }],
      {},
      () => true,
    );
    const pending = await store.listPending();
    expect(pending).toHaveLength(2);
    expect(pending[0]?.op.opId).toBe(rename.opId);
    expect(pending[0]?.op).toMatchObject({ kind: 'update', fields: { name: 'Material renombrado' } });
    expect(pending[0]?.op.baseRevision).toBeUndefined();
    expect(pending[1]?.op).toMatchObject({
      entity: 'material',
      entityId: 'mat-presentaciones',
      kind: 'update',
      fields: { presentations: null },
      baseRevision: 3,
      prevOpId: rename.opId,
    });
  });

  it('encadena dos ediciones offline sobre un alta local usando la revisión realmente vista', async () => {
    const store = new MemoryRecordStore();
    const { engine } = linkedEngine(store, async () => revoked);
    const created = await engine.create('material', 'mat-local', materialFields(JSON.stringify([{ id: 'pre-cero' }])));
    const first = await engine.update('material', 'mat-local', { presentations: JSON.stringify([{ id: 'pre-uno' }]) });
    const second = await engine.update('material', 'mat-local', { presentations: JSON.stringify([{ id: 'pre-dos' }]) });
    expect(created.baseRevision).toBeUndefined();
    expect(created.prevOpId).toBeUndefined();
    expect(first).toMatchObject({ baseRevision: 0, prevOpId: created.opId });
    expect(second).toMatchObject({ baseRevision: 0, prevOpId: first.opId });
    expect((await store.getRecord('material', 'mat-local'))?.revision).toBe(0);
    const pending = await store.listPending();
    expect(pending.map(({ op }) => ({ opId: op.opId, kind: op.kind, baseRevision: op.baseRevision, prevOpId: op.prevOpId }))).toEqual([
      { opId: created.opId, kind: 'create', baseRevision: undefined, prevOpId: undefined },
      { opId: first.opId, kind: 'update', baseRevision: 0, prevOpId: created.opId },
      { opId: second.opId, kind: 'update', baseRevision: 0, prevOpId: first.opId },
    ]);
  });

  const list = (id: string) => JSON.stringify([{ id }]);

  async function lostAckThenPrefix() {
    const store = new MemoryRecordStore();
    const push = vi.fn<Transport['push']>();
    const transport: Transport = {
      push,
      pull: async () => ({
        status: 200,
        body: { epoch: 'e1', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0 },
      }),
    };
    let ops = 0;
    const engine = new SyncEngine(store, transport, { deviceId: 'dev-a', deviceCode: 'A1' }, () => 'op-local-' + (ops++));
    await store.applyPullPage([{
      entity: 'material',
      id: 'mat-presentaciones',
      revision: 1,
      seq: 1,
      lastOpId: 'op-remoto',
      updatedBy: 'B2',
      deleted: false,
      fields: materialFields(list('pre-inicial')),
    }], {});
    await engine.update('material', 'mat-presentaciones', { presentations: list('pre-p1') });
    await engine.update('material', 'mat-presentaciones', { name: 'Material renombrado' });
    const [p1, rename] = await store.listPending();
    const listB = list('pre-b');
    const authoritative: RemoteRecord = {
      entity: 'material',
      id: 'mat-presentaciones',
      revision: 3,
      seq: 2,
      lastOpId: rename!.op.opId,
      updatedBy: 'A1',
      deleted: false,
      fields: { name: 'Material renombrado', presentations: listB },
    };
    // First push reaches the Worker (P1 conflict, R applied rev3) but its ACK is lost.
    push.mockRejectedValueOnce(new NetworkError());
    expect((await engine.sync()).state).toBe('offline');
    // Retry returns only P1's conflict as a prefix, then the connection drops before R is retried.
    push.mockResolvedValueOnce({
      status: 200,
      body: {
        epoch: 'e1',
        results: [{ opId: p1!.op.opId, status: 'conflict', reason: 'stale_revision', record: authoritative }],
      },
    });
    push.mockRejectedValueOnce(new NetworkError());
    expect((await engine.sync()).state).toBe('offline');
    expect((await store.listPending()).map(({ op }) => op.opId)).toEqual([rename!.op.opId]);
    expect(await store.listConflicts()).toMatchObject([{ opId: p1!.op.opId, op: { opId: p1!.op.opId } }]);
    expect(await store.getRecord('material', 'mat-presentaciones')).toMatchObject({
      revision: 3,
      fields: { name: 'Material renombrado', presentations: listB },
    });
    return { store, engine, rename: rename!.op };
  }

  it.each(['normal', 'batch'] as const)(
    'reconstruye presentaciones autoritativas tras ACK perdido y prefijo (%s)',
    async (mode) => {
      const { store, engine, rename } = await lostAckThenPrefix();
      const listP2 = list('pre-p2');
      let op: Operation;
      if (mode === 'normal') {
        op = await engine.update('material', 'mat-presentaciones', { presentations: listP2 });
      } else {
        await engine.materialBatch117(
          () => [{ id: 'mat-presentaciones', create: false, fields: { presentations: listP2 } }],
          {},
          () => true,
        );
        op = (await store.listPending()).at(-1)!.op;
      }
      expect(op).toMatchObject({
        entity: 'material',
        entityId: 'mat-presentaciones',
        kind: 'update',
        fields: { presentations: listP2 },
        baseRevision: 3,
        prevOpId: rename.opId,
      });
      expect((await store.listPending()).map(({ op }) => op.opId)).toEqual([rename.opId, op.opId]);
    },
  );

  it('conserva un cambio de presentación posterior con su dependencia rechazada', async () => {
    const store = new MemoryRecordStore();
    const push = vi.fn<Transport['push']>();
    const transport: Transport = {
      push,
      pull: async () => ({
        status: 200,
        body: { epoch: 'e1', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0 },
      }),
    };
    let ops = 0;
    const engine = new SyncEngine(store, transport, { deviceId: 'dev-a', deviceCode: 'A1' }, () => 'op-local-' + (ops++));
    await store.applyPullPage([{
      entity: 'material',
      id: 'mat-presentaciones',
      revision: 1,
      seq: 1,
      lastOpId: 'op-remoto',
      updatedBy: 'B2',
      deleted: false,
      fields: materialFields(list('pre-inicial')),
    }], {});
    await engine.update('material', 'mat-presentaciones', { presentations: list('pre-p1') });
    await engine.update('material', 'mat-presentaciones', { presentations: list('pre-p1b') });
    const [p1, next] = await store.listPending();
    expect(next!.op).toMatchObject({ baseRevision: 1, prevOpId: p1!.op.opId });
    const listB = list('pre-b');
    push.mockResolvedValueOnce({
      status: 200,
      body: {
        epoch: 'e1',
        results: [{
          opId: p1!.op.opId,
          status: 'conflict',
          reason: 'stale_revision',
          record: {
            entity: 'material',
            id: 'mat-presentaciones',
            revision: 2,
            seq: 2,
            lastOpId: 'op-b',
            updatedBy: 'B2',
            deleted: false,
            fields: { name: 'Material ficticio', presentations: listB },
          },
        }],
      },
    });
    push.mockRejectedValueOnce(new NetworkError());
    expect((await engine.sync()).state).toBe('offline');
    const pending = await store.listPending();
    expect(pending).toMatchObject([{ op: { opId: next!.op.opId, baseRevision: 1, prevOpId: p1!.op.opId } }]);
    expect(await store.getRecord('material', 'mat-presentaciones')).toMatchObject({
      revision: 2,
      fields: { presentations: listB },
    });
  });

  it.each(['normal', 'batch'] as const)(
    'conserva la base original tras prefijos y deja la lista nueva en conflicto con su parche (%s)',
    async (mode) => {
      const store = new MemoryRecordStore();
      const push = vi.fn<Transport['push']>();
      const transport: Transport = {
        push,
        pull: async () => ({
          status: 200,
          body: { epoch: 'e1', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0 },
        }),
      };
      let ops = 0;
      const engine = new SyncEngine(store, transport, { deviceId: 'dev-a', deviceCode: 'A1' }, () => 'op-local-' + (ops++));
      const material = 'mat-presentaciones';
      const baseFields = { name: 'Material ficticio', notes: 'inicial' };
      await store.applyPullPage([{
        entity: 'material',
        id: material,
        revision: 1,
        seq: 1,
        lastOpId: 'op-remoto',
        updatedBy: 'B2',
        deleted: false,
        fields: { ...baseFields, presentations: list('pre-inicial') },
      }], {});
      const p1 = await engine.update('material', material, { presentations: list('pre-p1') });
      const r1 = await engine.update('material', material, { notes: 'R1' });
      const p2 = await engine.update('material', material, { presentations: list('pre-p2') });
      const r2 = await engine.update('material', material, { notes: 'R2' });
      expect(p1).toMatchObject({ baseRevision: 1, prevOpId: null });
      expect(r1.baseRevision).toBeUndefined();
      expect(p2).toMatchObject({ baseRevision: 1, prevOpId: r1.opId });
      expect(r2.baseRevision).toBeUndefined();
      const authoritative: RemoteRecord = {
        entity: 'material',
        id: material,
        revision: 4,
        seq: 4,
        lastOpId: r2.opId,
        updatedBy: 'A1',
        deleted: false,
        fields: { ...baseFields, notes: 'R2', presentations: list('pre-b') },
      };
      // First push applied R1/R2 and rejected P1/P2, but its ACK was lost.
      push.mockRejectedValueOnce(new NetworkError());
      expect((await engine.sync()).state).toBe('offline');
      // Retry answers only P1's conflict, then only R1's duplicate, then fails before P2/R2.
      push.mockResolvedValueOnce({
        status: 200,
        body: {
          epoch: 'e1',
          results: [{ opId: p1.opId, status: 'conflict', reason: 'stale_revision', record: authoritative }],
        },
      });
      push.mockResolvedValueOnce({
        status: 200,
        body: {
          epoch: 'e1',
          results: [{ opId: r1.opId, status: 'duplicate', record: authoritative }],
        },
      });
      push.mockRejectedValueOnce(new NetworkError());
      expect((await engine.sync()).state).toBe('offline');
      expect((await store.listPending()).map(({ op }) => op.opId)).toEqual([p2.opId, r2.opId]);
      // The second prefix must not keep the elevated server revision while a pending presentation stays.
      expect(await store.getRecord('material', material)).toMatchObject({
        revision: 1,
        fields: { presentations: list('pre-p2'), notes: 'R2' },
      });
      let p3: Operation;
      if (mode === 'normal') {
        p3 = await engine.update('material', material, { presentations: list('pre-p3') });
      } else {
        await engine.materialBatch117(
          () => [{ id: material, create: false, fields: { presentations: list('pre-p3') } }],
          {},
          () => true,
        );
        p3 = (await store.listPending()).at(-1)!.op;
      }
      expect(p3).toMatchObject({ baseRevision: 1, prevOpId: r2.opId });
      push.mockResolvedValueOnce({
        status: 200,
        body: {
          epoch: 'e1',
          results: [
            { opId: p2.opId, status: 'conflict', reason: 'stale_revision', record: authoritative },
            { opId: r2.opId, status: 'duplicate', record: authoritative },
            { opId: p3.opId, status: 'conflict', reason: 'stale_revision', record: authoritative },
          ],
        },
      });
      expect((await engine.sync()).state).toBe('synced');
      expect(await store.listPending()).toEqual([]);
      expect(await store.getRecord('material', material)).toMatchObject({
        revision: 4,
        fields: { presentations: list('pre-b'), notes: 'R2' },
      });
      expect((await store.listConflicts()).find(({ opId }) => opId === p3.opId)).toMatchObject({
        op: { opId: p3.opId, fields: { presentations: list('pre-p3') } },
      });
      // Seeing the remote state with nothing pending allows a new list from the authoritative revision.
      let p4: Operation;
      if (mode === 'normal') {
        p4 = await engine.update('material', material, { presentations: list('pre-p4') });
      } else {
        await engine.materialBatch117(
          () => [{ id: material, create: false, fields: { presentations: list('pre-p4') } }],
          {},
          () => true,
        );
        p4 = (await store.listPending()).at(-1)!.op;
      }
      expect(p4).toMatchObject({ baseRevision: 4, prevOpId: null });
      const accepted: RemoteRecord = {
        ...authoritative,
        revision: 5,
        lastOpId: p4.opId,
        fields: { ...authoritative.fields, presentations: list('pre-p4') },
      };
      push.mockResolvedValueOnce({
        status: 200,
        body: { epoch: 'e1', results: [{ opId: p4.opId, status: 'applied', record: accepted }] },
      });
      expect((await engine.sync()).state).toBe('synced');
      expect(await store.getRecord('material', material)).toMatchObject({
        revision: 5,
        fields: { presentations: list('pre-p4') },
      });
    },
  );

  it('recupera el alta reconocida con una lista pendiente al restaurar una copia anterior al alta', async () => {
    const store = new MemoryRecordStore();
    const push = vi.fn<Transport['push']>();
    const transport: Transport = {
      push,
      pull: async () => ({
        status: 200,
        body: { epoch: 'e2', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0 },
      }),
    };
    let ops = 0;
    const engine = new SyncEngine(store, transport, { deviceId: 'dev-a', deviceCode: 'A1' }, () => 'op-local-' + (ops++));
    const created = await engine.create('material', 'mat-nuevo', materialFields(list('pre-cero')));
    const listed = await engine.update('material', 'mat-nuevo', { presentations: list('pre-uno') });
    expect(listed).toMatchObject({ baseRevision: 0, prevOpId: created.opId });
    const authoritative: RemoteRecord = {
      entity: 'material',
      id: 'mat-nuevo',
      revision: 1,
      seq: 7,
      lastOpId: created.opId,
      updatedBy: 'A1',
      deleted: false,
      fields: materialFields(list('pre-cero')),
    };
    // El alta se reconoce, pero la lista sigue pendiente y la conexión se corta antes de enviarla.
    push.mockResolvedValueOnce({
      status: 200,
      body: { epoch: 'e1', results: [{ opId: created.opId, status: 'applied', record: authoritative }] },
    });
    push.mockRejectedValueOnce(new NetworkError());
    expect((await engine.sync()).state).toBe('offline');
    expect((await store.listPending()).map(({ op }) => op.opId)).toEqual([listed.opId]);
    expect(await store.getRecord('material', 'mat-nuevo')).toMatchObject({
      revision: 0,
      seq: 7,
      fields: { presentations: list('pre-uno') },
    });
    // La copia restaurada es anterior al alta: el material pasa a Recuperados y la lista sale del outbox.
    push.mockResolvedValueOnce({
      status: 409,
      body: { error: 'epoch_changed', epoch: 'e2', restoredAtSeq: 6 },
    });
    expect((await engine.sync()).state).toBe('synced');
    expect(await store.listPending()).toEqual([]);
    expect(JSON.parse((await store.getMeta(META.recovered)) ?? '[]')).toMatchObject([
      { entity: 'material', id: 'mat-nuevo', deleted: false, fields: { presentations: list('pre-uno') } },
    ]);
    expect(push).toHaveBeenCalledTimes(3);
  });
});

describe('#624: guardia de revisión al deshacer', () => {
  const sale = (orderRevision: number, quoteRevision: number): RemoteRecord[] => [
    {
      entity: 'order', id: 'pedido-1', revision: orderRevision, seq: 1, lastOpId: 'op-venta', updatedBy: 'A1',
      deleted: false, fields: { quoteId: 'cotizacion-1' },
    },
    {
      entity: 'quote', id: 'cotizacion-1', revision: quoteRevision, seq: 2, lastOpId: 'op-venta', updatedBy: 'A1',
      deleted: false, fields: { draft117: '{}' },
    },
  ];

  it('rechaza deshacer si el pedido o la cotización cambiaron después del ACK y no encola nada', async () => {
    for (const stale of ['order', 'quote'] as const) {
      const store = new MemoryRecordStore();
      await store.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY });
      const { engine } = linkedEngine(store, async () => revoked);
      await store.applyPullPage(sale(2, 3), {});
      const ack = { orderRevision: 2, quoteRevision: 3 };
      await store.applyPullPage(sale(stale === 'order' ? 4 : 2, stale === 'quote' ? 5 : 3), {});
      const save = vi.spyOn(store, 'saveLocalMutation');
      await expect(engine.reverseCounterSale117({
        orderId: 'pedido-1',
        orderPatch: { state: 'cancelado' },
        payment: { id: 'pago-reversa', fields: {} },
        quote: { id: 'cotizacion-1', fields: {} },
        expectedOrderRevision: ack.orderRevision,
        expectedQuoteRevision: ack.quoteRevision,
      })).rejects.toThrow('La venta o la cotización cambiaron. Revisa el estado antes de deshacer.');
      expect(save).not.toHaveBeenCalled();
      expect(await store.listPending()).toEqual([]);
    }
  });

  it('rechaza deshacer con la misma revisión tras una edición local pendiente y conserva la edición', async () => {
    const store = new MemoryRecordStore();
    await store.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY });
    const { engine } = linkedEngine(store, async () => revoked);
    await store.applyPullPage(sale(2, 3), {});
    const edit = await engine.update('order', 'pedido-1', { scheduledAt: '2026-12-21T10:30:00' });
    expect((await store.getRecord('order', 'pedido-1'))?.revision).toBe(2);
    const pendingBefore = await store.listPending();
    expect(pendingBefore.map(({ op }) => op.opId)).toEqual([edit.opId]);
    const save = vi.spyOn(store, 'saveLocalMutation');
    await expect(engine.reverseCounterSale117({
      orderId: 'pedido-1',
      orderPatch: { state: 'cancelado' },
      payment: { id: 'pago-reversa', fields: {} },
      quote: { id: 'cotizacion-1', fields: {} },
      expectedOrderRevision: 2,
      expectedQuoteRevision: 3,
    })).rejects.toThrow('La venta o la cotización cambiaron. Revisa el estado antes de deshacer.');
    expect(save).not.toHaveBeenCalled();
    expect(await store.listPending()).toEqual(pendingBefore);
    expect(await store.getRecord('order', 'pedido-1')).toMatchObject({
      revision: 2,
      fields: { quoteId: 'cotizacion-1', scheduledAt: '2026-12-21T10:30:00' },
    });
  });
});

describe('#566: recibo club-ack-117 en el commit del push', () => {
  const HOLDER = 'cli-ficticia-a';
  const ALIAS = 'cli-ficticia-b';
  const AUTHOR = 'uid-ficticio';
  const AT = '2026-12-14T18:00:00.000Z';
  const LATER = '2026-12-14T18:30:00.000Z';

  const giftFields = (clientId: string, overrides: Fields = {}): Fields => ({
    createdBy: AUTHOR, createdAt: AT, gift: true, clientId, description: 'Arreglo sorpresa · Club Florece',
    lines: JSON.stringify([{ type: 'ajuste', label: 'Arreglo sorpresa · Club Florece', amountCents: 0, applyFactor: false }]),
    itemsCents: 0, shippingCents: 0, totalCents: 0, modality: 'recoleccion', deliveryDate: '2026-12-16', deliveryTime: '12:00',
    origin: 'propio', state: 'confirmado', stateHistory: '[]', ...overrides,
  });
  const redemptionFields = (clientId: string, giftOrderId: string, overrides: Fields = {}): Fields => ({
    createdBy: AUTHOR, createdAt: AT, clientId, cardNumber: 1, attempt: 1, giftOrderId,
    redeemedAt: AT, redeemedBy: AUTHOR, undoneAt: null, ...overrides,
  });

  async function redeemable(client = ALIAS) {
    const store = new MemoryRecordStore();
    await store.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY, [META.epoch]: 'e1' });
    const push = vi.fn<Transport['push']>();
    const pull = vi.fn<Transport['pull']>(async () => ({
      status: 200,
      body: { epoch: 'e1', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0 },
    }));
    let ops = 0;
    const engine = new SyncEngine(store, { push, pull }, { deviceId: 'canje-566', deviceCode: 'D7' }, () => `canje-566-ack-${++ops}`);
    const redemption = redemptionId(client, 1);
    const gift = giftOrderIdFor(redemption, 1);
    const op = await engine.createRedemptionGift(gift, giftFields(client), {
      id: redemption, kind: 'create', fields: redemptionFields(client, gift),
    });
    return { store, engine, push, pull, op, redemption, gift };
  }

  async function undoable() {
    const store = new MemoryRecordStore();
    await store.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY, [META.epoch]: 'e1', [META.cursor]: '2' });
    const redemption = redemptionId(HOLDER, 1);
    const gift = giftOrderIdFor(redemption, 1);
    const canonicalGiftRecord: RemoteRecord = {
      entity: 'order', id: gift, revision: 2, lastOpId: 'op-regalo', updatedBy: 'A1', seq: 1, deleted: false,
      fields: giftFields(HOLDER),
    };
    const canonicalRedemption: RemoteRecord = {
      entity: 'redemption', id: redemption, revision: 3, lastOpId: 'op-canje', updatedBy: 'A1', seq: 2, deleted: false,
      fields: redemptionFields(HOLDER, gift),
    };
    await store.applyPullPage([canonicalGiftRecord, canonicalRedemption], {});
    const push = vi.fn<Transport['push']>();
    const pull = vi.fn<Transport['pull']>(async () => ({
      status: 200,
      body: { epoch: 'e1', records: [], nextCursor: 2, hasMore: false, folioHighWater: 0 },
    }));
    const engine = new SyncEngine(store, { push, pull }, { deviceId: 'canje-566', deviceCode: 'D7' }, () => 'canje-566-undo');
    const cancelFields: Fields = {
      state: 'cancelado', cancelledAt: LATER,
      stateHistory: JSON.stringify([{ at: LATER, by: AUTHOR, state: 'cancelado' }]),
    };
    const op = await engine.undoRedemption(redemption, { undoneAt: LATER }, { orderId: gift, fields: cancelFields });
    return { store, engine, push, pull, op, redemption, gift, canonicalGiftRecord, canonicalRedemption };
  }

  const appliedGift = (op: Operation, overrides: Partial<RemoteRecord> = {}): RemoteRecord => ({
    entity: 'order', id: op.entityId, revision: 1, lastOpId: op.opId, updatedBy: 'D7', seq: 1, deleted: false,
    fields: { ...op.fields }, ...overrides,
  });

  it('guarda applied bajo el opId exacto aunque el Worker normalice ids y el estado cambie después', async () => {
    const { store, engine, push, pull, op, redemption, gift } = await redeemable(ALIAS);
    const holderRedemption = redemptionId(HOLDER, 1);
    const holderGift = giftOrderIdFor(holderRedemption, 1);
    push.mockResolvedValueOnce({
      status: 200,
      body: {
        epoch: 'e1',
        results: [{
          opId: op.opId, status: 'applied',
          record: {
            entity: 'order', id: holderGift, revision: 1, lastOpId: op.opId, updatedBy: 'D1', seq: 4, deleted: false,
            fields: { ...op.fields, clientId: HOLDER },
          },
          related: [{
            entity: 'redemption', id: holderRedemption, revision: 1, lastOpId: op.opId, updatedBy: 'D1', seq: 5, deleted: false,
            fields: { ...op.redemption!.fields, clientId: HOLDER, giftOrderId: holderGift },
          }],
        }],
      },
    });
    await expect(engine.sync()).resolves.toMatchObject({ state: 'synced', pushed: 1, pending: 0 });
    const saved = JSON.stringify({ [op.opId]: 'applied' });
    expect(await store.getMeta(CLUB_ACK_117)).toBe(saved);
    expect(await store.getMeta(CLUB_ACK_117)).not.toMatch(/cli-ficticia|2026-12-14/);
    expect(await store.getRecord('order', gift)).toMatchObject({ deleted: true });
    expect(await store.getRecord('redemption', redemption)).toMatchObject({ deleted: true });

    pull.mockResolvedValueOnce({
      status: 200,
      body: {
        epoch: 'e1',
        records: [
          {
            entity: 'order', id: holderGift, revision: 3, lastOpId: 'op-otra-sesion', updatedBy: 'D9', seq: 6, deleted: false,
            fields: { ...op.fields, clientId: HOLDER, state: 'entregado', deliveredAt: LATER },
          },
          {
            entity: 'redemption', id: holderRedemption, revision: 2, lastOpId: 'op-otra-sesion', updatedBy: 'D9', seq: 7, deleted: false,
            fields: { ...op.redemption!.fields, clientId: HOLDER, giftOrderId: holderGift, undoneAt: LATER },
          },
        ],
        nextCursor: 7,
        hasMore: false,
        folioHighWater: 0,
      },
    });
    await expect(engine.sync()).resolves.toMatchObject({ state: 'synced' });
    expect(await store.getMeta(CLUB_ACK_117)).toBe(saved);
  });

  it('conserva el opId en duplicate al reintentar aunque otra sesión ya cambió el estado', async () => {
    const { store, engine, push, op, gift } = await redeemable(HOLDER);
    push.mockRejectedValueOnce(new NetworkError());
    await expect(engine.sync()).resolves.toMatchObject({ state: 'offline' });
    expect(await store.getMeta(CLUB_ACK_117)).toBeNull();
    push.mockResolvedValueOnce({
      status: 200,
      body: {
        epoch: 'e1',
        results: [{
          opId: op.opId, status: 'duplicate',
          record: appliedGift(op, {
            id: gift, revision: 4, lastOpId: 'op-otra-sesion', updatedBy: 'D9', seq: 6,
            fields: { ...op.fields, state: 'entregado', deliveredAt: LATER },
          }),
          canonical: [{ entity: 'order', id: gift }, { entity: 'redemption', id: redemptionId(HOLDER, 1) }],
        }],
      },
    });
    await expect(engine.sync()).resolves.toMatchObject({ state: 'synced', pushed: 1, pending: 0 });
    expect(await store.getMeta(CLUB_ACK_117)).toBe(JSON.stringify({ [op.opId]: 'duplicate' }));
  });

  it.each(['applied', 'duplicate'] as const)('guarda %s para deshacer canje bajo su opId', async (status) => {
    const { store, engine, push, op, canonicalGiftRecord, canonicalRedemption } = await undoable();
    push.mockResolvedValueOnce({
      status: 200,
      body: {
        epoch: 'e1',
        results: [{
          opId: op.opId, status,
          record: {
            ...canonicalRedemption, revision: 4, lastOpId: status === 'applied' ? op.opId : 'op-otra-sesion',
            updatedBy: 'D7', fields: { ...canonicalRedemption.fields, undoneAt: LATER },
          },
          related: [{
            ...canonicalGiftRecord, revision: 3, lastOpId: op.opId, updatedBy: 'D7', seq: 3,
            fields: { ...canonicalGiftRecord.fields, ...(op.giftCancel?.fields ?? {}) },
          }],
        }],
      },
    });
    await expect(engine.sync()).resolves.toMatchObject({ state: 'synced', pushed: 1, pending: 0 });
    expect(await store.getMeta(CLUB_ACK_117)).toBe(JSON.stringify({ [op.opId]: status }));
  });

  it.each(['jardin_incompleto', PRESENTATIONS_HOLD_REASON])('no guarda recibo cuando el canje recibe %s', async (reason) => {
    const { store, engine, push, op } = await redeemable(HOLDER);
    push.mockResolvedValueOnce({
      status: 200,
      body: { epoch: 'e1', results: [{ opId: op.opId, status: 'invalid', reason, record: null }] },
    });
    const report = await engine.sync();
    if (reason === PRESENTATIONS_HOLD_REASON) {
      expect(report).toMatchObject({ state: 'synced', pending: 1 });
    } else {
      expect(report).toMatchObject({ state: 'synced', failed: 1, pending: 0 });
    }
    expect(await store.getMeta(CLUB_ACK_117)).toBeNull();
  });

  it('trata el hold del canje como recuperable y conserva la cola y sus dependientes sin recibo', async () => {
    const { store, engine, push, op, gift } = await redeemable(HOLDER);
    const dependent = await engine.update('order', gift, { notes: 'Nota ficticia' });
    push.mockResolvedValueOnce({
      status: 200,
      body: { epoch: 'e1', results: [{ opId: op.opId, status: 'invalid', reason: CLUB_REDEMPTION_HOLD_REASON, record: null }] },
    });
    await expect(engine.sync()).resolves.toMatchObject({ state: 'synced', failed: 0, pending: 2 });
    expect(push).toHaveBeenCalledTimes(1);
    expect(push.mock.calls[0]![0].ops.map(({ opId }) => opId)).toEqual([op.opId]);
    expect(await store.listFailed()).toEqual([]);
    expect((await store.listPending()).map(({ op: pending }) => pending.opId)).toEqual([op.opId, dependent.opId]);
    expect(await store.getMeta(CLUB_ACK_117)).toBeNull();
  });

  it('no guarda recibo cuando se rechaza deshacer canje', async () => {
    const { store, engine, push, op, canonicalRedemption } = await undoable();
    push.mockResolvedValueOnce({
      status: 200,
      body: {
        epoch: 'e1',
        results: [{ opId: op.opId, status: 'invalid', reason: 'regalo_entregado', record: canonicalRedemption }],
      },
    });
    await expect(engine.sync()).resolves.toMatchObject({ state: 'synced', failed: 1, pending: 0 });
    expect(await store.getMeta(CLUB_ACK_117)).toBeNull();
  });

  it('fusiona recibos previos y conserva solo los 64 más recientes', async () => {
    const { store, engine, push, op } = await redeemable(HOLDER);
    const previous = Object.fromEntries(Array.from({ length: 64 }, (_, index) => [
      `op-viejo-${index}`, index % 2 === 0 ? 'applied' : 'duplicate',
    ]));
    await store.setMeta({ [CLUB_ACK_117]: JSON.stringify(previous) });
    push.mockResolvedValueOnce({
      status: 200,
      body: {
        epoch: 'e1',
        results: [{ opId: op.opId, status: 'applied', record: appliedGift(op) }],
      },
    });
    await expect(engine.sync()).resolves.toMatchObject({ state: 'synced', pushed: 1, pending: 0 });
    const saved = JSON.parse((await store.getMeta(CLUB_ACK_117))!) as Record<string, string>;
    expect(Object.keys(saved)).toHaveLength(64);
    expect(saved['op-viejo-0']).toBeUndefined();
    expect(saved['op-viejo-1']).toBe('duplicate');
    expect(saved[op.opId]).toBe('applied');
  });

  it('invalida los recibos al cambiar la época', async () => {
    const { store, engine, push, pull, op } = await redeemable(HOLDER);
    push.mockResolvedValueOnce({
      status: 200,
      body: { epoch: 'e1', results: [{ opId: op.opId, status: 'applied', record: appliedGift(op) }] },
    });
    await expect(engine.sync()).resolves.toMatchObject({ state: 'synced', pushed: 1, pending: 0 });
    expect(await store.getMeta(CLUB_ACK_117)).toBe(JSON.stringify({ [op.opId]: 'applied' }));

    pull.mockResolvedValueOnce({
      status: 409,
      body: { error: 'epoch_changed', epoch: 'e2', restoredAtSeq: 0 },
    }).mockResolvedValueOnce({
      status: 200,
      body: { epoch: 'e2', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0 },
    });
    await expect(engine.sync()).resolves.toMatchObject({ state: 'synced', epochChanged: true });
    expect(await store.getMeta(META.epoch)).toBe('e2');
    expect(await store.getMeta(CLUB_ACK_117)).toBeNull();
  });

  it('no persiste el recibo si la época del almacén cambia antes del commit', async () => {
    const { store, engine, push, op } = await redeemable(HOLDER);
    push.mockImplementationOnce(async () => {
      await store.setMeta({ [META.epoch]: 'e2' });
      return {
        status: 200,
        body: { epoch: 'e2', results: [{ opId: op.opId, status: 'applied', record: appliedGift(op) }] },
      };
    });
    await engine.sync();
    expect(await store.getMeta(CLUB_ACK_117)).toBeNull();
  });

  it('invalida los recibos al limpiar el almacén por revocación', async () => {
    const { store, engine, push, pull, op } = await redeemable(HOLDER);
    push.mockResolvedValueOnce({
      status: 200,
      body: { epoch: 'e1', results: [{ opId: op.opId, status: 'applied', record: appliedGift(op) }] },
    });
    await expect(engine.sync()).resolves.toMatchObject({ state: 'synced', pushed: 1, pending: 0 });
    expect(await store.getMeta(CLUB_ACK_117)).toBe(JSON.stringify({ [op.opId]: 'applied' }));
    pull.mockResolvedValueOnce({ status: 401, body: { error: 'device_revoked' } });
    await expect(engine.sync()).resolves.toMatchObject({ state: 'revoked' });
    expect(await store.getMeta(CLUB_ACK_117)).toBeNull();
  });
});
