// Text input and display of money and quantities. Money is stored in integer cents and quantities as decimal
// text (10-data-model §2), so parsing never goes through floating point.

import { parseMoney } from '../../../shared/src/domain/money';
export { parseMoney };
import { Rational } from '../../../shared/src/domain/rational';
import { localDate, SHOP_TIME_ZONE } from '../../../shared/src/domain/quote';

const QUANTITY = /^\d{1,9}(?:\.\d{1,3})?$/;
const QUOTE_QUANTITY = /^\d{1,9}(?:\.\d{1,7})?$/;
const MULTIPLIER = /^\d{1,9}(?:\.\d{1,4})?$/;

/** 125050 → "$1,250.50". */
export function formatMoney(cents: number | bigint): string {
  const value = BigInt(cents);
  const sign = value < 0n ? '-' : '';
  const absolute = value < 0n ? -value : value;
  const whole = (absolute / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}$${whole}.${String(absolute % 100n).padStart(2, '0')}`;
}

/** Cents as the text an input shows, in the one format of the app (lote 1, E2): 125050 → "1,250.50". */
export function moneyInput(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return '';
  return formatMoney(cents).replace('$', '');
}

/** Lote 1 (Astra M13): every amount field takes the one format when she leaves it; what doesn't parse stays to be marked. */
export function amountOnBlur(text: string): string {
  if (!text.trim()) return text;
  const cents = parseMoney(text);
  return cents === null ? text : moneyInput(cents);
}

/** A positive quantity with up to 3 decimals ("0.5", "3"); null otherwise. */
export function parseQuantity(text: string): string | null {
  return normalizeDecimal(text, QUANTITY);
}

/** A positive quote line quantity with up to 7 decimals ("0.66665", "0.0002"); null otherwise. */
export function parseQuoteQuantity(text: string): string | null {
  return normalizeDecimal(text, QUOTE_QUANTITY);
}

/** Exact rational increment/decrement for stepper controls without losing up to 7 decimal places. */
export function stepQuantity(value: string, step: number, direction: 1 | -1): string | null {
  if (!Number.isFinite(step) || step <= 0) return null;
  // What is still being typed counts as it reads: «.5» is 0.5 and «5.» is 5 (revisión nube #49, M1).
  const clean = parseQuoteQuantity(value.trim().replace(/^\./, '0.').replace(/\.$/, ''));
  const current = clean !== null ? Rational.fromDecimal(clean) : Rational.of(0);
  const delta = Rational.fromDecimal(String(step));
  const next = direction === 1 ? current.add(delta) : current.sub(delta);
  if (next.compare(Rational.of(0)) <= 0) return null;
  return normalizeDecimal(next.toFixed(7), QUOTE_QUANTITY);
}

/** A positive multiplier with up to 4 decimals ("2.6", "1.75"); null otherwise. */
export function parseMultiplier(text: string): string | null {
  return normalizeDecimal(text, MULTIPLIER);
}

function normalizeDecimal(text: string, pattern: RegExp): string | null {
  const clean = text.trim().replace(',', '.');
  if (!pattern.test(clean) || !/[1-9]/.test(clean)) return null;
  const [whole = '0', fraction] = clean.split('.');
  const trimmedWhole = whole.replace(/^0+(?=\d)/, '');
  const trimmedFraction = fraction?.replace(/0+$/, '') ?? '';
  return trimmedFraction ? `${trimmedWhole}.${trimmedFraction}` : trimmedWhole;
}

/** Integer from `min` through `max`; null otherwise. */
export function parseCount(text: string, max = 100_000, min = 1): number | null {
  const clean = text.trim();
  if (!/^\d{1,6}$/.test(clean)) return null;
  const value = Number(clean);
  return value >= min && value <= max ? value : null;
}

const NBSP = '\u00A0';
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const CALENDAR_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Keeps a figure with its unit or the word that introduces it, and the last two words of a line, so no figure or
 * word stays alone on a second line (A-03): «10 tallos», «ganas $216», «por 10», «cotizamos hoy?». A joined run
 * never grows past three words, so a long run still wraps instead of overflowing.
 */
export function keepTogether(text: string): string {
  const joined = text
    .replace(/(\$?\d(?:[\d.,]*\d)?%?) (?!(?:por|de|a|en|y|o)\b)(?=[\p{L}%])/gu, '$1' + NBSP)
    .replace(/(^|[\s·])(ganas|pierdes|en|por|de|a) (?=[$\d])/giu, '$1$2' + NBSP);
  const last = joined.lastIndexOf(' ');
  if (last <= 0 || joined.slice(0, last).endsWith('·')) return joined;
  const merged = joined.slice(0, last) + NBSP + joined.slice(last + 1);
  const tail = merged.slice(merged.lastIndexOf(' ') + 1);
  return tail.split(NBSP).length <= 3 ? merged : joined;
}

/** «2026-12-08» or an instant → «8 de diciembre» in the shop's time zone, with the year only when it is not the current one. */
export function formatShopDate(value: string | Date, now: Date): string {
  const calendar = typeof value === 'string' && CALENDAR_DATE.test(value) ? value : localInstantDate(value);
  const match = calendar ? CALENDAR_DATE.exec(calendar) : null;
  const month = match ? MONTHS[Number(match[2]) - 1] : undefined;
  if (!match || !month || Number(match[3]) < 1 || Number(match[3]) > 31) return typeof value === 'string' ? value : '';
  const day = `${Number(match[3])} de ${month}`;
  return match[1] === localDate(now).slice(0, 4) ? day : `${day} de ${match[1]}`;
}

/**
 * What the florist writes in a date field → «YYYY-MM-DD», or null. Takes «8 de diciembre», «8 dic», «8/12», each with an
 * optional year, and the stored ISO form. Without a year it picks the occurrence nearest to `now`, so «3 de enero» in
 * December is next January and «28 de noviembre» is last month. With `future`, for a field that only takes today onwards,
 * a date more than a month behind is the next occurrence instead, so «15 de junio» written in December is next June
 * (P-02, MI-1). A date of the last month stays in the past, so «ayer» is still refused and not moved a year ahead.
 */
const RECENT_PAST_MS = 31 * 86_400_000;

export function parseShopDate(text: string, now: Date, future = false): string | null {
  const clean = text.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
  if (CALENDAR_DATE.test(clean)) return validCalendar(clean);
  const named = /^(\d{1,2}) (?:de )?([a-z]{3,})\.?(?: (?:de |del )?(\d{4}))?$/.exec(clean);
  const numeric = /^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{4}))?$/.exec(clean);
  const monthIndex = named?.[2] ? MONTHS.findIndex((name) => name.normalize('NFD').startsWith(named[2] as string)) : numeric ? Number(numeric[2]) - 1 : -1;
  const match = named ?? numeric;
  if (!match || monthIndex < 0 || monthIndex > 11) return null;
  const day = Number(match[1]);
  const month = String(monthIndex + 1).padStart(2, '0');
  const pad = (year: number) => `${year}-${month}-${String(day).padStart(2, '0')}`;
  if (match[3]) return validCalendar(pad(Number(match[3])));
  const today = localDate(now);
  const year = Number(today.slice(0, 4));
  const candidates = [year - 1, year, year + 1].map(pad).filter((iso) => validCalendar(iso) !== null);
  const distance = (iso: string) => Math.abs(Date.parse(iso + 'T12:00:00Z') - Date.parse(today + 'T12:00:00Z'));
  const nearest = candidates.sort((a, b) => distance(a) - distance(b))[0] ?? null;
  if (!future || !nearest || nearest >= today || distance(nearest) <= RECENT_PAST_MS) return nearest;
  return candidates.filter((iso) => iso >= today).sort((a, b) => distance(a) - distance(b))[0] ?? nearest;
}

/**
 * The text a date field shows for a stored «YYYY-MM-DD». It omits the year only when reading that text back gives the
 * same date, so leaving the field again never moves the date to another year. Anything that is not a valid date stays as
 * written.
 */
export function shopDateText(value: string, now: Date, future = false): string {
  if (!value || parseShopDate(value, now) !== value) return value;
  const short = formatShopDate(value, now);
  if (parseShopDate(short, now, future) === value) return short;
  const day = short.replace(/ de \d{4}$/, '');
  return `${day} de ${value.slice(0, 4)}`;
}

function validCalendar(iso: string): string | null {
  const date = new Date(iso + 'T12:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : null;
}

/** An instant → «11:17 p. m.» in the shop's time zone. */
export function formatShopTime(value: string | Date): string {
  const instant = typeof value === 'string' ? new Date(value) : value;
  if (!Number.isFinite(instant.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: SHOP_TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(instant);
  const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? '0');
  const minute = parts.find((part) => part.type === 'minute')?.value ?? '00';
  return shopClockLabel(hour, minute);
}

/** A scheduled wall-clock time already expressed in the shop's time zone. */
export function formatShopClockTime(value: string): string {
  const parts = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  return parts ? shopClockLabel(Number(parts[1]), parts[2]!) : value;
}

function shopClockLabel(hour: number, minute: string): string {
  return `${hour % 12 || 12}:${minute}${NBSP}${hour < 12 ? 'a.' + NBSP + 'm.' : 'p.' + NBSP + 'm.'}`;
}

/** An instant → «8 de diciembre · 11:17 p. m.». */
export function formatShopDateTime(value: string, now: Date): string {
  const date = formatShopDate(new Date(value), now);
  return date ? `${date} · ${formatShopTime(value)}` : value;
}

function localInstantDate(value: string | Date): string | null {
  const instant = typeof value === 'string' ? new Date(value) : value;
  return Number.isFinite(instant.getTime()) ? localDate(instant) : null;
}
