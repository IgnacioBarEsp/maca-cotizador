import { describe, expect, it } from 'vitest';
import { Rational } from '../src/domain/rational';
import { checkFinalPrice, lineCost, priceFromCosts, PricingRangeError, totals, type Factor, type QuoteLine } from '../src/domain/pricing';

const factors: Factor[] = [
  { id: 'f100', label: '100 %', multiplier: '2.6', isBase: true },
  { id: 'f80', label: '80 %', multiplier: '1.8', isBase: false },
  { id: 'f75', label: '75 %', multiplier: '1.75', isBase: false },
];

const material = (qty: string, measure: 'unidad' | 'paquete', packagePriceCents: number, unitsPerPackage: number, applyFactor = true): QuoteLine =>
  ({ type: 'material', qty, measure, packagePriceCents, unitsPerPackage, applyFactor });

describe('cálculo exacto de costos y referencias (D-044)', () => {
  it('CA-CAT-02: fracción de paquete y unidades sueltas', () => {
    expect(lineCost(material('0.5', 'paquete', 25000, 10)).roundHalfUp()).toBe(12500n);
    expect(lineCost(material('3', 'unidad', 25000, 10)).roundHalfUp()).toBe(7500n);
    expect(lineCost(material('1', 'unidad', 25000, 10)).roundHalfUp()).toBe(2500n);
  });

  it('CA-CAT-02: una división que no es decimal finito no pierde precisión', () => {
    expect(lineCost(material('1', 'unidad', 10000, 3)).toFixed(4)).toBe('3333.3333');
    expect(lineCost(material('3', 'unidad', 10000, 3)).roundHalfUp()).toBe(10000n);
    const sum = totals([material('1', 'unidad', 10000, 3), material('1', 'unidad', 10000, 3), material('1', 'unidad', 10000, 3)], factors);
    expect(sum.costCents).toBe(10000);
  });

  it('CA-COT-01: referencias y factor efectivo del ejemplo de HU-02', () => {
    const result = totals([material('1', 'unidad', 10000, 1)], factors);
    expect(result.costCents).toBe(10000);
    expect(result.references.map((reference) => reference.priceCents)).toEqual([26000, 18000, 17500]);
    const check = checkFinalPrice(result, 21000, factors);
    expect(check.effectiveFactorShown).toBe('2.10');
    expect(check.effectiveFactor).toBe('2.1000');
    expect(check.reasonSuggested).toBe(false);
    expect(checkFinalPrice(result, 17499, factors).reasonSuggested).toBe(true);
  });

  it('CA-CAT-05: un adicional sin factor suma su propio precio a cada referencia', () => {
    const result = totals([material('1', 'unidad', 10000, 1), material('1', 'unidad', 5000, 1, false)], factors);
    expect(result.costCents).toBe(15000);
    expect(result.references.map((reference) => reference.priceCents)).toEqual([31000, 23000, 22500]);
    expect(checkFinalPrice(result, 26000, factors).effectiveFactorShown).toBe('2.10');
  });

  it('CA-COT-02: sin costo con factor, el factor efectivo queda vacío', () => {
    const result = totals([material('1', 'unidad', 5000, 1, false)], factors);
    const check = checkFinalPrice(result, 4000, factors);
    expect(check.effectiveFactor).toBeNull();
    expect(check.belowPlainCost).toBe(true);
    expect(check.reasonSuggested).toBe(true);
    expect(checkFinalPrice(result, 6000, factors).reasonSuggested).toBe(false);
  });

  it('CA-COT-07: un ajuste especial de monto libre con o sin factor', () => {
    expect(totals([{ type: 'ajuste', amountCents: 2000, applyFactor: true }], factors).references[0]?.priceCents).toBe(5200);
    const withoutFactor = totals([material('1', 'unidad', 10000, 1), { type: 'ajuste', amountCents: 2000, applyFactor: false }], factors);
    expect(withoutFactor.references[0]?.priceCents).toBe(28000);
  });

  it('redondea al medio hacia arriba y solo al final', () => {
    expect(Rational.fromDecimal('0.5').roundHalfUp()).toBe(1n);
    expect(Rational.fromDecimal('0.49').roundHalfUp()).toBe(0n);
    expect(Rational.fromDecimal('-0.5').roundHalfUp()).toBe(-1n);
    // Three lines of a third of a cent: rounding per line would give 0; the exact total gives 1.
    const result = totals([material('1', 'unidad', 1, 3), material('1', 'unidad', 1, 3), material('1', 'unidad', 1, 3)], factors);
    expect(result.costCents).toBe(1);
  });

  it('valida en centavos exactos el límite persistible del costo y la referencia', () => {
    const limit = Number.MAX_SAFE_INTEGER;
    const costs = { factorCost: Rational.of(limit), plainCost: Rational.of(0) };
    expect(priceFromCosts(costs, '1')).toBe(limit);
    expect(() => priceFromCosts({ ...costs, plainCost: Rational.of(1) }, '1')).toThrow(PricingRangeError);

    const complete = [material('1', 'unidad', limit, 1)];
    expect(totals(complete, []).costCents).toBe(limit);
    expect(() => totals([...complete, material('1', 'unidad', 1, 1, false)], [])).toThrow(PricingRangeError);
  });

  it('rechaza decimales inválidos y unidades por paquete inválidas', () => {
    expect(() => Rational.fromDecimal('1,5')).toThrow(RangeError);
    expect(() => lineCost(material('1', 'unidad', 100, 0))).toThrow(RangeError);
  });
});
