import {
  clone,
  fromRemote,
  opRecordKey,
  recordKey,
  tombstoneKeys,
  type Conflict,
  type FailedOp,
  type LocalRecord,
  type PendingOp,
  type RecordStore,
} from './store';
import { MemoryRecordStore } from './memory-store';
import { agreedOrder117, matchesAgreed117 } from '../domain/booking117';
import { REFUND_NOTE555, refundablePayments555 } from '../domain/bin555';
import { validExtrasCatalog545 } from '../domain/addition-catalog117';
import { localDate } from '../domain/quote';
import { readModelPage117, readSettingPage117 } from '../domain/page117';
import { explicitlyPublishedBouquets118, readPageMeta118 } from '../domain/sidecars118';
import { readBooking117 } from '../domain/booking-fields117';
import {
  CLUB_REDEMPTION_HOLD_REASON,
  ORDERS_CAPABILITY,
  PRESENTATIONS_HOLD_REASON,
  PROTOCOL_VERSION,
  PUSH_BATCH_LIMIT,
  changesPaymentChecks117,
  changesPricing,
  changesPresentations,
  changesShelf541,
  changesDates547,
  changesPage117,
  changesBin555,
  changesDeliveryRules,
  formatFolio,
  isAppendOnly,
  isProtected,
  type EntityName,
  type ErrorBody,
  type Fields,
  type OpResult,
  type Operation,
  type OperationKind,
  type PullResponse,
  type PushRequest,
  type PushResponse,
  type RemoteRecord,
} from './types';
import {
  IMAGE_META_PREFIX,
  IMAGE_QUEUE_META,
  clearedRecords,
  imagesInUse,
  isAnonymized,
  isSettled,
  followsCleared,
  opRecords,
  redactConflict,
  redactFailed,
  referenceImages,
} from './retention';
import { SETTING_ID } from '../domain/seed';
import {
  DISCARD_117_FIELD,
  anonymizeFields,
  changesTrackNew117,
  encodeDiscard117,
  hasDiscard117,
  parseDiscard117,
  readDiscard117,
  validateRecord,
} from '../domain/dictionary';
import { resolveRedemptionRace, type ClubRedemption } from '../domain/club-florece';
import { markDiscardDraft117, withdrawDiscard117 } from '../domain/paired-quote117';
import { readTrack117, trackSwitch117 } from '../domain/tracking117';
import { ORDER_CANCELLED_FIELD118, createOrderMarks118, parseOrderMarks118 } from '../domain/order-marks118';
import { QUOTE_DISCOUNT_ENTITY118 } from '../domain/discount-sidecar118';
import {
  counterSaleQuoteAfter117,
  readCounterSaleMarker117,
  sameFields117,
  type CounterSaleMarkerDraft117,
} from '../domain/counter-quote117';

export class NetworkError extends Error {
  constructor(message = 'Sin internet por ahora.') {
    super(message);
    this.name = 'NetworkError';
  }
}

export class LocalWriteScopeError extends Error {
  constructor() {
    super('Esta sesión ya no puede guardar cambios.');
    this.name = 'LocalWriteScopeError';
  }
}

/** Paused writers whose invalid answer is a recoverable hold: keep the op and its dependents in the outbox. */
const HELD_WRITE_REASONS: ReadonlySet<string> = new Set([
  PRESENTATIONS_HOLD_REASON,
  CLUB_REDEMPTION_HOLD_REASON,
  'page_editor_disabled',
  'client_profile_extensions_disabled',
  'quote_draft_discard_disabled',
]);

export interface TransportResponse<T> {
  status: number;
  body: T | ErrorBody;
}

/** Sends protocol requests. Throws NetworkError when the server cannot be reached or the response is lost. */
export interface Transport {
  push(request: PushRequest): Promise<TransportResponse<PushResponse>>;
  pull(cursor: number, epoch: string, pricingReceipts?: readonly string[]): Promise<TransportResponse<PullResponse>>;
  /** #566 M1(b): the group of merged client cards the server resolved for one client id. */
  clubClientIds?(clientId: string): Promise<TransportResponse<{ clientIds: string[] }>>;
}

export type SyncState = 'synced' | 'offline' | 'backoff' | 'needs_password' | 'revoked' | 'update_required';

export interface SyncReport {
  state: SyncState;
  pushed: number;
  conflicts: number;
  gone: number;
  failed: number;
  pulled: number;
  pending: number;
  epochChanged: boolean;
  /**
   * With state 'revoked': 'device' when the device was revoked, so everything on the phone went, aside included (D-053);
   * 'account' when its account left the allowlist, so only that account's data went and other accounts' work stays
   * aside (D-054).
   */
  revoked?: 'device' | 'account';
  /** With `revoked: 'account'`: 'deleted' when the account was deleted, not removed by an administrator (#557). */
  revokedReason?: 'deleted';
  /** With `state: 'update_required'`: the minimum protocol the server asked for, when it answered with one (#594). */
  minProtocolVersion?: number;
}

/** Durable v1.17 entry hold: only the device identity and, when known, the minimum protocol (#594). No token or personal data. */
export interface UpdateRequiredHold117 {
  deviceId: string;
  deviceCode: string;
  minProtocolVersion?: number;
}

export type PaymentReconcileWrite =
  | { status: 'saved'; op: Operation }
  | { status: 'already_recorded'; record: LocalRecord };

export interface EngineIdentity {
  deviceId: string;
  deviceCode: string;
}

export interface CreateCounterSale117 {
  baseRevision: number;
  deliverNow: boolean;
  marker: CounterSaleMarkerDraft117;
}

/** #635: reversible discard/restore of an own paired v1.17 draft. */
export interface QuoteDraftDiscard117Input {
  /** Stable mark key; restore must repeat it. */
  discardId: string;
  /** Instant written in the mark; defaults to the current UTC instant. */
  discardedAt?: string;
}

/** #635: exact queue/shape of a discard or restore update on a quote. */
export function quoteDiscard117Op117(op: Operation): {
  action: 'discard' | 'restore';
  discardId: string;
  discardedAt: string | null;
} | null {
  if (op.entity !== 'quote' || op.kind !== 'update') return null;
  const keys = Object.keys(op.fields);
  if (keys.length !== 1 || keys[0] !== DISCARD_117_FIELD) return null;
  const value = op.fields[DISCARD_117_FIELD];
  if (value === null) {
    if (typeof op.discardId !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(op.discardId)) return null;
    return { action: 'restore', discardId: op.discardId, discardedAt: null };
  }
  if (typeof value !== 'string') return null;
  const marker = parseDiscard117(value);
  if (marker === null) return null;
  if (op.discardId !== undefined && op.discardId !== marker.discardId) return null;
  return { action: 'discard', discardId: marker.discardId, discardedAt: marker.discardedAt };
}

/** #635: bounded metadata of answered discard/restore ops, newest last. */
export const QUOTE_DISCARD117_OUTCOMES_LIMIT = 16;

export type QuoteDiscard117Outcome = {
  opId: string;
  quoteId: string;
  discardId: string;
  action: 'discard' | 'restore';
  status: 'acknowledged' | 'conflict' | 'failed' | 'gone';
  reason: string | null;
  discardedAt: string | null;
  baseRevision: number | null;
  canonicalRevision: number | null;
};

function quoteDiscard117Outcome117(raw: string | null): QuoteDiscard117Outcome[] {
  if (raw === null) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: QuoteDiscard117Outcome[] = [];
    for (const entry of parsed.slice(-QUOTE_DISCARD117_OUTCOMES_LIMIT)) {
      if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) continue;
      const value = entry as Record<string, unknown>;
      if (typeof value.opId !== 'string' || value.opId.length === 0 || value.opId.length > 128) continue;
      if (typeof value.quoteId !== 'string' || value.quoteId.length === 0 || value.quoteId.length > 128) continue;
      if (typeof value.discardId !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(value.discardId)) continue;
      if (value.action !== 'discard' && value.action !== 'restore') continue;
      if (value.status !== 'acknowledged' && value.status !== 'conflict' && value.status !== 'failed' && value.status !== 'gone') continue;
      if (value.reason !== null && (typeof value.reason !== 'string' || value.reason.length > 200)) continue;
      if (value.discardedAt !== null && (typeof value.discardedAt !== 'string' || value.discardedAt.length > 64)) continue;
      if (value.baseRevision !== null && (typeof value.baseRevision !== 'number' || !Number.isSafeInteger(value.baseRevision) || value.baseRevision < 0)) continue;
      if (value.canonicalRevision !== null && (typeof value.canonicalRevision !== 'number' || !Number.isSafeInteger(value.canonicalRevision) || value.canonicalRevision < 0)) continue;
      out.push({
        opId: value.opId,
        quoteId: value.quoteId,
        discardId: value.discardId,
        action: value.action as QuoteDiscard117Outcome['action'],
        status: value.status as QuoteDiscard117Outcome['status'],
        reason: value.reason as string | null,
        discardedAt: value.discardedAt as string | null,
        baseRevision: value.baseRevision as number | null,
        canonicalRevision: value.canonicalRevision as number | null,
      });
    }
    return out;
  } catch {
    return [];
  }
}

export function readQuoteDiscard117Outcomes117(raw: string | null): QuoteDiscard117Outcome[] {
  return quoteDiscard117Outcome117(raw);
}

export interface ReverseCounterSale117 {
  orderId: string;
  orderPatch: Fields;
  payment: { id: string; fields: Fields };
  quote: { id: string; fields: Fields };
  reason?: string;
  /** Stable operation id for a retried undo attempt (#624). */
  opId?: string;
  /** Revisions captured from the sale ACK; they must still match before queueing the reversal. */
  expectedOrderRevision?: number;
  expectedQuoteRevision?: number;
}

export interface RecoveredRecord {
  entity: EntityName;
  id: string;
  deleted: boolean;
  fields: Fields;
}

function tombstone(entity: EntityName, id: string): LocalRecord {
  return { entity, id, revision: 0, lastOpId: null, updatedBy: null, seq: 0, deleted: true, fields: {} };
}

/** Workshop embedded in a canonical paired v1.17 draft; local transport validation only, never authorization. */
function pairedDraftWorkshop117(fields: Fields): string | null {
  const raw = fields.draft117;
  if (typeof raw !== 'string' || raw.length === 0) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
    const workshop = (parsed as Record<string, unknown>).workshop;
    return typeof workshop === 'string' && workshop.length > 0 ? workshop : null;
  } catch {
    return null;
  }
}

/**
 * A counter sale is only acknowledged when the account confirms the canonical order, its single full payment and
 * the paired draft carrying the matching sale marker. A generic "applied" without those records is not a real ACK.
 */
function counterSaleAckProblem117(op: Operation, result: OpResult): string | null {
  const counterSale = op.counterSale117;
  const initialPayment = op.initialPayment;
  if (!counterSale || !initialPayment || !result.record) return 'missing_counter_sale_ack';
  const order = result.record;
  if (order.entity !== 'order' || order.id !== op.entityId || order.deleted || order.seq <= 0) return 'missing_counter_sale_ack';
  const amount = Number(initialPayment.fields.amountCents);
  if (!Number.isSafeInteger(amount) || amount <= 0) return 'missing_counter_sale_ack';
  const quoteId = String(op.fields.quoteId ?? '');
  const folio = typeof order.fields.folio === 'string' ? order.fields.folio : '';
  if (!quoteId || !folio || order.fields.quoteId !== quoteId || order.fields.origin !== 'propio'
    || order.fields.modality !== 'recoleccion' || Number(order.fields.totalCents) !== amount
    || Number(order.fields.itemsCents) !== amount || Number(order.fields.shippingCents) !== 0) {
    return 'missing_counter_sale_ack';
  }
  const related = result.related ?? [];
  const payment = related.find((record) => record.entity === 'payment' && record.id === initialPayment.id);
  if (!payment || payment.deleted || payment.seq <= 0 || payment.fields.orderId !== op.entityId
    || Number(payment.fields.amountCents) !== amount || payment.fields.method !== initialPayment.fields.method
    || payment.fields.createdAt !== initialPayment.fields.createdAt || payment.fields.createdBy !== initialPayment.fields.createdBy) {
    return 'missing_counter_sale_ack';
  }
  const quote = related.find((record) => record.entity === 'quote' && record.id === quoteId);
  if (!quote || quote.deleted || quote.seq <= 0 || quote.fields.draft117 == null || quote.fields.status !== 'borrador') {
    return 'missing_counter_sale_ack';
  }
  const marker = readCounterSaleMarker117(quote.fields);
  if (!marker || marker.orderId !== op.entityId || marker.paymentId !== initialPayment.id
    || marker.folio !== folio || marker.deliverNow !== counterSale.deliverNow
    || marker.method !== initialPayment.fields.method || marker.amountCents !== amount
    || marker.createdAt !== String(op.fields.createdAt ?? '')) {
    return 'missing_counter_sale_ack';
  }
  return null;
}

/** An undo is only acknowledged when the account confirms the cancelled order, its reversal payment and the restored draft. */
function counterReversalAckProblem117(op: Operation, result: OpResult): string | null {
  const reversal = op.counterReversal117;
  if (!reversal || !result.record) return 'missing_counter_reversal_ack';
  const order = result.record;
  if (order.entity !== 'order' || order.id !== op.entityId || order.deleted || order.seq <= 0 || order.fields.state !== 'cancelado') {
    return 'missing_counter_reversal_ack';
  }
  const related = result.related ?? [];
  const payment = related.find((record) => record.entity === 'payment' && record.id === reversal.payment.id);
  if (!payment || payment.deleted || payment.seq <= 0 || payment.fields.orderId !== op.entityId
    || Number(payment.fields.amountCents) !== Number(reversal.payment.fields.amountCents)
    || payment.fields.reverses !== reversal.payment.fields.reverses
    || payment.fields.method !== reversal.payment.fields.method
    || payment.fields.createdAt !== reversal.payment.fields.createdAt
    || payment.fields.createdBy !== reversal.payment.fields.createdBy) {
    return 'missing_counter_reversal_ack';
  }
  const quote = related.find((record) => record.entity === 'quote' && record.id === reversal.quote.id);
  if (!quote || quote.deleted || quote.seq <= 0 || Object.hasOwn(quote.fields, 'counterSale117')
    || readCounterSaleMarker117(quote.fields) != null || quote.fields.draft117 == null
    || !sameFields117(quote.fields, reversal.quote.fields)) {
    return 'missing_counter_reversal_ack';
  }
  return null;
}

/**
 * #565 p7: a first-visibility companion is only acknowledged when the account confirms both canonical records in the
 * same answer: the visible model as `record` and the global setting carrying the durable marker as `related`.
 */
function pageVisibilityAckProblem117(op: Operation, result: OpResult): string | null {
  const companion = op.pageVisibility117;
  if (!companion) return null;
  const model = result.record;
  if (!model || model.entity !== 'model' || model.id !== op.entityId || model.deleted || model.seq <= 0) {
    return 'missing_page_visibility_ack';
  }
  const modelPage = readModelPage117(model.fields.page117) ?? { visible: false };
  if (modelPage.visible !== companion.visible) return 'missing_page_visibility_ack';
  const setting = (result.related ?? []).find((record) =>
    record.entity === 'setting' && record.id === companion.settingId);
  if (!setting || setting.deleted || setting.seq <= 0
    || setting.fields.page117 !== companion.fields.page117) {
    return 'missing_page_visibility_ack';
  }
  const settingPage = readSettingPage117(setting.fields.page117);
  if (settingPage.published?.bouquets !== true) return 'missing_page_visibility_ack';
  if (companion.pageMeta) {
    const metaRecord = (result.related ?? []).find((record) =>
      record.entity === 'pageMeta118' && record.id === 'global');
    if (!metaRecord || metaRecord.deleted || metaRecord.seq <= 0) return 'missing_page_visibility_ack';
    if (!explicitlyPublishedBouquets118(readPageMeta118(metaRecord.fields))) return 'missing_page_visibility_ack';
  }
  return null;
}

/** The keys in META.recoveredHidden, or none when it is missing or unreadable (P-19). */
export function hiddenKeys(raw: string | null): string[] {
  try {
    const parsed: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((key): key is string => typeof key === 'string') : [];
  } catch {
    return [];
  }
}

export const ORDERS_PAUSED = 'Pedidos está en pausa un momento; tus cotizaciones siguen funcionando';

function isOrderWrite(entity: EntityName): boolean {
  return entity === 'order' || entity === 'orderMarks118' || entity === 'payment' || entity === 'redemption';
}

/** #566: durable, bounded acknowledgements of Club redemptions and undos, bounded to this store's epoch. */
export const CLUB_ACK_117 = 'club-ack-117';
type ClubAck117 = 'applied' | 'duplicate';
const CLUB_ACK_LIMIT_117 = 64;

export const META = {
  epoch: 'epoch',
  cursor: 'cursor',
  folioLocalHigh: 'folioLocalHigh',
  folioServerHigh: 'folioServerHigh',
  syncState: 'syncState',
  lastPullAt: 'lastPullAt',
  recovered: 'recovered',
  /**
   * '1' from a change of copy until a pull reaches its last page (re-revisión 2 nube 262a, m3): until then this phone
   * does not know which of the recovered records the account still has.
   */
  restorePull: 'restorePull',
  /**
   * Keys (`entity:id`) of recovered records she marked «Ya lo capturé» (sync-perdidas, P-19): the copy stays in
   * `recovered`, only the row leaves the list. A later restore that loses the record again shows it again.
   */
  recoveredHidden: 'recoveredHidden',
  restoredPricingOps: 'restoredPricingOps',
  ordersCapability: 'ordersCapability',
  /**
   * #594: linked device held at entry v1.17 after a 426 / protocol_unsupported until a complete compatible sync confirms
   * it (or another identity takes over). Stores only `{ deviceId, deviceCode, minProtocolVersion? }`; offline/backoff
   * and reloads keep it, a compatible full sync removes it, and wipe() clears it with the rest of meta.
   */
  updateRequired117: 'updateRequired117',
  /**
   * #566: small JSON map `opId -> applied | duplicate` of accepted Club redemption and undo operations in this
   * store's current epoch. Only the exact opId and status are stored; an epoch change or wipe invalidates it.
   */
  clubAck117: CLUB_ACK_117,
  /**
   * #635: bounded outcomes (`opId`, `quoteId`, `discardId`, action, status and canonical revision) of answered
   * discard/restore ops. They let a late retry recognize the exact result after the op left the outbox without
   * inferring it from absence or from a mark of another operation; no quote fields or personal data are stored.
   */
  quoteDiscard117Outcomes: 'quoteDiscard117Outcomes',
} as const;

