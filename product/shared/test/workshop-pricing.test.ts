import { describe, expect, it } from 'vitest';
import { validateRecord } from '../src/domain/dictionary';
import { totals, type Factor } from '../src/domain/pricing';
import { SEED_SETTINGS } from '../src/domain/seed';
import { factorFromPercent, initializePrices, percentOfFactor, realPercentLabels, repeatedPercentFactors, resolveFactors, shownPercentCollisions, stalePercentNames, type WorkshopPrice } from '../src/domain/workshop-pricing';

const legacy = JSON.parse(SEED_SETTINGS.factors as string) as Factor[];
const prices = initializePrices(legacy);
const record = (list: WorkshopPrice[]) => ({ ...SEED_SETTINGS, pricingMode: 'percentage', factors: JSON.stringify(list) });

describe('precios del taller', () => {
  it('renombra cada etiqueta «Al N %» a su porcentaje real frente al 100 % y conserva los nombres libres (V5)', () => {
    const moved = prices.map((price) => price.isBase ? { ...price, multiplier: '2.70' } : price.id === 'f80' ? { ...price, multiplier: '1.80' } : price);
    expect(realPercentLabels(moved).map(({ label }) => label)).toEqual(['100 %', 'Al 67 %', 'Al 65 %']);
    const free = moved.map((price) => price.id === 'f75' ? { ...price, label: 'Mayoreo' } : price);
    expect(realPercentLabels(free).map(({ label }) => label)).toEqual(['100 %', 'Al 67 %', 'Mayoreo']);
    // A rename never creates a duplicate name: the row that already holds «Al 67 %» keeps it.
    const clash = moved.map((price) => price.id === 'f75' ? { ...price, multiplier: '1.80' } : price);
    const labels = realPercentLabels(clash).map(({ label }) => label);
    expect(new Set(labels).size).toBe(3);
    expect(labels).toEqual(['100 %', 'Al 69 %', 'Al 67 %']);
    expect(realPercentLabels([...moved.slice(0, 1), { ...moved[1]!, multiplier: '' }]).map(({ label }) => label)).toEqual(['100 %', 'Al 69 %']);
  });

  it('renombra 80/75 como 69/67 y conserva los factores y el orden del Excel', () => {
    expect(prices.map(({ label }) => label)).toEqual(['100 %', 'Al 69 %', 'Al 67 %']);
    expect(prices.map(({ percent }) => percent)).toEqual(['100', '69.2307692307692308', '67.3076923076923077']);
    expect(prices.map(({ id }) => id)).toEqual(legacy.map(({ id }) => id));
    const examples = [
      { type: 'material', measure: 'unidad', qty: '2', packagePriceCents: 30000, unitsPerPackage: 3, applyFactor: true },
    ] as const;
    const updated = totals([...examples], resolveFactors({ mode: 'percentage', prices })!);
    const independent = totals([...examples], resolveFactors({ mode: 'independent', prices })!);
    expect(updated.costCents).toBe(20000);
    expect(updated.references.map((ref) => ref.priceCents)).toEqual([52000, 36000, 35000]);
    expect(independent.references.map((ref) => ref.priceCents)).toEqual([52000, 36000, 35000]);
  });

  it('acepta coma decimal en una etiqueta completa y usa la proporción para nombres libres o inválidos', () => {
    for (const label of ['Clienta frecuente', 'Al 0 %', 'Al 999999999999999 %']) {
      expect(initializePrices([legacy[0]!, { ...legacy[1]!, label }])[1]?.percent).toBe('69.2307692307692308');
    }
    expect(initializePrices([legacy[0]!, { ...legacy[1]!, label: 'AL 76,25 %' }])[1]).toMatchObject({ label: 'Al 69 %', percent: '69.2307692307692308' });
    expect(factorFromPercent('999999999.9999', percentOfFactor('999999999.9999', '0.0001'))).toBe('0.0001');
    expect(factorFromPercent('0.0001', percentOfFactor('0.0001', '999999999.9999'))).toBe('999999999.9999');
  });

  it('reusa un nombre que otra fila libera y conserva los datos de las filas', () => {
    const input = [legacy[0]!, legacy[1]!, { ...legacy[2]!, label: 'al 69,0 %' }];
    const normalized = initializePrices(input);
    expect(normalized.map(({ label }) => label)).toEqual(['100 %', 'Al 69 %', 'Al 67 %']);
    expect(normalized.map(({ id, multiplier }) => ({ id, multiplier })))
      .toEqual(input.map(({ id, multiplier }) => ({ id, multiplier })));
    expect(initializePrices(input)).toEqual(normalized);
    expect(input.map(({ label }) => label)).toEqual(['100 %', '80 %', 'al 69,0 %']);
  });

  it('resuelve un empate entre proporciones redondeadas por el orden guardado', () => {
    const [base, first, second] = legacy;
    const sameRatio = { ...second!, multiplier: '1.79' };
    expect(initializePrices([base!, first!, sameRatio]).map(({ label }) => label)).toEqual(['100 %', 'Al 69 %', '75 %']);
    expect(initializePrices([base!, sameRatio, first!]).map(({ label }) => label)).toEqual(['100 %', 'Al 69 %', '80 %']);
  });

  it('conserva el nombre original si el otro precio mantiene la proporción disputada', () => {
    const [base, first, second] = legacy;
    const incumbent = { ...second!, label: 'al 69,0 %', multiplier: '1.79' };
    expect(initializePrices([base!, first!, incumbent]).map(({ label }) => label)).toEqual(['100 %', '80 %', 'Al 69 %']);
    expect(initializePrices([base!, first!, { ...second!, label: 'Clienta frecuente' }])[2]?.label).toBe('Clienta frecuente');
  });

  it('reconsidera un empate cuando la primera opción impediría un intercambio de nombres', () => {
    const [base, first, second] = legacy;
    const input = [
      base!,
      { ...first!, id: 'tie', label: '75 %', multiplier: '1.75' },
      { ...first!, label: '90 %', multiplier: '1.75' },
      { ...second!, label: '67 %', multiplier: '2.34' },
    ];
    expect(initializePrices(input).map(({ label }) => label)).toEqual(['100 %', '75 %', 'Al 67 %', 'Al 90 %']);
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

// Revisión Astra #402, punto 9: con base ×2.60, bajar ×1.80 a ×1.75 cuando ya existe ×1.75 dejaba «Al 69 %» y «Al 67 %»
// en el mismo multiplicador. Ningún nombre se cambia: se detecta el choque para que la pantalla no deje guardar.
describe('dos precios con nombre de porcentaje en el mismo multiplicador (revisión #402, punto 9)', () => {
  it('encuentra los dos precios «Al N %» con el mismo multiplicador, sin renombrar ninguno', () => {
    const lowered = prices.map((row) => row.id === 'f80' ? { ...row, multiplier: '1.750' } : row);
    const labelled = realPercentLabels(lowered);
    expect(labelled.map(({ label }) => label)).toEqual(prices.map(({ label }) => label));
    expect(repeatedPercentFactors(labelled).map((group) => group.map(({ id }) => id))).toEqual([['f80', 'f75']]);
  });

  it('no avisa con multiplicadores distintos, ni cuando uno de los dos tiene nombre libre', () => {
    expect(repeatedPercentFactors(prices)).toEqual([]);
    const free = prices.map((row) => row.id === 'f80' ? { ...row, label: 'Mayoreo', multiplier: '1.75' } : row);
    expect(repeatedPercentFactors(free)).toEqual([]);
  });

  it('también choca con el 100 % cuando un «Al N %» llega a su multiplicador', () => {
    const atBase = prices.map((row) => row.id === 'f75' ? { ...row, multiplier: '2.6' } : row);
    expect(repeatedPercentFactors(atBase).map((group) => group.map(({ id }) => id))).toEqual([['f100', 'f75']]);
  });
});

// Revisión D: ×1.75 y ×1.768 son multiplicadores distintos, pero frente a ×2.55 los dos se ven como «Al 69 %»; el
// renombre no puede repetir el nombre y deja «Al 68 %», que en la cotización se leería «Al 68 % −31 %».
describe('dos precios «Al N %» que se ven con el mismo porcentaje (revisión D)', () => {
  const added = [...prices, { id: 'f68', label: 'Al 68 %', multiplier: '1.768', percent: '68', isBase: false, isPromo: false }];
  const lowered = realPercentLabels(added.map((row) => row.isBase ? { ...row, multiplier: '2.55' } : row));

  it('agrupa los que redondean igual aunque sus multiplicadores difieran', () => {
    expect(lowered.map(({ label }) => label)).toEqual(['100 %', 'Al 71 %', 'Al 69 %', 'Al 68 %']);
    expect(repeatedPercentFactors(lowered)).toEqual([]);
    expect(shownPercentCollisions(lowered).map(({ percent, prices: group }) => [percent, group.map(({ id }) => id)])).toEqual([['69', ['f75', 'f68']]]);
  });

  it('marca el nombre que ya no dice su porcentaje real', () => {
    expect(stalePercentNames(lowered).map(({ price, percent }) => [price.id, percent])).toEqual([['f68', '69']]);
  });

  it('choca con el 100 % cuando otro precio también se ve como 100 %', () => {
    const near = [...prices, { id: 'fx', label: 'Al 100 %', multiplier: '2.61', percent: '100', isBase: false, isPromo: false }];
    expect(shownPercentCollisions(near).map(({ prices: group }) => group.map(({ id }) => id))).toEqual([['f100', 'fx']]);
  });

  it('no avisa con la lista de siempre, con nombres libres ni con decimales que redondean a su porcentaje', () => {
    expect(shownPercentCollisions(prices)).toEqual([]);
    expect(stalePercentNames(prices)).toEqual([]);
    const free = lowered.map((row) => row.id === 'f68' ? { ...row, label: 'Mayoreo' } : row);
    expect(shownPercentCollisions(free)).toEqual([]);
    expect(stalePercentNames(free)).toEqual([]);
    const decimal = prices.map((row) => row.id === 'f80' ? { ...row, label: 'Al 69,2 %' } : row);
    expect(stalePercentNames(decimal)).toEqual([]);
  });
});
