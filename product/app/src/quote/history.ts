import { normalizeName } from '../../../shared/src/domain/catalog';
import { isExpired } from '../../../shared/src/domain/quote';
import type { QuoteRecord } from './repository';

export const HISTORY_FILTERS = ['pendientes', 'todas', 'enviada', 'aceptada', 'rechazada', 'vencida', 'cancelada', 'borrador'] as const;
export type HistoryFilter = (typeof HISTORY_FILTERS)[number];

export function displayQuoteState(quote: QuoteRecord, now: Date) {
  return isExpired(quote, now) ? 'vencida' : quote.status;
}

const PENDING_RANK = { enviada: 0, vencida: 1, borrador: 2 } as const;

function timestampMs(iso: string): number {
  const parsed = Date.parse(iso);
  return Number.isNaN(parsed) ? 0 : parsed;
}

/** Drafts, sent quotes without an answer and expired ones: what Cotizar listed under «Pendientes» before P-34. */
export function isPendingQuote(quote: QuoteRecord): boolean {
  return quote.status === 'enviada' || quote.status === 'borrador';
}

/** «Por responder» first, then «Vencida», then «Borrador»; the newest first inside each state. */
export function pendingOrder(quotes: QuoteRecord[], now: Date): QuoteRecord[] {
  const key = (quote: QuoteRecord): [number, number] => {
    const state = displayQuoteState(quote, now);
    const rank = state === 'enviada' ? PENDING_RANK.enviada : state === 'vencida' ? PENDING_RANK.vencida : PENDING_RANK.borrador;
    return [rank, timestampMs(quote.sentAt ?? quote.createdAt)];
  };
  return [...quotes].sort((left, right) => {
    const [leftRank, leftTime] = key(left);
    const [rightRank, rightTime] = key(right);
    return leftRank !== rightRank ? leftRank - rightRank : rightTime !== leftTime ? rightTime - leftTime : left.id.localeCompare(right.id);
  });
}

export function filterQuotes(
  quotes: QuoteRecord[], query: string, filter: HistoryFilter, now: Date,
  clients: Map<string, string>, bouquets: Map<string, string>,
) {
  const search = normalizeName(query);
  if (search === '' && filter === 'pendientes') return pendingOrder(quotes.filter(isPendingQuote), now);
  return quotes.filter((quote) => {
    if (search === '') return filter === 'todas' || displayQuoteState(quote, now) === filter;
    return [quote.title, clients.get(quote.clientId ?? ''), bouquets.get(quote.modelId ?? '')]
      .some((value) => normalizeName(value ?? '').includes(search));
  });
}
