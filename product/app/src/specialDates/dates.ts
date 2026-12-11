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
}

/** The dates that send a reminder, in the form every version reads. */
export const SPECIAL_DATES_KEY = 'maca-special-dates-v1';
/**
 * The dates turned off, in a key of their own. A version before P-07 neither reads nor writes it: there the date simply
 * is not in the list, so it sends nothing, and it is still here when the new version opens again.
 */
export const SPECIAL_DATES_OFF_KEY = 'maca-special-dates-off-v1';
/**
 * The Mexican dates that send a reminder and were written past the 30th place of the first key. A version before P-07
 * reads only 30 and writes back what it read, so they leave that key without her touching them; this one brings them back
 * on (r2-4). Whatever clears the phone's dates (#222) clears this key too.
 */
export const SPECIAL_DATES_OVERFLOW_KEY = 'maca-special-dates-overflow-v1';
export const MAX_SPECIAL_DATES = 30;

const MONTHS_ES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
] as const;

const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

export const DEFAULT_SPECIAL_DATES: readonly SpecialDate[] = Object.freeze([
  Object.freeze({ id: 'san-valentin', name: 'San Valentín', month: 2, day: 14 }),
  Object.freeze({ id: 'dia-mujer', name: 'Día de la Mujer', month: 3, day: 8 }),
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

export function withSpecialDate(state: SpecialDatesState, { id, name, month, day }: SpecialDate): SpecialDatesState {
  if (state.dates.some((entry) => entry.id === id)) {
    return { ...state, dates: state.dates.map((entry) => entry.id === id ? { ...entry, name, month, day } : entry) };
  }
  if (!canAddSpecialDate(state)) throw new Error(`Caben ${MAX_SPECIAL_DATES} fechas.`);
  return { ...state, dates: [...state.dates, { id, name, month, day, custom: true }] };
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

export function promoDraftLabel(dateName: string): string {
  const clean = dateName.trim().replace(/\s+/g, ' ');
  if (!clean) return 'Promoción';
  const raw = /^promoci[oó]n(?:\s+de)?\b/i.test(clean) ? clean : `Promoción de ${clean}`;
  return raw.slice(0, SHORT_TEXT_MAX).trim();
}

// Reading never cuts what was saved by the limit for adding: 30 dates of hers and the Mexican ones still fit.
const MAX_READ = MAX_SPECIAL_DATES + DEFAULT_SPECIAL_DATES.length;

function sanitizeDates(raw: readonly unknown[]): SpecialDate[] {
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
    });
    if (valid.length >= MAX_READ) break;
  }
  return valid;
}

/**
 * Joins both keys. A date that sends a reminder wins over its copy in the other key, so a write cut in the middle never
 * loses a date. A Mexican date in neither was removed by a version before P-07: it comes back turned off, so the florist
 * can turn it on again and gets no reminder she had taken away, unless it was past the 30th place, where that version never
 * saw it: then it stays on. If the key of the reminders is damaged, what she turned off stays off.
 */
