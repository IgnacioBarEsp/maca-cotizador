import type { AgendaItem117, EditDeliveryAction117, OrdersProps117 } from '../order/orderTypes117';
import type { BookForm117, Rules117 } from '../order/bookingRules117';
export type { EditDeliveryAction117 };
import type { DeliveryMode, OrderState } from '../../../shared/src/domain/order';
import { shownShifts } from '../../../shared/src/domain/delivery';
import { localDate } from '../../../shared/src/domain/quote';
import type { Conflict, FailedOp, LocalRecord, PendingOp } from '../../../shared/src/protocol/store';

export const EDIT_DELIVERY_SAVED_NOTICE_117 = 'Entrega actualizada en la agenda';
export const EDIT_DELIVERY_CONFLICT_NOTICE_117 = 'No se guardó tu cambio en entrega. Otra persona cambió este pedido.';
export const EDIT_DELIVERY_REJECTED_NOTICE_117 = 'No se guardó tu cambio en entrega. Revisa la entrega vigente y vuelve a intentarlo.';
export const EDIT_DELIVERY_REJECTED_CHECKING_NOTICE_117 = 'No se guardó tu cambio en entrega. Revisa la entrega vigente.';
export const EDIT_DELIVERY_REJECTED_BLOCKED_NOTICE_117 = 'No se guardó tu cambio en entrega. El intento fallido sigue bloqueando el pedido; resuélvelo en Guardado para continuar.';
export const EDIT_DELIVERY_REJECTED_PERMISSION_NOTICE_117 = 'No se guardó tu cambio en entrega. No tienes permiso de pedidos para quitar el intento fallido; resuélvelo en Guardado.';
export const EDIT_DELIVERY_REJECTED_SCOPE_NOTICE_117 = 'No se guardó tu cambio en entrega. La sesión o el taller cambiaron; revisa el aviso en Guardado.';
export const EDIT_DELIVERY_RECOVERED_NOTICE_117 = 'Se quitó el intento fallido. Revisa la entrega vigente y vuelve a intentarlo.';
export const EDIT_DELIVERY_RECOVERED_STILL_BLOCKED_NOTICE_117 = 'Se quitó este intento fallido, pero otro aviso sigue bloqueando el pedido. Resuélvelo en Guardado para continuar.';
export const EDIT_DELIVERY_RECOVERY_ACTION_117 = 'Quitar intento fallido y revisar entrega';
export const EDIT_DELIVERY_RECOVERY_CONFIRM_NOTICE_117 = 'Este paso es irreversible. Se quitará solo este intento rechazado. Tu borrador se conserva para corregir la entrega y guardar una nueva.';
export const EDIT_DELIVERY_RECOVERY_CONFIRM_ACTION_117 = 'Sí, quitar intento fallido';
export const EDIT_DELIVERY_RECOVERY_CANCEL_117 = 'Cancelar';
export const EDIT_DELIVERY_RECOVERY_BUSY_117 = 'Quitando intento fallido…';
export const EDIT_DELIVERY_RESOLVE_SAVED_117 = 'Ir a Guardado';
export const EDIT_DELIVERY_PENDING_NOTICE_117 = 'Guardando entrega…';
export const EDIT_DELIVERY_OFFLINE_NOTICE_117 = 'Sin conexión. Tu cambio de entrega quedó pendiente y se enviará al volver la conexión.';
export const EDIT_DELIVERY_SAVE_ERROR_117 = 'No se pudo guardar la entrega. Inténtalo de nuevo.';

export type EditDeliveryValues117 = Pick<
  BookForm117,
  'job' | 'day' | 'ship' | 'pickup' | 'shift' | 'dest' | 'addr' | 'zone' | 'details' | 'driver' | 'surprise' | 'card' | 'reason'
>;

/** Normalized delivery payload sent by the editor; it never carries charges, payments or the folio to overwrite. */
export type EditDeliveryInput117 = {
  job: string;
  day: string;
  ship: boolean;
  pickup: string;
  shift: string;
  dest: string;
  addr: string;
  zone: string;
  details: string;
  driver: string;
  surprise: boolean;
  card: string;
  reason: string;
  shiftId: string | null;
  zoneId: string | null;
};

/** The delivery snapshot opened by the editor, used by the core action to reject a stale write. */
export type EditDeliveryExpected117 = {
  orderId: string;
  folio: string;
  state: OrderState;
  deliveryDate: string;
  modality: DeliveryMode;
  shiftId: string | null;
  deliveryTime: string | null;
  shippingCents: number;
  totalCents: number;
  job: string;
  zone: string;
  shift: string;
  address: string;
  addressRefs: string;
  recipientName: string;
  cardMessage: string;
  driver: string;
  surprise: boolean;
  revision?: number;
};

