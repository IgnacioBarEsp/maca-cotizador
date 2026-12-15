import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it, vi } from 'vitest';
import { localDate, storedNumbers } from '../../../shared/src/domain/quote';
import { META, NetworkError, SyncEngine, type Transport } from '../../../shared/src/protocol/engine';
import { ORDERS_CAPABILITY, PROTOCOL_VERSION, type Operation, type OpResult, type RemoteRecord } from '../../../shared/src/protocol/types';
import type { CatalogDeps } from '../catalog/repository';
import type { QuoteDraft } from '../quote/repository';
import { IndexedDbRecordStore } from '../storage/indexeddb-store';
import { convertOrder, defaultDelivery, quoteOrder, readOrders, rejectedOrderCapture, similarOrders, STORE_SALE_META } from './repository';
import { futurePaymentDate, paymentAttempt, paymentReviews, paymentSummary, reconcilePayment, reservationPayment, reversePayment, similarNotice, similarPayments } from './payments';
import { agendaOrders } from './agenda';
import { moveOrder } from './state';
import { continueStoreSale, recoverableStoreSales, registerStoreSale } from './storeSale';

const now = '2026-11-29T05:59:00.000Z';
const lines: QuoteDraft['lines'] = [{ type: 'ajuste', label: 'Envoltura ficticia', amountCents: 500, applyFactor: false }];
const numbers = storedNumbers(lines, [{ id: 'base', label: 'Base', multiplier: '2', isBase: true }], 500);
const draft: QuoteDraft = {
  ...numbers, title: 'Ramo ficticio', id: null, base: null, entry: 'modelo', status: 'borrador', lines,
  modelId: null, variantId: null, clientId: null, useSeasonPrices: false, finalReason: null, shareImage: false,
  finalPriceCents: 500, manualPriceReferenceCents: null, budgetCents: null,
};
const source = { kind: 'counter', id: 'quote-ficticia', draft } as const;
const delivery = defaultDelivery(new Date(now));
const today = localDate(new Date(now));
const remote = (op: Operation, patch = {}): RemoteRecord => ({
  entity: op.entity, id: op.entityId, fields: { ...op.fields, ...patch },
  revision: 1, lastOpId: op.opId, updatedBy: 'D3', seq: 1, deleted: false,
});

function fakeTransport(result: (op: Operation) => OpResult | null, capabilities: string[] | null = [ORDERS_CAPABILITY]): Transport {
  return {
    async push(request) {
      const response = request.ops.slice(0, 1).map(result).filter((entry) => entry !== null);
      return { status: 200, body: { epoch: '', results: response } };
    },
    async pull() {
      return { status: 200, body: { epoch: '', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0, ...(capabilities && { capabilities }) } };
    },
  };
}

async function fixture(transport: Transport, code = 'D3', negotiated = true) {
  const factory = new IDBFactory();
  const name = 'pedidos-ficticios';
  const make = (store: IndexedDbRecordStore): CatalogDeps => {
    const newId = () => crypto.randomUUID();
    return { store, newId, now: () => now, author: 'uid-ficticio', engine: new SyncEngine(store, transport, { deviceId: 'dev-ficticio', deviceCode: code }, newId) };
  };
  const first = await IndexedDbRecordStore.open(name, factory);
  if (negotiated) await first.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY });
  return { first, deps: make(first), reopen: async () => make(await IndexedDbRecordStore.open(name, factory)) };
}

