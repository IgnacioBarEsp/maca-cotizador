import { SHORT_TEXT_MAX, validateRecord } from '../../../shared/src/domain/dictionary';
import { deliveriesOf, orderTransition, type CancelOutcome, type DeliveryEvent, type OrderState } from '../../../shared/src/domain/order';
import { localDate, SHOP_TIME_ZONE } from '../../../shared/src/domain/quote';
import type { Fields } from '../../../shared/src/protocol/types';
import type { CatalogDeps } from '../catalog/repository';
import type { OrderRecord } from './repository';
import { ADVANCE_CHANGED_118, coincideReciboAvanceRegistro118, type AdvanceUndoReceipt118 } from './advanceReceipt118';

export const NEXT_ACTION: Partial<Record<OrderState, string>> = {
  pendiente_anticipo: 'Confirmar pedido',
  confirmado: 'Empezar a armar',
  en_produccion: 'Marcar listo para recoger',
  listo: 'Salió a envío',
  en_camino: 'Marcar entregado',
};

type MoveOptions = {
  reason?: string; advanceReason?: string; hasAdvance?: boolean; details?: Fields;
  beforeCommit?: () => Promise<void>;
  /** #657 Major 1: deshacer un avance confirmado exige el recibo exacto también en el CAS. */
  undoReceipt?: AdvanceUndoReceipt118;
  onOpId?: (opId: string) => void;
};

function prepareMove(deps: CatalogDeps, order: OrderRecord, to: OrderState, options: MoveOptions = {}) {
  const kind = orderTransition(order.state, to, order.modality);
  const reason = options.reason?.trim() || null;
  if (!kind || (kind === 'correction' && !reason)) {
    throw new Error(to === 'entregado' ? 'El pedido no está listo para entregar.' : 'Elige un estado anterior y escribe el motivo.');
  }
  const advance = order.state === 'pendiente_anticipo' && to === 'confirmado';
  const advanceReason = options.advanceReason?.trim();
  if (advance && !options.hasAdvance && !advanceReason) throw new Error('Anota el anticipo o escribe por qué sigues sin él.');
  const at = deps.now();
  const by = deps.author;
  const history = [...order.stateHistory, { from: order.state, to, at, by, ...(reason && { reason }) }];
  const patch: Fields = {
    ...options.details, state: to, stateHistory: JSON.stringify(history),
  };
  if (advance && advanceReason) {
    const previous = JSON.parse(String(order.fields.ruleOverrides ?? '[]'));
    patch.ruleOverrides = JSON.stringify([...previous, { rule: 'anticipo', reason: advanceReason, at, by }]);
  }
  if (validateRecord('order', { ...order.fields, ...patch })) throw new Error('Revisa los datos antes de guardar el cambio.');
  return { patch, history };
}

async function writeMove(deps: CatalogDeps, order: OrderRecord, patch: Fields, beforeCommit?: () => Promise<void>, undoReceipt?: AdvanceUndoReceipt118) {
  return deps.engine.update('order', order.id, patch, (current, pending) => {
    if (current.fields.state !== order.state || current.fields.stateHistory !== order.fields.stateHistory
      || current.fields.ruleOverrides !== order.fields.ruleOverrides) {
      throw new Error('El pedido cambió. Revisa el último estado y vuelve a intentar.');
    }
    if (undoReceipt && !coincideReciboAvanceRegistro118(current, undoReceipt, {
      pendingOpIds: typeof pending === 'string' && pending.length > 0 ? [pending] : [],
    })) {
      throw new Error(ADVANCE_CHANGED_118);
    }
  }, undefined, beforeCommit);
}

