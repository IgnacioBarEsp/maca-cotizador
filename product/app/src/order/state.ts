import { validateRecord } from '../../../shared/src/domain/dictionary';
import { orderTransition, type OrderState } from '../../../shared/src/domain/order';
import type { Fields } from '../../../shared/src/protocol/types';
import type { CatalogDeps } from '../catalog/repository';
import type { OrderRecord } from './repository';

export const NEXT_ACTION: Partial<Record<OrderState, string>> = {
  pendiente_anticipo: 'Confirmar con anticipo',
  confirmado: 'Pasar a producción',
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
