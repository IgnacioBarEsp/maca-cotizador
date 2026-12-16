import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import { priceFromCosts, PricingRangeError } from '../../../shared/src/domain/pricing';
import { factorFromPercent, initializePrices, resolveFactors, type WorkshopPricing } from '../../../shared/src/domain/workshop-pricing';
import type { Catalog, MaterialRecord } from '../catalog/repository';
import { openBouquetQuote } from '../quote/repository';
import { calculatorAmounts, compilePriceDraft, formatCalculatedFactor, failedPricingDraft, firstPricingExample, invalidPricingPriceNames, priceGainLabel, priceName, pricingMoney, proposedPricing, pricingSaveState, quoteStaleNotice, repeatedPercentPriceNotice, withPriceBack } from './pricingPreview';
import { shownPriceName } from './priceNames';

const stamp = { createdBy: 'qa', createdAt: '2026-11-29T00:00:00Z', active: true };
const rose: MaterialRecord = {
  ...stamp, id: 'flor', kind: 'flor', name: 'Rosa ficticia', recipeUnit: 'tallo', synonyms: [],
  notes: null, photoKey: null, packagePriceCents: 30000, unitsPerPackage: 3, seasonPriceCents: null, applyFactor: true,
};
const pricing: WorkshopPricing = { mode: 'independent', prices: initializePrices(JSON.parse(String(SEED_SETTINGS.factors))) };
const catalog: Catalog = {
  materials: [rose], settingsEditable: true, pricing, factors: resolveFactors(pricing)!,
  models: [{ ...stamp, id: 'ramo', name: 'Ramo ficticio', description: null, photoKey: null, variants: [],
    recipe: [{ materialId: rose.id, qty: '2', measure: 'unidad', alternatives: [] }],
  }],
};

