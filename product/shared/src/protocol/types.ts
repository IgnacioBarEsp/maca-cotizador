// Sync protocol shared by the Worker, the convergence simulator and the app (D-035, 10-data-model §8).
// Ported from the ADR-001 spike; the product deltas are listed in docs/residencia/10-data-model.md §8.

export const PROTOCOL_VERSION = 7;
export const ORDERS_CAPABILITY = 'orders-v1';
export const PUSH_BATCH_LIMIT = 20;
export const PULL_PAGE_LIMIT = 500;
/** Worker per-operation reason for material presentations held in reader or rollback phase (#615). */
export const PRESENTATIONS_HOLD_REASON = 'presentaciones_en_hold';
export const CLUB_REDEMPTION_HOLD_REASON = 'club_redemption_en_pausa';

export type EntityName =
  | 'setting'
  | 'material'
  | 'model'
  | 'client'
  | 'quote'
  | 'quoteMarks118'
  | 'quoteDiscount118'
  | 'orderMarks118'
  | 'retentionPolicy118'
  | 'retentionAction118'
  | 'retentionAudit118'
  | 'order'
  | 'payment'
  | 'redemption'
  | 'calendarMeta118'
  | 'pageMeta118';

/** Editable data merged field by field: the last change the server accepts wins per field. */
export const FIELD_MERGE_ENTITIES: readonly EntityName[] = ['setting', 'material', 'model', 'client'];
/** Protected data: an update must match the expected revision or chain on the previous pending op. */
export const PROTECTED_ENTITIES: readonly EntityName[] = [
  'quote',
  'quoteMarks118',
  'quoteDiscount118',
  'orderMarks118',
  'order',
  'redemption',
  'calendarMeta118',
  'pageMeta118',
];/** Append-only data: created once, corrected only by a reversal entry. */
export const APPEND_ONLY_ENTITIES: readonly EntityName[] = ['payment'];

/** Money is integer cents, quantities are decimal strings, dates are ISO strings. */
export type FieldValue = string | number | boolean | null;
export type Fields = Record<string, FieldValue>;

export type OperationKind = 'create' | 'update' | 'append' | 'delete' | 'accept_merge';

export interface CounterSale117Operation {
  /** Paired v1.17 quote with its sale marker, written in the same batch as the order and payment. */
  fields: Fields;
  baseRevision: number;
  prevOpId?: string | null;
  deliverNow: boolean;
}

export interface CounterReversal117Operation {
  payment: { id: string; fields: Fields };
  quote: { id: string; fields: Fields; baseRevision: number; prevOpId?: string | null };
  reason?: string;
  /**
   * Local snapshots for rolling back an unacknowledged reversal. They are not read by the server and keep
   * the sold marker/order visible locally when the account refuses the reversal (for example, stale revision).
   */
  previousQuoteFields?: Fields;
  previousOrderFields?: Fields;
}

/**
 * Apartar v1.18 (#648): links the real client of a new/selected client to an accepted paired quote and its order in
 * the same batch as the order (and its initial payment). Only `clientId` changes on the quote; the frozen paired
 * snapshot stays valid for v1.17 readers. The local snapshot is never read by the server.
 */
export interface BookingClient117Operation {
  clientId: string;
  baseRevision: number;
  prevOpId?: string | null;
  previousQuoteFields?: Fields;
}

/**
 * Cancelación v1.18 (#648): marca lateral `orderMarks118` escrita en el mismo lote atómico que el cambio de estado del
 * pedido a `cancelado`. El registro `order` sigue intacto para v1.17. `kind: 'create'` trae la fila completa; `'update'`
 * trae sólo `{ cancelledAt118 }` para recancelar un pedido que ya tenía marca (p. ej. reabierto y vuelto a cancelar).
 */
export interface OrderCancelMark118Operation {
  kind: 'create' | 'update';
  fields: Fields;
  baseRevision: number;
  prevOpId?: string | null;
  /** Local snapshot used only to roll back the optimistic projection on refusal; the Worker never trusts it. */
  previousFields?: Fields | null;
}

/**
 * Mi página (#565, p7): first explicit visibility decision of Ramos travels as a typed companion on the model update.
 * One D1 batch writes the model and the durable `published.bouquets: true` marker of the global setting, checking the
 * exact model revision and the setting id/revision read by the device. The canonical ACK carries the setting in
 * `related`; local snapshots let the engine restore both records if the ACK is missing or refused.
 */
