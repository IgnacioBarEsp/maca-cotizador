import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it, vi } from 'vitest';
import { storedNumbers } from '../../../shared/src/domain/quote';
import { META, NetworkError, SyncEngine, type Transport } from '../../../shared/src/protocol/engine';
import type { Operation, OpResult, RemoteRecord } from '../../../shared/src/protocol/types';
import type { CatalogDeps } from '../catalog/repository';
import type { QuoteDraft } from '../quote/repository';
import { IndexedDbRecordStore } from '../storage/indexeddb-store';
import { convertOrder, defaultDelivery, quoteOrder, readOrders } from './repository';
import { paymentReviews } from './payments';

const now = '2026-11-29T05:59:00.000Z';
const lines: QuoteDraft['lines'] = [{ type: 'ajuste', label: 'Envoltura ficticia', amountCents: 500, applyFactor: false }];
const numbers = storedNumbers(lines, [{ id: 'base', label: 'Base', multiplier: '2', isBase: true }], 500);
const draft: QuoteDraft = {
  ...numbers, title: 'Ramo ficticio', id: null, base: null, entry: 'modelo', status: 'borrador', lines,
  modelId: null, variantId: null, clientId: null, useSeasonPrices: false, finalReason: null, shareImage: false,
  finalPriceCents: 500, manualPriceReferenceCents: null,
};
const source = { kind: 'counter', id: 'quote-ficticia', draft } as const;
const delivery = defaultDelivery(new Date(now));
const remote = (op: Operation, patch = {}): RemoteRecord => ({
  entity: op.entity, id: op.entityId, fields: { ...op.fields, ...patch },
  revision: 1, lastOpId: op.opId, updatedBy: 'D3', seq: 1, deleted: false,
});

function fakeTransport(result: (op: Operation) => OpResult | null): Transport {
  return {
    async push(request) {
      const response = request.ops.slice(0, 1).map(result).filter((entry) => entry !== null);
      return { status: 200, body: { epoch: '', results: response } };
    },
    async pull() {
      return { status: 200, body: { epoch: '', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0 } };
    },
  };
}

async function fixture(transport: Transport, code = 'D3') {
  const factory = new IDBFactory();
  const name = 'pedidos-ficticios';
  const make = (store: IndexedDbRecordStore): CatalogDeps => {
    const newId = () => crypto.randomUUID();
    return { store, newId, now: () => now, author: 'uid-ficticio', engine: new SyncEngine(store, transport, { deviceId: 'dev-ficticio', deviceCode: code }, newId) };
  };
  const first = await IndexedDbRecordStore.open(name, factory);
  return { first, deps: make(first), reopen: async () => make(await IndexedDbRecordStore.open(name, factory)) };
}

