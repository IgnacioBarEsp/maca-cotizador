import { RECORD_MAX_BYTES, validateRecord } from '../../shared/src/domain/dictionary';
import { encodeStockAliases117, readStockAliases117 } from '../../shared/src/domain/stock-aliases117';
import type { Fields } from '../../shared/src/protocol/types';
import type { DeviceContext, Env } from './env';

const RESERVED_ENTITY = 'reserved';
/** Bound for every JSON array bound into one D1 statement (well under D1's row/parameter limits). */
const MAX_JSON_BYTES = 512 * 1024;
const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const OP_ID_PATTERN = /^[A-Za-z0-9_.:-]{1,128}$/;
const LOG_KIND = 'update';
const UTF8 = new TextEncoder();
const TRACKED_ENTITIES = "'material', 'model', 'setting', 'quote', 'order'";

export type MergeEntity117 = 'material' | 'model' | 'setting';

export interface MergeChange117 {
  entity: MergeEntity117;
  id: string;
  revision: number;
  fields: Fields;
  /** Campos previos cuando la unión crea el ajuste global inexistente (revisión base 0). */
  previousFields?: Fields;
}

export interface MergePlan117 {
  opId: string;
  workshop: string;
  epoch: string;
  baseSeq: number;
  changes: MergeChange117[];
  /** Identidad opaca de la petición exacta (p. ej. token de vista previa + opId), para replay. */
  requestIdentity?: string;
}

export interface MergeReceiptChange117 {
  entity: MergeEntity117;
  id: string;
  revision: number;
  fields: Fields;
  lastOpId: string | null;
  updatedBy: string | null;
  seq: number;
}

export interface MergeReversal117 {
  opId: string;
  actor: string;
  at: string;
  baseSeq: number;
}

export interface MergeReceipt117 {
  opId: string;
  workshop: string;
  epoch: string;
  baseSeq: number;
  postSeq: number | null;
  identity: string;
  deviceId: string;
  actor: string;
  at: string;
  changes: MergeReceiptChange117[];
  reversal: MergeReversal117 | null;
}

export interface UndoMergeArgs117 {
  opId: string;
  workshop: string;
  epoch: string;
  baseSeq: number;
  undoOpId?: string;
}

export type MergeResult117 =
  | { status: 'applied'; receipt: MergeReceipt117 }
  | { status: 'duplicate'; receipt: MergeReceipt117 }
  | { status: 'conflict'; reason: string }
  | { status: 'invalid'; reason: string };

interface StoredHeader {
  kind: 'header';
  opId: string;
  workshop: string;
  epoch: string;
  baseSeq: number;
  postSeq?: number | null;
  identity: string;
  requestIdentity?: string;
  deviceId: string;
  actor: string;
  at: string;
  count: number;
  reversal: MergeReversal117 | null;
}

interface StoredBefore {
  kind: 'before';
  opId: string;
  workshop: string;
  epoch: string;
  index: number;
  entity: MergeEntity117;
  id: string;
  revision: number;
  fields: Fields;
  lastOpId: string | null;
  updatedBy: string | null;
  seq: number;
}

interface CurrentRow {
  entity: MergeEntity117;
  id: string;
  revision: number;
  last_op_id: string | null;
  updated_by: string | null;
  seq: number;
  deleted_at: string | null;
  fields: string;
}

