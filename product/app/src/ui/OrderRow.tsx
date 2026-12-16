// Renglones con foto de un pedido y de una cotización (#416): los mismos en Hoy y en Pedidos.
import { formatMoney, formatShopClockTime, formatShopDate } from '../catalog/format';
import { agendaDayLabel, agendaLocation } from '../order/agenda';
import { paymentSummary } from '../order/payments';
import type { OrderRecord } from '../order/repository';
import { stageDetail } from '../order/stage';
import type { QuoteRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { ListRow } from './system/ListRow';
import { PhotoFrame } from './system/PhotoCard';
import { useImageSource } from './useImage';

/**
 * Lo que dice de dinero el renglón de un pedido. Con la vista sin releer (R3) el saldo puede ser viejo: no hay cifra hasta
 * que una lectura funcione.
 */
export function agendaAmount(state: OrderRecord['state'], balance: bigint, stale = false): string | null {
  if (state === 'cancelado') return null;
  if (stale) return 'Saldo por leer';
  if (balance > 0n) return 'Falta ' + formatMoney(balance);
  return balance < 0n ? 'Pagado de más ' + formatMoney(-balance) : 'Pagado';
}

function Photo({ api, modelId }: { api: SessionApi; modelId: string | null }) {
  const { uri, pending } = useImageSource(api, api.catalog?.models.find(({ id }) => id === modelId)?.photoKey);
  return <PhotoFrame uri={uri} pending={pending} size="mini" />;
}

const line = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ');

/** `when`: la hora, si el título de la lista ya dice el día; la fecha, si no. `place` agrega cómo se entrega, sin la calle. */
export function OrderRow({ api, order, when, place = false, now, onPress }: {
  api: SessionApi; order: OrderRecord; when: 'hora' | 'dia'; place?: boolean; now: Date; onPress: () => void;
}) {
  const client = api.quoteData?.clients.find(({ id }) => id === order.clientId)?.name ?? null;
  const payments = (api.orderData?.payments ?? []).filter((payment) => payment.orderId === order.id);
  const shift = api.orderData?.shifts.find(({ id }) => id === order.shiftId)?.label;
  const closed = order.state === 'entregado' || order.state === 'cancelado';
  const moment = when === 'dia' ? agendaDayLabel(order, now) : closed ? null : (order.deliveryTime?.trim() && formatShopClockTime(order.deliveryTime)) || shift || 'Sin hora';
  // «Por guardar» habla del envío, no del estado del pedido: sin cuenta no hay a dónde guardar y una práctica no se envía.
  const unsaved = order.pending && !order.practice && api.session?.linkedCode ? 'Por guardar' : null;
  return <ListRow title={order.description} leading={<Photo api={api} modelId={order.modelId} />} onPress={onPress} meta={[
    line(moment, client),
    ...(place && !closed ? [agendaLocation(order, api.orderData?.zones ?? [])] : []),
    line(stageDetail(order.state), agendaAmount(order.state, paymentSummary(order.totalCents, payments).balance, api.viewStale === true),
      order.practice ? 'Práctica' : null, unsaved),
  ].filter(Boolean)} />;
}

export function QuoteRow({ api, quote, word, now, onPress }: { api: SessionApi; quote: QuoteRecord; word?: string; now: Date; onPress: () => void }) {
  const client = api.quoteData?.clients.find(({ id }) => id === quote.clientId)?.name ?? 'Sin clienta';
  return <ListRow title={quote.title} leading={<Photo api={api} modelId={quote.modelId} />} onPress={onPress}
    meta={[client, line(word, formatShopDate(new Date(quote.sentAt ?? quote.createdAt), now))]}
    value={quote.finalPriceCents === null ? undefined : formatMoney(quote.finalPriceCents)} />;
}
