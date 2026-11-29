import { useState, type ReactNode } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { orderLabel } from '../../../shared/src/domain/order';
import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { formatMoney } from '../catalog/format';
import { AGENDA_TABS, agendaDateTime, agendaOrders, groupAgenda, shiftHours, type AgendaTab } from '../order/agenda';
import type { OrderRecord } from '../order/repository';
import { useQuoteClock } from '../quote/useQuoteClock';
import type { SessionApi } from '../shell/useSession';
import { PaymentReview } from './OrderPayments';
import { AmountPanel, Body, Button, Card, Eyebrow, Notice, Row, Screen, SearchBox, Tag, Title } from './kit';
import { GoldDrawing, OrderEmpty, PaperSegments } from './OrderKit';
import { color, fontAssets, radius, space, type } from './theme';
import { useImage } from './useImage';

export function OrderStatus({ order }: { order: OrderRecord }) {
  return <Tag tone={order.state === 'cancelado' ? 'danger' : order.state === 'pendiente_anticipo' ? 'gold' : 'sage'}>
    {orderLabel(order.state, order.modality)}
  </Tag>;
}

export function PendingOrder({ order, onRetry }: { order: OrderRecord; onRetry: () => void }) {
  if (order.practice) return <Tag tone="neutral">Práctica</Tag>;
  if (!order.pending) return null;
  return <Notice tone="warn">
    <Body>Por guardar en tu cuenta</Body>
    <Button compact variant="quiet" label="Volver a intentar" onPress={onRetry} />
  </Notice>;
}

export function OrderCard({ api, order, onOpen }: { api: SessionApi; order: OrderRecord; onOpen: () => void }) {
  const client = api.quoteData?.clients.find((item) => item.id === order.clientId)?.name;
  const photo = api.catalog?.models.find((item) => item.id === order.modelId)?.photoKey;
  const uri = useImage(api, photo);
  return (
    <Card>
      <View style={styles.photoFrame}>
        {uri ? <Image source={{ uri }} style={styles.photo} resizeMode="cover" accessibilityLabel="Foto del ramo" /> : <GoldDrawing kind="gift" size={52} />}
      </View>
      <Row style={styles.cardHead}><Eyebrow>{order.folio}</Eyebrow><OrderStatus order={order} /></Row>
      <Title size="title">{order.description}</Title>
      {(client || order.deliveryTime) && <Body muted>{[client, order.deliveryTime].filter(Boolean).join(' · ')}</Body>}
      <AmountPanel label="Total" amount={formatMoney(order.totalCents)} />
      {order.practice ? <Tag tone="neutral">Práctica</Tag> : order.pending && <Body muted>Por guardar en tu cuenta</Body>}
      <Body muted>{order.createdBy === api.session?.author ? 'Lo anotaste' : 'Tu socia lo anotó'} · {agendaDateTime(order.createdAt)}</Body>
      <Button compact variant="quiet" label="Ver pedido" accessibilityLabel={'Ver pedido ' + order.folio} onPress={onOpen} />
    </Card>
  );
}

const DAYS = { hoy: 'Hoy', manana: 'Mañana', cancelados: 'Cancelados' };

export function OrdersScreen({ api, header, onSale, onOpen }: {
  api: SessionApi; header: ReactNode; onSale: () => void; onOpen: (id: string) => void;
}) {
  const [tab, setTab] = useState<AgendaTab>('hoy');
  const [query, setQuery] = useState('');
  const now = useQuoteClock();
  const orders = api.orderData?.orders ?? [];
  const clients = new Map(api.quoteData?.clients.map(({ id, name }) => [id, name]));
  const shifts = api.orderData?.shifts ?? [];
  const agenda = agendaOrders(orders, tab, now, query, clients, shifts.map(({ id }) => id));
  const groups = groupAgenda(agenda.orders);
  return (
    <View style={styles.root}>
      {header}
      <Screen>
        <View style={styles.agendaHead}>
          <View><Eyebrow>Pedidos</Eyebrow><Text accessibilityRole="header" style={styles.day}>{DAYS[tab]}</Text></View>
          <GoldDrawing kind={tab === 'cancelados' ? 'cut' : 'calendar'} size={61} />
        </View>
        <PaperSegments options={AGENDA_TABS} value={tab} onChange={setTab} names={DAYS} />
        <SearchBox value={query} onChangeText={setQuery} placeholder="Busca por folio, cliente o ramo" />
        {!api.ordersEnabled && <Notice>{ORDERS_PAUSED}</Notice>}
        {(api.orderData?.unreadable ?? 0) > 0 && <Notice tone="warn">Hay pedidos o pagos que esta versión no puede mostrar.</Notice>}
        <Button label="Venta en tienda" disabled={!api.ordersEnabled} onPress={onSale} />
        <PaymentReview api={api} orders={orders} />
        {api.session?.linkedCode && <Body muted>{api.lastPullAt ? 'Última actualización desde tu cuenta · ' + agendaDateTime(api.lastPullAt) : 'Todavía no llegaron pedidos de tu cuenta.'}</Body>}
        {api.session?.linkedCode && api.remindersSupported && <>
          <Button compact variant="quiet" label={api.remindersEnabled ? 'Desactivar avisos de pedidos' : 'Activar avisos de pedidos'}
            onPress={() => void api.setOrderReminders(!api.remindersEnabled)} />
          {api.reminderStatus === 'denied' && <Notice tone="info">Tu teléfono no permite avisos ahora. La agenda sigue disponible.</Notice>}
          {api.reminderStatus === 'error' && <Notice tone="info">No pude preparar los avisos. Revisa tus pedidos en la agenda.</Notice>}
        </>}
        {agenda.total > 0 && <Eyebrow>{agenda.total} {tab === 'cancelados' ? 'Cancelados' : agenda.total === 1 ? 'Pedido del día' : 'Pedidos del día'}</Eyebrow>}
        {groups.length ? groups.map(([key, entries]) => {
          const first = entries[0]!;
          const shift = shifts.find(({ id }) => id === first.shiftId);
          return <View style={styles.group} key={key}>
            <View style={styles.shift}>
              <Eyebrow>{tab === 'cancelados' ? first.deliveryDate.split('-').reverse().join('/') : shift?.label ?? 'Recolecciones'}</Eyebrow>
              <Text accessibilityRole="header" style={styles.shiftHours}>{shift ? shiftHours(shift.start, shift.end) : 'Sin turno'}</Text>
            </View>
            {entries.map((order) => <OrderCard key={order.id} api={api} order={order} onOpen={() => onOpen(order.id)} />)}
          </View>;
        }) : <OrderEmpty kind={tab === 'cancelados' ? 'cut' : 'calendar'}
          title={query.trim() ? 'No encontré pedidos' : tab === 'cancelados' ? 'Aún no hay cancelados' : (tab === 'hoy' ? 'Hoy' : 'Mañana') + ' no hay entregas'}
          detail={!query.trim() && tab !== 'cancelados' ? 'Buen día para preparar flores.' : undefined} />}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.cream },
  agendaHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  day: { fontFamily: fontAssets.serif, fontSize: 51, lineHeight: 59, color: color.ink },
  cardHead: { justifyContent: 'space-between', gap: space.sm },
  group: { gap: space.md },
  shift: { paddingTop: space.sm, borderTopWidth: 1, borderTopColor: color.gold },
  shiftHours: { ...type.display, fontFamily: fontAssets.serif, fontSize: 37, lineHeight: 44 },
  photoFrame: { height: 104, borderRadius: radius.md, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: color.softGold },
  photo: { width: '100%', height: '100%' },
});
