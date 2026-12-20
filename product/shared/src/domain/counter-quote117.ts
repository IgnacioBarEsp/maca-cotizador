import { JSON_FIELD_MAX_BYTES, validateRecord } from './dictionary';
import {
  CANCEL_OUTCOMES, ORDER_STATES, PAYMENT_METHODS, orderQuoteSnapshot, orderTransition,
  type DeliveryMode, type OrderState, type PaymentMethod, type StateChange,
} from './order';
import { restoreDetailed117 } from './quote-details117';
import { localDate } from './quote';
import type { Fields, FieldValue } from '../protocol/types';

export const COUNTER_SALE_117_FIELD = 'counterSale117';
export const COUNTER_SALE_117_VERSION = 1;
export const COUNTER_SALE_117_REASON = 'Venta revertida en mostrador';
/** #624: server-written mark on the cancelled order of a compensatory counter-sale reversal. */
export const COUNTER_REVERSAL_117_FIELD = 'counterReversal117';
export const COUNTER_REVERSAL_117_VERSION = 1;

const ID = /^[A-Za-z0-9_-]{1,64}$/;
const FOLIO = /^(?:L0-\d{4,9}|D\d{1,9}-\d{4,9}(?:-[B-Z])?)$/;

export interface CounterSaleMarker117 {
  version: 1;
  orderId: string;
  paymentId: string;
  folio: string;
  deliverNow: boolean;
  method: PaymentMethod;
  amountCents: number;
  attemptId?: string;
  scope?: string;
  createdAt: string;
}

export type CounterSaleMarkerDraft117 = Omit<CounterSaleMarker117, 'folio'>;

export interface CounterReversalMarker117 {
  version: 1;
  orderId: string;
  quoteId: string;
  reversalPaymentId: string;
  originalPaymentId: string;
  cancelledAt: string;
}

export type CounterReversalMarkerInput117 = Omit<CounterReversalMarker117, 'version'>;

export interface CounterSaleOrderInput117 {
  quoteId: string;
  orderId: string;
  actor: string;
  at: string;
  deliverNow: boolean;
  name?: string;
  note?: string;
}

export interface CounterSaleReversalPlan117 {
  orderPatch: Fields;
  quoteFields: Fields;
  payment: { id: string; fields: Fields };
}

/** Canonical read of the quote marker/order/payment link, either live or already reversed (#624). */
export interface CounterSaleLink117 {
  kind: 'sale' | 'reversal';
  quoteId: string;
  orderId: string;
  /** Original positive payment of the sale. */
  paymentId: string;
  /** Inverse payment of an undone sale; null while the sale is live. */
  reversalPaymentId: string | null;
  folio: string;
  deliverNow: boolean;
  method: PaymentMethod;
  amountCents: number;
  createdAt: string;
}

function clean(value: string | null | undefined): string | null {
  const text = value?.trim();
  return text ? text : null;
}

function isShortId(value: unknown): value is string {
  return typeof value === 'string' && ID.test(value);
}

function isMethod(value: unknown): value is PaymentMethod {
  return typeof value === 'string' && (PAYMENT_METHODS as readonly string[]).includes(value);
}

function markerFrom(value: unknown): CounterSaleMarker117 | null {
  if (typeof value !== 'string') return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(value) as unknown;
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
  const entry = parsed as Record<string, unknown>;
  const version = entry.version;
  if (version !== COUNTER_SALE_117_VERSION) return null;
  if (!isShortId(entry.orderId) || !isShortId(entry.paymentId) || !isShortId(entry.folio)) return null;
  if (typeof entry.folio !== 'string' || !FOLIO.test(entry.folio)) return null;
  if (typeof entry.deliverNow !== 'boolean' || !isMethod(entry.method)) return null;
  if (typeof entry.amountCents !== 'number' || !Number.isSafeInteger(entry.amountCents) || entry.amountCents <= 0) return null;
  if (typeof entry.createdAt !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(entry.createdAt)) return null;
  if (entry.attemptId !== undefined && !isShortId(entry.attemptId)) return null;
  if (entry.scope !== undefined && (typeof entry.scope !== 'string' || entry.scope.length === 0 || entry.scope.length > 120)) return null;
  return {
    version: 1,
    orderId: entry.orderId,
    paymentId: entry.paymentId,
    folio: entry.folio,
    deliverNow: entry.deliverNow,
    method: entry.method,
    amountCents: entry.amountCents,
    createdAt: entry.createdAt,
    ...(entry.attemptId !== undefined ? { attemptId: entry.attemptId } : {}),
    ...(entry.scope !== undefined ? { scope: entry.scope } : {}),
  };
}

