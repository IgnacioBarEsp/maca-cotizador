import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { correctionStates, deliveriesOf, nextOrderState, ORDER_STATES, orderLabel, type OrderState } from '../../../shared/src/domain/order';
import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { formatMoney } from '../catalog/format';
import { agendaDateTime } from '../order/agenda';
import type { OrderRecord } from '../order/repository';
import { paymentSummary } from '../order/payments';
import { moveOrder, NEXT_ACTION } from '../order/state';
import { successHaptic } from '../platform/haptics';
import type { SessionApi } from '../shell/useSession';
import { AmountPanel, BackBar, Body, Button, Card, Eyebrow, Heading, Notice, RecipeRow, Screen, Title, styles as kit, useBack } from './kit';
import { OrderStatus, PendingOrder } from './OrdersScreen';
import { OrderOutcome } from './OrderOutcome';
import { OrderPayments } from './OrderPayments';
import { OrderReceiptScreen } from './OrderReceiptScreen';
import { EditorialFolio, GoldDrawing, GoldRibbon, OrderDisclosure, OrderWrite, PaperRow, RibbonStitch } from './OrderKit';
import { color, space, type } from './theme';

type Panel = 'correction' | 'advance' | 'deposit' | 'delivery' | 'cancel' | 'payments' | 'receipt';

