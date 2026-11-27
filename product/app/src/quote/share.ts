import { formatMoney } from '../catalog/format';

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export interface SharedQuote {
  shopName: string;
  title: string;
  description: string;
  finalPrice: string;
  validity: string;
  deposit: string;
}

/** Select only the fields approved for the customer card and message. */
export function buildSharedQuote(
  quote: { title: string; finalPriceCents: number; validUntil: string },
  details: { description?: string | null; depositPercent: number },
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
  };
}

export function buildQuoteText(quote: SharedQuote): string {
  return [
    `¡Hola! Te compartimos tu cotización de *${quote.shopName}*.`,
    `*${quote.title}*`,
    quote.description,
    `Total: *${quote.finalPrice}*`,
    `Válida hasta el ${quote.validity}.`,
    `Anticipo para reservar: ${quote.deposit}.`,
  ].filter(Boolean).join('\n');
}
