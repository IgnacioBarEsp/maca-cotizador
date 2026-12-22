// Public order tracking of web v1.17 (#560, change connect-workshop-order-tracking-web-v117). Pure rules shared by the
// device and the Worker: the v1.17 stages by modality, who may move a stage, the tracking switch and its code, and
// what the public answer may hold. Nothing here reads D1, KV or the clock: callers pass every input.

import { can, type AccountRights, type Permission } from './accounts';
import { orderTransition, ORDER_STATES, DELIVERY_MODES, type DeliveryMode, type OrderState } from './order';
import { SHORT_TEXT_MAX } from './text-limits';
import type { Fields } from '../protocol/types';

/** Same brand line as the receipt (`product/app/src/order/receipt.ts`). */
export const TRACK_BRAND117 = "MACA D'tallitos florales";

// ---------------------------------------------------------------------------------------------------------------
// Stages of v1.17 (design «Etapas literales de v1.17 según la modalidad»)
// ---------------------------------------------------------------------------------------------------------------

export const TRACK_CANCELLED117 = 'Pedido cancelado';

const DELIVERY_STEPS: readonly (readonly [OrderState, string])[] = [
  ['pendiente_anticipo', 'Aceptada · Falta apartar'],
  ['confirmado', 'Apartado'],
  ['en_produccion', 'En preparación'],
  ['listo', 'Listo'],
  ['en_camino', 'En camino'],
  ['entregado', 'Entregado'],
];

const PICKUP_STEPS: readonly (readonly [OrderState, string])[] = [
  ['pendiente_anticipo', 'Aceptada · Falta apartar'],
  ['confirmado', 'Apartado'],
  ['en_produccion', 'En preparación'],
  ['listo', 'Listo para recoger'],
  ['entregado', 'Recogido'],
];

const stepsOf = (modality: DeliveryMode) => (modality === 'envio' ? DELIVERY_STEPS : PICKUP_STEPS);

/**
 * The v1.17 stage of an order. A pickup has no «En camino»: a stored `en_camino` on a pickup (which the order rules
 * never produce) reads as the stage before it, «Listo para recoger», never as a step the page does not draw.
 */
export function trackStage117(state: OrderState, modality: DeliveryMode): string {
  if (state === 'cancelado') return TRACK_CANCELLED117;
  if (modality === 'recoleccion' && state === 'en_camino') return 'Listo para recoger';
  return stepsOf(modality).find(([step]) => step === state)![1];
}

export type TrackStepStatus117 = 'hecho' | 'ahora' | 'pendiente';
export interface TrackStep117 {
  label: string;
  status: TrackStepStatus117;
}

/**
 * The strip of the public page: every stage of the modality, done, current («Ahora») or still to come. A cancelled
 * order shows only «Pedido cancelado», as current: the page never says how far it had gone.
 */
export function trackSteps117(state: OrderState, modality: DeliveryMode): TrackStep117[] {
  if (state === 'cancelado') return [{ label: TRACK_CANCELLED117, status: 'ahora' }];
  const steps = stepsOf(modality);
  const effective = modality === 'recoleccion' && state === 'en_camino' ? 'listo' : state;
  const current = steps.findIndex(([step]) => step === effective);
  return steps.map(([, label], index) => ({
    label,
    status: index < current ? 'hecho' : index === current ? 'ahora' : 'pendiente',
  }));
}

export const isOrderState = (value: unknown): value is OrderState =>
  typeof value === 'string' && (ORDER_STATES as readonly string[]).includes(value);
export const isDeliveryMode = (value: unknown): value is DeliveryMode =>
  typeof value === 'string' && (DELIVERY_MODES as readonly string[]).includes(value);

// ---------------------------------------------------------------------------------------------------------------
// Who may move a stage, and who may turn tracking on (design «Permisos»)
// ---------------------------------------------------------------------------------------------------------------

/** What each tracking write needs: the workshop switch is a rule of the shop; everything on an order is «pedidos». */
export const TRACK_PERMISSION117 = {
  setting: 'catalogo',
  order: 'pedidos',
} as const satisfies Record<'setting' | 'order', Permission>;

