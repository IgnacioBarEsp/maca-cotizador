import { describe, expect, it, vi } from 'vitest';
import { META, SyncEngine, type Transport } from '../src/protocol/engine';
import { MemoryRecordStore } from '../src/protocol/memory-store';
import { PRESENTATIONS_HOLD_REASON, PUSH_BATCH_LIMIT, type Operation, type PushResponse, type RemoteRecord } from '../src/protocol/types';

describe('#615: presentaciones retenidas por el Worker sin llenar Failed', () => {
  const IDENTITY = { deviceId: 'dev-615', deviceCode: 'D6' };
  const MATERIAL_ID = 'mat-presentaciones';
  const list = (id: string) => JSON.stringify([{ id }]);
  const materialFields = (presentations: string | null) => ({ name: 'Material ficticio', presentations });
  const price = (value: number) => JSON.stringify([{ id: 'factor-uno', value }]);
  const shelf = (n: number) => JSON.stringify({
    v: 1,
    modes: Array.from({ length: n }, (_, index) => [index, 'Manual']),
    counts: [],
    bought: [],
  });

  const initialMaterial: RemoteRecord = {
    entity: 'material',
    id: MATERIAL_ID,
    revision: 1,
    seq: 1,
    lastOpId: 'op-remoto',
    updatedBy: 'B2',
    deleted: false,
    fields: materialFields(list('pre-inicial')),
  };

  const initialSetting: RemoteRecord = {
    entity: 'setting',
    id: 'global',
    revision: 2,
    seq: 2,
    lastOpId: 'op-ajuste',
    updatedBy: 'B2',
    deleted: false,
    fields: { pricingMode: 'factor', factors: price(1), shelf117: shelf(0), dates117: JSON.stringify([]) },
  };

  async function seeded() {
    const store = new MemoryRecordStore();
    await store.applyPullPage([initialMaterial, initialSetting], {});
    const push = vi.fn<Transport['push']>();
    const pull = vi.fn<Transport['pull']>().mockResolvedValue({
      status: 200,
      body: { epoch: '', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0 },
    });
    const transport: Transport = { push, pull };
    let ops = 0;
    const engine = new SyncEngine(store, transport, IDENTITY, () => `op-615-${++ops}`);
    return { store, engine, push, pull };
  }

  const held = (op: Operation) => ({
    opId: op.opId,
    status: 'invalid' as const,
    reason: PRESENTATIONS_HOLD_REASON,
    record: null,
  });

  it('retiene la presentación, no repite la ficha en el pase y sigue con el precio ordinario antes del pull', async () => {
    const { store, engine, push, pull } = await seeded();
    const presentation = await engine.update('material', MATERIAL_ID, { presentations: list('pre-local') });
    const priceOp = await engine.update('setting', 'global', { factors: price(9) });
    const appliedPrice: RemoteRecord = {
      ...initialSetting,
      revision: 3,
      seq: 3,
      lastOpId: priceOp.opId,
      updatedBy: 'D6',
      fields: { ...initialSetting.fields, ...priceOp.fields },
    };
    // El Worker responde solo el prefijo retenido; el precio ordinario sigue en la misma pasada.
    push.mockResolvedValueOnce({
      status: 200,
      body: { epoch: '', results: [held(presentation)] },
    });
    push.mockResolvedValueOnce({
      status: 200,
      body: { epoch: '', results: [{ opId: priceOp.opId, status: 'applied', record: appliedPrice }] },
    });

    expect(await engine.sync()).toMatchObject({ state: 'synced', failed: 0, pushed: 1, pending: 1 });
    expect(push).toHaveBeenCalledTimes(2);
    expect(push.mock.calls[0]![0].ops.map(({ opId }) => opId)).toEqual([presentation.opId, priceOp.opId]);
    expect(push.mock.calls[1]![0].ops.map(({ opId }) => opId)).toEqual([priceOp.opId]);
    expect(pull).toHaveBeenCalledTimes(1);

    expect(await store.listFailed()).toEqual([]);
    expect(await store.listPending()).toMatchObject([{
      op: { opId: presentation.opId, fields: { presentations: list('pre-local') } },
    }]);
    expect(await store.getRecord('material', MATERIAL_ID)).toMatchObject({
      revision: 1,
      fields: materialFields(list('pre-local')),
    });
    expect(await store.getRecord('setting', 'global')).toMatchObject({
      revision: 3,
      fields: { factors: price(9) },
    });
    expect(await store.getMeta(META.syncState)).toBeNull();
  });

  it.each(['applied', 'duplicate'] as const)(
    'reintenta en el siguiente pase y procesa %s como una op normal',
    async (status) => {
      const { store, engine, push } = await seeded();
      const presentation = await engine.update('material', MATERIAL_ID, { presentations: list('pre-local') });
      push.mockResolvedValueOnce({
        status: 200,
        body: { epoch: '', results: [held(presentation)] },
      });
      await expect(engine.sync()).resolves.toMatchObject({ state: 'synced', failed: 0, pending: 1 });
      expect(await store.listFailed()).toEqual([]);

      const resolvedRecord: RemoteRecord = status === 'applied'
        ? {
            ...initialMaterial,
            revision: 2,
            seq: 3,
            lastOpId: presentation.opId,
            updatedBy: 'D6',
            fields: materialFields(list('pre-local')),
          }
        : {
            ...initialMaterial,
            revision: 2,
            seq: 3,
            lastOpId: 'op-otro',
            fields: materialFields(list('pre-remoto')),
          };
      push.mockResolvedValueOnce({
        status: 200,
        body: { epoch: '', results: [{ opId: presentation.opId, status, record: resolvedRecord }] },
      });

      await expect(engine.sync()).resolves.toMatchObject({ state: 'synced', failed: 0, pushed: 1, pending: 0 });
      expect(push).toHaveBeenCalledTimes(2);
      expect(push.mock.calls[1]![0].ops.map(({ opId }) => opId)).toEqual([presentation.opId]);
      expect(await store.listPending()).toEqual([]);
      expect(await store.listFailed()).toEqual([]);
      expect(await store.getRecord('material', MATERIAL_ID)).toMatchObject({
        revision: 2,
        seq: 3,
        lastOpId: resolvedRecord.lastOpId,
        fields: resolvedRecord.fields,
      });
    },
  );

  function serverPush(initial: RemoteRecord): Transport['push'] {
    let revision = initial.revision;
    let seq = initial.seq;
    let fields = { ...initial.fields };
    return async ({ ops }) => {
      const results: PushResponse['results'] = ops.map((op) => {
        if (Object.hasOwn(op.fields, 'shelf117')) return held(op);
        revision += 1;
        seq += 1;
        fields = { ...fields, ...op.fields };
        return {
          opId: op.opId,
          status: 'applied' as const,
          record: {
            ...initial,
            revision,
            seq,
            lastOpId: op.opId,
            updatedBy: IDENTITY.deviceCode,
            fields,
          },
        };
      });
      return { status: 200, body: { epoch: '', results } };
    };
  }

  function materialServer(options: { holdPresentations: boolean; createStatus?: 'applied' | 'duplicate' }): Transport['push'] {
    let seq = initialSetting.seq;
    const records = new Map<string, RemoteRecord>();
    return async ({ ops }) => {
      const results: PushResponse['results'] = ops.map((op) => {
        if (options.holdPresentations && op.entity === 'material' && Object.hasOwn(op.fields, 'presentations')) {
          return held(op);
        }
        const key = `${op.entity}:${op.entityId}`;
        const current = records.get(key);
        if (op.kind === 'create') {
          seq += 1;
          const record: RemoteRecord = {
            entity: op.entity,
            id: op.entityId,
            revision: 1,
            seq,
            lastOpId: op.opId,
            updatedBy: IDENTITY.deviceCode,
            deleted: false,
            fields: { ...op.fields },
          };
          records.set(key, record);
          return { opId: op.opId, status: options.createStatus ?? 'applied', record };
        }
        if (!current || current.deleted) {
          return { opId: op.opId, status: 'gone', record: null };
        }
        seq += 1;
        const record: RemoteRecord = op.kind === 'delete'
          ? { ...current, revision: current.revision + 1, seq, lastOpId: op.opId, updatedBy: IDENTITY.deviceCode, deleted: true, fields: {} }
          : { ...current, revision: current.revision + 1, seq, lastOpId: op.opId, updatedBy: IDENTITY.deviceCode, fields: { ...current.fields, ...op.fields } };
        records.set(key, record);
        return { opId: op.opId, status: 'applied', record };
      });
      return { status: 200, body: { epoch: '', results } };
    };
  }

  it('#621: >= PUSH_BATCH_LIMIT shelf117 retenidos no frenan pricing/dates de setting:global ni pierden la cola shelf', async () => {
    const { store, engine, push, pull } = await seeded();
    const shelfCount = PUSH_BATCH_LIMIT + 2;
    const shelfOps: Operation[] = [];
    for (let index = 1; index <= shelfCount; index += 1) {
      shelfOps.push(await engine.update('setting', 'global', { shelf117: shelf(index) }));
    }
    const priceOp = await engine.update('setting', 'global', { factors: price(9) });
    const datesOp = await engine.update('setting', 'global', { dates117: JSON.stringify(['2026-12-25']) });
    expect(priceOp.prevOpId).toBe(shelfOps.at(-1)!.opId);
    expect(datesOp.prevOpId).toBe(priceOp.opId);

    push.mockImplementation(serverPush(initialSetting));

    expect(await engine.sync()).toMatchObject({ state: 'synced', failed: 0, pushed: 2, pending: shelfCount });
    expect(push).toHaveBeenCalledTimes(2);
    expect(push.mock.calls[0]![0].ops.map(({ opId }) => opId))
      .toEqual(shelfOps.slice(0, PUSH_BATCH_LIMIT).map(({ opId }) => opId));
    // La cola shelf dependiente que sobrevive al límite no salta delante del hold; pricing/dates sí avanzan.
    expect(push.mock.calls[1]![0].ops).toEqual([priceOp, datesOp]);
    expect(push.mock.calls[1]![0].ops[0]).toMatchObject({
      baseRevision: priceOp.baseRevision,
      prevOpId: priceOp.prevOpId,
    });
    expect(push.mock.calls[1]![0].ops[1]).toMatchObject({
      baseRevision: datesOp.baseRevision,
      prevOpId: datesOp.prevOpId,
    });
    expect(pull).toHaveBeenCalledTimes(1);

    expect(await store.listFailed()).toEqual([]);
    const pending = await store.listPending();
    expect(pending.map(({ op }) => op.opId)).toEqual(shelfOps.map(({ opId }) => opId));
    expect(pending.map(({ op }) => op)).toEqual(shelfOps);
    expect(await store.getRecord('setting', 'global')).toMatchObject({
      revision: 4,
      seq: 4,
      lastOpId: datesOp.opId,
      updatedBy: IDENTITY.deviceCode,
      fields: {
        ...initialSetting.fields,
        shelf117: shelf(shelfCount),
        ...priceOp.fields,
        ...datesOp.fields,
      },
    });
  });

  it('#621: create material con presentaciones retenido no envía su update dependiente y ambos quedan pendientes', async () => {
    const { store, engine, push, pull } = await seeded();
    const create = await engine.create('material', 'mat-nuevo', materialFields(list('pre-local')));
    const update = await engine.update('material', 'mat-nuevo', { unit: 'kg' });
    push.mockImplementation(materialServer({ holdPresentations: true }));

    expect(await engine.sync()).toMatchObject({ state: 'synced', failed: 0, gone: 0, pending: 2 });
    expect(push).toHaveBeenCalledTimes(1);
    expect(push.mock.calls[0]![0].ops).toEqual([create]);
    expect(pull).toHaveBeenCalledTimes(1);
    expect(await store.listFailed()).toEqual([]);
    expect((await store.listPending()).map(({ op }) => op)).toEqual([create, update]);
    expect(await store.getRecord('material', 'mat-nuevo')).toMatchObject({
      revision: 0,
      fields: { ...create.fields, ...update.fields },
    });
  });

  it('#621: create material con presentaciones retenido tampoco envía su delete dependiente', async () => {
    const { store, engine, push } = await seeded();
    const create = await engine.create('material', 'mat-nuevo', materialFields(list('pre-local')));
    const remove = await engine.remove('material', 'mat-nuevo');
    push.mockImplementation(materialServer({ holdPresentations: true }));

    expect(await engine.sync()).toMatchObject({ state: 'synced', failed: 0, gone: 0, pending: 2 });
    expect(push).toHaveBeenCalledTimes(1);
    expect(push.mock.calls[0]![0].ops).toEqual([create]);
    expect(await store.listFailed()).toEqual([]);
    expect((await store.listPending()).map(({ op }) => op)).toEqual([create, remove]);
  });

  it.each(['applied', 'duplicate'] as const)(
    '#621: create material con presentaciones %s reanuda su update en el mismo pase con la op original',
    async (createStatus) => {
      const { store, engine, push, pull } = await seeded();
      const create = await engine.create('material', 'mat-nuevo', materialFields(list('pre-local')));
      const update = await engine.update('material', 'mat-nuevo', { unit: 'kg' });
      push.mockImplementation(materialServer({ holdPresentations: false, createStatus }));

      expect(await engine.sync()).toMatchObject({ state: 'synced', failed: 0, gone: 0, pushed: 2, pending: 0 });
      expect(push).toHaveBeenCalledTimes(2);
      expect(push.mock.calls[0]![0].ops).toEqual([create]);
      expect(push.mock.calls[1]![0].ops).toEqual([update]);
      expect(pull).toHaveBeenCalledTimes(1);
      expect(await store.listFailed()).toEqual([]);
      expect(await store.listPending()).toEqual([]);
      expect(await store.getRecord('material', 'mat-nuevo')).toMatchObject({
        revision: 2,
        seq: 4,
        lastOpId: update.opId,
        updatedBy: IDENTITY.deviceCode,
        fields: { ...create.fields, ...update.fields },
      });
    },
  );

  it('#621: create material con presentaciones aplicado reanuda su delete en el mismo pase', async () => {
    const { store, engine, push } = await seeded();
    const create = await engine.create('material', 'mat-nuevo', materialFields(list('pre-local')));
    const remove = await engine.remove('material', 'mat-nuevo');
    push.mockImplementation(materialServer({ holdPresentations: false }));

    expect(await engine.sync()).toMatchObject({ state: 'synced', failed: 0, gone: 0, pushed: 2, pending: 0 });
    expect(push).toHaveBeenCalledTimes(2);
    expect(push.mock.calls[0]![0].ops).toEqual([create]);
    expect(push.mock.calls[1]![0].ops).toEqual([remove]);
    expect(await store.listFailed()).toEqual([]);
    expect(await store.listPending()).toEqual([]);
  });

  it('#621: create material normal conserva create y update en el mismo lote', async () => {
    const { store, engine, push, pull } = await seeded();
    const create = await engine.create('material', 'mat-normal', { name: 'Material normal' });
    const update = await engine.update('material', 'mat-normal', { unit: 'kg' });
    push.mockImplementation(materialServer({ holdPresentations: true }));

    expect(await engine.sync()).toMatchObject({ state: 'synced', failed: 0, gone: 0, pushed: 2, pending: 0 });
    expect(push).toHaveBeenCalledTimes(1);
    expect(push.mock.calls[0]![0].ops).toEqual([create, update]);
    expect(pull).toHaveBeenCalledTimes(1);
    expect(await store.listPending()).toEqual([]);
    expect(await store.getRecord('material', 'mat-normal')).toMatchObject({
      revision: 2,
      seq: 4,
      lastOpId: update.opId,
      updatedBy: IDENTITY.deviceCode,
      fields: { ...create.fields, ...update.fields },
    });
  });

  it('#621: un ACK independiente en el mismo lote respeta la proyección y la cola shelf dependiente', async () => {
    const { store, engine, push, pull } = await seeded();
    const shelf1 = await engine.update('setting', 'global', { shelf117: shelf(1) });
    const shelf2 = await engine.update('setting', 'global', { shelf117: shelf(2) });
    const priceOp = await engine.update('setting', 'global', { factors: price(9) });
    const datesOp = await engine.update('setting', 'global', { dates117: JSON.stringify(['2026-12-25']) });
    expect(shelf2.prevOpId).toBe(shelf1.opId);
    expect(priceOp.prevOpId).toBe(shelf2.opId);
    expect(datesOp.prevOpId).toBe(priceOp.opId);

    push.mockImplementation(serverPush(initialSetting));

    expect(await engine.sync()).toMatchObject({ state: 'synced', failed: 0, pushed: 2, pending: 2 });
    expect(push).toHaveBeenCalledTimes(1);
    expect(push.mock.calls[0]![0].ops).toEqual([shelf1, shelf2, priceOp, datesOp]);
    expect(pull).toHaveBeenCalledTimes(1);

    expect(await store.listFailed()).toEqual([]);
    expect((await store.listPending()).map(({ op }) => op)).toEqual([shelf1, shelf2]);
    expect(await store.getRecord('setting', 'global')).toMatchObject({
      revision: 4,
      seq: 4,
      lastOpId: datesOp.opId,
      fields: {
        ...initialSetting.fields,
        shelf117: shelf(2),
        ...priceOp.fields,
        ...datesOp.fields,
      },
    });
  });
});
