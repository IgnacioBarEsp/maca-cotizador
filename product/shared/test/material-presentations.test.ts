import { describe, expect, it } from 'vitest';
import { modelTotals, recipeLines, type Material, type Model } from '../src/domain/catalog';
import {
  consumedCostCents, InvalidPresentationError, isValidPresentation, purchaseFor,
  selectablePresentations, unitCost, unitCostCents, type MaterialPresentation,
} from '../src/domain/material-presentations';
import type { Factor } from '../src/domain/pricing';

// Fictitious catalog: names and prices are invented, never MACA's.
const factors: Factor[] = [{ id: 'f100', label: '100 %', multiplier: '2', isBase: true }];
const paquete10: MaterialPresentation = { id: 'p-10', label: 'Paquete de 10', unitsPerPackage: 10, packagePriceCents: 10000, active: true };
const pieza: MaterialPresentation = { id: 'p-1', label: 'Pieza suelta', unitsPerPackage: 1, packagePriceCents: 1200, seasonPriceCents: 1500, active: true };
const viejo: MaterialPresentation = { id: 'p-old', label: 'Caja anterior', unitsPerPackage: 20, packagePriceCents: 16000, active: false };
const base: Omit<Material, 'presentations'> = {
  id: 'm-flor', name: 'Flor ficticia', kind: 'flor', synonyms: [], recipeUnit: 'tallo',
  packagePriceCents: 25000, unitsPerPackage: 10, seasonPriceCents: 30000, applyFactor: true, active: true,
};
const conPresentaciones: Material = { ...base, presentations: [paquete10, pieza, viejo] };
const temporadaGrande: Material = {
  ...base,
  id: 'm-temporada-grande',
  packagePriceCents: 24000,
  unitsPerPackage: 1,
  seasonPriceCents: 100_000_000_000,
  presentations: [
    { id: 'actual-grande', label: 'Actual grande', unitsPerPackage: 100_000, packagePriceCents: 24000, active: true, base: true },
  ],
};

function model(presentationId?: string | null, qty = '2'): Model {
  const line = { materialId: 'm-flor', measure: 'unidad' as const, qty, alternatives: [] };
  return { id: 'mod', name: 'Ramo ficticio', recipe: [presentationId === undefined ? line : { ...line, presentationId }], variants: [{ id: 'g', label: 'Grande', multiplier: '1.5' }], active: true };
}
const mapOf = (material: Material) => new Map([[material.id, material]]);