describe('durable order conversion', () => {
  it.each([null, '2026-11-28', '2026-11-27', '2026-10-15'])('reabre el apartado con la recepción declarada (%s)', async (effectiveDate) => {
    const { first, deps, reopen } = await fixture(fakeTransport(() => null));
    const accepted = { kind: 'quote', id: 'cotizacion-envio' } as const;
    await first.applyPullPage([{ entity: 'quote', id: accepted.id, fields: {
      title: draft.title, status: 'aceptada', entry: 'modelo', clientId: 'clienta', finalPriceCents: 108000,
      shareDepositPercent: 50, lines: JSON.stringify(lines),
    }, revision: 1, lastOpId: null, updatedBy: null, seq: 1, deleted: false }], {});
    const payment = reservationPayment(effectiveDate
      ? { received: true, amountCents: 54000, method: 'transferencia', effectiveDate } : { received: false });
    await convertOrder(deps, 'apartado', accepted, {
      ...delivery, modality: 'envio', shiftId: 't1', address: 'Domicilio ficticio', shippingCents: 8000, payment,
    });
    first.close();
    const restored = await reopen();
    const { orders, payments } = readOrders(await restored.store.listRecords());
    expect(orders).toMatchObject([{ state: effectiveDate ? 'confirmado' : 'pendiente_anticipo', totalCents: 116000 }]);
    expect(payments).toMatchObject(effectiveDate
      ? [{ orderId: 'apartado', amountCents: 54000, method: 'transferencia', effectiveDate, createdAt: now }] : []);
    expect(paymentSummary(orders[0]!.totalCents, payments).balance).toBe(effectiveDate ? 62000n : 116000n);
    if (!effectiveDate) expect((await restored.store.listPending())[0]!.op.initialPayment).toBeUndefined();
    if (restored.store instanceof IndexedDbRecordStore) restored.store.close();
  });

  it.each(['2026-02-30', '2026-11-29'])('una fecha de recepción inválida o futura no deja un pedido a medias (%s)', async (effectiveDate) => {
    const { deps } = await fixture(fakeTransport(() => null));
    await expect(convertOrder(deps, 'apartado', source, {
      ...delivery, payment: { amountCents: 100, method: 'tarjeta', effectiveDate },
    })).rejects.toThrow(/fecha/);
    expect(await deps.store.listPending()).toEqual([]);
    expect(await deps.store.listRecords()).toEqual([]);
  });

  it('registers the full store payment and delivers the order, with both reversals available', async () => {
    const { deps } = await fixture(fakeTransport(() => null));
    const input = { method: 'tarjeta', name: 'Lía ficticia', note: 'Pago de prueba' } as const;
    const order = await registerStoreSale(deps, 'venta-p02', source, input);
    const repeated = await registerStoreSale(deps, order.id, source, input);
    const { orders, payments } = readOrders(await deps.store.listRecords());

    expect(repeated).toEqual(order);
    expect(orders).toHaveLength(1);
    expect(order).toMatchObject({ state: 'entregado', fields: { receiverName: input.name, deliveryCapturedBy: deps.author } });
    expect(order.stateHistory.map(({ to }) => to)).toEqual(['en_produccion', 'listo', 'entregado']);
    expect(payments).toMatchObject([{ amountCents: 500, method: 'tarjeta', note: input.note, orderId: order.id }]);
    expect(paymentSummary(order.totalCents, payments).balance).toBe(0n);
    expect(agendaOrders(orders, 'hoy', new Date(now), '', new Map(), []).orders).toEqual([]);
    expect(agendaOrders(orders, 'hoy', new Date(now), order.folio, new Map(), []).orders).toEqual(orders);
    const queue = await deps.store.listPending();
    expect(queue.map(({ op }) => op.kind)).toEqual(['create', 'update', 'update', 'update']);
    expect(queue.slice(1).map(({ op }) => op.prevOpId)).toEqual(queue.slice(0, -1).map(({ op }) => op.opId));

    await expect(moveOrder(deps, order, 'listo')).rejects.toThrow('escribe el motivo');
    await moveOrder(deps, order, 'listo', { reason: 'Entrega corregida' });
    await reversePayment(deps, payments[0]!);
    const corrected = readOrders(await deps.store.listRecords());
    expect(corrected.orders[0]).toMatchObject({ state: 'listo', stateHistory: [...order.stateHistory, { reason: 'Entrega corregida' }] });
    expect(paymentSummary(order.totalCents, corrected.payments).balance).toBe(500n);
    expect(agendaOrders(corrected.orders, 'hoy', new Date(now), '', new Map(), []).total).toBe(1);
    await expect(registerStoreSale(deps, order.id, source, input)).rejects.toThrow('Revisa el pedido y el pago');
  });

  it('resumes an interrupted sale with its original payment and folio after reopening', async () => {
    const { first, deps, reopen } = await fixture(fakeTransport(() => null));
    const input = { method: 'transferencia', name: '', note: '' } as const;
    const save = first.saveLocalMutation.bind(first);
    vi.spyOn(first, 'saveLocalMutation').mockImplementation(async (...args) => {
      if (args[1].fields.state === 'listo') throw new Error('Interrupción de prueba');
      return save(...args);
    });
    await expect(registerStoreSale(deps, 'venta-p02', source, input)).rejects.toThrow('Interrupción de prueba');
    const saved = readOrders(await first.listRecords());
    expect(saved.orders).toMatchObject([{ state: 'en_produccion' }]);
    expect(saved.payments).toHaveLength(1);
    first.close();

    const restored = await reopen();
    const resumedAt = '2026-11-30T21:35:00.000Z';
    const order = await registerStoreSale({ ...restored, now: () => resumedAt }, 'venta-p02', source, input);
    expect(order).toMatchObject({
      folio: saved.orders[0]!.folio, state: 'entregado', fields: { deliveredAt: now, deliveryCapturedAt: resumedAt },
    });
    expect(readOrders(await restored.store.listRecords()).payments).toEqual(saved.payments);
  });

  it('offers the unfinished sale after reopening without its old IDs, continues it once and still allows a new sale', async () => {
    const { first, deps, reopen } = await fixture(fakeTransport(() => null));
    const input = { method: 'efectivo', name: '', note: '' } as const;
    const save = first.saveLocalMutation.bind(first);
    vi.spyOn(first, 'saveLocalMutation').mockImplementation(async (...args) => {
      if (args[1].fields.state === 'listo') throw new Error('Interrupción de prueba');
      return save(...args);
    });
    await expect(registerStoreSale(deps, 'venta-original', source, input)).rejects.toThrow('Interrupción de prueba');
    first.close();

    // The screen opens again with fresh IDs, as Root does on each entry: nothing carries the old order ID.
    const restored = await reopen();
    const freshSource = { ...source, id: 'quote-otra-entrada' } as const;
    const readBook = async () => readOrders(await restored.store.listRecords(), await restored.store.listPending(),
      await restored.store.getMeta(STORE_SALE_META));
    let book = await readBook();
    const offered = recoverableStoreSales(freshSource.draft, book.orders, book.payments, book.openStoreSales, today);
    expect(offered.map(({ order }) => [order.id, order.state])).toEqual([['venta-original', 'en_produccion']]);
    expect(recoverableStoreSales({ ...draft, title: 'Otro ramo ficticio' }, book.orders, book.payments, book.openStoreSales, today)).toEqual([]);
    // MI-5: the next shop day the interruption is no longer offered; it stays on the agenda to be resolved in P-01.
    expect(recoverableStoreSales(freshSource.draft, book.orders, book.payments, book.openStoreSales, '2026-11-29')).toEqual([]);

    const continued = await continueStoreSale(restored, offered[0]!.order);
    book = await readBook();
    expect(continued).toMatchObject({ id: 'venta-original', state: 'entregado' });
    expect(book.orders).toHaveLength(1);
    expect(book.payments).toHaveLength(1);
    expect(book.openStoreSales).toEqual([]);
    expect(recoverableStoreSales(freshSource.draft, book.orders, book.payments, book.openStoreSales, today)).toEqual([]);
    expect(await continueStoreSale(restored, continued)).toMatchObject({ id: 'venta-original', state: 'entregado' });
    expect(readOrders(await restored.store.listRecords()).payments).toHaveLength(1);

    // «Venta nueva» is a second physical sale of the same bouquet: it gets its own order, folio and payment.
    const second = await registerStoreSale(restored, 'venta-nueva', freshSource, input);
    book = readOrders(await restored.store.listRecords());
    expect(second).toMatchObject({ id: 'venta-nueva', state: 'entregado' });
    expect(second.folio).not.toBe(continued.folio);
    expect(book.orders).toHaveLength(2);
    expect(book.payments.map(({ orderId }) => orderId).sort()).toEqual(['venta-nueva', 'venta-original']);
  });

  it('never offers a paid pickup order saved by another flow as an interrupted store sale (MA-1)', async () => {
    const { deps } = await fixture(fakeTransport(() => null));
    // The previous «Guardar venta»: a counter sale paid in full that waits on the agenda for its pickup day.
    const later = await convertOrder(deps, 'mostrador-anterior', source, {
      modality: 'recoleccion', deliveryDate: '2026-12-01', shippingCents: 0,
      payment: { amountCents: 500, method: 'efectivo', effectiveDate: today },
    });
    const sameDay = await convertOrder(deps, 'mostrador-hoy', { ...source, id: 'quote-ficticia-hoy' }, {
      ...delivery, payment: { amountCents: 500, method: 'efectivo', effectiveDate: today },
    });
    expect([later.state, sameDay.state]).toEqual(['confirmado', 'confirmado']);
    // Even a stray mark cannot pull in an order whose pickup day is not the day it was sold.
    await deps.store.setMeta({ [STORE_SALE_META]: JSON.stringify([{ orderId: later.id, day: today }]) });
    const book = readOrders(await deps.store.listRecords(), [], await deps.store.getMeta(STORE_SALE_META));
    expect(recoverableStoreSales(draft, book.orders, book.payments, book.openStoreSales, today)).toEqual([]);
    expect(recoverableStoreSales(draft, book.orders, book.payments, [], today)).toEqual([]);
    expect(agendaOrders(book.orders, 'proximos', new Date(now), '', new Map(), []).orders.map(({ id }) => id)).toContain(later.id);
  });

  it('keeps an order pending while its transitions wait in the queue after the creation was confirmed', async () => {
    const transport = fakeTransport((op) => {
      if (op.kind !== 'create') throw new NetworkError();
      const payment = op.initialPayment;
      const related = payment ? [{ ...remote(op), entity: 'payment' as const, id: payment.id, fields: payment.fields }] : undefined;
      return { opId: op.opId, status: 'applied', record: remote(op), related };
    });
    const { deps, reopen, first } = await fixture(transport);
    await registerStoreSale(deps, 'venta-cola', source, { method: 'efectivo', name: '', note: '' });
    await deps.engine.sync();
    const queue = await deps.store.listPending();
    expect(queue.map(({ op }) => op.kind)).toEqual(['update', 'update', 'update']);
    const records = await deps.store.listRecords();
    expect(records.find(({ entity, id }) => entity === 'order' && id === 'venta-cola')?.seq).toBeGreaterThan(0);
    expect(readOrders(records, queue).orders).toMatchObject([{ id: 'venta-cola', state: 'entregado', pending: true }]);
    // Without the queue the confirmed sequence alone would hide the pending delivery: the regression of M2.
    expect(readOrders(records).orders[0]!.pending).toBe(false);
    first.close();

    const restored = await reopen();
    const reopened = readOrders(await restored.store.listRecords(), await restored.store.listPending());
    expect(reopened.orders).toMatchObject([{ id: 'venta-cola', pending: true }]);
  });

  it.each([null, 0, -500, 3.5])('does not enqueue a sale without a valid payable price (%s)', async (finalPriceCents) => {
    const { deps } = await fixture(fakeTransport(() => null));
    const invalid = { ...source, draft: { ...draft, finalPriceCents } };
    await expect(registerStoreSale(deps, 'venta-p02', invalid, { method: 'efectivo', name: '', note: '' })).rejects.toThrow('Revisa el precio');
    expect(await deps.store.listRecords()).toEqual([]);
  });

  it('keeps quote writes available on a Worker without orders-v1 and rejects new orders and payments', async () => {
    const transport = fakeTransport((op) => ({ opId: op.opId, status: 'applied', record: remote(op) }), null);
    const sent = vi.spyOn(transport, 'push');
    const { deps } = await fixture(transport, 'D3', false);
    await deps.engine.sync();
    expect(await deps.engine.ordersEnabled()).toBe(false);
    await expect(convertOrder(deps, 'pedido-ficticio', source, delivery)).rejects.toThrow('Pedidos está en pausa');
    await expect(deps.engine.appendPayment('pago-ficticio', {})).rejects.toThrow('Pedidos está en pausa');
    expect(await deps.store.listPending()).toEqual([]);
    await deps.engine.create('quote', 'cotizacion-ficticia', { status: 'borrador' });
    await deps.engine.sync();
    expect(sent.mock.calls.map(([request]) => [request.protocolVersion, request.ops.map((op) => op.entity)])).toEqual([[PROTOCOL_VERSION, ['quote']]]);
  });

  it('leaves queued orders and quotes intact if the old Worker rejects v3', async () => {
    const transport = fakeTransport((op) => ({ opId: op.opId, status: 'applied', record: remote(op) }), null);
    const sent = vi.spyOn(transport, 'push').mockResolvedValue({ status: 426, body: { error: 'protocol_unsupported' } });
    const { deps } = await fixture(transport);
    await convertOrder(deps, 'pedido-ficticio', source, delivery);
    await deps.engine.create('quote', 'cotizacion-ficticia', { status: 'borrador' });
    expect(await deps.engine.sync()).toMatchObject({ state: 'update_required', pushed: 0, pending: 2 });
    expect(sent.mock.calls.map(([request]) => [request.protocolVersion, request.ops.map((op) => op.entity)]))
      .toEqual([[PROTOCOL_VERSION, ['order', 'quote']]]);
    expect(await deps.store.listPending()).toMatchObject([
      { op: { entity: 'order', entityId: 'pedido-ficticio' } },
      { op: { entity: 'quote', entityId: 'cotizacion-ficticia' } },
    ]);
  });

  it.each(['applied', 'duplicate'] as const)('retains an advance for review when %s lacks its canonical payment', async (status) => {
    const transport = fakeTransport((op) => ({ opId: op.opId, status, record: remote(op) }));
    const { first, deps, reopen } = await fixture(transport);
    await convertOrder(deps, 'pedido-ficticio', source, {
      ...delivery, payment: { amountCents: 100, method: 'efectivo', effectiveDate: '2026-11-28' },
    });
    expect(await deps.engine.sync()).toMatchObject({ pushed: 0, failed: 1, pending: 0 });
    first.close();
    const restored = await reopen();
    expect(readOrders(await restored.store.listRecords()).payments).toEqual([]);
    expect(await restored.store.listFailed()).toMatchObject([{ reason: 'missing_order_payment', op: { initialPayment: { fields: { amountCents: 100 } } } }]);
    expect(paymentReviews(await restored.store.listFailed())).toMatchObject([{ fields: { amountCents: 100 } }]);
  });

  it('counts unreadable, active orders and payments without adapting historical fields', async () => {
    const { deps } = await fixture(fakeTransport(() => null));
    const old = { ...remote({ entity: 'order', entityId: 'antiguo', opId: 'op', kind: 'create', protocolVersion: 1, deviceId: 'D3', fields: { state: 'nuevo' } }) };
    await deps.store.applyPullPage([old, { ...old, id: 'baja', deleted: true }, { ...old, entity: 'payment', id: 'pago-antiguo', fields: { reference: 'prueba' } }], {});
    expect(readOrders(await deps.store.listRecords())).toMatchObject({ orders: [], payments: [], unreadable: 2 });
  });

  it('attributes unreadable orders separately from unreadable payments', () => {
    const badOrder = remote({ entity: 'order', entityId: 'ilegible', opId: 'op', kind: 'create',
      protocolVersion: 1, deviceId: 'D3', fields: { state: 'invalid', clientId: 'lia' } });
    const payment = { ...badOrder, entity: 'payment' as const, id: 'pago-ilegible', fields: { clientId: 'otra' } };
    expect(readOrders([payment])).toMatchObject({
      unreadable: 1, unreadableClientIds: new Set(), unreadableWithoutClient: false,
    });
    expect(readOrders([payment, badOrder])).toMatchObject({
      unreadable: 2, unreadableClientIds: new Set(['lia']), unreadableWithoutClient: false,
    });
    expect(readOrders([badOrder, { ...badOrder, id: 'otro', fields: { clientId: '   ' } }])).toMatchObject({
      unreadable: 2, unreadableClientIds: new Set(['lia']), unreadableWithoutClient: true,
    });
  });

  it('rejects two local order IDs for the same accepted quote before enqueueing a second write', async () => {
    const { deps } = await fixture(fakeTransport(() => null));
    const accepted = { kind: 'quote', id: 'cotizacion-propia' } as const;
    await deps.store.applyPullPage([{ entity: 'quote', id: accepted.id, fields: {
      title: draft.title, status: 'aceptada', entry: 'modelo', clientId: 'cliente-ficticio', finalPriceCents: 500, lines: JSON.stringify(lines),
    }, revision: 1, lastOpId: null, updatedBy: null, seq: 1, deleted: false }], {});
    await convertOrder(deps, 'pedido-a', accepted, delivery);
    await expect(convertOrder(deps, 'pedido-b', accepted, delivery)).rejects.toThrow('Esta cotización ya se convirtió en pedido.');
    expect(await deps.store.getRecord('order', 'pedido-b')).toBeNull();
    expect(await deps.store.listPending()).toMatchObject([{ op: { entityId: 'pedido-a' } }]);
  });

  it('keeps counter acceptance, folio and one intent together through interruption and reopen', async () => {
    let sends = 0;
    let applied: RemoteRecord | null = null;
    const ids: string[] = [];
    const transport = fakeTransport((op) => {
      ids.push(op.opId);
      applied ??= remote(op, { folio: 'D3-0001-B', folioReview: true });
      if (++sends === 1) throw new NetworkError();
      const payment = op.initialPayment;
      const related = payment ? [{ ...remote(op), entity: 'payment' as const, id: payment.id, fields: payment.fields }] : undefined;
      return { opId: op.opId, status: 'duplicate', record: applied, related };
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

  it.each([true, false])('keeps an order whose quote the partner changed, with its payment, until the florist recovers or discards it (advance %s)', async (advance) => {
    const transport = fakeTransport((op) => ({ opId: op.opId, status: 'invalid', reason: 'quote_not_accepted', record: null }));
    const { first, deps, reopen } = await fixture(transport);
    await deps.store.applyPullPage([{ ...remote({
      entity: 'quote', entityId: 'quote-propia', fields: { title: draft.title, status: 'aceptada', entry: 'modelo',
        clientId: 'cliente-ficticio', finalPriceCents: 500, lines: JSON.stringify(lines) },
      kind: 'create', opId: 'quote-op', deviceId: 'dev-ficticio', protocolVersion: 1,
    }) }], {});
    await convertOrder(deps, 'pedido-ficticio', { kind: 'quote', id: 'quote-propia' }, {
      ...delivery, ...(advance && { payment: { amountCents: 200, method: 'efectivo', effectiveDate: '2026-11-28' } as const }),
    });
    expect(await deps.engine.sync()).toMatchObject({ failed: 1, pending: 0 });
    first.close();
    const restored = await reopen();
    const [failed] = await restored.store.listFailed();
    expect(rejectedOrderCapture(failed!)).toMatchObject({ id: 'pedido-ficticio', totalCents: 500, deliveryDate: delivery.deliveryDate });
    expect(failed!.op.initialPayment?.fields.amountCents).toBe(advance ? 200 : undefined);
    const reviews = paymentReviews([failed!]);
    expect(reviews).toMatchObject(advance ? [{ paymentId: failed!.op.initialPayment!.id, fields: { amountCents: 200 }, rejectedOrder: { folio: failed!.op.fields.folio } }] : []);
  });

  it.each(['quote_not_accepted', 'gone'])('moves the advance of a rejected order (%s) to another one without discarding the capture', async (reason) => {
    const { deps } = await fixture(fakeTransport((op) => op.entityId === 'pedido-perdido'
      ? { opId: op.opId, status: reason === 'gone' ? 'gone' : 'invalid', reason, record: null } : null));
    await convertOrder(deps, 'pedido-perdido', source, { ...delivery, payment: { amountCents: 200, method: 'efectivo', effectiveDate: '2026-11-28' } });
    await deps.engine.sync();
    await convertOrder(deps, 'pedido-nuevo', { ...source, id: 'otra-cotizacion' }, delivery);
    const failed = await deps.store.listFailed();
    const [review] = paymentReviews(failed);
    await expect(reconcilePayment(deps, review!, 'pedido-nuevo', false)).rejects.toThrow('Confirma');
    expect(await reconcilePayment(deps, review!, 'pedido-nuevo', true)).toEqual({ status: 'saved', orderId: 'pedido-nuevo' });
    const { payments } = readOrders(await deps.store.listRecords());
    expect(payments).toMatchObject([{ orderId: 'pedido-nuevo', amountCents: 200 }]);
    const [kept] = await deps.store.listFailed();
    expect(rejectedOrderCapture(kept!)).toMatchObject({ id: 'pedido-perdido', deliveryDate: delivery.deliveryDate });
    expect(paymentReviews([kept!], [], payments)).toEqual([]);
    // A second tap with the old review never records it twice.
    expect(await reconcilePayment(deps, review!, 'pedido-nuevo', true)).toMatchObject({ status: 'already_recorded', orderId: 'pedido-nuevo' });
    expect(readOrders(await deps.store.listRecords()).payments).toHaveLength(1);
    expect(await deps.store.listFailed()).toHaveLength(1);
  });

  it('#262: a payment refused for its future date is captured again with the day she writes, and says if one like it exists', async () => {
    const { deps } = await fixture(fakeTransport(() => null));
    await convertOrder(deps, 'pedido-nuevo', { ...source, id: 'otra-cotizacion' }, delivery);
    const fields = { orderId: 'pedido-perdido', amountCents: 200, method: 'efectivo', effectiveDate: '2026-11-30', createdBy: 'uid-ficticio', createdAt: now };
    const review = {
      opId: 'op-futuro', paymentId: 'pago-futuro', fields, trace: 'failed' as const, reason: 'bad_fields:effectiveDate:futuro',
      recoveredOrderId: null, recoveredPayment: null, collisionPending: false,
    };
    expect(futurePaymentDate(fields, new Date(now))).toBe(true);
    // The same date fails again, as before.
    await expect(reconcilePayment(deps, review, 'pedido-nuevo', true)).rejects.toThrow('No puede ser futura');
    expect(await reconcilePayment(deps, review, 'pedido-nuevo', true, '2026-11-28')).toEqual({ status: 'saved', orderId: 'pedido-nuevo' });
    const { orders, payments } = readOrders(await deps.store.listRecords());
    expect(payments).toMatchObject([{ orderId: 'pedido-nuevo', amountCents: 200, method: 'efectivo', effectiveDate: '2026-11-28' }]);
    // The other phone got the same refusal: its review warns that one like it is in the account, and does not block.
    const twin = { ...fields, effectiveDate: '2026-11-28' };
    const same = similarPayments(twin, payments, ['pago-de-otro-telefono']);
    expect(same).toHaveLength(1);
    expect(similarNotice(same, orders)).toMatch(/^Ya hay un pago igual en .+ · .+\. Revisa que no sea el mismo antes de anotarlo\.$/);
    expect(similarPayments({ ...twin, method: 'tarjeta' }, payments)).toEqual([]);
    expect(similarPayments({ ...twin, amountCents: 300 }, payments)).toEqual([]);
    expect(paymentAttempt(fields, new Date(now))).toBe('$2.00, del 30 de noviembre, en efectivo');
  });

  it('#262: a refused order capture says when an order like it is already in the account', async () => {
    const { deps } = await fixture(fakeTransport((op) => op.entityId === 'pedido-perdido'
      ? { opId: op.opId, status: 'invalid', reason: 'quote_not_accepted', record: null } : null));
    await convertOrder(deps, 'pedido-perdido', source, delivery);
    await deps.engine.sync();
    const [failed] = await deps.store.listFailed();
    const capture = rejectedOrderCapture(failed!)!;
    expect(similarOrders(capture, [])).toEqual([]);
    await convertOrder(deps, 'pedido-otro-telefono', { ...source, id: 'otra-cotizacion' }, delivery);
    const { orders } = readOrders(await deps.store.listRecords());
    expect(similarOrders(capture, orders).map((order) => order.id)).toEqual(['pedido-otro-telefono']);
    expect(similarOrders(capture, orders.map((order) => ({ ...order, totalCents: order.totalCents + 1 })))).toEqual([]);
  });

  it('does not offer as lost an order that the account already has, or whose payment is the one in question', async () => {
    const { deps } = await fixture(fakeTransport(() => null));
    await convertOrder(deps, 'pedido-ficticio', source, { ...delivery, payment: { amountCents: 200, method: 'efectivo', effectiveDate: '2026-11-28' } });
    const { op } = (await deps.store.listPending())[0]!;
    const cases = [['payment_id_in_use', null], ['missing_order_payment', remote(op)], ['id_in_use', remote(op)]] as const;
    for (const [reason, record] of cases) {
      const failed = { op, localSeq: 1, reason, record };
      expect(rejectedOrderCapture(failed)).toBeNull();
      expect(paymentReviews([failed])).toHaveLength(1);
    }
    const unreadable = { op: { ...op, fields: { ...op.fields, lines: 'no' } }, localSeq: 1, reason: 'bad_fields:lines', record: null };
    expect(rejectedOrderCapture(unreadable)).toBeNull();
    expect(paymentReviews([unreadable])).toHaveLength(1);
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