export type EditDeliveryRequest117 = {
  orderId: string;
  expected: EditDeliveryExpected117;
  delivery: EditDeliveryInput117;
};

/** Typed core action (`OrderAction117`) built from the editor request; `delivery` fields stay flat and the opened revision travels as `baseRevision`. */
export type EditDeliverySaveResult117 =
  | { status: 'saved'; item?: AgendaItem117 }
  | { status: 'pending'; opId: string; item?: AgendaItem117 }
  | { status: 'conflict'; current?: AgendaItem117; message?: string }
  | { status: 'rejected'; current?: AgendaItem117; message?: string; reason?: string }
  | { status: 'error'; message: string };

/** Real acknowledgement state of a queued delivery edit, read from the engine store by opId. */
export type EditDeliveryAck117 =
  | { status: 'pending'; opId: string }
  | { status: 'acknowledged'; order: LocalRecord | null }
  | { status: 'conflict'; current: LocalRecord | null }
  | { status: 'rejected'; reason: string; current: LocalRecord | null }
  | { status: 'stale' };

function localOrderRecord(record: unknown): LocalRecord | null {
  if (record === null || typeof record !== 'object') return null;
  const raw = record as Partial<LocalRecord> & { fields?: unknown; entity?: unknown; id?: unknown };
  if (typeof raw.entity !== 'string' || typeof raw.id !== 'string' || raw.fields === null || typeof raw.fields !== 'object') return null;
  return {
    entity: raw.entity as LocalRecord['entity'],
    id: raw.id,
    revision: typeof raw.revision === 'number' ? raw.revision : 0,
    lastOpId: typeof raw.lastOpId === 'string' ? raw.lastOpId : null,
    updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy : null,
    seq: typeof raw.seq === 'number' ? raw.seq : 0,
    deleted: raw.deleted === true,
    fields: raw.fields as LocalRecord['fields'],
  };
}

function entryOpId(entry: unknown): string | null {
  if (entry === null || typeof entry !== 'object') return null;
  const raw = entry as { op?: { opId?: unknown }; opId?: unknown };
  if (raw.op && typeof raw.op.opId === 'string') return raw.op.opId;
  return typeof raw.opId === 'string' ? raw.opId : null;
}

/**
 * Mirrors #555: the queued op is pending while the outbox still has its opId; a server rejection or conflict
 * wins and returns the canonical order to review; once the outbox forgets it only the canonical record confirms it.
 * On a phone without an account there is no server ACK, so the local write is already the truth.
 */
export function editDeliveryAckState117(
  records: readonly LocalRecord[],
  pending: readonly PendingOp[],
  failed: readonly FailedOp[],
  conflicts: readonly Conflict[],
  orderId: string,
  opId: string,
  { local = false }: { local?: boolean } = {},
): Exclude<EditDeliveryAck117, { status: 'stale' }> {
  const order = records.find((record) => record.entity === 'order' && record.id === orderId) ?? null;
  const failure = failed.find((entry) => entryOpId(entry) === opId);
  if (failure) {
    const canonical = localOrderRecord((failure as unknown as { record?: unknown }).record)
      ?? (order && !order.deleted ? order : null);
    return { status: 'rejected', reason: failure.reason || 'invalid', current: canonical };
  }
  const conflict = conflicts.find((entry) => entryOpId(entry) === opId);
  if (conflict) {
    const canonical = localOrderRecord((conflict as unknown as { current?: unknown }).current)
      ?? (order && !order.deleted ? order : null);
    return { status: 'conflict', current: canonical };
  }
  if (pending.some((entry) => entryOpId(entry) === opId)) {
    if (local && order && !order.deleted) return { status: 'acknowledged', order };
    return { status: 'pending', opId };
  }
  if (!order || order.deleted) return { status: 'rejected', reason: 'gone', current: null };
  return { status: 'acknowledged', order };
}

/** Reads the real ACK state for one queued edit from the session store, guarded by the live session scope. */
export async function readEditDeliveryAck117(
  props: OrdersProps117,
  orderId: string,
  opId: string,
): Promise<EditDeliveryAck117> {
  const live = (): boolean => props.current() && (!props.port.current || props.port.current(props.ctx));
  if (!live()) return { status: 'stale' };
  const store = props.port.deps.store;
  try {
    const readDeviceId = typeof store.getMeta === 'function'
      ? Promise.resolve().then(() => store.getMeta('deviceId')).catch(() => undefined)
      : Promise.resolve(undefined);
    const [records, pending, failed, conflicts, deviceId] = await Promise.all([
      store.listRecords(),
      store.listPending(),
      store.listFailed(),
      store.listConflicts(),
      readDeviceId,
    ]);
    if (!live()) return { status: 'stale' };
    return editDeliveryAckState117(records, pending, failed, conflicts, orderId, opId, { local: deviceId === null });
  } catch {
    return live() ? { status: 'pending', opId } : { status: 'stale' };
  }
}

