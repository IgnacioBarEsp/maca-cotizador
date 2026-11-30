import { describe, expect, it } from 'vitest';
import { validateRecord } from '../src/domain/dictionary';
import { totals, type Factor } from '../src/domain/pricing';
import { SEED_SETTINGS } from '../src/domain/seed';
import { factorFromPercent, initializePrices, percentOfFactor, resolveFactors, type WorkshopPrice } from '../src/domain/workshop-pricing';

const legacy = JSON.parse(SEED_SETTINGS.factors as string) as Factor[];
const prices = initializePrices(legacy);
const record = (list: WorkshopPrice[]) => ({ ...SEED_SETTINGS, pricingMode: 'percentage', factors: JSON.stringify(list) });

describe('precios del taller', () => {
  it('inicializa 100/80/75 por nombre y conserva los factores del Excel', () => {
    expect(prices.map(({ percent }) => percent)).toEqual(['100', '80', '75']);
    const examples = [
      { type: 'material', measure: 'unidad', qty: '2', packagePriceCents: 30000, unitsPerPackage: 3, applyFactor: true },
    ] as const;
    const updated = totals([...examples], resolveFactors({ mode: 'percentage', prices })!);
    const independent = totals([...examples], resolveFactors({ mode: 'independent', prices })!);
    expect(updated.costCents).toBe(20000);
    expect(updated.references.map((ref) => ref.priceCents)).toEqual([52000, 41600, 39000]);
    expect(independent.references.map((ref) => ref.priceCents)).toEqual([52000, 36000, 35000]);
  });

  it('acepta coma decimal en una etiqueta completa y usa la proporción para nombres libres o inválidos', () => {
    for (const label of ['Clienta frecuente', 'Al 0 %', 'Al 999999999999999 %']) {
      expect(initializePrices([legacy[0]!, { ...legacy[1]!, label }])[1]?.percent).toBe('69.2307692307692308');
    }
    expect(initializePrices([legacy[0]!, { ...legacy[1]!, label: 'AL 76,25 %' }])[1]?.percent).toBe('76.25');
    expect(factorFromPercent('999999999.9999', percentOfFactor('999999999.9999', '0.0001'))).toBe('0.0001');
    expect(factorFromPercent('0.0001', percentOfFactor('0.0001', '999999999.9999'))).toBe('999999999.9999');
  });

  it('cuantiza una vez a cuatro decimales sin cambiar el porcentaje original', () => {
    const changed = [{ ...prices[0]!, multiplier: '1.2345' }, { ...prices[1]!, percent: '90' }];
    const resolve = (base: string) => resolveFactors({ mode: 'percentage', prices: [{ ...changed[0]!, multiplier: base }, changed[1]!] })?.[1]?.multiplier;
    expect(resolve('1.2345')).toBe('1.1111');
    expect(resolve('3')).toBe('2.7');
    expect(resolve('1.2345')).toBe('1.1111');
    expect(changed[1]).toMatchObject({ percent: '90', multiplier: '1.8' });
    expect(factorFromPercent('0.0001', '1')).toBeNull();
    expect(factorFromPercent('999999999.9999', '101')).toBeNull();
  });

  it('valida ambas formas completas y rechaza listas parciales, marcas inválidas y factores fuera de rango', () => {
    expect(validateRecord('setting', SEED_SETTINGS)).toBeNull();
    expect(validateRecord('setting', record(prices))).toBeNull();
    expect(validateRecord('setting', { ...SEED_SETTINGS, factors: JSON.stringify(prices) })).toBe('bad_fields:pricingMode:obligatorio');
    expect(validateRecord('setting', { ...SEED_SETTINGS, pricingMode: 'percentage' })).toBe('bad_fields:factors:elemento');
    expect(validateRecord('setting', record([{ ...prices[0]!, isPromo: 'sí' as unknown as boolean }]))).toBe('bad_fields:factors:elemento');
    expect(validateRecord('setting', record([prices[0]!, { ...prices[1]!, id: prices[0]!.id }]))).toBe('bad_fields:factors:lista');
    expect(validateRecord('setting', record(prices.map((price) => ({ ...price, isBase: true }))))).toBe('bad_fields:factors:lista');
    expect(validateRecord('setting', record(Array.from({ length: 11 }, (_, index) => ({ ...prices[0]!, id: String(index), isBase: index === 0 }))))).toBe('bad_fields:factors:lista');
    expect(validateRecord('setting', record([{ ...prices[0]!, multiplier: '0.0001' }, { ...prices[1]!, percent: '1' }]))).toBe('bad_fields:factors:derivado');
    expect(validateRecord('setting', record([{ ...prices[0]!, multiplier: '999999999.9999' }, { ...prices[1]!, percent: '101' }]))).toBe('bad_fields:factors:derivado');
  });
});
