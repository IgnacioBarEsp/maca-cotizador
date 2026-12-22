// v1.18 client directory/profile helpers shared by the web screens and their tests.
import { orderBalance } from '../../../shared/src/domain/order';
import { localDate, SHOP_TIME_ZONE } from '../../../shared/src/domain/quote';
import { formatMoney } from '../catalog/format';
import type { Payment } from '../order/payments';
import type { OrderRecord } from '../order/repository';
import { channels117 } from '../quote/clientTypes117';
import type { ClientRecord, QuoteRecord } from '../quote/repository';

export type ClientOrderState = { word: string; token: string; late: boolean; live: boolean };

export const clientToday = (now: Date = new Date()): string => localDate(now);

export function channelLabel(channel: ClientRecord['channel'] | string): string {
  return channels117[channel as keyof typeof channels117] ?? channel;
}

export function shortName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? '';
}

export function clientInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  const first = Array.from(parts[0] ?? '')[0] ?? '';
  const last = parts.length > 1 ? Array.from(parts[parts.length - 1] ?? '')[0] ?? '' : '';
  return (first + last).toUpperCase();
}

export function sortClientsByName(rows: readonly ClientRecord[]): ClientRecord[] {
  return [...rows].sort((left, right) => left.name.localeCompare(right.name, 'es', { sensitivity: 'base' }) || left.id.localeCompare(right.id));
}

export function sortClientsByDelivery(
  rows: readonly ClientRecord[],
  orders: readonly OrderRecord[],
  today: string,
  idsFor?: (clientId: string) => readonly string[],
): ClientRecord[] {
  const byClient = new Map<string, OrderRecord[]>();
  for (const order of orders) {
    if (order.practice || order.clientId === null) continue;
    const list = byClient.get(order.clientId);
    if (list) list.push(order);
    else byClient.set(order.clientId, [order]);
  }
  const next = new Map<string, OrderRecord | null>();
  for (const row of rows) {
    const ids = idsFor ? [...new Set([row.id, ...idsFor(row.id)])] : [row.id];
    if (ids.length === 1) {
      next.set(row.id, nextLiveOrder(byClient.get(row.id) ?? [], today));
      continue;
    }
    const groupOrders: OrderRecord[] = [];
    for (const id of ids) {
      const list = byClient.get(id);
      if (list) groupOrders.push(...list);
    }
    next.set(row.id, nextLiveOrder(groupOrders, today));
  }
  const compareName = (left: ClientRecord, right: ClientRecord) => left.name.localeCompare(right.name, 'es', { sensitivity: 'base' }) || left.id.localeCompare(right.id);
  return [...rows].sort((left, right) => {
    const a = next.get(left.id);
    const b = next.get(right.id);
    if (a && b) return a.deliveryDate.localeCompare(b.deliveryDate) || compareName(left, right);
    if (a) return -1;
    if (b) return 1;
    return compareName(left, right);
  });
}

export function isLiveOrder(order: OrderRecord): boolean {
  return !order.practice && order.state !== 'entregado' && order.state !== 'cancelado';
}

export function nextLiveOrder(orders: readonly OrderRecord[], today: string): OrderRecord | null {
  void today;
  return orders
    .filter(isLiveOrder)
    .sort((left, right) => left.deliveryDate.localeCompare(right.deliveryDate) || left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id))[0] ?? null;
}

export function orderState(order: OrderRecord, today: string): ClientOrderState {
  if (order.state === 'cancelado') return { word: 'Cancelado', token: 'can', late: false, live: false };
  const live = isLiveOrder(order);
  if (live && order.deliveryDate && order.deliveryDate < today) return { word: 'Atrasado', token: 'late', late: true, live: true };
  const words: Record<OrderRecord['state'], { word: string; token: string }> = {
    pendiente_anticipo: { word: 'Apartado', token: 'ap' },
    confirmado: { word: 'Apartado', token: 'ap' },
    en_produccion: { word: 'Armando', token: 'arm' },
    listo: { word: 'Listo', token: 'listo' },
    en_camino: { word: 'En camino', token: 'cam' },
    entregado: { word: 'Entregado', token: 'ent' },
    cancelado: { word: 'Cancelado', token: 'can' },
  };
  const value = words[order.state];
  return { ...value, late: false, live };
}

export function orderPayments(order: OrderRecord, payments: readonly Payment[]): Payment[] {
  return payments.filter((payment) => payment.orderId === order.id);
}