export function readCounterSaleMarker117(fields: Fields | null | undefined): CounterSaleMarker117 | null {
  if (!fields) return null;
  return markerFrom(fields[COUNTER_SALE_117_FIELD]);
}

export function counterSaleMarkerFields117(marker: CounterSaleMarker117): Fields {
  return { [COUNTER_SALE_117_FIELD]: JSON.stringify(marker) };
}

function reversalMarkerFrom(value: unknown): CounterReversalMarker117 | null {
  if (typeof value !== 'string') return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(value) as unknown;
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
  const entry = parsed as Record<string, unknown>;
  if (entry.version !== COUNTER_REVERSAL_117_VERSION) return null;
  if (!isShortId(entry.orderId) || !isShortId(entry.quoteId)
    || !isShortId(entry.reversalPaymentId) || !isShortId(entry.originalPaymentId)) return null;
  if (typeof entry.cancelledAt !== 'string'
    || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(entry.cancelledAt)) return null;
  return {
    version: 1,
    orderId: entry.orderId,
    quoteId: entry.quoteId,
    reversalPaymentId: entry.reversalPaymentId,
    originalPaymentId: entry.originalPaymentId,
    cancelledAt: entry.cancelledAt,
  };
}

export function readCounterReversalMarker117(fields: Fields | null | undefined): CounterReversalMarker117 | null {
  if (!fields) return null;
  return reversalMarkerFrom(fields[COUNTER_REVERSAL_117_FIELD]);
}

export function counterReversalMarkerFields117(marker: CounterReversalMarker117): Fields {
  return { [COUNTER_REVERSAL_117_FIELD]: JSON.stringify(marker) };
}

/** Builds the server-authorized mark persisted on the order inside the reversal batch. */
export function counterReversalMarker117(input: CounterReversalMarkerInput117): CounterReversalMarker117 {
  const marker: CounterReversalMarker117 = { version: 1, ...input };
  if (!reversalMarkerFrom(JSON.stringify(marker))) {
    throw new Error('No se pudo preparar la marca de reversión.');
  }
  return marker;
}

function pairedDraftOwner117(
  fields: Fields,
  quoteId?: string,
): { draft: string; owner: { workshop: string; proposal: string; session: string } } | null {
  const draft = fields.draft117;
  if (typeof draft !== 'string' || draft.length === 0 || draft.length > JSON_FIELD_MAX_BYTES) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(draft) as unknown;
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
  const entry = parsed as Record<string, unknown>;
  const workshop = entry.workshop;
  const proposal = entry.proposal;
  if (typeof workshop !== 'string' || typeof proposal !== 'string') return null;
  if (quoteId !== undefined && proposal !== quoteId) return null;
  // Canonical draft117 does not persist the session: decodePairFromEncoded injects it. A stable synthetic
  // session only lets restoreDetailed117 decode the label; it is never used for authorization.
  return { draft, owner: { workshop, proposal, session: 'counter-sale-label117' } };
}

/**
 * #624: canonical label of the active option in a paired v1.17 draft. It decodes the strict paired draft and
 * its workshop/proposal/session binding directly, follows scope.option and only falls back to a valid legacy title.
 */
export function counterSaleActiveOptionLabel117(
  fields: Fields | null | undefined,
  quoteId?: string,
): string {
  if (!fields) return '';
  const legacyTitle = typeof fields.title === 'string' && fields.title.trim().length > 0 ? fields.title : '';
  const binding = pairedDraftOwner117(fields, quoteId);
  if (!binding) return legacyTitle;
  const pair = restoreDetailed117(binding.draft, binding.owner);
  if (!pair || (quoteId !== undefined && pair.scope.proposal !== quoteId)) return legacyTitle;
  const active = pair.details?.names.find((entry) => entry.option === pair.scope.option);
  return active && active.name.trim().length > 0 ? active.name : legacyTitle;
}

