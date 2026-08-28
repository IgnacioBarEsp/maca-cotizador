import * as SQLite from 'expo-sqlite';

import { recordKey, type SpikeStore } from './spike-store';
import {
  type LocalRecord,
  type Operation,
  type OperationStatus,
  type StoreSnapshot,
  type SyncConflict,
} from './types';

type RecordRow = {
  accepted_sequence: number | null;
  entity: LocalRecord['entity'];
  id: string;
  payload: string;
  revision: number;
  updated_by: LocalRecord['updatedBy'];
};

type OperationRow = {
  actor: Operation['actor'];
  base_revision: number | null;
  created_at: string;
  entity: Operation['entity'];
  kind: Operation['kind'];
  operation_id: string;
  payload: string;
  status: Operation['status'];
  target_id: string;
};

type ConflictRow = {
  current_record: string;
  detected_at: string;
  operation_id: string;
  reason: 'stale-revision';
};

function fromRecordRow(row: RecordRow): LocalRecord {
  return {
    acceptedSequence: row.accepted_sequence,
    entity: row.entity,
    id: row.id,
    payload: JSON.parse(row.payload) as LocalRecord['payload'],
    revision: row.revision,
    updatedBy: row.updated_by,
  };
}

function fromOperationRow(row: OperationRow): Operation {
  return {
    actor: row.actor,
    baseRevision: row.base_revision,
    createdAt: row.created_at,
    entity: row.entity,
    kind: row.kind,
    operationId: row.operation_id,
    payload: JSON.parse(row.payload) as Operation['payload'],
    status: row.status,
    targetId: row.target_id,
  };
}

export class SqliteSpikeStore implements SpikeStore {
  private constructor(private readonly database: SQLite.SQLiteDatabase) {}

  static async create(): Promise<SqliteSpikeStore> {
    const database = await SQLite.openDatabaseAsync('maca-universal-sync-spike.db');
    const store = new SqliteSpikeStore(database);
    await store.initialize();
    return store;
  }

  async clear(): Promise<void> {
    await this.database.execAsync(`
      DELETE FROM conflicts;
      DELETE FROM operations;
      DELETE FROM records;
    `);
  }

  async getSnapshot(): Promise<StoreSnapshot> {
    const [recordRows, operationRows, conflictRows] = await Promise.all([
      this.database.getAllAsync<RecordRow>(
        'SELECT entity, id, payload, revision, accepted_sequence, updated_by FROM records ORDER BY entity, id',
      ),
      this.database.getAllAsync<OperationRow>(
        "SELECT operation_id, entity, target_id, kind, payload, base_revision, actor, created_at, status FROM operations WHERE status = 'pending' ORDER BY created_at, operation_id",
      ),
      this.database.getAllAsync<ConflictRow>(
        'SELECT operation_id, reason, current_record, detected_at FROM conflicts ORDER BY detected_at, operation_id',
      ),
    ]);

    return {
      conflicts: conflictRows.map((row) => ({
        current: JSON.parse(row.current_record) as LocalRecord,
        detectedAt: row.detected_at,
        operationId: row.operation_id,
        reason: row.reason,
      })),
      pendingOperations: operationRows.map(fromOperationRow),
      records: recordRows.map(fromRecordRow),
    };
  }

  async initialize(): Promise<void> {
    await this.database.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS records (
        entity TEXT NOT NULL,
        id TEXT NOT NULL,
        payload TEXT NOT NULL,
        revision INTEGER NOT NULL,
        accepted_sequence INTEGER,
        updated_by TEXT NOT NULL,
        PRIMARY KEY (entity, id)
      );
      CREATE TABLE IF NOT EXISTS operations (
        operation_id TEXT PRIMARY KEY NOT NULL,
        entity TEXT NOT NULL,
        target_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        payload TEXT NOT NULL,
        base_revision INTEGER,
        actor TEXT NOT NULL,
        created_at TEXT NOT NULL,
        status TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS conflicts (
        operation_id TEXT PRIMARY KEY NOT NULL,
        reason TEXT NOT NULL,
        current_record TEXT NOT NULL,
        detected_at TEXT NOT NULL
      );
    `);
  }

  async mergeRemoteRecords(records: LocalRecord[], preserveRecordKeys: string[]): Promise<void> {
    const preserved = new Set(preserveRecordKeys);
    // expo-sqlite does not support exclusive transactions on web. The engine
    // serializes mutations before they reach this store, so this transaction
    // still keeps each local intent and its queued operation together on all
    // three target platforms. A production design must revisit this boundary.
    await this.database.withTransactionAsync(async () => {
      for (const record of records) {
        if (!preserved.has(recordKey(record))) {
          await this.upsertRecord(this.database, record);
        }
      }
    });
  }

  async recordConflict(conflict: SyncConflict): Promise<void> {
    await this.database.runAsync(
      `INSERT INTO conflicts (operation_id, reason, current_record, detected_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(operation_id) DO UPDATE SET
         reason = excluded.reason,
         current_record = excluded.current_record,
         detected_at = excluded.detected_at`,
      conflict.operationId,
      conflict.reason,
      JSON.stringify(conflict.current),
      conflict.detectedAt,
    );
  }

  async saveAcceptedRecord(record: LocalRecord): Promise<void> {
    await this.upsertRecord(this.database, record);
  }

  async saveLocalMutation(record: LocalRecord | undefined, operation: Operation): Promise<void> {
    await this.database.withTransactionAsync(async () => {
      if (record) {
        await this.upsertRecord(this.database, record);
      } else if (operation.kind === 'delete') {
        await this.database.runAsync('DELETE FROM records WHERE entity = ? AND id = ?', operation.entity, operation.targetId);
      }
      await this.database.runAsync(
        `INSERT INTO operations (
          operation_id, entity, target_id, kind, payload, base_revision, actor, created_at, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        operation.operationId,
        operation.entity,
        operation.targetId,
        operation.kind,
        JSON.stringify(operation.payload),
        operation.baseRevision,
        operation.actor,
        operation.createdAt,
        operation.status,
      );
    });
  }

  async updateOperationStatus(operationId: string, status: OperationStatus): Promise<void> {
    await this.database.runAsync('UPDATE operations SET status = ? WHERE operation_id = ?', status, operationId);
  }

  private async upsertRecord(
    database: Pick<SQLite.SQLiteDatabase, 'runAsync'>,
    record: LocalRecord,
  ): Promise<void> {
    await database.runAsync(
      `INSERT INTO records (entity, id, payload, revision, accepted_sequence, updated_by)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(entity, id) DO UPDATE SET
         payload = excluded.payload,
         revision = excluded.revision,
         accepted_sequence = excluded.accepted_sequence,
         updated_by = excluded.updated_by`,
      record.entity,
      record.id,
      JSON.stringify(record.payload),
      record.revision,
      record.acceptedSequence,
      record.updatedBy,
    );
  }
}
