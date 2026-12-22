// Product data dictionary (docs/residencia/10-data-model.md, D-044). The Worker validates the resulting record of
// every operation with these rules and the app validates before writing to its outbox, so both sides share one code.

import {readAnswer117} from './answer117';
import {readStock541} from './shelf117';
import {readStockAliases117} from './stock-aliases117';
import {readDates547} from './dates117';
import {readBooking117} from './booking-fields117';
import type { EntityName, FieldValue, Fields, OperationKind } from '../protocol/types';
import { CLIENT_CHANNELS, QUOTE_ENTRIES, QUOTE_STATUSES, clientChannelRequiresPhone, inconsistentNumbers, type QuoteReference, type QuoteSnapshotLine } from './quote';
import { CANCEL_OUTCOMES, DELIVERY_MODES, ORDER_ORIGINS, ORDER_STATES, PAYMENT_METHODS, deliveriesOf, orderTransition, type DeliveryMode, type StateChange } from './order';
import { MAX_SHIFTS, MAX_STORED_SHIFTS, shownShifts } from './delivery';
import { isValidPresentation, MAX_UNITS_PER_PACKAGE, RECIPE_UNITS } from './material-presentations';
import { isValidPresentationBin } from './presentation-bin117';
import { parseSizes118, sizes118Problem } from './sizes118';
export { RECIPE_UNITS };
import { REFERENCE_PHOTO_LIMIT, REFERENCE_PHOTO_NOTE_LIMIT } from './reference-photos';
import { MAX_PRICES, PRICING_MODES, factorFromPercent, isMultiplier, isPercent, isPricingMode, type WorkshopPrice } from './workshop-pricing';
import { checkModelPage117, checkPagePosts117, checkSettingPage117 } from './page117';
import {
  checkCalendarMetaVersion118,
  checkCalendarRemovedAnnual118,
  checkPageMetaReviews118,
  checkPageMetaVersion118,
  checkPageReviewMetaId118,
} from './sidecars118';
import { PAYMENT_CLOSE_RESULTS, PAYMENT_ISSUES, paymentChecks117Check } from './payment-review';
import { readTrack117, TRACK_CODE_ALPHABET117, TRACK_CODE_LENGTH117 } from './tracking117';
import { checkQuoteDiscountEntries118, checkQuoteDiscountVersion118 } from './discount-sidecar118';
import { instagramHandle117, parseClientPortrait117 } from './client-portrait117';
import { NOTE_MAX, SHORT_TEXT_MAX } from './text-limits';

export { NOTE_MAX, SHORT_TEXT_MAX } from './text-limits';
export const JSON_FIELD_MAX_BYTES = 16 * 1024;
export const RECORD_MAX_BYTES = 32 * 1024;
export const LIST_MAX_ITEMS = 60;

export const MATERIAL_KINDS = ['flor', 'surtido', 'follaje', 'insumo', 'adicional'] as const;
export const MEASURES = ['unidad', 'paquete'] as const;

/** Entities whose records this dictionary validates field by field. */
export const DICTIONARY_ENTITIES: readonly EntityName[] = [
  'setting',
  'material',
  'model',
  'client',
  'quote',
  'quoteMarks118',
  'quoteDiscount118',
  'orderMarks118',
  'retentionPolicy118',
  'retentionAction118',
  'retentionAudit118',
  'order',
  'payment',
  'redemption',
  'calendarMeta118',
  'pageMeta118',
];
/** Fields that never change after the record is created (10-data-model §3). */
export const COMMON_IMMUTABLE = ['createdBy', 'createdAt'] as const;
const ENTITY_IMMUTABLE: Partial<Record<EntityName, readonly string[]>> = {
  quote: ['entry'],
  quoteMarks118: ['quoteId'],
  quoteDiscount118: ['quoteId'],
  orderMarks118: ['orderId'],
  order: ['quoteId', 'folio', 'origin', 'counterReversal117'],
  // #609: mergedInto117 sólo lo escribe el Worker de unión; sync normal no lo crea ni lo cambia.
  material: ['seedDigest', 'mergedInto117'],
  model: ['seedDigest'],
};

/** Fields only the server or the retention process writes; a device operation that sets them is refused. */
export const SERVER_ONLY_FIELDS: Partial<Record<EntityName, readonly string[]>> = {
  setting: ['stockAliases117'],
  material: ['mergedInto117'],
  client: ['mergedInto', 'anonymizedAt'],
  quote: ['anonymizedAt'],
  order: ['folioReview', 'anonymizedAt', 'counterReversal117', 'trackCode117', 'trackSince117'],
};

/**
 * Personal fields that the retention clears (10-data-model §6, D-019, D-029). A required one stops being required once
 * the record has `anonymizedAt`. The receiver inside `deliveryHistory` is cleared with them, and the free text of
 * reasons in `stateHistory` and `ruleOverrides` becomes a fixed indicator (anonymizeFields). A quote clears its draft
 * together with its `discard117` mark so the anonymous record stays valid and cannot be listed or restored.
 */
export const PERSONAL_FIELDS: Partial<Record<EntityName, readonly string[]>> = {
  client: ['name', 'phone', 'notes', 'portrait117', 'instagramHandle117'],
  quote: ['imageKeys', 'imageNotes', 'draft117', 'discard117', 'sent117', 'answer117', 'counterSale117'],
  order: [
    'address', 'addressRefs', 'recipientName', 'recipientPhone', 'cardMessage', 'receiverName', 'receiverRelation',
    'imageKeys', 'imageNotes', 'deliveryJob117', 'deliveryDriver117', 'deliveryReason117', 'booking117', 'buyer',
  ],
};

/**
 * Every field that holds image keys of KV (#268): a single key, or a JSON list of keys. The retention deletes an image
 * only when no live record holds its key in any of them, so a new draft that reuses a photo keeps it.
 */
export const IMAGE_KEY_FIELDS = { single: ['photoKey', 'sharePhotoKey'], list: ['imageKeys'] } as const;

/** True when a patch writes a personal field with a value: refused on an anonymized record. */
export function writesPersonalField(entity: EntityName, patch: Fields): boolean {
  return (PERSONAL_FIELDS[entity] ?? []).some((key) => patch[key] !== undefined && patch[key] !== null);
}

/** Fixed trace left in place of a free-text exception or correction reason when a record is anonymized. */
export const ANONYMIZED_REASON = 'Excepción';

function anonymizeTraceReasons(value: string): string {
  try {
    const entries = JSON.parse(value) as unknown;
    if (!Array.isArray(entries)) return value;
    return JSON.stringify(entries.map((entry) => {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return entry;
      const record = entry as Record<string, unknown>;
      return typeof record.reason === 'string' ? { ...record, reason: ANONYMIZED_REASON } : entry;
    }));
  } catch {
    // An unreadable trace stays as it was: the dictionary already refuses it.
    return value;
  }
}

/** #560: a setting write that touches «Activar en pedidos nuevos»; the Worker requires the current revision. */
export function changesTrackNew117(entity: EntityName, fields: Fields): boolean {
  return entity === 'setting' && Object.hasOwn(fields, 'trackNew117');
}

