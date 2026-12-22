import { parseMoney } from '../../../shared/src/domain/money';
import type { Intent117 } from '../../../shared/src/domain/editor-price117';
import {
  changePair117,
  type PairAction117,
  type Part117,
} from '../../../shared/src/domain/quote-options117';
import type { Scope117 } from '../../../shared/src/domain/recipe-edit117';
import type { Event117 } from '../ui/editor117';
import {
  part117,
  sameCatalog117,
  type Binding117,
  type Catalog117,
  type Pick117,
} from './openEditor117';
import { resolveSeasonToday117, seasonCatalog117 } from './season117';
import {
  reconcileDiscountV2_117,
  selectLegacyMargin117,
  setDiscountBaseV2_117,
  setDiscountManualBaseV2_117,
  setDiscountReasonV2_117,
} from './discountV2_117';

function sameScope117(a: Scope117, b: Scope117): boolean {
  return (
    a.workshop === b.workshop &&
    a.session === b.session &&
    a.proposal === b.proposal &&
    a.option === b.option &&
    a.revision === b.revision
  );
}

function base117(
  state: Binding117,
  ctx: Catalog117,
  expected: Scope117,
): boolean {
  if (!state || !ctx || !expected) return false;
  if (!ctx.data) return false;
  if (!state.pair || !state.pair.scope || !Array.isArray(state.pair.parts)) {
    return false;
  }
  if (
    typeof state.catalogKey !== 'string' ||
    typeof ctx.key !== 'string' ||
    state.catalogKey !== ctx.key
  ) {
    return false;
  }
  if (!sameScope117(state.pair.scope, expected)) return false;
  if (!sameCatalog117(state, ctx, expected)) return false;
  return true;
}

function eventMatches117(event: Event117, expected: Scope117): boolean {
  return (
    !!event &&
    event.workshop === expected.workshop &&
    event.sessionKey === expected.session &&
    event.proposal === expected.proposal &&
    event.option === expected.option
  );
}

function active117(pair: { parts: readonly Part117[] }, id: string): Part117 | null {
  for (const part of pair.parts) {
    if (part.id === id) return part;
  }
  return null;
}

function prune117(
  typed: ReadonlyMap<string, string>,
  parts: readonly Part117[],
): ReadonlyMap<string, string> {
  const ids = new Set<string>();
  for (const part of parts) ids.add(part.id);

  const next = new Map<string, string>();
  for (const [key, value] of typed) {
    if (ids.has(key)) next.set(key, value);
  }
  return next;
}

function apply117(
  state: Binding117,
  ctx: Catalog117,
  expected: Scope117,
  action: PairAction117,
  typed: ReadonlyMap<string, string>,
): Binding117 | null {
  const pair = changePair117(state.pair, expected, action);
  if (!pair) return null;
  const next: Binding117 = { ...state, pair, catalogKey: ctx.key, typed };
  if (state.discountV2 === undefined) return next;
  return reconcileDiscountV2_117(next, ctx, pair.scope);
}

function v2Meta117(state: Binding117, option: string) {
  return state.discountV2?.v2?.[option] ?? null;
}

function pricingCtx117(state: Binding117, ctx: Catalog117): Catalog117 {
  if (typeof state.useSeasonPrices !== 'boolean') return ctx;
  return seasonCatalog117(ctx, state.useSeasonPrices, resolveSeasonToday117());
}

function isRegularRule117(ctx: Catalog117, id: string): boolean {
  const factors = ctx.data.factors;
  if (!Array.isArray(factors)) return false;
  return factors.some((factor) => {
    return factor.id === id && !factor.isPromo;
  });
}

function setReason117(intent: Intent117, reason: string | null | undefined = null): Intent117 {
  if (intent.kind === 'auto') {
    return { kind: 'auto', reason };
  }
  if (intent.kind === 'rule') {
    return { kind: 'rule', id: intent.id, reason };
  }
  return {
    kind: 'fixed',
    cents: intent.cents,
    source: intent.source,
    reason,
  };
}

