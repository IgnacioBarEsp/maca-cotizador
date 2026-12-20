import { editRecipe117, type Change117, type Recipe117, type Scope117 } from './recipe-edit117';
import { editorPrice117, type Intent117 } from './editor-price117';
import type { Factor } from './pricing';
import type { QuoteMaterialLine } from './quote';
import { send, type Sent } from './sent-quote';
export type Part117 = { id: string; model: string | null; size: string | null; recipe: Recipe117; intent: Intent117; status: 'ready' | 'pending' | 'stale'; description: string; photoKey: string | null };
const UNDO117: unique symbol = Symbol('quoteOptions117.undo');
const RECIPE_UNDO117: unique symbol = Symbol('quoteOptions117.recipeUndo');
type Undo117 = Readonly<{ owner: Pair117; parts: readonly Part117[]; active: string }>;
type RecipeUndo117 = Readonly<{ owner: Pair117; part: string }>;
export type Pair117 = { scope: Scope117; parts: readonly Part117[]; budget: number | null; factors: readonly Factor[]; readonly [UNDO117]?: Undo117; readonly [RECIPE_UNDO117]?: RecipeUndo117 };
export type PairAction117 =
  | { kind: 'choose'; id: string }
  | { kind: 'add'; part: Part117 }
  | { kind: 'remove' }
  | { kind: 'undo' }
  | { kind: 'intent'; intent: Intent117 }
  | { kind: 'description'; text: string }
  | { kind: 'photo'; key: string | null }
  | { kind: 'recipe'; change: Change117 }
  | { kind: 'resize'; size: string | null; recipe: Recipe117; status: Part117['status'] };
