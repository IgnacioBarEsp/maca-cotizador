import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it, vi } from 'vitest';
import { storedNumbers } from '../../../shared/src/domain/quote';
import { META, NetworkError, SyncEngine, type Transport } from '../../../shared/src/protocol/engine';
import { ORDERS_CAPABILITY, type Fields, type Operation, type OpResult, type PushRequest, type RemoteRecord } from '../../../shared/src/protocol/types';
import type { CatalogDeps } from '../catalog/repository';
import { IndexedDbRecordStore } from '../storage/indexeddb-store';
import { readOrders, STORE_SALE_META } from './repository';
import { readPayments, paymentSummary, savePayment, CANCELLED_TAKES_NO_PAYMENT } from './payments';
import {
  COUNTER_SALE_117_CONFIRMATIONS,
  acknowledgeCounterQuoteReversal117,
  confirmCounterQuoteSale117,
  counterQuoteSaleInfo117,
  counterSale117ConflictFeedback,
  registerCounterQuote117,
  undoCounterQuote117,
  undoCounterQuoteSale117,
} from './counterQuote117';
import { readCounterSaleMarker117 } from '../../../shared/src/domain/counter-quote117';

const now = '2026-11-29T05:59:00.000Z';
const lines = [{ type: 'ajuste' as const, label: 'Envoltura ficticia', amountCents: 500, applyFactor: false }];
const numbers = storedNumbers(lines, [{ id: 'base', label: 'Base', multiplier: '2', isBase: true }], 500);
const quoteId = 'cotizacion-117';
const actor = 'uid-ficticio';

function quoteFields(): Fields {
  return {
    createdBy: actor, createdAt: now, entry: 'modelo', title: 'Ramo ficticio',
    lines: JSON.stringify(lines), useSeasonPrices: false, costCents: numbers.costCents,
    references: JSON.stringify(numbers.references), finalPriceCents: 500, status: 'borrador',
    shareImage: false, draft117: JSON.stringify({ version: 1 }),
  };
}

function fakeTransport(): Transport {
  return {
    async push(request) { return { status: 200, body: { epoch: '', results: request.ops.map((op) => ({ opId: op.opId, status: 'applied', record: null })) } }; },
    async pull() { return { status: 200, body: { epoch: '', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0, capabilities: [ORDERS_CAPABILITY] } }; },
  };
}

