import { describe, expect, it } from 'vitest';
import { update117 } from './updateEditor117';
import {
  applyDiscount117,
  prepareCustomer117,
  validPromos117,
  type Discount117,
  type Promo117,
} from './discount117';
import { prepare117 } from './readEditor117';
import { saveEditor117, reopenEditor117 } from './saveEditor117';
import type { CatalogDeps } from '../catalog/repository';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { UnlinkedTransport } from '../sync/http-transport';
import type { Scope117 } from '../../../shared/src/domain/recipe-edit117';
import {
  changePair117,
  type Pair117,
  type Part117,
} from '../../../shared/src/domain/quote-options117';
import type { Binding117, Catalog117 } from './openEditor117';

function dependencies(): CatalogDeps {
  const store = new MemoryRecordStore();
  let nextId = 0;
  const newId = () => `id-${++nextId}`;
  return {
    store,
    engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId),
    author: 'synthetic-author',
    now: () => '2026-11-27T05:59:59.000Z',
    newId,
  };
}

function catalog(workshop: string = 'w', sessionKey: string = 's'): Catalog117 {
  return {
    key: 'cat',
    data: {
      workshop,
      sessionKey,
      dateLabel: 'Hoy',
      save: 'local',
      feed: { today: [], drafts: [], waiting: [], review: [], pending: 0 },
      season: false,
      sales: [],
      supplies: new Map(),
      bouquets: [],
      factors: [{ id: 'p', label: 'Base', multiplier: '2.6', isBase: true }],
    },
  };
}

function part(id: string, scope: Scope117): Part117 {
  return {
    id,
    model: null,
    size: null,
    description: 'private-test',
    photoKey: null,
    status: 'ready',
    intent: { kind: 'auto' },
    recipe: {
      scope: { ...scope, option: id },
      rows: [
        {
          id: 'r',
          line: {
            type: 'material',
            measure: 'unidad',
            qty: '2',
            packagePriceCents: 200,
            unitsPerPackage: 1,
            applyFactor: true,
            materialId: 'm',
            name: 'Rosa',
            kind: 'flor',
            recipeUnit: 'pieza',
            seasonApplied: false,
          },
        },
      ],
    },
  };
}

function stateFor(ctx: Catalog117): Binding117 {
  const scope: Scope117 = { workshop: 'w', session: 's', proposal: 'q', option: 'a', revision: 0 };
  const pair: Pair117 = {
    scope,
    budget: null,
    factors: ctx.data.factors,
    parts: [part('a', scope), part('b', scope)],
  };
  return {
    pair,
    catalogKey: ctx.key,
    typed: new Map<string, string>(),
  };
}

function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('expected non-null value');
  return value;
}

function partOf(binding: Binding117, id: string): Part117 {
  const found = binding.pair.parts.find((p) => p.id === id);
  if (!found) throw new Error(`missing part ${id}`);
  return found;
}

function fullText(value: unknown): string {
  return JSON.stringify(value) ?? '';
}


function fixedDiscount(amount: string, reason: string): Discount117 {
  return { kind: 'discount', amount, reason };
}

function promoDiscount(pct: string, day: string = '2024-06-15'): Discount117 {
  return {
    kind: 'promo',
    id: 'p',
    day,
    promos: [{ id: 'p', name: 'Promo', from: '2024-01-01', to: '2024-12-31', pct }],
  };
}