export type TrackRefusal117 =
  | 'sin_permiso'
  | 'transicion'
  | 'sin_pedido'
  | 'track117'
  | 'solo_servidor'
  | 'foto_referencia'
  | 'foto_no_permitida';

/**
 * Moving an order to another stage: only an account with «Gestionar pedidos y pagos», and only along a transition the
 * order rules allow (forward, cancel, or a correction back). The stage the public page shows follows from it.
 */
export function checkStageMove117(rights: AccountRights, from: OrderState, to: OrderState, modality: DeliveryMode): TrackRefusal117 | null {
  if (!can(rights, TRACK_PERMISSION117.order)) return 'sin_permiso';
  return from !== to && orderTransition(from, to, modality) !== null ? null : 'transicion';
}

/** Turning tracking on or off for new orders (`setting.trackNew117`). */
export function checkTrackNewSwitch117(rights: AccountRights): TrackRefusal117 | null {
  return can(rights, TRACK_PERMISSION117.setting) ? null : 'sin_permiso';
}

/**
 * Only an order is tracked. A quote has no folio of its own today, so it is followed only through the order made
 * from it (design: «La etapa de cotización solo se muestra cuando el pedido ya existe»).
 */
export function trackTarget117(entity: string): TrackRefusal117 | null {
  return entity === 'order' ? null : 'sin_pedido';
}

// ---------------------------------------------------------------------------------------------------------------
// The switch of an order: `order.track117` = JSON { on, photoKey? }
// ---------------------------------------------------------------------------------------------------------------

export interface Track117 {
  on: boolean;
  photoKey?: string;
}

const PHOTO_KEY = /^[0-9a-f]{32}$/;

/** The stored switch, or null when it is missing or not exactly `{ on, photoKey? }`. */
export function readTrack117(value: unknown): Track117 | null {
  if (typeof value !== 'string' || value.length > 200) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
  const record = parsed as Record<string, unknown>;
  if (Object.keys(record).some((key) => key !== 'on' && key !== 'photoKey')) return null;
  if (typeof record.on !== 'boolean') return null;
  if (record.photoKey !== undefined && (typeof record.photoKey !== 'string' || !PHOTO_KEY.test(record.photoKey))) return null;
  return record.photoKey === undefined ? { on: record.on } : { on: record.on, photoKey: record.photoKey };
}

export const encodeTrack117 = (track: Track117): string =>
  JSON.stringify(track.photoKey === undefined ? { on: track.on } : { on: track.on, photoKey: track.photoKey });

/** With «Activar en pedidos nuevos» on, the device creates each new order with tracking on. */
export function newOrderTrack117(setting: Fields | null | undefined): string | undefined {
  return setting?.trackNew117 === true ? encodeTrack117({ on: true }) : undefined;
}

export type TrackSwitch117 = 'enciende' | 'apaga' | 'igual';

/** What a write does to the switch: turning on (from off or absent), turning off, or nothing. */
export function trackSwitch117(before: Track117 | null, after: Track117 | null): TrackSwitch117 {
  const was = before?.on === true;
  const is = after?.on === true;
  return was === is ? 'igual' : is ? 'enciende' : 'apaga';
}

// ---------------------------------------------------------------------------------------------------------------
// The code: Crockford base32 without vowels, 10 characters (about 49 bits)
// ---------------------------------------------------------------------------------------------------------------

/** Crockford's base32 (no I, L, O, U) without the vowels A and E: 30 symbols, none read as another. */
export const TRACK_CODE_ALPHABET117 = '0123456789BCDFGHJKMNPQRSTVWXYZ';
export const TRACK_CODE_LENGTH117 = 10;
const TRACK_CODE = new RegExp(`^[${TRACK_CODE_ALPHABET117}]{${TRACK_CODE_LENGTH117}}$`);

export type RandomFill = (bytes: Uint8Array) => Uint8Array;
const cryptoFill: RandomFill = (bytes) => {
  // The DOM types of the app ask for an ArrayBuffer-backed view; every buffer here is one (`new Uint8Array(n)`).
  crypto.getRandomValues(bytes as Uint8Array<ArrayBuffer>);
  return bytes;
};

