import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { AgendaItem117 } from '../order/orderTypes117';
import type { Payment } from '../order/payments';
import { Receipt117 } from './Receipt117.web';

const date = '2026-12-18T18:00:00Z';
const payment = (over: Partial<Payment>): Payment => ({
  id: 'pay-1', orderId: 'order-1', amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10',
  createdAt: date, createdBy: 'u1', note: null, reverses: null, replaces: null, ...over,
});

describe('Receipt117', () => {
  it('shows only the corrected payment when the original was replaced', () => {
    const original = payment({ id: 'original', effectiveDate: '2026-12-10' });
    const replacement = payment({ id: 'replacement', effectiveDate: '2026-12-09', replaces: 'original' });
    const item = {
      order: {
        id: 'order-1', folio: 'D1-0001', totalCents: 1000, itemsCents: 1000, shippingCents: 0,
        deliveryDate: '2026-12-20', modality: 'recoleccion', state: 'confirmado', folioReview: false, fields: {},
      },
      meta: {},
      payments: [original, replacement],
      paid: 400,
      balance: 600,
      turn: '',
      stage: '',
      photoKey: null,
      blocked: false,
    } as unknown as AgendaItem117;

    const markup = renderToStaticMarkup(createElement(Receipt117, { item, close() {} }));
    expect(markup.match(/rcptRow117 rcpt-paid/g) ?? []).toHaveLength(1);
    expect(markup).toContain('2026-12-09');
    expect(markup).not.toContain('2026-12-10');
  });
});
