import { validateRecord } from '../../../shared/src/domain/dictionary';
import { deliveriesOf, orderTransition, type CancelOutcome, type DeliveryEvent, type OrderState } from '../../../shared/src/domain/order';
import { localDate, SHOP_TIME_ZONE } from '../../../shared/src/domain/quote';
import type { Fields } from '../../../shared/src/protocol/types';
import type { CatalogDeps } from '../catalog/repository';
import type { OrderRecord } from './repository';

export const NEXT_ACTION: Partial<Record<OrderState, string>> = {
  pendiente_anticipo: 'Confirmar pedido',
  confirmado: 'Empezar a armar',
  en_produccion: 'Marcar listo para recoger',
  listo: 'Salió a envío',
  en_camino: 'Marcar entregado',
};

export async function moveOrder(deps: CatalogDeps, order: OrderRecord, to: OrderState, options: {
  reason?: string; advanceReason?: string; hasAdvance?: boolean; details?: Fields;
} = {}) {
  const kind = orderTransition(order.state, to, order.modality);
  const reason = options.reason?.trim() || null;
  if (!kind || (kind === 'correction' && !reason)) throw new Error('Elige un estado anterior y escribe el motivo.');
  const advance = order.state === 'pendiente_anticipo' && to === 'confirmado';
  const advanceReason = options.advanceReason?.trim();
  if (advance && !options.hasAdvance && !advanceReason) throw new Error('Anota el anticipo o escribe por qué sigues sin él.');
  const at = deps.now();
  const by = deps.author;
  const patch: Fields = {
    ...options.details,
    state: to, stateHistory: JSON.stringify([...order.stateHistory, { from: order.state, to, at, by, ...(reason && { reason }) }]),
  };
  if (advance && advanceReason) {
    const previous = JSON.parse(String(order.fields.ruleOverrides ?? '[]'));
    patch.ruleOverrides = JSON.stringify([...previous, { rule: 'anticipo', reason: advanceReason, at, by }]);
  }
  if (validateRecord('order', { ...order.fields, ...patch })) throw new Error('Revisa los datos antes de guardar el cambio.');
  await deps.engine.update('order', order.id, patch, (current) => {
    if (current.fields.state !== order.state || current.fields.stateHistory !== order.fields.stateHistory
      || current.fields.ruleOverrides !== order.fields.ruleOverrides) {
      throw new Error('El pedido cambió. Revisa el último estado y vuelve a intentar.');
    }
  });
  return true;
}

export function shopTime(instant: Date): string {
  return new Intl.DateTimeFormat('es-MX', { timeZone: SHOP_TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(instant);
}

/** Resolve the shop's wall clock, rejecting normalized dates and non-existent local times. */
export function shopInstant(date: string, time: string): Date | undefined {
  return ['-06:00', '-05:00'].map((offset) => new Date(`${date}T${time}:00${offset}`))
    .find((value) => Number.isFinite(value.getTime()) && localDate(value) === date && shopTime(value) === time);
}

export async function deliverOrder(deps: CatalogDeps, order: OrderRecord, input: { date: string; time: string; name: string; relation: string }) {
  const { date, time } = input;
  const name = input.name.trim();
  const relation = input.relation.trim();
  const capturedAt = deps.now();
  const effective = shopInstant(date, time);
  if (!effective || effective.getTime() > Date.parse(capturedAt)) throw new Error('Revisa cuándo lo entregaste. Usa una fecha y hora que ya pasaron.');
  if ((order.modality === 'envio' || order.fields.pickupByOther) && !name) throw new Error('Escribe quién recibió el ramo.');
  if (order.modality === 'envio' && !relation) throw new Error('Escribe la relación de quien recibió el ramo.');
  const event: DeliveryEvent = {
    deliveredAt: effective.toISOString(), deliveryCapturedAt: capturedAt, deliveryCapturedBy: deps.author,
    receiverName: name || null, receiverRelation: order.modality === 'envio' ? relation : null,
  };
  return moveOrder(deps, order, 'entregado', {
    details: { ...event, deliveryHistory: JSON.stringify([...deliveriesOf(order.fields), event]) },
  });
}

export async function cancelOrder(deps: CatalogDeps, order: OrderRecord, outcome: CancelOutcome, note: string) {
  return moveOrder(deps, order, 'cancelado', { details: {
    cancelledAt: deps.now(), cancelOutcome: outcome, cancelNote: note.trim() || null,
  } });
}
