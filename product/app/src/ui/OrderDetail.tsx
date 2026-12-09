import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { correctionStates, deliveriesOf, nextOrderState, orderLabel, type OrderState } from '../../../shared/src/domain/order';
import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { formatMoney, formatShopDate } from '../catalog/format';
import { agendaDateTime } from '../order/agenda';
import { PAYMENT_NAMES, paymentSummary, type Payment } from '../order/payments';
import type { OrderRecord } from '../order/repository';
import { moveOrder, NEXT_ACTION } from '../order/state';
import { successHaptic } from '../platform/haptics';
import { playSound } from '../platform/sounds';
import type { SessionApi } from '../shell/useSession';
import { bouquetFor } from './art';
import { ActionRow, ActionRows, BackBar, Body, Button, Heading, Notice, Photo, RecipeRow, Screen, Tap, Title, useBack } from './kit';
import { OrderDisclosure, OrderWrite, PaperRow } from './OrderKit';
import { OrderOutcome } from './OrderOutcome';
import { OrderPayments } from './OrderPayments';
import { OrderReceiptScreen } from './OrderReceiptScreen';
import { PendingOrder } from './OrdersScreen';
import { color, space, TARGET, type } from './theme';
import { useImage } from './useImage';

type Panel = 'correction' | 'advance' | 'deposit' | 'delivery' | 'cancel' | 'payments' | 'receipt';

