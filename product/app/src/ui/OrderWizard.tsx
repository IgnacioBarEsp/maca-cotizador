import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { DELIVERY_MODES, PAYMENT_METHODS, type PaymentMethod } from '../../../shared/src/domain/order';
import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { formatMoney, moneyInput, parseMoney } from '../catalog/format';
import { PAYMENT_NAMES, suggestedAdvance } from '../order/payments';
import { shiftHours } from '../order/agenda';
import { convertOrder, defaultDelivery, type DeliveryInput, type OrderRecord, type OrderSource } from '../order/repository';
import { successHaptic } from '../platform/haptics';
import type { SessionApi } from '../shell/useSession';
import { AmountPanel, BackBar, Body, Button, Card, Eyebrow, Notice, Row, Screen, Tap, Title, Toggle, useBack } from './kit';
import { GoldDrawing, GoldRibbon, OrderDisclosure, OrderWrite, PaperRow, PaperSegments } from './OrderKit';
import { color, fontAssets, radius, space, TARGET, type } from './theme';

const MODES = { recoleccion: 'Recoger', envio: 'Enviar' };
const STEPS = ['Entrega', 'Destinatario', 'Anticipo'] as const;
const HEADLINES = ['¿Cuándo lo entregas?', '¿Para quién son las flores?', 'Aparta el ramo'] as const;

export function OrderDepositFields({ deposit, onDeposit, total, advance, method, onMethod }: {
  deposit: string; onDeposit: (value: string) => void; total: number; advance: number;
  method: PaymentMethod; onMethod: (value: PaymentMethod) => void;
}) {
  return <View style={styles.depositPaper}>
    <OrderWrite label="Importe recibido" emphasis="amount" accessibilityHint="Escribe lo que recibiste" placeholder="0.00"
      inputMode="decimal" keyboardType="decimal-pad" suffix="MXN" value={deposit} onChangeText={onDeposit} />
    <Body muted>Escribe lo que recibiste.</Body>
    <Row>
      {advance > 0 && <Button compact variant="quiet" label={'Usar anticipo de ' + formatMoney(advance)} onPress={() => onDeposit(moneyInput(advance))} />}
      <Button compact variant="quiet" label="Pagó todo" disabled={total <= 0} onPress={() => onDeposit(moneyInput(total))} />
    </Row>
    {(parseMoney(deposit) ?? 0) > 0 && <>
      <PaperSegments options={PAYMENT_METHODS.slice(0, 2)} names={PAYMENT_NAMES} value={method} onChange={onMethod} />
      <PaperSegments options={PAYMENT_METHODS.slice(2)} names={PAYMENT_NAMES} value={method} onChange={onMethod} />
    </>}
  </View>;
}

