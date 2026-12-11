import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({ Platform: { OS: 'web' }, StyleSheet: { create: (styles: unknown) => styles } }));
vi.mock('expo-crypto', () => ({}));
vi.mock('./kit', () => ({ displayTitle: {}, scalableSize: (size: number) => size }));
vi.mock('./art', () => ({}));
vi.mock('./ImportScreen', () => ({}));
vi.mock('./InsumoScreen', () => ({}));
vi.mock('./RamoScreen', () => ({}));
vi.mock('./useImage', () => ({}));

import { catalogCardWidth, catalogColumns, catalogPageForOffset, hasPackagePrice, insumoDetail, nextCatalogTab } from './CatalogScreen';

describe('Catálogo B: columnas, pestañas y descripción de insumos', () => {
  it('calcula columnas y ancho exacto para 360 px, 320 px y pantallas anchas', () => {
    expect(catalogColumns(320)).toBe(2);
    expect(catalogColumns(360)).toBe(2);
    expect(catalogColumns(600)).toBe(3);
    expect(catalogColumns(900)).toBe(4);
    expect(catalogColumns(320, 2)).toBe(1);
    expect(catalogColumns(360, 2)).toBe(1);
    expect(catalogColumns(1200, 2)).toBe(3);
    expect(catalogCardWidth(320, 2)).toBe(154);
    expect(catalogCardWidth(280, 2)).toBe(134);
    expect(catalogCardWidth(0, 2)).toBe(0);
  });

  it('resuelve la pestaña según el desplazamiento horizontal y las teclas de flecha', () => {
    expect(catalogPageForOffset(0, 360)).toBe('ramos');
    expect(catalogPageForOffset(179, 360)).toBe('ramos');
    expect(catalogPageForOffset(180, 360)).toBe('insumos');
    expect(catalogPageForOffset(360, 360)).toBe('insumos');
    expect(nextCatalogTab('ramos', 'ArrowRight')).toBe('insumos');
    expect(nextCatalogTab('insumos', 'ArrowLeft')).toBe('ramos');
    expect(nextCatalogTab('insumos', 'Home')).toBe('ramos');
    expect(nextCatalogTab('ramos', 'End')).toBe('insumos');
    expect(nextCatalogTab('ramos', 'Enter')).toBeNull();
  });

  it('resume la presentación del insumo por pieza o paquete', () => {
    const base = {
      id: 'm1', name: 'Orquídea', kind: 'flor', synonyms: [], recipeUnit: 'varita',
      packagePriceCents: 28000, unitsPerPackage: 1, seasonPriceCents: null, applyFactor: true,
      active: true, notes: null, photoKey: null, createdBy: 'f', createdAt: '2026-12-01T00:00:00Z',
    };
    expect(insumoDetail(base)).toBe('por varita');
    expect(insumoDetail({ ...base, recipeUnit: 'tallo', unitsPerPackage: 24 })).toBe('paquete de 24 tallos');
    expect(insumoDetail({ ...base, recipeUnit: 'pieza', unitsPerPackage: 1, applyFactor: false })).toBe('por pieza');
  });

  it('muestra el precio cero y reserva el aviso para un importe inválido', () => {
    expect(hasPackagePrice({ packagePriceCents: 0 })).toBe(true);
    expect(hasPackagePrice({ packagePriceCents: Number.NaN })).toBe(false);
    expect(hasPackagePrice({ packagePriceCents: -1 })).toBe(false);
  });
});
