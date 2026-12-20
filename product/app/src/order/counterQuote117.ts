import { PAYMENT_METHODS, nextOrderState, type PaymentMethod } from '../../../shared/src/domain/order';
import {
  COUNTER_SALE_117_VERSION,
  counterSaleActiveOptionLabel117,
  counterSaleEligibilityProblem117,
  counterSaleOrderFields117,
  counterSaleOrderProblem117,
  counterSalePaymentFields117,
  counterSaleReversalErrorMessage117,
  counterSaleReversalPlan117,
  readCounterSaleLink117,
  readCounterSaleMarker117,
  type CounterSaleMarker117,
  type CounterSaleReversalPlan117,
} from '../../../shared/src/domain/counter-quote117';
import type { Fields, Operation } from '../../../shared/src/protocol/types';
import type { QuoteSnapshotLine } from '../../../shared/src/domain/quote';
import type { CatalogDeps } from '../catalog/repository';
import { paymentSummary, readPayments, type Payment } from './payments';
import { readOrder, type OrderRecord } from './repository';
import { deliverOrder, moveOrder, shopTime } from './state';

export interface CounterSale117Input {
  /** true: «Sí, cobrar y entregar» (Recogido); false: «No, cobrar y dejar listo» (Listo). */
  deliverNow: boolean;
  method: PaymentMethod;
  name?: string;
  recipientName?: string;
  note?: string;
  /** Permission supplied by the future interface/session. */
  permission?: boolean;
  canSell?: boolean;
  allowed?: boolean;
  /** Revision of the paired draft the florist saw. */
  expectedRevision?: number;
  quoteRevision?: number;
  revision?: number;
  /** Stable attempt key for retries; scoped with `scope`, draft and author. */
  attemptId?: string;
  scope?: string;
  orderId?: string;
  paymentId?: string;
  at?: string;
}

export interface CounterReversal117Input {
  permission?: boolean;
  canSell?: boolean;
  allowed?: boolean;
  expectedOrderRevision?: number;
  orderRevision?: number;
  expectedRevision?: number;
  expectedQuoteRevision?: number;
  quoteRevision?: number;
  scope?: string;
  attemptId?: string;
  reversalId?: string;
  reason?: string;
  at?: string;
  orderId?: string;
  quoteId?: string;
}

export interface CounterSale117Confirmation {
  deliverNow: boolean;
  label: string;
  resultState: 'entregado' | 'listo';
  resultLabel: 'Recogido' | 'Listo';
}

/** P-129 v1.17: exact labels of the two confirmations, in visual order. */
export const COUNTER_SALE_117_CONFIRMATIONS: readonly CounterSale117Confirmation[] = [
  { deliverNow: true, label: 'Sí, cobrar y entregar', resultState: 'entregado', resultLabel: 'Recogido' },
  { deliverNow: false, label: 'No, cobrar y dejar listo', resultState: 'listo', resultLabel: 'Listo' },
];

export interface CounterSale117Sheet {
  quoteId: string;
  bouquet: string;
  size: string;
  totalCents: number | null;
  methods: readonly PaymentMethod[];
  defaultMethod: PaymentMethod;
  confirmations: readonly CounterSale117Confirmation[];
}

export interface CounterSale117Info {
  quoteId: string;
  eligible: boolean;
  reason: string | null;
  title: string;
  /** Bouquet name shown on the sheet (alias of title). */
  bouquet: string;
  variantId: string | null;
  /** Size label resolved from the paired bouquet variant, its sizeName or «Original». */
  size: string;
  sizeLabel: string;
  lines: QuoteSnapshotLine[];
  totalCents: number | null;
  methods: readonly PaymentMethod[];
  defaultMethod: PaymentMethod;
  confirmations: readonly CounterSale117Confirmation[];
  sheet: CounterSale117Sheet;
  revision: number;
  deliverNowOptions: readonly [true, false];
  sold: CounterSaleMarker117 | null;
  saleOrderId: string | null;
}

export interface CounterSale117Retained {
  deliverNow: boolean | null;
  method: PaymentMethod | null;
  name: string;
  note: string;
}

export interface CounterSale117Ack {
  acknowledged: boolean;
  acked: boolean;
  order: OrderRecord | null;
  quoteSold: boolean;
  pending: boolean;
  conflict: boolean;
  failed: boolean;
  state: string;
  revisions: { orderRevision: number; quoteRevision: number } | null;
  message: string;
}

export interface CounterSale117ConfirmResult {
  status: 'confirmed' | 'pending_ack' | 'conflict' | 'rejected';
  acknowledged: boolean;
  order: OrderRecord | null;
  ack: CounterSale117Ack | null;
  info: CounterSale117Info | null;
  message: string;
  tone: 'verde' | 'terracota' | 'ocre';
  /** P-129 keeps the sheet mounted so the captured fields and the Undo action are not lost. */
  keepSheet: true;
  retained: CounterSale117Retained;
  /** Immediate focus target after the charge: Undo lives in the notice over the preserved sheet. */
  focus: 'undo' | null;
  action: { label: 'Deshacer'; target: 'undo'; durationMs: number } | null;
  returnTo: 'menu' | null;
  reason: string | null;
}

export interface CounterSale117ReversalAck {
  acknowledged: boolean;
  acked: boolean;
  order: OrderRecord | null;
  quoteRestored: boolean;
  pending: boolean;
  conflict: boolean;
  failed: boolean;
  state: string;
  message: string;
  opId: string | null;
}

