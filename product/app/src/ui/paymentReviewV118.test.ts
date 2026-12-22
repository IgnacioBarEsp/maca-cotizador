import { createElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { OrderRecord } from '../order/repository';
import type { Payment } from '../order/payments';
import { byTestId, byText, click, settle, webScreen, type WebNode } from '../test/webDom';
import { PaymentReview117 } from './PaymentReview117.web';
import { reviewV118Style } from './paymentV118Style';

const now = new Date('2026-12-18T18:00:00.000Z');
const baseOrder = (id: string, paymentId: string, issue: string, folio: string): OrderRecord => ({
  id, quoteId: 'q1', clientId: null, modelId: null, origin: 'propio', description: 'Ramo ficticio', folio, folioReview: false,
  itemsCents: 1000, shippingCents: 0, totalCents: 1000, state: 'confirmado', stateHistory: [], modality: 'recoleccion',
  deliveryDate: '2026-12-20', shiftId: null, deliveryTime: '12:00', createdAt: now.toISOString(), createdBy: 'u1',
  pending: false, practice: false, lines: [],
  fields: { paymentChecks117: JSON.stringify({ [paymentId]: { issue, by: 'u1', at: now.toISOString() } }) },
});
const basePayment = (id: string, orderId: string, amountCents: number): Payment => ({
  id, orderId, amountCents, method: 'efectivo', effectiveDate: '2026-12-10', createdAt: '2026-12-10T18:00:00Z',
  createdBy: 'u1', note: null, reverses: null, replaces: null,
});

const issues = [
  ['rechazado', 'Rechazado', 400],
  ['duplicado', 'Duplicado', 500],
  ['fecha_incorrecta', 'Fecha incorrecta', 600],
] as const;

describe('Pagos por revisar v1.18 (#655, P-134)', () => {
  const screen = webScreen();

  it('shows the cash-book presentation with the three review reasons and opens the review sheet', async () => {
    const orders = issues.map(([issue], index) => baseOrder(`o${index}`, `p${index}`, issue, `D1-000${index + 1}`));
    const payments = issues.map(([, , amount], index) => basePayment(`p${index}`, `o${index}`, amount));
    const items = orders.map((order, index) => ({ order, payments: [payments[index]], meta: { buyer: 'Clienta Ficticia' } }));
    await screen.mount(() => createElement(PaymentReview117, { items, now, onBack: vi.fn() }));

    const page = byTestId(screen.container, 'review-page')!;
    expect(page.className).toContain('review118');
    expect(byTestId(screen.container, 'review-count')?.textContent).toBe('3 pendientes');
    expect(page.querySelector('.k23-caja')).toBeTruthy();
    expect(page.querySelector('.k23-clip')).toBeTruthy();
    const rows = byTestId(screen.container, 'review-list')!.querySelectorAll('[data-testid="review-row"]') as WebNode[];
    expect(rows).toHaveLength(3);
    expect(rows.map((row) => row.textContent).join(' | ')).toContain('Rechazado · $4.00');
    expect(rows.map((row) => row.textContent).join(' | ')).toContain('Duplicado · $5.00');
    expect(rows.map((row) => row.textContent).join(' | ')).toContain('Fecha incorrecta · $6.00');

    await click(rows[0]!);
    expect(byTestId(screen.container, 'issue-sheet')?.open).toBe(true);
    expect(byTestId(screen.container, 'issue-sheet')?.textContent).toContain('Clienta Ficticia');
  });

  it('draws the sealed receipt «Todo cuadra», the explanation, and Volver when nothing is pending', async () => {
    const onBack = vi.fn();
    await screen.mount(() => createElement(PaymentReview117, { items: [], now, onBack }));
    const empty = byTestId(screen.container, 'review-empty')!;
    expect(empty.className).toContain('k23-caja');
    expect(empty.querySelector('.k23-clip')).toBeTruthy();
    expect(empty.querySelector('.k23-rec-art')).toBeTruthy();
    expect(byText(empty, 'Todo cuadra')).toBeTruthy();
    expect(empty.textContent).toContain('No hay pagos por revisar. Si uno sale rechazado, duplicado o con la fecha equivocada, aparece aquí para que lo compruebes en el banco o en caja.');
    await click(byTestId(empty, 'review-agenda')!);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('keeps the v1.18 style scoped with day/night tokens and reduced motion', () => {
    expect(reviewV118Style).toContain('.review118 .k23-caja');
    expect(reviewV118Style).toContain('--k-bg');
    expect(reviewV118Style).toContain('html.night .review118');
    expect(reviewV118Style).toContain('prefers-reduced-motion:reduce');
  });
});
