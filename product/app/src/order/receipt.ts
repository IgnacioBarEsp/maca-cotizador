import { orderLabel } from '../../../shared/src/domain/order';
import { referenceImages } from '../../../shared/src/protocol/retention';
import { formatMoney, formatShopClockTime, formatShopDate } from '../catalog/format';
import type { QuoteRecord } from '../quote/repository';
import { paymentSummary, type Payment } from './payments';
import type { OrderRecord } from './repository';

const BRAND = "MACA D'tallitos florales";

/** What was agreed with the client when the order was cancelled; the detail, the sheet and the receipt say it alike. */
export const CANCEL_OUTCOME_NAMES = { credito: 'Crédito', reembolso: 'Reembolso', ninguno: 'Ninguno' } as const;

/** «Cancelado · Acuerdo: Reembolso»: the agreement, never that the money was already returned (lote 1, Astra B4). */
export function cancelAgreement(order: Pick<OrderRecord, 'fields'>): string {
  const outcome = CANCEL_OUTCOME_NAMES[order.fields.cancelOutcome as keyof typeof CANCEL_OUTCOME_NAMES];
  return outcome ? 'Cancelado · Acuerdo: ' + outcome : 'Cancelado';
}

export function receiptPhotoKey(order: OrderRecord, quote?: Pick<QuoteRecord, 'id' | 'shareImage' | 'sharePhotoKey'>): string | null {
  if (!quote?.shareImage || quote.id !== order.quoteId) return null;
  const key = quote.sharePhotoKey;
  return key && /^[a-f0-9]{32}$/.test(key) && !referenceImages(order.fields).includes(key) ? key : null;
}

/**
 * P-15 A′: with a delivery that has a cost, the receipt reads as a sum, «Ramo», «Envío» and then «Total».
 * Without that cost (pickup, free delivery) or when the stored figures do not add up, it stays as before.
 */
function shippingBreakdown(order: OrderRecord): { items: string; shipping: string } | null {
  const { itemsCents, shippingCents, totalCents } = order;
  if (order.modality !== 'envio' || !Number.isSafeInteger(shippingCents) || shippingCents <= 0) return null;
  if (!Number.isSafeInteger(itemsCents) || itemsCents < 0 || !Number.isSafeInteger(totalCents) || itemsCents + shippingCents !== totalCents) return null;
  return { items: formatMoney(itemsCents), shipping: formatMoney(shippingCents) };
}

export function projectReceipt(order: OrderRecord, payments: Payment[], shift?: string, chosenPhotoKey?: string | null, now: Date = new Date()) {
  const { balance, paid } = paymentSummary(order.totalCents, payments);
  const date = formatShopDate(order.deliveryDate, now);
  const breakdown = shippingBreakdown(order);
  return {
    brand: BRAND,
    folio: order.folio,
    title: order.description,
    state: orderLabel(order.state, order.modality),
    delivery: [order.modality === 'envio' ? 'Envío' : 'Recogen en tienda', date, shift, order.deliveryTime && formatShopClockTime(order.deliveryTime)].filter(Boolean).join(' · '),
    items: breakdown?.items ?? null,
    shipping: breakdown?.shipping ?? null,
    total: formatMoney(order.totalCents),
    paid: 'Pagado · ' + formatMoney(paid),
    // A cancelled order owes nothing: its last line is the agreement, in the card, the PNG and the text alike.
    balance: order.state === 'cancelado' ? cancelAgreement(order) : balance === 0n ? 'Pagado ✓' : (balance < 0n ? 'Pagado de más · ' : 'Saldo · ') + formatMoney(balance < 0n ? -balance : balance),
    photoKey: chosenPhotoKey && !referenceImages(order.fields).includes(chosenPhotoKey) ? chosenPhotoKey : null,
  };
}

export type PublicReceipt = ReturnType<typeof projectReceipt>;

/** The two lines above the total, in the card, the PNG and the text alike; none without a delivery cost. */
export function receiptBreakdownLines(receipt: PublicReceipt): string[] {
  return receipt.items !== null && receipt.shipping !== null ? ['Ramo · ' + receipt.items, 'Envío · ' + receipt.shipping] : [];
}

export function receiptText(receipt: PublicReceipt) {
  return [
    receipt.brand, 'Comprobante del pedido ' + receipt.folio, receipt.title, receipt.state,
    receipt.delivery, ...receiptBreakdownLines(receipt), 'Total · ' + receipt.total, receipt.paid, receipt.balance,
  ].join('\n');
}