export interface CounterSale117UndoResult {
  status: 'undone' | 'pending_ack' | 'conflict';
  acknowledged: boolean;
  order: OrderRecord;
  quoteId: string;
  message: string;
  notice: string;
  tone: 'verde' | 'terracota' | 'ocre';
  /** After reverting, focus returns to the origin menu. */
  focus: 'menu' | null;
  returnTo: 'menu' | null;
  action: null;
  ack: CounterSale117ReversalAck | null;
  reason: string | null;
}

export const COUNTER_SALE_117_UNDONE_NOTICE = 'Venta deshecha. La cotización volvió a borrador.';

const ID = /^[A-Za-z0-9_-]{1,64}$/;

function isMethod(value: unknown): value is PaymentMethod {
  return typeof value === 'string' && (PAYMENT_METHODS as readonly string[]).includes(value);
}

function fnv1a64(text: string): string {
  let hash = 0xcbf29ce484222325n;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= BigInt(text.charCodeAt(index));
    hash = (hash * 0x100000001b3n) & 0xffffffffffffffffn;
  }
  return hash.toString(16).padStart(16, '0');
}

function scopedId117(prefix: string, scope: string, quoteId: string, attemptId: string, actor: string): string {
  return `${prefix}_${fnv1a64(JSON.stringify([scope, quoteId, attemptId, actor]))}`;
}

function messageForEligibility(reason: string): string {
  switch (reason) {
    case 'sin_permiso': return 'No tienes permiso para vender desde mostrador.';
    case 'borrador_no_v117': return 'Esta cotización no es un borrador v1.17.';
    case 'no_es_borrador': return 'Abre un borrador para vender en mostrador.';
    case 'borrador_ajeno': return 'Solo puedes vender tus propios borradores.';
    case 'origen_no_propio': return 'La venta en mostrador solo está disponible para cotizaciones propias.';
    case 'borrador_enviado': return 'La hoja no está disponible para cotizaciones enviadas o con apartado vigente.';
    case 'borrador_ya_vendido': return 'Este borrador ya se vendió. Deshaz la venta si fue un error.';
    case 'revision_cambiada': return 'La cotización cambió. Vuelve a abrirla para vender.';
    case 'precio_invalido': return 'Revisa el precio de la venta antes de guardarla.';
    case 'ya_convertida': return 'Esta cotización ya tiene un pedido activo.';
    case 'con_apartado': return 'La hoja no está disponible para cotizaciones con apartado vigente.';
    default: return 'No se puede vender este borrador en mostrador.';
  }
}

function permissionOf(input: { permission?: boolean; canSell?: boolean; allowed?: boolean }): boolean | undefined {
  return input.canSell ?? input.permission ?? input.allowed;
}

function parseRevision(input: { expectedRevision?: number; quoteRevision?: number; revision?: number }): number | undefined {
  return input.expectedRevision ?? input.quoteRevision ?? input.revision;
}

function quoteTotal(quoteFields: Fields): number | null {
  const value = quoteFields.finalPriceCents;
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : null;
}

function sizeFromDraft117(raw: Fields[string] | undefined): string | null {
  if (typeof raw !== 'string') return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
    const entry = parsed as Record<string, unknown>;
    const candidates = [
      entry.sizeLabel, entry.sizeName, entry.size,
      typeof entry.details === 'object' && entry.details !== null ? (entry.details as Record<string, unknown>).sizeLabel : undefined,
      typeof entry.details === 'object' && entry.details !== null ? (entry.details as Record<string, unknown>).sizeName : undefined,
      typeof entry.scope === 'object' && entry.scope !== null ? (entry.scope as Record<string, unknown>).sizeLabel : undefined,
    ];
    for (const value of candidates) {
      if (typeof value === 'string' && value.trim().length > 0) return value.trim();
    }
  } catch {
    return null;
  }
  return null;
}

async function counterSaleSizeLabel117(
  deps: CatalogDeps,
  fields: Fields,
  variantId: string | null,
): Promise<string> {
  const modelId = typeof fields.modelId === 'string' ? fields.modelId : null;
  if (modelId) {
    const model = await deps.store.getRecord('model', modelId);
    if (model && !model.deleted) {
      const rawVariants = model.fields.variants;
      if (typeof rawVariants === 'string') {
        try {
          const variants: unknown = JSON.parse(rawVariants);
          if (Array.isArray(variants)) {
            const variant = variants.find((item) =>
              typeof item === 'object' && item !== null
              && (item as Record<string, unknown>).id === variantId);
            const label = variant && typeof variant === 'object'
              ? (variant as Record<string, unknown>).label : undefined;
            if (typeof label === 'string' && label.trim().length > 0) return label.trim();
          }
        } catch {
          // A malformed model falls back to its own sizeName below.
        }
      }
      if (!variantId && typeof model.fields.sizeName === 'string' && model.fields.sizeName.trim().length > 0) {
        return model.fields.sizeName.trim();
      }
    }
  }
  const fromDraft = sizeFromDraft117(fields.draft117);
  if (fromDraft) return fromDraft;
  if (variantId) return variantId;
  return 'Original';
}