/**
 * UI port for saving an edited delivery. `Orders117` connects it to the core `OrderAction117`
 * (`kind: 'editDelivery'`) and `applyOrder117` without the form knowing about Workers, storage or charge fields.
 */
export type EditDeliveryPort117 = (request: EditDeliveryRequest117) => Promise<EditDeliverySaveResult117 | void>;

export type EditDeliveryDraftScope117 = {
  workshop: string;
  session: string;
  orderId: string;
};

const DRAFT_PREFIX = 'maca.editDelivery117:';
const memoryDrafts = new Map<string, string>();

function storage(): Storage | null {
  try {
    const candidate = (globalThis as { sessionStorage?: Storage }).sessionStorage;
    return candidate ?? null;
  } catch {
    return null;
  }
}

function draftKey(scope: EditDeliveryDraftScope117): string {
  return `${DRAFT_PREFIX}${encodeURIComponent(scope.workshop)}\u0002${encodeURIComponent(scope.session)}\u0002${encodeURIComponent(scope.orderId)}`;
}

function readRaw(key: string): string | null {
  try {
    const store = storage();
    if (store) return store.getItem(key);
  } catch {
    // Fall through to the in-memory copy of this session.
  }
  return memoryDrafts.get(key) ?? null;
}

function writeRaw(key: string, value: string): void {
  try {
    const store = storage();
    if (store) {
      store.setItem(key, value);
      return;
    }
  } catch {
    // The in-memory copy still preserves the draft while this screen stays in the same session.
  }
  memoryDrafts.set(key, value);
}

function removeRaw(key: string): void {
  memoryDrafts.delete(key);
  try {
    storage()?.removeItem(key);
  } catch {
    // Nothing else to clear.
  }
}

const DRAFT_FIELDS = [
  'job', 'day', 'ship', 'pickup', 'shift', 'dest', 'addr', 'zone', 'details', 'driver', 'surprise', 'card', 'reason',
] as const;

function validDraftForm(value: unknown): Partial<EditDeliveryValues117> {
  if (typeof value !== 'object' || value === null) return {};
  const raw = value as Record<string, unknown>;
  const out: Partial<EditDeliveryValues117> = {};
  for (const key of DRAFT_FIELDS) {
    const entry = raw[key];
    if (key === 'ship' || key === 'surprise') {
      if (typeof entry === 'boolean') out[key] = entry;
    } else if (typeof entry === 'string') {
      (out as Record<string, unknown>)[key] = entry;
    }
  }
  return out;
}

/** Reads a draft only when it belongs to this exact workshop, session and order. Crossed drafts are ignored. */
export function readEditDeliveryDraft117(scope: EditDeliveryDraftScope117): Partial<EditDeliveryValues117> | null {
  const raw = readRaw(draftKey(scope));
  if (raw === null) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (
      parsed === null ||
      typeof parsed !== 'object' ||
      parsed.version !== 1 ||
      parsed.workshop !== scope.workshop ||
      parsed.session !== scope.session ||
      parsed.orderId !== scope.orderId ||
      typeof parsed.form !== 'object'
    ) {
      return null;
    }
    return validDraftForm(parsed.form);
  } catch {
    return null;
  }
}

export function writeEditDeliveryDraft117(scope: EditDeliveryDraftScope117, form: EditDeliveryValues117): void {
  const values: Record<string, unknown> = {};
  for (const key of DRAFT_FIELDS) values[key] = form[key];
  writeRaw(draftKey(scope), JSON.stringify({
    version: 1,
    workshop: scope.workshop,
    session: scope.session,
    orderId: scope.orderId,
    folio: '',
    form: values,
  }));
}

export function clearEditDeliveryDraft117(scope: EditDeliveryDraftScope117): void {
  removeRaw(draftKey(scope));
}

const PENDING_PREFIX = `${DRAFT_PREFIX}pending:`;

function pendingKey(scope: EditDeliveryDraftScope117): string {
  return `${PENDING_PREFIX}${encodeURIComponent(scope.workshop)}\u0002${encodeURIComponent(scope.session)}\u0002${encodeURIComponent(scope.orderId)}`;
}

