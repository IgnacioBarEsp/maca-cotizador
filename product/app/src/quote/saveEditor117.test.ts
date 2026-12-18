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
import { step117, type Workspace117 } from './workspace117';
import { saveWorkspace117, reopenWorkspace117 } from './saveWorkspace117';
import { listDrafts117, selectDrafts117 } from './listDrafts117';
import { readImage, pendingImages } from '../catalog/images';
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
  it('removes b after switching active and reopens only a', async () => {
    const deps = dependencies();
    const ctx = catalog();
    const state = stateFor(ctx);
    const shown: Workspace117 = {
      ctx, page: 'editor', binding: state, entry: 'cero', dialog: null, undo: null,
      names: new Map([['a', 'Rosa azul'], ['b', 'Lirio']]),
      job: 'Modelo', channel: 'Teléfono',
    };
    const initial = (await saveWorkspace117(port(deps), shown, () => shown, null))!; const switched = step117(initial.state, initial.state, ctx, {
      kind: 'editor',
      event: { kind: 'option', workshop: 'w', sessionKey: 's', proposal: 'q', option: 'a', id: 'b' },
    }, deps.newId)!;
    const removed = step117(switched.state, switched.state, ctx, {
      kind: 'editor',
      event: { kind: 'removeOpt', workshop: 'w', sessionKey: 's', proposal: 'q', option: 'b' },
    }, deps.newId)!;
    const expired = step117(removed.state, removed.state, ctx, { kind: 'expire' }, deps.newId)!;
    const result = await saveWorkspace117(port(deps), expired.state, () => expired.state, initial.base);
    expect(result).not.toBeNull();
    const saved = result!;
    const reopened = await reopenWorkspace117(port(deps), catalog('w', 's2'), 'q');
    expect(reopened).not.toBeNull();
    const fresh = reopened!.state;
    expect([...fresh.names!.keys()]).toEqual(['a']);
    expect(fresh.names!.has('b')).toBe(false);
    expect(fresh.names!.get('a')).toBe('Rosa azul');
  });

  it('allows own acknowledged pending update with saved base', async () => {
    const deps = dependencies();
    const ctx = catalog();
    const state = stateFor(ctx);
    const initial: Workspace117 = {
      ctx, page: 'editor', binding: state, entry: 'cero', dialog: null, undo: null,
      names: new Map([['a', 'Rosa azul'], ['b', 'Lirio']]),
      job: 'Modelo', channel: 'Teléfono',
    };
    const initialResult = await saveWorkspace117(port(deps), initial, () => initial, null);
    expect(initialResult).not.toBeNull();
    const saved = initialResult!;
    const head = (await deps.store.listPending()).at(-1)!.op.opId;
    const getRecord = deps.store.getRecord.bind(deps.store);
    deps.store.listPending = async () => [];
    deps.store.getRecord = async (...args) => {
      const record = (await getRecord(...args))!;
      return { ...record, revision: 1, lastOpId: head };
    };
    const changed = {state:{...saved.state, job:'edited'}};
    const updated = await saveWorkspace117(port(deps), changed.state, () => changed.state, saved.base);
    expect(updated).not.toBeNull();
  });

  it('rejects stale save with saved base when last op is foreign', async () => {
    const deps = dependencies();
    const ctx = catalog();
    const state = stateFor(ctx);
    const initial: Workspace117 = {
      ctx, page: 'editor', binding: state, entry: 'cero', dialog: null, undo: null,
      names: new Map([['a', 'Rosa azul'], ['b', 'Lirio']]),
      job: 'Modelo', channel: 'Teléfono',
    };
    const initialResult = await saveWorkspace117(port(deps), initial, () => initial, null);
    expect(initialResult).not.toBeNull();
    const saved = initialResult!;
    const getRecord = deps.store.getRecord.bind(deps.store);
    deps.store.listPending = async () => [];
    deps.store.getRecord = async (...args) => {
      const record = (await getRecord(...args))!;
      return { ...record, revision: 7, lastOpId: 'foreign' };
    };
    const changed = {state:{...saved.state, job:'edited'}};
    const updated = await saveWorkspace117(port(deps), changed.state, () => changed.state, saved.base);
    expect(updated).toBeNull();
  });

  it('saves workspace with undo, expiry, and exact reduction', async () => {
    const deps = dependencies();
    const ctx = catalog();
    const state = stateFor(ctx);
    const shown: Workspace117 = {
      ctx, page: 'editor', binding: state, entry: 'cero', dialog: null, undo: null,
      names: new Map([['a', 'Rosa azul'], ['b', 'Lirio']]),
    job: 'Modelo', channel: 'Teléfono',
    };
    const [first, second] = await Promise.all([
      saveWorkspace117(port(deps), shown, () => shown, null),
      saveWorkspace117(port(deps), shown, () => shown, null),
    ]);
    expect([first, second].filter((saved) => saved !== null)).toHaveLength(1);
    const saved = (first ?? second)!;
    expect(saved.status).toBe('local');
    const fresh = catalog('w', 's2');
    const reopened = (await reopenWorkspace117(port(deps), fresh, 'q'))!;
    expect(reopened).not.toBeNull();
    expect(reopened.state.job).toBe('Modelo');
    expect(reopened.state.channel).toBe('Teléfono');
    expect(JSON.stringify(reopened.state.binding?.pair.scope)).toContain('"s2"');
    expect(reopened.state.undo).toBeNull();
    expect(await reopenWorkspace117(port(deps, () => false), fresh, 'q')).toBeNull();
    expect(await reopenWorkspace117(port(deps), catalog('other', 's2'), 'q')).toBeNull();
    expect(reopened.state.names?.get('a')).toBe('Rosa azul');
    expect(reopened.state.names?.get('b')).toBe('Lirio');
    expect(reopened.base['finalPriceCents']).toBe(saved.base['finalPriceCents']);
    expect(reopened.state.binding?.pair.parts[0]?.recipe.rows[0]?.line.qty).toBe('2');
    expect(reopened.state.binding?.pair.scope.option).toBe('a');
    expect(reopened.state.binding?.pair.parts.map((p) => p.status)).toEqual(['ready', 'ready']);
    const remove = { kind: 'editor', event: { kind: 'removeOpt', workshop: 'w', sessionKey: 's', proposal: 'q', option: 'a' } } as const;
    const s = saved.state;
    const pending = step117(s, s, ctx, remove, deps.newId)!;
    expect(pending.state.undo).toBe('option');
    expect(await saveWorkspace117(port(deps), pending.state, () => pending.state, saved.base)).toBeNull();
    const undone = step117(pending.state, pending.state, ctx, { kind: 'undo' }, deps.newId)!;
    expect(undone.state.undo).toBeNull();
    const both = (await saveWorkspace117(port(deps), undone.state, () => undone.state, saved.base))!;
    expect(both).not.toBeNull();
    expect(both.state.names?.get('a')).toBe('Rosa azul');
    expect(both.state.names?.get('b')).toBe('Lirio');
    const pendingAgain = step117(both.state, both.state, ctx, remove, deps.newId)!;
    const expired = step117(pendingAgain.state, pendingAgain.state, ctx, { kind: 'expire' }, deps.newId)!;
    expect(expired.state.withdrawn).toBe('a');
    const missing: Workspace117 = { ...expired.state, withdrawn: null };
    const wrong: Workspace117 = { ...expired.state, withdrawn: 'b' };
    expect(await saveWorkspace117(port(deps), missing, () => missing, both.base)).toBeNull();
    expect(await saveWorkspace117(port(deps), wrong, () => wrong, both.base)).toBeNull();
    const reduced = (await saveWorkspace117(port(deps), expired.state, () => expired.state, both.base))!;
    expect(reduced).not.toBeNull();
    expect(await saveWorkspace117(port(deps), expired.state, () => both.state, reduced.base)).toBeNull();
    expect(await saveWorkspace117(port(deps), expired.state, () => expired.state, both.base)).toBeNull();
    const after = (await reopenWorkspace117(port(deps), catalog('w', 's3'), 'q'))!;
    expect(after.state.names?.get('b')).toBe('Lirio');
    expect(after.state.names?.has('a')).toBe(false);
    expect(after.state.withdrawn ?? null).toBeNull();
    expect(after.state.binding?.pair.parts.map((p) => p.id)).toEqual(['b']);
    expect(String(reduced.base['draft117'])).not.toContain('Rosa azul');
  });
