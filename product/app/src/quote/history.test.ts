import { describe, expect, it } from 'vitest';
import { filterQuotes, HISTORY_FILTERS } from './history';
import type { QuoteRecord } from './repository';

describe('quote history filtering', () => {
  it('matches a client or bouquet globally without accents and keeps state filtering when query is empty', () => {
    const quote = { id: 'ficticia', clientId: 'client', modelId: 'bouquet', title: 'Título ficticio', status: 'enviada', validUntil: '2026-11-28' } as QuoteRecord;
    const clients = new Map([['client', 'Lía Ficticia']]);
    const bouquets = new Map([['bouquet', 'Ramo Ópalo']]);
    const now = new Date('2026-11-29T06:00:00Z');
    expect(filterQuotes([quote], '', 'vencida', now, clients, bouquets)).toEqual([quote]);
    expect(filterQuotes([quote], '', 'enviada', now, clients, bouquets)).toEqual([]);
    expect(filterQuotes([quote], 'LIA', 'vencida', now, clients, bouquets)).toEqual([quote]);
    expect(filterQuotes([quote], 'opalo', 'todas', now, clients, bouquets)).toEqual([quote]);
    // Search runs across all states regardless of selected filter.
    expect(filterQuotes([quote], 'lia', 'enviada', now, clients, bouquets)).toEqual([quote]);
    expect(quote.status).toBe('enviada');
  });

  it('filters 500 matching quotes across states in memory under 50 ms', () => {
    const now = new Date('2026-11-29T06:00:00Z');
    const clients = new Map(Array.from({ length: 500 }, (_, i) => [`c${i}`, `Clienta Ficticia ${i}`]));
    const bouquets = new Map([['b0', 'Ramo Ópalo']]);
    const quotes = Array.from({ length: 500 }, (_, i) => ({
      id: `q${i}`, clientId: `c${i}`, modelId: 'b0',
      title: `Ramo Ópalo ${i}`,
      status: i % 2 === 0 ? 'enviada' : 'aceptada', validUntil: '2099-12-31',
    }) as QuoteRecord);
    filterQuotes(quotes, 'opalo', 'enviada', now, clients, bouquets);
    const start = performance.now();
    const matches = filterQuotes(quotes, 'opalo', 'enviada', now, clients, bouquets);
    const elapsedMs = performance.now() - start;
    expect(matches).toHaveLength(500);
    expect(elapsedMs).toBeLessThan(50);
  });
});

describe('«Pendientes» en la lista de cotizaciones (P-34, #356)', () => {
  const q = (id: string, status: QuoteRecord['status'], createdAt: string, validUntil: string | null) =>
    ({ id, title: `Ramo ${id}`, status, createdAt, sentAt: status === 'enviada' ? createdAt : null, validUntil, clientId: null, modelId: null } as unknown as QuoteRecord);
  it('reúne borradores, por responder y vencidas en ese orden y deja fuera las respondidas', () => {
    const now = new Date('2026-12-14T12:00:00Z');
    const quotes = [
      q('borrador', 'borrador', '2026-12-13T10:00:00Z', null),
      q('vencida', 'enviada', '2026-12-01T10:00:00Z', '2026-12-04'),
      q('aceptada', 'aceptada', '2026-12-10T10:00:00Z', '2099-12-31'),
      q('espera', 'enviada', '2026-12-12T10:00:00Z', '2099-12-31'),
    ];
    expect(filterQuotes(quotes, '', 'pendientes', now, new Map(), new Map()).map((quote) => quote.id)).toEqual(['espera', 'vencida', 'borrador']);
    expect(HISTORY_FILTERS[0]).toBe('pendientes');
  });
});