/** Follows one queued delivery edit across closing/reopening the editor, always tied to its exact session scope. */
export function writeEditDeliveryPending117(scope: EditDeliveryDraftScope117, opId: string): void {
  writeRaw(pendingKey(scope), JSON.stringify({
    version: 1,
    workshop: scope.workshop,
    session: scope.session,
    orderId: scope.orderId,
    opId,
  }));
}

export function readEditDeliveryPending117(scope: EditDeliveryDraftScope117): string | null {
  const raw = readRaw(pendingKey(scope));
  if (raw === null) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (
      parsed === null ||
      typeof parsed !== 'object' ||
      parsed.version !== 1 ||
      parsed.workshop !== scope.workshop ||
      parsed.session !== scope.session ||
      parsed.orderId !== scope.orderId ||
      typeof parsed.opId !== 'string' ||
      parsed.opId.length === 0
    ) {
      return null;
    }
    return parsed.opId;
  } catch {
    return null;
  }
}

export function clearEditDeliveryPending117(scope: EditDeliveryDraftScope117): void {
  removeRaw(pendingKey(scope));
}

export type EditDeliveryRecoveryReason117 =
  | 'scope'
  | 'permission'
  | 'unavailable'
  | 'missing'
  | 'not-edit'
  | 'missing-order'
  | 'closed'
  | 'gone'
  | 'other'
  | 'error';

export type EditDeliveryRecovery117 =
  | { status: 'stale' }
  | { status: 'recoverable'; opId: string; orderId: string }
  | { status: 'blocked'; opId: string; orderId: string; reason: EditDeliveryRecoveryReason117 };

export type EditDeliveryRecoveryResult117 =
  | { status: 'stale' }
  | { status: 'recovered'; opId: string; orderId: string; stillBlocked: boolean }
  | { status: 'blocked'; opId: string; orderId: string; reason: EditDeliveryRecoveryReason117 };

export type EditDeliveryRecoveryInput117 = {
  records: readonly LocalRecord[];
  failed: readonly FailedOp[];
  conflicts: readonly Conflict[];
  orderId: string;
  opId: string;
  /** Verification after an explicit discard: target absence is expected, other blockers still count. */
  ignoreTarget?: boolean;
};

const EDIT_DELIVERY_OP_FIELDS = [
  'deliveryDate', 'modality', 'deliveryTime', 'shiftId', 'zoneId', 'address', 'addressRefs',
  'recipientName', 'recipientPhone', 'cardMessage', 'deliveryMedium', 'booking117',
] as const;

function scopeFromProps117(props: OrdersProps117, orderId: string): EditDeliveryDraftScope117 {
  const data = (props.ctx as { data?: { workshop?: string; sessionKey?: string } } | undefined)?.data;
  return {
    workshop: typeof data?.workshop === 'string' ? data.workshop : '',
    session: typeof data?.sessionKey === 'string' ? data.sessionKey : '',
    orderId,
  };
}

/** Exact workshop, session and order of this edit attempt. Another scope never reads or removes its failure. */
export function sameEditDeliveryScope117(a: EditDeliveryDraftScope117, b: EditDeliveryDraftScope117): boolean {
  return a.workshop === b.workshop && a.session === b.session && a.orderId === b.orderId;
}

function entryOpObject117(entry: unknown): Record<string, unknown> | null {
  if (entry === null || typeof entry !== 'object') return null;
  const op = (entry as { op?: unknown }).op;
  return op !== null && typeof op === 'object' ? op as Record<string, unknown> : null;
}

function isEditDeliveryOp117(op: Record<string, unknown> | null, orderId: string): boolean {
  if (op === null) return false;
  if (op.entity !== 'order' || op.kind !== 'update' || op.entityId !== orderId) return false;
  const fields = op.fields;
  if (fields === null || typeof fields !== 'object') return false;
  const record = fields as Record<string, unknown>;
  return EDIT_DELIVERY_OP_FIELDS.some((key) => Object.prototype.hasOwnProperty.call(record, key));
}

function impactsOrder117(
  op: Record<string, unknown> | null,
  current: unknown,
  orderId: string,
  quoteId: string | null,
  paymentIds: ReadonlySet<string>,
): boolean {
  if (op === null) return false;
  const entity = typeof op.entity === 'string' ? op.entity : '';
  const entityId = typeof op.entityId === 'string' ? op.entityId : '';
  const fields = op.fields !== null && typeof op.fields === 'object' ? op.fields as Record<string, unknown> : {};
  const currentId = current !== null && typeof current === 'object' ? (current as { id?: unknown }).id : undefined;
  if (entity === 'order' && (
    entityId === orderId
    || (typeof fields.quoteId === 'string' && fields.quoteId.length > 0 && fields.quoteId === quoteId)
    || currentId === orderId
  )) return true;
  if ((entity === 'payment' || entity === 'payments') && (
    paymentIds.has(entityId) || entityId === orderId || fields.orderId === orderId
  )) return true;
  if (['quote', 'quotation', 'sent', 'proposal', 'sentQuote'].includes(entity) && quoteId !== null && (
    entityId === quoteId || fields.proposal === quoteId || fields.quoteId === quoteId
  )) return true;
  return false;
}

