import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { orderLabel } from '../../../shared/src/domain/order';
import { formatMoney } from '../catalog/format';
import { AGENDA_TABS, agendaDateTime, agendaOrders, type AgendaTab } from '../order/agenda';
import type { OrderRecord } from '../order/repository';
import { useQuoteClock } from '../quote/useQuoteClock';
import type { SessionApi } from '../shell/useSession';
import { PaymentReview } from './OrderPayments';
import { AmountPanel, Body, Button, Card, Empty, Eyebrow, Notice, Row, Screen, SearchBox, Segmented, Tag, Title } from './kit';
import { color, space } from './theme';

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
  const shift = api.orderData?.shifts.find((item) => item.id === order.shiftId)?.label;
  return (
    <Card>
      <Row style={styles.cardHead}><Eyebrow>{order.folio}</Eyebrow><OrderStatus order={order} /></Row>
      <Title size="title">{order.description}</Title>
      <Body muted>{[client, order.deliveryDate.split('-').reverse().join('/'), shift, order.deliveryTime].filter(Boolean).join(' · ')}</Body>
      <AmountPanel label="Total" amount={formatMoney(order.totalCents)} />
      {order.practice ? <Tag tone="neutral">Práctica</Tag> : order.pending && <Body muted>Por guardar en tu cuenta</Body>}
      <Body muted>{order.createdBy === api.session?.author ? 'Lo anotaste' : 'Tu socia lo anotó'} · {agendaDateTime(order.createdAt)}</Body>
      <Button compact variant="quiet" label="Ver pedido" accessibilityLabel={'Ver pedido ' + order.folio} onPress={onOpen} />
    </Card>
  );
}

export function OrdersScreen({ api, header, onSale, onOpen }: {
  api: SessionApi; header: ReactNode; onSale: () => void; onOpen: (id: string) => void;
}) {
  const [tab, setTab] = useState<AgendaTab>('hoy');
  const [query, setQuery] = useState('');
  const now = useQuoteClock();
  const orders = api.orderData?.orders ?? [];
  const clients = new Map(api.quoteData?.clients.map(({ id, name }) => [id, name]));
  const shifts = api.orderData?.shifts.map(({ id }) => id) ?? [];
  const agenda = agendaOrders(orders, tab, now, query, clients, shifts);
  return (
    <View style={styles.root}>
      {header}
      <Screen>
        <Title>Pedidos</Title>
        <Button label="Venta en tienda" onPress={onSale} />
        <PaymentReview api={api} orders={orders} />
        <Segmented options={AGENDA_TABS} value={tab} onChange={setTab} names={{ hoy: 'Hoy', manana: 'Mañana', cancelados: 'Cancelados' }} />
        <SearchBox value={query} onChangeText={setQuery} placeholder="Busca por folio, cliente o ramo" />
        {api.session?.linkedCode && <Body muted>{api.lastPullAt ? 'Última actualización desde tu cuenta · ' + agendaDateTime(api.lastPullAt) : 'Todavía no llegaron pedidos de tu cuenta.'}</Body>}
        {api.session?.linkedCode && api.remindersSupported && <>
          <Button compact variant="quiet" label={api.remindersEnabled ? 'Desactivar avisos de pedidos' : 'Activar avisos de pedidos'}
            onPress={() => void api.setOrderReminders(!api.remindersEnabled)} />
          {api.reminderStatus === 'denied' && <Notice tone="info">Tu teléfono no permite avisos ahora. Puedes habilitarlos en sus ajustes. La agenda sigue disponible.</Notice>}
          {api.reminderStatus === 'error' && <Notice tone="info">No pude preparar los avisos. Revisa la agenda para ver tus próximos pedidos.</Notice>}
        </>}
        <Eyebrow>{agenda.total} {tab === 'cancelados' ? 'Cancelados' : agenda.total === 1 ? 'Pedido del día' : 'Pedidos del día'}</Eyebrow>
        {agenda.orders.length ? agenda.orders.map((order) => <OrderCard key={order.id} api={api} order={order} onOpen={() => onOpen(order.id)} />)
          : <Empty title={query.trim() ? 'No encontré pedidos' : tab === 'cancelados' ? 'Aún no hay cancelados' : 'No hay pedidos para este día'} art={null} />}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.cream },
  cardHead: { justifyContent: 'space-between', gap: space.sm },
});
