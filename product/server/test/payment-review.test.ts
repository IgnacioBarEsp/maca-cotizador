import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { orderBalance } from '../../shared/src/domain/order';
import { paymentResolution117, readPaymentChecks117, type ClosingPayment117 } from '../../shared/src/domain/payment-review';
import { PROTOCOL_VERSION, type Fields, type Operation } from '../../shared/src/protocol/types';
import { QueryBudget } from '../src/db-budget';
import type { Env } from '../src/env';
import { push } from '../src/sync';
import { acceptedQuote, deviceOf, newClient, orderFields, paymentFields, serverRecord, type TestClient } from './helpers';

const asOf = Date.parse('2026-11-29T06:00:00Z');
const id = () => crypto.randomUUID();

function operation(user: TestClient, entity: Operation['entity'], entityId: string, kind: Operation['kind'] | 'review', fields: Fields, extras: Partial<Operation> = {}): Operation {
  return {
    opId: id(), deviceId: user.link.deviceId, entity, entityId, kind: kind as Operation['kind'], fields,
    protocolVersion: PROTOCOL_VERSION, ...extras,
  };
}

function send(user: TestClient, op: Operation, extraEnv: Partial<Env> = {}) {
  const budget = new QueryBudget();
  return push({ ...env, ...extraEnv } as Env, deviceOf(user), [op], budget, asOf);
}

async function capturedPayment(amountCents = 500) {
  const user = await newClient();
  const quote = id();
  const accepted = await acceptedQuote(user, quote, 1000);
  await user.engine.sync();
  const oid = id();
  const order = operation(user, 'order', oid, 'create', orderFields(user, quote, accepted, { folio: `${user.link.deviceCode}-0001` }));
  expect((await send(user, order)).results[0]?.status).toBe('applied');
  const pid = id();
  const payment = operation(user, 'payment', pid, 'append', paymentFields(user, oid, amountCents));
  expect((await send(user, payment)).results[0]?.status).toBe('applied');
  return { user, oid, pid, quote };
}

const fieldsOf = async (entity: Operation['entity'], entityId: string) =>
  JSON.parse(String((await serverRecord(entity, entityId))?.fields)) as Fields;

const checksField = async (oid: string) => JSON.parse(String((await fieldsOf('order', oid)).paymentChecks117 ?? '{}')) as Record<string, Record<string, unknown>>;

