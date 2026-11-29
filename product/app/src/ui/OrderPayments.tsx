import { useRef, useState } from 'react';
import { View } from 'react-native';
import { PAYMENT_METHODS, type PaymentMethod } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import { formatMoney, moneyInput, parseMoney } from '../catalog/format';
import { PAYMENT_NAMES, paymentReviews, paymentSummary, reconcilePayment, reversePayment, savePayment, suggestedAdvance, type Payment } from '../order/payments';
import type { OrderRecord } from '../order/repository';
import { successHaptic } from '../platform/haptics';
import type { SessionApi } from '../shell/useSession';
import { AmountPanel, Body, Button, Card, Field, Heading, Notice, Row, Segmented, Toggle } from './kit';

export function BalancePanel({ total, payments }: { total: number; payments: Payment[] }) {
  const { balance, paid } = paymentSummary(total, payments);
  return <AmountPanel label={balance < 0 ? 'Pagado de más' : balance === 0 ? 'Liquidado' : 'Por cobrar'} amount={formatMoney(Math.abs(balance))}>
    <Body muted>Pagado · {formatMoney(paid)}</Body>
  </AmountPanel>;
}

export function OrderPayments({ api, order, payments, onBack, onSaved }: {
  api: SessionApi; order: OrderRecord; payments: Payment[]; onBack: () => void; onSaved: () => void;
}) {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('efectivo');
  const [date, setDate] = useState(() => localDate(new Date()));
  const [note, setNote] = useState('');
  const [reversing, setReversing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const writing = useRef(false);
  const { balance } = paymentSummary(order.totalCents, payments);
  const advance = suggestedAdvance(order.totalCents, api.quoteData?.depositPercent ?? 0);
  const cents = parseMoney(amount);
  const rejected = api.conflicts.some(({ op }) => op.entity === 'payment' && op.fields.orderId === order.id && op.fields.reverses);
  const reversed = new Set(payments.map((payment) => payment.reverses));
  const run = async (write: () => Promise<boolean | null>) => {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    try {
      if (await write()) {
        successHaptic();
        onSaved();
      }
    } finally {
      writing.current = false;
      setBusy(false);
    }
  };
  return <>
    <Card>
      <Heading>Anotar pago</Heading>
      <BalancePanel total={order.totalCents} payments={payments} />
      <Field label="Importe del pago" inputMode="decimal" keyboardType="decimal-pad" prefix="$" value={amount} onChangeText={setAmount} />
      <Row>
        <Button compact variant="quiet" label="Anticipo sugerido" disabled={busy || advance <= 0} onPress={() => setAmount(moneyInput(advance))} />
        <Button compact variant="quiet" label="Liquidar restante" disabled={busy || balance <= 0} onPress={() => setAmount(moneyInput(balance))} />
      </Row>
      <Heading>Forma de pago</Heading>
      <Segmented options={PAYMENT_METHODS.slice(0, 2)} names={PAYMENT_NAMES} value={method} onChange={setMethod} />
      <Segmented options={PAYMENT_METHODS.slice(2)} names={PAYMENT_NAMES} value={method} onChange={setMethod} />
      <Field label="Fecha en que se recibió" hint="Año-mes-día" value={date} onChangeText={setDate} />
      <Field label="Nota del pago" hint="Opcional" value={note} onChangeText={setNote} />
      <Button label="Guardar pago" disabled={busy || cents === null || cents <= 0 || reversing !== null}
        onPress={() => { if (cents) void run(() => api.change((deps) => savePayment(deps, order.id, { amountCents: cents, method, effectiveDate: date, note }))); }} />
      <Button compact variant="quiet" label="Volver al pedido" disabled={busy} onPress={onBack} />
    </Card>
    <Heading>Historial de pagos</Heading>
    {rejected && <Notice tone="warn">Ya se anuló este pago.</Notice>}
    {!payments.length && <Body muted>Todavía no hay pagos anotados.</Body>}
    {payments.map((payment) => <Card key={payment.id}>
      <Body>{payment.reverses ? 'Pago anulado' : PAYMENT_NAMES[payment.method]} · {formatMoney(payment.amountCents)}</Body>
      <Body muted>{payment.effectiveDate} · {payment.createdBy === api.session?.author ? 'Lo anotaste tú' : 'Lo anotó tu socia'}</Body>
      {payment.note && <Body muted>{payment.note}</Body>}
      {reversing === payment.id ? <View>
        <Body>Se agrega una anulación y se conserva el pago original en el historial.</Body>
        <Button compact variant="danger" label="Confirmar anulación" disabled={busy} onPress={() => void run(() => api.change((deps) => reversePayment(deps, payment)))} />
        <Button compact variant="quiet" label="Conservar pago" disabled={busy} onPress={() => setReversing(null)} />
      </View> : payment.amountCents > 0 && (reversed.has(payment.id)
        ? <Body muted>Ya se anuló este pago.</Body>
        : <Button compact variant="quiet" label="Anular pago" disabled={busy} onPress={() => setReversing(payment.id)} />)}
    </Card>)}
  </>;
}

export function PaymentReview({ api, orders }: { api: SessionApi; orders: OrderRecord[] }) {
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const reviews = paymentReviews(api.failed, api.conflicts);
  if (reviews.length === 0) return null;
  return <Card>
    <Heading>Pagos por revisar</Heading>
    <Body muted>Los pagos de esta lista no se sumaron. Revisa si ya se anotaron antes de elegir un pedido.</Body>
    {reviews.map((entry) => <View key={entry.opId}>
      <Body>{formatMoney(Number(entry.fields.amountCents))} · {entry.fields.effectiveDate}</Body>
      {reviewing !== entry.opId ? <Button compact variant="quiet" label="Revisar pago" onPress={() => { setReviewing(entry.opId); setChosen(null); setConfirmed(false); }} /> : <>
        {Number(entry.fields.amountCents) > 0 ? <>
          {orders.filter((order) => order.state !== 'cancelado').map((order) =>
            <Button key={order.id} compact variant={chosen === order.id ? 'secondary' : 'quiet'} label={order.folio + ' · ' + order.description}
              onPress={() => { setChosen(order.id); setConfirmed(false); }} />)}
          {chosen && <Toggle label="Ya revisé que este pago sigue sin anotarse" value={confirmed} onChange={setConfirmed} />}
          <Button compact label="Anotar en el pedido elegido" disabled={!chosen || !confirmed || busy} onPress={() => {
            if (!chosen || busy) return;
            setBusy(true);
            void api.change((deps) => reconcilePayment(deps, entry, chosen, confirmed))
              .then((ok) => { if (ok) setReviewing(null); }).finally(() => setBusy(false));
          }} />
        </> : <Body muted>Abre el pedido correcto y revisa el pago original antes de anularlo.</Body>}
        <Button compact variant="quiet" label="Ya lo revisé por separado" disabled={busy} onPress={() => {
          void (entry.trace === 'failed' ? api.discardFailed(entry.opId) : api.dismissConflict(entry.opId));
        }} />
      </>}
    </View>)}
    {api.message !== '' && <Notice tone="warn">{api.message}</Notice>}
  </Card>;
}
