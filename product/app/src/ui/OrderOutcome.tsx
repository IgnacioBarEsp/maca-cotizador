import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { CANCEL_OUTCOMES, type CancelOutcome } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import type { OrderRecord } from '../order/repository';
import { cancelOrder, deliverOrder, shopTime } from '../order/state';
import type { SessionApi } from '../shell/useSession';
import { ActionRow, ActionRows, Body, Button, Heading, Notice } from './kit';
import { OrderDisclosure, OrderWrite, PaperRow, ShopDateWrite } from './OrderKit';
import { space } from './theme';

const OUTCOMES = { '': '', credito: 'Crédito', reembolso: 'Reembolso', ninguno: 'Ninguno' };

export function OrderOutcome({ api, order, mode, busy, run, onBack, deliveryContext, amountDue, onCollect }: {
  api: SessionApi; order: OrderRecord; mode: 'delivery' | 'cancel'; busy: boolean;
  run: (action: () => Promise<boolean | null>) => void; onBack: () => void;
  deliveryContext?: string; amountDue?: string; onCollect?: () => void;
}) {
  const [today] = useState(() => new Date());
  const [date, setDate] = useState(() => localDate(today));
  const [time, setTime] = useState(() => shopTime(today));
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('');
  const [note, setNote] = useState('');
  const [outcome, setOutcome] = useState<CancelOutcome | ''>('');
  const shipping = order.modality === 'envio';
  const receiverRequired = shipping || order.fields.pickupByOther === true;
  return (
    <>
      <Heading>{mode === 'delivery' ? 'Entrega del ramo' : 'Cancelar pedido'}</Heading>
      {mode === 'delivery' ? <>
        {deliveryContext && <Body>{deliveryContext}</Body>}
        {amountDue && onCollect && <>
          <Notice tone="warn">{amountDue}</Notice>
          <Button label="Cobrar ahora" disabled={busy} onPress={onCollect} />
        </>}
        <View>
          {receiverRequired && <OrderWrite plainLabel label="Quién recibió el ramo" emphasis="name" editable={!busy} value={name} onChangeText={setName} />}
          {shipping && <OrderWrite plainLabel label="Relación con la persona destinataria" editable={!busy} value={relation} onChangeText={setRelation} />}
          <View style={styles.time}>
            <View style={styles.date}><ShopDateWrite plainLabel label="Fecha de entrega" emphasis="when" now={today} editable={!busy} value={date} onDate={setDate} /></View>
            <View style={styles.hour}><OrderWrite plainLabel label="Hora" emphasis="when" editable={!busy} value={time} onChangeText={setTime} /></View>
          </View>
        </View>
        <Button wrapLabel variant="outline" label={amountDue ? 'Entregar con saldo pendiente' : 'Confirmar entrega'}
          disabled={busy || (receiverRequired && !name.trim()) || (shipping && !relation.trim())}
          onPress={() => run(() => api.change((deps) => deliverOrder(deps, order, { date, time, name, relation })))} />
      </> : <>
        <View>
          <Body>¿Qué acordaste con el cliente?</Body>
          <View accessibilityRole="radiogroup" accessibilityLabel="Acuerdo de cancelación">
            {CANCEL_OUTCOMES.map((item) => <PaperRow key={item} plain label={OUTCOMES[item]} selected={outcome === item}
              disabled={busy} onPress={() => setOutcome(item)} />)}
          </View>
          {outcome === 'reembolso' && <Body muted>Haz la devolución por tu cuenta.</Body>}
          <OrderDisclosure label="Añadir nota del acuerdo">
            <OrderWrite plainLabel label="Nota del acuerdo" editable={!busy} value={note} onChangeText={setNote} multiline />
          </OrderDisclosure>
        </View>
      </>}
      {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
      {mode === 'cancel' ? (
        <ActionRows>
          <ActionRow label="Confirmar cancelación" tone="danger" disabled={busy || !outcome}
            onPress={() => { if (outcome) run(() => api.change((deps) => cancelOrder(deps, order, outcome, note))); }} />
          <ActionRow label="Conservar pedido" tone="blue" onPress={onBack} disabled={busy} />
        </ActionRows>
      ) : <Button label="Volver" variant="quiet" onPress={onBack} disabled={busy} />}
    </>
  );
}

const styles = StyleSheet.create({
  time: { gap: space.sm },
  date: { minWidth: 0 },
  hour: { minWidth: 0 },
});
