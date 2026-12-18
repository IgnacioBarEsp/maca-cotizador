import { describe, expect, it } from 'vitest';
import { open117, part117, sameCatalog117 } from './openEditor117';
import type { Binding117, Catalog117, Source117 } from './openEditor117';
import { prepare117, read117 } from './readEditor117';
import type { Head117 } from './readEditor117';
import { compare117, undo117, update117 } from './updateEditor117';
import { event117 } from '../ui/editor117';
import type { Editor117, Event117, Kind117, Option117 } from '../ui/editor117';
import type { BudgetData117 } from '../ui/budgetPanel117';
import type { Supply117 } from '../../../shared/src/domain/bouquet-size117';
import type { Scope117 } from '../../../shared/src/domain/recipe-edit117';

const WORKSHOP = 'w-synthetic';
const SESSION = 's-synthetic';
const PROPOSAL = 'p-synthetic';
const CATALOG_KEY = 'cat-rev-1';

const HEAD: Head117 = {
  job: 'job-synthetic',
  clientName: null,
  channel: 'mostrador',
  channels: ['mostrador', 'whatsapp'],
};

function scope117(option: string, revision = 0): Scope117 {
  return {
    workshop: WORKSHOP,
    session: SESSION,
    proposal: PROPOSAL,
    option,
    revision,
  };
}

function makeSupplies(options: {
  rosaActive?: boolean | undefined;
  lirioPending?: boolean | undefined;
} = {}): Map<string, Supply117> {
  const rosa: Supply117 = {
    id: 'rosa',
    name: 'Rosa',
    kind: 'flor',
    synonyms: [],
    recipeUnit: 'pieza',
    packagePriceCents: 200,
    unitsPerPackage: 1,
    applyFactor: true,
    active: options.rosaActive !== false,
  };
  const lirio: Supply117 = {
    id: 'lirio',
    name: 'Lirio',
    kind: 'flor',
    synonyms: [],
    recipeUnit: 'pieza',
    packagePriceCents: 300,
    unitsPerPackage: 1,
    applyFactor: true,
    active: true,
    pending: options.lirioPending === true,
  };
  return new Map<string, Supply117>([
    ['rosa', rosa],
    ['lirio', lirio],
  ]);
}

function makeFactors(includePromo: boolean): BudgetData117['factors'] {
  const regular: BudgetData117['factors'] = [
    { id: 'p', label: '+160 %', multiplier: '2.6', isBase: true },
    { id: 'm', label: '+80 %', multiplier: '1.8', isBase: false },
    { id: 'l', label: '+75 %', multiplier: '1.75', isBase: false },
  ];
  if (!includePromo) {
    return regular;
  }
  const promo: BudgetData117['factors'] = [
    { id: 'x', label: '+10 %', multiplier: '1.1', isBase: false, isPromo: true },
  ];
  return [...regular, ...promo];
}