/** Counter-sale order snapshot: same general snapshot, with only the description resolved to the active label. */
function counterSaleQuoteSnapshot117(quoteId: string, quoteFields: Fields): Fields {
  const snapshot = orderQuoteSnapshot(quoteFields);
  const label = counterSaleActiveOptionLabel117(quoteFields, quoteId);
  if (label.length > 0) snapshot.description = label;
  return snapshot;
}

function counterSaleSnapshotMatches117(quoteId: string, quoteFields: Fields, orderFields: Fields): boolean {
  const snapshot = counterSaleQuoteSnapshot117(quoteId, quoteFields);
  if (Object.entries(snapshot).some(([key, value]) => (orderFields[key] ?? null) !== (value ?? null))) return false;
  return (orderFields.imageNotes ?? null) === (snapshot.imageNotes ?? null);
}

function counterSaleHistory117(orderFields: Fields): StateChange[] | null {
  try {
    const parsed: unknown = JSON.parse(String(orderFields.stateHistory ?? '[]'));
    return Array.isArray(parsed) ? parsed as StateChange[] : null;
  } catch {
    return null;
  }
}

/**
 * Reads the canonical link between a paired v1.17 draft (`draft117` plus its `counterSale117` marker) and its
 * counter-sale order/payment, or the canonical reversal left by Deshacer (cancelado order, inverse payment and the
 * restored draft). Anything else — an arbitrary order, a mismatched marker/payment or an unrelated cancellation — is null.
 */
