import { describe, expect, it } from 'vitest';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import type { Binding117, Catalog117 } from './openEditor117';
import { read117 } from './readEditor117';
import { workshopCatalog117, type Workshop117 } from './workshopCatalog117';
import { begin117, step117, type Input117, type Workspace117 } from './workspace117';
import { findSupplies117 } from './pickSupply117';
import type { Event117 } from '../ui/editor117';

type Fields = Record<string, string | boolean | number | null>;
const AUTHOR = 'synthetic-author', CREATED_AT = '2026-01-01T00:00:00.000Z';
const WORKSHOP = 'taller', SESSION = 'sesion-1', CATALOG_KEY = 'catalogo-1';
const MATERIAL_ID = 'rosa', MODEL_ID = 'ramo';
const DRAFT: Parameters<typeof read117>[3] = { job: 'job', clientName: null, channel: 'chat', channels: ['chat'] };
const rec = (entity: LocalRecord['entity'], id: string, fields: Fields): LocalRecord => ({
  entity, id, revision: 0, lastOpId: null, updatedBy: null, seq: 0, deleted: false,
  fields: { createdBy: AUTHOR, createdAt: CREATED_AT, ...fields },
});
const records = (): LocalRecord[] => [
  rec('setting', 'global', {
    factors: JSON.stringify([{ id: 'base', label: 'Base', multiplier: '2.6', isBase: true }, { id: 'low', label: 'Low', multiplier: '1.75', isBase: false }]),
    depositPercent: 20, leadTimeHours: 24, shifts: JSON.stringify([{ id: 'day', label: 'Day', start: '08:00', end: '18:00', weekdays: [1] }]),
    cancelWindowHours: 24, settleBeforeShipping: true, retentionClientMonths: 12, retentionRecipientDays: 30, retentionOpenQuoteDays: 90,
  }),
  rec('material', MATERIAL_ID, {
    name: 'Rosa', kind: 'flor', recipeUnit: 'pieza', packagePriceCents: 300, unitsPerPackage: 1, applyFactor: true,
    active: true, synonyms: JSON.stringify([]), notes: 'synthetic-notes', photoKey: 'synthetic-photo',
    presentations: JSON.stringify([{ id: 'pack', label: 'Pack', unitsPerPackage: 2, packagePriceCents: 400, active: true }]),
  }),
  rec('model', MODEL_ID, {
    name: 'Ramo', active: true,
    recipe: JSON.stringify([{ materialId: MATERIAL_ID, presentationId: 'pack', measure: 'unidad', qty: '2', alternatives: [] }]),
    variants: JSON.stringify([{ id: 'big', label: 'Grande', multiplier: '2' }]),
  }),
];
const host = (sales: Workshop117['sales'] = []): Workshop117 => ({
  workshop: WORKSHOP, session: SESSION, key: CATALOG_KEY, dateLabel: 'Sintetico', save: 'local', season: false,
  feed: { today: [], drafts: [], waiting: [], review: [], pending: 0 }, sales,
});
const ctx = workshopCatalog117(records(), host())!;
const seq = (): (() => string) => { let n = 0; return () => `id-${++n}`; };
const eventFor = (binding: Binding117, kind: Event117['kind'], over: Partial<Event117> = {}): Event117 => {
  const s = binding.pair.scope;
  return { sessionKey: SESSION, workshop: WORKSHOP, proposal: s.proposal, option: s.option, kind, ...over };
};
const startEditor = (): Workspace117 => {
  const home = begin117(ctx);
  const r = step117(home, home, ctx, { kind: 'home', action: { kind: 'bouquet', id: MODEL_ID, sizeId: null } }, seq());
  expect(r?.state.page).toBe('editor');
  return r!.state;
};
const viewOf = (s: Workspace117) => {
  const b = s.binding;
  expect(b).not.toBeNull();
  return read117(b!, ctx, b!.pair.scope, DRAFT);
};

