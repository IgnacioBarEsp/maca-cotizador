import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NOTE_MAX, SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { type PaymentMethod } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { formatMoney, formatShopDateTime } from '../catalog/format';
import { PAYMENT_NAMES } from '../order/payments';
import type { OrderRecord, OrderSource } from '../order/repository';
import { canRegisterStoreSale, continueStoreSale, recoverableStoreSales, registerStoreSale } from '../order/storeSale';
import { successHaptic } from '../platform/haptics';
import { playSound } from '../platform/sounds';
import { stageDetail } from '../order/stage';
import type { SessionApi } from '../shell/useSession';
import { ActionRow, BackBar, BackCopy, Body, Button, ConfirmWindow, Notice, Screen, Tap, Title, useBack } from './kit';
import { OrderDisclosure, OrderPaymentMethods, OrderWrite } from './OrderKit';
import { color, space, TARGET, type } from './theme';

export function StoreSale({ api, source, orderId, backLabel, onBack, onFinished }: {
  api: SessionApi; source: Extract<OrderSource, { kind: 'counter' }>; orderId: string; backLabel: string;
  onBack: () => void; onFinished: (order: OrderRecord, notice?: string) => void;
}) {
  const { finalPriceCents: total, title } = source.draft;
  const backControl = useRef<View>(null);
  const methodControl = useRef<View>(null);
  const saving = useRef(false);
  const [busy, setBusy] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [section, setSection] = useState<'methods' | 'note' | null>(null);
  const [newSale, setNewSale] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>('efectivo');
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const book = api.orderData;
  const recorded = book?.orders.find((order) => order.id === orderId && order.quoteId === source.id);
  const candidates = recorded
    ? [{ order: recorded, payment: book?.payments.find((payment) => payment.orderId === recorded.id) }]
    : !newSale && book ? recoverableStoreSales(source.draft, book.orders, book.payments, book.openStoreSales ?? [], localDate(new Date())) : [];
  const toggle = (next: NonNullable<typeof section>) => setSection((current) => current === next ? null : next);
  const closeMethods = () => {
    setSection(null);
    methodControl.current?.focus();
  };

  const leave = () => {
    api.setMessage('');
    onBack();
  };
  const closeConfirm = () => {
    setConfirmLeave(false);
    backControl.current?.focus();
  };
  const back = () => {
    if (saving.current) return;
    if (confirmLeave) closeConfirm();
    else if (recorded) {
      api.setMessage('');
      onFinished(recorded);
    } else if (method !== 'efectivo' || name.trim() || note.trim()) setConfirmLeave(true);
    else leave();
  };
  useBack(back, api.phase === 'lista');

  const save = async (previous?: OrderRecord) => {
    if (saving.current || !api.ordersEnabled || (!previous && !canRegisterStoreSale(total))) return;
    saving.current = true;
    setBusy(true);
    setConfirmLeave(false);
    try {
      const order = await api.change((deps) => previous ? continueStoreSale(deps, previous)
        : registerStoreSale(deps, orderId, source, { method, name, note }));
      if (order) {
        successHaptic();
        playSound('liston');
        onFinished(order, 'Venta registrada. Pagada y entregada.');
      }
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  return <View style={styles.root}>
    <BackBar label={backLabel} onPress={back} controlRef={backControl} />
    <ConfirmWindow open={confirmLeave} anchor={() => backControl.current} label="¿Salir sin guardar esta venta?"
      disabled={busy} raised={<BackCopy label={backLabel} />} onClose={closeConfirm}
      choices={[{ label: 'Descartar la venta', danger: true, onPress: leave }, { label: 'Seguir aquí', onPress: () => undefined }]} />
    <Screen contentStyle={styles.content}>
      <View>
        <Title>Venta en tienda</Title>
        <Body muted>{title}</Body>
      </View>
      {!api.ordersEnabled && <Notice>{ORDERS_PAUSED}</Notice>}
      {candidates.length > 0 ? <>
        {candidates.map(({ order, payment }) => <View key={order.id}>
          <Body>{order.folio} · {stageDetail(order.state)}</Body>
          <Body muted>{formatShopDateTime(order.createdAt, new Date())}</Body>
          {payment && <Body muted>{formatMoney(payment.amountCents)} · {PAYMENT_NAMES[payment.method]}</Body>}
          <ActionRow label={busy ? 'Guardando…' : 'Continuar la venta anterior'}
            accessibilityLabel={busy ? 'Guardando…' : candidates.length > 1 ? 'Continuar la venta anterior · ' + order.folio : undefined}
            disabled={busy || !api.ordersEnabled} onPress={() => void save(order)} />
        </View>)}
        {!recorded && <ActionRow label="Venta nueva" tone="blue" disabled={busy} onPress={() => {
          api.setMessage('');
          setNewSale(true);
        }} />}
      </> : <>
        <View>
          <Body muted>Total</Body>
          <Text style={type.bigPrice}>{total === null ? 'Sin precio' : formatMoney(total)}</Text>
        </View>
        <View style={styles.row}>
          <Body>Pago recibido</Body>
          <Body>Todo</Body>
        </View>
        <Tap ref={methodControl} wide instant disabled={busy} expanded={section === 'methods'} style={styles.row}
          accessibilityLabel={`Forma de pago: ${PAYMENT_NAMES[method]}`} onPress={() => toggle('methods')}>
          <Body>Forma de pago</Body>
          <Text style={styles.method}>{PAYMENT_NAMES[method]}</Text>
        </Tap>
        {section === 'methods' && <OrderPaymentMethods value={method} onChange={setMethod} onClose={closeMethods} disabled={busy} />}
        <View style={styles.row}>
          <Body>Entrega</Body>
          <Body>Ya entregado</Body>
        </View>
        <OrderDisclosure label="Agregar nombre o nota de pago" inkSign expanded={section === 'note'} onToggle={() => toggle('note')}>
          <OrderWrite plainLabel label="Nombre de quien recibe" emphasis="name" maxLength={SHORT_TEXT_MAX}
            editable={!busy} value={name} onChangeText={setName} />
          <OrderWrite plainLabel label="Nota del pago" multiline maxLength={NOTE_MAX} editable={!busy} value={note} onChangeText={setNote} />
        </OrderDisclosure>
        <Button variant="filled" wrapLabel label={busy ? 'Guardando…' : 'Registrar venta pagada y entregada'}
          disabled={busy || !api.ordersEnabled || !canRegisterStoreSale(total)} onPress={() => void save()} />
      </>}
      {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
    </Screen>
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.cream },
  content: { gap: space.sm },
  row: { minHeight: TARGET, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', columnGap: space.md },
  method: { ...type.body, color: color.ink, textDecorationLine: 'underline' },
});
