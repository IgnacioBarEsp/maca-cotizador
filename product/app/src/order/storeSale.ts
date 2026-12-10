import { deliveriesOf, nextOrderState, type PaymentMethod } from '../../../shared/src/domain/order';
import type { CatalogDeps } from '../catalog/repository';
import { paymentSummary, readPayments } from './payments';
import { convertOrder, defaultDelivery, readOrder, type OrderSource } from './repository';
import { deliverOrder, moveOrder, shopTime } from './state';

export function canRegisterStoreSale(total: number | null): total is number {
  return total !== null && Number.isSafeInteger(total) && total > 0;
}

export async function registerStoreSale(
  deps: CatalogDeps, id: string, source: Extract<OrderSource, { kind: 'counter' }>,
  input: { method: PaymentMethod; name: string; note: string },
) {
  const total = source.draft.finalPriceCents;
  if (!canRegisterStoreSale(total)) throw new Error('Revisa el precio de la venta antes de guardarla.');

  const recordedAt = deps.now();
  const delivery = defaultDelivery(new Date(recordedAt));
  let order = await convertOrder({ ...deps, now: () => recordedAt }, id, source, {
    ...delivery,
    recipientName: input.name,
    payment: { amountCents: total, method: input.method, effectiveDate: delivery.deliveryDate, note: input.note },
  });
  const payments = readPayments(await deps.store.listRecords()).filter((payment) => payment.orderId === id);
  if (order.origin !== 'mostrador' || order.modality !== 'recoleccion' || paymentSummary(order.totalCents, payments).balance !== 0n) {
    throw new Error('Revisa el pedido y el pago que quedaron guardados antes de completar la venta.');
  }
  if (order.state === 'entregado') return order;
  if (deliveriesOf(order.fields).length > 0 || order.stateHistory.some(({ reason }) => Boolean(reason))) {
    throw new Error('El pedido ya se corrigió. Ábrelo para revisar su estado.');
  }

  // Each update is queued with the previous revision and can be resumed with this order ID.
  const readCurrent = async () => {
    const current = readOrder(await deps.store.getRecord('order', id));
    if (!current || current.quoteId !== source.id) throw new Error('No pude encontrar el pedido de la venta.');
    return current;
  };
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
