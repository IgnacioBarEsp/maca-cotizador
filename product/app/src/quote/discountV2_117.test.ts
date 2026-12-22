import { describe, expect, it } from 'vitest';
import type { CatalogDeps } from '../catalog/repository';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { UnlinkedTransport } from '../sync/http-transport';
import type { Scope117 } from '../../../shared/src/domain/recipe-edit117';
import { changePair117, type Pair117, type Part117 } from '../../../shared/src/domain/quote-options117';
import { pairedFields117, readPaired117 } from '../../../shared/src/domain/paired-quote117';
import { encodeDetailed117, restoreDetailed117 } from '../../../shared/src/domain/quote-details117';
import { encodeDraft117, restoreDraft117 } from '../../../shared/src/domain/quote-draft117';
import { readQuoteDiscount118 } from '../../../shared/src/domain/discount-sidecar118';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import type { Binding117, Catalog117 } from './openEditor117';
import { read117, prepare117 } from './readEditor117';
import { prepareCustomer117 } from './discount117';
import { update117 } from './updateEditor117';
import { saveEditor117, reopenEditor117, writeReview117, type Port117 } from './saveEditor117';
import { begin117, step117, type Input117, type Workspace117 } from './workspace117';
import { draftEditNotice117 } from './draftEditUndo117';
import { findSupplies117 } from './pickSupply117';
import { toggleSeasonPrices117 } from './season117';
import {
  applyDiscountV2_117,
  canApplyDiscount117,
  clearDiscountV2_117,
  discountState117,
  selectLegacyMargin117,
  type DiscountState117,
} from './discountV2_117';

const HEAD = {
  job: '',
  channel: 'Instagram',
  clientName: null,
  channels: ['WhatsApp', 'Instagram', 'Mostrador', 'TelÃ©fono'],
} as const;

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

const FACTORS = [
  { id: 'p', label: 'Base', multiplier: '2.6', isBase: true },
  { id: 'r', label: 'Premium', multiplier: '3', isBase: false },
] as const;

function catalog(workshop = 'w', sessionKey = 's'): Catalog117 {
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
      factors: FACTORS.map((f) => ({ ...f })),
    },
  };
}

function scope(proposal = 'q', option = 'a', revision = 0): Scope117 {
  return { workshop: 'w', session: 's', proposal, option, revision };
}

function part(id: string, sc: Scope117, intent: Part117['intent'], qty = '2'): Part117 {
  return {
    id,
    model: null,
    size: null,
    description: '',
    photoKey: null,
    status: 'ready',
    intent,
    recipe: {
      scope: { ...sc, option: id },
      rows: [{
        id: 'r',
        line: {
          type: 'material',
          measure: 'unidad',
          qty,
          packagePriceCents: 200,
          unitsPerPackage: 1,
          applyFactor: true,
          materialId: 'm',
          name: 'Rosa',
          kind: 'flor',
          recipeUnit: 'pieza',
          seasonApplied: false,
        },
      }],
    },
  };
}

function stateFor(
  ctx: Catalog117,
  intent: Part117['intent'] = { kind: 'auto' },
  extra: Partial<Binding117> = {},
): Binding117 {
  const sc = scope();
  const pair: Pair117 = {
    scope: sc,
    budget: null,
    factors: ctx.data.factors.map((f) => ({ ...f })),
    parts: [part('a', sc, intent), part('b', sc, { kind: 'auto' })],
  };
  return {
    pair,
    catalogKey: ctx.key,
    typed: new Map(),
    useSeasonPrices: false,
    ...extra,
  };
}

function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('expected non-null');
  return value;
}

function partOf(binding: Binding117, id: string): Part117 {
  const found = binding.pair.parts.find((p) => p.id === id);
  if (!found) throw new Error(`missing part ${id}`);
  return found;
}

function editor(binding: Binding117, ctx: Catalog117, dialog: Workspace117['dialog'] = null): Workspace117 {
  return {
    ctx,
    page: 'editor',
    binding,
    entry: 'cero',
    dialog,
    undo: null,
    seasonOptIn117: true,
  };
}

let idSeq = 0;
const nextId = () => `id-${++idSeq}`;

function run(state: Workspace117, input: Input117, ctx: Catalog117): Workspace117 | null {
  const result = step117(state, state, ctx, input, nextId, undefined, { seasonOptIn117: true });
  return result?.handoff === null ? result?.state ?? null : null;
}

function eventFor(binding: Binding117, kind: Parameters<typeof update117>[3]['kind'], value?: string, id?: string) {
  const sc = binding.pair.scope;
  return {
    sessionKey: sc.session,
    workshop: sc.workshop,
    proposal: sc.proposal,
    option: sc.option,
    kind,
    ...(id !== undefined ? { id } : {}),
    ...(value !== undefined ? { value } : {}),
  };
}