function computeEditDeliveryRecovery117(input: EditDeliveryRecoveryInput117): EditDeliveryRecovery117 {
  const { records, failed, conflicts, orderId, opId } = input;
  const failure = input.ignoreTarget ? null : failed.find((entry) => entryOpId(entry) === opId) ?? null;
  if (!input.ignoreTarget) {
    if (!failure) return { status: 'blocked', opId, orderId, reason: 'missing' };
    if (!isEditDeliveryOp117(entryOpObject117(failure), orderId)) {
      return { status: 'blocked', opId, orderId, reason: 'not-edit' };
    }
    if (failure.reason === 'gone') {
      return { status: 'blocked', opId, orderId, reason: 'gone' };
    }
  }
  const order = records.find((record) => record.entity === 'order' && record.id === orderId && !record.deleted);
  if (!order) return { status: 'blocked', opId, orderId, reason: 'missing-order' };
  const orderFields = order.fields as Record<string, unknown>;
  const state = typeof orderFields.state === 'string' ? orderFields.state : '';
  if (state === 'entregado' || state === 'cancelado') {
    return { status: 'blocked', opId, orderId, reason: 'closed' };
  }
  const canonical = failure && failure.record !== null && typeof failure.record === 'object'
    ? failure.record as unknown as { deleted?: unknown; fields?: unknown }
    : null;
  if (canonical !== null) {
    if (canonical.deleted === true) return { status: 'blocked', opId, orderId, reason: 'missing-order' };
    const canonicalFields = canonical.fields !== null && typeof canonical.fields === 'object'
      ? canonical.fields as Record<string, unknown>
      : null;
    const canonicalState = canonicalFields !== null && typeof canonicalFields.state === 'string'
      ? canonicalFields.state
      : '';
    if (canonicalState === 'entregado' || canonicalState === 'cancelado') {
      return { status: 'blocked', opId, orderId, reason: 'closed' };
    }
  }
  const quoteId = typeof orderFields.quoteId === 'string' && orderFields.quoteId.length > 0
    ? orderFields.quoteId
    : null;
  const paymentIds = new Set(records
    .filter((record) => record.entity === 'payment' && !record.deleted
      && record.fields !== null && typeof record.fields === 'object'
      && (record.fields as Record<string, unknown>).orderId === orderId)
    .map((record) => record.id));
  const otherFailed = failed.some((entry) =>
    entryOpId(entry) !== opId
    && impactsOrder117(entryOpObject117(entry), null, orderId, quoteId, paymentIds));
  const otherConflicts = conflicts.some((entry) =>
    impactsOrder117(
      entryOpObject117(entry),
      (entry as unknown as { current?: unknown }).current,
      orderId,
      quoteId,
      paymentIds,
    ));
  if (otherFailed || otherConflicts) {
    return { status: 'blocked', opId, orderId, reason: 'other' };
  }
  return { status: 'recoverable', opId, orderId };
}

/** Pure preflight: only this exact rejected edit op, with no other failed/conflict blocker, may be removed in one action. */
export function editDeliveryRecoveryPlan117(input: EditDeliveryRecoveryInput117): EditDeliveryRecovery117 {
  return computeEditDeliveryRecovery117(input);
}

function editDeliveryPropsLive117(props: OrdersProps117): boolean {
  return props.current() && (!props.port.current || props.port.current(props.ctx));
}

function canRecoverOrders117(props: OrdersProps117, allowed?: boolean): boolean {
  return allowed !== false && (props.canWrite ? props.canWrite('pedidos') : true);
}

/**
 * Reads whether the failed attempt of this exact edit can be removed without touching other failed ops,
 * permissions or the canonical order. A changed workshop/session or a lost permission never qualifies.
 */
