import { describe, expect, it } from 'vitest';
import type { Fields } from '../../../shared/src/protocol/types';
import type { OrderRecord } from './repository';
import {
  balanceAfterVoid117,
  confirmPayment117,
  correctDateError117,
  correctPaymentDate117,
  markPayment117,
  paymentCheck117,
  paymentOutcomeText117,
  reasonText117,
  recordVoidResult117,
  reviewList117,
  voidPayment117,
} from './paymentReview117';
import { paymentSummary, readPayments, savePayment, type Payment as PaymentType } from './payments';
import { SyncEngine, type Transport } from '../../../shared/src/protocol/engine';
import { PROTOCOL_VERSION } from '../../../shared/src/protocol/types';
import { savingDetail } from '../ui/saveStatus';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { UnlinkedTransport } from '../sync/http-transport';

const now = new Date('2026-12-18T18:00:00Z');
const nowIso = now.toISOString();
const baseFields = {
  quoteId: 'q1', folio: 'D1-0001', createdAt: nowIso, createdBy: 'u1', origin: 'propio', description: 'Ramo ficticio',
  lines: '[{"type":"ajuste","label":"Lazo","amountCents":100,"applyFactor":false}]', itemsCents: 1000,
  shippingCents: 0, totalCents: 1000, state: 'confirmado', stateHistory: '[]', modality: 'recoleccion',
  deliveryDate: '2026-12-20', deliveryTime: '12:00',
};

function order(id = 'order-1', state: OrderRecord['state'] = 'confirmado', totalCents = 1000, checks?: unknown): OrderRecord {
  const fields = { ...baseFields, totalCents, state, ...(checks !== undefined ? { paymentChecks117: JSON.stringify(checks) } : {}) };
  return {
    id, quoteId: 'q1', clientId: null, modelId: null, origin: 'propio', description: 'Ramo ficticio', folio: 'D1-0001',
    folioReview: false, itemsCents: totalCents, shippingCents: 0, totalCents, state, stateHistory: [],
    modality: 'recoleccion', deliveryDate: '2026-12-20', shiftId: null, deliveryTime: '12:00',
    createdAt: nowIso, createdBy: 'u1', pending: false, practice: false, lines: [], fields,
  };
}

function payment(over: Partial<PaymentType> = {}): PaymentType {
  return {
    id: 'pay-1', orderId: 'order-1', amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10',
    createdAt: '2026-12-10T18:00:00Z', createdBy: 'u1', note: null, reverses: null, replaces: null, ...over,
  };
}

async function fixture(initialFields: Fields = baseFields) {
  const store = new MemoryRecordStore();
  const engine = new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, () => crypto.randomUUID());
  const deps = { store, engine, author: 'u1', now: () => nowIso, newId: () => crypto.randomUUID() };
  await store.applyPullPage([{
    id: 'order-1', entity: 'order', revision: 1, seq: 1, fields: { ...initialFields }, deleted: false, lastOpId: null, updatedBy: null,
  }], {});
  return deps;
}

const readChecks = async (deps: Awaited<ReturnType<typeof fixture>>) => {
  const record = await deps.store.getRecord('order', 'order-1');
  return JSON.parse(String(record?.fields.paymentChecks117 ?? '{}')) as Record<string, Record<string, unknown>>;
};

