import { describe, expect, it } from 'vitest';
import { duplicateNames, modelTotals, modelsUsingMaterial, MissingMaterialError, normalizeName, recipeLines, searchMaterials, trimDecimal, type Material, type Model } from '../src/domain/catalog';
import type { Factor } from '../src/domain/pricing';

const factors: Factor[] = [
  { id: 'f100', label: '100 %', multiplier: '2.6', isBase: true },
  { id: 'f80', label: '80 %', multiplier: '1.8', isBase: false },
  { id: 'f75', label: '75 %', multiplier: '1.75', isBase: false },
];

// Fictitious catalog: names and prices are invented.
const rosa: Material = { id: 'm-rosa', name: 'Rosa ficticia', kind: 'flor', synonyms: ['rosa roja'], recipeUnit: 'tallo', packagePriceCents: 25000, unitsPerPackage: 10, applyFactor: true, active: true };
const eucalipto: Material = { id: 'm-euc', name: 'Follaje ficticio', kind: 'follaje', synonyms: ['Eucalípto baby'], recipeUnit: 'paquete', packagePriceCents: 8000, unitsPerPackage: 1, seasonPriceCents: 12000, applyFactor: true, active: true };
const regalo: Material = { id: 'm-regalo', name: 'Peluche ficticio', kind: 'adicional', synonyms: [], recipeUnit: 'pieza', packagePriceCents: 5000, unitsPerPackage: 1, applyFactor: false, active: true };
const materials = new Map([rosa, eucalipto, regalo].map((material) => [material.id, material]));

const ramo: Model = {
  id: 'mod-ramo',
  name: 'Ramo ficticio',
  recipe: [
    { materialId: 'm-rosa', measure: 'unidad', qty: '3', alternatives: [], note: 'tonos rojos' },
    { materialId: 'm-euc', measure: 'paquete', qty: '0.5', alternatives: ['m-rosa'] },
  ],
  variants: [{ id: 'jumbo', label: 'Jumbo', multiplier: '2' }],
  active: true,
};

describe('catálogo', () => {
  it('CA-CAT-01: busca por nombre o sinónimo sin distinguir mayúsculas ni acentos', () => {
    expect(searchMaterials([rosa, eucalipto, regalo], 'EUCALIPTO').map((material) => material.id)).toEqual(['m-euc']);
    expect(searchMaterials([rosa, eucalipto, regalo], 'rosa').map((material) => material.id)).toEqual(['m-rosa']);
    expect(searchMaterials([rosa, eucalipto], '  ')).toHaveLength(2);
    expect(normalizeName('  Eucalípto   Baby ')).toBe('eucalipto baby');
  });

  it('CA-CAT-01: advierte un nombre repetido entre los activos, sin contar el mismo registro', () => {
    const records = [{ id: 'a', name: 'Rosa Ficticia', active: true }, { id: 'b', name: 'rosa ficticia', active: false }];
    expect(duplicateNames(records, { name: 'ROSA FICTICIA' }).map((record) => record.id)).toEqual(['a']);
    expect(duplicateNames(records, { id: 'a', name: 'Rosa ficticia' })).toEqual([]);
  });

  it('CA-CAT-03: una variante ×2 duplica todas las cantidades', () => {
    expect(recipeLines(ramo, materials).map((line) => line.qty)).toEqual(['3', '0.5']);
    expect(recipeLines(ramo, materials, 'jumbo').map((line) => line.qty)).toEqual(['6', '1']);
    expect(() => recipeLines(ramo, materials, 'inexistente')).toThrow(RangeError);
  });

  it('CA-CAT-04: el costo del modelo sale siempre de los precios del catálogo', () => {
    // 3 units of 25.00 + half a package of 80.00 = 75.00 + 40.00 = 115.00.
    expect(modelTotals(ramo, materials, factors).costCents).toBe(11500);
    const cheaper = new Map(materials);
    cheaper.set('m-rosa', { ...rosa, packagePriceCents: 20000 });
    expect(modelTotals(ramo, cheaper, factors).costCents).toBe(10000);
    expect(modelTotals(ramo, materials, factors, 'jumbo').costCents).toBe(23000);
  });

  it('una presentación con unidad propia conserva el costo exacto y unidad del insumo base (#607)', () => {
    const conPresentacion = new Map(materials);
    conPresentacion.set('m-rosa', {
      ...rosa,
      presentations: [{ id: 'p-caja', label: 'Caja ficticia', unitsPerPackage: 10, recipeUnit: 'caja', packagePriceCents: 25000, active: true }],
    });
    const model: Model = {
      ...ramo,
      recipe: [{ materialId: 'm-rosa', measure: 'unidad', qty: '2', alternatives: [], presentationId: 'p-caja' }],
    };
    expect(modelTotals(model, conPresentacion, factors).costCents).toBe(5000);
    expect(recipeLines(ramo, conPresentacion).map((line) => line.unitsPerPackage)).toEqual([10, 1]);
  });

  it('CA-CAT-05: un adicional sin factor dentro de la receta suma su precio a las referencias', () => {
    const withGift: Model = { ...ramo, recipe: [{ materialId: 'm-rosa', measure: 'unidad', qty: '4', alternatives: [] }, { materialId: 'm-regalo', measure: 'unidad', qty: '1', alternatives: [] }] };
    // 4 × 25.00 = 100.00 with factor, plus 50.00 without factor.
    expect(modelTotals(withGift, materials, factors).references.map((reference) => reference.priceCents)).toEqual([31000, 23000, 22500]);
  });

  it('usa el precio de temporada solo si se pide y si el material lo tiene', () => {
    expect(recipeLines(ramo, materials, null, true).map((line) => line.packagePriceCents)).toEqual([25000, 12000]);
    expect(recipeLines(ramo, materials).map((line) => line.packagePriceCents)).toEqual([25000, 8000]);
  });

  it('CA-CAT-06: un material usado en una receta o como alternativa no se puede borrar', () => {
    expect(modelsUsingMaterial([ramo], 'm-rosa')).toHaveLength(1);
    expect(modelsUsingMaterial([{ ...ramo, recipe: [{ materialId: 'm-euc', measure: 'paquete', qty: '1', alternatives: ['m-rosa'] }] }], 'm-rosa')).toHaveLength(1);
    expect(modelsUsingMaterial([ramo], 'm-regalo')).toHaveLength(0);
  });

  it('avisa cuando la receta usa un material que no existe', () => {
    expect(() => recipeLines({ ...ramo, recipe: [{ materialId: 'm-x', measure: 'unidad', qty: '1', alternatives: [] }] }, materials)).toThrow(MissingMaterialError);
  });

  it('recorta los ceros del decimal sin cambiar su valor', () => {
    expect(trimDecimal('2.5000000')).toBe('2.5');
    expect(trimDecimal('10.0000000')).toBe('10');
    expect(trimDecimal('100')).toBe('100');
  });
});
