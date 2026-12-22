import { shiftsForDate, type DeliveryShift } from '../../../shared/src/domain/delivery';
import { readDeliveryRules } from '../../../shared/src/domain/delivery';
import { prepareDeliveryEdit117, type DeliveryEditInput117, type DeliveryEditPlan117 } from '../../../shared/src/domain/delivery-edit117';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import { orderQuoteSnapshot, type DeliveryMode, type OrderState, type StateChange } from '../../../shared/src/domain/order';
import { localDate, type QuoteSnapshotLine } from '../../../shared/src/domain/quote';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import type { Conflict, FailedOp, LocalRecord, PendingOp } from '../../../shared/src/protocol/store';
import type { Fields } from '../../../shared/src/protocol/types';
import { readOrderMarksIndex118 } from '../../../shared/src/domain/order-marks118';
import type { CatalogDeps } from '../catalog/repository';
import { counterQuoteFields, type QuoteDraft } from '../quote/repository';
import { addClientReadGap, clientReadGaps } from '../quote/unreadableClients';
import { isRejectedOrder, paymentFields, readPayments, type PaymentInput } from './payments';

export interface OrderRecord {
  id: string;
  quoteId: string;
  clientId: string | null;
  modelId: string | null;
  origin: 'propio' | 'mostrador' | 'plataforma';
  description: string;
  folio: string;
  folioReview: boolean;
  itemsCents: number;
  shippingCents: number;
  totalCents: number;
  state: OrderState;
  stateHistory: StateChange[];
  modality: DeliveryMode;
  deliveryDate: string;
  shiftId: string | null;
  deliveryTime: string | null;
  createdAt: string;
  createdBy: string;
  /** Server/local revision the screen opened; optional for older callers. */
  revision?: number;
  /** Exact last confirmed operation of the record; used to recognize our own ACK after revision moves. */
  lastOpId?: string | null;
  pending: boolean;
  practice: boolean;
  lines: QuoteSnapshotLine[];
  fields: Fields;
  /** #648: projected sidecar marks; absent on older callers and on unmarked orders. */
  archivedAt118?: string | null;
  binnedAt117?: string | null;
  cancelledAt118?: string | null;
  autoArchiveExcludedFor118?: string | null;
}

export interface DeliveryInput {
  modality: DeliveryMode;
  deliveryDate: string;
  shiftId?: string;
  deliveryTime?: string;
  zoneId?: string;
  shippingCents: number;
  address?: string;
  addressRefs?: string;
  recipientName?: string;
  recipientPhone?: string;
  cardMessage?: string;
  pickupByOther?: boolean;
  advanceReason?: string;
  payment?: PaymentInput;
}

export type OrderSource =
  | { kind: 'quote'; id: string }
  | { kind: 'counter'; id: string; draft: QuoteDraft };

type Shift = DeliveryShift;
type Zone = { id: string; name: string; suggestedCents: number };

/**
 * Device meta that marks the store sales this screen started and has not delivered yet (#238, MA-1). Only these can be
 * offered as «Continuar la venta anterior»: a paid pickup order from any other flow never carries the mark.
 */
export const STORE_SALE_META = 'storeSalesOpen';
export type OpenStoreSale = { orderId: string; day: string };

export function readOpenStoreSales(raw: string | null | undefined): OpenStoreSale[] {
  try {
    const parsed: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((entry): entry is OpenStoreSale => typeof entry === 'object' && entry !== null
      && typeof entry.orderId === 'string' && typeof entry.day === 'string') : [];
  } catch {
    return [];
  }
}

export function readOrders(records: LocalRecord[], outbox: readonly PendingOp[] = [], storeSaleMeta: string | null = null) {
  const settings = records.find((record) => record.entity === 'setting' && record.id === SETTING_ID && !record.deleted)?.fields;
  const queuedOrders = new Set(outbox.filter(({ op }) => op.entity === 'order').map(({ op }) => op.entityId));
  let unreadable = 0;
  const gaps = clientReadGaps();
  const orders = records.flatMap((record) => {
    const order = readOrder(record);
    if (!order && record.entity === 'order' && !record.deleted) {
      unreadable += 1;
      addClientReadGap(gaps, record.fields.clientId);
    }
    if (order && queuedOrders.has(order.id)) order.pending = true;
    return order ? [order] : [];
  });
  const orderMarks = readOrderMarksIndex118(records);
  for (const order of orders) {
    const marks = orderMarks.get(order.id);
    if (!marks) continue;
    order.archivedAt118 = marks.archivedAt;
    order.binnedAt117 = marks.binnedAt;
    order.cancelledAt118 = marks.cancelledAt;
    order.autoArchiveExcludedFor118 = marks.autoArchiveExcludedFor;
  }
  const payments = readPayments(records);
  unreadable += records.filter((record) => record.entity === 'payment' && !record.deleted).length - payments.length;
  return {
    orders,
    payments,
    openStoreSales: readOpenStoreSales(storeSaleMeta),
    unreadable,
    ...gaps,
    shifts: JSON.parse(String(settings?.shifts ?? SEED_SETTINGS.shifts)) as Shift[],
    zones: JSON.parse(String(settings?.zones ?? SEED_SETTINGS.zones ?? '[]')) as Zone[],
    noDeliveryDates: JSON.parse(String(settings?.noDeliveryDates ?? SEED_SETTINGS.noDeliveryDates ?? '[]')) as string[],
  };
}

