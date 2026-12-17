import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as SQLite from 'expo-sqlite';
import type {
  Conflict,
  FailedOp,
  LocalRecord,
  PendingOp,
  PushResultsCommit,
  RecordStore,
  WipeOptions,
} from '../../../shared/src/protocol/store';
import { missingFailedOp, opRecordKey, recordKey, tombstoneKeys } from '../../../shared/src/protocol/store';
import { clearedRecords, redactConflict, redactFailed } from '../../../shared/src/protocol/retention';
import type { EntityName, Operation } from '../../../shared/src/protocol/types';

// Native-only module (SQLCipher). The web build uses IndexedDB and never imports this file.
const KEY_NAME = 'maca-db-key';
export const SECURE_OPTIONS: SecureStore.SecureStoreOptions = {
  // Readable only on this device while it is unlocked; no biometric requirement, so a fingerprint
  // change never makes the key unreadable (red team finding: key loss wiped the outbox).
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

/** Exported for the Node test of this adapter (node:sqlite stands in for SQLCipher there). */
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS records (key TEXT PRIMARY KEY, entity TEXT NOT NULL, id TEXT NOT NULL, revision INTEGER NOT NULL, last_op_id TEXT, updated_by TEXT, seq INTEGER NOT NULL, deleted INTEGER NOT NULL, fields TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS outbox (local_seq INTEGER PRIMARY KEY AUTOINCREMENT, op_id TEXT NOT NULL UNIQUE, op TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS failed (op_id TEXT PRIMARY KEY, local_seq INTEGER NOT NULL, op TEXT NOT NULL, reason TEXT NOT NULL, record TEXT);
CREATE TABLE IF NOT EXISTS conflicts (op_id TEXT PRIMARY KEY, op TEXT NOT NULL, current TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS aside (id INTEGER PRIMARY KEY CHECK (id = 1), value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS guest117_records AS SELECT * FROM records WHERE 0;
CREATE TABLE IF NOT EXISTS guest117_outbox AS SELECT * FROM outbox WHERE 0;
CREATE TABLE IF NOT EXISTS guest117_failed AS SELECT * FROM failed WHERE 0;
CREATE TABLE IF NOT EXISTS guest117_conflicts AS SELECT * FROM conflicts WHERE 0;
CREATE TABLE IF NOT EXISTS guest117_meta AS SELECT * FROM meta WHERE 0;
CREATE TABLE IF NOT EXISTS guest117_marker (id INTEGER PRIMARY KEY CHECK (id = 1), value TEXT NOT NULL);
PRAGMA user_version = 1;
`;

interface RecordRow {
  entity: EntityName;
  id: string;
  revision: number;
  last_op_id: string | null;
  updated_by: string | null;
  seq: number;
  deleted: number;
  fields: string;
}

function toRecord(row: RecordRow): LocalRecord {
  return {
    entity: row.entity,
    id: row.id,
    revision: row.revision,
    lastOpId: row.last_op_id,
    updatedBy: row.updated_by,
    seq: row.seq,
    deleted: row.deleted === 1,
    fields: JSON.parse(row.fields),
  };
}

interface ConflictRow {
  op_id: string;
  op: string;
  current: string;
}

interface FailedRow {
  local_seq: number;
  op: string;
  reason: string;
  record: string | null;
}

function toConflict(row: ConflictRow): Conflict {
  return { opId: row.op_id, op: JSON.parse(row.op) as Operation, current: JSON.parse(row.current) };
}

function toFailed(row: FailedRow): FailedOp {
  return { localSeq: row.local_seq, op: JSON.parse(row.op) as Operation, reason: row.reason, record: row.record ? JSON.parse(row.record) : null };
}

async function putRecord(db: SQLite.SQLiteDatabase, record: LocalRecord): Promise<void> {
  await db.runAsync(
    'INSERT OR REPLACE INTO records (key, entity, id, revision, last_op_id, updated_by, seq, deleted, fields) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    recordKey(record.entity, record.id),
    record.entity,
    record.id,
    record.revision,
    record.lastOpId,
    record.updatedBy,
    record.seq,
    record.deleted ? 1 : 0,
    JSON.stringify(record.fields),
  );
}

/** Deletes the conflicts and failed ops of the given records, in the caller's transaction. */
async function purgeTraces(db: SQLite.SQLiteDatabase, keys: Set<string>): Promise<void> {
  if (keys.size === 0) return;
  for (const table of ['conflicts', 'failed']) {
    const rows = await db.getAllAsync<{ op_id: string; op: string }>(`SELECT op_id, op FROM ${table}`);
    for (const row of rows) {
      if (keys.has(opRecordKey(JSON.parse(row.op) as Operation))) await db.runAsync(`DELETE FROM ${table} WHERE op_id = ?`, row.op_id);
    }
  }
}

/** Takes the personal fields out of the conflicts and failed ops of anonymized records, in the caller's transaction. */
async function redactTraces(db: SQLite.SQLiteDatabase, cleared: Map<string, LocalRecord>): Promise<void> {
  if (cleared.size === 0) return;
  for (const row of await db.getAllAsync<ConflictRow>('SELECT op_id, op, current FROM conflicts')) {
    const clean = redactConflict(toConflict(row), cleared);
    if (clean) await db.runAsync('UPDATE conflicts SET op = ?, current = ? WHERE op_id = ?', JSON.stringify(clean.op), JSON.stringify(clean.current), row.op_id);
  }
  for (const row of await db.getAllAsync<FailedRow>('SELECT local_seq, op, reason, record FROM failed')) {
    const clean = redactFailed(toFailed(row), cleared);
    if (clean) {
      await db.runAsync('UPDATE failed SET op = ?, reason = ?, record = ? WHERE op_id = ?',
        JSON.stringify(clean.op), clean.reason, clean.record ? JSON.stringify(clean.record) : null, clean.op.opId);
    }
  }
}

async function writeMeta(db: SQLite.SQLiteDatabase, entries: Record<string, string | null>): Promise<void> {
  for (const [key, value] of Object.entries(entries)) {
    if (value === null) await db.runAsync('DELETE FROM meta WHERE key = ?', key);
    else await db.runAsync('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', key, value);
  }
}

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** True when the file exists and holds an encrypted or non-empty database. */
async function hasContent(name: string): Promise<boolean> {
  const probe = await SQLite.openDatabaseAsync(name);
  try {
    const row = await probe.getFirstAsync<{ n: number }>('SELECT count(*) AS n FROM sqlite_master');
    return (row?.n ?? 0) > 0;
  } catch {
    return true; // Unreadable without the key: an encrypted database is there.
  } finally {
    await probe.closeAsync();
  }
}

export interface OpenedStore {
  store: SqliteRecordStore;
  /** Set when the database had to start over; the device must link again. */
  notice: string | null;
  freshDatabase: boolean;
}

/**
 * Opens the SQLCipher database with a random 256-bit key kept in SecureStore. A missing key means the
 * data cannot be read: the database is deleted and the device links again and pulls everything.
 */
export async function openEncryptedStore(name: string): Promise<OpenedStore> {
  let key = await SecureStore.getItemAsync(KEY_NAME, SECURE_OPTIONS);
  let notice: string | null = null;
  if (!key) {
    if (await hasContent(name)) notice = 'Se perdió la llave que protege tus datos: se borró lo de este teléfono; entra otra vez con tu cuenta.';
    await SQLite.deleteDatabaseAsync(name).catch(() => undefined);
    key = hex(Crypto.getRandomBytes(32));
    await SecureStore.setItemAsync(KEY_NAME, key, SECURE_OPTIONS);
  }
  let db = await SQLite.openDatabaseAsync(name);
  await db.execAsync(`PRAGMA key = "x'${key}'"`);
  let tables: number;
  try {
    tables = (await db.getFirstAsync<{ n: number }>('SELECT count(*) AS n FROM sqlite_master'))?.n ?? 0;
  } catch {
    // The stored key does not open this file: start over with an empty database.
    await db.closeAsync();
    await SQLite.deleteDatabaseAsync(name);
    notice = 'Lo guardado en este teléfono no se pudo abrir y se borró; entra otra vez con tu cuenta.';
    db = await SQLite.openDatabaseAsync(name);
    await db.execAsync(`PRAGMA key = "x'${key}'"`);
    tables = 0;
  }
  // Deleted rows are overwritten, not only marked free, so a cleared personal datum does not stay in the file (D-019).
  await db.execAsync('PRAGMA secure_delete = ON');
  await db.execAsync(SCHEMA);
  return { store: new SqliteRecordStore(db), notice, freshDatabase: tables === 0 };
}

/** Temporary encrypted database for the on-device contract suite; deleted by the caller. */
export async function openScratchEncryptedStore(name: string): Promise<SqliteRecordStore> {
  const db = await SQLite.openDatabaseAsync(name);
  await db.execAsync(`PRAGMA key = "x'${hex(Crypto.getRandomBytes(32))}'"`);
  await db.execAsync(SCHEMA);
  return new SqliteRecordStore(db);
}

export class SqliteRecordStore implements RecordStore {
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly db: SQLite.SQLiteDatabase) {}

  /**
   * Every access goes through this queue on the one connection that received the SQLCipher key.
   * withExclusiveTransactionAsync is not used: it opens a second connection without the key, and
   * every statement on it fails with "file is not a database" (found on the Galaxy S21).
   */
  private serialized<T>(work: () => Promise<T>): Promise<T> {
    const next = this.queue.then(work, work);
    this.queue = next.catch(() => undefined);
    return next;
  }

  private transaction<T>(work: () => Promise<T>): Promise<T> {
    return this.serialized(async () => {
      await this.db.execAsync('BEGIN IMMEDIATE');
      try {
        const result = await work();
        await this.db.execAsync('COMMIT');
        return result;
      } catch (error) {
        await this.db.execAsync('ROLLBACK').catch(() => undefined);
        throw error;
      }
    });
  }

  close(): Promise<void> {
    return this.serialized(() => this.db.closeAsync());
  }

  async saveLocalMutation(record: LocalRecord, op: Operation, meta: Record<string, string | null> = {}, companions: LocalRecord[] = []): Promise<number> {
    let localSeq = 0;
    // Serialized: no other statement can run on the connection while this transaction is open.
    await this.transaction(async () => {
      if (await this.db.getFirstAsync('SELECT op_id FROM failed WHERE op_id = ?', op.opId)) throw new Error('duplicate_operation');
      const inserted = await this.db.runAsync('INSERT INTO outbox (op_id, op) VALUES (?, ?)', op.opId, JSON.stringify(op));
      localSeq = inserted.lastInsertRowId;
      const records = [record, ...companions];
      for (const item of records) await putRecord(this.db, item);
      await purgeTraces(this.db, tombstoneKeys(records));
      await writeMeta(this.db, meta);
    });
    return localSeq;
  }

  async getRecord(entity: EntityName, id: string): Promise<LocalRecord | null> {
    const row = await this.serialized(() => this.db.getFirstAsync<RecordRow>('SELECT * FROM records WHERE key = ?', recordKey(entity, id)));
    return row ? toRecord(row) : null;
  }

  async listRecords(): Promise<LocalRecord[]> {
    return (await this.serialized(() => this.db.getAllAsync<RecordRow>('SELECT * FROM records'))).map(toRecord);
  }

  async listPending(limit?: number): Promise<PendingOp[]> {
    const rows = await this.serialized(() => this.db.getAllAsync<{ local_seq: number; op: string }>(
      'SELECT local_seq, op FROM outbox ORDER BY local_seq LIMIT ?',
      limit ?? -1,
    ));
    return rows.map((row) => ({ localSeq: row.local_seq, op: JSON.parse(row.op) as Operation }));
  }

  async listFailed(): Promise<FailedOp[]> {
    const rows = await this.serialized(() => this.db.getAllAsync<FailedRow>(
      'SELECT local_seq, op, reason, record FROM failed ORDER BY local_seq',
    ));
    return rows.map(toFailed);
  }

  async listConflicts(): Promise<Conflict[]> {
    const rows = await this.serialized(() => this.db.getAllAsync<ConflictRow>('SELECT op_id, op, current FROM conflicts'));
    return rows.map(toConflict);
  }

  async getMeta(key: string): Promise<string | null> {
    return (await this.serialized(() => this.db.getFirstAsync<{ value: string }>('SELECT value FROM meta WHERE key = ?', key)))?.value ?? null;
  }

  async setMeta(entries: Record<string, string | null>): Promise<void> {
    await this.transaction(() => writeMeta(this.db, entries));
  }

  async applyPushResults(commit: PushResultsCommit): Promise<void> {
    await this.transaction(async () => {
      const inOutbox = new Set<string>();
      for (const opId of [...commit.removeOpIds, ...commit.failed.map((entry) => entry.op.opId)]) {
        const deleted = await this.db.runAsync('DELETE FROM outbox WHERE op_id = ?', opId);
        if (deleted.changes > 0) inOutbox.add(opId);
      }
      for (const record of commit.records) await putRecord(this.db, record);
      // Purge before adding: the commit's own conflicts and failed ops stay visible.
      await purgeTraces(this.db, tombstoneKeys(commit.records));
      await redactTraces(this.db, clearedRecords([...commit.records, ...(commit.withheld ?? [])]));
      for (const conflict of commit.conflicts) {
        await this.db.runAsync(
          'INSERT OR REPLACE INTO conflicts (op_id, op, current) VALUES (?, ?, ?)',
          conflict.opId,
          JSON.stringify(conflict.op),
          JSON.stringify(conflict.current),
        );
      }
      for (const entry of commit.failed) {
        await this.db.runAsync(
          'INSERT OR REPLACE INTO failed (op_id, local_seq, op, reason, record) VALUES (?, ?, ?, ?, ?)',
          entry.op.opId,
          entry.localSeq,
          JSON.stringify(entry.op),
          entry.reason,
          entry.record ? JSON.stringify(entry.record) : null,
        );
      }
      await writeMeta(this.db, commit.meta ?? {});
      // Checked after the writes on purpose: the ROLLBACK undoes them.
      const missing = missingFailedOp(commit, inOutbox);
      if (missing) throw new Error('missing_pending_write');
    });
  }

  async applyPullPage(records: LocalRecord[], meta: Record<string, string | null>, conflicts: Conflict[] = [], withheld: LocalRecord[] = []): Promise<void> {
    await this.transaction(async () => {
      for (const record of records) await putRecord(this.db, record);
      await purgeTraces(this.db, tombstoneKeys(records));
      await redactTraces(this.db, clearedRecords([...records, ...withheld]));
      for (const { opId, op, current } of conflicts) {
        await this.db.runAsync('INSERT OR REPLACE INTO conflicts (op_id, op, current) VALUES (?, ?, ?)',
          opId, JSON.stringify(op), JSON.stringify(current));
      }
      await writeMeta(this.db, meta);
    });
  }

  async replaceRecords(records: LocalRecord[], meta: Record<string, string | null>, removeOpIds: string[] = []): Promise<void> {
    await this.transaction(async () => {
      await this.db.runAsync('DELETE FROM records');
      for (const record of records) await putRecord(this.db, record);
      for (const opId of removeOpIds) {
        for (const table of ['outbox', 'failed', 'conflicts']) await this.db.runAsync(`DELETE FROM ${table} WHERE op_id = ?`, opId);
      }
      await purgeTraces(this.db, tombstoneKeys(records));
      await writeMeta(this.db, meta);
    });
  }

  async clearConflict(opId: string): Promise<void> {
    await this.serialized(() => this.db.runAsync('DELETE FROM conflicts WHERE op_id = ?', opId));
  }

  async discardFailed(opId: string, record?: LocalRecord | null): Promise<void> {
    await this.transaction(async () => {
      await this.db.runAsync('DELETE FROM failed WHERE op_id = ?', opId);
      if (record) {
        await putRecord(this.db, record);
        await purgeTraces(this.db, tombstoneKeys([record]));
      }
    });
  }

  async wipe(options: WipeOptions = {}): Promise<void> {
    await this.transaction(async () => {
      const parkGuest = options.parkGuest === true;
      if (parkGuest) {
        const meta = options.meta as { deviceId?: string; deviceCode?: string } | undefined;
        if (!options.keepAside || !meta?.deviceId || !meta?.deviceCode) throw new Error('Guest parking unavailable');
        const parked = await this.db.getFirstAsync<{ busy: number }>(
          'SELECT (EXISTS(SELECT 1 FROM guest117_marker) OR EXISTS(SELECT 1 FROM guest117_records) OR EXISTS(SELECT 1 FROM guest117_outbox) OR EXISTS(SELECT 1 FROM guest117_failed) OR EXISTS(SELECT 1 FROM guest117_conflicts) OR EXISTS(SELECT 1 FROM guest117_meta)) AS busy'
        );
        if (parked?.busy) throw new Error('Guest parking unavailable');
        const identity = await this.db.getFirstAsync<{ key: string }>(
          "SELECT key FROM meta WHERE key IN ('deviceId','deviceCode','uid','accountEmail','credential') LIMIT 1"
        );
        if (identity) throw new Error('Guest parking unavailable');
        await this.db.runAsync('INSERT INTO guest117_records SELECT * FROM records');
        await this.db.runAsync('INSERT INTO guest117_outbox SELECT * FROM outbox');
        await this.db.runAsync('INSERT INTO guest117_failed SELECT * FROM failed');
        await this.db.runAsync('INSERT INTO guest117_conflicts SELECT * FROM conflicts');
        await this.db.runAsync("INSERT INTO guest117_meta SELECT * FROM meta WHERE key NOT IN ('installId','switchDone','syncState')");
        await this.db.runAsync("INSERT INTO guest117_marker (id, value) VALUES (1, 'parked')");
      }
      // An older app's wipe lists only the first five tables, so the aside table survives it (#262, P-13).
      const tables = ['records', 'outbox', 'failed', 'conflicts', 'meta', ...(options.keepAside ? [] : ['aside'])];
      for (const table of tables) await this.db.runAsync(`DELETE FROM ${table}`);
      await writeMeta(this.db, options.meta ?? {});
      if (!options.keepAside) {
        await this.db.runAsync('DELETE FROM guest117_records');
        await this.db.runAsync('DELETE FROM guest117_outbox');
        await this.db.runAsync('DELETE FROM guest117_failed');
        await this.db.runAsync('DELETE FROM guest117_conflicts');
        await this.db.runAsync('DELETE FROM guest117_meta');
        await this.db.runAsync('DELETE FROM guest117_marker');
      }
    });
  }

  async restoreGuest(): Promise<boolean> {
    return this.transaction(async () => {
      const snapshot = await this.db.getFirstAsync<{ value: string }>('SELECT value FROM guest117_marker WHERE id = 1');
      if (!snapshot) return false;
      if (snapshot.value !== 'parked') throw new Error('Guest restore corruption');
      const live = await this.db.getFirstAsync<{ busy: number }>(
        'SELECT (EXISTS(SELECT 1 FROM records) OR EXISTS(SELECT 1 FROM outbox) OR EXISTS(SELECT 1 FROM failed) OR EXISTS(SELECT 1 FROM conflicts)) AS busy'
      );
      if (live?.busy) throw new Error('Guest restore conflict');
      const identity = await this.db.getFirstAsync<{ key: string }>(
        "SELECT key FROM meta WHERE key NOT IN ('installId','switchDone','syncState') UNION SELECT key FROM guest117_meta WHERE key IN ('deviceId','deviceCode','uid','accountEmail','credential','installId','switchDone','syncState') LIMIT 1"
      );
      if (identity) throw new Error('Guest restore conflict');
      const collision = await this.db.getFirstAsync<{ key: string }>(
        'SELECT m.key AS key FROM meta m JOIN guest117_meta g ON g.key = m.key LIMIT 1'
      );
      if (collision) throw new Error('Guest restore conflict');
      await this.db.runAsync('INSERT INTO records SELECT * FROM guest117_records');
      await this.db.runAsync('INSERT INTO outbox SELECT * FROM guest117_outbox');
      await this.db.runAsync('INSERT INTO failed SELECT * FROM guest117_failed');
      await this.db.runAsync('INSERT INTO conflicts SELECT * FROM guest117_conflicts');
      await this.db.runAsync('INSERT INTO meta SELECT * FROM guest117_meta');
      await this.db.runAsync('DELETE FROM guest117_records');
      await this.db.runAsync('DELETE FROM guest117_outbox');
      await this.db.runAsync('DELETE FROM guest117_failed');
      await this.db.runAsync('DELETE FROM guest117_conflicts');
      await this.db.runAsync('DELETE FROM guest117_meta');
      await this.db.runAsync('DELETE FROM guest117_marker');
      return true;
    });
  }

  async getAside(): Promise<string | null> {
    return (await this.serialized(() => this.db.getFirstAsync<{ value: string }>('SELECT value FROM aside WHERE id = 1')))?.value ?? null;
  }

  async setAside(value: string | null): Promise<void> {
    await this.transaction(async () => {
      if (value === null) await this.db.runAsync('DELETE FROM aside WHERE id = 1');
      else await this.db.runAsync('INSERT OR REPLACE INTO aside (id, value) VALUES (1, ?)', value);
    });
  }
}
