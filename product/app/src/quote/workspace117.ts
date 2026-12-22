import type { Catalog117, Binding117 } from './openEditor117';
import type { Choice117 } from './pickSupply117';
import type { BouquetChoice117 } from './secondBouquet117';
import type { HomeAction117 } from '../ui/quoteHome117';
import type { BudgetAction117 } from '../ui/budgetPanel117';
import type { Event117 } from '../ui/editor117';
import type { WorkshopTarget117 } from '../ui/workshopNav117';
import { chooseHome117, chooseBudget117 } from './chooseEditor117';
import { catalog117 } from '../../../shared/src/domain/bouquet-filter117';
import { update117, undo117 } from './updateEditor117';
import { insertSupply117 } from './pickSupply117';
import { addSecond117 } from './secondBouquet117';
import { changePair117 } from '../../../shared/src/domain/quote-options117';
import {applyDiscount117, prepareCustomer117, type Promo117} from './discount117';
import {
  activeReviewPrice117,
  applyDiscountV2_117,
  clearDiscountV2_117,
  reconcileDiscountV2_117,
} from './discountV2_117';
import {
  carryDraftEdit117,
  draftEditNotice117,
  rememberDiscountApplication117,
  rememberSupplyAddition117,
  undoDraftEdit117,
} from './draftEditUndo117';
import {
  resolveSeasonToday117,
  seasonCatalog117,
  toggleSeasonPrices117,
  type StepOptions117,
} from './season117';
export type Offers117={workshop:string;sessionKey:string;catalogKey:string;items:readonly Promo117[];today:()=>string};

const previousSize117 = new WeakMap<Binding117, Binding117['pair']['parts'][number]>();
const removedOption117 = new WeakMap<Binding117, string>();
const previousWithdrawn117 = new WeakMap<Binding117, string | null | undefined>();
const switchedFrom117 = new WeakMap<Binding117, Binding117>();
const previousPhoto117 = new WeakMap<Binding117, string>();
const discountUndo117 = new WeakMap<Binding117, Binding117>();

function isSizeKind117(kind: string): boolean {
  return kind === 'size';
}

function activePart117(pair: Binding117['pair']): Binding117['pair']['parts'][number] | null {
  return pair.parts.find((item) => item.id === pair.scope.option) ?? null;
}

function revisionBumped117(before: Binding117['pair'], after: Binding117['pair']): boolean {
  return after.scope.revision === before.scope.revision + 1 && Number.isSafeInteger(after.scope.revision + 1);
}
export type Workspace117 = {
  ctx: Catalog117;
  page: 'home' | 'catalog' | 'budget' | 'editor';
  binding: Binding117 | null;
  entry: 'cero' | 'modelo' | 'presupuesto' | null;
  dialog: 'supply' | 'second' | 'discount' | 'missing' | null;
  undo: 'line' | 'option' | 'size' | 'photo' | 'discount' | 'discountApplied' | 'supplyAdded' | null;
  job?: string;
  channel?: string;
  names?: ReadonlyMap<string, string>;
  withdrawn?: string | null;
  clientId?: string | null;
  /** Explicit web opt-in; Android/legacy never sets it. */
  seasonOptIn117?: true;
};

export type Input117 =
  | { kind: 'home'; action: HomeAction117 }
  | { kind: 'budget'; action: BudgetAction117 }
  | { kind: 'editor'; event: Event117 }
  | { kind: 'setPhoto'; key: string | null; option: string; revision: number }
  | { kind: 'applyDiscount'; amount: string; reason: string }
  | { kind: 'clearDiscount' }
  | { kind: 'season'; on: boolean }
  | { kind: 'pick'; choice: Choice117; qty?: string }
  | { kind: 'second'; choice: BouquetChoice117 }
  | { kind: 'close' | 'create' | 'undo' | 'expire' }
  | { kind: 'navigation'; target: WorkshopTarget117 };

export type Handoff117 = {
  input: Input117;
  state: Workspace117;
  savedName117?: (name: string) => void;
  /** #597 · Aviso que la navegación muestra al llegar, como «Borrador guardado en Mis cotizaciones». */
  notice117?: string;
};
type ScopeOf117 = Binding117['pair']['scope'];
type Result117 = { state: Workspace117; handoff: Handoff117 | null };