describe('vista previa de precios', () => {
  it('muestra $200 de costo, $360 para Al 69 % y $520 para la base', () => {
    const model = catalog.models[0]!;
    const quote = openBouquetQuote(model, catalog.materials, catalog.factors, null, false, 'independent');
    const preview = firstPricingExample(catalog, catalog.factors);
    expect(preview?.totals.costCents).toBe(20000);
    expect(preview?.totals.references[1]?.priceCents).toBe(36000);
    expect(quote.references[1]).toMatchObject({ label: 'Al 69 %', multiplier: '1.8', priceCents: 36000 });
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

  it('conserva entre dos y cuatro decimales al anunciar el factor de G1', () => {
    expect(['2', '2.2000', '2.1995', '2.2010'].map(formatCalculatedFactor)).toEqual(['2.00', '2.20', '2.1995', '2.201']);
  });

  it('la calculadora usa la valoración de la lista y cuantiza antes de mostrar', () => {
    const sample = firstPricingExample(catalog, catalog.factors)!;
    const factor = factorFromPercent('2.6', '80')!;
    expect(factor).toBe('2.08');
    expect(priceFromCosts(sample.totals, factor)).toBe(41600);
    expect(factorFromPercent('1.2345', '90')).toBe('1.1111');
  });

  it('acepta el mayor centavo persistible y rechaza el siguiente en vista previa y cotización', () => {
    const limit = Number.MAX_SAFE_INTEGER;
    const flower = { ...rose, packagePriceCents: (limit - 1) / 2, unitsPerPackage: 1 };
    const extra: MaterialRecord = { ...rose, id: 'extra', applyFactor: false, packagePriceCents: 1, unitsPerPackage: 1 };
    const recipeLine = { ...catalog.models[0]!.recipe[0]!, qty: '1' };
    const model = { ...catalog.models[0]!, recipe: [recipeLine, { ...recipeLine, materialId: extra.id }] };
    const factors = [{ ...catalog.factors[0]!, multiplier: '2' }];
    const atLimit = { ...catalog, models: [model], materials: [flower, extra] };
    const beyond = { ...atLimit, materials: [flower, { ...extra, packagePriceCents: 2 }] };

    const preview = firstPricingExample(atLimit, factors);
    expect(preview?.totals.references[0]?.priceCents).toBe(limit);
    expect(calculatorAmounts(preview?.totals, '2', '2')).toMatchObject({ full: limit, sale: limit });
    expect(openBouquetQuote(model, atLimit.materials, factors).finalPriceCents).toBe(limit);
    expect(firstPricingExample(beyond, factors)).toBeNull();
    expect(calculatorAmounts(firstPricingExample(beyond, [])?.totals, '2', '2')).toBeNull();
    expect(() => openBouquetQuote(model, beyond.materials, factors)).toThrow(PricingRangeError);
  });

  it('omite recetas rotas y carga adicionales a su propio precio', () => {
    const model = catalog.models[0]!;
    expect(firstPricingExample({ ...catalog, materials: [] }, catalog.factors)).toBeNull();
    const alternate = { ...model, recipe: [...model.recipe, { ...model.recipe[0]!, materialId: 'extra', qty: '1' }] };
    const withExtra = { ...catalog, models: [alternate], materials: [...catalog.materials, {
      ...rose, id: 'extra', packagePriceCents: 5000, unitsPerPackage: 1, applyFactor: false,
    }] };
    const example = firstPricingExample(withExtra, catalog.factors);
    expect(example?.totals.costCents).toBe(25000);
    expect(example?.totals.references.map(({ priceCents }) => priceCents)).toEqual([57000, 41000, 40000]);
  });

  it('conserva un porcentaje heredado al renombrar o ajustar cualquier fila existente', () => {
    const legacy = JSON.parse(String(SEED_SETTINGS.factors));
    legacy[1].label = '0.001 %';
    const seen: WorkshopPricing = { mode: 'percentage', prices: initializePrices(legacy) };
    const edited = { ...seen, prices: seen.prices.map((row) => row.id === 'f75' ? { ...row, label: 'Al 90 %', multiplier: '1.60' } : row) };
    const result = compilePriceDraft({ pricing: edited, newIds: [] });
    expect(result.mode).toBe('independent');
    expect(result.prices[1]).toEqual(seen.prices[1]);
    expect(result.prices[2]).toMatchObject({ label: 'Al 62 %', multiplier: '1.60', percent: '67.3076923076923077' });
  });

  it('al guardar renombra «Al N %» a su porcentaje real frente al 100 % y conserva los nombres libres (V5)', () => {
    const moved = { ...pricing, prices: pricing.prices.map((row) => row.isBase ? { ...row, multiplier: '2.70' } : row) };
    expect(compilePriceDraft({ pricing: moved, newIds: [] }).prices.map(({ label }) => label)).toEqual(['100 %', 'Al 67 %', 'Al 65 %']);
    const free = { ...moved, prices: moved.prices.map((row) => row.id === 'f75' ? { ...row, label: ' Mayoreo ' } : row) };
    expect(compilePriceDraft({ pricing: free, newIds: [] }).prices.map(({ label }) => label)).toEqual(['100 %', 'Al 67 %', 'Mayoreo']);
  });

  it('inicializa solo el dato de compatibilidad de la fila nueva', () => {
    const withNew = { ...pricing, prices: [...pricing.prices, {
      id: 'new', label: '  Eventos ', multiplier: '1.5', percent: '100', isPromo: false, isBase: false,
    }] };
    expect(compilePriceDraft({ pricing: withNew, newIds: ['new'] }).prices[3])
      .toMatchObject({ label: 'Eventos', multiplier: '1.5', percent: '57.6923076923076923' });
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
    expect(priceGainLabel(41600, 20000)).toBe('ganas $216.00');
    expect(priceGainLabel(16000, 20000)).toBe('queda $40.00 debajo de tu costo');
    expect(pricingMoney(162000)).toBe('$1,620.00');
  });

  it('combina cambio de modo y conteo de líneas del catálogo en el aviso', () => {
    expect(quoteStaleNotice(true, 2)).toBe(
      'Este borrador usa precios anteriores de «Precios» y hay 2 precios para revisar en tu cotización.',
    );
    expect(quoteStaleNotice(true, 1)).toBe(
      'Este borrador usa precios anteriores de «Precios» y hay un precio para revisar en tu cotización.',
    );
    expect(quoteStaleNotice(true, 0)).toBe('Este borrador usa precios anteriores de «Precios».');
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

it('un precio quitado vuelve a su lugar aunque el precio completo no sea el primero de la lista guardada (#256)', () => {
  const row = (id: string, isBase = false) => ({ id, label: id, multiplier: '2', percent: '100', isBase, isPromo: false });
  const [a, b, base, c] = [row('a'), row('b'), row('base', true), row('c')];
  // Saved as a, b, base, c; on screen: base, a, b, c.
  expect(withPriceBack([a, base, c], { price: b, index: 1 })).toEqual({ prices: [a, b, base, c], row: 2 });
  expect(withPriceBack([b, base, c], { price: a, index: 0 })).toEqual({ prices: [a, b, base, c], row: 1 });
  expect(withPriceBack([a, b, base], { price: c, index: 3 })).toEqual({ prices: [a, b, base, c], row: 3 });
});

// Revisión Astra #402, punto 9: «al 69 % −33 %» y «al 67 % −33 %» eran el mismo ×1.75 con nombres que se contradicen.
// La pantalla no deja guardar y dice cuáles chocan; ningún nombre cambia, así las cotizaciones enviadas siguen igual.
describe('dos precios «Al N %» con el mismo multiplicador (revisión #402, punto 9)', () => {
  it('avisa con los dos nombres y el multiplicador cuando ×1.80 baja a ×1.75 y ya hay ×1.75', () => {
    const lowered = { ...pricing, prices: pricing.prices.map((row) => row.id === 'f80' ? { ...row, multiplier: '1.75' } : row) };
    const compiled = compilePriceDraft({ pricing: lowered, newIds: [] });
    expect(compiled.prices.map(({ label }) => label)).toEqual(pricing.prices.map(({ label }) => label));
    expect(repeatedPercentPriceNotice(compiled)).toBe('«Al 69 %» y «Al 67 %» quedaron en el mismo ×1.75. Cambia uno o quita uno para guardar.');
  });

  it('no avisa con multiplicadores distintos', () => {
    expect(repeatedPercentPriceNotice(compilePriceDraft({ pricing, newIds: [] }))).toBeNull();
  });

  it('el aviso usa los nombres que se ven en Precios', () => {
    const lowered = { ...pricing, prices: pricing.prices.map((row) => row.id === 'f80' ? { ...row, multiplier: '1.75' } : row) };
    const names = new Map(pricing.prices.map((row) => [row.id, shownPriceName(row)]));
    const { valid, notice } = pricingSaveState(compilePriceDraft({ pricing: lowered, newIds: [] }), true, ({ id }) => names.get(id)!);
    expect(valid).toBe(false);
    expect(notice?.replace(/\u00a0/g, ' ')).toBe('«80 %» y «75 %» quedaron en el mismo ×1.75. Cambia uno o quita uno para guardar.');
  });
});

// Revisión D: ×1.75 y ×1.768 frente a ×2.55 se ven los dos como 69 %; «Al 68 %» quedaría con «−31 %» en la cotización.
describe('dos precios que se ven con el mismo porcentaje (revisión D)', () => {
  const added = { ...pricing, prices: [...pricing.prices, { id: 'f68', label: 'Al 68 %', multiplier: '1.768', percent: '68', isBase: false, isPromo: false }] };
  const lowered = { ...added, prices: added.prices.map((row) => row.isBase ? { ...row, multiplier: '2.55' } : row) };
  const sameMultiplier = { ...pricing, prices: pricing.prices.map((row) => row.id === 'f80' ? { ...row, multiplier: '1.75' } : row) };

  it('avisa con los dos nombres, el porcentaje que comparten y sus multiplicadores', () => {
    const compiled = compilePriceDraft({ pricing: lowered, newIds: ['f68'] });
    expect(compiled.prices.map(({ label }) => label)).toEqual(['100 %', 'Al 71 %', 'Al 69 %', 'Al 68 %']);
    expect(repeatedPercentPriceNotice(compiled)).toBe('«Al 69 %» y «Al 68 %» se ven como el mismo 69 % (×1.75 y ×1.768). Cambia uno o quita uno para guardar.');
  });

  it('avisa cuando un nombre «Al N %» ya no dice su porcentaje real', () => {
    const stale = { ...pricing, prices: pricing.prices.map((row) => row.id === 'f80' ? { ...row, label: 'Al 75 %' } : row) };
    expect(repeatedPercentPriceNotice(stale)).toBe('«Al 75 %» ya no dice su porcentaje: ×1.8 es el 69 % de tu precio completo. Cambia ese precio o quítalo para guardar.');
  });

  it('«Guardar precios» no se puede usar mientras dos precios chocan', () => {
    expect(pricingSaveState(compilePriceDraft({ pricing: lowered, newIds: ['f68'] }), true).valid).toBe(false);
    expect(pricingSaveState(compilePriceDraft({ pricing: sameMultiplier, newIds: [] }), true).valid).toBe(false);
    expect(pricingSaveState(compilePriceDraft({ pricing, newIds: [] }), true)).toEqual({ readable: true, notice: null, valid: true });
    // Without an edit nothing is said, as before.
    expect(pricingSaveState(compilePriceDraft({ pricing: lowered, newIds: ['f68'] }), false).notice).toBeNull();
  });
});