/** Typed read model for the P-129 v1.17 sheet: bouquet, size, frozen total, methods and confirmations. */
export async function counterQuoteSaleInfo117(
  deps: CatalogDeps,
  quoteId: string,
  options: { permission?: boolean; canSell?: boolean; allowed?: boolean; expectedRevision?: number } = {},
): Promise<CounterSale117Info> {
  const record = await deps.store.getRecord('quote', quoteId);
  if (!record || record.deleted) throw new Error('Esta cotización ya no está disponible.');
  const records = await deps.store.listRecords();
  const orders = records.filter((entry) => entry.entity === 'order').map((entry) => readOrder(entry)).filter((entry): entry is OrderRecord => entry !== null);
  const marker = readCounterSaleMarker117(record.fields);
  const canSell = permissionOf(options);
  const baseProblem = counterSaleEligibilityProblem117({
    quoteId, fields: record.fields, actor: deps.author, revision: record.revision,
    ...(options.expectedRevision !== undefined ? { expectedRevision: options.expectedRevision } : {}),
    ...(canSell !== undefined ? { canSell } : {}),
    orders,
  });
  const reason = marker ? 'borrador_ya_vendido' : baseProblem;
  const variantId = typeof record.fields.variantId === 'string' ? record.fields.variantId : null;
  const title = counterSaleActiveOptionLabel117(record.fields, quoteId);
  const sizeLabel = await counterSaleSizeLabel117(deps, record.fields, variantId);
  const totalCents = quoteTotal(record.fields);
  const methods: readonly PaymentMethod[] = PAYMENT_METHODS;
  const confirmations = COUNTER_SALE_117_CONFIRMATIONS;
  let lines: QuoteSnapshotLine[] = [];
  try {
    const parsed: unknown = JSON.parse(String(record.fields.lines ?? '[]'));
    lines = Array.isArray(parsed) ? parsed as QuoteSnapshotLine[] : [];
  } catch {
    lines = [];
  }
  return {
    quoteId,
    eligible: reason === null,
    reason,
    title,
    bouquet: title,
    variantId,
    size: sizeLabel,
    sizeLabel,
    lines,
    totalCents,
    methods,
    defaultMethod: 'efectivo',
    confirmations,
    sheet: {
      quoteId,
      bouquet: title,
      size: sizeLabel,
      totalCents,
      methods,
      defaultMethod: 'efectivo',
      confirmations,
    },
    revision: record.revision,
    deliverNowOptions: [true, false],
    sold: marker,
    saleOrderId: marker?.orderId ?? null,
  };
}

async function currentOrder117(deps: CatalogDeps, orderId: string): Promise<OrderRecord> {
  const order = readOrder(await deps.store.getRecord('order', orderId));
  if (!order) throw new Error('No pude encontrar el pedido de la venta.');
  return order;
}

function salePayments117(records: Awaited<ReturnType<CatalogDeps['store']['listRecords']>>, orderId: string): Payment[] {
  return readPayments(records).filter((payment) => payment.orderId === orderId);
}

function wasCorrected117(order: OrderRecord): boolean {
  return order.stateHistory.some(({ reason }) => Boolean(reason && reason.trim()))
    || Boolean(order.fields.deliveryHistory && (() => {
      try {
        const parsed: unknown = JSON.parse(String(order.fields.deliveryHistory));
        return Array.isArray(parsed) && parsed.length > 1;
      } catch {
        return true;
      }
    })());
}

function assertSalePayment117(order: OrderRecord, payments: readonly Payment[]): void {
  if (order.origin !== 'propio' || order.modality !== 'recoleccion') {
    throw new Error('Revisa el pedido y el pago que quedaron guardados antes de completar la venta.');
  }
  if (payments.length !== 1 || payments[0]!.reverses || payments[0]!.amountCents !== order.totalCents
    || paymentSummary(order.totalCents, payments).balance !== 0n) {
    throw new Error('Revisa el pedido y el pago que quedaron guardados antes de completar la venta.');
  }
}

/**
 * Finishes a counter sale after its atomic order/payment/draft transaction.
 * `deliverNow` true walks to Entregado; false stops at Listo so the existing stock policy decides hold vs. consume.
 */
export async function continueCounterQuoteSale117(
  deps: CatalogDeps,
  orderId: string,
  quoteId: string,
  deliverNow: boolean,
  input: { name?: string } = {},
): Promise<OrderRecord> {
  const readCurrent = async (): Promise<OrderRecord> => {
    const order = await currentOrder117(deps, orderId);
    if (order.quoteId !== quoteId) throw new Error('No pude encontrar el pedido de la venta.');
    return order;
  };
  let order = await readCurrent();
  const payments = salePayments117(await deps.store.listRecords(), orderId);
  assertSalePayment117(order, payments);
  if (order.state === 'cancelado') throw new Error('Esta venta fue revertida.');
  if (wasCorrected117(order)) throw new Error('El pedido ya se corrigió. Ábrelo para revisar su estado.');
  if (deliverNow) {
    if (order.state === 'entregado') return order;
    let next = nextOrderState(order.state, order.modality);
    while (next === 'en_produccion' || next === 'listo') {
      await moveOrder(deps, order, next);
      order = await readCurrent();
      next = nextOrderState(order.state, order.modality);
    }
    if (next !== 'entregado') throw new Error('Abre el pedido para revisar cómo quedó la venta.');
    await deliverOrder(deps, order, {
      date: order.deliveryDate,
      time: shopTime(new Date(order.createdAt)),
      name: typeof order.fields.recipientName === 'string' && order.fields.recipientName.trim()
        ? order.fields.recipientName : (input.name ?? ''),
      relation: '',
    });
    const delivered = await readCurrent();
    if (delivered.state !== 'entregado') throw new Error('Abre el pedido para revisar cómo quedó la venta.');
    return delivered;
  }
  if (order.state === 'listo' || order.state === 'entregado') return order;
  while (order.state !== 'listo') {
    const next = nextOrderState(order.state, order.modality);
    if (next !== 'en_produccion' && next !== 'listo') {
      throw new Error('Abre el pedido para revisar cómo quedó la venta.');
    }
    await moveOrder(deps, order, next);
    order = await readCurrent();
    if (order.state === 'entregado') return order;
  }
  return order;
}

