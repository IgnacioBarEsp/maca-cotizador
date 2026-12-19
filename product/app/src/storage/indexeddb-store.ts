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
} from '../../../shared/src/protocol/store';
import { clearedRecords, redactConflict, redactFailed } from '../../../shared/src/protocol/retention';
import type { EntityName, Fields, Operation, RemoteRecord } from '../../../shared/src/protocol/types';

// Version 2 adds the aside store (#262, P-13). An older app asks for version 1 and the browser refuses to open
// the newer database, so it never reaches a sign-in that would wipe the work kept aside.
const VERSION = 2;
type StoreName = 'records' | 'outbox' | 'failed' | 'conflicts' | 'meta' | 'aside';
const DATA: StoreName[] = ['records', 'outbox', 'failed', 'conflicts', 'meta'];
const ALL: StoreName[] = [...DATA, 'aside'];
const ASIDE_KEY = 'aside';

/**
 * Turns the personal part of each stored value (`fields` objects and meta values) into what is
 * written to IndexedDB, and back. Ids, revisions and sequence numbers stay readable for indexing.
 * The plain codec stores values as they are; `AesGcmCodec` (web-crypto.ts) encrypts them.
 */
export interface ValueCodec {
  seal(value: unknown): Promise<unknown>;
  open(stored: unknown): Promise<unknown>;
}

export const plainCodec: ValueCodec = {
  seal: async (value) => value,
  open: async (stored) => stored,
};

interface StoredRecord extends LocalRecord {
  key: string;
}

interface StoredOp {
  localSeq?: number;
  opId: string;
  op: Operation;
}

interface StoredFailed extends FailedOp {
  opId: string;
}

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function completion(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error('Transacción abortada.'));
  });
}

/**
 * Web adapter of the RecordStore contract. Every method runs in one IndexedDB transaction, so either
 * all of its writes persist or none do. Values are sealed before a transaction opens and opened after
 * it completes: awaiting WebCrypto inside a transaction would let IndexedDB commit it early.
 */
export class IndexedDbRecordStore implements RecordStore {
  private constructor(
    private readonly db: IDBDatabase,
    private readonly codec: ValueCodec,
  ) {}