/**
 * The record without its personal fields and with `anonymizedAt`, the only way the product anonymizes: the daily
 * retention and the monthly backup both use it. An already anonymized record keeps its first instant.
 */
export function anonymizeFields(entity: EntityName, fields: Fields, at: string): Fields {
  const personal = PERSONAL_FIELDS[entity];
  if (!personal) return fields;
  const result: Fields = {};
  for (const [key, value] of Object.entries(fields)) {
    if (!personal.includes(key)) result[key] = value;
  }
  if (entity === 'order') {
    if (typeof fields.deliveryHistory === 'string') {
      try {
        const events = JSON.parse(fields.deliveryHistory) as unknown[];
        if (Array.isArray(events)) {
          result.deliveryHistory = JSON.stringify(events.map((event) =>
            event && typeof event === 'object' ? { ...event, receiverName: null, receiverRelation: null } : event));
        }
      } catch {
        // An unreadable history stays as it was: the dictionary already refuses it.
      }
    }
    if (typeof result.stateHistory === 'string') result.stateHistory = anonymizeTraceReasons(result.stateHistory);
    if (typeof result.ruleOverrides === 'string') result.ruleOverrides = anonymizeTraceReasons(result.ruleOverrides);
  }
  result.anonymizedAt = typeof fields.anonymizedAt === 'string' ? fields.anonymizedAt : at;
  return result;
}

type Check = (value: FieldValue, fields: Fields) => string | null;

interface FieldRule {
  required: boolean;
  check: Check;
}

const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
const LOCAL_DATE = /^\d{4}-\d{2}-\d{2}$/;
/** The tracking code (#560): only the Worker writes it, so a device op that sets it is refused before this rule. */
const TRACK_CODE117 = new RegExp(`^[${TRACK_CODE_ALPHABET117}]{${TRACK_CODE_LENGTH117}}$`);
const LOCAL_TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const ID = /^[A-Za-z0-9_-]{1,64}$/;
const SEED_DIGEST = /^[0-9a-f]{64}$/;
const seedDigestCheck: Check = (value) =>
  typeof value === 'string' && SEED_DIGEST.test(value) ? null : 'resumen';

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
const deliveryReason: Check = (value) =>
  typeof value === 'string' && value.length > 0 && value.length <= 200 && value === value.trim()
  && !/[\u0000-\u001F\u007F]/.test(value) ? null : 'texto';

const localDate: Check = (value) => (typeof value === 'string' && LOCAL_DATE.test(value) ? null : 'fecha');

const calendarDate: Check = (value) => {
  if (typeof value !== 'string' || !LOCAL_DATE.test(value)) return 'fecha';
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? null : 'fecha';
};

const auditInstant: Check = (value, fields) =>
  instant(value, fields) === null && typeof value === 'string' && calendarDate(value.slice(0, 10), fields) === null
  && LOCAL_TIME.test(value.slice(11, 16)) && Number(value.slice(17, 19)) < 60 ? null : 'instante';

const id: Check = (value) => (typeof value === 'string' && ID.test(value) ? null : 'id');

/**
 * An instant that exists on the calendar and the clock (#268). `instant` only checks the shape, so a stored record
 * whose date has hour 25 or 31 February stays readable; a device may no longer write one (newImpossibleInstant).
 */
export function isRealInstant(value: unknown): boolean {
  return typeof value === 'string' && auditInstant(value, {}) === null;
}

/**
 * The first instant field of the entity that a create or an update writes with an instant that does not exist (hour
 * 25, minute 61, month 13, 31 February), as `bad_fields:<field>:instante`. Only fields whose rule is an instant are
 * checked, so a title that looks like a date is still text. A value the record already had is not checked again, so a
 * phone that edits an old record with such a date keeps syncing (#268).
 */
export function newImpossibleInstant(entity: EntityName, before: Fields | null, fields: Fields): string | null {
  const rules = RULES[entity] ?? {};
  for (const [field, value] of Object.entries(fields)) {
    if (!Object.hasOwn(rules, field) || rules[field]?.check !== instant) continue;
    if (typeof value === 'string' && ISO_INSTANT.test(value) && !isRealInstant(value) && (before?.[field] ?? null) !== value) {
      return `bad_fields:${field}:instante`;
    }
  }
  return null;
}

/** E.164 syntax. Keep historic Mexican mobile numbers readable while new input uses the current prefix. */
const phone: Check = (value) =>
  typeof value === 'string' && /^\+[1-9]\d{7,14}$/.test(value) ? null : 'telefono';

const factorText: Check = (value) => (typeof value === 'string' && /^-?\d+\.\d{4}$/.test(value) ? null : 'decimal');

const draft117Check: Check = (value) => {
  if (typeof value !== 'string') return 'json';
  if (new TextEncoder().encode(value).length > JSON_FIELD_MAX_BYTES) return 'tamaño';
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return 'json';
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return 'objeto';
  const version = (parsed as { version?: unknown }).version;
  if (typeof version !== 'number' || version !== 1) return 'version';
  return null;
};

const counterSale117Check: Check = (value) => {
  if (typeof value !== 'string') return 'json';
  if (new TextEncoder().encode(value).length > JSON_FIELD_MAX_BYTES) return 'tamaño';
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return 'json';
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return 'objeto';
  const entry = parsed as Record<string, unknown>;
  const keys = Object.keys(entry);
  const allowed = ['version', 'orderId', 'paymentId', 'folio', 'deliverNow', 'method', 'amountCents', 'createdAt', 'attemptId', 'scope'];
  if (keys.some((key) => !allowed.includes(key))) return 'campos';
  if (entry.version !== 1) return 'version';
  if (typeof entry.orderId !== 'string' || !ID.test(entry.orderId)) return 'orderId';
  if (typeof entry.paymentId !== 'string' || !ID.test(entry.paymentId)) return 'paymentId';
  if (typeof entry.folio !== 'string' || !/^(?:L0-\d{4,9}|D\d{1,9}-\d{4,9}(?:-[B-Z])?)$/.test(entry.folio)) return 'folio';
  if (typeof entry.deliverNow !== 'boolean') return 'deliverNow';
  if (typeof entry.method !== 'string' || !(PAYMENT_METHODS as readonly string[]).includes(entry.method)) return 'method';
  if (typeof entry.amountCents !== 'number' || !Number.isSafeInteger(entry.amountCents) || entry.amountCents <= 0) return 'amountCents';
  const createdAt = entry.createdAt;
  if (typeof createdAt !== 'string' || auditInstant(createdAt, {}) !== null) return 'createdAt';
  if (entry.attemptId !== undefined && (typeof entry.attemptId !== 'string' || !ID.test(entry.attemptId))) return 'attemptId';
  if (entry.scope !== undefined && (typeof entry.scope !== 'string' || entry.scope.length === 0 || entry.scope.length > 120)) return 'scope';
  return null;
};

