// Descuento v2 web opt-in (P-134). La proyección persistida en quote/draft117 es SIEMPRE
// el intent fijo legacy exacto; la metadata v2 (base, monto, motivo real) vive aparte en
// el Binding y en el lateral sincronizado quoteDiscount118. Android instalado ignora el
// lateral y abre la proyección fija sin conocer ningún campo nuevo.
import type { Intent117 } from '../../../shared/src/domain/editor-price117';
import { editorPrice117 } from '../../../shared/src/domain/editor-price117';
import { changePair117, type Pair117, type Part117 } from '../../../shared/src/domain/quote-options117';
import type { Scope117 } from '../../../shared/src/domain/recipe-edit117';
import { parseMoney } from '../../../shared/src/domain/money';
import { NOTE_MAX } from '../../../shared/src/domain/text-limits';
import { quoteDiscountPartFingerprint118 } from '../../../shared/src/domain/discount-sidecar118';
import type { Binding117, Catalog117 } from './openEditor117';

export type DiscountBase117 =
  | { kind: 'manual'; cents: number }
  | { kind: 'auto' }
  | { kind: 'rule'; id: string };

export type DiscountV2Meta117 = {
  option: string;
  discountCents: number;
  reason: string;
  base: DiscountBase117;
  fingerprint: string;
};

export type LegacyDiscountChoice117 = {
  option: string;
  target: DiscountBase117;
  fingerprint: string;
};

export type DiscountBook117 = {
  v2?: Readonly<Record<string, DiscountV2Meta117>>;
  legacy?: Readonly<Record<string, LegacyDiscountChoice117>>;
};

export type DiscountClearTarget117 =
  | { kind: 'normal' }
  | { kind: 'legacy'; leaveCents: number };

export type DiscountState117 = {
  discounted: boolean;
  mode: 'none' | 'v2' | 'legacy';
  amount: string;
  amountCents: number | null;
  reason: string;
  canApply: boolean;
  canClear: boolean;
  clearLabel: string;
  clearTarget: DiscountClearTarget117 | null;
  reviewPrice: boolean;
  /** Solo hay preview real si finalCents es positivo y la opción es preparable; en Revisar precio nunca. */
  canPreview: boolean;
  baseCents: number | null;
  finalCents: number | null;
};

type ReadyBinding117 = Binding117 & { discountV2?: DiscountBook117 };

function sameScope117(a: Scope117, b: Scope117): boolean {
  return a.workshop === b.workshop && a.session === b.session && a.proposal === b.proposal
    && a.option === b.option && a.revision === b.revision;
}

function wellFormed117(text: string): boolean {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      if (i + 1 >= text.length) return false;
      const next = text.charCodeAt(i + 1);
      if (next < 0xdc00 || next > 0xdfff) return false;
      i += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return false;
    }
  }
  return true;
}

function safeText117(value: unknown): value is string {
  return typeof value === 'string' && value.length <= NOTE_MAX && wellFormed117(value);
}

function normalizeReason117(value: unknown): string | null {
  if (value === undefined || value === null) return '';
  if (!safeText117(value)) return null;
  return value.trim().length === 0 ? '' : value;
}

function moneyText117(cents: number): string {
  const whole = Math.floor(cents / 100);
  const frac = cents % 100;
  return `${whole}.${frac < 10 ? '0' : ''}${frac}`;
}

/** Formato de etiqueta real usado por W5 (mxn117): $850 o $850.50. */
export function discountMoneyLabel117(cents: number): string {
  if (!Number.isSafeInteger(cents) || cents < 0) return '$0';
  const whole = Math.floor(cents / 100);
  const frac = cents % 100;
  if (frac === 0) return `$${whole}`;
  return `$${whole}.${frac < 10 ? '0' : ''}${frac}`;
}

export function legacyClearLabel117(cents: number): string {
  return `Quitar y dejar en ${discountMoneyLabel117(cents)}`;
}