export interface PageVisibilityMeta118 {
  /** True when the lateral pageMeta118/global record does not exist yet. */
  create: boolean;
  /** Existing lateral revision for CAS, or 0 on create. */
  baseRevision: number;
  /** Complete pageMeta118 fields to store, including `publishedBouquets: true`. */
  fields: Fields;
}

export interface PageVisibility117Operation {
  settingId: string;
  settingBaseRevision: number;
  visible: boolean;
  /** Setting patch: only `page117`, with the durable marker `published.bouquets: true`. */
  fields: Fields;
  /** v1.18 lateral marker written in the same local transaction and Worker D1 batch. Absent in v1.17 legacy ops. */
  pageMeta?: PageVisibilityMeta118;
  /** Local snapshots for rollback when an ACK lacks the canonical setting/model/lateral. Never read by the server. */
  previousModelFields?: Fields;
  previousSettingFields?: Fields;
  previousPageMetaFields?: Fields | null;
}

/** P-134: lateral atómico de descuento v2 escrito en el mismo lote que la cotización. */
export interface QuoteDiscountCompanion118 {
  kind: 'create' | 'update';
  baseRevision: number;
  prevOpId?: string | null;
  fields: Fields;
  previousFields?: Fields | null;
}

export interface Operation {
  opId: string;
  deviceId: string;
  entity: EntityName;
  entityId: string;
  kind: OperationKind;
  /** Only the fields this operation changes. */
  fields: Fields;
  /** P-134: metadata v2 atómica; nunca se escribe quoteDiscount118 con una op propia. */
  quoteDiscount118?: QuoteDiscountCompanion118;
  /** Protected entities: the server revision the device last saw. */
  baseRevision?: number;
  /** Protected entities: the previous still-pending op of this device on the same record. */
  prevOpId?: string | null;
  /** Legacy accepted-quote counter sale, kept separate from the paired v1.17 contract. */
  counterQuote?: { fields: Fields; baseRevision: number; prevOpId?: string | null };
  /** #624: sale from an own paired v1.17 draft. Keeps drafts made by an older app untouched. */
  counterSale117?: CounterSale117Operation;
  /** #624: atomic compensatory reversal (order cancelled, payment reversed, draft/folio restored). */
  counterReversal117?: CounterReversal117Operation;
  /** #648: real client link for Apartar v1.18 on the booking order create. */
  bookingClient117?: BookingClient117Operation;
  /** #648: cancellation sidecar written atomically with the order cancel update. */
  orderCancel118?: OrderCancelMark118Operation;
  /**
   * #635: key of the discard mark being restored. The exclusive update patch carries only `discard117: null`;
   * discard uses the marker's own id and, when repeated here, must match it.
   */
  discardId?: string;
  /** Optional payment captured together with the sale confirmation. */
  initialPayment?: { id: string; fields: Fields };
  /** #566: the redemption written with its gift order (`order` create) or its redo (`baseRevision` of the undone one). */
  redemption?: { id: string; kind: 'create' | 'update'; baseRevision?: number; fields: Fields };
  /** #566: the cancellation of the gift written with an undo (`redemption` update), with the gift's `baseRevision`. */
  giftCancel?: { orderId: string; baseRevision: number; fields: Fields };
  /**
   * #555: atomic reactivation of an order cancelled with a refund. The Worker reverses the listed effective payments
   * in the same D1 batch, using their real amount and method and this effective date. Never stored in the order.
   */
  reactivateRefund117?: {
    confirmedCents: number;
    reversals: readonly { paymentId: string; reversalId: string }[];
    effectiveDate: string;
  };
  /** #565 p7: model update plus the setting/global `published.bouquets: true` marker in one D1 batch. */
  pageVisibility117?: PageVisibility117Operation;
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
  /** Additional records written within the same logical operation. */
  related?: RemoteRecord[];
  /**
   * #566: verified canonical identities the first accepted operation wrote under another id, returned on replay so
   * the phone reconciles its temporary keys without receiving the old record state again.
   */
  canonical?: { entity: EntityName; id: string }[];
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
  capabilities?: string[];
  /** Present only when the requesting device asks for its pricing receipts. */
  acknowledgedPricingOps?: string[];
}