describe('payment review on the Worker (#550)', () => {
  it('marks and confirms on the order paymentChecks117 with baseRevision and rejects stale changes', async () => {
    const { user, oid, pid } = await capturedPayment();
    const checks = { [pid]: { issue: 'rechazado', by: user.link.uid, at: '2026-11-29T05:00:00Z' } };
    const update = operation(user, 'order', oid, 'update', { paymentChecks117: JSON.stringify(checks) }, { baseRevision: 1 });
    expect((await send(user, update)).results[0]).toMatchObject({ status: 'applied' });
    expect(await checksField(oid)).toEqual(checks);

    const stale = operation(user, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: { issue: 'duplicado', by: user.link.uid, at: '2026-11-29T05:00:00Z' } }),
    }, { baseRevision: 1 });
    expect((await send(user, stale)).results[0]).toMatchObject({ status: 'conflict', reason: 'stale_revision' });
    expect(await checksField(oid)).toEqual(checks);

    const confirmed = operation(user, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: { ...checks[pid], result: 'verificado', resolvedAt: '2026-11-29T05:05:00Z', resolvedBy: user.link.uid } }),
    }, { baseRevision: 2 });
    expect((await send(user, confirmed)).results[0]).toMatchObject({ status: 'applied' });
    expect(await checksField(oid)).toMatchObject({ [pid]: { issue: 'rechazado', result: 'verificado', resolvedAt: '2026-11-29T05:05:00Z', resolvedBy: user.link.uid } });
    expect((await fieldsOf('payment', pid)).issue).toBeUndefined();
    expect((await fieldsOf('payment', pid)).void).toBeUndefined();
  });

  it('rejects paymentChecks117 without baseRevision, with foreign or missing payments, with money fields or over 8 KiB', async () => {
    const { user, oid, pid } = await capturedPayment();
    const at = '2026-11-29T05:00:00Z';
    const withoutRevision = operation(user, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: { issue: 'rechazado', by: user.link.uid, at } }),
    });
    expect((await send(user, withoutRevision)).results[0]).toMatchObject({ status: 'invalid', reason: 'missing_revision' });

    for (const badId of [id(), 'otro-pago']) {
      const foreign = operation(user, 'order', oid, 'update', {
        paymentChecks117: JSON.stringify({ [badId]: { issue: 'rechazado', by: user.link.uid, at } }),
      }, { baseRevision: 1 });
      expect((await send(user, foreign)).results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:pago' });
    }

    const money = operation(user, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: { issue: 'rechazado', by: user.link.uid, at, amountCents: 100 } }),
    }, { baseRevision: 1 });
    expect((await send(user, money)).results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:campo' });

    const huge = operation(user, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: { issue: 'rechazado', by: user.link.uid, at } }).padEnd(8193, ' '),
    }, { baseRevision: 1 });
    expect((await send(user, huge)).results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:tamaño' });
    expect((await fieldsOf('order', oid)).paymentChecks117).toBeUndefined();
  });

  it('rejects the old payment review operation and payment mutation fields', async () => {
    const { user, oid, pid } = await capturedPayment();
    const review = operation(user, 'payment', pid, 'review', { issue: 'rechazado' }, { baseRevision: 1 });
    expect((await send(user, review)).results[0]).toMatchObject({ status: 'invalid', reason: 'kind_not_allowed' });
    const update = operation(user, 'payment', pid, 'update', { issue: 'rechazado' }, { baseRevision: 1 });
    expect((await send(user, update)).results[0]).toMatchObject({ status: 'invalid', reason: 'kind_not_allowed' });
    const append = operation(user, 'payment', id(), 'append', paymentFields(user, oid, 400, { issue: 'rechazado' }));
    expect((await send(user, append)).results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:issue:desconocido' });
    const voided = operation(user, 'payment', id(), 'append', paymentFields(user, oid, 400, { void: true }));
    expect((await send(user, voided)).results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:void:desconocido' });
    expect(await fieldsOf('order', oid)).not.toHaveProperty('paymentChecks117');
  });

  it('corrects a date atomically with one append carrying replaces and keeps balance and advance counting only the replacement', async () => {
    const { user, oid, pid } = await capturedPayment(500);
    const replacementId = id();
    const replacement = operation(user, 'payment', replacementId, 'append', paymentFields(user, oid, 500, {
      replaces: pid, effectiveDate: '2026-11-12',
    }));
    expect((await send(user, replacement)).results[0]).toMatchObject({ status: 'applied', record: { fields: { replaces: pid } } });
    expect(await fieldsOf('payment', replacementId)).toMatchObject({ amountCents: 500, method: 'efectivo', replaces: pid, effectiveDate: '2026-11-12' });
    const marker = await env.DB.prepare('SELECT payment_id FROM payment_reversal WHERE reverses = ?').bind(pid).first<{ payment_id: string }>();
    expect(marker?.payment_id).toBe(replacementId);
    const originalFields = await fieldsOf('payment', pid);
    const replacementFields = await fieldsOf('payment', replacementId);
    const balance = orderBalance(1000, [
      { id: pid, amountCents: Number(originalFields.amountCents), replaces: originalFields.replaces as string | null | undefined },
      { id: replacementId, amountCents: Number(replacementFields.amountCents), replaces: replacementFields.replaces as string | null | undefined },
    ]);
    expect(balance).toBe(500n);

    const confirm = operation(user, 'order', oid, 'update', {
      state: 'confirmado',
      stateHistory: JSON.stringify([{ from: 'pendiente_anticipo', to: 'confirmado', by: user.link.uid, at: '2026-11-29T05:00:00Z' }]),
    }, { baseRevision: 1 });
    expect((await send(user, confirm)).results[0]?.status).toBe('applied');

    const twice = operation(user, 'payment', id(), 'append', paymentFields(user, oid, 500, { replaces: pid, effectiveDate: '2026-11-11' }));
    expect((await send(user, twice)).results[0]).toMatchObject({ status: 'conflict', record: null, reason: 'already_replaced' });
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM records WHERE entity = 'payment' AND deleted_at IS NULL AND json_extract(fields, '$.orderId') = ?").bind(oid).first<{ n: number }>()).toEqual({ n: 2 });
  });

  it('two phones correcting the same date keep one replacement and the right balance on the loser', async () => {
    const a = await newClient();
    const b = await newClient(a.link.uid);
    const quote = id();
    const accepted = await acceptedQuote(a, quote, 1000);
    expect(await a.engine.sync()).toMatchObject({ state: 'synced' });
    const oid = id();
    const order = operation(a, 'order', oid, 'create', orderFields(a, quote, accepted, { folio: `${a.link.deviceCode}-0001` }));
    expect((await send(a, order)).results[0]?.status).toBe('applied');
    const pid = id();
    const original = operation(a, 'payment', pid, 'append', paymentFields(a, oid, 500, { effectiveDate: '2026-11-13' }));
    expect((await send(a, original)).results[0]?.status).toBe('applied');
    expect(await a.engine.sync()).toMatchObject({ state: 'synced' });
    expect(await b.engine.sync()).toMatchObject({ state: 'synced' });
    const repA = id();
    const repB = id();
    await a.engine.appendPayment(repA, paymentFields(a, oid, 500, { replaces: pid, effectiveDate: '2026-11-12' }));
    await b.engine.appendPayment(repB, paymentFields(b, oid, 500, { replaces: pid, effectiveDate: '2026-11-12' }));
    expect(await a.engine.sync()).toMatchObject({ state: 'synced', pushed: 1, pending: 0 });
    expect(await b.engine.sync()).toMatchObject({ state: 'synced', pushed: 0, conflicts: 1, pending: 0 });
    expect(await b.store.listConflicts()).toMatchObject([{
      op: { entity: 'payment', kind: 'append', fields: { replaces: pid } },
      current: null,
    }]);
    const live = async (client: typeof a) => (await client.store.listRecords())
      .filter((record) => record.entity === 'payment' && !record.deleted && record.fields.orderId === oid)
      .map((record) => ({
        id: record.id,
        amountCents: Number(record.fields.amountCents),
        replaces: typeof record.fields.replaces === 'string' ? record.fields.replaces : null,
        reverses: typeof record.fields.reverses === 'string' ? record.fields.reverses : null,
      }));
    for (const client of [a, b]) {
      const payments = await live(client);
      expect(payments.filter((payment) => payment.replaces === pid)).toEqual([{ id: repA, amountCents: 500, replaces: pid, reverses: null }]);
      expect(payments.some((payment) => payment.id === repB)).toBe(false);
      expect(orderBalance(1000, payments)).toBe(500n);
    }
  });

  it('rejects forged, future or unsupported payment checks and only accepts results with a real reversal or replacement', async () => {
    const { user, oid, pid } = await capturedPayment(500);
    const at = '2026-11-29T05:00:00Z';
    const revision = async () => Number((await serverRecord('order', oid))!.revision);
    const attempt = async (body: unknown) => (await send(user, operation(user, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify(body),
    }, { baseRevision: await revision() }))).results[0];
    expect(await attempt({ [pid]: { issue: 'rechazado', by: 'otra-cuenta', at } }))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:by' });
    expect(await attempt({ [pid]: { issue: 'rechazado', by: user.link.uid, at: '2026-11-29T12:00:01Z' } }))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:at' });
    expect(await attempt({ [pid]: { issue: 'rechazado', by: user.link.uid, at, result: 'verificado', resolvedAt: '2026-11-29T12:00:01Z', resolvedBy: user.link.uid } }))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:resolvedAt' });
    const verified = { issue: 'rechazado', by: user.link.uid, at, result: 'verificado', resolvedAt: '2026-11-29T11:59:00Z', resolvedBy: user.link.uid };
    expect(await attempt({ [pid]: verified })).toMatchObject({ status: 'applied' });
    expect(await attempt({ [pid]: { ...verified, result: 'anulado', resolvedAt: at } }))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:result' });
    expect(await attempt({ [pid]: { ...verified, result: 'corregido', resolvedAt: at } }))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:result' });

    const reversalId = id();
    expect((await send(user, operation(user, 'payment', reversalId, 'append', paymentFields(user, oid, -500, { reverses: pid })))).results[0]?.status)
      .toBe('applied');
    expect(await attempt({ [pid]: verified, [reversalId]: { issue: 'rechazado', by: user.link.uid, at } }))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:pago' });
    expect(await attempt({ [pid]: { ...verified, result: 'corregido', resolvedAt: at } }))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:result' });
    const voided = { ...verified, result: 'anulado', resolvedAt: at };
    expect(await attempt({ [pid]: voided })).toMatchObject({ status: 'applied' });

    const pid2 = id();
    expect((await send(user, operation(user, 'payment', pid2, 'append', paymentFields(user, oid, 500, { effectiveDate: '2026-11-13' })))).results[0]?.status)
      .toBe('applied');
    const replacementId = id();
    expect((await send(user, operation(user, 'payment', replacementId, 'append', paymentFields(user, oid, 500, {
      replaces: pid2, effectiveDate: '2026-11-12',
    })))).results[0]?.status).toBe('applied');
    expect(await attempt({ [pid]: voided, [pid2]: { issue: 'rechazado', by: user.link.uid, at } }))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:pago' });
    expect(await attempt({ [pid]: voided, [replacementId]: { issue: 'fecha_incorrecta', by: user.link.uid, at } }))
      .toMatchObject({ status: 'applied' });
    expect(await attempt({
      [pid]: voided,
      [replacementId]: { issue: 'fecha_incorrecta', by: user.link.uid, at },
      [pid2]: { issue: 'rechazado', by: user.link.uid, at, result: 'corregido', resolvedAt: at, resolvedBy: user.link.uid },
    })).toMatchObject({ status: 'applied' });
  });

  it('Major: rejects clearing resolved paymentChecks entries with empty object or null', async () => {
    const { user, oid, pid } = await capturedPayment(500);
    const at = '2026-11-29T05:00:00Z';
    const revision = async () => Number((await serverRecord('order', oid))!.revision);
    const resolved = { issue: 'rechazado', by: user.link.uid, at, result: 'verificado', resolvedAt: at, resolvedBy: user.link.uid };
    expect((await send(user, operation(user, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: resolved }),
    }, { baseRevision: 1 }))).results[0]).toMatchObject({ status: 'applied' });

    for (const body of ['{}', null]) {
      const result = (await send(user, operation(user, 'order', oid, 'update', {
        paymentChecks117: body,
      }, { baseRevision: await revision() }))).results[0];
      expect(result).toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:resolved' });
    }
    expect(await checksField(oid)).toEqual({ [pid]: resolved });
    expect(await revision()).toBe(2);
  });

  it('Minor: rejects erasing an open mark with an empty object, null or by leaving it out', async () => {
    const { user, oid, pid } = await capturedPayment(500);
    const at = '2026-11-29T05:00:00Z';
    const revision = async () => Number((await serverRecord('order', oid))!.revision);
    const open = { issue: 'duplicado', by: user.link.uid, at };
    expect((await send(user, operation(user, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: open }),
    }, { baseRevision: 1 }))).results[0]).toMatchObject({ status: 'applied' });
    const pid2 = id();
    expect((await send(user, operation(user, 'payment', pid2, 'append', paymentFields(user, oid, 300)))).results[0]?.status).toBe('applied');

    for (const body of ['{}', null, JSON.stringify({ [pid2]: { issue: 'rechazado', by: user.link.uid, at } })]) {
      const result = (await send(user, operation(user, 'order', oid, 'update', {
        paymentChecks117: body,
      }, { baseRevision: await revision() }))).results[0];
      expect(result).toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:abierta' });
    }
    expect(await checksField(oid)).toEqual({ [pid]: open });
    expect(await revision()).toBe(2);
  });

  it('M3: a replacement is recorded now; a createdAt older than the payment it replaces (beyond the margin) is refused', async () => {
    const { user, oid, pid } = await capturedPayment(500);
    // The original was captured on 2026-11-13 at 18:00Z. Backdating the replacement to the corrected day is refused.
    const forgedId = id();
    expect((await send(user, operation(user, 'payment', forgedId, 'append', paymentFields(user, oid, 500, {
      replaces: pid, effectiveDate: '2026-11-12', createdAt: '2026-11-12T18:00:00Z',
    })))).results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:createdAt:pasado' });
    expect(await serverRecord('payment', forgedId)).toBeNull();
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM payment_reversal WHERE reverses = ?').bind(pid).first<{ n: number }>()).toEqual({ n: 0 });

    // Recorded now with the corrected day in effectiveDate: accepted, and the day is what balance and agenda read.
    const replacementId = id();
    expect((await send(user, operation(user, 'payment', replacementId, 'append', paymentFields(user, oid, 500, {
      replaces: pid, effectiveDate: '2026-11-12', createdAt: '2026-11-29T05:30:00Z',
      reviewIssue117: 'fecha_incorrecta', reviewResult117: 'corregido',
    })))).results[0]).toMatchObject({ status: 'applied' });
    expect(await fieldsOf('payment', replacementId)).toMatchObject({
      createdAt: '2026-11-29T05:30:00Z', effectiveDate: '2026-11-12', replaces: pid,
      reviewIssue117: 'fecha_incorrecta', reviewResult117: 'corregido',
    });
  });

  it('Minor: a replacement createdAt beyond now plus the server clock margin is refused', async () => {
    const { user, oid, pid } = await capturedPayment(500);
    const futureId = id();
    // asOf is 2026-11-29T06:00:00Z and FUTURE_DATE_MARGIN_MS is 6 h: 13:00Z is past the tolerance.
    expect((await send(user, operation(user, 'payment', futureId, 'append', paymentFields(user, oid, 500, {
      replaces: pid, effectiveDate: '2026-11-12', createdAt: '2026-11-29T13:00:00Z',
    })))).results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:createdAt:futuro' });
    expect(await serverRecord('payment', futureId)).toBeNull();
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM payment_reversal WHERE reverses = ?').bind(pid).first<{ n: number }>()).toEqual({ n: 0 });

    // Within the margin the real capture instant is accepted.
    const edgeId = id();
    expect((await send(user, operation(user, 'payment', edgeId, 'append', paymentFields(user, oid, 500, {
      replaces: pid, effectiveDate: '2026-11-12', createdAt: '2026-11-29T11:59:00Z',
    })))).results[0]).toMatchObject({ status: 'applied' });
  });

  it('Minor 4: createdAt shares one check and its edges are now+6h and original-6h (accepted exactly, refused by 1 ms)', async () => {
    const { user, oid, pid } = await capturedPayment(500);
    // asOf is 2026-11-29T06:00:00Z: the upper edge is exactly 2026-11-29T12:00:00Z.
    const upperEdgeId = id();
    expect((await send(user, operation(user, 'payment', upperEdgeId, 'append', paymentFields(user, oid, 500, {
      replaces: pid, effectiveDate: '2026-11-12', createdAt: '2026-11-29T12:00:00.000Z',
    })))).results[0]).toMatchObject({ status: 'applied' });
    // A plain payment also uses the shared upper bound.
    const plainFutureId = id();
    expect((await send(user, operation(user, 'payment', plainFutureId, 'append', paymentFields(user, oid, 300, {
      createdAt: '2026-11-29T12:00:00.001Z',
    })))).results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:createdAt:futuro' });

    // The original payment was created on 2026-11-13T18:00:00Z: its lower edge is 12:00:00Z.
    const originalId = id();
    expect((await send(user, operation(user, 'payment', originalId, 'append', paymentFields(user, oid, 400, {
      createdAt: '2026-11-13T18:00:00Z',
    })))).results[0]).toMatchObject({ status: 'applied' });
    const lowerEdgeId = id();
    expect((await send(user, operation(user, 'payment', lowerEdgeId, 'append', paymentFields(user, oid, 400, {
      replaces: originalId, effectiveDate: '2026-11-12', createdAt: '2026-11-13T12:00:00.000Z',
    })))).results[0]).toMatchObject({ status: 'applied' });
    const beforeEdgeId = id();
    expect((await send(user, operation(user, 'payment', beforeEdgeId, 'append', paymentFields(user, oid, 400, {
      replaces: originalId, effectiveDate: '2026-11-12', createdAt: '2026-11-13T11:59:59.999Z',
    })))).results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:createdAt:pasado' });
  });

  it('M1: a batch whose order trace loses a conflict keeps the void with its reason, and it is not pending again', async () => {
    const a = await newClient();
    const b = await newClient();
    const quote = id();
    const accepted = await acceptedQuote(a, quote, 1000);
    expect(await a.engine.sync()).toMatchObject({ state: 'synced' });
    const oid = id();
    expect((await send(a, operation(a, 'order', oid, 'create', orderFields(a, quote, accepted, { folio: `${a.link.deviceCode}-0001` })))).results[0]?.status).toBe('applied');
    const pid = id();
    expect((await send(a, operation(a, 'payment', pid, 'append', paymentFields(a, oid, 500)))).results[0]?.status).toBe('applied');
    expect(await a.engine.sync()).toMatchObject({ state: 'synced' });

    // Another account marks the payment first: the order moves to revision 2 while phone A still holds revision 1.
    const at = '2026-11-29T05:00:00Z';
    const mark = { issue: 'rechazado', by: b.link.uid, at };
    expect((await send(b, operation(b, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: mark }),
    }, { baseRevision: 1 }))).results[0]).toMatchObject({ status: 'applied' });

    // Phone A voids it directly with its own reason: reversal and order trace in one local transaction.
    const reversalId = id();
    const resolvedAt = '2026-11-29T05:10:00Z';
    await a.engine.appendPaymentWithOrder117(reversalId, paymentFields(a, oid, -500, {
      reverses: pid, effectiveDate: '2026-11-29', createdAt: resolvedAt, reviewIssue117: 'duplicado', reviewResult117: 'anulado',
    }), oid, {
      paymentChecks117: JSON.stringify({ [pid]: { issue: 'duplicado', by: a.link.uid, at: resolvedAt, result: 'anulado', resolvedAt, resolvedBy: a.link.uid } }),
    });
    expect(await a.engine.sync()).toMatchObject({ state: 'synced', conflicts: 1, pending: 0 });

    // The reversal was applied with its reason; the order trace was refused and the server keeps B's open mark.
    expect(await fieldsOf('payment', reversalId)).toMatchObject({ reverses: pid, reviewIssue117: 'duplicado', reviewResult117: 'anulado' });
    expect(await checksField(oid)).toEqual({ [pid]: mark });
    expect(await a.store.listConflicts()).toMatchObject([{ op: { entity: 'order', entityId: oid } }]);

    // Phone A still reads the payment as voided with its reason, never as pending review.
    const records = await a.store.listRecords();
    const payments = records
      .filter((record) => record.entity === 'payment' && !record.deleted && record.fields.orderId === oid)
      .map((record) => ({ id: record.id, ...record.fields }) as unknown as ClosingPayment117 & { amountCents: number; reverses?: string | null });
    const localOrder = records.find((record) => record.entity === 'order' && record.id === oid)!;
    const review = paymentResolution117(readPaymentChecks117(localOrder.fields.paymentChecks117) ?? {}, pid, payments);
    expect(review).toMatchObject({ issue: 'duplicado', result: 'anulado', resolvedBy: a.link.uid, resolvedAt });
    expect(orderBalance(1000, payments)).toBe(1000n);
  });

  it('rejects correcting a reversed payment, a different amount, method or date, without side effects', async () => {
    const { user, oid, pid } = await capturedPayment(500);
    const reversal = operation(user, 'payment', id(), 'append', paymentFields(user, oid, -500, { reverses: pid }));
    expect((await send(user, reversal)).results[0]?.status).toBe('applied');
    const blockedId = id();
    expect((await send(user, operation(user, 'payment', blockedId, 'append', paymentFields(user, oid, 500, {
      replaces: pid, effectiveDate: '2026-11-12',
    })))).results[0]).toMatchObject({ status: 'conflict', record: null, reason: 'already_reversed' });
    expect(await serverRecord('payment', blockedId)).toBeNull();

    const originalId = id();
    expect((await send(user, operation(user, 'payment', originalId, 'append', paymentFields(user, oid, 500)))).results[0]?.status).toBe('applied');
    const patches: Fields[] = [
      { replaces: originalId, amountCents: 400, effectiveDate: '2026-11-12' },
      { replaces: originalId, method: 'transferencia', effectiveDate: '2026-11-12' },
      { replaces: originalId, effectiveDate: '2026-11-13' },
      { replaces: originalId, effectiveDate: '2026-11-30' },
    ];
    for (const patch of patches) {
      const attemptId = id();
      const result = (await send(user, operation(user, 'payment', attemptId, 'append', paymentFields(user, oid, 500, patch)))).results[0];
      expect(result?.status).toBe('invalid');
      expect(await serverRecord('payment', attemptId)).toBeNull();
    }
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM payment_reversal WHERE reverses = ?').bind(originalId).first<{ n: number }>()).toEqual({ n: 0 });
  });

  it('two accounts: a mark by one account is confirmed and kept while another account marks another payment', async () => {
    const { user: collaborator, oid, pid } = await capturedPayment(500);
    const admin = await newClient();
    const pid2 = id();
    expect((await send(collaborator, operation(collaborator, 'payment', pid2, 'append', paymentFields(collaborator, oid, 300, { effectiveDate: '2026-11-13' })))).results[0]?.status)
      .toBe('applied');
    const at = '2026-11-29T05:00:00Z';
    const mark = { issue: 'duplicado', by: collaborator.link.uid, at };
    expect((await send(collaborator, operation(collaborator, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: mark }),
    }, { baseRevision: 1 }))).results[0]).toMatchObject({ status: 'applied' });

    const changingBy = operation(admin, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: { ...mark, by: admin.link.uid } }),
    }, { baseRevision: 2 });
    expect((await send(admin, changingBy)).results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:by' });

    const foreignResolver = operation(admin, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: { ...mark, result: 'verificado', resolvedAt: '2026-11-29T05:05:00Z', resolvedBy: collaborator.link.uid } }),
    }, { baseRevision: 2 });
    expect((await send(admin, foreignResolver)).results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:resolvedBy' });

    const confirmed = { ...mark, result: 'verificado', resolvedAt: '2026-11-29T05:05:00Z', resolvedBy: admin.link.uid };
    expect((await send(admin, operation(admin, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: confirmed }),
    }, { baseRevision: 2 }))).results[0]).toMatchObject({ status: 'applied' });

    expect((await send(admin, operation(admin, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: confirmed, [pid2]: { issue: 'rechazado', by: admin.link.uid, at } }),
    }, { baseRevision: 3 }))).results[0]).toMatchObject({ status: 'applied' });
    const stored = await checksField(oid);
    expect(stored[pid]).toEqual(confirmed);
    expect(stored[pid2]).toEqual({ issue: 'rechazado', by: admin.link.uid, at });
  });

  it('Minor 1: a resolved check keeps issue and at and cannot be reopened by dropping resolution fields without a fresh mark by uid', async () => {
    const { user: collaborator, oid, pid } = await capturedPayment(500);
    const admin = await newClient();
    const at = '2026-11-29T05:00:00Z';
    const revision = async () => Number((await serverRecord('order', oid))!.revision);
    const attempt = async (body: Record<string, unknown>) => (await send(admin, operation(admin, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify(body),
    }, { baseRevision: await revision() }))).results[0];
    const mark = { issue: 'duplicado', by: collaborator.link.uid, at };
    expect((await send(collaborator, operation(collaborator, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: mark }),
    }, { baseRevision: 1 }))).results[0]).toMatchObject({ status: 'applied' });
    const confirmed = { ...mark, result: 'verificado', resolvedAt: '2026-11-29T05:05:00Z', resolvedBy: admin.link.uid };
    expect(await attempt({ [pid]: confirmed })).toMatchObject({ status: 'applied' });

    expect(await attempt({ [pid]: { ...confirmed, issue: 'rechazado' } }))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:issue' });
    expect(await attempt({ [pid]: { ...confirmed, at: '2026-11-29T05:10:00Z' } }))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:at' });
    expect(await attempt({ [pid]: mark }))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:by' });
    expect(await attempt({ [pid]: { ...mark, by: admin.link.uid, resolvedAt: confirmed.resolvedAt, resolvedBy: admin.link.uid } }))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:resolvedAt' });
    expect(await attempt({ [pid]: { ...mark, by: admin.link.uid, resolvedBy: admin.link.uid } }))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:resolvedBy' });
    expect(await attempt({ [pid]: { ...mark, by: admin.link.uid, resolvedAt: confirmed.resolvedAt } }))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:resolvedAt' });
    expect(await attempt({ [pid]: { ...confirmed, resolvedAt: undefined } }))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:resolvedAt' });
    expect(await attempt({ [pid]: { ...confirmed, resolvedBy: undefined } }))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:resolvedBy' });
    expect(await checksField(oid)).toEqual({ [pid]: confirmed });

    const remarked = { issue: 'rechazado', by: admin.link.uid, at: '2026-11-29T05:20:00Z' };
    expect(await attempt({ [pid]: remarked })).toMatchObject({ status: 'applied' });
    expect(await checksField(oid)).toEqual({ [pid]: remarked });
  });

  it('allows another account to mark again after a resolved check and keeps the original author while the mark is open', async () => {
    const { user: collaborator, oid, pid } = await capturedPayment(500);
    const admin = await newClient();
    const at = '2026-11-29T05:00:00Z';
    const mark = { issue: 'duplicado', by: collaborator.link.uid, at };
    expect((await send(collaborator, operation(collaborator, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: mark }),
    }, { baseRevision: 1 }))).results[0]).toMatchObject({ status: 'applied' });

    const changingOpen = operation(admin, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: { issue: 'rechazado', by: admin.link.uid, at } }),
    }, { baseRevision: 2 });
    expect((await send(admin, changingOpen)).results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:by' });
    expect((await send(admin, operation(admin, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: { issue: 'rechazado', by: collaborator.link.uid, at } }),
    }, { baseRevision: 2 }))).results[0]).toMatchObject({ status: 'applied' });
    expect(await checksField(oid)).toEqual({ [pid]: { issue: 'rechazado', by: collaborator.link.uid, at } });

    const confirmed = { issue: 'rechazado', by: collaborator.link.uid, at, result: 'verificado', resolvedAt: '2026-11-29T05:05:00Z', resolvedBy: admin.link.uid };
    expect((await send(admin, operation(admin, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: confirmed }),
    }, { baseRevision: 3 }))).results[0]).toMatchObject({ status: 'applied' });

    const remarked = { issue: 'duplicado', by: admin.link.uid, at };
    expect((await send(admin, operation(admin, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: remarked }),
    }, { baseRevision: 4 }))).results[0]).toMatchObject({ status: 'applied' });
    expect(await checksField(oid)).toEqual({ [pid]: remarked });
  });

  it('marks a replacement and corrects it again, creating a new replacement that replaces it', async () => {
    const { user, oid, pid } = await capturedPayment(500);
    const at = '2026-11-29T05:00:00Z';
    const replacementId = id();
    expect((await send(user, operation(user, 'payment', replacementId, 'append', paymentFields(user, oid, 500, {
      replaces: pid, effectiveDate: '2026-11-12',
    })))).results[0]?.status).toBe('applied');

    const mark = { issue: 'fecha_incorrecta', by: user.link.uid, at };
    expect((await send(user, operation(user, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [replacementId]: mark }),
    }, { baseRevision: 1 }))).results[0]).toMatchObject({ status: 'applied' });
    expect((await send(user, operation(user, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [replacementId]: mark, [pid]: mark }),
    }, { baseRevision: 2 }))).results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:pago' });

    const secondId = id();
    expect((await send(user, operation(user, 'payment', secondId, 'append', paymentFields(user, oid, 500, {
      replaces: replacementId, effectiveDate: '2026-11-11',
    })))).results[0]).toMatchObject({ status: 'applied', record: { fields: { replaces: replacementId } } });
    expect(await fieldsOf('payment', secondId)).toMatchObject({ replaces: replacementId, effectiveDate: '2026-11-11' });

    expect((await send(user, operation(user, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [replacementId]: { ...mark, result: 'corregido', resolvedAt: at, resolvedBy: user.link.uid } }),
    }, { baseRevision: 2 }))).results[0]).toMatchObject({ status: 'applied' });
    expect((await send(user, operation(user, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [replacementId]: { issue: 'duplicado', by: user.link.uid, at } }),
    }, { baseRevision: 3 }))).results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:pago' });
  });

  it('Major: another account confirms and a third voids the same resolved entry without changing by', async () => {
    const { user: a, oid, pid } = await capturedPayment(500);
    const b = await newClient();
    const c = await newClient();
    const at = '2026-11-29T05:00:00Z';
    const mark = { issue: 'rechazado', by: a.link.uid, at };
    const revision = async () => Number((await serverRecord('order', oid))!.revision);
    expect((await send(a, operation(a, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: mark }),
    }, { baseRevision: 1 }))).results[0]).toMatchObject({ status: 'applied' });

    const confirmed = { ...mark, result: 'verificado', resolvedAt: '2026-11-29T05:05:00Z', resolvedBy: b.link.uid };
    expect((await send(b, operation(b, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: confirmed }),
    }, { baseRevision: 2 }))).results[0]).toMatchObject({ status: 'applied' });

    expect((await send(b, operation(b, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: confirmed }),
    }, { baseRevision: await revision() }))).results[0]).toMatchObject({ status: 'applied' });

    const reversalId = id();
    expect((await send(c, operation(c, 'payment', reversalId, 'append', paymentFields(c, oid, -500, { reverses: pid })))).results[0])
      .toMatchObject({ status: 'applied' });
    const voided = { ...confirmed, result: 'anulado', resolvedAt: '2026-11-29T05:10:00Z', resolvedBy: c.link.uid };
    expect((await send(c, operation(c, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: voided }),
    }, { baseRevision: await revision() }))).results[0]).toMatchObject({ status: 'applied' });
    expect(await checksField(oid)).toMatchObject({ [pid]: voided });

    expect((await send(c, operation(c, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: { ...voided, by: c.link.uid } }),
    }, { baseRevision: await revision() }))).results[0])
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:paymentChecks117:by' });
  });

  it('replaying the same review operation returns duplicate without duplicating a payment, reversal or review', async () => {
    const { user, oid, pid } = await capturedPayment(500);
    const at = '2026-11-29T05:00:00Z';
    const mark = operation(user, 'order', oid, 'update', {
      paymentChecks117: JSON.stringify({ [pid]: { issue: 'rechazado', by: user.link.uid, at } }),
    }, { baseRevision: 1 });
    expect((await send(user, mark)).results[0]).toMatchObject({ status: 'applied' });
    expect((await send(user, mark)).results[0]).toMatchObject({ status: 'duplicate' });
    expect(await checksField(oid)).toEqual({ [pid]: { issue: 'rechazado', by: user.link.uid, at } });

    const reversalId = id();
    const reversal = operation(user, 'payment', reversalId, 'append', paymentFields(user, oid, -500, {
      reverses: pid, effectiveDate: '2026-11-29', createdAt: at, reviewIssue117: 'rechazado', reviewResult117: 'anulado',
    }));
    expect((await send(user, reversal)).results[0]).toMatchObject({ status: 'applied' });
    expect((await send(user, reversal)).results[0]).toMatchObject({ status: 'duplicate' });
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM records WHERE entity = 'payment' AND deleted_at IS NULL AND json_extract(fields, '$.orderId') = ?").bind(oid).first<{ n: number }>()).toEqual({ n: 2 });
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM payment_reversal WHERE reverses = ?').bind(pid).first<{ n: number }>()).toEqual({ n: 1 });
    expect(await fieldsOf('payment', pid)).toMatchObject({ amountCents: 500, effectiveDate: '2026-11-13' });
  });

  it('tells an old app to update instead of accepting new payment or order fields', async () => {
    const old = await newClient();
    old.transport.pullVersion = 3;
    expect(await old.transport.pull(0, old.link.epoch)).toMatchObject({
      status: 426, body: { error: 'protocol_unsupported', minProtocolVersion: PROTOCOL_VERSION },
    });
    expect(await old.transport.push({ protocolVersion: 3, epoch: old.link.epoch, ops: [] })).toMatchObject({
      status: 426, body: { error: 'protocol_unsupported', minProtocolVersion: PROTOCOL_VERSION },
    });
  });
});
