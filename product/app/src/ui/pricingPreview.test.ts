import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import { initializePrices, resolveFactors, type WorkshopPricing } from '../../../shared/src/domain/workshop-pricing';
import type { Catalog, MaterialRecord } from '../catalog/repository';
import { openBouquetQuote } from '../quote/repository';
import { compilePriceDraft, failedPricingDraft, firstPricingExample, historicalPricingExplanation, invalidPricingPriceNames, priceFormula, priceGainLabel, priceName, pricingExampleInMode, proposedPricing, quoteStaleNotice } from './pricingPreview';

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

  it('recibe factores decimales y conserva la entrada del otro modo', () => {
    const independent = { ...pricing, mode: 'independent' as const };
    const compiled = compilePriceDraft({ pricing: independent, inputs: { f80: '1,85' }, newIds: [] });
    expect(compiled.prices[1]).toMatchObject({ multiplier: '1.85', percent: '80' });
    const renamed = { ...pricing, prices: pricing.prices.map((row) => row.id === 'f80' ? { ...row, label: 'Al 90 %' } : row) };
    const derived = compilePriceDraft({ pricing: renamed, inputs: { f80: '1.65' }, newIds: [], seen: pricing });
    expect(derived.prices[1]).toMatchObject({ multiplier: '1.8', percent: '90' });
    expect(resolveFactors(derived)?.[1]?.multiplier).toBe('2.34');
  });

  it('conserva un porcentaje heredado cuando se edita otra fila', () => {
    const legacy = JSON.parse(String(SEED_SETTINGS.factors));
    legacy[1].label = '0.001 %';
    const seen: WorkshopPricing = { mode: 'independent', prices: initializePrices(legacy) };
    const edited = { ...seen, prices: seen.prices.map((row) => row.id === 'f75' ? { ...row, label: 'Eventos' } : row) };
    expect(compilePriceDraft({ pricing: edited, inputs: {}, newIds: [], seen }).prices[1]).toEqual(seen.prices[1]);
  });

  it('una fila nueva con factor cero no puede convertirse en precio válido', () => {
    const independent = { ...pricing, mode: 'independent' as const, prices: [...pricing.prices, {
      id: 'new', label: '', multiplier: '', percent: '100', isPromo: false, isBase: false,
    }] };
    expect(resolveFactors(compilePriceDraft({ pricing: independent, inputs: { new: '0' }, newIds: ['new'] }))).toBeNull();
    independent.prices[3] = { ...independent.prices[3]!, label: 'Fiesta' };
    expect(compilePriceDraft({ pricing: independent, inputs: { new: '1.5' }, newIds: ['new'] }).prices[3])
      .toMatchObject({ label: 'Fiesta', multiplier: '1.5', percent: '57.6923076923076923' });
  });

  it('explica la diferencia histórica con importes reales o con los factores', () => {
    const historical = pricingExampleInMode(catalog, catalog.models[0]!, { ...pricing, mode: 'independent' });
    const withAmounts = historicalPricingExplanation(pricing, historical);
    expect(withAmounts).toContain('«Al 80 %» daba $360, que es el 69 % del precio completo y no el 80 %.');
    expect(withAmounts).toContain('«Al 75 %» daba $350, que es el 67 % del precio completo y no el 75 %.');
    expect(historicalPricingExplanation(pricing, null)).toContain('× 1.8, el 69 % de × 2.6');
  });

  it('recupera factores de un par incompleto y conserva la lista si solo llegó un modo', () => {
    const prices = pricing.prices.map((row) => row.id === 'f80' ? { ...row, multiplier: '1.65' } : row);
    const op = { opId: 'incomplete', entity: 'setting', entityId: 'global', kind: 'update', deviceId: 'test', protocolVersion: 3 } as const;
    const failure = { localSeq: 1, reason: 'bad_fields:factors:par', record: null };
    expect(failedPricingDraft({ ...failure, op: { ...op, fields: { factors: JSON.stringify(prices) } } }, pricing).prices).toEqual(prices);
    expect(failedPricingDraft({ ...failure, op: { ...op, fields: { pricingMode: 'independent' } } }, pricing)).toBe(pricing);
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

  it('agrega «Al» solo a etiquetas que son un porcentaje completo', () => {
    const base = { id: 'x', multiplier: '1.8', percent: '80', isBase: false, isPromo: false };
    expect(priceName({ ...base, label: '80 %' })).toBe('Al 80 %');
    expect(priceName({ ...base, label: '80,5 %' })).toBe('Al 80,5 %');
    expect(priceName({ ...base, label: '14 de febrero' })).toBe('14 de febrero');
    expect(priceName({ ...base, label: '2x1 mayo' })).toBe('2x1 mayo');
  });

  it('describe la ganancia o pérdida para la fila accesible', () => {
    expect(priceGainLabel(41600, 20000)).toBe('ganas $216');
    expect(priceGainLabel(16000, 20000)).toBe('queda $40 debajo de tu costo');
  });

  it('combina cambio de modo y conteo de líneas del catálogo en el aviso', () => {
    expect(quoteStaleNotice(true, 2)).toBe(
      'Este borrador usa precios anteriores de «Precios y descuentos» y hay 2 precios para revisar en tu cotización.',
    );
    expect(quoteStaleNotice(true, 1)).toBe(
      'Este borrador usa precios anteriores de «Precios y descuentos» y hay un precio para revisar en tu cotización.',
    );
    expect(quoteStaleNotice(true, 0)).toBe('Este borrador usa precios anteriores de «Precios y descuentos».');
    expect(quoteStaleNotice(false, 3)).toBe('Hay 3 precios para revisar en tu cotización.');
  });

  it('nombra la fila que queda fuera de rango al cambiar la base', () => {
    const tiny: WorkshopPricing = {
      mode: 'percentage',
      prices: [
        { id: 'base', label: 'Completo', multiplier: '2.6', percent: '100', isBase: true, isPromo: false },
        { id: 'promo', label: 'Clienta frecuente', multiplier: '0.0001', percent: '0.01', isBase: false, isPromo: false },
      ],
    };
    expect(invalidPricingPriceNames({ ...tiny, prices: tiny.prices.map((p) => p.isBase ? { ...p, multiplier: '0.1' } : p) }))
      .toEqual(['Clienta frecuente']);
    const overflow: WorkshopPricing = {
      mode: 'percentage',
      prices: [
        { id: 'base', label: 'Completo', multiplier: '2.6', percent: '100', isBase: true, isPromo: false },
        { id: 'high', label: 'San Valentín', multiplier: '9999999', percent: '9999999', isBase: false, isPromo: false },
      ],
    };
    expect(invalidPricingPriceNames({ ...overflow, prices: overflow.prices.map((p) => p.isBase ? { ...p, multiplier: '9999999' } : p) }))
      .toEqual(['San Valentín']);
  });
});