export function readCounterSaleLink117(input: {
  quoteId: string;
  quoteFields: Fields | null | undefined;
  orderId: string;
  orderFields: Fields | null | undefined;
  payments: readonly { id: string; fields: Fields | null | undefined }[];
}): CounterSaleLink117 | null {
  const { quoteId, quoteFields, orderId, orderFields, payments } = input;
  if (!quoteFields || !orderFields) return null;
  if (validateRecord('quote', quoteFields) || validateRecord('order', orderFields)) return null;
  if (orderFields.quoteId !== quoteId || orderFields.origin !== 'propio' || orderFields.modality !== 'recoleccion') return null;
  if (orderFields.booking117 != null) return null;
  if (orderFields.createdBy !== quoteFields.createdBy) return null;
  if (!counterSaleSnapshotMatches117(quoteId, quoteFields, orderFields)) return null;

  const marker = readCounterSaleMarker117(quoteFields);
  if (marker) {
    if (quoteFields.status !== 'borrador' || quoteFields.draft117 == null) return null;
    if (marker.orderId !== orderId || orderFields.folio !== marker.folio) return null;
    if (orderFields.createdAt !== marker.createdAt) return null;
    if (orderFields.state === 'cancelado') return null;
    if (Number(orderFields.totalCents) !== marker.amountCents
      || Number(orderFields.itemsCents) !== marker.amountCents
      || Number(orderFields.shippingCents) !== 0) return null;
    if (payments.length !== 1) return null;
    const payment = payments[0]!;
    if (payment.id !== marker.paymentId || !payment.fields || validateRecord('payment', payment.fields)) return null;
    if (payment.fields.orderId !== orderId
      || Number(payment.fields.amountCents) !== marker.amountCents
      || payment.fields.method !== marker.method
      || payment.fields.createdBy !== quoteFields.createdBy
      || payment.fields.createdAt !== marker.createdAt
      || payment.fields.reverses != null || payment.fields.replaces != null) return null;
    return {
      kind: 'sale', quoteId, orderId, paymentId: marker.paymentId, reversalPaymentId: null,
      folio: marker.folio, deliverNow: marker.deliverNow, method: marker.method,
      amountCents: marker.amountCents, createdAt: marker.createdAt,
    };
  }

  // Reversed sale: the marker is gone and the draft is back; the cancelled order and its inverse payment prove it.
  if (quoteFields.status !== 'borrador' || quoteFields.draft117 == null) return null;
  if (Object.hasOwn(quoteFields, COUNTER_SALE_117_FIELD)) return null;
  if (quoteFields.sent117 != null || quoteFields.answer117 != null
    || quoteFields.sentAt != null || quoteFields.validUntil != null) return null;
  if (orderFields.state !== 'cancelado') return null;
  if (typeof orderFields.cancelNote !== 'string' || orderFields.cancelNote.trim().length === 0) return null;
  if (typeof orderFields.cancelledAt !== 'string' || orderFields.cancelledAt.length === 0) return null;
  const total = Number(orderFields.totalCents);
  if (!Number.isSafeInteger(total) || total <= 0
    || Number(orderFields.itemsCents) !== total || Number(orderFields.shippingCents) !== 0) return null;
  const history = counterSaleHistory117(orderFields);
  if (!history) return null;
  if (payments.length !== 2) return null;
  const originals = payments.filter((payment) => payment.fields && payment.fields.reverses == null
    && payment.fields.replaces == null && Number(payment.fields.amountCents) === total);
  const reversals = payments.filter((payment) => payment.fields && typeof payment.fields.reverses === 'string'
    && Number(payment.fields.amountCents) === -total);
  if (originals.length !== 1 || reversals.length !== 1) return null;
  const original = originals[0]!;
  const reversal = reversals[0]!;
  if (!original.fields || !reversal.fields) return null;
  if (validateRecord('payment', original.fields) || validateRecord('payment', reversal.fields)) return null;
  if (original.fields.orderId !== orderId || reversal.fields.orderId !== orderId) return null;
  if (reversal.fields.reverses !== original.id) return null;
  if (reversal.fields.method !== original.fields.method) return null;
  if (original.fields.createdBy !== orderFields.createdBy || reversal.fields.createdBy !== orderFields.createdBy) return null;
  if (original.fields.createdAt !== orderFields.createdAt || reversal.fields.createdAt !== orderFields.cancelledAt) return null;
  if (typeof reversal.fields.note === 'string' && reversal.fields.note !== orderFields.cancelNote) return null;
  if (!isMethod(original.fields.method)) return null;
  const reversalMarker = readCounterReversalMarker117(orderFields);
  if (Object.hasOwn(orderFields, COUNTER_REVERSAL_117_FIELD) && !reversalMarker) return null;
  if (reversalMarker && (reversalMarker.orderId !== orderId
    || reversalMarker.quoteId !== quoteId
    || reversalMarker.originalPaymentId !== original.id
    || reversalMarker.reversalPaymentId !== reversal.id
    || reversalMarker.cancelledAt !== orderFields.cancelledAt)) return null;
  return {
    kind: 'reversal', quoteId, orderId, paymentId: original.id, reversalPaymentId: reversal.id,
    folio: String(orderFields.folio),
    deliverNow: history.some((change) => change.to === 'entregado'),
    method: original.fields.method, amountCents: total, createdAt: String(orderFields.createdAt),
  };
}

export function counterSaleEligibilityProblem117(input: {
  quoteId: string;
  fields: Fields | null | undefined;
  actor: string;
  revision?: number;
  expectedRevision?: number;
  canSell?: boolean;
  orders?: readonly { id: string; quoteId: string; state: string; origin?: string; fields?: Fields }[];
}): string | null {
  if (input.canSell === false) return 'sin_permiso';
  const fields = input.fields;
  if (!fields) return 'borrador_no_disponible';
  if (fields.draft117 == null) return 'borrador_no_v117';
  if (fields.status !== 'borrador') return 'no_es_borrador';
  if (typeof fields.createdBy !== 'string' || fields.createdBy !== input.actor) return 'borrador_ajeno';
  if (fields.entry === 'mostrador' || !['modelo', 'cero', 'presupuesto'].includes(String(fields.entry))) return 'origen_no_propio';
  if (fields.sent117 != null || fields.answer117 != null || fields.sentAt != null || fields.validUntil != null) return 'borrador_enviado';
  if (fields.counterSale117 != null) return 'borrador_ya_vendido';
  if (input.expectedRevision !== undefined && (!Number.isSafeInteger(input.expectedRevision) || input.expectedRevision < 0)) return 'revision_invalida';
  if (input.expectedRevision !== undefined && input.revision !== undefined && input.expectedRevision !== input.revision) return 'revision_cambiada';
  if (typeof fields.finalPriceCents !== 'number' || !Number.isSafeInteger(fields.finalPriceCents) || fields.finalPriceCents <= 0) return 'precio_invalido';
  if (validateRecord('quote', fields)) return 'borrador_invalido';
  for (const order of input.orders ?? []) {
    if (order.quoteId !== input.quoteId) continue;
    if (order.state !== 'cancelado') return 'ya_convertida';
    // An apartado that was cancelled still belongs to the reservation flow and is resolved in Agenda.
    if (typeof order.fields?.booking117 === 'string') return 'con_apartado';
  }
  return null;
}

