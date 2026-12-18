import type { AgendaItem117, OrderAction117, OrdersProps117 } from './orderTypes117';
import { readAgenda117 } from './agenda117';
import { savePayment, reversePayment } from './payments';
import { confirmPayment117, correctPaymentDate117, markPayment117, recordVoidResult117 } from './paymentReview117';
import { moveOrder, deliverOrder, cancelOrder } from './state';
import { correctionStates } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';

type Row = AgendaItem117;
type Deps = Parameters<typeof savePayment>[0];
const CHANGED = 'El pedido cambió. Vuelve a intentarlo.';

function sameIds(a: Row, b: Row): boolean {
  if (a.payments.length !== b.payments.length) return false;
  const ids = (row: Row) => row.payments.map((payment) => payment.id).sort().join('\u0000');
  return ids(a) === ids(b);
}

function sameRow(a: Row, b: Row): boolean {
  return a.order.id === b.order.id
    && a.order.quoteId === b.order.quoteId
    && a.order.state === b.order.state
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

export async function applyOrder117(props: OrdersProps117, shown: AgendaItem117, action: OrderAction117): Promise<AgendaItem117> {
  try {
    const result = await props.mutate(async (deps) => {
      const base = props.port.deps;
      if (!sameDeps(deps, base)) throw new Error(CHANGED);
      const fresh = await reload(props, shown.order.id);
      if (!sameDeps(deps, base)) throw new Error(CHANGED);
      if (fresh.blocked || shown.blocked) throw new Error('Este pedido está bloqueado.');
      if (!sameRow(shown, fresh)) throw new Error(CHANGED);
      const order = fresh.order;
      const beforeCommit = async () => {
        const current = await reload(props, order.id);
        if (!sameDeps(deps, base)) throw new Error(CHANGED);
        if (!props.current()) throw new Error(CHANGED);
        if (current.blocked || fresh.blocked || shown.blocked) throw new Error('Este pedido está bloqueado.');
        if (!sameRow(fresh, current)) throw new Error(CHANGED);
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
          await savePayment(deps, order.id, {
            amountCents: action.cents,
            method: action.method,
            effectiveDate: localDate(at),
          }, deps.newId(), BigInt(fresh.balance), beforeCommit);
          break;
        }
        case 'reverse': {
          const target = fresh.payments.find((payment) => payment.id === action.paymentId);
          if (!target) throw new Error('Elige un pago existente.');
          if (target.reverses || target.amountCents <= 0) throw new Error('Elige el pago original.');
          if (fresh.payments.some((payment) => payment.reverses === action.paymentId)) throw new Error('Ya se anuló este pago.');
          if (fresh.payments.some((payment) => payment.replaces === action.paymentId)) throw new Error('Ya se corrigió este pago.');
          await reversePayment(deps, target, beforeCommit);
          await recordVoidResult117(deps, order.id, target.id);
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
          await moveOrder(deps, order, 'en_produccion', { beforeCommit });
          break;
        case 'ready':
          await moveOrder(deps, order, 'listo', { beforeCommit });
          break;
        case 'route':
          await moveOrder(deps, order, 'en_camino', { beforeCommit });
          break;
        case 'deliver':
          if (fresh.balance > 0) throw new Error('Falta cobrar el saldo antes de entregar.');
          await deliverOrder(deps, order, {
            date: action.day,
            time: action.time,
            name: action.name,
            relation: action.relation,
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
          const allowed = correctionStates(order.state, order.modality);
          const previous = allowed[allowed.length - 1];
          if (!previous || previous === 'pendiente_anticipo') throw new Error('Este pedido no se puede corregir.');
          await moveOrder(deps, order, previous, { reason, beforeCommit });
          break;
        }
      }
      const next = await reload(props, order.id);
      if (!sameDeps(deps, base)) throw new Error(CHANGED);
      return next;
    });
    if (!result) throw new Error(CHANGED);
    return result;
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'No se pudo completar la acción.');
  }
}