/**
 * The shifts a new order can choose on a date (P-11, #95): none on a date without delivery, never one turned off, by
 * start time. A day without shifts is a day without delivery; the order can still be picked up at the shop.
 */
export function offeredShifts(data: { shifts: readonly Shift[]; noDeliveryDates?: readonly string[] } | null | undefined, date: string): Shift[] {
  if (!data) return [];
  return shiftsForDate({ shifts: [...data.shifts], noDeliveryDates: [...(data.noDeliveryDates ?? [])] }, date);
}

export function readOrder(record: LocalRecord | null): OrderRecord | null {
  if (!record || record.entity !== 'order' || record.deleted || validateRecord('order', record.fields)) return null;
  const f = record.fields;
  const optional = (key: string) => typeof f[key] === 'string' ? String(f[key]) : null;
  const folio = String(f.folio);
  return {
    id: record.id, quoteId: optional('quoteId') ?? '', clientId: optional('clientId'), modelId: optional('modelId'),
    origin: f.origin as OrderRecord['origin'], state: f.state as OrderState, folio, folioReview: f.folioReview === true,
    description: String(f.description), totalCents: Number(f.totalCents), itemsCents: Number(f.itemsCents), shippingCents: Number(f.shippingCents),
    modality: f.modality as DeliveryMode, deliveryDate: String(f.deliveryDate), shiftId: optional('shiftId'), deliveryTime: optional('deliveryTime'),
    createdAt: String(f.createdAt), createdBy: String(f.createdBy), revision: record.revision,
    lastOpId: typeof record.lastOpId === 'string' ? record.lastOpId : null,
    pending: record.seq === 0, practice: folio.startsWith('L0-'),
    lines: JSON.parse(String(f.lines)), stateHistory: JSON.parse(String(f.stateHistory)), fields: f,
  };
}

export function rejectedOrderCapture(failed: FailedOp): OrderRecord | null {
  const { op } = failed;
  return isRejectedOrder(failed)
    ? readOrder({ id: op.entityId, entity: 'order', fields: op.fields, deleted: false, seq: 0, revision: 0, lastOpId: null, updatedBy: null })
    : null;
}

/**
 * Orders in the account that look like a refused capture: same description, delivery day and total (#262). When two
 * phones got the same refusal, the other may have recovered it already; the screen says so and still lets her go on.
 */
export function similarOrders(capture: OrderRecord, orders: readonly OrderRecord[]): OrderRecord[] {
  const name = (text: string) => text.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
  return orders.filter((order) => order.id !== capture.id && order.state !== 'cancelado' && !order.practice
    && order.deliveryDate === capture.deliveryDate && order.totalCents === capture.totalCents
    && name(order.description) === name(capture.description));
}

export function quoteOrder(
  id: string, orders: readonly OrderRecord[], conflicts: readonly Conflict[], failed: readonly FailedOp[] = [],
): { order: OrderRecord | null; blocked: boolean; recovered: boolean } {
  const matching = conflicts.find(({ op, current }) =>
    op.entity === 'order' && op.kind === 'create' && op.fields.quoteId === id && current !== null && current.id !== op.entityId);
  const order = orders.find((item) => item.id === matching?.current?.id)
    ?? orders.find((item) => item.quoteId === id) ?? null;
  return {
    order, recovered: Boolean(matching && order?.id === matching.current?.id),
    blocked: Boolean(matching || failed.some(({ op }) => op.entity === 'order' && op.kind === 'create' && op.fields.quoteId === id)),
  };
}

const cleaned = (field?: string) => field?.trim() || null;

