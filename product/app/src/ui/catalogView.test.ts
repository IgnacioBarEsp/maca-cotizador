import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({ Platform: { OS: 'web' }, StyleSheet: { create: (styles: unknown) => styles } }));
vi.mock('expo-crypto', () => ({}));

import type { MaterialRecord } from '../catalog/repository';
import { catalogCardWidth, catalogColumns, hasPackagePrice, impactLine, insumoRow, nextCatalogTab, offeredFirst, ramoPriceLine, shortToast, TOAST_ROOM } from './catalogView';

const plain = (text: string) => text.replace(/\u00a0/g, ' ');
const rose: MaterialRecord = {
  id: 'm1', name: 'Rosa ficticia', kind: 'flor', synonyms: [], recipeUnit: 'tallo', packagePriceCents: 26000, unitsPerPackage: 24,
  seasonPriceCents: null, applyFactor: true, active: true, notes: null, photoKey: null, createdBy: 'f', createdAt: '2026-12-01T00:00:00Z',
};

describe('lo que dice Catálogo (#416, 5.3)', () => {
  it('calcula columnas y ancho exacto para 320 y 360 px, pantallas anchas y texto al 200 %', () => {
    expect([320, 360, 600, 900].map((width) => catalogColumns(width))).toEqual([2, 2, 3, 4]);
    expect([320, 360, 1200].map((width) => catalogColumns(width, 2))).toEqual([1, 1, 3]);
    expect(catalogCardWidth(320, 2)).toBe(154);
    expect(catalogCardWidth(280, 2)).toBe(134);
    expect(catalogCardWidth(0, 2)).toBe(0);
  });

  it('cambia de vista con las flechas, Inicio y Fin', () => {
    expect(nextCatalogTab('ramos', 'ArrowRight')).toBe('insumos');
    expect(nextCatalogTab('insumos', 'ArrowLeft')).toBe('ramos');
    expect(nextCatalogTab('insumos', 'Home')).toBe('ramos');
    expect(nextCatalogTab('ramos', 'End')).toBe('insumos');
    expect(nextCatalogTab('ramos', 'Enter')).toBeNull();
  });

  it('la tarjeta dice un precio, «Desde» el menor, o nada si un tamaño no se puede calcular', () => {
    expect(ramoPriceLine([78000])).toBe('$780.00');
    expect(ramoPriceLine([78000, 78000])).toBe('$780.00');
    expect(plain(ramoPriceLine([78000, 58500, 117000])!)).toBe('Desde $585.00');
    expect(ramoPriceLine([78000, null])).toBeNull();
    expect(ramoPriceLine([])).toBeNull();
  });

  it('el renglón dice cuánto cuesta cada pieza, cómo se compra y lo que falta', () => {
    const row = insumoRow(rose);
    expect(row.value).toBe('$10.83');
    expect(row.meta.map(plain)).toEqual(['Por tallo · Paquete de 24, $260.00']);
    expect(plain(insumoRow({ ...rose, unitsPerPackage: 1, seasonPriceCents: 40000 }).meta.join(' / '))).toBe('Por tallo / En temporada $400.00');
    expect(plain(insumoRow(rose, true).meta[0]!)).toMatch(/^Nuevo · /);
    expect(plain(insumoRow({ ...rose, active: false }).meta[0]!)).toMatch(/^No disponible · /);
    const broken = insumoRow({ ...rose, packagePriceCents: Number.NaN });
    expect(broken.value).toBeUndefined();
    expect(broken.meta).toEqual(['Falta el precio · Por tallo']);
  });

  it('el precio cero es válido; falta solo si el importe está roto', () => {
    expect(hasPackagePrice({ packagePriceCents: 0 })).toBe(true);
    expect(hasPackagePrice({ packagePriceCents: Number.NaN })).toBe(false);
    expect(hasPackagePrice({ packagePriceCents: -1 })).toBe(false);
  });

  it('al buscar, lo que ya no se ofrece sale al final; sin buscar, no sale', () => {
    const items = [{ id: 'a', active: false }, { id: 'b', active: true }];
    expect(offeredFirst(items, false).map(({ id }) => id)).toEqual(['b']);
    expect(offeredFirst(items, true).map(({ id }) => id)).toEqual(['b', 'a']);
  });

  it('avisa cuántos ramos cambian de precio, y un nombre muy largo usa la frase corta', () => {
    expect(impactLine({ priceChanges: 0, seasonalPriceChanges: 0, needsReview: 2 })).toBeNull();
    expect(impactLine({ priceChanges: 1, seasonalPriceChanges: 0, needsReview: 0 })).toBe('Al guardar cambia el precio de 1 ramo.');
    expect(impactLine({ priceChanges: 4, seasonalPriceChanges: 1, needsReview: 0 })).toBe('Al guardar cambia el precio de 5 ramos.');
    expect(shortToast('Se guardó Rosa', 'Se guardó')).toBe('Se guardó Rosa');
    expect(shortToast('x'.repeat(TOAST_ROOM + 1), 'Se guardó')).toBe('Se guardó');
  });
});
