import type { Fields, FieldValue } from '../protocol/types';
import { encodeBooking117, readBooking117, type Booking117 } from './booking-fields117';
import { shownShifts, type DeliveryRules } from './delivery';
import type { DeliveryMode, OrderState, StateChange } from './order';
import { localDate } from './quote';

/** Editable delivery fields of the v1.17 «Editar entrega» form. */
export type DeliveryEditInput117 = {
  job?: string;
  day?: string;
  ship?: boolean;
  pickup?: string;
  shift?: string;
  dest?: string;
  addr?: string;
  zone?: string;
  details?: string;
  driver?: string;
  surprise?: boolean;
  card?: string;
  reason?: string;
  /** Prefilled form value; the agreed charge is never rewritten by an edit. */
  fee?: string | number;
};

export interface DeliveryEditEnv117 {
  at: string;
  by: string;
  rules: DeliveryRules;
  leadHours: number;
}

export interface DeliveryEditPlan117 {
  /** Only the fields the delivery edit writes. Amounts, recipe and quote stay out. */
  patch: Fields;
  /** Complete resulting order fields, validated by the caller with the shared dictionary. */
  next: Fields;
  warnings: string[];
  reason: string;
  state: OrderState;
  stateChanged: boolean;
  trace: string;
}

const DELIVERY_EDIT_BASE_FIELDS_117 = [
  'deliveryDate', 'modality', 'deliveryTime', 'shiftId', 'zoneId', 'address', 'addressRefs',
  'recipientName', 'recipientPhone', 'cardMessage', 'deliveryMedium',
] as const;
/** Fields written only by the v1.17 «Editar entrega» contract. */
const DELIVERY_EDIT_OWN_FIELDS_117 = [
  'deliveryJob117', 'deliveryDriver117', 'deliverySurprise117', 'deliveryShift117',
  'deliveryZone117', 'deliveryReason117', 'booking117',
] as const;

export const DELIVERY_EDIT_FIELDS_117 = [
  ...DELIVERY_EDIT_BASE_FIELDS_117,
  ...DELIVERY_EDIT_OWN_FIELDS_117,
] as const;

const DELIVERY_EDIT_OWN_FIELD_SET = new Set<string>(DELIVERY_EDIT_OWN_FIELDS_117);
/** Additive delivery data kept on legacy orders that have no booking117. */
const LEGACY_DELIVERY_FIELDS_117 = [
  'deliveryJob117', 'deliveryDriver117', 'deliverySurprise117', 'deliveryShift117',
  'deliveryZone117', 'deliveryReason117',
] as const;
const DELIVERY_EDIT_BUILD_REQUIRED_117 = [...DELIVERY_EDIT_BASE_FIELDS_117, 'ruleOverrides'] as const;
const DELIVERY_EDIT_BUILD_ALLOWED_117 = new Set<string>([
  ...DELIVERY_EDIT_FIELDS_117, 'ruleOverrides', 'state', 'stateHistory',
]);

export interface DeliveryEditRuleEnv117 {
  rules: DeliveryRules;
  leadHours: number;
  at: string;
  by: string;
}

export interface DeliveryEditRulesState117 {
  day: string;
  ship: boolean;
  shift: string;
  zone: string;
  turn: string;
  warnings: string[];
  /** Canonical current-rule ids the saved delivery must point to. */
  shiftId: string | null;
  zoneId: string | null;
}
const DELIVERY_SHIPPING_FIELDS = [
  'address', 'addressRefs', 'shiftId', 'zoneId', 'recipientName', 'recipientPhone', 'deliveryMedium',
] as const;
const FROZEN_EDIT_FIELDS = [
  'quoteId', 'folio', 'origin', 'clientId', 'modelId', 'variantId', 'description', 'lines',
  'itemsCents', 'shippingCents', 'totalCents', 'imageKeys', 'imageNotes',
] as const;
const BOOKING_EDITABLE = new Set(['job', 'driver', 'surprise', 'zone', 'shift', 'reason']);
const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function clean(value: unknown): string | null {
  const result = text(value).trim();
  return result === '' ? null : result;
}

function normalized(value: unknown): string {
  return text(value).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
}

function isValidDay(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return year >= 1 && month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}

function addLocalDays(date: Date, days: number): Date {
  const copy = new Date(date.getTime());
  copy.setDate(copy.getDate() + days);
  return copy;
}

