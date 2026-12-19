// What the screens of «Envíos» and «Zonas y costos» say (P-11, #95, F-18). Pure, so each wording is
// tested without drawing a screen.
import {
  shiftsOfDay, type DeliveryConflict, type DeliveryRules, type DeliveryShift, type DeliveryZone, type ShiftHours,
} from '../../../shared/src/domain/delivery';
import { formatShopClockTime } from '../catalog/format';
import type { OrderRecord } from '../order/repository';
import { MONTHS_ES } from '../specialDates/dates';
import { pricingMoney } from './pricingPreview';

const NBSP = ' ';
export const DAY_NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'] as const;
export const SHORT_DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'] as const;
/** The week as the shop reads it: Monday first, Sunday last. */
export const WEEK = [1, 2, 3, 4, 5, 6, 0] as const;

export const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
export const dayName = (day: number): string => DAY_NAMES[day] ?? '';

/** The orders that still keep a shift: not cancelled, not delivered, from today on. */
const waiting = (order: Pick<OrderRecord, 'state' | 'deliveryDate'>, today: string) =>
  order.state !== 'cancelado' && order.state !== 'entregado' && order.deliveryDate >= today;

export function rulesOf(data: { shifts?: readonly DeliveryShift[]; zones?: readonly DeliveryZone[]; noDeliveryDates?: readonly string[] } | null): DeliveryRules {
  return { shifts: [...(data?.shifts ?? [])], zones: [...(data?.zones ?? [])], noDeliveryDates: [...(data?.noDeliveryDates ?? [])] };
}

/** Orders still waiting in a shift: they keep its hours if they change. */
export function futureOrdersIn(orders: readonly OrderRecord[], shiftId: string, today: string): number {
  return orders.filter((order) => order.shiftId === shiftId && waiting(order, today)).length;
}

/** Orders still waiting in a shift on one weekday: what «Copiar a otros días» names before the tap. */
export function futureOrdersOn(orders: readonly OrderRecord[], shiftId: string, day: number, today: string): number {
  return orders.filter((order) => order.shiftId === shiftId && waiting(order, today)
    && new Date(`${order.deliveryDate}T12:00:00Z`).getUTCDay() === day).length;
}

/** Any order, past ones too, keeps a shift on its receipt: a shift some order uses is only turned off. */
export function ordersUsing(orders: readonly OrderRecord[], shiftId: string): number {
  return orders.filter((order) => order.shiftId === shiftId).length;
}

/** Shifts «Quitar turno» can take away: shown in «Turnos» (not replaced) and used by no order. */
export function removableShifts(rules: Pick<DeliveryRules, 'shifts'>, orders: readonly OrderRecord[]): number {
  return rules.shifts.filter((shift) => !shift.replacedBy && ordersUsing(orders, shift.id) === 0).length;
}

/** Ends a sentence once: an hour already ends in «p. m.». */
const sentence = (text: string): string => text.endsWith('.') ? text : `${text}.`;

const clockOnly = (value: string) => {
  const text = formatShopClockTime(value);
  const cut = text.indexOf(NBSP);
  return cut < 0 ? text : text.slice(0, cut);
};

/** «4:00 a 7:00 p. m.» in the same half of the day; «11:00 a. m. a 2:00 p. m.» across noon. */
export function hoursText(start: string, end: string): string {
  const sameHalf = (start < '12:00') === (end < '12:00');
  return `${sameHalf ? clockOnly(start) : formatShopClockTime(start)} a ${formatShopClockTime(end)}`;
}

export const shiftLine = (shift: Pick<DeliveryShift, 'label' | 'start' | 'end'>): string => `${shift.label} · ${hoursText(shift.start, shift.end)}`;

function list(words: readonly string[]): string {
  if (words.length <= 1) return words[0] ?? '';
  return `${words.slice(0, -1).join(', ')} y ${words[words.length - 1]}`;
}

