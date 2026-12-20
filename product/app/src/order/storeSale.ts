import { deliveriesOf, nextOrderState, type PaymentMethod } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import type { CatalogDeps } from '../catalog/repository';
import type { QuoteDraft } from '../quote/repository';
import { paymentSummary, readPayments, type Payment } from './payments';
import {
  convertOrder, defaultDelivery, readOpenStoreSales, readOrder, STORE_SALE_META, type OpenStoreSale, type OrderRecord, type OrderSource,
} from './repository';
import { deliverOrder, moveOrder, shopTime } from './state';

export function canRegisterStoreSale(total: number | null): total is number {
  return total !== null && Number.isSafeInteger(total) && total > 0;
}

function wasCorrected(order: OrderRecord): boolean {
  return deliveriesOf(order.fields).length > 0 || order.stateHistory.some(({ reason }) => Boolean(reason));
}

/** Marks a sale before its first write and keeps only today's marks, so an old interruption is never offered again. */
async function markStoreSale(store: CatalogDeps['store'], orderId: string, day: string) {
  const open = readOpenStoreSales(await store.getMeta(STORE_SALE_META)).filter((sale) => sale.day === day && sale.orderId !== orderId);
  await store.setMeta({ [STORE_SALE_META]: JSON.stringify([...open, { orderId, day }]) });
}

async function unmarkStoreSale(store: CatalogDeps['store'], orderId: string) {
  const open = readOpenStoreSales(await store.getMeta(STORE_SALE_META));
  if (!open.some((sale) => sale.orderId === orderId)) return;
  const rest = open.filter((sale) => sale.orderId !== orderId);
  await store.setMeta({ [STORE_SALE_META]: rest.length ? JSON.stringify(rest) : null });
}

/**
 * Sales this screen started today (shop day) and could not deliver (MA-1, MI-5). A paid pickup order saved by another
 * flow, or an interruption from an earlier day, has no mark for today and stays on the agenda untouched.
 */
export function recoverableStoreSales(
  draft: QuoteDraft, orders: readonly OrderRecord[], payments: readonly Payment[],
  open: readonly OpenStoreSale[], today: string,
) {
  const marked = new Set(open.filter((sale) => sale.day === today).map((sale) => sale.orderId));
  const completePayments = new Map<string, Payment>();
  const multiplePayments = new Set<string>();
  for (const payment of payments) {
    if (completePayments.has(payment.orderId)) multiplePayments.add(payment.orderId);
    completePayments.set(payment.orderId, payment);
  }
  return orders.flatMap((order) => {
    if (!marked.has(order.id) || localDate(new Date(order.createdAt)) !== today || order.deliveryDate !== today) return [];
    if (order.origin !== 'mostrador' || order.modality !== 'recoleccion'
      || !['confirmado', 'en_produccion', 'listo'].includes(order.state) || wasCorrected(order)) return [];
    if (order.modelId !== draft.modelId || (order.fields.variantId ?? null) !== draft.variantId || order.clientId !== draft.clientId) return [];
    // The picker identifies a catalog bouquet directly. From a quote, compare its frozen content as well.
    if ((draft.id || !draft.modelId) && (order.description !== draft.title.trim() || order.itemsCents !== draft.finalPriceCents
      || JSON.stringify(order.lines) !== JSON.stringify(draft.lines))) return [];
    const payment = completePayments.get(order.id);
    return payment && !multiplePayments.has(order.id) && payment.amountCents === order.totalCents && !payment.reverses
      ? [{ order, payment }] : [];
  }).sort((a, b) => b.order.createdAt.localeCompare(a.order.createdAt) || b.order.folio.localeCompare(a.order.folio));
}

export async function registerStoreSale(
  deps: CatalogDeps, id: string, source: Extract<OrderSource, { kind: 'counter' }>,
  input: { method: PaymentMethod; name: string; note: string },
) {
  const total = source.draft.finalPriceCents;
  if (!canRegisterStoreSale(total)) throw new Error('Revisa el precio de la venta antes de guardarla.');

  const recordedAt = deps.now();
  const delivery = defaultDelivery(new Date(recordedAt));
  // A retry of the same attempt keeps its first mark; an already delivered sale needs none.
  const saved = readOrder(await deps.store.getRecord('order', id));
  if (!saved) await markStoreSale(deps.store, id, delivery.deliveryDate);
  const order = await convertOrder({ ...deps, now: () => recordedAt }, id, source, {
    ...delivery,
    recipientName: input.name,
    payment: { amountCents: total, method: input.method, effectiveDate: delivery.deliveryDate, note: input.note },
  });
  return continueStoreSale(deps, order);
}

export async function continueStoreSale(deps: CatalogDeps, sale: Pick<OrderRecord, 'id' | 'quoteId'>) {
  const { id, quoteId } = sale;
  const readCurrent = async () => {
    const current = readOrder(await deps.store.getRecord('order', id));
    if (!current || current.quoteId !== quoteId) throw new Error('No pude encontrar el pedido de la venta.');
    return current;
  };
  let order = await readCurrent();
  const payments = readPayments(await deps.store.listRecords()).filter((payment) => payment.orderId === id);
  if (order.origin !== 'mostrador' || order.modality !== 'recoleccion' || paymentSummary(order.totalCents, payments).balance !== 0n) {
    throw new Error('Revisa el pedido y el pago que quedaron guardados antes de completar la venta.');
  }
  if (order.state === 'entregado') {
    await unmarkStoreSale(deps.store, id);
    return order;
  }
  if (wasCorrected(order)) {
    throw new Error('El pedido ya se corrigió. Ábrelo para revisar su estado.');
  }

  // Each update is queued with the previous revision and can be resumed with this order ID.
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
    name: typeof order.fields.recipientName === 'string' ? order.fields.recipientName : '',
    relation: '',
  });
  const delivered = await readCurrent();
  if (delivered.state !== 'entregado') throw new Error('Abre el pedido para revisar cómo quedó la venta.');
  await unmarkStoreSale(deps.store, id);
  return delivered;
}

// #624: v1.17 paired-draft counter sale, exposed next to the preserved legacy registerStoreSale call.
export {
  COUNTER_SALE_117_CONFIRMATIONS, COUNTER_SALE_117_UNDONE_NOTICE, acknowledgeCounterQuoteReversal117,
  acknowledgeCounterQuoteSale117, canSellCounterQuote117, confirmCounterQuoteSale117, continueCounterQuoteSale117,
  counterQuoteSaleInfo117, counterSale117ConflictFeedback, registerCounterQuote117, undoCounterQuote117,
  undoCounterQuoteSale117,
} from './counterQuote117';
export type {
  CounterReversal117Input, CounterSale117Ack, CounterSale117Confirmation, CounterSale117ConfirmResult,
  CounterSale117Info, CounterSale117Input, CounterSale117Retained, CounterSale117ReversalAck, CounterSale117Sheet,
  CounterSale117UndoResult,
} from './counterQuote117';