const setupSaveEditor117 = () => {
  const deps = dependencies();
  const ctx = catalog();
  const state = stateFor(ctx);
  const shown: Workspace117 = {
    ctx, page: 'editor', binding: state, entry: 'cero', dialog: null, undo: null,
    names: new Map([['a', 'Rosa azul'], ['b', 'Lirio']]),
    job: 'Modelo', channel: 'Teléfono',
  };
  return { deps, ctx, shown };
};
describe('listDrafts117', () => {
  it('lists a saved synthetic draft without private fields', async () => {
    const { deps, ctx, shown } = setupSaveEditor117();
    await saveWorkspace117(port(deps), shown, () => shown, null);
    const rows = await listDrafts117(port(deps), ctx);
    expect(rows).not.toBeNull();
    if (!rows) throw new Error('expected drafts');
    expect(rows).toHaveLength(1);
    const row = rows[0];
    if (!row) throw new Error('expected draft row');
    expect(row.title).toBe('Modelo · $10.40');
    expect(row.detail).toBe('Sin cliente · Rosa azul');
    expect(JSON.stringify(rows)).not.toContain('private-test');
    const phone = selectDrafts117(rows, 'TELÉFONO lirio', 0, null);
    expect(phone.resume).toBeNull();
    expect(phone.rest).toHaveLength(1);
    const model = selectDrafts117(rows, 'modelo', 0, null);
    expect(model.rest).toHaveLength(1);
    expect(selectDrafts117(rows, 'no-such-draft-xyz', 0, null).rest).toHaveLength(0);
    expect(selectDrafts117(rows, 'modelo', 99, null).rest).toHaveLength(0);
    const resumed = selectDrafts117(rows, 'modelo', 0, row.id);
    expect(resumed.resume?.id).toBe(row.id);
    expect(resumed.rest).toHaveLength(0);
    const snapshot = JSON.stringify(rows);
    selectDrafts117(rows, 'TELÉFONO lirio', 0, null);
    selectDrafts117(rows, 'modelo', 0, row.id);
    expect(JSON.stringify(rows)).toBe(snapshot);
    const otherCtx = catalog('other', 's2');
    const otherRows = await listDrafts117(port(deps), otherCtx);
    expect(otherRows).toEqual([]);
  });

  it('returns null for a stale port before and after a delayed read', async () => {
    const { deps, ctx, shown } = setupSaveEditor117();
    await saveWorkspace117(port(deps), shown, () => shown, null);
    let current = true;
    const original = deps.store.listRecords.bind(deps.store);
    deps.store.listRecords = async (...args: Parameters<typeof deps.store.listRecords>) => {
      const records = await original(...args);
      await Promise.resolve();
      current = false;
      return records;
    };
    expect(await listDrafts117(port(deps, () => current), ctx)).toBeNull();
    current = false;
    expect(await listDrafts117(port(deps, () => current), ctx)).toBeNull();
    deps.store.listRecords = original;
  });

  it('returns null on storage failure and ignores deleted or malformed records', async () => {
    const { deps, ctx, shown } = setupSaveEditor117();
    await saveWorkspace117(port(deps), shown, () => shown, null);
    const original = deps.store.listRecords.bind(deps.store);
    deps.store.listRecords = async () => { throw new Error('synthetic storage failure'); };
    expect(await listDrafts117(port(deps), ctx)).toBeNull();
    deps.store.listRecords = async (...args: Parameters<typeof deps.store.listRecords>) => {
      const records = await original(...args);
      const template = records[0]!;
      const deleted = { ...template, id: 'unrelated-deleted', deleted: true };
      const malformed = { ...template, id: 'malformed-draft', fields: { ...template.fields, draft117: '{}' } };
      return [...records, deleted, malformed];
    };
    const rows = await listDrafts117(port(deps), ctx);
    expect(rows).not.toBeNull();
    expect(rows).toHaveLength(1);
    expect(rows?.some((row) => row.id === 'unrelated-deleted' || row.id === 'malformed-draft')).toBe(false);
  });

  it('matches date tokens and ISO dates with mixed queries for a synthetic row', () => {
    const row = {
      id: 'date-117',
      title: 'Lirio',
      detail: '',
      when: '10:00',
      search: 'lirio',
      day: '2026-11-27',
    };
    const matches = (query: string) =>
      selectDrafts117([row], query, 1, null).rest.length;
    for (const query of [
      '27/11',
      '27/11/26',
      '27/11/026',
      '27/11/2026',
      '27.11.26',
      '27-11-2026',
      '2026-11-27',
      'lirio 27/11/26',
      'lirio 2026-11-27',
      'lirio 27-11-026',
    ]) {
      expect(matches(query)).toBe(1);
    }
    for (const query of ['27/11/25', '27/11/2025', '28/11/2026', '2026-11-28']) {
      expect(matches(query)).toBe(0);
    }
  });
  it('groups and filters 500 distinct synthetic rows for category 1 without duplication', () => {
    const rows = Array.from({ length: 500 }, (_, index) => ({
      id: `draft-${index}`,
      title: `Borrador ${index}`,
      detail: `Sintético ${index}`,
      when: `10:${String(index % 60).padStart(2, '0')}`,
      search: `borrador sintetico ${index} needle-${index}`,
      day: '2026-11-27',
    }));
    const snapshot = JSON.stringify(rows);
    const selected = selectDrafts117(rows, '', 1, null);
    const combined = selected.resume ? [selected.resume, ...selected.rest] : selected.rest;
    expect(combined).toHaveLength(500);
    expect(new Set(combined.map((row) => row.id)).size).toBe(500);
    const resumed = selectDrafts117(rows, '', 1, 'draft-42');
    expect(resumed.resume?.id).toBe('draft-42');
    expect(resumed.rest).toHaveLength(499);
    expect(resumed.rest.some((row) => row.id === 'draft-42')).toBe(false);
    const resumedCombined = resumed.resume ? [resumed.resume, ...resumed.rest] : resumed.rest;
    expect(resumedCombined).toHaveLength(500);
    expect(new Set(resumedCombined.map((row) => row.id)).size).toBe(500);
    const filtered = selectDrafts117(rows, 'needle-442', 1, null);
    const filteredCombined = filtered.resume ? [filtered.resume, ...filtered.rest] : filtered.rest;
    expect(filteredCombined.map((row) => row.id)).toEqual(['draft-442']);
    expect(JSON.stringify(rows)).toBe(snapshot);
  });
});
const removeSaveEditor117 = {
  kind: 'editor',
  event: { kind: 'removeOpt', workshop: 'w', sessionKey: 's', proposal: 'q', option: 'a' },
} as const;