export function counterSaleOrderFields117(
  quoteId: string,
  quoteFields: Fields,
  input: Omit<CounterSaleOrderInput117, 'quoteId'>,
): Fields {
  const total = quoteFields.finalPriceCents;
  if (typeof total !== 'number' || !Number.isSafeInteger(total) || total <= 0) {
    throw new Error('Revisa el precio de la venta antes de guardarla.');
  }
  const snapshot = counterSaleQuoteSnapshot117(quoteId, quoteFields);
  return {
    ...snapshot,
    createdAt: input.at,
    createdBy: input.actor,
    quoteId,
    origin: 'propio',
    itemsCents: total,
    shippingCents: 0,
    totalCents: total,
    modality: 'recoleccion',
    deliveryDate: localDate(new Date(input.at)),
    deliveryTime: null,
    shiftId: null,
    zoneId: null,
    address: null,
    addressRefs: null,
    recipientName: clean(input.name),
    recipientPhone: null,
    cardMessage: null,
    pickupByOther: false,
    state: 'confirmado',
    stateHistory: '[]',
    ruleOverrides: null,
  };
}

export function counterSalePaymentFields117(input: {
  orderId: string;
  actor: string;
  at: string;
  amountCents: number;
  method: PaymentMethod;
  note?: string;
}): Fields {
  if (!Number.isSafeInteger(input.amountCents) || input.amountCents <= 0) {
    throw new Error('Revisa el precio de la venta antes de guardarla.');
  }
  if (!isMethod(input.method)) throw new Error('Elige una forma de pago válida.');
  return {
    createdBy: input.actor,
    createdAt: input.at,
    orderId: input.orderId,
    amountCents: input.amountCents,
    method: input.method,
    effectiveDate: localDate(new Date(input.at)),
    ...(clean(input.note) ? { note: clean(input.note) } : {}),
  };
}

export function counterSaleOrderProblem117(input: {
  orderId: string;
  quoteId: string;
  quoteFields: Fields;
  orderFields: Fields;
  payment?: { id: string; fields: Fields } | null;
  actor: string;
  at: string;
  deliverNow: boolean;
}): string | null {
  const { orderId, quoteFields, orderFields, payment, quoteId, actor, at, deliverNow } = input;
  if (typeof deliverNow !== 'boolean') return 'entrega_invalida';
  const total = quoteFields.finalPriceCents;
  if (typeof total !== 'number' || !Number.isSafeInteger(total) || total <= 0) return 'precio_invalido';
  if (orderFields.quoteId !== quoteId) return 'quote_snapshot:quoteId';
  if (orderFields.origin !== 'propio') return 'bad_quote_origin';
  if (orderFields.modality !== 'recoleccion') return 'modalidad_invalida';
  if (Number(orderFields.shippingCents) !== 0) return 'bad_fields:shippingCents:recoleccion';
  if (Number(orderFields.itemsCents) !== total || Number(orderFields.totalCents) !== total) return 'quote_snapshot:totalCents';
  if (orderFields.booking117 != null) return 'bad_fields:booking117:datos';
  if (orderFields.state !== 'confirmado' || String(orderFields.stateHistory) !== '[]') return 'bad_state_transition';
  if (orderFields.createdBy !== actor || orderFields.createdAt !== at) return 'bad_fields:createdBy:autor';
  if (orderFields.deliveryDate !== localDate(new Date(at))) return 'bad_fields:deliveryDate:fecha';
  const snapshot = counterSaleQuoteSnapshot117(quoteId, quoteFields);
  const mismatch = Object.keys(snapshot).find((key) => (orderFields[key] ?? null) !== snapshot[key]);
  if (mismatch) return `quote_snapshot:${mismatch}`;
  const folio = orderFields.folio;
  const orderProblem = validateRecord('order', {
    ...orderFields,
    folio: folio === undefined ? 'L0-0000' : folio,
  });
  if (orderProblem) return orderProblem;
  if (!payment) return 'bad_initial_payment';
  const payProblem = validateRecord('payment', payment.fields);
  if (payProblem) return payProblem;
  if (payment.fields.orderId !== orderId) return 'bad_initial_payment';
  if (payment.fields.createdBy !== actor || payment.fields.createdAt !== at) return 'bad_fields:createdBy:autor';
  if (Number(payment.fields.amountCents) !== total) return 'bad_initial_payment';
  if (payment.fields.reverses != null || payment.fields.replaces != null) return 'bad_initial_payment';
  if (payment.fields.effectiveDate !== localDate(new Date(at))) return 'bad_fields:effectiveDate:fecha';
  return null;
}