describe('paymentReview117', () => {
  it('lists only pending marks from paymentChecks117 and keeps {order, payment}', () => {
    const o = order('order-1', 'confirmado', 1000, {
      marked: { issue: 'rechazado', by: 'u1', at: nowIso },
      another: { issue: 'fecha_incorrecta', by: 'u1', at: nowIso },
      reversed: { issue: 'duplicado', by: 'u1', at: nowIso },
      resolved: { issue: 'duplicado', by: 'u1', at: nowIso, result: 'verificado', resolvedAt: nowIso },
    });
    const payments = [
      payment({ id: 'marked' }), payment({ id: 'another' }), payment({ id: 'reversed' }),
      payment({ id: 'rev', amountCents: -400, reverses: 'reversed' }), payment({ id: 'resolved' }),
    ];
    expect(reviewList117([{ order: o, payments }])).toEqual([
      { order: o, payment: payments[0] }, { order: o, payment: payments[1] },
    ]);
  });

  it('skips cancelled orders and payments from another workshop', () => {
    const cancelled = order('cancelled', 'cancelado', 1000, { marked: { issue: 'duplicado', by: 'u1', at: nowIso } });
    const active = order('active', 'confirmado', 1000, { marked: { issue: 'duplicado', by: 'u1', at: nowIso } });
    const marked = payment({ id: 'marked' });
    expect(reviewList117([{ order: cancelled, payments: [marked] }])).toEqual([]);
    expect(reviewList117([{ order: active, payments: [marked], workshop: 'taller-b' }], 'taller-a')).toEqual([]);
    expect(reviewList117([{ order: active, payments: [marked], workshop: 'taller-a' }], 'taller-a')).toHaveLength(1);
  });

  it('shows the reason words and rejects invalid corrected dates', () => {
    expect(reasonText117('rechazado')).toBe('Rechazado');
    expect(reasonText117('duplicado')).toBe('Duplicado');
    expect(reasonText117('fecha_incorrecta')).toBe('Fecha incorrecta');
    expect(reasonText117('Fecha incorrecta')).toBe('Fecha incorrecta');
    for (const bad of ['2026-12-19', '2026-12-18T13:00', '2026-12-10', '']) {
      expect(correctDateError117(bad, '2026-12-10', now)).toBe('Elige una fecha distinta que ya haya pasado.');
    }
    expect(correctDateError117('2026-12-11', '2026-12-10', now)).toBeNull();
    expect(correctDateError117('2026-12-18T10:00', '2026-12-10', now)).toBeNull();
  });

  it('raises the balance due after voiding and ignores replaced originals', () => {
    const o = order();
    const p = payment();
    expect(balanceAfterVoid117(o, [p], p)).toBe(1000n);
    expect(balanceAfterVoid117(o, [p, payment({ id: 'rev', amountCents: -400, reverses: p.id })], p)).toBe(1000n);
    expect(balanceAfterVoid117(o, [p, payment({ id: 'p2', amountCents: 400, replaces: p.id })], p)).toBe(600n);
  });

  it('marks and confirms only on the order paymentChecks117, never on the payment', async () => {
    const deps = await fixture();
    await savePayment(deps, 'order-1', { amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10' }, 'pay-1');
    const o = order();
    const first = readPayments(await deps.store.listRecords())[0]!;
    await markPayment117(deps, o, first, 'duplicado');
    expect((await deps.store.getRecord('payment', 'pay-1'))?.fields).not.toHaveProperty('issue');
    expect((await deps.store.getRecord('payment', 'pay-1'))?.fields).not.toHaveProperty('void');
    expect(await readChecks(deps)).toMatchObject({ 'pay-1': { issue: 'duplicado', by: 'u1', at: nowIso } });
    await confirmPayment117(deps, o, first);
    expect(await readChecks(deps)).toMatchObject({
      'pay-1': { issue: 'duplicado', by: 'u1', at: nowIso, result: 'verificado', resolvedAt: nowIso, resolvedBy: 'u1' },
    });
  });

  it('confirms another account mark preserving its author and records the resolver', async () => {
    const deps = await fixture();
    await savePayment(deps, 'order-1', { amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10' }, 'pay-1');
    const o = order();
    const first = readPayments(await deps.store.listRecords())[0]!;
    await markPayment117(deps, o, first, 'duplicado');
    deps.author = 'u2';
    await confirmPayment117(deps, o, first);
    expect(await readChecks(deps)).toMatchObject({
      'pay-1': { issue: 'duplicado', by: 'u1', at: nowIso, result: 'verificado', resolvedAt: nowIso, resolvedBy: 'u2' },
    });
  });

  it('allows another account to mark again after a resolved check and clears the resolution', async () => {
    const deps = await fixture();
    await savePayment(deps, 'order-1', { amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10' }, 'pay-1');
    const o = order();
    const first = readPayments(await deps.store.listRecords())[0]!;
    await markPayment117(deps, o, first, 'duplicado');
    deps.author = 'u2';
    await confirmPayment117(deps, o, first);
    await markPayment117(deps, o, first, 'rechazado');
    expect(await readChecks(deps)).toEqual({ 'pay-1': { issue: 'rechazado', by: 'u2', at: nowIso } });
  });

  it('keeps the original author when another account marks again while the previous check is open', async () => {
    const deps = await fixture();
    await savePayment(deps, 'order-1', { amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10' }, 'pay-1');
    const o = order();
    const first = readPayments(await deps.store.listRecords())[0]!;
    await markPayment117(deps, o, first, 'duplicado');
    const later = '2026-12-18T18:05:00Z';
    deps.now = () => later;
    deps.author = 'u2';
    await markPayment117(deps, o, first, 'rechazado');
    expect(await readChecks(deps)).toEqual({ 'pay-1': { issue: 'rechazado', by: 'u1', at: later } });
  });

  it('B2: lists and reviews a replacement P′ but rejects its already replaced original P', async () => {
    const deps = await fixture({
      ...baseFields,
      paymentChecks117: JSON.stringify({
        'pay-1': { issue: 'fecha_incorrecta', by: 'u1', at: nowIso },
        'pay-2': { issue: 'fecha_incorrecta', by: 'u1', at: nowIso },
      }),
    });
    await savePayment(deps, 'order-1', { amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10' }, 'pay-1');
    const o = order('order-1', 'confirmado', 1000, {
      'pay-1': { issue: 'fecha_incorrecta', by: 'u1', at: nowIso },
      'pay-2': { issue: 'fecha_incorrecta', by: 'u1', at: nowIso },
    });
    const first = readPayments(await deps.store.listRecords())[0]!;
    await correctPaymentDate117(deps, o, first, '2026-12-09');
    const payments = readPayments(await deps.store.listRecords());
    const replacement = payments.find((entry) => entry.replaces === 'pay-1')!;
    await markPayment117(deps, o, replacement, 'fecha_incorrecta');
    const currentOrder = { ...o, fields: (await deps.store.getRecord('order', 'order-1'))!.fields };
    expect(reviewList117([{ order: currentOrder, payments }]).map(({ payment }) => payment.id)).toEqual([replacement.id]);
    expect(await readChecks(deps)).toMatchObject({ [replacement.id]: { issue: 'fecha_incorrecta', by: 'u1', at: nowIso } });
    await expect(markPayment117(deps, o, first, 'duplicado')).rejects.toThrow('Ya se corrigió este pago.');
    await correctPaymentDate117(deps, o, replacement, '2026-12-08');
    const corrected = readPayments(await deps.store.listRecords());
    expect(corrected.find((entry) => entry.replaces === replacement.id)).toMatchObject({
      amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-08', replaces: replacement.id,
    });
    expect(await readChecks(deps)).toMatchObject({
      [replacement.id]: { issue: 'fecha_incorrecta', result: 'corregido', resolvedAt: nowIso, resolvedBy: 'u1' },
    });
  });

  it('B1: corrects the date with one append carrying replaces and no reversal, even if a second check would have failed', async () => {
    const deps = await fixture();
    await savePayment(deps, 'order-1', { amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10' }, 'pay-1');
    const o = order();
    const first = readPayments(await deps.store.listRecords())[0]!;
    await markPayment117(deps, o, first, 'fecha_incorrecta');
    const beforePending = (await deps.store.listPending()).length;
    let calls = 0;
    await expect(correctPaymentDate117(deps, o, first, '2026-12-09', async () => {
      calls += 1;
      if (calls > 1) throw new Error('El pedido cambió.');
    })).resolves.toBe(true);
    expect(calls).toBe(1);
    const payments = readPayments(await deps.store.listRecords());
    expect(payments.some((entry) => entry.amountCents < 0 || entry.reverses)).toBe(false);
    const replacement = payments.find((entry) => entry.replaces === 'pay-1');
    expect(replacement).toMatchObject({ amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-09', replaces: 'pay-1' });
    expect(paymentSummary(1000, payments).balance).toBe(600n);
    const pending = await deps.store.listPending();
    const paymentOps = pending.slice(beforePending).filter(({ op }) => op.entity === 'payment');
    expect(paymentOps).toHaveLength(1);
    expect(paymentOps[0]?.op).toMatchObject({ kind: 'append', fields: { replaces: 'pay-1' } });
    expect(paymentOps[0]?.op.fields.reverses ?? null).toBeNull();
    expect(await readChecks(deps)).toMatchObject({ 'pay-1': { result: 'corregido', resolvedAt: nowIso, resolvedBy: 'u1' } });
  });

  it('B1: a failed correction leaves no reversal and no replacement', async () => {
    const deps = await fixture();
    await savePayment(deps, 'order-1', { amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10' }, 'pay-1');
    const o = order();
    const first = readPayments(await deps.store.listRecords())[0]!;
    await markPayment117(deps, o, first, 'fecha_incorrecta');
    await expect(correctPaymentDate117(deps, o, first, '2026-12-09', async () => {
      throw new Error('El pedido cambió.');
    })).rejects.toThrow('El pedido cambió.');
    expect(readPayments(await deps.store.listRecords())).toMatchObject([{ id: 'pay-1', amountCents: 400 }]);
    expect(paymentSummary(1000, readPayments(await deps.store.listRecords())).balance).toBe(600n);
  });

  it('Minor: voiding is atomic; a failed check leaves neither reversal nor review result', async () => {
    const deps = await fixture();
    await savePayment(deps, 'order-1', { amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10' }, 'pay-1');
    const o = order();
    const first = readPayments(await deps.store.listRecords())[0]!;
    await markPayment117(deps, o, first, 'rechazado');
    const checksBefore = await readChecks(deps);
    const pendingBefore = (await deps.store.listPending()).length;

    await expect(voidPayment117(deps, o, first, undefined, async () => {
      throw new Error('El pedido cambió.');
    })).rejects.toThrow('El pedido cambió.');

    expect(readPayments(await deps.store.listRecords())).toMatchObject([{ id: 'pay-1', amountCents: 400 }]);
    expect(await readChecks(deps)).toEqual(checksBefore);
    expect((await deps.store.listPending()).length).toBe(pendingBefore);
  });

  it('Major 6: si la cuenta responde 426 (app con protocolo viejo) la anulación queda en este teléfono y sale el aviso de actualizar', async () => {
    const deps = await fixture();
    await savePayment(deps, 'order-1', { amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10' }, 'pay-1');
    const o = order();
    const first = readPayments(await deps.store.listRecords())[0]!;
    await markPayment117(deps, o, first, 'rechazado');
    await voidPayment117(deps, o, first);
    const pending = (await deps.store.listPending()).length;
    const refused = { status: 426, body: { error: 'protocol_unsupported', minProtocolVersion: PROTOCOL_VERSION } } as const;
    const transport: Transport = { push: async () => refused, pull: async () => refused };
    const old = new SyncEngine(deps.store, transport, { deviceId: 'dev-ficticio', deviceCode: 'D3' }, () => crypto.randomUUID());
    const report = await old.sync();
    expect(report.state).toBe('update_required');
    expect((await deps.store.listPending()).length).toBe(pending);
    expect(savingDetail({ linked: true, state: report.state, pending, notices: 0 })).toMatch(/^Actualiza la app para seguir guardando\./);
  });

  it('B2: voiding writes result anulado, rejects a later correction and never charges twice', async () => {
    const deps = await fixture();
    await savePayment(deps, 'order-1', { amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10' }, 'pay-1');
    const o = order();
    const first = readPayments(await deps.store.listRecords())[0]!;
    await markPayment117(deps, o, first, 'rechazado');
    await voidPayment117(deps, o, first);
    const after = readPayments(await deps.store.listRecords());
    expect(after.some((entry) => entry.reverses === 'pay-1' && entry.amountCents === -400)).toBe(true);
    expect(paymentSummary(1000, after).balance).toBe(1000n);
    expect(await readChecks(deps)).toMatchObject({
      'pay-1': { issue: 'rechazado', result: 'anulado', resolvedAt: nowIso, resolvedBy: 'u1' },
    });
    expect((await deps.store.getRecord('payment', 'pay-1'))?.fields).not.toHaveProperty('void');
    await expect(correctPaymentDate117(deps, o, first, '2026-12-09')).rejects.toThrow('Ya se anuló este pago.');
    expect(readPayments(await deps.store.listRecords())).toHaveLength(2);
    expect(paymentSummary(1000, readPayments(await deps.store.listRecords())).balance).toBe(1000n);
  });

  it('rejects correcting an already replaced payment', async () => {
    const deps = await fixture();
    await savePayment(deps, 'order-1', { amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10' }, 'pay-1');
    const o = order();
    const first = readPayments(await deps.store.listRecords())[0]!;
    await markPayment117(deps, o, first, 'fecha_incorrecta');
    await correctPaymentDate117(deps, o, first, '2026-12-09');
    await expect(correctPaymentDate117(deps, o, first, '2026-12-08')).rejects.toThrow('Ya se corrigió este pago.');
  });

  it('Major: B confirming twice writes no new op, and C can void after B confirmed keeping the author', async () => {
    const deps = await fixture();
    await savePayment(deps, 'order-1', { amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10' }, 'pay-1');
    const o = order();
    const first = readPayments(await deps.store.listRecords())[0]!;
    await markPayment117(deps, o, first, 'duplicado');
    deps.author = 'u2';
    await confirmPayment117(deps, o, first);
    const beforeRepeat = (await deps.store.listPending()).length;
    await confirmPayment117(deps, o, first);
    expect((await deps.store.listPending()).length).toBe(beforeRepeat);

    deps.author = 'u3';
    await voidPayment117(deps, o, first);
    expect(await readChecks(deps)).toMatchObject({
      'pay-1': { issue: 'duplicado', by: 'u1', at: nowIso, result: 'anulado', resolvedAt: nowIso, resolvedBy: 'u3' },
    });
    const orderChecks = (await deps.store.listPending())
      .filter(({ op }) => op.entity === 'order' && op.fields.paymentChecks117 !== undefined)
      .map(({ op }) => JSON.parse(String(op.fields.paymentChecks117))['pay-1']);
    expect(orderChecks.at(-1)).toMatchObject({ by: 'u1', result: 'anulado', resolvedBy: 'u3' });

    const beforeSecondVoid = (await deps.store.listPending()).length;
    await expect(recordVoidResult117(deps, o.id, first.id)).resolves.toBe(false);
    expect((await deps.store.listPending()).length).toBe(beforeSecondVoid);
  });

  it('M3: la corrección conserva createdAt real (ahora) y lleva la fecha corregida en effectiveDate', async () => {
    const deps = await fixture();
    await savePayment(deps, 'order-1', { amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10' }, 'pay-1');
    const o = order();
    const first = readPayments(await deps.store.listRecords())[0]!;
    await markPayment117(deps, o, first, 'fecha_incorrecta');
    await correctPaymentDate117(deps, o, first, '2026-12-09T10:00');
    const replacement = readPayments(await deps.store.listRecords()).find((entry) => entry.replaces === 'pay-1')!;
    expect(replacement).toMatchObject({
      createdAt: nowIso, effectiveDate: '2026-12-09', amountCents: 400,
      reviewIssue117: 'fecha_incorrecta', reviewResult117: 'corregido',
    });
    expect(paymentSummary(1000, readPayments(await deps.store.listRecords())).balance).toBe(600n);
  });

  it('Minor: corregir un pago sin marca deja el mismo rastro que con marca', async () => {
    const deps = await fixture();
    await savePayment(deps, 'order-1', { amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10' }, 'pay-1');
    const o = order();
    const first = readPayments(await deps.store.listRecords())[0]!;
    const before = (await deps.store.listPending()).length;
    await correctPaymentDate117(deps, o, first, '2026-12-09');
    expect(await readChecks(deps)).toEqual({
      'pay-1': { issue: 'fecha_incorrecta', by: 'u1', at: nowIso, result: 'corregido', resolvedAt: nowIso, resolvedBy: 'u1' },
    });
    const ops = (await deps.store.listPending()).slice(before).map(({ op }) => `${op.entity}:${op.kind}`);
    expect(ops).toEqual(['payment:append', 'order:update']);
  });

  it('Minor: anular directo un pago marcado usa el motivo elegido, en el rastro y en la reversa', async () => {
    const deps = await fixture();
    await savePayment(deps, 'order-1', { amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10' }, 'pay-1');
    const o = order();
    const first = readPayments(await deps.store.listRecords())[0]!;
    await markPayment117(deps, o, first, 'rechazado');
    await voidPayment117(deps, o, first, 'duplicado');
    expect(await readChecks(deps)).toMatchObject({ 'pay-1': { issue: 'duplicado', by: 'u1', result: 'anulado' } });
    expect(readPayments(await deps.store.listRecords()).find((entry) => entry.reverses === 'pay-1'))
      .toMatchObject({ reviewIssue117: 'duplicado', reviewResult117: 'anulado' });

    // Ya confirmado, el rastro conserva su marca (el Worker lo exige) y el motivo elegido viaja en la reversa.
    const deps2 = await fixture();
    await savePayment(deps2, 'order-1', { amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10' }, 'pay-1');
    const second = readPayments(await deps2.store.listRecords())[0]!;
    await markPayment117(deps2, o, second, 'rechazado');
    await confirmPayment117(deps2, o, second);
    await voidPayment117(deps2, o, second, 'duplicado');
    expect(await readChecks(deps2)).toMatchObject({ 'pay-1': { issue: 'rechazado', result: 'anulado' } });
    const payments = readPayments(await deps2.store.listRecords());
    const current = { ...o, fields: (await deps2.store.getRecord('order', 'order-1'))!.fields };
    expect(paymentOutcomeText117(current, 'pay-1', payments)).toBe('Pago anulado · Motivo: Duplicado.');
  });

  it('M1: con el rastro del pedido perdido en un conflicto el pago sigue anulado con su motivo y no vuelve a la lista', async () => {
    const deps = await fixture();
    await savePayment(deps, 'order-1', { amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10' }, 'pay-1');
    const o = order();
    const first = readPayments(await deps.store.listRecords())[0]!;
    await voidPayment117(deps, o, first, 'duplicado');
    const payments = readPayments(await deps.store.listRecords());
    // The order the account kept: another person's open mark, without our resolution (our update lost the conflict).
    const lost = order('order-1', 'confirmado', 1000, { 'pay-1': { issue: 'rechazado', by: 'u2', at: nowIso } });
    expect(reviewList117([{ order: lost, payments }])).toEqual([]);
    expect(paymentCheck117(lost, 'pay-1', payments)).toMatchObject({ issue: 'duplicado', result: 'anulado', resolvedBy: 'u1' });
    expect(paymentOutcomeText117(lost, 'pay-1', payments)).toBe('Pago anulado · Motivo: Duplicado.');
    // Without any trace on the order, the reversal alone still says so.
    const bare = order('order-1', 'confirmado', 1000);
    expect(paymentOutcomeText117(bare, 'pay-1', payments)).toBe('Pago anulado · Motivo: Duplicado.');
    expect(paymentSummary(1000, payments).balance).toBe(1000n);
  });

  it('Minor: «Pago corregido con una fecha nueva.» no repite el motivo Fecha incorrecta', () => {
    const corrected = order('order-1', 'confirmado', 1000, {
      'pay-1': {
        issue: 'fecha_incorrecta', by: 'u1', at: nowIso, result: 'corregido', resolvedAt: nowIso, resolvedBy: 'u1',
      },
    });
    expect(paymentOutcomeText117(corrected, 'pay-1', [payment()])).toBe('Pago corregido con una fecha nueva.');

    const other = order('order-1', 'confirmado', 1000, {
      'pay-1': { issue: 'duplicado', by: 'u1', at: nowIso, result: 'corregido', resolvedAt: nowIso, resolvedBy: 'u1' },
    });
    expect(paymentOutcomeText117(other, 'pay-1', [payment()])).toBe('Pago corregido con una fecha nueva · Motivo: Duplicado.');
  });
});