type Base117 = { workshop: string; session: string; proposal: string };
const rec = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const arr = (v: unknown): v is readonly unknown[] => Array.isArray(v);
const id = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v === v.trim();
const optId = (v: unknown): v is string | undefined => v === undefined || id(v);
const canon = (v: unknown): v is string | null => v === null || (typeof v === 'string' && v.length > 0 && v === v.trim());
const posSafe = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v > 0;
const nonNegSafe = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const optStr = (v: unknown): v is string | undefined => v === undefined || typeof v === 'string';
const statusOk = (v: unknown): v is Part117['status'] => v === 'ready' || v === 'pending' || v === 'stale';
const reasonOk = (v: unknown): boolean => v === undefined || v === null || typeof v === 'string';
const qtyOk = (v: unknown): v is string => typeof v === 'string' && /^\d{1,9}(?:\.\d{1,7})?$/.test(v) && /[1-9]/.test(v);
const scopeOk = (v: unknown): v is Scope117 => rec(v) && id(v.workshop) && id(v.session) && id(v.proposal) && id(v.option) && nonNegSafe(v.revision);
const intentOk = (v: unknown): v is Intent117 => {
  if (!rec(v) || !reasonOk(v.reason)) return false;
  if (v.kind === 'auto') return true;
  if (v.kind === 'rule') return id(v.id);
  return v.kind === 'fixed' && posSafe(v.cents) && (v.source === 'typed' || v.source === 'discount' || v.source === 'promo');
};
const factorOk = (v: unknown): v is Factor => rec(v) && id(v.id) && typeof v.label === 'string' && typeof v.multiplier === 'string' && typeof v.isBase === 'boolean' && (v.isPromo === undefined || typeof v.isPromo === 'boolean');
const lineOk = (v: unknown): v is QuoteMaterialLine => {
  if (!rec(v) || v.type !== 'material' || (v.measure !== 'unidad' && v.measure !== 'paquete') || !qtyOk(v.qty) || !nonNegSafe(v.packagePriceCents) || !posSafe(v.unitsPerPackage) || typeof v.applyFactor !== 'boolean') return false;
  if (v.packagePriceCents === 0 && (!id(v.presentationId) || v.presentationMissing === true)) return false;
  if (v.presentationMissing !== undefined && v.presentationMissing !== true) return false;
  if (!id(v.materialId) || !optId(v.presentationId) || !optId(v.colorId) || typeof v.name !== 'string' || typeof v.kind !== 'string' || typeof v.recipeUnit !== 'string' || !optStr(v.colorLabel) || !optStr(v.colorHex) || !optStr(v.presentationLabel) || !optStr(v.presentationSize) || typeof v.seasonApplied !== 'boolean' || !(v.note === undefined || v.note === null || typeof v.note === 'string')) return false;
  return v.otherPriceCents === undefined || v.otherPriceCents === null || nonNegSafe(v.otherPriceCents);
};
const rowOk = (v: unknown): boolean => rec(v) && id(v.id) && lineOk(v.line);
const recipeOk = (v: unknown, base: Base117, option: string): v is Recipe117 => {
  if (!rec(v) || !scopeOk(v.scope) || v.scope.workshop !== base.workshop || v.scope.session !== base.session || v.scope.proposal !== base.proposal || v.scope.option !== option || !arr(v.rows)) return false;
  const seen = new Set<string>();
  for (const row of v.rows) { if (!rec(row) || !id(row.id) || seen.has(row.id) || !lineOk(row.line)) return false; seen.add(row.id); }
  return true;
};
const partOk = (v: unknown, base: Base117): v is Part117 => {
  if (!rec(v)) return false;
  const pid = v.id;
  return id(pid) && canon(v.model) && canon(v.size) && intentOk(v.intent) && statusOk(v.status) && typeof v.description === 'string' && (v.photoKey === null || id(v.photoKey)) && recipeOk(v.recipe, base, pid);
};
const pairOk = (v: unknown): v is Pair117 => {
  if (!rec(v) || !scopeOk(v.scope)) return false;
  const scope = v.scope;
  if (!arr(v.parts) || v.parts.length < 1 || v.parts.length > 2 || !(v.budget === null || posSafe(v.budget)) || !arr(v.factors) || !v.factors.every(factorOk)) return false;
  const seen = new Set<string>();
  for (const part of v.parts) { if (!partOk(part, scope) || seen.has(part.id)) return false; seen.add(part.id); }
  return seen.has(scope.option);
};
const sameScope = (expected: unknown, scope: Scope117): boolean => rec(expected) && expected.workshop === scope.workshop && expected.session === scope.session && expected.proposal === scope.proposal && expected.option === scope.option && expected.revision === scope.revision;
const bump = (rev: number, by = 1): number | null => rev <= Number.MAX_SAFE_INTEGER - by ? rev + by : null;
const changeOk = (v: unknown): v is Change117 => {
  if (!rec(v)) return false;
  if (v.kind === 'set') return id(v.id) && typeof v.qty === 'string';
  if (v.kind === 'step') return id(v.id) && (v.by === 1 || v.by === -1);
  if (v.kind === 'add') return rowOk(v.row);
  return v.kind === 'undo';
};
const replaceActive = (pair: Pair117, revision: number, update: (part: Part117) => Part117 | null): Pair117 | null => {
  const idx = pair.parts.findIndex(p => p.id === pair.scope.option);
  const active = pair.parts[idx];
  if (!active) return null;
  const nextPart = update(active);
  if (!nextPart || nextPart.id !== active.id || !partOk(nextPart, pair.scope)) return null;
  const parts: readonly Part117[] = pair.parts.map((p, i) => (i === idx ? nextPart : p));
  return { scope: { ...pair.scope, revision }, parts, budget: pair.budget, factors: pair.factors };
};
export function changePair117(pair: Pair117, expected: Scope117, action: PairAction117): Pair117 | null {
  try {
  if (!pairOk(pair) || !sameScope(expected, pair.scope) || !rec(action)) return null;
  const rev = bump(pair.scope.revision);
  if (rev === null) return null;
  const base: Base117 = pair.scope;
  switch (action.kind) {
    case 'choose': {
      const chooseId = action.id;
      if (!id(chooseId) || !pair.parts.some(p => p.id === chooseId)) return null;
      return { scope: { ...pair.scope, option: chooseId, revision: rev }, parts: pair.parts, budget: pair.budget, factors: pair.factors };
    }
    case 'add': {
      const part = action.part;
      if (pair.parts.length !== 1 || !partOk(part, base) || pair.parts.some(p => p.id === part.id)) return null;
      return { scope: { ...pair.scope, option: part.id, revision: rev }, parts: [...pair.parts, part], budget: pair.budget, factors: pair.factors };
    }
    case 'remove': {
      if (pair.parts.length !== 2 || bump(pair.scope.revision, 2) === null) return null;
      const rest = pair.parts.filter(p => p.id !== pair.scope.option);
      const survivor = rest[0];
      if (rest.length !== 1 || !survivor) return null;
      const nextScope = { ...pair.scope, option: survivor.id, revision: rev };
      const snapshotPart = (part: Part117): Part117 => {
        const intent = Object.freeze({ ...part.intent });
        const rows = Object.freeze(part.recipe.rows.map(row => {
          const line = Object.freeze({ ...row.line });
          return Object.freeze({ id: row.id, line });
        }));
        const recipe = Object.freeze({ ...part.recipe, scope: Object.freeze({ ...part.recipe.scope }), rows });
        return Object.freeze({ ...part, intent, recipe });
      };
      const undoParts: readonly Part117[] = pair.parts.map(snapshotPart);
      const nextParts: readonly Part117[] = undoParts.filter(p => p.id === survivor.id);
      const next: Pair117 = { scope: nextScope, parts: nextParts, budget: pair.budget, factors: Object.freeze(pair.factors.map(factor => Object.freeze({ ...factor }))) };
      const undo: Undo117 = { owner: next, parts: undoParts, active: pair.scope.option };
      Object.freeze(nextScope);
      Object.freeze(nextParts);
      Object.freeze(undoParts);
      Object.freeze(undo);
      Object.defineProperty(next, UNDO117, { value: undo, enumerable: false, configurable: false, writable: false });
      Object.freeze(next);
      return next;
    }
    case 'undo': {
      const undo = pair[UNDO117];
      if (!undo || undo.owner !== pair) return null;
      const parts: readonly Part117[] = [...undo.parts];
      if (!parts.some(p => p.id === undo.active)) return null;
      const next: Pair117 = { scope: { ...pair.scope, option: undo.active, revision: rev }, parts, budget: pair.budget, factors: pair.factors };
      return pairOk(next) ? next : null;
    }
    case 'intent': { const intent = action.intent; return intentOk(intent) ? replaceActive(pair, rev, p => ({ ...p, intent })) : null; }
    case 'description': { const text = action.text; return typeof text === 'string' ? replaceActive(pair, rev, p => ({ ...p, description: text })) : null; }
    case 'photo': { const key = action.key; return key === null || id(key) ? replaceActive(pair, rev, p => ({ ...p, photoKey: key })) : null; }
    case 'recipe': {
      const change = action.change;
      if (!changeOk(change)) return null;
      if (change.kind === 'undo') {
        const token = pair[RECIPE_UNDO117];
        if (!token || token.owner !== pair || token.part !== pair.scope.option) return null;
      }
      const next = replaceActive(pair, rev, p => {
        const recipe = editRecipe117(p.recipe, p.recipe.scope, change);
        if (!recipe) return null;
        if (change.kind !== 'undo' && recipe.rows.length < p.recipe.rows.length && bump(pair.scope.revision, 2) === null) return null;
        return { ...p, recipe };
      });
      if (!next) return null;
      if (change.kind !== 'undo') {
        Object.defineProperty(next, RECIPE_UNDO117, { value: Object.freeze({ owner: next, part: pair.scope.option }), enumerable: false, configurable: false, writable: false });
      }
      return next;
    }
    case 'resize': { const { size, recipe, status } = action; if (!canon(size) || !statusOk(status) || !recipeOk(recipe, base, pair.scope.option)) return null; return replaceActive(pair, rev, p => ({ ...p, size, recipe, status })); }
    default: return null;
  }
  } catch { return null; }
}
export function reviewPair117(pair: Pair117, expected: Scope117, versionId: string): Sent | null {
  try {
  if (!pairOk(pair) || !sameScope(expected, pair.scope) || !id(versionId)) return null;
  const options: { optionId: string; variantId: string; priceCents: number }[] = [];
  for (const part of pair.parts) {
    if (part.status !== 'ready') return null;
    const priced = editorPrice117(part.recipe.rows.map(r => r.line), pair.factors, pair.budget, part.intent, part.status);
    if (!priced || priced.canAccept !== true || !posSafe(priced.priceCents)) return null;
    options.push({ optionId: part.id, variantId: JSON.stringify([part.model, part.size]), priceCents: priced.priceCents });
  }
  return send({ workshopId: pair.scope.workshop, proposalId: pair.scope.proposal, versionId, options });
  } catch { return null; }
}