describe('presentaciones de insumo (#176)', () => {
  it('selectablePresentations excluye color inactivo o ausente e incluye el activo', () => {
    expect(selectablePresentations({ presentations: [{ ...paquete10, colorId: 'c1' }], colors: [{ id: 'c1', active: false }] })).toEqual([]);
    expect(selectablePresentations({ presentations: [{ ...paquete10, colorId: 'c1' }], colors: [{ id: 'c1', active: true }] })).toEqual([{ ...paquete10, colorId: 'c1' }]);
    expect(selectablePresentations({ presentations: [{ ...paquete10, colorId: 'c1' }], colors: [] })).toEqual([]);
  });
  it('consumir 2 de un paquete de 10 a $100 cuesta $20', () => {
    expect(unitCostCents(paquete10)).toBe(1000);
    expect(consumedCostCents(paquete10, '2')).toBe(2000);
    expect(modelTotals(model('p-10'), mapOf(conPresentaciones), factors).costCents).toBe(2000);
  });

  it('un insumo sin presentaciones cuesta exactamente lo mismo que hoy', () => {
    const sin: Material = { ...base };
    const vacio: Material = { ...base, presentations: [] };
    const hoy = { type: 'material', measure: 'unidad', qty: '2', packagePriceCents: 25000, unitsPerPackage: 10, applyFactor: true };
    for (const material of [sin, vacio, conPresentaciones]) {
      expect(recipeLines(model(), mapOf(material))).toEqual([hoy]);
      expect(recipeLines(model(null), mapOf(material))).toEqual([hoy]);
      expect(modelTotals(model(), mapOf(material), factors).costCents).toBe(5000);
      expect(recipeLines(model(), mapOf(material), 'g', true)).toEqual([{ ...hoy, qty: '3', packagePriceCents: 30000 }]);
    }
    expect(purchaseFor(sin)).toEqual({ presentationId: null, packagePriceCents: 25000, unitsPerPackage: 10, seasonApplied: false, otherPriceCents: 30000 });
  });

  it('la presentación se aplica con el tamaño del ramo y su propio precio de temporada', () => {
    expect(recipeLines(model('p-1'), mapOf(conPresentaciones), 'g', true)).toEqual([
      { type: 'material', measure: 'unidad', qty: '3', packagePriceCents: 1500, unitsPerPackage: 1, applyFactor: true },
    ]);
    expect(purchaseFor(conPresentaciones, 'p-10', true).seasonApplied).toBe(false);
  });

  it('redondea a centavos la mitad hacia arriba, una sola vez al final', () => {
    const tres = { packagePriceCents: 1000, unitsPerPackage: 3 };
    expect(unitCost(tres).toFixed(4)).toBe('333.3333');
    expect(unitCostCents(tres)).toBe(333);
    expect(consumedCostCents(tres, '2')).toBe(667);
    expect(unitCostCents({ packagePriceCents: 5, unitsPerPackage: 2 })).toBe(3);
    expect(consumedCostCents(paquete10, '0.25')).toBe(250);
  });

  it('admite el entero seguro máximo exacto y cero', () => {
    const max = Number.MAX_SAFE_INTEGER;
    expect(unitCostCents({ packagePriceCents: max, unitsPerPackage: 1 })).toBe(max);
    expect(consumedCostCents({ packagePriceCents: max, unitsPerPackage: 1 }, '1')).toBe(max);
    expect(unitCostCents({ packagePriceCents: 0, unitsPerPackage: 1 })).toBe(0);
    expect(consumedCostCents({ packagePriceCents: 0, unitsPerPackage: 3 }, '2')).toBe(0);
  });

  it('lanza RangeError cuando 3 unidades por el máximo seguro desbordan', () => {
    const max = Number.MAX_SAFE_INTEGER;
    expect(() => consumedCostCents({ packagePriceCents: max, unitsPerPackage: 1 }, '3')).toThrow(RangeError);
  });

  it('purchaseFor normal conserva precio regular con otherPrice null si la temporada del paquete no cabe', () => {
    expect(purchaseFor(temporadaGrande, 'actual-grande', false)).toEqual({
      presentationId: 'actual-grande',
      packagePriceCents: 24000,
      unitsPerPackage: 100_000,
      seasonApplied: false,
      otherPriceCents: null,
    });
    expect(purchaseFor({ ...temporadaGrande, seasonActive117: false }, 'actual-grande', true)).toEqual({
      presentationId: 'actual-grande',
      packagePriceCents: 24000,
      unitsPerPackage: 100_000,
      seasonApplied: false,
      otherPriceCents: null,
    });
  });

  it('purchaseFor rechaza con InvalidPresentationError una temporada no representable que debe aplicar', () => {
    expect(() => purchaseFor(temporadaGrande, 'actual-grande', true)).toThrow(InvalidPresentationError);
    expect(() => purchaseFor({ ...temporadaGrande, seasonActive117: true }, 'actual-grande', false)).toThrow(InvalidPresentationError);
  });

  it('respeta el límite seguro exacto de temporada y no oculta datos inválidos', () => {
    const max = Number.MAX_SAFE_INTEGER;
    const enLimite: Material = {
      ...temporadaGrande,
      id: 'm-temporada-limite',
      seasonPriceCents: max,
      presentations: [
        { id: 'actual-limite', label: 'Actual límite', unitsPerPackage: 1, packagePriceCents: 24000, active: true, base: true },
      ],
    };
    expect(purchaseFor(enLimite, 'actual-limite', false)).toEqual({
      presentationId: 'actual-limite',
      packagePriceCents: 24000,
      unitsPerPackage: 1,
      seasonApplied: false,
      otherPriceCents: max,
    });
    expect(purchaseFor(enLimite, 'actual-limite', true)).toEqual({
      presentationId: 'actual-limite',
      packagePriceCents: max,
      unitsPerPackage: 1,
      seasonApplied: true,
      otherPriceCents: 24000,
    });

    const sobreLimite: Material = {
      ...enLimite,
      id: 'm-temporada-sobre-limite',
      seasonPriceCents: 4_503_599_627_370_496,
      presentations: [
        { id: 'actual-2', label: 'Actual 2', unitsPerPackage: 2, packagePriceCents: 24000, active: true, base: true },
      ],
    };
    expect(purchaseFor(sobreLimite, 'actual-2', false)).toEqual({
      presentationId: 'actual-2',
      packagePriceCents: 24000,
      unitsPerPackage: 2,
      seasonApplied: false,
      otherPriceCents: null,
    });
    expect(() => purchaseFor(sobreLimite, 'actual-2', true)).toThrow(InvalidPresentationError);

    expect(() => purchaseFor({ ...temporadaGrande, seasonPriceCents: -1 }, 'actual-grande', false)).toThrow(/packagePriceCents/);
    expect(() => purchaseFor({ ...temporadaGrande, unitsPerPackage: 0 }, 'actual-grande', false)).toThrow(/unitsPerPackage/);
  });

  it('consumedCostCents cobra un centavo por unidad, rechaza negativo e inseguro y permite cero', () => {
    expect(() => consumedCostCents({ packagePriceCents: 1, unitsPerPackage: 1 }, '-0.001')).toThrow(RangeError);
    expect(consumedCostCents({ packagePriceCents: 1, unitsPerPackage: 1 }, '0')).toBe(0);
    expect(consumedCostCents({ packagePriceCents: 1, unitsPerPackage: 1 }, '9007199254740991.4')).toBe(Number.MAX_SAFE_INTEGER);
    expect(() => consumedCostCents({ packagePriceCents: 1, unitsPerPackage: 1 }, '9007199254740991.5')).toThrow(RangeError);
  });

  it('unitCost rechaza precio negativo e inseguro', () => {
    expect(() => unitCost({ packagePriceCents: -1, unitsPerPackage: 1 })).toThrow(RangeError);
    expect(() => unitCost({ packagePriceCents: Number.MAX_SAFE_INTEGER + 1, unitsPerPackage: 1 })).toThrow(RangeError);
  });

  it('una presentación sin unidades válidas no se ofrece ni calcula', () => {
    for (const unitsPerPackage of [0, -1, 2.5, Number.NaN, 100_001]) {
      const mala = { ...paquete10, id: 'p-mala', unitsPerPackage };
      expect(isValidPresentation(mala)).toBe(false);
      const material: Material = { ...base, presentations: [mala] };
      expect(selectablePresentations(material)).toEqual([]);
      expect(() => purchaseFor(material, 'p-mala')).toThrow(InvalidPresentationError);
      expect(() => unitCost(mala)).toThrow(RangeError);
    }
    expect(isValidPresentation({ ...paquete10, unitsPerPackage: 100_000 })).toBe(true);
    expect(isValidPresentation({ ...paquete10, packagePriceCents: -1 })).toBe(false);
    expect(isValidPresentation({ ...paquete10, packagePriceCents: 10.5 })).toBe(false);
  });

  it('valida la unidad propia opcional de la presentación con las unidades vigentes (#607)', () => {
    expect(isValidPresentation({ ...paquete10, recipeUnit: 'caja' })).toBe(true);
    expect(isValidPresentation({ ...paquete10 })).toBe(true);
    for (const recipeUnit of ['kilo', '', 4, null]) {
      const mala = { ...paquete10, id: 'p-mala-unidad', recipeUnit } as unknown as MaterialPresentation;
      expect(isValidPresentation(mala)).toBe(false);
      const material: Material = { ...base, presentations: [mala] };
      expect(selectablePresentations(material)).toEqual([]);
      expect(() => purchaseFor(material, 'p-mala-unidad')).toThrow(InvalidPresentationError);
    }
  });

  it('un precio cero es un costo válido de cero', () => {
    const regalo = { ...paquete10, packagePriceCents: 0 };
    expect(isValidPresentation(regalo)).toBe(true);
    expect(consumedCostCents(regalo, '2')).toBe(0);
  });

  it('una referencia colgante no lanza: usa la compra base y marca la línea', () => {
    const [line] = recipeLines(model('p-nada'), mapOf(conPresentaciones));
    expect(line).toMatchObject({ packagePriceCents: 25000, unitsPerPackage: 10, presentationMissing: true });
    expect(purchaseFor(conPresentaciones, 'p-nada')).toMatchObject({ presentationId: null, presentationMissing: true });
    expect(modelTotals(model('p-nada'), mapOf(conPresentaciones), factors).costCents)
      .toBe(modelTotals(model(), mapOf(conPresentaciones), factors).costCents);
    expect(recipeLines(model('p-10'), mapOf(conPresentaciones))[0]).not.toHaveProperty('presentationMissing');
  });

  it('desactivar o renombrar conserva el costo de las recetas que la usan', () => {
    expect(selectablePresentations(conPresentaciones).map((entry) => entry.id)).toEqual(['p-10', 'p-1']);
    expect(modelTotals(model('p-old'), mapOf(conPresentaciones), factors).costCents).toBe(1600);
    const renombrado: Material = { ...base, presentations: [{ ...paquete10, label: 'Bonche de 10' }] };
    expect(modelTotals(model('p-10'), mapOf(renombrado), factors).costCents).toBe(2000);
  });
});
