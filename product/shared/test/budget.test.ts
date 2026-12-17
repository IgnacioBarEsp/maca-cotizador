import { describe, expect, it } from 'vitest';
import { budgetCharge, budgetKey, budgetOptions, lastChargedPrices, normalFloorCents } from '../src/domain/budget';
import type { Material, Model } from '../src/domain/catalog';
import type { Factor } from '../src/domain/pricing';

// Fictitious catalog: no MACA price, recipe or client appears here (#48, P-09).
const factors: Factor[] = [
  { id: 'f100', label: '100 %', multiplier: '2.6', isBase: true },
  { id: 'f80', label: '80 %', multiplier: '1.8', isBase: false },
  { id: 'f75', label: '75 %', multiplier: '1.75', isBase: false },
];
const promo: Factor = { id: 'fiesta', label: 'Fiesta', multiplier: '1.5', isBase: false, isPromo: true };

function material(id: string, cents: number, active = true): Material {
  return {
    id, name: id, kind: 'flor', synonyms: [], recipeUnit: 'tallo', packagePriceCents: cents, unitsPerPackage: 1,
    seasonPriceCents: null, applyFactor: true, active,
  };
}

function model(id: string, materialId: string, extra: Partial<Model> = {}): Model {
  return { id, name: id, recipe: [{ materialId, measure: 'unidad', qty: '1', alternatives: [] }], variants: [], active: true, ...extra };
}

// Cost with factor C: 100 % = 2.6·C and the lowest normal price = 1.75·C.
const materials = [
  material('m-a', 33500), // 100 % $871.00, piso $586.25
  material('m-b', 40000), // 100 % $1,040.00, piso $700.00
  material('m-c', 60000), // 100 % $1,560.00, piso $1,050.00
  material('m-d', 80000), // 100 % $2,080.00, piso $1,400.00
  material('m-gone', 30000, false),
  material('m-free', 0),
];
const byId = new Map(materials.map((item) => [item.id, item]));
const catalog = [model('Ramo A', 'm-a'), model('Ramo B', 'm-b'), model('Ramo C', 'm-c'), model('Ramo D', 'm-d')];

describe('budget floor (#48)', () => {
  it('is the lowest normal price and ignores promotions', () => {
    expect(normalFloorCents([
      { priceCents: 104000 }, { priceCents: 72000 }, { priceCents: 70000 }, { priceCents: 60000, isPromo: true },
    ])).toBe(70000);
    expect(normalFloorCents([])).toBeNull();
  });

  it('charges the budget or the 100 %, whichever is lower', () => {
    expect(budgetCharge(90000, 87100)).toBe(87100);
    expect(budgetCharge(90000, 104000)).toBe(90000);
  });
});

