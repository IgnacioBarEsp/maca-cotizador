// Pasos de la florista que abarcan más de un cambio de estado (#416, F4). Las reglas siguen en state.ts y payments.ts.
import type { PaymentMethod } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import { LocalWriteScopeError } from '../../../shared/src/protocol/engine';
import type { CatalogDeps } from '../catalog/repository';
import { savePayment } from './payments';
import { readOrder, type OrderRecord } from './repository';
import { moveOrder, prepareHandover } from './state';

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
 * «Entregado»: valida la salida y la entrega, luego anota el cobro y los cambios de estado. Si una escritura de estado
 * falla, el cobro recibido sigue registrado para que se pueda completar la entrega al releer el pedido.
 */
export async function handOver(deps: CatalogDeps, order: OrderRecord, input: Handover): Promise<true | 'payment-saved'> {
  const now = await reread(deps, order.id);
  if (now.state !== order.state || now.fields.stateHistory !== order.fields.stateHistory) {
    throw new Error('El pedido cambió. Revisa el último estado y vuelve a intentar.');
  }
  const needsName = now.modality === 'envio' || now.fields.pickupByOther === true;
  const deliver = prepareHandover(deps, now, { date: input.date, time: input.time,
    name: input.receiver?.name.trim() || (needsName ? NOT_RECORDED : ''), relation: input.receiver?.relation.trim() || NOT_RECORDED });
  const payment = input.collected;
  if (!payment || payment.balance <= 0n) return deliver();

  const { balance, method } = payment;
  await savePayment(deps, now.id, { amountCents: Number(balance), method, effectiveDate: localDate(new Date(deps.now())) }, undefined, balance);
  try {
    return await deliver();
  } catch (error) {
    if (error instanceof LocalWriteScopeError) throw error;
    return 'payment-saved';
  }
}