export async function applyMerge117(env: Env, device: DeviceContext, plan: MergePlan117): Promise<MergeResult117> {
  const problem = planProblem(plan);
  if (problem) return { status: 'invalid', reason: problem };
  for (const change of plan.changes) {
    const recordProblem = recordProblem117(change.entity, change.fields);
    if (recordProblem) return { status: 'invalid', reason: recordProblem };
    if (change.previousFields !== undefined) {
      const previousProblem = recordProblem117(change.entity, change.previousFields);
      if (previousProblem) return { status: 'invalid', reason: previousProblem };
    }
  }
  const state = await stateConflictReason(env, device, plan.workshop, plan.epoch);
  if (state) return { status: 'conflict', reason: state };
  if (env.isolatedWorkshop && env.isolatedWorkshop.id !== plan.workshop) {
    return { status: 'conflict', reason: 'workshop_mismatch' };
  }
  const changesJson = JSON.stringify(plan.changes);
  const revisionsJson = JSON.stringify(plan.changes.map(({ entity, id, revision }) => ({ entity, id, revision })));
  if (jsonBytes(changesJson) > MAX_JSON_BYTES) return { status: 'invalid', reason: 'payload_too_large' };

  const identity = await planIdentity(plan);
  const existing = await readHeader(env, plan.opId);
  if (existing) {
    if (!matchesReplay117(existing.header, plan, identity)) return { status: 'conflict', reason: 'op_id_mismatch' };
    return { status: 'duplicate', receipt: await receiptOf(env, existing.header) };
  }

  const current = await applyCurrentRows117(env, plan.changes, revisionsJson);
  if ('reason' in current) {
    const raceState = await stateConflictReason(env, device, plan.workshop, plan.epoch);
    if (raceState) return { status: 'conflict', reason: raceState };
    const raced = await storedApplyReplay117(env, plan, identity);
    if (raced) return raced;
    return { status: 'conflict', reason: current.reason };
  }

  const before: StoredBefore[] = [];
  for (let index = 0; index < plan.changes.length; index += 1) {
    const change = plan.changes[index];
    const row = current.rows[index];
    if (!change) return { status: 'invalid', reason: 'bad_changes' };
    if (row === null) {
      if (change.entity !== 'setting' || change.revision !== 0 || change.previousFields === undefined) {
        return { status: 'conflict', reason: 'unknown_record' };
      }
      before.push({
        kind: 'before',
        opId: plan.opId,
        workshop: plan.workshop,
        epoch: plan.epoch,
        index,
        entity: change.entity,
        id: change.id,
        revision: 0,
        fields: { ...change.previousFields },
        lastOpId: null,
        updatedBy: null,
        seq: 0,
      });
      continue;
    }
    if (row === undefined) return { status: 'conflict', reason: 'unknown_record' };
    let fields: Fields;
    try {
      fields = JSON.parse(row.fields) as Fields;
    } catch {
      return { status: 'conflict', reason: 'invalid_record' };
    }
    before.push({
      kind: 'before',
      opId: plan.opId,
      workshop: plan.workshop,
      epoch: plan.epoch,
      index,
      entity: change.entity,
      id: change.id,
      revision: row.revision,
      fields,
      lastOpId: row.last_op_id,
      updatedBy: row.updated_by,
      seq: row.seq,
    });
  }
  const beforeJson = JSON.stringify(before.map((item, index) => ({
    receiptId: beforeIdFor(plan.opId, index),
    payload: item,
  })));
  if (jsonBytes(beforeJson) > MAX_JSON_BYTES) return { status: 'invalid', reason: 'payload_too_large' };

  const nowIso = new Date().toISOString();
  const header: StoredHeader = {
    kind: 'header',
    opId: plan.opId,
    workshop: plan.workshop,
    epoch: plan.epoch,
    baseSeq: plan.baseSeq,
    identity,
    requestIdentity: plan.requestIdentity ?? identity,
    deviceId: device.id,
    actor: device.code,
    at: nowIso,
    count: plan.changes.length,
    reversal: null,
  };
  const statements = [
    guardStatement(env, device, plan.workshop, plan.epoch, plan.baseSeq, revisionsJson),
    insertHeader(env, header, device.code),
    insertBeforeRows(env, plan.opId, device.code, beforeJson),
    ...writeChangeStatements(env, plan.changes, plan.opId, device.code, nowIso),
    updateHeaderPostSeq(env, plan.opId),
  ];
  try {
    await env.DB.batch(statements);
  } catch {
    const raceState = await stateConflictReason(env, device, plan.workshop, plan.epoch);
    if (raceState) return { status: 'conflict', reason: raceState };
    const raced = await storedApplyReplay117(env, plan, identity);
    if (raced) return raced;
    return diagnoseConflict(
      env,
      device,
      plan.workshop,
      plan.epoch,
      { value: plan.baseSeq, reason: 'stale_base_seq', exact: false },
      plan.changes,
      revisionsJson,
    );
  }
  const stored = await readHeader(env, plan.opId);
  return { status: 'applied', receipt: buildReceipt(stored?.header ?? header, before) };
}

