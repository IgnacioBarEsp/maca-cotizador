import { useState, type ReactNode } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { orderLabel } from '../../../shared/src/domain/order';
import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { formatMoney } from '../catalog/format';
import { AGENDA_TABS, agendaDateTime, agendaLocation, agendaOrders, groupAgenda, shiftHours, type AgendaTab } from '../order/agenda';
import { paymentSummary } from '../order/payments';
import { rejectedOrderCapture, type OrderRecord } from '../order/repository';
import { useQuoteClock } from '../quote/useQuoteClock';
import type { SessionApi } from '../shell/useSession';
import { PaymentReview } from './OrderPayments';
import { AmountPanel, Body, Button, Card, Eyebrow, Heading, Notice, Row, Screen, SearchBox, Tag, Title } from './kit';
import { GoldDrawing, OrderDisclosure, OrderEmpty, PaperSegments } from './OrderKit';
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
  return <View>
    <Notice tone="warn">Por guardar en tu cuenta</Notice>
    <Button compact variant="quiet" label="Volver a intentar" onPress={onRetry} />
  </View>;
}

export function OrderCard({ api, order, onOpen }: { api: SessionApi; order: OrderRecord; onOpen: () => void }) {
  const client = api.quoteData?.clients.find((item) => item.id === order.clientId)?.name;
  const photo = api.catalog?.models.find((item) => item.id === order.modelId)?.photoKey;
  const uri = useImage(api, photo);
  const { balance } = paymentSummary(order.totalCents, (api.orderData?.payments ?? []).filter((payment) => payment.orderId === order.id));
  return (
    <Card>
      <View style={styles.photoFrame}>
        {uri ? <Image source={{ uri }} style={styles.photo} resizeMode="cover" accessibilityLabel="Foto del ramo" /> : <GoldDrawing kind="gift" size={52} />}
      </View>
      <Row style={styles.cardHead}><Eyebrow>{order.folio}</Eyebrow><OrderStatus order={order} /></Row>
      <Title size="title">{order.description}</Title>
      {(client || order.deliveryTime) && <Body muted>{[client, order.deliveryTime].filter(Boolean).join(' · ')}</Body>}
      <Body>{agendaLocation(order, api.orderData?.zones ?? [])}</Body>
      <AmountPanel stacked label={balance === 0n ? 'Liquidado' : balance < 0n ? 'Pagado de más' : 'Saldo por cobrar'}
        amount={formatMoney(balance < 0n ? -balance : balance)}><Body muted>Total · {formatMoney(order.totalCents)}</Body></AmountPanel>
      {order.practice ? <Tag tone="neutral">Práctica</Tag> : order.pending && <Body muted>Por guardar en tu cuenta</Body>}
      <Body muted>{order.createdBy === api.session?.author ? 'Lo anotaste' : 'Tu socia lo anotó'} · {agendaDateTime(order.createdAt)}</Body>
      <Button compact variant="quiet" label="Ver pedido" accessibilityLabel={'Ver pedido ' + order.folio} onPress={onOpen} />
    </Card>
  );
}

const DAYS = { hoy: 'Hoy', manana: 'Mañana', cancelados: 'Cancelados' };

function RejectedOrders({ api, onRecover }: { api: SessionApi; onRecover: (order: OrderRecord) => void }) {
  const [discarding, setDiscarding] = useState<string | null>(null);
  const captures = api.failed.flatMap((entry) => {
    const order = rejectedOrderCapture(entry);
    return order ? [{ order, op: entry.op }] : [];
  });
  if (!captures.length) return null;
  return <Card>
    <Heading>Pedidos por revisar</Heading>
    {captures.map(({ order, op }) => <OrderDisclosure key={op.opId} label={order.folio + ' · ' + order.description}>
      <Body>Se borró la cotización de este pedido. La captura quedó en este teléfono.</Body>
      <Body muted>{[order.deliveryDate, order.deliveryTime, order.fields.address, order.fields.addressRefs].filter(Boolean).join(' · ')}</Body>
      {order.fields.recipientName && <Body muted>Recibe {order.fields.recipientName}</Body>}
      {order.fields.cardMessage && <Body muted>Tarjeta · {order.fields.cardMessage}</Body>}
      <AmountPanel label="Total capturado" amount={formatMoney(order.totalCents)} />
      {op.initialPayment && <Body muted>Anticipo por revisar · {formatMoney(Number(op.initialPayment.fields.amountCents))}</Body>}
      <Button compact label="Recuperar en una cotización" disabled={!api.catalog} onPress={() => onRecover(order)} />
      {discarding === op.opId ? <>
        <Body>¿Descartar la captura de este pedido?</Body>
        <Row><Button compact variant="danger" label="Sí, descartar" onPress={() => void api.discardFailed(op.opId)} />
          <Button compact variant="quiet" label="Conservar" onPress={() => setDiscarding(null)} /></Row>
      </> : <Button compact variant="quiet" label="Descartar captura" onPress={() => setDiscarding(op.opId)} />}
    </OrderDisclosure>)}
  </Card>;
}

export function OrdersScreen({ api, header, onSale, onOpen, onRecover, initialDay = 'hoy' }: {
  api: SessionApi; header: ReactNode; onSale: () => void; onOpen: (id: string) => void; onRecover: (order: OrderRecord) => void; initialDay?: AgendaTab;
}) {
  const [tab, setTab] = useState<AgendaTab>(initialDay);
  const [query, setQuery] = useState('');
  const now = useQuoteClock();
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
        <RejectedOrders api={api} onRecover={onRecover} />
        <PaymentReview api={api} orders={api.orderData?.orders ?? []} />
        {api.session?.linkedCode && <Body muted>{api.lastPullAt ? 'Última actualización desde tu cuenta · ' + agendaDateTime(api.lastPullAt) : 'Todavía no llegaron pedidos de tu cuenta.'}</Body>}
        {api.session?.linkedCode && api.remindersSupported && <>
          <Button compact variant="quiet" label={api.remindersEnabled ? 'Desactivar avisos de pedidos' : 'Activar avisos de pedidos'}
            onPress={() => void api.setOrderReminders(!api.remindersEnabled)} />
          {api.reminderStatus === 'denied' && <Notice tone="info">Tu teléfono no permite avisos ahora. La agenda sigue disponible.</Notice>}
          {api.reminderStatus === 'error' && <Notice tone="info">No pude preparar los avisos. Revisa tus pedidos en la agenda.</Notice>}
        </>}
        <AgendaResults api={api} tab={tab} query={query} now={now} onOpen={onOpen} />
      </Screen>
    </View>
  );
}

export function AgendaResults({ api, tab, query, now, onOpen }: {
  api: SessionApi; tab: AgendaTab; query: string; now: Date; onOpen: (id: string) => void;
}) {
  const orders = api.orderData?.orders ?? [];
  const clients = new Map(api.quoteData?.clients.map(({ id, name }) => [id, name]));
  const shifts = api.orderData?.shifts ?? [];
  const agenda = agendaOrders(orders, tab, now, query, clients, shifts.map(({ id }) => id));
  const groups = groupAgenda(agenda.orders);
  return <>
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
  </>;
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
