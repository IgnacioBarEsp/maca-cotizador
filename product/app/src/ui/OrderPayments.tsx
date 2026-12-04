import { useRef, useState } from 'react';
import { View } from 'react-native';
import { PAYMENT_METHODS, type PaymentMethod } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import { formatMoney, moneyInput, parseMoney } from '../catalog/format';
import { PAYMENT_NAMES, paymentReviews, paymentSummary, reconcilePayment, reversePayment, savePayment, suggestedAdvance, type Payment } from '../order/payments';
import type { OrderRecord } from '../order/repository';
import { successHaptic } from '../platform/haptics';
import type { SessionApi } from '../shell/useSession';
import { Body, Button, Card, Heading, Notice, Row, Toggle } from './kit';
import { GoldDrawing, OrderDisclosure, OrderWrite, PaperRow } from './OrderKit';

export function OrderPayments({ api, order, payments, advance, onBack, onPaymentSaved, onSavingChange }: {
  api: SessionApi; order: OrderRecord; payments: Payment[]; advance: boolean; onBack: () => void;
  onPaymentSaved: () => void; onSavingChange: (saving: boolean) => void;
}) {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('efectivo');
  const [date, setDate] = useState(() => localDate(new Date()));
  const [note, setNote] = useState('');
  const [reversing, setReversing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState('');
  const writing = useRef(false);
  const { balance } = paymentSummary(order.totalCents, payments);
  const suggested = suggestedAdvance(order.totalCents, api.quoteData?.depositPercent ?? 0);
  const cents = parseMoney(amount);
  const rejected = api.conflicts.some(({ op }) => op.entity === 'payment' && op.fields.orderId === order.id && op.fields.reverses);
  const reversed = new Set(payments.map((payment) => payment.reverses));
  const run = async (write: () => Promise<boolean | null>) => {
    if (writing.current) return;
    writing.current = true;
    onSavingChange(true);
    setBusy(true);
    setSaved('');
    try {
      if (await write()) {
        successHaptic();
        if (advance && !reversing) onPaymentSaved();
        setSaved(reversing ? 'Pago anulado.' : 'Pago anotado.');
        setAmount('');
        setNote('');
        setReversing(null);
      }
    } finally {
      writing.current = false;
      onSavingChange(false);
      setBusy(false);
    }
  };
  return <>
    <Heading>{advance ? 'Anotar anticipo' : 'Anotar pago'}</Heading>
    {saved !== '' && <Notice tone="ok">{saved}</Notice>}
    {!reversing && <View>
      <OrderWrite plainLabel label="Importe del pago" emphasis="amount" placeholder="0.00" inputMode="decimal" keyboardType="decimal-pad" suffix="MXN"
        editable={!busy} value={amount} onChangeText={setAmount} />
      <Row>
        <Button compact variant="quiet" label="Anticipo sugerido" disabled={busy || suggested <= 0} onPress={() => setAmount(moneyInput(suggested))} />
        <Button compact variant="quiet" label="Liquidar restante" disabled={busy || balance <= 0n} onPress={() => setAmount(moneyInput(Number(balance)))} />
      </Row>
      <Heading>Forma de pago</Heading>
      <View accessibilityRole="radiogroup" accessibilityLabel="Forma de pago">
        {PAYMENT_METHODS.map((item) => <PaperRow key={item} plain label={PAYMENT_NAMES[item]} selected={method === item}
          disabled={busy} onPress={() => setMethod(item)} />)}
      </View>
      <OrderDisclosure label="Fecha y nota del pago">
        <OrderWrite plainLabel label="Fecha en que se recibió" accessibilityHint="Año, mes y día" editable={!busy} value={date} onChangeText={setDate} />
        <OrderWrite plainLabel label="Nota del pago" accessibilityHint="Opcional" editable={!busy} multiline value={note} onChangeText={setNote} />
      </OrderDisclosure>
      <Button variant="quiet" label={advance ? 'Guardar anticipo' : 'Guardar pago'} disabled={busy || !api.ordersEnabled || cents === null || cents <= 0 || reversing !== null}
        onPress={() => { if (cents) void run(() => api.change((deps) => savePayment(deps, order.id, { amountCents: cents, method, effectiveDate: date, note }))); }} />
      <Button compact variant="quiet" label="Volver al pedido" disabled={busy} onPress={onBack} />
    </View>}
    {rejected && <Notice tone="warn">Ya se anuló este pago.</Notice>}
    {payments.length > 0 && <OrderDisclosure label="Historial de pagos">
    {payments.map((payment) => <View key={payment.id}>
      <Body>{payment.reverses ? 'Pago anulado' : PAYMENT_NAMES[payment.method]} · {formatMoney(payment.amountCents)}</Body>
      <Body muted>{payment.effectiveDate} · {payment.createdBy === api.session?.author ? 'Lo anotaste tú' : 'Lo anotó tu socia'}</Body>
      {payment.note && <Body muted>{payment.note}</Body>}
      {reversing === payment.id ? <View>
        <Body>Se agrega una anulación y se conserva el pago original en el historial.</Body>
        <Button compact variant="quiet" label="Confirmar anulación" disabled={busy || !api.ordersEnabled} onPress={() => void run(() => api.change((deps) => reversePayment(deps, payment)))} />
        <Button compact variant="quiet" label="Conservar pago" disabled={busy} onPress={() => setReversing(null)} />
      </View> : payment.amountCents > 0 && (reversed.has(payment.id)
        ? <Body muted>Ya se anuló este pago.</Body>
        : <Button compact variant="quiet" label="Anular pago" disabled={busy || !api.ordersEnabled} onPress={() => setReversing(payment.id)} />)}
    </View>)}
    </OrderDisclosure>}
    {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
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
    <GoldDrawing kind="message" size={43} />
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