/** Minimal canonical account for http-less tests: records the sale atomically and acknowledges with related rows. */
function accountTransport(options: { omitSaleQuote?: boolean; conflictSale?: boolean; failReversal?: boolean } = {}): Transport & { reversalOps: Operation[] } {
  const rows = new Map<string, RemoteRecord>();
  const appliedReversals = new Map<string, OpResult>();
  const reversalOps: Operation[] = [];
  let seq = 0;
  const key = (entity: string, id: string) => `${entity}:${id}`;
  const respond = (op: Operation, status: OpResult['status'], record: RemoteRecord | null, extra: Partial<OpResult> = {}): OpResult =>
    ({ opId: op.opId, status, record, ...extra });
  return {
    reversalOps,
    async push(request: PushRequest) {
      const results: OpResult[] = [];
      for (const op of request.ops) {
        if (op.counterReversal117) {
          reversalOps.push(op);
          const prior = appliedReversals.get(op.opId);
          if (prior) {
            results.push({ ...prior, status: 'duplicate' });
            continue;
          }
          const current = rows.get(key('order', op.entityId));
          if (!current) {
            results.push(respond(op, 'invalid', null, { reason: 'unknown_record' }));
            continue;
          }
          if (options.failReversal) {
            results.push(respond(op, 'invalid', current, { reason: 'stale_quote_revision' }));
            continue;
          }
          const nextOrder: RemoteRecord = {
            ...current,
            revision: current.revision + 1,
            lastOpId: op.opId,
            updatedBy: 'D3',
            seq: ++seq,
            fields: { ...current.fields, ...op.fields },
          };
          const reversal: RemoteRecord = {
            entity: 'payment', id: op.counterReversal117.payment.id, revision: 1, lastOpId: op.opId, updatedBy: 'D3', seq: ++seq, deleted: false,
            fields: { ...op.counterReversal117.payment.fields },
          };
          const quoteCurrent = rows.get(key('quote', op.counterReversal117.quote.id));
          const quote: RemoteRecord = {
            entity: 'quote', id: op.counterReversal117.quote.id, revision: (quoteCurrent?.revision ?? 1) + 1,
            lastOpId: op.opId, updatedBy: 'D3', seq: ++seq, deleted: false,
            fields: { ...op.counterReversal117.quote.fields },
          };
          rows.set(key('order', op.entityId), nextOrder);
          rows.set(key('payment', reversal.id), reversal);
          rows.set(key('quote', quote.id), quote);
          const applied = respond(op, 'applied', nextOrder, { related: [reversal, quote] });
          appliedReversals.set(op.opId, applied);
          results.push(applied);
          continue;
        }
        if (op.entity === 'order' && op.kind === 'create' && op.counterSale117 && op.initialPayment) {
          if (options.conflictSale) {
            const winner: RemoteRecord = {
              entity: 'order', id: 'pedido-ganador', revision: 1, lastOpId: 'otro-op', updatedBy: 'D9', seq: ++seq, deleted: false,
              fields: { ...op.fields, folio: 'D9-0001' },
            };
            results.push(respond(op, 'conflict', winner, { reason: 'order_exists' }));
            continue;
          }
          const quoteId = String(op.fields.quoteId);
          const order: RemoteRecord = {
            entity: 'order', id: op.entityId, revision: 1, lastOpId: op.opId, updatedBy: 'D3', seq: ++seq, deleted: false,
            fields: { ...op.fields },
          };
          const payment: RemoteRecord = {
            entity: 'payment', id: op.initialPayment.id, revision: 1, lastOpId: op.opId, updatedBy: 'D3', seq: ++seq, deleted: false,
            fields: { ...op.initialPayment.fields },
          };
          const quote: RemoteRecord = {
            entity: 'quote', id: quoteId, revision: 2, lastOpId: op.opId, updatedBy: 'D3', seq: ++seq, deleted: false,
            fields: { ...op.counterSale117.fields },
          };
          if (!options.omitSaleQuote) {
            rows.set(key('order', order.id), order);
            rows.set(key('payment', payment.id), payment);
            rows.set(key('quote', quote.id), quote);
          }
          results.push(respond(op, 'applied', order, { related: options.omitSaleQuote ? [payment] : [payment, quote] }));
          continue;
        }
        if (op.entity === 'order' && op.kind === 'update') {
          const current = rows.get(key('order', op.entityId));
          if (!current) {
            results.push(respond(op, 'invalid', null, { reason: 'unknown_record' }));
            continue;
          }
          const next: RemoteRecord = {
            ...current,
            revision: current.revision + 1,
            lastOpId: op.opId,
            updatedBy: 'D3',
            seq: ++seq,
            fields: { ...current.fields, ...op.fields },
          };
          rows.set(key('order', op.entityId), next);
          results.push(respond(op, 'applied', next));
          continue;
        }
        results.push(respond(op, 'applied', null));
      }
      return { status: 200, body: { epoch: '', results } };
    },
    async pull() {
      return { status: 200, body: { epoch: '', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0, capabilities: [ORDERS_CAPABILITY] } };
    },
  };
}

function liveDeps(base: CatalogDeps, transport: Transport): CatalogDeps {
  const newId = () => crypto.randomUUID();
  return {
    ...base,
    newId,
    engine: new SyncEngine(base.store, transport, { deviceId: 'dev-ficticio', deviceCode: 'D3' }, newId),
  };
}

