import { describe, expect, it } from 'vitest';
import { accept } from '../src/domain/sent-quote';
import { changePair117, reviewPair117, type Pair117, type PairAction117, type Part117 } from '../src/domain/quote-options117';
import type { Recipe117, Row117, Scope117 } from '../src/domain/recipe-edit117';
import type { Factor } from '../src/domain/pricing';
import type { QuoteMaterialLine } from '../src/domain/quote';

const WS = 'ws-1';
const SS = 'sess-1';
const PR = 'prop-1';

const FACTORS: readonly Factor[] = [
  { id: 'base', label: 'Base', multiplier: '1', isBase: true },
];

function scope(option: string, revision = 0): Scope117 {
  return { workshop: WS, session: SS, proposal: PR, option, revision };
}

function materialLine(qty = '1', packagePriceCents = 1000): QuoteMaterialLine {
  return {
    type: 'material',
    measure: 'unidad',
    qty,
    packagePriceCents,
    unitsPerPackage: 1,
    applyFactor: true,
    materialId: 'mat-1',
    name: 'Resin',
    kind: 'material',
    recipeUnit: 'g',
    seasonApplied: false,
  };
}

function row(id = 'row-1', qty = '1', packagePriceCents = 1000): Row117 {
  return { id, line: materialLine(qty, packagePriceCents) };
}

function recipe(option: string, revision = 3, qty = '1'): Recipe117 {
  return { scope: scope(option, revision), rows: [row('row-1', qty)] };
}

function part(
  id: string,
  priceCents = 12500,
  status: Part117['status'] = 'ready',
  model: string | null = 'M1',
  size: string | null = 'L',
): Part117 {
  return {
    id,
    model,
    size,
    recipe: recipe(id),
    intent: { kind: 'fixed', cents: priceCents, source: 'typed', reason: 'lab' },
    status,
    description: `desc-${id}`,
    photoKey: `photo-${id}`,
  };
}

function pair(
  parts: readonly Part117[],
  active = parts[0]?.id ?? '',
  revision = 0,
): Pair117 {
  return { scope: scope(active, revision), parts, budget: null, factors: FACTORS };
}

