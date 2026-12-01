import { describe, expect, it } from 'vitest';
import { changedImmutableField, kindAllowed, serverOnlyField, validateRecord } from '../src/domain/dictionary';
import { reversalMatches } from '../src/domain/order';

const audit = { createdAt: '2026-11-29T19:00:00Z', createdBy: 'staff-test' };
const order = {
  ...audit, quoteId: 'quote-test', folio: 'D3-0120', origin: 'propio', description: 'Ramo de prueba',
  lines: '[{"type":"ajuste","label":"Envolver","applyFactor":false,"amountCents":100}]',
  state: 'pendiente_anticipo', stateHistory: '[]', modality: 'recoleccion', deliveryDate: '2026-11-30',
  itemsCents: 100, shippingCents: 25, totalCents: 125,
};
const payment = { ...audit, orderId: 'order-test', amountCents: 50, method: 'efectivo', effectiveDate: '2026-11-29' };

describe('order and payment dictionary', () => {
  it('checks snapshot limits, totals, origin and real local calendar dates', () => {
    expect(validateRecord('order', order)).toBeNull();
    expect(validateRecord('order', { ...order, totalCents: 100 })).toBe('bad_fields:totalCents:calculo');
    expect(validateRecord('order', { ...order, quoteId: null })).toBe('bad_fields:quoteId:origen');
    expect(validateRecord('order', { ...order, lines: '[]' })).toBe('bad_fields:lines:lista');
    expect(validateRecord('order', { ...order, deliveryDate: '2026-02-30' })).toBe('bad_fields:deliveryDate:fecha');
    expect(validateRecord('order', { ...order, modality: 'envio' })).toBe('bad_fields:address:obligatorio');
    expect(validateRecord('order', { ...order, modality: 'envio', anonymizedAt: audit.createdAt })).toBeNull();
  });

  it('requires delivery audit and recipient information, and a reason for corrections', () => {
    const delivered = { ...order, state: 'entregado', deliveredAt: audit.createdAt, deliveryCapturedAt: audit.createdAt, deliveryCapturedBy: audit.createdBy };
    expect(validateRecord('order', delivered)).toBeNull();
    expect(validateRecord('order', { ...delivered, pickupByOther: true })).toBe('bad_fields:receiverName:obligatorio');
    expect(validateRecord('order', { ...delivered, modality: 'envio', address: 'Calle de prueba', shiftId: 'uno', receiverName: 'Persona ficticia' })).toBe('bad_fields:receiverRelation:obligatorio');
    const correction = { from: 'entregado', to: 'listo', at: audit.createdAt, by: audit.createdBy };
    expect(validateRecord('order', { ...order, state: 'listo', stateHistory: JSON.stringify([correction]) })).toBe('bad_fields:stateHistory:transicion');
    expect(validateRecord('order', { ...order, state: 'listo', stateHistory: JSON.stringify([{ ...correction, reason: 'Fue un error' }]) })).toBeNull();
    expect(validateRecord('order', { ...order, state: 'cancelado', cancelledAt: audit.createdAt })).toBe('bad_fields:cancelOutcome:obligatorio');
  });

  it('protects ownership fields and requires only exact negative reversals', () => {
    expect(serverOnlyField('order', { folioReview: true })).toBe('folioReview');
    expect(changedImmutableField('order', order, { origin: 'mostrador' })).toBe('origin');
    expect(changedImmutableField('order', order, { createdBy: 'other-staff' })).toBe('createdBy');
    expect(kindAllowed('payment', 'update')).toBe(false);
    expect(validateRecord('payment', payment)).toBeNull();
    expect(validateRecord('payment', { ...payment, amountCents: 0 })).toBe('bad_fields:amountCents:reversa');
    expect(validateRecord('payment', { ...payment, amountCents: Number.MAX_SAFE_INTEGER + 1 })).toBe('bad_fields:amountCents:entero');
    expect(validateRecord('payment', { ...payment, amountCents: -50 })).toBe('bad_fields:amountCents:reversa');
    const reversal = { ...payment, amountCents: -50, reverses: 'original-pay' };
    expect(validateRecord('payment', reversal)).toBeNull();
    expect(reversalMatches(reversal, payment)).toBe(true);
    expect(reversalMatches({ ...reversal, orderId: 'other-order' }, payment)).toBe(false);
    expect(reversalMatches({ ...reversal, amountCents: -20 }, payment)).toBe(false);
  });
});
