import type { AgendaItem117, EditDeliveryAction117, OrderAction117, OrdersProps117 } from './orderTypes117';
import type { DeliveryEditInput117 } from '../../../shared/src/domain/delivery-edit117';
import { readAgenda117 } from './agenda117';
import { paymentSummary, savePayment, type Payment } from './payments';
import { confirmPayment117, correctPaymentDate117, markPayment117, voidPayment117 } from './paymentReview117';
import { moveOrder, deliverOrder, cancelOrder } from './state';
import { editDeliveryOrder117 } from './repository';
import { NO_PEDIDOS_PERMISSION117 } from '../shell/writeLive117';
import { correctionStates, type OrderState } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import { reactivateOrder555, readOrderReactivationEntry555, ReactivationChanged555, REACTIVATION_CHANGED_555 } from '../catalog/bin555';
import { ADVANCE_CHANGED_118, coincideReciboAvance118, coincideReciboAvanceContenido118, coincideReciboAvanceRegistro118, type AdvanceUndoReceipt118 } from './advanceReceipt118';

type Row = AgendaItem117;
type Deps = Parameters<typeof savePayment>[0];
const CHANGED = 'El pedido cambió. Vuelve a intentarlo.';
export const KEPT_REDEMPTION_NOTICE117 = 'El canje se conserva porque ya hay una tarjeta nueva.';

/** m-a: cancelling the gift of an earlier card keeps its redemption when a later card is active. */
export function preservedRedemptionNotice(
  records: readonly { entity: string; id: string; deleted: boolean; fields: Record<string, unknown> }[],
  giftOrderId: string,
): string | null {
  const redemptions = records.filter((record) => record.entity === 'redemption' && !record.deleted);
  const linked = redemptions.find((record) => record.fields.giftOrderId === giftOrderId);
  if (!linked || linked.fields.undoneAt != null) return null;
  const card = Number(linked.fields.cardNumber);
  const active = redemptions.filter((record) => record.id !== linked.id && record.fields.undoneAt == null
    && record.fields.clientId === linked.fields.clientId);
  return active.some((record) => Number(record.fields.cardNumber) > card) ? KEPT_REDEMPTION_NOTICE117 : null;
}

const DELIVERY_CHANGED = 'El pedido cambió. Revisa la entrega vigente y vuelve a intentar.';

function editDeliveryInput(action: EditDeliveryAction117): DeliveryEditInput117 {
  return action.delivery ?? action.payload ?? action.fields ?? action.edit ?? action.deliveryEdit ?? action;
}

function editDeliveryRevision(action: EditDeliveryAction117): number | undefined {
  const nested = (action.delivery ?? action.payload ?? action.fields ?? action.edit ?? action.deliveryEdit) as
    | (DeliveryEditInput117 & { revision?: number; baseRevision?: number; expectedRevision?: number; orderRevision?: number })
    | undefined;
  return action.baseRevision ?? action.revision ?? action.expectedRevision ?? action.orderRevision
    ?? nested?.baseRevision ?? nested?.revision ?? nested?.expectedRevision ?? nested?.orderRevision;
}

function sameIds(a: Row, b: Row): boolean {
  if (a.payments.length !== b.payments.length) return false;
  const ids = (row: Row) => row.payments.map((payment) => payment.id).sort().join('\u0000');
  return ids(a) === ids(b);
}

function sameRow(a: Row, b: Row): boolean {
  return a.order.id === b.order.id
    && a.order.quoteId === b.order.quoteId
    && a.order.state === b.order.state
    && (a.order.revision === undefined || b.order.revision === undefined || a.order.revision === b.order.revision)
    && JSON.stringify(a.order.stateHistory) === JSON.stringify(b.order.stateHistory)
    && JSON.stringify(a.order.fields) === JSON.stringify(b.order.fields)
    && a.order.totalCents === b.order.totalCents
    && a.paid === b.paid
    && a.balance === b.balance
    && sameIds(a, b)
    && JSON.stringify(a.payments) === JSON.stringify(b.payments);
}

