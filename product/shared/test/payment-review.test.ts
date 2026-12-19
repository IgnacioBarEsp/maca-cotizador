import { describe, expect, it } from 'vitest';
import {
  PAYMENT_CORRECT_DATE_ERROR,
  PAYMENT_ISSUE_LABELS,
  correctPaymentDateError,
  normalizeCorrectedDate,
  paymentIssueKey,
  paymentIssueLabel,
  paymentResolution117,
  paymentReviewAllowed,
} from '../src/domain/payment-review';
import { validateRecord } from '../src/domain/dictionary';
import { orderBalance } from '../src/domain/order';

const audit = { createdAt: '2026-12-18T18:00:00Z', createdBy: 'staff-test' };
const payment = { ...audit, orderId: 'order-test', amountCents: 500, method: 'efectivo', effectiveDate: '2026-12-10' };
const order = {
  ...audit, quoteId: 'quote-test', folio: 'D3-0120', origin: 'propio', description: 'Ramo de prueba',
  lines: '[{"type":"ajuste","label":"Envolver","applyFactor":false,"amountCents":100}]',
  state: 'pendiente_anticipo', stateHistory: '[]', modality: 'recoleccion', deliveryDate: '2026-12-20',
  itemsCents: 100, shippingCents: 25, totalCents: 125,
};

