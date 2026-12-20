import { describe, expect, it } from 'vitest';
import {
  counterReversalMarkerFields117,
  counterSaleEligibilityProblem117,
  counterSaleMarkerFields117,
  counterSaleOrderFields117,
  counterSaleOrderPatch117,
  counterSalePaymentFields117,
  counterSalePaymentReversalFields117,
  counterSaleQuoteAfter117,
  counterSaleReversalPlan117,
  readCounterReversalMarker117,
  readCounterSaleLink117,
  readCounterSaleMarker117,
} from '../src/domain/counter-quote117';
import { reactivationState555 } from '../src/domain/bin555';
import { changedImmutableField, serverOnlyField } from '../src/domain/dictionary';
import { storedNumbers } from '../src/domain/quote';
import type { Fields } from '../src/protocol/types';

const at = '2026-11-29T05:59:00.000Z';
const lines = [{ type: 'ajuste' as const, label: 'Envoltura ficticia', amountCents: 500, applyFactor: false }];
const numbers = storedNumbers(lines, [{ id: 'base', label: 'Base', multiplier: '2', isBase: true }], 500);

function quoteFields(overrides: Partial<Fields> = {}): Fields {
  return {
    createdBy: 'uid-ficticio', createdAt: at, entry: 'modelo', title: 'Ramo ficticio',
    lines: JSON.stringify(lines), useSeasonPrices: false, costCents: numbers.costCents,
    references: JSON.stringify(numbers.references), finalPriceCents: 500, status: 'borrador',
    shareImage: false, draft117: JSON.stringify({ version: 1 }), ...overrides,
  };
}

function orderFields(deliverNow = true): Fields {
  return counterSaleOrderFields117('cotizacion-1', quoteFields(), {
    orderId: 'venta-1', actor: 'uid-ficticio', at, deliverNow, name: 'Lía ficticia',
  });
}

