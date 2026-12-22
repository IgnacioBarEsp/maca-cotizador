import { describe, expect, it } from 'vitest';
import {
  authorizedCopy117,
  choosePrices117,
  costUnreviewed117,
  hidePrices117,
  joinNames117,
  materialUseUnreviewed117,
  modelCostUnreviewed117,
  newPriceGeneration117,
  priceButtons117,
  priceNeedsReview117,
  priceSelection117,
  priceStatus117,
  publishesPrice117,
  showAllPrices117,
  type CostReview117,
  type PriceRow117,
} from '../src/domain/page-prices117';

// Fictitious bouquets and prices.
const now = '2026-12-18T22:00:00Z';
const before = '2026-12-17T12:00:00Z';
const row = (id: string, patch: Partial<PriceRow117> = {}): PriceRow117 => ({
  id, name: `Ramo ${id}`, visible: true, currentSizes: { base: 85000, v1: 120000 }, costUnreviewed: false, ...patch,
});
const copy = { sizes: { base: 85000, v1: 120000 }, authorizedAt: before };

describe('costo sin revisar', () => {
  it('sin revisión, revisión futura o cambio después de revisar', () => {
    expect(costUnreviewed117(undefined, now)).toBe(true);
    expect(costUnreviewed117({}, now)).toBe(true);
    expect(costUnreviewed117({ costChecked117: null }, now)).toBe(true);
    expect(costUnreviewed117({ costChecked117: '2027-01-01T00:00:00Z' }, now)).toBe(true);
    expect(costUnreviewed117({ costChecked117: before }, now)).toBe(false);
    expect(costUnreviewed117({ costChecked117: before, costChangedAt: '2026-12-18T00:00:00Z' }, now)).toBe(true);
    expect(costUnreviewed117({ costChecked117: before, costChangedAt: '2026-12-16T00:00:00Z' }, now)).toBe(false);
    // 72 horas exactas siguen vigentes; un milisegundo más tarde ya no.
    expect(costUnreviewed117({ costChecked117: '2026-12-15T22:00:00Z' }, now)).toBe(false);
    expect(costUnreviewed117({ costChecked117: '2026-12-15T21:59:59.999Z' }, now)).toBe(true);
  });
});

describe('autorizar precios (#565, tarea 2.2)', () => {
  it('la copia guarda centavos por tamaño y nunca el costo', () => {
    expect(authorizedCopy117({ base: 85000, v1: 0, v2: 1.5 }, now)).toEqual({ sizes: { base: 85000 }, authorizedAt: now });
    expect(authorizedCopy117({}, now)).toBeNull();
  });

  it('«Mostrar precios» autoriza juntos los ramos visibles con una decisión generacional', () => {
    const action = showAllPrices117([row('a'), row('b'), row('c', { visible: false })], now);
    expect(action.mode).toBe('all');
    expect(action.paused).toEqual([]);
    expect(action.decision?.selected).toEqual(['a', 'b']);
    expect(action.decision?.generation).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
    expect(Object.keys(action.prices)).toEqual(['a', 'b']);
    expect(action.prices.a).toEqual({
      sizes: { base: 85000, v1: 120000 }, authorizedAt: now, generation: action.decision!.generation,
    });
    expect(action.prices.a?.generation).toBe(action.decision?.generation);
    expect(JSON.stringify(action)).not.toMatch(/cost/i);
  });

  it('un costo sin revisar pone todos en pausa y no autoriza ninguno', () => {
    const action = showAllPrices117([row('a'), row('b', { costUnreviewed: true })], now);
    expect(action).toMatchObject({ mode: 'all', prices: {}, paused: ['b'] });
    expect(action.decision?.selected).toEqual(['a', 'b']);
  });

  it('un costo sin revisar de un ramo oculto no detiene nada', () => {
    const action = showAllPrices117([row('a'), row('b', { visible: false, costUnreviewed: true })], now);
    expect(action.paused).toEqual([]);
    expect(Object.keys(action.prices)).toEqual(['a']);
  });

  it('«Elegir por ramo» autoriza solo los elegidos, cada uno con su comprobación', () => {
    const rows = [row('a'), row('b', { price: copy }), row('c', { costUnreviewed: true }), row('d', { visible: false, price: copy })];
    const action = choosePrices117(rows, ['a', 'c', 'd'], now);
    expect(action.mode).toBe('some');
    expect(action.decision?.selected).toEqual(['a', 'c']);
    expect(action.paused).toEqual(['c']);
    expect(action.prices).toEqual({
      a: { sizes: { base: 85000, v1: 120000 }, authorizedAt: now, generation: action.decision!.generation },
      b: null,
    });
  });

  it('«Ocultar precios» apaga y conserva la selección de la decisión', () => {
    const decision = { generation: 'gen-1', selected: ['a'] };
    expect(hidePrices117()).toEqual({ mode: 'off', prices: {}, paused: [] });
    expect(hidePrices117(decision)).toEqual({
      mode: 'off', decision: { generation: 'gen-1', selected: ['a'] }, prices: {}, paused: [],
    });
    const rows = [row('a', { price: { ...copy, generation: 'gen-1' } }), row('b')];
    expect(priceSelection117('off', rows, decision)).toEqual(['a']);
    expect(priceSelection117('off', rows)).toEqual(['a']);
  });

  it('la generación es un token seguro y estable cuando se pasa explícita', () => {
    expect(newPriceGeneration117(now)).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
    const action = showAllPrices117([row('a')], now, 'gen-explicita');
    expect(action.decision).toEqual({ generation: 'gen-explicita', selected: ['a'] });
    expect(action.prices.a?.generation).toBe('gen-explicita');
  });

  it('marca «Revisar precio» si cambió el precio o un costo después de autorizar', () => {
    expect(priceNeedsReview117(row('a'))).toBe(false);
    expect(priceNeedsReview117(row('a', { price: copy }))).toBe(false);
    expect(priceNeedsReview117(row('a', { price: copy, currentSizes: { base: 90000, v1: 120000 } }))).toBe(true);
    expect(priceNeedsReview117(row('a', { price: copy, currentSizes: { base: 85000 } }))).toBe(true);
    expect(priceNeedsReview117(row('a', { price: copy, changedAt: '2026-12-18T00:00:00Z' }))).toBe(true);
    expect(priceNeedsReview117(row('a', { price: copy, changedAt: '2026-12-01T00:00:00Z' }))).toBe(false);
  });
});

