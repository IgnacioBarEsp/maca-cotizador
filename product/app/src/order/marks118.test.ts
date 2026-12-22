import { afterEach, describe, expect, it } from 'vitest';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { SyncEngine, type Transport } from '../../../shared/src/protocol/engine';
import { META } from '../../../shared/src/protocol/engine';
import { ORDERS_CAPABILITY, type Fields, type Operation, type OpResult, type RemoteRecord } from '../../../shared/src/protocol/types';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import { UnlinkedTransport } from '../sync/http-transport';
import { cancelOrder } from './state';
import { readOrders, readOrder } from './repository';
import { archiveOrder118, moveOrderToBin118, restoreOrderFromBin118, unarchiveOrder118, readOrderBinEntries118 } from './marks118';
import { readBin555, readOrderReactivationEntry555 } from '../catalog/bin555';
import { readQuoteBinEntries118, restoreQuoteFromBin118 } from '../quote/marks118';
import { effectiveDeliveryKey118, orderAutoArchiveExcluded118, readOrderMarks118 } from '../../../shared/src/domain/order-marks118';
import { selectMisPedidos118 } from './misPedidos118';

const NOW = '2026-12-21T18:00:00.000Z';
const DELIVERED_AT = '2026-12-21T16:00:00.000Z';
const DELIVERED_EVENT = {
  deliveredAt: DELIVERED_AT, deliveryCapturedAt: '2026-12-21T16:05:00.000Z',
  deliveryCapturedBy: 'u1', receiverName: 'Persona ficticia', receiverRelation: null,
};

function orderFields(patch: Fields = {}): Fields {
  return {
    quoteId: 'quote', folio: 'D1-0001', createdAt: NOW, createdBy: 'u1', origin: 'propio',
    description: 'Ramo ficticio', lines: '[{"type":"ajuste","label":"Lazo","amountCents":100,"applyFactor":false}]',
    itemsCents: 100, shippingCents: 0, totalCents: 100, deliveryDate: '2026-12-21',
    state: 'confirmado', stateHistory: '[]', modality: 'recoleccion', ...patch,
  };
}

function deliveredFields(patch: Fields = {}): Fields {
  return orderFields({
    state: 'entregado', ...DELIVERED_EVENT, deliveryHistory: JSON.stringify([DELIVERED_EVENT]), ...patch,
  });
}

async function seed(records: LocalRecord[]) {
  const store = new MemoryRecordStore();
  await store.applyPullPage(records, {});
  const newId = (() => { let n = 0; return () => `id-${++n}`; })();
  const deps = {
    store, newId, now: () => NOW, author: 'u1',
    engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId),
  };
  return { store, deps };
}

const rec = (entity: LocalRecord['entity'], id: string, fields: Fields, revision = 1): LocalRecord => ({
  entity, id, revision, seq: revision, deleted: false, lastOpId: null, updatedBy: null, fields,
});

function fakeTransport(result: (op: Operation) => OpResult | null): Transport {
  return {
    async push(request) {
      const response = request.ops.slice(0, 1).map(result).filter((entry) => entry !== null);
      return { status: 200, body: { epoch: '', results: response } };
    },
    async pull() {
      return { status: 200, body: { epoch: '', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0, capabilities: [ORDERS_CAPABILITY] } };
    },
  };
}

async function linkedFixture(transport: Transport, records: LocalRecord[]) {
  const store = new MemoryRecordStore();
  await store.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY });
  await store.applyPullPage(records, {});
  let n = 0;
  const deps = {
    store, newId: () => `id-${++n}`, now: () => NOW, author: 'u1',
    engine: new SyncEngine(store, transport, { deviceId: 'dev-ficticio', deviceCode: 'D3' }, () => `id-${++n}`),
  };
  return { store, deps };
}

afterEach(() => {
  delete process.env.EXPO_PUBLIC_QUOTE_MARKS118_ENABLED;
});

