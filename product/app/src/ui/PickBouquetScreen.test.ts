// Paso 2 de la cotización (#416): la misma cuadrícula con todos los ramos o los que entran. Datos ficticios.
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', async () => (await import('./system/testDoubles')).reactNativeDouble);
vi.mock('lucide-react-native', async () => {
  const d = await import('./system/testDoubles');
  return d.lucideDouble([...d.LUCIDE_NAMES, 'Flower2', 'Wallet']);
});
vi.mock('./CatalogScreen', () => ({ catalogColumns: () => 2 }));
vi.mock('./kit', () => ({}));
vi.mock('./useImage', () => ({}));
vi.mock('./system/PhotoCard', () => ({ PhotoCard: () => null }));
vi.mock('./system/AmountField', () => ({ AmountField: () => null }));
vi.mock('./system/Button', () => ({ SystemButton: () => null }));
vi.mock('./system/Chips', () => ({ ActionChip: () => null, Chip: () => null }));
vi.mock('./system/Notice', () => ({ Notice: () => null }));
vi.mock('./system/SearchField', () => ({ SystemSearch: () => null }));
vi.mock('./system/SystemProvider', () => ({ useSystem: () => ({}) }));
vi.mock('./system/TopBar', () => ({ TopBar: () => null }));

import { bouquetChoices, readBudget } from './PickBouquetScreen';

const factors = [{ id: 'f100', label: '100 %', multiplier: '2', isBase: true }, { id: 'f75', label: '75 %', multiplier: '1.5', isBase: false }];
const rosa = { id: 'rosa', name: 'Rosa', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 1000, unitsPerPackage: 1, applyFactor: true, seasonPriceCents: null, active: true };
const model = (id: string, name: string, qty: string, active = true) => ({
  id, name, active, variants: [], photoKey: null, recipe: [{ type: 'material', materialId: 'rosa', qty, measure: 'unidad', note: null }],
});
const api = {
  catalog: { materials: [rosa], factors, pricing: { mode: 'independent' },
    models: [model('chico', 'Ramo Alba', '10'), model('grande', 'Ramo Ópalo', '40'), model('baja', 'Ramo Viejo', '5', false)] },
  quoteData: { quotes: [], clients: [] },
} as never;
const shown = (query: string, budget: number | null) => bouquetChoices(api, query, budget).cards.map((card) => [card.title, card.price]);

describe('elegir el ramo', () => {
  it('sin presupuesto salen los ramos activos con su precio, y se buscan sin acentos', () => {
    expect(shown('', null)).toEqual([['Ramo Alba', '$200.00'], ['Ramo Ópalo', '$800.00']]);
    expect(shown('opalo', null)).toEqual([['Ramo Ópalo', '$800.00']]);
    expect(shown('tulipán', null)).toEqual([]);
  });

  it('con presupuesto, la misma cuadrícula solo con los que entran', () => {
    expect(shown('', 25000)).toEqual([['Ramo Alba', '$200.00']]);
    expect(bouquetChoices(api, '', 25000).closest).toBe(false);
  });

  it('si ninguno entra, los más cercanos a precio completo y desde cuánto se pueden dar', () => {
    const { closest, cards } = bouquetChoices(api, '', 5000);
    expect(closest).toBe(true);
    expect(cards[0]).toMatchObject({ title: 'Ramo Alba', price: '$200.00' });
    expect(cards[0]!.note).toMatch(/^Desde /);
  });

  it('un presupuesto que no se entiende no deja elegir un ramo al precio normal', () => {
    expect(readBudget('1.250')).toEqual({ cents: null, unreadable: true });
    expect(readBudget('1,250.50')).toEqual({ cents: 125050, unreadable: false });
    expect(readBudget('')).toEqual({ cents: null, unreadable: false });
    expect(readBudget(null)).toEqual({ cents: null, unreadable: false });
    expect(bouquetChoices(api, '', null, true).cards).toEqual([]);
  });
});
