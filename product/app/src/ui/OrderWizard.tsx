import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { DELIVERY_MODES } from '../../../shared/src/domain/order';
import { formatMoney, moneyInput, parseMoney } from '../catalog/format';
import { convertOrder, defaultDelivery, type DeliveryInput, type OrderRecord, type OrderSource } from '../order/repository';
import { successHaptic } from '../platform/haptics';
import type { SessionApi } from '../shell/useSession';
import { AmountPanel, BackBar, Body, Button, Card, Eyebrow, Field, Heading, Notice, Screen, Segmented, Title, Toggle, useBack } from './kit';
import { color, space } from './theme';

const MODES = { recoleccion: 'Recoger', envio: 'Enviar' };
const STEPS = ['Entrega', 'Para quién es', 'Anticipo y folio'];

export function OrderWizard({ api, source, orderId, onBack, onSaved }: {
  api: SessionApi; source: OrderSource; orderId: string; onBack: () => void; onSaved: (order: OrderRecord) => void;
}) {
  const [step, setStep] = useState(0);
  const [input, setInput] = useState(() => defaultDelivery(new Date()));
  const [shipping, setShipping] = useState('');
  const [withoutAdvance, setWithoutAdvance] = useState(false);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const quote = source.kind === 'counter' ? source.draft : api.quoteData?.quotes.find((entry) => entry.id === source.id);
  const title = quote?.title ?? 'Pedido';
  const cents = quote?.finalPriceCents ?? 0;
  const shippingAmount = input.modality === 'envio' && shipping ? parseMoney(shipping) : 0;
  const total = cents + (shippingAmount ?? 0);
  const nextValid = step !== 0 || (/^\d{4}-\d{2}-\d{2}$/.test(input.deliveryDate)
    && (input.modality !== 'envio' || Boolean(input.address?.trim() && input.shiftId && shippingAmount !== null)));
  const set = <K extends keyof DeliveryInput>(key: K, value: DeliveryInput[K]) => setInput((old) => ({ ...old, [key]: value }));
  const back = () => {
    if (saving.current) return;
    api.setMessage('');
    if (step > 0) setStep(step - 1);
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
  const shifts = api.orderData?.shifts ?? [];
  const day = new Date(input.deliveryDate + 'T12:00:00Z').getUTCDay();
  const availableShifts = shifts.filter(({ weekdays }) => weekdays.includes(day));
  const zones = api.orderData?.zones ?? [];
  return (
    <View style={{ flex: 1 }}>
      <BackBar label={step === 0 ? (source.kind === 'counter' ? 'Pedidos' : 'Cotización') : STEPS[step - 1]!} onPress={back} />
      <Screen footer={<View style={styles.footer}><Button label={busy ? 'Guardando…' : step < 2 ? 'Continuar' : source.kind === 'counter' ? 'Guardar venta' : 'Guardar pedido'}
        disabled={busy || !nextValid || (step === 2 && withoutAdvance && !input.advanceReason?.trim())}
        onPress={() => step < 2 ? setStep(step + 1) : void save()} /></View>}>
        <Eyebrow>{source.kind === 'counter' ? 'Venta en tienda' : 'Convertir en pedido'} · {step + 1} de 3</Eyebrow>
        <Title>{STEPS[step]}</Title>
        <Card>
          <Heading>{title}</Heading>
          <AmountPanel label="Total del pedido" amount={formatMoney(total)}>
            {shippingAmount ? <Body muted>Incluye envío de {formatMoney(shippingAmount)}</Body> : null}
          </AmountPanel>
        </Card>
        {step === 0 && <Card>
          <Heading>¿Cómo lo entregas?</Heading>
          <Segmented options={DELIVERY_MODES} names={MODES} value={input.modality} onChange={(mode) => set('modality', mode)} />
          <Field label="Fecha de entrega" hint="Año-mes-día" value={input.deliveryDate} onChangeText={(date) => setInput((old) => ({ ...old, deliveryDate: date, shiftId: undefined }))} />
          {availableShifts.length > 0 && <Segmented options={availableShifts.map((item) => item.id)}
            names={Object.fromEntries(availableShifts.map(({ id, label }) => [id, label]))}
            value={input.shiftId ?? ''} onChange={(id) => set('shiftId', id)} />}
          {input.modality === 'envio' && availableShifts.length === 0 && <Notice tone="warn">Elige una fecha con turno de envío.</Notice>}
          <Field label="Hora acordada" hint="Opcional · 24 horas, por ejemplo 15:30" value={input.deliveryTime ?? ''} onChangeText={(value) => set('deliveryTime', value)} />
          {input.modality === 'envio' && <>
            {zones.length > 0 && <Segmented options={zones.map((zone) => zone.id)} names={Object.fromEntries(zones.map(({ id, name }) => [id, name]))}
              value={input.zoneId ?? ''} onChange={(id) => {
                set('zoneId', id);
                setShipping(moneyInput(zones.find((zone) => zone.id === id)?.suggestedCents));
              }} />}
            <Field label="Costo del envío" inputMode="decimal" keyboardType="decimal-pad" prefix="$" value={shipping} onChangeText={setShipping} />
            <Field label="Domicilio de entrega" value={input.address ?? ''} onChangeText={(text) => set('address', text)} />
            <Field label="Cómo llegar" hint="Opcional" value={input.addressRefs ?? ''} onChangeText={(text) => set('addressRefs', text)} />
          </>}
        </Card>}
        {step === 1 && <Card>
          <Heading>Destinatario y tarjeta</Heading>
          {input.modality === 'recoleccion' && <Toggle label="Recoge otra persona" value={input.pickupByOther === true} onChange={(value) => set('pickupByOther', value)} />}
          <Field label="Nombre de quien recibe" hint="Opcional" value={input.recipientName ?? ''} onChangeText={(text) => set('recipientName', text)} />
          {input.modality === 'envio' && <Field label="Teléfono de quien recibe" hint="Opcional" value={input.recipientPhone ?? ''} inputMode="tel" keyboardType="phone-pad" onChangeText={(text) => set('recipientPhone', text)} />}
          <Field label="Mensaje de la tarjeta" hint="Opcional" value={input.cardMessage ?? ''} onChangeText={(text) => set('cardMessage', text)} multiline />
        </Card>}
        {step === 2 && <Card>
          <Heading>Reserva del ramo</Heading>
          <Body>Anticipo sugerido · {formatMoney(Math.round(total * (api.quoteData?.depositPercent ?? 0) / 100))}</Body>
          <Body muted>El folio se asigna al guardar. Puedes anotar el pago en el pedido.</Body>
          <Toggle label="Confirmar sin anticipo" value={withoutAdvance} onChange={setWithoutAdvance} />
          {withoutAdvance && <Field label="¿Por qué confirmas sin anticipo?" value={input.advanceReason ?? ''} onChangeText={(text) => set('advanceReason', text)} />}
        </Card>}
        {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { paddingHorizontal: space.xl, paddingVertical: space.md, backgroundColor: color.cream, borderTopWidth: 1, borderTopColor: color.line },
});