export function counterSaleQuoteAfter117(quoteFields: Fields, marker: CounterSaleMarker117): Fields {
  const problem = readCounterSaleMarker117(counterSaleMarkerFields117(marker));
  if (!problem) throw new Error('No se pudo preparar el folio de la venta.');
  return { ...quoteFields, ...counterSaleMarkerFields117(marker) };
}

export function counterSaleRestoredQuoteFields117(quoteFields: Fields): Fields {
  const restored: Fields = { ...quoteFields };
  delete restored[COUNTER_SALE_117_FIELD];
  return restored;
}

export function counterSaleCancelOutcome117(): string {
  const values = CANCEL_OUTCOMES as readonly string[];
  return ['devuelto', 'reembolsado', 'anulado'].find((value) => values.includes(value))
    ?? values.find((value) => value !== 'ninguno')
    ?? values[0]
    ?? 'ninguno';
}

export function counterSaleOrderCorrected117(orderFields: Fields): boolean {
  let history: StateChange[];
  try {
    history = JSON.parse(String(orderFields.stateHistory ?? '[]')) as StateChange[];
  } catch {
    return true;
  }
  if (!Array.isArray(history)) return true;
  if (history.some((change) => typeof change.reason === 'string' && change.reason.trim().length > 0)) return true;
  if (history.length > 0 && history[0]!.from !== 'confirmado') return true;
  const modalities = orderFields.modality as DeliveryMode;
  for (let index = 0; index < history.length; index += 1) {
    const change = history[index]!;
    if (index > 0 && history[index - 1]!.to !== change.from) return true;
    const transition = orderTransition(change.from, change.to, modalities);
    if (!transition || transition === 'correction') return true;
  }
  if (history.length > 0 && history.at(-1)!.to !== orderFields.state) return true;
  const deliveries = typeof orderFields.deliveryHistory === 'string'
    ? (() => { try { const parsed: unknown = JSON.parse(orderFields.deliveryHistory); return Array.isArray(parsed) ? parsed.length : 1; } catch { return 1; } })()
    : 0;
  return deliveries > 1;
}

function deliveryCount117(orderFields: Fields): number {
  if (typeof orderFields.deliveryHistory !== 'string') return 0;
  try {
    const parsed: unknown = JSON.parse(orderFields.deliveryHistory);
    return Array.isArray(parsed) ? parsed.length : 1;
  } catch {
    return 1;
  }
}

