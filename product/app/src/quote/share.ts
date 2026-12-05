import { formatMoney } from '../catalog/format';
import type { ActiveQuotePromo } from '../../../shared/src/domain/quote';

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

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
  details: { description?: string | null; depositPercent: number; promo?: ActiveQuotePromo | null },
): SharedQuote {
  const [year, month, day] = quote.validUntil.split('-').map(Number);
  const monthName = month === undefined ? undefined : MONTHS[month - 1];
  return {
    shopName: "MACA D'tallitos florales",
    title: quote.title,
    description: details.description?.trim() ?? '',
    finalPrice: formatMoney(quote.finalPriceCents),
    validity: monthName ? `${day} de ${monthName} de ${year}` : quote.validUntil,
    deposit: `${details.depositPercent} %`,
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
    `Anticipo para reservar: ${quote.deposit}.`,
  ].filter(Boolean).join('\n');
}
