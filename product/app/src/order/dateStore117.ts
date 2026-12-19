import {
  defaultDates547,
  encodeDates547,
  readDates547,
  validDay547,
  type Dates547,
} from '../../../shared/src/domain/dates117';
import { SETTING_ID } from '../../../shared/src/domain/seed';
import { saveDatesWrite } from '../../../shared/src/protocol/delivery-sync';
import type { CatalogDeps } from '../catalog/repository';
import { calendarError547 } from './dateRules117';
import { validateRecord } from '../../../shared/src/domain/dictionary';

export type Calendar547 = { dates: Dates547; closed: string[] };

type SettingRecord547 = NonNullable<Awaited<ReturnType<CatalogDeps['store']['getRecord']>>>;
type CheckCurrent547 = NonNullable<Parameters<CatalogDeps['engine']['update']>[3]>;

type Binding547 = {
  store: CatalogDeps['store'];
  engine: CatalogDeps['engine'];
  author: string;
  revision: number;
  fingerprint: string;
};

const UNAVAILABLE = 'La operación ya no está disponible.';
const INVALID = 'El ajuste de fechas no es válido.';
const STALE = 'La información cambió. Vuelve a cargar antes de guardar.';
const MISSING = 'El ajuste global ya no existe.';
const MAX_CLOSED = 60;

const bindings547 = new WeakMap<Calendar547, Binding547>();

function ensureLive547(deps: CatalogDeps, current: () => boolean, author: string): void {
  if (!current() || deps.author !== author || author.trim() === '') {
    throw new Error(UNAVAILABLE);
  }
}

function dateFingerprint547(dates: Dates547): string {
  return (
    JSON.stringify([
      dates.enabled,
      dates.annual.map((a) => [a.id, a.name, a.m, a.d, a.lead, a.on, a.custom]),
      dates.peaks.map((p) => [p.id, p.name, p.from, p.to]),
      dates.promos.map((p) => [p.id, p.name, p.from, p.to, p.pct]),
    ]) ?? ''
  );
}

function fingerprint547(dates: Dates547, closed: readonly string[]): string {
  return JSON.stringify([dateFingerprint547(dates), closed]) ?? '';
}

function cloneDates547(dates: Dates547): Dates547 {
  return {
    enabled: dates.enabled,
    annual: dates.annual.map((a) => ({
      id: a.id,
      name: a.name,
      m: a.m,
      d: a.d,
      lead: a.lead,
      on: a.on,
      custom: a.custom,
    })),
    peaks: dates.peaks.map((p) => ({
      id: p.id,
      name: p.name,
      from: p.from,
      to: p.to,
    })),
    promos: dates.promos.map((p) => ({
      id: p.id,
      name: p.name,
      from: p.from,
      to: p.to,
      pct: p.pct,
    })),
  };
}

function cloneCalendar547(value: Calendar547): Calendar547 {
  return { dates: cloneDates547(value.dates), closed: value.closed.slice() };
}

function parseClosed547(raw: unknown): string[] {
  if (raw === undefined || raw === null) return [];
  if (typeof raw !== 'string') throw new Error(INVALID);

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(INVALID);
  }

  if (!Array.isArray(parsed)) throw new Error(INVALID);

  const closed: string[] = [];
  for (const item of parsed) {
    if (typeof item !== 'string') throw new Error(INVALID);
    // A stored impossible date is ignored when reading instead of breaking the calendar page.
    if (validDay547(item)) closed.push(item);
  }
  const unique = [...new Set(closed)].sort();
  if (unique.length > MAX_CLOSED) throw new Error(INVALID);
  return unique;
}

function validateCalendar547(value: Calendar547): void {
  let error: string | null;
  try {
    error = calendarError547(value);
  } catch {
    throw new Error(INVALID);
  }
  if (error !== null) throw new Error(error);
}

function parseSetting547(record: SettingRecord547): { calendar: Calendar547; fingerprint: string } {
  const fields = record.fields;
  const rawDates = fields['dates117'];

  let dates: Dates547 | null;
  try {
    dates = rawDates === undefined || rawDates === null ? defaultDates547() : readDates547(rawDates);
  } catch {
    throw new Error(INVALID);
  }
  if (dates === null) throw new Error(INVALID);

  const closed = parseClosed547(fields['noDeliveryDates']);
  const calendar: Calendar547 = { dates, closed };
  validateCalendar547(calendar);
  return { calendar, fingerprint: fingerprint547(calendar.dates, calendar.closed) };
}