export function counterSaleOrderPatch117(
  orderFields: Fields,
  input: { actor: string; at: string; reason?: string },
): Fields {
  const state = orderFields.state as OrderState;
  if (state === 'cancelado') throw new Error('Esta venta ya fue revertida.');
  if (!(ORDER_STATES as readonly string[]).includes(state)) throw new Error('Este pedido ya no se puede revertir.');
  const modality = orderFields.modality as DeliveryMode;
  let history: StateChange[];
  try {
    history = JSON.parse(String(orderFields.stateHistory ?? '[]')) as StateChange[];
  } catch {
    throw new Error('El historial del pedido no es válido.');
  }
  if (!Array.isArray(history)) throw new Error('El historial del pedido no es válido.');
  const reason = clean(input.reason) ?? COUNTER_SALE_117_REASON;
  // Leaving a ready state through En producción makes the existing stock replay restore what Listo/Entregado
  // consumed or held before the order is cancelled; a direct ready -> cancelado transition keeps it consumed.
  const paths: (readonly [OrderState, OrderState])[][] = [];
  if (state === 'listo' || state === 'entregado' || state === 'en_camino') {
    paths.push([[state, 'en_produccion'], ['en_produccion', 'cancelado']]);
    if (state === 'entregado') {
      paths.push([[state, 'listo'], ['listo', 'en_produccion'], ['en_produccion', 'cancelado']]);
    }
  }
  paths.push([[state, 'cancelado']]);
  const path = paths.find((candidate) => candidate[0]![0] === state
    && candidate.every(([from, to]) => Boolean(orderTransition(from, to, modality))));
  if (!path) throw new Error('Este pedido ya no se puede revertir.');
  const next: StateChange[] = path.map(([from, to]) => {
    const transition = orderTransition(from, to, modality);
    return {
      from, to, at: input.at, by: input.actor,
      ...(transition === 'correction' ? { reason } : {}),
    };
  });
  return {
    state: 'cancelado',
    stateHistory: JSON.stringify([...history, ...next]),
    cancelledAt: input.at,
    cancelOutcome: counterSaleCancelOutcome117(),
    cancelNote: reason,
  };
}

export function counterSalePaymentReversalFields117(
  original: Fields,
  input: { orderId: string; actor: string; at: string; reason?: string },
): Fields {
  const amount = Number(original.amountCents);
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('El pago original de la venta no es válido.');
  if (!isMethod(original.method)) throw new Error('El pago original de la venta no es válido.');
  const reason = clean(input.reason) ?? COUNTER_SALE_117_REASON;
  return {
    createdBy: input.actor,
    createdAt: input.at,
    orderId: input.orderId,
    amountCents: -amount,
    method: original.method,
    effectiveDate: localDate(new Date(input.at)),
    reverses: String(original.id ?? ''),
    note: reason,
  };
}

export function counterSaleReversalProblem117(input: {
  orderId: string;
  quoteId: string;
  orderFields: Fields;
  quoteFields: Fields;
  payments: readonly { id: string; fields: Fields }[];
  actor: string;
  scope?: string;
  canSell?: boolean;
  orderRevision?: number;
  expectedOrderRevision?: number;
  quoteRevision?: number;
  expectedQuoteRevision?: number;
}): string | null {
  if (input.canSell === false) return 'sin_permiso';
  const marker = readCounterSaleMarker117(input.quoteFields);
  if (!marker || marker.orderId !== input.orderId) return 'venta_no_encontrada';
  if (input.orderFields.quoteId !== input.quoteId) return 'venta_no_encontrada';
  if (input.orderFields.createdBy !== input.actor) return 'venta_ajena';
  if (input.scope !== undefined && marker.scope !== undefined && marker.scope !== input.scope) return 'scope_distinto';
  if (input.expectedOrderRevision !== undefined && input.orderRevision !== undefined && input.expectedOrderRevision !== input.orderRevision) return 'revision_cambiada';
  if (input.expectedQuoteRevision !== undefined && input.quoteRevision !== undefined && input.expectedQuoteRevision !== input.quoteRevision) return 'revision_cambiada';
  if (input.orderFields.state === 'cancelado') return 'ya_revertida';
  if (counterSaleOrderCorrected117(input.orderFields)) return 'pedido_modificado';
  if (!marker.deliverNow && input.orderFields.state === 'entregado') return 'pedido_modificado';
  if (marker.deliverNow && input.orderFields.state === 'entregado' && deliveryCount117(input.orderFields) !== 1) return 'pedido_modificado';
  const quoteBase = counterSaleRestoredQuoteFields117(input.quoteFields);
  if (validateRecord('quote', quoteBase)) return 'borrador_invalido';
  if (input.payments.length !== 1) return 'pago_invalido';
  const payment = input.payments[0]!;
  if (payment.id !== marker.paymentId) return 'pago_invalido';
  if (payment.fields.orderId !== input.orderId) return 'pago_invalido';
  if (payment.fields.reverses != null || payment.fields.replaces != null) return 'pago_invalido';
  if (Number(payment.fields.amountCents) <= 0 || Number(payment.fields.amountCents) !== Number(input.orderFields.totalCents)) return 'pago_invalido';
  if (Number(payment.fields.amountCents) !== marker.amountCents || payment.fields.method !== marker.method) return 'pago_invalido';
  return null;
}