export async function convertOrder(deps: CatalogDeps, id: string, source: OrderSource, input: DeliveryInput): Promise<OrderRecord> {
  const saved = readOrder(await deps.store.getRecord('order', id));
  if (saved?.quoteId === source.id) return saved;
  const at = deps.now();
  const existing = source.kind === 'quote' ? await deps.store.getRecord('quote', source.id) : null;
  const counter = source.kind === 'counter' ? counterQuoteFields(source.draft, deps.author, at) : undefined;
  const quote = counter ?? (!existing?.deleted ? existing?.fields : null);
  if (quote?.status !== 'aceptada' || typeof quote.finalPriceCents !== 'number') {
    throw new Error('Abre una cotización aceptada para continuar.');
  }
  const shipping = input.modality === 'envio';
  const shippingCents = shipping ? input.shippingCents : 0;
  const advanceReason = cleaned(input.advanceReason);
  const fields: Fields = {
    ...orderQuoteSnapshot(quote), createdAt: at, createdBy: deps.author, quoteId: source.id,
    origin: quote.entry === 'mostrador' ? 'mostrador' : 'propio',
    itemsCents: quote.finalPriceCents, shippingCents, totalCents: quote.finalPriceCents + shippingCents,
    modality: input.modality, deliveryDate: input.deliveryDate, deliveryTime: cleaned(input.deliveryTime),
    shiftId: cleaned(input.shiftId), zoneId: shipping ? cleaned(input.zoneId) : null,
    address: shipping ? cleaned(input.address) : null, addressRefs: shipping ? cleaned(input.addressRefs) : null,
    recipientName: cleaned(input.recipientName), recipientPhone: cleaned(input.recipientPhone),
    cardMessage: cleaned(input.cardMessage), pickupByOther: !shipping && input.pickupByOther === true,
    state: advanceReason || input.payment ? 'confirmado' : 'pendiente_anticipo', stateHistory: '[]',
    ruleOverrides: advanceReason ? JSON.stringify([{ rule: 'anticipo', reason: advanceReason, at, by: deps.author }]) : null,
  };
  const initial = input.payment ? { id: deps.newId(), fields: paymentFields(input.payment, id, deps.author, at) } : undefined;
  const op = await deps.engine.createOrder(id, fields, counter, initial);
  return readOrder({ entity: 'order', id, fields: op.fields, deleted: false, seq: 0, revision: 0, lastOpId: null, updatedBy: null })!;
}

export function defaultDelivery(now: Date): DeliveryInput {
  return { modality: 'recoleccion', deliveryDate: localDate(now), shippingCents: 0 };
}

export interface DeliveryEditOptions117 {
  /** Revision the form opened with; the write is rejected if the order moved meanwhile. */
  expectedRevision?: number;
  beforeCommit?: () => Promise<void>;
}

/**
 * «Editar entrega» of an active order. The patch changes only delivery data, state trace
 * and exception trace; agreed amounts, shipping fee, recipe, quote and payments stay intact.
 */
export async function editDeliveryOrder117(
  deps: CatalogDeps,
  order: OrderRecord,
  input: DeliveryEditInput117,
  options: DeliveryEditOptions117 = {},
): Promise<DeliveryEditPlan117 & { opId: string }> {
  const readSetting = deps.store && typeof deps.store.getRecord === 'function'
    ? await deps.store.getRecord('setting', SETTING_ID)
    : null;
  const setting = readSetting;
  const ruleFields = setting && !setting.deleted ? setting.fields : SEED_SETTINGS;
  const rules = readDeliveryRules(ruleFields);
  const leadHours = typeof ruleFields.leadTimeHours === 'number' && Number.isFinite(ruleFields.leadTimeHours)
    ? ruleFields.leadTimeHours
    : Number(SEED_SETTINGS.leadTimeHours);
  const plan = prepareDeliveryEdit117(order.fields, input, {
    at: deps.now(), by: deps.author, rules, leadHours,
  });
  const problem = validateRecord('order', plan.next);
  if (problem) throw new Error('Revisa la fecha, la entrega y los datos del pedido.');
  const expectedRevision = options.expectedRevision ?? order.revision;
  const original = order.fields;
  const op = await deps.engine.update('order', order.id, plan.patch, (current) => {
    if (expectedRevision !== undefined && current.revision !== expectedRevision) {
      throw new Error('El pedido cambió. Revisa la entrega vigente y vuelve a intentar.');
    }
    for (const [key, value] of Object.entries(original)) {
      if (JSON.stringify(current.fields[key] ?? null) !== JSON.stringify(value ?? null)) {
        throw new Error('El pedido cambió. Revisa la entrega vigente y vuelve a intentar.');
      }
    }
    const mergedProblem = validateRecord('order', { ...current.fields, ...plan.patch });
    if (mergedProblem) throw new Error('Revisa la fecha, la entrega y los datos del pedido.');
  }, undefined, options.beforeCommit);
  const opId = op && typeof op.opId === 'string' ? op.opId : '';
  return { ...plan, opId };
}

export const editDelivery117 = editDeliveryOrder117;
