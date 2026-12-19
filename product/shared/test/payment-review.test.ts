import { describe, expect, it } from 'vitest';
import {
  PAYMENT_CORRECT_DATE_ERROR,
  PAYMENT_ISSUE_LABELS,
  correctPaymentDateError,
  correctedPaymentCreatedAt,
  normalizeCorrectedDate,
  paymentIssueKey,
  paymentIssueLabel,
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

  it('keeps the original time of day when correcting to another date and uses the chosen time when given', () => {
    expect(normalizeCorrectedDate('2026-12-09T10:00')).toBe('2026-12-09');
    expect(correctedPaymentCreatedAt('2026-12-09', '2026-12-10T18:00:00Z')).toBe('2026-12-09T18:00:00.000Z');
    expect(correctedPaymentCreatedAt('2026-12-09T10:00', '2026-12-10T18:00:00Z')).toBe('2026-12-09T16:00:00.000Z');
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
