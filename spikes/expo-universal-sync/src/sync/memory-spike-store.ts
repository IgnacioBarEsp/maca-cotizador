import { recordKey, type SpikeStore } from './spike-store';
import { clone, type LocalRecord, type Operation, type OperationStatus, type StoreSnapshot, type SyncConflict } from './types';

export class MemorySpikeStore implements SpikeStore {
  private readonly conflicts = new Map<string, SyncConflict>();
  private readonly operations = new Map<string, Operation>();
  private readonly records = new Map<string, LocalRecord>();

  async clear(): Promise<void> {
    this.records.clear();
    this.operations.clear();
    this.conflicts.clear();
  }

  async getSnapshot(): Promise<StoreSnapshot> {
    return {
      conflicts: [...this.conflicts.values()].map(clone),
      pendingOperations: [...this.operations.values()]
        .filter((operation) => operation.status === 'pending')
        .map(clone),
      records: [...this.records.values()].map(clone),
    };
  }

  async initialize(): Promise<void> {}

  async mergeRemoteRecords(records: LocalRecord[], preserveRecordKeys: string[]): Promise<void> {
    const preserved = new Set(preserveRecordKeys);
    for (const record of records) {
      if (!preserved.has(recordKey(record))) {
        this.records.set(recordKey(record), clone(record));
      }
    }
  }

  async recordConflict(conflict: SyncConflict): Promise<void> {
    this.conflicts.set(conflict.operationId, clone(conflict));
  }

  async saveAcceptedRecord(record: LocalRecord): Promise<void> {
    this.records.set(recordKey(record), clone(record));
  }

  async saveLocalMutation(record: LocalRecord | undefined, operation: Operation): Promise<void> {
    if (record) {
      this.records.set(recordKey(record), clone(record));
    } else if (operation.kind === 'delete') {
      this.records.delete(`${operation.entity}:${operation.targetId}`);
    }
    this.operations.set(operation.operationId, clone(operation));
  }

  async updateOperationStatus(operationId: string, status: OperationStatus): Promise<void> {
    const operation = this.operations.get(operationId);
    if (operation) {
      this.operations.set(operationId, { ...operation, status });
    }
  }
}
