// Club Florece web v1.17 (#566, design rule 5): the day the client can pick up her «Arreglo sorpresa».
// It is the rule of `giftDate()` in the approved HTML v1.17, written once here so the app and the Worker say the same:
// - at least two calendar days after today, in the shop's calendar;
// - Monday to Saturday (never Sunday);
// - not a rest day of the shop (a weekday with no delivery shift) and not a no-delivery date of the shop;
// - not a high-demand day: a high season of #547 (`dates117.peaks`, from and to included) or the seven days that end
//   on a strong date of #547 that is on (`dates117.annual`).
//
// The calendar comes from the `setting` record: `noDeliveryWeekdays`, `noDeliveryDates` and `dates117` (#547, read
// with `readDates547`). Only when the record has no readable `dates117` do the three weeks of #199 stand in: the week
// of seven days that ends on San Valentín, Día de las Flores Amarillas and Día de las Madres.
// No date here is personal data: they are public holidays and the shop's own settings.

import { readDates547, type Dates547 } from './dates117';

const LOCAL_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

/** «al menos dos días de calendario después de hoy». */
export const GIFT_LEAD_DAYS = 2;
/** A high-demand window is the week of seven days that ends on its strong date (the strong date included). */
export const HIGH_DEMAND_DAYS = 7;
/** How far the calendar looks for the first free day; past it there is no day to offer. */
export const GIFT_HORIZON_DAYS = 370;
export const SUNDAY = 0;

/** A strong date of the shop on one calendar day (YYYY-MM-DD), with the name the notice shows. */
export interface StrongDate117 {
  name: string;
  date: string;
}

/** The three dates of #199, by month and day. They stand for #547 while #547 has no list. */
export const CLUB_STRONG_DATES_199: readonly { id: string; name: string; month: number; day: number }[] = Object.freeze([
  Object.freeze({ id: 'san-valentin', name: 'San Valentín', month: 2, day: 14 }),
  Object.freeze({ id: 'flores-amarillas', name: 'Día de las Flores Amarillas', month: 3, day: 21 }),
  Object.freeze({ id: 'dia-madres', name: 'Día de las Madres', month: 5, day: 10 }),
]);

export interface HighDemandWindow {
  name: string;
  /** First blocked day, the strong date minus six days. */
  from: string;
  /** The strong date itself, the last blocked day. */
  to: string;
}

/** What blocks a pickup day. */
export interface GiftCalendar117 {
  /** Weekdays (0 Sunday … 6 Saturday) when the shop rests: no delivery shift on that day. */
  restWeekdays: readonly number[];
  /** «Días sin envío» of the shop. */
  noDeliveryDates: readonly string[];
  highDemand: readonly HighDemandWindow[];
  /** Where the high-demand days came from: the shop's `dates117` (#547) or the three weeks of #199. */
  source?: '547' | '199';
}

export type GiftDayProblem = 'fecha_invalida' | 'anticipacion' | 'domingo' | 'descanso' | 'sin_envio' | 'alta_demanda';

export type GiftDayVerdict = { ok: true } | { ok: false; reason: GiftDayProblem; demand?: string };

/** A real calendar day written YYYY-MM-DD (2026-02-30 is not one). */
export function isCalendarDay(date: string): boolean {
  if (typeof date !== 'string' || !LOCAL_DATE.test(date)) return false;
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  const instant = new Date(Date.UTC(year, month - 1, day));
  return instant.getUTCFullYear() === year && instant.getUTCMonth() === month - 1 && instant.getUTCDate() === day;
}

function utc(date: string): number {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  return Date.UTC(year, month - 1, day);
}

/** Calendar arithmetic with no time zone: the date is already the shop's date. */
export function addDays(date: string, days: number): string {
  if (!isCalendarDay(date)) throw new RangeError('date');
  return new Date(utc(date) + days * DAY_MS).toISOString().slice(0, 10);
}

