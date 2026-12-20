import { describe, expect, it, vi } from 'vitest';
import { META, SyncEngine, type Transport } from '../src/protocol/engine';
import { MemoryRecordStore } from '../src/protocol/memory-store';
import { PRESENTATIONS_HOLD_REASON, type Fields, type OpResult, type Operation, type RemoteRecord } from '../src/protocol/types';

describe('#621: pull no congela setting:global cuando shelf117 sigue pendiente por hold', () => {
  const IDENTITY = { deviceId: 'dev-621', deviceCode: 'D6' };
  const factors = (value: number) => JSON.stringify([{ id: 'factor-uno', value }]);
  const shelf = (id: string) => JSON.stringify([{ id }]);

  const initialSetting: RemoteRecord = {
    entity: 'setting',
    id: 'global',
    revision: 2,
    seq: 2,
    lastOpId: 'op-ajuste',
    updatedBy: 'B2',
    deleted: false,
    fields: { pricingMode: 'factor', factors: factors(1), shelf117: shelf('pre-uno') },
  };

  async function seeded() {
    const store = new MemoryRecordStore();
    await store.applyPullPage([initialSetting], {
      [META.epoch]: 'ep-621',
      [META.cursor]: '2',
      [META.folioServerHigh]: '2',
    });
    const push = vi.fn<Transport['push']>();
    const pull = vi.fn<Transport['pull']>().mockResolvedValue({
      status: 200,
      body: { epoch: 'ep-621', records: [], nextCursor: 2, hasMore: false, folioHighWater: 2 },
    });
    const transport: Transport = { push, pull };
    let ops = 0;
    const engine = new SyncEngine(store, transport, IDENTITY, () => `op-621-${++ops}`);
    return { store, engine, push, pull };
  }

  const held = (op: Operation) => ({
    opId: op.opId,
    status: 'invalid' as const,
    reason: PRESENTATIONS_HOLD_REASON,
    record: null,
  });

  it('aplica factors remotos frescos y conserva shelf117 local, cola, bases/prev y cursor', async () => {
    const { store, engine, push, pull } = await seeded();
    const firstShelf = await engine.update('setting', 'global', { shelf117: shelf('local-dos') });
    const secondShelf = await engine.update('setting', 'global', { shelf117: shelf('local-tres') });
    expect(firstShelf.baseRevision).toBe(2);
    expect(secondShelf).toMatchObject({ baseRevision: 2, prevOpId: firstShelf.opId });
    const pendingBefore = await store.listPending();
    expect(pendingBefore.map(({ op }) => op.opId)).toEqual([firstShelf.opId, secondShelf.opId]);

    push.mockResolvedValueOnce({
      status: 200,
      body: { epoch: 'ep-621', results: [held(firstShelf), held(secondShelf)] },
    });
    const remote: RemoteRecord = {
      ...initialSetting,
      revision: 3,
      seq: 5,
      lastOpId: 'op-remoto-factors',
      updatedBy: 'B3',
      fields: { pricingMode: 'factor', factors: factors(9), shelf117: shelf('remoto-cuatro') },
    };
    pull.mockResolvedValueOnce({
      status: 200,
      body: { epoch: 'ep-621', records: [remote], nextCursor: 7, hasMore: false, folioHighWater: 7 },
    });

    await expect(engine.sync()).resolves.toMatchObject({
      state: 'synced',
      pushed: 0,
      failed: 0,
      conflicts: 0,
      pulled: 1,
      pending: 2,
    });
    expect(push).toHaveBeenCalledTimes(1);
    expect(pull).toHaveBeenCalledTimes(1);
    expect(pull).toHaveBeenCalledWith(2, 'ep-621');

    expect(await store.listPending()).toEqual(pendingBefore);
    expect((await store.listPending())[0]!.op).toMatchObject({
      opId: firstShelf.opId,
      kind: 'update',
      fields: { shelf117: shelf('local-dos') },
      baseRevision: 2,
      prevOpId: null,
    });
    expect((await store.listPending())[1]!.op).toMatchObject({
      opId: secondShelf.opId,
      kind: 'update',
      fields: { shelf117: shelf('local-tres') },
      baseRevision: 2,
      prevOpId: firstShelf.opId,
    });
    expect(await store.getRecord('setting', 'global')).toEqual({
      entity: 'setting',
      id: 'global',
      revision: 3,
      seq: 5,
      lastOpId: 'op-remoto-factors',
      updatedBy: 'B3',
      deleted: false,
      fields: { pricingMode: 'factor', factors: factors(9), shelf117: shelf('local-tres') },
    });
    expect(await store.getMeta(META.cursor)).toBe('7');
    expect(await store.getMeta(META.epoch)).toBe('ep-621');
    expect(await store.getMeta(META.folioServerHigh)).toBe('7');
    expect(await store.getMeta(META.syncState)).toBeNull();
    expect(await store.listFailed()).toEqual([]);
    expect(await store.listConflicts()).toEqual([]);
  });

  it('no convierte un tombstone remoto en ficha viva ni pierde el shelf pendiente', async () => {
    const { store, engine, push, pull } = await seeded();
    const shelfOp = await engine.update('setting', 'global', { shelf117: shelf('local-dos') });
    const pendingBefore = await store.listPending();
    push.mockResolvedValueOnce({
      status: 200,
      body: { epoch: 'ep-621', results: [held(shelfOp)] },
    });
    const removed: RemoteRecord = {
      entity: 'setting',
      id: 'global',
      revision: 3,
      seq: 6,
      lastOpId: 'op-remoto-borra',
      updatedBy: 'B3',
      deleted: true,
      fields: {},
    };
    pull.mockResolvedValueOnce({
      status: 200,
      body: { epoch: 'ep-621', records: [removed], nextCursor: 8, hasMore: false, folioHighWater: 8 },
    });

    await expect(engine.sync()).resolves.toMatchObject({ state: 'synced', failed: 0, pending: 1 });
    expect(await store.listPending()).toEqual(pendingBefore);
    expect(await store.getRecord('setting', 'global')).toEqual({
      ...initialSetting,
      fields: { ...initialSetting.fields, shelf117: shelf('local-dos') },
    });
    expect(await store.getMeta(META.cursor)).toBe('8');
  });

  it('no reconcilia si lo pendiente toca además otro campo de setting', async () => {
    const { store, engine, push, pull } = await seeded();
    const mixedOp = await engine.update('setting', 'global', {
      factors: factors(5),
      shelf117: shelf('local-mixto'),
    });
    const pendingBefore = await store.listPending();
    push.mockResolvedValueOnce({
      status: 200,
      body: { epoch: 'ep-621', results: [held(mixedOp)] },
    });
    const remote: RemoteRecord = {
      ...initialSetting,
      revision: 3,
      seq: 7,
      lastOpId: 'op-remoto-factors',
      updatedBy: 'B3',
      fields: { pricingMode: 'factor', factors: factors(9), shelf117: shelf('remoto-cuatro') },
    };
    pull.mockResolvedValueOnce({
      status: 200,
      body: { epoch: 'ep-621', records: [remote], nextCursor: 9, hasMore: false, folioHighWater: 9 },
    });

    await expect(engine.sync()).resolves.toMatchObject({ state: 'synced', failed: 0, pending: 1, pulled: 0 });
    expect(await store.listPending()).toEqual(pendingBefore);
    expect(await store.getRecord('setting', 'global')).toMatchObject({
      revision: 2,
      fields: { pricingMode: 'factor', factors: factors(5), shelf117: shelf('local-mixto') },
    });
    expect(await store.getMeta(META.cursor)).toBe('9');
  });

  it('A2 encolada tras el pull conserva base/prev de A1 y ambos chocan por CAS contra los datos de B', async () => {
    const copy = (record: RemoteRecord): RemoteRecord => ({ ...record, fields: { ...record.fields } });
    let server = copy(initialSetting);
    let hold = true;
    const applied = new Set<string>();
    const decisions: Array<{ opId: string; outcome: 'held' | 'applied' | 'conflict' | 'invalid'; chained: boolean }> = [];
    const actorOf = (deviceId: string) => deviceId === IDENTITY.deviceId ? IDENTITY.deviceCode : null;

    const push = vi.fn<Transport['push']>(async ({ ops }) => {
      const results: OpResult[] = [];
      for (const op of ops) {
        const actor = actorOf(op.deviceId);
        if (!actor || op.entity !== 'setting' || op.entityId !== 'global' || op.kind !== 'update') {
          results.push({ opId: op.opId, status: 'invalid', reason: 'bad_request', record: copy(server) });
          decisions.push({ opId: op.opId, outcome: 'invalid', chained: false });
          continue;
        }
        if (hold) {
          results.push({ opId: op.opId, status: 'invalid', reason: PRESENTATIONS_HOLD_REASON, record: copy(server) });
          decisions.push({ opId: op.opId, outcome: 'held', chained: false });
          continue;
        }
        const needsCas = Object.hasOwn(op.fields, 'shelf117')
          || Object.hasOwn(op.fields, 'factors') || Object.hasOwn(op.fields, 'pricingMode');
        if (!needsCas || !Number.isSafeInteger(op.baseRevision) || (op.baseRevision ?? -1) < 0) {
          results.push({ opId: op.opId, status: 'invalid', reason: 'missing_revision', record: copy(server) });
          decisions.push({ opId: op.opId, outcome: 'invalid', chained: false });
          continue;
        }
        // CAS del Worker: base vigente o cadena cuyo predecesor sí quedó aplicado en el servidor.
        const chained = op.prevOpId != null
          && applied.has(op.prevOpId)
          && server.lastOpId === op.prevOpId
          && server.updatedBy === actor;
        if (server.revision !== op.baseRevision && !chained) {
          results.push({ opId: op.opId, status: 'conflict', reason: 'stale_revision', record: copy(server) });
          decisions.push({ opId: op.opId, outcome: 'conflict', chained });
          continue;
        }
        server = {
          ...server,
          revision: server.revision + 1,
          seq: server.seq + 1,
          lastOpId: op.opId,
          updatedBy: actor,
          fields: { ...server.fields, ...op.fields },
        };
        applied.add(op.opId);
        results.push({ opId: op.opId, status: 'applied', record: copy(server) });
        decisions.push({ opId: op.opId, outcome: 'applied', chained });
      }
      return { status: 200, body: { epoch: 'ep-621', results } };
    });
    const pull = vi.fn<Transport['pull']>(async (cursor, epoch) => {
      const hasNew = server.seq > cursor;
      return {
        status: 200,
        body: {
          epoch,
          records: hasNew ? [copy(server)] : [],
          nextCursor: hasNew ? server.seq : cursor,
          hasMore: false,
          folioHighWater: Math.max(2, server.seq),
        },
      };
    });
    const writeByB = (patch: Fields) => {
      server = {
        ...server,
        revision: server.revision + 1,
        seq: server.seq + 1,
        lastOpId: 'op-b-stock-precio',
        updatedBy: 'B',
        fields: { ...server.fields, ...patch },
      };
    };

    const store = new MemoryRecordStore();
    await store.applyPullPage([copy(initialSetting)], {
      [META.epoch]: 'ep-621',
      [META.cursor]: '2',
      [META.folioServerHigh]: '2',
    });
    let ops = 0;
    const engine = new SyncEngine(store, { push, pull }, IDENTITY, () => `op-621-reg-${++ops}`);

    const a1 = await engine.update('setting', 'global', { shelf117: shelf('a-uno') });
    expect(a1).toMatchObject({ baseRevision: 2, prevOpId: null });
    await expect(engine.sync()).resolves.toMatchObject({
      state: 'synced', pushed: 0, failed: 0, conflicts: 0, pulled: 0, pending: 1,
    });
    expect(server.revision).toBe(2);

    writeByB({ shelf117: shelf('b-stock'), factors: factors(7) });
    await expect(engine.sync()).resolves.toMatchObject({
      state: 'synced', pushed: 0, failed: 0, conflicts: 0, pulled: 1, pending: 1,
    });
    expect(await store.getRecord('setting', 'global')).toMatchObject({
      revision: 3,
      seq: 3,
      lastOpId: 'op-b-stock-precio',
      updatedBy: 'B',
      fields: { pricingMode: 'factor', factors: factors(7), shelf117: shelf('a-uno') },
    });

    const a2 = await engine.update('setting', 'global', { shelf117: shelf('a-dos') });
    expect(a2).toMatchObject({
      fields: { shelf117: shelf('a-dos') },
      baseRevision: a1.baseRevision,
      prevOpId: a1.opId,
    });
    expect(a2.baseRevision).toBe(2);

    hold = false;
    const callsBeforeRelease = push.mock.calls.length;
    await expect(engine.sync()).resolves.toMatchObject({
      state: 'synced', pushed: 0, failed: 0, conflicts: 2, pulled: 0, pending: 0,
    });
    expect(push).toHaveBeenCalledTimes(callsBeforeRelease + 1);
    const release = push.mock.calls[callsBeforeRelease]![0];
    expect(release.ops.map((op) => op.opId)).toEqual([a1.opId, a2.opId]);
    expect(release.ops[1]).toMatchObject({ baseRevision: a1.baseRevision, prevOpId: a1.opId });
    expect(decisions.slice(-2)).toEqual([
      { opId: a1.opId, outcome: 'conflict', chained: false },
      { opId: a2.opId, outcome: 'conflict', chained: false },
    ]);

    const conflicts = await store.listConflicts();
    expect(conflicts.map(({ op }) => op.opId)).toEqual([a1.opId, a2.opId]);
    for (const conflict of conflicts) {
      expect(conflict.current).toMatchObject({
        entity: 'setting',
        id: 'global',
        revision: 3,
        seq: 3,
        lastOpId: 'op-b-stock-precio',
        updatedBy: 'B',
        deleted: false,
        fields: { pricingMode: 'factor', factors: factors(7), shelf117: shelf('b-stock') },
      });
    }
    expect(await store.getRecord('setting', 'global')).toEqual(server);
    expect(await store.getRecord('setting', 'global')).toMatchObject({
      revision: 3,
      fields: { pricingMode: 'factor', factors: factors(7), shelf117: shelf('b-stock') },
    });
    expect(await store.listPending()).toEqual([]);
    expect(await store.getMeta(META.cursor)).toBe('3');
  });
});