/**
 * A new code from `crypto.getRandomValues`. Bytes of 240 or more are drawn again, so every symbol is equally likely
 * (240 is the largest multiple of 30 under 256).
 */
export function generateTrackCode117(fill: RandomFill = cryptoFill): string {
  let code = '';
  const buffer = new Uint8Array(32);
  while (code.length < TRACK_CODE_LENGTH117) {
    fill(buffer);
    for (const byte of buffer) {
      if (byte >= 240) continue;
      code += TRACK_CODE_ALPHABET117[byte % 30];
      if (code.length === TRACK_CODE_LENGTH117) break;
    }
  }
  return code;
}

/**
 * The code as the page sends it: capitals, no spaces or hyphens, and Crockford's look-alikes (O for 0, I and L for 1).
 * Null when what is left is not a code.
 */
export function normalizeTrackCode117(input: unknown): string | null {
  if (typeof input !== 'string' || input.length > 40) return null;
  const code = input.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  return TRACK_CODE.test(code) ? code : null;
}

/** Compares two codes in time that does not depend on where they differ. Both must be well formed. */
export function sameTrackCode117(stored: unknown, given: string): boolean {
  if (typeof stored !== 'string' || !TRACK_CODE.test(stored) || !TRACK_CODE.test(given)) return false;
  let diff = 0;
  for (let index = 0; index < TRACK_CODE_LENGTH117; index += 1) diff |= stored.charCodeAt(index) ^ given.charCodeAt(index);
  return diff === 0;
}

// ---------------------------------------------------------------------------------------------------------------
// Folio
// ---------------------------------------------------------------------------------------------------------------

const FOLIO = /^(?:L0-\d{4,9}|D\d{1,9}-\d{4,9}(?:-[B-Z])?)$/;

/**
 * A typed folio as stored: capitals, no spaces, any dash read as a hyphen. Null when it is not a folio, so a folio
 * that cannot exist never reaches D1. Ajustes del taller and the public page use the same reading.
 */
export function normalizeFolio117(input: unknown): string | null {
  if (typeof input !== 'string' || input.length > 40) return null;
  const folio = input.toUpperCase().replace(/\s+/g, '').replace(/[‐‑‒–—−]/g, '-');
  return FOLIO.test(folio) ? folio : null;
}

/** «Folio de un pedido anterior»: the live order of the active workshop with that folio, or null. */
export function findOrderByFolio117<T extends { folio: string; deleted?: boolean }>(input: string, orders: readonly T[]): T | null {
  const folio = normalizeFolio117(input);
  if (folio === null) return null;
  return orders.find((order) => !order.deleted && order.folio === folio) ?? null;
}

// ---------------------------------------------------------------------------------------------------------------
// The server's part of a write (design «Datos guardados»; sync.ts wiring in hot-patch.md)
// ---------------------------------------------------------------------------------------------------------------

/** Fields only the Worker writes: a device operation that sets either is refused (`SERVER_ONLY_FIELDS`, hot-patch). */
export const TRACK_SERVER_FIELDS117 = ['trackCode117', 'trackSince117'] as const;

export interface TrackWriteInput117 {
  /** The stored order before the write; null for a create. */
  before: Fields | null;
  /** The device's patch (a create's whole fields). */
  patch: Fields;
  rights: AccountRights;
  /** Server instant of the write. */
  now: string;
  /** Keys that are reference photos: `imageKeys` of the order, of its quote, and of any other quote or order. */
  referenceKeys: ReadonlySet<string>;
  /** Keys the tracking may show: the quote's `sharePhotoKey` and the published photo of the order's bouquet. */
  allowedPhotos: ReadonlySet<string>;
  fill?: RandomFill;
}

export type TrackWrite117 = { ok: true; extra: Fields } | { ok: false; refusal: TrackRefusal117 };

