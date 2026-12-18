import { describe, expect, it } from 'vitest';
import type { CatalogDeps } from '../catalog/repository';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { UnlinkedTransport } from '../sync/http-transport';
import type { Scope117 } from '../../../shared/src/domain/recipe-edit117';
import type { Pair117, Part117 } from '../../../shared/src/domain/quote-options117';
import { changePair117 } from '../../../shared/src/domain/quote-options117';
import type { Binding117, Catalog117 } from './openEditor117';
import { reopenEditor117, saveEditor117, type Port117 } from './saveEditor117';
import { readQuotes, transitionQuote } from './repository';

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

function port(deps: CatalogDeps, current: (ctx: Catalog117) => boolean = () => true): Port117 {
  return { deps, current };
}

const FIELD_KEYS = [
  'createdBy',
  'createdAt',
  'entry',
  'useSeasonPrices',
  'status',
  'shareImage',
  'title',
  'draft117',
  'modelId',
  'variantId',
  'budgetCents',
  'lines',
  'references',
  'costCents',
  'finalPriceCents',
  'effectiveFactor',
].sort();

describe('saveEditor117', () => {
  it('creates and reopens state and base with a fresh session', async () => {
    const deps = dependencies();
    const ctx = catalog();
    const state = stateFor(ctx);

    const created = await saveEditor117(port(deps), ctx, state, state.pair.scope, 'cero', null);
    expect(created).not.toBeNull();
    if (created === null) return;

    expect(created.base['createdBy']).toBe('synthetic-author');
    expect(created.base['createdAt']).toBe('2026-11-27T05:59:59.000Z');
    expect(created.base['entry']).toBe('cero');
    expect(created.base['useSeasonPrices']).toBe(false);
    expect(created.base['status']).toBe('borrador');
    expect(created.base['shareImage']).toBe(false);
    expect(created.base['title']).toBe('Cotización');
    expect(typeof created.base['draft117']).toBe('string');
    expect(Object.keys(created.base).sort()).toEqual(FIELD_KEYS);

    const reopened = await reopenEditor117(port(deps), catalog('w', 's2'), 'q');
    expect(reopened).not.toBeNull();
    if (reopened === null) return;

      expect(reopened.state.pair.scope.session).toBe('s2');
      expect(reopened.state.pair.parts.every((item) => item.recipe.scope.session === 's2')).toBe(true);
      expect(reopened.state.pair.scope.revision).toBe(0);
      expect(reopened.state.pair.parts.map((item) => item.id)).toEqual(['a', 'b']);
      expect(reopened.state.catalogKey).toBe('cat');
      expect(reopened.state.typed.size).toBe(0);
      expect(reopened.base).toEqual(created.base);
      expect(await reopenEditor117(port({ ...deps, author: 'local' }), ctx, 'q')).toBeNull();
      expect(await saveEditor117(
        port(deps),
        ctx,
        { ...state, pair: { ...state.pair, parts: state.pair.parts.slice(0, 1) } },
        state.pair.scope,
        'cero',
        created.base,
      )).toBeNull();
  });
  it('rejects stripping details and stale writes after upgrading a paired draft', async () => {
    const deps = dependencies();
    const ctx = catalog();
    const state = stateFor(ctx);
    const created = (await saveEditor117(port(deps), ctx, state, state.pair.scope, 'cero', null))!;
    expect(created).not.toBeNull();
    expect(created.details).toBeUndefined();
    const details = { job: 'trabajo', channel: 'WhatsApp', names: [{ option: 'a', name: 'a' }, { option: 'b', name: 'b' }] } as const;
    const oldBase = { ...created.base };
    const upgraded = (await saveEditor117(port(deps), ctx, state, state.pair.scope, 'cero', oldBase, details))!;
    expect(upgraded).not.toBeNull();
    const fresh = catalog('w', 's2');
    const reopened = (await reopenEditor117(port(deps), fresh, 'q'))!;
    expect(reopened).not.toBeNull();
    expect(reopened.details).toEqual(details);
    expect(reopened.base['finalPriceCents']).toBe(created.base['finalPriceCents']);
    expect(reopened.base['title']).toBe('Cotización');
    expect(reopened.state.pair.scope.option).toBe('a');
    expect(await saveEditor117(port(deps), fresh, reopened.state, reopened.state.pair.scope, 'cero', reopened.base)).toBeNull();
    expect(await saveEditor117(port(deps), fresh, reopened.state, reopened.state.pair.scope, 'cero', oldBase, details)).toBeNull();
    expect(await saveEditor117(port(deps, () => false), ctx, state, state.pair.scope, 'cero', upgraded.base, details)).toBeNull();
    const unchanged = (await reopenEditor117(port(deps), fresh, 'q'))!;
    expect(unchanged.base).toEqual(reopened.base);
    expect(reopened.state.pair).not.toHaveProperty('details');
    const updatedDetails = { ...details, job: 'otro' };
    const updated = (await saveEditor117(port(deps), fresh, reopened.state, reopened.state.pair.scope, 'cero', reopened.base, updatedDetails))!;
    expect(updated).not.toBeNull();
    expect(updated?.details).toEqual(updatedDetails);
    expect(updated?.state.pair).not.toHaveProperty('details');
    const freshUpdated = catalog('w', 's2');
    const reopenedUpdated = (await reopenEditor117(port(deps), freshUpdated, 'q'))!;
    expect(reopenedUpdated).not.toBeNull();
    expect(reopenedUpdated.details).toEqual(updatedDetails);
  });
  it('blocks a stale port', async () => {
    const deps = dependencies();
    const ctx = catalog();
    const state = stateFor(ctx);

    const saved = await saveEditor117(port(deps, () => false), ctx, state, state.pair.scope, 'cero', null);
    expect(saved).toBeNull();
  });

  it('blocks a foreign workshop', async () => {
    const deps = dependencies();
    const ctx = catalog('externo');
    const state = stateFor(ctx);

    const saved = await saveEditor117(port(deps), ctx, state, state.pair.scope, 'cero', null);
    expect(saved).toBeNull();
  });

  it('blocks invalid inactive typed price', async () => {
    const deps = dependencies();
    const ctx = catalog();
    const state = stateFor(ctx);
    const invalid: Binding117 = {
      ...state,
      typed: new Map<string, string>([['b', '12.']]),
    };

    const saved = await saveEditor117(port(deps), ctx, invalid, invalid.pair.scope, 'cero', null);
    expect(saved).toBeNull();
  });

  it('blocks attachments', async () => {
    const deps = dependencies();
    const ctx = catalog();
    const state = stateFor(ctx);
    const photoPair: Pair117 = {
      ...state.pair,
      parts: state.pair.parts.map((item) =>
        item.id === 'a' ? { ...item, photoKey: 'synthetic-photo' } : item,
      ),
    };
    const invalid: Binding117 = { ...state, pair: photoPair };

    const saved = await saveEditor117(port(deps), ctx, invalid, photoPair.scope, 'cero', null);
    expect(saved).toBeNull();
  });

  it('updates, rejects stale base, and preserves latest', async () => {
    const deps = dependencies();
    const ctx = catalog();
    const state = stateFor(ctx);

    const created = await saveEditor117(port(deps), ctx, state, state.pair.scope, 'cero', null);
    expect(created).not.toBeNull();
    if (created === null) return;

    const changed: Pair117 | null | undefined = changePair117(
      created.state.pair,
      created.state.pair.scope,
      { kind: 'description', text: 'new' },
    );
    expect(changed).not.toBeNull();
    expect(changed).not.toBeUndefined();
    if (changed === null || changed === undefined) return;

    const nextState: Binding117 = { ...created.state, pair: changed };
    const updated = await saveEditor117(port(deps), ctx, nextState, changed.scope, 'cero', created.base);
    expect(updated).not.toBeNull();
    if (updated === null) return;
    expect(updated.base).not.toEqual(created.base);

    const stale = await saveEditor117(port(deps), ctx, nextState, changed.scope, 'cero', created.base);
    expect(stale).toBeNull();

    const reopened = await reopenEditor117(port(deps), catalog(), 'q');
    expect(reopened).not.toBeNull();
    if (reopened === null) return;

    expect(reopened.state.pair.parts[0]?.description).toBe('new');
    expect(reopened.state.pair.parts.map((item) => item.id)).toEqual(['a', 'b']);
    expect(reopened.state.pair.scope.revision).toBe(0);
    expect(reopened.base).toEqual(updated.base);
  });

  it('keeps legacy reads empty and rejects legacy transition', async () => {
    const deps = dependencies();
    const ctx = catalog();
    const state = stateFor(ctx);

    const created = await saveEditor117(port(deps), ctx, state, state.pair.scope, 'cero', null);
    expect(created).not.toBeNull();

    const record = await deps.store.getRecord('quote', 'q');
    expect(record).not.toBeNull();
    if (record === null) return;

    expect(readQuotes([record]).quotes).toEqual([]);
    await expect(transitionQuote(deps, 'q', 'cancelada')).rejects.toThrow();
  });
});
