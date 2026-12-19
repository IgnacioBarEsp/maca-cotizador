// Reglas y precios (#549, web v1.17): lee el registro `setting`, arma el formulario, valida cada borde y traduce cada
// fila de turno o zona (por su id) a las operaciones de `delivery.ts`, sin cambiar horas, días ni costos existentes.
import { normalizeName } from '../../../shared/src/domain/catalog';
import {
  applyDeliveryOps,
  deliveryFields,
  MAX_ZONES,
  planShiftAdd,
  planShiftEdit,
  planShiftRemove,
  planZoneRemove,
  readDeliveryRules,
  shownShifts,
  type DeliveryOp,
  type DeliveryRules,
  type DeliveryShift,
  type DeliveryZone,
} from '../../../shared/src/domain/delivery';
import { SHORT_TEXT_MAX, validateRecord } from '../../../shared/src/domain/dictionary';
import { localDate } from '../../../shared/src/domain/quote';
import { priceFromCosts, PricingRangeError } from '../../../shared/src/domain/pricing';
import { Rational } from '../../../shared/src/domain/rational';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import {
  factorFromPercent,
  isPercent,
  isMultiplier,
  normalizeHistoricalPriceLabels,
  PERCENT_LABEL,
  percentOfFactor,
  type WorkshopPrice,
  type WorkshopPricing,
} from '../../../shared/src/domain/workshop-pricing';
import type { FieldValue, Fields } from '../../../shared/src/protocol/types';
import { parseMultiplier, formatMoney } from '../catalog/format';
import { readWorkshopPricing } from '../catalog/repository';

export type RulesField117 = 'advance' | 'days' | 'turns' | 'zones' | 'cut' | 'retain' | 'f0' | 'f1' | 'f2' | 'name0' | 'name1' | 'name2';

export type RulesErrors117 = Partial<Record<RulesField117, string>> & { general?: string };
export type Rules117Errors = RulesErrors117;

export interface Rules117FactorRow {
  id?: string;
  name: string;
  multiplier: string;
}

/** Una fila de turno o de zona: viaja por su identificador, nunca por el texto escrito. */
export interface Rules117Row117 {
  id: string;
  label: string;
}

export type Rules117ShiftRow = Rules117Row117;
/** Una zona conserva su costo sugerido para que quitarla y deshacerla devuelva la fila completa. */
export interface Rules117ZoneRow extends Rules117Row117 {
  suggestedCents?: number;
}

export interface Rules117Form {
  advance: string;
  days: string;
  turns: Rules117ShiftRow[];
  zones: Rules117ZoneRow[];
  cut: string;
  settle: boolean;
  autoNames: boolean;
  factors: Rules117FactorRow[];
  retain: string;
  /** Metadatos serializables de una pregunta de precios abierta, para conservarla tras otro rebase. */
  factorRefs?: Rules117FactorConflictRef117[];
}

export interface Rules117RetentionChange117 {
  from: number;
  to: number | null;
  needsConfirmation: boolean;
}

export interface Rules117Baseline {
  fields: Fields;
  delivery: DeliveryRules;
  pricing: WorkshopPricing;
  leadTimeHours: number;
  retentionDays: number;
}

export interface Rules117Values extends Rules117Form {
  baseRevision: number;
  base: Rules117Baseline;
  /** Turnos que algún pedido usa (incluidos los entregados o cancelados), para apagarlos en vez de borrarlos. */
  usedShiftIds?: readonly string[];
}

export interface Rules117Context {
  usedShiftIds?: Iterable<string>;
  newId?: () => string;
  today?: string;
}

export interface Rules117Validation {
  valid: boolean;
  errors: RulesErrors117;
}

export interface Rules117DeliveryPlan {
  shiftOps: DeliveryOp[];
  zoneOps: DeliveryOp[];
  ops: DeliveryOp[];
  rules: DeliveryRules;
}

export const RULES117_FACTOR_COUNT = 3;
const FACTOR_NAMES = ['Habitual', 'Frecuente', 'Especial'] as const;
const SAMPLE_MULTIPLIERS = ['2.6', '1.8', '1.75'] as const;
const PERCENT_STYLE = /^[+-]?\d+(?:[.,]\d+)?\s*%$/;
const WHOLE = /^\d+$/;

