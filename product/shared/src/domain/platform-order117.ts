// Manual platform orders (E-094, #94, web v1.17). Shared by the app API and the Worker so both
// compare the same normalized external reference, freeze the same recipe snapshot and reuse the
// same delivery rules. Platform orders never create a quote, a quote link or a payment.

import type { Fields } from '../protocol/types';
import { readBooking117, type Booking117 } from './booking-fields117';
import { shownShifts, type DeliveryRules, type DeliveryShift, type DeliveryZone } from './delivery';
import { addDays, localDate, type QuoteSnapshotLine } from './quote';

export const PLATFORM_ORIGIN_117 = 'plataforma';
export const PLATFORM_EXCEPTION_RULE_117 = 'entrega';
export const PLATFORM_MANUAL_SHIFT_ID_117 = 'manual117';
export const PLATFORM_REFERENCE_MAX_117 = 120;
export const PLATFORM_REASON_MAX_117 = 200;
export const PLATFORM_DEFAULT_PICKUP_117 = '12:00';

export type PlatformDeliveryRules117 = {
  delivery: DeliveryRules;
  leadHours: number;
};

export type PlatformDeliveryResolution117 = {
  modality: 'recoleccion' | 'envio';
  deliveryDate: string;
  shiftId: string | null;
  zoneId: string | null;
};

export type PlatformCapture117 = {
  description: string;
  /** Confirmed recipe lines, including the chosen presentation data, frozen into the order. */
  lines: readonly QuoteSnapshotLine[];
  clientId?: string | null;
  modelId?: string | null;
  variantId?: string | null;
  imageKeys?: readonly string[] | null;
  imageNotes?: string | null;
  amount: string;
  buyer: string;
  reference: string;
  day: string;
  ship: boolean;
  pickup: string;
  shift: string;
  zone: string;
  fee: string;
  addr: string;
  details: string;
  dest: string;
  phone?: string;
  card: string;
  job?: string;
  reason: string;
};

export type PlatformAssessment117 = {
  error: string;
  warnings: string[];
  itemsCents: number;
  shippingCents: number;
  totalCents: number;
  reference: string;
  buyerName: string;
  description: string;
  day: string;
  shiftId: string | null;
  zoneId: string | null;
  deliveryTime: string | null;
  reason: string;
};

export type PlatformOrderIdentity117 = {
  reference: string;
  buyer: string;
  deliveryDate: string;
  totalCents: number;
};

export type PlatformOrderMatch117<T> = { kind: 'exact' | 'duplicate'; order: T };

const CONTROL_RE = /[\u0000-\u001F\u007F-\u009F]+/g;
const LOCAL_TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