describe('botones de «Precios «Desde»»', () => {
  it('apagado: solo «Mostrar precios»', () => {
    expect(priceButtons117('off', [row('a')])).toEqual({ hide: null, primary: 'Mostrar precios' });
  });
  it('mostrados juntos: «Ocultar precios» y «Mostrar precios»', () => {
    expect(priceButtons117('all', [row('a', { price: copy })])).toEqual({ hide: 'Ocultar precios', primary: 'Mostrar precios' });
  });
  it('por ramo: «Mostrar todos»', () => {
    expect(priceButtons117('some', [row('a', { price: copy }), row('b')]).primary).toBe('Mostrar todos');
  });
  it('en pausa: «Revisar autorización» antes que los demás', () => {
    expect(priceButtons117('all', [row('a', { costUnreviewed: true })]).primary).toBe('Revisar autorización');
    expect(priceButtons117('some', [row('a', { price: copy, costUnreviewed: true })]).primary).toBe('Revisar autorización');
    expect(priceButtons117('off', [row('a', { costUnreviewed: true })]).primary).toBe('Mostrar precios');
  });
});

describe('mensajes de estado de v1.17, el primero que aplica', () => {
  it('1 · sin ramos visibles', () => {
    expect(priceStatus117('all', [row('a', { visible: false })])).toBe('Primero elige qué ramos mostrar.');
    expect(priceStatus117('off', [])).toBe('Primero elige qué ramos mostrar.');
  });
  it('2 · selección por ramo con visibles sin autorizar', () => {
    expect(priceStatus117('some', [row('a', { price: copy }), row('b'), row('c')]))
      .toBe('Precios en pausa. Falta autorizar Ramo b y Ramo c.');
  });
  it('3 · precios pedidos con un costo sin revisar', () => {
    expect(priceStatus117('all', [row('a', { price: copy }), row('b', { costUnreviewed: true }), row('c', { costUnreviewed: true })]))
      .toBe('Todos los precios están en pausa. Revisa los costos de Ramo b y Ramo c.');
  });
  it('4 · precios apagados', () => {
    expect(priceStatus117('off', [row('a', { price: copy }), row('b', { costUnreviewed: true })]))
      .toBe('Precios ocultos. Conservamos tu selección por ramo.');
  });
  it('5 · todos los visibles autorizados', () => {
    expect(priceStatus117('all', [row('a', { price: copy })])).toBe('El ramo visible muestra su precio.');
    expect(priceStatus117('all', [row('a', { price: copy }), row('b', { price: copy }), row('c', { visible: false })]))
      .toBe('Los 2 ramos visibles muestran su precio.');
  });
  it('6 · en otro caso, con « K por revisar.»', () => {
    expect(priceStatus117('all', [row('a', { price: copy }), row('b')])).toBe('1 de 2 con precio.');
    expect(priceStatus117('all', [row('a', { price: copy, currentSizes: { base: 1 } }), row('b', { price: copy })]))
      .toBe('2 de 2 con precio. 1 por revisar.');
  });
  it('une nombres en español', () => {
    expect(joinNames117([])).toBe('');
    expect(joinNames117(['a'])).toBe('a');
    expect(joinNames117(['a', 'b', 'c'])).toBe('a, b y c');
  });
});

