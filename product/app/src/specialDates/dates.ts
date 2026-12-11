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

/**
 * The copy for a version before P-07: the dates that send a reminder, at most 30, in the form that version reads and
 * writes. This version writes it after its own key and reads it only to see what that version changed (r3).
 */
export const SPECIAL_DATES_KEY = 'maca-special-dates-v1';
/**
 * Every date with its name, day and switch, in one write, together with the copy written to the first key. A version
 * before P-07 neither reads nor writes it. Whatever clears the phone's dates (#222) clears both keys.
 */
export const SPECIAL_DATES_STATE_KEY = 'maca-special-dates-v2';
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

function parseSaved(raw: string | null): unknown {
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return null;
  }
}

/** What a version before P-07 left in the first key, or null when the key is missing or damaged. */
function readCopy(raw: string | null): SpecialDatesState | null {
  const parsed = parseSaved(raw) as Partial<SpecialDatesState> | null;
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.dates)) return null;
  return { enabled: parsed.enabled === true, dates: sanitizeDates(parsed.dates) };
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

/** Only this key keeps a date with its switch off, and keeps more than the 30 the first key can hold. */
interface SavedState {
  version: 2;
  enabled: boolean;
  dates: SpecialDate[];
  /** Exactly what was written to the first key with this state. It carries a number that no other version writes. */
  copy: string;
  /** What the first key held before, in case writing the copy was cut. */
  previous: string | null;
  /** The number of the copy. */
  stamp: number;
}

function readState(raw: string | null): SavedState | null {
  const parsed = parseSaved(raw) as Partial<SavedState> | null;
  if (!parsed || typeof parsed !== 'object' || parsed.version !== 2 || !Array.isArray(parsed.dates)
    || typeof parsed.copy !== 'string' || (parsed.previous != null && typeof parsed.previous !== 'string')) return null;
  const off = new Set(parsed.dates.filter((entry) => entry && typeof entry === 'object' && (entry as SpecialDate).off === true)
    .map((entry) => (entry as SpecialDate).id));
  return {
    version: 2,
    enabled: parsed.enabled === true,
    dates: sanitizeDates(parsed.dates).map((entry) => off.has(entry.id) ? { ...entry, off: true } : entry),
    copy: parsed.copy,
    previous: parsed.previous ?? null,
    stamp: Number.isInteger(parsed.stamp) ? parsed.stamp! : 0,
  };
}

/** The copy for a version before P-07: her own dates first, so the 30 it reads keep all of them it can. */
function copyBody(state: SpecialDatesState): { enabled: boolean; dates: SpecialDate[] } {
  const on = state.dates.filter((entry) => !entry.off);
  const dates = sanitizeDates([...on.filter(({ id }) => !mexicanDate(id)), ...on.filter(({ id }) => mexicanDate(id))])
    .slice(0, MAX_SPECIAL_DATES);
  return { enabled: Boolean(state.enabled), dates };
}

/**
 * A version before P-07 changed the copy. What it received counts as it left it: a date it no longer has was removed
 * there, and a Mexican one comes back off. What it added or brought back sends a reminder. What never fitted in the copy
 * comes back from this key with its name, day and switch. One limit: a Mexican date that sent a reminder and did not fit
 * can only reach that version through «Restaurar fechas de México». If the copy shows that version restored them and the
 * date is not there, she removed it afterwards, so it comes back off; with no such sign it comes back as it was. Another
 * limit: if writing the copy was cut and that version changes the previous copy before this one opens again, what the cut
 * save put in the copy reads as taken away there. Opening this version first writes the copy and closes that gap.
 */
function joinChanged(state: SavedState, changed: SpecialDatesState): SpecialDatesState {
  const given = new Set((readCopy(state.copy)?.dates ?? []).map(({ id }) => id));
  const restored = changed.dates.some(({ id }) => mexicanDate(id) && !given.has(id));
  const dates: SpecialDate[] = changed.dates.map(tidy);
  for (const entry of state.dates) {
    if (dates.some(({ id }) => id === entry.id)) continue;
    if (given.has(entry.id) || (restored && mexicanDate(entry.id) && !entry.off)) {
      if (mexicanDate(entry.id)) dates.push({ ...entry, off: true });
    } else {
      dates.push(entry);
    }
  }
  return { enabled: changed.enabled, dates: withEveryMexican(dates) };
}

