/** Intents declarativos de Cotizaciones (#657 Major 2). */
export type QuoteGestureIntentKind118 = 'share' | 'copyMessage' | 'saveModel';

export type QuoteGestureIntent118 = {
  token: number;
  quoteId: string;
  kind: QuoteGestureIntentKind118;
  scope: string;
};

export type QuoteReviewIntent118 = {
  token: number;
  kind: 'share' | 'copyMessage';
};

export function alcanceCotizacion118(
  author: unknown,
  ctx: { data?: { workshop?: unknown; sessionKey?: unknown } } | null | undefined,
): string {
  return `${String(ctx?.data?.workshop ?? '')}\u0002${String(ctx?.data?.sessionKey ?? '')}\u0002${String(author ?? '')}`;
}