export async function undoMerge117(env: Env, device: DeviceContext, args: UndoMergeArgs117): Promise<MergeResult117> {
  const problem = undoProblem(args);
  if (problem) return { status: 'invalid', reason: problem };
  const state = await stateConflictReason(env, device, args.workshop, args.epoch);
  if (state) return { status: 'conflict', reason: state };
  if (env.isolatedWorkshop && env.isolatedWorkshop.id !== args.workshop) {
    return { status: 'conflict', reason: 'workshop_mismatch' };
  }
  const found = await readHeader(env, args.opId);
  if (!found) return { status: 'conflict', reason: 'unknown_receipt' };
  if (found.header.workshop !== args.workshop) return { status: 'conflict', reason: 'workshop_mismatch' };
  const undoOpId = args.undoOpId ?? `undo117:${args.opId}`;
  if (found.header.reversal) {
    return found.header.reversal.opId === undoOpId
      ? { status: 'duplicate', receipt: await receiptOf(env, found.header) }
      : { status: 'conflict', reason: 'already_reverted' };
  }

  const before = await readBeforeRows(env, args.opId);
  if (!before || before.length !== found.header.count) return { status: 'conflict', reason: 'invalid_receipt' };
  const chainProblem = receiptChainProblem(found.header, before);
  if (chainProblem) return { status: 'conflict', reason: chainProblem };
  const postSeq = found.header.postSeq as number;
  const changes: MergeChange117[] = [];
  for (const item of before) {
    const recordProblem = recordProblem117(item.entity, item.fields);
    if (recordProblem) return { status: 'invalid', reason: recordProblem };
    changes.push({ entity: item.entity, id: item.id, revision: item.revision + 1, fields: item.fields });
  }
  const changesJson = JSON.stringify(changes);
  const revisionsJson = JSON.stringify(changes.map(({ entity, id, revision }) => ({ entity, id, revision })));
  if (jsonBytes(changesJson) > MAX_JSON_BYTES) return { status: 'invalid', reason: 'payload_too_large' };

  const current = await currentRows(env, changes, revisionsJson);
  if ('reason' in current) {
    const raceState = await stateConflictReason(env, device, args.workshop, args.epoch);
    if (raceState) return { status: 'conflict', reason: raceState };
    const raced = await storedUndoReplay117(env, args.opId, args.workshop, undoOpId);
    if (raced) return raced;
    return { status: 'conflict', reason: current.reason };
  }
  const maxSeq = await trackedMaxSeq(env);
  if (maxSeq !== postSeq) {
    const raceState = await stateConflictReason(env, device, args.workshop, args.epoch);
    if (raceState) return { status: 'conflict', reason: raceState };
    const raced = await storedUndoReplay117(env, args.opId, args.workshop, undoOpId);
    if (raced) return raced;
    if (maxSeq > postSeq) return { status: 'conflict', reason: 'stale_post_seq' };
    return { status: 'conflict', reason: 'unverifiable_epoch' };
  }

  const nowIso = new Date().toISOString();
  const header: StoredHeader = {
    ...found.header,
    reversal: { opId: undoOpId, actor: device.code, at: nowIso, baseSeq: args.baseSeq },
  };
  const statements = [
    guardStatement(env, device, args.workshop, args.epoch, postSeq, revisionsJson),
    env.DB.prepare(
      `UPDATE records SET fields = ?, revision = revision + 1, last_op_id = ?, updated_by = ?
       WHERE entity = ? AND id = ? AND revision = ? AND deleted_at IS NULL`,
    ).bind(JSON.stringify(header), undoOpId, device.code, RESERVED_ENTITY, headerIdFor(args.opId), found.revision),
    env.DB.prepare('INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE changes() <> 1'),
    ...writeChangeStatements(env, changes, undoOpId, device.code, nowIso),
  ];
  try {
    await env.DB.batch(statements);
  } catch {
    const raceState = await stateConflictReason(env, device, args.workshop, args.epoch);
    if (raceState) return { status: 'conflict', reason: raceState };
    const raced = await storedUndoReplay117(env, args.opId, args.workshop, undoOpId);
    if (raced) return raced;
    return diagnoseConflict(
      env,
      device,
      args.workshop,
      args.epoch,
      { value: postSeq, reason: 'stale_post_seq', exact: true, belowReason: 'unverifiable_epoch' },
      changes,
      revisionsJson,
    );
  }
  return { status: 'applied', receipt: buildReceipt(header, before) };
}

export interface MergeReplayArgs117 {
  opId: string;
  workshop: string;
  epoch: string;
  requestIdentity: string;
}

/**
 * Replay de una confirmación ya aplicada: sólo después de comprobar admin/dispositivo vigente,
 * taller y época, y antes de validar baseSeq o revisiones (stale). Devuelve null si la operación
 * todavía no existe.
 */
export async function checkMergeReplay117(
  env: Env,
  device: DeviceContext,
  args: MergeReplayArgs117,
): Promise<MergeResult117 | null> {
  const state = await stateConflictReason(env, device, args.workshop, args.epoch);
  if (state) return { status: 'conflict', reason: state };
  if (env.isolatedWorkshop && env.isolatedWorkshop.id !== args.workshop) {
    return { status: 'conflict', reason: 'workshop_mismatch' };
  }
  const existing = await readHeader(env, args.opId);
  if (!existing) return null;
  if (existing.header.workshop !== args.workshop || existing.header.epoch !== args.epoch) {
    return { status: 'conflict', reason: 'op_id_mismatch' };
  }
  const storedIdentity = existing.header.requestIdentity ?? existing.header.identity;
  if (storedIdentity !== args.requestIdentity) return { status: 'conflict', reason: 'op_id_mismatch' };
  return { status: 'duplicate', receipt: await receiptOf(env, existing.header) };
}

export interface UndoReplayArgs117 {
  opId: string;
  workshop: string;
  epoch: string;
  undoOpId: string;
}

/**
 * Replay exacto de una reversión ya aplicada, después de comprobar admin/dispositivo vigente,
 * taller y época. Devuelve null si el recibo no existe o todavía no fue revertido.
 */
export async function checkUndoReplay117(
  env: Env,
  device: DeviceContext,
  args: UndoReplayArgs117,
): Promise<MergeResult117 | null> {
  const state = await stateConflictReason(env, device, args.workshop, args.epoch);
  if (state) return { status: 'conflict', reason: state };
  if (env.isolatedWorkshop && env.isolatedWorkshop.id !== args.workshop) {
    return { status: 'conflict', reason: 'workshop_mismatch' };
  }
  return storedUndoReplay117(env, args.opId, args.workshop, args.undoOpId);
}

export interface MergeReceiptListing117 {
  receipt: MergeReceipt117;
  canUndo: boolean;
}