function isRegularRule117(ctx: Catalog117, id: string): boolean {
  return Array.isArray(ctx.data.factors)
    && ctx.data.factors.some((factor) => factor.id === id && factor.isPromo !== true);
}

function hash117(text: string): string {
  let a = 0x811c9dc5;
  let b = 0x9e3779b9;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 0x01000193) >>> 0;
    b = Math.imul(b + code, 0x85ebca6b) >>> 0;
    b = (b ^ (b >>> 13)) >>> 0;
  }
  return `${a.toString(16).padStart(8, '0')}${b.toString(16).padStart(8, '0')}${text.length.toString(16)}`;
}

function partFingerprint117(pair: Pair117, part: Part117): string {
  const text = JSON.stringify({
    intent: part.intent,
    status: part.status,
    rows: part.recipe.rows,
    budget: pair.budget,
    factors: pair.factors,
  });
  return hash117(text);
}

export function discountFingerprint117(pair: Pair117, part: Part117): string {
  return quoteDiscountPartFingerprint118(pair, part);
}

function sameIntent117(a: Intent117, b: Intent117): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'auto') return (a.reason ?? null) === (b.kind === 'auto' ? b.reason ?? null : undefined);
  if (a.kind === 'rule') {
    return b.kind === 'rule' && a.id === b.id && (a.reason ?? null) === (b.reason ?? null);
  }
  return b.kind === 'fixed' && a.cents === b.cents && a.source === b.source
    && (a.reason ?? null) === (b.reason ?? null);
}

function baseIntent117(base: DiscountBase117, reason?: string | null): Intent117 | null {
  if (base.kind === 'manual') {
    if (!Number.isSafeInteger(base.cents) || base.cents <= 0) return null;
    return reason ? { kind: 'fixed', cents: base.cents, source: 'typed', reason } : { kind: 'fixed', cents: base.cents, source: 'typed' };
  }
  if (base.kind === 'auto') return reason ? { kind: 'auto', reason } : { kind: 'auto' };
  if (base.kind === 'rule') {
    if (typeof base.id !== 'string' || base.id.length === 0) return null;
    return reason ? { kind: 'rule', id: base.id, reason } : { kind: 'rule', id: base.id };
  }
  return null;
}

function baseFromIntent117(intent: Intent117): DiscountBase117 | null {
  if (intent.kind === 'auto') return { kind: 'auto' };
  if (intent.kind === 'rule') return { kind: 'rule', id: intent.id };
  if (intent.kind === 'fixed' && intent.source === 'typed' && Number.isSafeInteger(intent.cents) && intent.cents > 0) {
    return { kind: 'manual', cents: intent.cents };
  }
  return null;
}

function isLegacyDiscount117(intent: Intent117): boolean {
  return intent.kind === 'fixed' && (intent.source === 'discount' || intent.source === 'promo');
}

function validReady117(binding: Binding117, ctx: Catalog117, expected?: Scope117): boolean {
  if (!binding || !ctx || !ctx.data || !binding.pair) return false;
  if (!binding.pair.scope || !sameScope117(binding.pair.scope, expected ?? binding.pair.scope)) return false;
  if (binding.catalogKey !== ctx.key) return false;
  const scope = binding.pair.scope;
  if (scope.workshop !== ctx.data.workshop || scope.session !== ctx.data.sessionKey) return false;
  if (!binding.pair.parts.some((part) => part.id === scope.option)) return false;
  return true;
}

function activePart117(pair: Pair117): Part117 | null {
  return pair.parts.find((part) => part.id === pair.scope.option) ?? null;
}

function blankRecord117<T>(): Record<string, T> {
  return Object.create(null) as Record<string, T>;
}

function cloneRecord117<T>(source?: Readonly<Record<string, T>>): Record<string, T> {
  const out = blankRecord117<T>();
  if (source) for (const key of Object.keys(source)) out[key] = source[key] as T;
  return out;
}