const counterReversal117Check: Check = (value) => {
  if (typeof value !== 'string') return 'json';
  if (new TextEncoder().encode(value).length > JSON_FIELD_MAX_BYTES) return 'tamaño';
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return 'json';
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return 'objeto';
  const entry = parsed as Record<string, unknown>;
  const keys = Object.keys(entry);
  const allowed = ['version', 'orderId', 'quoteId', 'reversalPaymentId', 'originalPaymentId', 'cancelledAt'];
  if (keys.some((key) => !allowed.includes(key))) return 'campos';
  if (entry.version !== 1) return 'version';
  if (typeof entry.orderId !== 'string' || !ID.test(entry.orderId)) return 'orderId';
  if (typeof entry.quoteId !== 'string' || !ID.test(entry.quoteId)) return 'quoteId';
  if (typeof entry.reversalPaymentId !== 'string' || !ID.test(entry.reversalPaymentId)) return 'reversalPaymentId';
  if (typeof entry.originalPaymentId !== 'string' || !ID.test(entry.originalPaymentId)) return 'originalPaymentId';
  const cancelledAt = entry.cancelledAt;
  if (typeof cancelledAt !== 'string' || auditInstant(cancelledAt, {}) !== null) return 'cancelledAt';
  return null;
};

const sent117Check: Check = (value) => {
  if (typeof value !== 'string') return 'json';
  if (new TextEncoder().encode(value).length > JSON_FIELD_MAX_BYTES) return 'tamaño';
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return 'json';
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return 'objeto';
  const meta = parsed as { version?: unknown; options?: unknown };
  if (typeof meta.version !== 'string') return 'version';
  if (!Array.isArray(meta.options) || meta.options.length < 1 || meta.options.length > 2) return 'options';
  return null;
};

export const DISCARD_117_FIELD = 'discard117';
export const DISCARD_117_VERSION = 1;
export const DISCARD_117_MAX_BYTES = 16 * 1024;

export type Discard117 = Readonly<{
  version: 1;
  discardId: string;
  discardedAt: string;
}>;

export type Discard117Input = Readonly<{
  discardId: string;
  discardedAt: string;
}>;

export type DiscardDraftMarker117 = Discard117;

/** Why a raw `discard117` field value is not a valid marker, or null when it is. */
export function discard117Problem(value: unknown): string | null {
  if (typeof value !== 'string') return 'json';
  if (new TextEncoder().encode(value).length > DISCARD_117_MAX_BYTES) return 'tamaño';
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return 'json';
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return 'objeto';
  const entry = parsed as Record<string, unknown>;
  const keys = Object.keys(entry);
  if (keys.some((key) => key !== 'version' && key !== 'discardId' && key !== 'discardedAt')) return 'campos';
  if (entry.version !== DISCARD_117_VERSION) return 'version';
  if (typeof entry.discardId !== 'string' || !ID.test(entry.discardId)) return 'discardId';
  if (typeof entry.discardedAt !== 'string' || auditInstant(entry.discardedAt, {}) !== null) return 'discardedAt';
  return null;
}

/** Reads the serialized mark without consulting the paired draft or any other quote field. */
export function parseDiscard117(raw: unknown): Discard117 | null {
  if (discard117Problem(raw) !== null) return null;
  const parsed = JSON.parse(raw as string) as Discard117Input;
  return Object.freeze({
    version: DISCARD_117_VERSION,
    discardId: parsed.discardId,
    discardedAt: parsed.discardedAt,
  });
}

/** Reads the mark from quote fields, from a raw serialized marker, or returns null when absent/invalid. */
export function readDiscard117(value: Fields | string | null | undefined): Discard117 | null {
  if (typeof value === 'string') return parseDiscard117(value);
  if (!value) return null;
  return parseDiscard117(value[DISCARD_117_FIELD]);
}

export const readDiscardMarker117 = readDiscard117;

/** Whether the field is present with a non-null value (valid or not). */
export function hasDiscard117(fields: Fields | null | undefined): boolean {
  if (!fields) return false;
  const value = fields[DISCARD_117_FIELD];
  return value !== undefined && value !== null;
}

/** Canonical serialized marker for the quote field, or null when its identity or instant is invalid. */
export function encodeDiscard117(input: Discard117Input): string | null {
  if (typeof input !== 'object' || input === null) return null;
  const candidate: Discard117 = {
    version: DISCARD_117_VERSION,
    discardId: input.discardId,
    discardedAt: input.discardedAt,
  };
  const text = JSON.stringify(candidate);
  return discard117Problem(text) === null ? text : null;
}

/** Patch fields with a validated mark, matching the marker helpers used by other v1.17 fields. */
export function discardMarkerFields117(input: Discard117Input): Fields {
  const encoded = encodeDiscard117(input);
  if (encoded === null) throw new Error('No se pudo preparar la marca de descarte.');
  return { [DISCARD_117_FIELD]: encoded };
}

/** The quote fields without the discard mark, preserving every other field exactly. */
export function withoutDiscard117(fields: Fields): Fields {
  const out: Fields = {};
  for (const [key, value] of Object.entries(fields)) {
    if (key !== DISCARD_117_FIELD) out[key] = value;
  }
  return out;
}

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
const isSafeCents = (value: unknown): boolean => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
const imageKey = (entry: unknown): entry is string => typeof entry === 'string' && /^[0-9a-f]{32}$/.test(entry);
const imageKeys = jsonList(imageKey, 0, REFERENCE_PHOTO_LIMIT);

/** Optional JSON map of the notes for the keys this record lists in imageKeys. */
const imageNotes: Check = (value, fields) => {
  if (typeof value !== 'string') return 'json';
  if (new TextEncoder().encode(value).length > JSON_FIELD_MAX_BYTES) return 'tamaño';
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return 'json';
  }
  if (!isObject(parsed)) return 'objeto';
  // imageKeys has already passed validation, in the rule just before this one.
  const keys = new Set<string>(JSON.parse(String(fields.imageKeys ?? '[]')));
  for (const [key, note] of Object.entries(parsed)) {
    if (!keys.has(key)) return 'referencia';
    if (typeof note !== 'string' || !note || note !== note.trim() || [...note].length > REFERENCE_PHOTO_NOTE_LIMIT) return 'texto';
  }
  return null;
};
const isState = (value: unknown): value is StateChange['from'] => (ORDER_STATES as readonly unknown[]).includes(value);
const isAuditEntry = (entry: unknown): entry is Record<string, unknown> =>
  isObject(entry) && isShortText(entry.by) && typeof entry.at === 'string' && auditInstant(entry.at, {}) === null;
const isStateChange = (entry: unknown): boolean =>
  isAuditEntry(entry) && Object.keys(entry).every((key) => ['from', 'to', 'at', 'by', 'reason'].includes(key))
  && isState(entry.from) && isState(entry.to) && (entry.reason == null || isShortText(entry.reason, NOTE_MAX));