export async function listMergeReceiptListings117(
  env: Env,
  device: DeviceContext,
): Promise<MergeReceiptListing117[]> {
  if (!(await activeAdmin(env, device))) return [];
  const isolated = env.isolatedWorkshop?.id;
  const workshop = typeof isolated === 'string' ? isolated : await metaValue(env, 'workshop_id');
  if (workshop === null) return [];

  const { results: headerRows } = await env.DB.prepare(
    `SELECT id, fields FROM records
     WHERE entity = ? AND deleted_at IS NULL
       AND json_extract(fields, '$.kind') = 'header'
       AND json_extract(fields, '$.workshop') = ?
     ORDER BY rowid`,
  ).bind(RESERVED_ENTITY, workshop).all<{ id: string; fields: string }>();
  if (headerRows.length === 0) return [];
  const { results: beforeRows } = await env.DB.prepare(
    `SELECT fields FROM records
     WHERE entity = ? AND deleted_at IS NULL
       AND json_extract(fields, '$.kind') = 'before'
       AND json_extract(fields, '$.workshop') = ?
     ORDER BY rowid`,
  ).bind(RESERVED_ENTITY, workshop).all<{ fields: string }>();
  const currentMaxSeq = await trackedMaxSeq(env);

  const byKey = new Map<string, StoredBefore[]>();
  for (const row of beforeRows) {
    const item = listedBefore117(row.fields, workshop);
    if (!item) continue;
    const key = beforeGroupKey117(item.opId, item.epoch);
    const list = byKey.get(key) ?? [];
    list.push(item);
    byKey.set(key, list);
  }
  const listings: MergeReceiptListing117[] = [];
  for (const row of headerRows) {
    const header = listedHeader117(row.fields, row.id, workshop);
    if (!header) continue;
    const before = byKey.get(beforeGroupKey117(header.opId, header.epoch));
    if (!before || !validBeforeChain117(header, before)) continue;
    listings.push({
      receipt: buildReceipt(header, before),
      canUndo: canUndoHeader117(header, currentMaxSeq),
    });
  }
  return listings;
}

export async function listMergeReceipts117(env: Env, device: DeviceContext): Promise<MergeReceipt117[]> {
  return (await listMergeReceiptListings117(env, device)).map(({ receipt }) => receipt);
}

function beforeGroupKey117(opId: string, epoch: string): string {
  return `${opId}\u0000${epoch}`;
}