/**
 * Whether dismissing these rejected ops of one record also deletes it: the server does not have it, nothing later is
 * pending, no other notice of the record stays and nothing else names it: a quote or an order never points at an erased client.
 * Prices and quote rules are never erased.
 * The store drops every notice of a deleted record, so a notice the
 * florist kept or has not answered keeps the only copy of it alive (P-07, M1).
 */
export function discardErases(taken: readonly FailedOp[], local: LocalRecord | null, { records, pending, failed, conflicts }: {
  records: readonly LocalRecord[]; pending: readonly PendingOp[]; failed: readonly FailedOp[]; conflicts: readonly Conflict[];
}): boolean {
  if (local === null || local.deleted || taken.length === 0) return false;
  // Prices and quote rules are one record MACA always has; taking its notice away never erases them (P-07, r2-5).
  if (local.entity === 'setting') return false;
  const key = recordKey(local.entity, local.id);
  const ids = new Set(taken.map(({ op }) => op.opId));
  // Ids are unique, so any field that carries this one refers to the record, also inside the lines of a recipe.
  const names = (fields: Fields) => Object.values(fields).some((value) => typeof value === 'string' && value.includes(local.id));
  return taken.every(({ record, reason }) => !record && (local.seq === 0 || reason === 'unknown_record'))
    && ![...pending, ...failed, ...conflicts].some(({ op }) => opRecordKey(op) === key && !ids.has(op.opId))
    && !records.some((other) => !other.deleted && recordKey(other.entity, other.id) !== key && names(other.fields))
    && ![...pending, ...failed].some(({ op }) => opRecordKey(op) !== key && names(op.fields));
}

/** The rejected ops whose record goes when all its notices are dismissed together, each with the fields that would be lost. */
export function erasingNotices({ records, ...traces }: {
  records: readonly LocalRecord[]; pending: readonly PendingOp[]; failed: readonly FailedOp[]; conflicts: readonly Conflict[];
}): Map<string, Fields> {
  return new Map(traces.failed.flatMap(({ op }) => {
    const local = records.find(({ entity, id }) => entity === op.entity && id === op.entityId);
    const all = traces.failed.filter((entry) => opRecordKey(entry.op) === opRecordKey(op));
    return local && discardErases(all, local, { records, ...traces }) ? [[op.opId, local.fields] as const] : [];
  }));
}

/**
 * Local-first engine: every mutation is durable in the store before any network call, sync pushes
 * before it pulls, and each server outcome has one explicit handling path.
 */
export class SyncEngine {
  private serialWork: Promise<unknown> = Promise.resolve();
  private closed: 'retired' | 'revoking' | 'revoked' | null = null;
  private revokedScope: 'device' | 'account' = 'device';
  private revokedReason: 'deleted' | undefined;

  constructor(
    private readonly store: RecordStore,
    private readonly transport: Transport,
    private readonly identity: EngineIdentity,
    private readonly newId: () => string,
  ) {}

  assertWritable(): void {
    if (this.closed !== null) throw new LocalWriteScopeError();
  }

  /** Stops queued writes and waits for an active mutation before the app replaces the local data. */
  async retire(): Promise<void> {
    this.closed ??= 'retired';
    await this.serialWork;
  }

  /** Renews a linked credential between sync passes and preserves the same local queue. */
  renewCredential(renew: () => Promise<void>): Promise<void> {
    return this.serializeMutation(async () => {
      await renew();
      await this.store.setMeta({ [META.syncState]: null });
    });
  }

  async ordersEnabled(): Promise<boolean> {
    return this.identity.deviceCode === 'L0' || (await this.store.getMeta(META.ordersCapability)) === ORDERS_CAPABILITY;
  }

  /** #566 M1(b): the client group from the transport when it offers one; null offline or on an older transport. */
  async clubClientIds(clientId: string): Promise<readonly string[] | null> {
    const call = this.transport.clubClientIds;
    if (typeof call !== 'function') return null;
    try {
      const response = await call.call(this.transport, clientId);
      if (response.status !== 200 || response.body === null || typeof response.body !== 'object') return null;
      const ids = (response.body as { clientIds?: unknown }).clientIds;
      if (!Array.isArray(ids) || ids.some((id) => typeof id !== 'string')) return null;
      return ids.length > 0 ? ids as string[] : null;
    } catch {
      return null;
    }
  }

  private async requireOrders(entity: EntityName): Promise<void> {
    if (isOrderWrite(entity) && !(await this.ordersEnabled())) throw new Error(ORDERS_PAUSED);
  }

  async materialBatch117(
    plan: (records: LocalRecord[]) => Array<{ id: string; create: boolean; fields: Fields }>,
    meta: Record<string, string | null>,
    current: () => boolean,
    expected?: { key: string; value: string | null; allowEmpty?: boolean },
  ): Promise<void> {
    return this.serializeMutation(async () => {
      const save = this.store.saveMaterialBatch117;
      if (!save) throw new Error('Aquí no se pueden pegar filas.');
      for (const key of Object.keys(meta)) {
        if (!key.startsWith('sheet117:')) throw new Error('Meta fuera de alcance.');
      }
      const check = () => {
        this.assertWritable();
        if (!current()) throw new Error('El estado cambió durante el lote.');
      };
      check();
      await this.requireOrders('material');
      const records = await this.store.listRecords();
      if (expected) {
        if (!(expected.key in meta)) throw new Error('La clave esperada no pertenece al lote.');
        const actual = await this.store.getMeta(expected.key);
        check();
        if (actual !== expected.value && !(expected.allowEmpty === true && actual === null)) {
          throw new Error('El borrador cambió durante el lote.');
        }
      }
      const rows = plan(records);
      if (rows.length < 1 || rows.length > 250) throw new Error('Pega entre 1 y 250 filas sin encabezados.');
      const ids = new Set<string>();
      const entries: Array<{ record: LocalRecord; op: Operation }> = [];
      for (const row of rows) {
        if (ids.has(row.id)) throw new Error('Material duplicado en el lote.');
        ids.add(row.id);
        const existing = await this.store.getRecord('material', row.id);
        if (row.create) {
          if (existing) throw new Error('Esto ya estaba guardado.');
          const chain = isProtected('material') ? { baseRevision: 0, prevOpId: null } : {};
          entries.push({
            record: this.localRecord('material', row.id, row.fields),
            op: this.op('material', row.id, 'create', row.fields, chain),
          });
        } else {
          if (!existing || existing.deleted) throw new Error('Esto ya no existe: tu socia lo borró.');
          const presentations = changesPresentations('material', row.fields);
          const chain = isProtected('material') || changesPricing('material', row.fields) || changesDeliveryRules('material', row.fields)
            || presentations
            ? {
                baseRevision: presentations
                  ? await this.pendingChainBaseRevision('material', row.id, existing.revision, changesPresentations)
                  : existing.revision,
                prevOpId: await this.lastPendingOpId('material', row.id),
              }
            : {};
          entries.push({
            record: { ...existing, fields: { ...existing.fields, ...row.fields } },
            op: this.op('material', row.id, 'update', row.fields, chain),
          });
        }
      }
      await save.call(this.store, entries, meta, check);
    });
  }

  async sheetDraft117(
    key: string,
    current: () => boolean,
    write?: { value: string | null; onlyEmpty?: boolean },
  ): Promise<string | null> {
    return this.serializeMutation(async () => {
      if (!key.startsWith('sheet117:')) throw new Error('Meta fuera de alcance.');
      const check = () => {
        this.assertWritable();
        if (!current()) throw new Error('El estado cambió durante el borrador.');
      };
      check();
      if ((await this.store.getMeta(META.syncState)) === 'revoked') {
        throw new Error('La sesión fue revocada.');
      }
      check();
      const actual = await this.store.getMeta(key);
      check();
      if (!write) return actual;
      if (write.onlyEmpty && actual !== null && actual !== '') {
        throw new Error('No se puede reemplazar un borrador no vacío.');
      }
      check();
      await this.store.setMeta({ [key]: write.value });
      return write.value;
    });
  }

  create(entity: EntityName, id: string, fields: Fields, checkBeforeWrite?: () => Promise<void>, checkCommit?: () => void, photos?: ReadonlyMap<string, string>, quoteDiscount?: { fields: Fields }): Promise<Operation> {
    return this.serializeMutation(async () => {
      if (isAppendOnly(entity)) throw new Error('Los pagos se registran con appendPayment.');
      await this.requireOrders(entity);
      if (await this.store.getRecord(entity, id)) throw new Error('Esto ya estaba guardado.');
      if (entity === 'quote' && Object.hasOwn(fields, DISCARD_117_FIELD)) throw new Error('Un borrador no se crea ya descartado.');
      if (checkBeforeWrite) await checkBeforeWrite();
      const op = this.op(entity, id, 'create', fields, isProtected(entity) ? { baseRevision: 0, prevOpId: null } : {});
      let discountCompanion: LocalRecord | null = null;
      if (quoteDiscount !== undefined) {
        if (entity !== 'quote') throw new Error('El descuento solo se guarda con una cotización.');
        const discountFields = quoteDiscount.fields;
        if (discountFields.quoteId !== id || validateRecord(QUOTE_DISCOUNT_ENTITY118, discountFields) !== null) {
          throw new Error('No se pudo guardar el descuento.');
        }
        op.quoteDiscount118 = {
          kind: 'create', baseRevision: 0, prevOpId: null,
          fields: { ...discountFields }, previousFields: null,
        };
        discountCompanion = this.localRecord(QUOTE_DISCOUNT_ENTITY118, id, discountFields);
      }
      const meta = entity === 'quote' && fields.draft117 && photos && photos.size > 0
        ? await this.photoMeta(fields, photos)
        : entity === 'model' && photos && photos.size > 0
          ? await this.photoMeta({ imageKeys: JSON.stringify([fields.photoKey]) }, photos)
          : undefined;
      checkCommit?.();
      await this.store.saveLocalMutation(this.localRecord(entity, id, fields), op, meta, discountCompanion ? [discountCompanion] : undefined);
      return op;
    });
  }

  /** #566: creates the $0 gift order and its redemption in the same local transaction and operation. */
  createRedemptionGift(
    giftId: string,
    fields: Fields,
    redemption: { id: string; kind: 'create' | 'update'; baseRevision?: number; fields: Fields },
  ): Promise<Operation> {
    return this.serializeMutation(async () => {
      await this.requireOrders('order');
      if (await this.store.getRecord('order', giftId)) throw new Error('Este pedido ya estaba guardado.');
      const existing = await this.store.getRecord('redemption', redemption.id);
      if (redemption.kind === 'create' && existing && !existing.deleted) throw new Error('Este canje ya estaba guardado.');
      if (redemption.kind === 'update' && (!existing || existing.deleted)) throw new Error('Este canje ya no existe.');
      const localHigh = Number((await this.store.getMeta(META.folioLocalHigh)) ?? '0');
      const serverHigh = Number((await this.store.getMeta(META.folioServerHigh)) ?? '0');
      const next = Math.max(localHigh, serverHigh) + 1;
      const withFolio: Fields = { ...fields, folio: formatFolio(this.identity.deviceCode, next) };
      if (validateRecord('order', withFolio)) throw new Error('Revisa la fecha, la entrega y los datos del pedido.');
      const fullFields: Fields = redemption.kind === 'update' && existing
        ? {
            ...existing.fields,
            ...redemption.fields,
            ...(existing.fields.createdBy === undefined ? {} : { createdBy: existing.fields.createdBy }),
            ...(existing.fields.createdAt === undefined ? {} : { createdAt: existing.fields.createdAt }),
          }
        : { ...redemption.fields };
      if (validateRecord('redemption', fullFields)) throw new Error('Revisa los datos del canje.');
      const op = this.op('order', giftId, 'create', withFolio, { baseRevision: 0, prevOpId: null });
      op.redemption = {
        id: redemption.id,
        kind: redemption.kind,
        ...(redemption.baseRevision === undefined ? {} : { baseRevision: redemption.baseRevision }),
        fields: fullFields,
      };
      // #566: a create writes its redemption together with the gift. A linked redo keeps the existing (undone)
      // redemption untouched until the ACK; its provisional gift order can be cleaned up by opId if refused.
      // A local unlinked device (L0) has no ACK to wait for: it projects the redone redemption in the same transaction.
      const companions: LocalRecord[] = redemption.kind === 'create'
        ? [this.localRecord('redemption', redemption.id, fullFields)]
        : this.identity.deviceCode === 'L0' && existing
          ? [{ ...existing, fields: fullFields }]
          : [];
      await this.store.saveLocalMutation(this.localRecord('order', giftId, withFolio), op, { [META.folioLocalHigh]: String(next) }, companions);
      return op;
    });
  }

  /** #566: undoes a redemption and cancels its gift order in the same local transaction and operation. */
  undoRedemption(id: string, patch: Fields, giftCancel?: { orderId: string; fields: Fields }): Promise<Operation> {
    return this.serializeMutation(async () => {
      await this.requireOrders('redemption');
      const existing = await this.store.getRecord('redemption', id);
      if (!existing || existing.deleted) throw new Error('Esto ya no existe: tu socia lo borró.');
      const op = this.op('redemption', id, 'update', patch, {
        baseRevision: existing.revision,
        prevOpId: await this.lastPendingOpId('redemption', id),
      });
      // #566: linked devices keep both canonical records untouched until the ACK; the operation carries the patch
      // and the gift cancellation with the revisions read. A local unlinked device (L0) has no server to wait for,
      // so it projects the redemption and cancelled gift in the same local transaction as the op.
      let giftRecord: LocalRecord | null = null;
      if (giftCancel) {
        giftRecord = await this.store.getRecord('order', giftCancel.orderId);
        op.giftCancel = { orderId: giftCancel.orderId, baseRevision: giftRecord?.revision ?? 0, fields: giftCancel.fields };
      }
      if (this.identity.deviceCode === 'L0') {
        const next = { ...existing, fields: { ...existing.fields, ...patch } };
        const companions: LocalRecord[] = giftRecord && giftCancel
          ? [{ ...giftRecord, fields: { ...giftRecord.fields, ...giftCancel.fields } }]
          : [];
        await this.store.saveLocalMutation(next, op, {}, companions);
      } else {
        await this.store.saveLocalMutation(existing, op);
      }
      return op;
    });
  }