/** The days in the shop's week order, read as a run «martes a sábado» when they follow each other. */
function daysWords(days: readonly number[]): { run: boolean; text: string } {
  const ordered = WEEK.filter((day) => days.includes(day));
  if (ordered.length === 0) return { run: false, text: '' };
  const first = WEEK.indexOf(ordered[0]!);
  const run = ordered.length >= 3 && ordered.every((day, index) => WEEK[first + index] === day);
  return run ? { run, text: `${dayName(ordered[0]!)} a ${dayName(ordered[ordered.length - 1]!)}` } : { run, text: list(ordered.map(dayName)) };
}

/** «Sale de martes a sábado», «Sale el lunes». */
export function weekdaysText(shift: Pick<DeliveryShift, 'weekdays' | 'off'>): string {
  if (shift.off) return 'Apagado: no se ofrece ningún día';
  const days = shift.weekdays;
  if (days.length === 0) return 'No sale ningún día';
  if (days.length === 7) return 'Sale toda la semana';
  if (days.length === 1) return `Sale el ${dayName(days[0]!)}`;
  const words = daysWords(days);
  return words.run ? `Sale de ${words.text}` : `Sale ${words.text}`;
}

/** The lines of one day in the week: each shift with its hours, or «Sin envío». */
export function dayLines(shifts: readonly DeliveryShift[], day: number): string[] {
  const live = shiftsOfDay(shifts, day);
  return live.length ? live.map(shiftLine) : ['Sin envío'];
}

const LOCAL_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** «25 de diciembre»; with the year when it is not this year: «1 de enero de 2027». */
export function noDeliveryDateText(date: string, today: string): string {
  const parts = LOCAL_DATE.exec(date);
  if (!parts) return date;
  const text = `${Number(parts[3])} de ${MONTHS_ES[Number(parts[2]) - 1] ?? parts[2]}`;
  return parts[1] === today.slice(0, 4) ? text : `${text} de ${parts[1]}`;
}

export const upcomingDates = (dates: readonly string[], today: string): string[] => [...new Set(dates.filter((date) => date >= today))].sort();

const pad = (value: number) => String(value).padStart(2, '0');
const plain = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