export async function moveOrder(deps: CatalogDeps, order: OrderRecord, to: OrderState, options?: MoveOptions): Promise<true> {
  const receipt = options?.undoReceipt;
  if (receipt) {
    if (order.id !== receipt.orderId || order.state !== receipt.to || to !== receipt.from) {
      throw new Error(ADVANCE_CHANGED_118);
    }
    const pending = typeof deps.store.listPending === 'function' ? await deps.store.listPending() : [];
    const pendingOpIds = pending
      .filter(({ op }) => op.entity === 'order' && op.entityId === order.id)
      .map(({ op }) => op.opId);
    const localMatches = coincideReciboAvanceRegistro118(
      { fields: order.fields, revision: order.revision, lastOpId: order.lastOpId },
      receipt,
      { pendingOpIds },
    );
    let currentMatches = false;
    if (!localMatches && typeof deps.store.getRecord === 'function') {
      const current = await deps.store.getRecord('order', order.id);
      if (current && !current.deleted) {
        currentMatches = coincideReciboAvanceRegistro118(current, receipt, { pendingOpIds });
      }
    }
    if (!localMatches && !currentMatches) throw new Error(ADVANCE_CHANGED_118);
  }
  const { patch } = prepareMove(deps, order, to, options);
  const op = await writeMove(deps, order, patch, options?.beforeCommit, receipt);
  options?.onOpId?.(op.opId);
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

type DeliveryCapture = { date: string; time: string; name: string; relation: string; pickupByOther?: boolean };

function prepareDelivery(deps: CatalogDeps, order: OrderRecord, input: DeliveryCapture) {
  const { date, time } = input;
  const name = input.name.trim();
  const relation = input.relation.trim();
  const capturedAt = deps.now();
  const effective = shopInstant(date, time);
  if (!effective || effective.getTime() > Date.parse(capturedAt)) throw new Error('Revisa cuándo lo entregaste. Usa una fecha y hora que ya pasaron.');
  const pickupByOther = order.fields.pickupByOther === true || input.pickupByOther === true;
  if ((order.modality === 'envio' || pickupByOther) && !name) throw new Error('Escribe quién recibió el ramo.');
  if (order.modality === 'envio' && !relation) throw new Error('Escribe la relación de quien recibió el ramo.');
  if (name.length > SHORT_TEXT_MAX) throw new Error('Escribe un nombre más corto para quien recibió el ramo.');
  if (order.modality === 'envio' && relation.length > SHORT_TEXT_MAX) throw new Error('Escribe una relación más corta para quien recibió el ramo.');
  const event: DeliveryEvent = {
    deliveredAt: effective.toISOString(), deliveryCapturedAt: capturedAt, deliveryCapturedBy: deps.author,
    receiverName: name || null, receiverRelation: order.modality === 'envio' ? relation : null,
  };
  return prepareMove(deps, order, 'entregado', {
    details: {
      ...event,
      ...(input.pickupByOther === true ? { pickupByOther: true } : {}),
      deliveryHistory: JSON.stringify([...deliveriesOf(order.fields), event]),
    },
  }).patch;
}

export async function deliverOrder(deps: CatalogDeps, order: OrderRecord, input: DeliveryCapture, beforeCommit?: () => Promise<void>): Promise<true> {
  await writeMove(deps, order, prepareDelivery(deps, order, input), beforeCommit);
  return true;
}

/** Validate the exact departure and delivery patches before handover records a payment. */
export function prepareHandover(deps: CatalogDeps, order: OrderRecord, input: DeliveryCapture): () => Promise<true> {
  const departure = order.modality === 'envio' && order.state === 'listo' ? prepareMove(deps, order, 'en_camino') : null;
  const onRoad: OrderRecord = departure ? { ...order, state: 'en_camino', stateHistory: departure.history,
    fields: { ...order.fields, ...departure.patch } } : order;
  const delivery = prepareDelivery(deps, onRoad, input);
  return async () => {
    if (departure) await writeMove(deps, order, departure.patch);
    await writeMove(deps, onRoad, delivery);
    return true;
  };
}

export async function cancelOrder(deps: CatalogDeps, order: OrderRecord, outcome: CancelOutcome, note: string, beforeCommit?: () => Promise<void>) {
  const cancelledAt = deps.now();
  const { patch } = prepareMove(deps, order, 'cancelado', { details: {
    cancelledAt, cancelOutcome: outcome, cancelNote: note.trim() || null,
  } });
  // #648: la cancelación y su marca lateral viajan en UNA operación y un solo lote local/Worker. No hay una segunda
  // escritura que pueda quedar a medias y mandar un cancelado nuevo a la Papelera antigua. Los cancelados v1.17 sin
  // marca siguen legibles y recuperables por compatibilidad.
  await deps.engine.cancelOrderWithMark118(order.id, patch, {
    createdBy: deps.author, createdAt: cancelledAt,
  }, (current) => {
    if (current.fields.state !== order.state || current.fields.stateHistory !== order.fields.stateHistory
      || current.fields.ruleOverrides !== order.fields.ruleOverrides) {
      throw new Error('El pedido cambió. Revisa el último estado y vuelve a intentar.');
    }
  }, beforeCommit);
  return true;
}