function parseBooking(value: unknown): Booking117 | null {
  return value == null ? null : readBooking117(value);
}

function parseHistory(value: unknown): StateChange[] {
  if (typeof value !== 'string') return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed as StateChange[] : [];
  } catch {
    return [];
  }
}

function parseOverrides(value: unknown): Fields[] {
  if (typeof value !== 'string') return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((entry): entry is Fields => typeof entry === 'object' && entry !== null) : [];
  } catch {
    return [];
  }
}

function deliveryWarnings(
  day: string,
  ship: boolean,
  shift: string,
  zone: string,
  at: string,
  leadHours: number,
  rules: DeliveryRules,
): string[] {
  const warnings: string[] = [];
  const leadDays = Math.ceil(leadHours / 24);
  const earliestDay = localDate(addLocalDays(new Date(at), leadDays));
  if (leadDays > 0 && day < earliestDay) {
    warnings.push(`Se piden ${leadDays} días de anticipación.`);
  }
  if (!ship) return warnings;
  if (rules.noDeliveryDates.includes(day)) warnings.push('No hay envíos programados ese día.');
  const activeShifts = shownShifts(rules.shifts).filter((entry) => !entry.off);
  const selected = activeShifts.find((entry) => normalized(entry.label) === normalized(shift));
  if (!selected) {
    warnings.push('Fuera de los turnos habituales.');
  } else {
    const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
    if (!selected.weekdays.includes(weekday)) warnings.push('El turno no opera ese día.');
  }
  if (rules.zones.length > 0 && !rules.zones.some((entry) => normalized(entry.name) === normalized(zone))) {
    warnings.push('Fuera de la zona de entrega.');
  }
  return warnings;
}

/** Canonical day, turn and zone of a saved delivery, evaluated against the current rules. */
export function deliveryEditRulesState117(
  fields: Fields,
  rules: DeliveryRules,
  leadHours: number,
  at: string,
): DeliveryEditRulesState117 {
  const day = text(fields.deliveryDate).trim();
  const ship = fields.modality === 'envio';
  if (!ship) {
    const turn = text(fields.deliveryTime).trim();
    return {
      day, ship: false, shift: '', zone: '', turn,
      warnings: deliveryWarnings(day, false, '', '', at, leadHours, rules),
      shiftId: null, zoneId: null,
    };
  }
  const booking = parseBooking(fields.booking117);
  let shift = '';
  let zone = '';
  if (booking !== null) {
    shift = booking.shift.trim();
    zone = booking.zone.trim();
  } else {
    const storedShift = text(fields.deliveryShift117).trim();
    const shiftRow = fields.shiftId && fields.shiftId !== 'manual117'
      ? shownShifts(rules.shifts).find((entry) => !entry.off && entry.id === fields.shiftId)
      : undefined;
    shift = storedShift || (shiftRow ? shiftRow.label.trim() : '');
    const storedZone = text(fields.deliveryZone117).trim();
    const zoneRow = fields.zoneId ? rules.zones.find((entry) => entry.id === fields.zoneId) : undefined;
    zone = storedZone || (zoneRow ? zoneRow.name.trim() : '');
  }
  const activeShifts = shownShifts(rules.shifts).filter((entry) => !entry.off);
  const matchedShift = activeShifts.find((entry) => normalized(entry.label) === normalized(shift));
  const matchedZone = rules.zones.find((entry) => normalized(entry.name) === normalized(zone));
  return {
    day,
    ship: true,
    shift,
    zone,
    turn: shift,
    warnings: deliveryWarnings(day, true, shift, zone, at, leadHours, rules),
    shiftId: matchedShift?.id ?? 'manual117',
    zoneId: matchedZone?.id ?? null,
  };
}

function parseOverridesStrict(value: unknown): Fields[] | null {
  if (value == null) return [];
  if (typeof value !== 'string') return null;
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) && parsed.every((entry) => typeof entry === 'object' && entry !== null && !Array.isArray(entry))
      ? parsed as Fields[]
      : null;
  } catch {
    return null;
  }
}

/**
 * Checks the saved delivery against the settings in force when the Worker saves it: canonical
 * ids, required exception reason and the exact associated audit entries, with no extra bypass.
 */
