import { deliveriesOf, nextOrderState, type PaymentMethod } from '../../../shared/src/domain/order';
import type { CatalogDeps } from '../catalog/repository';
import type { QuoteDraft } from '../quote/repository';
import { paymentSummary, readPayments, type Payment } from './payments';
import { convertOrder, defaultDelivery, readOrder, type OrderRecord, type OrderSource } from './repository';
import { deliverOrder, moveOrder, shopTime } from './state';

export function canRegisterStoreSale(total: number | null): total is number {
  return total !== null && Number.isSafeInteger(total) && total > 0;
}

function wasCorrected(order: OrderRecord): boolean {
  return deliveriesOf(order.fields).length > 0 || order.stateHistory.some(({ reason }) => Boolean(reason));
}

export function recoverableStoreSales(draft: QuoteDraft, orders: readonly OrderRecord[], payments: readonly Payment[]) {
  const completePayments = new Map<string, Payment>();
  const multiplePayments = new Set<string>();
  for (const payment of payments) {
    if (completePayments.has(payment.orderId)) multiplePayments.add(payment.orderId);
    completePayments.set(payment.orderId, payment);
  }
  return orders.flatMap((order) => {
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
  if (order.state === 'entregado') return order;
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
  return delivered;
}
