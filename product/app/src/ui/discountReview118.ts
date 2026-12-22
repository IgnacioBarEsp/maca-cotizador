import { mxn117 } from './budgetPanel117';
import type { DiscountState117 } from '../quote/discountV2_117';

/** R1: renglón único de «Revisar precio» con importes reales del DTO de dominio. */
export function discountReviewMessage118(discount: DiscountState117 | null | undefined): string | null {
  if (!discount || discount.reviewPrice !== true) return null;
  const amount = discount.amountCents;
  const base = discount.baseCents;
  if (amount === null || base === null) return 'El descuento no cabe en el precio actual.';
  const amountText = mxn117(amount);
  const baseText = mxn117(base);
  if (amount > base) return `El descuento de ${amountText} es mayor que el precio de ${baseText}.`;
  if (amount === base) return `El descuento de ${amountText} iguala el precio de ${baseText}.`;
  return `El descuento de ${amountText} no cabe en el precio de ${baseText}.`;
}
