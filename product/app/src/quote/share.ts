import { formatMoney, formatShopDate } from '../catalog/format';
import { suggestedAdvance } from '../order/payments';
import type { ActiveQuotePromo } from '../../../shared/src/domain/quote';
import { shareablePayload } from '../../../shared/src/domain/reference-photos';

export interface SharedQuote {
  shopName: string;
  title: string;
  description: string;
  finalPrice: string;
  validity: string;
  deposit: string;
  promo?: { label: string; regularPrice: string };
}

/** Select only the fields approved for the customer card and message. */
export function buildSharedQuote(
  quote: { title: string; finalPriceCents: number; validUntil: string },
  details: { description?: string | null; depositPercent: number; promo?: ActiveQuotePromo | null; now?: Date },
): SharedQuote {
  // The reference photos and their notes never reach the card, the PDF or the link (#92): only the approved fields pass.
  const shared = shareablePayload({ entity: 'quote', title: quote.title, finalPriceCents: quote.finalPriceCents, validUntil: quote.validUntil });
  if (shared.entity !== 'quote') throw new Error('Cotización esperada.');
  return {
    shopName: "MACA D'tallitos florales",
    title: shared.title,
    description: details.description?.trim() ?? '',
    finalPrice: formatMoney(shared.finalPriceCents),
    validity: formatShopDate(shared.validUntil, details.now ?? new Date()),
    deposit: details.depositPercent > 0 ? formatMoney(suggestedAdvance(shared.finalPriceCents, details.depositPercent)) : '',
    ...(details.promo ? { promo: { label: details.promo.label, regularPrice: formatMoney(details.promo.regularPriceCents) } } : {}),
  };
}

/**
 * Photo of the card the client receives: the bouquet's catalog photo while the quote is a draft, and the photo frozen
 * when it was sent afterwards. It never takes the client's reference images (`imageKeys`, D-022), so it has no
 * parameter for them.
 */
export function cardPhotoKey(quote: { status: string; sharePhotoKey: string | null }, catalogPhotoKey: string | null | undefined): string | null {
  return quote.status === 'borrador' ? (catalogPhotoKey ?? null) : quote.sharePhotoKey;
}

export function buildQuoteText(quote: SharedQuote): string {
  return [
    `¡Hola! Te compartimos tu cotización de *${quote.shopName}*.`,
    `*${quote.title}*`,
    quote.description,
    quote.promo ? `${quote.promo.label} (antes ${quote.promo.regularPrice})` : '',
    `Total: *${quote.finalPrice}*`,
    `Válida hasta el ${quote.validity}.`,
    quote.deposit ? `Anticipo para reservar: ${quote.deposit}.` : '',
  ].filter(Boolean).join('\n');
}
