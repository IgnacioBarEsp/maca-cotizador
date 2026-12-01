import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { CANCEL_OUTCOMES, type CancelOutcome } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import type { OrderRecord } from '../order/repository';
import { cancelOrder, deliverOrder, shopTime } from '../order/state';
import type { SessionApi } from '../shell/useSession';
import { Body, Button, Card, Title } from './kit';
import { GoldDrawing, OrderDisclosure, OrderWrite, PaperSegments } from './OrderKit';
import { space } from './theme';

const OUTCOMES = { '': '', credito: 'Crédito', reembolso: 'Reembolso', ninguno: 'Ninguno' };

export function OrderOutcome({ api, order, mode, busy, run, onBack }: {
  api: SessionApi; order: OrderRecord; mode: 'delivery' | 'cancel'; busy: boolean;
  run: (action: () => Promise<boolean | null>) => void; onBack: () => void;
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
      <Title>{mode === 'delivery' ? 'Entrega del ramo' : 'Cancelar pedido'}</Title>
      <GoldDrawing kind={mode === 'delivery' ? 'gift' : 'cut'} size={74} />
      {mode === 'delivery' ? <>
        <Card>
          {receiverRequired && <OrderWrite label="Quién recibió el ramo" emphasis="name" value={name} onChangeText={setName} />}
          {shipping && <OrderWrite label="Relación con la persona destinataria" value={relation} onChangeText={setRelation} />}
          <View style={styles.time}>
            <View style={styles.date}><OrderWrite label="Fecha de entrega" value={date} onChangeText={setDate} /></View>
            <View style={styles.hour}><OrderWrite label="Hora" emphasis="date" value={time} onChangeText={setTime} /></View>
          </View>
          <Body muted>No hace falta tomar foto ni pedir firma.</Body>
        </Card>
        <Button label="Confirmar entrega" disabled={busy || (receiverRequired && !name.trim()) || (shipping && !relation.trim())}
          onPress={() => run(() => api.change((deps) => deliverOrder(deps, order, { date, time, name, relation })))} />
      </> : <>
        <Card>
          <Body>¿Qué acordaste con el cliente?</Body>
          <PaperSegments options={CANCEL_OUTCOMES} names={OUTCOMES} value={outcome} onChange={setOutcome} />
          {outcome === 'reembolso' && <Body muted>Haz la devolución por tu cuenta.</Body>}
          <OrderDisclosure label="Añadir nota del acuerdo">
            <OrderWrite label="Nota del acuerdo" value={note} onChangeText={setNote} multiline />
          </OrderDisclosure>
        </Card>
        <Button label="Confirmar cancelación" variant="danger" disabled={busy || !outcome}
          onPress={() => { if (outcome) run(() => api.change((deps) => cancelOrder(deps, order, outcome, note))); }} />
      </>}
      <Button label="Volver al pedido" variant="quiet" onPress={onBack} disabled={busy} />
    </>
  );
}

const styles = StyleSheet.create({
  time: { flexDirection: 'row', gap: space.md },
  date: { flex: 2 },
  hour: { flex: 1 },
});
