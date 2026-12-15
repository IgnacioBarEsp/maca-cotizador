import { useRef, useState } from 'react';
import { useNavigation, usePreventRemove } from '@react-navigation/native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { NOTE_MAX, SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { PAYMENT_METHODS, type PaymentMethod } from '../../../shared/src/domain/order';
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
import { useBack } from './kit';
import { ActionFooter } from './system/ActionFooter';
import { Amount } from './system/AmountText';
import { SystemButton } from './system/Button';
import { Chip } from './system/Chips';
import { ConfirmSheet } from './system/ConfirmSheet';
import { Notice } from './system/Notice';
import { Paper } from './system/Paper';
import { useSystem } from './system/SystemProvider';
import { SystemField } from './system/TextField';
import { TopBar as BackBar } from './system/TopBar';
import { spacing } from './system/tokens';

export function StoreSale({ api, source, orderId, backLabel, onBack, onFinished }: {
  api: SessionApi; source: Extract<OrderSource, { kind: 'counter' }>; orderId: string; backLabel: string;
  onBack: () => void; onFinished: (order: OrderRecord, notice?: string) => void;
}) {
  const { c, t } = useSystem();
  const navigation = useNavigation();
  const { finalPriceCents: total, title } = source.draft;
  const figure = total === null ? null : formatMoney(total);
  const backControl = useRef<View>(null);
  const saving = useRef(false);
  const canLeave = useRef(false);
  const [busy, setBusy] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [newSale, setNewSale] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>('efectivo');
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const book = api.orderData;
  const recorded = book?.orders.find((order) => order.id === orderId && order.quoteId === source.id);
  const candidates = recorded
    ? [{ order: recorded, payment: book?.payments.find((payment) => payment.orderId === recorded.id) }]
    : !newSale && book ? recoverableStoreSales(source.draft, book.orders, book.payments, book.openStoreSales ?? [], localDate(new Date())) : [];
  const dirty = method !== 'efectivo' || Boolean(name.trim() || note.trim());
  const validPrice = canRegisterStoreSale(total);

  const leave = () => {
    api.setMessage('');
    canLeave.current = true;
    onBack();
  };
  const finish = (order: OrderRecord, notice?: string) => {
    canLeave.current = true;
    onFinished(order, notice);
  };
  const back = () => {
    if (saving.current) return;
    if (confirmLeave) setConfirmLeave(false);
    else if (recorded) {
      api.setMessage('');
      finish(recorded);
    } else if (dirty) setConfirmLeave(true);
    else leave();
  };
  useBack(back, api.phase === 'lista');
  usePreventRemove(busy || dirty || Boolean(recorded), ({ data }) => {
    if (canLeave.current) navigation.dispatch(data.action);
    else back();
  });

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
        finish(order, 'Venta registrada. Pagada y entregada.');
      }
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  return <Paper style={styles.root}>
    <BackBar backLabel={backLabel} onBack={back} backRef={backControl} />
    <ScrollView style={styles.root} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.group}>
        <Text accessibilityRole="header" style={[t.screenTitle, { color: c.ink }]}>Venta en tienda</Text>
        <Text style={[t.bouquetName, { color: c.ink }]}>{title}</Text>
      </View>
      {candidates.length > 0 ? <>
        {!api.ordersEnabled && <Notice tone="ocre" text={ORDERS_PAUSED} />}
        {candidates.map(({ order, payment }) => <View key={order.id} style={styles.group}>
          <Text style={[t.rowTitle, { color: c.ink }]}>{order.folio} · {stageDetail(order.state)}</Text>
          <Text style={[t.meta, { color: c.meta }]}>{formatShopDateTime(order.createdAt, new Date())}</Text>
          {payment && <Text style={[t.meta, { color: c.meta }]}>
            <Amount>{formatMoney(payment.amountCents)}</Amount> · {PAYMENT_NAMES[payment.method]}
          </Text>}
          <SystemButton level="terciario" inline label={busy ? 'Guardando…' : 'Continuar la venta anterior'}
            accessibilityLabel={!busy && candidates.length > 1 ? 'Continuar la venta anterior · ' + order.folio : undefined}
            disabled={busy || !api.ordersEnabled} onPress={() => save(order)} />
        </View>)}
        {!recorded && <SystemButton level="terciario" inline label="Venta nueva" disabled={busy} onPress={() => {
          api.setMessage('');
          setNewSale(true);
        }} />}
        {api.message !== '' && <Notice tone="terracota" text={api.message} />}
      </> : <>
        <View style={styles.group}>
          <Text style={[t.label, { color: c.meta }]}>Total</Text>
          {figure === null ? <Text style={[t.body, { color: c.meta }]}>Sin precio</Text>
            : <Text style={[t.hero, t.money, { color: c.figure }]}>{figure}</Text>}
          <Text style={[t.body, { color: c.ink }]}>Pago recibido completo · Ya entregado</Text>
        </View>
        <View style={styles.group}>
          <Text style={[t.label, { color: c.meta }]}>Forma de pago</Text>
          <View accessibilityRole="radiogroup" accessibilityLabel="Forma de pago" style={styles.methods}>
            {PAYMENT_METHODS.map((item) => <Chip key={item} role="radio" label={PAYMENT_NAMES[item]}
              selected={method === item} disabled={busy} onPress={() => setMethod(item)} />)}
          </View>
        </View>
        <SystemField label="Nombre de quien recibe (opcional)" maxLength={SHORT_TEXT_MAX}
          editable={!busy} value={name} onChangeText={setName} />
        <SystemField label="Nota del pago (opcional)" multiline maxLength={NOTE_MAX}
          editable={!busy} value={note} onChangeText={setNote} />
      </>}
    </ScrollView>
    {candidates.length === 0 && <>
      {api.message !== '' && <View style={styles.feedback}><Notice tone="terracota" text={api.message} /></View>}
      <ActionFooter action={{
        label: 'Registrar venta', busy, busyLabel: 'Guardando…', disabled: !api.ordersEnabled || !validPrice,
        reason: !api.ordersEnabled ? ORDERS_PAUSED : !validPrice ? 'Revisa el precio de la venta.' : undefined,
        onPress: () => save(),
      }} />
    </>}
    <ConfirmSheet open={confirmLeave} question="¿Salir sin guardar esta venta?"
      consequence="Se pierden los cambios de esta venta." confirmLabel="Descartar la venta"
      onConfirm={leave} onCancel={() => setConfirmLeave(false)} onClosed={() => backControl.current?.focus()} busy={busy} />
  </Paper>;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', gap: spacing.s16, padding: spacing.page },
  group: { gap: spacing.s4 },
  methods: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 },
  feedback: { paddingHorizontal: spacing.page, paddingBottom: spacing.s8 },
});
