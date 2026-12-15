// Pasos de la florista que abarcan más de un cambio de estado (#416, F4). Solo encadena `moveOrder`, `savePayment` y
// `deliverOrder`; las reglas siguen en state.ts y payments.ts.
import type { PaymentMethod } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import type { CatalogDeps } from '../catalog/repository';
import { savePayment } from './payments';
import { readOrder, type OrderRecord } from './repository';
import { deliverOrder, moveOrder, shopInstant } from './state';

/** Motivos que anota la app cuando la florista no tiene que escribir ninguno. */
export const STARTED_WITHOUT_DEPOSIT = 'Se empezó a armar sin anticipo';
export const UNDONE = 'Se deshizo el cambio';
/** Para un envío el registro pide quién recibió; si ella no lo anota, se guarda esto y no un nombre supuesto. */
export const NOT_RECORDED = 'Sin anotar';

async function reread(deps: CatalogDeps, id: string): Promise<OrderRecord> {
  const order = readOrder(await deps.store.getRecord('order', id));
  if (!order) throw new Error('Este pedido ya no está disponible.');
  return order;
}

/** «Empezar a armar»: un pedido que espera su anticipo pasa antes por confirmado, con el motivo anotado. */
export async function startMaking(deps: CatalogDeps, order: OrderRecord, hasAdvance: boolean): Promise<true> {
  let current = order;
  if (current.state === 'pendiente_anticipo') {
    await moveOrder(deps, current, 'confirmado', hasAdvance ? { hasAdvance } : { advanceReason: STARTED_WITHOUT_DEPOSIT });
    current = await reread(deps, order.id);
  }
  await moveOrder(deps, current, 'en_produccion');
  return true;
}

export interface Handover {
  date: string;
  time: string;
  receiver: { name: string; relation: string } | null;
  /** Lo que cobró al entregar: siempre el saldo que vio en pantalla. */
  collected: { balance: bigint; method: PaymentMethod } | null;
}

/**
 * «Entregado»: anota el cobro, la salida si no la marcó y la entrega. El saldo que vio se coteja al guardar. Lo que haría
 * fallar la entrega se revisa antes del cobro, para que un pago no quede anotado sin ella.
 */
export async function handOver(deps: CatalogDeps, order: OrderRecord, input: Handover): Promise<true> {
  const now = await reread(deps, order.id);
  if (now.state !== order.state || now.fields.stateHistory !== order.fields.stateHistory) {
    throw new Error('El pedido cambió. Revisa el último estado y vuelve a intentar.');
  }
  const at = shopInstant(input.date, input.time);
  if (!at || at.getTime() > Date.parse(deps.now())) throw new Error('Revisa cuándo lo entregaste. Usa una fecha y hora que ya pasaron.');
  if (input.collected && input.collected.balance > 0n) {
    const { balance, method } = input.collected;
    await savePayment(deps, order.id, { amountCents: Number(balance), method, effectiveDate: localDate(new Date(deps.now())) }, undefined, balance);
  }
  let current = order;
  if (current.modality === 'envio' && current.state === 'listo') {
    await moveOrder(deps, current, 'en_camino');
    current = await reread(deps, order.id);
  }
  const needsName = current.modality === 'envio' || current.fields.pickupByOther === true;
  await deliverOrder(deps, current, { date: input.date, time: input.time,
    name: input.receiver?.name.trim() || (needsName ? NOT_RECORDED : ''), relation: input.receiver?.relation.trim() || NOT_RECORDED });
  return true;
}