describe('counter sale from paired v1.17 draft (#624)', () => {
  it('only admits its own paired draft with permission, no booking/platform and fresh revision', () => {
    const base = { quoteId: 'cotizacion-1', fields: quoteFields(), actor: 'uid-ficticio', revision: 4, expectedRevision: 4 };
    expect(counterSaleEligibilityProblem117(base)).toBeNull();
    expect(counterSaleEligibilityProblem117({ ...base, canSell: false })).toBe('sin_permiso');
    expect(counterSaleEligibilityProblem117({ ...base, actor: 'otra' })).toBe('borrador_ajeno');
    expect(counterSaleEligibilityProblem117({ ...base, fields: quoteFields({ entry: 'mostrador' }) })).toBe('origen_no_propio');
    expect(counterSaleEligibilityProblem117({ ...base, fields: quoteFields({ sent117: JSON.stringify({ version: '1', options: [{}] }) }) })).toBe('borrador_enviado');
    expect(counterSaleEligibilityProblem117({ ...base, expectedRevision: 3 })).toBe('revision_cambiada');
    expect(counterSaleEligibilityProblem117({ ...base, fields: { ...quoteFields(), draft117: null } })).toBe('borrador_no_v117');
    expect(counterSaleEligibilityProblem117({
      ...base,
      orders: [{ id: 'apartado-1', quoteId: 'cotizacion-1', state: 'confirmado', fields: { booking117: '{}' } }],
    })).toBe('ya_convertida');
    expect(counterSaleEligibilityProblem117({
      ...base,
      orders: [{ id: 'apartado-1', quoteId: 'cotizacion-1', state: 'cancelado', fields: { booking117: '{}' } }],
    })).toBe('con_apartado');
  });

  it('freezes total, uses pickup modality and one full payment', () => {
    const order = orderFields(true);
    expect(order).toMatchObject({ origin: 'propio', modality: 'recoleccion', itemsCents: 500, shippingCents: 0, totalCents: 500, state: 'confirmado' });
    expect(counterSalePaymentFields117({
      orderId: 'venta-1', actor: 'uid-ficticio', at, amountCents: 500, method: 'efectivo', note: 'Pago ficticio',
    })).toMatchObject({ orderId: 'venta-1', amountCents: 500, method: 'efectivo' });
    const marker = {
      version: 1 as const, orderId: 'venta-1', paymentId: 'pago-1', folio: 'D3-0001', deliverNow: true,
      method: 'efectivo' as const, amountCents: 500, createdAt: at,
    };
    expect(readCounterSaleMarker117(counterSaleMarkerFields117(marker))).toEqual(marker);
    const saleQuote = counterSaleQuoteAfter117(quoteFields(), marker);
    const payment = counterSalePaymentFields117({ orderId: 'venta-1', actor: 'uid-ficticio', at, amountCents: 500, method: 'efectivo' });
    expect(readCounterSaleLink117({
      quoteId: 'cotizacion-1', quoteFields: saleQuote, orderId: 'venta-1',
      orderFields: { ...orderFields(true), folio: 'D3-0001' }, payments: [{ id: 'pago-1', fields: payment }],
    })).toEqual({
      kind: 'sale', quoteId: 'cotizacion-1', orderId: 'venta-1', paymentId: 'pago-1', reversalPaymentId: null,
      folio: 'D3-0001', deliverNow: true, method: 'efectivo', amountCents: 500, createdAt: at,
    });
    // An arbitrary order without marker or with a mismatched payment is never accepted.
    expect(readCounterSaleLink117({
      quoteId: 'cotizacion-1', quoteFields: quoteFields(), orderId: 'venta-1',
      orderFields: { ...orderFields(true), folio: 'D3-0001' }, payments: [{ id: 'pago-1', fields: payment }],
    })).toBeNull();
    expect(readCounterSaleLink117({
      quoteId: 'cotizacion-1', quoteFields: saleQuote, orderId: 'venta-1',
      orderFields: { ...orderFields(true), folio: 'D3-0001' },
      payments: [{ id: 'pago-1', fields: payment }, { id: 'otro-pago', fields: payment }],
    })).toBeNull();
  });

  it('plans an atomic reversal that restores draft/folio marker and preserves order/payment history', () => {
    const quote = { ...quoteFields(), counterSale117: JSON.stringify({
      version: 1, orderId: 'venta-1', paymentId: 'pago-1', folio: 'D3-0001', deliverNow: false,
      method: 'efectivo', amountCents: 500, createdAt: at,
    }) };
    const order = {
      ...orderFields(false), state: 'listo',
      stateHistory: JSON.stringify([
        { from: 'confirmado', to: 'en_produccion', at, by: 'uid-ficticio' },
        { from: 'en_produccion', to: 'listo', at, by: 'uid-ficticio' },
      ]),
      createdAt: at, createdBy: 'uid-ficticio', quoteId: 'cotizacion-1', totalCents: 500, folio: 'D3-0001',
    };
    const original = { orderId: 'venta-1', amountCents: 500, method: 'efectivo', createdBy: 'uid-ficticio', createdAt: at, effectiveDate: '2026-11-29' };
    const plan = counterSaleReversalPlan117({
      orderId: 'venta-1', quoteId: 'cotizacion-1', orderFields: order, quoteFields: quote,
      payments: [{ id: 'pago-1', fields: original }], actor: 'uid-ficticio', at, reversalId: 'reversa-1',
    });
    expect(plan.quoteFields.counterSale117).toBeUndefined();
    expect(plan.quoteFields.draft117).toBe(quote.draft117);
    expect(plan.payment).toMatchObject({ id: 'reversa-1', fields: { reverses: 'pago-1', amountCents: -500, method: 'efectivo' } });
    expect(plan.orderPatch).toMatchObject({ state: 'cancelado', cancelledAt: at });
    expect(readCounterSaleLink117({
      quoteId: 'cotizacion-1', quoteFields: plan.quoteFields, orderId: 'venta-1',
      orderFields: { ...order, ...plan.orderPatch },
      payments: [{ id: 'pago-1', fields: original }, { id: 'reversa-1', fields: plan.payment.fields }],
    })).toMatchObject({
      kind: 'reversal', orderId: 'venta-1', paymentId: 'pago-1', reversalPaymentId: 'reversa-1',
      deliverNow: false, amountCents: 500, folio: 'D3-0001',
    });
    const history = JSON.parse(String(plan.orderPatch.stateHistory)) as { from: string; to: string }[];
    expect(history.slice(2).map(({ from, to }) => `${from}>${to}`)).toEqual(['listo>en_produccion', 'en_produccion>cancelado']);
    expect(counterSalePaymentReversalFields117({ ...original, id: 'pago-1' }, { orderId: 'venta-1', actor: 'uid-ficticio', at }))
      .toMatchObject({ reverses: 'pago-1', amountCents: -500 });
  });

  it('reads the persisted reversal mark and omits only that compensated cancellation from reactivation', () => {
    const order: Fields = {
      state: 'cancelado',
      cancelOutcome: 'credito',
      stateHistory: JSON.stringify([{ from: 'confirmado', to: 'cancelado', at, by: 'uid-ficticio' }]),
    };
    expect(reactivationState555(order)).toBe('confirmado');
    const marker = {
      version: 1 as const,
      orderId: 'venta-1',
      quoteId: 'cotizacion-1',
      reversalPaymentId: 'reversa-1',
      originalPaymentId: 'pago-1',
      cancelledAt: at,
    };
    const marked = { ...order, ...counterReversalMarkerFields117(marker) };
    expect(readCounterReversalMarker117(order)).toBeNull();
    expect(readCounterReversalMarker117(marked)).toEqual(marker);
    expect(reactivationState555(marked)).toBeNull();
    const refunded: Fields = { ...order, cancelOutcome: 'reembolso' };
    expect(reactivationState555(refunded)).toBe('pendiente_anticipo');
    expect(reactivationState555({ ...refunded, ...counterReversalMarkerFields117(marker) })).toBeNull();
    expect(serverOnlyField('order', counterReversalMarkerFields117(marker))).toBe('counterReversal117');
    expect(changedImmutableField('order', marked, { counterReversal117: null })).toBe('counterReversal117');
  });
});