/** 0 Sunday … 6 Saturday. */
export function weekdayOf(date: string): number {
  if (!isCalendarDay(date)) throw new RangeError('date');
  return new Date(utc(date)).getUTCDay();
}

/** Whole days from `from` to `to` (negative when `to` comes first). */
export function daysBetween(from: string, to: string): number {
  if (!isCalendarDay(from) || !isCalendarDay(to)) throw new RangeError('date');
  return Math.round((utc(to) - utc(from)) / DAY_MS);
}

/** The seven days that end on each strong date. A strong date that is not a real day is ignored. */
export function highDemandWindows(strongDates: readonly StrongDate117[]): HighDemandWindow[] {
  return strongDates
    .filter((entry) => isCalendarDay(entry.date) && entry.name.trim().length > 0)
    .map((entry) => ({ name: entry.name, from: addDays(entry.date, -(HIGH_DEMAND_DAYS - 1)), to: entry.date }))
    .sort((a, b) => a.from.localeCompare(b.from) || a.name.localeCompare(b.name, 'es'));
}

/**
 * The dates of #199 in every year a pickup day can fall in: the year of `today` and the next one, plus the year after
 * so a window that starts in late December still shows. Used only while #547 has no list of strong dates.
 */
export function strongDatesOf199(today: string): StrongDate117[] {
  if (!isCalendarDay(today)) throw new RangeError('today');
  const year = Number(today.slice(0, 4));
  const dates: StrongDate117[] = [];
  for (const y of [year, year + 1, year + 2]) {
    for (const entry of CLUB_STRONG_DATES_199) {
      dates.push({ name: entry.name, date: `${y}-${String(entry.month).padStart(2, '0')}-${String(entry.day).padStart(2, '0')}` });
    }
  }
  return dates;
}

