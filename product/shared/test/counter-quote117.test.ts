import { describe, expect, it } from 'vitest';
import {
  counterReversalMarkerFields117,
  counterSaleActiveOptionLabel117,
  counterSaleEligibilityProblem117,
  counterSaleMarkerFields117,
  counterSaleOrderFields117,
  counterSaleOrderPatch117,
  counterSaleOrderProblem117,
  counterSalePaymentFields117,
  counterSalePaymentReversalFields117,
  counterSaleQuoteAfter117,
  counterSaleReversalPlan117,
  readCounterReversalMarker117,
  readCounterSaleLink117,
  readCounterSaleMarker117,
} from '../src/domain/counter-quote117';
import { pairedFields117 } from '../src/domain/paired-quote117';
import type { Pair117, Part117 } from '../src/domain/quote-options117';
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

const pairedScope = (option: string) => ({ workshop: 'taller-ficticio', proposal: 'cotizacion-1', session: 'sesion-ficticia', option, revision: 0 });
const pairedPart = (id: string): Part117 => ({
  id, model: null, size: null,
  recipe: {
    scope: pairedScope(id),
    rows: [{
      id: `fila-${id}`,
      line: {
        type: 'material', measure: 'unidad', qty: '2', materialId: 'material-ficticio', name: 'Rosa ficticia',
        kind: 'flor', recipeUnit: 'pieza', packagePriceCents: 200, unitsPerPackage: 1, applyFactor: true, seasonApplied: false,
      },
    }],
  },
  intent: { kind: 'fixed', cents: 900, source: 'typed', reason: 'precio ficticio' },
  status: 'ready', description: `descripcion-${id}`, photoKey: null,
});
const pairedPair = (option: string): Pair117 => ({
  scope: pairedScope(option), parts: [pairedPart('a'), pairedPart('b')], budget: 70000,
  factors: [{ id: 'base', label: 'Base', multiplier: '2.6', isBase: true }],
});
const pairedHeader = { createdBy: 'uid-ficticio', createdAt: at, entry: 'presupuesto' as const, useSeasonPrices: false };
const pairedDetails = {
  job: 'trabajo ficticio', channel: 'WhatsApp' as const,
  names: [{ option: 'a', name: 'Ramo Activo A' }, { option: 'b', name: 'Ramo Activo B' }],
};
function pairedQuoteFields(option: 'a' | 'b', details: typeof pairedDetails | null = pairedDetails): Fields {
  const pair = pairedPair(option);
  const fields = details === null
    ? pairedFields117(pair, pair.scope, pairedHeader)
    : pairedFields117(pair, pair.scope, pairedHeader, details);
  if (!fields) throw new Error('expected paired fields');
  return fields;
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

  it('uses the active paired option name instead of generic title, preserves legacy and keeps the rest frozen', () => {
    const fieldsA = pairedQuoteFields('a');
    const fieldsB = pairedQuoteFields('b');
    expect(fieldsA.title).toBe('Cotización');
    expect(fieldsB.title).toBe('Cotización');
    expect(counterSaleActiveOptionLabel117(fieldsA, 'cotizacion-1')).toBe('Ramo Activo A');
    expect(counterSaleActiveOptionLabel117(fieldsB, 'cotizacion-1')).toBe('Ramo Activo B');
    const omittedProjection: Fields = { ...fieldsA };
    delete omittedProjection.modelId;
    delete omittedProjection.variantId;
    delete omittedProjection.budgetCents;
    expect(counterSaleActiveOptionLabel117(omittedProjection, 'cotizacion-1')).toBe('Ramo Activo A');
    // Wrong quote binding and a legacy no-details draft fall back to their valid legacy title.
    expect(counterSaleActiveOptionLabel117(fieldsA, 'otra-cotizacion')).toBe('Cotización');
    const legacyPaired = pairedQuoteFields('b', null);
    expect(legacyPaired.title).toBe('Cotización');
    expect(counterSaleActiveOptionLabel117(legacyPaired, 'cotizacion-1')).toBe('Cotización');
    expect(counterSaleActiveOptionLabel117(quoteFields(), 'cotizacion-1')).toBe('Ramo ficticio');

    for (const [fields, expected] of [[fieldsA, 'Ramo Activo A'], [fieldsB, 'Ramo Activo B']] as const) {
      const order = counterSaleOrderFields117('cotizacion-1', fields, {
        orderId: 'venta-1', actor: 'uid-ficticio', at, deliverNow: true, name: 'Lía ficticia',
      });
      expect(order.description).toBe(expected);
      expect(order.totalCents).toBe(fields.finalPriceCents);
      expect(order.itemsCents).toBe(fields.finalPriceCents);
      expect(order.lines).toBe(fields.lines);
      expect(counterSaleOrderProblem117({
        orderId: 'venta-1', quoteId: 'cotizacion-1', quoteFields: fields, orderFields: order,
        payment: {
          id: 'pago-1',
          fields: counterSalePaymentFields117({
            orderId: 'venta-1', actor: 'uid-ficticio', at, amountCents: fields.finalPriceCents as number, method: 'efectivo',
          }),
        },
        actor: 'uid-ficticio', at, deliverNow: true,
      })).toBeNull();
      expect(counterSaleOrderProblem117({
        orderId: 'venta-1', quoteId: 'cotizacion-1', quoteFields: fields,
        orderFields: { ...order, description: 'Cotización' },
        payment: {
          id: 'pago-1',
          fields: counterSalePaymentFields117({
            orderId: 'venta-1', actor: 'uid-ficticio', at, amountCents: fields.finalPriceCents as number, method: 'efectivo',
          }),
        },
        actor: 'uid-ficticio', at, deliverNow: true,
      })).toBe('quote_snapshot:description');
      const total = fields.finalPriceCents as number;
      const marker = {
        version: 1 as const, orderId: 'venta-1', paymentId: 'pago-1', folio: 'D3-0001', deliverNow: true,
        method: 'efectivo' as const, amountCents: total, createdAt: at,
      };
      const payment = counterSalePaymentFields117({ orderId: 'venta-1', actor: 'uid-ficticio', at, amountCents: total, method: 'efectivo' });
      expect(readCounterSaleLink117({
        quoteId: 'cotizacion-1', quoteFields: counterSaleQuoteAfter117(fields, marker), orderId: 'venta-1',
        orderFields: { ...order, folio: 'D3-0001' }, payments: [{ id: 'pago-1', fields: payment }],
      })).toMatchObject({ kind: 'sale', orderId: 'venta-1', amountCents: total });
    }
    const legacyOrder = orderFields(true);
    expect(legacyOrder.description).toBe('Ramo ficticio');
    expect(legacyOrder.totalCents).toBe(500);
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
    const quote: Fields = { ...quoteFields(), counterSale117: JSON.stringify({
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