export async function readEditDeliveryRecovery117(
  props: OrdersProps117,
  scope: EditDeliveryDraftScope117,
  orderId: string,
  opId: string,
  allowed?: boolean,
): Promise<EditDeliveryRecovery117> {
  if (scope.orderId !== orderId || !sameEditDeliveryScope117(scope, scopeFromProps117(props, orderId))) {
    return { status: 'blocked', opId, orderId, reason: 'scope' };
  }
  if (!opId) return { status: 'blocked', opId, orderId, reason: 'missing' };
  if (!editDeliveryPropsLive117(props)) return { status: 'stale' };
  if (!canRecoverOrders117(props, allowed)) return { status: 'blocked', opId, orderId, reason: 'permission' };
  try {
    const store = props.port.deps.store;
    if (!store || typeof store.listRecords !== 'function' || typeof store.listFailed !== 'function' || typeof store.listConflicts !== 'function') {
      return { status: 'blocked', opId, orderId, reason: 'unavailable' };
    }
    const [records, failed, conflicts] = await Promise.all([
      store.listRecords(), store.listFailed(), store.listConflicts(),
    ]);
    if (!editDeliveryPropsLive117(props)) return { status: 'stale' };
    if (!sameEditDeliveryScope117(scope, scopeFromProps117(props, orderId))) {
      return { status: 'blocked', opId, orderId, reason: 'scope' };
    }
    if (!canRecoverOrders117(props, allowed)) return { status: 'blocked', opId, orderId, reason: 'permission' };
    return computeEditDeliveryRecovery117({ records, failed, conflicts, orderId, opId });
  } catch {
    return editDeliveryPropsLive117(props)
      ? { status: 'blocked', opId, orderId, reason: 'error' }
      : { status: 'stale' };
  }
}

/**
 * Explicit recovery of one rejected delivery edit: removes only its failed notice through the existing engine/store API,
 * with `erases=false` so a record is never silently deleted, then verifies whether other blockers remain.
 * The draft is deliberately untouched: only the real ACK may clear it.
 */
