import { describe, expect, it, vi } from 'vitest';
import { scratchBalance, setPick } from './SpecialScreen';

vi.mock('react-native', () => ({
  Platform: { OS: 'web' }, StyleSheet: { create: (styles: object) => styles }, Text: () => null, View: () => null,
}));
vi.mock('expo-crypto', () => ({}));
vi.mock('./kit', () => ({}));
vi.mock('../quote/repository', () => ({ scratchFullCents: () => null }));

describe('Ramo especial: lo elegido y el saldo (#49)', () => {
  it('una flor sube al final la primera vez, conserva su lugar después y con 0 sale', () => {
    let picks = setPick([], 'rosa', '1');
    picks = setPick(picks, 'eucalipto', '2');
    picks = setPick(picks, 'rosa', '12');
    expect(picks).toEqual([{ materialId: 'rosa', qty: '12' }, { materialId: 'eucalipto', qty: '2' }]);
    // Borrar el número para escribir otro no la saca de la lista.
    expect(setPick(picks, 'rosa', '')).toEqual([{ materialId: 'rosa', qty: '' }, { materialId: 'eucalipto', qty: '2' }]);
    expect(setPick(picks, 'rosa', '0')).toEqual([{ materialId: 'eucalipto', qty: '2' }]);
    expect(setPick(picks, 'papel', '0')).toEqual(picks);
  });

  it('con el monto de Por presupuesto el pie dice cuánto queda o cuánto se pasa', () => {
    expect(scratchBalance(90000, 77480)).toBe('Quedan $125.20');
    expect(scratchBalance(30000, 39320)).toBe('Te pasas $93.20');
    expect(scratchBalance(30000, 30000)).toBe('Justo en $300.00');
    expect(scratchBalance(30000, null)).toBe('Quedan $300.00');
  });
});
