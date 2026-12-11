import { describe, expect, it, vi } from 'vitest';
import { listOrder, scratchBalance, setPick } from './SpecialScreen';

vi.mock('react-native', () => ({
  Platform: { OS: 'web' }, StyleSheet: { create: (styles: object) => styles }, Text: () => null, View: () => null,
}));
vi.mock('expo-crypto', () => ({}));
vi.mock('./kit', () => ({}));
vi.mock('./textScale', () => ({ cappedSize: (size: number) => size, ONE_LINE_MAX_SCALE: 1.2 }));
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

  // Revisión de Orquestador en Edge: al tocar «+» la flor subía y otra quedaba bajo el dedo.
  it('lo elegido sube solo con el orden de entrada o de la búsqueda: lo que se elige mientras tanto no se mueve', () => {
    const materials = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
    expect(listOrder(materials, []).map(({ id }) => id)).toEqual(['a', 'b', 'c', 'd']);
    // Se eligió «c» al entrar o antes de buscar: sube. «d», elegida después, se queda en su lugar.
    expect(listOrder(materials, ['c']).map(({ id }) => id)).toEqual(['c', 'a', 'b', 'd']);
    expect(listOrder(materials, ['d', 'b']).map(({ id }) => id)).toEqual(['d', 'b', 'a', 'c']);
  });
});