function bind547(
  calendar: Calendar547,
  deps: CatalogDeps,
  author: string,
  revision: number,
  fingerprint: string,
): Calendar547 {
  bindings547.set(calendar, {
    store: deps.store,
    engine: deps.engine,
    author,
    revision,
    fingerprint,
  });
  return calendar;
}

function assertBound547(base: Calendar547, deps: CatalogDeps, author: string): Binding547 {
  const binding = bindings547.get(base);
  if (
    binding === undefined ||
    binding.store !== deps.store ||
    binding.engine !== deps.engine ||
    binding.author !== author ||
    author.trim() === ''
  ) {
    throw new Error(UNAVAILABLE);
  }

  let fingerprint: string;
  try {
    fingerprint = fingerprint547(base.dates, base.closed);
  } catch {
    throw new Error(UNAVAILABLE);
  }
  if (fingerprint !== binding.fingerprint) throw new Error(UNAVAILABLE);
  return binding;
}

export async function loadDates547(
  deps: CatalogDeps,
  current: () => boolean,
): Promise<Calendar547> {
  const author = deps.author;
  ensureLive547(deps, current, author);

  const record = await deps.store.getRecord('setting', SETTING_ID);
  ensureLive547(deps, current, author);

  if (!record || record.deleted) throw new Error(MISSING);

  const parsed = parseSetting547(record);
  return bind547(parsed.calendar, deps, author, record.revision, parsed.fingerprint);
}

export async function saveDates547(
  deps: CatalogDeps,
  current: () => boolean,
  base: Calendar547,
  next: Calendar547,
): Promise<Calendar547> {
  const author = deps.author;
  ensureLive547(deps, current, author);

  const binding = assertBound547(base, deps, author);
  validateCalendar547(next);
  const normalized: Calendar547 = { dates: next.dates, closed: [...next.closed].sort() };

  const baseDatesFingerprint = dateFingerprint547(base.dates);
  const nextDatesFingerprint = dateFingerprint547(normalized.dates);
  const baseClosed = JSON.stringify(base.closed) ?? '';
  const nextClosed = JSON.stringify(normalized.closed) ?? '';

  const patch: Record<string, string> = {};
  if (nextDatesFingerprint !== baseDatesFingerprint) {
    patch['dates117'] = encodeDates547(normalized.dates);
  }
  if (nextClosed !== baseClosed) {
    patch['noDeliveryDates'] = nextClosed;
  }

  const result = cloneCalendar547(normalized);
  const resultFingerprint = fingerprint547(result.dates, result.closed);

  if (Object.keys(patch).length === 0) {
    ensureLive547(deps, current, author);
    return bind547(result, deps, author, binding.revision, resultFingerprint);
  }

  const checkCurrent: CheckCurrent547 = (existing) => {
    ensureLive547(deps, current, author);
    if (existing.deleted) throw new Error(MISSING);
    if (existing.revision < binding.revision) throw new Error(STALE);
    const parsed = parseSetting547(existing);
    if (parsed.fingerprint !== binding.fingerprint) throw new Error(STALE);
    if (validateRecord('setting', { ...existing.fields, ...patch })) throw new Error(INVALID);
  };

  const beforeCommit = async (): Promise<void> => {
    ensureLive547(deps, current, author);
    const latest = await deps.store.getRecord('setting', SETTING_ID);
    ensureLive547(deps, current, author);
    if (!latest || latest.deleted) throw new Error(MISSING);
    if (latest.revision < binding.revision) throw new Error(STALE);
    const parsed = parseSetting547(latest);
    if (parsed.fingerprint !== binding.fingerprint) throw new Error(STALE);
    if (validateRecord('setting', { ...latest.fields, ...patch })) throw new Error(INVALID);
  };

  ensureLive547(deps, current, author);
  await saveDatesWrite(deps, patch, checkCurrent, beforeCommit);

  // Once the write is queued it is already saved: a later live check or read-back failure must not report a false
  // error (the florist would retry and duplicate the date). Return the fresh calendar when it is safe; otherwise
  // return the already linked next calendar. There is no page reload: the next load reads the queued write.
  try {
    const fresh = await loadDates547(deps, current);
    if (fingerprint547(fresh.dates, fresh.closed) === resultFingerprint) return fresh;
  } catch {
    // The queued write is not lost; the next load reads it.
  }
  return bind547(result, deps, author, binding.revision, resultFingerprint);
}
