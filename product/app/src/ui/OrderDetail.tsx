import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { correctionStates, nextOrderState, orderLabel, type OrderState } from '../../../shared/src/domain/order';
import { formatMoney } from '../catalog/format';
import type { OrderRecord } from '../order/repository';
import { moveOrder, NEXT_ACTION } from '../order/state';
import type { SessionApi } from '../shell/useSession';
import { AmountPanel, BackBar, Body, Button, Card, Eyebrow, Field, Heading, Notice, RecipeRow, Screen, Title, styles as kit, useBack } from './kit';
import { OrderStatus, PendingOrder } from './OrdersScreen';
import { color, space } from './theme';

export function OrderDetail({ api, order, onBack, recovered }: {
  api: SessionApi; order: OrderRecord; onBack: () => void; recovered: boolean;
}) {
  const [mode, setMode] = useState<'correction' | 'advance' | null>(null);
  const [reason, setReason] = useState('');
  const [target, setTarget] = useState<OrderState | null>(null);
  const [busy, setBusy] = useState(false);
  const state = order.state;
  const next = nextOrderState(state, order.modality);
  const earlier = correctionStates(state, order.modality);
  const shift = api.orderData?.shifts.find(({ id }) => id === order.shiftId)?.label;
  const client = api.quoteData?.clients.find(({ id }) => id === order.clientId);
  const closePanel = () => { setMode(null); setReason(''); setTarget(null); api.setMessage(''); };
  const back = () => { if (!busy) mode ? closePanel() : onBack(); };
  useBack(back, api.phase === 'lista');
  const move = async (to: OrderState, options: Parameters<typeof moveOrder>[3] = {}) => {
    if (busy) return;
    setBusy(true);
    try {
      if (await api.change((deps) => moveOrder(deps, order, to, options))) closePanel();
    } finally {
      setBusy(false);
    }
  };
  const nextLabel = state === 'en_produccion' && order.modality === 'envio' ? 'Marcar en espera de envío' : NEXT_ACTION[state];
  const goNext = () => {
    if (!next) return;
    if (state === 'pendiente_anticipo') setMode('advance');
    else void move(next);
  };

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
        </Card>
        {!mode && next && next !== 'entregado' && nextLabel && <Button label={nextLabel} onPress={goNext} disabled={busy} />}
        {!mode && earlier.length > 0 && <Button variant="quiet" label="Volver a un estado anterior" onPress={() => setMode('correction')} />}
        {mode === 'advance' && <Card>
          <Heading>Confirmar sin anticipo</Heading>
          <Field label="¿Por qué confirmas sin anticipo?" value={reason} onChangeText={setReason} />
          <Button label="Confirmar pedido" disabled={busy || !reason.trim()} onPress={() => void move('confirmado', { advanceReason: reason })} />
          <Button variant="quiet" label="Volver" onPress={closePanel} disabled={busy} />
        </Card>}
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