function ownValue117<T>(map: Readonly<Record<string, T>> | undefined, key: string): T | null {
  if (!map || !Object.prototype.hasOwnProperty.call(map, key)) return null;
  const value = map[key];
  return value === undefined ? null : value;
}

function metaFor117(binding: Binding117, option: string): DiscountV2Meta117 | null {
  return ownValue117((binding as ReadyBinding117).discountV2?.v2, option);
}

export function discountBaseForEditor117(binding: Binding117, option: string): DiscountBase117 | null {
  return metaFor117(binding, option)?.base ?? null;
}

function bookMetaMap117(binding: Binding117): Readonly<Record<string, DiscountV2Meta117>> {
  return (binding as ReadyBinding117).discountV2?.v2 ?? blankRecord117<DiscountV2Meta117>();
}

function legacyChoiceMap117(binding: Binding117): Readonly<Record<string, LegacyDiscountChoice117>> {
  return (binding as ReadyBinding117).discountV2?.legacy ?? blankRecord117<LegacyDiscountChoice117>();
}

function legacyChoiceFor117(binding: Binding117, option: string): DiscountBase117 | null {
  const choice = ownValue117(legacyChoiceMap117(binding), option);
  if (!choice) return null;
  return choice.target;
}

function withBook117(
  binding: Binding117,
  v2: Readonly<Record<string, DiscountV2Meta117>>,
  legacy: Readonly<Record<string, LegacyDiscountChoice117>>,
): Binding117 {
  const cleanV2 = blankRecord117<DiscountV2Meta117>();
  for (const key of Object.keys(v2)) cleanV2[key] = v2[key] as DiscountV2Meta117;
  const cleanLegacy = blankRecord117<LegacyDiscountChoice117>();
  for (const key of Object.keys(legacy)) cleanLegacy[key] = legacy[key] as LegacyDiscountChoice117;
  const out: ReadyBinding117 = { ...binding };
  if (Object.keys(cleanV2).length === 0 && Object.keys(cleanLegacy).length === 0) {
    delete out.discountV2;
  } else {
    out.discountV2 = {
      ...(Object.keys(cleanV2).length > 0 ? { v2: cleanV2 } : {}),
      ...(Object.keys(cleanLegacy).length > 0 ? { legacy: cleanLegacy } : {}),
    };
  }
  return out;
}

function baseCents117(
  binding: Binding117,
  ctx: Catalog117,
  part: Part117,
  base: DiscountBase117,
): number | null {
  if (base.kind === 'manual') {
    return Number.isSafeInteger(base.cents) && base.cents > 0 ? base.cents : null;
  }
  if (base.kind === 'rule' && !isRegularRule117(ctx, base.id)) return null;
  const intent = baseIntent117(base);
  if (!intent) return null;
  if (part.recipe.rows.length === 0 || part.status !== 'ready') return null;
  try {
    const priced = editorPrice117(
      part.recipe.rows.map((row) => row.line),
      binding.pair.factors,
      binding.pair.budget,
      intent,
      part.status,
    );
    if (!priced || !Number.isSafeInteger(priced.priceCents) || priced.priceCents <= 0) return null;
    return priced.priceCents;
  } catch {
    return null;
  }
}

function projectedIntent117(
  meta: DiscountV2Meta117,
  baseCents: number,
): { intent: Intent117; finalCents: number | null; reviewPrice: boolean } {
  const final = baseCents - meta.discountCents;
  if (final > 0) {
    const reason = meta.reason.trim().length > 0 ? meta.reason : undefined;
    return {
      intent: reason === undefined
        ? { kind: 'fixed', cents: final, source: 'discount' }
        : { kind: 'fixed', cents: final, source: 'discount', reason },
      finalCents: final,
      reviewPrice: false,
    };
  }
  // Estado real «Revisar precio»: conserva monto/motivo en metadata, no emite negativo/0.
  // La proyección legacy usa la base manual para que un Android viejo nunca cobre 0/1 centavo.
  return {
    intent: { kind: 'fixed', cents: baseCents, source: 'typed' },
    finalCents: null,
    reviewPrice: true,
  };
}