function applyViaWorkspace(binding: Binding117, ctx: Catalog117, amount: string, reason: string): Binding117 {
  const opened = editor(binding, ctx, 'discount');
  return must(must(run(opened, { kind: 'applyDiscount', amount, reason }, ctx)).binding);
}

function apply(binding: Binding117, ctx: Catalog117, amount: string, reason = '') {
  const sc = binding.pair.scope;
  return must(applyDiscountV2_117(binding, ctx, sc, { amount, reason }));
}

function stateOf(binding: Binding117, ctx: Catalog117): DiscountState117 {
  return must(discountState117(binding, ctx));
}

describe('Deshacer en el ticket del borrador web', () => {
  it('recupera importe y motivo previos sobre la base manual posterior', () => {
    const ctx = catalog();
    const previous = apply(stateFor(ctx), ctx, '2', 'Clienta de casa');
    const applied = must(run(editor(previous, ctx, 'discount'), { kind: 'applyDiscount', amount: '3', reason: 'Por volumen' }, ctx));
    const receipt = draftEditNotice117(applied.binding);
    expect(receipt?.label).toBe('Descuento de $3.00 aplicado.');
    const edited = must(run(applied, { kind: 'editor', event: eventFor(must(applied.binding), 'price', '20') }, ctx));
    expect(draftEditNotice117(edited.binding)).toBe(receipt);
    const restored = must(run(edited, { kind: 'undo' }, ctx));
    expect(stateOf(must(restored.binding), ctx)).toMatchObject({ amountCents: 200, reason: 'Clienta de casa', baseCents: 2000, finalCents: 1800 });
    expect(restored.undo).toBeNull();
  });

  it('recalcula Revisar precio al recuperar un descuento mayor que la base actual', () => {
    const ctx = catalog();
    const previous = apply(stateFor(ctx), ctx, '6', 'Clienta de casa');
    const applied = must(run(editor(previous, ctx, 'discount'), { kind: 'applyDiscount', amount: '3', reason: 'Por volumen' }, ctx));
    const edited = must(run(applied, { kind: 'editor', event: eventFor(must(applied.binding), 'price', '5') }, ctx));
    const restored = must(run(edited, { kind: 'undo' }, ctx));
    expect(stateOf(must(restored.binding), ctx)).toMatchObject({ amountCents: 600, reason: 'Clienta de casa', reviewPrice: true, finalCents: null });
  });

  it.each(['m', 'new'])('revierte solo la cantidad añadida o el renglón nuevo de %s', (id) => {
    const ctx = catalog();
    ctx.data.supplies.set(id, {
      id, name: id === 'm' ? 'Rosa' : 'Gerbera', kind: 'flor', recipeUnit: 'pieza',
      active: true, applyFactor: true, packagePriceCents: 200, unitsPerPackage: 1,
      seasonPriceCents: null, seasonUntil117: null, synonyms: [],
    });
    const original = apply(stateFor(ctx), ctx, '3');
    const choice = must(must(findSupplies117(original, ctx, original.pair.scope, ''))[0]);
    const opened = editor(original, ctx, 'supply');
    expect(run(opened, { kind: 'pick', choice, qty: '10000' }, ctx)).toBeNull();
    const added = must(run(opened, { kind: 'pick', choice, qty: '3' }, ctx));
    expect(draftEditNotice117(added.binding)?.label).toBe(
      id === 'm' ? 'Rosa: 5 piezas en la receta.' : 'Gerbera: 3 piezas en la receta.',
    );
    expect(stateOf(must(added.binding), ctx).finalCents).toBe(2300);
    const named = { ...added, names: new Map([['a', 'Ramo a medida']]) };
    const save = must(step117(named, named, ctx, { kind: 'editor', event: eventFor(must(named.binding), 'save') }, nextId));
    expect(must(save.handoff).state).toBe(save.state);
    const edited = must(run(added, { kind: 'editor', event: eventFor(must(added.binding), 'plus', undefined, 'r') }, ctx));
    const switched = must(run(edited, { kind: 'editor', event: eventFor(must(edited.binding), 'option', undefined, 'b') }, ctx));
    const restored = must(run(switched, { kind: 'undo' }, ctx));
    const result = must(restored.binding);
    expect(result.pair.scope.option).toBe('b');
    expect(partOf(result, 'a').recipe.rows.map(row => [row.line.materialId, row.line.qty])).toEqual([['m', '3']]);
    expect(partOf(result, 'a').intent).toMatchObject({ cents: 1260 });
    expect(must(partOf(result, 'b').recipe.rows[0]).line.qty).toBe('2');
    expect(restored.undo).toBeNull();
  });
});