function parseSaleArgs(
  second: string, third: CounterSale117Input | string, fourth?: CounterSale117Input,
): { orderId?: string; quoteId: string; input: CounterSale117Input } {
  if (typeof third === 'string') {
    return { orderId: second, quoteId: third, input: fourth ?? ({} as CounterSale117Input) };
  }
  return { quoteId: second, input: third ?? ({} as CounterSale117Input) };
}

/**
 * #624: registers a counter sale from an own paired v1.17 draft.
 * The order, its only full payment, the folio and the sale marker on the draft are written atomically by createOrder.
 */
export async function registerCounterQuote117(
  deps: CatalogDeps,
  second: string,
  third: CounterSale117Input | string,
  fourth?: CounterSale117Input,
): Promise<OrderRecord> {
  const { orderId: explicitOrderId, quoteId, input } = parseSaleArgs(second, third, fourth);
  if (typeof input.deliverNow !== 'boolean') throw new Error('Indica si la venta se entrega ahora o queda lista.');
  if (!isMethod(input.method)) throw new Error('Elige una forma de pago válida.');
  const canSell = permissionOf(input);
  if (canSell === false) throw new Error(messageForEligibility('sin_permiso'));
  if (input.attemptId !== undefined && (typeof input.attemptId !== 'string' || !ID.test(input.attemptId))) {
    throw new Error('El intento de venta no es válido.');
  }
  const scope = input.scope === undefined ? 'default' : input.scope;
  if (typeof scope !== 'string' || scope.length === 0 || scope.length > 120) {
    throw new Error('La sesión de la venta no es válida.');
  }
  const attemptId = input.attemptId;
  const orderId = explicitOrderId ?? input.orderId
    ?? (attemptId ? scopedId117('cs117', scope, quoteId, attemptId, deps.author) : deps.newId());
  const paymentId = input.paymentId
    ?? ((attemptId || explicitOrderId || input.orderId)
      ? scopedId117('cp117', scope, quoteId, attemptId ?? explicitOrderId ?? input.orderId!, deps.author)
      : deps.newId());
  if (!ID.test(orderId) || !ID.test(paymentId)) throw new Error('No se pudo preparar la venta.');

  const quoteRecord = await deps.store.getRecord('quote', quoteId);
  if (!quoteRecord || quoteRecord.deleted) throw new Error('Esta cotización ya no está disponible.');
  const records = await deps.store.listRecords();
  const orders = records.filter((entry) => entry.entity === 'order')
    .map((entry) => readOrder(entry)).filter((entry): entry is OrderRecord => entry !== null);
  const marker = readCounterSaleMarker117(quoteRecord.fields);
  const at = input.at ?? deps.now();
  const expectedRevision = parseRevision(input) ?? quoteRecord.revision;

  if (marker) {
    if (marker.deliverNow !== input.deliverNow) throw new Error('Esta venta ya se registró con otra forma de entrega.');
    if (attemptId !== undefined && marker.attemptId !== undefined && marker.attemptId !== attemptId) {
      throw new Error(messageForEligibility('borrador_ya_vendido'));
    }
    if (input.scope !== undefined && (marker.scope ?? 'default') !== input.scope) {
      throw new Error('La venta pertenece a otra sesión.');
    }
    if (explicitOrderId !== undefined && marker.orderId !== explicitOrderId && (attemptId !== undefined || input.orderId !== undefined)) {
      throw new Error(messageForEligibility('borrador_ya_vendido'));
    }
    const existing = orders.find((order) => order.id === marker.orderId);
    if (!existing) throw new Error('No pude encontrar el pedido de la venta.');
    return continueCounterQuoteSale117(deps, existing.id, quoteId, marker.deliverNow, { name: input.name ?? input.recipientName });
  }

  const existingSameId = orders.find((order) => order.id === orderId);
  if (existingSameId) {
    if (existingSameId.quoteId !== quoteId || existingSameId.createdBy !== deps.author) {
      throw new Error('No se pudo preparar la venta.');
    }
    if (existingSameId.state === 'cancelado') return existingSameId;
    return continueCounterQuoteSale117(deps, existingSameId.id, quoteId, input.deliverNow, { name: input.name ?? input.recipientName });
  }

  const eligibility = counterSaleEligibilityProblem117({
    quoteId, fields: quoteRecord.fields, actor: deps.author, revision: quoteRecord.revision, expectedRevision,
    ...(canSell !== undefined ? { canSell } : {}), orders,
  });
  if (eligibility) throw new Error(messageForEligibility(eligibility));
  const total = quoteTotal(quoteRecord.fields);
  if (total === null) throw new Error(messageForEligibility('precio_invalido'));
  const orderFields = counterSaleOrderFields117(quoteId, quoteRecord.fields, {
    orderId, actor: deps.author, at, deliverNow: input.deliverNow,
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.recipientName !== undefined ? { name: input.recipientName } : {}),
  });
  const paymentFields = counterSalePaymentFields117({
    orderId, actor: deps.author, at, amountCents: total, method: input.method, ...(input.note !== undefined ? { note: input.note } : {}),
  });
  const validation = counterSaleOrderProblem117({
    orderId, quoteId, quoteFields: quoteRecord.fields, orderFields,
    payment: { id: paymentId, fields: paymentFields }, actor: deps.author, at, deliverNow: input.deliverNow,
  });
  if (validation) throw new Error('Revisa la fecha, la entrega y los datos del pedido.');
  await deps.engine.createOrder(
    orderId,
    orderFields,
    undefined,
    { id: paymentId, fields: paymentFields },
    undefined,
    {
      baseRevision: quoteRecord.revision,
      deliverNow: input.deliverNow,
      marker: {
        version: COUNTER_SALE_117_VERSION,
        orderId,
        paymentId,
        deliverNow: input.deliverNow,
        method: input.method,
        amountCents: total,
        createdAt: at,
        ...(attemptId !== undefined ? { attemptId } : {}),
        scope,
      },
    },
  );
  return continueCounterQuoteSale117(deps, orderId, quoteId, input.deliverNow, { name: input.name ?? input.recipientName });
}