describe('quote-options117', () => {
  it('chooses the other option, switches active scope and advances revision', () => {
    const a = part('opt-a', 12500);
    const b = part('opt-b', 2300, 'ready', 'M2', 'S');
    const p = pair([a, b], 'opt-a', 2);

    const next = changePair117(p, p.scope, { kind: 'choose', id: 'opt-b' });
    expect(next).not.toBeNull();
    if (!next) return;

    expect(next.scope).toEqual(scope('opt-b', 3));
    expect(next.parts.map((item) => item.id)).toEqual(['opt-a', 'opt-b']);
    expect(next.parts[0]).toBe(a);
    expect(next.parts[1]).toBe(b);
    expect(changePair117(p, p.scope, { kind: 'choose', id: 'missing' })).toBeNull();
  });

  it('adds a second distinct scoped part as the new active part and keeps the pair budget', () => {
    const a = part('opt-a', 12500);
    const b = part('opt-b', 2300, 'ready', 'M2', 'S');
    const c = part('opt-c', 1800, 'ready', 'M3', 'M');
    const one: Pair117 = { ...pair([a], 'opt-a', 1), budget: 50000 };

    const next = changePair117(one, one.scope, { kind: 'add', part: c });
    expect(next).not.toBeNull();
    if (!next) return;

    expect(next.scope).toEqual(scope('opt-c', 2));
    expect(next.parts.map((item) => item.id)).toEqual(['opt-a', 'opt-c']);
    expect(next.parts[1]).toBe(c);
    expect(next.budget).toBe(50000);

    const two = pair([a, b], 'opt-a', 0);
    expect(changePair117(two, two.scope, { kind: 'add', part: c })).toBeNull();
    expect(changePair117(one, one.scope, { kind: 'add', part: a })).toBeNull();

    const bad: Part117 = { ...c, id: 'opt-d', recipe: recipe('opt-x') };
    expect(changePair117(one, one.scope, { kind: 'add', part: bad })).toBeNull();
  });

  it('removes the active part only when two exist, then immediate undo restores order and active', () => {
    const a = part('opt-a', 12500);
    const b = part('opt-b', 2300, 'ready', 'M2', 'S');
    const p = pair([a, b], 'opt-b', 4);
    const pristine = structuredClone([a, b]);
    const removed = changePair117(p, p.scope, { kind: 'remove' });
    expect(removed).not.toBeNull();
    if (!removed) return;

    expect(removed.scope).toEqual(scope('opt-a', 5));
    expect(removed.parts).toEqual([a]);
    b.photoKey = 'photo-opt-b-mutated';
    b.intent = { kind: 'fixed', cents: 9999, source: 'typed', reason: 'mutated' };
    b.recipe.rows[0]!.line.qty = '9';

    const undone = changePair117(removed, removed.scope, { kind: 'undo' });
    expect(undone).not.toBeNull();
    if (!undone) return;

    expect(undone.scope).toEqual(scope('opt-b', 6));
    expect(undone.parts).toEqual(pristine);
    expect(undone.parts[0]).not.toBe(a);
    expect(undone.parts[1]).not.toBe(b);

    const one = pair([a], 'opt-a', 0);
    expect(changePair117(one, one.scope, { kind: 'remove' })).toBeNull();
  });

  it('rejects undo when it is not immediate or no removal output exists', () => {
    const a = part('opt-a', 12500);
    const b = part('opt-b', 2300, 'ready', 'M2', 'S');
    const p = pair([a, b], 'opt-a', 0);

    expect(changePair117(p, p.scope, { kind: 'undo' })).toBeNull();

    const removed = changePair117(p, p.scope, { kind: 'remove' });
    expect(removed).not.toBeNull();
    if (!removed) return;

    const edited = changePair117(removed, removed.scope, { kind: 'description', text: 'after removal' });
    expect(edited).not.toBeNull();
    if (!edited) return;

    expect(changePair117(edited, edited.scope, { kind: 'undo' })).toBeNull();
  });

  it('replaces only the active part for intent, description and photo', () => {
    const a = part('opt-a', 12500);
    const b = part('opt-b', 2300, 'ready', 'M2', 'S');
    const p = pair([a, b], 'opt-a', 0);

    const n1 = changePair117(p, p.scope, {
      kind: 'intent',
      intent: { kind: 'fixed', cents: 9900, source: 'typed', reason: 'lab-2' },
    });
    expect(n1).not.toBeNull();
    if (!n1) return;
    expect(n1.scope).toEqual(scope('opt-a', 1));
    expect(n1.parts[0]!.intent).toEqual({ kind: 'fixed', cents: 9900, source: 'typed', reason: 'lab-2' });
    expect(n1.parts[1]).toBe(b);
    expect(a.intent).toEqual({ kind: 'fixed', cents: 12500, source: 'typed', reason: 'lab' });

    const n2 = changePair117(n1, n1.scope, { kind: 'description', text: 'changed' });
    expect(n2).not.toBeNull();
    if (!n2) return;
    expect(n2.scope).toEqual(scope('opt-a', 2));
    expect(n2.parts[0]!.description).toBe('changed');
    expect(n2.parts[1]).toBe(b);

    const n3 = changePair117(n2, n2.scope, { kind: 'photo', key: null });
    expect(n3).not.toBeNull();
    if (!n3) return;
    expect(n3.scope).toEqual(scope('opt-a', 3));
    expect(n3.parts[0]!.photoKey).toBeNull();
    expect(n3.parts[1]).toBe(b);

    expect(changePair117(p, p.scope, {
      kind: 'intent',
      intent: { kind: 'fixed', cents: 0, source: 'typed' },
    })).toBeNull();
  });

  it('applies recipe changes to the active option only and rejects invalid recipe changes', () => {
    const a = part('opt-a', 12500);
    const b = part('opt-b', 2300, 'ready', 'M2', 'S');
    const p = pair([a, b], 'opt-a', 1);

    const next = changePair117(p, p.scope, {
      kind: 'recipe',
      change: { kind: 'set', id: 'row-1', qty: '2' },
    });
    expect(next).not.toBeNull();
    if (!next) return;

    expect(next.scope).toEqual(scope('opt-a', 2));
    expect(next.parts[0]!.recipe.rows[0]!.line).toMatchObject({ qty: '2' });
    expect(next.parts[0]!.recipe.scope).toEqual(scope('opt-a', 4));
    expect(next.parts[1]).toBe(b);

    expect(changePair117(p, p.scope, {
      kind: 'recipe',
      change: { kind: 'set', id: 'missing', qty: '2' },
    })).toBeNull();
  });

  it('resizes the active part, keeps identity fields and validates the incoming recipe scope', () => {
    const a = part('opt-a', 12500, 'pending');
    const b = part('opt-b', 2300, 'ready', 'M2', 'S');
    const p = pair([a, b], 'opt-a', 1);
    const incoming: Recipe117 = { scope: scope('opt-a', 7), rows: [row('row-1', '3')] };

    const next = changePair117(p, p.scope, {
      kind: 'resize',
      size: 'XL',
      recipe: incoming,
      status: 'ready',
    });
    expect(next).not.toBeNull();
    if (!next) return;

    const active = next.parts[0]!;
    expect(next.scope).toEqual(scope('opt-a', 2));
    expect(active.id).toBe('opt-a');
    expect(active.size).toBe('XL');
    expect(active.status).toBe('ready');
    expect(active.recipe).toEqual(incoming);
    expect(active.intent).toEqual(a.intent);
    expect(active.description).toBe(a.description);
    expect(active.photoKey).toBe(a.photoKey);
    expect(next.parts[1]).toBe(b);

    expect(changePair117(p, p.scope, {
      kind: 'resize',
      size: 'XL',
      recipe: recipe('opt-b', 7),
      status: 'ready',
    })).toBeNull();
  });

  it('rejects every action when the expected scope is stale or has different fields', () => {
    const a = part('opt-a', 12500);
    const b = part('opt-b', 2300, 'ready', 'M2', 'S');
    const c = part('opt-c', 1800, 'ready', 'M3', 'M');
    const p = pair([a, b], 'opt-a', 5);
    const stale = { ...p.scope, revision: 6 };
    const actions: readonly PairAction117[] = [
      { kind: 'choose', id: 'opt-b' },
      { kind: 'remove' },
      { kind: 'intent', intent: { kind: 'auto' } },
      { kind: 'description', text: 'stale' },
      { kind: 'photo', key: 'photo-x' },
      { kind: 'recipe', change: { kind: 'step', id: 'row-1', by: 1 } },
      { kind: 'resize', size: 'M', recipe: recipe('opt-a', 4), status: 'ready' },
    ];

    for (const action of actions) {
      expect(changePair117(p, stale, action)).toBeNull();
      expect(changePair117(p, { ...p.scope, session: 'session-stale' }, action)).toBeNull();
      expect(changePair117(p, { ...p.scope, proposal: 'proposal-stale' }, action)).toBeNull();
      expect(changePair117(p, { ...p.scope, option: 'option-stale' }, action)).toBeNull();
    }

    const one = pair([a], 'opt-a', 5);
    expect(changePair117(one, { ...one.scope, revision: 6 }, { kind: 'add', part: c })).toBeNull();

    const removed = changePair117(p, p.scope, { kind: 'remove' });
    expect(removed).not.toBeNull();
    if (!removed) return;
    expect(changePair117(removed, { ...removed.scope, revision: removed.scope.revision + 1 }, { kind: 'undo' })).toBeNull();
    expect(changePair117(p, { ...p.scope, workshop: 'ws-2' }, { kind: 'choose', id: 'opt-b' })).toBeNull();
  });

  it('reviews both ready options with exact prices, order, frozen Sent and whitelisted entries', () => {
    const a = part('opt-a', 12500);
    const b = part('opt-b', 2300, 'ready', 'M2', 'S');
    const p = pair([a, b], 'opt-a', 0);

    const sent = reviewPair117(p, p.scope, 'ver-1');
    expect(sent).not.toBeNull();
    if (!sent) return;

    expect(Object.isFrozen(sent)).toBe(true);
    expect(sent.workshopId).toBe(WS);
    expect(sent.proposalId).toBe(PR);
    expect(sent.versionId).toBe('ver-1');
    expect(sent.options).toEqual([
      { optionId: 'opt-a', variantId: JSON.stringify(['M1', 'L']), priceCents: 12500 },
      { optionId: 'opt-b', variantId: JSON.stringify(['M2', 'S']), priceCents: 2300 },
    ]);

    for (const option of sent.options) {
      expect(Object.keys(option).sort()).toEqual(['optionId', 'priceCents', 'variantId']);
    }
    const raw = JSON.stringify(sent);
    expect(raw).not.toContain('undo');
    expect(raw).not.toContain('photo-opt-a');
    expect(raw).not.toContain('photo-opt-b');
    expect(raw).not.toContain('desc-opt-a');
    expect(raw).not.toContain('recipe');

    const removed = changePair117(p, p.scope, { kind: 'remove' });
    expect(removed).not.toBeNull();
    if (!removed) return;
    const oneSent = reviewPair117(removed, removed.scope, 'ver-2');
    expect(oneSent).not.toBeNull();
    if (!oneSent) return;
    expect(oneSent.options).toHaveLength(1);
    const oneRaw = JSON.stringify(oneSent);
    expect(oneRaw).not.toContain('undo');
    expect(oneRaw).not.toContain('snapshot');
    expect(oneRaw).not.toContain('owner');
  });

  it('returns null from review for non-ready options, bad ownership/row integrity, budget refusal and bad input', () => {
    const a = part('opt-a', 12500);
    const b = part('opt-b', 2300, 'ready', 'M2', 'S');
    const p = pair([a, b], 'opt-a', 0);

    const pending = part('opt-b', 2300, 'pending', 'M2', 'S');
    const pendingPair = pair([a, pending], 'opt-a', 0);
    expect(reviewPair117(pendingPair, pendingPair.scope, 'ver-1')).toBeNull();

    const staleStatus = part('opt-b', 2300, 'stale', 'M2', 'S');
    const stalePair = pair([a, staleStatus], 'opt-a', 0);
    expect(reviewPair117(stalePair, stalePair.scope, 'ver-1')).toBeNull();

    const badOwner: Part117 = { ...b, recipe: recipe('opt-a') };
    const ownerPair = pair([a, badOwner], 'opt-a', 0);
    expect(reviewPair117(ownerPair, ownerPair.scope, 'ver-1')).toBeNull();

    const baseRow = row();
    const badRow: Part117 = {
      ...b,
      recipe: { scope: scope('opt-b'), rows: [{ ...baseRow, id: '' }] },
    };
    const rowPair = pair([a, badRow], 'opt-a', 0);
    expect(reviewPair117(rowPair, rowPair.scope, 'ver-1')).toBeNull();

    const low: Pair117 = { ...pair([a, b], 'opt-a', 0), budget: 500 };
    expect(reviewPair117(low, low.scope, 'ver-1')?.options.map((o) => o.priceCents)).toEqual([12500, 2300]);
    expect(reviewPair117({ ...low, budget: -0 }, low.scope, 'ver-1')).toBeNull();

    expect(reviewPair117(p, { ...p.scope, revision: 1 }, 'ver-1')).toBeNull();
    expect(reviewPair117(p, p.scope, '   ')).toBeNull();
  });
  it('allows discounted second option with or without reason and rejects zero price', () => {
    const a = part('opt-a');
    const b: Part117 = {
      ...part('opt-b'),
      intent: { kind: 'fixed', cents: 500, source: 'discount', reason: '' },
    };
    const p = pair([a, b]);
    const sentEmpty = reviewPair117(p, p.scope, 'v');
    expect(sentEmpty).not.toBeNull();
    expect(sentEmpty?.options[1]?.priceCents).toBe(500);
    expect(JSON.stringify(sentEmpty)).not.toContain('yes');
    const fixedB: Part117 = {
      ...b,
      intent: { kind: 'fixed', cents: 500, source: 'discount', reason: 'yes' },
    };
    const recreated = pair([a, fixedB]);
    const sentReason = reviewPair117(recreated, recreated.scope, 'v');
    expect(sentReason).not.toBeNull();
    expect(sentReason?.options[1]?.priceCents).toBe(500);
    expect(JSON.stringify(sentReason)).not.toContain('yes');
    const zeroB: Part117 = {
      ...b,
      intent: { kind: 'fixed', cents: 0, source: 'discount', reason: '' },
    };
    const zero = pair([a, zeroB]);
    expect(reviewPair117(zero, zero.scope, 'v')).toBeNull();
  });

  it('reviews auto option at budget and after stepping recipe', () => {
    const a = part('a');
    const b = part('b');
    const p = pair([a, b], 'a');
    a.intent = { kind: 'auto' };
    p.budget = 1500;
    p.factors = [
      { id: 'base', label: 'Base', multiplier: '2', isBase: true },
      { id: 'low', label: 'Low', multiplier: '1', isBase: false },
    ];
    expect(reviewPair117(p, p.scope, 'v')?.options[0]?.priceCents).toBe(1500);
    const stepped = changePair117(p, p.scope, { kind: 'recipe', change: { kind: 'step', id: 'row-1', by: 1 } })!;
    const reviewed = reviewPair117(stepped, stepped.scope, 'v2')!;
    expect(reviewed.options[0]?.priceCents).toBe(4000);
    expect(reviewed.options[1]?.priceCents).toBe(12500);
  });

  it('removes row, chooses b then a, and rejects undo', () => {
    const p = pair([part('a'), part('b')], 'a');
    const removed = changePair117(p, p.scope, { kind: 'recipe', change: { kind: 'set', id: 'row-1', qty: '0' } })!;
    const chosenB = changePair117(removed, removed.scope, { kind: 'choose', id: 'b' })!;
    const chosenA = changePair117(chosenB, chosenB.scope, { kind: 'choose', id: 'a' })!;
    expect(changePair117(chosenA, chosenA.scope, { kind: 'recipe', change: { kind: 'undo' } })).toBeNull();
  });

  it('supports recipe remove undo and rejects stale undo and revision overflow', () => {
    const a = part('opt-a');
    const p = pair([a]);
    const originalRows = p.parts[0]!.recipe.rows;
    const remove: PairAction117 = {
      kind: 'recipe',
      change: { kind: 'set', id: 'row-1', qty: '0' },
    };
    const undo: PairAction117 = {
      kind: 'recipe',
      change: { kind: 'undo' },
    };
    const removed = changePair117(p, p.scope, remove)!;
    expect(removed).not.toBeNull();
    expect(removed.parts[0]!.recipe.rows).toHaveLength(0);
    const undone = changePair117(removed, removed.scope, undo)!;
    expect(undone).not.toBeNull();
    expect(undone.parts[0]!.recipe.rows).toEqual(originalRows);
    expect(changePair117({ ...removed }, removed.scope, undo)).toBeNull();
    const described = changePair117(removed, removed.scope, {
      kind: 'description',
      text: 'x',
    })!;
    expect(described).not.toBeNull();
    expect(changePair117(described, described.scope, undo)).toBeNull();
    const maxed = pair([a], 'opt-a', Number.MAX_SAFE_INTEGER - 1);
    expect(changePair117(maxed, maxed.scope, remove)).toBeNull();
  });
  it('accepts a non-active reviewed option', () => {
    const a = part('opt-a', 12500);
    const b = part('opt-b', 2300, 'ready', 'M2', 'S');
    const p = pair([a, b], 'opt-a', 0);
    const sent = reviewPair117(p, p.scope, 'ver-1');
    expect(sent).not.toBeNull();
    if (!sent) return;

    const accepted = accept(sent, {
      workshopId: WS,
      proposalId: PR,
      versionId: 'ver-1',
      optionId: 'opt-b',
      variantId: JSON.stringify(['M2', 'S']),
    });

    expect(accepted.accepted?.optionId).toBe('opt-b');
    expect(accepted.accepted?.optionId).not.toBe(p.scope.option);
  });

  it('prevents removal when the follow-up undo revision would overflow and allows the boundary below it', () => {
    const a = part('opt-a', 12500);
    const b = part('opt-b', 2300, 'ready', 'M2', 'S');

    const near = pair([a, b], 'opt-a', Number.MAX_SAFE_INTEGER - 2);
    const removed = changePair117(near, near.scope, { kind: 'remove' });
    expect(removed).not.toBeNull();
    if (!removed) return;
    expect(removed.scope.revision).toBe(Number.MAX_SAFE_INTEGER - 1);

    const undone = changePair117(removed, removed.scope, { kind: 'undo' });
    expect(undone).not.toBeNull();
    if (!undone) return;
    expect(undone.scope).toEqual(scope('opt-a', Number.MAX_SAFE_INTEGER));

    const edge = pair([a, b], 'opt-a', Number.MAX_SAFE_INTEGER - 1);
    expect(changePair117(edge, edge.scope, { kind: 'remove' })).toBeNull();
  });
});
