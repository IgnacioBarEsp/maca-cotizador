import {
  clone,
  missingFailedOp,
  opRecordKey,
  recordKey,
  tombstoneKeys,
  type Conflict,
  type FailedOp,
  type LocalRecord,
  type PendingOp,
  type PushResultsCommit,
  type RecordStore,
  type WipeOptions,
} from './store';
import { clearedRecords, redactConflict, redactFailed } from './retention';
import type { EntityName, Operation } from './types';

interface MemoryState {
  records: Map<string, LocalRecord>;
  outbox: PendingOp[];
  failed: FailedOp[];
  conflicts: Conflict[];
  meta: Map<string, string>;
  nextLocalSeq: number;
}

/** Reference adapter used by the simulator and as the baseline for the contract suite. */
export class MemoryRecordStore implements RecordStore {
  private state: MemoryState = MemoryRecordStore.empty();
  private aside: string | null = null;

  private static empty(): MemoryState {
    return { records: new Map(), outbox: [], failed: [], conflicts: [], meta: new Map(), nextLocalSeq: 1 };
  }

  // Each write works on a copy and swaps it in only at the end, so a thrown error leaves no partial state.
  private transaction<T>(work: (draft: MemoryState) => T): T {
    const draft: MemoryState = {
      records: new Map([...this.state.records].map(([key, value]) => [key, clone(value)])),
      outbox: clone(this.state.outbox),
      failed: clone(this.state.failed),
      conflicts: clone(this.state.conflicts),
      meta: new Map(this.state.meta),
      nextLocalSeq: this.state.nextLocalSeq,
    };
    const result = work(draft);
    this.state = draft;
    return result;
  }

  async saveLocalMutation(record: LocalRecord, op: Operation, meta: Record<string, string | null> = {}, companions: LocalRecord[] = []): Promise<number> {
    return this.transaction((draft) => {
      const known = [...draft.outbox, ...draft.failed].some((entry) => entry.op.opId === op.opId);
      if (known) throw new Error(`Duplicate operation id ${op.opId}`);
      const records = [record, ...companions];
      for (const item of records) draft.records.set(recordKey(item.entity, item.id), clone(item));
      purgeTraces(draft, tombstoneKeys(records));
      const localSeq = draft.nextLocalSeq++;
      draft.outbox.push({ localSeq, op: clone(op) });
      applyMeta(draft, meta);
      return localSeq;
    });
  }

  async saveMaterialBatch117(entries: ReadonlyArray<{ record: LocalRecord; op: Operation }>, meta: Record<string, string | null>, check: () => void): Promise<void> {
    return this.transaction((draft) => {
      if (entries.length < 1 || entries.length > 250) throw new Error('material_batch_size');
      if (new Set(entries.map(({ op }) => op.opId)).size !== entries.length) throw new Error('duplicate_operation');
      const known = [...draft.outbox, ...draft.failed];
      for (const { record, op } of entries) {
        if (record.entity !== 'material' || record.deleted) throw new Error('material_record');
        if (known.some((entry) => entry.op.opId === op.opId)) throw new Error('duplicate_operation');
      }
      check();
      const records = entries.map(({ record }) => record);
      for (const { record, op } of entries) {
        draft.records.set(recordKey(record.entity, record.id), clone(record));
        const localSeq = draft.nextLocalSeq++;
        draft.outbox.push({ localSeq, op: clone(op) });
      }
      purgeTraces(draft, tombstoneKeys(records));
      applyMeta(draft, meta);
      check();
    });
  }

  async saveBatch117(entries: ReadonlyArray<{ record: LocalRecord; op: Operation }>, meta: Record<string, string | null>, check: () => void): Promise<void> {
    return this.transaction((draft) => {
      if (entries.length < 1 || entries.length > 250) throw new Error('batch_size');
      if (new Set(entries.map(({ op }) => op.opId)).size !== entries.length) throw new Error('duplicate_operation');
      const known = [...draft.outbox, ...draft.failed];
      for (const { op } of entries) {
        if (known.some((entry) => entry.op.opId === op.opId)) throw new Error('duplicate_operation');
      }
      check();
      const records = entries.map(({ record }) => record);
      for (const { record, op } of entries) {
        draft.records.set(recordKey(record.entity, record.id), clone(record));
        const localSeq = draft.nextLocalSeq++;
        draft.outbox.push({ localSeq, op: clone(op) });
      }
      purgeTraces(draft, tombstoneKeys(records));
      applyMeta(draft, meta);
      check();
    });
  }

  async getRecord(entity: EntityName, id: string): Promise<LocalRecord | null> {
    const record = this.state.records.get(recordKey(entity, id));
    return record ? clone(record) : null;
  }

  async listRecords(): Promise<LocalRecord[]> {
    return [...this.state.records.values()].map(clone);
  }

  async listPending(limit?: number): Promise<PendingOp[]> {
    const ordered = [...this.state.outbox].sort((a, b) => a.localSeq - b.localSeq);
    return clone(limit === undefined ? ordered : ordered.slice(0, limit));
  }