const EVENTS: ReadonlySet<Event117['kind']> = new Set([
  'back', 'save', 'menu', 'option', 'job', 'size', 'name', 'rule', 'price', 'auto',
  'reason', 'discount', 'promo', 'minus', 'plus', 'qty', 'addLine', 'newModel', 'photo',
  'noPhoto', 'client', 'history', 'channel', 'description', 'compare', 'removeOpt', 'book', 'preview',
]);
const TARGETS: ReadonlySet<WorkshopTarget117> = new Set([
  'home', 'agenda', 'clients', 'more', 'alerts', 'account',
]);

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}
function nonEmpty(v: unknown): v is string {
  return typeof v === 'string' && v.length > 0;
}
function cents117(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && Number.isInteger(v) && v >= 0;
}
function pass117(s: Workspace117, p: Partial<Workspace117> = {}): Result117 {
  const state: Workspace117 = { ...s, ...p };
  if (s.undo !== 'option' || !s.binding || state.undo === 'option') {
    return { state, handoff: null };
  }
  const option = removedOption117.get(s.binding);
  if (option === undefined || state.names === undefined) {
    return { state, handoff: null };
  }
  if ((state.binding?.pair.parts ?? []).some((part) => part.id === option)) {
    return { state, handoff: null };
  }
  const names = new Map(state.names);
  names.delete(option);
  return { state: { ...state, names }, handoff: null };
}
function send117(input: Input117, s: Workspace117): Result117 | null {
  const state: Workspace117 = { ...s };
  if (s.names === undefined) return { state, handoff: { input, state } };
  const ids = new Set((s.binding?.pair.parts ?? []).map((part) => part.id));
  const save117 = (s.undo === null || s.undo === 'discountApplied' || s.undo === 'supplyAdded') && (
    (input.kind === 'editor' && (input.event.kind === 'save' || input.event.kind === 'preview' || input.event.kind === 'book' || input.event.kind === 'back'))
    || (input.kind === 'navigation' && s.page === 'editor')
  );
  if (save117) {
    for (const option of s.names.keys()) {
      if (!ids.has(option)) return null;
    }
  }
  const names = new Map<string, string>();
  for (const [option, name] of s.names) if (ids.has(option)) names.set(option, name);
  const handoffState: Workspace117 = { ...state, names };
  return save117 ? { state: handoffState, handoff: { input, state: handoffState } } : { state, handoff: { input, state: handoffState } };
}
function live117(b: Binding117, ctx: Catalog117): boolean {
  const s = b.pair.scope;
  return b.catalogKey === ctx.key
    && s.workshop === ctx.data.workshop
    && s.session === ctx.data.sessionKey
    && nonEmpty(s.proposal)
    && nonEmpty(s.option)
    && Number.isInteger(s.revision) && s.revision >= 0;
}
function owned117(b: Binding117, ctx: Catalog117, proposal: string, option?: string, revision?: number): boolean {
  const s = b.pair.scope;
  if (!live117(b, ctx) || s.proposal !== proposal) return false;
  if (option !== undefined && s.option !== option) return false;
  if (revision !== undefined && s.revision !== revision) return false;
  return true;
}
function newScope117(ctx: Catalog117, nextId: () => string): ScopeOf117 | null {
  const proposal = nextId();
  const option = nextId();
  if (!nonEmpty(proposal) || !nonEmpty(option)) return null;
  return { workshop: ctx.data.workshop, session: ctx.data.sessionKey, proposal, option, revision: 0 };
}
function activeLines117(b: Binding117): number {
  let n = 0;
  for (const part of b.pair.parts) {
    if (part.id === b.pair.scope.option) n += part.recipe.rows.length;
  }
  return n;
}
function isEdit117(k: Event117['kind']): boolean {
  switch (k) {
    case 'qty': case 'plus': case 'minus': case 'option': case 'removeOpt':
    case 'description': case 'reason': case 'price': case 'auto': case 'rule': case 'size':
      return true;
    default:
      return false;
  }
}
function homeOk117(a: HomeAction117): boolean {
  switch (a.kind) {
    case 'sync': case 'agenda': case 'quotes': case 'waiting': case 'supply': case 'pending':
    case 'start': case 'catalog': case 'catalogBack': case 'budget':
      return true;
    case 'order': case 'quote': case 'favorite': case 'options':
      return nonEmpty(a.id);
    case 'bouquet':
      return nonEmpty(a.id) && (a.sizeId === null || nonEmpty(a.sizeId));
    default:
      return false;
  }
}