describe('durable order conversion', () => {
  it('keeps counter acceptance, folio and one intent together through interruption and reopen', async () => {
    let sends = 0;
    let applied: RemoteRecord | null = null;
    const ids: string[] = [];
    const transport = fakeTransport((op) => {
      ids.push(op.opId);
      applied ??= remote(op, { folio: 'D3-0001-B', folioReview: true });
      if (++sends === 1) throw new NetworkError();
      return { opId: op.opId, status: 'duplicate', record: applied };
    });
    const { first, deps, reopen } = await fixture(transport);
    const input = { ...delivery, payment: { amountCents: 100, method: 'efectivo', effectiveDate: '2026-11-28' } } as const;
    const original = first.saveLocalMutation.bind(first);
    const interrupted = vi.spyOn(first, 'saveLocalMutation').mockRejectedValueOnce(new Error('Interrupción previa'));
    await expect(convertOrder(deps, 'pedido-ficticio', source, input)).rejects.toThrow('Interrupción previa');
    expect(await first.listRecords()).toEqual([]);
    expect(await first.getMeta(META.folioLocalHigh)).toBeNull();
    interrupted.mockImplementationOnce(async (...args) => { await original(...args); throw new Error('Interrupción posterior'); });
    await expect(convertOrder(deps, 'pedido-ficticio', source, input)).rejects.toThrow('Interrupción posterior');
    first.close();

    const restored = await reopen();
    expect(await restored.store.getRecord('quote', source.id)).toMatchObject({ fields: { status: 'aceptada', entry: 'mostrador', clientId: null } });
    expect(await restored.store.listPending()).toHaveLength(1);
    expect(readOrders(await restored.store.listRecords()).payments).toMatchObject([{ orderId: 'pedido-ficticio', amountCents: 100 }]);
    expect(await restored.store.getMeta(META.folioLocalHigh)).toBe('1');
    expect(await convertOrder(restored, 'pedido-ficticio', source, delivery)).toMatchObject({ folio: 'D3-0001', pending: true, deliveryDate: '2026-11-28' });
    expect((await restored.engine.sync()).state).toBe('offline');
    expect(await restored.store.getMeta(META.lastPullAt)).toBeNull();
    await restored.engine.appendPayment('pago-ficticio', { orderId: 'pedido-ficticio', amountCents: 100 });
    expect((await restored.engine.sync()).pending).toBe(0);
    expect(await restored.store.getMeta(META.lastPullAt)).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(ids[0]).toBe(ids[1]);
    expect(readOrders(await restored.store.listRecords()).orders).toMatchObject([{ folio: 'D3-0001-B', pending: false, createdAt: now }]);
  });

  it('shows the winning folio and persists an uncounted payment for review after restart', async () => {
    const transport = fakeTransport((op) => op.entity === 'payment'
      ? { opId: op.opId, status: 'gone', record: null }
      : { opId: op.opId, status: 'conflict', reason: 'order_exists', record: { ...remote(op, { folio: 'D8-0001' }), id: 'pedido-ganador' } });
    const { first, deps, reopen } = await fixture(transport);
    await deps.store.applyPullPage([{ ...remote({
      entity: 'quote', entityId: 'quote-propia', fields: { title: draft.title, status: 'aceptada', entry: 'modelo',
        clientId: 'cliente-ficticio', finalPriceCents: 500, lines: JSON.stringify(lines) },
      kind: 'create', opId: 'quote-op', deviceId: 'dev-ficticio', protocolVersion: 1,
    }) }], {});
    await convertOrder(deps, 'pedido-ficticio', { kind: 'quote', id: 'quote-propia' }, {
      ...delivery, payment: { amountCents: 200, method: 'efectivo', effectiveDate: '2026-11-28' },
    });
    await deps.engine.appendPayment('pago-ficticio', { orderId: 'pedido-ficticio', amountCents: 100 });
    expect(await deps.engine.sync()).toMatchObject({ conflicts: 1, gone: 1, pending: 0 });
    first.close();
    const restored = await reopen();
    expect(await restored.store.getRecord('payment', 'pago-ficticio')).toMatchObject({ deleted: true });
    expect(await restored.store.listFailed()).toMatchObject([{ reason: 'gone', op: { fields: { amountCents: 100, orderId: 'pedido-ficticio' } } }]);
    expect(quoteOrder('quote-propia', readOrders(await restored.store.listRecords()).orders, await restored.store.listConflicts())).toMatchObject({
      order: { id: 'pedido-ganador', folio: 'D8-0001' }, blocked: true, recovered: true,
    });
    const conflict = await restored.store.listConflicts();
    expect(readOrders(await restored.store.listRecords()).payments).toEqual([]);
    expect(paymentReviews(await restored.store.listFailed(), conflict)).toMatchObject([
      { trace: 'failed', fields: { amountCents: 100 } }, { trace: 'conflict', fields: { amountCents: 200 } },
    ]);
    expect(quoteOrder('quote-propia', [], conflict)).toEqual({ order: null, blocked: true, recovered: false });
    expect(quoteOrder('quote-ficticia', [], conflict)).toEqual({ order: null, blocked: false, recovered: false });
  });

  it('uses a practice folio and never calls the transport for it', async () => {
    const result = vi.fn();
    const { deps } = await fixture(fakeTransport(result), 'L0');
    const order = await convertOrder(deps, 'pedido-ficticio', source, delivery);
    expect(order).toMatchObject({ folio: 'L0-0001', practice: true });
    await deps.engine.sync();
    expect(result).not.toHaveBeenCalled();
  });
});