async function fixture() {
  const factory = new IDBFactory();
  const name = 'venta-counter-117';
  const make = (store: IndexedDbRecordStore): CatalogDeps => {
    const newId = () => crypto.randomUUID();
    return {
      store, newId, now: () => now, author: actor,
      engine: new SyncEngine(store, fakeTransport(), { deviceId: 'dev-ficticio', deviceCode: 'D3' }, newId),
    };
  };
  const first = await IndexedDbRecordStore.open(name, factory);
  await first.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY });
  const fields = quoteFields();
  await first.applyPullPage([{
    entity: 'quote', id: quoteId, fields, revision: 1, lastOpId: 'quote-op', updatedBy: 'D3', seq: 1, deleted: false,
  }], {});
  return { first, deps: make(first), reopen: async () => make(await IndexedDbRecordStore.open(name, factory)) };
}

describe('counter sale from paired v1.17 draft (#624)', () => {
  it.each([true, false])('registers one paid pickup sale with frozen total, folio and deliverNow=%s', async (deliverNow) => {
    const { deps } = await fixture();
    const order = await registerCounterQuote117(deps, quoteId, {
      deliverNow, method: 'efectivo', name: 'Lía ficticia', note: 'Pago ficticio',
      expectedRevision: 1, attemptId: 'intento-1', scope: 'caja-1', permission: true,
    });
    expect(order).toMatchObject({
      origin: 'propio', modality: 'recoleccion', totalCents: 500, itemsCents: 500, shippingCents: 0,
      state: deliverNow ? 'entregado' : 'listo', folio: 'D3-0001',
    });
    expect(order.stateHistory.map(({ to }) => to)).toEqual(deliverNow
      ? ['en_produccion', 'listo', 'entregado']
      : ['en_produccion', 'listo']);
    const records = await deps.store.listRecords();
    const payments = readPayments(records);
    expect(payments).toMatchObject([{ orderId: order.id, amountCents: 500, method: 'efectivo', note: 'Pago ficticio' }]);
    expect(paymentSummary(order.totalCents, payments).balance).toBe(0n);
    const quote = await deps.store.getRecord('quote', quoteId);
    expect(readCounterSaleMarker117(quote!.fields)).toMatchObject({
      orderId: order.id, folio: 'D3-0001', deliverNow, attemptId: 'intento-1', scope: 'caja-1', amountCents: 500,
    });
    expect(await counterQuoteSaleInfo117(deps, quoteId)).toMatchObject({ eligible: false, reason: 'borrador_ya_vendido', totalCents: 500 });

    const repeated = await registerCounterQuote117(deps, quoteId, {
      deliverNow, method: 'efectivo', expectedRevision: 1, attemptId: 'intento-1', scope: 'caja-1',
    });
    expect(repeated).toEqual(order);
    expect(readOrders(await deps.store.listRecords()).orders).toHaveLength(1);
    expect(readPayments(await deps.store.listRecords())).toHaveLength(1);
    expect(await deps.store.getMeta(STORE_SALE_META)).toBeNull();
  });

  it('rejects ineligible, unauthorized or stale drafts without writing anything', async () => {
    const { deps } = await fixture();
    await expect(registerCounterQuote117(deps, quoteId, { deliverNow: true, method: 'efectivo', permission: false }))
      .rejects.toThrow(/permiso/);
    await expect(registerCounterQuote117(deps, quoteId, { deliverNow: true, method: 'efectivo', expectedRevision: 9 }))
      .rejects.toThrow(/cambió/);
    const records = await deps.store.listRecords();
    expect(records.filter((entry) => entry.entity === 'order' || entry.entity === 'payment')).toEqual([]);
    expect(readCounterSaleMarker117((await deps.store.getRecord('quote', quoteId))!.fields)).toBeNull();
  });

  it('resumes an interrupted sale with deterministic attempt/scope and keeps one payment', async () => {
    const { first, deps, reopen } = await fixture();
    const original = first.saveLocalMutation.bind(first);
    vi.spyOn(first, 'saveLocalMutation').mockImplementation(async (...args) => {
      if (args[1].kind === 'update' && args[1].fields.state === 'en_produccion') throw new Error('Interrupción de prueba');
      return original(...args);
    });
    const input = { deliverNow: true, method: 'tarjeta', expectedRevision: 1, attemptId: 'intento-2', scope: 'caja-2', name: 'Receptora ficticia' } as const;
    await expect(registerCounterQuote117(deps, quoteId, input)).rejects.toThrow('Interrupción de prueba');
    const partial = readOrders(await first.listRecords());
    expect(partial.orders).toMatchObject([{ state: 'confirmado', modality: 'recoleccion' }]);
    expect(readCounterSaleMarker117((await first.getRecord('quote', quoteId))!.fields)).toMatchObject({ orderId: partial.orders[0]!.id });
    first.close();

    const restored = await reopen();
    const completed = await registerCounterQuote117(restored, quoteId, input);
    expect(completed).toMatchObject({ id: partial.orders[0]!.id, state: 'entregado', folio: partial.orders[0]!.folio });
    const records = await restored.store.listRecords();
    expect(readOrders(records).orders).toHaveLength(1);
    expect(readPayments(records)).toHaveLength(1);
  });

  it('makes undo atomic, requires current revisions and keeps order/payment history', async () => {
    const { deps } = await fixture();
    const order = await registerCounterQuote117(deps, quoteId, {
      deliverNow: true, method: 'transferencia', expectedRevision: 1, attemptId: 'intento-3', scope: 'caja-3',
    });
    const beforeRecords = await deps.store.listRecords();
    const orderRecord = beforeRecords.find((entry) => entry.entity === 'order' && entry.id === order.id)!;
    await expect(undoCounterQuote117(deps, order.id, { expectedOrderRevision: orderRecord.revision + 1, permission: true }))
      .rejects.toThrow(/cambiaron/);
    expect((await deps.store.getRecord('order', order.id))!.fields.state).toBe('entregado');

    const save = deps.store.saveLocalMutation.bind(deps.store);
    const failing = vi.spyOn(deps.store, 'saveLocalMutation').mockImplementation(async (...args) => {
      if (args[1].counterReversal117) throw new Error('Fallo de reversión');
      return save(...args);
    });
    await expect(undoCounterQuote117(deps, order.id, { expectedOrderRevision: orderRecord.revision, permission: true }))
      .rejects.toThrow('Fallo de reversión');
    expect((await deps.store.getRecord('order', order.id))!.fields.state).toBe('entregado');
    expect(readCounterSaleMarker117((await deps.store.getRecord('quote', quoteId))!.fields)).not.toBeNull();
    expect(readPayments(await deps.store.listRecords())).toHaveLength(1);
    failing.mockRestore();

    const undone = await undoCounterQuote117(deps, order.id, {
      expectedOrderRevision: orderRecord.revision, expectedQuoteRevision: (await deps.store.getRecord('quote', quoteId))!.revision,
      permission: true, reason: 'Error de captura',
    });
    expect(undone).toMatchObject({ id: order.id, state: 'cancelado', totalCents: 500 });
    expect(undone!.stateHistory.map(({ to }) => to).slice(-2)).toEqual(['en_produccion', 'cancelado']);
    const after = await deps.store.listRecords();
    const payments = readPayments(after);
    expect(payments).toHaveLength(2);
    expect(payments.find((payment) => payment.reverses)).toMatchObject({ orderId: order.id, amountCents: -500, method: 'transferencia' });
    const summary = paymentSummary(order.totalCents, payments);
    expect(summary.paid).toBe(0n);
    expect(summary.balance).toBe(500n);
    expect(undone!.state).toBe('cancelado');
    await expect(savePayment(deps, order.id, { amountCents: 100, method: 'efectivo', effectiveDate: '2026-11-28' }))
      .rejects.toThrow(CANCELLED_TAKES_NO_PAYMENT);
    const quote = await deps.store.getRecord('quote', quoteId);
    expect(readCounterSaleMarker117(quote!.fields)).toBeNull();
    expect(quote!.fields.draft117).toBe(JSON.stringify({ version: 1 }));
    expect(after.find((entry) => entry.entity === 'order' && entry.id === order.id)).not.toBeNull();
    const retried = await undoCounterQuote117(deps, order.id, { permission: true });
    expect(retried).toEqual(undone);
  });

  it('builds the P-129 sheet with bouquet, size, total, methods and both confirmations', async () => {
    const { first, deps } = await fixture();
    await first.applyPullPage([
      {
        entity: 'model', id: 'modelo-ramo', revision: 1, lastOpId: null, updatedBy: null, seq: 2, deleted: false,
        fields: { variants: JSON.stringify([{ id: 'grande', label: 'Grande' }]), sizeName: 'Mediano' },
      },
      {
        entity: 'quote', id: quoteId, revision: 1, lastOpId: 'quote-op', updatedBy: 'D3', seq: 1, deleted: false,
        fields: { ...quoteFields(), modelId: 'modelo-ramo', variantId: 'grande' },
      },
    ], {});
    const info = await counterQuoteSaleInfo117(deps, quoteId);
    expect(info).toMatchObject({
      eligible: true, bouquet: 'Ramo ficticio', size: 'Grande', sizeLabel: 'Grande', totalCents: 500,
      defaultMethod: 'efectivo', deliverNowOptions: [true, false],
    });
    expect(info.methods).toEqual(['efectivo', 'transferencia', 'deposito', 'tarjeta']);
    expect(info.confirmations).toEqual(COUNTER_SALE_117_CONFIRMATIONS);
    expect(info.sheet).toMatchObject({ bouquet: 'Ramo ficticio', size: 'Grande', totalCents: 500 });
    expect(info.confirmations.map((entry) => entry.label)).toEqual(['Sí, cobrar y entregar', 'No, cobrar y dejar listo']);
    expect(COUNTER_SALE_117_CONFIRMATIONS.map((entry) => entry.resultLabel)).toEqual(['Recogido', 'Listo']);
  });

  it('only marks the charge after the real account ACK and focuses Deshacer over the kept sheet', async () => {
    const { deps } = await fixture();
    const transport = accountTransport();
    const live = liveDeps(deps, transport);
    const result = await confirmCounterQuoteSale117(live, quoteId, {
      deliverNow: true, method: 'tarjeta', name: 'Lía ficticia', note: 'Pago ficticio',
      expectedRevision: 1, attemptId: 'ack-1', scope: 'caja-ack', permission: true,
    });
    expect(result).toMatchObject({
      status: 'confirmed', acknowledged: true, tone: 'verde', keepSheet: true,
      focus: 'undo', action: { label: 'Deshacer', target: 'undo', durationMs: 7000 }, returnTo: 'menu',
      retained: { deliverNow: true, method: 'tarjeta', name: 'Lía ficticia', note: 'Pago ficticio' },
    });
    expect(result.order).toMatchObject({ state: 'entregado', folio: 'D3-0001', totalCents: 500 });
    expect(result.info).toMatchObject({ eligible: false, reason: 'borrador_ya_vendido', saleOrderId: result.order!.id });
    expect(await live.store.listPending()).toEqual([]);
  });

  it('keeps the sheet data and draft intact when conflict or an incomplete ACK refuses the charge', async () => {
    const { deps } = await fixture();
    const input = {
      deliverNow: false, method: 'transferencia', name: 'Receptora ficticia', note: 'Dato conservado',
      expectedRevision: 1, attemptId: 'conflicto-1', scope: 'caja-conflicto', permission: true,
    } as const;
    const missing = await confirmCounterQuoteSale117(liveDeps(deps, accountTransport({ omitSaleQuote: true })), quoteId, input);
    expect(missing).toMatchObject({
      status: 'conflict', acknowledged: false, keepSheet: true, retained: {
        deliverNow: false, method: 'transferencia', name: 'Receptora ficticia', note: 'Dato conservado',
      },
    });
    expect(missing.ack).toMatchObject({ conflict: true, failed: true });
    expect(missing.info).toMatchObject({ eligible: true, totalCents: 500 });
    const quote = await deps.store.getRecord('quote', quoteId);
    expect(readCounterSaleMarker117(quote!.fields)).toBeNull();
    expect(quote!.fields.draft117).toBe(JSON.stringify({ version: 1 }));
    expect(readOrders(await deps.store.listRecords()).orders).toEqual([]);
    expect(readPayments(await deps.store.listRecords())).toEqual([]);

    const conflicted = await confirmCounterQuoteSale117(liveDeps(deps, accountTransport({ conflictSale: true })), quoteId, input);
    expect(conflicted).toMatchObject({
      status: 'conflict', acknowledged: false, tone: 'terracota', keepSheet: true,
      retained: { deliverNow: false, method: 'transferencia', name: 'Receptora ficticia', note: 'Dato conservado' },
    });
    expect(counterSale117ConflictFeedback(new Error('La cotización cambió.'), input)).toMatchObject({
      tone: 'terracota', keepSheet: true, preserve: true,
      retained: { deliverNow: false, method: 'transferencia', name: 'Receptora ficticia', note: 'Dato conservado' },
    });
  });

  it('restores the sold marker after a refused undo, and a successful undo returns focus to the menu', async () => {
    const { deps } = await fixture();
    const live = liveDeps(deps, accountTransport({ failReversal: true }));
    const confirmed = await confirmCounterQuoteSale117(live, quoteId, {
      deliverNow: true, method: 'efectivo', expectedRevision: 1, attemptId: 'undo-1', scope: 'caja-undo', permission: true,
    });
    expect(confirmed.status).toBe('confirmed');
    const orderId = confirmed.order!.id;
    const orderRecord = (await live.store.getRecord('order', orderId))!;
    const quoteBeforeUndo = (await live.store.getRecord('quote', quoteId))!;
    await undoCounterQuote117(live, orderId, {
      expectedOrderRevision: orderRecord.revision, expectedQuoteRevision: quoteBeforeUndo.revision, permission: true,
    });
    expect(readCounterSaleMarker117((await live.store.getRecord('quote', quoteId))!.fields)).toBeNull();
    await live.engine.sync();
    expect((await live.store.getRecord('order', orderId))!.fields.state).toBe('entregado');
    expect(readCounterSaleMarker117((await live.store.getRecord('quote', quoteId))!.fields)).not.toBeNull();
    expect(await live.store.listFailed()).toMatchObject([{ reason: 'stale_quote_revision' }]);

    const { deps: local } = await fixture();
    const liveOk = liveDeps(local, accountTransport());
    const confirmedOk = await confirmCounterQuoteSale117(liveOk, quoteId, {
      deliverNow: true, method: 'efectivo', expectedRevision: 1, attemptId: 'undo-2', scope: 'caja-undo2', permission: true,
    });
    expect(confirmedOk.status).toBe('confirmed');
    const undone = await undoCounterQuoteSale117(liveOk, confirmedOk.order!.id, { permission: true, attemptId: 'undo-2', scope: 'caja-undo2' });
    expect(undone).toMatchObject({
      status: 'undone', acknowledged: true, order: { id: confirmedOk.order!.id, state: 'cancelado' }, quoteId,
      focus: 'menu', returnTo: 'menu', action: null,
    });
    expect(undone.notice).toMatch(/volvió a borrador/);
  });

  it('negative/retry: undo waits for canonical ACK, keeps the warning offline and reuses one opId', async () => {
    const { deps } = await fixture();
    const base = accountTransport();
    let offline = true;
    const transport: Transport = {
      async push(request) {
        if (offline && request.ops.some((op) => op.counterReversal117)) throw new NetworkError();
        return base.push(request);
      },
      async pull() {
        return base.pull(0, '');
      },
    };
    const live = liveDeps(deps, transport);
    const confirmed = await confirmCounterQuoteSale117(live, quoteId, {
      deliverNow: true, method: 'efectivo', expectedRevision: 1, attemptId: 'undo-offline', scope: 'caja-offline', permission: true,
    });
    expect(confirmed.status).toBe('confirmed');
    const result = await undoCounterQuoteSale117(live, confirmed.order!.id, {
      permission: true, attemptId: 'retry-undo', scope: 'caja-offline',
    });
    expect(result).toMatchObject({
      status: 'pending_ack', acknowledged: false, tone: 'ocre', focus: null, returnTo: null, action: null,
    });
    expect(result.notice).toMatch(/Sin conexión/);
    expect(result.notice).not.toMatch(/Venta deshecha/);
    const pending = (await live.store.listPending()).filter((entry) => entry.op.counterReversal117);
    expect(pending).toHaveLength(1);
    const opId = pending[0]!.op.opId;

    // Review while still offline: no success and still one queued operation.
    const stillOffline = await acknowledgeCounterQuoteReversal117(live, confirmed.order!.id, quoteId);
    expect(stillOffline).toMatchObject({ acknowledged: false, pending: true });
    expect((await live.store.listPending()).filter((entry) => entry.op.counterReversal117)).toHaveLength(1);

    offline = false;
    const retried = await acknowledgeCounterQuoteReversal117(live, confirmed.order!.id, quoteId);
    expect(retried).toMatchObject({
      acknowledged: true, quoteRestored: true, pending: false, conflict: false,
      message: 'Venta deshecha. La cotización volvió a borrador.',
    });
    expect(await live.store.listPending()).toEqual([]);
    expect(base.reversalOps).toHaveLength(1);
    expect(base.reversalOps[0]!.opId).toBe(opId);
    const records = await live.store.listRecords();
    expect(readOrders(records).orders.find((order) => order.id === confirmed.order!.id)).toMatchObject({ state: 'cancelado' });
    expect(readPayments(records).filter((payment) => payment.orderId === confirmed.order!.id)).toMatchObject([
      { amountCents: 500, reverses: null },
      { amountCents: -500, reverses: expect.any(String) },
    ]);
    const quote = await live.store.getRecord('quote', quoteId);
    expect(readCounterSaleMarker117(quote!.fields)).toBeNull();
    expect(quote!.fields.draft117).toBe(JSON.stringify({ version: 1 }));

    // Repeating after success is idempotent and never creates another reversal.
    const repeated = await undoCounterQuoteSale117(live, confirmed.order!.id, {
      permission: true, attemptId: 'retry-undo', scope: 'caja-offline',
    });
    expect(repeated).toMatchObject({ status: 'undone', acknowledged: true });
    expect(readPayments(await live.store.listRecords())).toHaveLength(2);
  });

  it('negative/retry: a refused reversal keeps the sold marker, shows no success and reuses the same failed opId', async () => {
    const { deps } = await fixture();
    const live = liveDeps(deps, accountTransport({ failReversal: true }));
    const confirmed = await confirmCounterQuoteSale117(live, quoteId, {
      deliverNow: true, method: 'efectivo', expectedRevision: 1, attemptId: 'undo-conflict-sale', scope: 'caja-conflicto', permission: true,
    });
    expect(confirmed.status).toBe('confirmed');
    const input = { permission: true, attemptId: 'retry-conflict', scope: 'caja-conflicto' } as const;
    const result = await undoCounterQuoteSale117(live, confirmed.order!.id, input);
    expect(result).toMatchObject({
      status: 'conflict', acknowledged: false, tone: 'terracota', focus: null, returnTo: null, action: null,
    });
    expect(result.notice).toMatch(/No se pudo deshacer/);
    expect(result.notice).not.toMatch(/Venta deshecha/);
    expect((await live.store.getRecord('order', confirmed.order!.id))!.fields.state).toBe('entregado');
    expect(readCounterSaleMarker117((await live.store.getRecord('quote', quoteId))!.fields)).not.toBeNull();
    const firstFailed = await live.store.listFailed();
    expect(firstFailed).toHaveLength(1);
    const failedOpId = firstFailed[0]!.op.opId;

    const retried = await undoCounterQuoteSale117(live, confirmed.order!.id, input);
    expect(retried).toMatchObject({ status: 'conflict', acknowledged: false });
    const failedAgain = await live.store.listFailed();
    expect(failedAgain).toHaveLength(1);
    expect(failedAgain[0]!.op.opId).toBe(failedOpId);
    expect((await live.store.getRecord('order', confirmed.order!.id))!.fields.state).toBe('entregado');
    expect(readPayments(await live.store.listRecords()).filter((payment) => payment.reverses)).toHaveLength(0);
  });
});
