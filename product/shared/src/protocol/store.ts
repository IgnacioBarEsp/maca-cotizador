import { retentionTombstoneSummary118 } from '../domain/retention118';
import type { EntityName, Fields, Operation, RemoteRecord } from './types';

export interface LocalRecord {
  entity: EntityName;
  id: string;
  /** Last revision confirmed by the server; 0 while the record exists only on this device. */
  revision: number;
  lastOpId: string | null;
  updatedBy: string | null;
  /** Server sequence of the last confirmed change; 0 while local only. */
  seq: number;
  deleted: boolean;
  fields: Fields;
}

export interface PendingOp {
  /** Local, monotonic outbox order. Never derived from the device clock. */
  localSeq: number;
  op: Operation;
}

export interface FailedOp {
  localSeq: number;
  op: Operation;
  reason: string;
  record: RemoteRecord | null;
}

export interface Conflict {
  opId: string;
  op: Operation;
  current: RemoteRecord | null;
}

export interface PushResultsCommit {
  /** Acknowledged ops (applied, duplicate, conflict or gone) leave the outbox. */
  removeOpIds: string[];
  records: LocalRecord[];
  conflicts: Conflict[];
  /** Ops the server rejected as invalid move from the outbox to the visible failed list. */
  failed: FailedOp[];
  /** See applyPullPage. */
  withheld?: LocalRecord[];
  /** Applied in the same transaction; null deletes the entry. */
  meta?: Record<string, string | null>;
}

/**
 * Durable local storage contract shared by the in-memory, IndexedDB and SQLCipher adapters.
 * Every method is atomic: either all of its writes persist or none do.
 * Whenever a method writes a deleted record (tombstone), the same transaction also removes the
 * conflicts and failed ops of that record that existed before the call, so no personal data outlives
 * a deletion (D-019). The conflicts and failed ops a push commit adds itself stay visible.
 * Whenever applyPushResults or applyPullPage writes an anonymized record, the same transaction takes the
 * personal fields out of the conflicts and failed ops of that record that existed before the call; they stay
 * visible, without the data (retention.ts, #222). The winner named by a conflict also loses it when it is deleted.
 */
export interface RecordStore {
  /** Upserts all companion records, appends the op and applies meta in one transaction. */
  saveLocalMutation(record: LocalRecord, op: Operation, meta?: Record<string, string | null>, companions?: LocalRecord[]): Promise<number>;
  saveMaterialBatch117?(entries: ReadonlyArray<{ record: LocalRecord; op: Operation }>, meta: Record<string, string | null>, check: () => void): Promise<void>;
  /** Saves several records and their operations in one transaction (payment reversal or replacement plus its order check). */
  saveBatch117?(entries: ReadonlyArray<{ record: LocalRecord; op: Operation }>, meta: Record<string, string | null>, check: () => void): Promise<void>;
  getRecord(entity: EntityName, id: string): Promise<LocalRecord | null>;
  listRecords(): Promise<LocalRecord[]>;
  listPending(limit?: number): Promise<PendingOp[]>;
  listFailed(): Promise<FailedOp[]>;
  listConflicts(): Promise<Conflict[]>;
  getMeta(key: string): Promise<string | null>;
  setMeta(entries: Record<string, string | null>): Promise<void>;
  /** Rejects the whole commit, writing nothing, when a failed op is not in the outbox. */
  applyPushResults(commit: PushResultsCommit): Promise<void>;
  /**
   * Stores a pull page, its cursor and any proposals attached to records restored on that page. `withheld` are
   * anonymized records that cannot replace the local one yet because it has unsent ops: only their traces are cleaned.
   */
  applyPullPage(records: LocalRecord[], meta: Record<string, string | null>, conflicts?: Conflict[], withheld?: LocalRecord[]): Promise<void>;
  /**
   * Replaces every record with the given ones and drops the given op ids from the outbox, the failed
   * list and the conflicts; used after a dataset epoch change.
   */
  replaceRecords(records: LocalRecord[], meta: Record<string, string | null>, removeOpIds?: string[]): Promise<void>;
  clearConflict(opId: string): Promise<void>;
  /** Removes a failed op from the visible list and, when given, stores the record that replaces the local view. */
  discardFailed(opId: string, record?: LocalRecord | null): Promise<void>;
  /**
   * Removes records, outbox, failed ops, conflicts and meta. With no options it also removes the aside
   * slot (device revoked: everything goes). `keepAside` keeps it and `meta` is written in the same
   * transaction, so a cut leaves either the old data or the new device, never a store without both (#262).
   */
  wipe(options?: WipeOptions): Promise<void>;
  /**
   * The aside slot: work of other accounts kept on this phone and the mark of an account switch under
   * way (#262, P-13). It lives apart from meta so that an older app, whose wipe clears every meta key,
   * does not reach it.
   */
  getAside(): Promise<string | null>;
  setAside(value: string | null): Promise<void>;
  /**
   * Restores the internal encrypted guest snapshot created atomically on the first account link
   * with `keepAside`, and reports whether one was restored. Optional adapter extension: check for
   * runtime capability before calling.
   */
  restoreGuest?(): Promise<boolean>;
}

export interface WipeOptions {
  /** Keeps the internal guest snapshot during this wipe. A full wipe without it removes the snapshot. */
  parkGuest?: boolean;
  keepAside?: boolean;
  meta?: Record<string, string>;
}

export function recordKey(entity: EntityName, id: string): string {
  return `${entity}:${id}`;
}

/** Keys of the tombstones among the given records: their conflicts and failed ops must be purged. */
export function tombstoneKeys(records: LocalRecord[]): Set<string> {
  return new Set(records.filter((record) => record.deleted).map((record) => recordKey(record.entity, record.id)));
}

export function opRecordKey(op: Operation): string {
  return recordKey(op.entity, op.entityId);
}

export function missingFailedOp(commit: PushResultsCommit, outboxOpIds: Set<string>): string | null {
  return commit.failed.find((entry) => !outboxOpIds.has(entry.op.opId))?.op.opId ?? null;
}

export function fromRemote(record: RemoteRecord): LocalRecord {
  return {
    entity: record.entity,
    id: record.id,
    revision: record.revision,
    lastOpId: record.lastOpId,
    updatedBy: record.updatedBy,
    seq: record.seq,
    deleted: record.deleted,
    // A tombstone keeps only the minimal non-personal bookkeeping projection; v1.17 readers ignore these fields.
    fields: record.deleted ? retentionTombstoneSummary118(record.entity, record.fields) : { ...record.fields },
  };
}

export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