describe('Base visible del descuento', () => {
  it.each(['auto', 'manual', 'season'] as const)('reconoce %s en un borrador actual y reabierto', async (mode) => {
    const ctx = catalog();
    const port: Port117 = { deps: dependencies(), current: () => true };
    const seasonal = mode === 'season';
    if (seasonal) {
      ctx.data.supplies.set('m', {
        id: 'm', name: 'Rosa', kind: 'flor', recipeUnit: 'pieza', active: true, applyFactor: true,
        packagePriceCents: 200, unitsPerPackage: 1, seasonPriceCents: 300,
        seasonUntil117: '2099-01-01', synonyms: [],
      });
    }
    const start = stateFor(ctx, mode === 'manual' ? { kind: 'fixed', source: 'typed', cents: 1800 } : { kind: 'auto' });
    const withSeason = seasonal ? must(toggleSeasonPrices117(start, ctx, start.pair.scope, true, { today: '2026-12-22' })) : start;
    const discounted = apply(withSeason, ctx, '1', 'Clienta de casa');
    const saved = await saveEditor117(port, ctx, discounted, discounted.pair.scope, 'cero', null);
    expect(saved).not.toBeNull();
    const reopened = must(await reopenEditor117(port, ctx, 'q', { seasonOptIn117: true })).state;
    for (const binding of [discounted, reopened]) {
      const active = must(must(read117(binding, ctx, binding.pair.scope, HEAD)).options[0]);
      expect(active).toMatchObject({
        manual: mode === 'manual',
        selected: mode === 'manual' ? null : 'p',
        final: mode === 'manual' ? 1700 : seasonal ? 1460 : 940,
      });
      const other = must(update117(binding, ctx, binding.pair.scope, eventFor(binding, 'rule', undefined, 'r')));
      const changed = must(must(read117(other, ctx, other.pair.scope, HEAD)).options[0]);
      expect(changed).toMatchObject({ manual: false, selected: 'r', final: seasonal ? 1700 : 1100 });
      const automatic = must(update117(other, ctx, other.pair.scope, eventFor(other, 'auto')));
      expect(must(must(read117(automatic, ctx, automatic.pair.scope, HEAD)).options[0])).toMatchObject({
        manual: false, selected: 'p', final: seasonal ? 1460 : 940,
      });
    }
  });
});

/** Copia fiel de la regla de prepareCustomer117 del lector base d381448f (hoy solo cambia el opt-in v2). */
function basePrepareCustomer117(binding: Binding117, ctx: Catalog117, expected: Scope117, versionId: string) {
  const prepared = prepare117(binding, ctx, expected, versionId);
  if (prepared === null) return null;
  for (const entry of binding.pair.parts) {
    const intent = entry.intent;
    if (intent.kind === 'fixed' && (intent.source === 'discount' || intent.source === 'promo') && !intent.reason?.trim()) return null;
  }
  return prepared;
}

