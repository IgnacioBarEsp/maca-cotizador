// Product data dictionary (docs/residencia/10-data-model.md, D-044). The Worker validates the resulting record of
// every operation with these rules and the app validates before writing to its outbox, so both sides share one code.
// setting, material and model since build-product-base-and-catalog; client and quote since build-quoter. Order and
// payment keep the spike validation until their change.

import { normalizePhone, type EntityName, type FieldValue, type Fields, type OperationKind } from '../protocol/types';
import { CLIENT_CHANNELS, QUOTE_ENTRIES, QUOTE_STATUSES, inconsistentNumbers, reasonRequired, type QuoteReference, type QuoteSnapshotLine } from './quote';

export const SHORT_TEXT_MAX = 120;
export const NOTE_MAX = 500;
export const JSON_FIELD_MAX_BYTES = 16 * 1024;
export const RECORD_MAX_BYTES = 32 * 1024;
export const LIST_MAX_ITEMS = 60;

export const MATERIAL_KINDS = ['flor', 'surtido', 'follaje', 'insumo', 'adicional'] as const;
export const RECIPE_UNITS = ['tallo', 'pieza', 'varita', 'manojo', 'pliego', 'cuadro', 'metro', 'paquete'] as const;
export const MEASURES = ['unidad', 'paquete'] as const;

/** Entities whose records this dictionary validates field by field. */
export const DICTIONARY_ENTITIES: readonly EntityName[] = ['setting', 'material', 'model', 'client', 'quote'];

/** Fields that never change after the record is created (10-data-model §3). */
export const COMMON_IMMUTABLE = ['createdBy', 'createdAt'] as const;
const ENTITY_IMMUTABLE: Partial<Record<EntityName, readonly string[]>> = { quote: ['entry'] };

/** Fields only the server or the retention process writes; a device operation that sets them is refused. */
export const SERVER_ONLY_FIELDS: Partial<Record<EntityName, readonly string[]>> = {
  client: ['mergedInto', 'anonymizedAt'],
  quote: ['anonymizedAt'],
};

type Check = (value: FieldValue, fields: Fields) => string | null;

interface FieldRule {
  required: boolean;
  check: Check;
}

const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
const LOCAL_DATE = /^\d{4}-\d{2}-\d{2}$/;
const LOCAL_TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const ID = /^[A-Za-z0-9_-]{1,64}$/;

function decimalPattern(places: number): RegExp {
  return new RegExp(`^\\d{1,9}(?:\\.\\d{1,${places}})?$`);
}

function isPositiveDecimal(text: string): boolean {
  return /[1-9]/.test(text);
}

const text = (max: number): Check => (value) =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= max ? null : 'texto';

const oneOf = (allowed: readonly string[]): Check => (value) =>
  typeof value === 'string' && allowed.includes(value) ? null : 'enumeración';

const integer = (min: number, max = Number.MAX_SAFE_INTEGER): Check => (value) =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? null : 'entero';

const bool: Check = (value) => (typeof value === 'boolean' ? null : 'booleano');

const instant: Check = (value) => (typeof value === 'string' && ISO_INSTANT.test(value) ? null : 'instante');

const localTime: Check = (value) => (typeof value === 'string' && LOCAL_TIME.test(value) ? null : 'hora');

const localDate: Check = (value) => (typeof value === 'string' && LOCAL_DATE.test(value) ? null : 'fecha');

const id: Check = (value) => (typeof value === 'string' && ID.test(value) ? null : 'id');

/** E.164 as `normalizePhone` writes it: + and 8 to 15 digits (10-data-model §4.4). */
const phone: Check = (value) =>
  typeof value === 'string' && /^\+[1-9]\d{7,14}$/.test(value) && normalizePhone(value) === value ? null : 'telefono';

const factorText: Check = (value) => (typeof value === 'string' && /^-?\d+\.\d{4}$/.test(value) ? null : 'decimal');

/** A JSON list stored as text, at most 16 KB and LIST_MAX_ITEMS items, whose items pass `item`. */
const jsonList = (item: (entry: unknown) => boolean, minItems = 0, maxItems = LIST_MAX_ITEMS, whole?: (items: unknown[]) => boolean): Check =>
  (value) => {
    if (typeof value !== 'string') return 'json';
    if (new TextEncoder().encode(value).length > JSON_FIELD_MAX_BYTES) return 'tamaño';
    let parsed: unknown;
    try {
      parsed = JSON.parse(value);
    } catch {
      return 'json';
    }
    if (!Array.isArray(parsed) || parsed.length < minItems || parsed.length > maxItems) return 'lista';
    if (!parsed.every(item)) return 'elemento';
    if (whole && !whole(parsed)) return 'lista';
    return null;
  };

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isShortText = (value: unknown, max = SHORT_TEXT_MAX): boolean => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
const isId = (value: unknown): boolean => typeof value === 'string' && ID.test(value);