  /** Assigns the display folio in the same local transaction that creates the order. */
  createOrder(
    id: string, fields: Fields, counterQuote?: Fields, initialPayment?: Operation['initialPayment'],
    booking?: { workshop: string; current: () => boolean }, counterSale?: CreateCounterSale117,
    bookingClient?: { clientId: string },
  ): Promise<Operation> {
    return this.serializeMutation(async () => {
      await this.requireOrders('order');
      const existing = await this.store.getRecord('order', id);
      // A tombstone left by a refused attempt (stale revision, conflict) does not own the id: the same attempt can retry.
      if (existing && !existing.deleted) throw new Error('Este pedido ya estaba guardado.');
      const quoteId = String(fields.quoteId);
      const existingQuote = await this.store.getRecord('quote', quoteId);
      // #635 pre-handler: a discarded paired draft is inert for Mostrador and Apartar.
      if (existingQuote && hasDiscard117(existingQuote.fields)) throw new Error('Este borrador fue descartado.');
      const pairedDraft = existingQuote?.fields.draft117 != null;
      if (counterSale) {
        if (counterQuote || booking || fields.booking117 != null) throw new Error('Revisa la cotización antes de guardar.');
        if (!existingQuote || existingQuote.deleted || !pairedDraft) throw new Error('Abre un borrador v1.17 propio para vender.');
        const quote = existingQuote.fields;
        if (quote.status !== 'borrador' || quote.entry === 'mostrador'
          || quote.sent117 != null || quote.answer117 != null || quote.sentAt != null || quote.validUntil != null
          || quote.counterSale117 != null) {
          throw new Error('Este borrador ya no está disponible para venta.');
        }
        if (existingQuote.revision !== counterSale.baseRevision) {
          throw new Error('La cotización cambió. Vuelve a abrirla para vender.');
        }
        if (counterSale.marker.orderId !== id || counterSale.marker.paymentId !== initialPayment?.id
          || counterSale.marker.deliverNow !== counterSale.deliverNow) {
          throw new Error('Revisa la venta antes de guardar.');
        }
        const total = quote.finalPriceCents;
        if (typeof total !== 'number' || !Number.isSafeInteger(total) || total <= 0) {
          throw new Error('Revisa el precio de la venta antes de guardarla.');
        }
        if (!initialPayment || Number(initialPayment.fields.amountCents) !== total) {
          throw new Error('Revisa el pago antes de guardar.');
        }
        if (fields.origin !== 'propio' || fields.modality !== 'recoleccion' || Number(fields.shippingCents) !== 0
          || fields.itemsCents !== total || fields.totalCents !== total) {
          throw new Error('Revisa la fecha, la entrega y los datos del pedido.');
        }
      }
      const paired = pairedDraft || fields.booking117 != null || booking != null;
      let agreed: ReturnType<typeof agreedOrder117> = null;
      let bookingQuoteFields: Fields | null = null;
      if (paired && !counterSale) {
        if (!booking || !booking.current()) throw new Error('La reserva ya no está disponible.');
        if (counterQuote) throw new Error('Esta venta ya se guardó.');
        if (!existingQuote || existingQuote.deleted) throw new Error('Esta cotización ya no existe.');
        let quoteFields = existingQuote.fields;
        if (bookingClient) {
          if (existingQuote.fields.draft117 == null || existingQuote.fields.answer117 == null) {
            throw new Error('Revisa la cotización antes de guardar.');
          }
          if (!/^[A-Za-z0-9_-]{1,64}$/.test(bookingClient.clientId)) throw new Error('Revisa la clienta antes de guardar.');
          if (existingQuote.fields.clientId !== bookingClient.clientId) {
            quoteFields = { ...existingQuote.fields, clientId: bookingClient.clientId };
            if (validateRecord('quote', quoteFields)) throw new Error('Revisa la clienta antes de guardar.');
            bookingQuoteFields = quoteFields;
          }
        }
        agreed = agreedOrder117(quoteFields, { workshop: booking.workshop, proposal: quoteId, session: 'local' });
        if (!agreed) throw new Error('Revisa la cotización antes de guardar.');
      }
      const duplicate = (await this.store.listRecords()).some((entry) =>
        entry.entity === 'order' && !entry.deleted && entry.fields.quoteId === quoteId
        && !(counterSale && entry.fields.state === 'cancelado'));
      const reserved = (await this.store.listConflicts()).some(({ op, current }) =>
        op.entity === 'order' && op.kind === 'create' && op.fields.quoteId === quoteId && current?.id !== op.entityId);
      if (duplicate || reserved) throw new Error('Esta cotización ya se convirtió en pedido.');
      if (counterQuote && existingQuote) throw new Error('Esta venta ya se guardó.');
      const localHigh = Number((await this.store.getMeta(META.folioLocalHigh)) ?? '0');
      const serverHigh = Number((await this.store.getMeta(META.folioServerHigh)) ?? '0');
      const agreedFolio = agreed?.folio ?? null;
      const next = agreedFolio != null ? localHigh : Math.max(localHigh, serverHigh) + 1;
      const withFolio: Fields = { ...fields, folio: agreedFolio ?? formatFolio(this.identity.deviceCode, next) };
      let counterSaleQuote: Fields | undefined;
      if (paired && !counterSale) {
        if (!agreed || !matchesAgreed117(withFolio, agreed)) throw new Error('Revisa la reserva antes de guardar.');
        const parsed = readBooking117(withFolio.booking117);
        if (!parsed) throw new Error('Revisa los datos de la reserva.');
        if (parsed.extras && !(await validExtrasCatalog545(parsed.extras, (entity, id) => this.store.getRecord(entity, id), localDate(new Date(String(withFolio.createdAt)))))) throw new Error('Revisa los extras de la reserva.');
        if (withFolio.state !== 'confirmado') throw new Error('El pedido de la reserva debe estar confirmado.');
        const total = Number(withFolio.totalCents);
        if (initialPayment) {
          const amount = Number(initialPayment.fields.amountCents);
          if (!(amount > 0 && amount <= total)) throw new Error('Revisa el pago antes de guardar.');
          if (parsed.paidAt == null) throw new Error('Revisa el pago antes de guardar.');
        } else if (parsed.paidAt != null) {
          throw new Error('Revisa el pago antes de guardar.');
        }
      } else if (counterSale && existingQuote) {
        const marker = { ...counterSale.marker, folio: String(withFolio.folio) };
        counterSaleQuote = counterSaleQuoteAfter117(existingQuote.fields, marker);
        const written = readCounterSaleMarker117(counterSaleQuote);
        const markerProblem = !written
          || written.orderId !== id
          || written.paymentId !== String(initialPayment?.id ?? '')
          || written.folio !== String(withFolio.folio)
          || written.createdAt !== counterSale.marker.createdAt
          || counterSale.marker.createdAt !== fields.createdAt
          || written.deliverNow !== counterSale.deliverNow
          || written.method !== initialPayment?.fields.method
          || written.amountCents !== Number(existingQuote.fields.finalPriceCents);
        if (markerProblem) throw new Error('Revisa la venta antes de guardar.');
      }
      if (validateRecord('order', withFolio) || (counterQuote && validateRecord('quote', counterQuote))
        || (counterSaleQuote && validateRecord('quote', counterSaleQuote))) {
        throw new Error('Revisa la fecha, la entrega y los datos del pedido.');
      }
      const existingPayment = initialPayment ? await this.store.getRecord('payment', initialPayment.id) : null;
      if (initialPayment && (validateRecord('payment', initialPayment.fields)
        || initialPayment.fields.orderId !== id || initialPayment.fields.reverses || initialPayment.fields.replaces || fields.state !== 'confirmado'
        || (existingPayment && !existingPayment.deleted))) {
        throw new Error('Revisa el pago antes de guardar.');
      }
      if (paired && !counterSale && (!booking || !booking.current())) throw new Error('La reserva ya no está disponible.');
      const op = this.op('order', id, 'create', withFolio, { baseRevision: 0, prevOpId: null });
      const companions: LocalRecord[] = [];
      if (counterQuote) {
        op.counterQuote = { fields: counterQuote, baseRevision: 0 };
        companions.push(this.localRecord('quote', quoteId, counterQuote));
      } else if (counterSale && counterSaleQuote && existingQuote) {
        const prevOpId = await this.lastPendingMutationOpId(recordKey('quote', quoteId));
        op.counterSale117 = { fields: counterSaleQuote, baseRevision: existingQuote.revision, prevOpId, deliverNow: counterSale.deliverNow };
        companions.push({ ...existingQuote, fields: counterSaleQuote });
      } else if (bookingClient && bookingQuoteFields && existingQuote) {
        const prevOpId = await this.lastPendingMutationOpId(recordKey('quote', quoteId));
        op.bookingClient117 = {
          clientId: bookingClient.clientId,
          baseRevision: existingQuote.revision,
          prevOpId,
          previousQuoteFields: { ...existingQuote.fields },
        };
        companions.push({ ...existingQuote, fields: bookingQuoteFields });
      }
      if (initialPayment) {
        op.initialPayment = initialPayment;
        companions.push(this.localRecord('payment', initialPayment.id, initialPayment.fields));
      }
      await this.store.saveLocalMutation(this.localRecord('order', id, withFolio), op, agreedFolio != null ? {} : {
        [META.folioLocalHigh]: String(next),
      }, companions);
      return op;
    });
  }

  /**
   * #624: writes the cancellation, the payment reversal and the restored draft in one local transaction and one queued
   * operation, so a failed write leaves none of the three behind and a retry keeps the same operation.
   */
  reverseCounterSale117(input: ReverseCounterSale117): Promise<Operation> {
    return this.serializeMutation(async () => {
      await this.requireOrders('order');
      const order = await this.store.getRecord('order', input.orderId);
      if (!order || order.deleted) throw new Error('Este pedido ya no está disponible.');
      if (input.quote.id !== String(order.fields.quoteId)) throw new Error('Esta cotización ya no está disponible.');
      const quote = await this.store.getRecord('quote', input.quote.id);
      if (!quote || quote.deleted) throw new Error('Esta cotización ya no está disponible.');
      const ackFlow = input.expectedOrderRevision !== undefined || input.expectedQuoteRevision !== undefined;
      if ((input.expectedOrderRevision !== undefined && input.expectedOrderRevision !== order.revision)
        || (input.expectedQuoteRevision !== undefined && input.expectedQuoteRevision !== quote.revision)) {
        throw new Error('La venta o la cotización cambiaron. Revisa el estado antes de deshacer.');
      }
      if (ackFlow) {
        const orderKey = recordKey('order', input.orderId);
        const quoteKey = recordKey('quote', input.quote.id);
        const pending = await this.store.listPending();
        if (pending.some(({ op }) => {
          const keys = mutationKeys(op);
          return keys.includes(orderKey) || keys.includes(quoteKey);
        })) {
          throw new Error('La venta o la cotización cambiaron. Revisa el estado antes de deshacer.');
        }
      }
      if (Object.hasOwn(input.quote.fields, 'counterSale117') || readCounterSaleMarker117(input.quote.fields)) {
        throw new Error('Revisa la cotización antes de deshacer la venta.');
      }
      const existingReversal = await this.store.getRecord('payment', input.payment.id);
      // A tombstone left by a refused reversal attempt does not own the id: the same attempt can retry (#624).
      if (existingReversal && !existingReversal.deleted) throw new Error('Este pago ya estaba guardado.');
      if (input.opId !== undefined && !/^[A-Za-z0-9_-]{1,64}$/.test(input.opId)) {
        throw new Error('No se pudo preparar la reversión de la venta.');
      }
      const orderFields = { ...order.fields, ...input.orderPatch };
      if (validateRecord('order', orderFields)) throw new Error('Revisa el pedido antes de deshacer la venta.');
      if (validateRecord('quote', input.quote.fields)) throw new Error('Revisa la cotización antes de deshacer la venta.');
      if (validateRecord('payment', input.payment.fields)) throw new Error('Revisa el pago antes de deshacer la venta.');
      const built = this.op('order', input.orderId, 'update', input.orderPatch, {
        baseRevision: order.revision,
        prevOpId: ackFlow ? null : await this.lastPendingOpId('order', input.orderId),
      });
      const op = input.opId !== undefined ? { ...built, opId: input.opId } : built;
      const quotePrevOpId = ackFlow ? null : await this.lastPendingMutationOpId(recordKey('quote', input.quote.id));
      op.counterReversal117 = {
        payment: input.payment,
        quote: {
          id: input.quote.id,
          fields: input.quote.fields,
          baseRevision: quote.revision,
          prevOpId: quotePrevOpId,
        },
        ...(input.reason ? { reason: input.reason } : {}),
        previousQuoteFields: { ...quote.fields },
        previousOrderFields: { ...order.fields },
      };
      // Retrying with the same attempt opId replaces its earlier rejected notice instead of queueing a second reversal.
      const previousFailed = (await this.store.listFailed()).find((entry) =>
        entry.op.opId === op.opId && entry.op.counterReversal117 !== undefined && entry.op.entityId === input.orderId);
      if (previousFailed) await this.store.discardFailed(previousFailed.op.opId, null);
      await this.store.saveLocalMutation(
        { ...order, fields: orderFields },
        op,
        {},
        [
          { ...quote, fields: input.quote.fields },
          this.localRecord('payment', input.payment.id, input.payment.fields),
        ],
      );
      return op;
    });
  }

  async reserveQuoteFolio117(scope: string, proposal: string, version: string, current: () => boolean): Promise<string> {
    if (typeof scope !== 'string' || scope.length === 0 ||
        typeof proposal !== 'string' || proposal.length === 0 ||
        typeof version !== 'string' || version.length === 0) {
      throw new Error('Datos de reserva de folio inválidos.');
    }
    const device = String(this.identity.deviceCode);
    if (!/^D\d{1,9}$/.test(device)) {
      throw new Error('No se pudo validar el código para el folio.');
    }
    return this.serializeMutation(async () => {
      if (!current()) throw new Error('La reserva de folio ya no está vigente.');
      const raw = await this.store.getMeta('quoteReservation117');
      let lastScope: string | null = null;
      let lastProposal: string | null = null;
      let lastVersion: string | null = null;
      let lastFolio: string | null = null;
      if (raw !== undefined && raw !== null) {
        if (typeof raw !== 'string') throw new Error('Reserva de folio corrupta.');
        let parsed: unknown;
        try {
          parsed = JSON.parse(raw) as unknown;
        } catch {
          throw new Error('Reserva de folio corrupta.');
        }
        if (!Array.isArray(parsed) || parsed.length !== 4) throw new Error('Reserva de folio corrupta.');
        const a = parsed[0];
        const b = parsed[1];
        const c = parsed[2];
        const d = parsed[3];
        if (typeof a !== 'string' || a.length === 0 ||
            typeof b !== 'string' || b.length === 0 ||
            typeof c !== 'string' || c.length === 0 ||
            typeof d !== 'string' || d.length === 0) {
          throw new Error('Reserva de folio corrupta.');
        }
        lastScope = a;
        lastProposal = b;
        lastVersion = c;
        lastFolio = d;
      }
      if (lastScope === scope && lastProposal === proposal && lastVersion === version && lastFolio !== null) {
        if (!/^D\d{1,9}-\d{4,9}$/.test(lastFolio) ||
            !lastFolio.startsWith(`${device}-`) ||
            Number(lastFolio.slice(lastFolio.indexOf('-') + 1)) <= 0) {
          throw new Error('Este folio se reservó en otro equipo.');
        }
        if (!current()) throw new Error('La reserva de folio ya no está vigente.');
        return lastFolio;
      }
      const localHigh = Number((await this.store.getMeta(META.folioLocalHigh)) ?? '0');
      const serverHigh = Number((await this.store.getMeta(META.folioServerHigh)) ?? '0');
      if (!Number.isSafeInteger(localHigh) || localHigh < 0 || localHigh > 999999999 ||
          !Number.isSafeInteger(serverHigh) || serverHigh < 0 || serverHigh > 999999999) {
        throw new Error('Contador de folios corrupto.');
      }
      const next = Math.max(localHigh, serverHigh) + 1;
      if (!Number.isSafeInteger(next) || next < 1 || next > 999999999) {
        throw new Error('No hay folios disponibles.');
      }
      if (!current()) throw new Error('La reserva de folio ya no está vigente.');
      const folio = formatFolio(device, next);
      await this.store.setMeta({
        [META.folioLocalHigh]: String(next),
        quoteReservation117: JSON.stringify([scope, proposal, version, folio]),
      });
      return folio;
    });
  }


  async readQuoteBase117(id: string): Promise<{ record: LocalRecord | null; pending: string | null }> {
    return this.serializeMutation(async () => {
      const record = await this.store.getRecord('quote', id);
      const pending = await this.lastPendingOpId('quote', id);
      return { record, pending };
    });
  }

  update(entity: EntityName, id: string, patch: Fields, checkCurrent?: (existing: LocalRecord, pending?: string | null) => void, photos?: ReadonlyMap<string, string>, beforeCommit?: () => Promise<void>, quoteDiscount?: { fields: Fields }): Promise<Operation> {
    return this.updateWith(entity, id, patch, checkCurrent, photos, beforeCommit, undefined, true, undefined, undefined, undefined, quoteDiscount);
  }

  /**
   * #635: queues the reversible discard mark as an exclusive discard117 patch keyed by discardId. The revision is the
   * exact one seen in confirmation or in the discard ACK: it is checked against the current record and never adopted.
   */
  async discardQuoteDraft117(
    quoteId: string,
    input: QuoteDraftDiscard117Input | string,
    expectedRevision: number,
  ): Promise<Operation> {
    const mark: QuoteDraftDiscard117Input = typeof input === 'string'
      ? { discardId: input, discardedAt: new Date().toISOString() }
      : {
          discardId: input.discardId,
          ...(input.discardedAt !== undefined
            ? { discardedAt: input.discardedAt }
            : { discardedAt: new Date().toISOString() }),
        };
    const encoded = encodeDiscard117({ discardId: mark.discardId, discardedAt: String(mark.discardedAt) });
    if (encoded === null) throw new Error('No se pudo preparar el descarte.');
    return this.updateWith(
      'quote', quoteId, { [DISCARD_117_FIELD]: encoded },
      undefined, undefined, undefined, undefined, true, undefined, expectedRevision,
    );
  }

  /** #635 alias matching the domain helper naming. */
  discardDraft117(
    quoteId: string,
    input: QuoteDraftDiscard117Input | string,
    expectedRevision: number,
  ): Promise<Operation> {
    return this.discardQuoteDraft117(quoteId, input, expectedRevision);
  }

  /**
   * #635: removes the mark only while its discardId still matches the stored one and on the exact revision seen in the
   * discard ACK; it never adopts a newer current revision nor chains on pending work.
   */
  restoreQuoteDraft117(quoteId: string, discardId: string, expectedRevision: number): Promise<Operation> {
    return this.updateWith(
      'quote', quoteId, { [DISCARD_117_FIELD]: null },
      (existing) => {
        const marker = readDiscard117(existing.fields);
        if (marker === null || marker.discardId !== discardId) {
          throw new Error('El descarte cambió. Vuelve a abrir la cotización.');
        }
      },
      undefined, undefined, undefined, true, undefined, expectedRevision,
    );
  }

  /** #635 alias matching the restore action. */
  restoreDraft117(quoteId: string, discardId: string, expectedRevision: number): Promise<Operation> {
    return this.restoreQuoteDraft117(quoteId, discardId, expectedRevision);
  }

  /**
   * Deshacer of a move to the bin (#555): the write names the operation that moved the record as its predecessor, also
   * when that operation already reached the server, so the server accepts it from this phone only while nothing else
   * was written in between.
   */
  undoAfter555(entity: EntityName, id: string, patch: Fields, prevOpId: string, checkCurrent?: (existing: LocalRecord, pending?: string | null) => void): Promise<Operation> {
    return this.updateWith(entity, id, patch, checkCurrent, undefined, undefined, prevOpId);
  }

  /**
   * #648: cancels an order and writes its `orderMarks118` cancellation sidecar in the same local transaction and
   * operation. The Worker repeats the companion write in the same D1 batch, so no cancelled v1.18 order is ever left
   * without its mark (legacy Papelera classification) if the app closes or the response is lost.
   */
  cancelOrderWithMark118(
    id: string,
    patch: Fields,
    mark: { createdBy: string; createdAt: string },
    checkCurrent?: (existing: LocalRecord, pending?: string | null) => void,
    beforeCommit?: () => Promise<void>,
  ): Promise<Operation> {
    return this.updateWith(
      'order', id, patch, checkCurrent, undefined, beforeCommit, undefined, true, undefined, undefined, mark,
    );
  }

  /**
   * Queues the real update that reactivates a cancelled order (#555) without projecting its patch on the visible record:
   * the order keeps showing as cancelled in Agenda and the bin until the server answers with the canonical record. A
   * conflict or rejection keeps that canonical record. A local phone without an account has no server to answer, so
   * its local write is applied at once. A refund reactivation carries the atomic payload the Worker applies in the
   * same batch: its expected revision is the one read, never chained on a previous op.
   */
  queueReactivation555(
    id: string,
    patch: Fields,
    checkCurrent?: (existing: LocalRecord, pending?: string | null) => void,
    reactivateRefund117?: Operation['reactivateRefund117'],
  ): Promise<Operation> {
    return this.updateWith(
      'order', id, patch, checkCurrent, undefined, undefined, undefined,
      this.identity.deviceCode === 'L0', reactivateRefund117,
    );
  }