describe('payment review domain', () => {
  it('normalizes the three review reasons and their labels', () => {
    expect(paymentIssueKey('rechazado')).toBe('rechazado');
    expect(paymentIssueKey('Duplicado')).toBe('duplicado');
    expect(paymentIssueKey('Fecha incorrecta')).toBe('fecha_incorrecta');
    expect(paymentIssueKey('otro')).toBeNull();
    expect(PAYMENT_ISSUE_LABELS).toEqual({ rechazado: 'Rechazado', duplicado: 'Duplicado', fecha_incorrecta: 'Fecha incorrecta' });
    expect(paymentIssueLabel('fecha_incorrecta')).toBe('Fecha incorrecta');
  });

  it('rejects future, equal and invalid corrected dates with the exact message', () => {
    const now = new Date('2026-12-18T18:00:00Z');
    for (const bad of ['2026-12-19', '2026-12-18T13:00', '2026-12-10', '2026-02-30', '']) {
      expect(correctPaymentDateError(bad, '2026-12-10', now)).toBe(PAYMENT_CORRECT_DATE_ERROR);
    }
    expect(correctPaymentDateError('2026-12-09', '2026-12-10', now)).toBeNull();
    expect(correctPaymentDateError('2026-12-18T10:00', '2026-12-10', now)).toBeNull();
  });

  it('keeps only the corrected shop day: the replacement is recorded now and its day goes in effectiveDate', () => {
    expect(normalizeCorrectedDate('2026-12-09T10:00')).toBe('2026-12-09');
    expect(normalizeCorrectedDate('2026-12-09')).toBe('2026-12-09');
    // 23:30 in the shop on the 9th is already the 10th in UTC: the shop's day wins.
    expect(normalizeCorrectedDate('2026-12-09T23:30')).toBe('2026-12-09');
  });

  it('M1: the reversal or replacement resolves the review even when the order trace was lost', () => {
    const reversal = { id: 'rev', createdAt: '2026-12-18T19:00:00Z', createdBy: 'staff-b', reverses: 'pay-1', reviewIssue117: 'duplicado' };
    const open = { 'pay-1': { issue: 'rechazado' as const, by: 'staff-a', at: '2026-12-18T18:00:00Z' } };
    // The order still holds the open mark (its update lost a conflict): the reversal says anulado, with its own reason.
    expect(paymentResolution117(open, 'pay-1', [reversal])).toEqual({
      issue: 'duplicado', by: 'staff-a', at: '2026-12-18T18:00:00Z', result: 'anulado',
      resolvedAt: '2026-12-18T19:00:00Z', resolvedBy: 'staff-b',
    });
    // No trace at all (a direct void whose order update was refused): the reversal alone keeps reason and author.
    expect(paymentResolution117({}, 'pay-1', [reversal])).toEqual({
      issue: 'duplicado', by: 'staff-b', at: '2026-12-18T19:00:00Z', result: 'anulado',
      resolvedAt: '2026-12-18T19:00:00Z', resolvedBy: 'staff-b',
    });
    const replacement = { id: 'rep', createdAt: '2026-12-18T19:00:00Z', createdBy: 'staff-b', replaces: 'pay-1', reviewIssue117: 'fecha_incorrecta' };
    expect(paymentResolution117({}, 'pay-1', [replacement])).toMatchObject({ issue: 'fecha_incorrecta', result: 'corregido' });
    // A legacy reversal without a reason closes an open mark with the mark's reason; with no mark there is no review.
    const legacy = { id: 'old', createdAt: '2026-12-18T19:00:00Z', createdBy: 'staff-b', reverses: 'pay-1' };
    expect(paymentResolution117(open, 'pay-1', [legacy])).toMatchObject({ issue: 'rechazado', result: 'anulado' });
    expect(paymentResolution117({}, 'pay-1', [legacy])).toBeNull();
    expect(paymentResolution117(open, 'pay-1', [])).toEqual(open['pay-1']);
  });

  it('invalidates stale revisions and foreign workshops', () => {
    expect(paymentReviewAllowed({ workshop: 'w1', revision: 3 }, { workshop: 'w1', revision: 3 })).toBe(true);
    expect(paymentReviewAllowed({ workshop: 'w1', revision: 3 }, { workshop: 'w1', revision: 2 })).toBe(false);
    expect(paymentReviewAllowed({ workshop: 'w1', revision: 3 }, { workshop: 'w2', revision: 3 })).toBe(false);
  });

  it('keeps payments append-only: no issue or void; replaces is the only new payment field', () => {
    expect(validateRecord('payment', payment)).toBeNull();
    expect(validateRecord('payment', { ...payment, issue: 'rechazado' })).toBe('bad_fields:issue:desconocido');
    expect(validateRecord('payment', { ...payment, void: true })).toBe('bad_fields:void:desconocido');
    expect(validateRecord('payment', { ...payment, replaces: 'original' })).toBeNull();
    const reversal = { ...payment, amountCents: -500, reverses: 'original' };
    expect(validateRecord('payment', reversal)).toBeNull();
    expect(validateRecord('payment', { ...payment, amountCents: 500, replaces: 'original', reverses: 'x' }))
      .toBe('bad_fields:replaces:reversa');
    expect(validateRecord('payment', { ...payment, amountCents: -500, replaces: 'original' }))
      .toBe('bad_fields:replaces:reversa');
  });

  it('M1: a reversal or a replacement carries its review reason and result, both or neither, matching its kind', () => {
    const reversal = { ...payment, amountCents: -500, reverses: 'original' };
    const replacement = { ...payment, replaces: 'original' };
    expect(validateRecord('payment', { ...reversal, reviewIssue117: 'duplicado', reviewResult117: 'anulado' })).toBeNull();
    expect(validateRecord('payment', { ...replacement, reviewIssue117: 'fecha_incorrecta', reviewResult117: 'corregido' })).toBeNull();
    expect(validateRecord('payment', { ...reversal, reviewIssue117: 'duplicado' })).toBe('bad_fields:reviewResult117:par');
    expect(validateRecord('payment', { ...reversal, reviewResult117: 'anulado' })).toBe('bad_fields:reviewResult117:par');
    expect(validateRecord('payment', { ...reversal, reviewIssue117: 'otro', reviewResult117: 'anulado' })).toBe('bad_fields:reviewIssue117:enumeración');
    expect(validateRecord('payment', { ...reversal, reviewIssue117: 'duplicado', reviewResult117: 'verificado' })).toBe('bad_fields:reviewResult117:enumeración');
    expect(validateRecord('payment', { ...reversal, reviewIssue117: 'duplicado', reviewResult117: 'corregido' })).toBe('bad_fields:reviewResult117:reemplazo');
    expect(validateRecord('payment', { ...replacement, reviewIssue117: 'duplicado', reviewResult117: 'anulado' })).toBe('bad_fields:reviewResult117:reversa');
    expect(validateRecord('payment', { ...payment, reviewIssue117: 'duplicado', reviewResult117: 'anulado' })).toBe('bad_fields:reviewResult117:reversa');
  });

  it('stores review checks on the order as optional JSON under 8 KiB with no money fields', () => {
    const valid = JSON.stringify({ 'pay-1': { issue: 'duplicado', by: 'staff-test', at: audit.createdAt, result: 'verificado', resolvedAt: audit.createdAt } });
    expect(validateRecord('order', { ...order, paymentChecks117: valid })).toBeNull();
    expect(validateRecord('order', { ...order, paymentChecks117: '{}' })).toBeNull();
    expect(validateRecord('order', { ...order, paymentChecks117: '[]' })).toBe('bad_fields:paymentChecks117:objeto');
    expect(validateRecord('order', { ...order, paymentChecks117: JSON.stringify({ 'pay-1': { issue: 'otro', by: 'x', at: audit.createdAt } }) }))
      .toBe('bad_fields:paymentChecks117:issue');
    expect(validateRecord('order', { ...order, paymentChecks117: JSON.stringify({ 'pay-1': { issue: 'rechazado', by: 'x', at: audit.createdAt, amountCents: 100 } }) }))
      .toBe('bad_fields:paymentChecks117:campo');
    expect(validateRecord('order', { ...order, paymentChecks117: JSON.stringify({ 'pay-1': { issue: 'rechazado', by: 'x', at: audit.createdAt, result: 'verificado', resolvedAt: audit.createdAt, resolvedBy: '' } }) }))
      .toBe('bad_fields:paymentChecks117:resolvedBy');
    expect(validateRecord('order', { ...order, paymentChecks117: JSON.stringify({ 'pay-1': { issue: 'rechazado', by: 'x', at: audit.createdAt, result: 'verificado', resolvedAt: audit.createdAt, resolvedBy: 'staff-test' } }) }))
      .toBeNull();
    expect(validateRecord('order', { ...order, paymentChecks117: JSON.stringify({ 'pay-1': { issue: 'rechazado', by: 'x', at: audit.createdAt } }).padEnd(8193, ' ') }))
      .toBe('bad_fields:paymentChecks117:tamaño');
  });

  it('counts only the replacement when the original was replaced', () => {
    expect(orderBalance(1000, [{ amountCents: 400 }])).toBe(600n);
    expect(orderBalance(1000, [{ id: 'p', amountCents: 400 }, { id: 'r', amountCents: -400, reverses: 'p' }])).toBe(1000n);
    expect(orderBalance(1000, [
      { id: 'p', amountCents: 400 },
      { id: 'p2', amountCents: 400, replaces: 'p' },
    ])).toBe(600n);
  });
});