const isDeliveryEvent = (entry: unknown): boolean => isObject(entry)
  && Object.keys(entry).every((key) => ['deliveredAt', 'deliveryCapturedAt', 'deliveryCapturedBy', 'receiverName', 'receiverRelation'].includes(key))
  && typeof entry.deliveredAt === 'string' && auditInstant(entry.deliveredAt, {}) === null
  && typeof entry.deliveryCapturedAt === 'string' && auditInstant(entry.deliveryCapturedAt, {}) === null
  && isShortText(entry.deliveryCapturedBy)
  && (entry.receiverName === null || isShortText(entry.receiverName))
  && (entry.receiverRelation === null || isShortText(entry.receiverRelation));
const isRuleOverride = (entry: unknown): boolean =>
  isAuditEntry(entry) && Object.keys(entry).every((key) => ['rule', 'at', 'by', 'reason'].includes(key))
  && isId(entry.rule) && isShortText(entry.reason, NOTE_MAX);

const isFactor = (entry: unknown): boolean =>
  isObject(entry) && isId(entry.id) && isShortText(entry.label) && isMultiplier(entry.multiplier)
  && typeof entry.isBase === 'boolean';

const isWeekdayList = (value: unknown): boolean =>
  Array.isArray(value) && value.length <= 7 && value.every((day) => Number.isInteger(day) && (day as number) >= 0 && (day as number) <= 6);

// P-11 (#95): a shift turned off keeps its id because orders point to it. `replacedBy` names the shift that took its
// place, `lastWeekdays` the days it had. An earlier app reads these rows: it filters by `weekdays`, which stays empty.
const isShift = (entry: unknown): boolean =>
  isObject(entry) && isId(entry.id) && isShortText(entry.label) && typeof entry.start === 'string' && LOCAL_TIME.test(entry.start)
  && typeof entry.end === 'string' && LOCAL_TIME.test(entry.end) && entry.start < entry.end && isWeekdayList(entry.weekdays)
  && (entry.off === undefined || typeof entry.off === 'boolean')
  && (entry.replacedBy === undefined || (isId(entry.replacedBy) && entry.replacedBy !== entry.id))
  && (entry.lastWeekdays === undefined || isWeekdayList(entry.lastWeekdays))
  && (entry.off !== true || (entry.weekdays as unknown[]).length === 0);

const isZone = (entry: unknown): boolean =>
  isObject(entry) && isId(entry.id) && isShortText(entry.name) && Number.isInteger(entry.suggestedCents) && (entry.suggestedCents as number) >= 0;

const isPresentationId = isId;

const isRecipeUnit = (value: unknown): boolean => typeof value === 'string' && (RECIPE_UNITS as readonly string[]).includes(value);

const isHexColor = (value: unknown): boolean => typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value);

const isMaterialColor = (entry: unknown): boolean =>
  isObject(entry) && isId(entry.id) && isShortText(entry.label) && isHexColor(entry.hex) && typeof entry.active === 'boolean';