function replaceActiveIntent117(
  binding: Binding117,
  intent: Intent117,
): Binding117 | null {
  const pair = changePair117(binding.pair, binding.pair.scope, { kind: 'intent', intent });
  if (!pair) return null;
  return { ...binding, pair };
}

/**
 * Recalcula la proyección legacy de la opción activa con su metadata v2 vigente.
 * Conserva manual como base; si la base baja por receta/margen deja reviewPrice.
 */
export function reconcileDiscountV2_117(
  binding: Binding117,
  ctx: Catalog117,
  expected?: Scope117,
): Binding117 | null {
  try {
    if (!validReady117(binding, ctx, expected)) return null;
    const scope = binding.pair.scope;
    const part = activePart117(binding.pair);
    if (!part) return null;
    const meta = metaFor117(binding, part.id);
    const ids = new Set(binding.pair.parts.map((entry) => entry.id));
    const v2 = blankRecord117<DiscountV2Meta117>();
    for (const key of Object.keys(bookMetaMap117(binding))) {
      if (ids.has(key)) v2[key] = bookMetaMap117(binding)[key] as DiscountV2Meta117;
    }
    const legacy = blankRecord117<LegacyDiscountChoice117>();
    for (const key of Object.keys(legacyChoiceMap117(binding))) {
      if (ids.has(key)) legacy[key] = legacyChoiceMap117(binding)[key] as LegacyDiscountChoice117;
    }
    if (!meta && !ownValue117(legacy, part.id)) {
      // Sin metadata activa, pero puede haber metadata de la otra opción o entradas huérfanas que podar.
      return withBook117(binding, v2, legacy);
    }
    let nextPair = binding.pair;
    let nextPart = part;
    if (meta) {
      const base = baseCents117(binding, ctx, part, meta.base);
      if (base !== null) {
        const projected = projectedIntent117(meta, base);
        if (!sameIntent117(part.intent, projected.intent)) {
          const pair = changePair117(nextPair, nextPair.scope, { kind: 'intent', intent: projected.intent });
          if (!pair) return null;
          nextPair = pair;
          nextPart = activePart117(nextPair) ?? part;
        }
      }
      v2[part.id] = { ...meta, option: part.id, fingerprint: quoteDiscountPartFingerprint118(nextPair, nextPart) };
    }
    const legacyChoice = ownValue117(legacy, part.id);
    if (legacyChoice) {
      // Si el legacy sigue siendo fijo congelado, la elección de margen solo cambia su destino.
      if (isLegacyDiscount117(nextPart.intent)) {
        legacy[part.id] = { ...legacyChoice, option: part.id, fingerprint: quoteDiscountPartFingerprint118(nextPair, nextPart) };
      } else {
        delete legacy[part.id];
      }
    }
    return withBook117({ ...binding, pair: nextPair }, v2, legacy);
  } catch {
    return null;
  }
}

function eligibleBase117(
  binding: Binding117,
  ctx: Catalog117,
  part: Part117,
): { base: DiscountBase117; baseCents: number } | null {
  const existing = metaFor117(binding, part.id);
  if (existing) {
    const cents = baseCents117(binding, ctx, part, existing.base);
    return cents === null ? null : { base: existing.base, baseCents: cents };
  }
  if (isLegacyDiscount117(part.intent)) return null; // legacy congelado hasta quitar
  const base = baseFromIntent117(part.intent);
  if (!base) return null;
  const cents = baseCents117(binding, ctx, part, base);
  return cents === null ? null : { base, baseCents: cents };
}

