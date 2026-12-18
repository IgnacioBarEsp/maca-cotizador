import { SHOP_TIME_ZONE, type ClientChannel } from '../../../shared/src/domain/quote';
import { formatShopDate } from '../catalog/format';
import type { OrderRecord } from '../order/repository';
import type { ClientRecord, QuoteRecord } from './repository';

const month = new Intl.DateTimeFormat('es-MX', { month: 'long', timeZone: SHOP_TIME_ZONE });
const channelText: Record<ClientChannel, string> = {
  whatsapp: 'Te contacta por WhatsApp',
  instagram: 'Te contacta por Instagram',
  facebook: 'Te contacta por Facebook',
  visita: 'Te contacta por una visita',
  plataforma: 'Te contacta por la plataforma',
  otro: 'Sin canal específico',
  telefono: 'Te contacta por teléfono',
};

export function clientContactLine({ channel, createdAt }: Pick<ClientRecord, 'channel' | 'createdAt'>) {
  const date = new Date(createdAt);
  const valid = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(createdAt)
    && Number.isFinite(date.getTime()) && date.toISOString().slice(0, 19) === createdAt.slice(0, 19);
  return { channel: channelText[channel], since: valid ? `desde ${month.format(date)}` : null };
}

export function clientHistoryDate(createdAt: string, now: Date = new Date()) {
  const date = Date.parse(createdAt);
  return Number.isFinite(date) ? formatShopDate(new Date(date), now) : '';
}

export const incompleteFigures = 'Cifras incompletas';
export const possiblyIncompleteFigures = 'Algunas cifras pueden estar incompletas';

type RelationshipData<T> = {
  unreadableClientIds: ReadonlySet<string>;
  unreadableWithoutClient: boolean;
} & T;

type HistoryItem = { kind: 'quote' | 'order'; id: string; title: string; createdAt: string };

type QuoteInput = Pick<QuoteRecord, 'id' | 'clientId' | 'createdAt' | 'sentAt' | 'title'>;
type OrderInput = Pick<OrderRecord, 'id' | 'clientId' | 'createdAt' | 'quoteId' | 'description' | 'state' | 'practice'>;

export function readClientRelationships(
  quoteData: RelationshipData<{ quotes: readonly QuoteInput[] }> | null,
  orderData: RelationshipData<{ orders: readonly OrderInput[] }> | null,
) {
  const quotesByClient = new Map<string, QuoteInput[]>();
  const ordersByClient = new Map<string, OrderInput[]>();
  const convertedQuotes = new Set<string>();
  for (const quote of quoteData?.quotes ?? []) {
    if (quote.clientId) addForClient(quotesByClient, quote.clientId, quote);
  }
  for (const order of orderData?.orders ?? []) {
    if (order.practice) continue;
    if (order.clientId) addForClient(ordersByClient, order.clientId, order);
    if (order.state !== 'cancelado') convertedQuotes.add(order.quoteId);
  }
  const unreadableWithoutClient = !!(quoteData?.unreadableWithoutClient || orderData?.unreadableWithoutClient);

  function figures(clientId: string) {
    const sentQuotes = (quotesByClient.get(clientId) ?? []).filter((quote) => quote.sentAt !== null);
    const deliveredOrders = (ordersByClient.get(clientId) ?? []).filter((order) => order.state === 'entregado');
    const quoteCount = sentQuotes.length;
    const orderCount = deliveredOrders.length;
    const converted = sentQuotes.filter((quote) => convertedQuotes.has(quote.id)).length;
    const knownGap = quoteData?.unreadableClientIds.has(clientId) || orderData?.unreadableClientIds.has(clientId);
    const warning = knownGap ? incompleteFigures : unreadableWithoutClient ? possiblyIncompleteFigures : null;
    const level = orderCount >= 6 ? 'Clienta de casa' : orderCount >= 2 ? 'Frecuente' : warning ? null : 'Nueva';
    const listDatum = orderCount ? `${orderCount} ${orderCount === 1 ? 'pedido' : 'pedidos'}`
      : quoteCount ? `${quoteCount} ${quoteCount === 1 ? 'cotización' : 'cotizaciones'}`
        : knownGap ? incompleteFigures : unreadableWithoutClient ? null : 'Nueva';
    const conversion = quoteCount > 0 ? { converted, ratio: converted / quoteCount } : null;
    return { quoteCount, orderCount, level, listDatum, conversion, warning };
  }

  function history(clientId: string): HistoryItem[] {
    const rows: HistoryItem[] = [];
    const orders = ordersByClient.get(clientId) ?? [];
    const representedQuotes = new Set(orders.map((order) => order.quoteId));
    for (const order of orders) {
      rows.push({ kind: 'order', id: order.id, title: order.description, createdAt: order.createdAt });
    }
    for (const quote of quotesByClient.get(clientId) ?? []) {
      if (!representedQuotes.has(quote.id)) {
        rows.push({ kind: 'quote', id: quote.id, title: quote.title, createdAt: quote.createdAt });
      }
    }
    return rows.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || a.id.localeCompare(b.id));
  }

  return { figures, history, unreadableWithoutClient };
}

function addForClient<T>(index: Map<string, T[]>, clientId: string, record: T) {
  const items = index.get(clientId);
  if (items) items.push(record);
  else index.set(clientId, [record]);
}

export type ClientRelationship = ReturnType<typeof readClientRelationships>;