function validDay(year: number, month: number, day: number): boolean {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/**
 * What she writes in «Fecha»: «25 de diciembre», «25/12» or «1 de enero de 2027». Without a year it is the next time
 * that day comes, so «1 de enero» written in December is next year's.
 */
export function readNoDeliveryDate(text: string, today: string): { date: string } | { problem: string } {
  const written = plain(text).replace(/^(?:primero|1(?:ro|[oº°])\.?)(?=\s)/, '1');
  const match = /^(\d{1,2})\s*(?:de\s+|[/-]\s*|\s)\s*([a-z]{3,}|\d{1,2})\.?(?:\s*(?:de\s+|[/-]\s*|\s)\s*(\d{4}))?$/.exec(written);
  if (!match) return { problem: 'Escribe el día y el mes, como 25 de diciembre.' };
  const [, dayText, monthText, yearText] = match;
  const month = /^\d/.test(monthText!) ? Number(monthText)
    : monthText === 'setiembre' ? 9 : MONTHS_ES.findIndex((name) => name.startsWith(monthText!)) + 1;
  const name = MONTHS_ES[month - 1];
  if (!name) return { problem: 'Escribe el día y el mes, como 25 de diciembre.' };
  const day = Number(dayText);
  const thisYear = Number(today.slice(0, 4));
  let year = yearText ? Number(yearText) : thisYear;
  if (!yearText && `${year}-${pad(month)}-${pad(day)}` < today) year += 1;
  // 29 de febrero sin año: el próximo año que lo tenga.
  if (!yearText) while (!validDay(year, month, day) && year < thisYear + 8) year += 1;
  if (!validDay(year, month, day)) return { problem: `${capital(name)} no tiene día ${day}.` };
  const date = `${year}-${pad(month)}-${pad(day)}`;
  if (date < today) return { problem: 'Esa fecha ya pasó.' };
  return { date };
}

/**
 * «19:00», «7:00 p. m.», «7 pm», «7:30am»: the hour as she writes it. Without a.m. or p.m., from 1 to 7 is read in the
 * afternoon, as a shop that delivers by day says «de 4 a 7».
 */
export function readClock(text: string): string | null {
  const written = plain(text).replace(/\s+/g, ' ').replace(/\./g, '');
  const match = /^(\d{1,2})(?:[:h ](\d{2}))?\s*(am|pm|a m|p m|hrs|h)?$/.exec(written);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = match[2] === undefined ? 0 : Number(match[2]);
  const half = match[3]?.replace(' ', '');
  if (minute > 59) return null;
  if (half === 'am' || half === 'pm') {
    if (hour < 1 || hour > 12) return null;
    hour = (hour % 12) + (half === 'pm' ? 12 : 0);
  } else {
    if (hour > 23) return null;
    if (hour >= 1 && hour <= 7) hour += 12;
  }
  return `${pad(hour)}:${pad(minute)}`;
}

/** The Reglas row: «Lunes a sábado · 2 fechas sin envío». */
export function deliverySummary(rules: DeliveryRules, today: string): string {
  const days = WEEK.filter((day) => shiftsOfDay(rules.shifts, day).length > 0);
  const words = daysWords(days);
  const week = days.length === 0 ? 'Sin días de envío' : days.length === 7 ? 'Toda la semana' : capital(words.text);
  const dates = upcomingDates(rules.noDeliveryDates, today).length;
  return dates ? `${week} · ${dates} ${dates === 1 ? 'fecha' : 'fechas'} sin envío` : week;
}

/** The Reglas row: «4 zonas, de $90 a $250». */
export function zonesSummary(zones: readonly DeliveryZone[]): string {
  if (zones.length === 0) return 'Sin zonas: el envío se escribe en cada pedido';
  const costs = zones.map((zone) => zone.suggestedCents);
  const low = Math.min(...costs);
  const high = Math.max(...costs);
  const range = low === high ? pricingMoney(low) : `de ${pricingMoney(low)} a ${pricingMoney(high)}`;
  return `${zones.length} ${zones.length === 1 ? 'zona' : 'zonas'}, ${range}`;
}

/** After new hours with waiting orders: those orders keep what they were promised. */
export function keptOrdersText(count: number, shift: Pick<DeliveryShift, 'label' | 'start' | 'end'>): string {
  return count === 1
    ? sentence(`1 pedido ya apartado en ${shift.label} conserva ${hoursText(shift.start, shift.end)}`)
    : sentence(`${count} pedidos ya apartados en ${shift.label} conservan ${hoursText(shift.start, shift.end)}`);
}

/** «Deshacer» of new hours when an order already took the new shift: it stays, turned off, for that order. */
export function unreplaceKeptText(label: string, was: string, now: string, count: number): string {
  const used = count === 1 ? '1 pedido ya lo usa' : `${count} pedidos ya lo usan`;
  return `${sentence(`${label} volvió a ${was}`)} ${sentence(`El turno de ${now} queda apagado: ${used}`)}`;
}

/**
 * What «Deshacer» of new hours that orders keep leaves, counted at the tap: `used` decides whether the new row can go,
 * and the line names only the orders that took the new hours since the change. A row that came back (`reused`) already
 * had orders, the reason it was kept; `before` is how many, so they are not counted as just taken (re-review of #95, m-N1).
 */
export function unreplaceOutcome(
  orders: readonly OrderRecord[],
  back: { replacementId: string; label: string; was: string; now: string; reused?: boolean; before?: number },
): { used: number; text: string | null } {
  const used = ordersUsing(orders, back.replacementId);
  const taken = Math.max(0, used - (back.before ?? 0));
  return { used, text: taken > 0 ? unreplaceKeptText(back.label, back.was, back.now, taken) : null };
}

/** «El sábado deja de tener Sábado temprano. Sus 2 pedidos apartados lo conservan.» */
export function lossText(day: number, label: string, orders: number): string {
  const kept = orders === 0 ? '' : orders === 1 ? ' Su pedido apartado lo conserva.' : ` Sus ${orders} pedidos apartados lo conservan.`;
  return `El ${dayName(day)} deja de tener ${label}.${kept}`;
}

/** «Miércoles a sábado quedaron igual que el martes.» */
export function equalizedText(from: number, days: readonly number[]): string {
  const target = days.filter((day) => day !== from);
  if (target.length === 1) return `El ${dayName(target[0]!)} quedó igual que el ${dayName(from)}.`;
  return `${capital(daysWords(target).text)} quedaron igual que el ${dayName(from)}.`;
}

export const equalizeLabel = (count: number): string => `Igualar ${count} ${count === 1 ? 'día' : 'días'}`;

/** What a day offers, for «Dejar igual que el martes»: «Mañana, Tarde y Noche». */
export function dayContents(shifts: readonly DeliveryShift[], day: number): string {
  const live = shiftsOfDay(shifts, day);
  return live.length ? list(live.map((shift) => shift.label)) : 'Sin envío';
}

export const overlapText = (first: string, second: string, from: string, until: string): string =>
  sentence(`${first} y ${second} se cruzan de ${hoursText(from, until)}`);

const isZoneOp = (conflict: DeliveryConflict): boolean =>
  conflict.kind !== 'dates' && conflict.kind !== 'full' && conflict.op.kind.startsWith('zone');
export const isZoneQuestion = (conflict: DeliveryConflict): boolean =>
  conflict.kind === 'full' ? conflict.list === 'zones' : isZoneOp(conflict);

const MONTHS_SHORT_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'] as const;
const shortDayText = (date: string): string => {
  const parts = LOCAL_DATE.exec(date);
  if (!parts) return date;
  return `${Number(parts[3])} ${MONTHS_SHORT_ES[Number(parts[2]) - 1] ?? parts[2]}`;
};
const dateWords = (date: string): string => {
  const parts = LOCAL_DATE.exec(date);
  if (!parts) return date;
  return `${Number(parts[3])} de ${MONTHS_ES[Number(parts[2]) - 1] ?? parts[2]}`;
};

/** What a calendar question is about, to say which one no longer applies. */
export function questionSubject(conflict: DeliveryConflict): string {
  if (conflict.kind === 'full') {
    const listName = conflict.list === 'zones' ? 'zonas'
      : conflict.list === 'shifts' ? 'turnos'
        : conflict.list === 'annual' ? 'fechas propias'
          : conflict.list === 'peaks' ? 'fechas fuertes'
            : conflict.list === 'promos' ? 'promociones'
              : conflict.list === 'dates' ? 'fechas'
                : 'fechas sin envío';
    return `la lista de ${listName}`;
  }
  if (conflict.kind === 'dates') {
    if (conflict.field === 'noDeliveryDates' && LOCAL_DATE.test(conflict.id)) return `el ${dateWords(conflict.id)}`;
    if (conflict.id === 'noDeliveryDates') return 'los días sin envío';
    if (conflict.list === 'enabled') return 'los avisos anuales';
    if (conflict.id === 'dates117') return 'las fechas';
  }
  return conflict.label;
}

/** The questions that ended before she answered, named, for the notice and the live region. */
export function expiredQuestionsText(conflicts: readonly DeliveryConflict[]): string {
  const subjects = [...new Set(conflicts.map(questionSubject))];
  return subjects.length === 1
    ? `Ya no aplica la pregunta sobre ${subjects[0]}: la lista cambió.`
    : `Ya no aplican las preguntas sobre ${list(subjects)}: la lista cambió.`;
}

/** How many questions arrived, when there is more than one to read aloud. */
export const newQuestionsText = (count: number): string => `${count} preguntas del otro teléfono esperan tu respuesta.`;

/** The question the other phone left, in words: what stayed there, and what each answer keeps. */
export function questionText(conflict: DeliveryConflict): { text: string; theirs: string; mine: string } {
  if (conflict.kind === 'full') {
    const listName = conflict.list === 'zones' ? 'zonas'
      : conflict.list === 'shifts' ? 'turnos'
        : conflict.list === 'annual' ? 'fechas propias'
          : conflict.list === 'peaks' ? 'fechas fuertes'
            : conflict.list === 'promos' ? 'promociones'
              : conflict.list === 'dates' ? 'fechas'
                : 'fechas sin envío';
    if (conflict.list === 'noDeliveryDates') {
      const dates = conflict.dates ?? [];
      if (dates.length > 0) {
        return {
          text: dates.length === 1
            ? `No cupo: ${shortDayText(dates[0]!)}. Quita días pasados para agregarlo.`
            : `No cupieron: ${list(dates.map(shortDayText))}. Quita días pasados para agregarlos.`,
          theirs: 'Entendido',
          mine: '',
        };
      }
    }
    const names = conflict.names ?? [];
    if (names.length > 0) {
      return {
        text: names.length === 1
          ? `No cupo en ${listName}: ${names[0]}. Quita una para agregarla.`
          : `No cupieron en ${listName}: ${list(names)}. Quita una para agregar cada una.`,
        theirs: 'Entendido',
        mine: '',
      };
    }
    return { text: `En el otro teléfono llenaron la lista de ${listName} y tu cambio no cupo.`, theirs: 'Entendido', mine: '' };
  }
  if (conflict.kind === 'dates') {
    // A day without delivery is on or off in each phone: the text says what each one has, never who changed it.
    if (conflict.field === 'noDeliveryDates' && LOCAL_DATE.test(conflict.id) && typeof conflict.theirs === 'boolean') {
      const day = dateWords(conflict.id);
      return conflict.theirs
        ? { text: `El ${day} es día sin envío en el otro teléfono y en este no.`, theirs: 'Dejarlo sin envío', mine: 'Dejarlo con envío' }
        : { text: `El ${day} es día sin envío en este teléfono y en el otro no.`, theirs: 'Dejarlo con envío', mine: 'Dejarlo sin envío' };
    }
    // Without the base this phone read, nothing tells which phone added or removed it: only what each one has.
    if (conflict.noBase) {
      if (conflict.list === 'enabled') {
        return conflict.theirs
          ? { text: 'Los avisos anuales están encendidos en el otro teléfono y apagados en este.', theirs: 'Dejarlos encendidos', mine: 'Dejarlos apagados' }
          : { text: 'Los avisos anuales están apagados en el otro teléfono y encendidos en este.', theirs: 'Dejarlos apagados', mine: 'Dejarlos encendidos' };
      }
      if (conflict.list === 'annual' || conflict.list === 'peaks' || conflict.list === 'promos') {
        if (conflict.theirs === null) {
          return { text: `${conflict.label} se guardó en este teléfono y no está en el otro.`, theirs: 'Dejarla fuera', mine: 'Agregarla' };
        }
        if (conflict.mine === null) {
          return { text: `${conflict.label} está en el otro teléfono y no se guardó en este.`, theirs: 'Conservarla', mine: 'Quitarla' };
        }
        return { text: `${conflict.label} quedó distinta en cada teléfono.`, theirs: 'Conservar la otra', mine: 'Usar la mía' };
      }
      const what = conflict.field === 'noDeliveryDates' ? 'Los días sin envío son distintos' : 'Las fechas son distintas';
      return { text: `${what} en cada teléfono.`, theirs: 'Conservar la otra', mine: 'Usar la mía' };
    }
    if (conflict.field === 'noDeliveryDates' && conflict.id === 'noDeliveryDates') {
      if (conflict.theirs === null) {
        return {
          text: 'En el otro teléfono se quitaron los días sin envío.',
          theirs: 'Quitarlos también',
          mine: 'Conservarlos',
        };
      }
      if (conflict.mine === null) {
        return {
          text: 'En el otro teléfono cambiaron los días sin envío. Tú los quitaste.',
          theirs: 'Conservarlos',
          mine: 'Dejarlos quitados',
        };
      }
      return { text: 'En el otro teléfono cambiaron los días sin envío.', theirs: 'Conservar la otra', mine: 'Usar la mía' };
    }
    const label = conflict.field === 'noDeliveryDates' && LOCAL_DATE.test(conflict.id)
      ? dateWords(conflict.id)
      : conflict.label;
    if (conflict.theirs === null) {
      return {
        text: `En el otro teléfono se quitó ${label}.`,
        theirs: 'Quitarla también',
        mine: 'Conservarla',
      };
    }
    if (conflict.mine === null) {
      return {
        text: `En el otro teléfono cambió ${label}. Tú la quitaste.`,
        theirs: 'Conservarla',
        mine: 'Dejarla quitada',
      };
    }
    return { text: `En el otro teléfono cambió ${label}.`, theirs: 'Conservar la otra', mine: 'Usar la mía' };
  }
  const zone = isZoneOp(conflict);
  if (conflict.kind === 'removed') {
    return {
      text: `En el otro teléfono quitaron ${conflict.label}.`,
      theirs: zone ? 'Dejarla quitada' : 'Dejarlo quitado',
      mine: zone ? 'Volver a ponerla' : 'Volver a ponerlo',
    };
  }
  // Both values, so she chooses without opening anything (Orquestador, P-11 review).
  if (zone) {
    const theirs = conflict.theirs as Omit<DeliveryZone, 'id'>;
    const mine = conflict.mine as Omit<DeliveryZone, 'id'>;
    const zoneText = (zone: Omit<DeliveryZone, 'id'>, same: boolean) => same ? pricingMoney(zone.suggestedCents) : `${zone.name}, ${pricingMoney(zone.suggestedCents)}`;
    const same = theirs.name === conflict.label && mine.name === conflict.label;
    return {
      text: `En el otro teléfono dejaron ${conflict.label} ${same ? 'en' : 'como'} ${zoneText(theirs, same)}. Tú pusiste ${zoneText(mine, same)}.`,
      theirs: 'Conservar la otra', mine: 'Usar la mía',
    };
  }
  const theirs = conflict.theirs as ShiftHours;
  const mine = conflict.mine as ShiftHours;
  const mineNamed = mine.label === theirs.label ? hoursText(mine.start, mine.end) : `${mine.label} en ${hoursText(mine.start, mine.end)}`;
  if (conflict.theirsOff) {
    return {
      text: `${sentence(`En el otro teléfono apagaron ${conflict.label}`)} ${sentence(`Tú pusiste ${mineNamed}`)}`,
      theirs: 'Conservar la otra', mine: 'Usar la mía',
    };
  }
  const named = theirs.label === conflict.label ? conflict.label : `${conflict.label} como ${theirs.label}`;
  return {
    text: `${sentence(`En el otro teléfono dejaron ${named} en ${hoursText(theirs.start, theirs.end)}`)} ${sentence(`Tú pusiste ${mineNamed}`)}`,
    theirs: 'Conservar la otra', mine: 'Usar la mía',
  };
}

/** A day whose last shift was turned off: the case the walkthrough measures. */
export const dayWithoutShiftsText = (day: number): string => `El ${dayName(day)} queda sin envío. Ese día solo se recoge en tienda.`;

/** How many waiting orders use a shift, in the shift's sheet. */
export function waitingText(count: number): string {
  return count === 1 ? '1 pedido apartado lo usa.' : `${count} pedidos apartados lo usan.`;
}

/** After «Apagar turno»: the orders that wait in it keep it; new orders no longer see it. */
export function offOrdersText(label: string, count: number): string {
  if (count === 0) return `Apagaste ${label}. Ya no se ofrece en pedidos nuevos.`;
  const kept = count === 1 ? 'Su pedido apartado lo conserva' : `Sus ${count} pedidos apartados lo conservan`;
  return `Apagaste ${label}. ${kept}; ya no se ofrece en pedidos nuevos.`;
}

/** After adding a date without delivery on which orders already wait. */
export function dateOrdersText(date: string, today: string, count: number): string {
  const day = noDeliveryDateText(date, today);
  return count === 1 ? `El ${day} ya tiene 1 pedido: conserva lo que se le prometió.`
    : `El ${day} ya tiene ${count} pedidos: conservan lo que se les prometió.`;
}

/** Waiting orders on one date. */
export function futureOrdersOnDate(orders: readonly OrderRecord[], date: string, today: string): number {
  return orders.filter((order) => order.deliveryDate === date && waiting(order, today)).length;
}