function makeCatalog(spec: {
  rosaActive?: boolean | undefined;
  lirioPending?: boolean | undefined;
  promo?: boolean | undefined;
  key?: string | undefined;
} = {}): Catalog117 {
  const data: BudgetData117 = {
    workshop: WORKSHOP,
    sessionKey: SESSION,
    dateLabel: 'Hoy',
    save: 'local',
    feed: {
      today: [],
      drafts: [],
      waiting: [],
      review: [],
      pending: 0,
    },
    bouquets: [
      {
        id: 'b1',
        name: 'Ramo',
        active: true,
        sizes: [
          {
            id: null,
            label: 'Normal',
            multiplier: '1',
            source: 'explicit',
            recipe: [
              { materialId: 'rosa', measure: 'unidad', qty: '2', alternatives: [] },
            ],
          },
          {
            id: 'g',
            label: 'Grande',
            multiplier: '1',
            source: 'explicit',
            recipe: [
              { materialId: 'rosa', measure: 'unidad', qty: '3', alternatives: [] },
              { materialId: 'lirio', measure: 'unidad', qty: '2', alternatives: [] },
            ],
          },
        ],
      },
    ],
    factors: makeFactors(spec.promo === true),
    season: false,
    supplies: makeSupplies({
      rosaActive: spec.rosaActive,
      lirioPending: spec.lirioPending,
    }),
    sales: [],
  };
  return { data, key: spec.key ?? CATALOG_KEY };
}
it('undo117 survives caller map mutation after operations', () => {
  const ctx = makeCatalog();
  let state = openOrFail(ctx, makeSource({ amountCents: 2500, priceCents: 2500 }), 'one');
  state = compare117(state, ctx, state.pair.scope, 'two', { kind: 'bouquet', id: 'b1', sizeId: 'g' })!;
  let draft = readNow(state, ctx, state.pair.scope);
  state = update117(state, ctx, state.pair.scope, uiEvent(draft, 'price', null, '12.'))!;
  state = { ...state, typed: new Map([...state.typed]) };

  for (const operation of ['removeOpt', 'qty'] as const) {
    const caller = { ...state, typed: new Map([...state.typed]) };
    const before = readNow(caller, ctx, caller.pair.scope);
    const event = operation === 'removeOpt'
      ? uiEvent(before, 'removeOpt', before.active)
      : uiEvent(before, 'qty', activeOption(before).lines[0]!.id, '0');
    const next = update117(caller, ctx, caller.pair.scope, event)!;
    caller.typed.clear();
    const restored = undo117(next, ctx, next.pair.scope)!;
    const restoredDraft = readNow(restored, ctx, restored.pair.scope);
    expect(activeOption(restoredDraft).price).toBe('12.');
    expect(activeOption(restoredDraft).final).toBeNull();
    expect(prepare117(restored, ctx, restored.pair.scope, 'v')).toBeNull();
  }
});
function makeSource(overrides: Partial<Source117> = {}): Source117 {
  return {
    workshop: WORKSHOP,
    session: SESSION,
    catalogKey: CATALOG_KEY,
    pick: { kind: 'bouquet', id: 'b1', sizeId: 'g' },
    amountCents: 2500,
    priceCents: 2500,
    ...overrides,
  };
}
it('overrides paired recipe rows immutably and distinguishes line ids', () => { const ctx = makeCatalog(); const s = openOrFail(ctx, makeSource()); const [part] = s.pair.parts; expect(part).toBeDefined(); if (!part) throw new Error('missing part'); const rows = part.recipe.rows; expect(rows).toHaveLength(2); const [firstRow] = rows; expect(firstRow).toBeDefined(); if (!firstRow) throw new Error('missing first row'); const firstLine = firstRow.line; const next: Binding117 = { ...s, pair: { ...s.pair, parts: [{ ...part, recipe: { ...part.recipe, rows: rows.map((row, index) => ({ ...row, line: { ...firstLine, name: 'Rosa', colorId: firstLine.colorId, colorHex: firstLine.colorHex, colorLabel: index === 0 ? 'Roja' : 'Blanca', presentationId: 'a', presentationLabel: 'Bolsa', presentationSize: '10' } })) } }] } }; const draft = readNow(next, ctx, s.pair.scope); const lines = activeOption(draft).lines; expect(lines.map((line) => line.name)).toEqual(['Rosa · Roja · Bolsa · 10', 'Rosa · Blanca · Bolsa · 10']); expect(new Set(lines.map((line) => line.id)).size).toBe(2); });
it('rejects stale expected scope references from a separate open', () => {
  const ctxFirst = makeCatalog();
  const ctxSecond = makeCatalog();
  const first = openOrFail(ctxFirst, makeSource());
  const second = openOrFail(ctxSecond, makeSource());
  const oldExpected = first.pair.scope;
  expect(oldExpected).toEqual(second.pair.scope);
  expect(oldExpected).not.toBe(second.pair.scope);
  expect(sameCatalog117(second, ctxSecond, oldExpected)).toBe(false);
  expect(read117(second, ctxSecond, oldExpected, HEAD)).toBeNull();
  const draft = readNow(second, ctxSecond, second.pair.scope);
  const event = uiEvent(draft, 'price', null, '12.345');
  expect(update117(second, ctxSecond, oldExpected, event)).toBeNull();
  expect(prepare117(second, ctxSecond, oldExpected, 'v')).toBeNull();
  expect(compare117(second, ctxSecond, oldExpected, 'opt2', { kind: 'bouquet', id: 'b1', sizeId: 'g' })).toBeNull();
});

function openOrFail(ctx: Catalog117, source: Source117, optionId = 'opt1'): Binding117 {
  const state = open117(ctx, scope117(optionId), source);
  expect(state).not.toBeNull();
  return state!;
}

function readNow(state: Binding117, ctx: Catalog117, expected: Scope117): Editor117 {
  const draft = read117(state, ctx, expected, HEAD);
  expect(draft).not.toBeNull();
  return draft!;
}

function activeOption(draft: Editor117): Option117 {
  expect(draft.options.length).toBeGreaterThan(0);
  const option = draft.options.find((item) => item.id === draft.active);
  expect(option).toBeDefined();
  return option!;
}

function uiEvent(
  draft: Editor117,
  kind: Kind117,
  id: string | null = null,
  value?: string,
): Event117 {
  const event = event117(draft, kind, id, value);
  expect(event).not.toBeNull();
  return event!;
}

