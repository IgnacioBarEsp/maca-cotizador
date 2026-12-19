import {
  applyDeliveryOps,
  bringBack,
  deliveryFields,
  insistOn,
  MAX_NO_DELIVERY_DATES,
  readDeliveryRules,
  type DeliveryConflict,
  type DeliveryOp,
  type DeliveryRules,
  type DeliveryShift,
  type DeliveryZone,
} from '../domain/delivery';
import {
  defaultDates547,
  encodeDates547,
  readDates547,
  validDay547,
  type Annual547,
  type Dates547,
  type Peak547,
  type Promo547,
} from '../domain/dates117';
import { validateRecord } from '../domain/dictionary';
import { SETTING_ID } from '../domain/seed';
import { LocalWriteScopeError, type SyncEngine } from './engine';
import type { LocalRecord, RecordStore } from './store';
import {
  changesDates547,
  changesDeliveryRules,
  DELIVERY_RULE_FIELDS,
  type Fields,
  type FieldValue,
  type Operation,
} from './types';

/**
 * Device meta with the row operations behind each delivery write still waiting for the Worker (P-11, #95). Each entry
 * belongs to one queued write, by its `opId`: two writes with the same patch (Monday off, on, off again) keep their own
 * operations, so a `stale_revision` answer applies each one again, in order. Entries of writes the Worker already
 * accepted are dropped on the next save or retry.
 */
export const DELIVERY_OPS_META = 'deliveryOps';
/** Questions waiting for the florist: the other phone changed the same datum, or removed the row. */
export const DELIVERY_QUESTIONS_META = 'deliveryQuestions';
/** Trace of the full-list questions the florist closed with «Entendido». */
export const DELIVERY_NOTICES_META = 'deliveryNotices';

/**
 * A delivery write refused for what it asks (the list is full, the validator): the same operations get the same answer
 * again. Any other failure (the engine retired by an account change, the store) says
 * nothing about the write, so a retry keeps its operations for the next pass (third re-review of #95, m-C).
 */
export class DeliveryRefusedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DeliveryRefusedError';
  }
}

/**
 * The list moved between the read and the lock (a pull landed in between). For a save on screen it reads as a refusal,
 * so the florist tries again; the retry pass instead plans the same operations again on the new list, because the write
 * itself asks nothing wrong (fourth re-review of #95, Q1).
 */
export class DeliveryLockMovedError extends DeliveryRefusedError {
  constructor() {
    super('Los turnos cambiaron mientras guardabas. Vuelve a intentarlo.');
    this.name = 'DeliveryLockMovedError';
  }
}

/** Tries per write when the list keeps moving under the lock; past them the write waits for the next pass. */
const LOCK_MOVED_TRIES = 3;

/**
 * Passes that may stop on the same write before the app stops trying it again by itself (Q-1 of the re-review of Q1,
 * decided in design.md): an error that repeats (the setting gone, a store that fails) no longer retries every 12 s in
 * silence. Past the cap the write keeps its operations and its conflict notice stays in «Tu cuenta y este teléfono»,
 * as for any other write the account did not take; a new conflict still runs the other writes.
 */
export const DELIVERY_RETRY_STOPS = 5;

export interface DeliveryDeps {
  store: RecordStore;
  engine: SyncEngine;
}

export interface DeliveryQuestion {
  id: number;
  conflict: DeliveryConflict;
  /** For a removed row: the operation that writes it back with this phone's last view of it («Volver a ponerlo»). */
  restore: DeliveryOp | null;
  /** For a calendar conflict: this phone's fields to write if she answers «Usar la mía». */
  fields?: Fields;
  /** Revision of the other phone's version when the question was made, to tell own edits from a new version. */
  theirsRevision?: number;
  /** Device that wrote that version: a newer revision ends the question only when it comes from that device again. */
  theirsBy?: string | null;
}

export interface DeliveryNotice {
  id: number;
  at: string;
  conflict: DeliveryConflict;
}

/** Notices kept at once: past this cap the oldest are dropped. */
export const MAX_DELIVERY_NOTICES = 20;

const isNotice = (value: unknown): value is DeliveryNotice => {
  if (!value || typeof value !== 'object') return false;
  const notice = value as Partial<DeliveryNotice>;
  return typeof notice.id === 'number' && typeof notice.at === 'string'
    && !!notice.conflict && typeof notice.conflict === 'object' && typeof notice.conflict.kind === 'string';
};

/** The newest notices, at most MAX_DELIVERY_NOTICES; entries of an unknown shape are skipped, never thrown. */
export async function readDeliveryNotices(store: RecordStore): Promise<DeliveryNotice[]> {
  const raw = readJson<unknown>(await store.getMeta(DELIVERY_NOTICES_META), []);
  return Array.isArray(raw) ? raw.filter(isNotice).slice(-MAX_DELIVERY_NOTICES) : [];
}

/** The operations behind one queued write. `opId` is null only between storing them and queueing the write. */
interface SavedOps {
  ref: string;
  opId: string | null;
  key: string;
  ops: DeliveryOp[];
  /** A calendar write (`dates117`, `noDeliveryDates`): this phone's desired setting fields. */
  fields?: Fields;
  /** What this phone read before a calendar write, to merge it on retry instead of repeating the full JSON. */
  base?: Fields;
  /** Passes that stopped on this write with no answer for it; at DELIVERY_RETRY_STOPS it is no longer retried alone. */
  stops?: number;
  /** Its operations and questions were handled; only the old conflict still needs clearing. */
  resolved?: boolean;
}

/**
 * Entries of saves still waiting for the engine (stored, not yet queued). The retry pass runs outside the screen's own
 * lock, so it must not prune them or take them for an older write with the same patch (Q-N1 of the re-review of #95).
 */
const inFlight = new Set<string>();

/**
 * One read-modify-write of the meta at a time per store. The screen's save and the retry pass both rewrite the whole
 * list; without this, one of them could write back a list read before the other's entry was added (Q-N1).
 */
const metaLocks = new WeakMap<RecordStore, Promise<void>>();
async function withMetaLock<T>(store: RecordStore, change: () => Promise<T>): Promise<T> {
  const before = metaLocks.get(store) ?? Promise.resolve();
  let release!: () => void;
  const mine = new Promise<void>((resolve) => { release = resolve; });
  metaLocks.set(store, before.then(() => mine));
  await before;
  try {
    return await change();
  } finally {
    release();
  }
}

const stopsOf = (entry: SavedOps | undefined) => entry?.stops ?? 0;

