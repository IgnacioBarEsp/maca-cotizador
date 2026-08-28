export const actors = ['mayra-demo', 'stephanie-demo'] as const;

export type Actor = (typeof actors)[number];
export type Entity = 'recipe' | 'quote' | 'order' | 'payment';
export type OperationKind = 'upsert' | 'delete' | 'append-payment';
export type OperationStatus = 'pending' | 'synced' | 'conflict';

export type Payload = Record<string, boolean | number | string | null>;

export interface LocalRecord {
  acceptedSequence: number | null;
  entity: Entity;
  id: string;
  payload: Payload;
  revision: number;
  updatedBy: Actor;
}

export interface Operation {
  actor: Actor;
  baseRevision: number | null;
  createdAt: string;
  entity: Entity;
  kind: OperationKind;
  operationId: string;
  payload: Payload;
  status: OperationStatus;
  targetId: string;
}

export interface SyncConflict {
  current: LocalRecord;
  detectedAt: string;
  operationId: string;
  reason: 'stale-revision';
}

export interface StoreSnapshot {
  conflicts: SyncConflict[];
  pendingOperations: Operation[];
  records: LocalRecord[];
}

export interface PushAccepted {
  kind: 'accepted';
  record?: LocalRecord;
}

export interface PushConflict {
  current: LocalRecord;
  kind: 'conflict';
  reason: 'stale-revision';
}

export type PushResult = PushAccepted | PushConflict;

export interface SyncResult {
  conflicts: number;
  pending: number;
  pulled: number;
  pushed: number;
  state: 'offline' | 'synced';
}

export class OfflineError extends Error {
  constructor() {
    super('La puerta remota ficticia no está disponible.');
    this.name = 'OfflineError';
  }
}

export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