function defaultNewId(): string {
  const uuid = globalThis.crypto?.randomUUID;
  if (typeof uuid === 'function') return uuid.call(globalThis.crypto);
  return `rules117-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeSettingFields(input: Readonly<Record<string, unknown>>): Fields {
  const fields: Fields = { ...SEED_SETTINGS };
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue;
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' || value === null) {
      fields[key] = value as FieldValue;
    }
  }
  return fields;
}

function baseFirstPrice(a: Pick<WorkshopPrice, 'isBase'>, b: Pick<WorkshopPrice, 'isBase'>): number {
  return Number(b.isBase) - Number(a.isBase);
}

function seedFactorMultipliers(): string[] {
  const factors = JSON.parse(String(SEED_SETTINGS.factors)) as { multiplier: string; isBase: boolean }[];
  const sorted = [...factors].sort(baseFirstPrice);
  return [0, 1, 2].map((index) => sorted[index]?.multiplier ?? SAMPLE_MULTIPLIERS[index] ?? '');
}

function looksLikePercentLabel(label: string): boolean {
  const text = label.trim();
  return PERCENT_STYLE.test(text) || PERCENT_LABEL.test(text);
}

function readCutoff(value: unknown): string {
  if (typeof value === 'string') {
    const match = /^([01]\d|2[0-3]):[0-5]\d$/.exec(value);
    if (match) return String(Number(match[1]));
  }
  const seeded = typeof SEED_SETTINGS.shiftChangeCutoff === 'string' ? SEED_SETTINGS.shiftChangeCutoff : '20:00';
  return String(Number(seeded.slice(0, 2)));
}

function activeShifts(rules: DeliveryRules): DeliveryShift[] {
  return shownShifts(rules.shifts).filter((shift) => !shift.off);
}

function parseWhole(text: string): number | null {
  const clean = text.trim();
  if (!WHOLE.test(clean)) return null;
  const value = Number(clean);
  return Number.isSafeInteger(value) ? value : null;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** «+160 %» para 2.6, «+80 %» para 1.8, «+75 %» para 1.75; vacío si no es un número mayor que cero. */
export function percentLabel117(multiplier: string): string {
  const value = parseMultiplier(multiplier);
  if (value === null) return '';
  const delta = Rational.fromDecimal(value).sub(Rational.of(1)).mul(Rational.of(100));
  const fixed = delta.toFixed(2).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  if (fixed === '0' || fixed === '-0') return '0 %';
  return `${delta.compare(Rational.of(0)) > 0 ? '+' : ''}${fixed} %`;
}

/** Precio en centavos de un costo con un multiplicador, redondeado igual que la cotización. */
export function examplePriceCents117(costCents: number, multiplier: string): number | null {
  const value = parseMultiplier(multiplier);
  if (value === null || !Number.isSafeInteger(costCents) || costCents < 0) return null;
  try {
    return priceFromCosts({ factorCost: Rational.of(costCents), plainCost: Rational.of(0) }, value);
  } catch (error) {
    if (error instanceof PricingRangeError) return null;
    throw error;
  }
}

/** «Con $100 de costo, cobras $260 antes de extras.» */
export function priceExample117(multiplier: string): string {
  const price = examplePriceCents117(10_000, multiplier);
  if (price === null) return '';
  const shown = formatMoney(price).replace(/\.00$/, '');
  return `Con $100 de costo, cobras ${shown} antes de extras.`;
}

/** Lee el registro `setting` y arma los valores iniciales del formulario. */
export function readRules117(input: Readonly<Record<string, unknown>>, baseRevision = 0): Rules117Values {
  const fields = normalizeSettingFields(input);
  const delivery = readDeliveryRules(fields);
  const pricing: WorkshopPricing = { ...readWorkshopPricing(fields) };
  const normalized = { ...pricing, prices: normalizeHistoricalPriceLabels(pricing.prices) };

  const deposit = typeof fields.depositPercent === 'number' && Number.isInteger(fields.depositPercent)
    ? fields.depositPercent
    : Number(SEED_SETTINGS.depositPercent ?? 50);
  const leadTimeHours = typeof fields.leadTimeHours === 'number' && Number.isInteger(fields.leadTimeHours) && fields.leadTimeHours >= 0
    ? fields.leadTimeHours
    : Number(SEED_SETTINGS.leadTimeHours ?? 48);
  const retentionDays = typeof fields.retentionRecipientDays === 'number' && Number.isInteger(fields.retentionRecipientDays)
    ? fields.retentionRecipientDays
    : Number(SEED_SETTINGS.retentionRecipientDays ?? 30);

  const sortedPrices = [...normalized.prices].sort(baseFirstPrice);
  const firstThree = sortedPrices.slice(0, RULES117_FACTOR_COUNT);
  const autoNames = firstThree.length > 0 && firstThree.every((price) => looksLikePercentLabel(price.label));
  const seeds = seedFactorMultipliers();
  const factors: Rules117FactorRow[] = Array.from({ length: RULES117_FACTOR_COUNT }, (_, index) => {
    const price = firstThree[index];
    const name = price && (autoNames || looksLikePercentLabel(price.label))
      ? FACTOR_NAMES[index] ?? ''
      : price?.label ?? FACTOR_NAMES[index] ?? '';
    return {
      ...(price?.id ? { id: price.id } : {}),
      name,
      multiplier: price?.multiplier ?? seeds[index] ?? '',
    };
  });

  const active = activeShifts(delivery);
  return {
    baseRevision,
    advance: String(deposit),
    days: String(Math.ceil(leadTimeHours / 24)),
    turns: active.map((shift) => ({ id: shift.id, label: shift.label })),
    zones: delivery.zones.map((zone) => ({ id: zone.id, label: zone.name, suggestedCents: zone.suggestedCents })),
    cut: readCutoff(fields.shiftChangeCutoff),
    settle: typeof fields.settleBeforeShipping === 'boolean' ? fields.settleBeforeShipping : SEED_SETTINGS.settleBeforeShipping !== false,
    autoNames,
    factors,
    retain: String(retentionDays),
    base: {
      fields,
      delivery,
      pricing: normalized,
      leadTimeHours,
      retentionDays,
    },
  };
}

/** Copia editable de los valores leídos; el componente la usa como estado local. */
export function formFromRules117(values: Rules117Values): Rules117Form {
  return {
    advance: values.advance,
    days: values.days,
    turns: values.turns.map((row) => ({ id: row.id, label: row.label })),
    zones: values.zones.map((row) => ({
      id: row.id,
      label: row.label,
      ...(row.suggestedCents !== undefined ? { suggestedCents: row.suggestedCents } : {}),
    })),
    cut: values.cut,
    settle: values.settle,
    autoNames: values.autoNames,
    factors: values.factors.map((row) => ({
      ...(row.id ? { id: row.id } : {}),
      name: row.name,
      multiplier: row.multiplier,
    })),
    retain: values.retain,
  };
}

export type Rules117RowConflictList = 'turns' | 'zones';
export type Rules117ConflictField =
  | 'advance'
  | 'days'
  | 'cut'
  | 'settle'
  | 'retain'
  | 'factors'
  | `${Rules117RowConflictList}:${string}`;

export interface Rules117FieldConflict117 {
  field: Rules117ConflictField;
  theirs: string;
  mine: string;
  /** Solo en `factors`: filas ajenas exactas que resuelve «Conservar la otra» tras otro rebase. */
  factorRefs?: Rules117FactorConflictRef117[];
}

export interface Rules117Rebase117 {
  form: Rules117Form;
  conflicts: Rules117FieldConflict117[];
}

/** Parte el campo de un choque de fila (`zones:z1`) en su lista y su identificador. */
export function parseRulesRowConflictField117(
  field: Rules117ConflictField,
): { list: Rules117RowConflictList; id: string } | null {
  const separator = field.indexOf(':');
  if (separator < 0) return null;
  const list = field.slice(0, separator);
  if (list !== 'turns' && list !== 'zones') return null;
  const id = field.slice(separator + 1);
  return id === '' ? null : { list, id };
}

function factorSignature(form: Pick<Rules117Form, 'autoNames' | 'factors'>): string {
  return JSON.stringify({
    autoNames: form.autoNames,
    factors: form.factors.map((row) => ({ name: row.name, multiplier: row.multiplier })),
  });
}

function sameFactorField(field: 'name' | 'multiplier', a: string, b: string): boolean {
  if (field === 'multiplier') return (parseMultiplier(a) ?? a) === (parseMultiplier(b) ?? b);
  return a === b;
}

export interface Rules117FactorRebase117 {
  autoNames: boolean;
  factors: Rules117FactorRow[];
  conflict: boolean;
  refs: Rules117FactorConflictRef117[];
}

export interface Rules117FactorConflictRef117 {
  /** Clave de mi fila en el borrador. */
  mine: string;
  /** Clave de la fila ajena en la revisión leída. */
  theirs: string;
  /** Valores exactos de la fila ajena que se aplica al responder «Conservar la otra». */
  row?: Rules117FactorRow;
  /** Valores exactos de mi fila cuando se abrió la pregunta, para caducarla si la ajena ya coincide. */
  mineRow?: Rules117FactorRow;
}

function factorRowKey117(row: Rules117FactorRow): string {
  return row.id ? `id:${row.id}` : `name:${row.name}`;
}

function sameFactorRow117(a: Rules117FactorRow, b: Rules117FactorRow): boolean {
  return sameFactorField('name', a.name, b.name) && sameFactorField('multiplier', a.multiplier, b.multiplier);
}

/** Une referencias de una misma pregunta de precios sin duplicar `mine`; las nuevas reemplazan a las viejas. */
export function mergeFactorConflictRefs117(
  previous: readonly Rules117FactorConflictRef117[],
  next: readonly Rules117FactorConflictRef117[],
): Rules117FactorConflictRef117[] {
  const byMine = new Map<string, Rules117FactorConflictRef117>();
  for (const ref of previous) byMine.set(ref.mine, ref);
  for (const ref of next) byMine.set(ref.mine, ref);
  return [...byMine.values()];
}

/**
 * Actualiza las filas ajenas de una pregunta de precios contra la revisión nueva.
 * Descarta las filas donde la ajena ya coincide con la mía y devuelve null si la pregunta caduca
 * (alguna fila ajena ya no existe o no queda ninguna fila por elegir).
 */
export function refreshFactorConflictRefs117(
  refs: readonly Rules117FactorConflictRef117[],
  fresh: Pick<Rules117Form, 'factors'>,
  current?: Pick<Rules117Form, 'factors'>,
): Rules117FactorConflictRef117[] | null {
  const freshByKey = new Map(fresh.factors.map((row) => [factorRowKey117(row), row]));
  const currentByKey = current ? new Map(current.factors.map((row) => [factorRowKey117(row), row])) : null;
  const next: Rules117FactorConflictRef117[] = [];
  for (const ref of refs) {
    const target = freshByKey.get(ref.theirs);
    if (!target) return null;
    const mineRow = currentByKey?.get(ref.mine) ?? ref.mineRow;
    if (mineRow && sameFactorRow117(target, mineRow)) continue;
    next.push({
      ...ref,
      theirs: factorRowKey117(target),
      row: { ...target },
      ...(mineRow ? { mineRow: { ...mineRow } } : {}),
    });
  }
  return next.length > 0 ? next : null;
}

function findFactorIndex117(
  list: readonly Rules117FactorRow[],
  used: ReadonlySet<number>,
  row: Rules117FactorRow,
): number {
  if (row.id) {
    const byId = list.findIndex((entry, index) => !used.has(index) && entry.id === row.id);
    if (byId >= 0) return byId;
    return list.findIndex((entry, index) => !used.has(index) && !entry.id && entry.name === row.name);
  }
  return list.findIndex((entry, index) => !used.has(index) && entry.name === row.name);
}

/**
 * Rebase de precios campo por campo: empareja las filas por id (o por nombre si falta el id, nunca por índice)
 * y solo marca conflicto en la fila cuyo campo cambió distinto en los dos teléfonos.
 */
export function rebaseRulesFactorFields117(
  previous: Pick<Rules117Form, 'autoNames' | 'factors'>,
  draft: Pick<Rules117Form, 'autoNames' | 'factors'>,
  fresh: Pick<Rules117Form, 'autoNames' | 'factors'>,
): Rules117FactorRebase117 {
  let conflict = false;
  const mergeValue = <T,>(was: T, mine: T, theirs: T, same: (a: T, b: T) => boolean = (a, b) => a === b): T => {
    if (same(mine, was)) return theirs;
    if (same(theirs, was) || same(theirs, mine)) return mine;
    conflict = true;
    return mine;
  };
  const autoNames = mergeValue(previous.autoNames, draft.autoNames, fresh.autoNames);
  type Slot = { previous?: Rules117FactorRow; draft?: Rules117FactorRow; fresh?: Rules117FactorRow };
  const slots: Slot[] = [];
  const usedPrevious = new Set<number>();
  const usedFresh = new Set<number>();
  for (const draftRow of draft.factors) {
    const previousIndex = findFactorIndex117(previous.factors, usedPrevious, draftRow);
    const freshIndex = findFactorIndex117(fresh.factors, usedFresh, draftRow);
    if (previousIndex >= 0) usedPrevious.add(previousIndex);
    if (freshIndex >= 0) usedFresh.add(freshIndex);
    slots.push({
      previous: previousIndex >= 0 ? previous.factors[previousIndex] : undefined,
      draft: draftRow,
      fresh: freshIndex >= 0 ? fresh.factors[freshIndex] : undefined,
    });
  }
  for (let index = 0; index < fresh.factors.length; index += 1) {
    if (usedFresh.has(index)) continue;
    const freshRow = fresh.factors[index]!;
    const previousIndex = findFactorIndex117(previous.factors, usedPrevious, freshRow);
    if (previousIndex >= 0) usedPrevious.add(previousIndex);
    slots.push({
      previous: previousIndex >= 0 ? previous.factors[previousIndex] : undefined,
      fresh: freshRow,
    });
  }
  for (let index = 0; index < previous.factors.length; index += 1) {
    if (usedPrevious.has(index)) continue;
    slots.push({ previous: previous.factors[index] });
  }

  const factors: Rules117FactorRow[] = [];
  const refs: Rules117FactorConflictRef117[] = [];
  for (const slot of slots) {
    const previousRow = slot.previous;
    const draftRow = slot.draft;
    const freshRow = slot.fresh;
    if (!draftRow && freshRow) {
      factors.push({ ...freshRow });
      continue;
    }
    if (draftRow && !freshRow) {
      factors.push({ ...draftRow });
      continue;
    }
    if (!draftRow || !freshRow) {
      if (previousRow) factors.push({ ...previousRow });
      continue;
    }
    let rowConflict = false;
    const mergeField = <T,>(was: T, mine: T, theirs: T, same: (a: T, b: T) => boolean = (a, b) => a === b): T => {
      if (same(mine, was)) return theirs;
      if (same(theirs, was) || same(theirs, mine)) return mine;
      rowConflict = true;
      conflict = true;
      return mine;
    };
    const name = mergeField(
      previousRow?.name ?? '',
      draftRow.name,
      freshRow.name,
      (a, b) => sameFactorField('name', a, b),
    );
    const multiplier = mergeField(
      previousRow?.multiplier ?? '',
      draftRow.multiplier,
      freshRow.multiplier,
      (a, b) => sameFactorField('multiplier', a, b),
    );
    const id = freshRow.id ?? draftRow.id ?? previousRow?.id;
    const merged: Rules117FactorRow = { ...(id ? { id } : {}), name, multiplier };
    if (rowConflict) {
      refs.push({
        mine: factorRowKey117(merged),
        theirs: factorRowKey117(freshRow),
        row: { ...freshRow },
        mineRow: { ...merged },
      });
    }
    factors.push(merged);
  }
  return { autoNames, factors, conflict, refs };
}

function rowSignature(row: Rules117Row117): string {
  return JSON.stringify(
    Object.entries(row)
      .filter(([key, value]) => key !== 'id' && value !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
}

function mergeRow117<T extends Rules117Row117>(
  previous: T,
  draft: T,
  fresh: T,
): { row: T; conflict: boolean } {
  const keys = new Set<string>();
  for (const source of [previous, draft, fresh]) {
    for (const key of Object.keys(source)) {
      if (key !== 'id') keys.add(key);
    }
  }
  const merged: Record<string, unknown> = { id: fresh.id };
  let conflict = false;
  for (const key of keys) {
    const was = (previous as unknown as Record<string, unknown>)[key];
    const mine = (draft as unknown as Record<string, unknown>)[key];
    const theirs = (fresh as unknown as Record<string, unknown>)[key];
    let value: unknown;
    if (mine === was) value = theirs;
    else if (theirs === was || theirs === mine) value = mine;
    else {
      value = mine;
      conflict = true;
    }
    if (value !== undefined) merged[key] = value;
  }
  return { row: merged as unknown as T, conflict };
}

function rebaseRows117<T extends Rules117Row117>(
  list: Rules117RowConflictList,
  previous: readonly T[],
  draft: readonly T[],
  fresh: readonly T[],
): { rows: T[]; conflicts: Rules117FieldConflict117[] } {
  const previousById = new Map(previous.map((row) => [row.id, row]));
  const draftById = new Map(draft.map((row) => [row.id, row]));
  const freshIds = new Set(fresh.map((row) => row.id));
  const rows: T[] = [];
  const conflicts: Rules117FieldConflict117[] = [];
  const fieldOf = (id: string): Rules117ConflictField => `${list}:${id}`;

  for (const freshRow of fresh) {
    const old = previousById.get(freshRow.id);
    if (!old) {
      rows.push({ ...freshRow });
      continue;
    }
    const mine = draftById.get(freshRow.id);
    if (!mine) {
      if (rowSignature(freshRow) !== rowSignature(old)) {
        conflicts.push({ field: fieldOf(freshRow.id), theirs: freshRow.label, mine: '' });
      }
      continue;
    }
    const merged = mergeRow117(old, mine, freshRow);
    rows.push(merged.row);
    if (merged.conflict) {
      conflicts.push({ field: fieldOf(freshRow.id), theirs: freshRow.label, mine: mine.label });
    }
  }
  for (const row of draft) {
    if (freshIds.has(row.id)) continue;
    const old = previousById.get(row.id);
    if (!old) {
      rows.push({ ...row });
      continue;
    }
    if (rowSignature(row) !== rowSignature(old)) {
      rows.push({ ...row });
      conflicts.push({ field: fieldOf(row.id), theirs: '', mine: row.label });
    }
  }
  return { rows, conflicts };
}

/**
 * Conserva lo editado en este teléfono al llegar otra revisión leída. Solo lo que ambos teléfonos cambiaron a valores
 * distintos queda como pregunta del campo; el resto se rebasa sobre la revisión nueva.
 */
export function rebaseRulesDraft117(
  previous: Rules117Form,
  draft: Rules117Form,
  fresh: Rules117Form,
): Rules117Rebase117 {
  const turns = rebaseRows117('turns', previous.turns, draft.turns, fresh.turns);
  const zones = rebaseRows117('zones', previous.zones, draft.zones, fresh.zones);
  const form: Rules117Form = {
    ...draft,
    turns: turns.rows,
    zones: zones.rows,
    factors: draft.factors.map((row) => ({ ...row })),
  };
  const conflicts: Rules117FieldConflict117[] = [];
  for (const field of ['advance', 'days', 'cut', 'retain'] as const) {
    const was = previous[field];
    const mine = draft[field];
    const theirs = fresh[field];
    if (mine === was) form[field] = theirs;
    else if (theirs === was || theirs === mine) form[field] = mine;
    else {
      form[field] = mine;
      conflicts.push({ field, theirs, mine });
    }
  }
  if (draft.settle === previous.settle) form.settle = fresh.settle;
  else if (fresh.settle === previous.settle || fresh.settle === draft.settle) form.settle = draft.settle;
  else {
    form.settle = draft.settle;
    conflicts.push({ field: 'settle', theirs: String(fresh.settle), mine: String(draft.settle) });
  }
  const factorMerge = rebaseRulesFactorFields117(previous, draft, fresh);
  form.autoNames = factorMerge.autoNames;
  form.factors = factorMerge.factors;
  let carriedRefs: Rules117FactorConflictRef117[] | undefined;
  const refreshedDraftRefs = draft.factorRefs && draft.factorRefs.length > 0
    ? refreshFactorConflictRefs117(draft.factorRefs, fresh, form)
    : null;
  if (factorMerge.conflict) {
    carriedRefs = mergeFactorConflictRefs117(refreshedDraftRefs ?? [], factorMerge.refs);
    if (carriedRefs.length === 0) carriedRefs = undefined;
    conflicts.push({
      field: 'factors',
      theirs: factorSignature(fresh),
      mine: factorSignature(form),
      ...(carriedRefs ? { factorRefs: carriedRefs } : {}),
    });
  } else if (refreshedDraftRefs) {
    carriedRefs = refreshedDraftRefs;
  }
  if (carriedRefs && carriedRefs.length > 0 && factorSignature(form) !== factorSignature(fresh)) {
    form.factorRefs = carriedRefs;
  } else {
    delete form.factorRefs;
  }
  conflicts.push(...turns.conflicts, ...zones.conflicts);
  return { form, conflicts };
}

function rowOfField117(form: Rules117Form, field: Rules117ConflictField): Rules117Row117 | undefined {
  const parsed = parseRulesRowConflictField117(field);
  if (!parsed) return undefined;
  const rows: readonly Rules117Row117[] = parsed.list === 'turns' ? form.turns : form.zones;
  return rows.find((row) => row.id === parsed.id);
}

/** Valor comparable de un campo para emparejar la pregunta abierta con la revisión releída. */
export function rulesFieldConflictValue117(form: Rules117Form, field: Rules117ConflictField): string {
  if (field === 'factors') return factorSignature(form);
  if (field === 'advance' || field === 'days' || field === 'cut' || field === 'settle' || field === 'retain') {
    return String(form[field]);
  }
  const parsed = parseRulesRowConflictField117(field);
  if (!parsed) return '';
  const rows: readonly Rules117Row117[] = parsed.list === 'turns' ? form.turns : form.zones;
  return rows.find((row) => row.id === parsed.id)?.label ?? '';
}

/** Firma del campo para comparar el borrador con la revisión releída sin perder campos de la fila. */
export function rulesFieldConflictSignature117(form: Rules117Form, field: Rules117ConflictField): string {
  if (field === 'factors') return factorSignature(form);
  if (field === 'advance' || field === 'days' || field === 'cut' || field === 'settle' || field === 'retain') {
    return String(form[field]);
  }
  const row = rowOfField117(form, field);
  return row ? rowSignature(row) : '';
}

function resolveRow117<T extends Rules117Row117>(current: readonly T[], fresh: readonly T[], id: string): T[] {
  const rows = current.map((row) => ({ ...row }));
  const target = fresh.find((row) => row.id === id);
  const index = rows.findIndex((row) => row.id === id);
  if (!target) {
    if (index >= 0) rows.splice(index, 1);
    return rows;
  }
  if (index >= 0) {
    rows[index] = { ...target };
    return rows;
  }
  const freshIndex = fresh.findIndex((row) => row.id === id);
  let at = -1;
  for (let before = freshIndex - 1; before >= 0 && at < 0; before -= 1) {
    const found = rows.findIndex((row) => row.id === fresh[before]!.id);
    if (found >= 0) at = found + 1;
  }
  for (let after = freshIndex + 1; after < fresh.length && at < 0; after += 1) {
    const found = rows.findIndex((row) => row.id === fresh[after]!.id);
    if (found >= 0) at = found;
  }
  if (at < 0 || at > rows.length) at = rows.length;
  rows.splice(at, 0, { ...target });
  return rows;
}

function withoutFactorRefs117(form: Rules117Form): Rules117Form {
  if (!('factorRefs' in form)) return form;
  const { factorRefs: _factorRefs, ...rest } = form;
  return rest;
}

/** Aplica la respuesta del campo en conflicto: la otra copia o la mía. */
export function resolveRulesFieldConflict117(
  form: Rules117Form,
  field: Rules117ConflictField,
  answer: 'theirs' | 'mine',
  fresh: Rules117Form,
  factorRefs?: readonly Rules117FactorConflictRef117[],
): Rules117Form {
  if (answer !== 'theirs') return field === 'factors' ? withoutFactorRefs117(form) : form;
  if (field === 'factors') {
    const refs = factorRefs ?? form.factorRefs ?? [];
    const base = withoutFactorRefs117(form);
    if (refs.length === 0) return { ...base, autoNames: fresh.autoNames, factors: base.factors.map((row) => ({ ...row })) };
    const freshByKey = new Map(fresh.factors.map((row) => [factorRowKey117(row), row]));
    const theirsByMine = new Map(refs.map((ref) => [ref.mine, ref]));
    return {
      ...base,
      autoNames: fresh.autoNames,
      factors: base.factors.map((row) => {
        const ref = theirsByMine.get(factorRowKey117(row));
        if (!ref) return { ...row };
        const target = freshByKey.get(ref.theirs);
        if (!target) return { ...row };
        return ref.row ? { ...ref.row } : { ...target };
      }),
    };
  }
  if (field === 'advance' || field === 'days' || field === 'cut' || field === 'settle' || field === 'retain') {
    return { ...form, [field]: fresh[field] };
  }
  const parsed = parseRulesRowConflictField117(field);
  if (!parsed) return form;
  if (parsed.list === 'turns') {
    return { ...form, turns: resolveRow117(form.turns, fresh.turns, parsed.id) };
  }
  return { ...form, zones: resolveRow117(form.zones, fresh.zones, parsed.id) };
}

export interface Rules117RemovedZone117 {
  row: Rules117ZoneRow;
  index: number;
}

export interface Rules117RemovedTurn117 {
  row: Rules117ShiftRow;
  index: number;
}

/** Quita un turno del borrador guardando su fila y su posición para «Deshacer». */
export function removeTurnRow117(turns: readonly Rules117ShiftRow[], id: string): { turns: Rules117ShiftRow[]; removed: Rules117RemovedTurn117 | null } {
  const index = turns.findIndex((row) => row.id === id);
  if (index < 0) return { turns: turns.map((row) => ({ ...row })), removed: null };
  const row = turns[index]!;
  return {
    turns: turns.filter((entry) => entry.id !== id).map((entry) => ({ ...entry })),
    removed: { row: { ...row }, index },
  };
}

/** Devuelve el turno quitado con su identificador y su posición. */
export function restoreTurnRow117(turns: readonly Rules117ShiftRow[], removed: Rules117RemovedTurn117): Rules117ShiftRow[] {
  if (turns.some((row) => row.id === removed.row.id)) return turns.map((row) => ({ ...row }));
  const next = turns.map((row) => ({ ...row }));
  next.splice(Math.min(removed.index, next.length), 0, { ...removed.row });
  return next;
}

/** Quita una zona del borrador guardando su fila completa y su posición para «Deshacer». */
export function removeZoneRow117(zones: readonly Rules117ZoneRow[], id: string): { zones: Rules117ZoneRow[]; removed: Rules117RemovedZone117 | null } {
  const index = zones.findIndex((row) => row.id === id);
  if (index < 0) return { zones: zones.map((row) => ({ ...row })), removed: null };
  const row = zones[index]!;
  return {
    zones: zones.filter((entry) => entry.id !== id).map((entry) => ({ ...entry })),
    removed: { row: { ...row }, index },
  };
}

/** Devuelve la zona quitada con su identificador, su costo sugerido y su posición. */
export function restoreZoneRow117(zones: readonly Rules117ZoneRow[], removed: Rules117RemovedZone117): Rules117ZoneRow[] {
  if (zones.some((row) => row.id === removed.row.id)) return zones.map((row) => ({ ...row }));
  const next = zones.map((row) => ({ ...row }));
  next.splice(Math.min(removed.index, next.length), 0, { ...removed.row });
  return next;
}

/** Identificador estable para una fila nueva mientras la pantalla sigue abierta. */
export function newRulesRowId117(): string {
  return defaultNewId();
}

/** «Probar con 2.6, 1.8 y 1.75»: solo cambia el formulario en pantalla. */
export function applySampleFactors117(form: Rules117Form): Rules117Form {
  return {
    ...form,
    factors: form.factors.map((row, index) => ({
      ...row,
      multiplier: SAMPLE_FACTORS117[index] ?? row.multiplier,
    })),
  };
}

/** Si hay cambios sin guardar frente a la revisión leída. */
export function isRulesFormDirty117(values: Rules117Values, form: Rules117Form): boolean {
  return JSON.stringify(formFromRules117(values)) !== JSON.stringify(form);
}

/** Cuánto baja o sube el plazo de retiro y si hace falta confirmar antes de escribir. */
export function retentionChange117(values: Rules117Values, form: Rules117Form): Rules117RetentionChange117 {
  const from = values.base.retentionDays;
  const to = parseWhole(form.retain);
  return { from, to, needsConfirmation: to !== null && to < from };
}

export function retentionConfirmText117(from: number, to: number): string {
  return `El plazo de borrado de los datos de entrega baja de ${from} a ${to} días. Se borrarán los datos de entrega de los pedidos que hayan cumplido el nuevo plazo. No se pueden recuperar.`;
}

function factorLabels(form: Rules117Form, multipliers: readonly (string | null)[]): string[] {
  return Array.from({ length: RULES117_FACTOR_COUNT }, (_, index) => {
    const row = form.factors[index];
    if (form.autoNames) {
      const multiplier = multipliers[index] ?? null;
      return multiplier === null ? '' : percentLabel117(multiplier);
    }
    return row?.name.trim() ?? '';
  });
}

function applyDomainProblem(errors: RulesErrors117, problem: string): void {
  const [, field = ''] = problem.split(':');
  const add = (key: RulesField117, message: string) => {
    if (!errors[key]) errors[key] = message;
  };
  switch (field) {
    case 'depositPercent':
      add('advance', 'Escribe un anticipo entero de 0 a 100.');
      break;
    case 'leadTimeHours':
      add('days', 'Escribe días enteros, de 0 a 60.');
      break;
    case 'shifts':
    case 'noDeliveryWeekdays':
      add('turns', 'Revisa los turnos: escribe al menos uno y con hasta 120 caracteres.');
      break;
    case 'zones':
      add('zones', 'Revisa las zonas: máximo 30 y nombres de hasta 120 caracteres.');
      break;
    case 'shiftChangeCutoff':
      add('cut', 'Escribe una hora de 0 a 23.');
      break;
    case 'factors':
    case 'pricingMode':
      errors.general ??= 'Revisa los precios de referencia.';
      break;
    case 'retentionRecipientDays':
      add('retain', 'Escribe de 1 a 3650 días.');
      break;
    default:
      errors.general ??= 'Revisa las reglas: hay un valor fuera de rango.';
      break;
  }
}

function resolvedContext(values: Rules117Values, context: Rules117Context): { newId: () => string; usedShiftIds: Set<string>; today: string } {
  const used = context.usedShiftIds ?? values.usedShiftIds ?? [];
  return {
    newId: context.newId ?? defaultNewId,
    usedShiftIds: new Set(used),
    today: context.today ?? localDate(new Date()),
  };
}

function planShiftChanges(values: Rules117Values, rows: readonly Rules117ShiftRow[], context: { newId: () => string; usedShiftIds: Set<string> }): { ops: DeliveryOp[]; rules: DeliveryRules } {
  if (rows.length === 0) throw new Error('Agrega al menos un turno.');
  const base = values.base.delivery;
  let rules = applyDeliveryOps(base, []).rules;
  const oldActive = activeShifts(base);
  const oldById = new Map(shownShifts(base.shifts).map((shift) => [shift.id, shift]));
  const rowIds = new Set(rows.map((row) => row.id));
  const ops: DeliveryOp[] = [];

  for (const row of rows) {
    if (row.label.trim() === '') throw new Error('Escribe el nombre de cada turno.');
    if (row.label.length > SHORT_TEXT_MAX) throw new Error(`Usa hasta ${SHORT_TEXT_MAX} caracteres por turno.`);
    const old = oldById.get(row.id);
    if (!old) continue;
    const label = row.label.trim();
    if (old.off) {
      // «Usar la mía» sobre un turno que el otro teléfono apagó: vuelve a encenderse con este nombre.
      const onOp: DeliveryOp = { kind: 'shift-on', id: old.id };
      ops.push(onOp);
      rules = applyDeliveryOps(rules, [onOp]).rules;
      if (label !== old.label) {
        const edit = planShiftEdit(rules, old.id, { label, start: old.start, end: old.end }, 0, context.newId);
        for (const op of edit.ops) {
          ops.push(op);
          rules = applyDeliveryOps(rules, [op]).rules;
        }
      }
      continue;
    }
    if (label === old.label) continue;
    const edit = planShiftEdit(rules, old.id, { label, start: old.start, end: old.end }, 0, context.newId);
    for (const op of edit.ops) {
      ops.push(op);
      rules = applyDeliveryOps(rules, [op]).rules;
    }
  }

  for (const old of oldActive) {
    if (rowIds.has(old.id)) continue;
    const remove = planShiftRemove(rules, old.id, context.usedShiftIds.has(old.id) ? 1 : 0);
    ops.push(remove.op);
    rules = applyDeliveryOps(rules, [remove.op]).rules;
  }

  const template = oldActive[0] ?? shownShifts(base.shifts)[0];
  const start = template?.start ?? '09:00';
  const end = template?.end ?? '18:00';
  const weekdays = template && template.weekdays.length > 0
    ? [...template.weekdays].sort((a, b) => a - b)
    : template?.lastWeekdays && template.lastWeekdays.length > 0
      ? [...template.lastWeekdays].sort((a, b) => a - b)
      : [1, 2, 3, 4, 5, 6];

  for (const row of rows) {
    if (oldById.has(row.id)) continue;
    const label = row.label.trim();
    if (!label) throw new Error('Escribe el nombre de cada turno.');
    const day = weekdays[0] ?? 1;
    const plan = planShiftAdd(rules, day, { label, start, end }, row.id);
    if (plan.kind !== 'shift-add') throw new Error('No se pudo agregar el turno.');
    const addOp: DeliveryOp = { kind: 'shift-add', shift: { ...plan.shift, weekdays: [...weekdays] }, index: plan.index };
    ops.push(addOp);
    rules = applyDeliveryOps(rules, [addOp]).rules;
  }

  return { ops, rules };
}

function planZoneChanges(values: Rules117Values, rows: readonly Rules117ZoneRow[], _context: { newId: () => string }): { ops: DeliveryOp[]; rules: DeliveryRules } {
  const base = values.base.delivery;
  let rules = applyDeliveryOps(base, []).rules;
  const oldById = new Map(base.zones.map((zone) => [zone.id, zone]));
  const rowIds = new Set(rows.map((row) => row.id));
  const ops: DeliveryOp[] = [];

  for (const row of rows) {
    const trimmed = row.label.trim();
    if (!trimmed) throw new Error('Escribe el nombre de cada zona.');
    if (row.label.length > SHORT_TEXT_MAX) throw new Error(`Usa hasta ${SHORT_TEXT_MAX} caracteres por zona.`);
    const old = oldById.get(row.id);
    if (!old || old.name === trimmed) continue;
    const to = { name: trimmed, suggestedCents: old.suggestedCents };
    const was = { name: old.name, suggestedCents: old.suggestedCents };
    const op: DeliveryOp = { kind: 'zone-edit', id: old.id, to, was };
    const result = applyDeliveryOps(rules, [op]);
    if (result.conflicts.length > 0) throw new Error('Otra persona cambió esta fila. Elige cuál queda.');
    ops.push(op);
    rules = result.rules;
  }

  for (const old of base.zones) {
    if (rowIds.has(old.id)) continue;
    const remove = planZoneRemove(rules, old.id);
    ops.push(remove.op);
    rules = applyDeliveryOps(rules, [remove.op]).rules;
  }

  for (const row of rows) {
    if (oldById.has(row.id)) continue;
    const trimmed = row.label.trim();
    if (!trimmed) throw new Error('Escribe el nombre de cada zona.');
    if (rules.zones.length >= MAX_ZONES) throw new Error(`Ya tienes ${MAX_ZONES} zonas. Quita una para agregar otra.`);
    const zone: DeliveryZone = { id: row.id, name: trimmed, suggestedCents: row.suggestedCents ?? 0 };
    const op: DeliveryOp = { kind: 'zone-add', zone, index: rules.zones.length };
    const result = applyDeliveryOps(rules, [op]);
    if (result.conflicts.some((conflict) => conflict.kind === 'full')) {
      throw new Error(`Ya tienes ${MAX_ZONES} zonas. Quita una para agregar otra.`);
    }
    ops.push(op);
    rules = result.rules;
  }

  return { ops, rules };
}

/** Operaciones de fila (por id) que produce el formulario, listas para `delivery.ts`. */
export function planRulesDelivery117(values: Rules117Values, form: Rules117Form, context: Rules117Context = {}): Rules117DeliveryPlan {
  const resolved = resolvedContext(values, context);
  const shifts = planShiftChanges(values, form.turns, resolved);
  const zones = planZoneChanges(values, form.zones, resolved);
  const combined = applyDeliveryOps(values.base.delivery, [...shifts.ops, ...zones.ops]);
  if (combined.conflicts.length > 0) {
    throw new Error('Otra persona cambió esta fila. Elige cuál queda.');
  }
  return {
    shiftOps: shifts.ops,
    zoneOps: zones.ops,
    ops: [...shifts.ops, ...zones.ops],
    rules: combined.rules,
  };
}

function factorsChanged(values: Rules117Values, form: Rules117Form): boolean {
  if (form.autoNames !== values.autoNames) return true;
  for (let index = 0; index < RULES117_FACTOR_COUNT; index += 1) {
    const before = values.factors[index];
    const after = form.factors[index];
    const beforeMultiplier = parseMultiplier(before?.multiplier ?? '') ?? before?.multiplier ?? '';
    const afterMultiplier = parseMultiplier(after?.multiplier ?? '') ?? after?.multiplier ?? '';
    if (beforeMultiplier !== afterMultiplier) return true;
    if (!form.autoNames && (before?.name.trim() ?? '') !== (after?.name.trim() ?? '')) return true;
  }
  return false;
}

function nextPricing117(values: Rules117Values, form: Rules117Form, newId: () => string): WorkshopPricing {
  const original = values.base.pricing;
  const sorted = [...original.prices].sort(baseFirstPrice);
  const rows = Array.from({ length: RULES117_FACTOR_COUNT }, (_, index) => {
    const row = form.factors[index];
    const multiplier = parseMultiplier(row?.multiplier ?? '') ?? row?.multiplier ?? '';
    const label = form.autoNames ? percentLabel117(multiplier) : row?.name.trim() ?? '';
    return { multiplier, label };
  });
  const baseIndex = sorted.findIndex((price) => price.isBase);
  const baseMultiplier = rows[baseIndex >= 0 && baseIndex < RULES117_FACTOR_COUNT ? baseIndex : 0]?.multiplier ?? '1';
  const updated = new Map<string, WorkshopPrice>();
  const created: WorkshopPrice[] = [];
  const autoNamesChanged = form.autoNames !== values.autoNames;

  for (let index = 0; index < RULES117_FACTOR_COUNT; index += 1) {
    const row = rows[index]!;
    const existing = sorted[index];
    const before = values.factors[index];
    const after = form.factors[index];
    const beforeMultiplier = parseMultiplier(before?.multiplier ?? '') ?? before?.multiplier ?? '';
    const afterMultiplier = parseMultiplier(after?.multiplier ?? '') ?? after?.multiplier ?? '';
    const multiplierChanged = beforeMultiplier !== afterMultiplier;
    const nameChanged = (before?.name.trim() ?? '') !== (after?.name.trim() ?? '');
    const labelChanged = autoNamesChanged || multiplierChanged || (!form.autoNames && nameChanged);
    const derived = isMultiplier(baseMultiplier) && isMultiplier(row.multiplier)
      ? percentOfFactor(baseMultiplier, row.multiplier)
      : '100';
    const percent = existing && isPercent(existing.percent) && isMultiplier(baseMultiplier)
      && factorFromPercent(baseMultiplier, existing.percent) !== null
      ? existing.percent
      : isPercent(derived) ? derived : '100';
    if (existing) {
      const changed = labelChanged || multiplierChanged;
      if (!changed) {
        updated.set(existing.id, existing);
        continue;
      }
      const next: WorkshopPrice = { ...existing };
      if (labelChanged) next.label = row.label;
      if (multiplierChanged) next.multiplier = row.multiplier;
      next.percent = percent;
      next.isPromo = existing.isPromo;
      updated.set(existing.id, next);
    } else {
      created.push({
        id: newId(),
        label: row.label,
        multiplier: row.multiplier,
        isBase: sorted.length === 0 && index === 0,
        percent,
        isPromo: false,
      });
    }
  }

  const prices = original.prices.map((price) => updated.get(price.id) ?? price);
  prices.push(...created);
  return { mode: 'independent', prices };
}

/** Un nombre repetido solo invalida la fila nueva o renombrada; dos repetidos ya guardados no bloquean otros campos. */
function repeatedRowErrors117(
  rows: readonly Rules117Row117[],
  previous: readonly Rules117Row117[] | undefined,
  message: string,
): Record<string, string> {
  const counts = new Map<string, number>();
  for (const row of rows) {
    if (row.label.trim() === '') continue;
    const key = normalizeName(row.label);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const previousById = new Map((previous ?? []).map((row) => [row.id, row]));
  const result: Record<string, string> = {};
  for (const row of rows) {
    if (row.label.trim() === '' || row.label.length > SHORT_TEXT_MAX) continue;
    const key = normalizeName(row.label);
    if ((counts.get(key) ?? 0) < 2) continue;
    const base = previousById.get(row.id);
    const changed = !previous || !base || normalizeName(base.label) !== key;
    if (changed) result[row.id] = message;
  }
  return result;
}

/** Valida cada campo con los bordes del dominio; devuelve el error en el campo que le toca. */
export function validateRules117(values: Rules117Values, form: Rules117Form = values, context: Rules117Context = {}): Rules117Validation {
  const errors: RulesErrors117 = {};
  const advance = parseWhole(form.advance);
  if (advance === null || advance < 0 || advance > 100) errors.advance = 'Escribe un anticipo entero de 0 a 100.';
  const days = parseWhole(form.days);
  if (days === null || days < 0) errors.days = 'Escribe días de anticipación enteros, 0 o más.';
  const cut = parseWhole(form.cut);
  if (cut === null || cut < 0 || cut > 23) errors.cut = 'Escribe una hora de 0 a 23.';
  const retain = parseWhole(form.retain);
  if (retain === null || retain < 1) errors.retain = 'Escribe al menos 1 día.';

  const rowErrors: Record<string, string> = {};
  if (form.turns.length === 0) {
    errors.turns = 'Agrega al menos un turno.';
  } else {
    for (const row of form.turns) {
      const clean = row.label.trim();
      if (clean === '') {
        rowErrors[`turns:${row.id}`] ??= 'Escribe el nombre de cada turno.';
        continue;
      }
      if (row.label.length > SHORT_TEXT_MAX) {
        rowErrors[`turns:${row.id}`] ??= `Usa hasta ${SHORT_TEXT_MAX} caracteres por turno.`;
      }
    }
    for (const [id, message] of Object.entries(repeatedRowErrors117(form.turns, values.turns, 'Ya existe un turno con ese nombre.'))) {
      rowErrors[`turns:${id}`] ??= message;
    }
    const turnError = Object.entries(rowErrors).find(([key]) => key.startsWith('turns:'));
    if (turnError) errors.turns = turnError[1];
  }

  for (const row of form.zones) {
    const clean = row.label.trim();
    if (clean === '') {
      rowErrors[`zones:${row.id}`] ??= 'Escribe el nombre de cada zona.';
      continue;
    }
    if (row.label.length > SHORT_TEXT_MAX) {
      rowErrors[`zones:${row.id}`] ??= `Usa hasta ${SHORT_TEXT_MAX} caracteres por zona.`;
    }
  }
  for (const [id, message] of Object.entries(repeatedRowErrors117(form.zones, values.zones, 'Ya existe una zona con ese nombre.'))) {
    rowErrors[`zones:${id}`] ??= message;
  }
  const zoneError = Object.entries(rowErrors).find(([key]) => key.startsWith('zones:'));
  if (zoneError) errors.zones = zoneError[1];

  const multipliers: (string | null)[] = Array.from({ length: RULES117_FACTOR_COUNT }, () => null);
  for (let index = 0; index < RULES117_FACTOR_COUNT; index += 1) {
    const row = form.factors[index];
    const value = parseMultiplier(row?.multiplier ?? '');
    multipliers[index] = value;
    if (value === null) errors[`f${index}` as RulesField117] = 'Escribe un número mayor que cero, como 2.6.';
  }
  const labels = factorLabels(form, multipliers);
  for (let index = 0; index < RULES117_FACTOR_COUNT; index += 1) {
    const label = labels[index] ?? '';
    if (!form.autoNames && label === '') errors[`name${index}` as RulesField117] = `Escribe el nombre del precio ${index + 1}.`;
    else if (label.length > SHORT_TEXT_MAX) errors[`name${index}` as RulesField117] = `Usa hasta ${SHORT_TEXT_MAX} caracteres en el nombre.`;
  }
  const seenLabels = new Set<string>();
  for (let index = 0; index < RULES117_FACTOR_COUNT; index += 1) {
    const label = labels[index] ?? '';
    if (label === '') continue;
    const key = normalizeName(label);
    if (seenLabels.has(key)) {
      if (!errors[`name${index}` as RulesField117]) errors[`name${index}` as RulesField117] = `Ya hay un precio con el nombre «${label}».`;
    } else {
      seenLabels.add(key);
    }
  }

  const resolved = resolvedContext(values, context);
  const today = resolved.today;
  const candidate: Fields = { ...values.base.fields };
  if (!errors.advance && advance !== null) candidate.depositPercent = advance;
  if (!errors.days && days !== null) candidate.leadTimeHours = days * 24;
  if (!errors.cut && cut !== null) candidate.shiftChangeCutoff = `${String(cut).padStart(2, '0')}:00`;
  candidate.settleBeforeShipping = form.settle;
  if (!errors.retain && retain !== null) candidate.retentionRecipientDays = retain;

  if (!errors.turns) {
    try {
      const shifts = planShiftChanges(values, form.turns, resolved);
      const fields = deliveryFields(shifts.rules, today);
      if (fields.shifts !== undefined) candidate.shifts = fields.shifts;
      if (fields.noDeliveryWeekdays !== undefined) candidate.noDeliveryWeekdays = fields.noDeliveryWeekdays;
    } catch (error) {
      errors.turns = errorMessage(error);
    }
  }
  if (!errors.zones) {
    try {
      const zones = planZoneChanges(values, form.zones, resolved);
      const fields = deliveryFields(zones.rules, today);
      if (fields.zones !== undefined) candidate.zones = fields.zones;
    } catch (error) {
      errors.zones = errorMessage(error);
    }
  }
  if (multipliers.every((value) => value !== null)) {
    const pricing = nextPricing117(values, form, resolved.newId);
    candidate.factors = JSON.stringify(pricing.prices);
    candidate.pricingMode = pricing.mode;
  }

  const problem = validateRecord('setting', candidate);
  if (problem) applyDomainProblem(errors, problem);
  return { valid: Object.keys(errors).length === 0, errors };
}

/** Errores que pertenecen a una fila concreta (vacía, larga o repetida), para no marcar todas si el error es de la lista. */
export function rowErrorsRules117(
  form: Rules117Form,
  errors: RulesErrors117,
  previous?: Pick<Rules117Form, 'turns' | 'zones'>,
): Record<string, string> {
  const rowErrors: Record<string, string> = {};
  if (errors.turns) {
    let found = false;
    for (const row of form.turns) {
      if (row.label.trim() !== '') continue;
      rowErrors[`turns:${row.id}`] = 'Escribe el nombre de cada turno.';
      found = true;
    }
    if (!found) {
      for (const row of form.turns) {
        if (row.label.length <= SHORT_TEXT_MAX) continue;
        rowErrors[`turns:${row.id}`] = `Usa hasta ${SHORT_TEXT_MAX} caracteres por turno.`;
        found = true;
      }
    }
    if (!found) {
      for (const [id, message] of Object.entries(repeatedRowErrors117(form.turns, previous?.turns, 'Ya existe un turno con ese nombre.'))) {
        rowErrors[`turns:${id}`] = message;
      }
    }
  }
  if (errors.zones) {
    let found = false;
    for (const row of form.zones) {
      if (row.label.trim() !== '') continue;
      rowErrors[`zones:${row.id}`] = 'Escribe el nombre de cada zona.';
      found = true;
    }
    if (!found) {
      for (const row of form.zones) {
        if (row.label.length <= SHORT_TEXT_MAX) continue;
        rowErrors[`zones:${row.id}`] = `Usa hasta ${SHORT_TEXT_MAX} caracteres por zona.`;
        found = true;
      }
    }
    if (!found) {
      for (const [id, message] of Object.entries(repeatedRowErrors117(form.zones, previous?.zones, 'Ya existe una zona con ese nombre.'))) {
        rowErrors[`zones:${id}`] = message;
      }
    }
  }
  return rowErrors;
}

/** Campos escalares de `setting` que no viajan por operaciones de fila. */
export function buildRulesScalarPatch117(values: Rules117Values, form: Rules117Form, context: Rules117Context = {}): Fields {
  const patch: Fields = {};
  const base = values.base.fields;
  const advance = parseWhole(form.advance);
  if (advance !== null && advance !== base.depositPercent) patch.depositPercent = advance;
  const days = parseWhole(form.days);
  if (days !== null) {
    const shownDays = Math.ceil(values.base.leadTimeHours / 24);
    if (days !== shownDays) patch.leadTimeHours = days * 24;
  }
  const cut = parseWhole(form.cut);
  if (cut !== null && String(cut) !== readCutoff(base.shiftChangeCutoff)) {
    patch.shiftChangeCutoff = `${String(cut).padStart(2, '0')}:00`;
  }
  if (form.settle !== base.settleBeforeShipping) patch.settleBeforeShipping = form.settle;
  const retain = parseWhole(form.retain);
  if (retain !== null && retain !== base.retentionRecipientDays) patch.retentionRecipientDays = retain;

  const resolved = resolvedContext(values, context);
  if (factorsChanged(values, form)) {
    const pricing = nextPricing117(values, form, resolved.newId);
    patch.factors = JSON.stringify(pricing.prices);
    patch.pricingMode = pricing.mode;
  }
  return patch;
}

/** Arma el parche mínimo de `setting`: solo lo que cambió frente a la revisión leída. */
export function buildRulesPatch117(values: Rules117Values, form: Rules117Form, context: Rules117Context = {}): Fields {
  const patch = buildRulesScalarPatch117(values, form, context);
  const base = values.base.fields;
  const resolved = resolvedContext(values, context);
  const plan = planRulesDelivery117(values, form, context);
  if (plan.shiftOps.length > 0) {
    const fields = deliveryFields(plan.rules, resolved.today);
    if (fields.shifts !== undefined && fields.shifts !== base.shifts) patch.shifts = fields.shifts;
    if (fields.noDeliveryWeekdays !== undefined && fields.noDeliveryWeekdays !== base.noDeliveryWeekdays) {
      patch.noDeliveryWeekdays = fields.noDeliveryWeekdays;
    }
  }
  if (plan.zoneOps.length > 0) {
    const fields = deliveryFields(plan.rules, resolved.today);
    if (fields.zones !== undefined && fields.zones !== base.zones) patch.zones = fields.zones;
  }
  return patch;
}

/** El ejemplo de «Probar con 2.6, 1.8 y 1.75»: solo llena las filas en pantalla, no guarda nada. */
export const SAMPLE_FACTORS117 = SAMPLE_MULTIPLIERS;