function parseUndoArgs(
  second: string | CounterReversal117Input, third?: CounterReversal117Input,
): { orderId?: string; input: CounterReversal117Input } {
  if (typeof second === 'string') return { orderId: second, input: third ?? {} };
  return { orderId: second.orderId, input: second };
}

async function latestQuoteOperation117(deps: CatalogDeps, quoteId: string): Promise<Operation | null> {
  const pending = await deps.store.listPending();
  const touching = pending.map((entry) => entry.op).filter((op) => {
    if (op.entity === 'quote' && op.entityId === quoteId) return true;
    if (op.counterSale117 && String(op.fields.quoteId) === quoteId) return true;
    const reversal = op.counterReversal117;
    return reversal?.quote.id === quoteId;
  });
  return touching.at(-1) ?? null;
}

async function alreadyReversed117(
  deps: CatalogDeps, order: OrderRecord, quoteFields: Fields,
): Promise<boolean> {
  if (order.state !== 'cancelado' || readCounterSaleMarker117(quoteFields)) return false;
  const records = await deps.store.listRecords();
  const raw = records.filter((entry) => entry.entity === 'payment' && !entry.deleted && entry.fields.orderId === order.id);
  const positive = raw.find((entry) => !entry.fields.reverses && Number(entry.fields.amountCents) === order.totalCents);
  if (!positive) return false;
  return raw.some((entry) => entry.fields.reverses === positive.id && Number(entry.fields.amountCents) === -order.totalCents);
}

/**
 * #624: atomic compensating reversal. Keeps the order and payment history, reverses the single payment,
 * cancels the order (which restores stock through its state history) and restores the draft/folio marker.
 */
export async function undoCounterQuote117(
  deps: CatalogDeps,
  second: string | CounterReversal117Input,
  third?: CounterReversal117Input,
): Promise<OrderRecord> {
  const parsed = parseUndoArgs(second, third);
  const input = parsed.input;
  if (permissionOf(input) === false) throw new Error(counterSaleReversalErrorMessage117('sin_permiso'));
  let orderId = parsed.orderId ?? input.orderId;
  const records = await deps.store.listRecords();
  let quoteRecord = input.quoteId ? await deps.store.getRecord('quote', input.quoteId) : null;
  if (!orderId && quoteRecord && !quoteRecord.deleted) {
    const marker = readCounterSaleMarker117(quoteRecord.fields);
    if (marker) orderId = marker.orderId;
  }
  if (!orderId) throw new Error('No pude encontrar el pedido de la venta.');
  const orderRecord = await deps.store.getRecord('order', orderId);
  const order = readOrder(orderRecord);
  if (!order || !orderRecord) throw new Error('No pude encontrar el pedido de la venta.');
  if (!quoteRecord) quoteRecord = await deps.store.getRecord('quote', order.quoteId);
  if (!quoteRecord || quoteRecord.deleted) throw new Error('Esta cotización ya no está disponible.');
  const quoteId = quoteRecord.id;

  if (await alreadyReversed117(deps, order, quoteRecord.fields)) return order;

  const marker = readCounterSaleMarker117(quoteRecord.fields);
  if (!marker || marker.orderId !== order.id) throw new Error(counterSaleReversalErrorMessage117('venta_no_encontrada'));
  const lastQuoteOp = await latestQuoteOperation117(deps, quoteId);
  if (lastQuoteOp && !lastQuoteOp.counterSale117) {
    throw new Error(counterSaleReversalErrorMessage117('revision_cambiada'));
  }
  const scope = input.scope;
  const attemptId = input.attemptId;
  const reversalKey = attemptId ?? `undo-order-${order.id}`;
  const reversalId = input.reversalId
    ?? scopedId117('cr117', scope ?? 'default', quoteId, reversalKey, deps.author);
  const reversalOpId = scopedId117('cro117', scope ?? 'default', quoteId, reversalKey, deps.author);
  if (!ID.test(reversalId)) throw new Error('No se pudo preparar la reversión de la venta.');
  const rawPayments = records.filter((entry) => entry.entity === 'payment' && !entry.deleted && entry.fields.orderId === order.id)
    .map((entry) => ({ id: entry.id, fields: { ...entry.fields } }));
  const expectedOrderRevision = input.expectedOrderRevision ?? input.orderRevision ?? input.expectedRevision;
  const expectedQuoteRevision = input.expectedQuoteRevision ?? input.quoteRevision;
  let plan: CounterSaleReversalPlan117;
  try {
    plan = counterSaleReversalPlan117({
      orderId: order.id,
      quoteId,
      orderFields: { ...orderRecord.fields },
      quoteFields: { ...quoteRecord.fields },
      payments: rawPayments,
      actor: deps.author,
      at: input.at ?? deps.now(),
      reversalId,
      ...(scope !== undefined ? { scope } : {}),
      ...(permissionOf(input) !== undefined ? { canSell: permissionOf(input) } : {}),
      orderRevision: orderRecord.revision,
      quoteRevision: quoteRecord.revision,
      ...(expectedOrderRevision !== undefined ? { expectedOrderRevision } : {}),
      ...(expectedQuoteRevision !== undefined ? { expectedQuoteRevision } : {}),
      ...(input.reason !== undefined ? { reason: input.reason } : {}),
    });
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : counterSaleReversalErrorMessage117('default'));
  }
  await deps.engine.reverseCounterSale117({
    orderId: order.id,
    orderPatch: plan.orderPatch,
    payment: plan.payment,
    quote: { id: quoteId, fields: plan.quoteFields },
    expectedOrderRevision: orderRecord.revision,
    expectedQuoteRevision: quoteRecord.revision,
    ...(input.reason !== undefined ? { reason: input.reason } : {}),
    ...(reversalOpId !== undefined ? { opId: reversalOpId } : {}),
  });
  return currentOrder117(deps, order.id);
}