function readList(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function yearsFrom(today: string): number[] {
  const year = Number(today.slice(0, 4));
  return [year, year + 1, year + 2];
}

/** A month and day in one year; 29 February falls on the 28th in a year that has no 29th. */
function dayIn(year: number, month: number, day: number): string {
  const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return isCalendarDay(date) ? date : `${year}-${String(month).padStart(2, '0')}-${String(day - 1).padStart(2, '0')}`;
}

/** The strong dates of #547 that are on, in every year a pickup day can fall in. */
export function strongDatesOf547(dates: Dates547, today: string): StrongDate117[] {
  if (!isCalendarDay(today)) throw new RangeError('today');
  const out: StrongDate117[] = [];
  for (const year of yearsFrom(today)) {
    for (const entry of dates.annual) {
      if (entry.on) out.push({ name: entry.name, date: dayIn(year, entry.m, entry.d) });
    }
  }
  return out;
}

/** The high seasons of #547 as they are stored: each one blocks from its first to its last day. */
export function highSeasonWindows547(dates: Dates547): HighDemandWindow[] {
  return dates.peaks
    .filter((peak) => isCalendarDay(peak.from) && isCalendarDay(peak.to) && peak.from <= peak.to)
    .map((peak) => ({ name: peak.name, from: peak.from, to: peak.to }));
}

/** The high-demand days of #547: its high seasons and the week before each strong date that is on. */
export function highDemandOf547(dates: Dates547, today: string): HighDemandWindow[] {
  return [...highSeasonWindows547(dates), ...highDemandWindows(strongDatesOf547(dates, today))]
    .sort((a, b) => a.from.localeCompare(b.from) || a.name.localeCompare(b.name, 'es'));
}

/**
 * The calendar of the shop as the `setting` record stores it: `noDeliveryWeekdays` (rest days, equal to the weekdays
 * with no shift), `noDeliveryDates` and `dates117` (#547). A list that cannot be read blocks nothing, so the server and
 * the app, which read the same record, agree. With no readable `dates117` (absent, or a value `readDates547` refuses),
 * the high-demand days are the three weeks of #199. `strongDates`, when given, replaces both (tests and tools).
 */
export function giftCalendar117(
  setting: Record<string, unknown>,
  today: string,
  strongDates?: readonly StrongDate117[],
): GiftCalendar117 {
  const restWeekdays = readList(setting.noDeliveryWeekdays)
    .filter((day): day is number => Number.isInteger(day) && (day as number) >= 0 && (day as number) <= 6);
  const noDeliveryDates = readList(setting.noDeliveryDates)
    .filter((date): date is string => typeof date === 'string' && isCalendarDay(date));
  const base = {
    restWeekdays: [...new Set(restWeekdays)].sort((a, b) => a - b),
    noDeliveryDates: [...new Set(noDeliveryDates)].sort(),
  };
  if (strongDates) return { ...base, highDemand: highDemandWindows(strongDates) };
  const raw = setting.dates117;
  const dates = raw === undefined || raw === null ? null : readDates547(raw);
  if (dates) return { ...base, highDemand: highDemandOf547(dates, today), source: '547' };
  return { ...base, highDemand: highDemandWindows(strongDatesOf199(today)), source: '199' };
}

/** The high-demand window that covers `date`, if any (the first by start date). */
export function highDemandOn(date: string, calendar: Pick<GiftCalendar117, 'highDemand'>): HighDemandWindow | null {
  return calendar.highDemand.find((window) => date >= window.from && date <= window.to) ?? null;
}

/**
 * Whether the client can pick up her gift on `date`. The reasons are checked in this order, so a day has one reason:
 * not a day, too soon, Sunday, rest day, no-delivery date, high demand (with the strong date's name for the notice).
 */
export function giftDayVerdict(date: string, today: string, calendar: GiftCalendar117): GiftDayVerdict {
  if (!isCalendarDay(date) || !isCalendarDay(today)) return { ok: false, reason: 'fecha_invalida' };
  if (daysBetween(today, date) < GIFT_LEAD_DAYS) return { ok: false, reason: 'anticipacion' };
  const weekday = weekdayOf(date);
  if (weekday === SUNDAY) return { ok: false, reason: 'domingo' };
  if (calendar.restWeekdays.includes(weekday)) return { ok: false, reason: 'descanso' };
  if (calendar.noDeliveryDates.includes(date)) return { ok: false, reason: 'sin_envio' };
  const demand = highDemandOn(date, calendar);
  if (demand) return { ok: false, reason: 'alta_demanda', demand: demand.name };
  return { ok: true };
}

/** The first day the gift can be picked up, or null when no day within the horizon is free. */
export function firstGiftDay(today: string, calendar: GiftCalendar117, horizonDays = GIFT_HORIZON_DAYS): string | null {
  if (!isCalendarDay(today)) return null;
  for (let offset = GIFT_LEAD_DAYS; offset <= horizonDays; offset += 1) {
    const date = addDays(today, offset);
    if (giftDayVerdict(date, today, calendar).ok) return date;
  }
  return null;
}

export interface GiftDay117 {
  date: string;
  /** null when the day can be chosen. */
  blocked: GiftDayProblem | null;
  /** The strong date's name when the day is blocked by high demand: the notice says why. */
  demand: string | null;
}

/** `count` consecutive days from `from` with their verdict, for the calendar of «Elige la entrega». */
export function giftDays(today: string, calendar: GiftCalendar117, from: string, count: number): GiftDay117[] {
  if (!isCalendarDay(from) || !Number.isSafeInteger(count) || count < 0) return [];
  return Array.from({ length: count }, (_, index) => {
    const date = addDays(from, index);
    const verdict = giftDayVerdict(date, today, calendar);
    return verdict.ok
      ? { date, blocked: null, demand: null }
      : { date, blocked: verdict.reason, demand: verdict.demand ?? null };
  });
}

/** The high-demand notices that touch the days shown, each once, in calendar order. */
export function highDemandNotices(calendar: GiftCalendar117, from: string, to: string): HighDemandWindow[] {
  if (!isCalendarDay(from) || !isCalendarDay(to)) return [];
  return calendar.highDemand.filter((window) => window.to >= from && window.from <= to);
}