it('saves a named save event through a handoff', async () => {
  const { deps, ctx, shown } = setupSaveEditor117();
  const result = step117(shown, shown, ctx, { kind: 'editor', event: { ...removeSaveEditor117.event, kind: 'save' } }, deps.newId)!;
  const handoff = result.handoff;
  if (!handoff) throw new Error('expected handoff');
  expect(handoff.state).toBe(result.state);
  expect(await saveWorkspace117(port(deps), handoff.state, () => result.state, null)).not.toBeNull();
});

it('rejects a foreign name without enqueuing an update', async () => {
  const { deps, shown } = setupSaveEditor117();
  const saved = await saveWorkspace117(port(deps), shown, () => shown, null);
  if (!saved) throw new Error('expected saved');
  const foreign: Workspace117 = { ...saved.state, names: new Map([['foreign', 'x']]) };
  expect(await saveWorkspace117(port(deps), foreign, () => foreign, saved.base)).toBeNull();
  expect(step117(foreign, foreign, foreign.ctx, { kind: 'editor', event: { ...removeSaveEditor117.event, kind: 'save' } }, deps.newId)).toBeNull();
  const withdrawn: Workspace117 = { ...foreign, withdrawn: 'foreign' };
  expect(await saveWorkspace117(port(deps), withdrawn, () => withdrawn, saved.base)).toBeNull();
  expect(await deps.store.listPending()).toHaveLength(1);
});