function retainedFromCounterSale117(input: Partial<CounterSale117Input & CounterSale117Retained>): CounterSale117Retained {
  const rawName = input.name ?? input.recipientName;
  return {
    deliverNow: typeof input.deliverNow === 'boolean' ? input.deliverNow : null,
    method: isMethod(input.method) ? input.method : null,
    name: typeof rawName === 'string' ? rawName : '',
    note: typeof input.note === 'string' ? input.note : '',
  };
}

/** Conflict feedback for P-129: the sheet stays mounted and the captured method/name/note remain intact. */
export function counterSale117ConflictFeedback(
  error: unknown,
  retained: Partial<CounterSale117Input & CounterSale117Retained> = {},
): { tone: 'terracota'; message: string; keepSheet: true; preserve: true; retained: CounterSale117Retained } {
  const message = error instanceof Error && error.message.trim()
    ? error.message.trim()
    : 'No se pudo confirmar la venta. Revisa los datos antes de intentar de nuevo.';
  return { tone: 'terracota', message, keepSheet: true, preserve: true, retained: retainedFromCounterSale117(retained) };
}

function counterSaleTraceTouches117(op: Operation, orderId: string, quoteId: string, paymentId: string | null): boolean {
  if (op.entity === 'order') {
    if (op.entityId === orderId) return true;
    // A failed attempt from another order is history for the florist to review, not a blocker for this retry.
    if (op.counterSale117 || op.initialPayment) return paymentId !== null && op.initialPayment?.id === paymentId;
    return String(op.fields.quoteId ?? '') === quoteId;
  }
  if (op.entity === 'quote') return op.entityId === quoteId;
  if (op.entity === 'payment') return paymentId !== null && (op.entityId === paymentId || op.initialPayment?.id === paymentId);
  return false;
}

/** Shared observation pass for sale and reversal ACKs: sync once, then read the canonical local account state. */
async function observeCounterSaleAccount117(deps: CatalogDeps, orderId: string, quoteId: string) {
  let report: Awaited<ReturnType<CatalogDeps['engine']['sync']>> | null = null;
  let syncError: string | null = null;
  try {
    report = await deps.engine.sync();
  } catch (error) {
    syncError = error instanceof Error ? error.message : 'No se pudo consultar la cuenta.';
  }
  const [orderRecord, quoteRecord, records, pending, failed, conflicts] = await Promise.all([
    deps.store.getRecord('order', orderId),
    deps.store.getRecord('quote', quoteId),
    deps.store.listRecords(),
    deps.store.listPending(),
    deps.store.listFailed(),
    deps.store.listConflicts(),
  ]);
  return { report, syncError, orderRecord, quoteRecord, records, pending, failed, conflicts, order: readOrder(orderRecord) };
}

/**
 * #624 · P-129: waits for the account ACK and only then reports the charge as confirmed. The canonical order, its
 * unique full payment and the paired draft marker must all be local and confirmed (no pending/conflict/failed trace).
 */