const readJsonArray = (value: unknown): unknown[] | null => {
  if (value == null) return [];
  if (typeof value !== 'string') return null;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const PRESENTATION_KEYS = new Set([
  'id', 'label', 'unitsPerPackage', 'recipeUnit', 'size', 'colorId',
  'packagePriceCents', 'seasonPriceCents', 'active', 'base', 'binnedAt117', 'previousActive117',
]);

const isPresentation = (entry: unknown): boolean => {
  if (!isObject(entry) || !isPresentationId(entry.id) || !isShortText(entry.label) || typeof entry.active !== 'boolean') return false;
  if (Object.keys(entry).some((key) => !PRESENTATION_KEYS.has(key))) return false;
  if (!isValidPresentationBin(entry)) return false;
  if (entry.base !== undefined && entry.base !== true) return false;
  if (entry.size !== undefined && !isShortText(entry.size)) return false;
  if (entry.colorId !== undefined && !isPresentationId(entry.colorId)) return false;
  if (entry.recipeUnit !== undefined && !isRecipeUnit(entry.recipeUnit)) return false;
  if (entry.packagePriceCents === undefined) return false;
  if (entry.packagePriceCents === null) {
    return entry.seasonPriceCents == null
      && Number.isInteger(entry.unitsPerPackage) && (entry.unitsPerPackage as number) >= 1
      && (entry.unitsPerPackage as number) <= MAX_UNITS_PER_PACKAGE;
  }
  return isValidPresentation({
    unitsPerPackage: entry.unitsPerPackage,
    packagePriceCents: entry.packagePriceCents,
    seasonPriceCents: entry.seasonPriceCents,
    recipeUnit: entry.recipeUnit,
    base: entry.base,
    active: entry.active,
    binnedAt117: entry.binnedAt117,
    previousActive117: entry.previousActive117,
  });
};

const isRecipeLine = (entry: unknown): boolean =>
  isObject(entry) && isId(entry.materialId) && typeof entry.measure === 'string' && (MEASURES as readonly string[]).includes(entry.measure)
  && typeof entry.qty === 'string' && decimalPattern(3).test(entry.qty) && isPositiveDecimal(entry.qty)
  && Array.isArray(entry.alternatives) && entry.alternatives.length <= 10 && entry.alternatives.every(isId)
  && (entry.note === undefined || entry.note === null || (typeof entry.note === 'string' && entry.note.length <= SHORT_TEXT_MAX))
  && (entry.presentationId == null || isPresentationId(entry.presentationId))
  && (entry.colorId == null || isId(entry.colorId));

const isVariant = (entry: unknown): boolean =>
  isObject(entry) && isId(entry.id) && isShortText(entry.label) && typeof entry.multiplier === 'string'
  && decimalPattern(4).test(entry.multiplier) && isPositiveDecimal(entry.multiplier)
  && (entry.recipe117 === undefined || (
    entry.multiplier === '1'
    && Array.isArray(entry.recipe117)
    && entry.recipe117.length > 0
    && entry.recipe117.length <= LIST_MAX_ITEMS
    && entry.recipe117.every(isRecipeLine)
  ))
  && (entry.sizes118 === undefined || sizes118Problem(entry.sizes118) === null);

export const isQuoteLine = (entry: unknown): boolean => {
  if (!isObject(entry) || typeof entry.applyFactor !== 'boolean') return false;
  if (entry.type === 'ajuste') return isShortText(entry.label) && isSafeCents(entry.amountCents);
  return entry.type === 'material' && isId(entry.materialId) && isShortText(entry.name)
    && typeof entry.kind === 'string' && (MATERIAL_KINDS as readonly string[]).includes(entry.kind)
    && typeof entry.recipeUnit === 'string' && (RECIPE_UNITS as readonly string[]).includes(entry.recipeUnit)
    && typeof entry.measure === 'string' && (MEASURES as readonly string[]).includes(entry.measure)
    && typeof entry.qty === 'string' && decimalPattern(7).test(entry.qty) && isPositiveDecimal(entry.qty)
    && isSafeCents(entry.packagePriceCents)
    && Number.isInteger(entry.unitsPerPackage) && (entry.unitsPerPackage as number) >= 1 && (entry.unitsPerPackage as number) <= MAX_UNITS_PER_PACKAGE
    && (entry.presentationId === undefined || isPresentationId(entry.presentationId))
    && (entry.colorId === undefined || isId(entry.colorId))
    && (entry.colorLabel === undefined || isShortText(entry.colorLabel))
    && (entry.colorHex === undefined || isHexColor(entry.colorHex))
    && ((entry.colorId === undefined && entry.colorLabel === undefined && entry.colorHex === undefined)
      || (entry.colorId !== undefined && entry.colorLabel !== undefined && entry.colorHex !== undefined))
    && (entry.presentationLabel === undefined || isShortText(entry.presentationLabel))
    && (entry.presentationSize === undefined || isShortText(entry.presentationSize))
    && ((entry.presentationLabel === undefined && entry.presentationSize === undefined) || entry.presentationId !== undefined)
    && (entry.presentationMissing === undefined || entry.presentationMissing === true)
    && typeof entry.seasonApplied === 'boolean'
    && (entry.otherPriceCents === undefined || entry.otherPriceCents === null
      || isSafeCents(entry.otherPriceCents))
    && (entry.note === undefined || entry.note === null || (typeof entry.note === 'string' && entry.note.length <= SHORT_TEXT_MAX));
};

const isReference = (entry: unknown): boolean =>
  isObject(entry) && isId(entry.factorId) && isShortText(entry.label) && typeof entry.multiplier === 'string'
  && decimalPattern(4).test(entry.multiplier) && isPositiveDecimal(entry.multiplier)
  && isSafeCents(entry.priceCents)
  && (!Object.hasOwn(entry, 'pricingMode') || isPricingMode(entry.pricingMode))
  && (!Object.hasOwn(entry, 'isPromo') || typeof entry.isPromo === 'boolean')
  && (!Object.hasOwn(entry, 'selected') || typeof entry.selected === 'boolean');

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
    factors: req(jsonList(isFactor, 1, MAX_PRICES, (items) => exactlyOneBase(items) && uniqueIds(items))),
    pricingMode: opt(oneOf(PRICING_MODES)),
    shelf117: opt((value) => typeof value === 'string' && readStock541(value) !== null ? null : 'json'),
    stockAliases117: opt((value) => typeof value === 'string' && readStockAliases117(value) !== null ? null : 'json'),
    dates117: opt((value) => typeof value === 'string' && readDates547(value) !== null ? null : 'json'),
    depositPercent: req(integer(0, 100)),
    leadTimeHours: req(integer(0, 24 * 60)),
    // D-057: 10 shown; the earlier rows hidden behind the shift that replaced them count only in the stored rows.
    shifts: req(jsonList(isShift, 1, MAX_STORED_SHIFTS, (items) => uniqueIds(items)
      && shownShifts(items as { replacedBy?: string }[]).length <= MAX_SHIFTS)),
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
    // Mi página (#565): opcionales; ausentes significan «como hoy» y precios apagados.
    page117: opt(checkSettingPage117),
    pagePosts117: opt(checkPagePosts117),
    // Seguimiento (#560): «Activar en pedidos nuevos»; ausente es apagado.
    trackNew117: opt(bool),
  },
  material: {
    ...common,
    name: req(text(SHORT_TEXT_MAX)),
    kind: req(oneOf(MATERIAL_KINDS)),
    synonyms: opt(jsonList((entry) => isShortText(entry), 0, 20)),
    recipeUnit: req(oneOf(RECIPE_UNITS)),
    packagePriceCents: req(integer(0)),
    unitsPerPackage: req(integer(1, MAX_UNITS_PER_PACKAGE)),
    seasonPriceCents: opt(integer(0)),
    family: opt(text(48)),
    seasonUntil117: opt(calendarDate),
    costChecked117: opt(auditInstant),
    icon: opt(text(SHORT_TEXT_MAX)),
    color: opt(text(SHORT_TEXT_MAX)),
    colors: opt(jsonList(isMaterialColor, 0, LIST_MAX_ITEMS, uniqueIds)),
    presentations: opt(jsonList(isPresentation, 0, LIST_MAX_ITEMS, uniqueIds)),
    applyFactor: req(bool),
    active: req(bool),
    notes: opt(text(NOTE_MAX)),
    photoKey: opt(text(200)),
    seedDigest: opt(seedDigestCheck),
    binnedAt117: opt(instant),
    binBatch117: opt(id),
    // #609: material origen unido; apunta al material destino. Sólo Worker. Mientras existe,
    // sync/UI no deben recuperarlo en genérico ni editar el origen: se deshace desde el recibo.
    mergedInto117: opt(id),
  },
  model: {
    ...common,
    name: req(text(SHORT_TEXT_MAX)),
    description: opt(text(NOTE_MAX)),
    technique: opt(text(SHORT_TEXT_MAX)),
    wrapping: opt(text(SHORT_TEXT_MAX)),
    prepMinutes: opt(integer(0, 24 * 60)),
    photoKey: opt(text(200)),
    seedDigest: opt(seedDigestCheck),
    recipe: req(jsonList(isRecipeLine, 1, LIST_MAX_ITEMS)),
    variants: opt(jsonList(isVariant, 0, 10, uniqueIds)),
    // Name of the recipe's own size (Chico, Mediano or Grande; #359). Optional: older records have none.
    sizeName: opt(text(SHORT_TEXT_MAX)),
    active: req(bool),
    favorite117: opt(bool),
    page117: opt(checkModelPage117),
    binnedAt117: opt(instant),
    binBatch117: opt(id),
  },
  client: {
    ...common,
    name: req(text(SHORT_TEXT_MAX)),
    phone: opt(phone),
    channel: req(oneOf(CLIENT_CHANNELS)),
    notes: opt(text(NOTE_MAX)),
    portrait117: opt((value) => (parseClientPortrait117(value) !== null ? null : 'retrato')),
    instagramHandle117: opt((value) => (instagramHandle117(value) ? null : 'instagram')),
    mergedInto: opt(id),
    anonymizedAt: opt(instant),
    binnedAt117: opt(instant),
    binBatch117: opt(id),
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
    draft117: opt(draft117Check),
    discard117: opt((value) => discard117Problem(value)),
    counterSale117: opt(counterSale117Check),
    sent117: opt(sent117Check),
    answer117: opt((value, fields) => {
      if (value == null) return null;
      if (typeof value !== 'string') return 'json';
      if (new TextEncoder().encode(value).length > JSON_FIELD_MAX_BYTES) return 'tamaño';
      if (fields.status !== 'enviada' || typeof fields.sentAt !== 'string' || typeof fields.sent117 !== 'string') return 'answer117';
      const meta = JSON.parse(fields.sent117);
      return readAnswer117(value, meta.version, meta.options, fields.sentAt) === undefined ? 'answer117' : null;
    }),
    costCents: req(integer(0)),
    references: req(jsonList(isReference, 1, 10, uniqueFactorIds)),
    budgetCents: opt(integer(0)),
    finalPriceCents: opt(integer(0)),
    manualPriceReferenceCents: opt(integer(0)),
    effectiveFactor: opt(factorText),
    finalReason: opt(text(NOTE_MAX)),
    status: req(oneOf(QUOTE_STATUSES)),
    optionGroupId: opt(id),
    imageKeys: opt((value, fields) => fields.status === 'enviada' && fields.sent117 != null && fields.draft117 != null ? jsonList(imageKey, 0, 4)(value, fields) : imageKeys(value, fields)),
    imageNotes: opt(imageNotes),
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
  quoteMarks118: {
    ...common,
    quoteId: req(id),
    archivedAt118: opt(instant),
    binnedAt117: opt(instant),
  },
  quoteDiscount118: {
    ...common,
    quoteId: req(id),
    version: req(checkQuoteDiscountVersion118),
    entries: req(checkQuoteDiscountEntries118),
  },
  orderMarks118: {
    ...common,
    orderId: req(id),
    archivedAt118: opt(instant),
    binnedAt117: opt(instant),
    cancelledAt118: opt(instant),
    autoArchiveExcludedFor118: opt(instant),
  },
  retentionPolicy118: {
    ...common,
    workshopId: req(id),
    version: req((value) => (value === 1 ? null : 'version')),
    autoArchiveDeliveredDays: req((value) => (value === 7 ? null : 'dias')),
    purgeEnabled: req(bool),
    purgeAfterDays: req((value) => (value === 30 ? null : 'dias')),
    purgeEligibleFrom: opt(instant),
    policyEpoch: req((value) => (typeof value === 'string' && value.length <= 64 ? null : 'texto')),
    confirmedBy: opt(id),
    confirmedAt: opt(instant),
    dataEpoch: opt((value) => (typeof value === 'string' && value.length <= 64 ? null : 'texto')),
    lastRunAt: opt(instant),
    lastRunResult: opt(oneOf(['ok', 'partial', 'skipped', 'error'])),
    lastRunSummary: opt(text(2000)),
  },
  retentionAction118: {
    ...common,
    workshopId: req(id),
    actionKind: req(oneOf(['empty', 'delete'])),
    status: req(oneOf(['pending', 'undone', 'applied', 'partial', 'failed'])),
    items: req((value) => {
      if (typeof value !== 'string') return 'json';
      if (new TextEncoder().encode(value).length > JSON_FIELD_MAX_BYTES) return 'tamaño';
      try {
        const parsed: unknown = JSON.parse(value);
        if (!Array.isArray(parsed) || parsed.length > 60) return 'lista';
        const keys = new Set<string>();
        for (const entry of parsed) {
          if (!isObject(entry) || !['order', 'quote', 'client', 'model', 'material'].includes(String(entry.kind))
            || typeof entry.id !== 'string' || !ID.test(entry.id) || !Number.isSafeInteger(entry.revision) || (entry.revision as number) < 1
            || (entry.markRevision !== undefined && (!Number.isSafeInteger(entry.markRevision) || (entry.markRevision as number) < 1))) {
            return 'lista';
          }
          const key = `${entry.kind}:${entry.id}`;
          if (keys.has(key)) return 'lista';
          keys.add(key);
        }
        return null;
      } catch {
        return 'json';
      }
    }),
    undoUntil: req(instant),
    appliedAt: opt(instant),
    result: opt(text(500)),
    epoch: req((value) => (typeof value === 'string' && value.length <= 64 ? null : 'texto')),
  },
  retentionAudit118: {
    ...common,
    workshopId: req(id),
    runId: req(id),
    kind: req(oneOf(['auto-archive', 'auto-purge', 'manual-delete', 'manual-empty', 'manual-undo', 'policy-enable', 'policy-disable'])),
    actor: req(text(128)),
    at: req(instant),
    policyEpoch: opt((value) => (typeof value === 'string' && value.length <= 64 ? null : 'texto')),
    eligibleFrom: opt(instant),
    result: req(oneOf(['ok', 'partial', 'skipped', 'error'])),
    count: req(integer(0)),
    summary: opt(text(2000)),
  },
  order: {
    ...common,
    createdAt: req(auditInstant),
    quoteId: opt(id),
    /** #566: the $0 gift order of a redemption travels without a quote. */
    gift: opt(bool),
    folio: req((value) => typeof value === 'string' && /^(?:L0-\d{4,9}|D\d{1,9}-\d{4,9}(?:-[B-Z])?)$/.test(value) ? null : 'folio'),
    folioReview: opt(bool),
    origin: req(oneOf(ORDER_ORIGINS)),
    originRef: opt(text(SHORT_TEXT_MAX)),
    booking117: opt((value) => readBooking117(value) ? null : 'booking117'),
    clientId: opt(id),
    buyer: opt(text(SHORT_TEXT_MAX)),
    modelId: opt(id),
    variantId: opt(id),
    description: req(text(SHORT_TEXT_MAX)),
    lines: req(jsonList(isQuoteLine, 1)),
    itemsCents: req(integer(0)),
    shippingCents: req(integer(0)),
    totalCents: req(integer(0)),
    modality: req(oneOf(DELIVERY_MODES)),
    deliveryDate: req(calendarDate),
    shiftId: opt(id),
    deliveryTime: opt(localTime),
    zoneId: opt(id),
    address: opt(text(NOTE_MAX)),
    addressRefs: opt(text(NOTE_MAX)),
    recipientName: opt(text(SHORT_TEXT_MAX)),
    recipientPhone: opt(text(SHORT_TEXT_MAX)),
    cardMessage: opt(text(NOTE_MAX)),
    deliveryMedium: opt(oneOf(['taxi', 'repartidor', 'propio', 'otro'])),
    // Additive delivery edit data for legacy orders that have no booking117.
    deliveryJob117: opt(text(60)),
    deliveryDriver117: opt(text(SHORT_TEXT_MAX)),
    deliverySurprise117: opt(bool),
    deliveryShift117: opt(text(SHORT_TEXT_MAX)),
    deliveryZone117: opt(text(SHORT_TEXT_MAX)),
    deliveryReason117: opt(deliveryReason),
    state: req(oneOf(ORDER_STATES)),
    stateHistory: req(jsonList(isStateChange)),
    pickupByOther: opt(bool),
    receiverName: opt(text(SHORT_TEXT_MAX)),
    receiverRelation: opt(text(SHORT_TEXT_MAX)),
    deliveredAt: opt(auditInstant),
    deliveryCapturedAt: opt(auditInstant),
    deliveryCapturedBy: opt(text(SHORT_TEXT_MAX)),
    deliveryHistory: opt(jsonList(isDeliveryEvent)),
    cancelledAt: opt(auditInstant),
    cancelOutcome: opt(oneOf(CANCEL_OUTCOMES)),
    cancelNote: opt(text(NOTE_MAX)),
    ruleOverrides: opt(jsonList(isRuleOverride)),
    imageKeys: opt(imageKeys),
    imageNotes: opt(imageNotes),
    notes: opt(text(NOTE_MAX)),
    paymentChecks117: opt(paymentChecks117Check),
    counterReversal117: opt(counterReversal117Check),
    // Seguimiento (#560): el switch del pedido y, solo del servidor, su código y el instante del último encendido.
    track117: opt((value) => (readTrack117(value) ? null : 'json')),
    trackCode117: opt((value) => (typeof value === 'string' && TRACK_CODE117.test(value) ? null : 'codigo')),
    trackSince117: opt(auditInstant),
    anonymizedAt: opt(auditInstant),
  },
  payment: {
    ...common,
    createdAt: req(auditInstant),
    orderId: req(id),
    amountCents: req(integer(-Number.MAX_SAFE_INTEGER)),
    method: req(oneOf(PAYMENT_METHODS)),
    effectiveDate: req(calendarDate),
    reverses: opt(id),
    replaces: opt(id),
    note: opt(text(NOTE_MAX)),
    // #550: the reversal or replacement of a reviewed payment carries its reason and result (only append, never edited).
    reviewIssue117: opt(oneOf(PAYMENT_ISSUES)),
    reviewResult117: opt(oneOf(PAYMENT_CLOSE_RESULTS)),
  },
  redemption: {
    ...common,
    createdAt: req(auditInstant),
    clientId: req(id),
    cardNumber: req(integer(1)),
    attempt: req(integer(1)),
    giftOrderId: req(text(64)),
    redeemedAt: req(auditInstant),
    redeemedBy: req(text(SHORT_TEXT_MAX)),
    undoneAt: opt(auditInstant),
    // #566 M2: a redemption from the old phone meta, uploaded once with its already delivered $0 gift.
    historical: opt(bool),
  },
  calendarMeta118: {
    version: req(checkCalendarMetaVersion118),
    removedAnnual: req(checkCalendarRemovedAnnual118),
  },
  pageMeta118: {
    version: req(checkPageMetaVersion118),
    featuredReviewId: opt(checkPageReviewMetaId118),
    publishedBouquets: opt(bool),
    reviews: req(checkPageMetaReviews118),
  },
};