export function canApplyDiscount117(
  binding: Binding117,
  ctx: Catalog117,
  expected: Scope117,
  amount: string,
  reason?: string,
): boolean {
  try {
    if (!validReady117(binding, ctx, expected)) return false;
    const part = activePart117(binding.pair);
    if (!part || !isRegularRule117ForUpdate(ctx, part)) return false;
    const normalizedReason = normalizeReason117(reason ?? '');
    if (normalizedReason === null) return false;
    const base = eligibleBase117(binding, ctx, part);
    if (!base) return false;
    if (typeof amount !== 'string') return false;
    const cents = parseMoney(amount);
    if (typeof cents !== 'number' || !Number.isSafeInteger(cents) || cents <= 0 || cents >= base.baseCents) return false;
    return true;
  } catch {
    return false;
  }
}

function isRegularRule117ForUpdate(_ctx: Catalog117, _part: Part117): boolean {
  // El estado de edición (role/permiso/inert) lo guarda W1; el dominio solo exige receta/estado listos para precio.
  return true;
}

/** Aplica o reemplaza el descuento v2 contra la base real (manual o margen elegido), sin apilar. */
export function applyDiscountV2_117(
  binding: Binding117,
  ctx: Catalog117,
  expected: Scope117,
  input: { amount: string; reason?: string | null },
): Binding117 | null {
  try {
    if (!validReady117(binding, ctx, expected) || !input || typeof input !== 'object') return null;
    const part = activePart117(binding.pair);
    if (!part) return null;
    const reason = normalizeReason117(input.reason ?? '');
    if (reason === null) return null;
    const base = eligibleBase117(binding, ctx, part);
    if (!base) return null;
    if (typeof input.amount !== 'string') return null;
    const cents = parseMoney(input.amount);
    if (typeof cents !== 'number' || !Number.isSafeInteger(cents) || cents <= 0 || cents >= base.baseCents) return null;
    const projected = projectedIntent117(
      {
        option: part.id,
        discountCents: cents,
        reason,
        base: base.base,
        fingerprint: '',
      },
      base.baseCents,
    );
    const nextPair = changePair117(binding.pair, binding.pair.scope, { kind: 'intent', intent: projected.intent });
    if (!nextPair) return null;
    const nextPart = activePart117(nextPair);
    if (!nextPart) return null;
    const v2 = cloneRecord117(bookMetaMap117(binding));
    const legacy = cloneRecord117(legacyChoiceMap117(binding));
    v2[part.id] = {
      option: part.id,
      discountCents: cents,
      reason,
      base: base.base,
      fingerprint: quoteDiscountPartFingerprint118(nextPair, nextPart),
    };
    delete legacy[part.id];
    const typed = new Map(binding.typed);
    typed.delete(part.id);
    return withBook117({ ...binding, pair: nextPair, typed }, v2, legacy);
  } catch {
    return null;
  }
}

/**
 * Legacy sin base: elige qué margen quedará al quitar sin cambiar el precio descontado actual.
 * No modifica el intent ni la revisión; solo el destino guardado en metadata lateral/en memoria.
 */
export function selectLegacyMargin117(
  binding: Binding117,
  ctx: Catalog117,
  expected: Scope117,
  target: DiscountBase117,
): Binding117 | null {
  try {
    if (!validReady117(binding, ctx, expected)) return null;
    const part = activePart117(binding.pair);
    if (!part || metaFor117(binding, part.id) !== null || !isLegacyDiscount117(part.intent)) return null;
    if (target.kind === 'manual') return null;
    if (target.kind === 'rule' && !isRegularRule117(ctx, target.id)) return null;
    const v2 = cloneRecord117(bookMetaMap117(binding));
    const legacy = cloneRecord117(legacyChoiceMap117(binding));
    legacy[part.id] = {
      option: part.id,
      target: target.kind === 'auto' ? { kind: 'auto' } : { kind: 'rule', id: target.id },
      fingerprint: quoteDiscountPartFingerprint118(binding.pair, part),
    };
    return withBook117(binding, v2, legacy);
  } catch {
    return null;
  }
}

