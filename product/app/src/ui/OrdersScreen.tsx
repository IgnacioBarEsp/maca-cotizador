import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { orderLabel } from '../../../shared/src/domain/order';
import { formatMoney } from '../catalog/format';
import type { OrderRecord } from '../order/repository';
import type { SessionApi } from '../shell/useSession';
import { PaymentReview } from './OrderPayments';
import { AmountPanel, Body, Button, Card, Empty, Eyebrow, Notice, Row, Screen, Tag, Title } from './kit';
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
      <Body muted>{[client, order.deliveryDate, shift, order.deliveryTime].filter(Boolean).join(' · ')}</Body>
      <AmountPanel label="Total" amount={formatMoney(order.totalCents)} />
      {order.practice ? <Tag tone="neutral">Práctica</Tag> : order.pending && <Body muted>Por guardar en tu cuenta</Body>}
      <Button compact variant="quiet" label="Ver pedido" accessibilityLabel={'Ver pedido ' + order.folio} onPress={onOpen} />
    </Card>
  );
}

export function OrdersScreen({ api, header, onSale, onOpen }: {
  api: SessionApi; header: ReactNode; onSale: () => void; onOpen: (id: string) => void;
}) {
  const orders = api.orderData?.orders ?? [];
  return (
    <View style={styles.root}>
      {header}
      <Screen>
        <Title>Pedidos</Title>
        <Button label="Venta en tienda" onPress={onSale} />
        <PaymentReview api={api} orders={orders} />
        {orders.length ? orders.map((order) => <OrderCard key={order.id} api={api} order={order} onOpen={() => onOpen(order.id)} />)
          : <Empty title="Aún no hay pedidos" art={null}><Body muted center>Abre una cotización aceptada o empieza con una venta en tienda.</Body></Empty>}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.cream },
  cardHead: { justifyContent: 'space-between', gap: space.sm },
});