const isFactor = (entry: unknown): boolean =>
  isObject(entry) && isId(entry.id) && isShortText(entry.label) && typeof entry.multiplier === 'string'
  && decimalPattern(4).test(entry.multiplier) && isPositiveDecimal(entry.multiplier) && typeof entry.isBase === 'boolean';

const isShift = (entry: unknown): boolean =>
  isObject(entry) && isId(entry.id) && isShortText(entry.label) && typeof entry.start === 'string' && LOCAL_TIME.test(entry.start)
  && typeof entry.end === 'string' && LOCAL_TIME.test(entry.end) && Array.isArray(entry.weekdays)
  && entry.weekdays.every((day) => Number.isInteger(day) && (day as number) >= 0 && (day as number) <= 6);

const isZone = (entry: unknown): boolean =>
  isObject(entry) && isId(entry.id) && isShortText(entry.name) && Number.isInteger(entry.suggestedCents) && (entry.suggestedCents as number) >= 0;

const isRecipeLine = (entry: unknown): boolean =>
  isObject(entry) && isId(entry.materialId) && typeof entry.measure === 'string' && (MEASURES as readonly string[]).includes(entry.measure)
  && typeof entry.qty === 'string' && decimalPattern(3).test(entry.qty) && isPositiveDecimal(entry.qty)
  && Array.isArray(entry.alternatives) && entry.alternatives.length <= 10 && entry.alternatives.every(isId)
  && (entry.note === undefined || entry.note === null || (typeof entry.note === 'string' && entry.note.length <= SHORT_TEXT_MAX));

const isVariant = (entry: unknown): boolean =>
  isObject(entry) && isId(entry.id) && isShortText(entry.label) && typeof entry.multiplier === 'string'
  && decimalPattern(4).test(entry.multiplier) && isPositiveDecimal(entry.multiplier);

const isQuoteLine = (entry: unknown): boolean => {
  if (!isObject(entry) || typeof entry.applyFactor !== 'boolean') return false;
  if (entry.type === 'ajuste') return isShortText(entry.label) && Number.isInteger(entry.amountCents) && (entry.amountCents as number) >= 0;
  return entry.type === 'material' && isId(entry.materialId) && isShortText(entry.name)
    && typeof entry.kind === 'string' && (MATERIAL_KINDS as readonly string[]).includes(entry.kind)
    && typeof entry.recipeUnit === 'string' && (RECIPE_UNITS as readonly string[]).includes(entry.recipeUnit)
    && typeof entry.measure === 'string' && (MEASURES as readonly string[]).includes(entry.measure)
    && typeof entry.qty === 'string' && decimalPattern(7).test(entry.qty) && isPositiveDecimal(entry.qty)
    && Number.isInteger(entry.packagePriceCents) && (entry.packagePriceCents as number) >= 0
    && Number.isInteger(entry.unitsPerPackage) && (entry.unitsPerPackage as number) >= 1 && (entry.unitsPerPackage as number) <= 100_000
    && typeof entry.seasonApplied === 'boolean'
    && (entry.otherPriceCents === undefined || entry.otherPriceCents === null
      || (Number.isSafeInteger(entry.otherPriceCents) && (entry.otherPriceCents as number) >= 0))
    && (entry.note === undefined || entry.note === null || (typeof entry.note === 'string' && entry.note.length <= SHORT_TEXT_MAX));
};

const isReference = (entry: unknown): boolean =>
  isObject(entry) && isId(entry.factorId) && isShortText(entry.label) && typeof entry.multiplier === 'string'
  && decimalPattern(4).test(entry.multiplier) && isPositiveDecimal(entry.multiplier)
  && Number.isInteger(entry.priceCents) && (entry.priceCents as number) >= 0;

const uniqueFactorIds = (items: unknown[]): boolean => new Set(items.map((item) => (isObject(item) ? item.factorId : undefined))).size === items.length;

const exactlyOneBase = (items: unknown[]): boolean => items.filter((item) => isObject(item) && item.isBase === true).length === 1;

