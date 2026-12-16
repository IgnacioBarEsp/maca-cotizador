// Lo que enseña Hoy (#416): atrasados, entregas del día, cuántas hay mañana y cotizaciones que esperan algo.
import { compareDelivery } from '../../../shared/src/domain/order';
import { addDays, localDate } from '../../../shared/src/domain/quote';
import { balanceDueOrders } from '../order/agenda';
import type { Payment } from '../order/payments';
import { quoteOrder, type OrderRecord } from '../order/repository';
import { displayQuoteState } from '../quote/history';
import type { QuoteRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';

const open = (order: OrderRecord) => order.state !== 'entregado' && order.state !== 'cancelado';

/** Su día ya pasó y siguen sin entregar; el más viejo, primero. */
export function overdueOrders(orders: readonly OrderRecord[], now: Date, shifts: readonly string[] = []): OrderRecord[] {
  const today = localDate(now);
  return orders.filter((order) => open(order) && order.deliveryDate < today).sort((a, b) => compareDelivery(a, b, shifts));
}

/** Entregas abiertas a `days` días de hoy, en orden de hora. */
export function deliveriesIn(orders: readonly OrderRecord[], now: Date, days: number, shifts: readonly string[] = []): OrderRecord[] {
  const date = addDays(localDate(now), days);
  return orders.filter((order) => open(order) && order.deliveryDate === date).sort((a, b) => compareDelivery(a, b, shifts));
}

/** Ya entregados que todavía deben: no salen en ninguna entrega y no se pueden olvidar (#416, paso 12). */
export function deliveredOwing(orders: readonly OrderRecord[], payments: readonly Payment[]): OrderRecord[] {
  return balanceDueOrders(orders, payments).filter(({ state }) => state === 'entregado');
}

export interface WaitingQuote { quote: QuoteRecord; accepted: boolean }

/** Primero las que ya aceptaron y faltan de apartar; después las enviadas sin respuesta, la más reciente arriba. */
export function waitingQuotes(api: Pick<SessionApi, 'quoteData' | 'orderData' | 'conflicts' | 'failed'>, now: Date): WaitingQuote[] {
  const orders = api.orderData?.orders ?? [];
  return (api.quoteData?.quotes ?? []).flatMap((quote) => {
    if (quote.status === 'aceptada') return quoteOrder(quote.id, orders, api.conflicts, api.failed)?.order ? [] : [{ quote, accepted: true }];
    return displayQuoteState(quote, now) === 'enviada' ? [{ quote, accepted: false }] : [];
  }).sort((a, b) => Number(b.accepted) - Number(a.accepted) || (b.quote.sentAt ?? '').localeCompare(a.quote.sentAt ?? ''));
}