const SETTING_WRITE_FIELDS = [...DELIVERY_RULE_FIELDS, 'dates117'] as const;

const patchKey = (fields: Fields): string =>
  JSON.stringify(SETTING_WRITE_FIELDS.filter((field) => Object.hasOwn(fields, field)).map((field) => [field, fields[field]]));

function readJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function readSavedOps(store: RecordStore): Promise<SavedOps[]> {
  const raw = readJson<unknown>(await store.getMeta(DELIVERY_OPS_META), []);
  if (Array.isArray(raw)) return raw as SavedOps[];
  // The first shape of this meta, a map by patch with no opId: each entry is found again by its patch.
  if (raw && typeof raw === 'object') {
    return Object.entries(raw as Record<string, DeliveryOp[]>).map(([key, ops], index) => ({ ref: `map-${index}`, opId: null, key, ops }));
  }
  return [];
}

const savedOpsMeta = (saved: readonly SavedOps[]) => saved.length ? JSON.stringify(saved) : null;
const writeSavedOps = (store: RecordStore, saved: readonly SavedOps[]) =>
  store.setMeta({ [DELIVERY_OPS_META]: savedOpsMeta(saved) });

const isDeliveryWrite = (op: Operation) => op.entity === 'setting' && op.entityId === SETTING_ID
  && (changesDeliveryRules(op.entity, op.fields) || changesDates547(op.entity, op.fields));

/** Keeps only the entries of delivery writes still queued or answered `stale_revision`; the rest were accepted or dropped. */
async function keepWaiting(store: RecordStore, saved: readonly SavedOps[]): Promise<SavedOps[]> {
  const waiting = [...(await store.listPending()), ...(await store.listConflicts())].map(({ op }) => op).filter(isDeliveryWrite);
  const ids = new Set(waiting.map((op) => op.opId));
  const known = new Set(saved.flatMap((entry) => entry.opId ? [entry.opId] : []));
  // An entry without opId (the app closed before it got one) stays only while a write with its patch waits without entry.
  const orphans = waiting.filter((op) => !known.has(op.opId)).map((op) => patchKey(op.fields));
  return saved.filter((entry) => {
    if (entry.opId) return ids.has(entry.opId);
    // A save still waiting for the engine has no write queued yet: its entry stays (Q-N1).
    if (inFlight.has(entry.ref)) return true;
    const index = orphans.indexOf(entry.key);
    if (index < 0) return false;
    orphans.splice(index, 1);
    return true;
  });
}

/** The entry of a write: by its opId, or else the oldest entry with its patch that never got one. */
function entryOf(saved: readonly SavedOps[], op: Operation): number {
  const byId = saved.findIndex((entry) => entry.opId === op.opId);
  if (byId >= 0) return byId;
  const key = patchKey(op.fields);
  return saved.findIndex((entry) => entry.opId === null && entry.key === key && !inFlight.has(entry.ref));
}

/**
 * The conflicts in the order their writes were saved: by the position of their entry, since `saveDeliveryOps` appends
 * one entry per save. The store's own order is not that one: IndexedDB lists by `opId`, a random UUID, and SQLite
 * promises no order (re-review of #95, N1). Conflicts with no entry go last, in the store's order.
 */
function inSavedOrder<T extends { op: Operation }>(saved: readonly SavedOps[], conflicts: readonly T[]): T[] {
  const taken = new Set<number>();
  const position = new Map<T, number>();
  for (const conflict of conflicts) {
    const byId = saved.findIndex((entry) => entry.opId === conflict.op.opId);
    if (byId >= 0) {
      taken.add(byId);
      position.set(conflict, byId);
    }
  }
  for (const conflict of conflicts) {
    if (position.has(conflict)) continue;
    const key = patchKey(conflict.op.fields);
    const index = saved.findIndex((entry, at) => entry.opId === null && entry.key === key && !taken.has(at) && !inFlight.has(entry.ref));
    if (index < 0) continue;
    taken.add(index);
    position.set(conflict, index);
  }
  return conflicts
    .map((conflict, at) => ({ conflict, at, place: position.get(conflict) ?? Number.POSITIVE_INFINITY }))
    .sort((a, b) => a.place - b.place || a.at - b.at)
    .map(({ conflict }) => conflict);
}

