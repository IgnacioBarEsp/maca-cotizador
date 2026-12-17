import { describe, expect, it } from 'vitest';
import { byBudget117, type Offer117, type Sale117 } from '../src/domain/budget117';
import { fromModel117, type Bouquet117, type Size117, type Supply117 } from '../src/domain/bouquet-size117';
import type { Factor } from '../src/domain/pricing';
import type { Model, RecipeLine } from '../src/domain/catalog';

const EMPTY: { fits: Offer117[]; closest: Offer117[] } = { fits: [], closest: [] };

function factor(id: string, multiplier: string, isPromo = false, isBase = false): Factor {
  return { id, label: id, multiplier, isBase, isPromo };
}

function line(materialId: string, qty = '1'): RecipeLine {
  return { materialId, measure: 'unidad', qty, alternatives: [] };
}

function supply(id: string, priceCents: number, overrides: Partial<Supply117> = {}): Supply117 {
  return {
    id,
    name: id,
    kind: 'test',
    synonyms: [],
    recipeUnit: 'u',
    packagePriceCents: priceCents,
    unitsPerPackage: 1,
    applyFactor: true,
    active: true,
    ...overrides,
  };
}

function inventory(...supplies: Supply117[]): Map<string, Supply117> {
  const result = new Map<string, Supply117>();
  for (const item of supplies) result.set(item.id, item);
  return result;
}

function size(id: string | null, label: string, recipe: RecipeLine[], multiplier = '1'): Size117 {
  return { id, label, recipe, multiplier };
}

function bouquet(id: string, sizes: Size117[], active = true): Bouquet117 {
  return { id, name: id, active, sizes };
}

type SaleOption = Sale117['options'][number];

function option(accepted: boolean, modelId: string, sizeId: string | null, priceCents: number): SaleOption {
  return { accepted, modelId, sizeId, priceCents };
}

function sale(
  workshop: string,
  acceptedAtMs: number,
  options: readonly SaleOption[],
  cancelled = false,
  gift = false,
): Sale117 {
  return { workshop, acceptedAtMs, cancelled, gift, options };
}