export function deliveryEditRulesProblem117(
  before: Fields,
  after: Fields,
  env: DeliveryEditRuleEnv117,
): string | null {
  const beforeOverrides = parseOverridesStrict(before.ruleOverrides);
  const afterOverrides = parseOverridesStrict(after.ruleOverrides);
  if (beforeOverrides === null || afterOverrides === null) return 'bad_fields:ruleOverrides:auditoria';
  if (
    afterOverrides.length < beforeOverrides.length
    || !beforeOverrides.every((entry, index) => JSON.stringify(entry) === JSON.stringify(afterOverrides[index]))
  ) return 'bad_fields:ruleOverrides:auditoria';
  const added = afterOverrides.slice(beforeOverrides.length);

  const booking = after.booking117 == null ? null : readBooking117(after.booking117);
  if (after.booking117 != null && booking === null) return 'bad_fields:booking117:datos';
  const state = deliveryEditRulesState117(after, env.rules, env.leadHours, env.at);

  let reason = booking !== null ? booking.reason : text(after.deliveryReason117);
  if (booking === null && reason === '') {
    const exception = added[0];
    if (exception?.rule === 'entrega' && typeof exception.reason === 'string' && exception.reason.startsWith('Excepción · ')) {
      reason = exception.reason.slice('Excepción · '.length).trim();
    }
  }
  if (
    reason !== reason.trim()
    || /[\u0000-\u001F\u007F]/.test(reason)
  ) return booking !== null ? 'bad_fields:booking117:motivo' : 'bad_fields:deliveryReason117:motivo';
  const restricted = state.warnings.length > 0;
  if (restricted && reason === '') return 'delivery_reason_required';
  if (restricted && reason.length > 200) return 'bad_fields:deliveryReason117:motivo';
  if (!restricted && reason !== '') return 'bad_fields:ruleOverrides:entrega';
  if (after.modality === 'envio') {
    if ((after.shiftId ?? null) !== state.shiftId) return 'bad_fields:shiftId:reglas';
    if ((after.zoneId ?? null) !== state.zoneId) return 'bad_fields:zoneId:reglas';
  }

  const expected = restricted
    ? [`Excepción · ${reason}`, `Cambió la entrega a ${state.day} · ${state.turn}`]
    : [`Cambió la entrega a ${state.day} · ${state.turn}`];
  if (added.length !== expected.length) return 'bad_fields:ruleOverrides:entrega';
  const first = added[0];
  for (let index = 0; index < added.length; index += 1) {
    const entry = added[index];
    if (
      !entry
      || entry.rule !== 'entrega'
      || entry.reason !== expected[index]
      || typeof entry.at !== 'string'
      || typeof entry.by !== 'string'
      || entry.by !== env.by
      || !Number.isFinite(Date.parse(entry.at))
      || (index > 0 && (entry.at !== first?.at || entry.by !== first?.by))
    ) return 'bad_fields:ruleOverrides:entrega';
  }
  return null;
}

function checkLengths(input: DeliveryEditInput117, ship: boolean): void {
  const job = text(input.job);
  if (job.length > 60) throw new Error('El motivo del pedido es demasiado largo.');
  if (ship) {
    if (text(input.dest).length > 120) throw new Error('El destinatario es demasiado largo.');
    if (text(input.shift).length > 120) throw new Error('El turno es demasiado largo.');
    if (text(input.zone).length > 120) throw new Error('La zona es demasiado larga.');
    if (text(input.driver).length > 120) throw new Error('El repartidor es demasiado largo.');
    if (text(input.addr).length > 500) throw new Error('La dirección es demasiado larga.');
  }
  if (text(input.details).length > 500) throw new Error('Los detalles son demasiado largos.');
  if (text(input.card).length > 500) throw new Error('La tarjeta es demasiado larga.');
}

/**
 * True when a patch attempts the new «Editar entrega» mutation contract: either it carries a field
 * exclusive to that contract, or it has the exact shape emitted by prepareDeliveryEdit117. A
 * simple legacy patch (for example only recipientName) is an ordinary order update.
 */