/**
 * What the Worker checks and adds when a write touches `track117`. Turning on (from off or absent) stores a new code
 * and its instant in the same write; turning on again after turning off stores another code, so earlier links stop
 * opening. Turning off keeps the code: the public route closes because `on` is false. A patch that leaves `track117`
 * alone and sets neither server field passes untouched.
 */
export function checkTrackWrite117(input: TrackWriteInput117): TrackWrite117 {
  const { before, patch } = input;
  if (TRACK_SERVER_FIELDS117.some((field) => patch[field] !== undefined)) return { ok: false, refusal: 'solo_servidor' };
  if (patch.track117 === undefined) return { ok: true, extra: {} };
  if (!can(input.rights, TRACK_PERMISSION117.order)) return { ok: false, refusal: 'sin_permiso' };

  const after = patch.track117 === null ? null : readTrack117(patch.track117);
  if (patch.track117 !== null && after === null) return { ok: false, refusal: 'track117' };
  const previous = before ? readTrack117(before.track117) : null;

  if (after?.photoKey !== undefined && after.photoKey !== previous?.photoKey) {
    if (input.referenceKeys.has(after.photoKey)) return { ok: false, refusal: 'foto_referencia' };
    if (!allowedTrackPhoto117(after.photoKey, input.allowedPhotos, input.referenceKeys)) return { ok: false, refusal: 'foto_no_permitida' };
  }
  // A kept photo is checked again too: a key that became a reference photo since it was chosen stops being public.
  if (after?.photoKey !== undefined && input.referenceKeys.has(after.photoKey)) return { ok: false, refusal: 'foto_referencia' };

  if (trackSwitch117(previous, after) !== 'enciende') return { ok: true, extra: {} };
  return { ok: true, extra: { trackCode117: generateTrackCode117(input.fill), trackSince117: input.now } };
}

// ---------------------------------------------------------------------------------------------------------------
// Opening and the public answer (design «Ruta pública», «Lo que se muestra», «Caducidad»)
// ---------------------------------------------------------------------------------------------------------------

/** Why a request does not open. Never sent: every reason answers the same 404. */
export type TrackClosed117 = 'apagado' | 'codigo' | 'retirado' | 'caducado' | 'borrado' | 'sin_plazo' | 'invalido';

export interface TrackOrder117 {
  fields: Fields;
  deleted: boolean;
  /**
   * When the order was delivered or cancelled for the retention: the later of the phone's date and the instant the
   * server received it, as the daily retention counts (retention.ts `since`). Null when it is not delivered or
   * cancelled, or when that instant cannot be read.
   */
  endedAt: string | null;
}

/** One day in milliseconds; the same constant for the device and the Worker (#560). */
export const TRACK_DAY_MS117 = 24 * 60 * 60 * 1000;

const TRACK_ENDED_FIELD117 = { entregado: 'deliveredAt', cancelado: 'cancelledAt' } as const;

