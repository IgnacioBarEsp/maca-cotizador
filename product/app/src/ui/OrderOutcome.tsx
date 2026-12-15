import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CANCEL_OUTCOMES, type CancelOutcome } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { formatShopClockTime } from '../catalog/format';
import { CANCEL_OUTCOME_NAMES } from '../order/receipt';
import type { OrderRecord } from '../order/repository';
import { cancelOrder, deliverOrder, shopTime } from '../order/state';
import type { SessionApi } from '../shell/useSession';
import { ActionRow, ActionRows, Body, Button, Heading, Notice } from './kit';
import { OrderDisclosure, OrderWrite, PaperRow, ShopDateWrite } from './OrderKit';
import { useSheetState } from './sheet';
import { color, space, type } from './theme';
import { screenMessage, StaleViewNotice } from './StaleViewNotice';

export const OUTCOMES: Record<CancelOutcome | '', string> = { '': '', ...CANCEL_OUTCOME_NAMES };

const DELIVERY_HINT = 'order-delivery-requirement';

function deliveryTime(value: string): string | null {
  const text = value.trim();
  if (/^([01]\d|2[0-3]):[0-5]\d$/.test(text)) return text;
  const parts = /^(1[0-2]|0?[1-9]):([0-5]\d)\s*([ap])\.?\s*m\.?$/i.exec(text);
  if (!parts) return null;
  const hour = Number(parts[1]) % 12 + (parts[3]!.toLowerCase() === 'p' ? 12 : 0);
  return String(hour).padStart(2, '0') + ':' + parts[2];
}