it('saves a reduced workspace without undo', async () => {
  const { deps, ctx, shown } = setupSaveEditor117();
  const saved = await saveWorkspace117(port(deps), shown, () => shown, null);
  if (!saved) throw new Error('expected saved');
  const s = saved.state;
  const pending = step117(s, s, ctx, removeSaveEditor117, deps.newId)!;
  expect(pending.state.undo).toBe('option');
  const expired = step117(pending.state, pending.state, ctx, { kind: 'expire' }, deps.newId)!;
  const reduced = await saveWorkspace117(port(deps), expired.state, () => expired.state, saved.base);
  if (!reduced) throw new Error('expected reduced');
  expect(changePair117(reduced.state.binding!.pair, reduced.state.binding!.pair.scope, { kind: 'undo' })).toBeNull();
});

it('rejects a stale save without losing a newer branch', async () => {
  const { deps, ctx, shown } = setupSaveEditor117();
  const saved = await saveWorkspace117(port(deps), shown, () => shown, null);
  if (!saved) throw new Error('expected saved');
  const pending = step117(saved.state, saved.state, ctx, removeSaveEditor117, deps.newId)!;
  expect(pending.state.undo).toBe('option');
  const expired = step117(pending.state, pending.state, ctx, { kind: 'expire' }, deps.newId)!;
  const next: Workspace117 = { ...saved.state, job: 'New' };
  const branch = await saveWorkspace117(port(deps), next, () => next, saved.base);
  if (!branch) throw new Error('expected branch');
  expect(branch.state.job).toBe('New');
  expect(await saveWorkspace117(port(deps), expired.state, () => expired.state, branch.base)).toBeNull();
  const reopened = await reopenWorkspace117(port(deps), ctx, 'q');
  expect(reopened?.state.job).toBe('New');
});

