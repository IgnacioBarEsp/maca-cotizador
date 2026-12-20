import { describe, expect, it } from 'vitest';
import { type Supply117 } from '../../../shared/src/domain/bouquet-size117';
import { editorPrice117 } from '../../../shared/src/domain/editor-price117';
import { changePair117, reviewPair117 } from '../../../shared/src/domain/quote-options117';
import { type Scope117 } from '../../../shared/src/domain/recipe-edit117';
import { type MaterialPresentation } from '../../../shared/src/domain/material-presentations';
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

function makePresentation(overrides: Partial<MaterialPresentation> = {}): MaterialPresentation {
  return {
    id: 'caja',
    label: 'Caja x10',
    unitsPerPackage: 10,
    packagePriceCents: 1500,
    active: true,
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

function presentationChoice(
  binding: Binding,
  ctx: Catalog,
  presentationId: string,
): Choice117 {
  const row = onlyChoice(findSupplies117(binding, ctx, binding.pair.scope, 'rosa'));
  const match = row.presentations?.find(
    option => option.presentationId === presentationId,
  );
  if (!match) throw new Error(`expected presentation ${presentationId}`);
  return match;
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

  it('accumulates Chica→Grande→Chica by composite identity with frozen presentation amounts', () => {
    const chica = makePresentation({
      id: 'chica',
      label: 'Chica',
      size: 'Chica',
      unitsPerPackage: 5,
      packagePriceCents: 500,
    });
    const grande = makePresentation({
      id: 'grande',
      label: 'Grande',
      size: 'Grande',
      unitsPerPackage: 10,
      packagePriceCents: 1500,
    });
    const ctx = makeCtx([['flor1', makeSupply({ presentations: [chica, grande] })]]);
    const opened = openFor(ctx);

    const one = insertSupply117(
      opened,
      ctx,
      presentationChoice(opened, ctx, 'chica'),
      'r-chica-1',
    );
    expect(one).not.toBeNull();
    if (!one) throw new Error('expected Chica insert');
    expect(firstPart(one).recipe.rows.map(row => row.id)).toEqual(['r-chica-1']);
    expect(onlyRow(one).line).toMatchObject({
      presentationId: 'chica',
      presentationLabel: 'Chica',
      presentationSize: 'Chica',
      packagePriceCents: 500,
      unitsPerPackage: 5,
      otherPriceCents: null,
      qty: '1',
    });
    expect(onlyRow(one).line.colorId).toBeUndefined();
    expect(priceOf(one)).toBe(260);

    const two = insertSupply117(
      one,
      ctx,
      presentationChoice(one, ctx, 'grande'),
      'r-grande-1',
    );
    expect(two).not.toBeNull();
    if (!two) throw new Error('expected Grande insert');
    expect(firstPart(two).recipe.rows.map(row => row.id)).toEqual([
      'r-chica-1',
      'r-grande-1',
    ]);
    const [chicaRow, grandeRow] = firstPart(two).recipe.rows;
    if (!chicaRow || !grandeRow) throw new Error('expected Chica and Grande rows');
    expect(chicaRow.line).toMatchObject({
      presentationId: 'chica',
      presentationLabel: 'Chica',
      packagePriceCents: 500,
      unitsPerPackage: 5,
      otherPriceCents: null,
      qty: '1',
    });
    expect(grandeRow.line).toMatchObject({
      presentationId: 'grande',
      presentationLabel: 'Grande',
      presentationSize: 'Grande',
      packagePriceCents: 1500,
      unitsPerPackage: 10,
      otherPriceCents: null,
      qty: '1',
    });
    expect(priceOf(two)).toBe(650);
    expect(priceOf(one)).toBe(260);

    const three = insertSupply117(
      two,
      ctx,
      presentationChoice(two, ctx, 'chica'),
      'r-chica-2',
    );
    expect(three).not.toBeNull();
    if (!three) throw new Error('expected Chica accumulation');
    const finalRows = firstPart(three).recipe.rows;
    expect(finalRows.map(row => row.id)).toEqual(['r-chica-1', 'r-grande-1']);
    expect(finalRows[0]?.line).toMatchObject({
      presentationId: 'chica',
      packagePriceCents: 500,
      unitsPerPackage: 5,
      otherPriceCents: null,
      qty: '2',
    });
    expect(finalRows[1]?.line).toMatchObject({
      presentationId: 'grande',
      packagePriceCents: 1500,
      unitsPerPackage: 10,
      otherPriceCents: null,
      qty: '1',
    });
    expect(priceOf(three)).toBe(910);
    expect(priceOf(two)).toBe(650);
    expect(onlyRow(two).line.qty).toBe('1');
  });

  it('allows a legacy line and a real presentation to coexist and accumulates only the matching identity', () => {
    const legacyCtx = makeCtx([['flor1', makeSupply()]]);
    const opened = openFor(legacyCtx);
    const legacyChoice = onlyChoice(
      findSupplies117(opened, legacyCtx, opened.pair.scope, 'rosa'),
    );
    const withLegacy = insertSupply117(opened, legacyCtx, legacyChoice, 'r-legacy');
    expect(withLegacy).not.toBeNull();
    if (!withLegacy) throw new Error('expected legacy insert');
    const legacyRow = onlyRow(withLegacy);
    expect(legacyRow.line).toMatchObject({
      materialId: 'flor1',
      packagePriceCents: 200,
      unitsPerPackage: 2,
      qty: '1',
    });
    expect(legacyRow.line.presentationId).toBeUndefined();
    expect(legacyRow.line.colorId).toBeUndefined();
    expect(priceOf(withLegacy)).toBe(260);

    const chica = makePresentation({
      id: 'chica',
      label: 'Chica',
      size: 'Chica',
      unitsPerPackage: 5,
      packagePriceCents: 500,
    });
    const ctx = makeCtx([
      [
        'flor1',
        makeSupply({
          packagePriceCents: 900,
          seasonPriceCents: 950,
          presentations: [chica],
        }),
      ],
    ]);
    const withPresentation = insertSupply117(
      withLegacy,
      ctx,
      onlyChoice(findSupplies117(withLegacy, ctx, withLegacy.pair.scope, 'rosa')),
      'r-chica',
    );
    expect(withPresentation).not.toBeNull();
    if (!withPresentation) throw new Error('expected presentation next to legacy');
    const rows = firstPart(withPresentation).recipe.rows;
    expect(rows.map(row => row.id)).toEqual(['r-legacy', 'r-chica']);
    expect(rows[0]).toEqual(legacyRow);
    expect(rows[1]?.line).toMatchObject({
      materialId: 'flor1',
      presentationId: 'chica',
      presentationLabel: 'Chica',
      packagePriceCents: 500,
      unitsPerPackage: 5,
      qty: '1',
    });
    expect(priceOf(withPresentation)).toBe(520);

    const accumulated = insertSupply117(
      withPresentation,
      ctx,
      onlyChoice(
        findSupplies117(withPresentation, ctx, withPresentation.pair.scope, 'rosa'),
      ),
      'r-chica-2',
    );
    expect(accumulated).not.toBeNull();
    if (!accumulated) throw new Error('expected presentation accumulation');
    const finalRows = firstPart(accumulated).recipe.rows;
    expect(finalRows.map(row => row.id)).toEqual(['r-legacy', 'r-chica']);
    expect(finalRows[0]).toEqual(legacyRow);
    expect(finalRows[1]?.line).toMatchObject({
      presentationId: 'chica',
      packagePriceCents: 500,
      unitsPerPackage: 5,
      qty: '2',
    });
    expect(priceOf(accumulated)).toBe(780);
  });

  it('finds and inserts the only active presentation with cost directly', () => {
    const presentation = makePresentation({
      id: 'caja10',
      label: 'Caja x10',
      unitsPerPackage: 10,
      packagePriceCents: 1500,
    });
    const ctx = makeCtx([['flor1', makeSupply({ presentations: [presentation] })]]);
    const opened = openFor(ctx);
    const choice = onlyChoice(findSupplies117(opened, ctx, opened.pair.scope, 'rosa'));

    expect(choice).toMatchObject({
      id: 'flor1',
      presentationId: 'caja10',
      presentationLabel: 'Caja x10',
      packagePriceCents: 1500,
      unitsPerPackage: 10,
      pending: false,
      selectable: true,
    });
    expect(choice.presentations).toHaveLength(1);
    expect(choice.presentations?.[0]?.presentationId).toBe('caja10');

    const next = insertSupply117(opened, ctx, choice, 'r-presentation');
    expect(next).not.toBeNull();
    if (!next) throw new Error('expected presentation insert');
    const line = onlyRow(next).line;
    expect(line.presentationId).toBe('caja10');
    expect(line.presentationLabel).toBe('Caja x10');
    expect(line.packagePriceCents).toBe(1500);
    expect(line.unitsPerPackage).toBe(10);
    expect(priceOf(next)).toBe(390);
    expect(insertSupply117(next, ctx, choice, 'r-stale-presentation')).toBeNull();
  });

  it('accepts an explicit zero-cost presentation and still rejects a pending one', () => {
    const cortesia = makePresentation({
      id: 'cortesia',
      label: 'Cortesía',
      unitsPerPackage: 5,
      packagePriceCents: 0,
    });
    const pendiente = makePresentation({
      id: 'pendiente',
      label: 'Pendiente',
      unitsPerPackage: 3,
      packagePriceCents: null,
    });
    const ctx = makeCtx([
      ['flor1', makeSupply({ presentations: [cortesia, pendiente] })],
    ]);
    const opened = openFor(ctx);

    const row = onlyChoice(findSupplies117(opened, ctx, opened.pair.scope, 'rosa'));
    expect(row.presentations?.map(option => option.presentationId)).toEqual([
      'cortesia',
      'pendiente',
    ]);
    const zeroChoice = presentationChoice(opened, ctx, 'cortesia');
    const pendingChoice = presentationChoice(opened, ctx, 'pendiente');
    expect(zeroChoice).toMatchObject({
      presentationId: 'cortesia',
      presentationLabel: 'Cortesía',
      packagePriceCents: 0,
      unitsPerPackage: 5,
      pending: false,
      selectable: true,
    });
    expect(pendingChoice).toMatchObject({
      presentationId: 'pendiente',
      packagePriceCents: null,
      pending: true,
      presentationPending: true,
      selectable: false,
      disabled: true,
    });

    expect(insertSupply117(opened, ctx, pendingChoice, 'r-pending')).toBeNull();
    const next = insertSupply117(opened, ctx, zeroChoice, 'r-cero');
    expect(next).not.toBeNull();
    if (!next) throw new Error('expected zero-cost presentation insert');
    expect(onlyRow(next).line).toMatchObject({
      materialId: 'flor1',
      presentationId: 'cortesia',
      presentationLabel: 'Cortesía',
      packagePriceCents: 0,
      unitsPerPackage: 5,
      qty: '1',
    });
    const priced = editorPrice117(
      firstPart(next).recipe.rows.map(row => row.line),
      next.pair.factors,
      next.pair.budget,
      firstPart(next).intent,
      firstPart(next).status,
    );
    expect(priced).toBeNull();
    expect(priceOf(next)).toBeUndefined();
    expect(firstPart(next).intent).toEqual({ kind: 'auto' });
    expect(reviewPair117(next.pair, next.pair.scope, 'v1')).toBeNull();
    expect(firstPart(opened).recipe.rows).toHaveLength(0);
  });

  it('inserts a zero-cost presentation into a valid draft without changing its price and rejects incompatible accumulation', () => {
    const cortesia = makePresentation({
      id: 'cortesia',
      label: 'Cortesía',
      unitsPerPackage: 5,
      packagePriceCents: 0,
    });
    const caja = makePresentation({
      id: 'caja10',
      label: 'Caja x10',
      unitsPerPackage: 10,
      packagePriceCents: 1500,
    });
    const ctx = makeCtx([
      ['flor1', makeSupply({ presentations: [cortesia, caja] })],
    ]);
    const opened = openFor(ctx);
    const priced = insertSupply117(
      opened,
      ctx,
      presentationChoice(opened, ctx, 'caja10'),
      'r-caja',
    );
    expect(priced).not.toBeNull();
    if (!priced) throw new Error('expected priced presentation insert');
    expect(priceOf(priced)).toBe(390);

    const withZero = insertSupply117(
      priced,
      ctx,
      presentationChoice(priced, ctx, 'cortesia'),
      'r-cero',
    );
    expect(withZero).not.toBeNull();
    if (!withZero) throw new Error('expected zero-cost presentation in valid draft');
    expect(firstPart(withZero).recipe.rows.map(row => row.id)).toEqual([
      'r-caja',
      'r-cero',
    ]);
    expect(priceOf(withZero)).toBe(390);

    const tampered = patchRowLine(priced, 'r-caja', { packagePriceCents: 0 });
    expect(
      insertSupply117(
        tampered,
        ctx,
        presentationChoice(tampered, ctx, 'caja10'),
        'r-bad',
      ),
    ).toBeNull();
  });

  it('allows adding another flower or presentation beside a valid explicit courtesy per package', () => {
    const cortesia = makePresentation({
      id: 'cortesia',
      label: 'Cortesía',
      unitsPerPackage: 5,
      packagePriceCents: 0,
    });
    const caja = makePresentation({
      id: 'caja',
      label: 'Caja x10',
      unitsPerPackage: 10,
      packagePriceCents: 1500,
    });
    const clavel = makeSupply({
      id: 'flor2',
      name: 'Clavel',
      packagePriceCents: 200,
      unitsPerPackage: 2,
    });
    const ctx = makeCtx([
      ['flor1', makeSupply({ presentations: [cortesia, caja] })],
      ['flor2', clavel],
    ]);
    const opened = openFor(ctx);
    const withCourtesy = insertSupply117(
      opened,
      ctx,
      presentationChoice(opened, ctx, 'cortesia'),
      'r-cortesia',
    );
    expect(withCourtesy).not.toBeNull();
    if (!withCourtesy) throw new Error('expected courtesy insert');
    const packaged = patchRowLine(withCourtesy, 'r-cortesia', {
      measure: 'paquete',
      qty: '0.5',
    });
    const courtesyRow = onlyRow(packaged);
    expect(courtesyRow.line).toMatchObject({
      presentationId: 'cortesia',
      packagePriceCents: 0,
      measure: 'paquete',
      qty: '0.5',
    });

    expect(
      insertSupply117(
        packaged,
        ctx,
        presentationChoice(packaged, ctx, 'cortesia'),
        'r-cortesia-2',
      ),
    ).toBeNull();

    const withCaja = insertSupply117(
      packaged,
      ctx,
      presentationChoice(packaged, ctx, 'caja'),
      'r-caja',
    );
    expect(withCaja).not.toBeNull();
    if (!withCaja) throw new Error('expected second presentation beside courtesy');
    const rows = firstPart(withCaja).recipe.rows;
    expect(rows.map(row => row.id)).toEqual(['r-cortesia', 'r-caja']);
    expect(rows[0]).toEqual(courtesyRow);
    expect(rows[1]?.line).toMatchObject({
      presentationId: 'caja',
      packagePriceCents: 1500,
      qty: '1',
    });
    expect(priceOf(withCaja)).toBe(390);

    const withClavel = insertSupply117(
      withCaja,
      ctx,
      onlyChoice(findSupplies117(withCaja, ctx, withCaja.pair.scope, 'clavel')),
      'r-clavel',
    );
    expect(withClavel).not.toBeNull();
    if (!withClavel) throw new Error('expected another flower beside courtesy');
    expect(firstPart(withClavel).recipe.rows.map(row => row.id)).toEqual([
      'r-cortesia',
      'r-caja',
      'r-clavel',
    ]);
    expect(firstPart(withClavel).recipe.rows[0]).toEqual(courtesyRow);
    expect(priceOf(withClavel)).toBe(650);
  });

  it('keeps a frozen zero snapshot after a catalog change, adds another option, and rejects same-identity mismatch', () => {
    const cortesia = makePresentation({
      id: 'cortesia',
      label: 'Cortesía',
      unitsPerPackage: 5,
      packagePriceCents: 0,
    });
    const caja = makePresentation({
      id: 'caja',
      label: 'Caja x10',
      unitsPerPackage: 10,
      packagePriceCents: 1500,
    });
    const clavel = makeSupply({
      id: 'flor2',
      name: 'Clavel',
      packagePriceCents: 200,
      unitsPerPackage: 2,
    });
    const before = makeCtx([
      ['flor1', makeSupply({ presentations: [cortesia, caja] })],
      ['flor2', clavel],
    ]);
    const opened = openFor(before);
    const withZero = insertSupply117(
      opened,
      before,
      presentationChoice(opened, before, 'cortesia'),
      'r-cero',
    );
    expect(withZero).not.toBeNull();
    if (!withZero) throw new Error('expected zero snapshot');
    const frozenZero = onlyRow(withZero);

    const after = makeCtx([
      [
        'flor1',
        makeSupply({ presentations: [{ ...cortesia, packagePriceCents: 400 }, caja] }),
      ],
      ['flor2', clavel],
    ]);

    const repricedChoice = presentationChoice(withZero, after, 'cortesia');
    expect(repricedChoice.packagePriceCents).toBe(400);
    expect(
      insertSupply117(withZero, after, repricedChoice, 'r-cortesia-nueva'),
    ).toBeNull();

    const cajaChoice = presentationChoice(withZero, after, 'caja');
    expect(
      insertSupply117(
        withZero,
        after,
        { ...cajaChoice, packagePriceCents: 0 },
        'r-caja-forjada',
      ),
    ).toBeNull();

    const withCaja = insertSupply117(
      withZero,
      after,
      cajaChoice,
      'r-caja',
    );
    expect(withCaja).not.toBeNull();
    if (!withCaja) throw new Error('expected another presentation beside frozen zero');
    expect(firstPart(withCaja).recipe.rows.map(row => row.id)).toEqual([
      'r-cero',
      'r-caja',
    ]);
    expect(firstPart(withCaja).recipe.rows[0]).toEqual(frozenZero);
    expect(priceOf(withCaja)).toBe(390);

    const withClavel = insertSupply117(
      withCaja,
      after,
      onlyChoice(findSupplies117(withCaja, after, withCaja.pair.scope, 'clavel')),
      'r-clavel',
    );
    expect(withClavel).not.toBeNull();
    if (!withClavel) throw new Error('expected another flower beside frozen zero');
    expect(firstPart(withClavel).recipe.rows.map(row => row.id)).toEqual([
      'r-cero',
      'r-caja',
      'r-clavel',
    ]);
    expect(priceOf(withClavel)).toBe(650);
  });

  it('allows adding to the active option when another option keeps a frozen zero snapshot', () => {
    const cortesia = makePresentation({
      id: 'cortesia',
      label: 'Cortesía',
      unitsPerPackage: 5,
      packagePriceCents: 0,
    });
    const clavel = makeSupply({
      id: 'flor2',
      name: 'Clavel',
      packagePriceCents: 200,
      unitsPerPackage: 2,
    });
    const before = makeCtx([
      ['flor1', makeSupply({ presentations: [cortesia] })],
      ['flor2', clavel],
    ]);
    const opened = openFor(before);
    const withZero = insertSupply117(
      opened,
      before,
      presentationChoice(opened, before, 'cortesia'),
      'r-cero',
    );
    expect(withZero).not.toBeNull();
    if (!withZero) throw new Error('expected zero snapshot');
    const zeroRow = onlyRow(withZero);
    const base = firstPart(withZero);
    const active: Part = {
      ...base,
      id: 'option-a',
      recipe: {
        ...base.recipe,
        scope: { ...base.recipe.scope, option: 'option-a', revision: 0 },
        rows: [],
      },
    };
    const other: Part = {
      ...base,
      id: 'option-b',
      recipe: {
        ...base.recipe,
        scope: { ...base.recipe.scope, option: 'option-b', revision: 0 },
        rows: [zeroRow],
      },
    };
    const withOther: Binding = {
      ...withZero,
      pair: {
        ...withZero.pair,
        scope: { ...withZero.pair.scope, option: 'option-a', revision: 1 },
        parts: [active, other],
      },
    };
    const after = makeCtx([
      ['flor1', makeSupply({ presentations: [{ ...cortesia, packagePriceCents: 400 }] })],
      ['flor2', clavel],
    ]);

    const next = insertSupply117(
      withOther,
      after,
      onlyChoice(findSupplies117(withOther, after, withOther.pair.scope, 'clavel')),
      'r-clavel',
    );
    expect(next).not.toBeNull();
    if (!next) throw new Error('expected insert beside frozen zero in another option');
    const nextActive = next.pair.parts.find(part => part.id === 'option-a');
    const nextOther = next.pair.parts.find(part => part.id === 'option-b');
    expect(nextActive?.recipe.rows.map(row => row.id)).toEqual(['r-clavel']);
    expect(nextOther).toEqual(other);
    expect(nextOther?.recipe.rows).toEqual([zeroRow]);
    const activeIndex = next.pair.parts.findIndex(part => part.id === 'option-a');
    expect(priceOf(next, activeIndex)).toBe(260);
  });

  it('returns one expandable row for several presentations and keeps pending ones visible but disabled', () => {
    const caja = makePresentation({
      id: 'caja',
      label: 'Caja',
      unitsPerPackage: 10,
      packagePriceCents: 1000,
    });
    const manojo = makePresentation({
      id: 'manojo',
      label: 'Manojo',
      unitsPerPackage: 5,
      packagePriceCents: null,
    });
    const pieza = makePresentation({
      id: 'pieza',
      label: 'Pieza roja',
      unitsPerPackage: 1,
      packagePriceCents: 120,
      colorId: 'rojo',
    });
    const supply = makeSupply({
      presentations: [caja, manojo, pieza],
      colors: [{ id: 'rojo', label: 'Rojo', hex: '#c33', active: true }],
    });
    const ctx = makeCtx([['flor1', supply]]);
    const opened = openFor(ctx);
    const choices = findSupplies117(opened, ctx, opened.pair.scope, 'rosa');

    expect(choices).toHaveLength(1);
    const row = onlyChoice(choices);
    expect(row).toMatchObject({
      id: 'flor1',
      selectable: false,
      packagePriceCents: null,
      unitsPerPackage: null,
    });
    expect(row.presentations?.map(option => option.presentationId)).toEqual([
      'caja',
      'manojo',
      'pieza',
    ]);
    const [cajaChoice, pendingChoice, piezaChoice] = row.presentations ?? [];
    if (!cajaChoice || !pendingChoice || !piezaChoice) throw new Error('expected presentation options');
    expect(cajaChoice).toMatchObject({
      presentationId: 'caja',
      selectable: true,
      pending: false,
      packagePriceCents: 1000,
      unitsPerPackage: 10,
    });
    expect(pendingChoice).toMatchObject({
      presentationId: 'manojo',
      presentationLabel: 'Manojo',
      selectable: false,
      pending: true,
      packagePriceCents: null,
    });
    expect(piezaChoice).toMatchObject({
      presentationId: 'pieza',
      selectable: true,
      colorId: 'rojo',
      packagePriceCents: 120,
    });

    expect(insertSupply117(opened, ctx, row, 'r-row')).toBeNull();
    expect(insertSupply117(opened, ctx, pendingChoice, 'r-pending')).toBeNull();
    expect(
      insertSupply117(
        opened,
        ctx,
        { ...pendingChoice, pending: false, selectable: true, packagePriceCents: 500 },
        'r-forged-pending',
      ),
    ).toBeNull();
    expect(firstPart(opened).recipe.rows).toHaveLength(0);

    const inserted = insertSupply117(opened, ctx, piezaChoice, 'r-pieza');
    expect(inserted).not.toBeNull();
    if (!inserted) throw new Error('expected colored presentation insert');
    const line = onlyRow(inserted).line;
    expect(line.presentationId).toBe('pieza');
    expect(line.presentationLabel).toBe('Pieza roja');
    expect(line.colorId).toBe('rojo');
    expect(line.colorLabel).toBe('Rojo');
    expect(priceOf(inserted)).toBe(312);

    const onlyPendingCtx = makeCtx([
      ['flor1', makeSupply({ presentations: [{ ...caja, packagePriceCents: null }] })],
    ]);
    const pendingOpened = openFor(onlyPendingCtx);
    const pendingRow = onlyChoice(
      findSupplies117(pendingOpened, onlyPendingCtx, pendingOpened.pair.scope, 'rosa'),
    );
    expect(pendingRow).toMatchObject({
      presentationId: 'caja',
      pending: true,
      selectable: false,
      packagePriceCents: null,
    });
    expect(
      insertSupply117(pendingOpened, onlyPendingCtx, pendingRow, 'r-single-pending'),
    ).toBeNull();
  });

  it('rejects deactivated, removed, repriced, recolored, or forged obsolete presentations without mutating', () => {
    const presentation = makePresentation({
      id: 'caja',
      label: 'Caja x10',
      unitsPerPackage: 10,
      packagePriceCents: 1500,
    });
    const supply = makeSupply({ presentations: [presentation] });
    const ctx = makeCtx([['flor1', supply]]);
    const opened = openFor(ctx);
    const expected = opened.pair.scope;
    const choice = onlyChoice(findSupplies117(opened, ctx, expected, 'rosa'));

    const inactiveCtx = makeCtx([
      ['flor1', makeSupply({ presentations: [{ ...presentation, active: false }] })],
    ]);
    expect(findSupplies117(opened, inactiveCtx, expected, 'rosa')).toEqual([]);
    expect(insertSupply117(opened, inactiveCtx, choice, 'r-inactive')).toBeNull();

    const repricedCtx = makeCtx([
      ['flor1', makeSupply({ presentations: [{ ...presentation, packagePriceCents: 1700 }] })],
    ]);
    expect(insertSupply117(opened, repricedCtx, choice, 'r-repriced')).toBeNull();

    const pendingCtx = makeCtx([
      ['flor1', makeSupply({ presentations: [{ ...presentation, packagePriceCents: null }] })],
    ]);
    expect(insertSupply117(opened, pendingCtx, choice, 'r-became-pending')).toBeNull();

    const removedCtx = makeCtx([['flor1', makeSupply({ presentations: [] })]]);
    expect(insertSupply117(opened, removedCtx, choice, 'r-removed')).toBeNull();

    const baseChoice = choiceFor(supply, expected);
    expect(insertSupply117(opened, ctx, baseChoice, 'r-base-forged')).toBeNull();
    expect(
      insertSupply117(opened, ctx, { ...choice, presentationId: null }, 'r-no-id'),
    ).toBeNull();
    expect(
      insertSupply117(opened, ctx, { ...choice, presentationLabel: 'Otra' }, 'r-label'),
    ).toBeNull();
    expect(
      insertSupply117(opened, ctx, { ...choice, packagePriceCents: 1499 }, 'r-amount'),
    ).toBeNull();

    const colored = makePresentation({
      id: 'caja-roja',
      label: 'Caja roja',
      colorId: 'rojo',
    });
    const colorSupply = makeSupply({
      presentations: [colored],
      colors: [{ id: 'rojo', label: 'Rojo', hex: '#c33', active: true }],
    });
    const colorCtx = makeCtx([['flor1', colorSupply]]);
    const colorOpened = openFor(colorCtx);
    const colorChoice = onlyChoice(
      findSupplies117(colorOpened, colorCtx, colorOpened.pair.scope, 'rosa'),
    );
    expect(colorChoice.colorId).toBe('rojo');
    const inactiveColorCtx = makeCtx([
      [
        'flor1',
        makeSupply({
          presentations: [colored],
          colors: [{ id: 'rojo', label: 'Rojo', hex: '#c33', active: false }],
        }),
      ],
    ]);
    expect(
      findSupplies117(colorOpened, inactiveColorCtx, colorOpened.pair.scope, 'rosa'),
    ).toEqual([]);
    expect(
      insertSupply117(colorOpened, inactiveColorCtx, colorChoice, 'r-color-inactive'),
    ).toBeNull();

    expect(firstPart(opened).recipe.rows).toHaveLength(0);
    const next = insertSupply117(opened, ctx, choice, 'r-ok');
    expect(next).not.toBeNull();
    if (!next) throw new Error('expected valid insert');
    expect(insertSupply117(next, ctx, choice, 'r-stale-revision')).toBeNull();
    expect(firstPart(next).recipe.rows).toHaveLength(1);
  });

  it('matches composite name + presentation label/size with the same candidates, identity, and price in both views', () => {
    const fresa = makePresentation({
      id: 'fresa',
      label: 'Fresa',
      size: 'Chica',
      unitsPerPackage: 5,
      packagePriceCents: 500,
      colorId: 'rojo',
    });
    const mango = makePresentation({
      id: 'mango',
      label: 'Mango',
      size: 'Grande',
      unitsPerPackage: 10,
      packagePriceCents: 1500,
    });
    const limon = makePresentation({
      id: 'limon',
      label: 'Limón',
      size: 'Mediano',
      unitsPerPackage: 4,
      packagePriceCents: null,
    });
    const ctx = makeCtx([
      [
        'flor1',
        makeSupply({
          presentations: [fresa, mango, limon],
          colors: [{ id: 'rojo', label: 'Rojo', hex: '#c33', active: true }],
        }),
      ],
    ]);
    const opened = openFor(ctx);

    const grouped = findSupplies117(opened, ctx, opened.pair.scope, 'rosa');
    const groupedRow = onlyChoice(grouped);
    expect(groupedRow.presentations?.map(option => option.presentationId)).toEqual([
      'fresa',
      'mango',
      'limon',
    ]);
    const separate = (groupedRow.presentations ?? []).map(option => option);
    expect(separate).toEqual(groupedRow.presentations);
    for (const [index, option] of separate.entries()) {
      expect(option).toBe(groupedRow.presentations?.[index]);
    }
    expect(
      separate.map(option => ({
        id: option.id,
        presentationId: option.presentationId,
        colorId: option.colorId ?? null,
        packagePriceCents: option.packagePriceCents,
        unitsPerPackage: option.unitsPerPackage,
      })),
    ).toEqual([
      {
        id: 'flor1',
        presentationId: 'fresa',
        colorId: 'rojo',
        packagePriceCents: 500,
        unitsPerPackage: 5,
      },
      {
        id: 'flor1',
        presentationId: 'mango',
        colorId: null,
        packagePriceCents: 1500,
        unitsPerPackage: 10,
      },
      {
        id: 'flor1',
        presentationId: 'limon',
        colorId: null,
        packagePriceCents: null,
        unitsPerPackage: 4,
      },
    ]);

    const fresaMatches = findSupplies117(opened, ctx, opened.pair.scope, 'rosa fresa');
    const fresaBySize = findSupplies117(opened, ctx, opened.pair.scope, 'fresa chica');
    expect(fresaMatches).toHaveLength(1);
    expect(fresaBySize).toHaveLength(1);
    const fresaChoice = onlyChoice(fresaMatches);
    expect(onlyChoice(fresaBySize)).toEqual(fresaChoice);
    expect(fresaChoice).toMatchObject({
      id: 'flor1',
      presentationId: 'fresa',
      presentationLabel: 'Fresa',
      presentationSize: 'Chica',
      colorId: 'rojo',
      packagePriceCents: 500,
      unitsPerPackage: 5,
      pending: false,
      selectable: true,
    });
    const fresaNext = insertSupply117(opened, ctx, fresaChoice, 'r-fresa');
    expect(fresaNext).not.toBeNull();
    if (!fresaNext) throw new Error('expected Fresa insert');
    expect(onlyRow(fresaNext).line).toMatchObject({
      materialId: 'flor1',
      presentationId: 'fresa',
      presentationLabel: 'Fresa',
      presentationSize: 'Chica',
      colorId: 'rojo',
      packagePriceCents: 500,
      unitsPerPackage: 5,
      qty: '1',
    });
    expect(priceOf(fresaNext)).toBe(260);

    const mangoChoice = onlyChoice(
      findSupplies117(opened, ctx, opened.pair.scope, 'mango grande'),
    );
    expect(mangoChoice).toMatchObject({
      id: 'flor1',
      presentationId: 'mango',
      presentationLabel: 'Mango',
      presentationSize: 'Grande',
      packagePriceCents: 1500,
      unitsPerPackage: 10,
    });
    const mangoNext = insertSupply117(opened, ctx, mangoChoice, 'r-mango');
    expect(mangoNext).not.toBeNull();
    if (!mangoNext) throw new Error('expected Mango insert');
    expect(onlyRow(mangoNext).line).toMatchObject({
      materialId: 'flor1',
      presentationId: 'mango',
      presentationLabel: 'Mango',
      presentationSize: 'Grande',
      packagePriceCents: 1500,
      unitsPerPackage: 10,
      qty: '1',
    });
    expect(priceOf(mangoNext)).toBe(390);

    expect(
      findSupplies117(opened, ctx, opened.pair.scope, 'rosa fresa grande'),
    ).toEqual([]);
    expect(
      findSupplies117(opened, ctx, opened.pair.scope, 'rosa limón'),
    ).toHaveLength(1);
    const pendingChoice = onlyChoice(
      findSupplies117(opened, ctx, opened.pair.scope, 'rosa limón'),
    );
    expect(pendingChoice).toMatchObject({
      id: 'flor1',
      presentationId: 'limon',
      presentationLabel: 'Limón',
      presentationSize: 'Mediano',
      packagePriceCents: null,
      pending: true,
      presentationPending: true,
      selectable: false,
      disabled: true,
    });
    expect(insertSupply117(opened, ctx, pendingChoice, 'r-pending')).toBeNull();
    expect(insertSupply117(opened, ctx, separate[2] as Choice117, 'r-separate-pending')).toBeNull();
    expect(firstPart(opened).recipe.rows).toHaveLength(0);
  });
});
