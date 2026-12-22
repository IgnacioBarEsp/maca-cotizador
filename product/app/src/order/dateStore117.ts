import {
  defaultDates547,
  encodeDates547,
  readDates547,
  validDay547,
  type Dates547,
  type FixedAnnualId547,
} from '../../../shared/src/domain/dates117';
import {
  CALENDAR_META_ENTITY_118,
  SIDECAR_ID_118,
  encodeCalendarMeta118,
  readCalendarMeta118,
  safeCalendarMeta118,
  type CalendarMeta118,
} from '../../../shared/src/domain/sidecars118';
import { SETTING_ID } from '../../../shared/src/domain/seed';
import { saveDatesWrite } from '../../../shared/src/protocol/delivery-sync';
import type { CatalogDeps } from '../catalog/repository';
import { calendarError547 } from './dateRules117';
import { validateRecord } from '../../../shared/src/domain/dictionary';

export type Calendar547 = {
  dates: Dates547;
  closed: string[];
  /** Versioned lateral v1.18 marks, never part of the canonical dates117 JSON. */
  removedAnnual?: FixedAnnualId547[];
  /** Revision of calendarMeta118/global when it exists (for CAS), or null when absent. */
  metaRevision?: number | null;
};

type SettingRecord547 = NonNullable<Awaited<ReturnType<CatalogDeps['store']['getRecord']>>>;
type CheckCurrent547 = NonNullable<Parameters<CatalogDeps['engine']['update']>[3]>;

