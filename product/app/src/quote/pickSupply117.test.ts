import { describe, expect, it } from 'vitest';
import { type Supply117 } from '../../../shared/src/domain/bouquet-size117';
import { editorPrice117 } from '../../../shared/src/domain/editor-price117';
import { changePair117 } from '../../../shared/src/domain/quote-options117';
import { type Scope117 } from '../../../shared/src/domain/recipe-edit117';
import { open117, sameCatalog117 } from './openEditor117';
import { findSupplies117, insertSupply117, type Choice117 } from './pickSupply117';

type Catalog = Parameters<typeof open117>[0];
type Binding = NonNullable<ReturnType<typeof open117>>;
type Part = NonNullable<Binding['pair']['parts'][number]>;
type Intent = Part['intent'];

function initialScope(overrides: Partial<Scope117> = {}): Scope117 {
  return { workshop: 'w', session: 's', proposal: 'p', option: 'o', revision: 0, ...overrides };
}

function makeCtx(entries: ReadonlyArray<readonly [string, Supply117]> = [], season = false): Catalog {
  return {
    key: 'k',
    data: {
      workshop: 'w',
      sessionKey: 's',
      dateLabel: 'Hoy',
      save: 'local',
      feed: { today: [], drafts: [], waiting: [], review: [], pending: 0 },
      season,
      sales: [],
      supplies: new Map(entries),
      bouquets: [],
      factors: [{ id: 'p', label: 'Base', multiplier: '2.6', isBase: true }],
    },
  };
}

function makeSupply(overrides: Partial<Supply117> = {}): Supply117 {
  return {
    id: 'flor1',
    name: 'Rosa',
    kind: 'flor',
    recipeUnit: 'pieza',
    active: true,
    applyFactor: true,
    packagePriceCents: 200,
    seasonPriceCents: 300,
    unitsPerPackage: 2,
    synonyms: [],
    ...overrides,
  };
}

function openFor(ctx: Catalog, scope: Scope117 = initialScope()): Binding {
  const opened = open117(ctx, scope, {
    workshop: 'w',
    session: 's',
    catalogKey: 'k',
    pick: { kind: 'start' },
    amountCents: null,
    priceCents: null,
  });
  if (!opened) throw new Error('open117 returned null');
  return opened;
}

function choiceFor(supply: Supply117, scope: Scope117, catalogKey = 'k'): Choice117 {
  return {
    scope,
    catalogKey,
    id: supply.id,
    name: supply.name,
    kind: supply.kind,
    recipeUnit: supply.recipeUnit,
    packagePriceCents: supply.packagePriceCents,
    unitsPerPackage: supply.unitsPerPackage,
    seasonApplied: false,
    applyFactor: supply.applyFactor,
  };
}

function onlyChoice(list: readonly Choice117[] | null): Choice117 {
  if (!list) throw new Error('expected choices');
  const [choice] = list;
  if (!choice) throw new Error('expected a choice');
  return choice;
}

function firstPart(binding: Binding): Part {
  const [part] = binding.pair.parts;
  if (!part) throw new Error('expected part');
  return part;
}

function onlyRow(binding: Binding): { id: string; line: Part['recipe']['rows'][number]['line'] } {
  const [row] = firstPart(binding).recipe.rows;
  if (!row) throw new Error('expected row');
  return row;
}

function priceOf(binding: Binding, partIndex = 0): number | undefined {
  const part = binding.pair.parts[partIndex];
  if (!part) throw new Error('expected part');
  return editorPrice117(
    part.recipe.rows.map(row => row.line),
    binding.pair.factors,
    binding.pair.budget,
    part.intent,
    part.status,
  )?.priceCents;
}

function patchRowLine(binding: Binding, rowId: string, patch: Record<string, unknown>): Binding {
  return {
    ...binding,
    pair: {
      ...binding.pair,
      parts: binding.pair.parts.map(part => ({
        ...part,
        recipe: {
          ...part.recipe,
          rows: part.recipe.rows.map(row =>
            row.id === rowId ? { ...row, line: { ...row.line, ...patch } } : row,
          ),
        },
      })),
    },
  } as unknown as Binding;
}