function legacyTarget117(
  binding: Binding117,
  ctx: Catalog117,
  part: Part117,
): DiscountBase117 {
  const chosen = legacyChoiceFor117(binding, part.id);
  if (chosen?.kind === 'rule' && isRegularRule117(ctx, chosen.id)) return { kind: 'rule', id: chosen.id };
  if (chosen?.kind === 'auto') return { kind: 'auto' };
  return { kind: 'auto' };
}

function legacyLeaveCents117(
  binding: Binding117,
  ctx: Catalog117,
  part: Part117,
  target: DiscountBase117,
): number | null {
  return baseCents117(binding, ctx, part, target);
}

/** Quita el descuento activo (v2 normal o legacy congelado) restaurando la base/margen real. */
export function clearDiscountV2_117(
  binding: Binding117,
  ctx: Catalog117,
  expected: Scope117,
): Binding117 | null {
  try {
    if (!validReady117(binding, ctx, expected)) return null;
    const part = activePart117(binding.pair);
    if (!part) return null;
    const meta = metaFor117(binding, part.id);
    const v2 = cloneRecord117(bookMetaMap117(binding));
    const legacy = cloneRecord117(legacyChoiceMap117(binding));
    let restoreBase: DiscountBase117;
    if (meta) {
      restoreBase = meta.base;
      delete v2[part.id];
      delete legacy[part.id];
    } else if (isLegacyDiscount117(part.intent)) {
      restoreBase = legacyTarget117(binding, ctx, part);
      delete legacy[part.id];
    } else {
      return null;
    }
    const restoreIntent = restoreBase.kind === 'manual'
      ? { kind: 'fixed' as const, cents: restoreBase.cents, source: 'typed' as const }
      : restoreBase.kind === 'rule'
        ? { kind: 'rule' as const, id: restoreBase.id }
        : { kind: 'auto' as const };
    const nextPair = changePair117(binding.pair, binding.pair.scope, { kind: 'intent', intent: restoreIntent });
    if (!nextPair) return null;
    const typed = new Map(binding.typed);
    typed.delete(part.id);
    return withBook117({ ...binding, pair: nextPair, typed }, v2, legacy);
  } catch {
    return null;
  }
}

/** Recupera importe y motivo anteriores sin reemplazar la receta ni la base actual. */
export function undoAppliedDiscount117(
  binding: Binding117,
  ctx: Catalog117,
  previous: Binding117,
): Binding117 | null {
  if (!validReady117(binding, ctx, binding.pair.scope)) return null;
  const part = activePart117(binding.pair);
  const before = activePart117(previous.pair);
  if (!part || !before || before.id !== part.id) return null;
  const current = metaFor117(binding, part.id);
  if (!current) return null;
  const prior = metaFor117(previous, part.id);
  if (prior) {
    const v2 = cloneRecord117(bookMetaMap117(binding));
    v2[part.id] = { ...current, discountCents: prior.discountCents, reason: prior.reason };
    return reconcileDiscountV2_117(withBook117(binding, v2, cloneRecord117(legacyChoiceMap117(binding))), ctx);
  }
  const cleared = clearDiscountV2_117(binding, ctx, binding.pair.scope);
  if (!cleared || before.intent.reason === undefined || before.intent.reason === null) return cleared;
  const restoredPart = activePart117(cleared.pair);
  if (!restoredPart) return null;
  const pair = changePair117(cleared.pair, cleared.pair.scope, {
    kind: 'intent', intent: { ...restoredPart.intent, reason: before.intent.reason },
  });
  return pair ? { ...cleared, pair } : null;
}