type Binding547 = {
  store: CatalogDeps['store'];
  engine: CatalogDeps['engine'];
  author: string;
  revision: number;
  fingerprint: string;
  /** Fingerprint of the canonical setting fields only; the sidecar has its own CAS. */
  canonicalFingerprint: string;
  removedAnnual: FixedAnnualId547[];
  metaRevision: number | null;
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

function fingerprint547(
  dates: Dates547,
  closed: readonly string[],
  removedAnnual: readonly string[] = [],
  metaRevision: number | null = null,
): string {
  return JSON.stringify([dateFingerprint547(dates), closed, [...removedAnnual].sort(), metaRevision]) ?? '';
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
  return {
    dates: cloneDates547(value.dates),
    closed: value.closed.slice(),
    removedAnnual: [...(value.removedAnnual ?? [])],
    metaRevision: value.metaRevision ?? null,
  };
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
  const calendar: Calendar547 = { dates, closed, removedAnnual: [], metaRevision: null };
  validateCalendar547(calendar);
  return { calendar, fingerprint: fingerprint547(calendar.dates, calendar.closed) };
}

function bind547(
  calendar: Calendar547,
  deps: CatalogDeps,
  author: string,
  revision: number,
  fingerprint: string,
  removedAnnual: FixedAnnualId547[],
  metaRevision: number | null,
): Calendar547 {
  bindings547.set(calendar, {
    store: deps.store,
    engine: deps.engine,
    author,
    revision,
    fingerprint,
    canonicalFingerprint: fingerprint547(calendar.dates, calendar.closed),
    removedAnnual,
    metaRevision,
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
    fingerprint = fingerprint547(
      base.dates,
      base.closed,
      base.removedAnnual ?? binding.removedAnnual,
      base.metaRevision === undefined ? binding.metaRevision : base.metaRevision,
    );
  } catch {
    throw new Error(UNAVAILABLE);
  }
  if (fingerprint !== binding.fingerprint) throw new Error(UNAVAILABLE);
  return binding;
}

async function readMeta118(
  deps: CatalogDeps,
  current: () => boolean,
  author: string,
): Promise<{ meta: CalendarMeta118; revision: number | null }> {
  const record = await deps.store.getRecord(CALENDAR_META_ENTITY_118, SIDECAR_ID_118);
  ensureLive547(deps, current, author);
  if (!record || record.deleted) return { meta: safeCalendarMeta118(null), revision: null };
  return {
    meta: safeCalendarMeta118(record.fields),
    revision: record.revision,
  };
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

  const meta = await readMeta118(deps, current, author);
  const parsed = parseSetting547(record);
  const removedAnnual = meta.meta.removedAnnual;
  const calendar: Calendar547 = {
    ...parsed.calendar,
    removedAnnual,
    metaRevision: meta.revision,
  };
  return bind547(
    calendar,
    deps,
    author,
    record.revision,
    fingerprint547(parsed.calendar.dates, parsed.calendar.closed, removedAnnual, meta.revision),
    removedAnnual,
    meta.revision,
  );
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
  const removedAnnual = next.removedAnnual === undefined
    ? binding.removedAnnual
    : [...new Set(next.removedAnnual)];
  const nextMeta: CalendarMeta118 = { version: 1, removedAnnual };
  const metaChanged = JSON.stringify([...removedAnnual].sort()) !== JSON.stringify([...binding.removedAnnual].sort());
  const needsMetaCreate = binding.metaRevision === null && metaChanged;
  const needsMetaUpdate = binding.metaRevision !== null && metaChanged;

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

  const result: Calendar547 = {
    dates: cloneDates547(normalized.dates),
    closed: normalized.closed.slice(),
    removedAnnual,
    metaRevision: binding.metaRevision,
  };
  const resultFingerprint = (metaRevision: number | null) =>
    fingerprint547(normalized.dates, normalized.closed, removedAnnual, metaRevision);

  const checkCurrent: CheckCurrent547 = (existing) => {
    ensureLive547(deps, current, author);
    if (existing.deleted) throw new Error(MISSING);
    if (existing.revision < binding.revision) throw new Error(STALE);
    const parsed = parseSetting547(existing);
    if (parsed.fingerprint !== binding.canonicalFingerprint) throw new Error(STALE);
    if (validateRecord('setting', { ...existing.fields, ...patch })) throw new Error(INVALID);
  };

  const beforeCommit = async (): Promise<void> => {
    ensureLive547(deps, current, author);
    const latest = await deps.store.getRecord('setting', SETTING_ID);
    ensureLive547(deps, current, author);
    if (!latest || latest.deleted) throw new Error(MISSING);
    if (latest.revision < binding.revision) throw new Error(STALE);
    const parsed = parseSetting547(latest);
    if (parsed.fingerprint !== binding.canonicalFingerprint) throw new Error(STALE);
    if (validateRecord('setting', { ...latest.fields, ...patch })) throw new Error(INVALID);
  };

  let metaRevision = binding.metaRevision;
  if (needsMetaCreate || needsMetaUpdate) {
    // The sidecar is written first, with exact CAS. A retirement mark is not visible to the public page and a failed
    // canonical write later leaves the canonical JSON untouched; a failed sidecar write changes nothing at all.
    const encoded = encodeCalendarMeta118(nextMeta);
    const expectedRevision = binding.metaRevision;
    if (needsMetaCreate) {
      await deps.engine.create(CALENDAR_META_ENTITY_118, SIDECAR_ID_118, encoded, async () => {
        ensureLive547(deps, current, author);
        const existing = await deps.store.getRecord(CALENDAR_META_ENTITY_118, SIDECAR_ID_118);
        ensureLive547(deps, current, author);
        if (existing && !existing.deleted && existing.revision !== expectedRevision) throw new Error(STALE);
      });
      const savedMeta = await deps.store.getRecord(CALENDAR_META_ENTITY_118, SIDECAR_ID_118);
      metaRevision = savedMeta?.revision ?? 0;
    } else {
      const expected = expectedRevision ?? -1;
      await deps.engine.update(
        CALENDAR_META_ENTITY_118,
        SIDECAR_ID_118,
        encoded,
        (existing) => {
          ensureLive547(deps, current, author);
          if (existing.deleted) throw new Error(STALE);
          if (existing.revision !== expected) throw new Error(STALE);
          if (typeof existing.fields['removedAnnual'] !== 'string') throw new Error(STALE);
          const currentMeta = readCalendarMeta118(existing.fields);
          if (currentMeta === null) throw new Error(STALE);
          if (JSON.stringify([...currentMeta.removedAnnual].sort()) !== JSON.stringify([...binding.removedAnnual].sort())) {
            throw new Error(STALE);
          }
        },
      );
      const savedMeta = await deps.store.getRecord(CALENDAR_META_ENTITY_118, SIDECAR_ID_118);
      metaRevision = savedMeta?.revision ?? expected;
    }
  }
  result.metaRevision = metaRevision;

  if (Object.keys(patch).length === 0) {
    ensureLive547(deps, current, author);
    return bind547(result, deps, author, binding.revision, resultFingerprint(metaRevision), removedAnnual, metaRevision);
  }

  ensureLive547(deps, current, author);
  await saveDatesWrite(deps, patch, checkCurrent, beforeCommit);

  // Once the write is queued it is already saved: a later live check or read-back failure must not report a false
  // error (the florist would retry and duplicate the date). Return the fresh calendar when it is safe; otherwise
  // return the already linked next calendar. There is no page reload: the next load reads the queued write.
  try {
    const fresh = await loadDates547(deps, current);
    if (fingerprint547(fresh.dates, fresh.closed, fresh.removedAnnual, fresh.metaRevision ?? null)
      === resultFingerprint(fresh.metaRevision ?? null)) return fresh;
  } catch {
    // The queued write is not lost; the next load reads it.
  }
  return bind547(result, deps, author, binding.revision, resultFingerprint(metaRevision), removedAnnual, metaRevision);
}