let refs = 0;
const newRef = () => `${Date.now().toString(36)}-${(refs += 1).toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

// The numeric range keeps stable IDs distinct from positions used by older callers.
const FIRST_QUESTION_ID = 2 ** 32;
let lastQuestionId = 0;

/** Questions kept at once per list: past this cap the oldest of that list are dropped. */
export const MAX_DELIVERY_QUESTIONS = 20;

function questionListKey(question: DeliveryQuestion): string {
  const conflict = question.conflict;
  if (conflict.kind === 'full') return conflict.list;
  if (conflict.kind === 'dates') {
    if (conflict.field === 'noDeliveryDates') return 'noDeliveryDates';
    if (conflict.list === 'annual' || conflict.list === 'peaks' || conflict.list === 'promos' || conflict.list === 'enabled') {
      return conflict.list;
    }
    return 'dates117';
  }
  return conflict.op.kind.startsWith('zone') ? 'zones' : 'shifts';
}

function keepNewestQuestions(questions: readonly DeliveryQuestion[]): DeliveryQuestion[] {
  const seen = new Map<string, number>();
  const totalByList = new Map<string, number>();
  for (const question of questions) {
    const key = questionListKey(question);
    totalByList.set(key, (totalByList.get(key) ?? 0) + 1);
  }
  const drop = new Map<string, number>();
  for (const [key, total] of totalByList) drop.set(key, Math.max(0, total - MAX_DELIVERY_QUESTIONS));
  return questions.filter((question) => {
    const key = questionListKey(question);
    const index = (seen.get(key) ?? 0) + 1;
    seen.set(key, index);
    return index > (drop.get(key) ?? 0);
  });
}

/**
 * A calendar question lasts only while its row still matches what the other phone left when the question was made.
 * A whole-field question instead expires only when the other phone's version changes: own edits or removing one row
 * do not drop it.
 */
function dateQuestionStillCurrent(
  question: DeliveryQuestion,
  conflict: DatesConflict,
  fields: Fields | undefined,
  record: LocalRecord | null | undefined,
  pendingFields: ReadonlySet<string>,
): boolean {
  if (!fields) return true;
  if (conflict.field === 'dates117') {
    if (conflict.list === 'annual' || conflict.list === 'peaks' || conflict.list === 'promos') {
      const current = parseDatesField(fields['dates117']);
      if (!current) return false;
      const row = conflict.list === 'annual'
        ? current.annual.find((item) => item.id === conflict.id) ?? null
        : conflict.list === 'peaks'
          ? current.peaks.find((item) => item.id === conflict.id) ?? null
          : current.promos.find((item) => item.id === conflict.id) ?? null;
      return sameEntry(row, conflict.theirs ?? null);
    }
    if (conflict.list === 'enabled') {
      const current = parseDatesField(fields['dates117']);
      return current !== null && current.enabled === Boolean(conflict.theirs);
    }
    return wholeFieldStillCurrent(question, conflict, fields, record, pendingFields);
  }
  if (conflict.field === 'noDeliveryDates') {
    if (conflict.id !== 'noDeliveryDates' && validDay547(conflict.id)) {
      const days = parseDaysField(fields['noDeliveryDates']);
      if (!days) return false;
      return days.includes(conflict.id) === Boolean(conflict.theirs);
    }
    return wholeFieldStillCurrent(question, conflict, fields, record, pendingFields);
  }
  return true;
}

/**
 * A whole-field question ends only with a new version from the other phone. This phone's own edits, pending or already
 * uploaded, keep it: an upload raises the revision too, but the version then comes from this device (re-review of #581).
 */
function wholeFieldStillCurrent(
  question: DeliveryQuestion,
  conflict: DatesConflict,
  fields: Fields,
  record: LocalRecord | null | undefined,
  pendingFields: ReadonlySet<string>,
): boolean {
  const raw = fields[conflict.field] ?? null;
  if (sameEntry(raw, conflict.theirs ?? null) || sameEntry(raw, conflict.mine ?? null)) return true;
  if (question.theirsRevision !== undefined && record && record.revision !== question.theirsRevision) {
    // A question saved before `theirsBy` cannot tell who wrote the newer version: it ends, as it did before.
    return question.theirsBy !== undefined && record.updatedBy !== question.theirsBy;
  }
  return pendingFields.has(conflict.field);
}

function questionStillCurrent(
  question: DeliveryQuestion,
  fields: Fields | undefined,
  record: LocalRecord | null | undefined,
  pendingFields: ReadonlySet<string>,
): boolean {
  return question.conflict.kind === 'dates'
    ? dateQuestionStillCurrent(question, question.conflict, fields, record, pendingFields)
    : true;
}

export async function readDeliveryQuestions(store: RecordStore): Promise<DeliveryQuestion[]> {
  const saved = readJson(await store.getMeta(DELIVERY_QUESTIONS_META), [] as DeliveryQuestion[]);
  const record = await store.getRecord('setting', SETTING_ID);
  const fields = record && !record.deleted ? record.fields : undefined;
  const pendingFields = new Set<string>();
  for (const { op } of await store.listPending()) {
    if (op.entity === 'setting' && op.entityId === SETTING_ID) {
      for (const key of Object.keys(op.fields)) pendingFields.add(key);
    }
  }
  const questions = saved.map((question, index) => ({ ...question, id: question.id ?? FIRST_QUESTION_ID + index }));
  return keepNewestQuestions(questions.filter((question) => questionStillCurrent(question, fields, record, pendingFields)));
}

const questionMeta = (questions: readonly DeliveryQuestion[]) => questions.length ? JSON.stringify(questions) : null;

async function currentSetting(store: RecordStore) {
  const existing = await store.getRecord('setting', SETTING_ID);
  if (!existing || existing.deleted) throw new Error('Entra con tu cuenta para cambiar los turnos; así también los ve tu socia.');
  return existing;
}

function changedFields(before: Fields, after: Record<string, string>): Fields {
  const patch: Fields = {};
  for (const field of DELIVERY_RULE_FIELDS) if (before[field] !== after[field]) patch[field] = after[field]!;
  return patch;
}

/**
 * Applies row operations to this phone's view and queues one write with `baseRevision`. The operations are kept so a
 * `stale_revision` answer can apply them again on the other phone's list.
 */
export async function saveDeliveryOps(
  deps: DeliveryDeps,
  ops: readonly DeliveryOp[],
  today: string,
  /**
   * Where the entry goes in the meta. A save on screen goes last; a write applied again takes the place of the one it
   * replaces, so a pass that stops later still leaves the meta in the order the florist saved (re-review of Q1, m-1).
   */
  { at }: { at?: number } = {},
): Promise<{ op: Operation | null; rules: DeliveryRules }> {
  const existing = await currentSetting(deps.store);
  const { rules, conflicts } = applyDeliveryOps(readDeliveryRules(existing.fields), ops);
  // A write applied again was planned on the list read a moment ago: any conflict now means that list moved (a save on
  // screen landed in between), so it is planned again on the new one instead of ending as a bare notice (D-059).
  if (at !== undefined && conflicts.length) throw new DeliveryLockMovedError();
  const full = conflicts.find((conflict) => conflict.kind === 'full');
  if (full) throw new DeliveryRefusedError('La lista ya está llena: quita una fila para agregar otra.');
  if (conflicts.length) throw new DeliveryRefusedError('Esto cambió en el otro teléfono mientras lo editabas. Ábrelo de nuevo para ver lo que quedó.');
  const patch = changedFields(existing.fields, deliveryFields(rules, today));
  if (Object.keys(patch).length === 0) return { op: null, rules };
  const problem = validateRecord('setting', { ...existing.fields, ...patch });
  if (problem) throw new DeliveryRefusedError(`No se pudo guardar: ${problem}.`);
  const key = patchKey(patch);
  const ref = newRef();
  const { store } = deps;
  inFlight.add(ref);
  try {
    // Stored before the write is queued, so a sync that answers `stale_revision` right away still finds them.
    await withMetaLock(store, async () => {
      const entries = await keepWaiting(store, await readSavedOps(store));
      entries.splice(Math.min(at ?? entries.length, entries.length), 0, { ref, opId: null, key, ops: [...ops] });
      await writeSavedOps(store, entries);
    });
    let op: Operation;
    try {
      op = await deps.engine.update('setting', SETTING_ID, patch, (current) => {
        // The view may have moved between the read and the lock (a pull); the operations were planned on the earlier one.
        if (patchKey(changedFields(current.fields, deliveryFields(applyDeliveryOps(readDeliveryRules(current.fields), ops).rules, today))) !== key) {
          throw new DeliveryLockMovedError();
        }
      });
    } catch (error) {
      // The engine's own answer is what the caller acts on (m-C, Q1): a store that also fails here does not hide it.
      await withMetaLock(store, async () => writeSavedOps(store, (await readSavedOps(store)).filter((entry) => entry.ref !== ref)))
        .catch(() => undefined);
      throw error;
    }
    // The write is queued: a store that cannot note its opId leaves a bare conflict notice at worst, never the same
    // operations applied twice by a pass that would put the old entry back (D-059).
    await withMetaLock(store, async () => {
      const saved = await readSavedOps(store);
      const mine = saved.find((entry) => entry.ref === ref);
      if (mine) mine.opId = op.opId;
      // Its entry went missing while the write waited for the engine: it goes back, so a `stale_revision` answer still
      // applies these operations again instead of leaving a bare conflict notice (Q-N1).
      else saved.splice(Math.min(at ?? saved.length, saved.length), 0, { ref, opId: op.opId, key, ops: [...ops] });
      await writeSavedOps(store, saved);
    }).catch(() => undefined);
    return { op, rules };
  } finally {
    inFlight.delete(ref);
  }
}

type DatesConflict = Extract<DeliveryConflict, { kind: 'dates' }>;
type CalendarConflict = DatesConflict | Extract<DeliveryConflict, { kind: 'full' }>;
type RowConflict = Exclude<DeliveryConflict, DatesConflict>;
type PendingQuestion = Omit<DeliveryQuestion, 'id'>;
const isRowConflict = (conflict: DeliveryConflict): conflict is RowConflict => conflict.kind !== 'dates';

const sameEntry = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

function parseDatesField(raw: FieldValue | undefined): Dates547 | null {
  if (raw === undefined || raw === null) return defaultDates547();
  if (typeof raw !== 'string') return null;
  return readDates547(raw);
}

function parseDaysField(raw: FieldValue | undefined): string[] | null {
  if (raw === undefined || raw === null) return [];
  if (typeof raw !== 'string') return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.every((item) => typeof item === 'string') ? parsed as string[] : null;
  } catch {
    return null;
  }
}

function mergeList<T extends { id: string; name?: string }>(
  base: readonly T[],
  mine: readonly T[],
  theirs: readonly T[],
  field: DatesConflict['field'],
  list: NonNullable<DatesConflict['list']>,
  conflicts: CalendarConflict[],
): T[] {
  const baseById = new Map(base.map((item) => [item.id, item] as const));
  const mineById = new Map(mine.map((item) => [item.id, item] as const));
  const theirsById = new Map(theirs.map((item) => [item.id, item] as const));
  const conflict = (id: string, theirsItem: T | null, mineItem: T | null) => {
    const label = mineItem?.name?.trim() || theirsItem?.name?.trim() || baseById.get(id)?.name?.trim() || id;
    conflicts.push({ kind: 'dates', field, list, id, label, theirs: theirsItem, mine: mineItem });
  };
  const result: T[] = [];
  for (const item of theirs) {
    const fromBase = baseById.get(item.id);
    const fromMine = mineById.get(item.id);
    if (!fromBase) {
      // Added on this phone (and possibly on the other one): keep theirs unless both added the same id differently.
      if (fromMine && !sameEntry(fromMine, item)) conflict(item.id, item, fromMine);
      result.push(item);
      continue;
    }
    if (!fromMine) {
      // Removed on this phone: remove it unless the other phone changed that same row first.
      if (!sameEntry(item, fromBase)) {
        conflict(item.id, item, null);
        result.push(item);
      }
      continue;
    }
    const mineChanged = !sameEntry(fromMine, fromBase);
    if (!mineChanged) {
      result.push(item);
      continue;
    }
    if (sameEntry(item, fromBase) || sameEntry(item, fromMine)) {
      result.push(fromMine);
      continue;
    }
    conflict(item.id, item, fromMine);
    result.push(item);
  }
  for (const item of mine) {
    if (theirsById.has(item.id)) continue;
    const fromBase = baseById.get(item.id);
    if (!fromBase) {
      result.push(item);
      continue;
    }
    // Removed on the other phone: removal wins unless this phone changed that same row first.
    if (!sameEntry(item, fromBase)) conflict(item.id, null, item);
  }
  return result;
}

const DATE_LIST_CAPS = { annual: 30, peaks: 60, promos: 60 } as const;

/**
 * Keeps every row the other phone has and this phone's own additions while they fit (re-review of #581). The own
 * additions go last in the merged list, in the order they were made: those past the cap are left out from the end,
 * and the full-list question names them.
 */
function fitOwnRows<T extends { id: string; name: string }>(
  rows: readonly T[],
  theirs: readonly T[],
  counts: (row: T) => boolean,
  list: keyof typeof DATE_LIST_CAPS,
  full: CalendarConflict[],
): T[] {
  let over = rows.filter(counts).length - DATE_LIST_CAPS[list];
  if (over <= 0) return [...rows];
  const theirsIds = new Set(theirs.map((row) => row.id));
  const kept = [...rows];
  const left: string[] = [];
  for (let at = kept.length - 1; at >= 0 && over > 0; at -= 1) {
    const row = kept[at]!;
    if (theirsIds.has(row.id) || !counts(row)) continue;
    kept.splice(at, 1);
    left.unshift(row.name);
    over -= 1;
  }
  full.push({ kind: 'full', list, names: left });
  return kept;
}

/** This phone's added days in the order they get the free places: from today on first, then past ones, by date. */
const ownDaysFirst = (today: string) => (a: string, b: string): number =>
  Number(a < today) - Number(b < today) || a.localeCompare(b);

/** Three-way merge of a calendar write over the newer setting fields. Conflicts mean: write nothing and ask. */
function mergeDatesWrite(
  fields: Fields,
  baseFields: Fields | undefined,
  theirsFields: Fields,
  today: string,
): { fields: Fields; base: Fields; conflicts: CalendarConflict[] } {
  const mineByKey = fields;
  const baseOut: Fields = {};
  const out: Fields = {};
  const conflicts: CalendarConflict[] = [];

  for (const key of Object.keys(mineByKey)) {
    const mineRaw = mineByKey[key];
    if (mineRaw === undefined) continue;
    const theirsRaw = theirsFields[key];
    baseOut[key] = theirsRaw ?? null;

    if (!baseFields) {
      // Without a base there is no safe merge: every row that differs becomes its own question and nothing is written.
      out[key] = theirsRaw ?? null;
      if (key === 'dates117') {
        const mineDates = parseDatesField(mineRaw);
        const theirsDates = parseDatesField(theirsRaw);
        if (!mineDates || !theirsDates) {
          conflicts.push({ kind: 'dates', field: 'dates117', id: 'dates117', label: 'Fechas', theirs: theirsRaw ?? null, mine: mineRaw, noBase: true });
          continue;
        }
        if (mineDates.enabled !== theirsDates.enabled) {
          conflicts.push({
            kind: 'dates', field: 'dates117', list: 'enabled', id: 'enabled', label: 'Avisos anuales',
            theirs: theirsDates.enabled, mine: mineDates.enabled, noBase: true,
          });
        }
        const diffList = <T extends { id: string; name?: string }>(
          list: 'annual' | 'peaks' | 'promos', mineRows: readonly T[], theirsRows: readonly T[],
        ) => {
          const mineById = new Map(mineRows.map((item) => [item.id, item] as const));
          const theirsById = new Map(theirsRows.map((item) => [item.id, item] as const));
          const ids: string[] = [];
          for (const item of theirsRows) if (!ids.includes(item.id)) ids.push(item.id);
          for (const item of mineRows) if (!ids.includes(item.id)) ids.push(item.id);
          for (const id of ids) {
            const mineRow = mineById.get(id) ?? null;
            const theirsRow = theirsById.get(id) ?? null;
            if (sameEntry(mineRow, theirsRow)) continue;
            const label = mineRow?.name?.trim() || theirsRow?.name?.trim() || id;
            conflicts.push({ kind: 'dates', field: 'dates117', list, id, label, theirs: theirsRow, mine: mineRow, noBase: true });
          }
        };
        diffList('annual', mineDates.annual, theirsDates.annual);
        diffList('peaks', mineDates.peaks, theirsDates.peaks);
        diffList('promos', mineDates.promos, theirsDates.promos);
      } else if (key === 'noDeliveryDates') {
        const mineDays = parseDaysField(mineRaw);
        const theirsDays = parseDaysField(theirsRaw);
        if (!mineDays || !theirsDays) {
          conflicts.push({ kind: 'dates', field: 'noDeliveryDates', id: 'noDeliveryDates', label: 'Días sin envío', theirs: theirsRaw ?? null, mine: mineRaw, noBase: true });
          continue;
        }
        const mineSet = new Set(mineDays);
        const theirsSet = new Set(theirsDays);
        for (const day of [...new Set([...theirsDays, ...mineDays])].sort()) {
          if (mineSet.has(day) === theirsSet.has(day)) continue;
          conflicts.push({
            kind: 'dates', field: 'noDeliveryDates', id: day, label: day,
            theirs: theirsSet.has(day), mine: mineSet.has(day), noBase: true,
          });
        }
      } else {
        conflicts.push({
          kind: 'dates', field: 'dates117', id: 'dates117', label: 'Fechas', theirs: theirsRaw ?? null, mine: mineRaw, noBase: true,
        });
      }
      continue;
    }
    const baseRaw = baseFields[key];

    if (key === 'dates117') {
      const baseDates = parseDatesField(baseRaw);
      const mineDates = parseDatesField(mineRaw);
      const theirsDates = parseDatesField(theirsRaw);
      if (!baseDates || !mineDates || !theirsDates) {
        conflicts.push({ kind: 'dates', field: 'dates117', id: 'dates117', label: 'Fechas', theirs: theirsRaw ?? null, mine: mineRaw });
        out[key] = typeof theirsRaw === 'string' ? theirsRaw : mineRaw;
        continue;
      }
      let enabled = theirsDates.enabled;
      if (mineDates.enabled !== baseDates.enabled) {
        if (theirsDates.enabled === baseDates.enabled || theirsDates.enabled === mineDates.enabled) {
          enabled = mineDates.enabled;
        } else {
          conflicts.push({
            kind: 'dates', field: 'dates117', list: 'enabled', id: 'enabled', label: 'Avisos anuales',
            theirs: theirsDates.enabled, mine: mineDates.enabled,
          });
        }
      }
      const full: CalendarConflict[] = [];
      const merged: Dates547 = {
        enabled,
        annual: fitOwnRows(
          mergeList<Annual547>(baseDates.annual, mineDates.annual, theirsDates.annual, 'dates117', 'annual', conflicts),
          theirsDates.annual, (row) => row.custom, 'annual', full,
        ),
        peaks: fitOwnRows(
          mergeList<Peak547>(baseDates.peaks, mineDates.peaks, theirsDates.peaks, 'dates117', 'peaks', conflicts),
          theirsDates.peaks, () => true, 'peaks', full,
        ),
        promos: fitOwnRows(
          mergeList<Promo547>(baseDates.promos, mineDates.promos, theirsDates.promos, 'dates117', 'promos', conflicts),
          theirsDates.promos, () => true, 'promos', full,
        ),
      };
      let encoded: string;
      try {
        encoded = encodeDates547(merged);
        conflicts.push(...full);
      } catch {
        // Past the 16 KiB of the field even with the rows that fit: the other phone's calendar stays as it is.
        conflicts.push({ kind: 'full', list: 'dates' });
        encoded = typeof theirsRaw === 'string' ? theirsRaw
          : typeof mineRaw === 'string' ? mineRaw
            : encodeDates547(defaultDates547());
      }
      out[key] = encoded;
      continue;
    }

    if (key === 'noDeliveryDates') {
      const baseDays = parseDaysField(baseRaw);
      const mineDays = parseDaysField(mineRaw);
      const theirsDays = parseDaysField(theirsRaw);
      if (!baseDays || !mineDays || !theirsDays) {
        conflicts.push({ kind: 'dates', field: 'noDeliveryDates', id: 'noDeliveryDates', label: 'Días sin envío', theirs: theirsRaw ?? null, mine: mineRaw });
        out[key] = typeof theirsRaw === 'string' ? theirsRaw : mineRaw;
        continue;
      }
      const baseSet = new Set(baseDays);
      const mineSet = new Set(mineDays);
      // theirs ∪ (mine − base) − (base − mine), with every day of the other phone kept: only this phone's own
      // additions wait for a free place, and the question names those that found none (re-review of #581).
      const result = new Set(theirsDays);
      for (const day of baseSet) if (!mineSet.has(day)) result.delete(day);
      const missing: string[] = [];
      for (const day of [...mineSet].filter((item) => !baseSet.has(item) && !result.has(item)).sort(ownDaysFirst(today))) {
        if (result.size < MAX_NO_DELIVERY_DATES) result.add(day);
        else missing.push(day);
      }
      if (missing.length > 0) {
        missing.sort();
        conflicts.push({
          kind: 'full', op: { kind: 'date-add', date: missing[0] ?? '' }, list: 'noDeliveryDates', dates: missing,
        });
      }
      out[key] = JSON.stringify([...result].sort());
      continue;
    }

    out[key] = mineRaw;
  }
  return { fields: out, base: baseOut, conflicts };
}

/**
 * A calendar write (`dates117`, `noDeliveryDates`) with the same durable entry as a delivery write: if the Worker
 * answers `stale_revision`, the retry pass merges its changes over the newer revision by their base snapshot instead
 * of repeating the full JSON and overwriting what the other phone saved.
 */
export async function saveDatesWrite(
  deps: DeliveryDeps,
  fields: Fields,
  checkCurrent?: (current: LocalRecord) => void,
  beforeCommit?: () => Promise<void>,
  baseFields?: Fields,
): Promise<{ op: Operation }> {
  const { store } = deps;
  const key = patchKey(fields);
  const ref = newRef();
  let savedBase: Fields = {};
  inFlight.add(ref);
  try {
    await withMetaLock(store, async () => {
      const entries = await keepWaiting(store, await readSavedOps(store));
      let base = baseFields;
      if (!base) {
        const current = await store.getRecord('setting', SETTING_ID);
        base = {};
        for (const field of Object.keys(fields)) base[field] = current?.fields[field] ?? null;
      }
      savedBase = { ...base };
      entries.push({ ref, opId: null, key, ops: [], fields: { ...fields }, base: savedBase });
      await writeSavedOps(store, entries);
    });
    let op: Operation;
    try {
      op = await deps.engine.update(
        'setting',
        SETTING_ID,
        fields,
        checkCurrent ?? ((current) => {
          const problem = validateRecord('setting', { ...current.fields, ...fields });
          if (problem) throw new DeliveryRefusedError(`No se pudo guardar: ${problem}.`);
        }),
        undefined,
        beforeCommit,
      );
    } catch (error) {
      await withMetaLock(store, async () => writeSavedOps(store, (await readSavedOps(store)).filter((entry) => entry.ref !== ref)))
        .catch(() => undefined);
      throw error;
    }
    await withMetaLock(store, async () => {
      const saved = await readSavedOps(store);
      const mine = saved.find((entry) => entry.ref === ref);
      if (mine) mine.opId = op.opId;
      else saved.push({ ref, opId: op.opId, key, ops: [], fields: { ...fields }, base: { ...savedBase } });
      await writeSavedOps(store, saved);
    }).catch(() => undefined);
    return { op };
  } finally {
    inFlight.delete(ref);
  }
}

function rowSnapshot(fields: Fields, conflict: DeliveryConflict): DeliveryOp | null {
  if (conflict.kind !== 'removed') return null;
  const shifts = readDeliveryRules(fields).shifts;
  const shiftIndex = shifts.findIndex((shift) => shift.id === conflict.id);
  if (shiftIndex >= 0) return bringBack(shifts[shiftIndex] as DeliveryShift, shiftIndex);
  const zones = readDeliveryRules(fields).zones;
  const zoneIndex = zones.findIndex((zone) => zone.id === conflict.id);
  if (zoneIndex >= 0) return { kind: 'zone-restore', zone: { ...(zones[zoneIndex] as DeliveryZone) }, index: zoneIndex };
  return null;
}

/**
 * Whether a delivery write the server answered `stale_revision` still waits here with its operations: a pass that stopped
 * (the engine retired, the list kept moving under the lock) leaves it, and the next sync has to try again even when it
 * brings no new conflict (Q1).
 */
export async function hasDeliveryRetries(store: RecordStore): Promise<boolean> {
  const saved = await readSavedOps(store);
  if (saved.length === 0) return false;
  return (await store.listConflicts()).some(({ op }) => isDeliveryWrite(op) && canRetry(saved, op));
}

function canRetry(saved: readonly SavedOps[], op: Operation): boolean {
  const index = entryOf(saved, op);
  return index >= 0 && stopsOf(saved[index]) < DELIVERY_RETRY_STOPS;
}

/** Counts one stopped pass on the write behind `op`; a store that cannot even count leaves it as it was. */
async function countStop(store: RecordStore, candidates: readonly { op: Operation }[]): Promise<void> {
  await withMetaLock(store, async () => {
    const saved = await readSavedOps(store);
    const conflict = inSavedOrder(saved, candidates).find(({ op }) => canRetry(saved, op));
    if (!conflict) return;
    const entry = saved[entryOf(saved, conflict.op)]!;
    entry.stops = stopsOf(entry) + 1;
    await writeSavedOps(store, saved);
  }).catch(() => undefined);
}

/**
 * After a sync: each delivery write the server answered `stale_revision` is applied again, with the same operations,
 * on the list that won, and sent again without asking. Only what both phones changed to different values, or a row the
 * other phone removed, becomes a question. Returns how many writes went out again.
 */
export async function rebaseDeliveryConflicts(deps: DeliveryDeps, today: string): Promise<{ rebased: number; questions: number }> {
  const { store, engine } = deps;
  const stale = (await store.listConflicts()).filter(({ op }) => isDeliveryWrite(op));
  if (stale.length === 0) return { rebased: 0, questions: 0 };
  const conflicts = await withMetaLock(store, async () => {
    const saved = await readSavedOps(store);
    if (!stale.some(({ op }) => canRetry(saved, op))) return [];
    engine.assertWritable();
    const waiting = await keepWaiting(store, saved);
    await writeSavedOps(store, waiting);
    // Each write applied again lands on top of the one before, in the order the florist saved.
    return inSavedOrder(waiting, stale);
  }).catch(async (error: unknown) => {
    if (!(error instanceof LocalWriteScopeError)) await countStop(store, stale);
    throw error;
  });

  let rebased = 0;
  let asked = 0;
  for (const conflict of conflicts) {
    try {
      for (let attempt = 1; ; attempt += 1) {
        engine.assertWritable();
        const plan = await withMetaLock(store, async () => {
          const saved = await readSavedOps(store);
          const index = entryOf(saved, conflict.op);
          const entry = saved[index];
          if (!entry || stopsOf(entry) >= DELIVERY_RETRY_STOPS) return null;
          if (entry.resolved) return { entry, index, applied: [], added: [] };

          const existing = await currentSetting(store);
          if (entry.fields) {
            const merge = mergeDatesWrite(entry.fields, entry.base, existing.fields, today);
            const added: PendingQuestion[] = merge.conflicts.map((found) => {
              if (found.kind === 'full') return { conflict: found, restore: null };
              const wanted = entry.fields?.[found.field];
              const keeps = found.list === 'annual' || found.list === 'peaks' || found.list === 'promos' || found.list === 'enabled'
                || found.id === 'dates117' || found.id === 'noDeliveryDates';
              return {
                conflict: found,
                restore: null,
                ...(keeps ? { theirsRevision: existing.revision, theirsBy: existing.updatedBy } : {}),
                ...(wanted !== undefined ? { fields: { [found.field]: wanted } } : {}),
              };
            });
            // An entry from the first version of calendar retries keeps the base it just merged over.
            if (!entry.base) entry.base = merge.base;
            entry.opId = conflict.opId;
            await store.setMeta({
              [DELIVERY_OPS_META]: JSON.stringify(saved),
              [DELIVERY_QUESTIONS_META]: questionMeta(await readDeliveryQuestions(store)),
            });
            const blocking = merge.conflicts.some((found) => found.kind !== 'full');
            const fieldsChanged = Object.keys(merge.fields).some((key) => merge.fields[key] !== existing.fields[key]);
            return merge.conflicts.length === 0 || (!blocking && fieldsChanged)
              ? { entry, index, applied: [], added, fields: merge.fields, base: merge.base }
              : { entry, index, applied: [], added };
          }
          const result = applyDeliveryOps(readDeliveryRules(existing.fields), entry.ops);
          const rowConflicts = result.conflicts.filter(isRowConflict);
          const applied = entry.ops.filter((op) => !rowConflicts.some((found) => found.op === op));
          const added: PendingQuestion[] = rowConflicts.map((found) => ({ conflict: found, restore: rowSnapshot(conflict.op.fields, found) }));
          // Keep the original operations durable until the replacement is queued and its questions are stored.
          // Bind legacy entries to the old conflict so a replacement with the same patch cannot take its place.
          entry.opId = conflict.opId;
          await store.setMeta({
            [DELIVERY_OPS_META]: JSON.stringify(saved),
            [DELIVERY_QUESTIONS_META]: questionMeta(await readDeliveryQuestions(store)),
          });
          return { entry, index, applied, added };
        });
        if (!plan) break;
        const { entry, index, applied, added } = plan;
        if (!entry.resolved) {
          let refused = false;
          if (plan.fields) {
            try {
              const again = await saveDatesWrite(deps, plan.fields, undefined, undefined, plan.base);
              if (again.op) rebased += 1;
            } catch (error) {
              if (error instanceof DeliveryRefusedError) refused = true;
              else throw error;
            }
          } else if (applied.length) {
            try {
              const again = await saveDeliveryOps(deps, applied, today, { at: index });
              if (again.op) rebased += 1;
            } catch (error) {
              if (error instanceof DeliveryLockMovedError && attempt < LOCK_MOVED_TRIES) continue;
              if (!(error instanceof DeliveryRefusedError) || error instanceof DeliveryLockMovedError) throw error;
              refused = true;
            }
          }
          await withMetaLock(store, async () => {
            const saved = await readSavedOps(store);
            const questions = await readDeliveryQuestions(store);
            lastQuestionId = questions.reduce((highest, { id }) => Math.max(highest, id), Math.max(lastQuestionId, Date.now()));
            for (const question of added) questions.push({ ...question, id: ++lastQuestionId });
            if (!refused) entry.resolved = true;
            await store.setMeta({
              [DELIVERY_OPS_META]: savedOpsMeta(refused
                ? saved.filter(({ ref }) => ref !== entry.ref)
                : saved.map((item) => item.ref === entry.ref ? entry : item)),
              [DELIVERY_QUESTIONS_META]: questionMeta(keepNewestQuestions(questions)),
            });
          });
          asked += added.length;
          if (refused) break;
        }
        await store.clearConflict(conflict.opId);
        await withMetaLock(store, async () => {
          await writeSavedOps(store, (await readSavedOps(store)).filter(({ ref }) => ref !== entry.ref));
        });
        break;
      }
    } catch (error) {
      if (!(error instanceof LocalWriteScopeError)) await countStop(store, [conflict]);
      throw error;
    }
  }
  return { rebased, questions: asked };
}

function applyCalendarRow<T extends { id: string }>(list: readonly T[], id: string, row: T | null): T[] {
  if (row === null) return list.filter((item) => item.id !== id);
  const at = list.findIndex((item) => item.id === id);
  if (at < 0) return [...list, row];
  return list.map((item, index) => index === at ? row : item);
}

function encodeDatesAnswer(next: Dates547): string {
  try {
    return encodeDates547(next);
  } catch {
    if (next.annual.filter((entry) => entry.custom).length > 30) {
      throw new DeliveryRefusedError('Tienes 30 fechas propias; quita una para recuperar esta.');
    }
    if (next.peaks.length > 60) {
      throw new DeliveryRefusedError('Tienes 60 fechas fuertes; quita una para recuperar esta.');
    }
    if (next.promos.length > 60) {
      throw new DeliveryRefusedError('Tienes 60 promociones; quita una para recuperar esta.');
    }
    throw new DeliveryRefusedError('No se pudo recuperar: el calendario está al límite o no es válido.');
  }
}

/**
 * «Usar la mía» on a whole-field question (a field this version could not read row by row). With nothing changed since,
 * this phone's version replaces the other one; after own edits, what this phone changed against the other version is
 * merged over them, and this phone's side wins where both touched the same row. A new version from the other phone
 * already ended the question (`wholeFieldStillCurrent`), so the answer never lands on it (re-review of #581).
 */
function wholeFieldAnswer(conflict: DatesConflict, currentFields: Fields, today: string): Fields | null {
  const field = conflict.field;
  const raw = currentFields[field] ?? null;
  const mine = (conflict.mine ?? null) as FieldValue;
  const theirs = (conflict.theirs ?? null) as FieldValue;
  if (sameEntry(raw, mine)) return null;
  if (sameEntry(raw, theirs)) return { [field]: mine };
  const merge = mergeDatesWrite({ [field]: mine }, { [field]: theirs }, currentFields, today);
  if (merge.conflicts.some((found) => found.kind === 'full')) {
    throw new DeliveryRefusedError('La lista está llena: quita una fila para usar la tuya.');
  }
  const rows = merge.conflicts.filter((found): found is DatesConflict => found.kind === 'dates');
  if (rows.some((found) => found.list === undefined)) {
    throw new DeliveryRefusedError('Cambiaste estas fechas después de la pregunta. Vuelve a hacer tu cambio en la lista.');
  }
  const merged = merge.fields[field] ?? null;
  if (field !== 'dates117' || rows.length === 0) return { [field]: merged };
  let next = parseDatesField(merged);
  if (!next) throw new DeliveryRefusedError('No se pudo leer el calendario actual. Vuelve a cargar la página.');
  for (const found of rows) {
    if (found.list === 'enabled') next = { ...next, enabled: Boolean(found.mine) };
    else if (found.list === 'annual') next = { ...next, annual: applyCalendarRow<Annual547>(next.annual, found.id, (found.mine ?? null) as Annual547 | null) };
    else if (found.list === 'peaks') next = { ...next, peaks: applyCalendarRow<Peak547>(next.peaks, found.id, (found.mine ?? null) as Peak547 | null) };
    else if (found.list === 'promos') next = { ...next, promos: applyCalendarRow<Promo547>(next.promos, found.id, (found.mine ?? null) as Promo547 | null) };
  }
  return { dates117: encodeDatesAnswer(next) };
}

/** «Usar la mía» on a calendar question changes only the disputed row or day over the current setting fields. */
function datesAnswerFields(question: DeliveryQuestion, currentFields: Fields, today: string): Fields | null {
  const conflict = question.conflict;
  if (conflict.kind !== 'dates') return null;
  if (conflict.field === 'dates117') {
    if (conflict.list === 'annual' || conflict.list === 'peaks' || conflict.list === 'promos') {
      const current = parseDatesField(currentFields['dates117']);
      if (!current) throw new DeliveryRefusedError('No se pudo leer el calendario actual. Vuelve a cargar la página.');
      const row = conflict.mine == null ? null : conflict.mine as Annual547 | Peak547 | Promo547;
      const next: Dates547 = conflict.list === 'annual'
        ? { ...current, annual: applyCalendarRow<Annual547>(current.annual, conflict.id, row as Annual547 | null) }
        : conflict.list === 'peaks'
          ? { ...current, peaks: applyCalendarRow<Peak547>(current.peaks, conflict.id, row as Peak547 | null) }
          : { ...current, promos: applyCalendarRow<Promo547>(current.promos, conflict.id, row as Promo547 | null) };
      return { dates117: encodeDatesAnswer(next) };
    }
    if (conflict.list === 'enabled') {
      const current = parseDatesField(currentFields['dates117']);
      if (!current) throw new DeliveryRefusedError('No se pudo leer el calendario actual. Vuelve a cargar la página.');
      return { dates117: encodeDatesAnswer({ ...current, enabled: Boolean(conflict.mine) }) };
    }
    return wholeFieldAnswer(conflict, currentFields, today);
  }
  if (conflict.field === 'noDeliveryDates') {
    if (conflict.id !== 'noDeliveryDates' && validDay547(conflict.id)) {
      const days = parseDaysField(currentFields['noDeliveryDates']) ?? [];
      const mine = conflict.mine;
      const next = mine === false || mine === null
        ? days.filter((day) => day !== conflict.id)
        : [...new Set([...days, conflict.id])].sort();
      return { noDeliveryDates: JSON.stringify(next) };
    }
    return wholeFieldAnswer(conflict, currentFields, today);
  }
  return null;
}

/** «Conservar la otra» drops this phone's change; «Usar la mía» writes it over the other one; «Volver a ponerlo» restores the row. */
export async function answerDeliveryQuestion(
  deps: DeliveryDeps,
  id: number,
  answer: 'theirs' | 'mine',
  today: string,
): Promise<void> {
  const questions = await readDeliveryQuestions(deps.store);
  const question = id >= FIRST_QUESTION_ID ? questions.find((item) => item.id === id) : questions[id];
  if (!question) {
    // A whole-field question still on screen that a new version of the other phone already ended: «Usar la mía» says
    // so instead of writing over that version or failing with «Vuelve a intentarlo» every time (re-review of #581).
    if (answer !== 'mine' || id < FIRST_QUESTION_ID) return;
    const ended = await withMetaLock(deps.store, async () => {
      const saved = readJson(await deps.store.getMeta(DELIVERY_QUESTIONS_META), [] as DeliveryQuestion[]);
      const old = saved.find((item) => item.id === id)?.conflict;
      if (old?.kind !== 'dates' || (old.id !== 'dates117' && old.id !== 'noDeliveryDates')) return false;
      await deps.store.setMeta({ [DELIVERY_QUESTIONS_META]: questionMeta(await readDeliveryQuestions(deps.store)) });
      return true;
    });
    if (ended) throw new DeliveryRefusedError('Esta pregunta ya no aplica: en el otro teléfono cambiaron estas fechas otra vez.');
    return;
  }
  if (answer === 'mine') {
    if (question.conflict.kind === 'dates') {
      const existing = await currentSetting(deps.store);
      const patch = datesAnswerFields(question, existing.fields, today);
      if (patch) await saveDatesWrite(deps, patch);
    } else if (question.conflict.kind === 'full') {
      // A full list has no «Usar la mía»: the other phone's list stays.
    } else {
      const op = question.conflict.kind === 'removed' ? question.restore : insistOn(question.conflict);
      if (op) {
        const ops = question.conflict.kind === 'removed' && question.conflict.op.kind !== 'shift-restore' && question.conflict.op.kind !== 'zone-restore'
          ? [op, question.conflict.op]
          : [op];
        await saveDeliveryOps(deps, ops, today);
      }
    }
  }
  // Read again under the meta lock: the retry may have added a question while this answer was being saved (D-059).
  await withMetaLock(deps.store, async () => {
    const left = (await readDeliveryQuestions(deps.store)).filter((item) => item.id !== question.id);
    const meta: Record<string, string | null> = { [DELIVERY_QUESTIONS_META]: questionMeta(left) };
    if (answer === 'theirs' && question.conflict.kind === 'full') {
      const notices = await readDeliveryNotices(deps.store);
      notices.push({ id: question.id, at: today, conflict: question.conflict });
      meta[DELIVERY_NOTICES_META] = JSON.stringify(notices.slice(-MAX_DELIVERY_NOTICES));
    }
    await deps.store.setMeta(meta);
  });
}