function joinDates(active: unknown, off: unknown, overflow: unknown = []): SpecialDate[] {
  const turnedOff = sanitizeDates(Array.isArray(off) ? off : []);
  const past = new Set(Array.isArray(overflow) ? overflow.filter((id): id is string => typeof id === 'string') : []);
  const unseen = (entries: SpecialDate[]) => DEFAULT_SPECIAL_DATES.filter(({ id }) => past.has(id)
    && !entries.some((entry) => entry.id === id) && !turnedOff.some((entry) => entry.id === id));
  const read = Array.isArray(active) ? sanitizeDates(active) : null;
  const on = read ? [...read, ...unseen(read)] : DEFAULT_SPECIAL_DATES.filter(({ id }) => !turnedOff.some((entry) => entry.id === id));
  const known = new Set(on.map(({ id }) => id));
  const rest = sanitizeDates([...turnedOff, ...DEFAULT_SPECIAL_DATES]).filter(({ id }) => !known.has(id));
  return [...on, ...rest.map((entry) => ({ ...entry, off: true }))];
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

const saved = (entries: readonly SpecialDate[]) => entries.map(({ off: _, ...entry }) => entry);

export function createSpecialDatesStore(storage: {
  read(key: string): Promise<string | null>;
  write(key: string, json: string): Promise<void>;
}) {
  let snapshot = DEFAULT_SPECIAL_DATES_STATE;
  let offSaved: string | null = null;
  let overflowSaved: string | null = null;
  let loading: Promise<boolean> | undefined;
  let loaded = false;
  let writes: Promise<unknown> = Promise.resolve();
  const listeners = new Set<() => void>();

  function publish(value: SpecialDatesState) {
    snapshot = Object.freeze({ enabled: value.enabled, dates: Object.freeze([...value.dates]) });
    for (const notify of listeners) notify();
  }

  function load(): Promise<boolean> {
    if (loaded) return Promise.resolve(true);
    loading ??= (async () => {
      const [raw, rawOff, rawOverflow] = [await storage.read(SPECIAL_DATES_KEY), await storage.read(SPECIAL_DATES_OFF_KEY),
        await storage.read(SPECIAL_DATES_OVERFLOW_KEY)];
      const parsed = parseSaved(raw) as Partial<SpecialDatesState> | null;
      loaded = true;
      offSaved = rawOff;
      overflowSaved = rawOverflow;
      publish({ enabled: parsed?.enabled === true, dates: joinDates(parsed?.dates, parseSaved(rawOff), parseSaved(rawOverflow)) });
      return true;
    })().catch(() => false).finally(() => { loading = undefined; });
    return loading;
  }

  function save(update: (current: SpecialDatesState) => SpecialDatesState): Promise<void> {
    const write = writes.then(async () => {
      if (!(await load())) throw new Error('No pude leer las fechas guardadas.');
      const next = update(snapshot);
      const on = next.dates.filter((entry) => !entry.off);
      const wasOff = new Set(snapshot.dates.filter((entry) => entry.off).map(({ id }) => id));
      // The dates turned off go first, and one that is coming back on stays there until the next save: if the second
      // write is cut, every date is still in one of the two keys.
      const off = JSON.stringify(saved([...next.dates.filter((entry) => entry.off), ...on.filter(({ id }) => wasOff.has(id))]));
      if (off !== (offSaved ?? '[]')) {
        await storage.write(SPECIAL_DATES_OFF_KEY, off);
        offSaved = off;
      }
      // Her own dates go first: a version before P-07 reads only the first 30, and a Mexican one always comes back.
      const ordered = saved(sanitizeDates([...on.filter(({ id }) => !mexicanDate(id)), ...on.filter(({ id }) => mexicanDate(id))]));
      // What that version will not read is noted before it is written, so a cut write never turns a Mexican date off.
      const overflow = JSON.stringify(ordered.slice(MAX_SPECIAL_DATES).map(({ id }) => id).filter((id) => mexicanDate(id)));
      if (overflow !== (overflowSaved ?? '[]')) {
        await storage.write(SPECIAL_DATES_OVERFLOW_KEY, overflow);
        overflowSaved = overflow;
      }
      await storage.write(SPECIAL_DATES_KEY, JSON.stringify({ enabled: Boolean(next.enabled), dates: ordered }));
      publish({ enabled: Boolean(next.enabled), dates: joinDates(on, next.dates.filter((entry) => entry.off)) });
      // Both writes are done, so the copy of a date that came back on is no longer needed. If this one fails, the next
      // save takes it away.
      const settled = JSON.stringify(saved(next.dates.filter((entry) => entry.off)));
      if (settled !== off) {
        await storage.write(SPECIAL_DATES_OFF_KEY, settled).then(() => { offSaved = settled; }, () => undefined);
      }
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