describe('byBudget117', () => {
  it('uses regular material factor and rounds minimum to zero while suggested is one cent', () => {
    const b = bouquet('one-cent', [size('s1', 'One', [line('m')])]);
    const supplies = inventory(supply('m', 1));
    const factors = [factor('regular', '2'), factor('base', '0.4', false, true)];

    const result = byBudget117('W', 1, [b], supplies, factors, false, []);

    expect(result.fits).toHaveLength(1);
    expect(result.fits[0]).toMatchObject({ suggestedCents: 1, normalCents: 2, minimumCents: 0 });
    expect(result.closest).toEqual([]);
  });

  it('fits a base suggestion exactly at the budget floor', () => {
    const b = bouquet('floor', [size('s1', 'Floor', [line('m')])]);
    const supplies = inventory(supply('m', 100));
    const factors = [factor('regular', '3'), factor('base', '2', false, true)];

    const result = byBudget117('W', 200, [b], supplies, factors, false, []);

    expect(result.fits).toHaveLength(1);
    expect(result.fits[0]).toMatchObject({ suggestedCents: 200, normalCents: 300 });
    expect(result.closest).toEqual([]);
  });

  it('excludes a legacy bouquet whose variant scaling exceeds nine digits and recovers at 499999999', () => {
    const overflow: Model = {
      id: 'overflow',
      name: 'Overflow',
      recipe: [line('m', '500000000')],
      variants: [{ id: 'v2', label: 'Large', multiplier: '2' }],
      active: true,
    };
    const recovered: Model = {
      ...overflow,
      id: 'recovered',
      recipe: [line('m', '499999999')],
    };
    const supplies = inventory(supply('m', 1));
    const factors = [factor('regular', '1')];

    const overflowResult = byBudget117('W', 999_999_999, [fromModel117(overflow)], supplies, factors, false, []);
    const recoveredResult = byBudget117('W', 999_999_999, [fromModel117(recovered)], supplies, factors, false, []);

    expect(overflowResult).toEqual(EMPTY);
    expect(recoveredResult.fits).toHaveLength(2);
    expect(recoveredResult.fits[0]).toMatchObject({ sizeId: 'v2', normalCents: 999_999_998 });
    expect(recoveredResult.fits[1]).toMatchObject({ sizeId: null, normalCents: 499_999_999 });
    expect(recoveredResult.closest).toEqual([]);
  });
  it('orders fits by capped suggested descending even when a cheaper normal exists', () => {
    const cheap = bouquet('cheap', [size('s1', 'Cheap', [line('m1')])]);
    const high = bouquet('high', [size('s1', 'High', [line('m2')])]);
    const supplies = inventory(
      supply('m1', 5500, { applyFactor: false }),
      supply('m2', 1000),
    );
    const factors = [factor('a', '10', false, true), factor('b', '5')];

    const result = byBudget117('W', 6000, [cheap, high], supplies, factors, false, []);

    expect(result).toEqual({
      fits: [
        {
          modelId: 'high',
          sizeId: 's1',
          label: 'High',
          normalCents: 10000,
          minimumCents: 5000,
          suggestedCents: 6000,
          shortfallCents: 0,
          lastSaleCents: null,
        },
        {
          modelId: 'cheap',
          sizeId: 's1',
          label: 'Cheap',
          normalCents: 5500,
          minimumCents: 5500,
          suggestedCents: 5500,
          shortfallCents: 0,
          lastSaleCents: null,
        },
      ],
      closest: [],
    });
  });

  it('keeps catalog order for stable suggested ties', () => {
    const b1 = bouquet('b1', [size('s1', 'One', [line('m')])]);
    const b2 = bouquet('b2', [size('s1', 'Two', [line('m')])]);
    const supplies = inventory(supply('m', 100));
    const factors = [factor('r', '2', false, true)];

    const result = byBudget117('W', 1000, [b1, b2], supplies, factors, false, []);

    expect(result).toEqual({
      fits: [
        {
          modelId: 'b1',
          sizeId: 's1',
          label: 'One',
          normalCents: 200,
          minimumCents: 200,
          suggestedCents: 200,
          shortfallCents: 0,
          lastSaleCents: null,
        },
        {
          modelId: 'b2',
          sizeId: 's1',
          label: 'Two',
          normalCents: 200,
          minimumCents: 200,
          suggestedCents: 200,
          shortfallCents: 0,
          lastSaleCents: null,
        },
      ],
      closest: [],
    });
  });

  it('returns only the three closest offers when none fit, with normal unchanged', () => {
    const b1 = bouquet('b1', [size('s1', 'One', [line('m1')])]);
    const b2 = bouquet('b2', [size('s1', 'Two', [line('m2')])]);
    const b3 = bouquet('b3', [size('s1', 'Three', [line('m3')])]);
    const b4 = bouquet('b4', [size('s1', 'Four', [line('m4')])]);
    const supplies = inventory(
      supply('m1', 100),
      supply('m2', 200),
      supply('m3', 300),
      supply('m4', 400),
    );
    const factors = [factor('r', '2', false, true)];

    const result = byBudget117('W', 50, [b4, b1, b3, b2], supplies, factors, false, []);

    expect(result).toEqual({
      fits: [],
      closest: [
        {
          modelId: 'b1',
          sizeId: 's1',
          label: 'One',
          normalCents: 200,
          minimumCents: 200,
          suggestedCents: 200,
          shortfallCents: 150,
          lastSaleCents: null,
        },
        {
          modelId: 'b2',
          sizeId: 's1',
          label: 'Two',
          normalCents: 400,
          minimumCents: 400,
          suggestedCents: 400,
          shortfallCents: 350,
          lastSaleCents: null,
        },
        {
          modelId: 'b3',
          sizeId: 's1',
          label: 'Three',
          normalCents: 600,
          minimumCents: 600,
          suggestedCents: 600,
          shortfallCents: 550,
          lastSaleCents: null,
        },
      ],
    });
  });

  it('uses the first nonpromo normal reference and ignores promo factors', () => {
    const b = bouquet('promo', [size('s1', 'Promo', [line('m')])]);
    const supplies = inventory(supply('m', 100));
    const factors = [
      factor('promo', '0.5', true),
      factor('r1', '3', false, true),
      factor('r2', '2'),
    ];

    const fits = byBudget117('W', 250, [b], supplies, factors, false, []);
    expect(fits).toEqual({
      fits: [
        {
          modelId: 'promo',
          sizeId: 's1',
          label: 'Promo',
          normalCents: 300,
          minimumCents: 200,
          suggestedCents: 250,
          shortfallCents: 0,
          lastSaleCents: null,
        },
      ],
      closest: [],
    });

    const closest = byBudget117('W', 150, [b], supplies, factors, false, []);
    expect(closest).toEqual({
      fits: [],
      closest: [
        {
          modelId: 'promo',
          sizeId: 's1',
          label: 'Promo',
          normalCents: 300,
          minimumCents: 200,
          suggestedCents: 300,
          shortfallCents: 50,
          lastSaleCents: null,
        },
      ],
    });
  });

  it('finds the newest eligible last sale with workshop, size, model, cancellation and gift filters', () => {
    const target = bouquet('m1', [size('s1', 'Target', [line('m')])]);
    const supplies = inventory(supply('m', 100));
    const factors = [factor('r', '2', false, true)];
    const sales: Sale117[] = [
      sale('W', 100, [option(true, 'm1', 's1', 1000)]),
      sale('W', 800, [option(true, 'm1', 's1', 7000)]),
      sale('W', 900, [option(true, 'm1', 's1', 9000)], true, false),
      sale('W', 800, [option(true, 'm1', 's1', 8000)]),
      sale('W', 1000, [option(true, 'm1', 's1', 10000)], false, true),
      sale('Other', 1100, [option(true, 'm1', 's1', 11000)]),
      sale('W', 1200, [option(false, 'm1', 's1', 12000)]),
      sale('W', 1300, [option(true, 'm1', 's2', 13000)]),
      sale('W', 1400, [option(true, 'm2', 's1', 14000)]),
      sale('W', 1500, [option(true, 'm1', 's1', -1)]),
      sale('W', 1600, [option(true, 'm1', 's1', Number.MAX_SAFE_INTEGER + 1)]),
      sale('W', 1650, [option(true, 'm1', 's1', 1.5)]),
      sale('W', Number.MAX_SAFE_INTEGER + 1, [option(true, 'm1', 's1', 18000)]),
    ];

    const result = byBudget117('W', 1000, [target], supplies, factors, false, sales);

    expect(result).toEqual({
      fits: [
        {
          modelId: 'm1',
          sizeId: 's1',
          label: 'Target',
          normalCents: 200,
          minimumCents: 200,
          suggestedCents: 200,
          shortfallCents: 0,
          lastSaleCents: 7000,
        },
      ],
      closest: [],
    });
  });

  it('retains a zero-value last sale', () => {
    const target = bouquet('m1', [size('s1', 'Target', [line('m')])]);
    const supplies = inventory(supply('m', 100));
    const factors = [factor('r', '2', false, true)];
    const sales = [sale('W', 50, [option(true, 'm1', 's1', 0)])];

    const result = byBudget117('W', 1000, [target], supplies, factors, false, sales);

    expect(result).toEqual({
      fits: [
        {
          modelId: 'm1',
          sizeId: 's1',
          label: 'Target',
          normalCents: 200,
          minimumCents: 200,
          suggestedCents: 200,
          shortfallCents: 0,
          lastSaleCents: 0,
        },
      ],
      closest: [],
    });
  });

  it('skips the whole bouquet for a pending size and recovers after removal or clearing pending', () => {
    const full = bouquet('b', [
      size('s1', 'Uno', [line('m1')]),
      size('s2', 'Dos', [line('m2')]),
    ]);
    const removed = bouquet('b', [size('s1', 'Uno', [line('m1')])]);
    const pendingMap = inventory(
      supply('m1', 100),
      supply('m2', 200, { pending: true }),
    );
    const recoveredMap = inventory(
      supply('m1', 100),
      supply('m2', 200, { pending: false }),
    );
    const factors = [factor('r', '2', false, true)];

    expect(byBudget117('W', 10000, [full], pendingMap, factors, false, [])).toEqual(EMPTY);
    expect(pendingMap.get('m2')?.pending).toBe(true);

    expect(byBudget117('W', 10000, [removed], pendingMap, factors, false, [])).toEqual({
      fits: [
        {
          modelId: 'b',
          sizeId: 's1',
          label: 'Uno',
          normalCents: 200,
          minimumCents: 200,
          suggestedCents: 200,
          shortfallCents: 0,
          lastSaleCents: null,
        },
      ],
      closest: [],
    });

    expect(byBudget117('W', 10000, [full], recoveredMap, factors, false, [])).toEqual({
      fits: [
        {
          modelId: 'b',
          sizeId: 's2',
          label: 'Dos',
          normalCents: 400,
          minimumCents: 400,
          suggestedCents: 400,
          shortfallCents: 0,
          lastSaleCents: null,
        },
        {
          modelId: 'b',
          sizeId: 's1',
          label: 'Uno',
          normalCents: 200,
          minimumCents: 200,
          suggestedCents: 200,
          shortfallCents: 0,
          lastSaleCents: null,
        },
      ],
      closest: [],
    });
  });

  it('uses seasonal material prices only when season is true', () => {
    const b = bouquet('season', [size('s1', 'Season', [line('m')])]);
    const supplies = inventory(supply('m', 100, { seasonPriceCents: 150 }));
    const factors = [factor('r', '2', false, true)];

    expect(byBudget117('W', 1000, [b], supplies, factors, false, [])).toEqual({
      fits: [
        {
          modelId: 'season',
          sizeId: 's1',
          label: 'Season',
          normalCents: 200,
          minimumCents: 200,
          suggestedCents: 200,
          shortfallCents: 0,
          lastSaleCents: null,
        },
      ],
      closest: [],
    });

    expect(byBudget117('W', 1000, [b], supplies, factors, true, [])).toEqual({
      fits: [
        {
          modelId: 'season',
          sizeId: 's1',
          label: 'Season',
          normalCents: 300,
          minimumCents: 300,
          suggestedCents: 300,
          shortfallCents: 0,
          lastSaleCents: null,
        },
      ],
      closest: [],
    });
  });

  it('preserves legacy variant scaling through the adapter', () => {
    const legacy: Model = {
      id: 'legacy',
      name: 'Legacy',
      recipe: [line('m')],
      variants: [
        { id: 'v1', label: 'Small', multiplier: '1' },
        { id: 'v2', label: 'Large', multiplier: '2' },
      ],
      active: true,
    };
    const b = fromModel117(legacy);
    const supplies = inventory(supply('m', 100));
    const factors = [factor('r', '3', false, true)];

    const result = byBudget117('W', 10000, [b], supplies, factors, false, []);

    expect(result).toEqual({
      fits: [
        {
          modelId: 'legacy',
          sizeId: 'v2',
          label: 'Large',
          normalCents: 600,
          minimumCents: 600,
          suggestedCents: 600,
          shortfallCents: 0,
          lastSaleCents: null,
        },
        {
          modelId: 'legacy',
          sizeId: null,
          label: 'Normal',
          normalCents: 300,
          minimumCents: 300,
          suggestedCents: 300,
          shortfallCents: 0,
          lastSaleCents: null,
        },
        {
          modelId: 'legacy',
          sizeId: 'v1',
          label: 'Small',
          normalCents: 300,
          minimumCents: 300,
          suggestedCents: 300,
          shortfallCents: 0,
          lastSaleCents: null,
        },
      ],
      closest: [],
    });
  });

  it('matches sales by exact namespaced ids and keeps empty sizeId away from base null', () => {
    const b = bouquet('m:1', [
      size(null, 'Normal', [line('m')]),
      size('v:1', 'Variant', [line('m', '2')]),
    ]);
    const supplies = inventory(supply('m', 100));
    const factors = [factor('r', '1', false, true)];
    const sales = [
      sale('W', 1000, [option(true, 'm:1', null, 150)]),
      sale('W', 2000, [option(true, 'm:1', '', 999)]),
      sale('W', 3000, [option(true, 'm:1', 'v:1', 250)]),
      sale('W', 4000, [option(true, 'm:1', 'v:1:extra', 999)]),
      sale('W', 5000, [option(true, 'm', 'v:1', 999)]),
    ];

    const result = byBudget117('W', 10000, [b], supplies, factors, false, sales);
    const normal = result.fits.find((o) => o.sizeId === null);
    const variant = result.fits.find((o) => o.sizeId === 'v:1');
    expect(normal?.lastSaleCents).toBe(150);
    expect(variant?.lastSaleCents).toBe(250);
  });

  it('fails closed for whitespace regular factor ids and accepts fractional quantities', () => {
    const supplies = inventory(supply('m', 100));
    const base = factor('r', '1', false, true);
    const valid = bouquet('valid', [size('s1', 'Valid', [line('m')])]);

    expect(
      byBudget117('W', 1000, [valid], supplies, [base, factor('   ', '2')], false, []),
    ).toEqual(EMPTY);

    const half = bouquet('half', [size('s1', 'Half', [line('m', '0.5')])]);
    const oneAndHalf = bouquet('oneAndHalf', [
      size('s1', 'One and half', [line('m', '1.5')]),
    ]);
    const halfResult = byBudget117('W', 1000, [half], supplies, [base], false, []);
    const oneAndHalfResult = byBudget117('W', 1000, [oneAndHalf], supplies, [base], false, []);

    expect(halfResult).not.toEqual(EMPTY);
    expect(oneAndHalfResult).not.toEqual(EMPTY);
    expect(halfResult.fits).toHaveLength(1);
    expect(oneAndHalfResult.fits).toHaveLength(1);
    expect(halfResult.fits[0]?.normalCents).toBe(50);
    expect(oneAndHalfResult.fits[0]?.normalCents).toBe(150);
  });
  it('fails closed for invalid workshop, amount and regular factors', () => {
    const b = bouquet('valid', [size('s1', 'Valid', [line('m')])]);
    const supplies = inventory(supply('m', 100));
    const okFactors = [factor('r', '2', false, true)];

    expect(byBudget117('W', 1000, [b], supplies, okFactors, false, []).fits).toHaveLength(1);

    for (const workshop of ['', '   ']) {
      expect(byBudget117(workshop, 1000, [b], supplies, okFactors, false, [])).toEqual(EMPTY);
    }

    const invalidAmounts = [
      0,
      -1,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.MAX_SAFE_INTEGER + 1,
    ];
    for (const amount of invalidAmounts) {
      expect(byBudget117('W', amount, [b], supplies, okFactors, false, [])).toEqual(EMPTY);
    }

    expect(byBudget117('W', 1000, [b], supplies, [], false, [])).toEqual(EMPTY);
    expect(
      byBudget117(
        'W',
        1000,
        [b],
        supplies,
        [factor('promoOnly', '2', true, true)],
        false,
        [],
      ),
    ).toEqual(EMPTY);

    for (const multiplier of ['0', '-1', 'abc', '']) {
      expect(
        byBudget117(
          'W',
          1000,
          [b],
          supplies,
          [factor('bad', multiplier, false, true)],
          false,
          [],
        ),
      ).toEqual(EMPTY);
    }

    expect(
      byBudget117(
        'W',
        1000,
        [b],
        supplies,
        [factor('dup', '2', false, true), factor('dup', '3')],
        false,
        [],
      ),
    ).toEqual(EMPTY);
  });
});