/** Write context: some fields new records require do not invalidate older rows that are read or edited. */
export interface ValidateRecordOptions {
  create?: boolean;
  /** Stored fields before an update, so unchanged legacy contact pairs stay valid. */
  before?: Fields | null;
}

/** Rules over the whole record, after every field passed (build-quoter design, decision 3). */
const WHOLE: Partial<Record<EntityName, (fields: Fields, options: ValidateRecordOptions) => string | null>> = {
  client: (fields, options) => {
    const channel = fields.channel as Parameters<typeof clientChannelRequiresPhone>[0];
    if (!clientChannelRequiresPhone(channel)) return null;
    const phone = fields.phone;
    if (typeof phone === 'string' && phone.length > 0) return null;
    // Generic validation/read has no write context: legacy rows stay readable and joinable (#629).
    if (!options.create && options.before === undefined) return null;
    if (options.create) return 'bad_fields:phone:obligatorio';
    const before = options.before ?? null;
    if (before && before.channel === channel && (before.phone ?? null) === (phone ?? null)) return null;
    return 'bad_fields:phone:obligatorio';
  },
  model: (fields) => {
    // #649: `sizes118` nunca puede persistirse ocultando el base y todas las variantes.
    if (fields.variants === undefined || fields.variants === null) return null;
    const parsed = parseSizes118({ variants: fields.variants });
    return parsed.valid ? null : 'bad_fields:variants:sizes118';
  },
  material: (fields) => {
    const colors = readJsonArray(fields.colors);
    const presentations = readJsonArray(fields.presentations);
    if (colors === null || presentations === null) return null;
    const colorIds = new Set<string>();
    for (const entry of colors) {
      if (isObject(entry) && typeof entry.id === 'string') colorIds.add(entry.id);
    }
    for (const entry of presentations) {
      if (!isObject(entry) || entry.colorId === undefined) continue;
      if (typeof entry.colorId !== 'string' || !colorIds.has(entry.colorId)) return 'bad_fields:presentations:color';
    }
    return null;
  },
  setting: (fields) => {
    const prices = JSON.parse(fields.factors as string) as WorkshopPrice[];
    if (!isPricingMode(fields.pricingMode)) {
      return prices.some((price) => Object.hasOwn(price, 'percent') || Object.hasOwn(price, 'isPromo'))
        ? 'bad_fields:pricingMode:obligatorio' : null;
    }
    if (prices.some((price) => !isPercent(price.percent) || typeof price.isPromo !== 'boolean')) {
      return 'bad_fields:factors:elemento';
    }
    const base = prices.find((price) => price.isBase);
    return base && prices.every((price) => price.isBase || factorFromPercent(base.multiplier, price.percent) !== null)
      ? null : 'bad_fields:factors:derivado';
  },
  quote: (fields) => {
    const lines = JSON.parse(fields.lines as string) as QuoteSnapshotLine[];
    const references = JSON.parse(fields.references as string) as QuoteReference[];
    if (references.slice(1).some((reference) => reference.pricingMode !== undefined)) return 'bad_fields:references:modo';
    const finalPriceCents = typeof fields.finalPriceCents === 'number' ? fields.finalPriceCents : null;
    const effectiveFactor = typeof fields.effectiveFactor === 'string' ? fields.effectiveFactor : null;
    const wrong = inconsistentNumbers({ lines, references, costCents: fields.costCents as number, finalPriceCents, effectiveFactor });
    if (wrong) return `bad_fields:${wrong}:calculo`;
    const status = fields.status as string;
    if (fields.sent117 != null && fields.draft117 == null) return 'bad_fields:sent117:draft117';
    const paired117 = fields.draft117 != null;
    const pairedSent117 = paired117 && fields.sent117 != null;
    if (paired117 && (fields.anonymizedAt != null || fields.shareImage !== false)) return 'bad_fields:draft117:estado';
    if (paired117 && status !== 'borrador' && !(status === 'enviada' && pairedSent117)) return 'bad_fields:draft117:estado';
    if (paired117 && status === 'borrador') {
      const markers = [fields.sent117, fields.sentAt, fields.validUntil];
      const absent = markers.every((v) => v === undefined);
      const allNull = markers.every((v) => v === null);
      if (!absent && !allNull) return 'bad_fields:sent117:borrador';
    }
    if (fields.counterSale117 != null && (!paired117 || status !== 'borrador' || fields.sent117 != null)) {
      return 'bad_fields:counterSale117:estado';
    }
    if (fields.discard117 != null && (!paired117 || status !== 'borrador' || fields.counterSale117 != null)) {
      return 'bad_fields:discard117:estado';
    }
    if (pairedSent117) {
      if (status !== 'enviada') return 'bad_fields:sent117:estado';
      if (!fields.sentAt || !fields.validUntil) return 'bad_fields:sent117:obligatorio';
      if (fields.shareImage !== false || fields.anonymizedAt != null) return 'bad_fields:sent117:estado';
    }
    if (status !== 'borrador' && status !== 'cancelada' && finalPriceCents === null) return 'bad_fields:finalPriceCents:obligatorio';
    if ((status === 'enviada' || (status === 'aceptada' && fields.entry !== 'mostrador')) && !fields.clientId && !(status === 'enviada' && pairedSent117)) return 'bad_fields:clientId:obligatorio';
    if (status === 'enviada' && !fields.sentAt) return 'bad_fields:sentAt:obligatorio';
    return null;
  },
  order: (fields, options) => {
    const require = (key: string) => fields[key] ? null : `bad_fields:${key}:obligatorio`;
    if (fields.origin === 'plataforma') {
      if (fields.quoteId != null) return 'bad_fields:quoteId:origen';
    } else if (!fields.quoteId && fields.gift !== true) {
      return 'bad_fields:quoteId:origen';
    }
    // #94: external folio and buyer are required to create a platform order. Older platform rows may lack
    // them and stay readable and editable, so the obligation only applies when creating.
    if (fields.origin === 'plataforma' && options.create && !fields.anonymizedAt) {
      if (!fields.originRef) return 'bad_fields:originRef:obligatorio';
      if (!fields.buyer) return 'bad_fields:buyer:obligatorio';
    }
    if (fields.booking117 != null && fields.origin !== 'propio') return 'bad_fields:booking117:origen';
    if (fields.totalCents !== Number(fields.itemsCents) + Number(fields.shippingCents)) return 'bad_fields:totalCents:calculo';
    const modality = fields.modality as DeliveryMode;
    const history = JSON.parse(String(fields.stateHistory)) as StateChange[];
    const otherModality: DeliveryMode = modality === 'envio' ? 'recoleccion' : 'envio';
    if (history.some((change, index) => {
      // #555: a cancelled order returns to the state it left when it was cancelled.
      const previous = index > 0 ? history[index - 1] : undefined;
      // With a refund it returns to «Falta anticipo» (reactivationState555 decides which, on the server).
      const reactivation = change.from === 'cancelado' && previous?.to === 'cancelado'
        && (previous.from === change.to || change.to === 'pendiente_anticipo')
        && change.to !== 'cancelado' && change.to !== 'entregado';
      // Earlier legs stay valid under the modality they had when a delivery edit later switches
      // modality; only the latest leg is required to follow the current modality.
      const reason = change.reason?.trim();
      const modes: DeliveryMode[] = index === history.length - 1 ? [modality] : [modality, otherModality];
      const valid = reactivation || modes.some((mode) => {
        const transition = orderTransition(change.from, change.to, mode);
        return transition !== null && (transition === 'forward' || Boolean(reason));
      });
      return !valid || (index > 0 && history[index - 1]?.to !== change.from);
    }) || (history.length && history.at(-1)?.to !== fields.state)) return 'bad_fields:stateHistory:transicion';
    if (fields.state === 'en_camino' && modality !== 'envio') return 'bad_fields:state:modalidad';
    if (modality === 'envio' && !fields.anonymizedAt) {
      const missing = require('address') ?? require('shiftId');
      if (missing) return missing;
    }
    if (fields.booking117 != null && !fields.anonymizedAt) {
      const meta = readBooking117(fields.booking117);
      if (!meta) return 'bad_fields:booking117:formato';
      if (modality === 'recoleccion') {
        const missing = require('deliveryTime');
        if (missing) return missing;
        // The shipping fee agreed on the quote is kept even when an active delivery
        // is corrected to store pickup; new bookings still start with no shipping fee.
        const forbidden = ['address', 'addressRefs', 'shiftId', 'zoneId', 'recipientName', 'recipientPhone', 'deliveryMedium'];
        const present = forbidden.find((key) => fields[key] != null);
        if (present) return `bad_fields:${present}:recoleccion`;
        if (meta.zone !== '' || meta.shift !== '' || meta.driver !== '' || meta.surprise !== false) return 'bad_fields:booking117:recoleccion';
      }
      if (modality === 'envio') {
        const missing = require('recipientName');
        if (missing) return missing;
        if (!meta.zone || !meta.shift) return 'bad_fields:booking117:envio';
        if (fields.deliveryTime != null) return 'bad_fields:deliveryTime:envio';
      }
    }
    if (fields.state === 'entregado') {
      const missing = require('deliveredAt') ?? require('deliveryCapturedAt') ?? require('deliveryCapturedBy');
      if (missing) return missing;
      const latest = deliveriesOf(fields).at(-1);
      if (!latest || Object.entries(latest).some(([key, value]) => (fields[key] ?? null) !== value)) return 'bad_fields:deliveryHistory:entrega';
      if (!fields.anonymizedAt && modality === 'envio') return require('receiverName') ?? require('receiverRelation');
      if (!fields.anonymizedAt && fields.pickupByOther) return require('receiverName');
    }
    if (fields.state === 'cancelado') return require('cancelledAt') ?? require('cancelOutcome');
    return null;
  },
  payment: (fields) => {
    if (fields.replaces != null && (fields.reverses != null || Number(fields.amountCents) <= 0)) return 'bad_fields:replaces:reversa';
    const reviewIssue = fields.reviewIssue117 ?? null;
    const reviewResult = fields.reviewResult117 ?? null;
    if ((reviewIssue === null) !== (reviewResult === null)) return 'bad_fields:reviewResult117:par';
    if (reviewResult === 'anulado' && fields.reverses == null) return 'bad_fields:reviewResult117:reversa';
    if (reviewResult === 'corregido' && fields.replaces == null) return 'bad_fields:reviewResult117:reemplazo';
    return (fields.reverses ? Number(fields.amountCents) < 0 : Number(fields.amountCents) > 0) ? null : 'bad_fields:amountCents:reversa';
  },
};