export function OrderDetail({ api, order, onBack, recovered, backLabel = 'Pedidos', onAgenda }: {
  api: SessionApi; order: OrderRecord; onBack: () => void; recovered: boolean; backLabel?: string; onAgenda: () => void;
}) {
  const [mode, setMode] = useState<Panel | null>(null);
  const [reason, setReason] = useState('');
  const [target, setTarget] = useState<OrderState | null>(null);
  const [busy, setBusy] = useState(false);
  const [tying, setTying] = useState(false);
  const writing = useRef(false);
  const state = order.state;
  const next = nextOrderState(state, order.modality);
  const earlier = correctionStates(state, order.modality);
  const shift = api.orderData?.shifts.find(({ id }) => id === order.shiftId)?.label;
  const client = api.quoteData?.clients.find(({ id }) => id === order.clientId);
  const payments = (api.orderData?.payments ?? []).filter((payment) => payment.orderId === order.id);
  const { paid, balance } = paymentSummary(order.totalCents, payments);
  const needsAdvance = state === 'pendiente_anticipo' && paid <= 0n;
  const closePanel = () => { setMode(null); setReason(''); setTarget(null); api.setMessage(''); };
  const back = () => { if (!writing.current) mode ? closePanel() : onBack(); };
  useBack(back, api.phase === 'lista' && mode !== 'receipt');

  const run = async (action: () => Promise<boolean | null>) => {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    try {
      if (await action()) {
        if (mode === 'delivery') { setTying(true); successHaptic(); }
        closePanel();
      }
    } finally {
      writing.current = false;
      setBusy(false);
    }
  };
  const move = (to: OrderState, options: Parameters<typeof moveOrder>[3] = {}) => run(() => api.change((deps) => moveOrder(deps, order, to, options)));
  const nextLabel = next === 'entregado' ? 'Marcar entregado'
    : needsAdvance ? 'Anotar anticipo' : state === 'en_produccion' && order.modality === 'envio' ? 'Marcar en espera de envío' : NEXT_ACTION[state];
  const goNext = () => {
    if (!next) return;
    if (next === 'entregado') setMode('delivery');
    else if (needsAdvance) setMode('deposit');
    else void move(next, { hasAdvance: paid > 0n });
  };
  if (mode === 'receipt') return <OrderReceiptScreen api={api} order={order} onBack={closePanel} />;

  if (mode) return (
    <View style={styles.root}>
      <BackBar label="Pedido" onPress={back} />
      <Screen scrollKey={mode}>
        {(mode === 'payments' || mode === 'deposit') && <OrderPayments api={api} order={order} payments={payments} onBack={closePanel}
          onPaymentSaved={mode === 'deposit' ? closePanel : undefined} />}
        {(mode === 'delivery' || mode === 'cancel') && <OrderOutcome api={api} order={order} mode={mode} busy={busy || !api.ordersEnabled} run={(action) => void run(action)} onBack={closePanel} />}
        {mode === 'advance' && <>
          <Title>Continuar sin anticipo</Title>
          <GoldDrawing kind="message" />
          <OrderWrite label="¿Por qué confirmas sin anticipo?" emphasis="name" multiline value={reason} onChangeText={setReason} />
          <Button label="Confirmar pedido" disabled={busy || !api.ordersEnabled || !reason.trim()} onPress={() => void move('confirmado', { advanceReason: reason })} />
        </>}
        {mode === 'correction' && <>
          <Title>Volver a un estado anterior</Title>
          <GoldRibbon progress={0.6} />
          <Card>
            <View accessibilityRole="radiogroup" accessibilityLabel="Estado anterior">
              {earlier.map((item) => <PaperRow key={item} selected={target === item} label={orderLabel(item, order.modality)} onPress={() => setTarget(item)} />)}
            </View>
            <OrderWrite label="Motivo del cambio" multiline value={reason} onChangeText={setReason} />
          </Card>
          <Button label="Guardar cambio" disabled={busy || !api.ordersEnabled || !target || !reason.trim()} onPress={() => { if (target) void move(target, { reason }); }} />
        </>}
        {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
      </Screen>
    </View>
  );

  return (
    <View style={styles.root}>
      <BackBar label={backLabel} onPress={back} />
      <Screen scrollKey="order">
        <View style={styles.hero}>
          <Eyebrow>Folio del pedido</Eyebrow>
          <EditorialFolio value={order.folio} />
          <Heading>{order.description}</Heading>
          <OrderStatus order={order} />
        </View>
        {recovered && <Notice tone="warn">Tu socia ya había convertido esta cotización. Usa el folio que quedó en la cuenta.</Notice>}
        <PendingOrder order={order} onRetry={() => void api.sync()} />
        {!api.ordersEnabled && <Notice>{ORDERS_PAUSED}</Notice>}
        {order.folioReview && <Notice tone="warn">Confirma el folio {order.folio} con tu cliente.</Notice>}
        {next && nextLabel && <Button label={nextLabel} onPress={goNext} disabled={busy || !api.ordersEnabled} />}
        {needsAdvance && api.ordersEnabled && <Button variant="quiet" label="Continuar sin anticipo" onPress={() => setMode('advance')} />}
        {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
        <OrderTimeline order={order} tying={tying} />
        <Button variant="quiet" label="Anotar pago" disabled={!api.ordersEnabled} onPress={() => setMode('payments')} />
        <Button variant="quiet" label="Comprobante del pedido" onPress={() => setMode('receipt')} />
        <OrderDisclosure label={order.modality === 'envio' ? 'Datos del envío' : 'Datos de recolección'}>
          <Body>{[order.deliveryDate, shift, order.deliveryTime].filter(Boolean).join(' · ')}</Body>
          {client && <Body>{client.name}</Body>}
          {typeof order.fields.address === 'string' && <Body>{order.fields.address}</Body>}
          {typeof order.fields.addressRefs === 'string' && <Body muted>{order.fields.addressRefs}</Body>}
          {typeof order.fields.recipientName === 'string' && <Body muted>Recibe {order.fields.recipientName}</Body>}
          {typeof order.fields.cardMessage === 'string' && <Body muted>Tarjeta · {order.fields.cardMessage}</Body>}
          <Button compact variant="quiet" label="Ver en agenda" onPress={onAgenda} />
        </OrderDisclosure>
        <OrderDisclosure label="Importes">
          <AmountPanel label="Total" amount={formatMoney(order.totalCents)} />
          <Body muted>{balance < 0n ? 'Pagado de más' : 'Saldo'} · {formatMoney(balance < 0n ? -balance : balance)}</Body>
        </OrderDisclosure>
        <OrderDisclosure label="Receta del ramo">
          <Card style={kit.recipeCard}>
            {order.lines.map((line, index) => <RecipeRow key={index} first={index === 0}
              name={line.type === 'material' ? line.name : line.label}
              detail={line.type === 'material' ? line.qty + ' · ' + (line.measure === 'paquete' ? 'paquete' : line.recipeUnit) : formatMoney(line.amountCents)}
              stepper={null} note={line.type === 'material' ? line.note : undefined} />)}
          </Card>
        </OrderDisclosure>
        <OrderDisclosure label="Historial del pedido">
          <Body muted>{agendaDateTime(order.createdAt)} · Pedido guardado</Body>
          {order.stateHistory.map((change, index) => <View style={styles.entry} key={index}>
            <Body>{orderLabel(change.to, order.modality)}</Body>
            <Body muted>{agendaDateTime(change.at)} · {change.by === api.session?.author ? 'Lo cambiaste tú' : 'Lo cambió tu socia'}</Body>
            {change.reason && <Body muted>{change.reason}</Body>}
          </View>)}
          {deliveriesOf(order.fields).map((delivery, index) => <View style={styles.entry} key={index}>
            <Body>Entrega · {agendaDateTime(delivery.deliveredAt)}</Body>
            {delivery.receiverName && <Body muted>{[delivery.receiverName, delivery.receiverRelation].filter(Boolean).join(' · ')}</Body>}
            <Body muted>{delivery.deliveryCapturedBy === api.session?.author ? 'La anotaste tú' : 'La anotó tu socia'} · {agendaDateTime(delivery.deliveryCapturedAt)}</Body>
          </View>)}
          {state === 'cancelado' && typeof order.fields.cancelNote === 'string' && <Body muted>{order.fields.cancelNote}</Body>}
        </OrderDisclosure>
        {api.ordersEnabled && (earlier.length > 0 || state !== 'entregado' && state !== 'cancelado') && <OrderDisclosure label="Otras acciones">
          {earlier.length > 0 && <Button variant="quiet" label="Volver a un estado anterior" onPress={() => setMode('correction')} />}
          {state !== 'entregado' && state !== 'cancelado' && <Button variant="quiet" label="Cancelar pedido" onPress={() => setMode('cancel')} />}
        </OrderDisclosure>}
      </Screen>
    </View>
  );
}

function OrderTimeline({ order, tying }: { order: OrderRecord; tying: boolean }) {
  const cancelled = order.state === 'cancelado';
  const stages = ORDER_STATES.filter((state) => state !== 'cancelado' && (state !== 'en_camino' || order.modality === 'envio'));
  const previous = cancelled ? order.stateHistory.at(-1)?.from : order.state;
  const reached = stages.findIndex((state) => state === previous);
  const visible: OrderState[] = cancelled ? [...stages.slice(0, reached + 1), 'cancelado'] : stages;
  return <Card style={styles.timeline}>
    <Eyebrow>El camino del ramo</Eyebrow>
    {visible.map((state, index) => {
      const active = state === order.state;
      const mark = active && state === 'entregado' ? 'bow' : state === 'cancelado' ? 'cut' : undefined;
      return <View key={state} style={styles.stage}>
        <RibbonStitch stitched={index <= reached} mark={mark} tying={tying} />
        <Text style={[type.body, index > reached && !active && type.small, active && styles.current]}>{orderLabel(state, order.modality)}</Text>
      </View>;
    })}
  </Card>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.cream },
  hero: { gap: space.xs },
  timeline: { gap: 0, paddingBottom: space.sm },
  stage: { flexDirection: 'row', alignItems: 'center', minHeight: 42, paddingLeft: 40 },
  current: { ...type.heading, color: color.ink },
  entry: { borderTopWidth: 1, borderTopColor: color.line, paddingTop: space.sm, gap: space.xs },
});
