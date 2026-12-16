import { SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { localDate } from '../../../shared/src/domain/quote';

export interface SpecialDate {
  id: string;
  name: string;
  month: number;
  day: number;
  custom?: boolean;
  /** Turned off: it stays in the list and sends no reminder (P-07, #256). */
  off?: boolean;
}

export interface SpecialDatesState {
  /** The general switch: off, no date sends a reminder and each one keeps its own choice. */
  enabled: boolean;
  dates: readonly SpecialDate[];
  /** The saved dates could not be read whole: the list shows what was rescued until she saves a change (r4). */
  review?: boolean;
}

/**
 * Where a version before P-07 kept the dates that send a reminder. It is read once, only while the key below does not
 * exist, to bring in what is there, and it is never written again (r4).
 */
export const SPECIAL_DATES_KEY = 'maca-special-dates-v1';
/** The dates, each with its name, day and switch: the only key this version writes. Whatever clears the phone (#222) clears it. */
export const SPECIAL_DATES_STATE_KEY = 'maca-special-dates-v2';
export const MAX_SPECIAL_DATES = 30;

export const MONTHS_ES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
] as const;

const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

export const DEFAULT_SPECIAL_DATES: readonly SpecialDate[] = Object.freeze([
  Object.freeze({ id: 'san-valentin', name: 'San Valentín', month: 2, day: 14 }),
  Object.freeze({ id: 'flores-amarillas', name: 'Día de las Flores Amarillas', month: 3, day: 21 }),
  Object.freeze({ id: 'dia-madres', name: 'Día de las Madres', month: 5, day: 10 }),
  Object.freeze({ id: 'graduaciones', name: 'Graduaciones', month: 6, day: 15 }),
  Object.freeze({ id: 'dia-muertos', name: 'Día de Muertos', month: 11, day: 2 }),
  Object.freeze({ id: 'navidad', name: 'Navidad', month: 12, day: 25 }),
]);

export const DEFAULT_SPECIAL_DATES_STATE: Readonly<SpecialDatesState> = Object.freeze({
  enabled: false,
  dates: DEFAULT_SPECIAL_DATES,
});

