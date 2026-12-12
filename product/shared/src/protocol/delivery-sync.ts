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
import type { SyncEngine } from './engine';
import type { RecordStore } from './store';
import { changesDeliveryRules, DELIVERY_RULE_FIELDS, type Fields, type Operation } from './types';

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

export interface DeliveryDeps {
  store: RecordStore;
  engine: SyncEngine;
}

export interface DeliveryQuestion {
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
}

const patchKey = (fields: Fields): string =>
  JSON.stringify(DELIVERY_RULE_FIELDS.filter((field) => Object.hasOwn(fields, field)).map((field) => [field, fields[field]]));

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

const writeSavedOps = (store: RecordStore, saved: readonly SavedOps[]) =>
  store.setMeta({ [DELIVERY_OPS_META]: saved.length ? JSON.stringify(saved) : null });

const isDeliveryWrite = (op: Operation) => op.entity === 'setting' && op.entityId === SETTING_ID && changesDeliveryRules(op.entity, op.fields);

/** Keeps only the entries of delivery writes still queued or answered `stale_revision`; the rest were accepted or dropped. */
async function keepWaiting(store: RecordStore, saved: readonly SavedOps[]): Promise<SavedOps[]> {
  const waiting = [...(await store.listPending()), ...(await store.listConflicts())].map(({ op }) => op).filter(isDeliveryWrite);
  const ids = new Set(waiting.map((op) => op.opId));
  const known = new Set(saved.flatMap((entry) => entry.opId ? [entry.opId] : []));
  // An entry without opId (the app closed before it got one) stays only while a write with its patch waits without entry.
  const orphans = waiting.filter((op) => !known.has(op.opId)).map((op) => patchKey(op.fields));
  return saved.filter((entry) => {
    if (entry.opId) return ids.has(entry.opId);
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
  return saved.findIndex((entry) => entry.opId === null && entry.key === key);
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
    const index = saved.findIndex((entry, at) => entry.opId === null && entry.key === key && !taken.has(at));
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

export async function readDeliveryQuestions(store: RecordStore): Promise<DeliveryQuestion[]> {
  return readJson(await store.getMeta(DELIVERY_QUESTIONS_META), [] as DeliveryQuestion[]);
}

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
  const full = conflicts.find((conflict) => conflict.kind === 'full');
  if (full) throw new DeliveryRefusedError('La lista ya está llena: quita una fila para agregar otra.');
  if (conflicts.length) throw new DeliveryRefusedError('Esto cambió en el otro teléfono mientras lo editabas. Ábrelo de nuevo para ver lo que quedó.');
  const patch = changedFields(existing.fields, deliveryFields(rules, today));
  if (Object.keys(patch).length === 0) return { op: null, rules };
  const problem = validateRecord('setting', { ...existing.fields, ...patch });
  if (problem) throw new DeliveryRefusedError(`No se pudo guardar: ${problem}.`);
  const key = patchKey(patch);
  const ref = newRef();
  // Stored before the write is queued, so a sync that answers `stale_revision` right away still finds them.
  const entries = await keepWaiting(deps.store, await readSavedOps(deps.store));
  entries.splice(Math.min(at ?? entries.length, entries.length), 0, { ref, opId: null, key, ops: [...ops] });
  await writeSavedOps(deps.store, entries);
  let op: Operation;
  try {
    op = await deps.engine.update('setting', SETTING_ID, patch, (current) => {
      // The view may have moved between the read and the lock (a pull); the operations were planned on the earlier one.
      if (patchKey(changedFields(current.fields, deliveryFields(applyDeliveryOps(readDeliveryRules(current.fields), ops).rules, today))) !== key) {
        throw new DeliveryLockMovedError();
      }
    });
  } catch (error) {
    await writeSavedOps(deps.store, (await readSavedOps(deps.store)).filter((entry) => entry.ref !== ref));
    throw error;
  }
  const saved = await readSavedOps(deps.store);
  const mine = saved.find((entry) => entry.ref === ref);
  if (mine) {
    mine.opId = op.opId;
    await writeSavedOps(deps.store, saved);
  }
  return { op, rules };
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
  return (await store.listConflicts()).some(({ op }) =>
    op.entity === 'setting' && op.entityId === SETTING_ID && changesDeliveryRules(op.entity, op.fields) && entryOf(saved, op) >= 0);
}

/**
 * After a sync: each delivery write the server answered `stale_revision` is applied again, with the same operations,
 * on the list that won, and sent again without asking. Only what both phones changed to different values, or a row the
 * other phone removed, becomes a question. Returns how many writes went out again.
 */
export async function rebaseDeliveryConflicts(deps: DeliveryDeps, today: string): Promise<{ rebased: number; questions: number }> {
  const stale = (await deps.store.listConflicts())
    .filter(({ op }) => op.entity === 'setting' && op.entityId === SETTING_ID && changesDeliveryRules(op.entity, op.fields));
  if (stale.length === 0) return { rebased: 0, questions: 0 };
  const kept = await keepWaiting(deps.store, await readSavedOps(deps.store));
  await writeSavedOps(deps.store, kept);
  // Each write applied again lands on top of the one before: the last one saved has to be the last one applied.
  const conflicts = inSavedOrder(kept, stale);
  const questions = await readDeliveryQuestions(deps.store);
  let rebased = 0;
  let asked = 0;
  for (const conflict of conflicts) {
    // A list that moved under the lock plans this write again on the new list, up to LOCK_MOVED_TRIES times (Q1).
    for (let attempt = 1; ; attempt += 1) {
      // An engine retired by an account change (#262) writes nothing: stop before taking any entry out of the meta.
      deps.engine.assertWritable();
      // Read each time: the write sent again below stores its own entry.
      const saved = await readSavedOps(deps.store);
      const index = entryOf(saved, conflict.op);
      // Written by an earlier version of this app or before the meta existed: it stays an ordinary conflict notice.
      if (index < 0) break;
      const [entry] = saved.splice(index, 1) as [SavedOps];
      const existing = await currentSetting(deps.store);
      const result = applyDeliveryOps(readDeliveryRules(existing.fields), entry.ops);
      const applied = entry.ops.filter((op) => !result.conflicts.some((found) => found.op === op));
      const questionsBefore = questions.length;
      const askedBefore = asked;
      for (const found of result.conflicts) {
        questions.push({ conflict: found, restore: rowSnapshot(conflict.op.fields, found) });
        asked += 1;
      }
      await deps.store.setMeta({ [DELIVERY_OPS_META]: saved.length ? JSON.stringify(saved) : null, [DELIVERY_QUESTIONS_META]: JSON.stringify(questions) });
      if (applied.length) {
        try {
          const again = await saveDeliveryOps(deps, applied, today, { at: index });
          if (again.op) rebased += 1;
        } catch (error) {
          // Refused for what it asks: it stays an ordinary conflict notice, and the writes saved after it are still
          // applied again (second re-review of #95, m-N2). A list that moved under the lock is not such an answer.
          const moved = error instanceof DeliveryLockMovedError;
          if (error instanceof DeliveryRefusedError && !moved) break;
          // Anything else (the list moved under the lock, the engine retired mid-pass, the store) was not this write's
          // answer: its operations go back where they were and its questions come off, so it is planned again as if this
          // try never ran (m-C, Q1).
          const back = await readSavedOps(deps.store);
          back.splice(Math.min(index, back.length), 0, entry);
          asked = askedBefore;
          questions.splice(questionsBefore);
          await deps.store.setMeta({
            [DELIVERY_OPS_META]: JSON.stringify(back),
            [DELIVERY_QUESTIONS_META]: questions.length ? JSON.stringify(questions) : null,
          });
          if (moved && attempt < LOCK_MOVED_TRIES) continue;
          // Still moving, or not this write's answer: the pass stops here, so the writes saved after this one are not
          // applied before it. The conflict stays, and `hasDeliveryRetries` makes the next sync try again.
          throw error;
        }
      }
      await deps.store.clearConflict(conflict.opId);
      break;
    }
  }
  return { rebased, questions: asked };
}

/** «Conservar la otra» drops this phone's change; «Usar la mía» writes it over the other one; «Volver a ponerlo» restores the row. */
export async function answerDeliveryQuestion(
  deps: DeliveryDeps,
  index: number,
  answer: 'theirs' | 'mine',
  today: string,
): Promise<void> {
  const questions = await readDeliveryQuestions(deps.store);
  const question = questions[index];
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
  questions.splice(index, 1);
  await deps.store.setMeta({ [DELIVERY_QUESTIONS_META]: questions.length ? JSON.stringify(questions) : null });
}
