import { isExpired, type QuoteStatus } from '../../../shared/src/domain/quote';
import type { QuoteRecord } from './repository';

export const closeQuoteActions = {
  aceptada: { label: 'Ya aceptó', question: '¿Marcar que ya aceptó? Ya no podrás cambiar la respuesta.', confirm: 'Sí, ya aceptó' },
  rechazada: { label: 'No le interesó', question: '¿Marcar que no le interesó? Ya no podrás enviarla otra vez.', confirm: 'Sí, no le interesó' },
  cancelada: { label: 'Cancelar cotización', question: '¿Cancelar esta cotización? Ya no podrás enviarla otra vez.', confirm: 'Sí, cancelar cotización' },
} as const;

export type ClosingStatus = keyof typeof closeQuoteActions;

export function confirmQuoteStatus(requested: ClosingStatus | null, status: QuoteStatus): ClosingStatus | null {
  return status === 'enviada' ? requested : null;
}

export function canShareQuote(quote: Pick<QuoteRecord, 'status' | 'validUntil'>, now: Date): boolean {
  return quote.status === 'borrador' || (quote.status === 'enviada' && !isExpired(quote, now));
}