/** Cambia/reafirma la base de un descuento v2 activo; reproyecta el mismo monto sobre la nueva base. */
export function setDiscountBaseV2_117(
  binding: Binding117,
  ctx: Catalog117,
  expected: Scope117,
  target: DiscountBase117,
): Binding117 | null {
  try {
    if (!validReady117(binding, ctx, expected)) return null;
    const part = activePart117(binding.pair);
    if (!part) return null;
    const meta = metaFor117(binding, part.id);
    if (!meta) return null;
    if (target.kind === 'manual') return null;
    if (target.kind === 'rule' && !isRegularRule117(ctx, target.id)) return null;
    const base = target.kind === 'auto' ? { kind: 'auto' as const } : { kind: 'rule' as const, id: target.id };
    const cents = baseCents117(binding, ctx, part, base);
    if (cents === null) return null;
    const nextMeta: DiscountV2Meta117 = { ...meta, base, option: part.id };
    const v2 = cloneRecord117(bookMetaMap117(binding));
    v2[part.id] = nextMeta;
    const legacy = cloneRecord117(legacyChoiceMap117(binding));
    delete legacy[part.id];
    const nextBinding = withBook117({ ...binding, discountV2: { v2, ...(Object.keys(legacy).length > 0 ? { legacy } : {}) } }, v2, legacy);
    return reconcileDiscountV2_117(nextBinding, ctx, expected);
  } catch {
    return null;
  }
}

/** Actualiza la base manual de un v2 activo (el precio manual tecleado se toma como base). */
export function setDiscountManualBaseV2_117(
  binding: Binding117,
  ctx: Catalog117,
  expected: Scope117,
  cents: number,
): Binding117 | null {
  try {
    if (!validReady117(binding, ctx, expected)) return null;
    if (!Number.isSafeInteger(cents) || cents <= 0) return null;
    const part = activePart117(binding.pair);
    if (!part) return null;
    const meta = metaFor117(binding, part.id);
    if (!meta) return null;
    if (cents <= meta.discountCents) {
      // Base <= descuento: se conserva monto/motivo y el estado real es Revisar precio.
      const nextMeta: DiscountV2Meta117 = { ...meta, base: { kind: 'manual', cents }, option: part.id };
      const v2 = { ...bookMetaMap117(binding), [part.id]: nextMeta };
      const legacy = { ...((binding as ReadyBinding117).discountV2?.legacy ?? {}) };
      const nextBinding = withBook117({ ...binding, discountV2: { v2, ...(Object.keys(legacy).length > 0 ? { legacy } : {}) } }, v2, legacy);
      return reconcileDiscountV2_117(nextBinding, ctx, expected);
    }
    const nextMeta: DiscountV2Meta117 = { ...meta, base: { kind: 'manual', cents }, option: part.id };
    const v2 = cloneRecord117(bookMetaMap117(binding));
    v2[part.id] = nextMeta;
    const legacy = cloneRecord117(legacyChoiceMap117(binding));
    const nextBinding = withBook117({ ...binding, discountV2: { v2, ...(Object.keys(legacy).length > 0 ? { legacy } : {}) } }, v2, legacy);
    return reconcileDiscountV2_117(nextBinding, ctx, expected);
  } catch {
    return null;
  }
}

/** Actualiza el motivo de un v2 activo sin cambiar monto/base; reproyecta la razón legacy. */
export function setDiscountReasonV2_117(
  binding: Binding117,
  ctx: Catalog117,
  expected: Scope117,
  reasonInput: string,
): Binding117 | null {
  try {
    if (!validReady117(binding, ctx, expected)) return null;
    const reason = normalizeReason117(reasonInput);
    if (reason === null) return null;
    const part = activePart117(binding.pair);
    if (!part) return null;
    const meta = metaFor117(binding, part.id);
    if (!meta) return null;
    const nextMeta: DiscountV2Meta117 = { ...meta, reason, option: part.id };
    const v2 = cloneRecord117(bookMetaMap117(binding));
    v2[part.id] = nextMeta;
    const legacy = cloneRecord117(legacyChoiceMap117(binding));
    const nextBinding = withBook117({ ...binding, discountV2: { v2, ...(Object.keys(legacy).length > 0 ? { legacy } : {}) } }, v2, legacy);
    return reconcileDiscountV2_117(nextBinding, ctx, expected);
  } catch {
    return null;
  }
}