  private updateWith(
    entity: EntityName,
    id: string,
    patch: Fields,
    checkCurrent?: (existing: LocalRecord, pending?: string | null) => void,
    photos?: ReadonlyMap<string, string>,
    beforeCommit?: () => Promise<void>,
    prevOverride?: string,
    project = true,
    reactivateRefund117?: Operation['reactivateRefund117'],
    discardExpectedRevision117?: number,
    cancelMark?: { createdBy: string; createdAt: string },
    quoteDiscountWrite?: { fields: Fields },
  ): Promise<Operation> {
    return this.serializeMutation(async () => {
      if (isAppendOnly(entity)) throw new Error('Un pago no se edita: se registra una reversa.');
      await this.requireOrders(entity);
      const existing = await this.store.getRecord(entity, id);
      if (!existing || existing.deleted) throw new Error('Esto ya no existe: tu socia lo borró.');
      // #635: discard/restore travels as an exclusive discard117 patch with the mark key; old edits never touch a marked draft.
      const discardPatch117 = entity === 'quote' && Object.hasOwn(patch, DISCARD_117_FIELD);
      let discardBaseRevision117: number | null = null;
      if (discardPatch117) {
        if (!Number.isSafeInteger(discardExpectedRevision117) || (discardExpectedRevision117 as number) < 0) {
          throw new Error('Revisa el borrador antes de descartarlo.');
        }
        const expectedRevision = discardExpectedRevision117 as number;
        if (existing.revision !== expectedRevision) {
          throw new Error('El descarte cambió. Vuelve a abrir la cotización.');
        }
        const quoteKey = recordKey('quote', id);
        if ((await this.store.listPending()).some(({ op }) =>
          mutationKeys(op).includes(quoteKey)
          || (op.entity === 'order' && op.kind === 'create' && op.fields.quoteId === id))) {
          throw new Error('La cotización tiene cambios pendientes. Vuelve a intentarlo cuando se sincronice.');
        }
        discardBaseRevision117 = expectedRevision;
      }
      if (discardPatch117 && Object.keys(patch).length !== 1) throw new Error('Revisa el borrador antes de descartarlo.');
      if (discardPatch117 && hasDiscard117(existing.fields)
        && !(patch[DISCARD_117_FIELD] === null)) throw new Error('Este borrador ya está descartado.');
      if (entity === 'quote' && hasDiscard117(existing.fields)
        && !(discardPatch117 && patch[DISCARD_117_FIELD] === null)) throw new Error('Este borrador fue descartado.');
      let quoteDiscardId117: string | null = null;
      let quoteDiscardFields117: Fields | null = null;
      if (discardPatch117) {
        const value = patch[DISCARD_117_FIELD];
        const workshop = pairedDraftWorkshop117(existing.fields);
        if (workshop === null) throw new Error('Esta cotización no es un borrador pareado.');
        const owner = { workshop, proposal: id, session: 'local' };
        if (typeof value === 'string') {
          const marker = parseDiscard117(value);
          if (marker === null || encodeDiscard117({ discardId: marker.discardId, discardedAt: marker.discardedAt }) !== value) {
            throw new Error('No se pudo preparar el descarte.');
          }
          const marked = markDiscardDraft117(existing.fields, owner, {
            discardId: marker.discardId,
            discardedAt: marker.discardedAt,
          });
          if (marked === null) throw new Error('Esta cotización no es un borrador pareado.');
          quoteDiscardId117 = marker.discardId;
          quoteDiscardFields117 = marked;
        } else if (value === null) {
          const marker = readDiscard117(existing.fields);
          if (marker === null) throw new Error('Este borrador no está descartado.');
          const stripped = withdrawDiscard117(existing.fields, owner);
          if (stripped === null) throw new Error('Esta cotización no es un borrador pareado.');
          quoteDiscardId117 = marker.discardId;
          quoteDiscardFields117 = stripped;
        } else {
          throw new Error('No se pudo preparar el descarte.');
        }
      }
      const presentations = changesPresentations(entity, patch);
      const pureSettingShelf = entity === 'setting' && id === SETTING_ID
        && Object.keys(patch).length === 1 && Object.hasOwn(patch, 'shelf117');
      const chain = discardBaseRevision117 !== null
        ? { baseRevision: discardBaseRevision117, prevOpId: null }
        : prevOverride !== undefined
          ? { baseRevision: existing.revision, prevOpId: prevOverride }
          : reactivateRefund117 !== undefined
            ? { baseRevision: existing.revision, prevOpId: null }
            : isProtected(entity) || changesPricing(entity, patch) || changesDeliveryRules(entity, patch)
              || changesShelf541(entity, patch) || changesPaymentChecks117(entity, patch) || changesDates547(entity, patch)
              || changesBin555(entity, patch) || changesPage117(entity, patch) || presentations || changesTrackNew117(entity, patch)
            ? {
                baseRevision: presentations
                  ? await this.pendingChainBaseRevision(entity, id, existing.revision, changesPresentations)
                  : pureSettingShelf
                    ? await this.pendingChainBaseRevision(entity, id, existing.revision, changesShelf541)
                    : existing.revision,
                prevOpId: await this.lastPendingOpId(entity, id, changesShelf541(entity, patch)),
              }
            : {};
      const op = this.op(entity, id, 'update', patch, chain);
      if (discardPatch117 && quoteDiscardId117 !== null) op.discardId = quoteDiscardId117;
      let discountCompanionRecord: LocalRecord | null = null;
      if (quoteDiscountWrite !== undefined) {
        if (entity !== 'quote') throw new Error('El descuento solo se guarda con una cotización.');
        const discountFields = quoteDiscountWrite.fields;
        if (discountFields.quoteId !== id || validateRecord(QUOTE_DISCOUNT_ENTITY118, discountFields) !== null) {
          throw new Error('No se pudo guardar el descuento.');
        }
        const existingDiscount = await this.store.getRecord(QUOTE_DISCOUNT_ENTITY118, id);
        if (existingDiscount && !existingDiscount.deleted) {
          const pendingDiscount = await this.lastPendingMutationOpId(recordKey(QUOTE_DISCOUNT_ENTITY118, id));
          op.quoteDiscount118 = {
            kind: 'update',
            baseRevision: existingDiscount.revision > 0 ? existingDiscount.revision : 1,
            prevOpId: pendingDiscount,
            fields: { ...discountFields },
            previousFields: { ...existingDiscount.fields },
          };
          discountCompanionRecord = { ...existingDiscount, fields: { ...discountFields } };
        } else {
          op.quoteDiscount118 = {
            kind: 'create', baseRevision: 0, prevOpId: null,
            fields: { ...discountFields }, previousFields: null,
          };
          discountCompanionRecord = this.localRecord(QUOTE_DISCOUNT_ENTITY118, id, discountFields);
        }
      }
      if (reactivateRefund117 !== undefined) {
        op.reactivateRefund117 = {
          confirmedCents: reactivateRefund117.confirmedCents,
          reversals: reactivateRefund117.reversals.map(({ paymentId, reversalId }) => ({ paymentId, reversalId })),
          effectiveDate: reactivateRefund117.effectiveDate,
        };
      }
      let cancelCompanionRecord: LocalRecord | null = null;
      if (cancelMark) {
        if (entity !== 'order' || patch.state !== 'cancelado' || typeof patch.cancelledAt !== 'string'
          || !Number.isFinite(Date.parse(patch.cancelledAt))) {
          throw new Error('No se pudo preparar la cancelación.');
        }
        const value = patch.cancelledAt;
        const existingMark = await this.store.getRecord('orderMarks118', id);
        if (existingMark && !existingMark.deleted) {
          if (!parseOrderMarks118(existingMark.fields, id)) throw new Error('No se pudo preparar la cancelación.');
          const prevOpId = await this.lastPendingOpId('orderMarks118', id);
          op.orderCancel118 = {
            kind: 'update',
            fields: { [ORDER_CANCELLED_FIELD118]: value },
            baseRevision: existingMark.revision,
            prevOpId,
            previousFields: { ...existingMark.fields },
          };
          cancelCompanionRecord = { ...existingMark, fields: { ...existingMark.fields, [ORDER_CANCELLED_FIELD118]: value } };
        } else {
          const fields = createOrderMarks118(id, cancelMark.createdBy, cancelMark.createdAt, { cancelledAt118: value });
          op.orderCancel118 = { kind: 'create', fields, baseRevision: 0, prevOpId: null, previousFields: null };
          cancelCompanionRecord = this.localRecord('orderMarks118', id, fields);
        }
      }
      let meta: Record<string, string | null> = {};
      const nextFields: Fields = quoteDiscardFields117 ?? { ...existing.fields, ...patch };
      // #560: turning tracking back on locally invalidates the previous activation's code; only a new Worker ACK brings the next one.
      if (project && entity === 'order' && patch.track117 !== undefined
        && trackSwitch117(readTrack117(existing.fields.track117), readTrack117(patch.track117)) === 'enciende') {
        delete nextFields.trackCode117;
        delete nextFields.trackSince117;
      }
      const next = project
        ? { ...existing, fields: nextFields }
        : { ...existing, fields: { ...existing.fields } };
      if (entity === 'quote' && existing.fields.draft117 != null && patch.imageKeys !== undefined) {
        const oldImages = new Set([...referenceImages(existing.fields)]);
        const newImages = new Set([...referenceImages(next.fields)]);
        if ([...oldImages].some((key) => !newImages.has(key))) meta = await this.personalTraces([next]);
      }
      if (entity === 'quote' && next.fields.draft117 && photos && photos.size > 0) {
        meta = { ...meta, ...(await this.photoMeta(next.fields, photos, meta[IMAGE_QUEUE_META])) };
      } else if (entity === 'model' && photos && photos.size > 0) {
        meta = { ...meta, ...(await this.photoMeta({ imageKeys: JSON.stringify([next.fields.photoKey]) }, photos)) };
      }
      if (entity === 'quote' && existing.fields.sent117 != null
        && (await this.store.listRecords()).some((entry) => entry.entity === 'order' && entry.fields.quoteId === id)) {
        throw new Error('Esta cotización ya tiene un pedido y no se puede editar.');
      }
      if (beforeCommit) await beforeCommit();
      if (reactivateRefund117 !== undefined && project) {
        const entries = await this.localReactivationEntries117(id, existing, patch, next, op, reactivateRefund117);
        const save = this.store.saveBatch117;
        if (save) {
          const check = () => {
            this.assertWritable();
            checkCurrent?.(existing, op.prevOpId ?? null);
          };
          check();
          await save.call(this.store, entries, meta, check);
          return op;
        }
        if (reactivateRefund117.reversals.length > 0) throw new Error('Aquí no se pueden guardar varios cambios.');
        checkCurrent?.(existing, op.prevOpId ?? null);
        await this.store.saveLocalMutation(next, op, meta);
        return op;
      }
      checkCurrent?.(existing, op.prevOpId ?? null);
      const mutationCompanions = [cancelCompanionRecord, discountCompanionRecord].filter((entry): entry is LocalRecord => entry !== null);
      await this.store.saveLocalMutation(next, op, meta, mutationCompanions.length > 0 ? mutationCompanions : undefined);
      return op;
    });
  }

  /**
   * Local guest (#555): without a server the reactivation and the reversals of the confirmed refund snapshot land
   * together in one transaction, exactly as the Worker would write them. The order operation keeps the same snapshot;
   * when this work is copied to an account, sync sends the atomic operation and suppresses its materialized reversals so
   * they are never applied twice.
   */
  private async localReactivationEntries117(
    orderId: string,
    existing: LocalRecord,
    patch: Fields,
    next: LocalRecord,
    orderOp: Operation,
    payload: NonNullable<Operation['reactivateRefund117']>,
  ): Promise<Array<{ record: LocalRecord; op: Operation }>> {
    const records = await this.store.listRecords();
    const payments = records.flatMap(({ entity, id, deleted, fields }) => {
      if (entity !== 'payment' || deleted || validateRecord('payment', fields)) return [];
      return [{
        id,
        orderId: String(fields.orderId),
        amountCents: Number(fields.amountCents),
        method: String(fields.method),
        reverses: typeof fields.reverses === 'string' ? fields.reverses : null,
        replaces: typeof fields.replaces === 'string' ? fields.replaces : null,
      }];
    });
    const effective = refundablePayments555(orderId, payments);
    const effectiveById = new Map(effective.map((payment) => [payment.id, payment] as const));
    let history: unknown = null;
    try {
      const parsed = JSON.parse(String(patch.stateHistory ?? '[]')) as unknown;
      history = Array.isArray(parsed) ? parsed[parsed.length - 1] : null;
    } catch {
      history = null;
    }
    const stamped = history && typeof history === 'object' ? history as { at?: unknown; by?: unknown } : null;
    const createdAt = stamped && typeof stamped.at === 'string'
      ? stamped.at
      : String(existing.fields.cancelledAt ?? new Date().toISOString());
    const createdBy = stamped && typeof stamped.by === 'string'
      ? stamped.by
      : String(existing.fields.createdBy ?? this.identity.deviceCode);
    const seenPayments = new Set<string>();
    const seenReversals = new Set<string>();
    let total = 0;
    const entries: Array<{ record: LocalRecord; op: Operation }> = [];
    for (const { paymentId, reversalId } of payload.reversals) {
      const original = effectiveById.get(paymentId);
      if (!paymentId || !reversalId || paymentId === reversalId || !original
        || seenPayments.has(paymentId) || seenReversals.has(reversalId)
        || records.some((record) => record.entity === 'payment' && record.id === reversalId)) {
        throw new Error('Los pagos de este pedido cambiaron. Vuelve a intentarlo.');
      }
      if (!original.method) throw new Error('Los pagos de este pedido cambiaron. Vuelve a intentarlo.');
      seenPayments.add(paymentId);
      seenReversals.add(reversalId);
      total += original.amountCents;
      const fields: Fields = {
        orderId,
        amountCents: -original.amountCents,
        method: original.method,
        effectiveDate: payload.effectiveDate,
        reverses: paymentId,
        note: REFUND_NOTE555,
        createdAt,
        createdBy,
      };
      entries.push({
        record: this.localRecord('payment', reversalId, fields),
        op: this.op('payment', reversalId, 'append', fields),
      });
    }
    if (total !== payload.confirmedCents || seenPayments.size !== effective.length) {
      throw new Error('Los pagos de este pedido cambiaron. Vuelve a intentarlo.');
    }
    entries.push({ record: next, op: orderOp });
    return entries;
  }

