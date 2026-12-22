import type { PaymentMethod } from '../../../shared/src/domain/order';
import type { ClientChannel } from '../../../shared/src/domain/quote';
import type { Booking117 } from '../../../shared/src/domain/booking-fields117';
import type { DeliveryRules } from '../../../shared/src/domain/delivery';
import { shownShifts } from '../../../shared/src/domain/delivery';
import { localDate } from '../../../shared/src/domain/quote';
import { agreedOrder117 } from '../../../shared/src/domain/booking117';
import { extrasCents545, type Extra545 } from '../../../shared/src/domain/additions117';
import { suggestedAdvance } from './payments';
import { money117 } from '../quote/publicCard117';
import { clientChannelFromBooking118, parseHour118 } from './booking118';
import { completePhone } from '../quote/phone';

export type BookForm117 = {
  job: string;
  buyer: string;
  channel: Booking117['channel'];
  /** Canal exacto de la clienta en Apartar v1.18; el registro booking117 conserva un valor compatible. */
  clientChannel?: ClientChannel;
  /** Clienta real elegida o ya guardada en el alta explícita de Apartar v1.18. */
  clientId?: string | null;
  /** Teléfono de quien recibe en domicilio (campo del pedido, no de booking117). */
  phone?: string;
  /** Hora acordada v1.18 en 24 h; vacía es válida (sin hora). Si falta, se usan pickup/shift de v1.17. */
  hour?: string;
  day: string;
  ship: boolean;
  pickup: string;
  shift: string;
  dest: string;
  addr: string;
  zone: string;
  details: string;
  driver: string;
  surprise: boolean;
  fee: string;
  card: string;
  amt: string;
  method: PaymentMethod;
  at: string;
  reason: string;
  receivedBy?: string;
  extras?: Extra545[];
};

export type Rules117 = {
  delivery: DeliveryRules;
  leadHours: number;
  detailIdeas?: string[];
};

export type Agreed117 = NonNullable<ReturnType<typeof agreedOrder117>>;

const AMOUNT_ERROR_117 =
  'Revisa el importe y la fecha real del pago. No puede ser futura.';