describe('qué precio sale en la página pública', () => {
  const visible = { visible: true, costUnreviewed: false, price: copy };
  it('apagado nunca, aunque haya copias', () => {
    expect(publishesPrice117('off', visible, false)).toBe(false);
  });
  it('juntos: todos o ninguno', () => {
    expect(publishesPrice117('all', visible, false)).toBe(true);
    expect(publishesPrice117('all', visible, true)).toBe(false);
  });
  it('por ramo: cada uno según su costo', () => {
    expect(publishesPrice117('some', visible, true)).toBe(true);
    expect(publishesPrice117('some', { ...visible, costUnreviewed: true }, true)).toBe(false);
  });
  it('sin copia u oculto, nada', () => {
    expect(publishesPrice117('all', { visible: true, costUnreviewed: false }, false)).toBe(false);
    expect(publishesPrice117('all', { ...visible, visible: false }, false)).toBe(false);
  });

  it('decisión coherente: solo la generación vigente y los ids elegidos, nunca en off', () => {
    const decision = { generation: 'g2', selected: ['a', 'b'] };
    const fresh = { ...copy, generation: 'g2' };
    const old = { ...copy, generation: 'g1' };
    expect(publishesPrice117('some', { id: 'a', ...visible, price: fresh }, false, decision)).toBe(true);
    expect(publishesPrice117('some', { id: 'c', ...visible, price: fresh }, false, decision)).toBe(false);
    expect(publishesPrice117('some', { id: 'a', ...visible, price: old }, false, decision)).toBe(false);
    expect(publishesPrice117('some', { id: 'a', ...visible, price: { ...copy } }, false, decision)).toBe(false);
    expect(publishesPrice117('off', { id: 'a', ...visible, price: fresh }, false, decision)).toBe(false);
    expect(publishesPrice117('all', { id: 'a', ...visible, price: fresh }, true, decision)).toBe(false);
  });

  it('conserva el legado fase A sin decisión', () => {
    const legacy = { visible: true, costUnreviewed: false, price: copy };
    expect(publishesPrice117('all', legacy, false)).toBe(true);
    expect(publishesPrice117('some', legacy, false)).toBe(true);
    expect(publishesPrice117('off', legacy, false)).toBe(false);
  });
});

