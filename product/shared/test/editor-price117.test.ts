import { describe, expect, it } from 'vitest';
import { editorPrice117 } from '../src/domain/editor-price117';
import type { Factor, QuoteLine } from '../src/domain/pricing';

const factor = (id: string, multiplier: string, isBase = false, isPromo = false): Factor => ({
  id,
  label: id,
  multiplier,
  isBase,
  ...(isPromo ? { isPromo: true } : {}),
});

const material = (
  over: {
    qty?: string;
    packagePriceCents?: number;
    unitsPerPackage?: number;
    presentationMissing?: true;
  } = {},
): QuoteLine => ({
  type: 'material',
  measure: 'unidad',
  qty: over.qty ?? '1',
  packagePriceCents: over.packagePriceCents ?? 1000,
  unitsPerPackage: over.unitsPerPackage ?? 1,
  applyFactor: true,
  ...(over.presentationMissing === true ? { presentationMissing: true as const } : {}),
});

const adjustment = (amountCents: number): QuoteLine => ({
  type: 'ajuste',
  amountCents,
  applyFactor: true,
});

const regularFactors: readonly Factor[] = [
  factor('a', '2'),
  factor('b', '1.5', true),
];
it('prices a 10000 cent line with typed final', () => {
  const factors: readonly Factor[] = [
    factor('a', '2.6', true),
    factor('b', '1.8'),
    factor('c', '1.75'),
  ];

  expect(editorPrice117([material({ packagePriceCents: 10000 })], factors, null, { kind: 'fixed', cents: 17000, source: 'typed' }, 'ready')).toMatchObject({
    normalCents: 26000,
    minimumCents: 17500,
    priceCents: 17000,
    reasonSuggested: true,
    canAccept: true,
  });

  expect(editorPrice117([material({ packagePriceCents: 10000 })], factors, null, { kind: 'fixed', cents: 0, source: 'typed' }, 'ready')).toBeNull();
  expect(editorPrice117([material({ packagePriceCents: 10000 })], factors, null, { kind: 'fixed', cents: -1, source: 'typed' }, 'ready')).toBeNull();
  expect(editorPrice117([material({ packagePriceCents: 10000 })], factors, null, { kind: 'fixed', cents: 17000, source: 'typed', reason: 'r'.repeat(501) }, 'ready')).toBeNull();
});
describe('editor-price117', () => {
  it('zeros a reordered first factor', () => {
    const factors: readonly Factor[] = [factor('y', '0.4'), factor('x', '2')];
    const lines = [material({ packagePriceCents: 1 })];
    expect(editorPrice117(lines, factors, 1, { kind: 'auto' }, 'ready')).toBeNull();
    expect(editorPrice117(lines, factors, 1, { kind: 'rule', id: 'x' }, 'ready')).toMatchObject({ normalCents: 0, priceCents: 2, canAccept: true });
    expect(editorPrice117(lines, factors, 1, { kind: 'fixed', cents: 5, source: 'typed' }, 'ready')).toMatchObject({ normalCents: 0, priceCents: 5, canAccept: true });
    expect(editorPrice117([adjustment(0)], factors, 1, { kind: 'fixed', cents: 5, source: 'typed' }, 'ready')).toBeNull();
  });
  it('handles package unit rounding and auto budgeting', () => {
    expect(editorPrice117([material({ packagePriceCents: 1 })], [factor('x', '2'), factor('y', '0.4')], 1, { kind: 'auto' }, 'ready')).toMatchObject({ normalCents: 2, minimumCents: 0, priceCents: 1 });
    expect(editorPrice117([material({ packagePriceCents: 1 })], [factor('x', '2'), factor('y', '0.4')], 1, { kind: 'rule', id: 'y' }, 'ready')).toBeNull();
    expect(editorPrice117([material({ packagePriceCents: 1, unitsPerPackage: 3 })], [factor('x', '3')], null, { kind: 'auto' }, 'ready')).toMatchObject({ normalCents: 1, costCents: 0 });
  });
  it('suggests reasons for typed and auto override decisions', () => {
    const lines: readonly QuoteLine[] = [{ type: 'material', measure: 'unidad', qty: '1', packagePriceCents: 4, unitsPerPackage: 3, applyFactor: false }];
    expect(editorPrice117(lines, regularFactors, null, { kind: 'fixed', cents: 1, source: 'typed' }, 'ready')).toMatchObject({ priceCents: 1, reasonSuggested: true, canAccept: true });
    expect(editorPrice117(lines, regularFactors, null, { kind: 'auto' }, 'ready')).toMatchObject({ reasonSuggested: true, canAccept: true });
    expect(editorPrice117(lines, regularFactors, null, { kind: 'auto', reason: 'test' }, 'ready')).toMatchObject({ canAccept: true });
  });
  it('rejects a rule intent whose id belongs to a promo factor', () => {
    expect(editorPrice117([material()], [factor('p', '2'), factor('p', '1', false, true)], null, { kind: 'rule', id: 'p' }, 'ready')).toBeNull();
  });
  it('accepts fixed discounts even when no reason is supplied', () => {
    const optionA: readonly QuoteLine[] = [material({ packagePriceCents: 500 })];
    const optionB: readonly QuoteLine[] = [material({ packagePriceCents: 500 })];
    expect(editorPrice117(optionA, regularFactors, null, { kind: 'fixed', cents: 500, source: 'discount', reason: 'ok' }, 'ready')?.canAccept).toBe(true);
    expect(editorPrice117(optionB, regularFactors, null, { kind: 'fixed', cents: 500, source: 'discount' }, 'ready')?.canAccept).toBe(true);
    expect(editorPrice117(optionA, regularFactors, null, { kind: 'fixed', cents: 500, source: 'discount', reason: 'ok' }, 'ready')?.canAccept).toBe(true);
  });
  it('rounds material plus unfactored adjustment and uses minimum budget for auto', () => {
    expect(editorPrice117([material({ qty: '1.25', packagePriceCents: 1001, unitsPerPackage: 4 }), { type: 'ajuste', amountCents: 101, applyFactor: false }], regularFactors, 570, { kind: 'auto' }, 'ready')).toMatchObject({ priceCents: 570, normalCents: 727, minimumCents: 570, costCents: 414 });
  });
  it('flags typed fixed below minimum and falls back to normal for low auto budget', () => {
    expect(editorPrice117([material()], regularFactors, null, { kind: 'fixed', cents: 2000, source: 'typed' }, 'ready')).toMatchObject({ priceCents: 2000, normalCents: 2000, minimumCents: 1500, costCents: 1000, reasonSuggested: false, canAccept: true });
    expect(editorPrice117([material({ qty: '2' })], regularFactors, null, { kind: 'fixed', cents: 2000, source: 'typed' }, 'ready')).toMatchObject({ priceCents: 2000, normalCents: 4000, minimumCents: 3000, costCents: 2000, reasonSuggested: true, canAccept: true });
    expect(editorPrice117([material({ qty: '2' })], regularFactors, 1800, { kind: 'auto' }, 'ready')).toMatchObject({ priceCents: 4000, normalCents: 4000, minimumCents: 3000, costCents: 2000, reasonSuggested: false, canAccept: true });
  });
  it('returns null when the selected rule is promo and another rule is regular', () => {
    const factors: readonly Factor[] = [factor('a', '2', false, true), factor('b', '1.5', true)];
    expect(editorPrice117([material()], factors, 1800, { kind: 'rule', id: 'a' }, 'ready')).toBeNull();
  });
  it('computes exact cents, filters promo, and uses first regular as normal', () => {
    const factors: readonly Factor[] = [
      factor('promo', '0.5', false, true),
      ...regularFactors,
    ];
    expect(
      editorPrice117([material()], factors, 1800, { kind: 'auto' }, 'ready'),
    ).toEqual({
      priceCents: 1800,
      normalCents: 2000,
      minimumCents: 1500,
      costCents: 1000,
      reasonSuggested: false,
      canAccept: true,
    });
  });

  it('auto falls back to normal below minimum or above normal', () => {
    const lines: readonly QuoteLine[] = [material()];
    expect(
      editorPrice117(lines, regularFactors, 1200, { kind: 'auto' }, 'ready')
        ?.priceCents,
    ).toBe(2000);
    expect(
      editorPrice117(lines, regularFactors, 2500, { kind: 'auto' }, 'ready')
        ?.priceCents,
    ).toBe(2000);
  });

  it('recalculates from scratch when the recipe changes', () => {
    expect(
      editorPrice117([material()], regularFactors, 5000, { kind: 'auto' }, 'ready'),
    ).toMatchObject({
      priceCents: 2000,
      normalCents: 2000,
      minimumCents: 1500,
      costCents: 1000,
    });
    expect(
      editorPrice117(
        [material({ qty: '2' })],
        regularFactors,
        5000,
        { kind: 'auto' },
        'ready',
      ),
    ).toMatchObject({
      priceCents: 4000,
      normalCents: 4000,
      minimumCents: 3000,
      costCents: 2000,
    });
  });

  it('auto and rule intents produce different exact prices', () => {
    const lines: readonly QuoteLine[] = [material()];
    expect(
      editorPrice117(lines, regularFactors, 1800, { kind: 'auto' }, 'ready')
        ?.priceCents,
    ).toBe(1800);
    expect(
      editorPrice117(
        lines,
        regularFactors,
        1800,
        { kind: 'rule', id: 'a' },
        'ready',
      )?.priceCents,
    ).toBe(2000);
    expect(
      editorPrice117(
        lines,
        regularFactors,
        1800,
        { kind: 'rule', id: 'b' },
        'ready',
      )?.priceCents,
    ).toBe(1500);
  });

  it('rule selection is independent of factor order while normal follows first regular', () => {
    const a = factor('a', '2');
    const b = factor('b', '1.5', true);
    const ordered: Factor[] = [a, b];
    const reversed: Factor[] = [b, a];
    const lines: readonly QuoteLine[] = [material()];

    expect(
      editorPrice117(
        lines,
        ordered,
        1800,
        { kind: 'rule', id: 'a' },
        'ready',
      )?.priceCents,
    ).toBe(2000);
    expect(
      editorPrice117(
        lines,
        reversed,
        1800,
        { kind: 'rule', id: 'a' },
        'ready',
      )?.priceCents,
    ).toBe(2000);
    expect(
      editorPrice117(lines, ordered, 1800, { kind: 'auto' }, 'ready')
        ?.normalCents,
    ).toBe(2000);
    expect(
      editorPrice117(lines, reversed, 1800, { kind: 'auto' }, 'ready')
        ?.normalCents,
    ).toBe(1500);
    expect(ordered.map((f) => f.id)).toEqual(['a', 'b']);
    expect(reversed.map((f) => f.id)).toEqual(['b', 'a']);
  });

  it('fixed preserves cents equal to normal without requiring a reason', () => {
    expect(
      editorPrice117(
        [material()],
        regularFactors,
        null,
        { kind: 'fixed', cents: 2000, source: 'typed', reason: null },
        'ready',
      ),
    ).toEqual({
      priceCents: 2000,
      normalCents: 2000,
      minimumCents: 1500,
      costCents: 1000,
      reasonSuggested: false,
      canAccept: true,
    });
  });

  it('fixed below minimum suggests a nonblank trimmed reason even when typed', () => {
    const lines: readonly QuoteLine[] = [material()];
    expect(
      editorPrice117(
        lines,
        regularFactors,
        1800,
        { kind: 'fixed', cents: 1400, source: 'typed', reason: null },
        'ready',
      ),
    ).toMatchObject({
      priceCents: 1400,
      reasonSuggested: true,
      canAccept: true,
    });
    expect(
      editorPrice117(
        lines,
        regularFactors,
        1800,
        { kind: 'fixed', cents: 1400, source: 'typed', reason: '   ' },
        'ready',
      ),
    ).toMatchObject({
      priceCents: 1400,
      reasonSuggested: true,
      canAccept: true,
    });
    expect(
      editorPrice117(
        lines,
        regularFactors,
        1800,
        { kind: 'fixed', cents: 1400, source: 'typed', reason: ' ajuste manual ' },
        'ready',
      ),
    ).toMatchObject({
      priceCents: 1400,
      reasonSuggested: true,
      canAccept: true,
    });
  });

  it('discount and promo reasons are suggested even above minimum', () => {
    const lines: readonly QuoteLine[] = [material()];
    expect(
      editorPrice117(
        lines,
        regularFactors,
        1800,
        { kind: 'fixed', cents: 2000, source: 'discount', reason: null },
        'ready',
      ),
    ).toMatchObject({ reasonSuggested: true, canAccept: true });
    expect(
      editorPrice117(
        lines,
        regularFactors,
        1800,
        { kind: 'fixed', cents: 2000, source: 'discount', reason: '  descuento  ' },
        'ready',
      ),
    ).toMatchObject({ reasonSuggested: true, canAccept: true });
    expect(
      editorPrice117(
        lines,
        regularFactors,
        1800,
        { kind: 'fixed', cents: 2000, source: 'promo' },
        'ready',
      ),
    ).toMatchObject({ reasonSuggested: true, canAccept: true });
  });

  it('restores auto after explicit fixed without stored state', () => {
    const lines: readonly QuoteLine[] = [material()];
    const before = editorPrice117(
      lines,
      regularFactors,
      1800,
      { kind: 'auto' },
      'ready',
    );
    const fixed = editorPrice117(
      lines,
      regularFactors,
      1800,
      { kind: 'fixed', cents: 1400, source: 'typed', reason: 'manual' },
      'ready',
    );
    const after = editorPrice117(
      lines,
      regularFactors,
      1800,
      { kind: 'auto' },
      'ready',
    );

    expect(before?.priceCents).toBe(1800);
    expect(fixed?.priceCents).toBe(1400);
    expect(after).toEqual(before);
  });

  it('returns null for pending and stale statuses', () => {
    const lines: readonly QuoteLine[] = [material()];
    const intent = { kind: 'auto' } as const;
    expect(
      editorPrice117(lines, regularFactors, 1800, intent, 'pending'),
    ).toBeNull();
    expect(
      editorPrice117(lines, regularFactors, 1800, intent, 'stale'),
    ).toBeNull();
  });

  it('returns null on totals overflow without throwing', () => {
    const huge: QuoteLine = {
      type: 'material',
      measure: 'unidad',
      qty: '999999999',
      packagePriceCents: Number.MAX_SAFE_INTEGER,
      unitsPerPackage: 1,
      applyFactor: true,
    };
    const factors: readonly Factor[] = [factor('x', '2', true)];

    expect(
      editorPrice117([huge], factors, null, { kind: 'auto' }, 'ready'),
    ).toBeNull();
  });

  it('returns null for invalid recipes, factors, amounts, materials, adjustments, and missing rule ids', () => {
    type Case = {
      readonly name: string;
      readonly run: () => ReturnType<typeof editorPrice117>;
    };

    const invalid: readonly Case[] = [
      {
        name: 'empty recipe',
        run: () =>
          editorPrice117([], regularFactors, 1800, { kind: 'auto' }, 'ready'),
      },
      {
        name: 'only promo factors',
        run: () =>
          editorPrice117(
            [material()],
            [factor('promo', '0.5', false, true)],
            1800,
            { kind: 'auto' },
            'ready',
          ),
      },
      {
        name: 'blank regular id',
        run: () =>
          editorPrice117(
            [material()],
            [factor('   ', '2', true)],
            1800,
            { kind: 'auto' },
            'ready',
          ),
      },
      {
        name: 'duplicate regular id',
        run: () =>
          editorPrice117(
            [material()],
            [factor('a', '2'), factor('a', '1.5')],
            1800,
            { kind: 'auto' },
            'ready',
          ),
      },
      {
        name: 'invalid multiplier',
        run: () =>
          editorPrice117(
            [material()],
            [factor('a', 'abc', true)],
            1800,
            { kind: 'auto' },
            'ready',
          ),
      },
      {
        name: 'zero regular price',
        run: () =>
          editorPrice117(
            [material()],
            [factor('a', '0', true)],
            1800,
            { kind: 'auto' },
            'ready',
          ),
      },
      {
        name: 'zero cost',
        run: () =>
          editorPrice117(
            [adjustment(0)],
            regularFactors,
            1800,
            { kind: 'auto' },
            'ready',
          ),
      },
      {
        name: 'missing presentation',
        run: () =>
          editorPrice117(
            [material({ presentationMissing: true })],
            regularFactors,
            1800,
            { kind: 'auto' },
            'ready',
          ),
      },
      {
        name: 'zero package price',
        run: () =>
          editorPrice117(
            [material({ packagePriceCents: 0 })],
            regularFactors,
            1800,
            { kind: 'auto' },
            'ready',
          ),
      },
      {
        name: 'zero units per package',
        run: () =>
          editorPrice117(
            [material({ unitsPerPackage: 0 })],
            regularFactors,
            1800,
            { kind: 'auto' },
            'ready',
          ),
      },
      {
        name: 'zero qty',
        run: () =>
          editorPrice117(
            [material({ qty: '0' })],
            regularFactors,
            1800,
            { kind: 'auto' },
            'ready',
          ),
      },
      {
        name: 'too many qty decimals',
        run: () =>
          editorPrice117(
            [material({ qty: '1.12345678' })],
            regularFactors,
            1800,
            { kind: 'auto' },
            'ready',
          ),
      },
      {
        name: 'negative adjustment',
        run: () =>
          editorPrice117(
            [adjustment(-1)],
            regularFactors,
            1800,
            { kind: 'auto' },
            'ready',
          ),
      },
      {
        name: 'negative budget',
        run: () =>
          editorPrice117(
            [material()],
            regularFactors,
            -1,
            { kind: 'auto' },
            'ready',
          ),
      },
      {
        name: 'zero fixed cents',
        run: () =>
          editorPrice117(
            [material()],
            regularFactors,
            1800,
            { kind: 'fixed', cents: 0, source: 'typed' },
            'ready',
          ),
      },
      {
        name: 'unsafe fixed cents',
        run: () =>
          editorPrice117(
            [material()],
            regularFactors,
            1800,
            {
              kind: 'fixed',
              cents: Number.MAX_SAFE_INTEGER + 1,
              source: 'typed',
            },
            'ready',
          ),
      },
      {
        name: 'unknown rule id',
        run: () =>
          editorPrice117(
            [material()],
            regularFactors,
            1800,
            { kind: 'rule', id: 'missing' },
            'ready',
          ),
      },
    ];

    for (const c of invalid) {
      expect(c.run()).toBeNull();
    }
  });
});
