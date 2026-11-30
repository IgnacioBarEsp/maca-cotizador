import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import { initializePrices, resolveFactors, type WorkshopPricing } from '../../../shared/src/domain/workshop-pricing';
import type { Catalog, MaterialRecord } from '../catalog/repository';
import { openBouquetQuote } from '../quote/repository';
import { firstPricingExample, priceFormula, pricingExampleInMode, pricingStep, proposedPricing } from './pricingPreview';

const stamp = { createdBy: 'qa', createdAt: '2026-11-29T00:00:00Z', active: true };
const rose: MaterialRecord = {
  ...stamp, id: 'flor', kind: 'flor', name: 'Rosa ficticia', recipeUnit: 'tallo', synonyms: [],
  notes: null, packagePriceCents: 30000, unitsPerPackage: 3, seasonPriceCents: null, applyFactor: true,
};
const pricing: WorkshopPricing = { mode: 'percentage', prices: initializePrices(JSON.parse(String(SEED_SETTINGS.factors))) };
const catalog: Catalog = {
  materials: [rose], settingsEditable: true, pricing, factors: resolveFactors(pricing)!,
  models: [{ ...stamp, id: 'ramo', name: 'Ramo ficticio', description: null, photoKey: null, variants: [],
    recipe: [{ materialId: rose.id, qty: '2', measure: 'unidad', alternatives: [] }],
  }],
};

describe('vista previa de precios', () => {
  it.each([['percentage', 41600], ['independent', 36000]] as const)('muestra la misma referencia que Cotizar en %s', (mode, amount) => {
    const model = catalog.models[0]!;
    const quote = openBouquetQuote(model, catalog.materials, resolveFactors({ ...pricing, mode })!, null, false, mode);
    const preview = pricingExampleInMode(catalog, model, { ...pricing, mode });
    expect(preview?.costCents).toBe(20000);
    expect(preview?.references[1]?.priceCents).toBe(amount);
    expect(quote.references[1]?.priceCents).toBe(amount);
    expect(quote.finalPriceCents).toBe(52000);
  });

  it.each([
    [['2.6', '1.8', '1.75'], [52000, 36000, 35000]],
    [['2.6', '2.34', '1.56'], [52000, 46800, 31200]],
    [['2.5', '2.34', '1.56'], [50000, 46800, 31200]],
  ] as const)('cotiza el ramo ficticio de E-020 con los factores %j', (multipliers, sheetInCents) => {
    const independent: WorkshopPricing = {
      mode: 'independent',
      prices: pricing.prices.map((price, index) => ({ ...price, multiplier: multipliers[index]! })),
    };
    const quote = openBouquetQuote(catalog.models[0]!, catalog.materials, resolveFactors(independent)!, null, false, independent.mode);
    expect(quote.costCents).toBe(20000);
    expect(quote.references.map((reference) => reference.priceCents)).toEqual(sheetInCents);
  });

  it('omite recetas rotas, separa adicionales y usa ≈ si los costos visibles no reproducen el centavo', () => {
    const model = catalog.models[0]!;
    expect(firstPricingExample({ ...catalog, materials: [] }, catalog.factors)).toBeNull();
    const alternate = { ...model, recipe: [...model.recipe, { ...model.recipe[0]!, materialId: 'extra', qty: '1' }] };
    const withExtra = { ...catalog, models: [alternate], materials: [...catalog.materials, {
      ...rose, id: 'extra', packagePriceCents: 5000, unitsPerPackage: 1, applyFactor: false,
    }] };
    const example = firstPricingExample(withExtra, catalog.factors);
    expect(priceFormula(example!.totals, catalog.factors[0]!)).toEqual({ cost: '$200', extra: '$50', price: '$570', symbol: '=' });
    const fraction = firstPricingExample({ ...catalog, materials: [{ ...rose, packagePriceCents: 301 }] }, catalog.factors);
    expect(priceFormula(fraction!.totals, catalog.factors[0]!)?.symbol).toBe('≈');
  });

  it.each([100, 90, 80, 75, 50])('vibra cuando cruza %d con permiso y conserva los decimales', (mark) => {
    expect(pricingStep(String(mark - 2.5), 5, true)).toEqual({ value: String(mark + 2.5), tick: true });
    expect(pricingStep(String(mark + 5), -5, false)).toEqual({ value: String(mark), tick: false });
  });

  it('ofrece revisar una lista anterior conservando las entradas nuevas asociadas a los mismos IDs', () => {
    const current = { ...pricing, prices: pricing.prices.map((price) => ({ ...price, isPromo: price.id === 'f80' })) };
    const fields = { factors: SEED_SETTINGS.factors! };
    const op = { opId: 'old', entity: 'setting', entityId: 'global', kind: 'update', deviceId: 'test', protocolVersion: 1, fields } as const;
    const restored = proposedPricing({
      opId: op.opId, op, current: { entity: 'setting', id: 'global', revision: 2, lastOpId: null, updatedBy: null, seq: 1, deleted: false, fields },
    }, current);
    expect(restored).toMatchObject({ mode: 'independent', prices: current.prices });
  });
});