  static async open(name: string, factory: IDBFactory = indexedDB, codec: ValueCodec = plainCodec): Promise<IndexedDbRecordStore> {
    const openRequest = factory.open(name, VERSION);
    openRequest.onupgradeneeded = (event) => {
      const db = openRequest.result;
      if (event.oldVersion < 1) {
        db.createObjectStore('records', { keyPath: 'key' });
        const outbox = db.createObjectStore('outbox', { keyPath: 'localSeq', autoIncrement: true });
        outbox.createIndex('opId', 'opId', { unique: true });
        db.createObjectStore('failed', { keyPath: 'opId' });
        db.createObjectStore('conflicts', { keyPath: 'opId' });
        db.createObjectStore('meta', { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains('aside')) db.createObjectStore('aside', { keyPath: 'key' });
    };
    const db = await request(openRequest);
    // A deletion or an upgrade from this or another tab must not wait forever behind this connection (review M3).
    db.onversionchange = () => db.close();
    return new IndexedDbRecordStore(db, codec);
  }

  close(): void {
    this.db.close();
  }

  private async run<T>(stores: StoreName[], mode: IDBTransactionMode, work: (tx: IDBTransaction) => Promise<T>): Promise<T> {
    const tx = this.db.transaction(stores, mode);
    const done = completion(tx);
    try {
      const result = await work(tx);
      await done;
      return result;
    } catch (error) {
      try {
        tx.abort();
      } catch {
        // Already finished or aborted.
      }
      await done.catch(() => undefined);
      throw error;
    }
  }

  // ---------- sealing (before a transaction) and opening (after it) ----------

  private async sealFields(fields: Fields): Promise<Fields> {
    return (await this.codec.seal(fields)) as Fields;
  }

  private async openFields(fields: Fields): Promise<Fields> {
    return (await this.codec.open(fields)) as Fields;
  }

  private async sealRecord(record: LocalRecord): Promise<StoredRecord> {
    const copy = clone(record);
    return { ...copy, key: recordKey(record.entity, record.id), fields: await this.sealFields(copy.fields) };
  }

  private async openRecord(stored: StoredRecord): Promise<LocalRecord> {
    const { key: _key, ...record } = stored;
    return { ...record, fields: await this.openFields(record.fields) };
  }

  private async sealOp(op: Operation): Promise<Operation> {
    const copy = clone(op);
    if (copy.counterQuote) copy.counterQuote.fields = await this.sealFields(copy.counterQuote.fields);
    if (copy.initialPayment) copy.initialPayment.fields = await this.sealFields(copy.initialPayment.fields);
    return { ...copy, fields: await this.sealFields(copy.fields) };
  }

  private async openOp(op: Operation): Promise<Operation> {
    const counterQuote = op.counterQuote && { ...op.counterQuote, fields: await this.openFields(op.counterQuote.fields) };
    const initialPayment = op.initialPayment && { ...op.initialPayment, fields: await this.openFields(op.initialPayment.fields) };
    return { ...op, fields: await this.openFields(op.fields), ...(counterQuote && { counterQuote }), ...(initialPayment && { initialPayment }) };
  }

  private async sealRemote(record: RemoteRecord): Promise<RemoteRecord> {
    const copy = clone(record);
    return { ...copy, fields: await this.sealFields(copy.fields) };
  }

  private async openRemote(record: RemoteRecord): Promise<RemoteRecord> {
    return { ...record, fields: await this.openFields(record.fields) };
  }

  private async sealConflict({ opId, op, current }: Conflict): Promise<Conflict> {
    return { opId, op: await this.sealOp(op), current: current ? await this.sealRemote(current) : null };
  }

  private async sealFailed({ localSeq, reason, op, record }: FailedOp): Promise<StoredFailed> {
    return { localSeq, reason, opId: op.opId, op: await this.sealOp(op), record: record ? await this.sealRemote(record) : null };
  }

  /** The conflicts and failed ops of anonymized records without their personal fields, sealed before the transaction opens. */
  private async redactedTraces(cleared: Map<string, LocalRecord>): Promise<{ conflicts: Conflict[]; failed: StoredFailed[] }> {
    if (cleared.size === 0) return { conflicts: [], failed: [] };
    const conflicts = (await this.listConflicts()).flatMap((conflict) => redactConflict(conflict, cleared) ?? []);
    const failed = (await this.listFailed()).flatMap((entry) => redactFailed(entry, cleared) ?? []);
    return {
      conflicts: await Promise.all(conflicts.map((conflict) => this.sealConflict(conflict))),
      failed: await Promise.all(failed.map((entry) => this.sealFailed(entry))),
    };
  }

  private async sealMeta(entries: Record<string, string | null>): Promise<Array<[string, unknown]>> {
    return Promise.all(Object.entries(entries).map(async ([key, value]) => [key, value === null ? null : await this.codec.seal(value)] as [string, unknown]));
  }

  // ---------- RecordStore ----------

  async saveLocalMutation(record: LocalRecord, op: Operation, meta: Record<string, string | null> = {}, companions: LocalRecord[] = []): Promise<number> {
    const records = [record, ...companions];
    const stored = await Promise.all(records.map((item) => this.sealRecord(item)));
    const sealedOp = await this.sealOp(op);
    const sealedMeta = await this.sealMeta(meta);
    return this.run(['records', 'outbox', 'failed', 'conflicts', 'meta'], 'readwrite', async (tx) => {
      const pending = await request(tx.objectStore('outbox').index('opId').getKey(op.opId));
      const failed = await request(tx.objectStore('failed').getKey(op.opId));
      if (pending !== undefined || failed !== undefined) throw new Error('duplicate_operation');
      for (const item of stored) tx.objectStore('records').put(item);
      await purgeTraces(tx, tombstoneKeys(records));
      writeMeta(tx, sealedMeta);
      return Number(await request(tx.objectStore('outbox').add({ opId: op.opId, op: sealedOp } satisfies StoredOp)));
    });
  }

  async saveMaterialBatch117(entries: ReadonlyArray<{ record: LocalRecord; op: Operation }>, meta: Record<string, string | null>, check: () => void): Promise<void> {
    if (entries.length < 1 || entries.length > 250) throw new Error('material_batch_size');
    if (new Set(entries.map(({ op }) => op.opId)).size !== entries.length) throw new Error('duplicate_operation');
    for (const { record } of entries) {
      if (record.entity !== 'material' || record.deleted) throw new Error('material_record');
    }
    const records = entries.map(({ record }) => record);
    const stored = await Promise.all(entries.map(async ({ record, op }) => ({
      record: await this.sealRecord(record),
      op: await this.sealOp(op),
      opId: op.opId,
    })));
    const sealedMeta = await this.sealMeta(meta);
    await this.run(['records', 'outbox', 'failed', 'conflicts', 'meta'], 'readwrite', async (tx) => {
      for (const { opId } of stored) {
        const pending = await request(tx.objectStore('outbox').index('opId').getKey(opId));
        const failed = await request(tx.objectStore('failed').getKey(opId));
        if (pending !== undefined || failed !== undefined) throw new Error('duplicate_operation');
      }
      check();
      for (const item of stored) tx.objectStore('records').put(item.record);
      await purgeTraces(tx, tombstoneKeys(records));
      writeMeta(tx, sealedMeta);
      for (const item of stored) await request(tx.objectStore('outbox').add({ opId: item.opId, op: item.op } satisfies StoredOp));
      check();
    });
  }

  async saveBatch117(entries: ReadonlyArray<{ record: LocalRecord; op: Operation }>, meta: Record<string, string | null>, check: () => void): Promise<void> {
    if (entries.length < 1 || entries.length > 250) throw new Error('batch_size');
    if (new Set(entries.map(({ op }) => op.opId)).size !== entries.length) throw new Error('duplicate_operation');
    const records = entries.map(({ record }) => record);
    const stored = await Promise.all(entries.map(async ({ record, op }) => ({
      record: await this.sealRecord(record),
      op: await this.sealOp(op),
      opId: op.opId,
    })));
    const sealedMeta = await this.sealMeta(meta);
    await this.run(['records', 'outbox', 'failed', 'conflicts', 'meta'], 'readwrite', async (tx) => {
      for (const { opId } of stored) {
        const pending = await request(tx.objectStore('outbox').index('opId').getKey(opId));
        const failed = await request(tx.objectStore('failed').getKey(opId));
        if (pending !== undefined || failed !== undefined) throw new Error('duplicate_operation');
      }
      check();
      for (const item of stored) tx.objectStore('records').put(item.record);
      await purgeTraces(tx, tombstoneKeys(records));
      writeMeta(tx, sealedMeta);
      for (const item of stored) await request(tx.objectStore('outbox').add({ opId: item.opId, op: item.op } satisfies StoredOp));
      check();
    });
  }

  async getRecord(entity: EntityName, id: string): Promise<LocalRecord | null> {
    const stored = await this.run(['records'], 'readonly', async (tx) => (await request(tx.objectStore('records').get(recordKey(entity, id)))) as StoredRecord | undefined);
    return stored ? this.openRecord(stored) : null;
  }

  async listRecords(): Promise<LocalRecord[]> {
    const stored = await this.run(['records'], 'readonly', async (tx) => (await request(tx.objectStore('records').getAll())) as StoredRecord[]);
    return Promise.all(stored.map((entry) => this.openRecord(entry)));
  }

  async listPending(limit?: number): Promise<PendingOp[]> {
    const stored = await this.run(['outbox'], 'readonly', async (tx) => (await request(tx.objectStore('outbox').getAll(null, limit))) as Required<StoredOp>[]);
    return Promise.all(stored.map(async (entry) => ({ localSeq: entry.localSeq, op: await this.openOp(entry.op) })));
  }

  async listFailed(): Promise<FailedOp[]> {
    const stored = await this.run(['failed'], 'readonly', async (tx) => (await request(tx.objectStore('failed').getAll())) as StoredFailed[]);
    const sorted = stored.sort((a, b) => a.localSeq - b.localSeq);
    return Promise.all(
      sorted.map(async ({ opId: _opId, ...entry }) => ({
        ...entry,
        op: await this.openOp(entry.op),
        record: entry.record ? await this.openRemote(entry.record) : null,
      })),
    );
  }

  async listConflicts(): Promise<Conflict[]> {
    const stored = await this.run(['conflicts'], 'readonly', async (tx) => (await request(tx.objectStore('conflicts').getAll())) as Conflict[]);
    return Promise.all(stored.map(async (conflict) => ({ ...conflict, op: await this.openOp(conflict.op), current: conflict.current ? await this.openRemote(conflict.current) : null })));
  }

  async getMeta(key: string): Promise<string | null> {
    const entry = await this.run(['meta'], 'readonly', async (tx) => (await request(tx.objectStore('meta').get(key))) as { value: unknown } | undefined);
    return entry ? ((await this.codec.open(entry.value)) as string) : null;
  }

  async setMeta(entries: Record<string, string | null>): Promise<void> {
    const sealed = await this.sealMeta(entries);
    await this.run(['meta'], 'readwrite', async (tx) => writeMeta(tx, sealed));
  }

  async applyPushResults(commit: PushResultsCommit): Promise<void> {
    const records = await Promise.all(commit.records.map((record) => this.sealRecord(record)));
    const conflicts = await Promise.all(commit.conflicts.map((conflict) => this.sealConflict(conflict)));
    const failed = await Promise.all(commit.failed.map((entry) => this.sealFailed(entry)));
    const meta = await this.sealMeta(commit.meta ?? {});
    const redacted = await this.redactedTraces(clearedRecords([...commit.records, ...(commit.withheld ?? [])]));
    await this.run(['outbox', 'records', 'conflicts', 'failed', 'meta'], 'readwrite', async (tx) => {
      const outbox = tx.objectStore('outbox');
      const inOutbox = new Set<string>();
      for (const opId of [...commit.removeOpIds, ...commit.failed.map((entry) => entry.op.opId)]) {
        const localSeq = await request(outbox.index('opId').getKey(opId));
        if (localSeq === undefined) continue;
        inOutbox.add(opId);
        outbox.delete(localSeq);
      }
      for (const record of records) tx.objectStore('records').put(record);
      // Purge before adding: the commit's own conflicts and failed ops stay visible.
      await purgeTraces(tx, tombstoneKeys(commit.records));
      await replaceTraces(tx, redacted);
      for (const conflict of conflicts) tx.objectStore('conflicts').put(conflict);
      for (const entry of failed) tx.objectStore('failed').put(entry);
      writeMeta(tx, meta);
      // Checked after the writes on purpose: the abort undoes them.
      const missing = missingFailedOp(commit, inOutbox);
      if (missing) throw new Error('missing_pending_write');
    });
  }

  async applyPullPage(records: LocalRecord[], meta: Record<string, string | null>, conflicts: Conflict[] = [], withheld: LocalRecord[] = []): Promise<void> {
    const stored = await Promise.all(records.map((record) => this.sealRecord(record)));
    const sealedMeta = await this.sealMeta(meta);
    const restored = await Promise.all(conflicts.map((conflict) => this.sealConflict(conflict)));
    const redacted = await this.redactedTraces(clearedRecords([...records, ...withheld]));
    await this.run(['records', 'meta', 'conflicts', 'failed'], 'readwrite', async (tx) => {
      for (const record of stored) tx.objectStore('records').put(record);
      await purgeTraces(tx, tombstoneKeys(records));
      await replaceTraces(tx, redacted);
      for (const conflict of restored) tx.objectStore('conflicts').put(conflict);
      writeMeta(tx, sealedMeta);
    });
  }

  async replaceRecords(records: LocalRecord[], meta: Record<string, string | null>, removeOpIds: string[] = []): Promise<void> {
    const stored = await Promise.all(records.map((record) => this.sealRecord(record)));
    const sealedMeta = await this.sealMeta(meta);
    await this.run(['records', 'meta', 'outbox', 'conflicts', 'failed'], 'readwrite', async (tx) => {
      await request(tx.objectStore('records').clear());
      for (const record of stored) tx.objectStore('records').put(record);
      const outbox = tx.objectStore('outbox');
      for (const opId of removeOpIds) {
        const localSeq = await request(outbox.index('opId').getKey(opId));
        if (localSeq !== undefined) outbox.delete(localSeq);
        tx.objectStore('failed').delete(opId);
        tx.objectStore('conflicts').delete(opId);
      }
      await purgeTraces(tx, tombstoneKeys(records));
      writeMeta(tx, sealedMeta);
    });
  }

  async clearConflict(opId: string): Promise<void> {
    await this.run(['conflicts'], 'readwrite', async (tx) => {
      tx.objectStore('conflicts').delete(opId);
    });
  }

  async discardFailed(opId: string, record?: LocalRecord | null): Promise<void> {
    const stored = record ? await this.sealRecord(record) : null;
    await this.run(['failed', 'records', 'conflicts'], 'readwrite', async (tx) => {
      tx.objectStore('failed').delete(opId);
      if (stored && record) {
        tx.objectStore('records').put(stored);
        await purgeTraces(tx, tombstoneKeys([record]));
      }
    });
  }

  async wipe(options: WipeOptions = {}): Promise<void> {
    const parkGuest = options.parkGuest === true;
    const meta = options.meta;
    if (parkGuest && (!options.keepAside || !meta?.deviceId || !meta?.deviceCode)) throw new Error('Guest parking unavailable');
    const guestKey = 'guest117';
    const keyOf = (row: unknown): string | null => {
      if (typeof row !== 'object' || row === null) return null;
      const key = (row as { key?: unknown }).key;
      return typeof key === 'string' ? key : null;
    };
    const sealed = await this.sealMeta(options.meta ?? {});
    await this.run(ALL, 'readwrite', async (tx) => {
      if (parkGuest) {
        const asideRows = await request<unknown[]>(tx.objectStore('aside').getAll());
        if (asideRows.some((row) => keyOf(row) === guestKey)) throw new Error('Guest parking conflict');
        const metaRows = await request<unknown[]>(tx.objectStore('meta').getAll());
        const identity = ['deviceId', 'deviceCode', 'uid', 'accountEmail', 'credential'];
        if (metaRows.some((row) => { const key = keyOf(row); return key !== null && identity.includes(key); })) throw new Error('Guest parking conflict');
        const skip = ['installId', 'switchDone', 'syncState'];
        const guestMeta = metaRows.filter((row) => { const key = keyOf(row); return key === null || !skip.includes(key); });
        const guestRows = {
          records: await request<unknown[]>(tx.objectStore('records').getAll()),
          outbox: await request<unknown[]>(tx.objectStore('outbox').getAll()),
          failed: await request<unknown[]>(tx.objectStore('failed').getAll()),
          conflicts: await request<unknown[]>(tx.objectStore('conflicts').getAll()),
          meta: guestMeta,
        };
        await request(tx.objectStore('aside').put({ key: guestKey, value: guestRows }));
      }
      for (const name of options.keepAside ? DATA : ALL) tx.objectStore(name).clear();
      writeMeta(tx, sealed);
    });
  }

  async restoreGuest(): Promise<boolean> {
    const guestKey = 'guest117';
    const isRow = (row: unknown): row is { key: string } => typeof row === 'object' && row !== null && !Array.isArray(row) && typeof (row as { key?: unknown }).key === 'string';
    return this.run(ALL, 'readwrite', async (tx) => {
      const asideStore = tx.objectStore('aside');
      const asideRows = await request<unknown[]>(asideStore.getAll());
      const guestRow = asideRows.find((row) => isRow(row) && row.key === guestKey);
      if (guestRow === undefined) return false;
      if (!isRow(guestRow) || !('value' in guestRow)) throw new Error('Invalid guest snapshot');
      const snap = guestRow.value;
      if (typeof snap !== 'object' || snap === null || Array.isArray(snap)) throw new Error('Invalid guest snapshot');
      const raw = snap as Record<string, unknown>;
      const isOutbox = (row: unknown): row is { localSeq: number; opId: string } =>
        typeof row === 'object' && row !== null && !Array.isArray(row) &&
        typeof (row as { localSeq?: unknown }).localSeq === 'number' &&
        Number.isInteger((row as { localSeq?: unknown }).localSeq) &&
        ((row as { localSeq?: unknown }).localSeq as number) > 0 &&
        typeof (row as { opId?: unknown }).opId === 'string';
      const isOp = (row: unknown): row is { opId: string } =>
        typeof row === 'object' && row !== null && !Array.isArray(row) &&
        typeof (row as { opId?: unknown }).opId === 'string';
      if (!Array.isArray(raw.records) || !raw.records.every(isRow)) throw new Error('Invalid guest snapshot');
      if (!Array.isArray(raw.meta) || !raw.meta.every(isRow)) throw new Error('Invalid guest snapshot');
      if (!Array.isArray(raw.outbox) || !raw.outbox.every(isOutbox)) throw new Error('Invalid guest snapshot');
      if (!Array.isArray(raw.failed) || !raw.failed.every(isOp)) throw new Error('Invalid guest snapshot');
      if (!Array.isArray(raw.conflicts) || !raw.conflicts.every(isOp)) throw new Error('Invalid guest snapshot');
      const rows = {
        records: raw.records as { key: string }[],
        outbox: raw.outbox as { localSeq: number; opId: string }[],
        failed: raw.failed as { opId: string }[],
        conflicts: raw.conflicts as { opId: string }[],
        meta: raw.meta as { key: string }[],
      };
      const identity = ['deviceId', 'deviceCode', 'uid', 'accountEmail', 'credential'];
      const control = ['installId', 'switchDone', 'syncState'];
      if (rows.meta.some((row) => identity.includes(row.key))) throw new Error('Guest restore conflict');
      if (rows.meta.some((row) => control.includes(row.key))) throw new Error('Invalid guest snapshot');
      for (const name of ['records', 'outbox', 'failed', 'conflicts'] as const) {
        const live = await request<unknown[]>(tx.objectStore(name).getAll());
        if (live.length > 0) throw new Error('Guest restore conflict');
      }
      const liveMeta = await request<unknown[]>(tx.objectStore('meta').getAll());
      if (!liveMeta.every(isRow)) throw new Error('Guest restore conflict');
      const liveMetaRows = liveMeta as { key: string }[];
      if (liveMetaRows.some((row) => !control.includes(row.key))) throw new Error('Guest restore conflict');
      for (const row of rows.meta) await request(tx.objectStore('meta').add(row));
      for (const row of rows.records) await request(tx.objectStore('records').add(row));
      for (const row of rows.outbox) await request(tx.objectStore('outbox').add(row));
      for (const row of rows.failed) await request(tx.objectStore('failed').add(row));
      for (const row of rows.conflicts) await request(tx.objectStore('conflicts').add(row));
      await request(asideStore.delete(guestKey));
      return true;
    });
  }

  async getAside(): Promise<string | null> {
    const entry = await this.run(['aside'], 'readonly', async (tx) => (await request(tx.objectStore('aside').get(ASIDE_KEY))) as { value: unknown } | undefined);
    return entry ? ((await this.codec.open(entry.value)) as string) : null;
  }

  async setAside(value: string | null): Promise<void> {
    const sealed = value === null ? null : await this.codec.seal(value);
    await this.run(['aside'], 'readwrite', async (tx) => {
      if (sealed === null) tx.objectStore('aside').delete(ASIDE_KEY);
      else tx.objectStore('aside').put({ key: ASIDE_KEY, value: sealed });
    });
  }
}

/** Deletes the conflicts and failed ops of the given records (their ids are stored unsealed). */
async function purgeTraces(tx: IDBTransaction, keys: Set<string>): Promise<void> {
  if (keys.size === 0) return;
  for (const name of ['conflicts', 'failed'] as const) {
    if (!tx.objectStoreNames.contains(name)) continue;
    const store = tx.objectStore(name);
    const entries = (await request(store.getAll())) as Array<{ opId: string; op: Operation }>;
    for (const entry of entries) if (keys.has(opRecordKey(entry.op))) store.delete(entry.opId);
  }
}

/** Replaces the traces that are still there: one dismissed or purged meanwhile never comes back. */
async function replaceTraces(tx: IDBTransaction, traces: { conflicts: Conflict[]; failed: StoredFailed[] }): Promise<void> {
  for (const name of ['conflicts', 'failed'] as const) {
    const store = tx.objectStore(name);
    for (const entry of traces[name]) if ((await request(store.getKey(entry.opId))) !== undefined) store.put(entry);
  }
}

function writeMeta(tx: IDBTransaction, entries: Array<[string, unknown]>): void {
  const meta = tx.objectStore('meta');
  for (const [key, value] of entries) {
    if (value === null) meta.delete(key);
    else meta.put({ key, value });
  }
}