export async function discardEditDeliveryFailure117(
  props: OrdersProps117,
  scope: EditDeliveryDraftScope117,
  orderId: string,
  opId: string,
  allowed?: boolean,
): Promise<EditDeliveryRecoveryResult117> {
  if (scope.orderId !== orderId || !sameEditDeliveryScope117(scope, scopeFromProps117(props, orderId))) {
    return { status: 'blocked', opId, orderId, reason: 'scope' };
  }
  if (!opId) return { status: 'blocked', opId, orderId, reason: 'missing' };
  if (!editDeliveryPropsLive117(props)) return { status: 'stale' };
  if (!canRecoverOrders117(props, allowed)) return { status: 'blocked', opId, orderId, reason: 'permission' };
  const preflight = await readEditDeliveryRecovery117(props, scope, orderId, opId, allowed);
  if (preflight.status === 'stale') return preflight;
  if (preflight.status !== 'recoverable') {
    return { status: 'blocked', opId, orderId, reason: preflight.reason };
  }
  if (!editDeliveryPropsLive117(props) || !sameEditDeliveryScope117(scope, scopeFromProps117(props, orderId))) {
    return { status: 'stale' };
  }
  if (!canRecoverOrders117(props, allowed)) return { status: 'blocked', opId, orderId, reason: 'permission' };
  try {
    const deps = props.port.deps as unknown as {
      engine?: { discardFailed?: (opIds: string | readonly string[], erases?: boolean) => Promise<void> };
      store?: { discardFailed?: (opId: string, record?: LocalRecord | null) => Promise<void> };
    };
    const engine = deps.engine;
    const store = deps.store;
    if (engine && typeof engine.discardFailed === 'function') {
      await engine.discardFailed(opId, false);
    } else if (store && typeof store.discardFailed === 'function') {
      await store.discardFailed(opId, null);
    } else {
      return { status: 'blocked', opId, orderId, reason: 'unavailable' };
    }
    if (!editDeliveryPropsLive117(props)) return { status: 'stale' };
    let stillBlocked = true;
    try {
      const reader = props.port.deps.store;
      const [records, failed, conflicts] = await Promise.all([
        reader.listRecords(), reader.listFailed(), reader.listConflicts(),
      ]);
      const after = computeEditDeliveryRecovery117({
        records, failed, conflicts, orderId, opId, ignoreTarget: true,
      });
      stillBlocked = after.status !== 'recoverable';
    } catch {
      // Conservative: without a fresh read, never claim the order can continue.
      stillBlocked = true;
    }
    return { status: 'recovered', opId, orderId, stillBlocked };
  } catch {
    return editDeliveryPropsLive117(props)
      ? { status: 'blocked', opId, orderId, reason: 'error' }
      : { status: 'stale' };
  }
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function norm(value: string): string {
  return value.trim().toLowerCase();
}

export function isEditableOrder117(item: AgendaItem117 | null | undefined): boolean {
  if (!item) return false;
  return item.order.state !== 'cancelado' && item.order.state !== 'entregado';
}

export function editDeliveryExpected117(item: AgendaItem117): EditDeliveryExpected117 {
  const order = item.order;
  const fields = order.fields as Record<string, unknown>;
  const meta = item.meta as unknown as Record<string, unknown>;
  const revision = (order as unknown as { revision?: unknown }).revision;
  return {
    orderId: order.id,
    folio: order.folio,
    state: order.state,
    deliveryDate: order.deliveryDate,
    modality: order.modality,
    shiftId: order.shiftId,
    deliveryTime: order.deliveryTime,
    shippingCents: order.shippingCents,
    totalCents: order.totalCents,
    job: text(meta.job),
    zone: text(meta.zone),
    shift: text(meta.shift),
    address: text(fields.address),
    addressRefs: text(fields.addressRefs),
    recipientName: text(fields.recipientName),
    cardMessage: text(fields.cardMessage),
    driver: text(meta.driver),
    surprise: meta.surprise === true,
    ...(typeof revision === 'number' && Number.isSafeInteger(revision) ? { revision } : {}),
  };
}

export function startEditDelivery117(item: AgendaItem117, rules: Rules117): BookForm117 {
  const order = item.order;
  const fields = order.fields as Record<string, unknown>;
  const meta = item.meta as unknown as Record<string, unknown>;
  const shifts = rules.delivery.shifts;
  const zones = rules.delivery.zones;
  const ship = order.modality === 'envio';
  const shiftById = order.shiftId ? shifts.find((entry) => entry.id === order.shiftId) : undefined;
  const zoneId = text(fields.zoneId);
  const zoneById = zoneId ? zones.find((entry) => entry.id === zoneId) : undefined;
  const pickup = text(order.deliveryTime) || text(fields.deliveryTime) || '12:00';
  const shippingCents = Number.isSafeInteger(order.shippingCents) ? order.shippingCents : 0;
  return {
    job: text(meta.job),
    buyer: text(meta.buyer),
    channel: (text(meta.channel) || 'WhatsApp') as BookForm117['channel'],
    day: order.deliveryDate || text(fields.deliveryDate),
    ship,
    pickup,
    shift: text(meta.shift) || shiftById?.label || '',
    dest: text(fields.recipientName),
    addr: text(fields.address),
    zone: text(meta.zone) || zoneById?.name || '',
    details: text(fields.addressRefs),
    driver: text(meta.driver),
    surprise: meta.surprise === true,
    fee: (shippingCents / 100).toFixed(2),
    card: text(fields.cardMessage),
    amt: '0',
    method: 'transferencia',
    at: '',
    reason: '',
  };
}

function addLocalDays(date: Date, days: number): Date {
  const copy = new Date(date.getTime());
  copy.setDate(copy.getDate() + days);
  return copy;
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  if (month === 4 || month === 6 || month === 9 || month === 11) return 30;
  return 31;
}

function validDay(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1] ?? '0');
  const month = Number(match[2] ?? '0');
  const day = Number(match[3] ?? '0');
  return Number.isInteger(year) && year >= 1 && month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}