export function isDeliveryEditFields117(fields: Fields): boolean {
  const keys = Object.keys(fields);
  if (keys.some((key) => DELIVERY_EDIT_OWN_FIELD_SET.has(key))) return true;
  if (!DELIVERY_EDIT_BUILD_REQUIRED_117.every((key) => Object.hasOwn(fields, key))) return false;
  if (!keys.every((key) => DELIVERY_EDIT_BUILD_ALLOWED_117.has(key))) return false;
  const hasBooking = Object.hasOwn(fields, 'booking117');
  const legacyCount = LEGACY_DELIVERY_FIELDS_117.filter((key) => Object.hasOwn(fields, key)).length;
  if (hasBooking && legacyCount > 0) return false;
  if (legacyCount > 0 && legacyCount !== LEGACY_DELIVERY_FIELDS_117.length) return false;
  return Object.hasOwn(fields, 'state') === Object.hasOwn(fields, 'stateHistory');
}

export function isActiveOrder117(state: unknown): state is OrderState {
  return state !== 'entregado' && state !== 'cancelado'
    && ['pendiente_anticipo', 'confirmado', 'en_produccion', 'listo', 'en_camino'].includes(String(state));
}

/**
 * Builds the one-order patch for «Editar entrega». It reuses the v1.17 delivery fields and
 * keeps the agreed amounts, recipe, quote and payments outside the patch.
 */
