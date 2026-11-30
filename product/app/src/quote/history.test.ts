import { describe, expect, it } from 'vitest';
import { filterQuotes } from './history';
import type { QuoteRecord } from './repository';

describe('quote history filtering', () => {
  it('matches a client or bouquet without accents and derives expiry without changing the quote', () => {
    const quote = { id: 'ficticia', clientId: 'client', modelId: 'bouquet', title: 'Título ficticio', status: 'enviada', validUntil: '2026-11-28' } as QuoteRecord;
    const clients = new Map([['client', 'Lía Ficticia']]);
    const bouquets = new Map([['bouquet', 'Ramo Ópalo']]);
    const now = new Date('2026-11-29T06:00:00Z');
    expect(filterQuotes([quote], 'LIA', 'vencida', now, clients, bouquets)).toEqual([quote]);
    expect(filterQuotes([quote], 'opalo', 'todas', now, clients, bouquets)).toEqual([quote]);
    expect(filterQuotes([quote], 'lia', 'enviada', now, clients, bouquets)).toEqual([]);
    expect(quote.status).toBe('enviada');
  });
});