function sameDeps(deps: Deps, base: Deps): boolean {
  return deps.store === base.store && deps.engine === base.engine && deps.author === base.author;
}

async function reload(props: OrdersProps117, id: string): Promise<Row> {
  if (!props.current()) throw new Error(CHANGED);
  const rows = await readAgenda117(props);
  if (!props.current()) throw new Error(CHANGED);
  const row = rows.find((item) => item.order.id === id);
  if (!row) throw new Error('Este pedido ya no está disponible.');
  return row;
}

async function reloadCommitted(props: OrdersProps117, id: string): Promise<Row> {
  // The write is already queued: read the committed store even if the live view changed meanwhile.
  const rows = await readAgenda117({ ...props, current: () => true });
  const row = rows.find((item) => item.order.id === id);
  if (!row) throw new Error('Este pedido ya no está disponible.');
  return row;
}

async function pendingOrderOpIds(deps: Deps, orderId: string): Promise<string[]> {
  if (typeof deps.store.listPending !== 'function') return [];
  const pending = await deps.store.listPending();
  return pending.filter(({ op }) => op.entity === 'order' && op.entityId === orderId).map(({ op }) => op.opId);
}

/** The exact advance op: pending in this device before ACK, or the canonical lastOpId after ACK. */
async function reciboCoincideConFila(deps: Deps, row: Row, receipt: AdvanceUndoReceipt118): Promise<boolean> {
  const pendingOpIds = await pendingOrderOpIds(deps, row.order.id);
  if (coincideReciboAvance118(row, receipt, { pendingOpIds })) return true;
  if (!coincideReciboAvanceContenido118(row, receipt) || typeof deps.store.getRecord !== 'function') return false;
  const current = await deps.store.getRecord('order', row.order.id);
  return current !== null && !current.deleted
    && coincideReciboAvanceRegistro118(current, receipt, { pendingOpIds });
}

export type EditDeliveryQueued117 = {
  status: 'pending';
  opId: string;
  orderId: string;
};

export type OrderApplyResult117 = AgendaItem117 | EditDeliveryQueued117;

export function isEditDeliveryQueued117(result: OrderApplyResult117): result is EditDeliveryQueued117 {
  return typeof result === 'object' && result !== null
    && (result as { status?: unknown }).status === 'pending'
    && typeof (result as { opId?: unknown }).opId === 'string'
    && (result as { opId: string }).opId.length > 0;
}

function optimisticRow(
  shown: Row,
  action: OrderAction117,
  deps: Deps,
  ids: { paymentId?: string; reversalId?: string },
): Row {
  const now = deps.now();
  const order = shown.order;
  const withPayments = (payments: Payment[]): Row => {
    const summary = paymentSummary(order.totalCents, payments);
    return { ...shown, payments, paid: Number(summary.paid), balance: Number(summary.balance), reloading: true };
  };
  const withState = (state: Row['order']['state'], stage: string, fields: Row['order']['fields'] = order.fields): Row => ({
    ...shown,
    order: { ...order, state, fields },
    stage,
    reloading: true,
  });
  switch (action.kind) {
    case 'pay': {
      const payment: Payment = {
        id: ids.paymentId ?? deps.newId(), orderId: order.id, amountCents: action.cents, method: action.method,
        effectiveDate: localDate(new Date(action.at)), createdAt: now, createdBy: deps.author, note: null, reverses: null,
      };
      return withPayments([payment, ...shown.payments]);
    }
    case 'reverse': {
      const target = shown.payments.find((payment) => payment.id === action.paymentId);
      if (!target) return { ...shown, reloading: true };
      const reversal: Payment = {
        id: ids.reversalId ?? deps.newId(), orderId: order.id, amountCents: -target.amountCents, method: target.method,
        effectiveDate: localDate(new Date(now)), createdAt: now, createdBy: deps.author, note: null, reverses: target.id,
      };
      return withPayments([reversal, ...shown.payments]);
    }
    case 'flag':
    case 'confirm':
    case 'correctDate':
      // Only the review trace or a replacement changes: the row waits for the fresh read before offering anything.
      return { ...shown, reloading: true };
    case 'prepare':
      return withState('en_produccion', 'En producción');
    case 'ready':
      return withState('listo', 'Listo');
    case 'route':
      return withState('en_camino', 'En camino');
    case 'deliver':
      return withState('entregado', 'Entregado');
    case 'cancel':
      return withState('cancelado', 'Cancelado', { ...order.fields, cancelOutcome: action.outcome, cancelNote: action.note.trim() });
    case 'correct': {
      const allowed = correctionStates(order.state, order.modality);
      const previous = allowed[allowed.length - 1];
      return previous ? withState(previous, shown.stage) : { ...shown, reloading: true };
    }
    case 'editDelivery':
      // Delivery edits are never projected as saved: the queued op waits for its real ACK by opId.
      return { ...shown, reloading: true };
  }
}