  private async photoMeta(fields: Fields, photos: ReadonlyMap<string, string>, queueOverride?: string | null): Promise<Record<string, string | null>> {
    if (photos.size > 2) throw new Error('Demasiadas imágenes adjuntas.');
    const allowed = new Set(referenceImages(fields));
    const validated: Array<[string, string]> = [];
    for (const [key, value] of photos) {
      if (!/^[0-9a-f]{32}$/.test(key) || !allowed.has(key)) throw new Error('Imagen adjunta inválida.');
      if (typeof value !== 'string') throw new Error('Imagen adjunta inválida.');
      const semi = value.indexOf(';');
      const mime = semi < 0 ? '' : value.slice(0, semi);
      const raw = semi < 0 ? '' : value.slice(semi + 1);
      if (mime !== 'image/jpeg' && mime !== 'image/png' && mime !== 'image/webp') throw new Error('Imagen adjunta inválida.');
      if (raw.length === 0 || raw.length % 4 !== 0 || raw.length > 546136 || !/^[A-Za-z0-9+/]+={0,2}$/.test(raw)) {
        throw new Error('Imagen adjunta inválida.');
      }
      const padding = raw.endsWith('==') ? 2 : raw.endsWith('=') ? 1 : 0;
      if ((raw.length / 4) * 3 - padding > 400 * 1024) throw new Error('Imagen adjunta demasiado grande.');
      validated.push([key, value]);
    }
    const rawQueue = queueOverride !== undefined ? queueOverride : await this.store.getMeta(IMAGE_QUEUE_META);
    let pending = new Set<string>();
    if (rawQueue != null) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawQueue);
      } catch {
        throw new Error('Cola de imágenes inválida.');
      }
      if (!Array.isArray(parsed) || parsed.some((key) => typeof key !== 'string')) throw new Error('Cola de imágenes inválida.');
      pending = new Set<string>(parsed as string[]);
    }
    const meta: Record<string, string | null> = {};
    for (const [key, value] of validated) {
      const metaKey = IMAGE_META_PREFIX + key;
      const prior = await this.store.getMeta(metaKey);
      if (prior != null && prior !== value) throw new Error('La imagen ya existe con otro contenido.');
      meta[metaKey] = value;
      pending.add(key);
    }
    meta[IMAGE_QUEUE_META] = JSON.stringify([...pending]);
    return meta;
  }

  remove(entity: EntityName, id: string): Promise<Operation> {
    return this.serializeMutation(async () => {
      if (isAppendOnly(entity)) throw new Error('Un pago no se borra: se registra una reversa.');
      await this.requireOrders(entity);
      const existing = await this.store.getRecord(entity, id);
      if (!existing || existing.deleted) throw new Error('Esto ya no existe: tu socia lo borró.');
      if (entity === 'quote' && existing.fields.draft117 != null) {
        throw new Error('Esta cotización ya tiene borrador de reserva: no se puede borrar.');
      }
      // A quote or an order never points at an erased client (sync-perdidas, m5).
      if (entity === 'client') {
        const names = (fields: Fields) => fields.clientId === id;
        const inOp = (op: Operation) => op.entity !== 'client' && (names(op.fields) || Boolean(op.counterQuote && names(op.counterQuote.fields)));
        const recovered = JSON.parse((await this.store.getMeta(META.recovered)) ?? '[]') as RecoveredRecord[];
        // Also what waits for review (rejected, in conflict) or to be captured again after a restore: it may still be saved.
        const used = (await this.store.listRecords()).some((record) => !record.deleted && record.entity !== 'client' && names(record.fields))
          || (await this.store.listPending()).some(({ op }) => inOp(op))
          || (await this.store.listFailed()).some(({ op }) => inOp(op))
          || (await this.store.listConflicts()).some(({ op }) => inOp(op))
          || recovered.some((entry) => !entry.deleted && entry.entity !== 'client' && names(entry.fields));
        if (used) throw new Error('Esta clienta tiene cotizaciones o pedidos; no se puede borrar.');
      }
      const op = this.op(entity, id, 'delete', {});
      // The copy kept in "recuperados" and its reference images go in the same transaction as the deletion (D-019).
      const deleted = { ...existing, deleted: true, fields: {} };
      await this.store.saveLocalMutation(deleted, op, await this.personalTraces([deleted]));
      return op;
    });
  }

  /** Payments are append-only: a reversal sets `reverses` and a date correction sets `replaces` on a new positive entry. */
  appendPayment(id: string, fields: Fields, check?: () => Promise<void>): Promise<Operation> {
    return this.serializeMutation(async () => {
      await this.requireOrders('payment');
      if (await this.store.getRecord('payment', id)) throw new Error(`El pago ${id} ya existe.`);
      await check?.();
      const op = this.op('payment', id, 'append', fields);
      await this.store.saveLocalMutation(this.localRecord('payment', id, fields), op);
      return op;
    });
  }

  /**
   * Appends one payment and updates its order in a single transaction (voiding and date correction keep the
   * reversal/replacement and the review trace together, so a failed write leaves neither behind).
   */
  appendPaymentWithOrder117(
    paymentId: string,
    paymentFields: Fields,
    orderId: string,
    orderPatch: Fields,
    check?: () => Promise<void>,
  ): Promise<void> {
    return this.serializeMutation(async () => {
      await this.requireOrders('payment');
      if (await this.store.getRecord('payment', paymentId)) throw new Error(`El pago ${paymentId} ya existe.`);
      const order = await this.store.getRecord('order', orderId);
      if (!order || order.deleted) throw new Error('Este pedido ya no está disponible.');
      if (check) await check();
      const paymentOp = this.op('payment', paymentId, 'append', paymentFields);
      const orderOp = this.op('order', orderId, 'update', orderPatch, {
        baseRevision: order.revision,
        prevOpId: await this.lastPendingOpId('order', orderId),
      });
      const entries: Array<{ record: LocalRecord; op: Operation }> = [
        { record: this.localRecord('payment', paymentId, paymentFields), op: paymentOp },
        { record: { ...order, fields: { ...order.fields, ...orderPatch } }, op: orderOp },
      ];
      const save = this.store.saveBatch117;
      if (save) {
        await save.call(this.store, entries, {}, () => this.assertWritable());
        return;
      }
      // Adapters without a multi-record transaction preserve the same two queued operations one after the other.
      for (const entry of entries) await this.store.saveLocalMutation(entry.record, entry.op);
    });
  }

  /** Checks canonical payment records and appends inside the same mutation lock as sync pulls. */
  reconcilePaymentWrite(
    candidateIds: readonly string[],
    fallbackId: string,
    buildFields: () => Promise<Fields> | Fields,
  ): Promise<PaymentReconcileWrite> {
    return this.serializeMutation(async () => {
      for (const candidate of candidateIds) {
        const existing = await this.store.getRecord('payment', candidate);
        if (existing && !existing.deleted) return { status: 'already_recorded', record: existing };
      }
      await this.requireOrders('payment');
      const fields = await buildFields();
      const primary = candidateIds[0] ?? fallbackId;
      const existingPrimary = await this.store.getRecord('payment', primary);
      const targetId = existingPrimary ? fallbackId : primary;
      if (await this.store.getRecord('payment', targetId)) {
        throw new Error(`El pago ${targetId} ya existe.`);
      }
      const op = this.op('payment', targetId, 'append', fields);
      await this.store.saveLocalMutation(this.localRecord('payment', targetId, fields), op);
      return { status: 'saved', op };
    });
  }

  /** The server keeps the older client record, aliases the other one and tombstones it. */
  acceptMerge(clientId: string, otherClientId: string): Promise<Operation> {
    return this.serializeMutation(async () => {
      const existing = await this.store.getRecord('client', clientId);
      if (!existing || existing.deleted) throw new Error(`El cliente ${clientId} no existe.`);
      const op = this.op('client', clientId, 'accept_merge', { otherClientId });
      await this.store.saveLocalMutation(existing, op);
      return op;
    });
  }

  sync(): Promise<SyncReport> {
    return this.serialize(() => this.syncInternal(false));
  }
  withImageQueue(work: () => Promise<void>): Promise<void> {
    return this.serializeMutation(work);
  }
  /**
   * Runs a read-modify-write of the restore-lost list (META.recovered and META.recoveredHidden) in the engine's queue,
   * so a sync that changes epoch cannot interleave with it (sync-perdidas, P-19).
   */
  withRecoveredList<T>(work: () => Promise<T>): Promise<T> {
    // Like any write: once the app retires this engine for another account, the list is no longer hers to change.
    return this.serialize(async () => {
      this.assertWritable();
      return work();
    });
  }

  /**
   * The user dismisses one or more ops of a record that the server rejected as invalid. The local view already took the server
   * state when the rejection arrived, and later pulls keep it current, so it is never restored from
   * the rejection (an older copy; review N2). A record the server does not have becomes a local
   * tombstone, only when every notice of it goes together (`discardErases`). When later ops of the record are still
   * pending, their acknowledgements decide.
   * `erases` is what the user was told: if this would delete the record and she was told it would not, nothing changes.
   */
  discardFailed(opIds: string | readonly string[], erases = true): Promise<void> {
    return this.serializeMutation(async () => {
      const ids = typeof opIds === 'string' ? [opIds] : opIds;
      const failed = await this.store.listFailed();
      const taken = failed.filter(({ op }) => ids.includes(op.opId));
      if (!taken[0]) return;
      const { entity, entityId } = taken[0].op;
      if (taken.some(({ op }) => opRecordKey(op) !== recordKey(entity, entityId))) throw new Error('Los avisos deben ser de la misma ficha.');
      const erasing = discardErases(taken, await this.store.getRecord(entity, entityId),
        { records: await this.store.listRecords(), pending: await this.store.listPending(), failed, conflicts: await this.store.listConflicts() });
      if (erasing && !erases) return;
      // Deleting the record drops its notices in the same transaction.
      if (erasing) await this.store.discardFailed(taken[0].op.opId, tombstone(entity, entityId));
      else for (const { op } of taken) await this.store.discardFailed(op.opId, null);
    });
  }

  private async syncInternal(afterEpochChange: boolean): Promise<SyncReport> {
    const report: SyncReport = {
      state: 'synced',
      pushed: 0,
      conflicts: 0,
      gone: 0,
      failed: 0,
      pulled: 0,
      pending: 0,
      epochChanged: afterEpochChange,
    };
    if (this.closed === 'retired' || this.identity.deviceCode === 'L0') return this.finish(report, 'offline');
    if (this.closed === 'revoked') {
      report.revoked = this.revokedScope;
      if (this.revokedReason) report.revokedReason = this.revokedReason;
      return this.finish(report, 'revoked');
    }
    if (this.closed === 'revoking' || (await this.store.getMeta(META.syncState)) === 'revoked') {
      return this.wipeRevokedStore(report);
    }
    const held = await this.readUpdateRequired117();
    if (held?.minProtocolVersion !== undefined && PROTOCOL_VERSION < held.minProtocolVersion) {
      return this.probeHeldUpdateRequired117(held, report);
    }
    const epoch = (await this.store.getMeta(META.epoch)) ?? '';

    // Push before pull. Ops behind a visible failed op of the same record are held, the rest continue.
    // #621: solo setting:global cuyo primer hold es un update con shelf117 ajusta por campo: los updates de campos
    // disjuntos siguen con su CAS/prev originales. Las demás fichas retenidas bloquean enteras, también sus updates.
    // Un create material con presentaciones o un canje Club pueden quedar en hold: su update/delete dependiente no
    // viaja en el mismo lote, donde el Worker podría responderlo como gone mientras retiene el create.
    const heldInPass = new Map<string, Set<string> | null>();
    for (;;) {
      const pending = await this.store.listPending();
      const holdableCreates = new Set<string>();
      // Once the server anonymized the record there is nothing to correct first, and the answer to what waits is what
      // finishes the cleanup of this device (#222).
      const held = new Set((await this.store.listFailed()).filter((entry) => !isSettled(entry))
        .map((entry) => recordKey(entry.op.entity, entry.op.entityId)));
      const ordersEnabled = await this.ordersEnabled();
      // Guest refund reactivation work copied to an account already carries its reversals as local payment ops. The
      // atomic order op with reactivateRefund117 creates those same reversal ids on the Worker, so the materialized
      // ops must not be pushed too or the refund would be applied twice.
      const materialized = new Set<string>();
      for (const { op } of pending) {
        const payload = op.entity === 'order' && op.kind === 'update' && op.reactivateRefund117;
        if (!payload || payload.reversals.length === 0) continue;
        for (const reversal of payload.reversals) {
          const match = pending.find(({ op: other }) => other.opId !== op.opId && other.entity === 'payment'
            && other.kind === 'append' && other.entityId === reversal.reversalId && other.fields.reverses === reversal.paymentId);
          if (match) materialized.add(match.op.opId);
        }
      }
      const batch = pending.filter(({ op }) => {
        if (!ordersEnabled && isOrderWrite(op.entity)) return false;
        if (materialized.has(op.opId)) return false;
        const key = recordKey(op.entity, op.entityId);
        if (held.has(key)) return false;
        const hold = heldInPass.get(key);
        if (hold === undefined) {
          if (holdableCreates.has(key) && (op.kind === 'update' || op.kind === 'delete')) return false;
          if (op.kind === 'create' && (changesPresentations(op.entity, op.fields) || op.redemption !== undefined)) {
            for (const mutationKey of mutationKeys(op)) holdableCreates.add(mutationKey);
          }
          return true;
        }
        if (hold === null || op.kind !== 'update') return false;
        return !adjustmentFingerprints(op).some((fingerprint) => hold.has(fingerprint));
      }).slice(0, PUSH_BATCH_LIMIT);
      if (batch.length === 0) break;
      // An atomic refund reactivation always carries the exact revision it read. For work copied from a guest
      // phone, earlier pending mutations of the same record run first in this push (or are duplicates on retry),
      // so their count plus the last confirmed revision is the exact CAS revision the Worker expects.
      const opsForPush = await Promise.all(batch.map((entry) => this.withExactRefundRevision117(entry, pending)));
      let response: TransportResponse<PushResponse>;
      try {
        response = await this.transport.push({ protocolVersion: PROTOCOL_VERSION, epoch, ops: opsForPush });
      } catch (error) {
        if (error instanceof NetworkError) return this.finish(report, 'offline');
        throw error;
      }
      if (response.status !== 200) return this.handleRequestError(response.body as ErrorBody, report, afterEpochChange, response.status);
      const body = response.body as PushResponse;
      // The server answers a prefix when its per-request D1 budget runs out; the rest stays pending
      // and goes in the next push of this same loop.
      if (body.results.length === 0 || body.results.length > batch.length) return this.finish(report, 'backoff');
      const heldByServer = await this.applyPushResults(batch.slice(0, body.results.length), body.results, pending, report, epoch);
      for (const [key, hold] of heldByServer.held) {
        const previous = heldInPass.get(key);
        if (previous === null) continue;
        if (hold === null) {
          heldInPass.set(key, null);
        } else if (previous === undefined) {
          heldInPass.set(key, new Set(hold));
        } else {
          for (const fingerprint of hold) previous.add(fingerprint);
        }
      }
    }

    let cursor = Number((await this.store.getMeta(META.cursor)) ?? '0');
    for (;;) {
      let response: TransportResponse<PullResponse>;
      try {
        response = await this.transport.pull(cursor, epoch);
      } catch (error) {
        if (error instanceof NetworkError) return this.finish(report, 'offline');
        throw error;
      }
      if (response.status !== 200) return this.handleRequestError(response.body as ErrorBody, report, afterEpochChange, response.status);
      const body = response.body as PullResponse;
      // A record with pending local ops is not overwritten; its ack will carry the server state.
      const pending = await this.store.listPending();
      const pendingKeys = new Set(pending.flatMap(({ op }) => mutationKeys(op)));
      const pendingOnRecord = new Map<string, Operation[]>();
      for (const { op } of pending) {
        const key = recordKey(op.entity, op.entityId);
        const list = pendingOnRecord.get(key);
        if (list) list.push(op);
        else pendingOnRecord.set(key, [op]);
      }
      const records: LocalRecord[] = [];
      for (const raw of body.records) {
        const key = recordKey(raw.entity, raw.id);
        if (!pendingKeys.has(key)) {
          records.push(fromRemote(raw));
          continue;
        }
        // #621: un hold de shelf117 no debe congelar el resto de setting:global mientras el cursor avanza.
        const reconciled = await this.reconcilePulledSetting621(raw, pendingOnRecord.get(key) ?? []);
        if (reconciled) records.push(reconciled);
      }
      // Anonymized meanwhile: the unsent ops stay, but a rejection must not keep them, nor its own data, waiting (#222).
      const withheld = body.records.filter((record) => isAnonymized(record) && pendingKeys.has(recordKey(record.entity, record.id))).map(fromRemote);
      const serverHigh = Math.max(Number((await this.store.getMeta(META.folioServerHigh)) ?? '0'), body.folioHighWater);
      const meta: Record<string, string | null> = {
        [META.cursor]: String(body.nextCursor),
        [META.folioServerHigh]: String(serverHigh),
        [META.ordersCapability]: Array.isArray(body.capabilities) && body.capabilities.includes(ORDERS_CAPABILITY) ? ORDERS_CAPABILITY : null,
        ...(!body.hasMore && { [META.lastPullAt]: new Date().toISOString(), [META.restorePull]: null }),
      };
      // A deletion or the retention also clears what is kept apart from the record, in the same transaction (D-019).
      Object.assign(meta, await this.personalTraces(records, withheld));
      const restored = body.records.find((record) => record.entity === 'setting' && record.id === SETTING_ID);
      const conflicts: Conflict[] = [];
      if (restored) {
        const proposals = JSON.parse((await this.store.getMeta(META.restoredPricingOps)) ?? '[]') as Operation[];
        if (!restored.deleted && proposals.length) {
          const acknowledged = new Set<string>();
          for (let offset = 0; offset < proposals.length; offset += PUSH_BATCH_LIMIT) {
            const ids = proposals.slice(offset, offset + PUSH_BATCH_LIMIT).map((op) => op.opId);
            let receipts: TransportResponse<PullResponse>;
            try {
              receipts = await this.transport.pull(Number.MAX_SAFE_INTEGER, epoch, ids);
            } catch (error) {
              if (error instanceof NetworkError) return this.finish(report, 'offline');
              throw error;
            }
            if (receipts.status !== 200) return this.handleRequestError(receipts.body as ErrorBody, report, afterEpochChange, receipts.status);
            const matched = (receipts.body as PullResponse).acknowledgedPricingOps;
            // A Worker without receipt support cannot distinguish a missing ACK from a lost write.
            if (!Array.isArray(matched)) return this.finish(report, 'backoff');
            for (const opId of matched) acknowledged.add(opId);
          }
          for (const op of proposals) {
            if (restored.lastOpId !== op.opId && !acknowledged.has(op.opId)) {
              conflicts.push({ opId: op.opId, op, current: restored });
            }
          }
        }
        if (proposals.length) meta[META.restoredPricingOps] = null;
      }
      await this.store.applyPullPage(records, meta, conflicts, withheld);
      report.conflicts += conflicts.length;
      report.pulled += records.length;
      cursor = body.nextCursor;
      if (!body.hasMore) break;
    }
    return this.finish(report, 'synced');
  }

  /**
   * #621: solo en la reconciliación de pull, si todo lo pendiente de setting:global son updates que tocan únicamente
   * shelf117 y el remoto sigue vigente, refresca los demás campos (por ejemplo precios) sin perder el shelf117
   * optimista. No toca la cola, sus bases/prev, ni resucita tombstones; sigue siendo una lectura normal de servidor.
   */
  private async reconcilePulledSetting621(remote: RemoteRecord, pendingOnRecord: readonly Operation[]): Promise<LocalRecord | null> {
    if (remote.entity !== 'setting' || remote.id !== SETTING_ID || remote.deleted || isAnonymized(remote)) return null;
    if (pendingOnRecord.length === 0) return null;
    const shelfOnlyUpdates = pendingOnRecord.every((op) => {
      if (op.kind !== 'update') return false;
      const keys = Object.keys(op.fields);
      return keys.length === 1 && keys[0] === 'shelf117';
    });
    if (!shelfOnlyUpdates) return null;
    const local = await this.store.getRecord(remote.entity, remote.id);
    if (!local || local.deleted) return null;
    const server = fromRemote(remote);
    const shelf = local.fields.shelf117;
    if (shelf !== undefined) server.fields.shelf117 = shelf;
    return server;
  }

  private async applyPushResults(batch: PendingOp[], results: OpResult[], pendingBefore: PendingOp[], report: SyncReport, epoch: string): Promise<{ held: Map<string, Set<string> | null> }> {
    // Reversal ops materialized beside a guest reactivation follow the order operation that owns their reversal ids.
    const pairedByOrder = new Map<string, PendingOp[]>();
    for (const entry of batch) {
      const payload = entry.op.entity === 'order' && entry.op.kind === 'update' ? entry.op.reactivateRefund117 : undefined;
      if (!payload || payload.reversals.length === 0) continue;
      const matches = pendingBefore.filter((candidate) => candidate.op.opId !== entry.op.opId
        && candidate.op.entity === 'payment' && candidate.op.kind === 'append'
        && payload.reversals.some(({ paymentId, reversalId }) =>
          candidate.op.entityId === reversalId && candidate.op.fields.reverses === paymentId));
      if (matches.length === 0) continue;
      pairedByOrder.set(entry.op.opId, matches);
    }
    const removeOpIds: string[] = [];
    const conflicts: Conflict[] = [];
    const failed: FailedOp[] = [];
    const latest = new Map<string, LocalRecord>();
    const rejectedPresentations = new Set<string>();
    const rejectedCounterSales = new Set<string>();
    const authoritativeQuotes = new Set<string>();
    const failedReversals: Operation[] = [];
    const failedPageVisibility: Operation[] = [];
    const failedBookingClients: Operation[] = [];
    const failedCancelMarks: Operation[] = [];
    const failedQuoteDiscounts: Operation[] = [];
    const restorePageSetting: Operation[] = [];
    const restorePageModel: Operation[] = [];
    const heldOpIds = new Set<string>();
    const held = new Map<string, Set<string> | null>();
    const clubAcks = readClubAcks117(await this.store.getMeta(CLUB_ACK_117));
    let clubAckRecorded = false;

    results.forEach((result, index) => {
      const entry = batch[index];
      if (!entry || result.opId !== entry.op.opId) throw new Error('Hubo un problema al guardar en tu cuenta; se vuelve a intentar solo.');
      const legacyWorkerPageMeta = result.status === 'invalid' && result.reason === 'bad_page_visibility117'
        && entry.op.pageVisibility117?.pageMeta !== undefined;
      if (legacyWorkerPageMeta || (result.status === 'invalid' && result.reason !== undefined && HELD_WRITE_REASONS.has(result.reason))) {
        // #615/#621/#566: la fase lectora, el rollback o la bandera Club retienen escrituras recuperables. La op, su
        // proyección y sus dependientes siguen en el outbox; este pase no repite ese ajuste y el siguiente lo reintenta
        // si el servidor ya lo admite. Un Worker anterior al lateral v1.18 rechaza pageMeta con bad_page_visibility117:
        // se retiene igual para que el borrador sobreviva al rollback y se aplique al redesplegar.
        heldOpIds.add(entry.op.opId);
        for (const key of mutationKeys(entry.op)) {
          const previous = held.get(key);
          if (previous === null) continue;
          if (isSettingGlobalShelfUpdateHold(entry.op) && key === opRecordKey(entry.op)) {
            const fingerprints = adjustmentFingerprints(entry.op);
            if (previous === undefined) held.set(key, new Set(fingerprints));
            else for (const fingerprint of fingerprints) previous.add(fingerprint);
          } else {
            held.set(key, null);
          }
        }
        return;
      }
      const counterSale = entry.op.counterSale117;
      const counterReversal = entry.op.counterReversal117;
      const counterSaleAckProblem = counterSale && (result.status === 'applied' || result.status === 'duplicate')
        ? counterSaleAckProblem117(entry.op, result) : null;
      const counterReversalAckProblem = counterReversal && (result.status === 'applied' || result.status === 'duplicate')
        ? counterReversalAckProblem117(entry.op, result) : null;
      if (counterSaleAckProblem || counterReversalAckProblem) {
        // Without the canonical records the account did not confirm the charge (or the undo). Keep the capture in
        // the failed list and roll the optimistic local projection back to what the florist had before.
        failed.push({ localSeq: entry.localSeq, op: entry.op, reason: counterSaleAckProblem ?? counterReversalAckProblem!, record: result.record });
        report.failed += 1;
        if (counterSale) {
          rejectedCounterSales.add(String(entry.op.fields.quoteId));
          latest.set(recordKey('order', entry.op.entityId), tombstone('order', entry.op.entityId));
          if (entry.op.initialPayment) latest.set(recordKey('payment', entry.op.initialPayment.id), tombstone('payment', entry.op.initialPayment.id));
        } else if (counterReversal) {
          latest.set(recordKey('payment', counterReversal.payment.id), tombstone('payment', counterReversal.payment.id));
          failedReversals.push(entry.op);
        }
        return;
      }
      const pageVisibility = entry.op.pageVisibility117;
      const pageVisibilityAckProblem = pageVisibility && (result.status === 'applied' || result.status === 'duplicate')
        ? pageVisibilityAckProblem117(entry.op, result) : null;
      if (pageVisibilityAckProblem) {
        failed.push({ localSeq: entry.localSeq, op: entry.op, reason: pageVisibilityAckProblem, record: result.record });
        report.failed += 1;
        failedPageVisibility.push(entry.op);
        return;
      }
      const initialPayment = entry.op.initialPayment;
      const missingInitialPayment = initialPayment && (result.status === 'applied' || result.status === 'duplicate')
        && !result.related?.some((item) => item.entity === 'payment' && item.id === initialPayment.id && !item.deleted
          && item.seq > 0 && item.fields.orderId === entry.op.entityId && item.fields.amountCents === initialPayment.fields.amountCents);
      const goneCapture = result.status === 'gone' && (entry.op.entity === 'payment' || (entry.op.entity === 'order' && entry.op.kind === 'create'));
      if ((missingInitialPayment || ['invalid', 'conflict', 'gone'].includes(result.status))
        && changesPresentations(entry.op.entity, entry.op.fields)) {
        rejectedPresentations.add(recordKey(entry.op.entity, entry.op.entityId));
      }
      const localRedemption = entry.op.redemption;
      const adoptedRemote = result.status === 'invalid' && result.reason === 'id_in_use'
        ? (entry.op.entity === 'redemption' && entry.op.kind === 'create'
          ? result.record
          : localRedemption
            ? result.related?.find((item) => item.entity === 'redemption' && !item.deleted) ?? null
            : null)
        : null;
      let adoptedRedemption = false;
      if (adoptedRemote) {
        const stored = fromRemote(adoptedRemote);
        const storedFields = { id: stored.id, ...stored.fields } as unknown as ClubRedemption;
        if (localRedemption) {
          const localFields = { id: localRedemption.id, ...localRedemption.fields } as unknown as ClubRedemption;
          latest.set(recordKey('redemption', stored.id), stored);
          // The local gift never reached the server: it goes now, not at the next pull (m9). When the server keeps a
          // gift with the same id, `result.record` below puts the server's copy back.
          if (entry.op.entity === 'order') latest.set(recordKey('order', entry.op.entityId), tombstone('order', entry.op.entityId));
          try {
            const resolved = resolveRedemptionRace(localFields, storedFields);
            if (resolved.extraGiftOrderId && resolved.extraGiftOrderId !== entry.op.entityId) {
              latest.set(recordKey('order', resolved.extraGiftOrderId), tombstone('order', resolved.extraGiftOrderId));
            }
          } catch {
            // Another record of the same card won: the local one was never stored either.
            if (localRedemption.kind === 'create') latest.set(recordKey('redemption', localRedemption.id), tombstone('redemption', localRedemption.id));
          }
        } else {
          latest.set(recordKey('redemption', stored.id), stored);
        }
        adoptedRedemption = true;
        removeOpIds.push(entry.op.opId);
        report.pushed += 1;
      } else if (missingInitialPayment || result.status === 'invalid' || goneCapture) {
        const reason = missingInitialPayment ? 'missing_order_payment' : result.status === 'gone' ? 'gone' : result.reason ?? 'invalid';
        failed.push({ localSeq: entry.localSeq, op: entry.op, reason, record: result.record });
        if (result.status === 'gone') {
          report.gone += 1;
        } else report.failed += 1;
      } else {
        removeOpIds.push(entry.op.opId);
        if (result.status === 'conflict') {
          conflicts.push({ opId: entry.op.opId, op: entry.op, current: result.record ?? null });
          report.conflicts += 1;
        } else if (result.status === 'gone') {
          report.gone += 1;
        } else {
          report.pushed += 1;
          if (carriesClubAck117(entry.op) && (result.status === 'applied' || result.status === 'duplicate')) {
            clubAcks.delete(entry.op.opId);
            clubAcks.set(entry.op.opId, result.status);
            clubAckRecorded = true;
          }
        }
      }
      if (result.record) latest.set(recordKey(result.record.entity, result.record.id), fromRemote(result.record));
      for (const related of result.related ?? []) {
        latest.set(recordKey(related.entity, related.id), fromRemote(related));
        if (related.entity === 'quote' && !related.deleted) authoritativeQuotes.add(related.id);
      }
      // #566: the durable receipt may return only the verified canonical identity when the record's state changed.
      // It reconciles the temporary key without re-injecting old related fields; the current state arrives by pull.
      const canonical = new Map((result.canonical ?? []).map((item) => [item.entity, item.id] as const));
      if (pageVisibility && result.status !== 'applied' && result.status !== 'duplicate'
        && !result.related?.some((record) => record.entity === 'setting' && record.id === pageVisibility.settingId)) {
        // Refusal without the canonical setting: never keep the optimistic durable marker on this phone.
        restorePageSetting.push(entry.op);
      }
      if (pageVisibility && result.status === 'invalid' && !result.record) restorePageModel.push(entry.op);
      // A create the server never stored (the quote already has an order, the parent was deleted)
      // leaves a local tombstone instead of an orphan record that would never synchronize.
      const neverStored = (result.status === 'conflict' || result.status === 'gone') && result.record?.id !== entry.op.entityId;
      if (neverStored && (entry.op.kind === 'create' || entry.op.kind === 'append' || !result.record)) {
        latest.set(recordKey(entry.op.entity, entry.op.entityId), tombstone(entry.op.entity, entry.op.entityId));
      }
      if (!adoptedRedemption && result.status === 'invalid' && !result.record && (entry.op.entity === 'payment' || (entry.op.entity === 'order' && entry.op.kind === 'create'))) {
        latest.set(recordKey(entry.op.entity, entry.op.entityId), tombstone(entry.op.entity, entry.op.entityId));
      }
      // #566 m-c: the Worker may store a create under another id, as a Club gift and its redemption under the group's
      // canonical holder (a phone offline without its cached group, an older app). The answer is `applied` with the
      // server's ids, which `latest` already holds: the local copies under the old ids go, or the phone would keep two
      // gifts and two redemptions of the same card.
      const storedByServer = result.status === 'applied' || result.status === 'duplicate';
      const canonicalOrder = entry.op.entity === 'order' ? canonical.get('order') : undefined;
      if (storedByServer && entry.op.kind === 'create'
        && ((result.record && result.record.entity === entry.op.entity && result.record.id !== entry.op.entityId)
          || (canonicalOrder !== undefined && canonicalOrder !== entry.op.entityId))) {
        latest.set(recordKey(entry.op.entity, entry.op.entityId), tombstone(entry.op.entity, entry.op.entityId));
      }
      const storedRedemption = storedByServer && localRedemption
        ? result.related?.find((item) => item.entity === 'redemption' && !item.deleted) ?? null
        : null;
      const canonicalRedemption = storedByServer ? canonical.get('redemption') : undefined;
      const redemptionId = storedRedemption?.id ?? canonicalRedemption;
      if (localRedemption && redemptionId !== undefined && redemptionId !== localRedemption.id) {
        latest.set(recordKey('redemption', localRedemption.id), tombstone('redemption', localRedemption.id));
      }
      // A refused redemption written with its gift: a new one goes, a redo takes back the server's copy (it comes in
      // `related`), so the card never shows a redemption the server does not have.
      if (!adoptedRedemption && localRedemption && ['invalid', 'conflict', 'gone'].includes(result.status)
        && localRedemption.kind === 'create' && !result.related?.some((item) => item.entity === 'redemption' && item.id === localRedemption.id)) {
        latest.set(recordKey('redemption', localRedemption.id), tombstone('redemption', localRedemption.id));
      }
      if (entry.op.counterQuote && ['invalid', 'conflict', 'gone'].includes(result.status)) {
        const quoteId = String(entry.op.fields.quoteId);
        latest.set(recordKey('quote', quoteId), tombstone('quote', quoteId));
      }
      if (counterSale && ['invalid', 'conflict', 'gone'].includes(result.status)) {
        rejectedCounterSales.add(String(entry.op.fields.quoteId));
      }
      if (entry.op.bookingClient117 && ['invalid', 'conflict', 'gone'].includes(result.status)) {
        failedBookingClients.push(entry.op);
      }
      if (entry.op.orderCancel118 && ['invalid', 'conflict', 'gone'].includes(result.status)) {
        failedCancelMarks.push(entry.op);
      }
      if (entry.op.quoteDiscount118 && ['invalid', 'conflict', 'gone'].includes(result.status)) {
        failedQuoteDiscounts.push(entry.op);
      }
      if (counterReversal && ['invalid', 'conflict', 'gone'].includes(result.status)) {
        if (!result.related?.some((item) => item.entity === 'payment' && item.id === counterReversal.payment.id)
          && !latest.has(recordKey('payment', counterReversal.payment.id))) {
          latest.set(recordKey('payment', counterReversal.payment.id), tombstone('payment', counterReversal.payment.id));
        }
        failedReversals.push(entry.op);
      }
      if (initialPayment && (missingInitialPayment || ['invalid', 'conflict', 'gone'].includes(result.status))
        && !latest.has(recordKey('payment', initialPayment.id))) {
        latest.set(recordKey('payment', initialPayment.id), tombstone('payment', initialPayment.id));
      }
    });
    for (const quoteId of rejectedCounterSales) {
      // An authoritative quote returned by the account wins (it may already carry another sale's marker).
      if (authoritativeQuotes.has(quoteId)) continue;
      const key = recordKey('quote', quoteId);
      const local = await this.store.getRecord('quote', quoteId);
      if (local && !local.deleted) {
        const fields: Fields = { ...local.fields };
        delete fields.counterSale117;
        latest.set(key, { ...local, fields });
      }
    }
    for (const op of failedReversals) {
      const reversal = op.counterReversal117;
      if (!reversal) continue;
      const quoteKey = recordKey('quote', reversal.quote.id);
      if (!latest.has(quoteKey) && reversal.previousQuoteFields) {
        const local = await this.store.getRecord('quote', reversal.quote.id);
        if (local && !local.deleted) latest.set(quoteKey, { ...local, fields: { ...reversal.previousQuoteFields } });
      }
      const orderKey = recordKey('order', op.entityId);
      if (!latest.has(orderKey) && reversal.previousOrderFields) {
        const local = await this.store.getRecord('order', op.entityId);
        if (local && !local.deleted) latest.set(orderKey, { ...local, fields: { ...reversal.previousOrderFields } });
      }
    }
    for (const op of failedBookingClients) {
      const companion = op.bookingClient117;
      if (!companion?.previousQuoteFields) continue;
      const quoteKey = recordKey('quote', String(op.fields.quoteId));
      if (latest.has(quoteKey)) continue;
      const local = await this.store.getRecord('quote', String(op.fields.quoteId));
      if (local && !local.deleted) latest.set(quoteKey, { ...local, fields: { ...companion.previousQuoteFields } });
    }
    for (const op of failedCancelMarks) {
      const companion = op.orderCancel118;
      if (!companion) continue;
      const markKey = recordKey('orderMarks118', op.entityId);
      if (latest.has(markKey)) continue;
      if (companion.previousFields) {
        const local = await this.store.getRecord('orderMarks118', op.entityId);
        if (local && !local.deleted) latest.set(markKey, { ...local, fields: { ...companion.previousFields } });
      } else {
        latest.set(markKey, tombstone('orderMarks118', op.entityId));
      }
    }
    for (const op of failedQuoteDiscounts) {
      const companion = op.quoteDiscount118;
      if (!companion) continue;
      const key = recordKey(QUOTE_DISCOUNT_ENTITY118, op.entityId);
      if (latest.has(key)) continue;
      if (companion.previousFields) {
        const local = await this.store.getRecord(QUOTE_DISCOUNT_ENTITY118, op.entityId);
        if (local && !local.deleted) latest.set(key, { ...local, fields: { ...companion.previousFields } });
      } else {
        latest.set(key, tombstone(QUOTE_DISCOUNT_ENTITY118, op.entityId));
      }
    }
    for (const op of failedPageVisibility) {
      const companion = op.pageVisibility117;
      if (!companion) continue;
      const modelKey = recordKey('model', op.entityId);
      if (!latest.has(modelKey) && companion.previousModelFields) {
        const local = await this.store.getRecord('model', op.entityId);
        if (local && !local.deleted) latest.set(modelKey, { ...local, fields: { ...companion.previousModelFields } });
      }
      const settingKey = recordKey('setting', companion.settingId);
      if (!latest.has(settingKey) && companion.previousSettingFields) {
        const local = await this.store.getRecord('setting', companion.settingId);
        if (local && !local.deleted) latest.set(settingKey, { ...local, fields: { ...companion.previousSettingFields } });
      }
      if (companion.pageMeta) {
        const metaKey = recordKey('pageMeta118', 'global');
        if (!latest.has(metaKey)) {
          if (companion.previousPageMetaFields) {
            const local = await this.store.getRecord('pageMeta118', 'global');
            if (local && !local.deleted) latest.set(metaKey, { ...local, fields: { ...companion.previousPageMetaFields } });
          } else {
            latest.set(metaKey, tombstone('pageMeta118', 'global'));
          }
        }
      }
    }
    for (const op of restorePageSetting) {
      const companion = op.pageVisibility117;
      if (!companion) continue;
      const settingKey = recordKey('setting', companion.settingId);
      if (!latest.has(settingKey) && companion.previousSettingFields) {
        const local = await this.store.getRecord('setting', companion.settingId);
        if (local && !local.deleted) latest.set(settingKey, { ...local, fields: { ...companion.previousSettingFields } });
      }
      if (companion.pageMeta) {
        const metaKey = recordKey('pageMeta118', 'global');
        if (!latest.has(metaKey)) {
          if (companion.previousPageMetaFields) {
            const local = await this.store.getRecord('pageMeta118', 'global');
            if (local && !local.deleted) latest.set(metaKey, { ...local, fields: { ...companion.previousPageMetaFields } });
          } else {
            latest.set(metaKey, tombstone('pageMeta118', 'global'));
          }
        }
      }
    }
    for (const op of restorePageModel) {
      const companion = op.pageVisibility117;
      if (!companion) continue;
      const modelKey = recordKey('model', op.entityId);
      if (!latest.has(modelKey) && companion.previousModelFields) {
        const local = await this.store.getRecord('model', op.entityId);
        if (local && !local.deleted) latest.set(modelKey, { ...local, fields: { ...companion.previousModelFields } });
      }
    }

    const resolved = new Set(results.filter((result) => !heldOpIds.has(result.opId)).map((result) => result.opId));
    for (const [orderOpId, matches] of pairedByOrder) {
      // A held order op keeps both it and its materialized reversals in the outbox for the next pass.
      if (heldOpIds.has(orderOpId)) continue;
      const result = results.find((entry) => entry.opId === orderOpId);
      const rejected = result === undefined || (result.status !== 'applied' && result.status !== 'duplicate');
      for (const match of matches) {
        resolved.add(match.op.opId);
        if (!removeOpIds.includes(match.op.opId)) removeOpIds.push(match.op.opId);
        if (rejected) latest.set(recordKey(match.op.entity, match.op.entityId), tombstone(match.op.entity, match.op.entityId));
      }
      if (!rejected) continue;
      const orderEntry = batch.find((entry) => entry.op.opId === orderOpId);
      if (!orderEntry) continue;
      const orderKey = recordKey(orderEntry.op.entity, orderEntry.op.entityId);
      if (latest.has(orderKey)) continue;
      // No canonical record came back: undo the optimistic local projection of the copied guest write.
      const local = await this.store.getRecord(orderEntry.op.entity, orderEntry.op.entityId);
      if (!local) continue;
      const fields: Fields = { ...local.fields, state: 'cancelado' };
      try {
        const history = JSON.parse(String(orderEntry.op.fields.stateHistory ?? '[]')) as unknown;
        if (Array.isArray(history) && history.length > 0) fields.stateHistory = JSON.stringify(history.slice(0, -1));
      } catch {
        // Keep the stored history when it is not readable.
      }
      latest.set(orderKey, { ...local, fields });
    }
    const stillPending = new Set(
      pendingBefore.filter((entry) => !resolved.has(entry.op.opId)).flatMap(({ op }) => mutationKeys(op)),
    );
    const records: LocalRecord[] = [];
    for (const [key, server] of latest) {
      if (!stillPending.has(key) || server.deleted) {
        records.push(server);
        continue;
      }
      // Later local ops are still pending: keep the local view, record the confirmed server position.
      const local = await this.store.getRecord(server.entity, server.id);
      if (!local) {
        records.push(server);
        continue;
      }
      if (server.entity !== 'material' || local.deleted) {
        records.push({ ...local, revision: server.revision, lastOpId: server.lastOpId, updatedBy: server.updatedBy, seq: server.seq });
        continue;
      }
      const waiting = pendingBefore
        .filter(({ op }) => !resolved.has(op.opId) && recordKey(op.entity, op.entityId) === key)
        .map(({ op }) => op);
      const pendingPresentations = waiting.some((op) => changesPresentations(op.entity, op.fields));
      const mergeOrdinary = (base: Fields): Fields => {
        const fields: Fields = { ...base };
        for (const op of waiting) {
          if (op.kind === 'update' && !changesPresentations(op.entity, op.fields)) Object.assign(fields, op.fields);
        }
        return fields;
      };
      if (rejectedPresentations.has(key)) {
        // An authoritative presentation list replaced a rejected local edit. Keep ordinary pending patches, and leave
        // later presentation ops pending with their rejected dependency instead of pairing them with a server revision.
        const fields = mergeOrdinary(server.fields);
        records.push({ ...local, fields, revision: server.revision, lastOpId: server.lastOpId, updatedBy: server.updatedBy, seq: server.seq });
        continue;
      }
      if (pendingPresentations) {
        // Keep the optimistic preview, but never turn it into an authorized base by adopting the server revision.
        // A second prefix must reconstruct the pending chain's own base instead of reusing a revision an earlier
        // prefix raised on the local record.
        const fields: Fields = { ...server.fields };
        for (const op of waiting) {
          if (op.kind === 'update') Object.assign(fields, op.fields);
        }
        const baseRevision = waiting.find((op) => changesPresentations(op.entity, op.fields)
          && typeof op.baseRevision === 'number')?.baseRevision;
        records.push({ ...local, fields, seq: server.seq, ...(baseRevision !== undefined ? { revision: baseRevision } : {}) });
        continue;
      }
      const fields = mergeOrdinary(server.fields);
      records.push({ ...local, fields, revision: server.revision, lastOpId: server.lastOpId, updatedBy: server.updatedBy, seq: server.seq });
    }
    // A rejected op takes its personal fields with it when the server already anonymized the record (#222).
    const anonymized = clearedRecords([...latest.values()].filter(isAnonymized));
    const withheld = [...anonymized].filter(([key]) => stillPending.has(key)).map(([, record]) => record);
    const redactedConflicts = conflicts.map((conflict) => redactConflict(conflict, anonymized) ?? conflict);
    const redactedFailed = failed.map((entry) => redactFailed(entry, anonymized) ?? entry);
    const protectedFields: Fields[] = [
      ...redactedConflicts.flatMap((entry) => opRecords(entry.op)).map(({ fields }) => fields),
      ...redactedConflicts.flatMap((entry) => entry.current ? [entry.current.fields] : []),
      ...redactedFailed.flatMap((entry) => opRecords(entry.op)).map(({ fields }) => fields),
      ...redactedFailed.flatMap((entry) => entry.record ? [entry.record.fields] : []),
    ];
    const answered = batch.filter(({ op }) => !heldOpIds.has(op.opId)).map(({ op }) => op);
    const meta = await this.personalTraces(records, withheld, answered, protectedFields);
    // A receipt belongs only to the store and epoch that sent the operation; an epoch reset or wipe invalidates it.
    if (clubAckRecorded && ((await this.store.getMeta(META.epoch)) ?? '') === epoch) {
      meta[CLUB_ACK_117] = JSON.stringify(Object.fromEntries([...clubAcks].slice(-CLUB_ACK_LIMIT_117)));
    }
    const discardOutcomes: QuoteDiscard117Outcome[] = [];
    results.forEach((result, index) => {
      const entry = batch[index];
      if (!entry || heldOpIds.has(entry.op.opId)) return;
      const opInfo = quoteDiscard117Op117(entry.op);
      if (opInfo === null) return;
      const acknowledged = result.status === 'applied' || result.status === 'duplicate';
      discardOutcomes.push({
        opId: entry.op.opId,
        quoteId: entry.op.entityId,
        discardId: opInfo.discardId,
        action: opInfo.action,
        status: acknowledged
          ? 'acknowledged'
          : result.status === 'conflict'
            ? 'conflict'
            : result.status === 'gone'
              ? 'gone'
              : 'failed',
        reason: acknowledged ? null : (result.reason ?? result.status),
        discardedAt: opInfo.discardedAt,
        baseRevision: typeof entry.op.baseRevision === 'number' ? entry.op.baseRevision : null,
        canonicalRevision: result.record?.revision ?? null,
      });
    });
    if (discardOutcomes.length > 0) {
      const previous = quoteDiscard117Outcome117(await this.store.getMeta(META.quoteDiscard117Outcomes));
      const byOp = new Map(previous.map((entry) => [entry.opId, entry]));
      for (const outcome of discardOutcomes) byOp.set(outcome.opId, outcome);
      const deletedQuotes = new Set(records.filter((record) => record.entity === 'quote' && record.deleted).map((record) => record.id));
      const next = [...byOp.values()]
        .filter((entry) => !deletedQuotes.has(entry.quoteId))
        .slice(-QUOTE_DISCARD117_OUTCOMES_LIMIT);
      meta[META.quoteDiscard117Outcomes] = next.length > 0 ? JSON.stringify(next) : null;
    }
    await this.store.applyPushResults({
      removeOpIds,
      records,
      conflicts: redactedConflicts,
      failed: redactedFailed,
      withheld,
      meta,
    });
    return { held };
  }

  /**
   * What must leave `meta` together with the given records when they arrive deleted or anonymized: the copy in
   * "recuperados" and the reference images that nothing else shows. A catalog photo, an image of another record and a
   * photo still waiting to be uploaded stay. A `withheld` record keeps what its unsent ops and its local view show.
   */
  private async personalTraces(incoming: LocalRecord[], withheld: LocalRecord[] = [], answered: Operation[] = [], protectedFields: Fields[] = []): Promise<Record<string, string | null>> {
    const deleted = tombstoneKeys(incoming);
    const cleared = new Set([...clearedRecords([...incoming, ...withheld]).keys()]);
    const incomingByKey = new Map(incoming.map((record) => [recordKey(record.entity, record.id), record] as const));
    const livePaired = incoming.some((record) => {
      const key = recordKey(record.entity, record.id);
      return record.entity === 'quote' && record.fields.draft117 != null && !cleared.has(key) && !deleted.has(key) && !isAnonymized(record);
    });
    if (cleared.size === 0 && !livePaired && !answered.some((op) => opRecords(op).some((record) => record.fields.draft117 != null))) return {};
    const meta: Record<string, string | null> = {};
    const anonymizedAt = new Map([...incoming, ...withheld].filter(isAnonymized).map((record) =>
      [recordKey(record.entity, record.id), String(record.fields.anonymizedAt)]));
    const recovered = JSON.parse((await this.store.getMeta(META.recovered)) ?? '[]') as RecoveredRecord[];
    const kept = recovered
      .filter((entry) => !deleted.has(recordKey(entry.entity, entry.id)))
      .map((entry) => {
        const at = anonymizedAt.get(recordKey(entry.entity, entry.id));
        return at && !entry.deleted ? { ...entry, fields: anonymizeFields(entry.entity, entry.fields, at) } : entry;
      });
    if (JSON.stringify(kept) !== JSON.stringify(recovered)) meta[META.recovered] = JSON.stringify(kept);
    // P-19: a hidden mark of a record that left the list goes with it.
    const hidden = hiddenKeys(await this.store.getMeta(META.recoveredHidden));
    const hiddenKept = hidden.filter((key) => !deleted.has(key));
    if (hiddenKept.length !== hidden.length) meta[META.recoveredHidden] = hiddenKept.length > 0 ? JSON.stringify(hiddenKept) : null;

    const before = await this.store.listRecords();
    const conflicts = await this.store.listConflicts();
    const failedOps = await this.store.listFailed();
    // A trace that follows a cleared record loses its own personal fields too, its images among them (#222, H1 y H2).
    // Only an expired record takes them with it: a deleted one leaves the capture whole (tercera revisión, A1, A2 y A4).
    for (const trace of [...failedOps, ...conflicts]) if (followsCleared(trace, anonymizedAt)) cleared.add(opRecordKey(trace.op));
    const activeOps = [
      ...failedOps.map(({ op }) => op),
      ...conflicts.map(({ op }) => op),
    ];
    const activeTraces = activeOps.flatMap(opRecords);
    const traces = [
      ...answered,
      ...activeOps,
    ].flatMap(opRecords);
    const shown = before.map((record) => ({ key: recordKey(record.entity, record.id), fields: record.fields }));
    const apart = [
      ...recovered.map((entry) => ({ key: recordKey(entry.entity, entry.id), fields: entry.fields })),
      ...traces,
      ...conflicts.flatMap(({ current }) => current ? [{ key: recordKey(current.entity, current.id), fields: current.fields }] : []),
    ];
    const activeApart = [
      ...recovered.map((entry) => ({ key: recordKey(entry.entity, entry.id), fields: entry.fields })),
      ...activeTraces,
      ...conflicts.flatMap(({ current }) => current ? [{ key: recordKey(current.entity, current.id), fields: current.fields }] : []),
    ];
    const replaced = new Set(shown.filter(({ key }) => {
      const next = incomingByKey.get(key);
      return next !== undefined && next.entity === 'quote' && next.fields.draft117 != null && !cleared.has(key) && !deleted.has(key) && !isAnonymized(next);
    }).flatMap(({ fields }) => referenceImages(fields)));
    const answeredPaired = new Set(answered.flatMap(opRecords).filter((record) => record.fields.draft117 != null).flatMap(({ fields }) => referenceImages(fields)));
    const leaving = new Set([
      ...[...shown, ...apart].filter(({ key }) => cleared.has(key)).flatMap(({ fields }) => referenceImages(fields)),
      ...replaced,
      ...answeredPaired,
    ]);
    if (leaving.size === 0) return meta;
    const pairedLeaving = new Set([
      ...answeredPaired,
      ...shown.filter(({ fields }) => fields.draft117 != null).flatMap(({ fields }) => referenceImages(fields)),
      ...[...shown, ...apart].filter(({ key, fields }) => cleared.has(key) && fields.draft117 != null).flatMap(({ fields }) => referenceImages(fields)),
      ...incoming.filter((record) => cleared.has(recordKey(record.entity, record.id)) && record.fields.draft117 != null).flatMap((record) => referenceImages(record.fields)),
      ...withheld.filter((record) => cleared.has(recordKey(record.entity, record.id)) && record.fields.draft117 != null).flatMap((record) => referenceImages(record.fields)),
    ].filter((key) => leaving.has(key)));
    const arriving = new Set(incoming.map((record) => recordKey(record.entity, record.id)));
    const inUse = new Set([
      ...incoming.flatMap((record) => imagesInUse(record.fields)),
      ...shown.filter(({ key }) => !arriving.has(key)).flatMap(({ fields }) => imagesInUse(fields)),
      ...activeApart.filter(({ key }) => !cleared.has(key)).flatMap(({ fields }) => imagesInUse(fields)),
      ...(await this.store.listPending()).filter(({ op }) => !answered.some(({ opId }) => opId === op.opId)).flatMap(({ op }) => opRecords(op)).flatMap(({ fields }) => imagesInUse(fields)),
      ...protectedFields.flatMap((fields) => imagesInUse(fields)),
    ]);
    const rawQueue = await this.store.getMeta(IMAGE_QUEUE_META);
    let queue: string[] | null = null;
    if (rawQueue != null) {
      try {
        const parsed: unknown = JSON.parse(rawQueue);
        if (Array.isArray(parsed) && parsed.every((key) => typeof key === 'string')) queue = parsed as string[];
      } catch {
        queue = null;
      }
    }
    const queued = new Set(queue ?? referenceImages({ imageKeys: rawQueue }));
    const removable = new Set(queue == null ? [] : queue.filter((key) => pairedLeaving.has(key) && !inUse.has(key)));
    if (queue !== null && removable.size > 0) meta[IMAGE_QUEUE_META] = JSON.stringify(queue.filter((key) => !removable.has(key)));
    for (const key of queued) if (!removable.has(key)) inUse.add(key);
    for (const key of leaving) if (!inUse.has(key)) meta[IMAGE_META_PREFIX + key] = null;
    return meta;
  }

  private async handleRequestError(body: ErrorBody, report: SyncReport, afterEpochChange: boolean, status?: number): Promise<SyncReport> {
    if (status === 426 || body?.error === 'protocol_unsupported') {
      const min = typeof body?.minProtocolVersion === 'number'
        && Number.isInteger(body.minProtocolVersion) && body.minProtocolVersion > 0
        ? body.minProtocolVersion
        : undefined;
      await this.persistUpdateRequired117(min);
      if (min !== undefined) report.minProtocolVersion = min;
      return this.finish(report, 'update_required');
    }
    switch (body?.error) {
      case 'device_expired':
      case 'unauthenticated':
        // Only the password is asked again; the outbox stays intact.
        await this.store.setMeta({ [META.syncState]: 'needs_password' });
        return this.finish(report, 'needs_password');
      case 'device_revoked':
        return this.wipeRevokedStore(
          report,
          body.revoked === 'account' ? 'account' : 'device',
          body.revoked === 'account' && body.reason === 'deleted' ? 'deleted' : undefined,
        );
      case 'epoch_changed':
        if (afterEpochChange || !body.epoch) return this.finish(report, 'backoff');
        await this.changeEpoch(body.epoch, body.restoredAtSeq ?? 0);
        return this.syncInternal(true);
      default:
        return this.finish(report, 'backoff');
    }
  }

  /**
   * #594 D-053: an old build held by a persisted minimum protocol still needs to reach authentication so it can
   * learn about a revocation. One minimal authenticated pull sends no queued ops and reads/applies no local data;
   * the Worker authenticates before answering 426. Only device_revoked touches local storage, through the usual wipe.
   */
  private async probeHeldUpdateRequired117(hold: UpdateRequiredHold117, report: SyncReport): Promise<SyncReport> {
    let response: TransportResponse<PullResponse>;
    try {
      response = await this.transport.pull(0, '');
    } catch (error) {
      if (error instanceof NetworkError) return this.finish(report, 'offline');
      throw error;
    }
    const body = response.body as ErrorBody;
    if (response.status === 426 || body?.error === 'protocol_unsupported') {
      const requested = typeof body?.minProtocolVersion === 'number'
        && Number.isInteger(body.minProtocolVersion) && body.minProtocolVersion > 0
        ? body.minProtocolVersion
        : undefined;
      // Never lower a durable hold from an older build: keep the stricter persisted minimum.
      const min = Math.max(hold.minProtocolVersion ?? 0, requested ?? 0);
      const minimum = min > 0 ? min : undefined;
      await this.persistUpdateRequired117(minimum);
      if (minimum !== undefined) report.minProtocolVersion = minimum;
      return this.finish(report, 'update_required');
    }
    if (body?.error === 'device_revoked') {
      return this.wipeRevokedStore(
        report,
        body.revoked === 'account' ? 'account' : 'device',
        body.revoked === 'account' && body.reason === 'deleted' ? 'deleted' : undefined,
      );
    }
    // Legacy 200, expired credentials, epoch changes, rate limits and server errors must neither clear the hold,
    // adopt response data nor request a password re-entry. Durability stays intact until a compatible build syncs.
    if (hold.minProtocolVersion !== undefined) report.minProtocolVersion = hold.minProtocolVersion;
    return this.finish(report, 'update_required');
  }

  /** The durable v1.17 hold for this exact linked device, or null (a different identity never inherits it). */
  private async readUpdateRequired117(): Promise<UpdateRequiredHold117 | null> {
    if (this.identity.deviceCode === 'L0') return null;
    const raw = await this.store.getMeta(META.updateRequired117);
    if (raw === null) return null;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
      const value = parsed as Record<string, unknown>;
      if (value.deviceId !== this.identity.deviceId || value.deviceCode !== this.identity.deviceCode) return null;
      const min = value.minProtocolVersion;
      if (min !== undefined && (typeof min !== 'number' || !Number.isInteger(min) || min < 1)) return null;
      return {
        deviceId: this.identity.deviceId,
        deviceCode: this.identity.deviceCode,
        ...(min !== undefined ? { minProtocolVersion: min } : {}),
      };
    } catch {
      return null;
    }
  }

  private async persistUpdateRequired117(minProtocolVersion?: number): Promise<void> {
    if (this.identity.deviceCode === 'L0') return;
    const hold: UpdateRequiredHold117 = {
      deviceId: this.identity.deviceId,
      deviceCode: this.identity.deviceCode,
      ...(minProtocolVersion !== undefined ? { minProtocolVersion } : {}),
    };
    await this.store.setMeta({ [META.updateRequired117]: JSON.stringify(hold) });
  }

  /** Report for the entry to start held on reload before any sync confirms the new bundle (#594). */
  async heldUpdateRequiredReport117(): Promise<SyncReport | null> {
    const hold = await this.readUpdateRequired117();
    if (!hold) return null;
    const report: SyncReport = {
      state: 'update_required',
      pushed: 0,
      conflicts: 0,
      gone: 0,
      failed: 0,
      pulled: 0,
      pending: (await this.store.listPending()).length,
      epochChanged: false,
    };
    if (hold.minProtocolVersion !== undefined) report.minProtocolVersion = hold.minProtocolVersion;
    return report;
  }

  private async wipeRevokedStore(
    report: SyncReport,
    scope: 'device' | 'account' = this.revokedScope,
    reason: 'deleted' | undefined = this.revokedReason,
  ): Promise<SyncReport> {
    // A wipe that failed halfway is retried with the same scope, never widened nor narrowed.
    this.revokedScope = scope;
    this.revokedReason = reason;
    this.closed = 'revoking';
    if (scope === 'account') {
      // Only this account left: its data go, other accounts' work kept aside on this phone stays (D-054). The mark
      // travels with the wipe, so a cut never leaves a store without both.
      await this.store.wipe({ keepAside: true, meta: { [META.syncState]: 'revoked' } });
    } else {
      // A revoked device may be lost or in other hands: everything goes, aside included (D-053).
      await this.store.wipe();
      await this.store.setMeta({ [META.syncState]: 'revoked' });
    }
    this.closed = 'revoked';
    report.revoked = scope;
    if (reason) report.revokedReason = reason;
    return this.finish(report, 'revoked');
  }

  /**
   * The server was restored. Every record it confirmed after the restore point is gone from it, so it
   * is saved locally as "recuperados" for manual re-entry, together with its pending edits, and those
   * ops leave the outbox: the server would answer unknown_record (adversarial review A8). Records never
   * confirmed are pushed again, the rest comes back with a pull from cursor 0.
   */
  private async changeEpoch(epoch: string, restoredAtSeq: number): Promise<void> {
    const records = await this.store.listRecords();
    const pending = await this.store.listPending();
    const failed = await this.store.listFailed();
    const conflicts = await this.store.listConflicts();
    const lost = records.filter((record) => record.seq > restoredAtSeq);
    const lostKeys = new Set(lost.map((record) => recordKey(record.entity, record.id)));
    // A rejected price write stays in the failed list with its original reason and patch.
    const discardedFailures = failed.filter(({ op }) => !changesPricing(op.entity, op.fields));
    const operations = [...pending, ...discardedFailures, ...conflicts].map(({ op }) => op);
    // Pricing writes are reviewed against the restored pair, even if that record's old sequence survived.
    const previousProposals = JSON.parse((await this.store.getMeta(META.restoredPricingOps)) ?? '[]') as Operation[];
    const pricing = operations.filter((op) => changesPricing(op.entity, op.fields));
    const proposals = new Map([...previousProposals, ...pricing].map((op) => [op.opId, op]));
    const dropOpIds = operations.filter((op) =>
      lostKeys.has(recordKey(op.entity, op.entityId)) || proposals.has(op.opId)).map((op) => op.opId);
    const dropped = new Set(dropOpIds);
    const pendingKeys = new Set(pending.filter(({ op }) => !dropped.has(op.opId)).map(({ op }) => recordKey(op.entity, op.entityId)));
    const previous = JSON.parse((await this.store.getMeta(META.recovered)) ?? '[]') as RecoveredRecord[];
    const recovered = [
      ...previous,
      ...lost.map((record) => ({ entity: record.entity, id: record.id, deleted: record.deleted, fields: record.fields })),
    ];
    // P-19: a record this restore loses again comes back to the list, even if she had marked an older copy «Ya lo capturé».
    const hidden = hiddenKeys(await this.store.getMeta(META.recoveredHidden));
    const stillHidden = hidden.filter((key) => !lostKeys.has(key));
    const hiddenAfterRestore: Record<string, string | null> = stillHidden.length === hidden.length ? {}
      : { [META.recoveredHidden]: stillHidden.length > 0 ? JSON.stringify(stillHidden) : null };
    const keep = records.filter(
      (record) => record.seq === 0 || (record.seq <= restoredAtSeq && pendingKeys.has(recordKey(record.entity, record.id))),
    );
    await this.store.replaceRecords(
      keep,
      {
        [META.epoch]: epoch,
        [META.cursor]: '0',
        [META.recovered]: JSON.stringify(recovered),
        [META.restorePull]: '1',
        ...hiddenAfterRestore,
        [META.clubAck117]: null,
        [META.restoredPricingOps]: proposals.size ? JSON.stringify([...proposals.values()]) : null,
      },
      dropOpIds,
    );
  }

  private async finish(report: SyncReport, state: SyncState): Promise<SyncReport> {
    report.state = state;
    report.pending = (await this.store.listPending()).length;
    if (this.identity.deviceCode === 'L0') return report;
    if (state === 'synced') {
      const hold = await this.readUpdateRequired117();
      if (hold) {
        if (hold.minProtocolVersion !== undefined && PROTOCOL_VERSION < hold.minProtocolVersion) {
          report.state = 'update_required';
          report.minProtocolVersion = hold.minProtocolVersion;
        } else {
          await this.store.setMeta({ [META.updateRequired117]: null });
        }
      }
    } else if (state === 'offline' || state === 'backoff') {
      const hold = await this.readUpdateRequired117();
      if (hold) {
        report.state = 'update_required';
        if (hold.minProtocolVersion !== undefined) report.minProtocolVersion = hold.minProtocolVersion;
      }
    }
    return report;
  }

  private async withExactRefundRevision117(entry: PendingOp, pending: readonly PendingOp[]): Promise<Operation> {
    const { op } = entry;
    if (!op.reactivateRefund117) return op;
    const local = await this.store.getRecord(op.entity, op.entityId);
    if (!local) return op;
    const key = recordKey(op.entity, op.entityId);
    let revision = local.revision;
    for (const other of pending) {
      if (other.localSeq >= entry.localSeq) continue;
      const prior = other.op;
      if (recordKey(prior.entity, prior.entityId) !== key) continue;
      if (prior.kind === 'create' || prior.kind === 'update' || prior.kind === 'delete') revision += 1;
    }
    return { ...op, baseRevision: revision };
  }

  private async lastPendingOpId(entity: EntityName, id: string, onlyShelf541 = false): Promise<string | null> {
    const key = recordKey(entity, id);
    const pending = (await this.store.listPending()).filter((entry) => recordKey(entry.op.entity, entry.op.entityId) === key);
    const latest = pending.at(-1);
    if (!latest) return null;
    // #541: el inventario solo encadena con otra escritura de inventario, no con cualquier ajuste pendiente.
    if (onlyShelf541 && (!changesShelf541(latest.op.entity, latest.op.fields) || typeof latest.op.baseRevision !== 'number')) return null;
    // #611: una escritura de presentaciones conserva como antecedente el último op local, incluso si es ordinario;
    // el Worker rechaza por defecto cualquier prev no probado y la lista queda para revisión.
    return latest.op.opId;
  }

  /** Last queued op that also writes the record (including counterSale117/counterReversal117 companions). */
  private async lastPendingMutationOpId(key: string): Promise<string | null> {
    const pending = (await this.store.listPending()).filter((entry) => mutationKeys(entry.op).includes(key));
    return pending.at(-1)?.op.opId ?? null;
  }

  /** Original base of the pending chain (#611), not a revision elevated by a partial ACK, pull refresh or conflict prefix. */
  private async pendingChainBaseRevision(
    entity: EntityName,
    id: string,
    fallback: number,
    matches: (entity: EntityName, fields: Fields) => boolean,
  ): Promise<number> {
    const key = recordKey(entity, id);
    const pending = (await this.store.listPending())
      .map((entry) => entry.op)
      .filter((op) => recordKey(op.entity, op.entityId) === key
        && matches(op.entity, op.fields)
        && typeof op.baseRevision === 'number');
    return pending[0]?.baseRevision ?? fallback;
  }

  private localRecord(entity: EntityName, id: string, fields: Fields): LocalRecord {
    return { entity, id, revision: 0, lastOpId: null, updatedBy: this.identity.deviceCode, seq: 0, deleted: false, fields: { ...fields } };
  }

  private op(
    entity: EntityName,
    entityId: string,
    kind: OperationKind,
    fields: Fields,
    chain: { baseRevision?: number; prevOpId?: string | null } = {},
  ): Operation {
    return {
      opId: this.newId(),
      deviceId: this.identity.deviceId,
      entity,
      entityId,
      kind,
      fields: { ...fields },
      protocolVersion: PROTOCOL_VERSION,
      ...chain,
    };
  }

  private serialize<T>(work: () => Promise<T>): Promise<T> {
    const next = this.serialWork.then(work, work);
    this.serialWork = next.catch(() => undefined);
    return next;
  }

  private serializeMutation<T>(work: () => Promise<T>): Promise<T> {
    return this.serialize(async () => {
      this.assertWritable();
      if (this.identity.deviceCode !== 'L0' && (await this.store.getMeta(META.syncState)) === 'revoked') {
        this.closed = 'revoking';
      }
      this.assertWritable();
      return work();
    });
  }
}