/** Operation kinds a device may send for each dictionary entity (10-data-model §3). */
const ALLOWED_KINDS: Partial<Record<EntityName, readonly OperationKind[]>> = {
  setting: ['update'],
  material: ['create', 'update', 'delete'],
  model: ['create', 'update', 'delete'],
  client: ['create', 'update', 'delete', 'accept_merge'],
  quote: ['create', 'update', 'delete'],
  quoteMarks118: ['create', 'update'],
  quoteDiscount118: ['create', 'update'],
  orderMarks118: ['create', 'update'],
  retentionPolicy118: [],
  retentionAction118: [],
  retentionAudit118: [],
  order: ['create', 'update', 'delete'],
  payment: ['append'],
  redemption: ['create', 'update'],
  calendarMeta118: ['create', 'update'],
  pageMeta118: ['create', 'update'],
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
export function validateRecord(entity: EntityName, fields: Fields, options: ValidateRecordOptions = {}): string | null {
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
      if (rule.required && !(fields.anonymizedAt && PERSONAL_FIELDS[entity]?.includes(key))) return `bad_fields:${key}:obligatorio`;
      continue;
    }
    const problem = rule.check(value, fields);
    if (problem) return `bad_fields:${key}:${problem}`;
  }
  return WHOLE[entity]?.(fields, options) ?? null;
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
