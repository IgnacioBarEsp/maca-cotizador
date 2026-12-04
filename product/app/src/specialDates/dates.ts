import { SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { localDate } from '../../../shared/src/domain/quote';

export interface SpecialDate {
  id: string;
  name: string;
  month: number;
  day: number;
  custom?: boolean;
}

export interface SpecialDatesState {
  enabled: boolean;
  dates: readonly SpecialDate[];
}

export const SPECIAL_DATES_KEY = 'maca-special-dates-v1';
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

export function promoDraftLabel(dateName: string): string {
  const clean = dateName.trim().replace(/\s+/g, ' ');
  if (!clean) return 'Promoción';
  const raw = /^promoci[oó]n(?:\s+de)?\b/i.test(clean) ? clean : `Promoción de ${clean}`;
  return raw.slice(0, SHORT_TEXT_MAX).trim();
}

function sanitizeDates(raw: unknown): readonly SpecialDate[] {
  if (!Array.isArray(raw)) return DEFAULT_SPECIAL_DATES;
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
    if (valid.length >= MAX_SPECIAL_DATES) break;
  }
  return Object.freeze(valid);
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
    snapshot = Object.freeze({ enabled: value.enabled, dates: Object.freeze([...value.dates]) });
    for (const notify of listeners) notify();
  }

  function load(): Promise<boolean> {
    if (loaded) return Promise.resolve(true);
    loading ??= (async () => {
      const raw = await storage.read(SPECIAL_DATES_KEY);
      let parsed: Partial<SpecialDatesState> | null = null;
      if (raw !== null) {
        try {
          parsed = JSON.parse(raw) as Partial<SpecialDatesState> | null;
        } catch (error) {
          if (!(error instanceof SyntaxError)) throw error;
        }
      }
      loaded = true;
      if (parsed !== null) {
        publish({
          enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : false,
          dates: sanitizeDates(parsed.dates),
        });
      }
      return true;
    })().catch(() => false).finally(() => { loading = undefined; });
    return loading;
  }

  function save(update: (current: SpecialDatesState) => SpecialDatesState): Promise<void> {
    const write = writes.then(async () => {
      if (!(await load())) throw new Error('No pude leer las fechas guardadas.');
      const next = update(snapshot);
      const clean: SpecialDatesState = {
        enabled: Boolean(next.enabled),
        dates: sanitizeDates(next.dates),
      };
      await storage.write(SPECIAL_DATES_KEY, JSON.stringify(clean));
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
