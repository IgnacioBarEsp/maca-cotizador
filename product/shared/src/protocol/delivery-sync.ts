import {
  applyDeliveryOps,
  bringBack,
  deliveryFields,
  insistOn,
  readDeliveryRules,
  type DeliveryConflict,
  type DeliveryOp,
  type DeliveryRules,
  type DeliveryShift,
  type DeliveryZone,
} from '../domain/delivery';
import { validateRecord } from '../domain/dictionary';
import { SETTING_ID } from '../domain/seed';
import { LocalWriteScopeError, type SyncEngine } from './engine';
import type { LocalRecord, RecordStore } from './store';
import { changesDates547, changesDeliveryRules, DELIVERY_RULE_FIELDS, type Fields, type Operation } from './types';

/**
 * Device meta with the row operations behind each delivery write still waiting for the Worker (P-11, #95). Each entry
 * belongs to one queued write, by its `opId`: two writes with the same patch (Monday off, on, off again) keep their own
 * operations, so a `stale_revision` answer applies each one again, in order. Entries of writes the Worker already
 * accepted are dropped on the next save or retry.
 */
export const DELIVERY_OPS_META = 'deliveryOps';
/** Questions waiting for the florist: the other phone changed the same datum, or removed the row. */
export const DELIVERY_QUESTIONS_META = 'deliveryQuestions';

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
}

/** The operations behind one queued write. `opId` is null only between storing them and queueing the write. */
interface SavedOps {
  ref: string;
  opId: string | null;
  key: string;
  ops: DeliveryOp[];
  /** A calendar write (`dates117`, `noDeliveryDates`): the exact setting fields to repeat over the newer revision. */
  fields?: Fields;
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

export async function readDeliveryQuestions(store: RecordStore): Promise<DeliveryQuestion[]> {
  const saved = readJson(await store.getMeta(DELIVERY_QUESTIONS_META), [] as DeliveryQuestion[]);
  return saved.map((question, index) => ({ ...question, id: question.id ?? FIRST_QUESTION_ID + index }));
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

/**
 * A calendar write (`dates117`, `noDeliveryDates`) with the same durable entry as a delivery write: if the Worker
 * answers `stale_revision`, the retry pass repeats its exact fields over the newer revision instead of losing them.
 */
export async function saveDatesWrite(
  deps: DeliveryDeps,
  fields: Fields,
  checkCurrent?: (current: LocalRecord) => void,
  beforeCommit?: () => Promise<void>,
): Promise<{ op: Operation }> {
  const { store } = deps;
  const key = patchKey(fields);
  const ref = newRef();
  inFlight.add(ref);
  try {
    await withMetaLock(store, async () => {
      const entries = await keepWaiting(store, await readSavedOps(store));
      entries.push({ ref, opId: null, key, ops: [], fields: { ...fields } });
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
      else saved.push({ ref, opId: op.opId, key, ops: [], fields: { ...fields } });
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
            entry.opId = conflict.opId;
            await store.setMeta({
              [DELIVERY_OPS_META]: JSON.stringify(saved),
              [DELIVERY_QUESTIONS_META]: questionMeta(await readDeliveryQuestions(store)),
            });
            return { entry, index, applied: [], added: [], fields: { ...entry.fields } };
          }
          const result = applyDeliveryOps(readDeliveryRules(existing.fields), entry.ops);
          const applied = entry.ops.filter((op) => !result.conflicts.some((found) => found.op === op));
          const added = result.conflicts.map((found) => ({ conflict: found, restore: rowSnapshot(conflict.op.fields, found) }));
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
              const again = await saveDatesWrite(deps, plan.fields);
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
              [DELIVERY_QUESTIONS_META]: questionMeta(questions),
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

/** «Conservar la otra» drops this phone's change; «Usar la mía» writes it over the other one; «Volver a ponerlo» restores the row. */
export async function answerDeliveryQuestion(
  deps: DeliveryDeps,
  id: number,
  answer: 'theirs' | 'mine',
  today: string,
): Promise<void> {
  const questions = await readDeliveryQuestions(deps.store);
  const question = id >= FIRST_QUESTION_ID ? questions.find((item) => item.id === id) : questions[id];
  if (!question) return;
  if (answer === 'mine') {
    const op = question.conflict.kind === 'removed' ? question.restore : insistOn(question.conflict);
    if (op) {
      const ops = question.conflict.kind === 'removed' && question.conflict.op.kind !== 'shift-restore' && question.conflict.op.kind !== 'zone-restore'
        ? [op, question.conflict.op]
        : [op];
      await saveDeliveryOps(deps, ops, today);
    }
  }
  // Read again under the meta lock: the retry may have added a question while this answer was being saved (D-059).
  await withMetaLock(deps.store, async () => {
    const left = (await readDeliveryQuestions(deps.store)).filter((item) => item.id !== question.id);
    await deps.store.setMeta({ [DELIVERY_QUESTIONS_META]: questionMeta(left) });
  });
}