function readClubAcks117(raw: string | null): Map<string, ClubAck117> {
  const acks = new Map<string, ClubAck117>();
  if (raw === null) return acks;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return acks;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return acks;
  for (const [opId, status] of Object.entries(parsed as Record<string, unknown>)) {
    if (opId.length > 0 && (status === 'applied' || status === 'duplicate')) acks.set(opId, status);
  }
  return new Map([...acks].slice(-CLUB_ACK_LIMIT_117));
}

function carriesClubAck117(op: Operation): boolean {
  return op.redemption !== undefined || (op.entity === 'redemption' && op.kind === 'update');
}

function mutationKeys(op: Operation): string[] {
  const counterReversal = op.counterReversal117;
  return [
    recordKey(op.entity, op.entityId),
    ...(op.counterQuote ? [recordKey('quote', String(op.fields.quoteId))] : []),
    ...(op.counterSale117 ? [recordKey('quote', String(op.fields.quoteId))] : []),
    ...(op.bookingClient117 ? [recordKey('quote', String(op.fields.quoteId))] : []),
    ...(op.orderCancel118 ? [recordKey('orderMarks118', op.entityId)] : []),
    ...(op.quoteDiscount118 ? [recordKey(QUOTE_DISCOUNT_ENTITY118, op.entityId)] : []),
    ...(op.initialPayment ? [recordKey('payment', op.initialPayment.id)] : []),
    ...(counterReversal ? [
      recordKey('payment', counterReversal.payment.id),
      recordKey('quote', counterReversal.quote.id),
    ] : []),
    ...(op.pageVisibility117 ? [
      recordKey('setting', op.pageVisibility117.settingId),
      ...(op.pageVisibility117.pageMeta ? [recordKey('pageMeta118', 'global')] : []),
    ] : []),
    ...(op.redemption ? [recordKey('redemption', op.redemption.id)] : []),
    ...(op.giftCancel ? [recordKey('order', op.giftCancel.orderId)] : []),
  ];
}

