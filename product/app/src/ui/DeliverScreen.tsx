// Paso 12 (#416, F4): entregar. Anota el cobro y la entrega desde la misma pantalla.
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { usePreventRemove } from '@react-navigation/native';
import { PAYMENT_METHODS, type PaymentMethod } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { formatMoney, formatShopClockTime } from '../catalog/format';
import { handOver } from '../order/advance';
import { PAYMENT_NAMES, paymentSummary } from '../order/payments';
import type { OrderRecord } from '../order/repository';
import { shopInstant, shopTime } from '../order/state';
import { successHaptic } from '../platform/haptics';
import { playSound } from '../platform/sounds';
import type { SessionApi } from '../shell/useSession';
import { useBack } from './kit';
import { clockHint, parseClock } from './orderReserveView';
import { receiverChoices } from '../order/stage';
import { screenMessage, StaleViewNotice } from './StaleViewNotice';
import { ActionFooter } from './system/ActionFooter';
import { SystemButton } from './system/Button';
import { dayTitle } from './system/calendar';
import { DayChips } from './system/CalendarPicker';
import { Chip, Segmented } from './system/Chips';
import { Notice } from './system/Notice';
import { useSystem } from './system/SystemProvider';
import { SystemField } from './system/TextField';
import { TopBar } from './system/TopBar';
import { spacing } from './system/tokens';

const ANSWERS = [{ value: 'si', label: 'Ya lo recibí' }, { value: 'no', label: 'Todavía no' }] as const;
const OTHER = 'Otra persona';

