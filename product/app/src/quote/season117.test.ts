import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Material } from '../../../shared/src/domain/catalog';
import type { Supply117 } from '../../../shared/src/domain/bouquet-size117';
import type { MaterialPresentation } from '../../../shared/src/domain/material-presentations';
import type { Scope117 } from '../../../shared/src/domain/recipe-edit117';
import type { Pair117 } from '../../../shared/src/domain/quote-options117';
import type { CatalogDeps } from '../catalog/repository';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { UnlinkedTransport } from '../sync/http-transport';
import type { Binding117, Catalog117 } from './openEditor117';
import { open117 } from './openEditor117';
import { read117 } from './readEditor117';
import { toggleSeasonPrices117, editorSeason117, pairSeasonAvailable117, seasonWindowOpen117 } from './season117';
import { begin117, step117, type Workspace117 } from './workspace117';
import { saveEditor117, reopenEditor117, type Port117 } from './saveEditor117';
import { saveWorkspace117, reopenWorkspace117 } from './saveWorkspace117';
import { findSupplies117, insertSupply117 } from './pickSupply117';
import { update117, compare117 } from './updateEditor117';

const WORKSHOP = 'w';
const SESSION = 's';
const KEY = 'cat';
const HEAD = { job: '', channel: 'Instagram', clientName: null, channels: ['WhatsApp', 'Instagram', 'Mostrador', 'Teléfono'] } as const;

function material(overrides: Partial<Supply117> & { id: string }): Supply117 {
  return {
    name: overrides.id,
    kind: 'flor',
    recipeUnit: 'tallo',
    active: true,
    applyFactor: true,
    packagePriceCents: 25000,
    unitsPerPackage: 10,
    seasonPriceCents: null,
    seasonUntil117: null,
    synonyms: [],
    ...overrides,
  };
}

function presentation(overrides: Partial<MaterialPresentation> & { id: string }): MaterialPresentation {
  return {
    label: overrides.id,
    unitsPerPackage: 10,
    packagePriceCents: 10000,
    active: true,
    ...overrides,
  };
}

function catalog(
  supplies: readonly Supply117[],
  options: { season?: boolean; bouquets?: Catalog117['data']['bouquets']; workshop?: string; sessionKey?: string } = {},
): Catalog117 {
  const workshop = options.workshop ?? WORKSHOP;
  const sessionKey = options.sessionKey ?? SESSION;
  const map = new Map<string, Supply117>();
  for (const item of supplies) map.set(item.id, item);
  const bouquet = {
    id: 'b1',
    name: 'Ramo',
    active: true,
    sizes: [{
      id: null,
      label: 'Normal',
      multiplier: '1',
      recipe: supplies.slice(0, 3).map((item, index) => ({
        materialId: item.id,
        measure: 'unidad' as const,
        qty: index === 0 ? '10' : '2',
        alternatives: [],
      })),
    }],
  };
  return {
    key: KEY,
    data: {
      workshop,
      sessionKey,
      dateLabel: 'Hoy',
      save: 'local',
      feed: { today: [], drafts: [], waiting: [], review: [], pending: 0 },
      season: options.season ?? false,
      sales: [],
      supplies: map,
      bouquets: options.bouquets ?? [bouquet],
      factors: [{ id: 'base', label: 'Base', multiplier: '2.6', isBase: true }],
    },
  };
}

function scope(proposal = 'q'): Scope117 {
  return { workshop: WORKSHOP, session: SESSION, proposal, option: 'a', revision: 0 };
}

function openDraft(
  ctx: Catalog117,
  options: { on?: boolean; today?: string; pick?: { kind: 'start' } | { kind: 'bouquet'; id: string; sizeId: string | null } } = {},
): Binding117 {
  const opened = open117(
    ctx,
    scope(),
    {
      workshop: WORKSHOP,
      session: SESSION,
      catalogKey: KEY,
      pick: options.pick ?? { kind: 'bouquet', id: 'b1', sizeId: null },
      amountCents: null,
      priceCents: null,
    },
    { on: options.on ?? false, today: options.today ?? '2026-12-22' },
  );
  if (!opened) throw new Error('open expected');
  return opened;
}

function rowLine(binding: Binding117, materialId: string, partId = binding.pair.scope.option) {
  const part = binding.pair.parts.find((item) => item.id === partId);
  const row = part?.recipe.rows.find((item) => item.line.materialId === materialId);
  if (!row) throw new Error(`line expected: ${materialId}`);
  return row.line;
}