function plainObject117(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function parseJsonObject117(raw: unknown): Record<string, unknown> | null {
  if (typeof raw !== 'string') return null;
  try {
    return plainObject117(JSON.parse(raw));
  } catch {
    return null;
  }
}

function nonNegativeInt117(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function listedReversal117(value: unknown): value is MergeReversal117 {
  const object = plainObject117(value);
  if (!object) return false;
  return typeof object.opId === 'string'
    && typeof object.actor === 'string'
    && typeof object.at === 'string'
    && nonNegativeInt117(object.baseSeq);
}

function listedHeader117(raw: unknown, recordId: unknown, workshop: string): StoredHeader | null {
  const value = parseJsonObject117(raw);
  if (!value || value.kind !== 'header') return null;
  const opId = value.opId;
  if (typeof opId !== 'string' || !OP_ID_PATTERN.test(opId)) return null;
  if (typeof recordId !== 'string' || recordId !== headerIdFor(opId)) return null;
  if (value.workshop !== workshop) return null;
  if (typeof value.epoch !== 'string' || value.epoch.length === 0 || value.epoch.length > 200) return null;
  if (!nonNegativeInt117(value.baseSeq) || !nonNegativeInt117(value.count)) return null;
  if (
    typeof value.identity !== 'string'
    || typeof value.deviceId !== 'string'
    || typeof value.actor !== 'string'
    || typeof value.at !== 'string'
  ) return null;
  if (value.postSeq !== undefined && value.postSeq !== null && !nonNegativeInt117(value.postSeq)) return null;
  if (value.reversal !== null && !listedReversal117(value.reversal)) return null;
  return value as unknown as StoredHeader;
}

function listedBefore117(raw: unknown, workshop: string): StoredBefore | null {
  const value = parseJsonObject117(raw);
  if (!value || value.kind !== 'before') return null;
  const opId = value.opId;
  if (typeof opId !== 'string' || !OP_ID_PATTERN.test(opId)) return null;
  if (value.workshop !== workshop) return null;
  if (typeof value.epoch !== 'string' || value.epoch.length === 0 || value.epoch.length > 200) return null;
  if (!nonNegativeInt117(value.index)) return null;
  const entity = value.entity;
  if (entity !== 'material' && entity !== 'model' && entity !== 'setting') return null;
  if (typeof value.id !== 'string' || !ID_PATTERN.test(value.id)) return null;
  if (!nonNegativeInt117(value.revision) || !nonNegativeInt117(value.seq)) return null;
  if (value.lastOpId !== null && typeof value.lastOpId !== 'string') return null;
  if (value.updatedBy !== null && typeof value.updatedBy !== 'string') return null;
  const fields = plainObject117(value.fields);
  if (!fields || recordProblem117(entity, fields as Fields) !== null) return null;
  return value as unknown as StoredBefore;
}

function validBeforeChain117(header: StoredHeader, before: readonly StoredBefore[]): boolean {
  if (before.length !== header.count) return false;
  const sorted = [...before].sort((left, right) => left.index - right.index);
  for (let index = 0; index < sorted.length; index += 1) {
    const item = sorted[index];
    if (!item || item.index !== index) return false;
    if (item.opId !== header.opId || item.workshop !== header.workshop || item.epoch !== header.epoch) {
      return false;
    }
  }
  return true;
}

function canUndoHeader117(header: StoredHeader, currentMaxSeq: number): boolean {
  return header.reversal === null
    && typeof header.postSeq === 'number'
    && Number.isSafeInteger(header.postSeq)
    && header.postSeq >= 0
    && header.postSeq === currentMaxSeq;
}

function planProblem(plan: MergePlan117): string | null {
  if (!plan || typeof plan !== 'object') return 'bad_plan';
  if (typeof plan.opId !== 'string' || !OP_ID_PATTERN.test(plan.opId)) return 'bad_op_id';
  if (typeof plan.workshop !== 'string' || plan.workshop.length === 0 || plan.workshop.length > 200) return 'bad_workshop';
  if (typeof plan.epoch !== 'string' || plan.epoch.length === 0 || plan.epoch.length > 200) return 'bad_epoch';
  if (!Number.isSafeInteger(plan.baseSeq) || plan.baseSeq < 0) return 'bad_base_seq';
  if (!Array.isArray(plan.changes) || plan.changes.length === 0) return 'bad_changes';
  const seen = new Set<string>();
  for (const change of plan.changes) {
    if (!change || typeof change !== 'object') return 'bad_changes';
    if (change.entity !== 'material' && change.entity !== 'model' && change.entity !== 'setting') return 'bad_entity';
    if (typeof change.id !== 'string' || !ID_PATTERN.test(change.id)) return 'bad_id';
    if (!Number.isSafeInteger(change.revision) || change.revision < 0) return 'bad_revision';
    if (!change.fields || typeof change.fields !== 'object' || Array.isArray(change.fields)) return 'bad_fields';
    if (
      change.previousFields !== undefined
      && (!change.previousFields || typeof change.previousFields !== 'object' || Array.isArray(change.previousFields))
    ) return 'bad_fields';
    if (change.previousFields !== undefined && (change.entity !== 'setting' || change.revision !== 0)) {
      return 'bad_revision';
    }
    const key = `${change.entity}:${change.id}`;
    if (seen.has(key)) return 'duplicate_change';
    seen.add(key);
  }
  if (
    plan.requestIdentity !== undefined
    && (typeof plan.requestIdentity !== 'string' || plan.requestIdentity.length === 0 || plan.requestIdentity.length > 1024)
  ) return 'bad_request_identity';
  return null;
}

function undoProblem(args: UndoMergeArgs117): string | null {
  if (!args || typeof args !== 'object') return 'bad_args';
  if (typeof args.opId !== 'string' || !OP_ID_PATTERN.test(args.opId)) return 'bad_op_id';
  if (args.undoOpId !== undefined && (typeof args.undoOpId !== 'string' || !OP_ID_PATTERN.test(args.undoOpId))) return 'bad_undo_op_id';
  if (typeof args.workshop !== 'string' || args.workshop.length === 0 || args.workshop.length > 200) return 'bad_workshop';
  if (typeof args.epoch !== 'string' || args.epoch.length === 0 || args.epoch.length > 200) return 'bad_epoch';
  if (!Number.isSafeInteger(args.baseSeq) || args.baseSeq < 0) return 'bad_base_seq';
  return null;
}

function guardStatement(
  env: Env,
  device: DeviceContext,
  workshop: string,
  epoch: string,
  baseSeq: number,
  revisionsJson: string,
): D1PreparedStatement {
  return env.DB.prepare(
    `INSERT INTO abort_guard (must_not_be_null)
     SELECT NULL
     WHERE NOT EXISTS (
       SELECT 1
       FROM devices d
       JOIN accounts a ON a.uid = d.uid
       JOIN allowlist l ON l.uid = d.uid
       WHERE d.id = ? AND d.uid = ? AND d.revoked_at IS NULL
         AND a.status = 'activa' AND a.removed_at IS NULL AND a.role = 'admin'
     )
     OR NOT EXISTS (SELECT 1 FROM meta WHERE key = 'workshop_id' AND value = ?)
     OR NOT EXISTS (SELECT 1 FROM meta WHERE key = 'epoch' AND value = ?)
     OR (SELECT COALESCE(MAX(seq), 0) FROM records
         WHERE entity IN (${TRACKED_ENTITIES})) > ?
     OR EXISTS (
       SELECT 1 FROM json_each(?) AS j
       WHERE (
         json_extract(j.value, '$.revision') = 0
         AND NOT EXISTS (
           SELECT 1 FROM records r0
           WHERE r0.entity = json_extract(j.value, '$.entity')
             AND r0.id = json_extract(j.value, '$.id')
         )
       )
       OR (
         json_extract(j.value, '$.revision') > 0
         AND NOT EXISTS (
           SELECT 1 FROM records r
           WHERE r.entity = json_extract(j.value, '$.entity')
             AND r.id = json_extract(j.value, '$.id')
             AND r.revision = json_extract(j.value, '$.revision')
             AND r.deleted_at IS NULL
         )
       )
     )`,
  ).bind(device.id, device.uid, workshop, epoch, baseSeq, revisionsJson);
}

function insertHeader(env: Env, header: StoredHeader, actor: string): D1PreparedStatement {
  return env.DB.prepare(
    `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields)
     VALUES (?, ?, 1, ?, ?, (SELECT COALESCE(MAX(seq), 0) FROM records), (SELECT COALESCE(MAX(seq), 0) FROM records), NULL, ?)`,
  ).bind(RESERVED_ENTITY, headerIdFor(header.opId), header.opId, actor, JSON.stringify(header));
}

function updateHeaderPostSeq(env: Env, opId: string): D1PreparedStatement {
  return env.DB.prepare(
    `UPDATE records
     SET fields = json_set(fields, '$.postSeq',
       (SELECT COALESCE(MAX(seq), 0) FROM records WHERE entity IN (${TRACKED_ENTITIES})))
     WHERE entity = ? AND id = ? AND deleted_at IS NULL`,
  ).bind(RESERVED_ENTITY, headerIdFor(opId));
}

function insertBeforeRows(env: Env, opId: string, actor: string, beforeJson: string): D1PreparedStatement {
  return env.DB.prepare(
    `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields)
     SELECT ?, json_extract(j.value, '$.receiptId'), 1, ?, ?,
            (SELECT COALESCE(MAX(seq), 0) FROM records), (SELECT COALESCE(MAX(seq), 0) FROM records),
            NULL, json_extract(j.value, '$.payload')
     FROM json_each(?) AS j
     ORDER BY CAST(j.key AS INTEGER)`,
  ).bind(RESERVED_ENTITY, opId, actor, beforeJson);
}

function writeChangeStatements(
  env: Env,
  changes: readonly MergeChange117[],
  opId: string,
  actor: string,
  at: string,
): D1PreparedStatement[] {
  const refsJson = JSON.stringify(changes.map(({ entity, id }) => ({ entity, id })));
  const log = env.DB.prepare(
    `INSERT INTO change_log (entity, entity_id, kind, actor, at)
     SELECT json_extract(j.value, '$.entity'), json_extract(j.value, '$.id'), ?, ?, ?
     FROM json_each(?) AS j
     ORDER BY CAST(j.key AS INTEGER)`,
  ).bind(LOG_KIND, actor, at, refsJson);
  const statements: D1PreparedStatement[] = [log];
  const updates = changes.filter((change) => change.revision > 0);
  if (updates.length > 0) {
    const updatesJson = JSON.stringify(updates);
    statements.push(
      env.DB.prepare(
        `UPDATE records
         SET fields = (
               SELECT json_extract(j.value, '$.fields') FROM json_each(?) AS j
               WHERE json_extract(j.value, '$.entity') = records.entity
                 AND json_extract(j.value, '$.id') = records.id
             ),
             revision = revision + 1,
             last_op_id = ?,
             updated_by = ?,
             seq = (
               SELECT MAX(seq) FROM change_log
               WHERE entity = records.entity AND entity_id = records.id
                 AND kind = ? AND actor = ? AND at = ?
             )
         WHERE EXISTS (
           SELECT 1 FROM json_each(?) AS j
           WHERE json_extract(j.value, '$.entity') = records.entity
             AND json_extract(j.value, '$.id') = records.id
             AND json_extract(j.value, '$.revision') = records.revision
             AND records.deleted_at IS NULL
         )`,
      ).bind(updatesJson, opId, actor, LOG_KIND, actor, at, updatesJson),
      env.DB.prepare('INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE changes() <> ?').bind(updates.length),
    );
  }
  const inserts = changes.filter((change) => change.revision === 0);
  if (inserts.length > 0) {
    const insertsJson = JSON.stringify(inserts);
    statements.push(
      env.DB.prepare(
        `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields)
         SELECT json_extract(j.value, '$.entity'), json_extract(j.value, '$.id'), 1, ?, ?,
                (SELECT MAX(seq) FROM change_log
                 WHERE entity = json_extract(j.value, '$.entity')
                   AND entity_id = json_extract(j.value, '$.id')
                   AND kind = ? AND actor = ? AND at = ?),
                (SELECT MAX(seq) FROM change_log
                 WHERE entity = json_extract(j.value, '$.entity')
                   AND entity_id = json_extract(j.value, '$.id')
                   AND kind = ? AND actor = ? AND at = ?),
                NULL, json_extract(j.value, '$.fields')
         FROM json_each(?) AS j
         ORDER BY CAST(j.key AS INTEGER)`,
      ).bind(opId, actor, LOG_KIND, actor, at, LOG_KIND, actor, at, insertsJson),
      env.DB.prepare('INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE changes() <> ?').bind(inserts.length),
    );
  }
  return statements;
}

async function applyCurrentRows117(
  env: Env,
  changes: readonly MergeChange117[],
  refsJson: string,
): Promise<{ rows: (CurrentRow | null)[] } | { reason: string }> {
  interface JoinedRow {
    entity: MergeEntity117 | null;
    id: string | null;
    revision: number | null;
    last_op_id: string | null;
    updated_by: string | null;
    seq: number | null;
    deleted_at: string | null;
    fields: string | null;
  }
  const { results } = await env.DB.prepare(
    `SELECT r.entity, r.id, r.revision, r.last_op_id, r.updated_by, r.seq, r.deleted_at, r.fields
     FROM json_each(?) AS j
     LEFT JOIN records AS r
       ON r.entity = json_extract(j.value, '$.entity')
      AND r.id = json_extract(j.value, '$.id')
     ORDER BY CAST(j.key AS INTEGER)`,
  ).bind(refsJson).all<JoinedRow>();
  const byKey = new Map<string, CurrentRow>();
  for (const row of results) {
    if (row.entity === null || row.id === null || row.revision === null || row.seq === null || row.fields === null) continue;
    byKey.set(`${row.entity}\u0000${row.id}`, {
      entity: row.entity,
      id: row.id,
      revision: row.revision,
      last_op_id: row.last_op_id,
      updated_by: row.updated_by,
      seq: row.seq,
      deleted_at: row.deleted_at,
      fields: row.fields,
    });
  }
  const rows: (CurrentRow | null)[] = [];
  for (const change of changes) {
    const row = byKey.get(`${change.entity}\u0000${change.id}`);
    if (!row) {
      if (change.entity === 'setting' && change.revision === 0 && change.previousFields !== undefined) {
        rows.push(null);
        continue;
      }
      return { reason: 'unknown_record' };
    }
    if (row.deleted_at !== null) return { reason: 'gone' };
    if (row.revision !== change.revision) return { reason: 'stale_revision' };
    rows.push(row);
  }
  return { rows };
}

async function currentRows(
  env: Env,
  changes: readonly Pick<MergeChange117, 'entity' | 'id' | 'revision'>[],
  refsJson: string,
): Promise<{ rows: CurrentRow[] } | { reason: string }> {
  const { results } = await env.DB.prepare(
    `SELECT r.entity, r.id, r.revision, r.last_op_id, r.updated_by, r.seq, r.deleted_at, r.fields
     FROM json_each(?) AS j
     JOIN records AS r
       ON r.entity = json_extract(j.value, '$.entity')
      AND r.id = json_extract(j.value, '$.id')`,
  ).bind(refsJson).all<CurrentRow>();
  const byKey = new Map<string, CurrentRow>();
  for (const row of results) byKey.set(`${row.entity}\u0000${row.id}`, row);
  const rows: CurrentRow[] = [];
  for (const change of changes) {
    const row = byKey.get(`${change.entity}\u0000${change.id}`);
    if (!row) return { reason: 'unknown_record' };
    if (row.deleted_at !== null) return { reason: 'gone' };
    if (row.revision !== change.revision) return { reason: 'stale_revision' };
    rows.push(row);
  }
  return { rows };
}

async function diagnoseConflict(
  env: Env,
  device: DeviceContext,
  workshop: string,
  epoch: string,
  seq: { value: number; reason: string; exact: boolean; belowReason?: string },
  changes: readonly Pick<MergeChange117, 'entity' | 'id' | 'revision'>[],
  refsJson: string,
): Promise<MergeResult117> {
  const state = await stateConflictReason(env, device, workshop, epoch);
  if (state) return { status: 'conflict', reason: state };
  if (seq.exact) {
    const maxSeq = await trackedMaxSeq(env);
    if (maxSeq > seq.value) return { status: 'conflict', reason: seq.reason };
    if (maxSeq < seq.value) return { status: 'conflict', reason: seq.belowReason ?? seq.reason };
  }
  const current = await currentRows(env, changes, refsJson);
  if ('reason' in current) return { status: 'conflict', reason: current.reason };
  if (!seq.exact && (await trackedMaxSeq(env)) > seq.value) {
    return { status: 'conflict', reason: seq.reason };
  }
  return { status: 'conflict', reason: 'stale_revision' };
}

async function stateConflictReason(
  env: Env,
  device: DeviceContext,
  workshop: string,
  epoch: string,
): Promise<string | null> {
  if (!(await activeAdmin(env, device))) return 'admin_inactive';
  const { results } = await env.DB.prepare(
    "SELECT key, value FROM meta WHERE key IN ('workshop_id', 'epoch')",
  ).all<{ key: string; value: string }>();
  const values = new Map(results.map((row) => [row.key, row.value]));
  if (values.get('workshop_id') !== workshop) return 'workshop_mismatch';
  if (values.get('epoch') !== epoch) return 'epoch_changed';
  return null;
}

async function trackedMaxSeq(env: Env): Promise<number> {
  const row = await env.DB.prepare(
    `SELECT COALESCE(MAX(seq), 0) AS max_seq FROM records
     WHERE entity IN (${TRACKED_ENTITIES})`,
  ).first<{ max_seq: number }>();
  return row?.max_seq ?? 0;
}

function receiptChainProblem(header: StoredHeader, before: readonly StoredBefore[]): string | null {
  if (typeof header.postSeq !== 'number' || !Number.isSafeInteger(header.postSeq) || header.postSeq < 0) {
    return 'unverifiable_epoch';
  }
  for (const item of before) {
    if (item.opId !== header.opId || item.workshop !== header.workshop || item.epoch !== header.epoch) {
      return 'unverifiable_epoch';
    }
  }
  return null;
}

async function activeAdmin(env: Env, device: DeviceContext): Promise<boolean> {
  const row = await env.DB.prepare(
    `SELECT 1 AS ok
     FROM devices d
     JOIN accounts a ON a.uid = d.uid
     JOIN allowlist l ON l.uid = d.uid
     WHERE d.id = ? AND d.uid = ? AND d.revoked_at IS NULL
       AND a.status = 'activa' AND a.removed_at IS NULL AND a.role = 'admin'`,
  ).bind(device.id, device.uid).first<{ ok: number }>();
  return row !== null;
}

async function metaValue(env: Env, key: string): Promise<string | null> {
  const row = await env.DB.prepare('SELECT value FROM meta WHERE key = ?').bind(key).first<{ value: string }>();
  return row?.value ?? null;
}

async function readHeader(env: Env, opId: string): Promise<{ header: StoredHeader; revision: number } | null> {
  const row = await env.DB.prepare(
    `SELECT revision, fields FROM records WHERE entity = ? AND id = ? AND deleted_at IS NULL`,
  ).bind(RESERVED_ENTITY, headerIdFor(opId)).first<{ revision: number; fields: string }>();
  if (!row) return null;
  return { header: JSON.parse(row.fields) as StoredHeader, revision: row.revision };
}

async function readBeforeRows(env: Env, opId: string): Promise<StoredBefore[] | null> {
  const { results } = await env.DB.prepare(
    `SELECT fields FROM records
     WHERE entity = ? AND json_extract(fields, '$.kind') = 'before' AND json_extract(fields, '$.opId') = ?
     ORDER BY rowid`,
  ).bind(RESERVED_ENTITY, opId).all<{ fields: string }>();
  try {
    return results.map((row) => JSON.parse(row.fields) as StoredBefore).sort((a, b) => a.index - b.index);
  } catch {
    return null;
  }
}

async function receiptOf(env: Env, header: StoredHeader): Promise<MergeReceipt117> {
  return buildReceipt(header, (await readBeforeRows(env, header.opId)) ?? []);
}

function buildReceipt(header: StoredHeader, before: StoredBefore[]): MergeReceipt117 {
  return {
    opId: header.opId,
    workshop: header.workshop,
    epoch: header.epoch,
    baseSeq: header.baseSeq,
    postSeq: typeof header.postSeq === 'number' ? header.postSeq : null,
    identity: header.identity,
    deviceId: header.deviceId,
    actor: header.actor,
    at: header.at,
    changes: [...before]
      .sort((a, b) => a.index - b.index)
      .map(({ entity, id, revision, fields, lastOpId, updatedBy, seq }) => ({
        entity, id, revision, fields, lastOpId, updatedBy, seq,
      })),
    reversal: header.reversal,
  };
}

function headerIdFor(opId: string): string {
  return `merge117:header:${opId}`;
}

function beforeIdFor(opId: string, index: number): string {
  return `merge117:before:${opId}:${index}`;
}

async function planIdentity(plan: MergePlan117): Promise<string> {
  const normalized = {
    opId: plan.opId,
    workshop: plan.workshop,
    epoch: plan.epoch,
    baseSeq: plan.baseSeq,
    changes: plan.changes.map((change) => ({
      entity: change.entity,
      id: change.id,
      revision: change.revision,
      fields: sortedFields(change.fields),
    })),
  };
  const digest = await crypto.subtle.digest('SHA-256', UTF8.encode(JSON.stringify(normalized)));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function sortedFields(fields: Fields): Fields {
  const sorted: Fields = {};
  for (const [key, value] of Object.entries(fields).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    sorted[key] = value;
  }
  return sorted;
}

function matchesReplay117(header: StoredHeader, plan: MergePlan117, identity: string): boolean {
  if (header.identity !== identity) return false;
  if (plan.requestIdentity !== undefined) {
    return (header.requestIdentity ?? header.identity) === plan.requestIdentity;
  }
  return true;
}

async function storedApplyReplay117(
  env: Env,
  plan: MergePlan117,
  identity: string,
): Promise<MergeResult117 | null> {
  const existing = await readHeader(env, plan.opId);
  if (!existing) return null;
  if (!matchesReplay117(existing.header, plan, identity)) {
    return { status: 'conflict', reason: 'op_id_mismatch' };
  }
  return { status: 'duplicate', receipt: await receiptOf(env, existing.header) };
}

async function storedUndoReplay117(
  env: Env,
  opId: string,
  workshop: string,
  undoOpId: string,
): Promise<MergeResult117 | null> {
  const found = await readHeader(env, opId);
  if (!found) return null;
  if (found.header.workshop !== workshop) {
    return { status: 'conflict', reason: 'workshop_mismatch' };
  }
  if (!found.header.reversal) return null;
  return found.header.reversal.opId === undoOpId
    ? { status: 'duplicate', receipt: await receiptOf(env, found.header) }
    : { status: 'conflict', reason: 'already_reverted' };
}

function recordProblem117(entity: MergeEntity117, fields: Fields): string | null {
  if (entity === 'setting' && Object.hasOwn(fields, 'stockAliases117')) {
    const raw = fields['stockAliases117'];
    if (raw !== undefined && raw !== null) {
      if (typeof raw !== 'string') return 'bad_fields:stockAliases117:json';
      const aliases = readStockAliases117(raw);
      if (aliases === null || encodeStockAliases117(aliases) !== raw) return 'bad_fields:stockAliases117:json';
    }
    const rest: Fields = {};
    for (const [key, value] of Object.entries(fields)) {
      if (key !== 'stockAliases117') rest[key] = value;
    }
    if (jsonBytes(JSON.stringify(fields)) > RECORD_MAX_BYTES) return 'bad_fields:registro:tamaño';
    return validateRecord(entity, rest);
  }
  return validateRecord(entity, fields);
}

function jsonBytes(value: string): number {
  return UTF8.encode(value).length;
}