describe('workspace117', () => {
  it('returns to supply when a presentation lacks a package price', () => {
    const items = records();
    const mat = items.find((x) => x.entity === 'material')!;
    mat.fields.presentations = JSON.stringify([{ id: 'pack', label: 'Pack', unitsPerPackage: 2, packagePriceCents: null, active: true }]);
    const catalog = workshopCatalog117(items, host())!;
    const home = begin117(catalog);
    const r = step117(home, home, catalog, { kind: 'home', action: { kind: 'bouquet', id: MODEL_ID, sizeId: null } }, seq());
    expect(r?.handoff?.input).toEqual({ kind: 'home', action: { kind: 'supply' } });
    expect(r!.state.page).toBe('home');
  });
  it('rejects invalid editor job, channel and preset name', () => {
    const ed = startEditor();
    expect(step117(ed, ed, ctx, { kind: 'editor', event: eventFor(ed.binding!, 'job', { value: 'a'.repeat(61) }) }, seq())).toBeNull();
    expect(step117(ed, ed, ctx, { kind: 'editor', event: eventFor(ed.binding!, 'channel', { id: 'Otro' }) }, seq())).toBeNull();
    expect(step117(ed, ed, ctx, { kind: 'editor', event: eventFor(ed.binding!, 'name', { value: 'Otro' }) }, seq())).toBeNull();
  });

  it('undoes size changes and expires undo markers', () => {
    const ed = startEditor();
    const resized = step117(ed, ed, ctx, { kind: 'editor', event: eventFor(ed.binding!, 'size', { id: 'big' }) }, seq())!.state;
    expect(resized.undo).toBe('size');
    const undone = step117(resized, resized, ctx, { kind: 'undo' }, seq())!.state;
    expect(viewOf(undone)).toEqual(viewOf(ed));
    expect(undone.binding!.pair.scope.revision).toBeGreaterThan(resized.binding!.pair.scope.revision);
    const expired = step117(resized, resized, ctx, { kind: 'expire' }, seq())!.state;
    expect(step117(expired, expired, ctx, { kind: 'undo' }, seq())).toBeNull();
  });

  it('starts at home and opens a cero editor with fresh scope only when needed', () => {
    const home = begin117(ctx);
    expect(ctx.key).toBe(CATALOG_KEY);
    expect(home).toEqual({ ctx, page: 'home', binding: null, entry: null, dialog: null, undo: null });
    let n = 0;
    const next = () => `id-${++n}`;
    const budget = step117(home, home, ctx, { kind: 'home', action: { kind: 'budget' } }, next);
    expect(budget?.state.page).toBe('budget');
    expect(n).toBe(0);
    const start = step117(home, home, ctx, { kind: 'home', action: { kind: 'start' } }, next);
    expect(start?.state).not.toBe(home);
    expect(start?.state.entry).toBe('cero');
    expect(n).toBe(2);
    expect(start?.state.binding?.pair.scope).toMatchObject({
      workshop: WORKSHOP, session: SESSION, proposal: 'id-1', option: 'id-2', revision: 0,
    });
  });

  it('budget shortcut returns home and starts an editor under presupuesto', () => {
    const home = begin117(ctx);
    const next = seq();
    const budget = step117(home, home, ctx, { kind: 'home', action: { kind: 'budget' } }, next);
    expect(budget).not.toBeNull();
    const back = step117(budget!.state, budget!.state, ctx, { kind: 'budget', action: { kind: 'back' } }, next);
    expect(back?.state.page).toBe('home');
    const start = step117(budget!.state, budget!.state, ctx,
      { kind: 'budget', action: { kind: 'start', workshop: WORKSHOP, amountCents: 50000 } }, next);
    expect(start?.state.page).toBe('editor');
    expect(start?.state.entry).toBe('presupuesto');
    expect(start?.state.binding).not.toBeNull();
  });

  it('rejects stale shown/context and mismatched scope without mutation', () => {
    const home = begin117(ctx);
    const ed = startEditor();
    const next = seq();
    const other: Catalog117 = { ...ctx, key: 'otro' };
    const snap = structuredClone(ed);
    expect(step117(ed, home, ctx, { kind: 'editor', event: eventFor(ed.binding!, 'save') }, next)).toBeNull();
    expect(step117(ed, ed, other, { kind: 'editor', event: eventFor(ed.binding!, 'save') }, next)).toBeNull();
    for (const over of [{ sessionKey: 'otra' }, { workshop: 'otro' }, { proposal: 'viejo' }, { option: 'vieja' }]) {
      const input: Input117 = { kind: 'editor', event: eventFor(ed.binding!, 'save', over) };
      expect(step117(ed, ed, ctx, input, next)).toBeNull();
    }
    expect(step117(ed, ed, ctx, { kind: 'undo' }, next)).toBeNull();
    expect(ed).toEqual(snap);
  });

  it('opens supply without ids, knows the catalog size, and rejects stale picks', () => {
    const home = begin117(ctx);
    const ed = step117(home, home, ctx, { kind: 'home', action: { kind: 'start' } }, seq())!.state;
    expect(ed.page).toBe('editor');
    let n = 0;
    const next = () => `g-${++n}`;
    const opened = step117(ed, ed, ctx, { kind: 'editor', event: eventFor(ed.binding!, 'addLine') }, next);
    expect(opened?.state.dialog).toBe('supply');
    expect(opened?.state.binding).toBe(ed.binding);
    expect(n).toBe(0);
    const binding = opened!.state.binding!;
    const choices = findSupplies117(binding, ctx, binding.pair.scope, '');
    expect(choices?.length).toBe(1);
    const choice = choices![0]!;
    const closed = step117(opened!.state, opened!.state, ctx, { kind: 'close' }, next);
    expect(closed?.state.dialog).toBeNull();
    expect(step117(closed!.state, closed!.state, ctx, { kind: 'pick', choice }, next)).toBeNull();
    const reopened = step117(closed!.state, closed!.state, ctx,
      { kind: 'editor', event: eventFor(closed!.state.binding!, 'addLine') }, next);
    expect(step117(reopened!.state, opened!.state, ctx, { kind: 'pick', choice }, next)).toBeNull();
    const reopenedBinding = reopened!.state.binding!;
    const fresh = findSupplies117(reopenedBinding, ctx, reopenedBinding.pair.scope, '')![0]!;
    const picked = step117(reopened!.state, reopened!.state, ctx, { kind: 'pick', choice: fresh }, next);
    expect(picked?.state.dialog).toBeNull();
    expect(picked?.state.binding).not.toBe(reopened!.state.binding);
    const pickedView = viewOf(picked!.state);
    expect(pickedView!.options[0]!.lines).toHaveLength(1);
    expect(pickedView!.options[0]!.lines[0]!.qty).toBe('1');
    expect(n).toBeGreaterThan(0);
  });

  it('rejects an incompatible model pick without mutation', () => {
    const ed = startEditor();
    let n = 0;
    const next = () => `m-${++n}`;
    const opened = step117(ed, ed, ctx, { kind: 'editor', event: eventFor(ed.binding!, 'addLine') }, next);
    expect(opened?.state.dialog).toBe('supply');
    const binding = opened!.state.binding!;
    const choices = findSupplies117(binding, ctx, binding.pair.scope, '');
    expect(choices?.length).toBe(1);
    const before = viewOf(opened!.state);
    expect(step117(opened!.state, opened!.state, ctx, { kind: 'pick', choice: choices![0]! }, next)).toBeNull();
    expect(opened!.state.binding).toBe(binding);
    expect(viewOf(opened!.state)).toEqual(before);
  });

  it('hands off back/save/preview/navigation without discarding and blocks queued repeats', () => {
    const ed = startEditor();
    const next = seq();
    const before = viewOf(ed)?.options.map(o => o.lines);
    for (const kind of ['back', 'save', 'preview'] as const) {
      const input: Input117 = { kind: 'editor', event: eventFor(ed.binding!, kind) };
      const res = step117(ed, ed, ctx, input, next);
      expect(res).not.toBeNull();
      expect(res?.handoff?.input).toEqual(input);
      expect(res?.handoff?.state).toEqual(res!.state);
      expect(res!.state).not.toBe(ed);
      expect(res!.state.page).toBe('editor');
      expect(res!.state.binding).not.toBeNull();
      expect(viewOf(res!.state)?.options.map(o => o.lines)).toEqual(before);
      expect(step117(res!.state, ed, ctx, input, next)).toBeNull();
    }
    const nav: Input117 = { kind: 'navigation', target: 'agenda' };
    const res = step117(ed, ed, ctx, nav, next);
    expect(res?.handoff?.state).toEqual(res!.state);
    expect(res!.state.page).toBe('editor');
    expect(viewOf(res!.state)?.options.map(o => o.lines)).toEqual(before);
    expect(step117(res!.state, ed, ctx, nav, next)).toBeNull();
  });

  it('keeps undo local to a live marker and clears it on undo or expire', () => {
    const ed = startEditor();
    const view = viewOf(ed);
    const active = view?.options.find(o => o.id === view.active) ?? view?.options[0];
    const row = active?.lines[0];
    expect(row).toBeDefined();
    if (!row || !active) return;
    const next = seq();
    let removed = ed;
    for (let i = 0; i < 6 && removed.undo !== 'line'; i++) {
    const res = step117(removed, removed, ctx, { kind: 'editor', event: eventFor(removed.binding!, 'minus', { id: row.id }) }, next);
    expect(res).not.toBeNull();
    removed = res!.state;
    }
    expect(removed.undo).toBe('line');
    const removedView = viewOf(removed);
    expect(removedView?.options.find(o => o.id === active.id)?.lines.length).toBeLessThan(active.lines.length);
    const undone = step117(removed, removed, ctx, { kind: 'undo' }, next);
    expect(undone).not.toBeNull();
    expect(undone?.state.undo).toBeNull();
    expect(viewOf(undone!.state)?.options.find(o => o.id === active.id)?.lines.length).toBe(active.lines.length);
    const expired = step117(removed, removed, ctx, { kind: 'expire' }, next);
    expect(expired).not.toBeNull();
    expect(expired!.state.undo).toBeNull();
    expect(expired!.state.binding).toEqual(removed.binding);
  });
});