function draftOf(binding: Binding117, ctx: Catalog117) {
  const draft = read117(binding, ctx, binding.pair.scope, HEAD);
  if (!draft) throw new Error('draft expected');
  return draft;
}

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

function port(deps: CatalogDeps): Port117 {
  return { deps, current: () => true };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('season117 web opt-in', () => {
  it('new web draft starts off; legacy default keeps ctx.data.season identity', () => {
    const seasonal = material({
      id: 'm1',
      packagePriceCents: 25000,
      unitsPerPackage: 10,
      seasonPriceCents: 31000,
      seasonUntil117: '2099-12-31',
    });
    const ctx = catalog([seasonal], { season: true });
    const home = begin117(ctx);
    const opened = step117(
      home,
      home,
      ctx,
      { kind: 'home', action: { kind: 'bouquet', id: 'b1', sizeId: null } },
      () => 'x',
      undefined,
      { seasonOptIn117: true, today: '2026-12-22' },
    );
    expect(opened).not.toBeNull();
    const web = opened!.state;
    expect(web.seasonOptIn117).toBe(true);
    expect(web.binding?.useSeasonPrices).toBe(false);
    expect(rowLine(web.binding!, 'm1')).toMatchObject({ packagePriceCents: 25000, seasonApplied: false });
    expect(editorSeason117(web, ctx, { today: '2026-12-22' })).toEqual({ season: false, seasonAvailable: true });

    const oldHome = begin117(ctx);
    const old = step117(
      oldHome,
      oldHome,
      ctx,
      { kind: 'home', action: { kind: 'bouquet', id: 'b1', sizeId: null } },
      () => 'x',
    );
    expect(old).not.toBeNull();
    expect(old!.state.binding?.useSeasonPrices).toBeUndefined();
    expect(old!.state.seasonOptIn117).toBeUndefined();
    expect(rowLine(old!.state.binding!, 'm1')).toMatchObject({ packagePriceCents: 31000, seasonApplied: true });
  });

  it('toggles each line by real date and price: last day inclusive, expired/missing habitual, legacy undated price, OFF normalized', () => {
    const withGetter = (item: Supply117): Supply117 => {
      const out = { ...item };
      Object.defineProperty(out, 'seasonActive117', { enumerable: true, get: () => true });
      return out;
    };
    const supplies = [
      withGetter(material({ id: 'lastday', packagePriceCents: 25000, unitsPerPackage: 10, seasonPriceCents: 31000, seasonUntil117: '2026-12-31' })),
      material({ id: 'expired', packagePriceCents: 20000, unitsPerPackage: 10, seasonPriceCents: 40000, seasonUntil117: '2026-12-30' }),
      material({ id: 'missing', packagePriceCents: 5000, unitsPerPackage: 1, seasonPriceCents: null, seasonUntil117: '2026-12-31' }),
      material({ id: 'legacy', packagePriceCents: 10000, unitsPerPackage: 10, seasonPriceCents: 15000, seasonUntil117: null }),
      material({ id: 'invalid', packagePriceCents: 7000, unitsPerPackage: 1, seasonPriceCents: 9000, seasonUntil117: '2026-02-30' }),
      material({ id: 'basePres', packagePriceCents: 25000, unitsPerPackage: 10, seasonPriceCents: 33000, seasonUntil117: '2026-12-31', presentations: [presentation({ id: 'actual', label: 'Actual', packagePriceCents: 25000, base: true })] }),
      material({ id: 'nonbase', packagePriceCents: 20000, unitsPerPackage: 10, seasonPriceCents: null, seasonUntil117: '2026-12-31', presentations: [presentation({ id: 'manojo', label: 'Manojo', packagePriceCents: 12000, seasonPriceCents: 15000 })] }),
      material({ id: 'nonbaseExpired', packagePriceCents: 20000, unitsPerPackage: 10, seasonPriceCents: null, seasonUntil117: '2026-12-30', presentations: [presentation({ id: 'manojo', label: 'Manojo', packagePriceCents: 12000, seasonPriceCents: 15000 })] }),
    ];
    const ctx = catalog(supplies);
    const opened = openDraft(ctx, { on: false, today: '2026-12-31' });
    // Start from a recipe containing every material/presentation line.
    const rows = supplies.map((item, index) => ({
      id: `r${index}`,
      line: {
        type: 'material' as const, measure: 'unidad' as const, qty: '1',
        packagePriceCents: item.packagePriceCents, unitsPerPackage: item.unitsPerPackage,
        applyFactor: true, materialId: item.id,
        ...(item.presentations?.[0] ? { presentationId: item.presentations[0].id, presentationLabel: item.presentations[0].label } : {}),
        name: item.name, kind: item.kind, recipeUnit: item.recipeUnit,
        seasonApplied: false,
      },
    }));
    const pair: Pair117 = {
      ...opened.pair,
      parts: opened.pair.parts.map((part) => ({ ...part, recipe: { ...part.recipe, rows } })),
    };
    const binding: Binding117 = { ...opened, pair, useSeasonPrices: false };
    const on = toggleSeasonPrices117(binding, ctx, pair.scope, true, { today: '2026-12-31' });
    expect(on).not.toBeNull();
    expect(rowLine(on!, 'lastday')).toMatchObject({ packagePriceCents: 31000, seasonApplied: true });
    expect(rowLine(on!, 'expired')).toMatchObject({ packagePriceCents: 20000, seasonApplied: false });
    expect(rowLine(on!, 'missing')).toMatchObject({ packagePriceCents: 5000, seasonApplied: false });
    expect(rowLine(on!, 'legacy')).toMatchObject({ packagePriceCents: 15000, seasonApplied: true });
    expect(rowLine(on!, 'invalid')).toMatchObject({ packagePriceCents: 7000, seasonApplied: false });
    expect(rowLine(on!, 'basePres')).toMatchObject({ packagePriceCents: 33000, seasonApplied: true });
    expect(rowLine(on!, 'nonbase')).toMatchObject({ packagePriceCents: 15000, seasonApplied: true });
    expect(rowLine(on!, 'nonbaseExpired')).toMatchObject({ packagePriceCents: 12000, seasonApplied: false });

    const off = toggleSeasonPrices117(on!, ctx, on!.pair.scope, false, { today: '2026-12-31' });
    expect(off).not.toBeNull();
    expect(off!.useSeasonPrices).toBe(false);
    for (const id of ['lastday', 'expired', 'missing', 'legacy', 'invalid', 'basePres', 'nonbase', 'nonbaseExpired']) {
      expect(rowLine(off!, id).seasonApplied, id).toBe(false);
    }
    expect(rowLine(off!, 'lastday')).toMatchObject({ packagePriceCents: 25000, seasonApplied: false });
    expect(rowLine(off!, 'basePres')).toMatchObject({ packagePriceCents: 25000, seasonApplied: false });
    expect(rowLine(off!, 'nonbase')).toMatchObject({ packagePriceCents: 12000, seasonApplied: false });
    expect(rowLine(off!, 'legacy')).toMatchObject({ packagePriceCents: 10000, seasonApplied: false });

    const nextDay = toggleSeasonPrices117(on!, ctx, on!.pair.scope, true, { today: '2027-01-01' });
    expect(nextDay).not.toBeNull();
    expect(rowLine(nextDay!, 'lastday')).toMatchObject({ packagePriceCents: 25000, seasonApplied: false });
    expect(rowLine(nextDay!, 'legacy')).toMatchObject({ packagePriceCents: 15000, seasonApplied: true });
    expect(seasonWindowOpen117({ seasonUntil117: null }, '2030-01-01')).toBe(true);
    expect(seasonWindowOpen117({ seasonUntil117: '2026-02-30' }, '2026-12-31')).toBe(false);
  });

  it('hides availability when no current line has season price and rejects turning on; adding a seasonal line enables it', () => {
    const expired = material({ id: 'm1', packagePriceCents: 25000, unitsPerPackage: 10, seasonPriceCents: 31000, seasonUntil117: '2026-12-30' });
    const missing = material({ id: 'm2', packagePriceCents: 20000, unitsPerPackage: 10, seasonPriceCents: null, seasonUntil117: '2026-12-31' });
    const ctx = catalog([expired, missing]);
    const opened = openDraft(ctx, { on: false, today: '2026-12-31' });
    expect(pairSeasonAvailable117(opened.pair, ctx, { today: '2026-12-31' })).toBe(false);
    expect(editorSeason117({ page: 'editor', binding: opened, seasonOptIn117: true }, ctx, { today: '2026-12-31' }))
      .toEqual({ season: false, seasonAvailable: false });
    expect(toggleSeasonPrices117(opened, ctx, opened.pair.scope, true, { today: '2026-12-31' })).toBeNull();

    const active = material({ id: 'm3', packagePriceCents: 10000, unitsPerPackage: 10, seasonPriceCents: 12000, seasonUntil117: '2026-12-31' });
    const ctx2 = catalog([expired, missing, active]);
    const model: Catalog117['data']['bouquets'][number] = {
      id: 'b2', name: 'Segundo', active: true,
      sizes: [{ id: null, label: 'Normal', multiplier: '1', recipe: [{ materialId: 'm3', measure: 'unidad', qty: '1', alternatives: [] }] }],
    };
    const ctx2b = catalog([expired, missing, active], { bouquets: [ctx.data.bouquets[0]!, model] });
    const added = compare117(opened, ctx2b, opened.pair.scope, 'b', { kind: 'bouquet', id: 'b2', sizeId: null });
    expect(added).not.toBeNull();
    expect(pairSeasonAvailable117(added!.pair, ctx2b, { today: '2026-12-31' })).toBe(true);
    expect(ctx2.key).toBe(KEY);
  });

  it('shows/guards availability by active option recipe only, while toggling reprices both options with quote-level boolean', () => {
    const regular = material({ id: 'mReg', name: 'Rosa regular', packagePriceCents: 10000, unitsPerPackage: 10, seasonPriceCents: null, seasonUntil117: null });
    const seasonal = material({ id: 'mSea', name: 'Rosa temporada', packagePriceCents: 12000, unitsPerPackage: 10, seasonPriceCents: 15000, seasonUntil117: '2026-12-31' });
    const bouquets: Catalog117['data']['bouquets'] = [
      { id: 'b1', name: 'Regular', active: true, sizes: [{ id: null, label: 'Normal', multiplier: '1', recipe: [{ materialId: 'mReg', measure: 'unidad', qty: '1', alternatives: [] }] }] },
      { id: 'b2', name: 'Temporada', active: true, sizes: [{ id: null, label: 'Normal', multiplier: '1', recipe: [{ materialId: 'mSea', measure: 'unidad', qty: '1', alternatives: [] }] }] },
    ];
    const ctx = catalog([regular, seasonal], { bouquets });
    const opened = openDraft(ctx, { on: false, today: '2026-12-31', pick: { kind: 'bouquet', id: 'b1', sizeId: null } });
    const added = compare117(opened, ctx, opened.pair.scope, 'b', { kind: 'bouquet', id: 'b2', sizeId: null });
    expect(added).not.toBeNull();
    expect(added!.pair.parts.map((part) => part.id)).toEqual(['a', 'b']);
    // compare adds and activates b; switch back to regular option a (visible recipe has no season).
    const regularActive = update117(added!, ctx, added!.pair.scope, {
      sessionKey: SESSION, workshop: WORKSHOP, proposal: 'q', option: 'b', kind: 'option', id: 'a',
    });
    expect(regularActive).not.toBeNull();
    expect(regularActive!.pair.scope.option).toBe('a');
    expect(pairSeasonAvailable117(regularActive!.pair, ctx, { today: '2026-12-31' })).toBe(false);
    expect(editorSeason117({ page: 'editor', binding: regularActive, seasonOptIn117: true }, ctx, { today: '2026-12-31' }))
      .toEqual({ season: false, seasonAvailable: false });

    const wsRegular: Workspace117 = {
      ctx, page: 'editor', binding: regularActive, entry: 'modelo', dialog: null, undo: null, seasonOptIn117: true,
    };
    expect(step117(wsRegular, wsRegular, ctx, { kind: 'season', on: true }, () => 'x', undefined, { today: '2026-12-31' })).toBeNull();

    // Switch to seasonal option b: availability becomes true and toggle is allowed; all options reprice.
    const toSeasonal = step117(wsRegular, wsRegular, ctx, {
      kind: 'editor',
      event: { sessionKey: SESSION, workshop: WORKSHOP, proposal: 'q', option: 'a', kind: 'option', id: 'b' },
    }, () => 'x', undefined, { today: '2026-12-31' });
    expect(toSeasonal).not.toBeNull();
    const wsSeasonal = toSeasonal!.state;
    expect(editorSeason117(wsSeasonal, ctx, { today: '2026-12-31' })).toEqual({ season: false, seasonAvailable: true });
    const toggled = step117(wsSeasonal, wsSeasonal, ctx, { kind: 'season', on: true }, () => 'x', undefined, { today: '2026-12-31' });
    expect(toggled).not.toBeNull();
    expect(toggled!.state.binding?.useSeasonPrices).toBe(true);
    expect(rowLine(toggled!.state.binding!, 'mReg', 'a')).toMatchObject({ packagePriceCents: 10000, seasonApplied: false });
    expect(rowLine(toggled!.state.binding!, 'mSea', 'b')).toMatchObject({ packagePriceCents: 15000, seasonApplied: true });

    // Back to regular option: switch is hidden again but quote-level boolean stays true and prices stay real.
    const backRegular = step117(toggled!.state, toggled!.state, ctx, {
      kind: 'editor',
      event: { sessionKey: SESSION, workshop: WORKSHOP, proposal: 'q', option: 'b', kind: 'option', id: 'a' },
    }, () => 'x', undefined, { today: '2026-12-31' });
    expect(backRegular).not.toBeNull();
    expect(backRegular!.state.binding?.useSeasonPrices).toBe(true);
    expect(editorSeason117(backRegular!.state, ctx, { today: '2026-12-31' })).toEqual({ season: true, seasonAvailable: false });
    expect(rowLine(backRegular!.state.binding!, 'mReg', 'a')).toMatchObject({ packagePriceCents: 10000, seasonApplied: false });
    expect(rowLine(backRegular!.state.binding!, 'mSea', 'b')).toMatchObject({ packagePriceCents: 15000, seasonApplied: true });
  });

  it('recalculates auto price and margin; keeps manual final exact and preserves fixed intent', () => {
    const m1 = material({ id: 'm1', packagePriceCents: 25000, unitsPerPackage: 10, seasonPriceCents: 31000, seasonUntil117: '2026-12-31' });
    const ctx = catalog([m1]);
    const binding = openDraft(ctx, { on: false, today: '2026-12-22' });
    expect(draftOf(binding, ctx).options[0]).toMatchObject({ cost: 25000, final: 65000, manual: false });

    const on = toggleSeasonPrices117(binding, ctx, binding.pair.scope, true, { today: '2026-12-22' })!;
    expect(on).not.toBeNull();
    expect(draftOf(on, ctx).options[0]).toMatchObject({ cost: 31000, final: 80600, manual: false });
    const selected = read117(on, ctx, on.pair.scope, HEAD)!.options[0]!;
    expect(selected.refs[0]?.cents).toBe(80600);

    const manual = update117(binding, ctx, binding.pair.scope, {
      sessionKey: SESSION, workshop: WORKSHOP, proposal: 'q', option: 'a', kind: 'price', value: '500.00',
    });
    expect(manual).not.toBeNull();
    expect(draftOf(manual!, ctx).options[0]).toMatchObject({ final: 50000, manual: true, cost: 25000 });
    expect(manual!.typed.get('a')).toBe('500.00');
    const manualOn = toggleSeasonPrices117(manual!, ctx, manual!.pair.scope, true, { today: '2026-12-22' })!;
    expect(manualOn.typed.get('a')).toBe('500.00');
    expect(manualOn.pair.parts[0]?.intent).toEqual({ kind: 'fixed', cents: 50000, source: 'typed' });
    const manualDraft = draftOf(manualOn, ctx).options[0]!;
    expect(manualDraft).toMatchObject({ final: 50000, price: '500.00', manual: true, cost: 31000 });
    expect(manualDraft.difference).toContain('Precio efectivo');
  });

  it('preserves pending/binned/inactive snapshots and manual fixed intent while repricing valid lines', () => {
    const valid = material({ id: 'm1', packagePriceCents: 25000, unitsPerPackage: 10, seasonPriceCents: 31000, seasonUntil117: '2026-12-31' });
    const pending = material({
      id: 'm2', packagePriceCents: 20000, unitsPerPackage: 10, seasonPriceCents: 30000, seasonUntil117: '2026-12-31',
      presentations: [presentation({ id: 'p-pending', packagePriceCents: null, seasonPriceCents: 30000 })],
    });
    const binned = material({
      id: 'm3', packagePriceCents: 20000, unitsPerPackage: 10, seasonPriceCents: 30000, seasonUntil117: '2026-12-31',
      presentations: [presentation({ id: 'p-binned', packagePriceCents: 21000, seasonPriceCents: 31000, active: false, binnedAt117: '2026-12-01T00:00:00Z', previousActive117: true })],
    });
    const archived = material({ id: 'm4', active: false, packagePriceCents: 20000, unitsPerPackage: 10, seasonPriceCents: 30000, seasonUntil117: '2026-12-31' });
    const ctx = catalog([valid, pending, binned, archived]);
    const opened = openDraft(ctx, { on: false, today: '2026-12-31' });
    const rows = [
      opened.pair.parts[0]!.recipe.rows[0]!,
      {
        id: 'r-pending',
        line: {
          ...opened.pair.parts[0]!.recipe.rows[0]!.line,
          materialId: 'm2', presentationId: 'p-pending', presentationLabel: 'p-pending',
          packagePriceCents: 12345, unitsPerPackage: 10, seasonApplied: false,
        } as unknown as typeof opened.pair.parts[0]['recipe']['rows'][number]['line'],
      },
      {
        id: 'r-binned',
        line: {
          ...opened.pair.parts[0]!.recipe.rows[0]!.line,
          materialId: 'm3', presentationId: 'p-binned', presentationLabel: 'p-binned',
          packagePriceCents: 12345, unitsPerPackage: 10, seasonApplied: false,
        } as typeof opened.pair.parts[0]['recipe']['rows'][number]['line'],
      },
      {
        id: 'r-archived',
        line: {
          ...opened.pair.parts[0]!.recipe.rows[0]!.line,
          materialId: 'm4', packagePriceCents: 12345, unitsPerPackage: 10, seasonApplied: false,
        } as typeof opened.pair.parts[0]['recipe']['rows'][number]['line'],
      },
    ];
    const pair: Pair117 = { ...opened.pair, parts: opened.pair.parts.map((part) => ({ ...part, recipe: { ...part.recipe, rows } })) };
    const binding: Binding117 = { ...opened, pair, useSeasonPrices: false };
    const on = toggleSeasonPrices117(binding, ctx, pair.scope, true, { today: '2026-12-31' });
    expect(on).not.toBeNull();
    expect(rowLine(on!, 'm1')).toMatchObject({ packagePriceCents: 31000, seasonApplied: true });
    expect(rowLine(on!, 'm2')).toMatchObject({ packagePriceCents: 12345, seasonApplied: false });
    expect(rowLine(on!, 'm3')).toMatchObject({ packagePriceCents: 12345, seasonApplied: false });
    expect(rowLine(on!, 'm4')).toMatchObject({ packagePriceCents: 12345, seasonApplied: false });
  });

  it('adds and updates recipe lines with the current draft mode and keeps manual price', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-31T18:00:00.000Z'));
    const m1 = material({ id: 'm1', packagePriceCents: 25000, unitsPerPackage: 10, seasonPriceCents: 31000, seasonUntil117: '2026-12-31' });
    const expired = material({ id: 'm2', name: 'Rosa vieja', packagePriceCents: 20000, unitsPerPackage: 10, seasonPriceCents: 40000, seasonUntil117: '2026-12-30' });
    const active = material({ id: 'm3', name: 'Rosa nueva', packagePriceCents: 10000, unitsPerPackage: 10, seasonPriceCents: 12000, seasonUntil117: '2026-12-31' });
    const ctx = catalog([m1, expired, active]);
    const binding = openDraft(ctx, { on: false, today: '2026-12-31' });
    const on = toggleSeasonPrices117(binding, ctx, binding.pair.scope, true, { today: '2026-12-31' })!;
    expect(on).not.toBeNull();

    const choices = findSupplies117(on, ctx, on.pair.scope, 'rosa');
    expect(choices).not.toBeNull();
    const oldChoice = choices!.find((choice) => choice.id === 'm2');
    const newChoice = choices!.find((choice) => choice.id === 'm3');
    expect(oldChoice).toMatchObject({ packagePriceCents: 20000, seasonApplied: false });
    expect(newChoice).toMatchObject({ packagePriceCents: 12000, seasonApplied: true });
    const withOld = insertSupply117(on, ctx, oldChoice!, 'r-old');
    expect(withOld).not.toBeNull();
    expect(withOld!.useSeasonPrices).toBe(true);
    expect(rowLine(withOld!, 'm2')).toMatchObject({ packagePriceCents: 20000, seasonApplied: false });
    const withNew = insertSupply117(on, ctx, newChoice!, 'r-new');
    expect(withNew).not.toBeNull();
    expect(rowLine(withNew!, 'm3')).toMatchObject({ packagePriceCents: 12000, seasonApplied: true });

    const manual = update117(on, ctx, on.pair.scope, {
      sessionKey: SESSION, workshop: WORKSHOP, proposal: 'q', option: 'a', kind: 'price', value: '700.00',
    })!;
    const changed = update117(manual, ctx, manual.pair.scope, {
      sessionKey: SESSION, workshop: WORKSHOP, proposal: 'q', option: 'a', kind: 'plus', id: withNew ? withNew.pair.parts[0]!.recipe.rows[0]!.id : 'none',
    });
    expect(changed).not.toBeNull();
    expect(changed!.useSeasonPrices).toBe(true);
    const draft = draftOf(changed!, ctx).options[0]!;
    expect(draft.final).toBe(70000);
    expect(draft.price).toBe('700.00');
  });

  it('persists through save/reopen, survives expiry by switching to habitual, keeps old drafts and stale conflicts', async () => {
    const m1 = material({ id: 'm1', packagePriceCents: 25000, unitsPerPackage: 10, seasonPriceCents: 31000, seasonUntil117: '2026-12-31' });
    const ctx = catalog([m1]);
    const deps = dependencies();
    const binding = openDraft(ctx, { on: false, today: '2026-12-31' });
    const on = toggleSeasonPrices117(binding, ctx, binding.pair.scope, true, { today: '2026-12-31' })!;
    expect(on).not.toBeNull();
    const created = await saveEditor117(port(deps), ctx, on, on.pair.scope, 'modelo', null);
    expect(created).not.toBeNull();
    expect(created!.base['useSeasonPrices']).toBe(true);
    expect(created!.state.useSeasonPrices).toBe(true);
    expect(rowLine(created!.state, 'm1')).toMatchObject({ packagePriceCents: 31000, seasonApplied: true });

    const reopened = await reopenWorkspace117(port(deps), catalog([m1], { sessionKey: 's2' }), 'q', {
      seasonOptIn117: true, today: '2026-12-31',
    });
    expect(reopened).not.toBeNull();
    expect(reopened!.state.binding?.useSeasonPrices).toBe(true);
    expect(reopened!.state.seasonOptIn117).toBe(true);
    expect(rowLine(reopened!.state.binding!, 'm1')).toMatchObject({ packagePriceCents: 31000, seasonApplied: true });
    expect(reopened!.base).toEqual(created!.base);

    const expired = await reopenWorkspace117(port(deps), catalog([m1], { sessionKey: 's2' }), 'q', {
      seasonOptIn117: true, today: '2027-01-01',
    });
    expect(expired).not.toBeNull();
    expect(expired!.state.binding?.useSeasonPrices).toBe(true);
    expect(rowLine(expired!.state.binding!, 'm1')).toMatchObject({ packagePriceCents: 25000, seasonApplied: false });
    expect(expired!.base).toEqual(created!.base);
    expect(editorSeason117(expired!.state, catalog([m1]), { today: '2027-01-01' })).toEqual({ season: true, seasonAvailable: false });

    // Saving the expired reopened draft persists the corrected base; the old base then conflicts.
    const freshCtx = catalog([m1], { sessionKey: 's2' });
    const corrected = await saveEditor117(
      port(deps), freshCtx, expired!.state.binding!, expired!.state.binding!.pair.scope, 'modelo', expired!.base,
    );
    expect(corrected).not.toBeNull();
    expect(corrected!.base).not.toEqual(created!.base);
    expect(corrected!.base['useSeasonPrices']).toBe(true);
    expect(JSON.parse(String(corrected!.base['lines']))[0]).toMatchObject({ packagePriceCents: 25000, seasonApplied: false });
    const stale = await saveEditor117(
      port(deps), freshCtx, expired!.state.binding!, expired!.state.binding!.pair.scope, 'modelo', created!.base,
    );
    expect(stale).toBeNull();
    const reopenedCorrected = await reopenWorkspace117(port(deps), freshCtx, 'q', {
      seasonOptIn117: true, today: '2027-01-01',
    });
    expect(reopenedCorrected).not.toBeNull();
    expect(reopenedCorrected!.state.binding?.useSeasonPrices).toBe(true);
    expect(rowLine(reopenedCorrected!.state.binding!, 'm1')).toMatchObject({ packagePriceCents: 25000, seasonApplied: false });

    // Old/off draft reopens with its persisted false and keeps its snapshot.
    const oldDeps = dependencies();
    const old = openDraft(ctx, { on: false, today: '2026-12-31' });
    const oldSaved = await saveEditor117(port(oldDeps), ctx, old, old.pair.scope, 'modelo', null);
    expect(oldSaved).not.toBeNull();
    expect(oldSaved!.base['useSeasonPrices']).toBe(false);
    const oldReopened = await reopenWorkspace117(port(oldDeps), catalog([m1], { sessionKey: 's2' }), 'q', {
      seasonOptIn117: true, today: '2027-01-01',
    });
    expect(oldReopened).not.toBeNull();
    expect(oldReopened!.state.binding?.useSeasonPrices).toBe(false);
    expect(rowLine(oldReopened!.state.binding!, 'm1')).toMatchObject({ packagePriceCents: 25000, seasonApplied: false });
    expect(oldReopened!.base).toEqual(oldSaved!.base);

    // Toggle event through workspace + saveWorkspace persists the corrected base.
    const deps3 = dependencies();
    const wsHome = begin117(ctx);
    let wsId = 0;
    const nextWsId = () => `w${++wsId}`;
    const ws0 = step117(
      wsHome,
      wsHome,
      ctx,
      { kind: 'home', action: { kind: 'bouquet', id: 'b1', sizeId: null } },
      nextWsId,
      undefined,
      { seasonOptIn117: true, today: '2026-12-31' },
    )!.state as Workspace117;
    const toggled = step117(ws0, ws0, ctx, { kind: 'season', on: true }, nextWsId, undefined, { today: '2026-12-31' });
    expect(toggled).not.toBeNull();
    expect(toggled!.state.binding?.useSeasonPrices).toBe(true);
    const savedWs = await saveWorkspace117(port(deps3), toggled!.state, () => toggled!.state, null);
    expect(savedWs).not.toBeNull();
    expect(savedWs!.base['useSeasonPrices']).toBe(true);
    expect(savedWs!.state.seasonOptIn117).toBe(true);
    const reopenedWs = await reopenWorkspace117(port(deps3), catalog([m1], { sessionKey: 's2' }), 'w1', {
      seasonOptIn117: true, today: '2026-12-31',
    });
    expect(reopenedWs).not.toBeNull();
    expect(reopenedWs!.state.binding?.useSeasonPrices).toBe(true);

    // Legacy default reopen (no opt-in) keeps the old state shape.
    const legacyReopen = await reopenEditor117(port(deps), catalog([m1], { sessionKey: 's2' }), 'q');
    expect(legacyReopen).not.toBeNull();
    expect(legacyReopen!.state.useSeasonPrices).toBeUndefined();
  });

  it('rejects toggling without opt-in or with invalid scope/catalog', () => {
    const m1 = material({ id: 'm1', packagePriceCents: 25000, unitsPerPackage: 10, seasonPriceCents: 31000, seasonUntil117: '2026-12-31' });
    const ctx = catalog([m1]);
    const legacy = open117(
      ctx, scope(),
      { workshop: WORKSHOP, session: SESSION, catalogKey: KEY, pick: { kind: 'bouquet', id: 'b1', sizeId: null }, amountCents: null, priceCents: null },
    )!;
    expect(legacy.useSeasonPrices).toBeUndefined();
    expect(toggleSeasonPrices117(legacy, ctx, legacy.pair.scope, true)).toBeNull();
    const web = openDraft(ctx, { on: false, today: '2026-12-22' });
    expect(toggleSeasonPrices117(web, ctx, { ...web.pair.scope, option: 'b' }, true, { today: '2026-12-22' })).toBeNull();
    expect(toggleSeasonPrices117(web, { ...ctx, key: 'other' }, web.pair.scope, true, { today: '2026-12-22' })).toBeNull();
  });
});