export async function acknowledgeCounterQuoteSale117(
  deps: CatalogDeps,
  orderId: string,
  quoteId: string,
  options: { resume?: boolean } = {},
): Promise<CounterSale117Ack> {
  const { report, syncError, orderRecord, quoteRecord, records, pending, failed, conflicts, order } =
    await observeCounterSaleAccount117(deps, orderId, quoteId);
  const marker = quoteRecord && !quoteRecord.deleted ? readCounterSaleMarker117(quoteRecord.fields) : null;
  const paymentId = marker?.paymentId ?? null;
  const touches = (op: Operation) => counterSaleTraceTouches117(op, orderId, quoteId, paymentId);
  const pendingSale = pending.some(({ op }) => touches(op));
  const failedSale = failed.filter(({ op }) => touches(op));
  const conflictSale = conflicts.filter(({ op }) => touches(op));
  const liveQuoteFields = quoteRecord && !quoteRecord.deleted ? quoteRecord.fields : null;
  const liveOrderFields = orderRecord && !orderRecord.deleted ? orderRecord.fields : null;
  const orderPayments = records.filter((entry) =>
    entry.entity === 'payment' && !entry.deleted && String(entry.fields.orderId ?? '') === orderId);
  const saleLink = liveQuoteFields && liveOrderFields
    ? readCounterSaleLink117({
        quoteId, quoteFields: liveQuoteFields, orderId, orderFields: liveOrderFields,
        payments: orderPayments.map((entry) => ({ id: entry.id, fields: entry.fields })),
      })
    : null;
  const paymentRecord = marker
    ? orderPayments.find((entry) => entry.id === marker.paymentId) ?? null
    : null;
  const saleRowsConfirmed = Boolean(
    order && orderRecord && !orderRecord.deleted && orderRecord.seq > 0 && orderRecord.revision > 0
    && quoteRecord && !quoteRecord.deleted && quoteRecord.seq > 0 && quoteRecord.revision > 0
    && marker && saleLink && saleLink.kind === 'sale'
    && saleLink.quoteId === quoteId && saleLink.orderId === orderId
    && saleLink.paymentId === marker.paymentId
    && saleLink.folio === marker.folio && saleLink.folio === order.folio
    && saleLink.deliverNow === marker.deliverNow && saleLink.method === marker.method
    && saleLink.amountCents === marker.amountCents && saleLink.amountCents === order.totalCents
    && paymentRecord && paymentRecord.seq > 0,
  );
  const finalState = marker ? (marker.deliverNow ? 'entregado' : 'listo') : null;
  const confirmedRecords = Boolean(saleRowsConfirmed && order && finalState && order.state === finalState);
  const conflict = failedSale.length > 0 || conflictSale.length > 0;
  const acknowledged = !syncError && report?.state === 'synced' && !pendingSale && !conflict && confirmedRecords;
  const resumableState = Boolean(order && marker
    && (order.state === 'confirmado' || order.state === 'en_produccion'
      || (marker.deliverNow && order.state === 'listo')));
  if (
    options.resume === true
    && !acknowledged
    && saleRowsConfirmed
    && !conflict
    && !pendingSale
    && !syncError
    && report?.state === 'synced'
    && marker
    && order
    && resumableState
    && order.state !== 'cancelado'
    && !wasCorrected117(order)
  ) {
    await continueCounterQuoteSale117(deps, orderId, quoteId, marker.deliverNow);
    return acknowledgeCounterQuoteSale117(deps, orderId, quoteId);
  }
  let message: string;
  if (acknowledged) {
    message = marker?.deliverNow
      ? 'Venta registrada. Pagada y entregada.'
      : 'Venta registrada. Pagada y lista para recoger.';
  } else if (conflict) {
    message = 'No se pudo confirmar el cobro: la cotización o el pedido cambiaron. Revisa los datos antes de intentar de nuevo.';
  } else if (syncError || report?.state !== 'synced' || pendingSale) {
    message = 'Sin conexión. El cobro aún no se confirma en la cuenta.';
  } else {
    message = 'El cobro aún no se confirma en la cuenta.';
  }
  return {
    acknowledged,
    acked: acknowledged,
    order,
    quoteSold: Boolean(marker && quoteRecord && !quoteRecord.deleted),
    pending: pendingSale,
    conflict,
    failed: failedSale.length > 0,
    state: report?.state ?? 'offline',
    revisions: acknowledged && orderRecord && quoteRecord
      ? { orderRevision: orderRecord.revision, quoteRevision: quoteRecord.revision }
      : null,
    message,
  };
}

/**
 * #624 · P-129 Undo ACK: reuses the sale observation pass and only accepts the canonical reversal result:
 * cancelled order, its inverse payment and the restored paired draft, all confirmed by the account.
 */
export async function acknowledgeCounterQuoteReversal117(
  deps: CatalogDeps,
  orderId: string,
  quoteId: string,
): Promise<CounterSale117ReversalAck> {
  const { report, syncError, orderRecord, quoteRecord, records, pending, failed, conflicts, order } =
    await observeCounterSaleAccount117(deps, orderId, quoteId);
  const paymentRecords = records.filter((entry) =>
    entry.entity === 'payment' && !entry.deleted && String(entry.fields.orderId ?? '') === orderId);
  const paymentIds = new Set(paymentRecords.map((entry) => entry.id));
  const allTraceOps = [
    ...pending.map((entry) => entry.op),
    ...failed.map((entry) => entry.op),
    ...conflicts.map((entry) => entry.op),
  ];
  for (const op of allTraceOps) {
    if (op.counterReversal117 && op.entityId === orderId) paymentIds.add(op.counterReversal117.payment.id);
  }
  const touches = (op: Operation): boolean => {
    if (op.entity === 'order') {
      if (op.entityId === orderId) return true;
      if (String(op.fields.quoteId ?? '') === quoteId) return true;
      return Boolean(op.counterReversal117 && op.counterReversal117.quote.id === quoteId);
    }
    if (op.entity === 'quote') return op.entityId === quoteId;
    if (op.entity === 'payment') return paymentIds.has(op.entityId) || op.fields.orderId === orderId;
    return false;
  };
  const pendingReversal = pending.some(({ op }) => touches(op));
  const failedReversal = failed.filter(({ op }) => touches(op));
  const conflictReversal = conflicts.filter(({ op }) => touches(op));
  const quoteFields = quoteRecord && !quoteRecord.deleted ? quoteRecord.fields : null;
  const orderFields = orderRecord && !orderRecord.deleted ? orderRecord.fields : null;
  const link = quoteFields && orderFields
    ? readCounterSaleLink117({
        quoteId, quoteFields, orderId, orderFields,
        payments: paymentRecords.map((entry) => ({ id: entry.id, fields: entry.fields })),
      })
    : null;
  const confirmedRecords = Boolean(
    order && orderRecord && !orderRecord.deleted && orderRecord.seq > 0 && orderRecord.revision > 0
    && quoteRecord && !quoteRecord.deleted && quoteRecord.seq > 0 && quoteRecord.revision > 0
    && link && link.kind === 'reversal'
    && paymentRecords.length === 2 && paymentRecords.every((entry) => entry.seq > 0),
  );
  const stalled = !pendingReversal && !syncError && report?.state === 'synced' && !confirmedRecords;
  const conflict = failedReversal.length > 0 || conflictReversal.length > 0 || stalled;
  const quoteRestored = Boolean(normalizeReversalDraft117(quoteFields));
  const acknowledged = !syncError && report?.state === 'synced' && !pendingReversal && !conflict && confirmedRecords;
  let message: string;
  if (acknowledged) {
    message = COUNTER_SALE_117_UNDONE_NOTICE;
  } else if (conflict) {
    message = 'No se pudo deshacer la venta: la cotización o el pedido cambiaron. Revisa los datos antes de intentar de nuevo.';
  } else if (syncError || report?.state !== 'synced' || pendingReversal) {
    message = 'Sin conexión. La venta aún no se deshace en la cuenta.';
  } else {
    message = 'La venta aún no se deshace en la cuenta.';
  }
  const traceOp = allTraceOps.find((op) => op.counterReversal117 !== undefined && op.entityId === orderId);
  return {
    acknowledged,
    acked: acknowledged,
    order,
    quoteRestored,
    pending: pendingReversal,
    conflict,
    failed: failedReversal.length > 0,
    state: report?.state ?? 'offline',
    message,
    opId: traceOp?.opId ?? null,
  };
}

