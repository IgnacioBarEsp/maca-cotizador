import { describe, expect, it, vi } from 'vitest';
import { listOrder, pickedIds, scratchBalance, setPick } from './SpecialScreen';

vi.mock('react-native', () => ({
  Platform: { OS: 'web' }, StyleSheet: { create: (styles: object) => styles }, Text: () => null, View: () => null,
}));
vi.mock('expo-crypto', () => ({}));
vi.mock('./kit', () => ({}));
vi.mock('./system/ActionFooter', () => ({}));
vi.mock('./system/ListRow', () => ({}));
vi.mock('./system/Notice', () => ({}));
vi.mock('./system/SearchField', () => ({}));
vi.mock('./system/Stepper', () => ({}));
vi.mock('./system/SystemProvider', () => ({}));
vi.mock('./system/TopBar', () => ({}));
vi.mock('./textScale', () => ({ cappedSize: (size: number) => size, ONE_LINE_MAX_SCALE: 1.2 }));
vi.mock('../quote/repository', async (importOriginal) => ({ ...(await importOriginal<object>()), scratchFullCents: () => null }));

describe('Ramo especial: lo elegido y el saldo (#49)', () => {
  it('una flor sube al final la primera vez y conserva su lugar después, también en 0', () => {
    let picks = setPick([], 'rosa', '1');
    picks = setPick(picks, 'eucalipto', '2');
    picks = setPick(picks, 'rosa', '12');
    expect(picks).toEqual([{ materialId: 'rosa', qty: '12' }, { materialId: 'eucalipto', qty: '2' }]);
    // Borrar el número para escribir otro no la saca de la lista.
    expect(setPick(picks, 'rosa', '')).toEqual([{ materialId: 'rosa', qty: '' }, { materialId: 'eucalipto', qty: '2' }]);
    // En 0 se queda escrita (no cuenta en la receta) y con + vuelve a su lugar, no al final (revisión nube #49, M1).
    const zero = setPick(picks, 'rosa', '0');
    expect(zero).toEqual([{ materialId: 'rosa', qty: '0' }, { materialId: 'eucalipto', qty: '2' }]);
    expect(setPick(zero, 'rosa', '1')).toEqual([{ materialId: 'rosa', qty: '1' }, { materialId: 'eucalipto', qty: '2' }]);
    expect(pickedIds(zero)).toEqual(['eucalipto']);
  });

  // Revisión nube #49, M1: el cuadro está controlado y con selectTextOnFocus la primera tecla reemplaza el 0.
  it('teclear «0.5» o «.5» en el cuadro deja lo que se escribió, no 5', () => {
    const typed = (keys: string[]) => {
      let picks: { materialId: string; qty: string }[] = [];
      const shown = () => picks.find((pick) => pick.materialId === 'liston')?.qty ?? '0';
      for (const [index, key] of keys.entries()) picks = setPick(picks, 'liston', index === 0 ? key : shown() + key);
      return { shown: shown(), picks };
    };
    expect(typed(['0', '.', '5']).shown).toBe('0.5');
    expect(typed(['.', '5']).shown).toBe('.5');
    expect(typed(['.', '5']).picks).toEqual([{ materialId: 'liston', qty: '.5' }]);
    // Escribir un 0 en una flor nueva no la agrega a lo elegido.
    expect(pickedIds(typed(['0']).picks)).toEqual([]);
  });

  // Re-revisión nube #49, m-N1: con la misma flor dos veces en la lista, + le ponía la cantidad nueva a las dos.
  it('una flor que llega dos veces queda una sola vez con la cantidad nueva, en su primer lugar', () => {
    const twice = [{ materialId: 'rosa', qty: '2' }, { materialId: 'eucalipto', qty: '1' }, { materialId: 'rosa', qty: '3' }];
    expect(setPick(twice, 'rosa', '6')).toEqual([{ materialId: 'rosa', qty: '6' }, { materialId: 'eucalipto', qty: '1' }]);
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