describe('discount117', () => {
  it('applies a fixed discount and prepares customer prices', () => {
    const ctx = catalog();
    const state = stateFor(ctx);
    const scope = state.pair.scope;
    const discounted = must(
      applyDiscount117(state, ctx, scope, fixedDiscount('0.41', 'privado-117')),
    );

    expect(partOf(discounted, 'a').intent).toMatchObject({
      kind: 'fixed',
      cents: 999,
      source: 'discount',
      reason: 'privado-117',
    });
    expect(partOf(discounted, 'b')).toEqual(partOf(state, 'b'));
    expect(partOf(state, 'a').intent).toEqual({ kind: 'auto' });
    expect(discounted.catalogKey).toBe(state.catalogKey);
    expect(discounted.typed).toEqual(state.typed);

    const prepared = must(prepareCustomer117(discounted, ctx, discounted.pair.scope, 'v1'));
    expect(fullText(prepared)).not.toContain('privado-117');
    expect(prepared.options.map((o) => [o.optionId, o.priceCents])).toEqual([
      ['a', 999],
      ['b', 1040],
    ]);
  });

  it('applies promo percentage to the base instead of stacking discounts', () => {
    const ctx = catalog();
    const state = stateFor(ctx);
    const discounted = must(
      applyDiscount117(state, ctx, state.pair.scope, fixedDiscount('0.41', 'Ajuste')),
    );
    const promo: Promo117 = {
      id: 'fest',
      name: 'Festival',
      from: '2024-02-29',
      to: '2024-03-01',
      pct: '12.5',
    };
    const applied = must(
      applyDiscount117(discounted, ctx, discounted.pair.scope, {
        kind: 'promo',
        id: 'fest',
        day: '2024-02-29',
        promos: [promo],
      }),
    );

    expect(partOf(applied, 'a').intent).toMatchObject({
      kind: 'fixed',
      cents: 910,
      reason: 'Promoción · Festival',
    });
  });

  it('validates the 500 UTF-16 code-unit composed promo label limit', () => {
    const ctx = catalog();
    const state = stateFor(ctx);
    expect(state).toBeDefined();
    const promo: Promo117 = {
      id: 'limite500',
      name: 'x'.repeat(488),
      from: '2024-02-29',
      to: '2024-03-01',
      pct: '12.5',
    };

    expect(validPromos117([promo], '2024-02-29')).toEqual([promo]);
const result = must(applyDiscount117(state, ctx, state.pair.scope, { kind: 'promo', id: promo.id, day: '2024-02-29', promos: [promo] })); expect(partOf(result, 'a').intent).toMatchObject({ cents: 910, reason: 'Promoción · ' + promo.name });
    expect(('Promoción · ' + promo.name).length).toBe(500);

    const tooLong: Promo117 = {
      ...promo,
      id: 'limite501',
      name: 'x'.repeat(489),
    };

    expect(validPromos117([tooLong], '2024-02-29')).toEqual([]);
expect(('Promoción · ' + tooLong.name).length).toBe(501); expect(applyDiscount117(state, ctx, state.pair.scope, { kind: 'promo', id: tooLong.id, day: '2024-02-29', promos: [tooLong] })).toBeNull();
  });

  it('validates promo date boundaries, ids, duplicates, dates and percentages', () => {
    const ctx = catalog();
    const state = stateFor(ctx);
    const promo: Promo117 = {
      id: 'fest',
      name: 'Festival',
      from: '2024-02-29',
      to: '2024-03-01',
      pct: '12.5',
    };

    expect(validPromos117([promo], '2024-02-29')).toEqual([promo]);
    expect(validPromos117([promo], '2024-03-01')).toEqual([promo]);
    expect(validPromos117([promo], '2024-02-28')).toEqual([]);
    expect(validPromos117([promo], '2024-03-02')).toEqual([]);

    const act = (id: string, day: string, promos: readonly Promo117[]): Discount117 => ({
      kind: 'promo',
      id,
      day,
      promos,
    });

    expect(applyDiscount117(state, ctx, state.pair.scope, act('wrong', '2024-02-29', [promo]))).toBeNull();
    expect(applyDiscount117(state, ctx, state.pair.scope, act('fest', '2024-02-28', [promo]))).toBeNull();
    expect(applyDiscount117(state, ctx, state.pair.scope, act('fest', '2024-03-02', [promo]))).toBeNull();
    expect(applyDiscount117(state, ctx, state.pair.scope, act('fest', '2024-02-29', [promo, promo]))).toBeNull();

    const broad: Promo117 = { ...promo, id: 'broad', from: '2020-01-01', to: '2030-01-01' };
    expect(validPromos117([broad], '2025-02-29')).toEqual([]);

    const badFrom: Promo117 = { ...promo, id: 'bad-from', from: '2025-02-29', to: '2025-03-01' };
    expect(validPromos117([badFrom], '2025-03-01')).toEqual([]);

    const badTo: Promo117 = { ...promo, id: 'bad-to', from: '2025-02-01', to: '2025-02-29' };
    expect(validPromos117([badTo], '2025-02-28')).toEqual([]);

    for (const pct of ['0', '-1', '100.1', 'abc', '']) {
      const bad: Promo117 = { ...promo, id: 'bad', pct };
      expect(validPromos117([bad], '2024-02-29')).toEqual([]);
      expect(applyDiscount117(state, ctx, state.pair.scope, act('bad', '2024-02-29', [bad]))).toBeNull();
    }
  });

  it('rounds promo percentages half up', () => {
    const ctx = catalog();
    const first = stateFor(ctx);
    const firstResult = must(
      applyDiscount117(first, ctx, first.pair.scope, promoDiscount('6.25')),
    );
    expect(partOf(firstResult, 'a').intent).toMatchObject({ kind: 'fixed', cents: 975 });

    const second = stateFor(ctx);
    const secondResult = must(
      applyDiscount117(second, ctx, second.pair.scope, promoDiscount('3.125')),
    );
    expect(partOf(secondResult, 'a').intent).toMatchObject({ kind: 'fixed', cents: 1008 });
  });

  it('rejects invalid fixed amounts and blank reasons', () => {
    const ctx = catalog();
    const state = stateFor(ctx);
    const scope = state.pair.scope;

    for (const amount of ['0', '0.00', '-0.41', '10.40', '10.41', '0.001', '1.', '0.']) {
      expect(applyDiscount117(state, ctx, scope, fixedDiscount(amount, 'Ajuste'))).toBeNull();
    }
    for (const reason of ['', '   ']) {
      expect(applyDiscount117(state, ctx, scope, fixedDiscount('0.41', reason))).toBeNull();
    }
  });

  it('resets revision after save so old gestures are stale', async () => {
    const ctx = catalog();
    const state = stateFor(ctx);
    const initial = state.pair.scope;
    const action = fixedDiscount('0.41', 'Ajuste');
    const discounted = must(applyDiscount117(state, ctx, initial, action));
    const saved = must(await saveEditor117({ deps: dependencies(), current: () => true }, ctx, discounted, discounted.pair.scope, 'cero', null)).state;
    expect(saved.pair.scope).toEqual(initial);
    expect(saved.pair.scope).not.toBe(initial);
    expect(applyDiscount117(saved, ctx, initial, action)).toBeNull();
    expect(prepareCustomer117(saved, ctx, initial, 'check')).toBeNull();
    expect(partOf(saved, 'a').intent).toMatchObject({ kind: 'fixed', cents: 999 });
    const next = must(applyDiscount117(saved, ctx, saved.pair.scope, action));
    expect(partOf(next, 'a').intent).toMatchObject({ kind: 'fixed', cents: 958 });
    expect(prepareCustomer117(saved, ctx, saved.pair.scope, 'check')).not.toBeNull();
  });
  it('rejects bad scope and stale revisions', () => {
    const ctx = catalog();
    const state = stateFor(ctx);
    const scope = state.pair.scope;
    const action = fixedDiscount('0.41', 'Ajuste');

    expect(
      applyDiscount117(state, ctx, { ...scope, workshop: 'other' }, action),
    ).toBeNull();

    const newer: Binding117 = {
      ...state,
      pair: {
        ...state.pair,
        scope: { ...state.pair.scope, revision: 1 },
        parts: state.pair.parts.map((p) => ({
          ...p,
          recipe: {
            ...p.recipe,
            scope: { ...p.recipe.scope, revision: 1 },
          },
        })),
      },
    };
    expect(applyDiscount117(newer, ctx, scope, action)).toBeNull();
  });

  it('preserves a fixed amount after recipe changes', () => {
    const ctx = catalog();
    const state = stateFor(ctx);
    const discounted = must(
      applyDiscount117(state, ctx, state.pair.scope, fixedDiscount('0.41', 'Ajuste')),
    );
    const changed = must(
      changePair117(discounted.pair, discounted.pair.scope, {
        kind: 'recipe',
        change: { kind: 'step', id: 'r', by: 1 },
      }),
    );
    const binding: Binding117 = { ...discounted, pair: changed };

    expect(partOf(binding, 'a').intent).toMatchObject({ kind: 'fixed', cents: 999 });

    const prepared = must(prepareCustomer117(binding, ctx, binding.pair.scope, 'v2'));
    expect(prepared.options.map((o) => [o.optionId, o.priceCents])).toEqual([
      ['a', 999],
      ['b', 1040],
    ]);
  });

  it('blocks customer preparation for a blank discount reason while saving and reopening', async () => {
    const ctx = catalog();
    const state = stateFor(ctx);
    const discounted = must(
      applyDiscount117(state, ctx, state.pair.scope, fixedDiscount('0.41', 'Ajuste')),
    );
    const blank = must(
      changePair117(discounted.pair, discounted.pair.scope, {
        kind: 'intent',
        intent: { kind: 'fixed', cents: 999, source: 'discount', reason: '' },
      }),
    );
    const selected = must(
      changePair117(blank, blank.scope, { kind: 'choose', id: 'b' }),
    );
    const binding: Binding117 = { ...state, pair: selected };

    expect(prepareCustomer117(binding, ctx, binding.pair.scope, 'cero')).toBeNull();
    expect(prepare117(binding, ctx, binding.pair.scope, 'cero')).not.toBeNull();

    const deps = dependencies();
    const port = { deps, current: () => true };
    const saved = await saveEditor117(
      port,
      ctx,
      binding,
      binding.pair.scope,
      'cero',
      null,
    );
    expect(saved).not.toBeNull();

    const reopenedCtx = catalog('w', 's2');
    const reopened = await reopenEditor117(port, reopenedCtx, 'q');
    expect(reopened).not.toBeNull();
    const restored: Binding117 = must(reopened).state;

    expect(restored.pair.scope.option).toBe('b');
    expect(partOf(restored, 'a').intent).toMatchObject({
      kind: 'fixed',
      cents: 999,
      source: 'discount',
    });
    expect(prepareCustomer117(restored, reopenedCtx, restored.pair.scope, 'cero')).toBeNull();

    const chosen = must(
      changePair117(restored.pair, restored.pair.scope, { kind: 'choose', id: 'a' }),
    );
    const withA: Binding117 = { ...restored, pair: chosen };
    const approved = must(
      update117(withA, reopenedCtx, withA.pair.scope, {
        sessionKey: withA.pair.scope.session,
        workshop: withA.pair.scope.workshop,
        proposal: withA.pair.scope.proposal,
        option: 'a',
        kind: 'reason',
        value: 'Recuperado',
      }),
    );
    expect(prepareCustomer117(approved, reopenedCtx, approved.pair.scope, 'cero')).not.toBeNull();
    const projection = must(prepareCustomer117(approved, reopenedCtx, approved.pair.scope, 'cero'));
    expect(projection.options.map((option) => [option.optionId, option.priceCents])).toEqual([
      ['a', 999],
      ['b', 1040],
    ]);
    expect(fullText(projection)).not.toContain('Recuperado');

    expect(
      update117(approved, reopenedCtx, approved.pair.scope, {
        sessionKey: approved.pair.scope.session,
        workshop: approved.pair.scope.workshop,
        proposal: approved.pair.scope.proposal,
        option: 'b',
        kind: 'reason',
        value: 'Recuperado',
      }),
    ).toBeNull();
  });

  it('clears a promo reason before switching to a fixed price', async () => {
    const ctx = catalog();
    const state = stateFor(ctx);
    const promo = must(
      applyDiscount117(state, ctx, state.pair.scope, promoDiscount('6.25')),
    );
    const cleared = must(
      update117(promo, ctx, promo.pair.scope, {
        sessionKey: promo.pair.scope.session,
        workshop: promo.pair.scope.workshop,
        proposal: promo.pair.scope.proposal,
        option: 'a',
        kind: 'reason',
        value: '',
      }),
    );
    expect(prepareCustomer117(cleared, ctx, cleared.pair.scope, 'cero')).toBeNull();
    expect(prepare117(cleared, ctx, cleared.pair.scope, 'cero')).not.toBeNull();

    const priced = must(
      update117(cleared, ctx, cleared.pair.scope, {
        sessionKey: cleared.pair.scope.session,
        workshop: cleared.pair.scope.workshop,
        proposal: cleared.pair.scope.proposal,
        option: 'a',
        kind: 'price',
        value: '6.00',
      }),
    );
    expect(prepareCustomer117(priced, ctx, priced.pair.scope, 'cero')).not.toBeNull();
  });

  it('keeps a manually typed low price without a reason reviewable', () => {
    const ctx = catalog();
    const state = stateFor(ctx);
    const pair = must(
      changePair117(state.pair, state.pair.scope, {
        kind: 'intent',
        intent: { kind: 'fixed', source: 'typed', cents: 500 },
      }),
    );
    const typed: Binding117 = {
      ...state,
      pair,
      typed: new Map<string, string>([['a', '5.00']]),
    };

    expect(prepare117(typed, ctx, typed.pair.scope, 'v3')).not.toBeNull();
    expect(prepareCustomer117(typed, ctx, typed.pair.scope, 'v3')).not.toBeNull();

    const discounted = must(
      applyDiscount117(typed, ctx, typed.pair.scope, fixedDiscount('0.41', 'privado-117')),
    );
    expect(partOf(discounted, 'a').intent).toMatchObject({
      kind: 'fixed',
      cents: 459,
      source: 'discount',
      reason: 'privado-117',
    });
    expect(discounted.typed.size).toBe(0);
    expect(partOf(state, 'a').intent).toEqual({ kind: 'auto' });
    expect(state.typed.size).toBe(0);
  });

  it('rejects malformed discounts', () => {
    const ctx = catalog();
    const state = stateFor(ctx);
    const scope = state.pair.scope;
    const malformedPromo = {
      ...promoDiscount('10'),
      promos: [{ id: 'p', name: 'Promo', from: '2024-01-01', to: '2024-12-31', pct: null }],
    } as unknown as Discount117;
    const unknownAction = { kind: 'unknown' } as unknown as Discount117;
    const nullElement = {
      ...promoDiscount('10'),
      promos: [null],
    } as unknown as Discount117;

    expect(applyDiscount117(state, ctx, scope, malformedPromo)).toBeNull();
    expect(applyDiscount117(state, ctx, scope, unknownAction)).toBeNull();
    expect(applyDiscount117(state, ctx, scope, nullElement)).toBeNull();
  });
});
