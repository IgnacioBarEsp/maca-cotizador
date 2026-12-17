import { describe, expect, it } from 'vitest';
import { budgetChoice117, budgetView117, mxn117 } from './budgetPanel117';
import type { BudgetData117 } from './budgetPanel117';
import type { Offer117 } from '../../../shared/src/domain/budget117';

const makeData = (workshop = 'taller', sessionKey = 's1'): BudgetData117 => ({
  sessionKey,
  dateLabel: '',
  save: 'local',
  feed: { today: [], drafts: [], waiting: [], review: [], pending: 0 },
  bouquets: [],
  supplies: new Map(),
  factors: [],
  season: false,
  workshop,
  sales: [],
});

const staleOffer: Offer117 = {
  modelId: 'm1',
  sizeId: null,
  label: 'Ramo',
  normalCents: 100000,
  minimumCents: 80000,
  suggestedCents: 90000,
  shortfallCents: 0,
  lastSaleCents: null,
};

const data = makeData();

describe('budgetPanel117', () => {
  it('formats whole pesos and cents exactly', () => {
    expect(mxn117(120000)).toBe('$1,200');
    expect(mxn117(120050)).toBe('$1,200.50');
  });

  it('parses comma decimal with space grouping', () => {
    expect(budgetView117(data, '1 200,50').amountCents).toBe(120050);
  });

  it('rejects empty, negative, malformed dollars and >2 decimals', () => {
    expect(budgetView117(data, '').amountCents).toBeNull();
    expect(budgetView117(data, '-10').amountCents).toBeNull();
    expect(budgetView117(data, '$$100').amountCents).toBeNull();
    expect(budgetView117(data, '10.999').amountCents).toBeNull();
  });

  it('rejects zero and eight whole digits', () => {
    expect(budgetView117(data, '0').amountCents).toBeNull();
    expect(budgetView117(data, '12345678').amountCents).toBeNull();
  });

  it('rejects unknown session or workshop', () => {
    expect(budgetChoice117(makeData('taller', ''), '1200', staleOffer)).toBeNull();
    expect(budgetChoice117(makeData('', 's1'), '1200', staleOffer)).toBeNull();
    expect(budgetView117(makeData('taller', ''), '1200').amountCents).toBeNull();
  });

  it('rejects a stale offer missing from an empty catalogue', () => {
    expect(budgetChoice117(data, '1200', staleOffer)).toBeNull();
  });
});