const uniqueIds = (items: unknown[]): boolean => new Set(items.map((item) => (isObject(item) ? item.id : undefined))).size === items.length;

const req = (check: Check): FieldRule => ({ required: true, check });
const opt = (check: Check): FieldRule => ({ required: false, check });

const common: Record<string, FieldRule> = {
  createdBy: req(text(SHORT_TEXT_MAX)),
  createdAt: req(instant),
};

const RULES: Partial<Record<EntityName, Record<string, FieldRule>>> = {
  setting: {
    ...common,
    factors: req(jsonList(isFactor, 1, 10, (items) => exactlyOneBase(items) && uniqueIds(items))),
    depositPercent: req(integer(0, 100)),
    leadTimeHours: req(integer(0, 24 * 60)),
    shifts: req(jsonList(isShift, 1, 10, uniqueIds)),
    noDeliveryWeekdays: opt(jsonList((day) => Number.isInteger(day) && (day as number) >= 0 && (day as number) <= 6, 0, 7)),
    noDeliveryDates: opt(jsonList((date) => typeof date === 'string' && LOCAL_DATE.test(date), 0, 60)),
    specialDates: opt(jsonList((entry) => isObject(entry) && typeof entry.date === 'string' && LOCAL_DATE.test(entry.date) && isShortText(entry.label), 0, 60)),
    shiftChangeCutoff: opt(localTime),
    cancelWindowHours: req(integer(0, 24 * 60)),
    settleBeforeShipping: req(bool),
    zones: opt(jsonList(isZone, 0, 30, uniqueIds)),
    retentionClientMonths: req(integer(1, 240)),
    retentionRecipientDays: req(integer(1, 3650)),
    retentionOpenQuoteDays: req(integer(1, 3650)),
    quoteValidDays: opt(integer(1, 60)),
  },
  material: {
    ...common,
    name: req(text(SHORT_TEXT_MAX)),
    kind: req(oneOf(MATERIAL_KINDS)),
    synonyms: opt(jsonList((entry) => isShortText(entry), 0, 20)),
    recipeUnit: req(oneOf(RECIPE_UNITS)),
    packagePriceCents: req(integer(0)),
    unitsPerPackage: req(integer(1, 100_000)),
    seasonPriceCents: opt(integer(0)),
    applyFactor: req(bool),
    active: req(bool),
    notes: opt(text(NOTE_MAX)),
  },
  model: {
    ...common,
    name: req(text(SHORT_TEXT_MAX)),
    description: opt(text(NOTE_MAX)),
    technique: opt(text(SHORT_TEXT_MAX)),
    wrapping: opt(text(SHORT_TEXT_MAX)),
    prepMinutes: opt(integer(0, 24 * 60)),
    photoKey: opt(text(200)),
    recipe: req(jsonList(isRecipeLine, 1, LIST_MAX_ITEMS)),
    variants: opt(jsonList(isVariant, 0, 10, uniqueIds)),
    active: req(bool),
  },
  client: {
    ...common,
    name: req(text(SHORT_TEXT_MAX)),
    phone: opt(phone),
    channel: req(oneOf(CLIENT_CHANNELS)),
    notes: opt(text(NOTE_MAX)),
    mergedInto: opt(id),
    anonymizedAt: opt(instant),
  },
  quote: {
    ...common,
    clientId: opt(id),
    entry: req(oneOf(QUOTE_ENTRIES)),
    modelId: opt(id),
    variantId: opt(id),
    title: req(text(SHORT_TEXT_MAX)),
    lines: req(jsonList(isQuoteLine, 1, LIST_MAX_ITEMS)),
    useSeasonPrices: req(bool),
    costCents: req(integer(0)),
    references: req(jsonList(isReference, 1, 10, uniqueFactorIds)),
    budgetCents: opt(integer(0)),
    finalPriceCents: opt(integer(0)),
    effectiveFactor: opt(factorText),
    finalReason: opt(text(NOTE_MAX)),
    status: req(oneOf(QUOTE_STATUSES)),
    optionGroupId: opt(id),
    imageKeys: opt(jsonList((entry) => typeof entry === 'string' && /^[0-9a-f]{32}$/.test(entry), 0, 3)),
    shareImage: req(bool),
    shareDescription: opt(text(NOTE_MAX)),
    shareDepositPercent: opt(integer(0, 100)),
    sharePhotoKey: opt((value) => (typeof value === 'string' && /^[0-9a-f]{32}$/.test(value) ? null : 'llave')),
    sentAt: opt(instant),
    acceptedAt: opt(instant),
    closedAt: opt(instant),
    validUntil: opt(localDate),
    anonymizedAt: opt(instant),
  },
};