export function orderPaidCents(order: OrderRecord, payments: readonly Payment[]): number {
  const balance = orderBalance(order.totalCents, orderPayments(order, payments));
  const paid = BigInt(order.totalCents) - balance;
  return paid > 0n ? Number(paid) : 0;
}

export function orderDueCents(order: OrderRecord, payments: readonly Payment[]): number {
  if (order.state === 'cancelado') return 0;
  const due = orderBalance(order.totalCents, orderPayments(order, payments));
  return due > 0n ? Number(due) : 0;
}

export function clientPaidCents(orders: readonly OrderRecord[], payments: readonly Payment[]): number {
  return orders.filter((order) => order.state !== 'cancelado').reduce((sum, order) => sum + orderPaidCents(order, payments), 0);
}

/** Paid money kept as credit on cancelled orders (cancelOutcome = credito). */
export function clientCreditCents(orders: readonly OrderRecord[], payments: readonly Payment[]): number {
  return orders
    .filter((order) => order.state === 'cancelado' && order.fields.cancelOutcome === 'credito')
    .reduce((sum, order) => sum + orderPaidCents(order, payments), 0);
}

const WEEKDAY = new Intl.DateTimeFormat('es-MX', { weekday: 'short', timeZone: 'UTC' });
const MONTH = new Intl.DateTimeFormat('es-MX', { month: 'short', timeZone: 'UTC' });

function calendarDate(value: string): { date: Date; raw: string } | null {
  const raw = value.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const [year, month, day] = raw.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  if (!Number.isFinite(date.getTime())) return null;
  return { date, raw };
}

export function deliveryShort(value: string | null | undefined, today: string = clientToday()): string {
  if (!value) return 'Sin fecha';
  const parsed = calendarDate(value);
  const current = calendarDate(today);
  if (!parsed || !current) return value.slice(0, 10);
  const diff = Math.round((parsed.date.getTime() - current.date.getTime()) / 86_400_000);
  if (diff === 0) return 'Hoy';
  if (diff === 1) return 'Mañana';
  if (diff === -1) return 'Ayer';
  const day = parsed.date.getUTCDate();
  if (Math.abs(diff) < 7) {
    const weekday = WEEKDAY.format(parsed.date).replace('.', '');
    return `${weekday} ${day}`;
  }
  const month = MONTH.format(parsed.date).replace('.', '');
  const year = parsed.date.getUTCFullYear() !== current.date.getUTCFullYear() ? ` ${parsed.date.getUTCFullYear()}` : '';
  return `${day} ${month}${year}`;
}

export function monthYear(value: string | null | undefined): string {
  if (!value) return '';
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const parsed = dateOnly ? new Date(`${value}T12:00:00Z`) : new Date(value);
  if (!Number.isFinite(parsed.getTime())) return '';
  return new Intl.DateTimeFormat('es-MX', {
    month: 'long',
    timeZone: dateOnly ? 'UTC' : SHOP_TIME_ZONE,
  }).format(parsed).replace('.', '');
}

export function clientFacts(orders: readonly OrderRecord[], quotes: readonly QuoteRecord[], payments: readonly Payment[]): string {
  const pieces: string[] = [];
  if (orders.length) pieces.push(`${orders.length} ${orders.length === 1 ? 'pedido' : 'pedidos'}`);
  else pieces.push('Sin pedidos');
  const paid = clientPaidCents(orders, payments);
  if (paid > 0) pieces.push(`${formatMoney(paid)} pagados`);
  const dates = [
    ...orders.map((order) => order.deliveryDate || order.createdAt.slice(0, 10)),
    ...quotes.map((quote) => quote.createdAt.slice(0, 10)),
  ].filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date)).sort();
  if (dates[0]) pieces.push(`desde ${monthYear(dates[0])}`);
  return pieces.join(' · ');
}

export function quoteStateText(quote: QuoteRecord, order: OrderRecord | undefined, today: string = clientToday()): string {
  if (order) return 'Apartada · ya es pedido';
  if (quote.status === 'borrador') return 'Guardada, sin compartir';
  if (quote.status === 'rechazada') return 'No le interesó';
  if (quote.status === 'cancelada') return 'Cancelada';
  const until = quote.validUntil?.slice(0, 10);
  if (quote.status === 'enviada' && until && until < today) return `Venció ${deliveryShort(until, today).toLowerCase()}`;
  if (quote.status === 'aceptada') return 'Aceptada';
  return 'Espera respuesta';
}

export function clientAmountLabel(cents: number): string {
  return formatMoney(cents);
}
