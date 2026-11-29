import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { correctionStates, nextOrderState, orderLabel, type OrderState } from '../../../shared/src/domain/order';
import { formatMoney } from '../catalog/format';
import type { OrderRecord } from '../order/repository';
import { paymentSummary } from '../order/payments';
import { moveOrder, NEXT_ACTION } from '../order/state';
import { successHaptic } from '../platform/haptics';
import type { SessionApi } from '../shell/useSession';
import { AmountPanel, BackBar, Body, Button, Card, Eyebrow, Field, Heading, Notice, RecipeRow, Screen, Title, styles as kit, useBack } from './kit';
import { OrderStatus, PendingOrder } from './OrdersScreen';
import { OrderOutcome } from './OrderOutcome';
import { BalancePanel, OrderPayments } from './OrderPayments';
import { OrderReceiptScreen } from './OrderReceiptScreen';
import { color, space } from './theme';

export function OrderDetail({ api, order, onBack, recovered }: {
  api: SessionApi; order: OrderRecord; onBack: () => void; recovered: boolean;
}) {
  const [mode, setMode] = useState<'correction' | 'advance' | 'delivery' | 'cancel' | 'payments' | 'receipt' | null>(null);
  const [reason, setReason] = useState('');
  const [target, setTarget] = useState<OrderState | null>(null);
  const [busy, setBusy] = useState(false);
  const state = order.state;
  const next = nextOrderState(state, order.modality);
  const earlier = correctionStates(state, order.modality);
  const shift = api.orderData?.shifts.find(({ id }) => id === order.shiftId)?.label;
  const client = api.quoteData?.clients.find(({ id }) => id === order.clientId);
  const payments = (api.orderData?.payments ?? []).filter((payment) => payment.orderId === order.id);
  const hasAdvance = paymentSummary(order.totalCents, payments).paid > 0;
  const closePanel = () => { setMode(null); setReason(''); setTarget(null); api.setMessage(''); };
  const back = () => { if (!busy) mode ? closePanel() : onBack(); };
  useBack(back, api.phase === 'lista' && mode !== 'receipt');
  const run = async (action: () => Promise<boolean | null>) => {
    if (busy) return;
    setBusy(true);
    try {
      if (await action()) {
        if (mode === 'delivery') successHaptic();
        closePanel();
      }
    } finally {
      setBusy(false);
    }
  };
  const move = (to: OrderState, options: Parameters<typeof moveOrder>[3] = {}) => run(() => api.change((deps) => moveOrder(deps, order, to, options)));
  const nextLabel = next === 'entregado' ? 'Marcar entregado'
    : state === 'en_produccion' && order.modality === 'envio' ? 'Marcar en espera de envío' : NEXT_ACTION[state];
  const goNext = () => {
    if (!next) return;
    if (next === 'entregado') setMode('delivery');
    else if (state === 'pendiente_anticipo' && !hasAdvance) setMode('advance');
    else if (state === 'pendiente_anticipo') void move(next, { hasAdvance });
    else void move(next);
  };

  if (mode === 'receipt') return <OrderReceiptScreen api={api} order={order} onBack={closePanel} />;

  return (
    <View style={styles.root}>
      <BackBar label="Pedidos" onPress={back} />
      <Screen>
        {recovered && <Notice tone="warn">Tu socia ya había convertido esta cotización. Aquí está el pedido que quedó en la cuenta.</Notice>}
        <Eyebrow>{order.folio}</Eyebrow>
        <Title>{order.description}</Title>
        <OrderStatus order={order} />
        <PendingOrder order={order} onRetry={() => void api.sync()} />
        {order.folioReview && <Notice tone="warn">Confirma con tu cliente el folio {order.folio}.</Notice>}
        <Card>
          <Heading>{order.modality === 'envio' ? 'Envío' : 'Recogen en tienda'}</Heading>
          <Body>{[order.deliveryDate, shift, order.deliveryTime].filter(Boolean).join(' · ')}</Body>
          {client && <Body>{client.name}</Body>}
          {typeof order.fields.address === 'string' && <Body>{order.fields.address}</Body>}
          {typeof order.fields.addressRefs === 'string' && <Body muted>{order.fields.addressRefs}</Body>}
          {typeof order.fields.recipientName === 'string' && <Body muted>Recibe {order.fields.recipientName}</Body>}
          {typeof order.fields.cardMessage === 'string' && <Body muted>Tarjeta · {order.fields.cardMessage}</Body>}
          <AmountPanel label="Total" amount={formatMoney(order.totalCents)} />
          {!mode && <BalancePanel total={order.totalCents} payments={payments} />}
        </Card>
        {!mode && next && nextLabel && <Button label={nextLabel} onPress={goNext} disabled={busy} />}
        {!mode && earlier.length > 0 && <Button variant="quiet" label="Volver a un estado anterior" onPress={() => setMode('correction')} />}
        {!mode && state !== 'entregado' && state !== 'cancelado' && <Button variant="quiet" label="Cancelar pedido" onPress={() => setMode('cancel')} />}
        {!mode && <Button variant="quiet" label="Anotar pago" onPress={() => setMode('payments')} />}
        {!mode && <Button variant="quiet" label="Comprobante del pedido" onPress={() => setMode('receipt')} />}
        {(mode === 'delivery' || mode === 'cancel') && <OrderOutcome api={api} order={order} mode={mode} busy={busy} run={(action) => void run(action)} onBack={closePanel} />}
        {mode === 'advance' && <Card>
          <Heading>Confirmar sin anticipo</Heading>
          <Button compact variant="quiet" label="Anotar anticipo" onPress={() => setMode('payments')} />
          <Field label="¿Por qué confirmas sin anticipo?" value={reason} onChangeText={setReason} />
          <Button label="Confirmar pedido" disabled={busy || !reason.trim()} onPress={() => void move('confirmado', { advanceReason: reason })} />
          <Button variant="quiet" label="Volver" onPress={closePanel} disabled={busy} />
        </Card>}
        {mode === 'payments' && <OrderPayments api={api} order={order} payments={payments} onBack={closePanel} onSaved={closePanel} />}
        {mode === 'correction' && <Card>
          <Heading>Volver a un estado anterior</Heading>
          {earlier.map((item) => <Button key={item} compact variant={target === item ? 'secondary' : 'quiet'} label={orderLabel(item, order.modality)} onPress={() => setTarget(item)} />)}
          <Field label="Motivo del cambio" value={reason} onChangeText={setReason} />
          <Button label="Guardar cambio" disabled={busy || !target || !reason.trim()} onPress={() => { if (target) void move(target, { reason }); }} />
          <Button variant="quiet" label="Volver" onPress={closePanel} disabled={busy} />
        </Card>}
        {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
        <Heading>Seguimiento</Heading>
        <Card>
          <Body muted>{new Date(order.createdAt).toLocaleString('es-MX', { timeZone: 'America/Mexico_City', dateStyle: 'short', timeStyle: 'short' })} · Pedido guardado</Body>
          {order.stateHistory.map((change, index) => (
            <View style={styles.entry} key={index}>
              <Body>{orderLabel(change.to, order.modality)}</Body>
              <Body muted>{new Date(change.at).toLocaleString('es-MX', { timeZone: 'America/Mexico_City', dateStyle: 'short', timeStyle: 'short' })} · {change.by === api.session?.author ? 'Lo cambiaste tú' : 'Lo cambió tu socia'}</Body>
              {change.reason && <Body muted>{change.reason}</Body>}
            </View>
          ))}
          {typeof order.fields.deliveredAt === 'string' && <Body muted>Entrega · {new Date(order.fields.deliveredAt).toLocaleString('es-MX', { timeZone: 'America/Mexico_City' })}</Body>}
          {state === 'cancelado' && typeof order.fields.cancelNote === 'string' && <Body muted>{order.fields.cancelNote}</Body>}
        </Card>
        <Heading>Receta del ramo</Heading>
        <Card style={kit.recipeCard}>
          {order.lines.map((line, index) => <RecipeRow key={index} first={index === 0}
            name={line.type === 'material' ? line.name : line.label}
            detail={line.type === 'material' ? line.qty + ' · ' + (line.measure === 'paquete' ? 'paquete' : line.recipeUnit) : formatMoney(line.amountCents)}
            stepper={null}
            note={line.type === 'material' ? line.note : undefined} />)}
        </Card>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.cream },
  entry: { borderTopWidth: 1, borderTopColor: color.line, paddingTop: space.sm, gap: space.xs },
});
