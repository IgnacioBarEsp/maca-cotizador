import { describe, expect, it } from 'vitest';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { FailedOp } from '../../../shared/src/protocol/store';
import { UnlinkedTransport } from '../sync/http-transport';
import { paymentReviews, paymentSummary, readPayments, reconcilePayment, reversePayment, savePayment } from './payments';

async function fixture() {
  const now = () => '2026-11-29T06:30:00Z';
  const store = new MemoryRecordStore();
  const newId = () => crypto.randomUUID();
  const engine = new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId);
  await store.applyPullPage([{ id: 'order', entity: 'order', revision: 1, seq: 1, fields: {}, deleted: false, lastOpId: null, updatedBy: null }], {});
  return { store, newId, now, engine, author: 'persona-ficticia' };
}

const payment = { amountCents: 100, method: 'efectivo', effectiveDate: '2026-11-28' } as const;

describe('order payments', () => {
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
    expect(reviews).toEqual([{ opId: op.opId, fields: op.fields, trace: 'failed' }]);
    expect(readPayments(await deps.store.listRecords())).toEqual([]);
    await expect(reconcilePayment(deps, reviews[0]!, 'order', false)).rejects.toThrow('Confirma');
    await reconcilePayment(deps, reviews[0]!, 'order', true);
    await reconcilePayment(deps, reviews[0]!, 'order', true);
    expect(readPayments(await deps.store.listRecords())).toMatchObject([{ id: op.opId, orderId: 'order', amountCents: 100 }]);
    expect(await deps.store.listFailed()).toEqual([]);
  });
});
