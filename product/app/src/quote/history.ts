import { normalizeName } from '../../../shared/src/domain/catalog';
import { isExpired, QUOTE_STATUSES } from '../../../shared/src/domain/quote';
import type { QuoteRecord } from './repository';

export const HISTORY_FILTERS = ['todas', ...QUOTE_STATUSES, 'vencida'] as const;
export type HistoryFilter = (typeof HISTORY_FILTERS)[number];

export function displayQuoteState(quote: QuoteRecord, now: Date) {
  return isExpired(quote, now) ? 'vencida' : quote.status;
}

export function filterQuotes(
  quotes: QuoteRecord[], query: string, filter: HistoryFilter, now: Date,
  clients: Map<string, string>, bouquets: Map<string, string>,
) {
  const search = normalizeName(query);
  return quotes.filter((quote) => {
    if (filter !== 'todas' && displayQuoteState(quote, now) !== filter) return false;
    return [quote.title, clients.get(quote.clientId ?? ''), bouquets.get(quote.modelId ?? '')]
      .some((value) => normalizeName(value ?? '').includes(search));
  });
}
