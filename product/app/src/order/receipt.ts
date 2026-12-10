import { orderLabel } from '../../../shared/src/domain/order';
import { formatMoney, formatShopDate } from '../catalog/format';
import { paymentSummary, type Payment } from './payments';
import type { OrderRecord } from './repository';

const BRAND = "MACA D'tallitos florales";

export function receiptPhotoKey(order: OrderRecord, consent: boolean): string | null {
  if (!consent) return null;
  const keys = JSON.parse(String(order.fields.imageKeys ?? '[]')) as string[];
  return keys.find((key) => /^[a-f0-9]{32}$/.test(key)) ?? null;
}

export function projectReceipt(order: OrderRecord, payments: Payment[], shift?: string, chosenPhotoKey?: string | null, now: Date = new Date()) {
  const { balance, paid } = paymentSummary(order.totalCents, payments);
  const date = formatShopDate(order.deliveryDate, now);
  return {
    brand: BRAND,
    folio: order.folio,
    title: order.description,
    state: orderLabel(order.state, order.modality),
    delivery: [order.modality === 'envio' ? 'Envío' : 'Recogen en tienda', date, shift, order.deliveryTime].filter(Boolean).join(' · '),
    total: formatMoney(order.totalCents),
    paid: 'Pagado · ' + formatMoney(paid),
    balance: balance === 0n ? 'Liquidado ✓' : (balance < 0n ? 'Pagado de más · ' : 'Saldo · ') + formatMoney(balance < 0n ? -balance : balance),
    photoKey: chosenPhotoKey || null,
  };
}

export type PublicReceipt = ReturnType<typeof projectReceipt>;

export function receiptText(receipt: PublicReceipt) {
  return [
    receipt.brand, 'Comprobante del pedido ' + receipt.folio, receipt.title, receipt.state,
    receipt.delivery, 'Total · ' + receipt.total, receipt.paid, receipt.balance,
  ].join('\n');
}