export function discountReviewPrice117(
  binding: Binding117 | null | undefined,
  ctx?: Catalog117,
  option?: string,
): boolean {
  try {
    if (!binding || !binding.pair || !ctx) return false;
    const id = option ?? binding.pair.scope.option;
    const part = binding.pair.parts.find((entry) => entry.id === id);
    if (!part) return false;
    const meta = metaFor117(binding, id);
    if (!meta) return false;
    const base = baseCents117(binding, ctx, part, meta.base);
    return base === null || base <= meta.discountCents;
  } catch {
    return false;
  }
}

/** Revisa si la opción activa está en «Revisar precio» (base conocida <= descuento). */
export function activeReviewPrice117(
  binding: Binding117,
  ctx: Catalog117,
  expected?: Scope117,
): boolean {
  try {
    if (!validReady117(binding, ctx, expected)) return false;
    const part = activePart117(binding.pair);
    if (!part) return false;
    const meta = metaFor117(binding, part.id);
    if (!meta) return false;
    const base = baseCents117(binding, ctx, part, meta.base);
    return base === null || base <= meta.discountCents;
  } catch {
    return false;
  }
}

export function discountState117(
  binding: Binding117,
  ctx: Catalog117,
  expected?: Scope117,
): DiscountState117 | null {
  try {
    if (!validReady117(binding, ctx, expected)) return null;
    const part = activePart117(binding.pair);
    if (!part) return null;
    const meta = metaFor117(binding, part.id);
    if (meta) {
      const base = baseCents117(binding, ctx, part, meta.base);
      const finalCents = base !== null && base > meta.discountCents ? base - meta.discountCents : null;
      const reviewPrice = base === null || base <= meta.discountCents;
      return {
        discounted: true,
        mode: 'v2',
        amount: moneyText117(meta.discountCents),
        amountCents: meta.discountCents,
        reason: meta.reason,
        canApply: base !== null && base > 0,
        canClear: true,
        clearLabel: 'Quitar descuento',
        clearTarget: { kind: 'normal' },
        reviewPrice,
        canPreview: !reviewPrice && finalCents !== null && finalCents > 0,
        baseCents: base,
        finalCents,
      };
    }
    if (isLegacyDiscount117(part.intent)) {
      const target = legacyTarget117(binding, ctx, part);
      const leaveCents = legacyLeaveCents117(binding, ctx, part, target);
      const canClear = leaveCents !== null;
      const reasonText = typeof part.intent.reason === 'string' ? part.intent.reason : '';
      return {
        discounted: true,
        mode: 'legacy',
        amount: '',
        amountCents: null,
        reason: reasonText,
        canApply: false,
        canClear,
        clearLabel: canClear ? legacyClearLabel117(leaveCents) : '',
        clearTarget: canClear ? { kind: 'legacy', leaveCents } : null,
        reviewPrice: false,
        canPreview: part.intent.kind === 'fixed' && part.intent.cents > 0 && reasonText.trim().length > 0,
        baseCents: leaveCents,
        finalCents: part.intent.kind === 'fixed' ? part.intent.cents : null,
      };
    }
    let finalCents: number | null = null;
    if (part.recipe.rows.length > 0 && part.status === 'ready') {
      const priced = editorPrice117(
        part.recipe.rows.map((row) => row.line),
        binding.pair.factors,
        binding.pair.budget,
        part.intent,
        part.status,
      );
      finalCents = priced ? priced.priceCents : null;
    }
    return {
      discounted: false,
      mode: 'none',
      amount: '',
      amountCents: null,
      reason: '',
      canApply: finalCents !== null && finalCents > 0,
      canClear: false,
      clearLabel: '',
      clearTarget: null,
      reviewPrice: false,
      canPreview: finalCents !== null && finalCents > 0,
      baseCents: finalCents,
      finalCents,
    };
  } catch {
    return null;
  }
}

export type { Pair117 };
export type { ReadyBinding117 };