/** A phone with no state of this version: every date in the first key sends a reminder, and a Mexican one missing was removed. */
function fromCopy(copy: SpecialDatesState | null): SpecialDatesState {
  return copy ? { enabled: copy.enabled, dates: withEveryMexican(copy.dates.map(tidy)) } : DEFAULT_SPECIAL_DATES_STATE;
}

export function createSpecialDatesStore(storage: {
  read(key: string): Promise<string | null>;
  write(key: string, json: string): Promise<void>;
}) {
  let snapshot = DEFAULT_SPECIAL_DATES_STATE;
  /** What the first key holds, as far as this store knows, and the number of the last copy. */
  let copySaved: string | null = null;
  let stamp = 0;
  let loading: Promise<boolean> | undefined;
  let loaded = false;
  let writes: Promise<unknown> = Promise.resolve();
  const listeners = new Set<() => void>();

  function publish(value: SpecialDatesState) {
    snapshot = Object.freeze({ enabled: value.enabled, dates: Object.freeze([...value.dates]) });
    for (const notify of listeners) notify();
  }

  async function writeCopy(copy: string) {
    await storage.write(SPECIAL_DATES_KEY, copy).then(() => { copySaved = copy; }, () => undefined);
  }

  function load(): Promise<boolean> {
    if (loaded) return Promise.resolve(true);
    loading ??= (async () => {
      const rawState = await storage.read(SPECIAL_DATES_STATE_KEY);
      const rawCopy = await storage.read(SPECIAL_DATES_KEY);
      const state = readState(rawState);
      const copy = readCopy(rawCopy);
      loaded = true;
      copySaved = rawCopy;
      stamp = state?.stamp ?? 0;
      if (!state) {
        publish(fromCopy(copy));
      } else if (rawCopy === state.copy || !copy) {
        // The copy this version wrote, or one that is missing or damaged: this key decides.
        publish({ enabled: state.enabled, dates: withEveryMexican(state.dates) });
      } else if (rawCopy === state.previous) {
        // Writing the copy was cut. This key decides, and the copy is written now, before a version before P-07 reads it.
        publish({ enabled: state.enabled, dates: withEveryMexican(state.dates) });
        await writeCopy(state.copy);
      } else {
        // The copy carries a number that only this version writes, so a version before P-07 changed it.
        publish(joinChanged(state, copy));
      }
      return true;
    })().catch(() => false).finally(() => { loading = undefined; });
    return loading;
  }

  function save(update: (current: SpecialDatesState) => SpecialDatesState): Promise<void> {
    const write = writes.then(async () => {
      if (!(await load())) throw new Error('No pude leer las fechas guardadas.');
      const next = update(snapshot);
      const clean: SpecialDatesState = { enabled: Boolean(next.enabled), dates: withEveryMexican(next.dates.map(tidy)) };
      const body = copyBody(clean);
      // The same copy keeps its number; a new one takes the next, so no copy of this version repeats an earlier one.
      const same = JSON.stringify({ ...body, p07: stamp });
      const nextStamp = same === copySaved ? stamp : stamp + 1;
      const copy = JSON.stringify({ ...body, p07: nextStamp });
      const state: SavedState = { version: 2, enabled: clean.enabled, dates: [...clean.dates], copy, previous: copySaved, stamp: nextStamp };
      // One write keeps every date. If it fails, nothing changed.
      await storage.write(SPECIAL_DATES_STATE_KEY, JSON.stringify(state));
      stamp = nextStamp;
      publish(clean);
      // The copy for a version before P-07. If this write is cut, the first key still holds the previous copy, which
      // the key above names: it decides, and the copy is written the next time the app opens.
      if (copy !== copySaved) await writeCopy(copy);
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