describe('descuento v2 dominio (proyecciÃ³n legacy + metadata aparte)', () => {
  it('aplica y reemplaza sin apilar, contra la base, con motivo opcional', () => {
    const ctx = catalog();
    const original = stateFor(ctx);
    expect(canApplyDiscount117(original, ctx, original.pair.scope, '0.41', '')).toBe(true);
    const first = applyViaWorkspace(original, ctx, '0.41', '');
    expect(partOf(first, 'a').intent).toEqual({ kind: 'fixed', cents: 999, source: 'discount' });
    expect(partOf(first, 'b')).toEqual(partOf(original, 'b'));
    const s1 = stateOf(first, ctx);
    expect(s1).toMatchObject({
      discounted: true, mode: 'v2', amount: '0.41', amountCents: 41, reason: '',
      canApply: true, canClear: true, clearLabel: 'Quitar descuento',
      clearTarget: { kind: 'normal' }, reviewPrice: false, baseCents: 1040, finalCents: 999,
    });

    const replaced = applyViaWorkspace(first, ctx, '1.00', 'Clienta de casa');
    expect(partOf(replaced, 'a').intent).toEqual({
      kind: 'fixed', cents: 940, source: 'discount', reason: 'Clienta de casa',
    });
    const s2 = stateOf(replaced, ctx);
    expect(s2).toMatchObject({ amount: '1.00', amountCents: 100, reason: 'Clienta de casa', baseCents: 1040, finalCents: 940 });

    expect(applyDiscountV2_117(replaced, ctx, replaced.pair.scope, { amount: '10.40', reason: '' })).toBeNull();
    expect(applyDiscountV2_117(replaced, ctx, replaced.pair.scope, { amount: '0', reason: '' })).toBeNull();
    expect(applyDiscountV2_117(replaced, ctx, replaced.pair.scope, { amount: '-1', reason: '' })).toBeNull();
    expect(applyDiscountV2_117(replaced, ctx, replaced.pair.scope, { amount: '0.01', reason: 'x'.repeat(501) })).toBeNull();
  });

  it('recalcula la receta conservando el mismo descuento y la base elegida', () => {
    const ctx = catalog();
    const state = stateFor(ctx);
    const discounted = apply(state, ctx, '0.41', 'Ajuste');
    const binding = must(update117(discounted, ctx, discounted.pair.scope, eventFor(discounted, 'plus', undefined, 'r')));
    const s = stateOf(binding, ctx);
    expect(s).toMatchObject({ mode: 'v2', amount: '0.41', reason: 'Ajuste', baseCents: 1560, finalCents: 1519 });
    expect(partOf(binding, 'a').intent).toEqual({ kind: 'fixed', cents: 1519, source: 'discount', reason: 'Ajuste' });

    const ruled = must(update117(binding, ctx, binding.pair.scope, eventFor(binding, 'rule', undefined, 'r')));
    expect(stateOf(ruled, ctx)).toMatchObject({ baseCents: 1800, finalCents: 1759, amount: '0.41', reviewPrice: false });
    expect(partOf(ruled, 'a').intent).toEqual({ kind: 'fixed', cents: 1759, source: 'discount', reason: 'Ajuste' });

    const auto = must(update117(ruled, ctx, ruled.pair.scope, eventFor(ruled, 'auto')));
    expect(stateOf(auto, ctx)).toMatchObject({ baseCents: 1560, finalCents: 1519 });
  });

  it('conserva base manual al cambiar receta y permite editar el precio manual como base', () => {
    const ctx = catalog();
    const manual = stateFor(ctx, { kind: 'fixed', cents: 500, source: 'typed' }, {
      typed: new Map([['a', '5.00']]),
    });
    const discounted = apply(manual, ctx, '0.41', 'Manual');
    expect(discounted.typed.size).toBe(0);
    expect(stateOf(discounted, ctx)).toMatchObject({ baseCents: 500, finalCents: 459, amount: '0.41' });
    expect(partOf(discounted, 'a').intent).toEqual({ kind: 'fixed', cents: 459, source: 'discount', reason: 'Manual' });

    const changed = must(update117(discounted, ctx, discounted.pair.scope, eventFor(discounted, 'plus', undefined, 'r')));
    expect(stateOf(changed, ctx)).toMatchObject({ baseCents: 500, finalCents: 459, amount: '0.41' });

    const repriced = must(update117(changed, ctx, changed.pair.scope, eventFor(changed, 'price', '6.00')));
    expect(stateOf(repriced, ctx)).toMatchObject({ baseCents: 600, finalCents: 559, amount: '0.41' });
    expect(partOf(repriced, 'a').intent).toEqual({ kind: 'fixed', cents: 559, source: 'discount', reason: 'Manual' });
  });

  it('base por debajo del descuento conserva monto y motivo, muestra Revisar precio y bloquea enviar/apartar', () => {
    const ctx = catalog();
    const state = stateFor(ctx);
    const discounted = apply(state, ctx, '10.00', 'Ajuste grande');
    expect(stateOf(discounted, ctx)).toMatchObject({ baseCents: 1040, finalCents: 40, reviewPrice: false });

    const lowered = must(update117(discounted, ctx, discounted.pair.scope, eventFor(discounted, 'minus', undefined, 'r')));
    const s = stateOf(lowered, ctx);
    expect(s).toMatchObject({
      discounted: true, mode: 'v2', amount: '10.00', amountCents: 1000, reason: 'Ajuste grande',
      canApply: true, canClear: true, clearLabel: 'Quitar descuento', clearTarget: { kind: 'normal' },
      reviewPrice: true, baseCents: 520, finalCents: null,
    });
    // ProyecciÃ³n legacy segura: fijo positivo en base manual, nunca negativo/0.
    expect(partOf(lowered, 'a').intent).toEqual({ kind: 'fixed', cents: 520, source: 'typed' });
    const ui = must(read117(lowered, ctx, lowered.pair.scope, HEAD));
    expect(ui.options.find((o) => o.id === 'a')?.final).toBeNull();
    expect(prepareCustomer117(lowered, ctx, lowered.pair.scope, 'v1')).toBeNull();
    expect(basePrepareCustomer117({ ...lowered, discountV2: undefined }, ctx, lowered.pair.scope, 'v1')).not.toBeNull();

    const ws = editor(lowered, ctx);
    expect(must(run(ws, { kind: 'editor', event: eventFor(lowered, 'preview') }, ctx)).dialog).toBe('discount');
    expect(must(run(ws, { kind: 'editor', event: eventFor(lowered, 'book') }, ctx)).dialog).toBe('discount');

    // Corregir base con el mismo descuento vuelve a un precio real positivo.
    const fixed = must(update117(lowered, ctx, lowered.pair.scope, eventFor(lowered, 'price', '12.00')));
    expect(stateOf(fixed, ctx)).toMatchObject({ baseCents: 1200, finalCents: 200, amount: '10.00', reviewPrice: false });

    // Quitar desde revisar restaura la base real sin perder nada; deshacer recupera el estado de revisiÃ³n.
    const wsLower = editor(lowered, ctx);
    const cleared = must(run(wsLower, { kind: 'clearDiscount' }, ctx));
    expect(cleared.undo).toBe('discount');
    expect(partOf(must(cleared.binding), 'a').intent).toEqual({ kind: 'auto' });
    expect(stateOf(must(cleared.binding), ctx)).toMatchObject({ mode: 'none', finalCents: 520 });
    const undone = must(run(cleared, { kind: 'undo' }, ctx));
    expect(stateOf(must(undone.binding), ctx)).toMatchObject({
      mode: 'v2', amount: '10.00', reason: 'Ajuste grande', reviewPrice: true, baseCents: 520, finalCents: null,
    });
  });

  it('quitar normal restaura base manual o margen, con Deshacer exacto y expire sin restaurar', () => {
    const ctx = catalog();
    const state = stateFor(ctx);
    const discounted = apply(state, ctx, '0.41', 'Ajuste');
    const ws = editor(discounted, ctx);
    const cleared = must(run(ws, { kind: 'clearDiscount' }, ctx));
    expect(cleared.undo).toBe('discount');
    expect(cleared.dialog).toBeNull();
    expect(partOf(must(cleared.binding), 'a').intent).toEqual({ kind: 'auto' });
    expect(stateOf(must(cleared.binding), ctx)).toMatchObject({ mode: 'none', baseCents: 1040, finalCents: 1040 });
    const undone = must(run(cleared, { kind: 'undo' }, ctx));
    expect(undone.undo).toBeNull();
    expect(partOf(must(undone.binding), 'a').intent).toEqual({ kind: 'fixed', cents: 999, source: 'discount', reason: 'Ajuste' });
    expect(stateOf(must(undone.binding), ctx)).toMatchObject({ mode: 'v2', amount: '0.41', reason: 'Ajuste', finalCents: 999 });

    const again = must(run(editor(must(undone.binding), ctx), { kind: 'clearDiscount' }, ctx));
    const expired = must(run(again, { kind: 'expire' }, ctx));
    expect(expired.undo).toBeNull();
    expect(stateOf(must(expired.binding), ctx)).toMatchObject({ mode: 'none', finalCents: 1040 });

    const manual = stateFor(ctx, { kind: 'fixed', cents: 500, source: 'typed' });
    const md = apply(manual, ctx, '0.41', '');
    const mc = must(clearDiscountV2_117(md, ctx, md.pair.scope));
    expect(partOf(mc, 'a').intent).toEqual({ kind: 'fixed', cents: 500, source: 'typed' });
  });

  it('legacy sin base queda congelado; elegir margen conserva el precio descontado y define el destino real', () => {
    const ctx = catalog();
    const legacy = stateFor(ctx, { kind: 'fixed', cents: 900, source: 'discount', reason: 'Viejo' });
    const before = stateOf(legacy, ctx);
    expect(before).toMatchObject({
      discounted: true, mode: 'legacy', amount: '', amountCents: null, reason: 'Viejo',
      canApply: false, canClear: true, clearLabel: 'Quitar y dejar en $10.40',
      clearTarget: { kind: 'legacy', leaveCents: 1040 }, reviewPrice: false, baseCents: 1040, finalCents: 900,
    });
    expect(canApplyDiscount117(legacy, ctx, legacy.pair.scope, '0.41', '')).toBe(false);
    expect(applyDiscountV2_117(legacy, ctx, legacy.pair.scope, { amount: '0.41', reason: '' })).toBeNull();
    expect(update117(legacy, ctx, legacy.pair.scope, eventFor(legacy, 'price', '6.00'))).toBeNull();

    // Seleccionar otro margen no cambia el precio descontado actual; solo el destino de quitar.
    const chosen = must(update117(legacy, ctx, legacy.pair.scope, eventFor(legacy, 'rule', undefined, 'r')));
    expect(partOf(chosen, 'a').intent).toEqual({ kind: 'fixed', cents: 900, source: 'discount', reason: 'Viejo' });
    expect(stateOf(chosen, ctx)).toMatchObject({
      mode: 'legacy', finalCents: 900, clearLabel: 'Quitar y dejar en $12',
      clearTarget: { kind: 'legacy', leaveCents: 1200 },
    });
    expect(stateOf(chosen, ctx).baseCents).toBe(1200);

    // Receta cambia con legacy: precio fijo congelado, destino se recalcula al margen elegido actual.
    const changed = must(update117(chosen, ctx, chosen.pair.scope, eventFor(chosen, 'plus', undefined, 'r')));
    expect(partOf(changed, 'a').intent).toEqual({ kind: 'fixed', cents: 900, source: 'discount', reason: 'Viejo' });
    expect(stateOf(changed, ctx)).toMatchObject({
      mode: 'legacy', finalCents: 900, clearTarget: { kind: 'legacy', leaveCents: 1800 },
      clearLabel: 'Quitar y dejar en $18',
    });

    const ws = editor(changed, ctx);
    const cleared = must(run(ws, { kind: 'clearDiscount' }, ctx));
    expect(cleared.undo).toBe('discount');
    expect(partOf(must(cleared.binding), 'a').intent).toEqual({ kind: 'rule', id: 'r' });
    expect(stateOf(must(cleared.binding), ctx)).toMatchObject({ mode: 'none', baseCents: 1800, finalCents: 1800 });

    const undone = must(run(cleared, { kind: 'undo' }, ctx));
    expect(partOf(must(undone.binding), 'a').intent).toEqual({ kind: 'fixed', cents: 900, source: 'discount', reason: 'Viejo' });
    expect(stateOf(must(undone.binding), ctx)).toMatchObject({
      mode: 'legacy', finalCents: 900, clearLabel: 'Quitar y dejar en $18',
      clearTarget: { kind: 'legacy', leaveCents: 1800 },
    });
  });

  it('legacy usa margen actual disponible si no hay elecciÃ³n histÃ³rica y no inventa regla retirada', () => {
    const ctx = catalog();
    const legacy = stateFor(ctx, { kind: 'fixed', cents: 900, source: 'promo', reason: 'Promo' });
    expect(stateOf(legacy, ctx)).toMatchObject({ clearTarget: { kind: 'legacy', leaveCents: 1040 } });
    expect(selectLegacyMargin117(legacy, ctx, legacy.pair.scope, { kind: 'rule', id: 'missing' })).toBeNull();
    const w = editor(legacy, ctx);
    const cleared = must(run(w, { kind: 'clearDiscount' }, ctx));
    expect(partOf(must(cleared.binding), 'a').intent).toEqual({ kind: 'auto' });
    expect(stateOf(must(cleared.binding), ctx)).toMatchObject({ finalCents: 1040 });
  });

  it('persiste proyecciÃ³n legacy en quote/draft117 y metadata en lateral sin llaves nuevas', async () => {
    const deps = dependencies();
    const port: Port117 = { deps, current: () => true };
    const ctx = catalog();
    const binding = {
      ...apply(stateFor(ctx), ctx, '0.41', ''),
      useSeasonPrices: false,
    };
    const saved = must(await saveEditor117(port, ctx, binding, binding.pair.scope, 'cero', null));
    const draftText = String(saved.base['draft117']);
    const draft = JSON.parse(draftText) as Record<string, unknown>;
    expect(Object.keys(draft).sort()).toEqual(['active', 'budget', 'factors', 'parts', 'proposal', 'version', 'workshop']);
    const draftPart = (draft['parts'] as Record<string, unknown>[])[0]!;
    expect(Object.keys(draftPart).sort()).toEqual(['description', 'id', 'intent', 'model', 'photoKey', 'priceCents', 'rows', 'size']);
    expect(draftPart['intent']).toEqual({ kind: 'fixed', cents: 999, source: 'discount' });
    expect(draftText).not.toContain('discountV2');
    expect(draftText).not.toContain('"reason"');
    expect(draftText).not.toContain('"base":');

    const sidecar = await deps.store.getRecord('quoteDiscount118', 'q');
    expect(sidecar).not.toBeNull();
    const parsedSidecar = readQuoteDiscount118(sidecar!.fields, 'q');
    expect(parsedSidecar?.entries).toEqual([{
      option: 'a', mode: 'v2', amountCents: 41, reason: '',
      base: { kind: 'auto' }, fingerprint: expect.stringMatching(/^[0-9a-f]+$/),
    }]);
    expect(validateRecord('quoteDiscount118', sidecar!.fields)).toBeNull();

    // Lector base d381448f abre el draft con y sin motivo, sin conocer el lateral.
    const owner = { workshop: 'w', proposal: 'q', session: 's' };
    expect(restoreDraft117(draftText, owner)).not.toBeNull();
    expect(restoreDetailed117(draftText, owner)).not.toBeNull();
    expect(readPaired117(saved.base, owner)).not.toBeNull();

    const reopened = must(await reopenEditor117(port, catalog(), 'q', { seasonOptIn117: true }));
    expect(stateOf(reopened.state, catalog())).toMatchObject({
      mode: 'v2', amount: '0.41', reason: '', baseCents: 1040, finalCents: 999,
    });
    // Android opt-out: abre la misma cotizaciÃ³n como legacy congelado, sin metadata v2.
    const android = must(await reopenEditor117(port, catalog(), 'q'));
    expect(android.state.discountV2).toBeUndefined();
    expect(stateOf(android.state, catalog())).toMatchObject({
      mode: 'legacy', amount: '', reason: '', finalCents: 999, canApply: false,
      clearLabel: 'Quitar y dejar en $10.40',
    });
  });

  it('compatibilidad Android base: abre sin motivo pero prepare viejo exige motivo; con motivo sÃ­ prepara', () => {
    const ctx = catalog();
    const owner = { workshop: 'w', proposal: 'q', session: 's' };
    for (const reason of ['', 'Ajuste']) {
      const binding = apply(stateFor(ctx), ctx, '0.41', reason);
      const fields = must(pairedFields117(binding.pair, binding.pair.scope, {
        createdBy: 'u', createdAt: '2026-11-27T00:00:00.000Z', entry: 'cero', useSeasonPrices: false,
      }));
      const text = String(fields['draft117']);
      expect(restoreDraft117(text, owner)).not.toBeNull();
      expect(restoreDetailed117(text, owner)).not.toBeNull();
      expect(readPaired117(fields, owner)).not.toBeNull();
      const legacyBinding: Binding117 = { ...binding, discountV2: undefined };
      expect(read117(legacyBinding, ctx, legacyBinding.pair.scope, HEAD)).not.toBeNull();
      if (reason === '') {
        expect(basePrepareCustomer117(legacyBinding, ctx, legacyBinding.pair.scope, 'v1')).toBeNull();
        expect(prepareCustomer117(binding, ctx, binding.pair.scope, 'v1')).not.toBeNull();
      } else {
        expect(basePrepareCustomer117(legacyBinding, ctx, legacyBinding.pair.scope, 'v1')).not.toBeNull();
        expect(prepareCustomer117(binding, ctx, binding.pair.scope, 'v1')).not.toBeNull();
      }
    }
  });

  it('reopen degrada a legacy si un Android viejo editÃ³ el borrador, conservando lateral y lectura', async () => {
    const deps = dependencies();
    const port: Port117 = { deps, current: () => true };
    const ctx = catalog();
    const binding = { ...apply(stateFor(ctx), ctx, '0.41', 'Ajuste'), useSeasonPrices: false };
    const saved = must(await saveEditor117(port, ctx, binding, binding.pair.scope, 'cero', null));
    const sidecarBefore = await deps.store.getRecord('quoteDiscount118', 'q');

    // Simula escritura de Android viejo: cambia receta conservando el intent fijo legacy y sin tocar lateral.
    const oldPair = // same saved pair, one row qty changed without web metadata reconcile
      must(changePair117(
        must(readPaired117(saved.base, { workshop: 'w', proposal: 'q', session: 's' })),
        must(readPaired117(saved.base, { workshop: 'w', proposal: 'q', session: 's' })).scope,
        { kind: 'recipe', change: { kind: 'step', id: 'r', by: 1 } },
      ));
    const oldFields = must(pairedFields117(oldPair, oldPair.scope, {
      createdBy: 'synthetic-author', createdAt: '2026-11-27T05:59:59.000Z', entry: 'cero', useSeasonPrices: false,
    }));
    await deps.engine.update('quote', 'q', oldFields);

    const reopened = must(await reopenEditor117(port, catalog(), 'q', { seasonOptIn117: true }));
    expect(reopened.state.discountV2).toBeUndefined();
    expect(partOf(reopened.state, 'a').intent).toMatchObject({ kind: 'fixed', cents: 999, source: 'discount', reason: 'Ajuste' });
    expect(stateOf(reopened.state, catalog())).toMatchObject({ mode: 'legacy', finalCents: 999, canApply: false });
    expect(await deps.store.getRecord('quoteDiscount118', 'q')).toEqual(sidecarBefore);
  });

  it('enviada queda congelada: confirmar no muta draft117 ni lateral', async () => {
    const deps = dependencies();
    const port: Port117 = { deps, current: () => true };
    const ctx = catalog();
    const binding = { ...apply(stateFor(ctx), ctx, '0.41', 'Ajuste'), useSeasonPrices: false };
    const details = { job: '', channel: 'WhatsApp' as const, names: [] as const };
    const saved = must(await saveEditor117(port, ctx, binding, binding.pair.scope, 'cero', null, details));
    const sidecarBefore = await deps.store.getRecord('quoteDiscount118', 'q');
    const draftBefore = saved.base['draft117'];
    const sentAt = '2026-11-27T06:00:00.000Z';
    const validUntil = '2026-11-30';
    const choice = {
      version: 'v1', percent: 50, terms: 'Synthetic', how: 'En el mensaje' as const, folio: null,
      options: [
        { option: 'a', size: '', source: 'none' as const, key: null },
        { option: 'b', size: '', source: 'none' as const, key: null },
      ],
    };
    const sent = must(await writeReview117(port, ctx, 'q', saved.base, {
      kind: 'confirm', choice, sentAt, validUntil,
    }));
    expect(sent['status']).toBe('enviada');
    expect(sent['draft117']).toBe(draftBefore);
    expect(await deps.store.getRecord('quoteDiscount118', 'q')).toEqual(sidecarBefore);
    expect(validateRecord('quote', sent)).toBeNull();
  });

  it('reviewPrice guarda borrador completo con finalPriceCents null, nunca 0, y exige lateral al reabrir', async () => {
    const deps = dependencies();
    const port: Port117 = { deps, current: () => true };
    const ctx = catalog();
    const state = stateFor(ctx);
    const discounted = apply(state, ctx, '10.00', 'Ajuste grande');
    const lowered = must(update117(discounted, ctx, discounted.pair.scope, eventFor(discounted, 'minus', undefined, 'r')));
    const pending: Binding117 = { ...lowered, useSeasonPrices: false };
    const saved = must(await saveEditor117(port, ctx, pending, pending.pair.scope, 'cero', null));
    expect(saved.base['finalPriceCents']).toBeNull();
    expect(saved.base['finalPriceCents']).not.toBe(0);
    expect(saved.base['effectiveFactor']).toBeNull();
    expect(validateRecord('quote', saved.base)).toBeNull();
    expect(stateOf(saved.state, ctx)).toMatchObject({
      mode: 'v2', amount: '10.00', reason: 'Ajuste grande', reviewPrice: true, finalCents: null,
    });
    const sidecar = await deps.store.getRecord('quoteDiscount118', 'q');
    expect(sidecar).not.toBeNull();
    expect(readQuoteDiscount118(sidecar!.fields, 'q')?.entries).toMatchObject([{ option: 'a', mode: 'v2', amountCents: 1000 }]);

    const reopened = must(await reopenEditor117(port, ctx, 'q', { seasonOptIn117: true }));
    expect(stateOf(reopened.state, ctx)).toMatchObject({
      reviewPrice: true, finalCents: null, baseCents: 520, amount: '10.00', reason: 'Ajuste grande',
      canApply: true, canClear: true, canPreview: false,
    });
    // Sin opt-in/sidecar no se abre el pendiente ni se permite cambiarlo/enviarlo.
    expect(await reopenEditor117(port, ctx, 'q')).toBeNull();
    const fresh = dependencies();
    await fresh.engine.create('quote', 'q', { ...saved.base });
    expect(await reopenEditor117({ deps: fresh, current: () => true }, ctx, 'q', { seasonOptIn117: true })).toBeNull();
    // La enviada no se fabrica con un pendiente sin precio real.
    const choice = {
      version: 'v1', percent: 50, terms: 'Synthetic', how: 'En el mensaje' as const, folio: null,
      options: [
        { option: 'a', size: '', source: 'none' as const, key: null },
        { option: 'b', size: '', source: 'none' as const, key: null },
      ],
    };
    expect(await writeReview117(port, ctx, 'q', saved.base, {
      kind: 'confirm', choice, sentAt: '2026-11-27T06:00:00.000Z', validUntil: '2026-11-30',
    })).toBeNull();
  });

  it('quitar limpia lateral persistido y reabrir sigue restaurado', async () => {
    const deps = dependencies();
    const port: Port117 = { deps, current: () => true };
    const ctx = catalog();
    const webCtx = catalog();
    const base: Binding117 = { ...stateFor(webCtx), useSeasonPrices: false };
    const saved = must(await saveEditor117(port, webCtx, base, base.pair.scope, 'cero', null));
    const opened = must(await reopenEditor117(port, webCtx, 'q', { seasonOptIn117: true }));
    const applied = must(await (async () => {
      const ws = editor(opened.state, webCtx);
      const withDialog = { ...ws, dialog: 'discount' as const };
      const next = must(run(withDialog, { kind: 'applyDiscount', amount: '0.41', reason: 'Ajuste' }, webCtx));
      const nextBinding: Binding117 = { ...must(next.binding), useSeasonPrices: false };
      return saveEditor117(port, webCtx, nextBinding, nextBinding.pair.scope, 'cero', saved.base);
    })());
    expect((await deps.store.getRecord('quoteDiscount118', 'q'))?.fields['entries']).toContain('Ajuste');

    const cleared = must(await (async () => {
      const ws = editor({ ...applied.state, useSeasonPrices: false }, webCtx);
      const next = must(run(ws, { kind: 'clearDiscount' }, webCtx));
      const nextBinding: Binding117 = { ...must(next.binding), useSeasonPrices: false };
      return saveEditor117(port, webCtx, nextBinding, nextBinding.pair.scope, 'cero', applied.base);
    })());
    expect(cleared).not.toBeNull();
    const sidecar = await deps.store.getRecord('quoteDiscount118', 'q');
    expect(sidecar).not.toBeNull();
    expect(readQuoteDiscount118(sidecar!.fields, 'q')?.entries).toEqual([]);
    const reopened = must(await reopenEditor117(port, webCtx, 'q', { seasonOptIn117: true }));
    expect(reopened.state.discountV2).toBeUndefined();
    expect(stateOf(reopened.state, webCtx)).toMatchObject({ mode: 'none', finalCents: 1040 });
  });
});