/** Rules over the whole record, after every field passed (build-quoter design, decision 3). */
const WHOLE: Partial<Record<EntityName, (fields: Fields) => string | null>> = {
  quote: (fields) => {
    const lines = JSON.parse(fields.lines as string) as QuoteSnapshotLine[];
    const references = JSON.parse(fields.references as string) as QuoteReference[];
    const finalPriceCents = typeof fields.finalPriceCents === 'number' ? fields.finalPriceCents : null;
    const effectiveFactor = typeof fields.effectiveFactor === 'string' ? fields.effectiveFactor : null;
    const wrong = inconsistentNumbers({ lines, references, costCents: fields.costCents as number, finalPriceCents, effectiveFactor });
    if (wrong) return `bad_fields:${wrong}:calculo`;
    const status = fields.status as string;
    if (status !== 'borrador' && status !== 'cancelada' && finalPriceCents === null) return 'bad_fields:finalPriceCents:obligatorio';
    if ((status === 'enviada' || (status === 'aceptada' && fields.entry !== 'mostrador')) && !fields.clientId) return 'bad_fields:clientId:obligatorio';
    if (status === 'enviada' && !fields.sentAt) return 'bad_fields:sentAt:obligatorio';
    const reason = typeof fields.finalReason === 'string' ? fields.finalReason.trim() : '';
    const confirmedPrice = status !== 'borrador' && (status !== 'cancelada' || Boolean(fields.sentAt));
    if (confirmedPrice && finalPriceCents !== null && !reason && reasonRequired(lines, references, finalPriceCents)) {
      return 'bad_fields:finalReason:obligatorio';
    }
    return null;
  },
};

/** Operation kinds a device may send for each dictionary entity (10-data-model §3). */
const ALLOWED_KINDS: Partial<Record<EntityName, readonly OperationKind[]>> = {
  setting: ['update'],
  material: ['create', 'update', 'delete'],
  model: ['create', 'update', 'delete'],
  client: ['create', 'update', 'delete', 'accept_merge'],
  quote: ['create', 'update', 'delete'],
};

export function isDictionaryEntity(entity: EntityName): boolean {
  return DICTIONARY_ENTITIES.includes(entity);
}

export function kindAllowed(entity: EntityName, kind: OperationKind): boolean {
  const allowed = ALLOWED_KINDS[entity];
  return allowed ? allowed.includes(kind) : true;
}

/**
 * Validates a whole record (the result after merging an update). Returns null when valid, or a reason such as
 * `bad_fields:name:texto`. A deleted record (tombstone) is not validated.
 */
export function validateRecord(entity: EntityName, fields: Fields): string | null {
  const rules = RULES[entity];
  if (!rules) return null;
  if (new TextEncoder().encode(JSON.stringify(fields)).length > RECORD_MAX_BYTES) return 'bad_fields:registro:tamaño';
  for (const key of Object.keys(fields)) {
    // Own keys only: "constructor" or "__proto__" must not pass as known fields through Object.prototype.
    if (!Object.hasOwn(rules, key)) return `bad_fields:${key}:desconocido`;
  }
  for (const [key, rule] of Object.entries(rules)) {
    const value = fields[key];
    if (value === undefined || value === null) {
      if (rule.required) return `bad_fields:${key}:obligatorio`;
      continue;
    }
    const problem = rule.check(value, fields);
    if (problem) return `bad_fields:${key}:${problem}`;
  }
  return WHOLE[entity]?.(fields) ?? null;
}

/** The first field only the server writes that a device operation sets, or null. */
export function serverOnlyField(entity: EntityName, patch: Fields): string | null {
  for (const key of SERVER_ONLY_FIELDS[entity] ?? []) {
    if (Object.hasOwn(patch, key)) return key;
  }
  return null;
}

/** Returns the first immutable field that an update tries to change, or null. */
export function changedImmutableField(entity: EntityName, before: Fields, patch: Fields): string | null {
  if (!isDictionaryEntity(entity)) return null;
  for (const key of [...COMMON_IMMUTABLE, ...(ENTITY_IMMUTABLE[entity] ?? [])]) {
    if (Object.hasOwn(patch, key) && patch[key] !== before[key]) return key;
  }
  return null;
}
