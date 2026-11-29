import { useState } from 'react';
import { CANCEL_OUTCOMES, type CancelOutcome } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import type { OrderRecord } from '../order/repository';
import { cancelOrder, deliverOrder, shopTime } from '../order/state';
import type { SessionApi } from '../shell/useSession';
import { Body, Button, Card, Field, Heading, Segmented } from './kit';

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
    <Card>
      <Heading>{mode === 'delivery' ? 'Marcar entregado' : 'Cancelar pedido'}</Heading>
      {mode === 'delivery' ? <>
        <Body muted>No hace falta tomar foto ni pedir firma.</Body>
        <Field label="Fecha en que lo entregaste" hint="Año-mes-día" value={date} onChangeText={setDate} />
        <Field label="Hora en que lo entregaste" hint="24 horas, por ejemplo 15:30" value={time} onChangeText={setTime} />
        {receiverRequired && <Field label="Quién recibió el ramo" value={name} onChangeText={setName} />}
        {shipping && <Field label="Relación con la persona destinataria" value={relation} onChangeText={setRelation} />}
        <Button label="Confirmar entrega" disabled={busy || (receiverRequired && !name.trim()) || (shipping && !relation.trim())}
          onPress={() => run(() => api.change((deps) => deliverOrder(deps, order, { date, time, name, relation })))} />
      </> : <>
        <Body>¿Qué acordaste con el cliente? Si eliges reembolso, anota el acuerdo aquí y haz la devolución por tu cuenta.</Body>
        <Segmented options={CANCEL_OUTCOMES} names={OUTCOMES} value={outcome} onChange={setOutcome} />
        <Field label="Nota del acuerdo" hint="Opcional" value={note} onChangeText={setNote} multiline />
        <Button label="Confirmar cancelación" variant="danger" disabled={busy || !outcome}
          onPress={() => { if (outcome) run(() => api.change((deps) => cancelOrder(deps, order, outcome, note))); }} />
      </>}
      <Button label="Volver al pedido" variant="quiet" onPress={onBack} disabled={busy} />
    </Card>
  );
}