export function counterSaleReversalPlan117(input: {
  orderId: string;
  quoteId: string;
  orderFields: Fields;
  quoteFields: Fields;
  payments: readonly { id: string; fields: Fields }[];
  actor: string;
  at: string;
  reversalId: string;
  scope?: string;
  canSell?: boolean;
  orderRevision?: number;
  expectedOrderRevision?: number;
  quoteRevision?: number;
  expectedQuoteRevision?: number;
  reason?: string;
}): CounterSaleReversalPlan117 {
  const problem = counterSaleReversalProblem117(input);
  if (problem) throw new Error(counterSaleReversalErrorMessage117(problem));
  const payment = input.payments[0]!;
  const orderPatch = counterSaleOrderPatch117(input.orderFields, { actor: input.actor, at: input.at, reason: input.reason });
  const quoteFields = counterSaleRestoredQuoteFields117(input.quoteFields);
  const fields = counterSalePaymentReversalFields117(
    { ...payment.fields, id: payment.id },
    { orderId: input.orderId, actor: input.actor, at: input.at, reason: input.reason },
  );
  return {
    orderPatch,
    quoteFields,
    payment: { id: input.reversalId, fields },
  };
}

export function counterSaleReversalErrorMessage117(problem: string): string {
  switch (problem) {
    case 'sin_permiso': return 'No tienes permiso para revertir esta venta.';
    case 'revision_cambiada': return 'La venta o la cotización cambiaron. Revisa el estado antes de deshacer.';
    case 'pedido_modificado': return 'El pedido cambió después de la venta. Resuélvelo en Agenda antes de deshacer.';
    case 'ya_revertida': return 'Esta venta ya fue revertida.';
    case 'venta_ajena': return 'Solo puedes deshacer tus propias ventas.';
    case 'scope_distinto': return 'La venta pertenece a otra sesión.';
    case 'pago_invalido': return 'El pago de la venta cambió. Resuélvelo en Agenda antes de deshacer.';
    default: return 'No se pudo deshacer la venta.';
  }
}

export function sameFields117(a: Fields, b: Fields): boolean {
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((key) => Object.hasOwn(b, key) && (a[key] ?? null) === (b[key] ?? null));
}

/** Server-side extraction of the fields that a counter sale may add to a paired v1.17 draft. */
export function counterSaleQuoteUpdateProblem117(before: Fields, after: Fields): string | null {
  const beforeBase = counterSaleRestoredQuoteFields117(before);
  const afterBase = counterSaleRestoredQuoteFields117(after);
  if (!sameFields117(beforeBase, afterBase)) return 'bad_fields:counterSale117:datos';
  if (!readCounterSaleMarker117(after)) return 'bad_fields:counterSale117:datos';
  return null;
}

export function counterSaleMarkerMatches117(input: {
  fields: Fields;
  orderId: string;
  paymentId: string;
  folio: string;
  deliverNow: boolean;
  method: PaymentMethod;
  amountCents: number;
}): boolean {
  const marker = readCounterSaleMarker117(input.fields);
  return Boolean(marker
    && marker.orderId === input.orderId
    && marker.paymentId === input.paymentId
    && marker.folio === input.folio
    && marker.deliverNow === input.deliverNow
    && marker.method === input.method
    && marker.amountCents === input.amountCents);
}

export function markerFieldValue117(value: FieldValue): string | null {
  return typeof value === 'string' ? value : null;
}