export type ReopenOrderQueued117 = {
  status: 'pending';
  opId: string;
  orderId: string;
  returnsTo: OrderState;
};

/**
 * Reabre un pedido cancelado con las guardas de #555: solo administración, conserva pagos con crédito y reutiliza la
 * reversa atómica con reembolso. La escritura queda pendiente de su ACK canónico; nunca se proyecta como guardada.
 */
export async function reopenOrder117(props: OrdersProps117, shown: AgendaItem117): Promise<ReopenOrderQueued117> {
  if (props.canWrite && !props.canWrite('pedidos')) throw new Error(NO_PEDIDOS_PERMISSION117);
  if (!props.mutate) throw new Error('No se pudo reabrir el pedido.');
  let out: ReopenOrderQueued117 | null;
  try {
    out = await props.mutate(async (deps, live): Promise<ReopenOrderQueued117> => {
      const base = props.port.deps;
      if (deps.store !== base.store || deps.engine !== base.engine || deps.author !== base.author) throw new Error(CHANGED);
      if (!props.current() || (props.port.current && !props.port.current(props.ctx))) throw new Error(CHANGED);
      const records = await deps.store.listRecords();
      const entry = readOrderReactivationEntry555(records, shown.order.id);
      if (!entry) throw new Error('Este pedido ya no está disponible.');
      if (entry.retired) throw new Error('Se retiraron los datos de entrega por privacidad.');
      const result = await reactivateOrder555(deps, () => (!live || live()) && props.current(), entry);
      if (result.status === 'pending') {
        return { status: 'pending', opId: result.opId, orderId: shown.order.id, returnsTo: result.returnsTo };
      }
      if (result.status === 'changed') throw new Error(REACTIVATION_CHANGED_555);
      throw new Error('Este pedido ya no se puede reactivar.');
    });
  } catch (error) {
    if (error instanceof ReactivationChanged555) throw new Error(REACTIVATION_CHANGED_555);
    throw new Error(error instanceof Error ? error.message : 'No se pudo reabrir el pedido.');
  }
  if (out === null) {
    if (props.canWrite && !props.canWrite('pedidos')) throw new Error(NO_PEDIDOS_PERMISSION117);
    throw new Error(CHANGED);
  }
  return out;
}