export function begin117(ctx: Catalog117, options?: StepOptions117): Workspace117 {
  return {
    ctx, page: 'home', binding: null, entry: null, dialog: null, undo: null,
    ...(options?.seasonOptIn117 === true ? { seasonOptIn117: true as const } : {}),
  };
}

export function step117(
  current: Workspace117,
  shown: Workspace117,
  ctx: Catalog117,
  input: Input117,
  nextId: () => string,
  offers?: Offers117,
  options?: StepOptions117,
): Result117 | null {
  try {
    if (!current || !shown || !ctx || current !== shown || ctx !== current.ctx) return null;
    if (!nonEmpty(ctx.key) || !ctx.data || !nonEmpty(ctx.data.workshop) || !nonEmpty(ctx.data.sessionKey)) return null;
    if (!isObj(input)) return null;
    if (current.page === 'editor') {
      if (!current.binding || !live117(current.binding, ctx)) return null;
    } else if (current.binding !== null) return null;
    if (current.dialog !== null && current.page !== 'editor') return null;
    const optIn = options?.seasonOptIn117 === true || current.seasonOptIn117 === true
      || typeof current.binding?.useSeasonPrices === 'boolean';
    const today = resolveSeasonToday117(options);
    const optInFlag = optIn ? { seasonOptIn117: true as const } : {};
    const hasDraftEditUndo = current.undo === 'discountApplied' || current.undo === 'supplyAdded';

    switch (input.kind) {
      case 'home': {
        const a = input.action;
        if (!isObj(a) || !homeOk117(a)) return null;
        if (a.kind === 'catalog') {
          if (current.page !== 'home') return null;
          return pass117(current, { page: 'catalog', binding: null, entry: null, dialog: null, undo: null });
        }
        if (a.kind === 'catalogBack') {
          if (current.page !== 'catalog') return null;
          return pass117(current, { page: 'home', binding: null, entry: null, dialog: null, undo: null });
        }
        if (current.page !== 'home' && current.page !== 'catalog') return null;
        switch (a.kind) {
          case 'budget':
            if (current.page !== 'home') return null;
            return pass117(current, { page: 'budget', binding: null, entry: 'presupuesto', dialog: null, undo: null });
          case 'start':
          case 'bouquet': {
            if (a.kind === 'bouquet' && !(nonEmpty(a.id) && (a.sizeId === null || nonEmpty(a.sizeId)))) return null;
            const pricingCtx = optIn ? seasonCatalog117(ctx, false, today) : ctx;
            if (
                a.kind === 'bouquet' &&
                catalog117(
                    pricingCtx.data.bouquets,
                    pricingCtx.data.supplies,
                    pricingCtx.data.factors,
                    pricingCtx.data.season,
                    { kind: 'all' },
                    ''
                ).cards.some(
                    (c) =>
                        c.id === a.id &&
                        c.sizeId === a.sizeId &&
                        (c.review || c.minimumCents === null)
                ) &&
                !('priceCents' in a) &&
                !('amountCents' in a) &&
                !('workshop' in a)
            ) {
                return send117({ kind: 'home', action: { kind: 'supply' } }, current);
            }
            const scope = newScope117(ctx, nextId);
            if (!scope) return null;
            const b = chooseHome117(ctx, shown.ctx, scope, a, optIn ? { on: false, today } : undefined);
            if (!b || !owned117(b, ctx, scope.proposal, scope.option, scope.revision)) return null;
            return pass117(current, {
              page: 'editor', binding: b, entry: a.kind === 'start' ? 'cero' : 'modelo', dialog: null, undo: null,
              ...optInFlag,
            });
          }
          default:
            return send117(input, current);
        }
      }
      case 'budget': {
        if (current.page !== 'budget') return null;
        const a = input.action;
        if (!isObj(a)) return null;
        switch (a.kind) {
          case 'back':
            return pass117(current, { page: 'home', binding: null, entry: null, dialog: null, undo: null });
          case 'supply':
            return send117(input, current);
          case 'start':
          case 'bouquet': {
            if (a.kind === 'start') {
              if (a.workshop !== ctx.data.workshop || !(a.amountCents === null || cents117(a.amountCents))) return null;
            } else {
              if (a.workshop !== ctx.data.workshop || !cents117(a.amountCents) || !cents117(a.priceCents)) return null;
              if (!nonEmpty(a.id) || !(a.sizeId === null || nonEmpty(a.sizeId))) return null;
            }
            const scope = newScope117(ctx, nextId);
            if (!scope) return null;
            const b = chooseBudget117(ctx, shown.ctx, scope, a, optIn ? { on: false, today } : undefined);
            if (!b || !owned117(b, ctx, scope.proposal, scope.option, scope.revision)) return null;
            return pass117(current, {
              page: 'editor', binding: b, entry: 'presupuesto', dialog: null, undo: null,
              ...optInFlag,
            });
          }
          default:
            return null;
        }
      }
      case 'editor': {
        if (current.page !== 'editor' || !current.binding || current.dialog !== null) return null;
        const b = current.binding;
        const scope = b.pair.scope;
        const ev = input.event;
        if (!isObj(ev)) return null;
        if (ev.sessionKey !== scope.session || ev.workshop !== scope.workshop
          || ev.proposal !== scope.proposal || ev.option !== scope.option) return null;
        const ek = ev.kind;
        if (typeof ek !== 'string' || !EVENTS.has(ek as Event117['kind'])) return null;
        if (ev.id !== undefined && ev.id !== null && typeof ev.id !== 'string') return null;
        if (ev.value !== undefined && typeof ev.value !== 'string') return null;
        const kind = ek as Event117['kind'];
        if (kind === 'discount') return pass117(current, { dialog: 'discount' });
        if (kind === 'promo') {
          if (offers === undefined || offers.workshop !== ctx.data.workshop
            || offers.sessionKey !== ctx.data.sessionKey || offers.catalogKey !== ctx.key
            || typeof ev.id !== 'string') return null;
          const nb = applyDiscount117(b, ctx, scope, {
            kind: 'promo', id: ev.id, day: offers.today(), promos: offers.items,
          });
          return nb === null ? null : pass117(current, { binding: nb, undo: null });
        }
        if (kind === 'addLine') return pass117(current, { dialog: 'supply' });
        if (kind === 'compare') {
          if (b.pair.parts.length !== 1) return null;
          return pass117(current, { dialog: 'second' });
        }
        if (kind === 'job') {
          if (typeof ev.value !== 'string' || ev.value.length > 60) return null;
          return pass117(current, { job: ev.value });
        }
        if (kind === 'channel') {
          if (ev.id !== 'WhatsApp' && ev.id !== 'Instagram' && ev.id !== 'Mostrador' && ev.id !== 'Teléfono') return null;
          return pass117(current, { channel: ev.id });
        }
        if (kind === 'name') {
          if (typeof ev.value !== 'string') return null;
          const part = b.pair.parts.find((p) => p.id === scope.option);
          if (!part || part.model !== null) return null;
          const names = new Map<string, string>(current.names);
          if (ev.value === '') names.delete(scope.option);
          else names.set(scope.option, ev.value);
          return pass117(current, { names });
        }
        if (kind === 'preview' || kind === 'book') {
          if (activeReviewPrice117(b, ctx, scope)) return pass117(current, { dialog: 'discount' });
        }
        if (kind === 'preview' && prepareCustomer117(b, ctx, scope, 'check') === null) {
          const target = b.pair.parts.find((part) => {
            const intent = part.intent;
            return intent?.kind === 'fixed'
              && (intent.source === 'discount' || intent.source === 'promo')
              && !intent.reason?.trim();
          });
          if (target !== undefined) {
            let nb = b;
            if (activePart117(b.pair)?.id !== target.id) {
              const changed = update117(b, ctx, scope, { ...ev, kind: 'option', id: target.id });
              if (!changed) return null;
              nb = changed;
              if ((current.undo === 'line' || current.undo === 'size' || current.undo === 'photo') && !switchedFrom117.has(nb)) switchedFrom117.set(nb, b);
            }
            return pass117(current, { binding: nb, dialog: 'missing' });
          }
        }
        if (!isEdit117(kind)) return send117(input, current);
        const prevPart = isSizeKind117(kind) ? activePart117(b.pair) : null;
        const nb = update117(b, ctx, b.pair.scope, ev);
        if (!nb || !owned117(nb, ctx, scope.proposal)) return null;
        let undo: Workspace117['undo'] = null;
        if (isSizeKind117(kind)) {
          if (!prevPart || !revisionBumped117(b.pair, nb.pair)) return null;
          previousSize117.set(nb, prevPart);
          undo = 'size';
        } else if (kind === 'removeOpt') undo = 'option';
        else if ((kind === 'minus' || kind === 'qty') && activeLines117(nb) < activeLines117(b)) undo = 'line';
        if (kind === 'removeOpt') {
          removedOption117.set(nb, scope.option);
          previousWithdrawn117.set(nb, current.withdrawn);
        }
        if (undo === null && hasDraftEditUndo) {
          undo = carryDraftEdit117(b, nb);
        }
        return pass117(current, { binding: nb, dialog: null, undo, withdrawn: kind === 'removeOpt' ? (current.withdrawn ?? scope.option) : current.withdrawn });
      }
      case 'season': {
        if (current.page !== 'editor' || current.dialog !== null || !current.binding) return null;
        if (!optIn || typeof input.on !== 'boolean') return null;
        const b = current.binding;
        const nb = toggleSeasonPrices117(b, ctx, b.pair.scope, input.on, { today });
        if (!nb) return null;
        const undo = hasDraftEditUndo ? carryDraftEdit117(b, nb) : null;
        return pass117(current, { binding: nb, dialog: null, undo, ...optInFlag });
      }
      case 'applyDiscount': {
        if (current.page !== 'editor' || current.dialog !== 'discount' || !current.binding) return null;
        if (typeof input.amount !== 'string' || typeof input.reason !== 'string') return null;
        const nb = optIn
          ? applyDiscountV2_117(current.binding, ctx, current.binding.pair.scope, {
              amount: input.amount, reason: input.reason,
            })
          : applyDiscount117(current.binding, ctx, current.binding.pair.scope, {
              kind: 'discount', amount: input.amount, reason: input.reason,
            });
        if (nb === null) return null;
        if (optIn) rememberDiscountApplication117(current.binding, nb, ctx);
        return pass117(current, { binding: nb, dialog: null, undo: draftEditNotice117(nb)?.kind ?? null });
      }
      case 'clearDiscount': {
        if (!optIn) return null;
        if (current.page !== 'editor' || !current.binding) return null;
        if (current.dialog !== null && current.dialog !== 'discount') return null;
        const b = current.binding;
        const nb = clearDiscountV2_117(b, ctx, b.pair.scope);
        if (nb === null) return null;
        discountUndo117.set(nb, b);
        return pass117(current, { binding: nb, dialog: null, undo: 'discount' });
      }
      case 'close':
        if (current.dialog === null) return null;
        return pass117(current, { dialog: null });
      case 'create':
        if (current.dialog !== 'supply') return null;
        return send117(input, { ...current, dialog: null });
      case 'pick': {
        if (current.dialog !== 'supply' || current.page !== 'editor' || !current.binding) return null;
        const b = current.binding;
        const scope = b.pair.scope;
        if (!owned117(b, ctx, scope.proposal)) return null;
        const id = nextId();
        if (!nonEmpty(id)) return null;
        const inserted = insertSupply117(b, ctx, input.choice, id, optIn ? input.qty : undefined);
        const nb = inserted && optIn ? reconcileDiscountV2_117(inserted, ctx) : inserted;
        if (!nb || !owned117(nb, ctx, scope.proposal)) return null;
        const undo = optIn && rememberSupplyAddition117(b, nb) ? 'supplyAdded' : null;
        return pass117(current, { binding: nb, dialog: null, undo });
      }
      case 'second': {
        if (current.dialog !== 'second' || current.page !== 'editor' || !current.binding) return null;
        const b = current.binding;
        const scope = b.pair.scope;
        if (b.pair.parts.length !== 1 || !owned117(b, ctx, scope.proposal)) return null;
        const id = nextId();
        if (!nonEmpty(id)) return null;
        const nb = addSecond117(b, ctx, input.choice, id);
        if (!nb || !owned117(nb, ctx, scope.proposal)) return null;
        return pass117(current, { binding: nb, dialog: null, undo: null });
      }
      case 'setPhoto': {
        if (current.page !== 'editor' || current.dialog !== null || (current.undo !== null && !hasDraftEditUndo) || !current.binding) return null;
        const b = current.binding;
        const scope = b.pair.scope;
        if (input.option !== scope.option || input.revision !== scope.revision) return null;
        if (input.key !== null && (typeof input.key !== 'string' || !/^[0-9a-f]{32}$/.test(input.key))) return null;
        const active = activePart117(b.pair);
        if (!active) return null;
        const previous = active.photoKey ?? null;
        if (input.key === previous) return null;
        const pair = changePair117(b.pair, b.pair.scope, { kind: 'photo', key: input.key });
        if (!pair) return null;
        const nb: Binding117 = { ...b, pair };
        if (!owned117(nb, ctx, scope.proposal)) return null;
        let changed = false;
        if (previous !== null && (input.key === null || input.key !== previous)) {
          previousPhoto117.set(nb, previous);
          changed = true;
        }
        const draftUndo = hasDraftEditUndo && !changed ? carryDraftEdit117(b, nb) : null;
        return pass117(current, { binding: nb, dialog: null, undo: changed ? 'photo' : draftUndo });
      }
      case 'undo': {
        if (current.page !== 'editor' || current.dialog !== null || !current.binding || current.undo === null) return null;
        if (hasDraftEditUndo) {
          const nb = undoDraftEdit117(current.binding, ctx);
          if (!nb || !owned117(nb, ctx, current.binding.pair.scope.proposal)) return null;
          return pass117(current, { binding: nb, dialog: null, undo: null });
        }
        const b = switchedFrom117.get(current.binding) ?? current.binding;
        if (current.undo === 'discount') {
          const prev = discountUndo117.get(current.binding);
          if (!prev) return null;
          const prevActive = activePart117(prev.pair);
          const curActive = activePart117(b.pair);
          if (!prevActive || !curActive || prevActive.id !== curActive.id) return null;
          const restoredPair = changePair117(b.pair, b.pair.scope, { kind: 'intent', intent: prevActive.intent });
          if (!restoredPair) return null;
          let nb: Binding117 = { ...b, pair: restoredPair, typed: prev.typed };
          if (prev.discountV2 === undefined) {
            const { discountV2: _discount, ...rest } = nb;
            nb = rest;
          } else {
            nb = { ...nb, discountV2: prev.discountV2 };
          }
          if (!owned117(nb, ctx, b.pair.scope.proposal)) return null;
          return pass117(current, { binding: nb, dialog: null, undo: null });
        }
        if (current.undo === 'size') {
          const prev = previousSize117.get(b);
          if (!prev) return null;
          const active = activePart117(b.pair);
          if (!active || active.id !== prev.id || active.model !== prev.model) return null;
          const pair = changePair117(b.pair, b.pair.scope, { kind: 'resize', size: prev.size, recipe: prev.recipe, status: prev.status });
          if (!pair) return null;
          const nb: Binding117 = { ...b, pair };
          if (!owned117(nb, ctx, b.pair.scope.proposal)) return null;
          return pass117(current, { binding: nb, dialog: null, undo: null });
        }
        if (current.undo === 'photo') {
          const prev = previousPhoto117.get(b);
          if (prev === undefined) return null;
          const pair = changePair117(b.pair, b.pair.scope, { kind: 'photo', key: prev });
          if (!pair) return null;
          const nb: Binding117 = { ...b, pair };
          if (!owned117(nb, ctx, b.pair.scope.proposal)) return null;
          return pass117(current, { binding: nb, dialog: null, undo: null });
        }
        const nb = undo117(b, ctx, b.pair.scope);
        if (!nb || !owned117(nb, ctx, b.pair.scope.proposal)) return null;
        return pass117(current, { binding: nb, dialog: null, undo: null, withdrawn: current.undo === 'option' ? previousWithdrawn117.get(b) : current.withdrawn });
      }
      case 'expire':
        if (current.page !== 'editor' || current.dialog !== null || current.undo === null) return null;
        return pass117(current, { undo: null });
      case 'navigation': {
        if (current.dialog !== null) return null;
        const target = input.target;
        if (typeof target !== 'string' || !TARGETS.has(target as WorkshopTarget117)) return null;
        return send117(input, current);
      }
      default:
        return null;
    }
  } catch {
    return null;
  }
}