function normalizeReversalDraft117(fields: Fields | null): boolean {
  if (!fields) return false;
  return fields.draft117 != null && fields.status === 'borrador' && readCounterSaleMarker117(fields) == null;
}

/**
 * #624 · P-129 confirmation: uses the existing counterQuote117 domain, waits for the real account ACK before
 * reporting the charge as confirmed, and keeps the sheet/captured data on conflicts or missing connectivity.
 */
export async function confirmCounterQuoteSale117(
  deps: CatalogDeps,
  quoteId: string,
  input: CounterSale117Input,
): Promise<CounterSale117ConfirmResult> {
  const retained = retainedFromCounterSale117(input);
  let order: OrderRecord;
  try {
    order = await registerCounterQuote117(deps, quoteId, input);
  } catch (error) {
    const feedback = counterSale117ConflictFeedback(error, input);
    const conflict = /cambi|ya se vendi|ya tiene|apartado|enviad|no está disponible|ya no está|otra sesión|conflicto/i.test(feedback.message);
    let info: CounterSale117Info | null = null;
    try {
      info = await counterQuoteSaleInfo117(deps, quoteId);
    } catch {
      info = null;
    }
    return {
      status: conflict ? 'conflict' : 'rejected',
      acknowledged: false,
      order: null,
      ack: null,
      info,
      message: feedback.message,
      tone: feedback.tone,
      keepSheet: true,
      retained: feedback.retained,
      focus: null,
      action: null,
      returnTo: null,
      reason: conflict ? 'conflict' : 'rejected',
    };
  }
  const ack = await acknowledgeCounterQuoteSale117(deps, order.id, quoteId);
  let info: CounterSale117Info | null = null;
  try {
    info = await counterQuoteSaleInfo117(deps, quoteId);
  } catch {
    info = null;
  }
  if (ack.acknowledged) {
    return {
      status: 'confirmed',
      acknowledged: true,
      order: ack.order ?? order,
      ack,
      info,
      message: ack.message,
      tone: 'verde',
      keepSheet: true,
      retained,
      focus: 'undo',
      action: { label: 'Deshacer', target: 'undo', durationMs: 7000 },
      returnTo: 'menu',
      reason: null,
    };
  }
  if (ack.conflict || ack.failed) {
    return {
      status: 'conflict',
      acknowledged: false,
      order: ack.order,
      ack,
      info,
      message: ack.message,
      tone: 'terracota',
      keepSheet: true,
      retained,
      focus: null,
      action: null,
      returnTo: null,
      reason: ack.conflict ? 'conflict' : 'failed',
    };
  }
  return {
    status: 'pending_ack',
    acknowledged: false,
    order: ack.order ?? order,
    ack,
    info,
    message: ack.message,
    tone: 'ocre',
    keepSheet: true,
    retained,
    focus: null,
    action: null,
    returnTo: null,
    reason: 'pending_ack',
  };
}

/**
 * #624 · P-129 Undo: queues the atomic reversal and waits for its canonical account observation. Only a confirmed
 * cancelled order + inverse payment + restored draft returns to the origin menu; offline or conflict keeps the notice.
 */
export async function undoCounterQuoteSale117(
  deps: CatalogDeps,
  second: string | CounterReversal117Input,
  third?: CounterReversal117Input,
): Promise<CounterSale117UndoResult> {
  const order = await undoCounterQuote117(deps, second, third);
  const quoteId = order.quoteId;
  const ack = await acknowledgeCounterQuoteReversal117(deps, order.id, quoteId);
  if (ack.acknowledged) {
    return {
      status: 'undone',
      acknowledged: true,
      order: ack.order ?? order,
      quoteId,
      message: ack.message,
      notice: ack.message,
      tone: 'verde',
      focus: 'menu',
      returnTo: 'menu',
      action: null,
      ack,
      reason: null,
    };
  }
  const conflict = ack.conflict || (!ack.pending && ack.state === 'synced');
  const message = ack.message;
  return {
    status: conflict ? 'conflict' : 'pending_ack',
    acknowledged: false,
    order: ack.order ?? order,
    quoteId,
    message,
    notice: message,
    tone: conflict ? 'terracota' : 'ocre',
    focus: null,
    returnTo: null,
    action: null,
    ack,
    reason: conflict ? 'conflict' : 'pending_ack',
  };
}

export const canSellCounterQuote117 = (info: CounterSale117Info): boolean => info.eligible;