/** The Mexican date as it comes with the app; undefined for a date the florist added. */
export function mexicanDate(id: string): SpecialDate | undefined {
  return DEFAULT_SPECIAL_DATES.find((entry) => entry.id === id);
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function isValidMonthDay(month: number, day: number): boolean {
  if (!Number.isInteger(month) || !Number.isInteger(day) || month < 1 || month > 12) return false;
  return day >= 1 && day <= DAYS_IN_MONTH[month - 1]!;
}

export function resolveOccurrenceDate(year: number, month: number, day: number): string {
  const safeDay = month === 2 && day === 29 && !isLeapYear(year) ? 28 : day;
  return `${year}-${String(month).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
}

export function nextSpecialDateOccurrence(entry: Pick<SpecialDate, 'month' | 'day'>, todayLocalDate: string): string {
  const year = Number(todayLocalDate.slice(0, 4));
  const current = resolveOccurrenceDate(year, entry.month, entry.day);
  return current >= todayLocalDate ? current : resolveOccurrenceDate(year + 1, entry.month, entry.day);
}

export function sortUpcomingSpecialDates(dates: readonly SpecialDate[], now: Date): (SpecialDate & { nextDate: string })[] {
  const today = localDate(now);
  return dates
    .filter((entry) => isValidMonthDay(entry.month, entry.day) && entry.name.trim().length > 0)
    .map((entry) => ({ ...entry, nextDate: nextSpecialDateOccurrence(entry, today) }))
    .sort((left, right) =>
      left.nextDate.localeCompare(right.nextDate)
      || left.name.localeCompare(right.name, 'es')
      || left.id.localeCompare(right.id));
}

export function formatSpecialDate(month: number, day: number): string {
  const name = MONTHS_ES[month - 1];
  return name ? `${day} de ${name}` : `${day}/${month}`;
}

const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** What the florist writes in «Día»: «15 de mayo», «15 may» or «15/5». A problem comes back as the words to show. */
export function readSpecialDay(text: string): { month: number; day: number } | { problem: string } {
  // The first of the month is also «1ro», «1º» and «primero».
  const written = plain(text).trim().replace(/^(?:primero|1(?:ro|[oº°])\.?)(?=\s)/, '1');
  const [, dayText, monthText = ''] = /^(\d{1,2})\s*(?:de\s+|[/-]\s*|\s)\s*([a-z]{3,}|\d{1,2})\.?$/.exec(written) ?? [];
  const month = /^\d/.test(monthText) ? Number(monthText)
    : monthText === 'setiembre' ? 9 : monthText ? MONTHS_ES.findIndex((name) => name.startsWith(monthText)) + 1 : 0;
  const name = MONTHS_ES[month - 1];
  if (!dayText || !name) return { problem: 'Escribe el día y el mes, como 15 de mayo.' };
  const day = Number(dayText);
  if (!isValidMonthDay(month, day)) return { problem: `${name[0]!.toUpperCase()}${name.slice(1)} no tiene día ${day}.` };
  return { month, day };
}

/** The limit counts the dates she added: the Mexican ones are always in the list, on or off. */
export function canAddSpecialDate({ dates }: SpecialDatesState): boolean {
  return dates.filter(({ id }) => !mexicanDate(id)).length < MAX_SPECIAL_DATES;
}

export function withDateOff(state: SpecialDatesState, id: string, off: boolean): SpecialDatesState {
  return { ...state, dates: state.dates.map((entry) => entry.id === id ? { ...entry, off } : entry) };
}

export function withSpecialDate(state: SpecialDatesState, { id, name, month, day, off }: SpecialDate): SpecialDatesState {
  const changes = { name, month, day, ...(off === undefined ? {} : { off }) };
  if (state.dates.some((entry) => entry.id === id)) {
    return { ...state, dates: state.dates.map((entry) => entry.id === id ? { ...entry, ...changes } : entry) };
  }
  if (!canAddSpecialDate(state)) throw new Error(`Caben ${MAX_SPECIAL_DATES} fechas.`);
  return { ...state, dates: [...state.dates, { id, ...changes, custom: true }] };
}

/** Only a date the florist added leaves the list; a Mexican one is turned off instead. */
export function withoutSpecialDate(state: SpecialDatesState, id: string): SpecialDatesState {
  return mexicanDate(id) ? state : { ...state, dates: state.dates.filter((entry) => entry.id !== id) };
}

/** The dates she removed in this visit that can still come back: none once the list is full again (r2-3). */
export function undoableSpecialDates(state: SpecialDatesState, removed: readonly SpecialDate[]): SpecialDate[] {
  if (!canAddSpecialDate(state)) return [];
  return removed.filter(({ id }) => !state.dates.some((entry) => entry.id === id));
}

/** «Deshacer»: the same date comes back, with its day and its switch as they were, while there is room for it. */
export function withSpecialDateBack(state: SpecialDatesState, date: SpecialDate): SpecialDatesState {
  return state.dates.some((entry) => entry.id === date.id) || !canAddSpecialDate(state) ? state : { ...state, dates: [...state.dates, date] };
}

/**
 * «Deshacer» through the store: true only when the date is in the list once saved. Two taps with room for one bring back
 * the first, and the second says no instead of taking its line away as if it had come back (r3).
 */
export async function saveSpecialDateBack(
  save: (update: (current: SpecialDatesState) => SpecialDatesState) => Promise<void>,
  date: SpecialDate,
): Promise<boolean> {
  let back = false;
  await save((current) => {
    const next = withSpecialDateBack(current, date);
    back = next.dates.some(({ id }) => id === date.id);
    return next;
  });
  return back;
}

export function promoDraftLabel(dateName: string): string {
  const clean = dateName.trim().replace(/\s+/g, ' ');
  if (!clean) return 'Promoción';
  const raw = /^promoci[oó]n(?:\s+de)?\b/i.test(clean) ? clean : `Promoción de ${clean}`;
  return raw.slice(0, SHORT_TEXT_MAX).trim();
}

function sanitizeDates(raw: readonly unknown[]): SpecialDate[] {
  // The limit of 30 is for adding; reading keeps every valid date (r4).
  const seen = new Set<string>();
  const valid: SpecialDate[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Partial<SpecialDate>;
    const id = typeof candidate.id === 'string' ? candidate.id.trim() : '';
    const name = typeof candidate.name === 'string' ? candidate.name.trim().slice(0, SHORT_TEXT_MAX) : '';
    if (!id || seen.has(id) || !name || !isValidMonthDay(candidate.month ?? 0, candidate.day ?? 0)) continue;
    seen.add(id);
    valid.push({
      id,
      name,
      month: candidate.month!,
      day: candidate.day!,
      ...(candidate.custom ? { custom: true } : {}),
      ...(candidate.off === true ? { off: true } : {}),
    });
  }
  return valid;
}

function parseSaved(raw: string | null): unknown {
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return null;
  }
}

/**
 * «Día de la Mujer» (8 de marzo) came with the app until 14 December 2026; MACA does not celebrate it. A phone that kept it
 * as it came loses it; one where she changed its name or day keeps it as her own date, so nothing she wrote is deleted.
 */
const RETIRED_DATE = Object.freeze({ id: 'dia-mujer', name: 'Día de la Mujer', month: 3, day: 8 });

function withoutRetired(dates: readonly SpecialDate[]): SpecialDate[] {
  return dates.flatMap((entry) => {
    if (entry.id !== RETIRED_DATE.id) return [entry];
    const untouched = entry.name === RETIRED_DATE.name && entry.month === RETIRED_DATE.month && entry.day === RETIRED_DATE.day && !entry.custom;
    return untouched ? [] : [{ ...entry, custom: true }];
  });
}

/** Every Mexican date is in the list: one that is missing comes back turned off. */
function withEveryMexican(dates: readonly SpecialDate[]): SpecialDate[] {
  const missing = DEFAULT_SPECIAL_DATES.filter(({ id }) => !dates.some((entry) => entry.id === id));
  return [...dates, ...missing.map((entry) => ({ ...entry, off: true }))];
}

/** A Mexican date is never marked as hers, and only a date that is off says so. */
const tidy = ({ id, name, month, day, custom, off }: SpecialDate): SpecialDate => ({
  id, name, month, day,
  ...(custom && !mexicanDate(id) ? { custom: true } : {}),
  ...(off ? { off: true } : {}),
});

/**
 * The dates of this version. When the key is damaged, every valid date that can still be read is kept; with none, the
 * Mexican dates come back with the general switch off. Either way the list asks her to review it, and nothing is
 * written until she saves (r4).
 */
function readState(raw: string): SpecialDatesState {
  const parsed = parseSaved(raw) as { version?: unknown; enabled?: unknown; dates?: unknown } | null;
  if (parsed && typeof parsed === 'object' && parsed.version === 2 && Array.isArray(parsed.dates)) {
    const readable = sanitizeDates(parsed.dates);
    const dates = withoutRetired(readable).map(tidy);
    const whole = readable.length === parsed.dates.length;
    return { enabled: parsed.enabled === true, dates: withEveryMexican(dates), ...(whole ? {} : { review: true }) };
  }
  const rescued = withoutRetired(sanitizeDates([...raw.matchAll(/\{[^{}]*\}/g)].map(([text]) => parseSaved(text)))).map(tidy);
  if (rescued.length === 0) return { ...DEFAULT_SPECIAL_DATES_STATE, review: true };
  return { enabled: /"enabled"\s*:\s*true/.test(raw), dates: withEveryMexican(rescued), review: true };
}

/** A phone where only a version before P-07 saved dates: each one sends a reminder, and a Mexican one missing was removed. */
function fromOldKey(raw: string | null): SpecialDatesState {
  const parsed = parseSaved(raw) as { enabled?: unknown; dates?: unknown } | null;
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.dates)) return DEFAULT_SPECIAL_DATES_STATE;
  const dates = withoutRetired(sanitizeDates(parsed.dates)).map(({ off: _, ...entry }) => tidy(entry));
  return { enabled: parsed.enabled === true, dates: withEveryMexican(dates) };
}

export function createSpecialDatesStore(storage: {
  read(key: string): Promise<string | null>;
  write(key: string, json: string): Promise<void>;
}) {
  let snapshot = DEFAULT_SPECIAL_DATES_STATE;
  let loading: Promise<boolean> | undefined;
  let loaded = false;
  let writes: Promise<unknown> = Promise.resolve();
  const listeners = new Set<() => void>();

  function publish(value: SpecialDatesState) {
    snapshot = Object.freeze({ enabled: value.enabled, dates: Object.freeze([...value.dates]), ...(value.review ? { review: true } : {}) });
    for (const notify of listeners) notify();
  }

  function load(): Promise<boolean> {
    if (loaded) return Promise.resolve(true);
    loading ??= (async () => {
      const raw = await storage.read(SPECIAL_DATES_STATE_KEY);
      // The old key is read only while this one does not exist; nothing is written until she saves.
      const value = raw !== null ? readState(raw) : fromOldKey(await storage.read(SPECIAL_DATES_KEY));
      loaded = true;
      publish(value);
      return true;
    })().catch(() => false).finally(() => { loading = undefined; });
    return loading;
  }

  function save(update: (current: SpecialDatesState) => SpecialDatesState): Promise<void> {
    const write = writes.then(async () => {
      if (!(await load())) throw new Error('No pude leer las fechas guardadas.');
      const next = update(snapshot);
      const clean: SpecialDatesState = { enabled: Boolean(next.enabled), dates: withEveryMexican(next.dates.map(tidy)) };
      // One write keeps every date. If it fails, nothing changed.
      await storage.write(SPECIAL_DATES_STATE_KEY, JSON.stringify({ version: 2, enabled: clean.enabled, dates: clean.dates }));
      publish(clean);
    });
    writes = write.catch(() => undefined);
    return write;
  }

  return {
    load,
    save,
    getSnapshot: () => snapshot,
    subscribe(notify: () => void) {
      listeners.add(notify);
      return () => { listeners.delete(notify); };
    },
  };
}
