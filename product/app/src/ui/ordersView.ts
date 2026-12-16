// Lo que enseña Pedidos (#416, 5.1), sin React: lo que falta entregar, por día; lo entregado, por mes; quién debe, un día del
// calendario, las cotizaciones por lo que esperan y la búsqueda en todo.
import { compareDelivery } from '../../../shared/src/domain/order';
import { addDays, localDate } from '../../../shared/src/domain/quote';
import { agendaOrders, balanceDueOrders } from '../order/agenda';
import { paymentSummary, type Payment } from '../order/payments';
import { quoteOrder, type OrderRecord } from '../order/repository';
import { displayQuoteState, filterQuotes } from '../quote/history';
import type { QuoteRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { dayTitle, monthOf, monthTitle } from './system/calendar';

export type OrdersTab = 'entregar' | 'cotizaciones' | 'entregados';
/** Una vista sobre las pestañas, que se quita con «Ver todos» o con Atrás. */
export type OrdersFocus = { kind: 'dia'; date: string } | { kind: 'cobrar' };

/** `when`: si el renglón dice la hora, porque el título ya dice el día, o la fecha. */
export interface OrderSection { title: string; late?: boolean; when: 'hora' | 'dia'; orders: OrderRecord[] }

const open = (order: OrderRecord) => order.state !== 'entregado' && order.state !== 'cancelado';

/** Los atrasados primero; después, un título por día. */
export function toDeliver(orders: readonly OrderRecord[], now: Date, shifts: readonly string[]): OrderSection[] {
  const today = localDate(now);
  const names = new Map([[today, 'Hoy'], [addDays(today, 1), 'Mañana']]);
  const sorted = orders.filter(open).sort((a, b) => compareDelivery(a, b, shifts));
  const late = sorted.filter(({ deliveryDate }) => deliveryDate < today);
  const days = new Map<string, OrderRecord[]>();
  for (const order of sorted) if (order.deliveryDate >= today) days.set(order.deliveryDate, [...days.get(order.deliveryDate) ?? [], order]);
  return [
    ...(late.length ? [{ title: late.length === 1 ? '1 atrasado' : `${late.length} atrasados`, late: true, when: 'dia' as const, orders: late }] : []),
    ...[...days].map(([date, group]) => ({ title: names.get(date) ?? dayTitle(date), when: 'hora' as const, orders: group })),
  ];
}

/** Lo entregado, por mes, con lo más reciente arriba. Los cancelados van aparte. */
export function delivered(orders: readonly OrderRecord[]): { sections: OrderSection[]; cancelled: OrderRecord[] } {
  const recent = [...orders].sort((a, b) => b.deliveryDate.localeCompare(a.deliveryDate) || b.createdAt.localeCompare(a.createdAt));
  const months = new Map<string, OrderRecord[]>();
  for (const order of recent) {
    if (order.state === 'entregado') months.set(monthOf(order.deliveryDate), [...months.get(monthOf(order.deliveryDate)) ?? [], order]);
  }
  return {
    sections: [...months].map(([month, group]) => ({ title: monthTitle(month), when: 'dia', orders: group })),
    cancelled: recent.filter(({ state }) => state === 'cancelado'),
  };
}

/** Quién debe y cuánto: primero lo ya entregado, que no vuelve a salir en ninguna entrega. */
export function owing(orders: readonly OrderRecord[], payments: readonly Payment[]): { totalCents: bigint; sections: OrderSection[]; count: number } {
  const due = balanceDueOrders(orders, payments).sort((a, b) => a.deliveryDate.localeCompare(b.deliveryDate));
  const paid = new Map<string, Payment[]>();
  for (const payment of payments) paid.set(payment.orderId, [...paid.get(payment.orderId) ?? [], payment]);
  const group = (title: string, list: OrderRecord[]): OrderSection[] => (list.length ? [{ title, when: 'dia', orders: list }] : []);
  return {
    count: due.length,
    totalCents: due.reduce((sum, order) => sum + paymentSummary(order.totalCents, paid.get(order.id) ?? []).balance, 0n),
    sections: [...group('Ya entregados', due.filter(({ state }) => state === 'entregado')), ...group('Por entregar', due.filter(open))],
  };
}

/** Todo lo de un día, entregado o no. */
export function ordersOn(orders: readonly OrderRecord[], date: string, shifts: readonly string[]): OrderRecord[] {
  return orders.filter((order) => order.deliveryDate === date && order.state !== 'cancelado').sort((a, b) => compareDelivery(a, b, shifts));
}

export interface QuoteSection { title: string; quotes: QuoteRecord[] }

type QuoteSource = Pick<SessionApi, 'quoteData' | 'orderData' | 'conflicts' | 'failed'>;

const newest = (quotes: QuoteRecord[]) => quotes.sort((a, b) => (b.sentAt ?? b.createdAt).localeCompare(a.sentAt ?? a.createdAt) || a.id.localeCompare(b.id));
const hasOrder = (api: QuoteSource, quote: QuoteRecord) => Boolean(quoteOrder(quote.id, api.orderData?.orders ?? [], api.conflicts, api.failed)?.order);

/** Las cotizaciones por lo que esperan; `past` son las que ya no esperan nada. */
export function quoteSections(api: QuoteSource, now: Date): { sections: QuoteSection[]; past: QuoteRecord[] } {
  const groups = { aceptada: [] as QuoteRecord[], enviada: [] as QuoteRecord[], vencida: [] as QuoteRecord[], borrador: [] as QuoteRecord[], past: [] as QuoteRecord[] };
  for (const quote of api.quoteData?.quotes ?? []) {
    const state = displayQuoteState(quote, now);
    if (state === 'rechazada' || state === 'cancelada' || (state === 'aceptada' && hasOrder(api, quote))) groups.past.push(quote);
    else groups[state].push(quote);
  }
  return {
    sections: ([['Falta apartar', groups.aceptada], ['Sin respuesta', groups.enviada], ['Vencidas', groups.vencida], ['Borradores', groups.borrador]] as const)
      .filter(([, quotes]) => quotes.length > 0).map(([title, quotes]) => ({ title, quotes: newest(quotes) })),
    past: newest(groups.past),
  };
}

/** En qué quedó, en una palabra, para donde el título no lo dice. */
export function quoteWord(api: QuoteSource, quote: QuoteRecord, now: Date): string {
  const state = displayQuoteState(quote, now);
  if (state === 'aceptada') return hasOrder(api, quote) ? 'Con pedido' : 'Falta apartar';
  return { enviada: 'Sin respuesta', vencida: 'Vencida', borrador: 'Borrador', rechazada: 'Rechazada', cancelada: 'Cancelada' }[state];
}

/** Busca en todos los pedidos y las cotizaciones, sin importar la pestaña: por clienta, ramo o folio. Lo abierto, primero. */
export function searchAll(api: SessionApi, query: string, now: Date): { orders: OrderRecord[]; quotes: QuoteRecord[] } {
  const clients = new Map(api.quoteData?.clients.map(({ id, name }) => [id, name]));
  const bouquets = new Map(api.catalog?.models.map(({ id, name }) => [id, name]));
  const shifts = (api.orderData?.shifts ?? []).map(({ id }) => id);
  const found = agendaOrders(api.orderData?.orders ?? [], 'hoy', now, query, clients, shifts).orders;
  return {
    orders: [...found.filter(open), ...found.filter((order) => !open(order)).reverse()],
    quotes: newest(filterQuotes(api.quoteData?.quotes ?? [], query, 'todas', now, clients, bouquets).filter((quote) => !hasOrder(api, quote))),
  };
}
