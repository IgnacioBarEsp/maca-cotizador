import { Rational } from './rational';
import { type QuoteMaterialLine } from './quote';

export type Scope117 = { workshop: string; session: string; proposal: string; option: string; revision: number };
export type Row117 = { id: string; line: QuoteMaterialLine };
type Undo117 = Readonly<{ owner: Recipe117; snapshot: readonly Row117[] }>;
const UNDO117: unique symbol = Symbol('recipeEdit117.undo');
export interface Recipe117 {
  scope: Scope117;
  rows: readonly Row117[];
  readonly [UNDO117]?: Undo117;
}
export type Change117 = { kind: 'set'; id: string; qty: string } | { kind: 'step'; id: string; by: 1 | -1 } | { kind: 'add'; row: Row117; qty?: string } | { kind: 'undo' };

const ZERO = Rational.fromDecimal('0'), ONE = Rational.fromDecimal('1'), HALF = Rational.fromDecimal('0.5'), MAX_QTY = Rational.fromDecimal('9999');
const LEGACY_QTY = /^\d{1,9}(?:\.\d{1,7})?$/, SET_QTY = /^\d{1,9}(?:[.,]\d{1,7})?$/;

const isRec = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const isTrimmedNonBlank = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.trim() === v;
const isPositiveSafeInt = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v > 0;
function isScope(v: unknown): v is Scope117 {
  if (!isRec(v)) return false;
  const r = v.revision;
  return isTrimmedNonBlank(v.workshop) && isTrimmedNonBlank(v.session) && isTrimmedNonBlank(v.proposal) && isTrimmedNonBlank(v.option) && typeof r === 'number' && Number.isSafeInteger(r) && r >= 0;
}
const isLegacyQty = (v: unknown): v is string => typeof v === 'string' && LEGACY_QTY.test(v) && Rational.fromDecimal(v).compare(ZERO) > 0;
function isLine(v: unknown): v is QuoteMaterialLine {
  if (!isRec(v) || v.type !== 'material') return false;
  if (v.measure !== 'unidad' && v.measure !== 'paquete') return false;
  if (!isLegacyQty(v.qty) || typeof v.packagePriceCents !== 'number' || !Number.isSafeInteger(v.packagePriceCents) || v.packagePriceCents < 0 || !isPositiveSafeInt(v.unitsPerPackage)) return false;
  if (v.packagePriceCents === 0 && !isTrimmedNonBlank(v.presentationId)) return false;
  if (typeof v.applyFactor !== 'boolean' || typeof v.seasonApplied !== 'boolean') return false;
  if (v.presentationMissing !== undefined || !isTrimmedNonBlank(v.materialId)) return false;
  if (v.presentationId !== undefined && !isTrimmedNonBlank(v.presentationId)) return false;
  return v.colorId === undefined || isTrimmedNonBlank(v.colorId);
}
const isRow = (v: unknown): v is Row117 => isRec(v) && isTrimmedNonBlank(v.id) && isLine(v.line);
function isRows(v: unknown): v is readonly Row117[] {
  if (!Array.isArray(v)) return false;
  const seen = new Set<string>();
  for (const raw of v as unknown[]) { if (!isRow(raw) || seen.has(raw.id)) return false; seen.add(raw.id); }
  return true;
}
const isRecipe = (v: unknown): v is Recipe117 => isRec(v) && isScope(v.scope) && isRows(v.rows);

