import { describe, expect, it } from 'vitest';

import { readCatalog } from '../catalog/repository';
import {
  archivedLabel, archivedModels, archiveToast, catalogCardWidth, catalogColumns, catalogPageForOffset, hasPackagePrice, impactLine, insumoDetail, insumoRow,
  nextCatalogTab, ramoPriceLine, ramoPrices, ramoSpoken, restoreToast, searchEmptyLine, surfacePart, TOAST_ROOM,
} from './catalogView';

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

// P-54 (lote 5): las palabras y cifras de Ramos e Insumos. Datos ficticios.
describe('P-54: lo que dicen Ramos e Insumos', () => {
  const rose = {
    id: 'm1', name: 'Rosa ficticia', kind: 'flor', synonyms: [], recipeUnit: 'tallo',
    packagePriceCents: 30000, unitsPerPackage: 3, seasonPriceCents: null, applyFactor: true,
    active: true, notes: null, photoKey: null, createdBy: 'f', createdAt: '2026-12-01T00:00:00Z',
  };

  it('un tamaño dice su precio; varios, «Desde» el menor; si uno no se costea, no se inventa', () => {
    expect(ramoPriceLine([52000])).toBe('$520.00');
    expect(ramoPriceLine([104000, 52000, 156000])).toBe('Desde $520.00');
    // Varios tamaños con el mismo precio no dicen «Desde».
    expect(ramoPriceLine([52000, 52000])).toBe('$520.00');
    expect(ramoPriceLine([52000, null])).toBeNull();
    expect(ramoPriceLine([])).toBeNull();
    expect(ramoSpoken('Ramo ficticio', null)).toBe('Ramo ficticio, Revisa la receta');
  });

  it('el precio sale de la receta al 100 % para la receta y cada tamaño', () => {
    const { factors } = readCatalog([]);
    const model = {
      id: 'r1', name: 'Ramo ficticio', recipe: [{ materialId: 'm1', measure: 'unidad' as const, qty: '3', alternatives: [] }],
      variants: [{ id: 'grande', label: 'Grande', multiplier: '2' }], active: true, description: null, photoKey: null, createdBy: 'f', createdAt: 'x',
    };
    const prices = ramoPrices(model, [rose], factors);
    expect(prices).toHaveLength(2);
    expect(prices.every((price) => typeof price === 'number' && price > 0)).toBe(true);
    expect(prices[1]).toBeGreaterThan(prices[0]!);
    expect(ramoPriceLine(prices)).toMatch(/^Desde \$/);
    // Sin el insumo de la receta no hay precio.
    expect(ramoPrices(model, [], factors)).toEqual([null, null]);
  });

  it('fila de dos renglones: precio por pieza a la derecha, «c/tallo», paquete y temporada debajo, sin caja', () => {
    expect(insumoRow(rose)).toEqual({
      title: 'Rosa ficticia', value: '$100.00', valueMeta: 'c/tallo', status: undefined,
      meta: ['Paquete de 3 · $300.00'], spoken: 'Rosa ficticia, $100.00 cada tallo, Paquete de 3 · $300.00',
    });
    const season = insumoRow({ ...rose, unitsPerPackage: 1, seasonPriceCents: 1600 });
    expect(season.meta).toEqual(['En temporada $16.00']);
    expect(insumoRow({ ...rose, active: false }).status).toBe('No disponible');
    expect(insumoRow(rose, true).status).toBe('Nuevo');
    // Sin precio no hay cifra inventada: el estado lo dice.
    const unpriced = insumoRow({ ...rose, packagePriceCents: Number.NaN });
    expect(unpriced).toMatchObject({ status: 'Falta precio', value: undefined, valueMeta: undefined, meta: [] });
  });

  it('archivados por nombre, su fila y los avisos que caben en dos renglones', () => {
    const models = [{ name: 'Brisa', active: false }, { name: 'Alba', active: false }, { name: 'Cielo', active: true }] as never[];
    expect(archivedModels(models).map((model: { name: string }) => model.name)).toEqual(['Alba', 'Brisa']);
    expect(archivedLabel(1)).toBe('Archivados (1)');
    expect(archiveToast('Ramo Luna ficticio')).toBe('Ramo Luna ficticio archivado');
    expect(archiveToast('x'.repeat(40))).toBe('Ramo archivado');
    expect(restoreToast('Ramo Luna ficticio')).toBe('Ramo Luna ficticio restaurado');
    expect(TOAST_ROOM).toBe(44);
  });

  it('avisa cuántos ramos cambian al editar un precio, y nada si ninguno (R3 2.9)', () => {
    expect(impactLine({ priceChanges: 1, seasonalPriceChanges: 0, needsReview: 0 })).toBe('Cambiar el precio ajusta 1 ramo del catálogo.');
    expect(impactLine({ priceChanges: 2, seasonalPriceChanges: 1, needsReview: 4 })).toBe('Cambiar el precio ajusta 3 ramos del catálogo.');
    expect(impactLine({ priceChanges: 0, seasonalPriceChanges: 0, needsReview: 2 })).toBeNull();
  });

  it('búsqueda vacía y la superficie partida entre filas', () => {
    expect(searchEmptyLine('ramos', ' Girasol ')).toBe('Ningún ramo del catálogo coincide con «Girasol».');
    expect(searchEmptyLine('insumos', 'Girasol')).toBe('Ningún insumo del catálogo coincide con «Girasol».');
    expect([0, 1, 2].map((index) => surfacePart(index, 3))).toEqual(['top', 'middle', 'bottom']);
    expect(surfacePart(0, 1)).toBe('whole');
  });
});
