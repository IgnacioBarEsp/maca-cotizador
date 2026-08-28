import type { LocalRecord, Operation, OperationStatus, StoreSnapshot, SyncConflict } from './types';

/**
 * Persistence boundary deliberately small enough to exercise the same engine
 * against an in-memory unit-test store and the Expo SQLite implementation.
 */
export interface SpikeStore {
  clear(): Promise<void>;
  getSnapshot(): Promise<StoreSnapshot>;
  initialize(): Promise<void>;
  mergeRemoteRecords(records: LocalRecord[], preserveRecordKeys: string[]): Promise<void>;
  recordConflict(conflict: SyncConflict): Promise<void>;
  saveAcceptedRecord(record: LocalRecord): Promise<void>;
  saveLocalMutation(record: LocalRecord | undefined, operation: Operation): Promise<void>;
  updateOperationStatus(operationId: string, status: OperationStatus): Promise<void>;
}

export function recordKey(record: Pick<LocalRecord, 'entity' | 'id'>): string {
  return `${record.entity}:${record.id}`;
}