export function OrderOutcome({ api, order, mode, busy, run, onBack, deliveryContext, pickupName, amountDue, onCollect, paidLabel }: {
  api: SessionApi; order: OrderRecord; mode: 'delivery' | 'cancel'; busy: boolean;
  run: (action: () => Promise<boolean | null>) => void; onBack: () => void;
  deliveryContext?: string; pickupName?: string; amountDue?: string; onCollect?: () => void; paidLabel?: string;
}) {
  const [today] = useState(() => new Date());
  const [date, setDate] = useSheetState(`${mode}.date`, () => localDate(today));
  const [time, setTime] = useSheetState(`${mode}.time`, () => formatShopClockTime(shopTime(today)));
  const [name, setName] = useSheetState(`${mode}.name`, pickupName ?? '');
  const [relation, setRelation] = useSheetState(`${mode}.relation`, '');
  const [note, setNote] = useSheetState(`${mode}.note`, '');
  const [outcome, setOutcome] = useSheetState<CancelOutcome | ''>(`${mode}.outcome`, '');
  const shipping = order.modality === 'envio';
  const receiverRequired = shipping || order.fields.pickupByOther === true;
  // Astra R2 (2): with the view not read again, money here may be old: none is shown and nothing is confirmed.
  const stale = api.viewStale === true;
  const locked = busy || !api.ordersEnabled || stale;
  const time24 = deliveryTime(time);
  const missing = receiverRequired && !name.trim() ? 'name' : shipping && !relation.trim() ? 'relation'
    : !/^\d{4}-\d{2}-\d{2}$/.test(date) ? 'date' : !time24 ? 'time' : null;
  const hints = {
    name: 'Escribe quién recibió el ramo.',
    relation: 'Escribe la relación de quien recibió el ramo.',
    date: 'Escribe la fecha de entrega.',
    time: 'Escribe la hora de entrega, por ejemplo 5:00 p. m.',
  };
  const describedBy = (field: keyof typeof hints) => missing === field ? DELIVERY_HINT : undefined;
  return (
    <>
      <Heading>{mode === 'delivery' ? 'Entrega del ramo' : 'Cancelar pedido'}</Heading>
      {!api.ordersEnabled && <Notice>{ORDERS_PAUSED}</Notice>}
      {mode === 'delivery' ? <>
        {deliveryContext && <Body>{deliveryContext}</Body>}
        {stale && <>
          <StaleViewNotice api={api} label="Volver a leer el pedido" />
          <Body>El saldo se ve al volver a leer el pedido.</Body>
        </>}
        {!stale && amountDue && onCollect && <>
          <View style={styles.collect}>
            <Body muted>Falta cobrar</Body>
            <Text style={styles.due}>{amountDue}</Text>
            <Button variant="filled" label="Cobrar ahora" disabled={locked} onPress={onCollect} />
          </View>
          <Text style={type.strong} accessibilityRole="header">Datos de la entrega con saldo pendiente</Text>
        </>}
        <View>
          {(receiverRequired || pickupName) && <OrderWrite plainLabel inkControl label="Quién recibió el ramo" emphasis="name" editable={!locked}
            aria-describedby={describedBy('name')} value={name} onChangeText={setName} />}
          {shipping && <OrderWrite plainLabel inkControl label="Relación con la persona destinataria" editable={!locked}
            aria-describedby={describedBy('relation')} value={relation} onChangeText={setRelation} />}
          <View style={styles.time}>
            <View style={styles.date}><ShopDateWrite plainLabel inkControl label="Fecha de entrega" emphasis="when" now={today} editable={!locked}
              multiline={Platform.OS === 'web'} blurOnSubmit
              aria-describedby={describedBy('date')} value={date} onDate={setDate} /></View>
            <View style={styles.hour}><OrderWrite plainLabel inkControl label="Hora" emphasis="when" editable={!locked}
              aria-describedby={describedBy('time')} value={time} onChangeText={setTime}
              onBlur={() => { if (time24) setTime(formatShopClockTime(time24)); }} /></View>
          </View>
        </View>
        {stale
          // P-53 (B3): apagado, tonal y con su causa escrita debajo.
          ? <Button wrapLabel variant="filled" label="Confirmar entrega" disabled reason="Se activa al volver a leer el pedido." onPress={confirmDelivery} />
          : amountDue
          ? <Button wrapLabel variant="quiet" label="Entregar con saldo pendiente" disabled={locked || missing !== null} onPress={confirmDelivery} />
          : <Button wrapLabel variant="filled" label="Confirmar entrega" disabled={locked || missing !== null} onPress={confirmDelivery} />}
        {/* P-53, remate de §2.7 (Fable): la causa va debajo del botón apagado, no arriba. */}
        <View accessibilityLiveRegion="polite" role="status">
          {!locked && missing && <Text nativeID={DELIVERY_HINT} style={type.small}>{hints[missing]}</Text>}
        </View>
      </> : <>
        <View>
          {/* Lote 1, punto 2: the sheet names what is being cancelled and what was already paid. */}
          <Body>{[order.folio, stale ? null : paidLabel].filter(Boolean).join(' · ')}</Body>
          <Body>¿Qué acordaste con el cliente?</Body>
          <View accessibilityRole="radiogroup" accessibilityLabel="Acuerdo de cancelación">
            {CANCEL_OUTCOMES.map((item) => <PaperRow key={item} plain label={OUTCOMES[item]} selected={outcome === item}
              disabled={locked} onPress={() => setOutcome(item)} />)}
          </View>
          {outcome === 'reembolso' && <Body muted>Haz la devolución por tu cuenta.</Body>}
          <OrderDisclosure inkSign label="Añadir nota del acuerdo">
            <OrderWrite plainLabel inkControl label="Nota del acuerdo" editable={!locked} value={note} onChangeText={setNote} multiline />
          </OrderDisclosure>
        </View>
      </>}
      {screenMessage(api.message) !== '' && <Notice tone="error">{api.message}</Notice>}
      {mode === 'cancel' ? (<>
        <ActionRows>
          <ActionRow label="Confirmar cancelación" tone="danger" disabled={locked || !outcome}
            onPress={() => { if (outcome) run(() => api.change((deps) => cancelOrder(deps, order, outcome, note))); }} />
          <ActionRow label="Conservar pedido" tone="blue" onPress={onBack} disabled={busy} />
        </ActionRows>
        {/* R3 (S): «Confirmar cancelación» off says why. */}
        {stale && <Body muted>Se activa al volver a leer el pedido.</Body>}
      </>) : <Button label="Volver" variant="quiet" onPress={onBack} disabled={busy} />}
    </>
  );

  function confirmDelivery() {
    if (!locked && time24 && !missing) run(() => api.change((deps) => deliverOrder(deps, order, { date, time: time24, name, relation })));
  }
}

const styles = StyleSheet.create({
  collect: { gap: space.xs, borderBottomWidth: 1, borderBottomColor: color.line, paddingBottom: space.sm },
  due: { ...type.title, color: color.goldText },
  time: { gap: space.sm },
  date: { minWidth: 0 },
  hour: { minWidth: 0 },
});