function pickOk117(pick: unknown): pick is Pick117 {
  if (!pick || typeof pick !== 'object') return false;
  const value = pick as {
    readonly kind?: unknown;
    readonly id?: unknown;
    readonly sizeId?: unknown;
  };
  if (value.kind === 'start') return true;
  if (value.kind !== 'bouquet') return false;
  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    (value.sizeId === null || typeof value.sizeId === 'string')
  );
}

export function update117(
  state: Binding117,
  ctx: Catalog117,
  expected: Scope117,
  event: Event117,
): Binding117 | null {
  try {
    if (!base117(state, ctx, expected)) return null;
    if (!eventMatches117(event, expected)) return null;
    const v2OptIn = state.discountV2 !== undefined
      || Object.prototype.hasOwnProperty.call(state, 'useSeasonPrices');

    const clean = prune117(state.typed, state.pair.parts);
    const current = active117(state.pair, expected.option);
    const pricingCtx = pricingCtx117(state, ctx);
    const v2 = v2Meta117(state, expected.option);
    const legacy = current !== null && current.intent.kind === 'fixed'
      && (current.intent.source === 'discount' || current.intent.source === 'promo') && v2 === null;

    switch (event.kind) {
      case 'qty': {
        if (!current) return null;
        if (typeof event.id !== 'string' || event.id.length === 0) return null;
        if (typeof event.value !== 'string') return null;
        return apply117(
          state,
          ctx,
          expected,
          {
            kind: 'recipe',
            change: { kind: 'set', id: event.id, qty: event.value },
          },
          clean,
        );
      }

      case 'plus': {
        if (!current) return null;
        if (typeof event.id !== 'string' || event.id.length === 0) return null;
        return apply117(
          state,
          ctx,
          expected,
          {
            kind: 'recipe',
            change: { kind: 'step', id: event.id, by: 1 },
          },
          clean,
        );
      }

      case 'minus': {
        if (!current) return null;
        if (typeof event.id !== 'string' || event.id.length === 0) return null;
        return apply117(
          state,
          ctx,
          expected,
          {
            kind: 'recipe',
            change: { kind: 'step', id: event.id, by: -1 },
          },
          clean,
        );
      }

      case 'option': {
        if (!current) return null;
        if (typeof event.id !== 'string' || event.id.length === 0) return null;
        return apply117(
          state,
          ctx,
          expected,
          { kind: 'choose', id: event.id },
          clean,
        );
      }

      case 'removeOpt': {
        if (!current) return null;
        return apply117(state, ctx, expected, { kind: 'remove' }, clean);
      }

      case 'description': {
        if (!current) return null;
        if (typeof event.value !== 'string') return null;
        return apply117(
          state,
          ctx,
          expected,
          { kind: 'description', text: event.value },
          clean,
        );
      }

      case 'reason': {
        if (!current) return null;
        if (typeof event.value !== 'string') return null;
        if (v2OptIn && v2 !== null) {
          const next = setDiscountReasonV2_117(state, ctx, expected, event.value);
          return next === null ? null : { ...next, typed: clean };
        }
        const reason = event.value.length === 0 ? null : event.value;
        return apply117(
          state,
          ctx,
          expected,
          { kind: 'intent', intent: setReason117(current.intent, reason) },
          clean,
        );
      }

      case 'price': {
        if (!current) return null;
        if (typeof event.value !== 'string') return null;
        if (v2OptIn && v2 !== null) {
          const cents = parseMoney(event.value);
          if (cents === null || !Number.isFinite(cents) || cents <= 0) return null;
          const next = setDiscountManualBaseV2_117(state, ctx, expected, cents);
          if (next === null) return null;
          const typed = new Map(clean);
          typed.delete(expected.option);
          return { ...next, typed };
        }
        if (v2OptIn && legacy) return null;

        const cents = parseMoney(event.value);
        let intent: Intent117;
        if (cents !== null && Number.isFinite(cents) && cents > 0) {
          const reason = current.intent.reason;
          intent =
            reason === undefined
              ? { kind: 'fixed', cents, source: 'typed' }
              : { kind: 'fixed', cents, source: 'typed', reason };
        } else {
          intent = current.intent;
        }

        const typed = new Map<string, string>(clean);
        typed.set(expected.option, event.value);

        return apply117(
          state,
          ctx,
          expected,
          { kind: 'intent', intent },
          typed,
        );
      }

      case 'auto': {
        if (!current) return null;
        const typed = new Map<string, string>(clean);
        typed.delete(expected.option);
        if (v2OptIn && v2 !== null) {
          const next = setDiscountBaseV2_117(state, ctx, expected, { kind: 'auto' });
          return next === null ? null : { ...next, typed };
        }
        if (v2OptIn && legacy) {
          const next = selectLegacyMargin117(state, ctx, expected, { kind: 'auto' });
          return next === null ? null : { ...next, typed };
        }
        return apply117(
          state,
          ctx,
          expected,
          { kind: 'intent', intent: setReason117({ kind: 'auto' }, current.intent.reason) },
          typed,
        );
      }

      case 'rule': {
        if (!current) return null;
        if (typeof event.id !== 'string' || event.id.length === 0) return null;
        if (!isRegularRule117(ctx, event.id)) return null;

        const typed = new Map<string, string>(clean);
        typed.delete(expected.option);
        if (v2OptIn && v2 !== null) {
          const next = setDiscountBaseV2_117(state, ctx, expected, { kind: 'rule', id: event.id });
          return next === null ? null : { ...next, typed };
        }
        if (v2OptIn && legacy) {
          const next = selectLegacyMargin117(state, ctx, expected, { kind: 'rule', id: event.id });
          return next === null ? null : { ...next, typed };
        }
        return apply117(
          state,
          ctx,
          expected,
          { kind: 'intent', intent: setReason117({ kind: 'rule', id: event.id }, current.intent.reason) },
          typed,
        );
      }

      case 'size': {
        if (!current) return null;
        if (typeof current.model !== 'string' || current.model.length === 0) {
          return null;
        }
        const sizeId = event.id;
        if (sizeId !== null && typeof sizeId !== 'string') return null;
        if (sizeId === current.size) return null;

        const pick: Pick117 = {
          kind: 'bouquet',
          id: current.model,
          sizeId,
        };
        const resized = part117(pricingCtx, expected, pick);
        if (!resized) return null;

        return apply117(
          state,
          ctx,
          expected,
          {
            kind: 'resize',
            size: sizeId,
            recipe: resized.recipe,
            status: resized.status,
          },
          clean,
        );
      }

      default:
        return null;
    }
  } catch {
    return null;
  }
}