describe('orderMarks118 app + atomic cancellation (#648)', () => {
  it('cancels with one operation and one local transaction, then updates the same mark when cancelling again', async () => {
    const { store, deps } = await seed([rec('order', 'o1', orderFields())]);
    await cancelOrder(deps, readOrder(await store.getRecord('order', 'o1'))!, 'credito', 'Acuerdo ficticio');
    let pending = await store.listPending();
    expect(pending).toHaveLength(1);
    expect(pending[0]!.op.orderCancel118).toMatchObject({
      kind: 'create',
      fields: { orderId: 'o1', createdBy: 'u1', createdAt: NOW, cancelledAt118: NOW },
    });
    expect((await store.getRecord('order', 'o1'))!.fields).toMatchObject({ state: 'cancelado', cancelledAt: NOW });
    expect((await store.getRecord('order', 'o1'))!.fields).not.toHaveProperty('cancelledAt118');
    expect((await store.getRecord('orderMarks118', 'o1'))!.fields).toMatchObject({ cancelledAt118: NOW });
    expect(readOrderMarks118(await store.listRecords(), 'o1').cancelledAt).toBe(NOW);

    // Recancel a reopened order that already carries a mark: one update companion, never a second write or row.
    const { store: second, deps: deps2 } = await seed([
      rec('order', 'o2', orderFields()),
      rec('orderMarks118', 'o2', { createdBy: 'u1', createdAt: '2026-12-20T10:00:00.000Z', orderId: 'o2', cancelledAt118: '2026-12-20T10:00:00.000Z' }),
    ]);
    await cancelOrder(deps2, readOrder(await second.getRecord('order', 'o2'))!, 'ninguno', 'Otra vez');
    const pending2 = await second.listPending();
    expect(pending2).toHaveLength(1);
    expect(pending2[0]!.op.orderCancel118).toMatchObject({
      kind: 'update', fields: { cancelledAt118: NOW }, baseRevision: 1,
      previousFields: { cancelledAt118: '2026-12-20T10:00:00.000Z' },
    });
    expect((await second.getRecord('orderMarks118', 'o2'))!.fields).toMatchObject({ cancelledAt118: NOW });
    expect((await second.listRecords()).filter((entry) => entry.entity === 'orderMarks118')).toHaveLength(1);
  });

  it('rolls back the optimistic order and mark together when the Worker refuses the atomic cancel', async () => {
    const initial = rec('order', 'o1', orderFields());
    const remote: RemoteRecord = {
      entity: 'order', id: 'o1', revision: 2, lastOpId: 'remote', updatedBy: 'D3', seq: 2, deleted: false, fields: orderFields(),
    };
    const { store, deps } = await linkedFixture(fakeTransport((op) => op.entity === 'order'
      ? { opId: op.opId, status: 'invalid', reason: 'bad_state_transition', record: remote }
      : null), [initial]);
    await cancelOrder(deps, readOrder(await store.getRecord('order', 'o1'))!, 'credito', 'Acuerdo ficticio');
    expect((await store.getRecord('orderMarks118', 'o1'))?.fields.cancelledAt118).toBe(NOW);
    expect((await store.listPending()).map((entry) => entry.op.orderCancel118)).toHaveLength(1);
    expect(await deps.engine.sync()).toMatchObject({ failed: 1 });
    expect((await store.getRecord('order', 'o1'))!.fields.state).toBe('confirmado');
    expect((await store.getRecord('orderMarks118', 'o1'))?.deleted).toBe(true);
    expect(readOrderMarks118(await store.listRecords(), 'o1').cancelledAt).toBeNull();
  });

  it('restores an existing mark snapshot when a recancel update is refused', async () => {
    const oldAt = '2026-12-20T10:00:00.000Z';
    const remote: RemoteRecord = {
      entity: 'order', id: 'o1', revision: 2, lastOpId: 'remote', updatedBy: 'D3', seq: 2, deleted: false, fields: orderFields(),
    };
    const { store, deps } = await linkedFixture(fakeTransport((op) => op.entity === 'order'
      ? { opId: op.opId, status: 'conflict', reason: 'stale_revision', record: remote }
      : null), [
      rec('order', 'o1', orderFields()),
      rec('orderMarks118', 'o1', { createdBy: 'u1', createdAt: oldAt, orderId: 'o1', cancelledAt118: oldAt }),
    ]);
    await cancelOrder(deps, readOrder(await store.getRecord('order', 'o1'))!, 'ninguno', 'Otra vez');
    expect((await store.getRecord('orderMarks118', 'o1'))!.fields.cancelledAt118).toBe(NOW);
    expect(await deps.engine.sync()).toMatchObject({ conflicts: 1 });
    expect((await store.getRecord('orderMarks118', 'o1'))!.fields.cancelledAt118).toBe(oldAt);
    expect((await store.getRecord('order', 'o1'))!.fields.state).toBe('confirmado');
  });

  it('unarchives with the effective delivery instant and preserves the exclusion when re-archiving', async () => {
    const { store, deps } = await seed([rec('order', 'o1', deliveredFields())]);
    await archiveOrder118(deps, () => true, 'o1', true);
    expect(readOrderMarks118(await store.listRecords(), 'o1').archivedAt).toBe(NOW);
    await unarchiveOrder118(deps, () => true, 'o1');
    const mark = readOrderMarks118(await store.listRecords(), 'o1');
    expect(mark.archivedAt).toBeNull();
    expect(mark.autoArchiveExcludedFor).toBe(DELIVERED_AT);
    expect(effectiveDeliveryKey118((await store.getRecord('order', 'o1'))!.fields)).toBe(DELIVERED_AT);
    expect(orderAutoArchiveExcluded118(mark, (await store.getRecord('order', 'o1'))!.fields)).toBe(true);
    // Two real deliveries on the same scheduled day differ by their effective instant.
    expect(effectiveDeliveryKey118(deliveredFields({ deliveredAt: '2026-12-21T17:00:00.000Z', deliveryHistory: '[]' }))).toBe('2026-12-21T17:00:00.000Z');
    expect(orderAutoArchiveExcluded118(mark, deliveredFields({ deliveredAt: '2026-12-21T17:00:00.000Z', deliveryHistory: '[]' }))).toBe(false);
    await archiveOrder118(deps, () => true, 'o1', true);
    expect(readOrderMarks118(await store.listRecords(), 'o1')).toMatchObject({ archivedAt: NOW, autoArchiveExcludedFor: DELIVERED_AT });
  });

  it('lists order sidecar rows and quote sidecar rows in the single Papelera, keeping legacy cancelled orders recoverable', async () => {
    const quoteFields: Fields = { createdBy: 'u1', createdAt: NOW, entry: 'modelo', title: 'Cotización ficticia', lines: '[]', finalPriceCents: 100, costCents: 0, references: '[]', effectiveFactor: '1.0000', status: 'enviada', useSeasonPrices: false, shareImage: false };
    const { store, deps } = await seed([
      rec('order', 'delivered', deliveredFields()),
      rec('order', 'legacy', orderFields({ state: 'cancelado', cancelledAt: NOW, cancelOutcome: 'credito', stateHistory: JSON.stringify([{ from: 'confirmado', to: 'cancelado', at: NOW, by: 'u1' }]) })),
      rec('order', 'newcancel', orderFields({ state: 'cancelado', cancelledAt: NOW, cancelOutcome: 'credito', stateHistory: JSON.stringify([{ from: 'confirmado', to: 'cancelado', at: NOW, by: 'u1' }]) })),
      rec('orderMarks118', 'newcancel', { createdBy: 'u1', createdAt: NOW, orderId: 'newcancel', cancelledAt118: NOW }),
      rec('quote', 'q1', quoteFields),
      { ...rec('quoteMarks118' as LocalRecord['entity'], 'q1', { createdBy: 'u1', createdAt: NOW, quoteId: 'q1', binnedAt117: NOW }) },
    ]);
    await moveOrderToBin118(deps, () => true, 'delivered');
    const records = await store.listRecords();
    const entries = readBin555(records, readQuoteBinEntries118(records));
    expect(entries.map((entry) => `${entry.kind}:${entry.id}`)).toEqual(expect.arrayContaining(['order:delivered', 'order:legacy', 'quote:q1']));
    expect(entries.map((entry) => `${entry.kind}:${entry.id}`)).not.toContain('order:newcancel');
    expect(entries.find((entry) => entry.id === 'delivered')).toMatchObject({ binnedByMark: true, returnsTo: null });
    expect(entries.find((entry) => entry.id === 'legacy')).toMatchObject({ returnsTo: 'confirmado' });
    expect(readOrderBinEntries118(records)).toMatchObject([{ id: 'delivered', folio: 'D1-0001' }]);
    expect(readOrderReactivationEntry555(records, 'newcancel')).toMatchObject({ id: 'newcancel', returnsTo: 'confirmado' });
    expect(readOrderReactivationEntry555(records, 'legacy')).toMatchObject({ id: 'legacy', returnsTo: 'confirmado' });

    // Mis pedidos classification: archived, delivered and cancelled are distinct; binned rows disappear from it.
    const rows = readOrders(records).orders;
    expect(rows.find((order) => order.id === 'newcancel')?.cancelledAt118).toBe(NOW);
    expect(rows.find((order) => order.id === 'legacy')?.cancelledAt118 ?? null).toBeNull();
    expect(rows.find((order) => order.id === 'delivered')?.binnedAt117).toBe(NOW);

    // Recover the order sidecar with Deshacer and the quote through the real #647 adapter.
    const moved = (await store.listPending()).find((entry) => entry.op.entity === 'orderMarks118')!;
    await restoreOrderFromBin118(deps, () => true, 'delivered', moved.op.opId);
    expect(readOrderMarks118(await store.listRecords(), 'delivered').binnedAt).toBeNull();
    await restoreQuoteFromBin118(deps, () => true, 'q1');
    const restoredRecords = await store.listRecords();
    expect(readQuoteBinEntries118(restoredRecords)).toEqual([]);
  });

  it('projects archived and binned marks into Mis pedidos tabs and keeps them out of Agenda', async () => {
    const { store, deps } = await seed([rec('order', 'delivered', deliveredFields()), rec('order', 'archived', deliveredFields())]);
    await archiveOrder118(deps, () => true, 'archived', true);
    await moveOrderToBin118(deps, () => true, 'delivered');
    const records = await store.listRecords();
    const orders = readOrders(records).orders;
    const byId = new Map(orders.map((order) => [order.id, order] as const));
    expect(byId.get('archived')?.archivedAt118).toBe(NOW);
    expect(byId.get('delivered')?.binnedAt117).toBe(NOW);
    const rows = orders.map((order) => ({
      order,
      meta: { buyer: 'Clienta ficticia', job: 'Ramo ficticio' } as never,
      payments: [], paid: 0, balance: 0, turn: '', stage: '', photoKey: null, blocked: false,
    }));
    expect(selectMisPedidos118(rows, 'entregados')).toEqual([]);
    expect(selectMisPedidos118(rows, 'archivados').map((row) => row.item.order.id)).toEqual(['archived']);
    expect(selectMisPedidos118(rows, 'archivados', 'clienta')).toHaveLength(1);
    expect(selectMisPedidos118(rows, 'archivados', 'otra')).toEqual([]);
    // The archived row is visible only when the reader explicitly includes hidden rows (Mis pedidos).
    const projection = selectMisPedidos118(rows, 'archivados')[0]!;
    expect(projection.projection.archived).toBe(true);
    expect(projection.projection.visibleInAgenda).toBe(false);
    const deliveredProjection = selectMisPedidos118([
      { ...rows[0]!, order: { ...rows[0]!.order, binnedAt117: null } },
    ], 'entregados');
    expect(deliveredProjection).toHaveLength(1);
    expect(readOrders(await store.listRecords()).orders.find((order) => order.id === 'archived')?.archivedAt118).toBe(NOW);
  });
});
