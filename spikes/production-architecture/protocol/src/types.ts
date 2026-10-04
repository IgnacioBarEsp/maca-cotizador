// Protocol v1 shared by the Worker, the simulator and the Expo client.
// Spike only: fictitious data, no product code (see ../../README.md).

export const PROTOCOL_VERSION = 1;
export const PUSH_BATCH_LIMIT = 20;
export const PULL_PAGE_LIMIT = 500;

export type EntityName = 'material' | 'client' | 'quote' | 'order' | 'payment';

/** Editable data merged field by field: the last change the server accepts wins per field. */
export const FIELD_MERGE_ENTITIES: readonly EntityName[] = ['material', 'client'];
/** Protected data: an update must match the expected revision or chain on the previous pending op. */
export const PROTECTED_ENTITIES: readonly EntityName[] = ['quote', 'order'];
/** Append-only data: created once, corrected only by a reversal entry. */
export const APPEND_ONLY_ENTITIES: readonly EntityName[] = ['payment'];

/** Money is integer cents, quantities are decimal strings, dates are ISO strings. */
export type FieldValue = string | number | boolean | null;
export type Fields = Record<string, FieldValue>;

export type OperationKind = 'create' | 'update' | 'append' | 'delete' | 'accept_merge';

export interface Operation {
  opId: string;
  deviceId: string;
  entity: EntityName;
  entityId: string;
  kind: OperationKind;
  /** Only the fields this operation changes. */
  fields: Fields;
  /** Protected entities: the server revision the device last saw. */
  baseRevision?: number;
  /** Protected entities: the previous still-pending op of this device on the same record. */
  prevOpId?: string | null;
  protocolVersion: number;
}

/** Server state of one record as returned by push and pull. */
export interface RemoteRecord {
  entity: EntityName;
  id: string;
  revision: number;
  lastOpId: string | null;
  updatedBy: string | null;
  seq: number;
  deleted: boolean;
  fields: Fields;
}

export type OpStatus = 'applied' | 'duplicate' | 'conflict' | 'gone' | 'invalid';

export interface OpResult {
  opId: string;
  status: OpStatus;
  /** Current server state of the record, when it exists. */
  record: RemoteRecord | null;
  reason?: string;
}

export interface PushRequest {
  protocolVersion: number;
  epoch: string;
  ops: Operation[];
}

export interface PushResponse {
  epoch: string;
  results: OpResult[];
}

export interface PullResponse {
  epoch: string;
  records: RemoteRecord[];
  nextCursor: number;
  hasMore: boolean;
  folioHighWater: number;
}

export interface LinkResponse {
  deviceId: string;
  deviceCode: string;
  credential: string;
  epoch: string;
  folioHighWater: number;
  protocolVersion: number;
}

/** Request-level error codes. Per-operation outcomes travel inside PushResponse.results. */
export type ErrorCode =
  | 'bad_request'
  | 'unauthenticated'
  | 'not_allowed'
  | 'device_expired'
  | 'device_revoked'
  | 'epoch_changed'
  | 'protocol_unsupported'
  | 'rate_limited'
  | 'server_error';

export interface ErrorBody {
  error: ErrorCode;
  message?: string;
  epoch?: string;
  restoredAtSeq?: number;
  minProtocolVersion?: number;
}

export function isProtected(entity: EntityName): boolean {
  return PROTECTED_ENTITIES.includes(entity);
}

export function isAppendOnly(entity: EntityName): boolean {
  return APPEND_ONLY_ENTITIES.includes(entity);
}

export function normalizePhone(value: string): string {
  const digits = value.replace(/[^0-9]/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function formatFolio(deviceCode: string, n: number): string {
  return `${deviceCode}-${String(n).padStart(4, '0')}`;
}

export function folioNumber(folio: string): number | null {
  const match = /-(\d{4,})(?:-[A-Z])?$/.exec(folio);
  return match ? Number(match[1]) : null;
}