describe('presentación de cada línea en la revisión de costo', () => {
  const material = (presentation: Record<string, unknown>): CostReview117 => ({
    costChecked117: before,
    packagePriceCents: 30000,
    unitsPerPackage: 3,
    active: true,
    presentations: [{
      id: 'p1', label: 'Paquete', unitsPerPackage: 1, packagePriceCents: 1000, active: true, ...presentation,
    }],
  });
  const use = { materialId: 'm1', presentationId: 'p1' };

  it('pendiente null o retirada son costo sin revisar; costo 0 válido no', () => {
    expect(materialUseUnreviewed117(new Map([['m1', material({ packagePriceCents: null })]]), use, now)).toBe(true);
    expect(materialUseUnreviewed117(new Map([['m1', material({
      active: false, binnedAt117: '2026-12-17T00:00:00Z', previousActive117: true,
    })]]), use, now)).toBe(true);
    expect(materialUseUnreviewed117(new Map([['m1', material({ packagePriceCents: 0 })]]), use, now)).toBe(false);
  });

  it('presentación ausente, duplicada o sin sello no se autoriza', () => {
    expect(materialUseUnreviewed117(new Map([['m1', material({})]]), { materialId: 'm1', presentationId: 'otra' }, now)).toBe(true);
    expect(materialUseUnreviewed117(new Map([['m1', {
      ...material({}), presentations: [
        { id: 'p1', label: 'A', unitsPerPackage: 1, packagePriceCents: 100, active: true },
        { id: 'p1', label: 'B', unitsPerPackage: 1, packagePriceCents: 100, active: true },
      ],
    }]]), use, now)).toBe(true);
    expect(materialUseUnreviewed117(new Map([['m1', { ...material({}), costChecked117: null }]]), use, now)).toBe(true);
  });

  it('un alias de material resuelve al canónico y falla cerrado si falta o hay ciclo', () => {
    const target = material({ packagePriceCents: 0 });
    const materials = new Map<string, CostReview117>([
      ['alias', { mergedInto117: 'm1' }],
      ['m1', target],
      ['ciclo-a', { mergedInto117: 'ciclo-b' }],
      ['ciclo-b', { mergedInto117: 'ciclo-a' }],
    ]);
    expect(materialUseUnreviewed117(materials, { materialId: 'alias', presentationId: 'p1' }, now)).toBe(false);
    expect(materialUseUnreviewed117(materials, { materialId: 'falta' }, now)).toBe(true);
    expect(materialUseUnreviewed117(materials, { materialId: 'ciclo-a' }, now)).toBe(true);
  });
});

describe('color serializado en la revisión de costo', () => {
  const colors = JSON.stringify([{ id: 'rojo', label: 'Rojo ficticio', hex: '#FF0000', active: true }]);
  const presentation = (patch: Record<string, unknown> = {}) => JSON.stringify([{
    id: 'p1', label: 'Caja roja', unitsPerPackage: 1, packagePriceCents: 1000, active: true, colorId: 'rojo', ...patch,
  }]);
  const coloredMaterial = (patch: Record<string, unknown> = {}): CostReview117 => ({
    costChecked117: before,
    packagePriceCents: 30000,
    unitsPerPackage: 3,
    active: true,
    colors,
    presentations: presentation(),
    ...patch,
  });
  const recipe = (colorId: string) => JSON.stringify([{
    materialId: 'm1', measure: 'unidad', qty: '1', alternatives: [], presentationId: 'p1', colorId,
  }]);

  it('receta normal con colorId igual al de la presentación y colors serializado se costea', () => {
    const materials = new Map<string, CostReview117>([['m1', coloredMaterial()]]);
    expect(materialUseUnreviewed117(materials, { materialId: 'm1', presentationId: 'p1', colorId: 'rojo' }, now)).toBe(false);
    expect(modelCostUnreviewed117({ recipe: recipe('rojo'), variants: '[]' }, materials, now)).toBe(false);
  });

  it('colorId distinto entre presentación y receta, o ausente en colors, sigue sin revisar', () => {
    const materials = new Map<string, CostReview117>([['m1', coloredMaterial()]]);
    expect(materialUseUnreviewed117(materials, { materialId: 'm1', presentationId: 'p1', colorId: 'azul' }, now)).toBe(true);
    expect(modelCostUnreviewed117({ recipe: recipe('azul'), variants: '[]' }, materials, now)).toBe(true);
    expect(materialUseUnreviewed117(new Map([['m1', coloredMaterial({ colors: 'no es json' })]]), {
      materialId: 'm1', presentationId: 'p1', colorId: 'rojo',
    }, now)).toBe(true);
  });

  it('pendiente, retirada y costo 0 se mantienen con color serializado', () => {
    expect(materialUseUnreviewed117(new Map([['m1', coloredMaterial({ presentations: presentation({ packagePriceCents: null }) })]]), {
      materialId: 'm1', presentationId: 'p1', colorId: 'rojo',
    }, now)).toBe(true);
    expect(materialUseUnreviewed117(new Map([['m1', coloredMaterial({
      presentations: presentation({ active: false, binnedAt117: '2026-12-17T00:00:00Z', previousActive117: true }),
    })]]), { materialId: 'm1', presentationId: 'p1', colorId: 'rojo' }, now)).toBe(true);
    expect(materialUseUnreviewed117(new Map([['m1', coloredMaterial({ presentations: presentation({ packagePriceCents: 0 }) })]]), {
      materialId: 'm1', presentationId: 'p1', colorId: 'rojo',
    }, now)).toBe(false);
  });
});