export function prepareDeliveryEdit117(fields: Fields, input: DeliveryEditInput117, env: DeliveryEditEnv117): DeliveryEditPlan117 {
  const currentState = fields.state as OrderState;
  if (!isActiveOrder117(currentState)) throw new Error('Este pedido ya está cerrado.');

  const currentBooking = parseBooking(fields.booking117);
  if (fields.booking117 != null && currentBooking === null) throw new Error('Revisa los datos de la reserva.');

  const ship = input.ship === undefined ? fields.modality === 'envio' : input.ship === true;
  const legacyShiftRow = fields.shiftId && fields.shiftId !== 'manual117'
    ? shownShifts(env.rules.shifts).find((entry) => !entry.off && entry.id === fields.shiftId)
    : undefined;
  const legacyZoneRow = fields.zoneId ? env.rules.zones.find((entry) => entry.id === fields.zoneId) : undefined;
  const legacyShift = text(fields.deliveryShift117).trim() || (legacyShiftRow?.label.trim() ?? '');
  const legacyZone = text(fields.deliveryZone117).trim() || (legacyZoneRow?.name.trim() ?? '');
  const legacyJob = currentBooking === null ? text(fields.deliveryJob117).trim() : '';
  const legacyDriver = currentBooking === null ? text(fields.deliveryDriver117).trim() : '';
  const legacySurprise = currentBooking === null && fields.deliverySurprise117 === true;
  const legacyReason = currentBooking === null ? text(fields.deliveryReason117) : '';

  const day = text(input.day ?? fields.deliveryDate).trim();
  const pickup = text(input.pickup !== undefined ? input.pickup : fields.deliveryTime).trim();
  const shift = text(input.shift !== undefined ? input.shift : currentBooking !== null ? currentBooking.shift : legacyShift).trim();
  const zone = text(input.zone !== undefined ? input.zone : currentBooking !== null ? currentBooking.zone : legacyZone).trim();
  const addr = text(input.addr !== undefined ? input.addr : fields.address).trim();
  const dest = text(input.dest !== undefined ? input.dest : fields.recipientName).trim();
  const details = text(input.details !== undefined ? input.details : fields.addressRefs).trim();
  const driver = text(input.driver !== undefined ? input.driver : currentBooking !== null ? currentBooking.driver : legacyDriver).trim();
  const job = text(input.job !== undefined ? input.job : currentBooking !== null ? currentBooking.job : legacyJob).trim();
  const card = text(input.card !== undefined ? input.card : fields.cardMessage);
  const surprise = input.surprise !== undefined
    ? input.surprise === true
    : currentBooking !== null ? currentBooking.surprise === true : legacySurprise;

  if (ship && input.fee !== undefined && input.fee !== null) {
    const raw = String(input.fee).trim();
    if (raw !== '' && !/^(?:\d+)(?:[.,]\d{1,2})?$/.test(raw)) throw new Error('Revisa el costo del envío.');
  }
  const complete = ship
    ? shift !== '' && addr !== '' && dest !== '' && zone !== ''
    : TIME.test(pickup);
  if (!isValidDay(day) || !complete) throw new Error('Completa la fecha y los datos de entrega.');
  checkLengths(input, ship);

  const warnings = deliveryWarnings(day, ship, shift, zone, env.at, env.leadHours, env.rules);
  const reasonSource = input.reason !== undefined ? input.reason : currentBooking !== null ? currentBooking.reason : legacyReason;
  const reason = text(reasonSource).replace(/[\u0000-\u001F\u007F]+/g, ' ').trim();
  if (warnings.length > 0 && reason === '') throw new Error('Escribe el motivo de la excepción para continuar.');
  if (warnings.length > 0 && reason.length > 200) throw new Error('El motivo de la excepción es demasiado largo.');
  const finalReason = warnings.length === 0 ? '' : reason;

  const activeShifts = shownShifts(env.rules.shifts).filter((entry) => !entry.off);
  const matchedShift = ship ? activeShifts.find((entry) => normalized(entry.label) === normalized(shift)) : undefined;
  const shiftId = ship ? (matchedShift?.id ?? 'manual117') : null;
  const matchedZone = ship ? env.rules.zones.find((entry) => normalized(entry.name) === normalized(zone)) : undefined;
  const zoneId = ship ? (matchedZone?.id ?? null) : null;

  let booking117: string | undefined;
  if (currentBooking !== null) {
    const updated: Booking117 = {
      ...currentBooking,
      job,
      zone: ship ? zone : '',
      shift: ship ? shift : '',
      driver: ship ? driver : '',
      surprise: ship ? surprise : false,
      reason: finalReason,
    };
    const encoded = encodeBooking117(updated);
    if (encoded === null) throw new Error('Revisa los datos de la reserva.');
    booking117 = encoded;
  }

  const existingOverrides = parseOverrides(fields.ruleOverrides);
  const overrides: Fields[] = [...existingOverrides];
  if (finalReason !== '') {
    overrides.push({ rule: 'entrega', reason: `Excepción · ${finalReason}`, at: env.at, by: env.by });
  }
  const turn = ship ? shift : pickup;
  const trace = `Cambió la entrega a ${day} · ${turn}`;
  overrides.push({ rule: 'entrega', reason: trace, at: env.at, by: env.by });

  const patch: Fields = {
    deliveryDate: day,
    modality: (ship ? 'envio' : 'recoleccion') as DeliveryMode,
    deliveryTime: ship ? null : pickup,
    shiftId,
    zoneId,
    address: ship ? clean(addr) : null,
    addressRefs: ship ? clean(details) : null,
    recipientName: ship ? clean(dest) : null,
    recipientPhone: ship ? (fields.recipientPhone ?? null) : null,
    cardMessage: clean(card),
    deliveryMedium: ship ? (fields.deliveryMedium ?? null) : null,
    ruleOverrides: JSON.stringify(overrides),
    ...(booking117 !== undefined ? { booking117 } : {}),
    ...(currentBooking === null ? {
      deliveryJob117: clean(job),
      deliveryDriver117: ship ? clean(driver) : null,
      deliverySurprise117: ship ? surprise : false,
      deliveryShift117: ship ? clean(shift) : null,
      deliveryZone117: ship ? clean(zone) : null,
      deliveryReason117: clean(finalReason),
    } : {}),
  };

  let state = currentState;
  let stateChanged = false;
  if (currentState === 'en_camino' && !ship) {
    const history = parseHistory(fields.stateHistory);
    history.push({
      from: 'en_camino',
      to: 'listo',
      at: env.at,
      by: env.by,
      reason: 'Cambio a recolección · Listo para recoger',
    });
    patch.state = 'listo';
    patch.stateHistory = JSON.stringify(history);
    state = 'listo';
    stateChanged = true;
  }

  return {
    patch,
    next: { ...fields, ...patch },
    warnings,
    reason: finalReason,
    state,
    stateChanged,
    trace,
  };
}

/**
 * Defensive Worker check for the new delivery-edit mutation. It only accepts the exact
 * active order delivery fields and rejects terminal states, amount/recipe changes and
 * unapproved booking metadata changes.
 */