describe('bouquets that fit a budget (#48)', () => {
  it('with $900 lists the $871 bouquet first and charges its 100 %', () => {
    const { fits, closest } = budgetOptions(90000, catalog, byId, factors);
    expect(fits.map((option) => option.modelId)).toEqual(['Ramo A', 'Ramo B']);
    expect(fits[0]).toMatchObject({ fullCents: 87100, floorCents: 58625, chargeCents: 87100, costCents: 33500, gainCents: 53600 });
    expect(fits[1]).toMatchObject({ fullCents: 104000, floorCents: 70000, chargeCents: 90000, gainCents: 50000 });
    expect(closest).toEqual([]);
  });

  it('excludes a bouquet whose presentation price is pending', () => {
    const pendingPresentation = {
      id: 'p-pending',
      label: 'Pendiente',
      active: true,
      unitsPerPackage: 10,
      packagePriceCents: null,
    };
    const pendingMaterial: Material = {
      ...material('m-pending', 100),
      presentations: [pendingPresentation],
    };
    const pendingModel = model('Ramo Pendiente', 'm-pending', {
      recipe: [{ materialId: 'm-pending', measure: 'unidad', qty: '1', alternatives: [], presentationId: pendingPresentation.id }],
    });
    const pendingById = new Map(byId);
    pendingById.set(pendingMaterial.id, pendingMaterial);

    const { fits, closest } = budgetOptions(90000, [catalog[0]!, pendingModel], pendingById, factors);
    expect(fits.map((option) => option.modelId)).toEqual(['Ramo A']);
    expect(closest).toEqual([]);
  });

  it('fits right at the floor and right at the 100 %', () => {
    expect(budgetOptions(70000, [catalog[1]!], byId, factors).fits[0]?.chargeCents).toBe(70000);
    expect(budgetOptions(69999, [catalog[1]!], byId, factors).fits).toEqual([]);
    expect(budgetOptions(104000, [catalog[1]!], byId, factors).fits[0]?.chargeCents).toBe(104000);
  });

  it('a promotion that is on does not lower the floor', () => {
    const { fits } = budgetOptions(65000, [catalog[1]!], byId, [...factors, promo]);
    expect(fits).toEqual([]);
  });

  it('when none fits, offers the 3 closest with how much they go over at 100 %', () => {
    const { fits, closest } = budgetOptions(50000, catalog, byId, factors);
    expect(fits).toEqual([]);
    expect(closest.map((option) => option.modelId)).toEqual(['Ramo A', 'Ramo B', 'Ramo C']);
    expect(closest[0]).toMatchObject({ chargeCents: 87100, overCents: 37100 });
  });

  it('every size counts as its own option', () => {
    const sized = model('Ramo Luna', 'm-a', { variants: [{ id: 'grande', label: 'Grande', multiplier: '2' }] });
    const { fits } = budgetOptions(180000, [sized], byId, factors);
    expect(fits.map((option) => [option.variantId, option.variantLabel, option.fullCents])).toEqual([
      ['grande', 'Grande', 174200],
      [null, null, 87100],
    ]);
  });

  it('skips inactive bouquets, bouquets without price and recipes with a missing supply', () => {
    const list = [
      model('Apagado', 'm-a', { active: false }),
      model('Sin precio', 'm-free'),
      model('Roto', 'no-existe'),
      model('Con insumo dado de baja', 'm-gone'),
    ];
    const { fits } = budgetOptions(90000, list, byId, factors);
    expect(fits.map((option) => option.modelId)).toEqual(['Con insumo dado de baja']);
  });

  it('carries the last charged price of the same bouquet and size', () => {
    const last = new Map([[budgetKey('Ramo B', null), 92000]]);
    const { fits } = budgetOptions(90000, catalog, byId, factors, last);
    expect(fits.find((option) => option.modelId === 'Ramo B')?.lastChargedCents).toBe(92000);
    expect(fits.find((option) => option.modelId === 'Ramo A')?.lastChargedCents).toBeNull();
  });

  it('a budget of zero or less lists nothing', () => {
    expect(budgetOptions(0, catalog, byId, factors)).toEqual({ fits: [], closest: [] });
  });
});

describe('last charged price (#48)', () => {
  it('comes from the newest accepted quote of that bouquet and size', () => {
    const prices = lastChargedPrices([
      { status: 'aceptada', modelId: 'Ramo B', variantId: null, finalPriceCents: 90000, acceptedAt: '2026-11-01T10:00:00Z' },
      { status: 'aceptada', modelId: 'Ramo B', variantId: null, finalPriceCents: 92000, acceptedAt: '2026-12-01T10:00:00Z' },
      { status: 'enviada', modelId: 'Ramo B', variantId: null, finalPriceCents: 99000, acceptedAt: null },
      { status: 'rechazada', modelId: 'Ramo B', variantId: null, finalPriceCents: 50000, acceptedAt: '2026-12-05T10:00:00Z' },
      { status: 'aceptada', modelId: 'Ramo B', variantId: 'grande', finalPriceCents: 180000, acceptedAt: '2026-12-02T10:00:00Z' },
      { status: 'aceptada', modelId: null, variantId: null, finalPriceCents: 70000, acceptedAt: '2026-12-03T10:00:00Z' },
    ]);
    expect(prices.get(budgetKey('Ramo B', null))).toBe(92000);
    expect(prices.get(budgetKey('Ramo B', 'grande'))).toBe(180000);
    expect(prices.size).toBe(2);
  });
});