function pad2_117(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function pad4_117(n: number): string {
  const s = String(n);
  return s.length >= 4 ? s : '0'.repeat(4 - s.length) + s;
}

function localStamp117(d: Date): string {
  return `${pad4_117(d.getFullYear())}-${pad2_117(d.getMonth() + 1)}-${pad2_117(d.getDate())}T${pad2_117(d.getHours())}:${pad2_117(d.getMinutes())}`;
}

function addLocalDays117(date: Date, days: number): Date {
  const copy = new Date(date.getTime());
  copy.setDate(copy.getDate() + days);
  return copy;
}

function norm117(value: string): string {
  return value.trim().toLowerCase();
}

function parseMoney117(raw: string): number | null {
  const s = (raw ?? '').trim();
  if (s === '') return 0;

  const m = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(s);
  if (!m) return null;

  const whole = m[1] ?? '';
  const frac = m[2] ?? '';

  let wholeValue = 0;
  for (let i = 0; i < whole.length; i += 1) {
    const digit = whole.charCodeAt(i) - 48;
    if (wholeValue > Math.floor((Number.MAX_SAFE_INTEGER - digit) / 10)) {
      return null;
    }
    wholeValue = wholeValue * 10 + digit;
  }

  let fracValue = 0;
  if (frac.length === 1) {
    fracValue = (frac.charCodeAt(0) - 48) * 10;
  } else if (frac.length === 2) {
    fracValue = (frac.charCodeAt(0) - 48) * 10 + (frac.charCodeAt(1) - 48);
  }

  if (wholeValue > Math.floor((Number.MAX_SAFE_INTEGER - fracValue) / 100)) {
    return null;
  }

  const cents = wholeValue * 100 + fracValue;
  return Number.isSafeInteger(cents) ? cents : null;
}

function daysInMonth117(year: number, month: number): number {
  if (month === 2) {
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    return leap ? 29 : 28;
  }
  if (month === 4 || month === 6 || month === 9 || month === 11) return 30;
  return 31;
}

function validDate117(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;
  return day <= daysInMonth117(year, month);
}

function parseDay117(value: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const year = Number(m[1] ?? '0');
  const month = Number(m[2] ?? '0');
  const day = Number(m[3] ?? '0');
  if (!validDate117(year, month, day)) return null;
  return { year, month, day };
}

function isValidDay117(value: string): boolean {
  return parseDay117(value) !== null;
}

function isValidTime117(value: string): boolean {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function parseLocalStamp117(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!m) return null;

  const year = Number(m[1] ?? '0');
  const month = Number(m[2] ?? '0');
  const day = Number(m[3] ?? '0');
  const hour = Number(m[4] ?? '0');
  const minute = Number(m[5] ?? '0');

  if (!validDate117(year, month, day)) return null;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;

  const d = new Date(0);
  d.setFullYear(year, month - 1, day);
  d.setHours(hour, minute, 0, 0);

  if (!Number.isFinite(d.getTime())) return null;
  if (
    d.getFullYear() !== year ||
    d.getMonth() !== month - 1 ||
    d.getDate() !== day ||
    d.getHours() !== hour ||
    d.getMinutes() !== minute
  ) {
    return null;
  }
  return d;
}

function lengthError117(b: BookForm117, shipping: boolean): string | null {
  if (b.job.length > 60) return 'El motivo del pedido es demasiado largo.';
  if (b.buyer.length > 120) return 'El nombre de quien encarga es demasiado largo.';

  if (shipping) {
    if (b.dest.length > 120) return 'El destinatario es demasiado largo.';
    if (b.shift.length > 120) return 'El turno es demasiado largo.';
    if (b.zone.length > 120) return 'La zona es demasiado larga.';
    if (b.driver.length > 120) return 'El repartidor es demasiado largo.';
    if (b.addr.length > 500) return 'La dirección es demasiado larga.';
    if ((b.phone ?? '').length > 30) return 'El teléfono del envío es demasiado largo.';
  }

  if (b.details.length > 500) return 'Los detalles son demasiado largos.';
  if (b.card.length > 500) return 'La tarjeta es demasiado larga.';

  return null;
}

export function startBook117(a: Agreed117, r: Rules117, now: string): BookForm117 {
  const nowDate = new Date(now);
  const tomorrow = addLocalDays117(nowDate, 1);
  const activeShifts = shownShifts(r.delivery.shifts).filter((s) => !s.off);
  const firstShift = activeShifts[0];
  const firstZone = r.delivery.zones[0];

  return {
    job: a.job,
    buyer: '',
    channel: a.channel as Booking117['channel'],
    clientChannel: clientChannelFromBooking118(a.channel),
    clientId: typeof a.snapshot.clientId === 'string' ? a.snapshot.clientId : null,
    phone: '',
    day: localDate(tomorrow),
    ship: false,
    pickup: '12:00',
    shift: firstShift?.label ?? '',
    dest: '',
    addr: '',
    zone: firstZone?.name ?? '',
    details: '',
    driver: '',
    surprise: false,
    fee: '0',
    card: '',
    amt: '0',
    method: 'transferencia' as PaymentMethod,
    at: localStamp117(nowDate),
    reason: '',
  };
}

export function assessBook117(
  b: BookForm117,
  a: Agreed117,
  r: Rules117,
  now: string,
): {
  error: string;
  errorField: string | null;
  warnings: string[];
  total: number;
  fee: number;
  amount: number;
  suggested: number;
  paidAt: string | null;
  shiftId: string | null;
  shiftLabel: string | null;
  pickupTime: string | null;
  zoneId: string | null;
} {
  const shipping = b.ship === true;
  const feeParsed = shipping ? parseMoney117(b.fee) : 0;
  const baseCents = Number(a.snapshot.itemsCents);
  const itemsCents = baseCents + extrasCents545(b.extras ?? [], baseCents);
  const fee = feeParsed === null ? 0 : feeParsed;
  const total = itemsCents + (shipping ? fee : 0);
  let suggested = 0;
  const activeShifts = shownShifts(r.delivery.shifts).filter((s) => !s.off);
  const v118Hour = b.hour !== undefined;
  const hourText = (b.hour ?? '').trim();
  const parsedHour = v118Hour && hourText !== '' ? parseHour118(hourText) : null;
  const hourValue = parsedHour && parsedHour.ok ? parsedHour.value : null;
  const pickupHour = !shipping && v118Hour ? hourValue : null;

  let shiftId: string | null = null;
  let shiftLabel: string | null = null;
  if (shipping) {
    if (v118Hour) {
      shiftLabel = hourValue ?? '';
      shiftId = hourValue === null ? null : 'manual117';
    } else {
      const shiftKey = norm117(b.shift);
      let known = false;
      for (const s of activeShifts) {
        if (norm117(s.label) === shiftKey) {
          shiftId = s.id;
          shiftLabel = s.label;
          known = true;
          break;
        }
      }
      if (!known) {
        shiftId = 'manual117';
        shiftLabel = b.shift.trim();
      }
    }
  }

  let zoneId: string | null = null;
  if (shipping) {
    const zoneKey = norm117(b.zone);
    for (const z of r.delivery.zones) {
      if (norm117(z.name) === zoneKey) {
        zoneId = z.id;
        break;
      }
    }
  }

  const pickupTime = shipping ? null : (v118Hour ? pickupHour : b.pickup.trim());
  const amountParsed = parseMoney117(b.amt);
  const amount = amountParsed === null ? 0 : amountParsed;
  let paidAt: string | null = null;

  const make = (
    error: string,
    warnings: string[],
    errorField: string | null = null,
  ): {
    error: string;
    errorField: string | null;
    warnings: string[];
    total: number;
    fee: number;
    amount: number;
    suggested: number;
    paidAt: string | null;
    shiftId: string | null;
    shiftLabel: string | null;
    pickupTime: string | null;
    zoneId: string | null;
  } => ({
    error,
    errorField,
    warnings,
    total,
    fee,
    amount,
    suggested,
    paidAt,
    shiftId,
    shiftLabel,
    pickupTime,
    zoneId,
  });

  if (shipping && feeParsed === null) {
    return make('Revisa el costo del envío.', [], 'fee');
  }

  if (
    !Number.isSafeInteger(itemsCents) ||
    (shipping && feeParsed !== null && !Number.isSafeInteger(feeParsed)) ||
    !Number.isSafeInteger(total)
  ) {
    return make('El total excede el monto permitido.', [], 'fee');
  }

  suggested = suggestedAdvance(total, a.percent);

  if (v118Hour && parsedHour && !parsedHour.ok) {
    return make(parsedHour.error, [], 'hour');
  }

  if (!b.day || !isValidDay117(b.day)) {
    return make('Elige el día de entrega.', [], 'day');
  }

  if (shipping) {
    if (b.zone.trim() === '') return make('Elige la zona del envío.', [], 'zone');
    if (b.addr.trim() === '') return make('Escribe la calle y el número.', [], 'addr');
    if (b.dest.trim() === '') return make('Escribe quién recibe el ramo.', [], 'dest');
    if ((b.phone ?? '').trim() !== '' && !completePhone(b.phone ?? '')) {
      return make('Revisa el teléfono del envío: son 10 dígitos.', [], 'phone');
    }
  } else if (v118Hour) {
    // La hora vacía es válida en v1.18: «sin hora».
  } else if (!isValidTime117(b.pickup)) {
    return make('Revisa la hora de recolección.', [], 'pickup');
  }

  if (!b.buyer.trim()) {
    const earlyWarnings: string[] = [];
    if (amount < suggested) {
      earlyWarnings.push(`Anticipo sugerido de ${a.percent} % (${money117(suggested)}).`);
    }
    if (shipping) {
      if (r.delivery.noDeliveryDates.includes(b.day)) {
        earlyWarnings.push('No hay envíos programados ese día.');
      }
      if (!v118Hour) {
        const earlyShiftKey = norm117(b.shift);
        const earlyShift = activeShifts.find((s) => norm117(s.label) === earlyShiftKey);
        if (!earlyShift) {
          earlyWarnings.push('Fuera de los turnos habituales.');
        } else {
          const earlyWeekday = new Date(`${b.day}T12:00:00`).getDay();
          if (!earlyShift.weekdays.includes(earlyWeekday)) {
            earlyWarnings.push('El turno no opera ese día.');
          }
        }
      }
      const earlyZoneKey = norm117(b.zone);
      if (
        r.delivery.zones.length > 0 &&
        !r.delivery.zones.some((z) => norm117(z.name) === earlyZoneKey)
      ) {
        earlyWarnings.push('Fuera de la zona de entrega.');
      }
    }
    return make('Indica quién encarga el ramo.', earlyWarnings, 'buyer');
  }

  const longError = lengthError117(b, shipping);
  if (longError !== null) {
    return make(longError, [], 'buyer');
  }

  if (amountParsed === null) {
    return make(AMOUNT_ERROR_117, [], 'amt');
  }

  if (amount < 0 || amount > total) {
    return make(AMOUNT_ERROR_117, [], 'amt');
  }

  if (amount > 0) {
    const pay = parseLocalStamp117(b.at);
    if (pay === null) {
      return make(AMOUNT_ERROR_117, [], 'at');
    }
    const nowMs = Date.parse(now);
    if (!Number.isFinite(nowMs) || pay.getTime() > nowMs) {
      return make(AMOUNT_ERROR_117, [], 'at');
    }
    paidAt = pay.toISOString();
  } else {
    paidAt = null;
  }

  const leadDays = Math.ceil(r.leadHours / 24);
  const nowDate = new Date(now);
  const earliestDay = localDate(addLocalDays117(nowDate, leadDays));

  const warnings: string[] = [];

  if (amount < suggested) {
    warnings.push(`Anticipo sugerido de ${a.percent} % (${money117(suggested)}).`);
  }

  if (b.day < earliestDay) {
    warnings.push(`Se piden ${leadDays} días de anticipación.`);
  }

  if (shipping) {
    if (r.delivery.noDeliveryDates.includes(b.day)) {
      warnings.push('No hay envíos programados ese día.');
    }

    if (!v118Hour) {
      const shiftKey = norm117(b.shift);
      const selectedShift = activeShifts.find((s) => norm117(s.label) === shiftKey);
      if (!selectedShift) {
        warnings.push('Fuera de los turnos habituales.');
      } else {
        const weekday = new Date(`${b.day}T12:00:00`).getDay();
        if (!selectedShift.weekdays.includes(weekday)) {
          warnings.push('El turno no opera ese día.');
        }
      }
    }

    const zoneKey = norm117(b.zone);
    if (
      r.delivery.zones.length > 0 &&
      !r.delivery.zones.some((z) => norm117(z.name) === zoneKey)
    ) {
      warnings.push('Fuera de la zona de entrega.');
    }
  }

  if (warnings.length > 0 && b.reason.length > 200) {
    return make('El motivo de la excepción es demasiado largo.', warnings, 'reason');
  }

  if (warnings.length > 0 && !b.reason.trim()) {
    return make('Escribe el motivo de la excepción para continuar.', warnings, 'reason');
  }

  return make('', warnings);
}
