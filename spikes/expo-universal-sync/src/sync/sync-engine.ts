import { recordKey, type SpikeStore } from './spike-store';
import { SimulatedGateway } from './simulated-gateway';
import {
  OfflineError,
  type Actor,
  type Entity,
  type Operation,
  type OperationKind,
  type Payload,
  type StoreSnapshot,
  type SyncResult,
} from './types';

export interface EnqueueInput {
  actor: Actor;
  baseRevision?: number | null;
  entity: Entity;
  id: string;
  kind?: OperationKind;
  operationId?: string;
  payload: Payload;
}

function operationId(): string {
  return `op-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function isRevisionProtected(entity: Entity): boolean {
  return entity === 'quote' || entity === 'order';
}

export class SyncEngine {
  private serialWork: Promise<void> = Promise.resolve();

  constructor(
    private readonly store: SpikeStore,
    private readonly gateway: SimulatedGateway,
    private readonly now: () => string = () => new Date().toISOString(),
  ) {}

  async enqueue(input: EnqueueInput): Promise<Operation> {
    return this.serialize(() => this.enqueueInternal(input));
  }

  async snapshot(): Promise<StoreSnapshot> {
    return this.store.getSnapshot();
  }

  async sync(): Promise<SyncResult> {
    return this.serialize(() => this.syncInternal());
  }

  private async enqueueInternal(input: EnqueueInput): Promise<Operation> {
    const kind = input.kind ?? (input.entity === 'payment' ? 'append-payment' : 'upsert');
    const snapshot = await this.store.getSnapshot();
    const existing = snapshot.records.find((record) => record.entity === input.entity && record.id === input.id);
    const baseRevision = input.baseRevision ?? (isRevisionProtected(input.entity) ? existing?.revision ?? 0 : null);
    const operation: Operation = {
      actor: input.actor,
      baseRevision,
      createdAt: this.now(),
      entity: input.entity,
      kind,
      operationId: input.operationId ?? operationId(),
      payload: input.payload,
      status: 'pending',
      targetId: input.id,
    };

    const localRecord =
      kind === 'delete'
        ? undefined
        : {
            acceptedSequence: existing?.acceptedSequence ?? null,
            entity: input.entity,
            id: input.id,
            payload: input.payload,
            revision: existing?.revision ?? 0,
            updatedBy: input.actor,
          };

    // The intent is persisted before any attempt to reach the remote boundary.
    await this.store.saveLocalMutation(localRecord, operation);
    return operation;
  }

  private async syncInternal(): Promise<SyncResult> {
    let pushed = 0;
    let conflicts = 0;
    const before = await this.store.getSnapshot();

    for (const operation of before.pendingOperations) {
      try {
        const result = await this.gateway.push(operation);
        if (result.kind === 'conflict') {
          await this.store.saveAcceptedRecord(result.current);
          await this.store.recordConflict({
            current: result.current,
            detectedAt: this.now(),
            operationId: operation.operationId,
            reason: result.reason,
          });
          await this.store.updateOperationStatus(operation.operationId, 'conflict');
          conflicts += 1;
          continue;
        }

        if (result.record) {
          await this.store.saveAcceptedRecord(result.record);
        }
        await this.store.updateOperationStatus(operation.operationId, 'synced');
        pushed += 1;
      } catch (error) {
        if (error instanceof OfflineError) {
          return {
            conflicts,
            pending: (await this.store.getSnapshot()).pendingOperations.length,
            pulled: 0,
            pushed,
            state: 'offline',
          };
        }
        throw error;
      }
    }

    try {
      const remoteRecords = await this.gateway.pull();
      const afterPush = await this.store.getSnapshot();
      const preserveRecordKeys = afterPush.pendingOperations
        .filter((operation) => operation.kind !== 'append-payment')
        .map((operation) => recordKey({ entity: operation.entity, id: operation.targetId }));
      await this.store.mergeRemoteRecords(remoteRecords, preserveRecordKeys);
      return {
        conflicts,
        pending: (await this.store.getSnapshot()).pendingOperations.length,
        pulled: remoteRecords.length,
        pushed,
        state: 'synced',
      };
    } catch (error) {
      if (error instanceof OfflineError) {
        return {
          conflicts,
          pending: (await this.store.getSnapshot()).pendingOperations.length,
          pulled: 0,
          pushed,
          state: 'offline',
        };
      }
      throw error;
    }
  }

  private serialize<T>(work: () => Promise<T>): Promise<T> {
    const next = this.serialWork.then(work, work);
    this.serialWork = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }
}