export function compare117(
  state: Binding117,
  ctx: Catalog117,
  expected: Scope117,
  id: string,
  pick: Pick117,
): Binding117 | null {
  try {
    if (!base117(state, ctx, expected)) return null;
    if (typeof id !== 'string' || id.length === 0) return null;
    if (!pickOk117(pick)) return null;
    if (state.pair.parts.some((part) => part.id === id)) return null;

    const built = part117(pricingCtx117(state, ctx), { ...expected, option: id }, pick);
    if (!built) return null;

    const part: Part117 = built.id === id ? built : { ...built, id };
    const clean = prune117(state.typed, state.pair.parts);

    return apply117(
      state,
      ctx,
      expected,
      { kind: 'add', part },
      clean,
    );
  } catch {
    return null;
  }
}

export function undo117(
  state: Binding117,
  ctx: Catalog117,
  expected: Scope117,
): Binding117 | null {
  try {
    if (!base117(state, ctx, expected)) return null;

    const pairUndo = changePair117(state.pair, expected, { kind: 'undo' });
    if (pairUndo) {
      const next: Binding117 = {
        ...state,
        pair: pairUndo,
        catalogKey: ctx.key,
        typed: prune117(state.typed, pairUndo.parts),
      };
      return reconcileDiscountV2_117(next, ctx, pairUndo.scope);
    }

    const recipeUndo = changePair117(state.pair, expected, {
      kind: 'recipe',
      change: { kind: 'undo' },
    });
    if (recipeUndo) {
      const next: Binding117 = {
        ...state,
        pair: recipeUndo,
        catalogKey: ctx.key,
        typed: prune117(state.typed, recipeUndo.parts),
      };
      return reconcileDiscountV2_117(next, ctx, recipeUndo.scope);
    }

    return null;
  } catch {
    return null;
  }
}
