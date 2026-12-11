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
 * Device meta with the row operations behind each delivery write (P-11, #95). The key is the written patch, so the
 * operations are stored before the write and found again from the op the server returns as a conflict.
 */
export const DELIVERY_OPS_META = 'deliveryOps';
/** Questions waiting for the florist: the other phone changed the same datum, or removed the row. */
export const DELIVERY_QUESTIONS_META = 'deliveryQuestions';

export interface DeliveryDeps {
  store: RecordStore;
  engine: SyncEngine;
}

export interface DeliveryQuestion {
  conflict: DeliveryConflict;
  /** For a removed row: the operation that writes it back with this phone's last view of it («Volver a ponerlo»). */
  restore: DeliveryOp | null;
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

async function readOpsMap(store: RecordStore): Promise<Record<string, DeliveryOp[]>> {
  return readJson(await store.getMeta(DELIVERY_OPS_META), {} as Record<string, DeliveryOp[]>);
}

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
): Promise<{ op: Operation | null; rules: DeliveryRules }> {
  const existing = await currentSetting(deps.store);
  const { rules, conflicts } = applyDeliveryOps(readDeliveryRules(existing.fields), ops);
  const full = conflicts.find((conflict) => conflict.kind === 'full');
  if (full) throw new Error('La lista ya está llena: quita una fila para agregar otra.');
  if (conflicts.length) throw new Error('Esto cambió en el otro teléfono mientras lo editabas. Ábrelo de nuevo para ver lo que quedó.');
  const patch = changedFields(existing.fields, deliveryFields(rules, today));
  if (Object.keys(patch).length === 0) return { op: null, rules };
  const problem = validateRecord('setting', { ...existing.fields, ...patch });
  if (problem) throw new Error(`No se pudo guardar: ${problem}.`);
  const map = await readOpsMap(deps.store);
  const key = patchKey(patch);
  map[key] = [...(map[key] ?? []), ...ops];
  await deps.store.setMeta({ [DELIVERY_OPS_META]: JSON.stringify(map) });
  const op = await deps.engine.update('setting', SETTING_ID, patch, (current) => {
    // The view may have moved between the read and the lock (a pull); the operations were planned on the earlier one.
    if (patchKey(changedFields(current.fields, deliveryFields(applyDeliveryOps(readDeliveryRules(current.fields), ops).rules, today))) !== key) {
      throw new Error('Los turnos cambiaron mientras guardabas. Vuelve a intentarlo.');
    }
  });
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
 * After a sync: each delivery write the server answered `stale_revision` is applied again, with the same operations,
 * on the list that won, and sent again without asking. Only what both phones changed to different values, or a row the
 * other phone removed, becomes a question. Returns how many writes went out again.
 */
export async function rebaseDeliveryConflicts(deps: DeliveryDeps, today: string): Promise<{ rebased: number; questions: number }> {
  const conflicts = (await deps.store.listConflicts())
    .filter(({ op }) => op.entity === 'setting' && op.entityId === SETTING_ID && changesDeliveryRules(op.entity, op.fields));
  if (conflicts.length === 0) return { rebased: 0, questions: 0 };
  const map = await readOpsMap(deps.store);
  const questions = await readDeliveryQuestions(deps.store);
  let rebased = 0;
  let asked = 0;
  for (const conflict of conflicts) {
    const key = patchKey(conflict.op.fields);
    const ops = map[key];
    // Written by an earlier version of this app or before the meta existed: it stays an ordinary conflict notice.
    if (!ops) continue;
    const existing = await currentSetting(deps.store);
    const result = applyDeliveryOps(readDeliveryRules(existing.fields), ops);
    const applied = ops.filter((op) => !result.conflicts.some((entry) => entry.op === op));
    for (const entry of result.conflicts) {
      questions.push({ conflict: entry, restore: rowSnapshot(conflict.op.fields, entry) });
      asked += 1;
    }
    delete map[key];
    await deps.store.setMeta({ [DELIVERY_OPS_META]: JSON.stringify(map), [DELIVERY_QUESTIONS_META]: JSON.stringify(questions) });
    if (applied.length) {
      const saved = await saveDeliveryOps(deps, applied, today);
      if (saved.op) rebased += 1;
    }
    await deps.store.clearConflict(conflict.opId);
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
