import { normalizeName } from '../../../shared/src/domain/catalog';
import { compareDelivery } from '../../../shared/src/domain/order';
import { addDays, localDate, SHOP_TIME_ZONE } from '../../../shared/src/domain/quote';
import type { OrderRecord } from './repository';

export const AGENDA_TABS = ['hoy', 'manana', 'cancelados'] as const;
export type AgendaTab = (typeof AGENDA_TABS)[number];

export function agendaWeek(instant: Date) {
  const date = localDate(instant);
  const weekday = new Date(date + 'T12:00:00Z').getUTCDay();
  const start = addDays(date, -((weekday + 6) % 7));
  return { start, end: addDays(start, 6) };
}

export function agendaOrders(
  orders: readonly OrderRecord[], tab: AgendaTab, now: Date,
  query: string, clients: ReadonlyMap<string, string>, shifts: readonly string[],
) {
  const today = localDate(now);
  const day = tab === 'manana' ? addDays(today, 1) : today;
  const dayOrders = orders.filter((order) => tab === 'cancelados' ? order.state === 'cancelado'
    : order.state !== 'cancelado' && order.deliveryDate === day);
  const search = normalizeName(query);
  const token = search.replace(/\s/g, '');
  return {
    total: dayOrders.length,
    orders: dayOrders.filter((order) => [order.folio, order.description, clients.get(order.clientId ?? '') ?? '']
      .some((value, index) => normalizeName(value).includes(index === 0 ? token : search)))
      .sort((a, b) => compareDelivery(a, b, shifts) || a.folio.localeCompare(b.folio)),
  };
}

export function agendaDateTime(at: string): string {
  return new Date(at).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short', timeZone: SHOP_TIME_ZONE });
}

export function shiftHours(start: string, end: string): string {
  const hour = (value: string) => {
    const [hours, minutes] = value.split(':').map(Number);
    return String((hours ?? 0) % 12 || 12) + (minutes ? ':' + String(minutes).padStart(2, '0') : '');
  };
  return hour(start) + ' – ' + hour(end);
}

export function groupAgenda(orders: OrderRecord[]) {
  const groups = new Map<string, OrderRecord[]>();
  for (const order of orders) {
    const key = order.deliveryDate + ':' + (order.shiftId ?? '');
    const group = groups.get(key);
    if (group) group.push(order);
    else groups.set(key, [order]);
  }
  return [...groups.entries()];
}

export function agendaLocation(order: OrderRecord, zones: readonly { id: string; name: string }[]): string {
  if (order.modality === 'recoleccion') return 'Recoge en tienda';
  const address = typeof order.fields.address === 'string' ? order.fields.address : '';
  const neighborhood = /(?:^|[,;\n])\s*((?:col(?:onia)?\.?|barrio|fracc(?:ionamiento)?\.?)\s+[^,;\n]{1,52})(?=\s*[,;\n]|$)/i.exec(address)?.[1]?.trim();
  return ['Envío', neighborhood ?? zones.find(({ id }) => id === order.fields.zoneId)?.name ?? 'Domicilio en el pedido'].join(' · ');
}