export function applyOrder117(props: OrdersProps117, shown: AgendaItem117, action: Exclude<OrderAction117, EditDeliveryAction117>): Promise<AgendaItem117>;
export function applyOrder117(props: OrdersProps117, shown: AgendaItem117, action: EditDeliveryAction117): Promise<OrderApplyResult117>;
export function applyOrder117(props: OrdersProps117, shown: AgendaItem117, action: OrderAction117): Promise<OrderApplyResult117>;
export async function applyOrder117(props: OrdersProps117, shown: AgendaItem117, action: OrderAction117): Promise<OrderApplyResult117> {
  try {
    if (action.kind === 'editDelivery' && props.canWrite && !props.canWrite('pedidos')) {
      throw new Error(NO_PEDIDOS_PERMISSION117);
    }
    const result = await props.mutate(async (deps, live): Promise<OrderApplyResult117> => {
      const base = props.port.deps;
      let paymentId: string | undefined;
      let reversalId: string | undefined;
      let advanceOpId: string | undefined;
      if (!sameDeps(deps, base)) throw new Error(CHANGED);
      if (!props.current() || (props.port.current && !props.port.current(props.ctx))) throw new Error(CHANGED);
      const fresh = await reload(props, shown.order.id);
      if (!sameDeps(deps, base)) throw new Error(CHANGED);
      if (fresh.blocked || shown.blocked) throw new Error('Este pedido está bloqueado.');
      const receipt = action.kind === 'correct' ? action.receipt : undefined;
      const freshReceiptOk = receipt ? await reciboCoincideConFila(deps, fresh, receipt) : false;
      // Con recibo explícito, la identidad exacta de la operación confirmada contra fresh es el origen; no se compara
      // la revisión vieja de la fila de UI. Las acciones ordinarias conservan sameRow.
      if (!receipt && !sameRow(shown, fresh)) throw new Error(CHANGED);
      const order = fresh.order;
      const beforeCommit = async () => {
        if (live && !live()) throw new Error(CHANGED);
        if (!props.current() || (props.port.current && !props.port.current(props.ctx))) throw new Error(CHANGED);
        const current = await reload(props, order.id);
        if (!sameDeps(deps, base)) throw new Error(CHANGED);
        if (!props.current()) throw new Error(CHANGED);
        if (current.blocked || fresh.blocked || shown.blocked) throw new Error('Este pedido está bloqueado.');
        if (!sameRow(fresh, current)) {
          const sameOwnAck = receipt !== undefined && freshReceiptOk
            && coincideReciboAvanceContenido118(fresh, receipt)
            && coincideReciboAvanceContenido118(current, receipt)
            && await reciboCoincideConFila(deps, current, receipt);
          if (!sameOwnAck) throw new Error(CHANGED);
        }
      };
      switch (action.kind) {
        case 'pay': {
          if (order.state === 'cancelado') throw new Error('Este pedido ya está cerrado.');
          if (!props.recorder || action.receiver !== props.recorder) throw new Error('El receptor no está autorizado.');
          if (props.receivers && !props.receivers.includes(action.receiver)) throw new Error('El receptor no está autorizado.');
          if (!Number.isSafeInteger(action.cents) || action.cents <= 0) throw new Error('Escribe un importe válido.');
          if (!Number.isSafeInteger(fresh.balance) || action.cents > fresh.balance) throw new Error('El importe supera el saldo pendiente.');
          const atMs = Date.parse(action.at);
          const nowMs = Date.parse(deps.now());
          if (!Number.isFinite(atMs) || !Number.isFinite(nowMs) || atMs > nowMs) throw new Error('Revisa la fecha del pago.');
          const at = new Date(action.at);
          paymentId = deps.newId();
          await savePayment(deps, order.id, {
            amountCents: action.cents,
            method: action.method,
            effectiveDate: localDate(at),
          }, paymentId, BigInt(fresh.balance), beforeCommit);
          break;
        }
        case 'reverse': {
          const target = fresh.payments.find((payment) => payment.id === action.paymentId);
          if (!target) throw new Error('Elige un pago existente.');
          if (target.reverses || target.amountCents <= 0) throw new Error('Elige el pago original.');
          if (fresh.payments.some((payment) => payment.reverses === action.paymentId)) throw new Error('Ya se anuló este pago.');
          if (fresh.payments.some((payment) => payment.replaces === action.paymentId)) throw new Error('Ya se corrigió este pago.');
          reversalId = deps.newId();
          await voidPayment117(deps, order, target, action.reason, beforeCommit, reversalId);
          break;
        }
        case 'flag': {
          const target = fresh.payments.find((payment) => payment.id === action.paymentId);
          if (!target) throw new Error('Elige un pago existente.');
          await markPayment117(deps, order, target, action.reason, beforeCommit);
          break;
        }
        case 'confirm': {
          const target = fresh.payments.find((payment) => payment.id === action.paymentId);
          if (!target) throw new Error('Elige un pago existente.');
          await confirmPayment117(deps, order, target, beforeCommit);
          break;
        }
        case 'correctDate': {
          const target = fresh.payments.find((payment) => payment.id === action.paymentId);
          if (!target) throw new Error('Elige un pago existente.');
          await correctPaymentDate117(deps, order, target, action.date, beforeCommit);
          break;
        }
        case 'prepare':
          await moveOrder(deps, order, 'en_produccion', { beforeCommit, onOpId: (opId) => { advanceOpId = opId; } });
          break;
        case 'ready':
          await moveOrder(deps, order, 'listo', { beforeCommit, onOpId: (opId) => { advanceOpId = opId; } });
          break;
        case 'route':
          await moveOrder(deps, order, 'en_camino', { beforeCommit, onOpId: (opId) => { advanceOpId = opId; } });
          break;
        case 'deliver':
          if (fresh.balance > 0) throw new Error('Falta cobrar el saldo antes de entregar.');
          await deliverOrder(deps, order, {
            date: action.day,
            time: action.time,
            name: action.name,
            relation: action.relation,
            ...(action.pickupByOther === true ? { pickupByOther: true } : {}),
          }, beforeCommit);
          break;
        case 'cancel': {
          const note = action.note.trim();
          if (!note) throw new Error('Escribe una nota de cancelación.');
          if (fresh.paid > 0 ? action.outcome === 'ninguno' : action.outcome !== 'ninguno') {
            throw new Error('Elige el resultado correcto de la cancelación.');
          }
          await cancelOrder(deps, order, action.outcome, note, beforeCommit);
          break;
        }
        case 'correct': {
          const reason = action.reason.trim();
          if (!reason) throw new Error('Escribe el motivo de la corrección.');
          const receiptUndo = action.receipt;
          if (receiptUndo) {
            if (order.id !== receiptUndo.orderId || !(await reciboCoincideConFila(deps, fresh, receiptUndo)) || order.state !== receiptUndo.to) {
              throw new Error(ADVANCE_CHANGED_118);
            }
          }
          const allowed = correctionStates(order.state, order.modality);
          const previous = allowed[allowed.length - 1];
          if (!previous || previous === 'pendiente_anticipo') throw new Error('Este pedido no se puede corregir.');
          if (receiptUndo && previous !== receiptUndo.from) throw new Error(ADVANCE_CHANGED_118);
          await moveOrder(deps, order, previous, { reason, beforeCommit, ...(receiptUndo ? { undoReceipt: receiptUndo } : {}) });
          break;
        }
        case 'editDelivery': {
          const input = editDeliveryInput(action);
          const requestedRevision = editDeliveryRevision(action);
          const expectedRevision = requestedRevision ?? fresh.order.revision;
          if (requestedRevision !== undefined && shown.order.revision !== undefined && requestedRevision !== shown.order.revision) {
            throw new Error(DELIVERY_CHANGED);
          }
          if (expectedRevision !== undefined && fresh.order.revision !== undefined && expectedRevision !== fresh.order.revision) {
            throw new Error(DELIVERY_CHANGED);
          }
          const plan = await editDeliveryOrder117(deps, order, input, {
            expectedRevision,
            beforeCommit,
          });
          if (typeof plan.opId !== 'string' || plan.opId.length === 0) {
            throw new Error('No se pudo guardar la entrega. Inténtalo de nuevo.');
          }
          // The op is durable in the outbox; its canonical result comes only from the server ACK by opId.
          return { status: 'pending', opId: plan.opId, orderId: order.id };
        }
      }
      // The write is already queued: if the fresh read fails, return the optimistic row marked as reloading so the
      // screen can never offer the same action again with the previous balance or state.
      try {
        const committed = await reloadCommitted(props, order.id);
        return advanceOpId ? { ...committed, advanceOpId } : committed;
      } catch {
        const optimistic = optimisticRow(shown, action, deps, { paymentId, reversalId });
        return advanceOpId ? { ...optimistic, advanceOpId } : optimistic;
      }
    });
    if (!result) throw new Error(CHANGED);
    return result;
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'No se pudo completar la acción.');
  }
}