it('keeps a pending lirio size as the null option', () => {
  const ctx = makeCatalog({ lirioPending: true });
  const state = openOrFail(ctx, makeSource({
    pick: { kind: 'bouquet', id: 'b1', sizeId: null },
    amountCents: null,
    priceCents: null,
  }));
  expect(activeOption(readNow(state, ctx, state.pair.scope)).sizes.map((size) => size.id)).toEqual([null]);
});
it('flags a rounded auto price below the exact plain cost', () => {
  const ctx = makeCatalog();
  const original = ctx.data.supplies.get('rosa');
  if (original === undefined) throw new Error('rosa supply missing');
  ctx.data.supplies.set('rosa', {
    ...original,
    packagePriceCents: 2,
    unitsPerPackage: 3,
    applyFactor: false,
  });
  const state = openOrFail(ctx, makeSource({
    pick: { kind: 'bouquet', id: 'b1', sizeId: null },
    amountCents: null,
    priceCents: null,
  }));
  const draft = readNow(state, ctx, state.pair.scope);
  expect(activeOption(draft).difference).toContain('Este precio queda por debajo del costo.');
  expect(prepare117(state, ctx, state.pair.scope, 'v')?.options[0]?.priceCents).toBe(1);
});

it('allows an optional price reason, hides it from prepared output, and blocks incomplete manual prices', () => {
  const ctx = makeCatalog();
  let state = openOrFail(ctx, makeSource());
  let draft = readNow(state, ctx, state.pair.scope);
  state = update117(state, ctx, state.pair.scope, uiEvent(draft, 'price', null, '10'))!;
  draft = readNow(state, ctx, state.pair.scope);
  expect(activeOption(draft).difference).toContain('Este precio queda por debajo del costo.');
  expect(activeOption(draft).difference).not.toContain('Para usar este precio, escribe el motivo en Ajustes y descuentos.');
  const prepared = prepare117(state, ctx, state.pair.scope, 'v');
  expect(prepared).not.toBeNull();
  expect(prepared!.options[0]?.priceCents).toBe(1000);
  state = update117(state, ctx, state.pair.scope, uiEvent(draft, 'reason', null, 'Descuento'))!;
  draft = readNow(state, ctx, state.pair.scope);
  expect(activeOption(draft).reason).toBe('Descuento');
  const withReason = prepare117(state, ctx, state.pair.scope, 'v');
  expect(withReason).not.toBeNull();
  expect(JSON.stringify(withReason)).not.toContain('Descuento');
  expect(activeOption(draft).difference).not.toContain('Para usar este precio, escribe el motivo en Ajustes y descuentos.');
  state = update117(state, ctx, state.pair.scope, uiEvent(draft, 'rule', 'p'))!;
  draft = readNow(state, ctx, state.pair.scope);
  state = update117(state, ctx, state.pair.scope, uiEvent(draft, 'price', null, '12.'))!;
  draft = readNow(state, ctx, state.pair.scope);
  expect(prepare117(state, ctx, state.pair.scope, 'v')).toBeNull();
  expect(activeOption(draft).selected).toBeNull();
  expect(activeOption(draft).manual).toBe(true);
  expect(activeOption(draft).final).toBeNull();
  expect(activeOption(draft).difference).not.toContain('Para usar este precio, escribe el motivo en Ajustes y descuentos.');
});
it('keeps inactive typed price out of prepare and recalculates the second option', () => {
  const ctx = makeCatalog();
  let state = openOrFail(ctx, makeSource({ amountCents: 2500, priceCents: 2500 }), 'one');
  state = compare117(state, ctx, state.pair.scope, 'two', { kind: 'bouquet', id: 'b1', sizeId: 'g' })!;
  let draft = readNow(state, ctx, state.pair.scope);
  expect(draft.options.map((option) => option.id)).toEqual(['one', 'two']);
  state = update117(state, ctx, state.pair.scope, uiEvent(draft, 'price', null, '12.345'))!;
  draft = readNow(state, ctx, state.pair.scope);
  state = update117(state, ctx, state.pair.scope, uiEvent(draft, 'option', 'one'))!;
  const switched = state;
  expect(prepare117(switched, ctx, switched.pair.scope, 'v')).toBeNull();
  draft = readNow(switched, ctx, switched.pair.scope);
  state = update117(switched, ctx, switched.pair.scope, uiEvent(draft, 'option', 'two'))!;
  draft = readNow(state, ctx, state.pair.scope);
  state = update117(state, ctx, state.pair.scope, uiEvent(draft, 'auto'))!;
  draft = readNow(state, ctx, state.pair.scope);
  state = update117(state, ctx, state.pair.scope, uiEvent(draft, 'reason', null, 'regular customer'))!;
  draft = readNow(state, ctx, state.pair.scope);
  state = update117(state, ctx, state.pair.scope, uiEvent(draft, 'rule', 'm'))!;
  draft = readNow(state, ctx, state.pair.scope);
  expect(activeOption(draft).reason).toBe('regular customer');
  expect(prepare117(state, ctx, state.pair.scope, 'v')).not.toBeNull();
  expect(draft.options.find((option) => option.id === 'one')?.final).toBe(2500);
  expect(activeOption(draft).final).toBe(2160);
});
describe('catalogEditor117 synthetic lab', () => {
  it('opens direct, empty and amount sources', () => {
    const ctx = makeCatalog();

    const directState = openOrFail(
      ctx,
      makeSource({
        pick: { kind: 'bouquet', id: 'b1', sizeId: 'g' },
        amountCents: null,
        priceCents: null,
      }),
    );
    const directScope = directState.pair.scope;
    expect(sameCatalog117(directState, ctx, directScope)).toBe(true);
    const directOption = activeOption(readNow(directState, ctx, directScope));
    expect(directOption.cost).toBe(1200);
    expect(directOption.final).toBe(3120);

    const emptyState = openOrFail(
      ctx,
      makeSource({ pick: { kind: 'start' }, amountCents: null, priceCents: null }),
    );
    const emptyScope = emptyState.pair.scope;
    expect(sameCatalog117(emptyState, ctx, emptyScope)).toBe(true);
    const emptyDraft = readNow(emptyState, ctx, emptyScope);
    for (const option of emptyDraft.options) {
      expect(option.final).toBeNull();
    }
    expect(prepare117(emptyState, ctx, emptyScope, 'empty-v')).toBeNull();

    const amountState = openOrFail(
      ctx,
      makeSource({
        pick: { kind: 'bouquet', id: 'b1', sizeId: 'g' },
        amountCents: 2500,
        priceCents: 2500,
      }),
    );
    const amountOption = activeOption(readNow(amountState, ctx, amountState.pair.scope));
    expect(amountOption.cost).toBe(1200);
    expect(amountOption.final).toBe(2500);
  });

  it('rejects stale source identity and catalog snapshots', () => {
    const ctx = makeCatalog();
    const scope = scope117('opt1');

    expect(open117(ctx, scope, makeSource({ workshop: 'w-foreign' }))).toBeNull();
    expect(open117(ctx, scope, makeSource({ session: 's-foreign' }))).toBeNull();
    expect(open117(ctx, scope, makeSource({ catalogKey: 'cat-old' }))).toBeNull();

    const state = openOrFail(ctx, makeSource());
    const expected = state.pair.scope;
    expect(sameCatalog117(state, ctx, expected)).toBe(true);

    const otherCtx = makeCatalog({ key: 'cat-rev-2' });
    expect(sameCatalog117(state, otherCtx, expected)).toBe(false);

    const staleScope: Scope117 = { ...expected, revision: expected.revision + 1 };
    expect(sameCatalog117(state, ctx, staleScope)).toBe(false);
    expect(read117(state, ctx, staleScope, HEAD)).toBeNull();

    const foreignScope: Scope117 = { ...expected, option: 'opt-foreign' };
    expect(sameCatalog117(state, ctx, foreignScope)).toBe(false);
  });

  it('rejects missing sizes and unavailable supplies', () => {
    const ctx = makeCatalog();
    const scope = scope117('opt1');

    expect(part117(ctx, scope, { kind: 'bouquet', id: 'b1', sizeId: 'missing' })).toBeNull();
    expect(part117(ctx, scope, { kind: 'bouquet', id: 'missing', sizeId: null })).toBeNull();
    expect(part117(ctx, scope, { kind: 'bouquet', id: 'b1', sizeId: 'g' })).not.toBeNull();
    expect(
      open117(
        ctx,
        scope,
        makeSource({ pick: { kind: 'bouquet', id: 'b1', sizeId: 'missing' } }),
      ),
    ).toBeNull();

    const disabledCtx = makeCatalog({ rosaActive: false });
    expect(part117(disabledCtx, scope, { kind: 'bouquet', id: 'b1', sizeId: 'g' })).toBeNull();
    expect(
      open117(
        disabledCtx,
        scope,
        makeSource({
          catalogKey: disabledCtx.key,
          pick: { kind: 'bouquet', id: 'b1', sizeId: 'g' },
        }),
      ),
    ).toBeNull();

    const pendingCtx = makeCatalog({ lirioPending: true });
    expect(part117(pendingCtx, scope, { kind: 'bouquet', id: 'b1', sizeId: 'g' })).toBeNull();
    expect(
      open117(
        pendingCtx,
        scope,
        makeSource({
          catalogKey: pendingCtx.key,
          pick: { kind: 'bouquet', id: 'b1', sizeId: 'g' },
        }),
      ),
    ).toBeNull();
  });

  it('rejects a stale budget price', () => {
    const ctx = makeCatalog();
    const scope = scope117('opt1');

    const stale = open117(
      ctx,
      scope,
      makeSource({ amountCents: 40000, priceCents: 3119 }),
    );
    expect(stale).toBeNull();
    expect(
      open117(ctx, scope, makeSource({ amountCents: 2500, priceCents: null })),
    ).toBeNull();

    const fresh = open117(
      ctx,
      scope,
      makeSource({ amountCents: 40000, priceCents: 3120 }),
    );
    expect(fresh).not.toBeNull();
    const state = fresh!;
    expect(activeOption(readNow(state, ctx, state.pair.scope)).final).toBe(3120);
  });

  it('auto prices a budget, adds one rosa, selects explicit p and restores auto', () => {
    const ctx = makeCatalog();
    const state0 = openOrFail(ctx, makeSource({ amountCents: 2500 }));
    const expected0 = state0.pair.scope;
    const draft0 = readNow(state0, ctx, expected0);
    const option0 = activeOption(draft0);
    expect(option0.cost).toBe(1200);
    expect(option0.final).toBe(2500);
    expect(option0.lines.length).toBeGreaterThan(0);
    const rosaId = option0.lines[0]!.id;

    const plus = uiEvent(draft0, 'plus', rosaId);
    const state1Raw = update117(state0, ctx, expected0, plus);
    expect(state1Raw).not.toBeNull();
    const state1 = state1Raw!;
    const expected1 = state1.pair.scope;
    const draft1 = readNow(state1, ctx, expected1);
    const option1 = activeOption(draft1);
    expect(option1.cost).toBe(1400);
    expect(option1.final).toBe(2500);

    const ruleP = uiEvent(draft1, 'rule', 'p');
    const state2Raw = update117(state1, ctx, expected1, ruleP);
    expect(state2Raw).not.toBeNull();
    const state2 = state2Raw!;
    const expected2 = state2.pair.scope;
    const draft2 = readNow(state2, ctx, expected2);
    const option2 = activeOption(draft2);
    expect(option2.cost).toBe(1400);
    expect(option2.final).toBe(3640);
    expect(option2.selected).toBe('p');

    const auto = uiEvent(draft2, 'auto');
    const state3Raw = update117(state2, ctx, expected2, auto);
    expect(state3Raw).not.toBeNull();
    const state3 = state3Raw!;
    const draft3 = readNow(state3, ctx, state3.pair.scope);
    const option3 = activeOption(draft3);
    expect(option3.cost).toBe(1400);
    expect(option3.final).toBe(2500);
  });

  it('selects base p for a large amount and keeps regular refs only', () => {
    const ctx = makeCatalog({ promo: true });
    const state = openOrFail(ctx, makeSource({ catalogKey: ctx.key, amountCents: 40000, priceCents: 3120 }));
    const option = activeOption(readNow(state, ctx, state.pair.scope));

    expect(option.cost).toBe(1200);
    expect(option.final).toBe(3120);
    expect(option.selected).toBe('p');

    const mRef = option.refs.find((ref) => ref.id === 'm');
    expect(mRef).toBeDefined();
    expect(mRef!.cents).toBe(2160);
    expect(option.refs.some((ref) => ref.id === 'x')).toBe(false);
  });

  it('costs a 1.15 rosa quantity in Normal at 230 cents', () => {
    const ctx = makeCatalog();
    const state = openOrFail(
      ctx,
      makeSource({
        pick: { kind: 'bouquet', id: 'b1', sizeId: null },
        amountCents: null,
        priceCents: null,
      }),
    );
    const expected = state.pair.scope;
    const draft = readNow(state, ctx, expected);
    const option = activeOption(draft);
    expect(option.lines.length).toBeGreaterThan(0);
    const rosaId = option.lines[0]!.id;

    const qty = uiEvent(draft, 'qty', rosaId, '1.15');
    const updatedRaw = update117(state, ctx, expected, qty);
    expect(updatedRaw).not.toBeNull();
    const updated = updatedRaw!;
    const next = activeOption(readNow(updated, ctx, updated.pair.scope));
    expect(next.cost).toBe(230);
  });

  it('blocks review for partial typed prices', () => {
    const ctx = makeCatalog();
    const state0 = openOrFail(ctx, makeSource({ amountCents: 2500 }));
    const expected0 = state0.pair.scope;
    const draft0 = readNow(state0, ctx, expected0);

    const emptyPrice = uiEvent(draft0, 'price', draft0.active, '');
    const state1Raw = update117(state0, ctx, expected0, emptyPrice);
    expect(state1Raw).not.toBeNull();
    const state1 = state1Raw!;
    const expected1 = state1.pair.scope;
    const draft1 = readNow(state1, ctx, expected1);
    const option1 = activeOption(draft1);
    expect(option1.price).toBe('');
    expect(option1.manual).toBe(true);
    expect(option1.final).toBeNull();
    expect(state1.typed.get(draft1.active)).toBe('');
    expect(prepare117(state1, ctx, expected1, 'partial-v1')).toBeNull();

    const partialPrice = uiEvent(draft1, 'price', draft1.active, '12.');
    const state2Raw = update117(state1, ctx, expected1, partialPrice);
    expect(state2Raw).not.toBeNull();
    const state2 = state2Raw!;
    const expected2 = state2.pair.scope;
    const draft2 = readNow(state2, ctx, expected2);
    const option2 = activeOption(draft2);
    expect(option2.price).toBe('12.');
    expect(option2.manual).toBe(true);
    expect(option2.final).toBeNull();
    expect(prepare117(state2, ctx, expected2, 'partial-v2')).toBeNull();
  });

  it('persists a fixed price across qty and resize, then auto and rule clear it', () => {
    const ctx = makeCatalog();
    const state0 = openOrFail(ctx, makeSource({ amountCents: 2500 }));
    const expected0 = state0.pair.scope;
    const draft0 = readNow(state0, ctx, expected0);

    const fixed = uiEvent(draft0, 'price', draft0.active, '50.00');
    const state1Raw = update117(state0, ctx, expected0, fixed);
    expect(state1Raw).not.toBeNull();
    const state1 = state1Raw!;
    const expected1 = state1.pair.scope;
    const draft1 = readNow(state1, ctx, expected1);
    const option1 = activeOption(draft1);
    expect(option1.price).toBe('50.00');
    expect(option1.manual).toBe(true);
    expect(option1.final).toBe(5000);
    expect(state1.typed.get(draft1.active)).toBe('50.00');
    expect(option1.lines.length).toBeGreaterThan(0);
    const rosaId = option1.lines[0]!.id;

    const plus = uiEvent(draft1, 'plus', rosaId);
    const state2Raw = update117(state1, ctx, expected1, plus);
    expect(state2Raw).not.toBeNull();
    const state2 = state2Raw!;
    const expected2 = state2.pair.scope;
    const draft2 = readNow(state2, ctx, expected2);
    const option2 = activeOption(draft2);
    expect(option2.cost).toBe(1400);
    expect(option2.price).toBe('50.00');
    expect(option2.manual).toBe(true);
    expect(option2.final).toBe(5000);
    expect(state2.typed.has(draft2.active)).toBe(true);

    const resize = uiEvent(draft2, 'size', null);
    const state3Raw = update117(state2, ctx, expected2, resize);
    expect(state3Raw).not.toBeNull();
    const state3 = state3Raw!;
    const expected3 = state3.pair.scope;
    const draft3 = readNow(state3, ctx, expected3);
    const option3 = activeOption(draft3);
    expect(option3.cost).toBe(400);
    expect(option3.price).toBe('50.00');
    expect(option3.manual).toBe(true);
    expect(option3.final).toBe(5000);
    expect(state3.typed.has(draft3.active)).toBe(true);

    const auto = uiEvent(draft3, 'auto');
    const state4Raw = update117(state3, ctx, expected3, auto);
    expect(state4Raw).not.toBeNull();
    const state4 = state4Raw!;
    const expected4 = state4.pair.scope;
    const draft4 = readNow(state4, ctx, expected4);
    const option4 = activeOption(draft4);
    expect(option4.manual).toBe(false);
    expect(option4.final).toBe(1040);
    expect(state4.typed.has(draft4.active)).toBe(false);

    const fixedAgain = uiEvent(draft4, 'price', draft4.active, '60.00');
    const state5Raw = update117(state4, ctx, expected4, fixedAgain);
    expect(state5Raw).not.toBeNull();
    const state5 = state5Raw!;
    const expected5 = state5.pair.scope;
    const draft5 = readNow(state5, ctx, expected5);
    expect(activeOption(draft5).final).toBe(6000);

    const ruleM = uiEvent(draft5, 'rule', 'm');
    const state6Raw = update117(state5, ctx, expected5, ruleM);
    expect(state6Raw).not.toBeNull();
    const state6 = state6Raw!;
    const draft6 = readNow(state6, ctx, state6.pair.scope);
    const option6 = activeOption(draft6);
    expect(option6.manual).toBe(false);
    expect(option6.final).toBe(720);
    expect(option6.selected).toBe('m');
    expect(state6.typed.has(draft6.active)).toBe(false);
  });

  it('adds an independent option, switches, rejects stale events, removes and undoes', () => {
    const ctx = makeCatalog();
    const state0 = openOrFail(ctx, makeSource({ amountCents: 2500 }));
    const expected0 = state0.pair.scope;

    const addedRaw = compare117(state0, ctx, expected0, 'opt2', {
      kind: 'bouquet',
      id: 'b1',
      sizeId: null,
    });
    expect(addedRaw).not.toBeNull();
    const state1 = addedRaw!;
    const expected1 = state1.pair.scope;
    const draft1 = readNow(state1, ctx, expected1);
    expect(draft1.options).toHaveLength(2);

    const opt1 = draft1.options.find((option) => option.id === 'opt1');
    const opt2 = draft1.options.find((option) => option.id === 'opt2');
    expect(opt1).toBeDefined();
    expect(opt1!.cost).toBe(1200);
    expect(opt2).toBeDefined();
    expect(opt2!.cost).toBe(400);

    const oldActiveId = draft1.active;
    const oldActive = activeOption(draft1);
    expect(oldActive.lines.length).toBeGreaterThan(0);
    const staleEvent = uiEvent(draft1, 'plus', oldActive.lines[0]!.id);
    const otherId = oldActiveId === 'opt1' ? 'opt2' : 'opt1';

    const switchEvent = uiEvent(draft1, 'option', otherId);
    const state2Raw = update117(state1, ctx, expected1, switchEvent);
    expect(state2Raw).not.toBeNull();
    const state2 = state2Raw!;
    const expected2 = state2.pair.scope;
    const draft2 = readNow(state2, ctx, expected2);
    expect(draft2.active).toBe(otherId);
    expect(update117(state2, ctx, expected2, staleEvent)).toBeNull();

    const partial = uiEvent(draft2, 'price', draft2.active, '12.');
    const state3Raw = update117(state2, ctx, expected2, partial);
    expect(state3Raw).not.toBeNull();
    const state3 = state3Raw!;
    const expected3 = state3.pair.scope;
    const draft3 = readNow(state3, ctx, expected3);
    const active3 = activeOption(draft3);
    expect(active3.price).toBe('12.');
    expect(active3.final).toBeNull();

    const backEvent = uiEvent(draft3, 'option', oldActiveId);
    const state4Raw = update117(state3, ctx, expected3, backEvent);
    expect(state4Raw).not.toBeNull();
    const state4 = state4Raw!;
    const expected4 = state4.pair.scope;
    const draft4 = readNow(state4, ctx, expected4);
    expect(draft4.active).toBe(oldActiveId);
    expect(prepare117(state4, ctx, expected4, 'inactive-v')).toBeNull();

    const removeEvent = uiEvent(draft4, 'removeOpt', draft4.active);
    const state5Raw = update117(state4, ctx, expected4, removeEvent);
    expect(state5Raw).not.toBeNull();
    const state5 = state5Raw!;
    const expected5 = state5.pair.scope;
    const draft5 = readNow(state5, ctx, expected5);
    expect(draft5.options).toHaveLength(1);
    expect(draft5.options[0]!.id).toBe(otherId);

    const undoneRaw = undo117(state5, ctx, expected5);
    expect(undoneRaw).not.toBeNull();
    const undone = undoneRaw!;
expect(undo117(state5, ctx, state4.pair.scope)).toBeNull(); expect(undone.pair).toEqual({ ...state4.pair, scope: { ...state4.pair.scope, revision: state4.pair.scope.revision + 2 } });
    const draft6 = readNow(undone, ctx, undone.pair.scope);
    expect(draft6.options).toHaveLength(2);
  });

  it('undoes a zero quantity to prior content with bumped pair and recipe revisions', () => {
    const ctx = makeCatalog();
    const state0 = openOrFail(ctx, makeSource({ amountCents: 2500 }));
    const expected0 = state0.pair.scope;
    const draft0 = readNow(state0, ctx, expected0);
    const option0 = activeOption(draft0);
    expect(option0.lines.length).toBeGreaterThan(0);
    const rosaId = option0.lines[0]!.id;

    const zero = uiEvent(draft0, 'qty', rosaId, '0');
    const state1Raw = update117(state0, ctx, expected0, zero);
    expect(state1Raw).not.toBeNull();
    const state1 = state1Raw!;
    const expected1 = state1.pair.scope;
    const draft1 = readNow(state1, ctx, expected1);
    expect(activeOption(draft1).cost).toBe(600);

    const undoneRaw = undo117(state1, ctx, expected1);
    expect(undoneRaw).not.toBeNull();
    const undone = undoneRaw!;
expect(undo117(state1, ctx, state0.pair.scope)).toBeNull(); expect(undone.pair).toEqual({ ...state0.pair, scope: { ...state0.pair.scope, revision: state0.pair.scope.revision + 2 }, parts: state0.pair.parts.map((part) => ({ ...part, recipe: { ...part.recipe, scope: { ...part.recipe.scope, revision: part.recipe.scope.revision + 2 } } })) });
    const draft2 = readNow(undone, ctx, undone.pair.scope);
    expect(activeOption(draft2).cost).toBe(1200);
  });

  it('rejects stale revisions and foreign event identity after another operation', () => {
    const ctx = makeCatalog();
    const state0 = openOrFail(ctx, makeSource({ amountCents: 2500 }));
    const expected0 = state0.pair.scope;
    const draft0 = readNow(state0, ctx, expected0);
    const option0 = activeOption(draft0);
    expect(option0.lines.length).toBeGreaterThan(0);
    const rosaId = option0.lines[0]!.id;

    const plus = uiEvent(draft0, 'plus', rosaId);
    const state1Raw = update117(state0, ctx, expected0, plus);
    expect(state1Raw).not.toBeNull();
    const state1 = state1Raw!;
    const expected1 = state1.pair.scope;
    const draft1 = readNow(state1, ctx, expected1);

    const nextEvent = uiEvent(draft1, 'auto');
    expect(update117(state1, ctx, expected0, nextEvent)).toBeNull();
    expect(read117(state1, ctx, expected0, HEAD)).toBeNull();
    expect(prepare117(state1, ctx, expected0, 'stale-v')).toBeNull();
    expect(undo117(state1, ctx, expected0)).toBeNull();
    expect(
      compare117(state1, ctx, expected0, 'opt2', {
        kind: 'bouquet',
        id: 'b1',
        sizeId: null,
      }),
    ).toBeNull();

    const foreignWorkshop: Event117 = { ...uiEvent(draft1, 'auto'), workshop: 'w-foreign' };
    expect(update117(state1, ctx, expected1, foreignWorkshop)).toBeNull();

    const foreignSession: Event117 = { ...uiEvent(draft1, 'auto'), sessionKey: 's-foreign' };
    expect(update117(state1, ctx, expected1, foreignSession)).toBeNull();

    const foreignProposal: Event117 = { ...uiEvent(draft1, 'auto'), proposal: 'p-foreign' };
    expect(update117(state1, ctx, expected1, foreignProposal)).toBeNull();

    const foreignOption: Event117 = { ...uiEvent(draft1, 'auto'), option: 'opt-foreign' };
    expect(update117(state1, ctx, expected1, foreignOption)).toBeNull();
  });

  it('prepares a frozen Sent whose entries equal displayed totals and leaks no photo key', () => {
    const ctx = makeCatalog();
    const state0 = openOrFail(ctx, makeSource({ amountCents: 2500 }));
    const expected0 = state0.pair.scope;

    const addedRaw = compare117(state0, ctx, expected0, 'opt2', {
      kind: 'bouquet',
      id: 'b1',
      sizeId: null,
    });
    expect(addedRaw).not.toBeNull();
    const sentinel = '0123456789abcdef0123456789abcdef';
    const state1 = {
      ...addedRaw!,
      pair: {
        ...addedRaw!.pair,
        parts: addedRaw!.pair.parts.map((part) =>
          part.id === addedRaw!.pair.scope.option ? { ...part, photoKey: sentinel } : part,
        ),
      },
    };
    const expected1 = state1.pair.scope;
    const draft = readNow(state1, ctx, expected1);
    expect(draft.options).toHaveLength(2);

    const sentRaw = prepare117(state1, ctx, expected1, 'sent-v1');
    expect(sentRaw).not.toBeNull();
    const sent = sentRaw!;
    expect(Object.isFrozen(sent)).toBe(true);
    expect(sent.options).toHaveLength(2);

    for (const option of draft.options) {
      const displayed = option.final;
      expect(displayed).not.toBeNull();
      const entry = sent.options.find((item) => item.optionId === option.id);
      expect(entry).toBeDefined();
      expect(entry!.priceCents).toBe(displayed);
    }

    const active = activeOption(draft);
    expect(active.attached).toBe(true);
    expect(active.photo).toBeNull();
    expect(JSON.stringify(draft).includes(sentinel)).toBe(false);
    expect(JSON.stringify(sent).includes(sentinel)).toBe(false);

    expect(Object.prototype.hasOwnProperty.call(sent, 'photoKey')).toBe(false);
    expect(JSON.stringify(sent).includes('photoKey')).toBe(false);
  });
});
