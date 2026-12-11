import { describe, expect, it, vi } from 'vitest';
import type { BudgetOption } from '../../../shared/src/domain/budget';
import { budgetOptionDetail, budgetOptionFigure, budgetOptionName } from './BudgetScreen';

vi.mock('react-native', () => ({
  Platform: { OS: 'web' },
  StyleSheet: { create: (styles: object) => styles },
  Text: () => null,
  TextInput: () => null,
  View: () => null,
}));
vi.mock('expo-crypto', () => ({}));
vi.mock('./art', () => ({ bouquetFor: () => ({ kind: 'blush', seed: 1 }), Icon: () => null }));
vi.mock('./useImage', () => ({ useImageSource: () => ({ uri: null, pending: false }) }));
vi.mock('./kit', () => ({}));
vi.mock('../quote/repository', () => ({ budgetChoices: () => ({ fits: [], closest: [] }) }));

const sol: BudgetOption = {
  modelId: 'sol', variantId: null, variantLabel: null, fullCents: 104000, floorCents: 72000, chargeCents: 90000,
  costCents: 40000, gainCents: 50000, overCents: 0, lastChargedCents: null,
};

describe('renglón de «Por presupuesto» (#48)', () => {
  it('la cifra grande es lo que se cobra y abajo va el 100 % como «normal»', () => {
    expect(budgetOptionFigure(sol, true)).toBe(90000);
    expect(budgetOptionDetail(sol, true)).toBe('normal $1,040.00 · ganas $500.00');
    expect(budgetOptionDetail({ ...sol, lastChargedCents: 95000 }, true)).toBe('normal $1,040.00 · ganas $500.00 · último $950.00');
  });

  it('si se cobra el 100 % el renglón queda igual que antes', () => {
    const luna = { ...sol, fullCents: 78000, chargeCents: 78000, gainCents: 48000, lastChargedCents: 75000 };
    expect(budgetOptionFigure(luna, true)).toBe(78000);
    expect(budgetOptionDetail(luna, true)).toBe('ganas $480.00 · último $750.00');
  });

  it('un ramo que no entra muestra su 100 % y «desde» su precio más bajo', () => {
    expect(budgetOptionFigure(sol, false)).toBe(104000);
    expect(budgetOptionDetail(sol, false)).toBe('desde $720.00');
    expect(budgetOptionName('Ramo Luna', { variantLabel: 'Grande' })).toBe('Ramo Luna · Grande');
  });
});