export interface LinkResponse {
  deviceId: string;
  deviceCode: string;
  /** Allowlisted account of the user; the device writes it in createdBy (10-data-model §2). */
  uid: string;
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
  | 'not_found'
  | 'payload_too_large'
  | 'server_error';

export interface ErrorBody {
  error: ErrorCode;
  message?: string;
  epoch?: string;
  restoredAtSeq?: number;
  minProtocolVersion?: number;
  /**
   * With `device_revoked`: 'account' when the device itself is still valid but its account left the allowlist. An app
   * that knows it erases only that account's data and keeps other accounts' work aside (D-054); an older app ignores it
   * and erases everything, as D-053 says for a revoked device.
   */
  revoked?: 'account';
  /**
   * With `device_revoked` and `revoked: 'account'`: 'deleted' when the account itself was deleted (its own «Borrar mi
   * cuenta» from another phone) and not removed by an administrator, so the app does not ask for access back (#557).
   * An older app ignores it and shows the removed-account notice.
   */
  reason?: 'deleted';
  /**
   * With `not_allowed`: 'pending' when the account asked to join and waits for an administrator (P-21), or
   * 'sin_acceso' when a removed account asks again or links; an older app ignores it and says the account is not
   * authorized. With `bad_request`: 'last_admin' when the change would leave the shop without an administrator.
   */
  account?: 'pending' | 'sin_acceso' | 'last_admin';
}

export function isProtected(entity: EntityName): boolean {
  return PROTECTED_ENTITIES.includes(entity);
}

export function changesPricing(entity: EntityName, fields: Fields): boolean {
  return entity === 'setting' && (Object.hasOwn(fields, 'factors') || Object.hasOwn(fields, 'pricingMode'));
}

/** Material presentations are a shared list: a stale edit must not erase another device's change (#611). */
export function changesPresentations(entity: EntityName, fields: Fields): boolean {
  return entity === 'material' && Object.hasOwn(fields, 'presentations');
}

export function changesShelf541(entity: EntityName, fields: Fields): boolean {
  return entity === 'setting' && Object.hasOwn(fields, 'shelf117');
}

export function changesPaymentChecks117(entity: EntityName, fields: Fields): boolean {
  return entity === 'order' && Object.hasOwn(fields, 'paymentChecks117');
}

export function changesDates547(entity: EntityName, fields: Fields): boolean {
  return entity === 'setting' && Object.hasOwn(fields, 'dates117');
}

/** Mi página (#565): page117 and pagePosts117 are written over the read revision so a stale phone never overwrites. */
export function changesPage117(entity: EntityName, fields: Fields): boolean {
  if (entity === 'setting') return Object.hasOwn(fields, 'page117') || Object.hasOwn(fields, 'pagePosts117');
  return entity === 'model' && Object.hasOwn(fields, 'page117');
}

/** Entities that go to the workshop bin (#555) through `binnedAt117`. */
export const BIN_ENTITIES555: readonly EntityName[] = ['client', 'model', 'material'];

/** Moving to the bin or out of it (#555) is written with `baseRevision`, so it never lands on a record changed meanwhile. */
export function changesBin555(entity: EntityName, fields: Fields): boolean {
  return BIN_ENTITIES555.includes(entity) && Object.hasOwn(fields, 'binnedAt117');
}

/** Delivery rules (P-11, #95): written with `baseRevision` like prices, so a second phone never erases them silently. */
export const DELIVERY_RULE_FIELDS = ['shifts', 'zones', 'noDeliveryWeekdays', 'noDeliveryDates'] as const;

export function changesDeliveryRules(entity: EntityName, fields: Fields): boolean {
  return entity === 'setting' && DELIVERY_RULE_FIELDS.some((field) => Object.hasOwn(fields, field));
}

export function isAppendOnly(entity: EntityName): boolean {
  return APPEND_ONLY_ENTITIES.includes(entity);
}

/** E.164 phone (10-data-model §4.4): a 10-digit number gets +52; two clients match only on the full number. */
export function normalizePhone(value: string): string {
  const trimmed = value.trim();
  const digits = trimmed.replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (!trimmed.startsWith('+') && digits.length === 10) return `+52${digits}`;
  if (/^521\d{10}$/.test(digits)) return `+52${digits.slice(3)}`;
  return `+${digits}`;
}

export function formatFolio(deviceCode: string, n: number): string {
  return `${deviceCode}-${String(n).padStart(4, '0')}`;
}

export function folioNumber(folio: string): number | null {
  const match = /-(\d{4,})(?:-[A-Z])?$/.exec(folio);
  return match ? Number(match[1]) : null;
}