export function OrderDetail({ api, order, onBack, recovered, backLabel = 'Pedidos', onAgenda }: {
  api: SessionApi; order: OrderRecord; onBack: () => void; recovered: boolean; backLabel?: string; onAgenda: () => void;
}) {
  const [now] = useState(() => new Date());
  const [mode, setMode] = useState<Panel | null>(null);
  const [reason, setReason] = useState('');
  const [target, setTarget] = useState<OrderState | null>(null);
  const [busy, setBusy] = useState(false);
  const writing = useRef(false);
  const state = order.state;
  const next = nextOrderState(state, order.modality);
  const earlier = correctionStates(state, order.modality);
  const shift = api.orderData?.shifts.find(({ id }) => id === order.shiftId)?.label;
  const client = api.quoteData?.clients.find(({ id }) => id === order.clientId);
  const model = api.catalog?.models.find(({ id }) => id === order.modelId);
  const photo = useImage(api, model?.photoKey);
  const payments = (api.orderData?.payments ?? []).filter(({ orderId }) => orderId === order.id);
  const { paid, balance } = paymentSummary(order.totalCents, payments);
  const needsAdvance = state === 'pendiente_anticipo' && paid <= 0n;
  const nextLabel = next === 'entregado' ? 'Marcar entregado'
    : needsAdvance ? 'Anotar anticipo' : state === 'en_produccion' && order.modality === 'envio' ? 'Marcar en espera de envío' : NEXT_ACTION[state];
  const locked = busy || !api.ordersEnabled;
  const balanceLabel = balance < 0n ? 'Pagado de más' : balance === 0n ? 'Liquidado' : 'Saldo';
  const deliveryDay = formatShopDate(order.deliveryDate, now);
  const timing = [deliveryDay, shift, order.deliveryTime].filter(Boolean).join(' · ');
  const address = order.modality === 'envio' && typeof order.fields.address === 'string' && order.fields.address !== '' ? order.fields.address : null;
  const correctable = api.ordersEnabled && earlier.length > 0;
  const cancelable = api.ordersEnabled && state !== 'entregado' && state !== 'cancelado';

  const setSaving = (value: boolean) => {
    writing.current = value;
    setBusy(value);
  };
  const showPanel = (panel: Panel | null) => {
    api.setMessage('');
    setMode(panel);
    setReason('');
    setTarget(null);
  };
  const closePanel = () => showPanel(null);
  const select = (panel: Panel) => { if (!writing.current) showPanel(panel); };
  const back = () => {
    if (writing.current) return;
    if (mode) closePanel();
    else onBack();
  };
  useBack(back, api.phase === 'lista' && mode !== 'receipt');

  const run = async (action: () => Promise<boolean | null>) => {
    if (writing.current || !api.ordersEnabled) return;
    setSaving(true);
    try {
      if (await action()) {
        if (mode === 'delivery') {
          successHaptic();
          playSound('agua');
        }
        closePanel();
      }
    } finally {
      setSaving(false);
    }
  };
  const move = (to: OrderState, options: Parameters<typeof moveOrder>[3] = {}) => run(() => api.change((deps) => moveOrder(deps, order, to, options)));
  const goNext = () => {
    if (!next || writing.current) return;
    if (next === 'entregado') select('delivery');
    else if (needsAdvance) select('deposit');
    else {
      closePanel();
      void move(next, { hasAdvance: paid > 0n });
    }
  };
  const receiptRow = <ActionRow label="Comprobante del pedido" disabled={busy} onPress={() => select('receipt')} />;
  const correctionRow = correctable && <ActionRow label="Volver a un estado anterior" disabled={busy} onPress={() => select('correction')} />;
  const cancelRow = cancelable && <ActionRow label="Cancelar pedido" tone="danger" disabled={busy} onPress={() => select('cancel')} />;
  if (mode === 'receipt') return <OrderReceiptScreen api={api} order={order} onBack={closePanel} />;
  const deliverySummary = <>
    <Body>{timing}</Body>
    {address && <Body muted>{address}</Body>}
    <OrderDisclosure label={order.modality === 'envio' ? 'Datos del envío' : 'Datos de recolección'}>
      {typeof order.fields.addressRefs === 'string' && order.fields.addressRefs !== '' && <Body muted>{order.fields.addressRefs}</Body>}
      {typeof order.fields.recipientName === 'string' && order.fields.recipientName !== '' && <Body>Recibe {order.fields.recipientName}</Body>}
      {typeof order.fields.cardMessage === 'string' && order.fields.cardMessage !== '' && <Body muted>Tarjeta · {order.fields.cardMessage}</Body>}
      <Button compact variant="quiet" label="Ver en agenda" disabled={busy} onPress={() => { if (!writing.current) onAgenda(); }} />
    </OrderDisclosure>
  </>;

  return (
    <View style={styles.root}>
      <BackBar label={mode ? 'Pedido' : backLabel} onPress={back} />
      <Screen contentStyle={styles.content}>
        <View style={styles.group}>
          <Title>{order.description}</Title>
          {/* #204, alternative B: «Práctica» is one more word of the line, with no pill. */}
          <Body muted>{[client?.name, order.folio, order.practice ? 'Práctica' : null].filter(Boolean).join(' · ')}</Body>
          <Photo uri={photo} fallback={bouquetFor(order.modelId ?? order.description)} height={78} />
        </View>
        {recovered && <Notice tone="warn">Tu socia ya había convertido esta cotización. Usa el folio que quedó en la cuenta.</Notice>}
        <PendingOrder order={order} onRetry={() => { if (!writing.current) void api.sync(); }} />
        {!api.ordersEnabled && <Notice>{ORDERS_PAUSED}</Notice>}
        {order.folioReview && <Notice tone="warn">Confirma el folio {order.folio} con tu cliente.</Notice>}
        <View style={styles.stateRow}>
          <Heading>{orderLabel(state, order.modality)}</Heading>
          {next && nextLabel && mode !== 'delivery' && mode !== 'deposit' && <Button compact variant="quiet" label={nextLabel} onPress={goNext} disabled={locked} />}
        </View>
        {mode === 'delivery' && <View style={styles.group}>
          {deliverySummary}
          <OrderOutcome api={api} order={order} mode="delivery" busy={locked} run={(action) => void run(action)} onBack={back} />
        </View>}
        {!mode && api.message !== '' && <Notice tone="error">{api.message}</Notice>}

        <View style={styles.group}>
          <Body muted>{balanceLabel}</Body>
          <Text style={type.bigPrice}>{formatMoney(balance < 0n ? -balance : balance)}</Text>
          <Body muted>Pagado {formatMoney(paid)} de {formatMoney(order.totalCents)}</Body>
        </View>
        {mode === 'payments' || mode === 'deposit'
          ? <OrderPayments key={mode} api={api} order={order} payments={payments} advance={mode === 'deposit'}
            onBack={back} onPaymentSaved={closePanel} onSavingChange={setSaving} />
          : <Tap wide instant expanded={false} accessibilityLabel="Anotar pago" disabled={locked}
            style={styles.actionRow} onPress={() => select('payments')}>
            <Text style={type.strong}>Anotar pago</Text>
            <Text style={styles.actionSign} aria-hidden>+</Text>
          </Tap>}
        {needsAdvance && api.ordersEnabled && (mode === 'advance' ? <View style={styles.panel}>
          <Heading>Continuar sin anticipo</Heading>
          <OrderWrite plainLabel label="¿Por qué confirmas sin anticipo?" multiline editable={!busy} value={reason} onChangeText={setReason} />
          <Button variant="quiet" label="Confirmar pedido" disabled={busy || !reason.trim()} onPress={() => void move('confirmado', { advanceReason: reason })} />
          {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
          <Button variant="quiet" label="Volver al pedido" disabled={busy} onPress={back} />
        </View> : <Button variant="quiet" label="Continuar sin anticipo" disabled={busy} onPress={() => select('advance')} />)}

        {mode !== 'delivery' && <View style={styles.group}>{deliverySummary}</View>}

        <OrderMovements order={order} payments={payments} author={api.session?.author} />
        <OrderDisclosure label="Receta del ramo">
          {/* #204, alternative A: rows on the cream with a thin line above each one; the first footer row closes them. */}
          <View>
            {order.lines.map((line, index) => <RecipeRow key={index} plain
              name={line.type === 'material' ? line.name : line.label}
              detail={line.type === 'material' ? line.qty + ' · ' + (line.measure === 'paquete' ? 'paquete' : line.recipeUnit) : formatMoney(line.amountCents)}
              stepper={null} note={line.type === 'material' ? line.note : undefined} />)}
          </View>
        </OrderDisclosure>

        {/* #204, footer round (C, chosen by Ignacio on 9 Dec 2026): the footer actions are house rows, red for what
            cancels, and each one opens its panel where it was. */}
        {mode === 'correction' && correctable ? <>
          <ActionRows>{receiptRow}</ActionRows>
          <View style={styles.panel}>
            <Heading>Volver a un estado anterior</Heading>
            <View accessibilityRole="radiogroup" accessibilityLabel="Estado anterior">
              {earlier.map((item) => <PaperRow key={item} plain selected={target === item} label={orderLabel(item, order.modality)}
                disabled={busy} onPress={() => setTarget(item)} />)}
            </View>
            <OrderWrite plainLabel label="Motivo del cambio" multiline editable={!busy} value={reason} onChangeText={setReason} />
            <Button variant="quiet" label="Guardar cambio" disabled={busy || !target || !reason.trim()}
              onPress={() => { if (target) void move(target, { reason }); }} />
            {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
            <Button variant="quiet" label="Volver al pedido" disabled={busy} onPress={back} />
          </View>
          <ActionRows>{cancelRow}</ActionRows>
        </> : mode === 'cancel' && cancelable ? <>
          <ActionRows>{receiptRow}{correctionRow}</ActionRows>
          <OrderOutcome api={api} order={order} mode="cancel" busy={locked} run={(action) => void run(action)} onBack={back} />
        </> : <ActionRows>{receiptRow}{correctionRow}{cancelRow}</ActionRows>}
      </Screen>
    </View>
  );
}

function OrderMovements({ order, payments, author }: { order: OrderRecord; payments: Payment[]; author?: string | null }) {
  const [expanded, setExpanded] = useState(false);
  const [now] = useState(() => new Date());
  const movements = [
    { id: 'created', at: order.createdAt, title: 'Pedido guardado', detail: agendaDateTime(order.createdAt), note: null },
    ...order.stateHistory.map((change, index) => ({
      id: 'state-' + index, at: change.at, title: orderLabel(change.to, order.modality),
      detail: agendaDateTime(change.at) + (change.by === author ? ' · Lo cambiaste tú' : ' · Lo cambió tu socia'),
      note: change.reason,
    })),
    ...deliveriesOf(order.fields).map((delivery, index) => ({
      id: 'delivery-' + index, at: delivery.deliveryCapturedAt, title: 'Entrega · ' + agendaDateTime(delivery.deliveredAt),
      detail: [delivery.receiverName, delivery.receiverRelation, delivery.deliveryCapturedBy === author ? 'La anotaste tú' : 'La anotó tu socia'].filter(Boolean).join(' · '),
      note: null,
    })),
    ...payments.map((payment) => ({
      id: 'payment-' + payment.id, at: payment.createdAt,
      title: (payment.reverses ? 'Pago anulado' : 'Pago') + ' · ' + formatMoney(payment.amountCents),
      detail: [formatShopDate(payment.effectiveDate, now), PAYMENT_NAMES[payment.method], payment.createdBy === author ? 'Lo anotaste tú' : 'Lo anotó tu socia'].join(' · '),
      note: payment.note,
    })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const long = movements.length > 4;
  const visible = long && !expanded ? movements.slice(0, 3) : movements;
  return <View style={styles.group}>
    <Heading>Historial del pedido</Heading>
    {visible.map((entry) => <View key={entry.id} style={styles.entry}>
      <Body>{entry.title}</Body>
      <Body muted>{entry.detail}</Body>
      {entry.note && <Body muted>{entry.note}</Body>}
    </View>)}
    {order.state === 'cancelado' && typeof order.fields.cancelNote === 'string' && <Body muted>{order.fields.cancelNote}</Body>}
    {long && <Button compact variant="quiet" label={expanded ? 'Ver menos' : 'Ver los ' + movements.length + ' movimientos'}
      onPress={() => setExpanded(!expanded)} />}
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.cream },
  content: { gap: space.sm },
  group: { gap: space.xs },
  stateRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.xs },
  actionRow: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderBottomWidth: 1, borderColor: color.line, paddingHorizontal: space.xs },
  actionSign: { ...type.heading, color: color.goldText },
  panel: { gap: space.sm },
  entry: { gap: space.xs },
});
