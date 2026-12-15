import { normalizeName } from '../../../shared/src/domain/catalog';
import { compareDelivery } from '../../../shared/src/domain/order';
import { addDays, localDate } from '../../../shared/src/domain/quote';
import { formatShopDate, formatShopDateTime } from '../catalog/format';
import type { OrderRecord } from './repository';

export const AGENDA_TABS = ['hoy', 'manana', 'proximos', 'cancelados'] as const;
export type AgendaTab = (typeof AGENDA_TABS)[number];

export function agendaWeek(instant: Date) {
  const date = localDate(instant);
  const weekday = new Date(date + 'T12:00:00Z').getUTCDay();
  const start = addDays(date, -((weekday + 6) % 7));
  return { start, end: addDays(start, 6) };
}

export function agendaTabMatcher(tab: AgendaTab, now: Date): (order: OrderRecord) => boolean {
  if (tab === 'cancelados') return (order) => order.state === 'cancelado';
  const today = localDate(now);
  const tomorrow = addDays(today, 1);
  return (order) => {
    if (order.state === 'cancelado' || (order.origin === 'mostrador' && order.state === 'entregado')) return false;
    if (tab === 'hoy') return order.deliveryDate === today;
    if (tab === 'manana') return order.deliveryDate === tomorrow;
    return order.deliveryDate > tomorrow;
  };
}

/**
 * The next day with deliveries after the empty «Hoy» or «Mañana», and how many: what the empty day says instead of a
 * bare «Hoy no hay entregas» (#353, Fresha in 13-referentes). Null when nothing comes later.
 */
export function nextDelivery(orders: readonly OrderRecord[], after: 'hoy' | 'manana', now: Date) {
  const today = localDate(now);
  const from = after === 'hoy' ? today : addDays(today, 1);
  const later = orders.filter((order) => order.deliveryDate > from && order.state !== 'cancelado'
    && order.state !== 'entregado');
  if (!later.length) return null;
  const date = later.reduce((first, order) => order.deliveryDate < first ? order.deliveryDate : first, later[0]!.deliveryDate);
  const count = later.filter((order) => order.deliveryDate === date).length;
  const tab: AgendaTab = date === addDays(today, 1) ? 'manana' : 'proximos';
  return { date, count, tab, label: agendaDayLabel(later.find((order) => order.deliveryDate === date)!, now) };
}

export function agendaDayLabel(order: OrderRecord, now: Date): string {
  const today = localDate(now);
  if (order.deliveryDate === today) return 'Hoy';
  if (order.deliveryDate === addDays(today, 1)) return 'Mañana';
  return formatShopDate(order.deliveryDate, now);
}

export function agendaOrders(
  orders: readonly OrderRecord[], tab: AgendaTab, now: Date,
  query: string, clients: ReadonlyMap<string, string>, shifts: readonly string[],
) {
  const tabOrders = orders.filter(agendaTabMatcher(tab, now));
  const search = normalizeName(query);
  const token = search.replace(/\s/g, '');
  const pool = search === '' ? tabOrders : orders;
  return {
    total: tabOrders.length,
    orders: pool.filter((order) => search === '' || [order.folio, order.description, clients.get(order.clientId ?? '') ?? '']
      .some((value, index) => normalizeName(value).includes(index === 0 ? token : search)))
      .sort((a, b) => a.deliveryDate.localeCompare(b.deliveryDate) || compareDelivery(a, b, shifts) || a.folio.localeCompare(b.folio)),
  };
}

export function agendaDateTime(at: string, now: Date = new Date()): string {
  return formatShopDateTime(at, now);
}

/**
 * Las horas de un turno en 24 horas («11:30 – 14:30»), el mismo formato que pide el campo «Hora acordada»: en apartar
 * convivían «3 – 6» sin a. m. ni p. m. y «15:30» (Fable, lote 4).
 */
export function shiftHours(start: string, end: string): string {
  const hour = (value: string) => {
    const [hours, minutes] = value.split(':').map(Number);
    return String(hours ?? 0) + ':' + String(minutes ?? 0).padStart(2, '0');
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

const NEIGHBORHOOD_STOP = /\s+(?:#|\d|\b(?:calle|c\.|av\.?|avenida|blvd\.?|bulevar|boulevard|priv\.?|privada|cerrada|andador|prol\.?|prolongacion|prolongación|num\.?|no\.?|int\.?|interior|mz\.?|manzana|lt\.?|lote|entre|esq\.?|esquina|frente|ref\.?)\b)/i;

export function safeNeighborhood(address: string): string | null {
  const match = /(?:^|[,;\n])\s*((?:col(?:onia)?\.?|barrio|fracc(?:ionamiento)?\.?)\s+[^,;\n]{1,52})(?=\s*[,;\n]|$)/i.exec(address)?.[1]?.trim();
  if (!match) return null;
  const trimmed = match.split(NEIGHBORHOOD_STOP)[0]?.trim() ?? '';
  if (/^(?:col(?:onia)?\.?|barrio|fracc(?:ionamiento)?\.?)$/i.test(trimmed)) return null;
  return trimmed.length > 32 ? trimmed.slice(0, 32).trim() : trimmed || null;
}

export function agendaLocation(order: OrderRecord, zones: readonly { id: string; name: string }[]): string {
  if (order.modality === 'recoleccion') return 'Recoge en tienda';
  const address = typeof order.fields.address === 'string' ? order.fields.address : '';
  const neighborhood = safeNeighborhood(address);
  return ['Envío', neighborhood ?? zones.find(({ id }) => id === order.fields.zoneId)?.name ?? 'Domicilio en el pedido'].join(' · ');
}