export function OrderWizard({ api, source, orderId, onBack, onSaved }: {
  api: SessionApi; source: OrderSource; orderId: string; onBack: () => void; onSaved: (order: OrderRecord) => void;
}) {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [input, setInput] = useState(() => defaultDelivery(new Date()));
  const [counterRecipient, setCounterRecipient] = useState(false);
  const [shipping, setShipping] = useState('');
  const [withoutAdvance, setWithoutAdvance] = useState(false);
  const [deposit, setDeposit] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('efectivo');
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const quote = source.kind === 'counter' ? source.draft : api.quoteData?.quotes.find((entry) => entry.id === source.id);
  const title = quote?.title ?? 'Pedido';
  const shippingOrder = input.modality === 'envio';
  const counterPickup = source.kind === 'counter' && !shippingOrder;
  const steps = counterPickup && !counterRecipient ? [0, 2] as const : [0, 1, 2] as const;
  const stepIndex = (steps as readonly number[]).indexOf(step);
  const cents = quote?.finalPriceCents ?? 0;
  const shippingAmount = input.modality === 'envio' && shipping ? parseMoney(shipping) : 0;
  const total = cents + (shippingAmount ?? 0);
  const advance = suggestedAdvance(total, api.quoteData?.depositPercent ?? 0);
  const paid = deposit.trim() ? parseMoney(deposit) : null;
  const invalidDeposit = deposit.trim() !== '' && (paid === null || paid <= 0);
  const nextValid = Number.isSafeInteger(total) && (step !== 0 || (/^\d{4}-\d{2}-\d{2}$/.test(input.deliveryDate)
    && (input.modality !== 'envio' || Boolean(input.address?.trim() && input.shiftId && shippingAmount !== null))));
  const set = <K extends keyof DeliveryInput>(key: K, value: DeliveryInput[K]) => setInput((old) => ({ ...old, [key]: value }));
  const back = () => {
    if (saving.current) return;
    api.setMessage('');
    const previous = steps[stepIndex - 1];
    if (previous !== undefined) setStep(previous);
    else onBack();
  };
  useBack(back, api.phase === 'lista');
  const save = async () => {
    if (saving.current || !quote || quote.finalPriceCents === null) return;
    saving.current = true;
    setBusy(true);
    try {
      const result = await api.change((deps) => convertOrder(deps, orderId, source, {
        ...input, shippingCents: shippingAmount ?? 0, advanceReason: withoutAdvance ? input.advanceReason : undefined,
        payment: paid ? { amountCents: paid, method, effectiveDate: defaultDelivery(new Date()).deliveryDate } : undefined,
      }));
      if (result) {
        successHaptic();
        onSaved(result);
      }
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };
  const day = new Date(input.deliveryDate + 'T12:00:00Z').getUTCDay();
  const availableShifts = (api.orderData?.shifts ?? []).filter(({ weekdays }) => weekdays.includes(day));
  const zones = api.orderData?.zones ?? [];
  return (
    <View style={styles.root}>
      <BackBar label={step === 0 ? (source.kind === 'counter' ? 'Pedidos' : 'Cotización') : STEPS[steps[stepIndex - 1] ?? 0]} onPress={back} />
      <Screen scrollKey={step} footer={<View style={styles.footer}>
        {step === 2 && <AmountPanel label="Total del pedido" amount={formatMoney(total)}>
          {shippingAmount ? <Body muted>Incluye envío de {formatMoney(shippingAmount)}</Body> : null}
        </AmountPanel>}
        <Button label={busy ? 'Guardando…' : step < 2 ? 'Continuar' : source.kind === 'counter' ? 'Guardar venta' : 'Guardar pedido'}
        disabled={busy || !api.ordersEnabled || !nextValid || (step === 2 && (invalidDeposit || (withoutAdvance && !input.advanceReason?.trim())))}
        onPress={() => { const next = steps[stepIndex + 1]; if (next === undefined) void save(); else setStep(next); }} /></View>}>
        <Eyebrow>{source.kind === 'counter' ? 'Venta en tienda' : 'Convertir en pedido'}</Eyebrow>
        <Title>{HEADLINES[step]}</Title>
        {!api.ordersEnabled && <Notice>{ORDERS_PAUSED}</Notice>}
        <View accessibilityLabel={STEPS[step] + ', paso ' + (stepIndex + 1) + ' de ' + steps.length} accessible>
          <GoldRibbon progress={(stepIndex + 1) / steps.length} />
          <Row style={styles.stepNames}>{steps.map((index) =>
            <Text key={index} style={index === step ? styles.currentStep : type.small}>{STEPS[index]}</Text>)}</Row>
        </View>
        {step === 0 && <>
          <Card>
            <View style={styles.dateHero}>
              <View style={styles.flex}>
                <OrderWrite label="Fecha de entrega" emphasis="date" accessibilityHint="Año, mes y día" inputMode="text"
                  value={input.deliveryDate} onChangeText={(date) => setInput((old) => ({ ...old, deliveryDate: date, shiftId: undefined }))} />
              </View>
              <GoldDrawing kind="calendar" />
            </View>
            <PaperSegments options={DELIVERY_MODES} names={MODES} value={input.modality} onChange={(mode) => set('modality', mode)} />
            {availableShifts.map((shift) => <Tap key={shift.id} wide instant style={[styles.shift, input.shiftId === shift.id && styles.shiftOn]}
              accessibilityLabel={shift.label} accessibilityRole="tab" selected={input.shiftId === shift.id} onPress={() => set('shiftId', shift.id)}>
              <Text style={styles.shiftHours}>{shiftHours(shift.start, shift.end)}</Text><Text style={type.small}>{shift.label}</Text>
            </Tap>)}
            {shippingOrder && availableShifts.length === 0 && <Notice tone="warn">Elige una fecha con turno de envío.</Notice>}
            {shippingOrder && <OrderWrite label="Domicilio de entrega" multiline value={input.address ?? ''} onChangeText={(text) => set('address', text)} />}
          </Card>
          {counterPickup && !counterRecipient && <Button variant="quiet" label="Añadir tarjeta o quien recoge"
            onPress={() => { setCounterRecipient(true); setStep(1); }} />}
          <OrderDisclosure label="Detalles de entrega">
            <OrderWrite label="Hora acordada" accessibilityHint="24 horas, por ejemplo 15:30" value={input.deliveryTime ?? ''} onChangeText={(value) => set('deliveryTime', value)} />
            {shippingOrder && <>
              {zones.map((zone) => <PaperRow key={zone.id} label={zone.name} detail={formatMoney(zone.suggestedCents)} selected={input.zoneId === zone.id} onPress={() => {
                set('zoneId', zone.id);
                setShipping(moneyInput(zone.suggestedCents));
              }} />)}
              <OrderWrite label="Costo del envío" inputMode="decimal" keyboardType="decimal-pad" suffix="MXN" value={shipping} onChangeText={setShipping} />
              <OrderWrite label="Cómo llegar" value={input.addressRefs ?? ''} onChangeText={(text) => set('addressRefs', text)} />
            </>}
          </OrderDisclosure>
        </>}
        {step === 1 && <>
          <Card>
            <GoldDrawing kind="message" size={66} />
            <OrderWrite label="Nombre de quien recibe" emphasis="name" placeholder="Nombre (opcional)"
              value={input.recipientName ?? ''} onChangeText={(text) => set('recipientName', text)} />
          </Card>
          <OrderDisclosure label="Escribir una tarjeta">
            <OrderWrite label="Mensaje de la tarjeta" value={input.cardMessage ?? ''} onChangeText={(text) => set('cardMessage', text)} multiline />
          </OrderDisclosure>
          {shippingOrder ? <OrderDisclosure label="Añadir teléfono">
            <OrderWrite label="Teléfono de quien recibe" value={input.recipientPhone ?? ''} inputMode="tel" keyboardType="phone-pad" onChangeText={(text) => set('recipientPhone', text)} />
          </OrderDisclosure> : <Toggle label="Recoge otra persona" value={input.pickupByOther === true} onChange={(value) => set('pickupByOther', value)} />}
        </>}
        {step === 2 && <>
          {!withoutAdvance && <OrderDepositFields deposit={deposit} onDeposit={setDeposit} total={total} advance={advance} method={method} onMethod={setMethod} />}
          {!paid && <Toggle label="Confirmar sin anticipo" value={withoutAdvance} onChange={(value) => {
            if (value) setDeposit('');
            setWithoutAdvance(value);
          }} />}
          {withoutAdvance && <OrderWrite label="¿Por qué confirmas sin anticipo?" multiline value={input.advanceReason ?? ''} onChangeText={(text) => set('advanceReason', text)} />}
        </>}
        <Body muted>{title}</Body>
        {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.cream },
  flex: { flex: 1, minWidth: 0 },
  footer: { paddingHorizontal: space.xl, paddingVertical: space.md, gap: space.sm, backgroundColor: color.cream, borderTopWidth: 1, borderTopColor: color.line },
  stepNames: { justifyContent: 'space-between' },
  currentStep: { ...type.strong, color: color.goldText, fontSize: 13 },
  dateHero: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  shift: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.sm },
  shiftOn: { borderLeftWidth: 2, borderLeftColor: color.gold },
  shiftHours: { fontFamily: fontAssets.serif, color: color.ink, fontSize: 24 },
  depositPaper: { backgroundColor: color.softGold, borderRadius: radius.lg, padding: space.lg, gap: space.md },
});