it('rejects when visible state is invalidated during an awaited update', async () => {
  const { deps, shown } = setupSaveEditor117();
  const saved = await saveWorkspace117(port(deps), shown, () => shown, null);
  if (!saved) throw new Error('expected saved');
  const next = { ...saved.state, job: 'updated' };
  let live = true;
  const list = deps.store.listPending.bind(deps.store);
  deps.store.listPending = async () => {
    live = false;
    return list();
  };
  expect(await saveWorkspace117(port(deps), next, () => live ? next : null, saved.base)).toBeNull();
  expect(await list()).toHaveLength(1);
});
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

  it('rejects an invalid private photoKey', async () => {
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
    expect(await saveEditor117(port(deps), ctx, invalid, photoPair.scope, 'cero', null)).toBeNull();
  });
  it('ignores staged bytes unless referenced and commits only after live precommit', async () => {
    const deps = dependencies();
    const ctx = catalog();
    const state = stateFor(ctx);
    const key = 'a'.repeat(32);
    const staged = new Map([[key, 'image/jpeg;/9j/AA==']]);
    const p: Port117 = { ...port(deps), staged };
    const withKey = (photoKey: string | null): Binding117 => ({
      ...state,
      pair: {
        ...state.pair,
        parts: state.pair.parts.map((item) =>
          item.id === 'a' ? { ...item, photoKey } : { ...item, photoKey: null },
        ),
      },
    });
    const before = JSON.stringify(await deps.store.listPending());
    const images = await pendingImages(deps.store);
    const missing = await saveEditor117(p, ctx, withKey(null), withKey(null).pair.scope, 'cero', null);
    expect(missing).toBeNull();
    expect(JSON.stringify(await deps.store.listPending())).toBe(before);
    expect(await pendingImages(deps.store)).toBe(images);
    const binding = withKey(key);
    let live = true;
    const originalGetMeta = deps.store.getMeta;
    deps.store.getMeta = async (id) => {
      const meta = await originalGetMeta.call(deps.store, id);
      live = false; return meta;
    };
    const stale = await saveEditor117({ ...p, current: () => live }, ctx, binding, binding.pair.scope, 'cero', null);
    deps.store.getMeta = originalGetMeta;
    expect(stale).toBeNull();
    expect(JSON.stringify(await deps.store.listPending())).toBe(before);
    expect(await pendingImages(deps.store)).toBe(images);
    const saved = await saveEditor117(p, ctx, binding, binding.pair.scope, 'cero', null);
    expect(saved).not.toBeNull();
    expect(await readImage(deps.store, key)).toEqual({ type: 'image/jpeg', base64: '/9j/AA==' });
    expect(await pendingImages(deps.store)).toBe(images + 1);
    expect(JSON.stringify(await deps.store.listPending())).not.toContain('/9j/AA==');
  });
  it('persists valid private photos, replaces keys, rejects stale, and clears', async () => {
    const deps = dependencies();
    const ctx = catalog();
    const state = stateFor(ctx);
    const key1 = '0123456789abcdef0123456789abcdef';
    const key2 = 'fedcba9876543210fedcba9876543210';
    const withKey = (key: string | null): Binding117 => ({
      ...state,
      pair: {
        ...state.pair,
        parts: state.pair.parts.map((item) =>
          item.id === 'a' ? { ...item, photoKey: key } : { ...item, photoKey: null },
        ),
      },
    });
    const firstBinding = withKey(key1);
    const first = await saveEditor117(port(deps), ctx, firstBinding, firstBinding.pair.scope, 'cero', null);
    expect(first).not.toBeNull();
    if (first === null) return;
    const opened = await reopenEditor117(port(deps), catalog(), 'q');
    expect(opened).not.toBeNull();
    if (opened === null) return;
    expect(JSON.parse(String(opened.base['imageKeys']))).toEqual([key1]);
    expect(JSON.parse(String(opened.base['imageNotes']))).toEqual({});
    expect(opened.base['shareImage']).toBe(false);
    const nextBinding = withKey(key2);
    const updated = await saveEditor117(port(deps), ctx, nextBinding, nextBinding.pair.scope, 'cero', first.base);
    expect(updated).not.toBeNull();
    if (updated === null) return;
    expect(updated.state.pair.parts.find((item) => item.id === 'a')?.photoKey).toBe(key2);
    expect(await saveEditor117(port(deps), ctx, nextBinding, nextBinding.pair.scope, 'cero', first.base)).toBeNull();
    const cleared = withKey(null);
    const last = await saveEditor117(port(deps), ctx, cleared, cleared.pair.scope, 'cero', updated.base);
    expect(last).not.toBeNull();
    if (last === null) return;
    const final = await reopenEditor117(port(deps), catalog(), 'q');
    expect(final).not.toBeNull();
    if (final === null) return;
    expect(JSON.parse(String(final.base['imageKeys']))).toEqual([]);
    expect(JSON.parse(String(final.base['imageNotes']))).toEqual({});
    expect(final.state.pair.parts.every((item) => item.photoKey === null)).toBe(true);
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