export interface CarriedWork117 {
  ops: Operation[];
  records: LocalRecord[];
  /** Only the work «Llevarlo a mi cuenta» copied here; older parked work of the account stays out. */
  carried?: { opIds: readonly string[] };
}

export type CarriedRefusal = Operation & { reason: string };

export interface CarriedSend117 {
  refused: CarriedRefusal[];
  pending: Operation[];
  records: LocalRecord[];
}

/**
 * Sends the work copied from a guest phone to its account through the same engine rules as a linked device: pending
 * order, protected CAS revisions, the atomic refund payload and its materialized reversals are handled together, and
 * each result is taken from the Worker's canonical ACK. It works on a scratch store before the phone is wiped, so a
 * refusal or failure leaves the guest work untouched. Only when every operation was acknowledged (or paired with its
 * atomic order ACK) does it return the canonical records with nothing left to push.
 */
export async function sendCarriedWork117(
  carried: CarriedWork117,
  epoch: string,
  identity: EngineIdentity,
  transport: Transport,
  newId: () => string,
): Promise<CarriedSend117> {
  // A parked copy of the account can also hold older pending work (saved when signing out): only what «Llevarlo a mi
  // cuenta» copied travels here, in its saved order, with the materialized reversals of its atomic reactivations.
  const ids = new Set(carried.carried?.opIds ?? []);
  const paired = new Set<string>();
  for (const op of carried.ops) {
    if (!ids.has(op.opId)) continue;
    const payload = op.entity === 'order' && op.kind === 'update' ? op.reactivateRefund117 : undefined;
    if (!payload || payload.reversals.length === 0) continue;
    for (const other of carried.ops) {
      if (other.opId === op.opId || other.entity !== 'payment' || other.kind !== 'append') continue;
      if (payload.reversals.some(({ paymentId, reversalId }) =>
        other.entityId === reversalId && other.fields.reverses === paymentId)) paired.add(other.opId);
    }
  }
  const ops = carried.ops.filter((op) => ids.has(op.opId) || paired.has(op.opId));
  const seedKeys = new Set<string>();
  for (const op of ops) {
    seedKeys.add(recordKey(op.entity, op.entityId));
    if (op.initialPayment) seedKeys.add(recordKey('payment', op.initialPayment.id));
    if (op.counterQuote) seedKeys.add(recordKey('quote', String(op.fields.quoteId)));
    if (op.counterSale117) seedKeys.add(recordKey('quote', String(op.fields.quoteId)));
    if (op.bookingClient117) seedKeys.add(recordKey('quote', String(op.fields.quoteId)));
    if (op.orderCancel118) seedKeys.add(recordKey('orderMarks118', op.entityId));
    if (op.quoteDiscount118) seedKeys.add(recordKey(QUOTE_DISCOUNT_ENTITY118, op.entityId));
  }
  const scratch = new MemoryRecordStore();
  await scratch.setMeta({
    deviceId: identity.deviceId,
    deviceCode: identity.deviceCode,
    [META.epoch]: epoch,
    [META.ordersCapability]: ORDERS_CAPABILITY,
  });
  const records = new Map<string, LocalRecord>();
  for (const record of carried.records) {
    const key = recordKey(record.entity, record.id);
    if (seedKeys.has(key)) records.set(key, clone(record));
  }
  if (records.size > 0) await scratch.applyPullPage([...records.values()], {});
  for (const op of ops) {
    const record = records.get(recordKey(op.entity, op.entityId)) ?? {
      entity: op.entity,
      id: op.entityId,
      revision: 0,
      lastOpId: null,
      updatedBy: null,
      seq: 0,
      deleted: false,
      fields: { ...op.fields },
    };
    await scratch.saveLocalMutation(clone(record), clone(op));
  }
  const conflictReasons = new Map<string, string>();
  const pushOnly: Transport = {
    push: async (request) => {
      const response = await transport.push(request);
      if (response.status === 200) {
        const body = response.body as PushResponse;
        if (Array.isArray(body.results)) {
          for (const result of body.results) {
            if (result.status === 'conflict' && typeof result.reason === 'string') conflictReasons.set(result.opId, result.reason);
          }
        }
      }
      return response;
    },
    pull: async () => ({
      status: 200,
      body: { epoch, records: [], nextCursor: 0, hasMore: false, folioHighWater: 0, capabilities: [ORDERS_CAPABILITY] },
    }),
  };
  const engine = new SyncEngine(scratch, pushOnly, identity, newId);
  const report = await engine.sync();
  if (report.state !== 'synced' && report.state !== 'backoff') {
    throw new Error('No pude llegar a tu cuenta. No se borró nada: vuelve a intentarlo.');
  }
  const pending = (await scratch.listPending()).map((entry) => entry.op);
  const failed = await scratch.listFailed();
  const conflicts = await scratch.listConflicts();
  const reasons = new Map<string, string>();
  const operations = new Map<string, Operation>();
  for (const entry of failed) {
    reasons.set(entry.op.opId, entry.reason);
    operations.set(entry.op.opId, entry.op);
  }
  for (const conflict of conflicts) {
    if (!operations.has(conflict.opId)) operations.set(conflict.opId, conflict.op);
    if (!reasons.has(conflict.opId)) reasons.set(conflict.opId, conflictReasons.get(conflict.opId) ?? 'conflict');
  }
  if (report.state === 'backoff') {
    for (const op of pending) {
      if (!operations.has(op.opId)) operations.set(op.opId, op);
      if (!reasons.has(op.opId)) reasons.set(op.opId, 'sin_respuesta');
    }
  }
  const refused = [...new Set([...ops.map((op) => op.opId), ...operations.keys()])]
    .filter((opId) => reasons.has(opId) && operations.has(opId))
    .map((opId) => ({ ...operations.get(opId)!, reason: reasons.get(opId)! }));
  if (refused.length > 0) {
    return { refused, pending, records: carried.records };
  }
  if (report.state !== 'synced') {
    throw new Error('No pude llegar a tu cuenta. No se borró nada: vuelve a intentarlo.');
  }
  if (pending.length > 0) {
    throw new Error('No pude llegar a tu cuenta. No se borró nada: vuelve a intentarlo.');
  }
  return { refused: [], pending, records: await scratch.listRecords() };
}

/**
 * #621: huella del ajuste de una op: su ficha junto con cada campo que toca. Solo setting:global con primer hold
 * update y shelf117 habilita el ajuste por campo; se incluyen todos los campos del hold para no partir
 * preferencia/stock, y cualquier op posterior que pise uno de ellos espera en cola.
 */
function adjustmentFingerprints(op: Operation): string[] {
  const key = opRecordKey(op);
  const fields = Object.keys(op.fields);
  return fields.length > 0 ? fields.map((field) => `${key}#${field}`) : [`${key}#${op.kind}`];
}

function isSettingGlobalShelfUpdateHold(op: Operation): boolean {
  return op.entity === 'setting' && op.entityId === SETTING_ID && op.kind === 'update' && changesShelf541(op.entity, op.fields);
}