/** External reference identity: accents folded, uppercase, and runs of whitespace collapsed. */
export function normalizePlatformReference117(value: string): string {
  if (typeof value !== 'string') return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Text comparison used for buyer and duplicate review; accents and case do not distinguish people. */
export function normalizePlatformBuyer117(value: string): string {
  if (typeof value !== 'string') return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeDeliveryText117(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Positive amount with at most two decimal places, returned as safe integer cents. */
export function parsePlatformAmount117(raw: string): number | null {
  if (typeof raw !== 'string') return null;
  const text = raw.trim();
  const match = /^(0|[1-9]\d*)(?:[.,](\d{1,2}))?$/.exec(text);
  if (!match) return null;
  const whole = Number(match[1]);
  const fraction = (match[2] ?? '').padEnd(2, '0');
  const cents = whole * 100 + Number(fraction);
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

/** Delivery fee: empty means zero; otherwise a non-negative amount with at most two decimals. */
export function parsePlatformFee117(raw: string): number | null {
  if (typeof raw !== 'string') return null;
  const text = raw.trim();
  if (text === '') return 0;
  const match = /^(0|[1-9]\d*)(?:[.,](\d{1,2}))?$/.exec(text);
  if (!match) return null;
  const whole = Number(match[1]);
  const fraction = (match[2] ?? '').padEnd(2, '0');
  const cents = whole * 100 + Number(fraction);
  return Number.isSafeInteger(cents) && cents >= 0 ? cents : null;
}

export function isPlatformOrderFields117(fields: Fields): boolean {
  return fields.origin === PLATFORM_ORIGIN_117;
}

/** Cancelled and deleted platform orders do not keep an external reference occupied. */
export function isActivePlatformOrderFields117(fields: Fields, deleted = false): boolean {
  return !deleted && isPlatformOrderFields117(fields) && fields.state !== 'cancelado';
}

export function platformOrderBuyer117(fields: Fields): string {
  if (typeof fields.buyer === 'string' && fields.buyer.trim().length > 0) {
    return fields.buyer.trim();
  }
  return readBooking117(fields.booking117)?.buyer ?? '';
}

export function platformOrderReference117(fields: Fields): string {
  if (!isPlatformOrderFields117(fields) || typeof fields.originRef !== 'string') return '';
  return normalizePlatformReference117(fields.originRef);
}

/** Active platform order in the same workshop/database whose normalized external reference matches. */
export function findExactPlatformOrder117<T extends { id: string; fields: Fields; deleted?: boolean }>(
  orders: readonly T[],
  reference: string,
): T | null {
  const wanted = normalizePlatformReference117(reference);
  if (!wanted) return null;
  for (const order of orders) {
    if (!isActivePlatformOrderFields117(order.fields, order.deleted === true)) continue;
    if (platformOrderReference117(order.fields) === wanted) return order;
  }
  return null;
}

export function matchesPlatformGenericDuplicate117(fields: Fields, candidate: PlatformOrderIdentity117): boolean {
  if (fields.state === 'cancelado' || fields.state === 'anulado') return false;
  if (fields.deliveryDate !== candidate.deliveryDate) return false;
  if (typeof fields.totalCents !== 'number' || !Number.isInteger(fields.totalCents) || fields.totalCents !== candidate.totalCents) {
    return false;
  }
  const buyer = normalizePlatformBuyer117(platformOrderBuyer117(fields));
  const wanted = normalizePlatformBuyer117(candidate.buyer);
  return buyer.length > 0 && buyer === wanted;
}

export function findGenericPlatformDuplicate117<T extends { id: string; fields: Fields; deleted?: boolean }>(
  orders: readonly T[],
  candidate: PlatformOrderIdentity117,
): T | null {
  const wanted = normalizePlatformBuyer117(candidate.buyer);
  if (!wanted) return null;
  for (const order of orders) {
    if (order.deleted === true) continue;
    if (matchesPlatformGenericDuplicate117(order.fields, candidate)) return order;
  }
  return null;
}

/**
 * Exact active platform reference wins over a generic buyer/day/amount match. The app uses this
 * order both to review and to submit; the Worker repeats the exact check in its D1 batch.
 */
export function findPlatformOrderMatch117<T extends { id: string; fields: Fields; deleted?: boolean }>(
  orders: readonly T[],
  candidate: PlatformOrderIdentity117,
): PlatformOrderMatch117<T> | null {
  const exact = findExactPlatformOrder117(orders, candidate.reference);
  if (exact !== null) return { kind: 'exact', order: exact };
  const duplicate = findGenericPlatformDuplicate117(orders, candidate);
  return duplicate === null ? null : { kind: 'duplicate', order: duplicate };
}

export function platformExceptionReason117(fields: Fields): string {
  let entries: unknown;
  try {
    entries = JSON.parse(String(fields.ruleOverrides ?? '[]'));
  } catch {
    return '';
  }
  if (!Array.isArray(entries)) return '';
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const entry = entries[index] as { rule?: unknown; reason?: unknown } | null;
    if (entry?.rule === PLATFORM_EXCEPTION_RULE_117 && typeof entry.reason === 'string' && entry.reason.trim().length > 0) {
      return entry.reason.trim();
    }
  }
  return '';
}

function parseDay117(value: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!Number.isInteger(year) || year < 1 || month < 1 || month > 12 || day < 1) return null;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  return days !== undefined && day <= days ? { year, month, day } : null;
}

function resolveShiftId117(rules: PlatformDeliveryRules117, label: string): string | null {
  const wanted = normalizeDeliveryText117(label);
  if (!wanted) return null;
  const active = shownShifts(rules.delivery.shifts).filter((shift) => !shift.off);
  return active.find((shift) => normalizeDeliveryText117(shift.label) === wanted)?.id ?? PLATFORM_MANUAL_SHIFT_ID_117;
}

function resolveZoneId117(rules: PlatformDeliveryRules117, name: string): string | null {
  const wanted = normalizeDeliveryText117(name);
  if (!wanted) return null;
  return rules.delivery.zones.find((zone) => normalizeDeliveryText117(zone.name) === wanted)?.id ?? null;
}

/** Same delivery warnings as own booking, without the deposit warning that does not apply here. */
export function platformDeliveryWarnings117(
  input: PlatformDeliveryResolution117,
  rules: PlatformDeliveryRules117,
  now: string,
): string[] {
  const warnings: string[] = [];
  const leadDays = Math.ceil((rules.leadHours ?? 0) / 24);
  const nowDate = new Date(now);
  if (Number.isFinite(nowDate.getTime())) {
    const earliestDay = addDays(localDate(nowDate), leadDays);
    if (input.deliveryDate < earliestDay) warnings.push(`Se piden ${leadDays} días de anticipación.`);
  }
  if (input.modality === 'envio') {
    if (rules.delivery.noDeliveryDates.includes(input.deliveryDate)) {
      warnings.push('No hay envíos programados ese día.');
    }
    const activeShifts = shownShifts(rules.delivery.shifts).filter((shift) => !shift.off);
    const selectedShift = activeShifts.find((shift) => shift.id === input.shiftId);
    if (!selectedShift) {
      warnings.push('Fuera de los turnos habituales.');
    } else {
      const weekday = new Date(`${input.deliveryDate}T12:00:00Z`).getUTCDay();
      if (!selectedShift.weekdays.includes(weekday)) warnings.push('El turno no opera ese día.');
    }
    if (
      rules.delivery.zones.length > 0 &&
      !rules.delivery.zones.some((zone) => zone.id === input.zoneId)
    ) {
      warnings.push('Fuera de la zona de entrega.');
    }
  }
  return warnings;
}

function cleanText117(value: string | undefined | null): string | null {
  const trimmed = (value ?? '').trim();
  return trimmed.length > 0 ? trimmed : null;
}

function platformLengthError117(capture: PlatformCapture117, shipping: boolean): string | null {
  if (capture.description.trim().length > 120) return 'El nombre de la receta es demasiado largo.';
  if (capture.buyer.trim().length > 120) return 'El nombre de quien encarga es demasiado largo.';
  if (typeof capture.job === 'string' && capture.job.trim().length > 60) return 'El motivo del pedido es demasiado largo.';
  if (shipping) {
    if (capture.dest.trim().length > 120) return 'El destinatario es demasiado largo.';
    if (capture.shift.trim().length > 120) return 'El turno es demasiado largo.';
    if (capture.zone.trim().length > 120) return 'La zona es demasiado larga.';
    if (capture.addr.trim().length > 500) return 'La dirección es demasiado larga.';
  }
  if (capture.details.trim().length > 500) return 'Los detalles son demasiado largos.';
  if (capture.card.trim().length > 500) return 'La tarjeta es demasiado larga.';
  return null;
}

export function startPlatformDelivery117(
  rules: PlatformDeliveryRules117,
  now: string,
): Pick<PlatformCapture117, 'day' | 'ship' | 'pickup' | 'shift' | 'zone' | 'fee' | 'addr' | 'details' | 'dest' | 'phone' | 'card' | 'reason'> {
  const activeShifts = shownShifts(rules.delivery.shifts).filter((shift) => !shift.off);
  const firstShift = activeShifts[0];
  const firstZone = rules.delivery.zones[0];
  const nowDate = new Date(now);
  const day = Number.isFinite(nowDate.getTime()) ? addDays(localDate(nowDate), 1) : localDate(new Date());
  return {
    day,
    ship: false,
    pickup: PLATFORM_DEFAULT_PICKUP_117,
    shift: firstShift?.label ?? '',
    zone: firstZone?.name ?? '',
    fee: '0',
    addr: '',
    details: '',
    dest: '',
    phone: '',
    card: '',
    reason: '',
  };
}

export function assessPlatformCapture117(
  capture: PlatformCapture117,
  rules: PlatformDeliveryRules117,
  now: string,
): PlatformAssessment117 {
  const shipping = capture.ship === true;
  const feeParsed = shipping ? parsePlatformFee117(capture.fee) : 0;
  const amountParsed = parsePlatformAmount117(capture.amount);
  const itemsCents = amountParsed ?? 0;
  const shippingCents = feeParsed ?? 0;
  const totalCents = itemsCents + shippingCents;
  const reference = normalizePlatformReference117(capture.reference ?? '');
  const day = typeof capture.day === 'string' ? capture.day.trim() : '';
  const buyerName = typeof capture.buyer === 'string' ? capture.buyer.trim() : '';
  const description = typeof capture.description === 'string' ? capture.description.trim() : '';
  const reasonText = typeof capture.reason === 'string' ? capture.reason.replace(CONTROL_RE, ' ').trim() : '';

  const make = (error: string, warnings: string[]): PlatformAssessment117 => ({
    error,
    warnings,
    itemsCents,
    shippingCents,
    totalCents,
    reference,
    buyerName,
    description,
    day,
    shiftId: null,
    zoneId: null,
    deliveryTime: null,
    reason: reasonText,
  });

  if (shipping && feeParsed === null) return make('Revisa el costo del envío.', []);
  if (
    !Number.isSafeInteger(itemsCents) ||
    !Number.isSafeInteger(shippingCents) ||
    !Number.isSafeInteger(totalCents)
  ) {
    return make('El total excede el monto permitido.', []);
  }
  if (!description || !Array.isArray(capture.lines) || capture.lines.length === 0) {
    return make('Completa la receta del pedido.', []);
  }
  if (!reference) return make('El folio de la plataforma es obligatorio.', []);
  if (reference.length > PLATFORM_REFERENCE_MAX_117) return make('El folio de la plataforma es demasiado largo.', []);

  const deliveryComplete = shipping
    ? capture.shift.trim() !== '' &&
      capture.addr.trim() !== '' &&
      capture.dest.trim() !== '' &&
      capture.zone.trim() !== ''
    : LOCAL_TIME.test(capture.pickup);
  if (!day || parseDay117(day) === null || !deliveryComplete) {
    return make('Completa la fecha y los datos de entrega.', []);
  }

  if (!buyerName) return make('Indica quién encarga el ramo.', []);
  const longError = platformLengthError117(capture, shipping);
  if (longError !== null) return make(longError, []);
  if (amountParsed === null) return make('Revisa el importe de la plataforma.', []);

  const shiftId = shipping ? resolveShiftId117(rules, capture.shift) : null;
  const zoneId = shipping ? resolveZoneId117(rules, capture.zone) : null;
  const warnings = platformDeliveryWarnings117(
    { modality: shipping ? 'envio' : 'recoleccion', deliveryDate: day, shiftId, zoneId },
    rules,
    now,
  );
  const reason = reasonText;
  if (warnings.length > 0 && reason.length > PLATFORM_REASON_MAX_117) {
    return { ...make('El motivo de la excepción es demasiado largo.', warnings), shiftId: shipping ? shiftId : null, zoneId: shipping ? zoneId : null };
  }
  if (warnings.length > 0 && !reason) {
    return { ...make('Escribe el motivo de la excepción para continuar.', warnings), shiftId: shipping ? shiftId : null, zoneId: shipping ? zoneId : null };
  }
  return {
    error: '',
    warnings,
    itemsCents,
    shippingCents,
    totalCents,
    reference,
    buyerName,
    description,
    day,
    shiftId: shipping ? shiftId : null,
    zoneId: shipping ? zoneId : null,
    deliveryTime: shipping ? null : capture.pickup,
    reason,
  };
}

/** The frozen platform order fields. Folio is assigned by the sync engine; no quote or payment is created. */
export function platformOrderFields117(
  capture: PlatformCapture117,
  assessment: PlatformAssessment117,
  author: string,
  now: string,
): Fields {
  if (assessment.error) throw new Error(assessment.error);
  const shipping = capture.ship === true;
  const fields: Fields = {
    description: assessment.description,
    lines: JSON.stringify(capture.lines),
    ...(capture.clientId != null ? { clientId: capture.clientId } : {}),
    ...(capture.modelId != null ? { modelId: capture.modelId } : {}),
    ...(capture.variantId != null ? { variantId: capture.variantId } : {}),
    ...(capture.imageKeys != null ? { imageKeys: JSON.stringify(capture.imageKeys) } : {}),
    ...(capture.imageKeys != null && capture.imageNotes != null ? { imageNotes: capture.imageNotes } : {}),
    createdAt: now,
    createdBy: author,
    origin: PLATFORM_ORIGIN_117,
    originRef: assessment.reference,
    buyer: assessment.buyerName,
    itemsCents: assessment.itemsCents,
    shippingCents: assessment.shippingCents,
    totalCents: assessment.totalCents,
    modality: shipping ? 'envio' : 'recoleccion',
    deliveryDate: assessment.day,
    deliveryTime: shipping ? null : assessment.deliveryTime,
    shiftId: shipping ? assessment.shiftId : null,
    zoneId: shipping ? assessment.zoneId : null,
    address: shipping ? cleanText117(capture.addr) : null,
    addressRefs: shipping ? cleanText117(capture.details) : null,
    recipientName: shipping ? cleanText117(capture.dest) : null,
    recipientPhone: shipping ? cleanText117(capture.phone) : null,
    cardMessage: cleanText117(capture.card),
    // «Solo para el taller» viaja en el campo interno canónico, nunca en la proyección pública ni en Agenda.
    ...(typeof capture.job === 'string' && capture.job.trim() !== '' ? { deliveryJob117: capture.job.trim() } : {}),
    pickupByOther: false,
    state: 'confirmado',
    stateHistory: '[]',
    ruleOverrides: assessment.warnings.length > 0
      ? JSON.stringify([{
          rule: PLATFORM_EXCEPTION_RULE_117,
          reason: assessment.reason,
          at: now,
          by: author,
        }])
      : null,
  };
  return fields;
}

/** Read-only booking-shaped metadata so Agenda can show a platform order without fabricating a quote. */
export function platformAgendaMeta117(
  fields: Fields,
  shifts: readonly DeliveryShift[],
  zones: readonly DeliveryZone[],
): Booking117 | null {
  if (!isPlatformOrderFields117(fields)) return null;
  const buyer = platformOrderBuyer117(fields);
  const reference = platformOrderReference117(fields);
  const createdAt = typeof fields.createdAt === 'string' ? fields.createdAt : '';
  if (!buyer || !reference || !createdAt) return null;
  const shipping = fields.modality === 'envio';
  const shiftId = typeof fields.shiftId === 'string' ? fields.shiftId : '';
  const zoneId = typeof fields.zoneId === 'string' ? fields.zoneId : '';
  const shift = shipping ? shifts.find((entry) => entry.id === shiftId)?.label ?? '' : '';
  const zone = shipping ? zones.find((entry) => entry.id === zoneId)?.name ?? '' : '';
  // La meta de Agenda conserva la forma Booking117: el canal debe ser un ClientChannel interno.
  // El origen Plataforma vive en el pedido (origin/originRef) y aquí en version/option, no en channel.
  const internalChannel: Booking117['channel'] = 'Mostrador';
  return {
    version: PLATFORM_ORIGIN_117,
    option: reference,
    answeredAt: createdAt,
    job: '',
    buyer,
    channel: internalChannel,
    zone,
    shift,
    driver: '',
    surprise: false,
    paidAt: null,
    reason: platformExceptionReason117(fields),
  };
}
