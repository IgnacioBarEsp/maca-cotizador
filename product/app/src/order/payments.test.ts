import { describe, expect, it } from 'vitest';
import { NetworkError, SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { FailedOp } from '../../../shared/src/protocol/store';
import { UnlinkedTransport } from '../sync/http-transport';
import { saveStatus } from '../ui/saveStatus';
import { paymentReviewLine, paymentReviews, paymentSummary, readPayments, reconcilePayment, reversePayment, savePayment } from './payments';

async function fixture() {
  const now = () => '2026-11-29T06:30:00Z';
  const store = new MemoryRecordStore();
  const newId = () => crypto.randomUUID();
  const engine = new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId);
  await store.applyPullPage([{ id: 'order', entity: 'order', revision: 1, seq: 1, fields: { totalCents: 100 }, deleted: false, lastOpId: null, updatedBy: null }], {});
  return { store, newId, now, engine, author: 'persona-ficticia' };
}

const payment = { amountCents: 100, method: 'efectivo', effectiveDate: '2026-11-28' } as const;

describe('order payments', () => {
  it('rechaza un saldo obsoleto antes de anexar y admite sobrepago después de revisarlo', async () => {
    const deps = await fixture();
    await savePayment(deps, 'order', { ...payment, amountCents: 60 }, 'primero');
    await expect(savePayment(deps, 'order', payment, 'segundo', 100n)).rejects.toThrow('El saldo cambió');
    expect(await deps.store.listPending()).toHaveLength(1);
    expect(await deps.store.getRecord('payment', 'segundo')).toBeNull();
    await savePayment(deps, 'order', payment, 'segundo', 40n);
    expect(paymentSummary(100, readPayments(await deps.store.listRecords())).balance).toBe(-60n);
  });

  it('sin red, el pago se guarda en el teléfono, cuenta como «solo aquí» y no falla (lote 1, R2 de Fable, punto 3)', async () => {
    const deps = await fixture();
    const offline = { push: () => Promise.reject(new NetworkError('sin red')), pull: () => Promise.reject(new NetworkError('sin red')) };
    const engine = new SyncEngine(deps.store, offline, { deviceId: 'local', deviceCode: 'L0' }, deps.newId);
    await expect(savePayment({ ...deps, engine }, 'order', { ...payment, amountCents: 40 }, 'sin-red')).resolves.toBeTruthy();
    const report = await engine.sync();
    expect(report.state).toBe('offline');
    expect(await deps.store.getRecord('payment', 'sin-red')).toMatchObject({ deleted: false, fields: { amountCents: 40 } });
    expect(paymentSummary(100, readPayments(await deps.store.listRecords())).balance).toBe(60n);
    const pending = (await deps.store.listPending()).length;
    expect(pending).toBe(1);
    expect(await deps.store.listFailed()).toEqual([]);
    expect(saveStatus({ linked: true, state: report.state, pending, notices: 0 }).label).toBe('Sin conexión · 1 solo aquí');
  });

  it('no anota un pago nuevo en un pedido cancelado y sí deja anular el anterior (lote 1, V2)', async () => {
    const deps = await fixture();
    await savePayment(deps, 'order', { ...payment, amountCents: 40 }, 'anticipo');
    await deps.store.applyPullPage([{ id: 'order', entity: 'order', revision: 2, seq: 2, fields: { totalCents: 100, state: 'cancelado' }, deleted: false, lastOpId: null, updatedBy: null }], {});
    await expect(savePayment(deps, 'order', payment, 'despues')).rejects.toThrow('El pedido está cancelado');
    expect(await deps.store.getRecord('payment', 'despues')).toBeNull();
    const [original] = readPayments(await deps.store.listRecords());
    await expect(reversePayment(deps, original!)).resolves.toBe(true);
  });

  it('conciliar no lleva un pago a un pedido que se canceló mientras se revisaba (lote 1, Blocker 3 de Astra)', async () => {
    const deps = await fixture();
    const op = await deps.engine.appendPayment('lost', { ...payment, orderId: 'old' });
    await deps.store.applyPushResults({
      removeOpIds: [], records: [{ id: 'lost', entity: 'payment', deleted: true, fields: {}, revision: 0, seq: 0, updatedBy: null, lastOpId: null }],
      failed: [{ op, record: null, reason: 'gone', localSeq: 1 }], conflicts: [],
    });
    const [review] = paymentReviews(await deps.store.listFailed());
    // She picked «order» as the destination; it gets cancelled before she saves.
    await deps.store.applyPullPage([{ id: 'order', entity: 'order', revision: 2, seq: 2, fields: { totalCents: 100, state: 'cancelado' }, deleted: false, lastOpId: null, updatedBy: null }], {});
    await expect(reconcilePayment(deps, review!, 'order', true)).rejects.toThrow('El pedido está cancelado');
    expect(readPayments(await deps.store.listRecords())).toEqual([]);
    expect(await deps.store.listFailed()).toHaveLength(1);
  });

  it('rejects local removal of an append-only payment without a tombstone or another queued write', async () => {
    const deps = await fixture();
    await savePayment(deps, 'order', payment, 'realizado');
    const before = await deps.store.listPending();
    await expect(deps.engine.remove('payment', 'realizado')).rejects.toThrow('Un pago no se borra');
    expect(await deps.store.getRecord('payment', 'realizado')).toMatchObject({ deleted: false, fields: { amountCents: 100 } });
    expect(await deps.store.listPending()).toEqual(before);
  });

  it('tracks overpayment, effective date, author and one reversal despite parallel taps', async () => {
    const deps = await fixture();
    await savePayment(deps, 'order', payment);
    await savePayment(deps, 'order', payment);
    const payments = readPayments(await deps.store.listRecords());
    expect(paymentSummary(100, payments)).toEqual({ paid: 200n, balance: -100n });
    expect(payments[0]).toMatchObject({ effectiveDate: '2026-11-28', createdAt: deps.now(), createdBy: deps.author });
    const outcomes = await Promise.allSettled([reversePayment(deps, payments[0]!), reversePayment(deps, payments[0]!)]);
    expect(outcomes.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(1);
    expect(outcomes.find((outcome) => outcome.status === 'rejected')).toMatchObject({ reason: { message: 'Ya se anuló este pago.' } });
    expect(paymentSummary(100, readPayments(await deps.store.listRecords()))).toEqual({ paid: 100n, balance: 0n });
    await expect(savePayment(deps, 'order', { ...payment, effectiveDate: '2026-11-30' })).rejects.toThrow('No puede ser futura');
  });

  it('does not reassign a losing payment without a human confirmation or repeat a completed review', async () => {
    const deps = await fixture();
    const op = await deps.engine.appendPayment('lost', { ...payment, orderId: 'old' });
    const failed: FailedOp = { op, record: null, reason: 'gone', localSeq: 1 };
    await deps.store.applyPushResults({
      removeOpIds: [], records: [{ id: 'lost', entity: 'payment', deleted: true, fields: {}, revision: 0, seq: 0, updatedBy: null, lastOpId: null }],
      failed: [failed], conflicts: [],
    });
    const reviews = paymentReviews(await deps.store.listFailed());
    expect(reviews).toMatchObject([{ opId: op.opId, paymentId: 'lost', fields: op.fields, trace: 'failed', reason: 'gone', recoveredOrderId: null }]);
    expect(readPayments(await deps.store.listRecords())).toEqual([]);
    await expect(reconcilePayment(deps, reviews[0]!, 'order', false)).rejects.toThrow('Confirma');
    expect(await reconcilePayment(deps, reviews[0]!, 'order', true)).toEqual({ status: 'saved', orderId: 'order' });
    expect(await reconcilePayment(deps, reviews[0]!, 'order', true)).toEqual({
      status: 'already_recorded', orderId: 'order', paymentId: op.opId, amountCents: 100, effectiveDate: '2026-11-28',
    });
    expect(readPayments(await deps.store.listRecords())).toMatchObject([{ id: op.opId, orderId: 'order', amountCents: 100 }]);
    expect(await deps.store.listFailed()).toEqual([]);
  });

  it('muestra el pedido real A si el pago ya se anotó o llegó id_in_use y mantiene reintento seguro ante fallo previo (#178)', async () => {
    const deps = await fixture();
    await deps.store.applyPullPage([
      { id: 'pedido-a', entity: 'order', revision: 1, seq: 1, fields: {}, deleted: false, lastOpId: null, updatedBy: null },
      { id: 'pedido-b', entity: 'order', revision: 1, seq: 2, fields: {}, deleted: false, lastOpId: null, updatedBy: null },
    ], {});

    // 1. Fallo previo al guardar conserva la revisión intacta y reintento posterior escribe una sola vez.
    const pendingOp = await deps.engine.appendPayment('pago-pendiente', { ...payment, orderId: 'old' });
    await deps.store.applyPushResults({
      removeOpIds: [],
      records: [{ id: 'pago-pendiente', entity: 'payment', deleted: true, fields: {}, revision: 0, seq: 0, updatedBy: null, lastOpId: null }],
      failed: [{ op: pendingOp, record: null, reason: 'unknown_order', localSeq: 1 }],
      conflicts: [],
    });
    const pendingReviews = paymentReviews(await deps.store.listFailed());
    await expect(reconcilePayment(deps, pendingReviews[0]!, 'pedido-inexistente', true)).rejects.toThrow('ya no está disponible');
    expect(await deps.store.listFailed()).toHaveLength(1);
    const concurrent = await Promise.all([
      reconcilePayment(deps, pendingReviews[0]!, 'pedido-a', true),
      reconcilePayment(deps, pendingReviews[0]!, 'pedido-b', true),
    ]);
    expect(concurrent[0]).toEqual({ status: 'saved', orderId: 'pedido-a' });
    expect(readPayments(await deps.store.listRecords())).toHaveLength(1);
    expect(await deps.store.listFailed()).toEqual([]);

    // 2. Dos intentos con mismo ID producen id_in_use con el registro del pedido A, sin escribir en B,
    // conservando importe y fecha canónicos ($88.00 / 2026-11-27) distintos del intento rechazado ($12.00 / 2026-11-29).
    const conflictOp = await deps.engine.appendPayment('pago-compartido', {
      amountCents: 1200, method: 'efectivo', effectiveDate: '2026-11-29', orderId: 'pedido-b',
    });
    const winningRecord = {
      id: 'pago-compartido', entity: 'payment' as const, revision: 1, seq: 3, lastOpId: 'op-a', updatedBy: 'd1', deleted: false,
      fields: { amountCents: 8800, method: 'transferencia', effectiveDate: '2026-11-27', orderId: 'pedido-a', createdAt: deps.now(), createdBy: 'd1', reverses: null, note: null },
    };
    await deps.store.applyPushResults({
      removeOpIds: [],
      records: [winningRecord],
      failed: [{ op: conflictOp, record: winningRecord, reason: 'id_in_use', localSeq: 2 }],
      conflicts: [],
    });
    const conflictReviews = paymentReviews(await deps.store.listFailed());
    expect(conflictReviews).toMatchObject([{
      opId: conflictOp.opId,
      paymentId: 'pago-compartido',
      reason: 'id_in_use',
      recoveredOrderId: 'pedido-a',
      recoveredPayment: { orderId: 'pedido-a', paymentId: 'pago-compartido', amountCents: 8800, effectiveDate: '2026-11-27' },
      collisionPending: false,
    }]);
    expect(await reconcilePayment(deps, conflictReviews[0]!, 'pedido-b', false)).toEqual({
      status: 'already_recorded', orderId: 'pedido-a', paymentId: 'pago-compartido', amountCents: 8800, effectiveDate: '2026-11-27',
    });
    const allPayments = readPayments(await deps.store.listRecords());
    expect(allPayments.filter((entry) => entry.id === 'pago-compartido')).toMatchObject([{ orderId: 'pedido-a', amountCents: 8800 }]);
    expect(allPayments.filter((entry) => entry.orderId === 'pedido-b')).toEqual([]);
    expect(await deps.store.listFailed()).toEqual([]);

    // 3. initialPayment rechazado por payment_id_in_use sin descargar aún A ni related bloquea escribir en B.
    const counterFailOp = {
      opId: 'op-counter-fail', deviceId: 'd2', entity: 'order' as const, entityId: 'pedido-c-rechazado', kind: 'create' as const,
      fields: { quoteId: 'q-c', state: 'confirmado' }, protocolVersion: 3,
      initialPayment: { id: 'pago-aun-no-descargado', fields: { ...payment, amountCents: 1200, orderId: 'pedido-c-rechazado', createdAt: deps.now(), createdBy: 'd2', reverses: null, note: null } },
    };
    await deps.store.saveLocalMutation(
      { id: 'pedido-c-rechazado', entity: 'order', revision: 0, seq: 0, lastOpId: null, updatedBy: null, deleted: false, fields: counterFailOp.fields },
      counterFailOp,
      {},
      [{ id: 'pago-aun-no-descargado', entity: 'payment', revision: 0, seq: 0, lastOpId: null, updatedBy: null, deleted: false, fields: counterFailOp.initialPayment.fields }],
    );
    await deps.store.applyPushResults({
      removeOpIds: [],
      records: [
        { id: 'pedido-c-rechazado', entity: 'order', revision: 0, seq: 0, lastOpId: null, updatedBy: null, deleted: true, fields: {} },
        { id: 'pago-aun-no-descargado', entity: 'payment', revision: 0, seq: 0, lastOpId: null, updatedBy: null, deleted: true, fields: {} },
      ],
      failed: [{ op: counterFailOp, record: null, reason: 'payment_id_in_use', localSeq: 3 }],
      conflicts: [],
    });
    const pendingCollision = paymentReviews(await deps.store.listFailed());
    const entry = pendingCollision.find((item) => item.opId === 'op-counter-fail')!;
    expect(entry).toMatchObject({ recoveredOrderId: null, recoveredPayment: null, collisionPending: true });
    await expect(reconcilePayment(deps, entry, 'pedido-b', true)).rejects.toThrow('Actualiza tus pedidos');
    expect(readPayments(await deps.store.listRecords()).filter((item) => item.orderId === 'pedido-b')).toEqual([]);

    // 4. Colisión de pedido (order id_in_use) con anticipo cuyo ID está libre NO marca colisión de pago y sí permite conciliar.
    const orderCollisionOp = {
      opId: 'op-order-id-in-use', deviceId: 'd2', entity: 'order' as const, entityId: 'pedido-d-libre', kind: 'create' as const,
      fields: { quoteId: 'q-d', state: 'confirmado' }, protocolVersion: 3,
      initialPayment: { id: 'anticipo-libre', fields: { ...payment, amountCents: 3100, orderId: 'pedido-d-libre', createdAt: deps.now(), createdBy: 'd2', reverses: null, note: null } },
    };
    await deps.store.saveLocalMutation(
      { id: 'pedido-d-libre', entity: 'order', revision: 0, seq: 0, lastOpId: null, updatedBy: null, deleted: false, fields: orderCollisionOp.fields },
      orderCollisionOp,
      {},
      [{ id: 'anticipo-libre', entity: 'payment', revision: 0, seq: 0, lastOpId: null, updatedBy: null, deleted: false, fields: orderCollisionOp.initialPayment.fields }],
    );
    await deps.store.applyPushResults({
      removeOpIds: [],
      records: [
        { id: 'pedido-d-libre', entity: 'order', revision: 0, seq: 0, lastOpId: null, updatedBy: null, deleted: true, fields: {} },
        { id: 'anticipo-libre', entity: 'payment', revision: 0, seq: 0, lastOpId: null, updatedBy: null, deleted: true, fields: {} },
      ],
      failed: [{ op: orderCollisionOp, record: null, reason: 'id_in_use', localSeq: 4 }],
      conflicts: [],
    });
    const orderColReview = paymentReviews(await deps.store.listFailed()).find((item) => item.opId === 'op-order-id-in-use')!;
    expect(orderColReview.collisionPending).toBe(false);
    expect(await reconcilePayment(deps, orderColReview, 'pedido-b', true)).toEqual({ status: 'saved', orderId: 'pedido-b' });
    expect(readPayments(await deps.store.listRecords()).filter((item) => item.orderId === 'pedido-b')).toMatchObject([{ amountCents: 3100 }]);

    // 5. Descarga parcial: el pago de un pedido aún no descargado devuelve already_recorded pero CONSERVA la revisión persistida.
    const partialPayment = {
      id: 'pago-pedido-remoto', entity: 'payment' as const, revision: 1, seq: 9, lastOpId: 'op-rem', updatedBy: 'd1', deleted: false,
      fields: { amountCents: 5500, method: 'efectivo', effectiveDate: '2026-11-26', orderId: 'pedido-remoto-aun-no-synced', createdAt: deps.now(), createdBy: 'd1', reverses: null, note: null },
    };
    const partialOp = await deps.engine.appendPayment('pago-pedido-remoto', { ...payment, orderId: 'pedido-b' });
    await deps.store.applyPushResults({
      removeOpIds: [],
      records: [partialPayment],
      failed: [{ op: partialOp, record: partialPayment, reason: 'id_in_use', localSeq: 5 }],
      conflicts: [],
    });
    const partialReview = paymentReviews(await deps.store.listFailed()).find((item) => item.opId === partialOp.opId)!;
    expect(await reconcilePayment(deps, partialReview, 'pedido-b', false)).toMatchObject({
      status: 'already_recorded', orderId: 'pedido-remoto-aun-no-synced', amountCents: 5500,
    });
    expect((await deps.store.listFailed()).some((item) => item.op.opId === partialOp.opId)).toBe(true);
  });
});

describe('#262 (m3): la línea de un pago por revisar', () => {
  const today = new Date('2026-12-10T18:00:00Z');
  const payment = { orderId: 'o1', amountCents: 35000, method: 'efectivo', effectiveDate: '2026-12-08' };

  it('un pago sigue diciendo que no se sumó, o que su fecha es futura', () => {
    expect(paymentReviewLine({ fields: payment }, today)).toBe('No se sumó al pedido. Revisa si ya se anotó antes de elegir uno.');
    expect(paymentReviewLine({ fields: { ...payment, effectiveDate: '2026-12-24' } }, today))
      .toBe('No se sumó porque la fecha es futura. Al revisarlo, escribe el día en que lo recibiste.');
    expect(paymentReviewLine({ fields: payment, rejectedOrder: { folio: 'D1-0007', description: 'Ramo ficticio' } }, today))
      .toBe('Es el anticipo de D1-0007 · Ramo ficticio. Recupera ese pedido y anótalo en el nuevo.');
  });

  it('una anulación no se anuncia como un pago que no se sumó', () => {
    expect(paymentReviewLine({ fields: { ...payment, amountCents: -35000, reverses: 'p1' }, reason: 'reversal_mismatch' }, today))
      .toBe('Esta anulación no se aplicó: el pago original sigue contando.');
  });

  it('re-revisión nube 262a (N3): solo dice que el pago original sigue contando cuando la cuenta lo tiene', () => {
    const reversal = { ...payment, amountCents: -35000, reverses: 'p1' };
    const line = (reason?: string) => paymentReviewLine({ fields: reversal, reason }, today);
    expect(line('unknown_payment')).toBe('Esta anulación no se aplicó: tu cuenta no tiene el pago que anulaba.');
    expect(line('gone')).toBe('Esta anulación no se aplicó: tu cuenta no tiene ese pedido.');
    expect(line('unknown_order')).toBe('Esta anulación no se aplicó: tu cuenta no tiene ese pedido.');
    expect(line()).toBe('Esta anulación no se aplicó. Revisa los pagos del pedido antes de anular otra vez.');
    for (const reason of ['unknown_payment', 'gone', 'unknown_order', undefined]) expect(line(reason)).not.toMatch(/sigue contando/);
  });
});