function parseSetQty(v: unknown): Rational | null {
  if (typeof v !== 'string' || !SET_QTY.test(v)) return null;
  const r = Rational.fromDecimal(v.replace(',', '.'));
  return r.compare(ZERO) >= 0 && r.compare(MAX_QTY) <= 0 ? r : null;
}
function normalizeFixed(fixed: string): string {
  let s = fixed.includes('.') ? fixed.replace(/0+$/, '').replace(/\.$/, '') : fixed;
  return s === '-0' ? '0' : s;
}
const roundEdit = (r: Rational): string | null => r.compare(MAX_QTY) > 0 ? null : normalizeFixed(r.toFixed(2));
const isZeroOrLess = (s: string): boolean => s === '0' || s.startsWith('-');
function advance(scope: Scope117): Scope117 | null {
  const revision = scope.revision + 1;
  return Number.isSafeInteger(revision) ? { workshop: scope.workshop, session: scope.session, proposal: scope.proposal, option: scope.option, revision } : null;
}
const withQty = (row: Row117, qty: string): Row117 => ({ id: row.id, line: { ...row.line, qty } });
const sameMaterial = (a: Row117, b: Row117): boolean => a.line.materialId === b.line.materialId && a.line.presentationId === b.line.presentationId && a.line.colorId === b.line.colorId && a.line.measure === b.line.measure;
function removeRow(state: Recipe117, idx: number, scope: Scope117): Recipe117 | null {
  if (scope.revision === Number.MAX_SAFE_INTEGER) return null;
  const frozenScope: Scope117 = Object.freeze({ ...scope });
  const snapshot: readonly Row117[] = Object.freeze(state.rows.map((row) => Object.freeze({ id: row.id, line: Object.freeze({ ...row.line }) })));
  const rows = Object.freeze(snapshot.filter((_, i) => i !== idx));
  const out: Recipe117 = { scope: frozenScope, rows };
  const meta: Undo117 = Object.freeze({ owner: out, snapshot });
  Object.defineProperty(out, UNDO117, { value: meta, enumerable: false, writable: false, configurable: false });
  return Object.freeze(out);
}
const replaceQty = (state: Recipe117, id: string, qty: string, scope: Scope117): Recipe117 => ({ scope, rows: state.rows.map((row) => row.id === id ? withQty(row, qty) : row) });
export function editRecipe117(state: Recipe117, expected: Scope117, action: Change117): Recipe117 | null {
  try {
    if (!isRecipe(state) || !isScope(expected)) return null;
    const s = state.scope;
    if (s.workshop !== expected.workshop || s.session !== expected.session || s.proposal !== expected.proposal || s.option !== expected.option || s.revision !== expected.revision) return null;
    const scope = advance(s);
    if (!scope) return null;
    const raw: unknown = action;
    if (!isRec(raw)) return null;
    if (raw.kind === 'undo') {
      const meta = state[UNDO117];
      return meta && meta.owner === state ? { scope, rows: meta.snapshot } : null;
    }
    if (raw.kind === 'set') {
      const id = raw.id, qty = parseSetQty(raw.qty);
      if (typeof id !== 'string' || !qty) return null;
      const idx = state.rows.findIndex((row) => row.id === id);
      if (idx < 0) return null;
      const row = state.rows[idx];
      if (!row) return null;
      const rounded = roundEdit(qty);
      if (!rounded) return null;
      return isZeroOrLess(rounded) ? removeRow(state, idx, scope) : replaceQty(state, row.id, rounded, scope);
    }
    if (raw.kind === 'step') {
      const id = raw.id, by = raw.by;
      if (typeof id !== 'string' || (by !== 1 && by !== -1)) return null;
      const idx = state.rows.findIndex((row) => row.id === id);
      if (idx < 0) return null;
      const row = state.rows[idx];
      if (!row) return null;
      const current = Rational.fromDecimal(row.line.qty);
      const magnitude = row.line.measure === 'unidad' ? ONE : HALF;
      const delta = by === 1 ? magnitude : ZERO.sub(magnitude);
      const rounded = roundEdit(current.add(delta));
      if (!rounded) return null;
      return isZeroOrLess(rounded) ? removeRow(state, idx, scope) : replaceQty(state, row.id, rounded, scope);
    }
    if (raw.kind === 'add') {
      const incoming = raw.row;
      if (!isRow(incoming) || state.rows.some((row) => row.id === incoming.id)) return null;
      if (Rational.fromDecimal(incoming.line.qty).compare(MAX_QTY) > 0) return null;
      const added = raw.qty === undefined ? ONE : parseSetQty(raw.qty);
      if (!added || added.compare(ZERO) <= 0) return null;
      const matches = state.rows.filter((row) => sameMaterial(row, incoming));
      if (matches.length > 1) return null;
      if (matches.length === 1) {
        const existing = matches[0];
        if (!existing) return null;
        if (existing.line.packagePriceCents !== incoming.line.packagePriceCents || existing.line.unitsPerPackage !== incoming.line.unitsPerPackage || existing.line.seasonApplied !== incoming.line.seasonApplied || existing.line.applyFactor !== incoming.line.applyFactor || existing.line.recipeUnit !== incoming.line.recipeUnit || (existing.line.otherPriceCents ?? null) !== (incoming.line.otherPriceCents ?? null)) return null;
        const total = Rational.fromDecimal(existing.line.qty).add(added);
        if (total.compare(MAX_QTY) > 0) return null;
        const qty = normalizeFixed(total.toFixed(7));
        if (isZeroOrLess(qty)) return null;
        return replaceQty(state, existing.id, qty, scope);
      }
      return { scope, rows: [...state.rows, withQty(incoming, normalizeFixed(added.toFixed(7)))] };
    }
    return null;
  } catch {
    return null;
  }
}