  async listFailed(): Promise<FailedOp[]> {
    return clone(this.state.failed);
  }

  async listConflicts(): Promise<Conflict[]> {
    return clone(this.state.conflicts);
  }

  async getMeta(key: string): Promise<string | null> {
    return this.state.meta.get(key) ?? null;
  }

  async setMeta(entries: Record<string, string | null>): Promise<void> {
    this.transaction((draft) => applyMeta(draft, entries));
  }

  async applyPushResults(commit: PushResultsCommit): Promise<void> {
    this.transaction((draft) => {
      const inOutbox = new Set(draft.outbox.map((entry) => entry.op.opId));
      const leaving = new Set([...commit.removeOpIds, ...commit.failed.map((entry) => entry.op.opId)]);
      draft.outbox = draft.outbox.filter((entry) => !leaving.has(entry.op.opId));
      for (const record of commit.records) draft.records.set(recordKey(record.entity, record.id), clone(record));
      // Purge before adding: the commit's own conflicts and failed ops stay visible, for example the
      // conflict of a create the server never stored, which arrives together with its local tombstone.
      purgeTraces(draft, tombstoneKeys(commit.records));
      redactTraces(draft, clearedRecords([...commit.records, ...(commit.withheld ?? [])]));
      draft.conflicts = upsertConflicts(draft.conflicts, commit.conflicts);
      draft.failed.push(...clone(commit.failed));
      applyMeta(draft, commit.meta ?? {});
      // Checked after the writes on purpose: the draft is discarded, so nothing above persists.
      const missing = missingFailedOp(commit, inOutbox);
      if (missing) throw new Error(`La operación fallida ${missing} no está en el outbox.`);
    });
  }

  async applyPullPage(records: LocalRecord[], meta: Record<string, string | null>, conflicts: Conflict[] = [], withheld: LocalRecord[] = []): Promise<void> {
    this.transaction((draft) => {
      for (const record of records) draft.records.set(recordKey(record.entity, record.id), clone(record));
      purgeTraces(draft, tombstoneKeys(records));
      redactTraces(draft, clearedRecords([...records, ...withheld]));
      draft.conflicts = upsertConflicts(draft.conflicts, conflicts);
      applyMeta(draft, meta);
    });
  }

  async replaceRecords(records: LocalRecord[], meta: Record<string, string | null>, removeOpIds: string[] = []): Promise<void> {
    this.transaction((draft) => {
      draft.records = new Map(records.map((record) => [recordKey(record.entity, record.id), clone(record)]));
      const dropped = new Set(removeOpIds);
      draft.outbox = draft.outbox.filter((entry) => !dropped.has(entry.op.opId));
      draft.failed = draft.failed.filter((entry) => !dropped.has(entry.op.opId));
      draft.conflicts = draft.conflicts.filter((conflict) => !dropped.has(conflict.opId));
      purgeTraces(draft, tombstoneKeys(records));
      applyMeta(draft, meta);
    });
  }

  async clearConflict(opId: string): Promise<void> {
    this.transaction((draft) => {
      draft.conflicts = draft.conflicts.filter((conflict) => conflict.opId !== opId);
    });
  }

  async discardFailed(opId: string, record?: LocalRecord | null): Promise<void> {
    this.transaction((draft) => {
      draft.failed = draft.failed.filter((entry) => entry.op.opId !== opId);
      if (record) {
        draft.records.set(recordKey(record.entity, record.id), clone(record));
        purgeTraces(draft, tombstoneKeys([record]));
      }
    });
  }

  async wipe(options: WipeOptions = {}): Promise<void> {
    const aside = this.aside;
    this.state = MemoryRecordStore.empty();
    for (const [key, value] of Object.entries(options.meta ?? {})) this.state.meta.set(key, value);
    this.aside = options.keepAside ? aside : null;
  }

  async getAside(): Promise<string | null> {
    return this.aside;
  }

  async setAside(value: string | null): Promise<void> {
    this.aside = value;
  }
}

function upsertConflicts(current: Conflict[], incoming: Conflict[]): Conflict[] {
  return [...new Map([...current, ...clone(incoming)].map((entry) => [entry.opId, entry])).values()];
}

function purgeTraces(draft: MemoryState, keys: Set<string>): void {
  if (keys.size === 0) return;
  draft.conflicts = draft.conflicts.filter((conflict) => !keys.has(opRecordKey(conflict.op)));
  draft.failed = draft.failed.filter((entry) => !keys.has(opRecordKey(entry.op)));
}

function redactTraces(draft: MemoryState, cleared: Map<string, LocalRecord>): void {
  if (cleared.size === 0) return;
  draft.conflicts = draft.conflicts.map((conflict) => redactConflict(conflict, cleared) ?? conflict);
  draft.failed = draft.failed.map((entry) => redactFailed(entry, cleared) ?? entry);
}

function applyMeta(draft: MemoryState, entries: Record<string, string | null>): void {
  for (const [key, value] of Object.entries(entries)) {
    if (value === null) draft.meta.delete(key);
    else draft.meta.set(key, value);
  }
}