export function deliveryEditProblem117(before: Fields, after: Fields, env?: DeliveryEditRuleEnv117): string | null {
  const previousState = String(before.state ?? '') as OrderState;
  const nextState = String(after.state ?? '') as OrderState;
  if (!isActiveOrder117(previousState)) return 'order_not_active';
  if (nextState === 'entregado' || nextState === 'cancelado') return 'bad_state_transition';

  if (nextState !== previousState) {
    if (!(previousState === 'en_camino' && nextState === 'listo' && after.modality === 'recoleccion')) {
      return 'bad_state_transition';
    }
  } else if (previousState === 'en_camino' && after.modality === 'recoleccion') {
    return 'bad_state_transition';
  }

  const beforeHistory = parseHistory(before.stateHistory);
  const afterHistory = parseHistory(after.stateHistory);
  if (!beforeHistory.every((entry, index) => JSON.stringify(entry) === JSON.stringify(afterHistory[index]))) {
    return 'bad_fields:stateHistory:auditoria';
  }
  const expectedHistoryLength = beforeHistory.length + (nextState !== previousState ? 1 : 0);
  if (afterHistory.length !== expectedHistoryLength) return 'bad_fields:stateHistory:auditoria';
  if (nextState !== previousState) {
    const latest = afterHistory.at(-1);
    if (!latest || latest.from !== previousState || latest.to !== nextState) {
      return 'bad_fields:stateHistory:auditoria';
    }
  }

  for (const key of FROZEN_EDIT_FIELDS) {
    if (JSON.stringify(before[key] ?? null) !== JSON.stringify(after[key] ?? null)) {
      return `immutable_field:${key}`;
    }
  }

  const beforeBooking = before.booking117 == null ? null : readBooking117(before.booking117);
  const afterBooking = after.booking117 == null ? null : readBooking117(after.booking117);
  if ((before.booking117 ?? null) !== (after.booking117 ?? null)) {
    if (before.booking117 == null) return 'immutable_field:booking117';
    if (beforeBooking === null || afterBooking === null) return 'bad_fields:booking117:datos';
    const left = beforeBooking as unknown as Record<string, unknown>;
    const right = afterBooking as unknown as Record<string, unknown>;
    const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
    for (const key of keys) {
      if (BOOKING_EDITABLE.has(key)) continue;
      if (JSON.stringify(left[key] ?? null) !== JSON.stringify(right[key] ?? null)) {
        return 'immutable_field:booking117';
      }
    }
  }
  if (beforeBooking !== null) {
    for (const key of LEGACY_DELIVERY_FIELDS_117) {
      if (JSON.stringify(before[key] ?? null) !== JSON.stringify(after[key] ?? null)) {
        return `immutable_field:${key}`;
      }
    }
  }

  if (after.modality === 'recoleccion') {
    if (typeof after.deliveryTime !== 'string' || !TIME.test(after.deliveryTime)) {
      return 'bad_fields:deliveryTime:obligatorio';
    }
    for (const key of DELIVERY_SHIPPING_FIELDS) {
      if (after[key] != null) return `bad_fields:${key}:recoleccion`;
    }
    if (afterBooking !== null) {
      if (afterBooking.zone !== '' || afterBooking.shift !== '' || afterBooking.driver !== '' || afterBooking.surprise !== false) {
        return 'bad_fields:booking117:recoleccion';
      }
    } else {
      for (const key of ['deliveryDriver117', 'deliveryShift117', 'deliveryZone117'] as const) {
        if (after[key] != null) return `bad_fields:${key}:recoleccion`;
      }
      if (after.deliverySurprise117 === true) return 'bad_fields:deliverySurprise117:recoleccion';
    }
  } else if (after.modality === 'envio') {
    if (after.deliveryTime != null) return 'bad_fields:deliveryTime:envio';
    for (const key of ['address', 'shiftId', 'recipientName'] as const) {
      const value = after[key];
      if (typeof value !== 'string' || value.trim() === '') return `bad_fields:${key}:obligatorio`;
    }
    if (afterBooking !== null && (afterBooking.zone === '' || afterBooking.shift === '')) {
      return 'bad_fields:booking117:envio';
    }
  } else {
    return 'bad_fields:modality:obligatorio';
  }
  if (env) return deliveryEditRulesProblem117(before, after, env);
  return null;
}

/** Values written by the edit that must stay verbatim compared with the original order. */
export function preservedDeliveryEditFields117(fields: Fields): Fields {
  const result: Fields = {};
  for (const key of [...FROZEN_EDIT_FIELDS, 'paymentChecks117'] as const) {
    if (fields[key] !== undefined) result[key] = fields[key] as FieldValue;
  }
  return result;
}
