import type { OrderState } from './order';
import { localDate, type QuoteStatus } from './quote';

export type Season =
  | { kind: 'san-valentin' }
  | { kind: 'dia-de-las-madres' }
  | { kind: 'otra'; start: string; end: string };

export interface SeasonOrder {
  /** Fecha local de entrega (YYYY-MM-DD). */
  deliveryDate: string;
  state: OrderState;
  totalCents: number;
  practice?: boolean;
}

export interface SeasonQuote {
  status: QuoteStatus;
  sentAt?: string | null;
}

const ORDER_GROUP = {
  pendiente_anticipo: 'porApartar',
  confirmado: 'apartados',
  en_produccion: 'enPreparacion',
  listo: 'enPreparacion',
  en_camino: 'enPreparacion',
  entregado: 'entregados',
  cancelado: 'cancelados',
} as const satisfies Record<OrderState, string>;

export type SeasonOrderGroup = (typeof ORDER_GROUP)[OrderState];
type OrderGroup = SeasonOrderGroup;

/** El grupo de florista de un estado (P-27 C2): la pantalla lista los pedidos de una fila con el mismo reparto. */
export function seasonOrderGroup(state: OrderState): SeasonOrderGroup {
  return ORDER_GROUP[state];
}

export interface SeasonReport {
  start: string;
  end: string;
  soldCents: bigint;
  soldOrders: number;
  toReserveCents: bigint;
  ordersByState: Record<OrderGroup, number>;
  quotes: { sent: number; accepted: number; acceptancePercent: number | null };
}

/**
 * Fixed seasons use the year of their last start: on 10 January San Valentín and Día de las Madres are last year's.
 * «Otra» comes as written; a range written backwards is read in order, so it never hides every order.
 */
export function seasonDates(season: Season, today: Date): Pick<SeasonReport, 'start' | 'end'> {
  if (season.kind === 'otra') {
    return season.start <= season.end ? { start: season.start, end: season.end } : { start: season.end, end: season.start };
  }
  const now = localDate(today);
  const year = Number(now.slice(0, 4));
  const [from, to] = season.kind === 'san-valentin' ? ['02-01', '02-16'] : ['05-01', '05-10'];
  const startYear = now >= `${year}-${from}` ? year : year - 1;
  return { start: `${startYear}-${from}`, end: `${startYear}-${to}` };
}

/**
 * P-27 C2. Los pedidos cuentan por entrega y por su estado actual. Anular un pago
 * cambia el saldo; el pedido sigue en el mismo grupo hasta que cambie de estado.
 * Las cotizaciones carecen de fecha de entrega propia: la conversión se mide
 * sobre las enviadas en el mismo rango local, aunque hayan respondido después.
 */
export function readSeasonReport(
  orders: readonly SeasonOrder[],
  quotes: readonly SeasonQuote[],
  season: Season,
  today: Date,
): SeasonReport {
  const { start, end } = seasonDates(season, today);
  const inSeason = (date: string) => date >= start && date <= end;
  const ordersByState: SeasonReport['ordersByState'] = {
    porApartar: 0, apartados: 0, enPreparacion: 0, entregados: 0, cancelados: 0,
  };
  let soldCents = 0n;
  let soldOrders = 0;
  let toReserveCents = 0n;
  for (const order of orders) {
    if (order.practice || !inSeason(order.deliveryDate)) continue;
    const group = ORDER_GROUP[order.state];
    ordersByState[group] += 1;
    if (group === 'cancelados') continue;
    if (group === 'porApartar') {
      toReserveCents += BigInt(order.totalCents);
    } else {
      soldCents += BigInt(order.totalCents);
      soldOrders += 1;
    }
  }

  let sent = 0;
  let accepted = 0;
  for (const quote of quotes) {
    if (!quote.sentAt || quote.status === 'borrador') continue;
    const sentAt = new Date(quote.sentAt);
    if (!Number.isFinite(sentAt.getTime()) || !inSeason(localDate(sentAt))) continue;
    sent += 1;
    if (quote.status === 'aceptada') accepted += 1;
  }

  return {
    start, end, soldCents, soldOrders, toReserveCents, ordersByState,
    quotes: { sent, accepted, acceptancePercent: sent >= 10 ? Math.round(accepted * 100 / sent) : null },
  };
}