export function DeliverScreen({ api, order, backLabel, onBack, onSavingChange, onDelivered }: {
  api: SessionApi; order: OrderRecord; backLabel: string; onBack: () => void;
  onSavingChange?: (saving: boolean) => void; onDelivered: () => void;
}) {
  const { c, t } = useSystem();
  const [received, setReceived] = useState<'si' | 'no' | null>(null);
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [who, setWho] = useState<string | null>(null);
  const [other, setOther] = useState('');
  // Sin tocar «Cambiar», la entrega es ahora: la hora se lee al guardar y no al abrir la pantalla.
  const [when, setWhen] = useState<{ date: string; time: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const leave = useRef(false);
  const delivered = useRef(onDelivered);
  delivered.current = onDelivered;
  const now = new Date();
  const today = localDate(now);
  const client = api.quoteData?.clients.find(({ id }) => id === order.clientId);
  const { balance } = paymentSummary(order.totalCents, (api.orderData?.payments ?? []).filter(({ orderId }) => orderId === order.id));
  const stale = api.viewStale === true;
  const owes = !stale && balance > 0n;
  const recipient = typeof order.fields.recipientName === 'string' && !order.fields.anonymizedAt ? order.fields.recipientName.trim() : '';
  const choices = receiverChoices(order.modality, recipient || (order.modality === 'recoleccion' ? client?.name ?? null : null));
  const time = when ? parseClock(when.time) : null;
  const instant = when && time ? shopInstant(when.date, time) : null;
  const reason = !api.ordersEnabled ? 'Los pedidos están en pausa'
    : stale ? 'Se activa al volver a leer el pedido'
    : owes && received === null ? '¿Ya te pagó lo que falta?'
    : owes && received === 'si' && !method ? 'Elige cómo pagó'
    : when && !time ? 'Escribe la hora, por ejemplo 5:30 pm'
    : when && (!instant || instant > now) ? 'Esa hora todavía no llega' : null;
  const back = () => { if (!saving.current) { api.setMessage(''); onBack(); } };
  useBack(back, api.phase === 'lista');
  usePreventRemove(busy, () => {});
  useEffect(() => {
    if (busy || !leave.current) return;
    leave.current = false;
    delivered.current();
  }, [busy]);

  const save = async () => {
    if (saving.current || reason) return;
    saving.current = true;
    onSavingChange?.(true);
    setBusy(true);
    const at = new Date();
    const typed = other.trim();
    const receiver = who === OTHER ? (typed ? { name: typed, relation: OTHER } : null) : choices.find(({ label }) => label === who)?.receiver ?? null;
    try {
      const done = await api.change((deps) => handOver(deps, order, {
        date: when?.date ?? localDate(at), time: time ?? shopTime(at), receiver,
        collected: owes && received === 'si' && method ? { balance, method } : null,
      }));
      if (done === 'payment-saved') {
        api.setMessage('El pago quedó anotado en este teléfono. No pude guardar la entrega. Revisa el pedido y vuelve a intentarlo.');
      } else if (done) {
        successHaptic();
        playSound('agua');
        leave.current = true;
      }
    } finally {
      saving.current = false;
      onSavingChange?.(false);
      setBusy(false);
    }
  };
  const problem = screenMessage(api.message);
  const footer = stale ? {} : owes && received !== 'si' ? { label: 'Falta', figure: formatMoney(balance), money: 'falta' as const }
    : { label: 'Pagado', figure: formatMoney(order.totalCents), money: 'pagado' as const };

  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <TopBar backLabel={backLabel} onBack={back} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.head}>
          <Text accessibilityRole="header" style={[t.screenTitle, { color: c.ink }]}>{owes ? `Cobra ${formatMoney(balance)}` : '¿Quién lo recibió?'}</Text>
          <Text style={[t.body, { color: c.meta }]}>{[order.description, client?.name].filter(Boolean).join(' · ')}</Text>
        </View>
        <StaleViewNotice api={api} label="Volver a leer el pedido" />
        {api.ordersEnabled ? null : <Notice tone="ocre" text={ORDERS_PAUSED} />}
        {owes ? (
          <>
            <Segmented label="Pago de lo que falta" options={ANSWERS} value={received} onChange={(answer) => { if (!busy) setReceived(answer); }} />
            {received === 'si' ? (
              <View style={styles.group}>
                <Text style={[t.label, { color: c.meta }]}>Cómo pagó</Text>
                <View accessibilityRole="radiogroup" accessibilityLabel="Cómo pagó" style={styles.chips}>
                  {PAYMENT_METHODS.map((item) => <Chip key={item} role="radio" label={PAYMENT_NAMES[item]} selected={method === item} disabled={busy} onPress={() => setMethod(item)} />)}
                </View>
              </View>
            ) : null}
            {received === 'no' ? <Text style={[t.body, { color: c.meta }]}>Se queda en «Por cobrar» hasta que lo anotes.</Text> : null}
          </>
        ) : null}
        <View style={styles.group}>
          <Text style={[t.label, { color: c.meta }]}>{owes ? '¿Quién lo recibió? (opcional)' : 'Opcional'}</Text>
          <View accessibilityRole="radiogroup" accessibilityLabel="¿Quién lo recibió?" style={styles.chips}>
            {choices.map(({ label }) => <Chip key={label} role="radio" label={label} selected={who === label} disabled={busy} onPress={() => setWho(who === label ? null : label)} />)}
          </View>
        </View>
        {who === OTHER ? <SystemField label="Su nombre" autoFocus value={other} editable={!busy} onChangeText={setOther} /> : null}
        {when ? (
          <View style={styles.group}>
            <Text style={[t.label, { color: c.meta }]}>Cuándo se entregó</Text>
            <DayChips value={when.date} today={today} onChange={(date) => setWhen({ ...when, date })} />
            <SystemField label="Hora" hint={clockHint(when.time)} value={when.time} editable={!busy} onChangeText={(value) => setWhen({ ...when, time: value })} />
          </View>
        ) : (
          <View style={styles.now}>
            <Text style={[t.body, styles.flex, { color: c.meta }]}>{`Se anota ahora: hoy, ${formatShopClockTime(shopTime(now))}`}</Text>
            <SystemButton level="terciario" inline label="Cambiar" accessibilityLabel="Cambiar cuándo se entregó" disabled={busy}
              onPress={() => setWhen({ date: today, time: formatShopClockTime(shopTime(new Date())) })} />
          </View>
        )}
        {when && when.date !== today ? <Text style={[t.meta, { color: c.meta }]}>{dayTitle(when.date)}</Text> : null}
      </ScrollView>
      {problem ? <View style={styles.problem}><Notice tone="terracota" text={problem} /></View> : null}
      <ActionFooter {...footer} action={{ label: 'Entregado', busy, busyLabel: 'Guardando…', disabled: busy || reason !== null, reason: reason ?? undefined, onPress: () => void save() }} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing.page, paddingBottom: spacing.s32, gap: spacing.page },
  head: { gap: spacing.s4 },
  group: { gap: spacing.s8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 },
  now: { flexDirection: 'row', alignItems: 'center', gap: spacing.s12 },
  problem: { paddingHorizontal: spacing.page, paddingTop: spacing.s8 },
});