describe('pickSupply117', () => {
  it('finds a normalized choice, inserts qty 1 at 260, increments, and preserves fractions', () => {
    const ctx = makeCtx([['flor1', makeSupply()]]);
    const opened = openFor(ctx);
    const expected = opened.pair.scope;

    const choices = findSupplies117(opened, ctx, expected, '  ROSA ');
    expect(choices).not.toBeNull();
    const choice = onlyChoice(choices);
    expect(choice).toMatchObject({
      scope: expected,
      catalogKey: 'k',
      id: 'flor1',
      name: 'Rosa',
      kind: 'flor',
      recipeUnit: 'pieza',
      packagePriceCents: 200,
      unitsPerPackage: 2,
      seasonApplied: false,
      applyFactor: true,
    });
    expect(choice.scope).toBe(expected);

    expect(firstPart(opened).recipe.rows).toHaveLength(0);
    const next = insertSupply117(opened, ctx, choice, 'r1');
    expect(next).not.toBeNull();
    if (!next) throw new Error('expected insert');
    expect(next).not.toBe(opened);
    expect(next.pair).not.toBe(opened.pair);
    expect(next.pair.scope).not.toBe(expected);
    expect(next.pair.scope.revision).toBe(expected.revision + 1);
    expect(firstPart(opened).recipe.rows).toHaveLength(0);
    expect(firstPart(next).recipe.rows).toHaveLength(1);
    expect(onlyRow(next).id).toBe('r1');
    expect(onlyRow(next).line.qty).toBe('1');
    expect(priceOf(next)).toBe(260);

    expect(insertSupply117(next, ctx, choice, 'r-stale')).toBeNull();
    const nextChoice = onlyChoice(findSupplies117(next, ctx, next.pair.scope, 'rosa'));
    expect(insertSupply117(next, ctx, nextChoice, 'r1')).toBeNull();
    const again = insertSupply117(next, ctx, nextChoice, 'r2');
    expect(again).not.toBeNull();
    if (!again) throw new Error('expected increment');
    expect(again.pair.scope).not.toBe(next.pair.scope);
    expect(again.pair.scope.revision).toBe(next.pair.scope.revision + 1);
    expect(firstPart(again).recipe.rows).toHaveLength(1);
    expect(onlyRow(again).id).toBe('r1');
    expect(onlyRow(again).line.qty).toBe('2');
    expect(priceOf(again)).toBe(520);
    expect(priceOf(next)).toBe(260);
    expect(firstPart(next).recipe.rows).toHaveLength(1);

    const againChoice = onlyChoice(findSupplies117(again, ctx, again.pair.scope, 'rosa'));
    const fractionalPair = changePair117(again.pair, again.pair.scope, {
      kind: 'recipe',
      change: { kind: 'set', id: onlyRow(again).id, qty: '1.5' },
    });
    expect(fractionalPair).not.toBeNull();
    if (!fractionalPair) throw new Error('expected fractional pair');
    expect(fractionalPair.scope).not.toBe(again.pair.scope);
    expect(fractionalPair.scope.revision).toBe(again.pair.scope.revision + 1);

    const fractional: Binding = { ...again, pair: fractionalPair };
    expect(insertSupply117(fractional, ctx, againChoice, 'r-stale-2')).toBeNull();
    expect(priceOf(fractional)).toBe(390);
    const fractionalChoice = onlyChoice(findSupplies117(fractional, ctx, fractional.pair.scope, 'rosa'));
    const plusOne = insertSupply117(fractional, ctx, fractionalChoice, 'r3');
    expect(plusOne).not.toBeNull();
    if (!plusOne) throw new Error('expected fractional increment');
    expect(plusOne.pair.scope).not.toBe(fractional.pair.scope);
    expect(plusOne.pair.scope.revision).toBe(fractional.pair.scope.revision + 1);
    expect(firstPart(plusOne).recipe.rows).toHaveLength(1);
    expect(onlyRow(plusOne).id).toBe('r1');
    expect(onlyRow(plusOne).line.qty).toBe('2.5');
    expect(priceOf(plusOne)).toBe(650);
    expect(priceOf(fractional)).toBe(390);
    expect(insertSupply117(plusOne, ctx, fractionalChoice, 'r-stale-3')).toBeNull();
  });

  it('preserves typed map, manual intent, and second part on fresh add and increment', () => {
    const ctx = makeCtx([['flor1', makeSupply()]]);
    const opened = openFor(ctx);
    const expected = opened.pair.scope;
    const choice = onlyChoice(findSupplies117(opened, ctx, expected, 'rosa'));
    const manualIntent: Intent = { kind: 'fixed', source: 'typed', cents: 700, reason: 'x' };
    const basePart = firstPart(opened);

    const manual: Binding = {
      ...opened,
      typed: new Map([[basePart.id, '7.00']]),
      pair: {
        ...opened.pair,
        parts: [
          { ...basePart, intent: manualIntent },
          {
            ...basePart,
            id: 'part-2',
            recipe: {
              ...basePart.recipe,
              scope: { ...basePart.recipe.scope, option: 'part-2' },
              rows: [],
            },
            intent: manualIntent,
          },
        ],
      },
    };
    const secondBefore = manual.pair.parts[1];
    if (!secondBefore) throw new Error('expected second part');

    const first = insertSupply117(manual, ctx, choice, 'r-manual');
    expect(first).not.toBeNull();
    if (!first) throw new Error('expected manual insert');
    expect(first.pair.scope).not.toBe(manual.pair.scope);
    expect(first.pair.scope.revision).toBe(manual.pair.scope.revision + 1);
    expect(Array.from(first.typed.entries())).toEqual([[basePart.id, '7.00']]);
    expect(first.pair.parts).toHaveLength(2);
    expect(firstPart(first).id).toBe(basePart.id);
    expect(firstPart(first).intent).toEqual(manualIntent);
    expect(firstPart(first).recipe.rows).toHaveLength(1);
    expect(onlyRow(first).id).toBe('r-manual');
    expect(onlyRow(first).line.qty).toBe('1');
    expect(priceOf(first)).toBe(700);
    const secondAfter = first.pair.parts[1];
    if (!secondAfter) throw new Error('expected preserved second part');
    expect(secondAfter).toEqual(secondBefore);
    expect(secondAfter.recipe.scope.option).toBe('part-2');

    expect(insertSupply117(first, ctx, choice, 'r-manual-stale')).toBeNull();
    const firstChoice = onlyChoice(findSupplies117(first, ctx, first.pair.scope, 'rosa'));
    const again = insertSupply117(first, ctx, firstChoice, 'r-manual-2');
    expect(again).not.toBeNull();
    if (!again) throw new Error('expected manual increment');
    expect(again.pair.scope).not.toBe(first.pair.scope);
    expect(again.pair.scope.revision).toBe(first.pair.scope.revision + 1);
    expect(Array.from(again.typed.entries())).toEqual([[basePart.id, '7.00']]);
    expect(again.pair.parts).toHaveLength(2);
    expect(firstPart(again).intent).toEqual(manualIntent);
    expect(firstPart(again).recipe.rows).toHaveLength(1);
    expect(onlyRow(again).id).toBe('r-manual');
    expect(onlyRow(again).line.qty).toBe('2');
    expect(priceOf(again)).toBe(700);
    const secondAgain = again.pair.parts[1];
    if (!secondAgain) throw new Error('expected second part after increment');
    expect(secondAgain).toEqual(secondBefore);
    expect(secondAgain.recipe.scope.option).toBe('part-2');
    expect(firstPart(manual).recipe.rows).toHaveLength(0);
    expect(insertSupply117(again, ctx, firstChoice, 'r-manual-stale-2')).toBeNull();
  });

  it('normalizes accents, ignores synonyms, keeps map order, and filters invalid supplies', () => {
    const entries: ReadonlyArray<readonly [string, Supply117]> = [
      ['b', makeSupply({ id: 'b', name: 'Rosa Blanca', synonyms: ['peonia'] })],
      ['pending', makeSupply({ id: 'pending', name: 'Rosa Pending', pending: true })],
      ['inactive', makeSupply({ id: 'inactive', name: 'Rosa Inactive', active: false })],
      ['zero', makeSupply({ id: 'zero', name: 'Rosa Zero', packagePriceCents: 0 })],
      ['neg', makeSupply({ id: 'neg', name: 'Rosa Neg', packagePriceCents: -100 })],
      ['units0', makeSupply({ id: 'units0', name: 'Rosa Units0', unitsPerPackage: 0 })],
      ['unitsNeg', makeSupply({ id: 'unitsNeg', name: 'Rosa UnitsNeg', unitsPerPackage: -2 })],
      ['accent', makeSupply({ id: 'accent', name: 'Peonía', synonyms: ['rosa'] })],
      ['a', makeSupply({ id: 'a', name: 'Rosa Roja' })],
    ];
    const ctx = makeCtx(entries);
    const opened = openFor(ctx);
    const expected = opened.pair.scope;

    expect(findSupplies117(opened, ctx, expected, '  ROSA ')?.map(c => c.id)).toEqual(['b', 'a']);
    expect(findSupplies117(opened, ctx, expected, '  PEONÍA ')?.map(c => c.id)).toEqual(['accent']);
    expect(findSupplies117(opened, ctx, expected, 'peonia')?.map(c => c.id)).toEqual(['accent']);
    expect(findSupplies117(opened, ctx, expected, 'zzz')).toEqual([]);
  });

  it('accepts active seasonal price with zero base, excludes off season and zero seasonal price', () => {
    const seasonalSupply = makeSupply({ packagePriceCents: 0, seasonPriceCents: 300, unitsPerPackage: 2 });
    const winterCtx = makeCtx([['flor1', seasonalSupply]], true);
    const seasonOpened = openFor(winterCtx);
    const seasonChoices = findSupplies117(seasonOpened, winterCtx, seasonOpened.pair.scope, 'rosa');
    expect(seasonChoices).not.toBeNull();
    const seasonChoice = onlyChoice(seasonChoices);
    const inserted = insertSupply117(seasonOpened, winterCtx, seasonChoice, 'r1');
    expect(inserted).not.toBeNull();
    if (!inserted) throw new Error('expected insert');
    expect(priceOf(inserted)).toBe(390);

    const offCtx = makeCtx([['flor1', seasonalSupply]]);
    const offOpened = openFor(offCtx);
    expect(findSupplies117(offOpened, offCtx, offOpened.pair.scope, 'rosa')).toEqual([]);

    const zeroSeasonSupply = makeSupply({ packagePriceCents: 200, seasonPriceCents: 0 });
    const zeroCtx = makeCtx([['flor1', zeroSeasonSupply]], true);
    const zeroOpened = openFor(zeroCtx);
    expect(findSupplies117(zeroOpened, zeroCtx, zeroOpened.pair.scope, 'rosa')).toEqual([]);
  });

  it('accumulates fractional patched quantities with refreshed scope and rejects overflowing add', () => {
    const ctx = makeCtx([['flor1', makeSupply()]]);
    const opened = openFor(ctx);
    const choice = onlyChoice(findSupplies117(opened, ctx, opened.pair.scope, 'rosa'));
    const one = insertSupply117(opened, ctx, choice, 'r1');
    expect(one).not.toBeNull();
    if (!one) throw new Error('expected insert');
    expect(onlyRow(one).line.qty).toBe('1');

    const patched = patchRowLine(one, 'r1', { qty: '1.2345678' });
    const refreshed = onlyChoice(findSupplies117(patched, ctx, patched.pair.scope, 'rosa'));
    const added = insertSupply117(patched, ctx, refreshed, 'r2');
    expect(added).not.toBeNull();
    if (!added) throw new Error('expected add');
    expect(onlyRow(added).line.qty).toBe('2.2345678');
    expect(onlyRow(patched).line.qty).toBe('1.2345678');
    expect(onlyRow(one).line.qty).toBe('1');

    const nearLimit = patchRowLine(one, 'r1', { qty: '9998.0000001' });
    const limitChoice = onlyChoice(findSupplies117(nearLimit, ctx, nearLimit.pair.scope, 'rosa'));
    expect(insertSupply117(nearLimit, ctx, limitChoice, 'r3')).toBeNull();
  });

  it('uses season price and rejects stale or forged season choices', () => {
    const ctx = makeCtx([['flor1', makeSupply()]]);
    const winterCtx = makeCtx([['flor1', makeSupply()]], true);
    const opened = openFor(ctx);
    const baseChoice = onlyChoice(findSupplies117(opened, ctx, opened.pair.scope, 'rosa'));

    const seasonOpened = openFor(winterCtx);
    const seasonChoice = onlyChoice(findSupplies117(seasonOpened, winterCtx, seasonOpened.pair.scope, 'rosa'));
    expect(seasonChoice.seasonApplied).toBe(true);

    expect(insertSupply117(opened, winterCtx, baseChoice, 'stale-season')).toBeNull();
    expect(
      insertSupply117(opened, ctx, { ...seasonChoice, scope: opened.pair.scope }, 'forged-season'),
    ).toBeNull();
    expect(
      insertSupply117(seasonOpened, winterCtx, { ...seasonChoice, seasonApplied: false }, 'forged-flag'),
    ).toBeNull();

    const seasonNext = insertSupply117(seasonOpened, winterCtx, seasonChoice, 'r-season');
    expect(seasonNext).not.toBeNull();
    if (!seasonNext) throw new Error('expected season insert');
    expect(priceOf(seasonNext)).toBe(390);
  });

  it('rejects forged choices and changed snapshots', () => {
    const ctx = makeCtx([['flor1', makeSupply()]]);
    const opened = openFor(ctx);
    const expected = opened.pair.scope;
    const choice = onlyChoice(findSupplies117(opened, ctx, expected, 'rosa'));

    const forged: ReadonlyArray<readonly [string, Choice117]> = [
      ['scope', { ...choice, scope: { ...expected } }],
      ['catalog', { ...choice, catalogKey: 'k2' }],
      ['id', { ...choice, id: 'nope' }],
      ['name', { ...choice, name: 'Otra' }],
      ['kind', { ...choice, kind: 'hoja' }],
      ['unit', { ...choice, recipeUnit: 'kg' }],
      ['price', { ...choice, packagePriceCents: 201 }],
      ['units', { ...choice, unitsPerPackage: 3 }],
      ['season', { ...choice, seasonApplied: true }],
      ['factor', { ...choice, applyFactor: false }],
    ];
    for (const [label, bad] of forged) {
      expect(insertSupply117(opened, ctx, bad, `forged-${label}`), label).toBeNull();
    }

    const priceCtx = makeCtx([['flor1', makeSupply({ packagePriceCents: 240 })]]);
    const unitCtx = makeCtx([['flor1', makeSupply({ unitsPerPackage: 4 })]]);
    const factorCtx = makeCtx([['flor1', makeSupply({ applyFactor: false })]]);
    const renamedCtx = makeCtx([['flor1', makeSupply({ name: 'Rosa Nueva' })]]);
    const kindCtx = makeCtx([['flor1', makeSupply({ kind: 'hoja', recipeUnit: 'kg' })]]);
    const seasonCtx = makeCtx([['flor1', makeSupply()]], true);

    expect(insertSupply117(opened, priceCtx, choice, 'stale-price')).toBeNull();
    expect(insertSupply117(opened, unitCtx, choice, 'stale-units')).toBeNull();
    expect(insertSupply117(opened, factorCtx, choice, 'stale-factor')).toBeNull();
    expect(insertSupply117(opened, renamedCtx, choice, 'stale-name')).toBeNull();
    expect(insertSupply117(opened, kindCtx, choice, 'stale-kind')).toBeNull();
    expect(insertSupply117(opened, seasonCtx, choice, 'stale-season')).toBeNull();

    const freshChoice = onlyChoice(findSupplies117(opened, priceCtx, expected, 'rosa'));
    expect(freshChoice.packagePriceCents).toBe(240);
    const fresh = insertSupply117(opened, priceCtx, freshChoice, 'fresh');
    expect(fresh).not.toBeNull();
    if (!fresh) throw new Error('expected fresh insert');
    expect(priceOf(fresh)).toBe(312);
  });

  it('rejects zero/negative/pending/inactive/unit-invalid choices', () => {
    const invalidSupplies: ReadonlyArray<readonly [string, Supply117]> = [
      ['zero', makeSupply({ id: 'zero', name: 'Rosa Zero', packagePriceCents: 0 })],
      ['neg', makeSupply({ id: 'neg', name: 'Rosa Neg', packagePriceCents: -100 })],
      ['pending', makeSupply({ id: 'pending', name: 'Rosa Pending', pending: true })],
      ['inactive', makeSupply({ id: 'inactive', name: 'Rosa Inactive', active: false })],
      ['units0', makeSupply({ id: 'units0', name: 'Rosa Units0', unitsPerPackage: 0 })],
      ['unitsNeg', makeSupply({ id: 'unitsNeg', name: 'Rosa UnitsNeg', unitsPerPackage: -2 })],
    ];
    const ctx = makeCtx(invalidSupplies);
    const opened = openFor(ctx);
    expect(findSupplies117(opened, ctx, opened.pair.scope, 'rosa')).toEqual([]);
    for (const [key, supply] of invalidSupplies) {
      const bad = choiceFor(supply, opened.pair.scope);
      expect(insertSupply117(opened, ctx, bad, `bad-${key}`), key).toBeNull();
    }
  });

  it('rejects cloned/reopened scope refs and catalog/workshop/session/scope field mismatches', () => {
    const ctx = makeCtx([['flor1', makeSupply()]]);
    const opened = openFor(ctx);
    const expected = opened.pair.scope;
    const choice = onlyChoice(findSupplies117(opened, ctx, expected, 'rosa'));

    expect(sameCatalog117(opened, ctx, expected)).toBe(true);
    const clone: Scope117 = { ...expected };
    expect(sameCatalog117(opened, ctx, clone)).toBe(false);
    expect(findSupplies117(opened, ctx, clone, 'rosa')).toBeNull();
    expect(insertSupply117(opened, ctx, { ...choice, scope: clone }, 'clone-choice')).toBeNull();

    const reopened = openFor(ctx, clone);
    expect(reopened.pair.scope).not.toBe(expected);
    expect(sameCatalog117(reopened, ctx, expected)).toBe(false);
    expect(findSupplies117(reopened, ctx, expected, 'rosa')).toBeNull();
    expect(insertSupply117(reopened, ctx, choice, 'reopened')).toBeNull();
    expect(findSupplies117(opened, ctx, reopened.pair.scope, 'rosa')).toBeNull();

    const ctxMismatches: readonly (readonly [string, Catalog])[] = [
      ['key', { ...ctx, key: 'k2' }],
      ['workshop', { ...ctx, data: { ...ctx.data, workshop: 'w2' } }],
      ['session', { ...ctx, data: { ...ctx.data, sessionKey: 's2' } }],
    ];
    for (const [label, badCtx] of ctxMismatches) {
      expect(sameCatalog117(opened, badCtx, expected), label).toBe(false);
      expect(findSupplies117(opened, badCtx, expected, 'rosa'), label).toBeNull();
      expect(insertSupply117(opened, badCtx, choice, `bad-${label}`), label).toBeNull();
    }

    const wrongState: Binding = { ...opened, catalogKey: 'k2' };
    expect(sameCatalog117(wrongState, ctx, expected)).toBe(false);
    expect(findSupplies117(wrongState, ctx, expected, 'rosa')).toBeNull();
    expect(insertSupply117(wrongState, ctx, choice, 'bad-state')).toBeNull();

    const badScopes: readonly Scope117[] = [
      { ...expected, workshop: 'w2' },
      { ...expected, session: 's2' },
      { ...expected, proposal: 'p2' },
      { ...expected, option: 'o2' },
      { ...expected, revision: 1 },
    ];
    for (const [index, badScope] of badScopes.entries()) {
      expect(sameCatalog117(opened, ctx, badScope)).toBe(false);
      expect(findSupplies117(opened, ctx, badScope, 'rosa')).toBeNull();
      expect(
        insertSupply117(opened, ctx, { ...choice, scope: badScope }, `bad-scope-${index}`),
      ).toBeNull();
    }
  });

  it('rejects ambiguous same-material rows, non-default existing purchase fields, and duplicate ids', () => {
    const ctx = makeCtx([['flor1', makeSupply()]]);
    const opened = openFor(ctx);
    const expected = opened.pair.scope;
    const choice = onlyChoice(findSupplies117(opened, ctx, expected, 'rosa'));
    const one = insertSupply117(opened, ctx, choice, 'r1');
    if (!one) throw new Error('expected first insert');
    const part = firstPart(one);
    const row = onlyRow(one);
    const freshScope = one.pair.scope;
    const freshChoice = onlyChoice(findSupplies117(one, ctx, freshScope, 'rosa'));
    expect(insertSupply117(one, ctx, freshChoice, 'r2')).not.toBeNull();

    const ambiguous: Binding = {
      ...one,
      pair: {
        ...one.pair,
        parts: [
          {
            ...part,
            recipe: {
              ...part.recipe,
              rows: [...part.recipe.rows, { ...row, id: 'r2' }],
            },
          },
        ],
      },
    };
    expect(insertSupply117(ambiguous, ctx, freshChoice, 'r3')).toBeNull();

    const duplicateIds: Binding = {
      ...one,
      pair: {
        ...one.pair,
        parts: [
          {
            ...part,
            recipe: {
              ...part.recipe,
              rows: [row, { ...row }],
            },
          },
        ],
      },
    };
    expect(insertSupply117(duplicateIds, ctx, freshChoice, 'r4')).toBeNull();

    expect(insertSupply117(patchRowLine(one, 'r1', { colorId: 'rojo' }), ctx, freshChoice, 'r5')).toBeNull();
    expect(insertSupply117(patchRowLine(one, 'r1', { presentationId: 'caja' }), ctx, freshChoice, 'r6')).toBeNull();
    expect(insertSupply117(patchRowLine(one, 'r1', { measure: 'paquete' }), ctx, freshChoice, 'r7')).toBeNull();
    expect(insertSupply117(patchRowLine(one, 'r1', { presentationMissing: true }), ctx, freshChoice, 'r8')).toBeNull();
    expect(insertSupply117(patchRowLine(one, 'r1', { packagePriceCents: 201 }), ctx, freshChoice, 'r9')).toBeNull();
  });
});