function parseStoredObject117(value: unknown): Record<string, unknown> | null {
  if (typeof value !== 'string') return null;
  try {
    const parsed: unknown = JSON.parse(value);
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * When a delivered or cancelled order ended, as the daily retention counts it: the later of the phone's date and the
 * instant the server received that date (`records.received`, #268). Without a readable instant it is null, and the
 * tracking stays closed: stricter than the retention, which falls back to the last write.
 */
export function trackEndedAt117(fields: Fields, received: unknown): string | null {
  const field = TRACK_ENDED_FIELD117[fields.state as keyof typeof TRACK_ENDED_FIELD117];
  if (field === undefined) return null;
  const value = fields[field];
  const phone = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) ? Date.parse(value) : Number.NaN;
  const entry = parseStoredObject117(received)?.[field];
  const server = typeof entry === 'object' && entry !== null && (entry as { v?: unknown }).v === value
    ? Date.parse(String((entry as { at?: unknown }).at)) : Number.NaN;
  const later = Math.max(Number.isFinite(phone) ? phone : -Infinity, Number.isFinite(server) ? server : -Infinity);
  return Number.isFinite(later) ? new Date(later).toISOString() : null;
}

/** Whether an ended order is past `retentionRecipientDays`; one rule for the device and the Worker. */
export function trackExpiredAt117(endedAt: string | null, recipientDays: number | null, nowMs: number): boolean {
  if (recipientDays === null) return true;
  const ended = endedAt === null ? Number.NaN : Date.parse(endedAt);
  if (!Number.isFinite(ended)) return true;
  return nowMs - ended >= recipientDays * TRACK_DAY_MS117;
}

/**
 * The device's view of the same rule as `trackOpen117`, with the server receipt when it is known. Anonymized records
 * are always expired; an order still in progress never is.
 */
export function trackExpired117(fields: Fields, recipientDays: number | null, now: Date, received: unknown = null): boolean {
  if (fields.anonymizedAt != null) return true;
  if (fields.state !== 'entregado' && fields.state !== 'cancelado') return false;
  if (recipientDays === null) return true;
  return trackExpiredAt117(trackEndedAt117(fields, received), recipientDays, now.getTime());
}

/**
 * Whether a request with this code opens the order. The code is compared before anything else is looked at, in
 * constant time, so the answer time says nothing about the order's state. `recipientDays` is `retentionRecipientDays`
 * of Reglas y precios (#549); without it a delivered or cancelled order does not open.
 */
export function trackOpen117(order: TrackOrder117, code: string, recipientDays: number | null, now: string): { open: true } | { open: false; why: TrackClosed117 } {
  const codeMatches = sameTrackCode117(order.fields.trackCode117, code);
  const track = readTrack117(order.fields.track117);
  if (!codeMatches) return { open: false, why: 'codigo' };
  if (track?.on !== true) return { open: false, why: 'apagado' };
  if (order.deleted) return { open: false, why: 'borrado' };
  if (order.fields.anonymizedAt != null) return { open: false, why: 'retirado' };
  if (!isOrderState(order.fields.state) || !isDeliveryMode(order.fields.modality)) return { open: false, why: 'invalido' };
  if (order.fields.state === 'entregado' || order.fields.state === 'cancelado') {
    if (recipientDays === null) return { open: false, why: 'sin_plazo' };
    if (trackExpiredAt117(order.endedAt, recipientDays, Date.parse(now))) return { open: false, why: 'caducado' };
  }
  return { open: true };
}

/** The answer of `POST /api/v1/public/track`. Nothing else ever leaves: no money, no time, no person. */
export interface PublicTrack117 {
  brand: string;
  folio: string;
  description: string;
  stage: string;
  steps: TrackStep117[];
  modality: 'Envío' | 'Recogen en tienda';
  /** Delivery day, YYYY-MM-DD; the page writes it in the shop's words. */
  date: string;
  /** The shift's name, or null. */
  shift: string | null;
  /** True when a photo can be asked for with the same folio and code. */
  photo: boolean;
}

/** The shift names of `setting.shifts`, by id; a turned-off shift keeps its name because orders point to it. */
export function shiftNames117(setting: Fields | null): Map<string, string> {
  const names = new Map<string, string>();
  if (typeof setting?.shifts !== 'string') return names;
  try {
    const list: unknown = JSON.parse(setting.shifts);
    if (!Array.isArray(list)) return names;
    for (const entry of list) {
      if (typeof entry === 'object' && entry !== null && typeof entry.id === 'string' && typeof entry.label === 'string') names.set(entry.id, entry.label);
    }
  } catch {
    // An unreadable list shows no shift.
  }
  return names;
}

/**
 * The public answer, built field by field from an order that `trackOpen117` opened. The photo counts only when the
 * order is active, tracking is opted in, and the chosen key is allowed and not a reference/private photo. Throws on an
 * order that is not valid: the caller answers 404.
 */
export function buildPublicTrack117(
  fields: Fields,
  shifts: ReadonlyMap<string, string>,
  referenceKeys: ReadonlySet<string> = new Set(),
  allowedPhotos?: ReadonlySet<string>,
): PublicTrack117 {
  const { state, modality } = fields;
  if (!isOrderState(state) || !isDeliveryMode(modality)) throw new Error('track117: pedido inválido');
  if (typeof fields.folio !== 'string' || typeof fields.description !== 'string' || typeof fields.deliveryDate !== 'string') {
    throw new Error('track117: pedido inválido');
  }
  const photoKey = trackPublicPhotoKey117(fields, referenceKeys, allowedPhotos);
  return {
    brand: TRACK_BRAND117,
    folio: fields.folio,
    // Free text limited to the dictionary's text cap, even for old or unvalidated rows.
    description: fields.description.slice(0, SHORT_TEXT_MAX),
    stage: trackStage117(state, modality),
    steps: trackSteps117(state, modality),
    modality: modality === 'envio' ? 'Envío' : 'Recogen en tienda',
    date: fields.deliveryDate,
    shift: typeof fields.shiftId === 'string' ? shifts.get(fields.shiftId) ?? null : null,
    photo: photoKey !== null,
  };
}

/** Every key listed in an `imageKeys` JSON text field. */
export function trackImageKeys117(fields: Fields | null | undefined): string[] {
  const raw = fields?.imageKeys;
  if (typeof raw !== 'string') return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((key): key is string => typeof key === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * The photo keys tracking may publish from its sources: the quote's `sharePhotoKey` while it shares an image, and the
 * bouquet photo of the model. References are excluded by `allowedTrackPhoto117`.
 */
export function trackPhotoSources117(quote: Fields | null | undefined, model: Fields | null | undefined): Set<string> {
  const allowed = new Set<string>();
  if (quote?.shareImage === true && typeof quote.sharePhotoKey === 'string' && PHOTO_KEY.test(quote.sharePhotoKey)) allowed.add(quote.sharePhotoKey);
  if (typeof model?.photoKey === 'string' && PHOTO_KEY.test(model.photoKey)) allowed.add(model.photoKey);
  return allowed;
}

/**
 * The one rule of an allowed tracking photo (#560): a 32-hex key offered by an allowed source (quote share or model
 * photo) and never listed as a reference photo of the order, its quote or any other record.
 */
export function allowedTrackPhoto117(key: unknown, allowedPhotos: ReadonlySet<string>, referenceKeys: ReadonlySet<string> = new Set()): key is string {
  return typeof key === 'string' && PHOTO_KEY.test(key) && allowedPhotos.has(key) && !referenceKeys.has(key);
}

/** Active order states for public tracking photos: pending deposit, delivered/closed, and cancelled never show a photo. */
export const TRACK_PHOTO_ACTIVE_STATES117 = ['confirmado', 'en_produccion', 'listo', 'en_camino'] as const;

/** Whether the order itself is active for a public photo (independent of tracking opt-in and photo source). */
export function trackOrderActive117(fields: Fields): boolean {
  if (fields.anonymizedAt != null) return false;
  if (fields.state === 'en_camino') return fields.modality === 'envio';
  return fields.state === 'confirmado' || fields.state === 'en_produccion' || fields.state === 'listo';
}

/** The chosen photo of an open order, or null; never one of its reference photos or one no longer allowed. */
export function trackPhotoKey117(
  fields: Fields,
  referenceKeys: ReadonlySet<string> = new Set(),
  allowedPhotos?: ReadonlySet<string>,
): string | null {
  const key = readTrack117(fields.track117)?.photoKey;
  if (key === undefined) return null;
  const references = new Set(referenceKeys);
  for (const own of trackImageKeys117(fields)) references.add(own);
  if (allowedPhotos !== undefined) return allowedTrackPhoto117(key, allowedPhotos, references) ? key : null;
  return references.has(key) ? null : key;
}

/**
 * The only guard for public photos: an active order with active opt-in and an allowed non-reference source.
 * Used by the public tracking answer, the photo endpoint, and the local «Ver como cliente» preview.
 */
export function trackPublicPhotoKey117(
  fields: Fields,
  referenceKeys: ReadonlySet<string> = new Set(),
  allowedPhotos?: ReadonlySet<string>,
): string | null {
  if (!trackOrderActive117(fields)) return null;
  if (readTrack117(fields.track117)?.on !== true) return null;
  return trackPhotoKey117(fields, referenceKeys, allowedPhotos);
}