function validTime(value: string): boolean {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function lengthError117(b: BookForm117, shipping: boolean): string | null {
  if (b.job.length > 60) return 'El motivo del pedido es demasiado largo.';
  if (shipping) {
    if (b.dest.length > 120) return 'El destinatario es demasiado largo.';
    if (b.shift.length > 120) return 'El turno es demasiado largo.';
    if (b.zone.length > 120) return 'La zona es demasiado larga.';
    if (b.driver.length > 120) return 'El repartidor es demasiado largo.';
    if (b.addr.length > 500) return 'La dirección es demasiado larga.';
  }
  if (b.details.length > 500) return 'Los detalles son demasiado largos.';
  if (b.card.length > 500) return 'La tarjeta es demasiado larga.';
  return null;
}

export type EditDeliveryAssessment117 = {
  error: string;
  warnings: string[];
  shiftId: string | null;
  zoneId: string | null;
};

/**
 * Validates only delivery under the current workshop rules. Payment, fee, buyer, additions and totals stay frozen.
 */
export function assessEditDelivery117(b: BookForm117, r: Rules117, now: string): EditDeliveryAssessment117 {
  const shipping = b.ship === true;
  const activeShifts = shownShifts(r.delivery.shifts).filter((shift) => !shift.off);

  let shiftId: string | null = null;
  if (shipping) {
    const key = norm(b.shift);
    const found = activeShifts.find((shift) => norm(shift.label) === key);
    shiftId = found ? found.id : 'manual117';
  }
  let zoneId: string | null = null;
  if (shipping) {
    const key = norm(b.zone);
    const found = r.delivery.zones.find((zone) => norm(zone.name) === key);
    zoneId = found ? found.id : null;
  }

  const make = (error: string, warnings: string[]): EditDeliveryAssessment117 => ({
    error, warnings, shiftId, zoneId,
  });

  const deliveryComplete = shipping
    ? b.shift.trim() !== '' && b.addr.trim() !== '' && b.dest.trim() !== '' && b.zone.trim() !== ''
    : validTime(b.pickup);

  if (!b.day || !validDay(b.day) || !deliveryComplete) {
    return make('Completa la fecha y los datos de entrega.', []);
  }

  const longError = lengthError117(b, shipping);
  if (longError !== null) return make(longError, []);

  const warnings: string[] = [];
  const nowDate = new Date(now);
  if (Number.isFinite(nowDate.getTime())) {
    const leadDays = Math.ceil(r.leadHours / 24);
    const earliest = localDate(addLocalDays(nowDate, leadDays));
    if (b.day < earliest) warnings.push(`Se piden ${leadDays} días de anticipación.`);
  }

  if (shipping) {
    if (r.delivery.noDeliveryDates.includes(b.day)) {
      warnings.push('No hay envíos programados ese día.');
    }
    const key = norm(b.shift);
    const selected = activeShifts.find((shift) => norm(shift.label) === key);
    if (!selected) {
      warnings.push('Fuera de los turnos habituales.');
    } else {
      const weekday = new Date(`${b.day}T12:00:00`).getDay();
      if (!selected.weekdays.includes(weekday)) warnings.push('El turno no opera ese día.');
    }
    const zoneKey = norm(b.zone);
    if (r.delivery.zones.length > 0 && !r.delivery.zones.some((zone) => norm(zone.name) === zoneKey)) {
      warnings.push('Fuera de la zona de entrega.');
    }
  }

  if (warnings.length > 0 && b.reason.length > 200) {
    return make('El motivo de la excepción es demasiado largo.', warnings);
  }
  if (warnings.length > 0 && !b.reason.trim()) {
    return make('Escribe el motivo de la excepción para continuar.', warnings);
  }
  return make('', warnings);
}

export function editDeliveryRequest117(
  item: AgendaItem117,
  b: BookForm117,
  assessment: EditDeliveryAssessment117,
): EditDeliveryRequest117 {
  const shipping = b.ship === true;
  return {
    orderId: item.order.id,
    expected: editDeliveryExpected117(item),
    delivery: {
      job: b.job.trim(),
      day: b.day.trim(),
      ship: shipping,
      pickup: shipping ? '' : b.pickup.trim(),
      shift: shipping ? b.shift.trim() : '',
      dest: shipping ? b.dest.trim() : '',
      addr: shipping ? b.addr.trim() : '',
      zone: shipping ? b.zone.trim() : '',
      details: shipping ? b.details.trim() : '',
      driver: shipping ? b.driver.trim() : '',
      surprise: shipping ? Boolean(b.surprise) : false,
      card: b.card.trim(),
      reason: assessment.warnings.length === 0 ? '' : b.reason.replace(/[\u0000-\u001F\u007F]+/g, ' ').trim(),
      shiftId: shipping ? assessment.shiftId : null,
      zoneId: shipping ? assessment.zoneId : null,
    },
  };
}

export function editDeliveryAction117(request: EditDeliveryRequest117): EditDeliveryAction117 {
  const { delivery, expected } = request;
  return {
    kind: 'editDelivery',
    job: delivery.job,
    day: delivery.day,
    ship: delivery.ship,
    pickup: delivery.pickup,
    shift: delivery.shift,
    dest: delivery.dest,
    addr: delivery.addr,
    zone: delivery.zone,
    details: delivery.details,
    driver: delivery.driver,
    surprise: delivery.surprise,
    card: delivery.card,
    reason: delivery.reason,
    ...(typeof expected.revision === 'number' ? { baseRevision: expected.revision } : {}),
  };
}

export function isEditDeliveryConflict117(error: unknown): boolean {
  if (error !== null && typeof error === 'object') {
    const record = error as { conflict?: unknown; status?: unknown; message?: unknown };
    if (record.conflict === true || record.status === 'conflict') return true;
    if (typeof record.message === 'string' && /El pedido cambió|Otra persona cambió|revisi[oó]n|conflicto/i.test(record.message)) return true;
  }
  return typeof error === 'string' && /El pedido cambió|Otra persona cambió|revisi[oó]n|conflicto/i.test(error);
}
