import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, findNodeHandle, Platform, StyleSheet, Text, View } from 'react-native';
import { PAYMENT_METHODS, type PaymentMethod } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import { formatMoney, moneyInput, parseMoney } from '../catalog/format';
import { PAYMENT_NAMES, paymentReviews, paymentSummary, reconcilePayment, reversePayment, savePayment, suggestedAdvance, type Payment, type RecoveredPaymentInfo } from '../order/payments';
import type { OrderRecord } from '../order/repository';
import { successHaptic } from '../platform/haptics';
import type { SessionApi } from '../shell/useSession';
import { AmountPanel, Body, Button, Card, Heading, Notice, Row, Title, Toggle } from './kit';
import { GoldDrawing, OrderDisclosure, OrderEmpty, OrderWrite, PaperRow, PaperSegments, PaymentRing } from './OrderKit';
import { color, radius, space, type } from './theme';

export function BalancePanel({ total, payments }: { total: number; payments: Payment[] }) {
  const { balance, paid } = paymentSummary(total, payments);
  return <Card style={styles.balance}>
    <PaymentRing paid={paid} total={total} />
    <View style={styles.flex}>
      <AmountPanel stacked label={balance < 0n ? 'Pagado de más' : balance === 0n ? 'Liquidado' : 'Saldo por cobrar'} amount={formatMoney(balance < 0n ? -balance : balance)}>
        <Body muted>Pagado · {formatMoney(paid)}</Body>
      </AmountPanel>
    </View>
  </Card>;
}

export function OrderPayments({ api, order, payments, onBack, onPaymentSaved }: {
  api: SessionApi; order: OrderRecord; payments: Payment[]; onBack: () => void; onPaymentSaved?: () => void;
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
  const advance = suggestedAdvance(order.totalCents, api.quoteData?.depositPercent ?? 0);
  const cents = parseMoney(amount);
  const rejected = api.conflicts.some(({ op }) => op.entity === 'payment' && op.fields.orderId === order.id && op.fields.reverses);
  const reversed = new Set(payments.map((payment) => payment.reverses));
  const run = async (write: () => Promise<boolean | null>) => {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    setSaved('');
    try {
      if (await write()) {
        successHaptic();
        if (!reversing) onPaymentSaved?.();
        setSaved(reversing ? 'Pago anulado.' : 'Pago anotado.');
        setAmount('');
        setNote('');
        setReversing(null);
      }
    } finally {
      writing.current = false;
      setBusy(false);
    }
  };
  return <>
    <Title>{onPaymentSaved ? 'Anotar anticipo' : 'Pagos del pedido'}</Title>
    <BalancePanel total={order.totalCents} payments={payments} />
    {saved !== '' && <Notice tone="ok">{saved}</Notice>}
    {!reversing && <Card>
      <OrderWrite label="Importe del pago" placeholder="0.00" inputMode="decimal" keyboardType="decimal-pad" suffix="MXN" value={amount} onChangeText={setAmount} />
      <Row>
        <Button compact variant="quiet" label="Anticipo sugerido" disabled={busy || advance <= 0} onPress={() => setAmount(moneyInput(advance))} />
        <Button compact variant="quiet" label="Liquidar restante" disabled={busy || balance <= 0n} onPress={() => setAmount(moneyInput(Number(balance)))} />
      </Row>
      <Heading>Forma de pago</Heading>
      <PaperSegments options={PAYMENT_METHODS.slice(0, 2)} names={PAYMENT_NAMES} value={method} onChange={setMethod} />
      <PaperSegments options={PAYMENT_METHODS.slice(2)} names={PAYMENT_NAMES} value={method} onChange={setMethod} />
      <OrderDisclosure label="Fecha y nota del pago">
        <OrderWrite label="Fecha en que se recibió" accessibilityHint="Año, mes y día" value={date} onChangeText={setDate} />
        <OrderWrite label="Nota del pago" accessibilityHint="Opcional" multiline value={note} onChangeText={setNote} />
      </OrderDisclosure>
      <Button label={onPaymentSaved ? 'Guardar anticipo' : 'Guardar pago'} disabled={busy || !api.ordersEnabled || cents === null || cents <= 0 || reversing !== null}
        onPress={() => { if (cents) void run(() => api.change((deps) => savePayment(deps, order.id, { amountCents: cents, method, effectiveDate: date, note }))); }} />
      <Button compact variant="quiet" label="Volver al pedido" disabled={busy} onPress={onBack} />
    </Card>}
    {rejected && <Notice tone="warn">Ya se anuló este pago.</Notice>}
    <OrderDisclosure label="Historial de pagos">
    {!payments.length && <OrderEmpty kind="message" title="Todavía no hay pagos anotados" />}
    {payments.map((payment) => <Card key={payment.id}>
      <Body>{payment.reverses ? 'Pago anulado' : PAYMENT_NAMES[payment.method]} · {formatMoney(payment.amountCents)}</Body>
      <Body muted>{payment.effectiveDate} · {payment.createdBy === api.session?.author ? 'Lo anotaste tú' : 'Lo anotó tu socia'}</Body>
      {payment.note && <Body muted>{payment.note}</Body>}
      {reversing === payment.id ? <View>
        <Body>Se agrega una anulación y se conserva el pago original en el historial.</Body>
        <Button compact label="Confirmar anulación" disabled={busy} onPress={() => void run(() => api.change((deps) => reversePayment(deps, payment)))} />
        <Button compact variant="quiet" label="Conservar pago" disabled={busy} onPress={() => setReversing(null)} />
      </View> : payment.amountCents > 0 && (reversed.has(payment.id)
        ? <Body muted>Ya se anuló este pago.</Body>
        : <Button compact variant="quiet" label="Anular pago" disabled={busy} onPress={() => setReversing(payment.id)} />)}
    </Card>)}
    </OrderDisclosure>
  </>;
}

type CachedRecovered = RecoveredPaymentInfo & { trace: 'failed' | 'conflict' };

export function PaymentReview({ api, orders, payments = [], lastOpenedOrder = null, onOpen }: {
  api: SessionApi; orders: OrderRecord[]; payments?: readonly Payment[]; lastOpenedOrder?: { id: string; seq: number } | null; onOpen?: (id: string) => void;
}) {
  const dataScope = api.session?.dataScope;
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [recoveredState, setRecoveredState] = useState<{ scope: string | undefined; items: Record<string, CachedRecovered> }>({
    scope: dataScope, items: {},
  });
  const [focusOpId, setFocusOpId] = useState<string | null>(null);
  const writing = useRef(false);
  const scopeRef = useRef(dataScope);
  const viewRefs = useRef(new Map<string, View>()).current;

  useEffect(() => {
    scopeRef.current = dataScope;
    setReviewing(null);
    setChosen(null);
    setConfirmed(false);
    setFocusOpId(null);
    setRecoveredState({ scope: dataScope, items: {} });
  }, [dataScope]);

  const reversedIds = new Set(payments.map((item) => item.reverses).filter((id): id is string => typeof id === 'string'));
  useEffect(() => {
    if (!lastOpenedOrder && !reversedIds.size) return;
    setRecoveredState((current) => {
      if (current.scope !== dataScope) return current;
      const entries = Object.entries(current.items);
      const kept = entries.filter(([, info]) =>
        !reversedIds.has(info.paymentId) && (!lastOpenedOrder || info.orderId !== lastOpenedOrder.id));
      if (kept.length === entries.length) return current;
      return { scope: dataScope, items: Object.fromEntries(kept) };
    });
  }, [lastOpenedOrder, payments, dataScope]);

  useLayoutEffect(() => {
    if (!focusOpId) return;
    const node = viewRefs.get(focusOpId);
    if (!node) return;
    node.focus();
    if (Platform.OS !== 'web') {
      const tag = findNodeHandle(node);
      if (tag !== null) AccessibilityInfo.setAccessibilityFocus(tag);
    }
  }, [focusOpId, viewRefs]);

  const recovered = recoveredState.scope === dataScope ? recoveredState.items : {};
  const reviews = paymentReviews(api.failed, api.conflicts, payments);
  const reviewIds = new Set(reviews.map((entry) => entry.opId));
  const extraRecovered = Object.entries(recovered)
    .filter(([opId, info]) => !reviewIds.has(opId) && !reversedIds.has(info.paymentId))
    .map(([opId, info]) => ({
      opId,
      paymentId: info.paymentId,
      fields: { amountCents: info.amountCents, effectiveDate: info.effectiveDate },
      trace: info.trace,
      recoveredOrderId: info.orderId,
      recoveredPayment: { orderId: info.orderId, paymentId: info.paymentId, amountCents: info.amountCents, effectiveDate: info.effectiveDate },
      collisionPending: false,
    }));
  const entries = [...reviews, ...extraRecovered];
  if (entries.length === 0) return null;

  const dismissNotice = async (opId: string, trace: 'failed' | 'conflict'): Promise<boolean> => {
    if (writing.current) return false;
    writing.current = true;
    setBusy(true);
    try {
      const removed = reviewIds.has(opId)
        ? await (trace === 'failed' ? api.discardFailed(opId) : api.dismissConflict(opId))
        : true;
      if (!removed || scopeRef.current !== dataScope) return false;
      setRecoveredState((current) => {
        const base = current.scope === dataScope ? current.items : {};
        const next = { ...base };
        delete next[opId];
        return { scope: dataScope, items: next };
      });
      if (reviewing === opId) setReviewing(null);
      return true;
    } finally {
      writing.current = false;
      setBusy(false);
    }
  };

  const openOriginalOrder = async (opId: string, trace: 'failed' | 'conflict', orderId: string) => {
    if (!onOpen || !orders.some((item) => item.id === orderId)) return;
    if (await dismissNotice(opId, trace)) onOpen(orderId);
  };

  return <Card>
    <GoldDrawing kind="message" size={43} />
    <Heading>Pagos por revisar</Heading>
    {entries.map((entry) => {
      const recoveredInfo = entry.recoveredPayment ?? recovered[entry.opId] ?? null;
      const realOrder = recoveredInfo ? orders.find((item) => item.id === recoveredInfo.orderId) : undefined;
      return (
        <View key={entry.opId} style={styles.reviewItem}>
          {recoveredInfo ? (
            <View ref={(node) => { if (node) viewRefs.set(entry.opId, node); else viewRefs.delete(entry.opId); }} tabIndex={-1} style={styles.recovered}>
              <Text style={type.strong}>Pago ya anotado</Text>
              <View style={styles.amountRow}>
                <Text style={type.title}>{formatMoney(recoveredInfo.amountCents)}</Text>
                <Body muted>{recoveredInfo.effectiveDate}</Body>
              </View>
              <Body muted>
                {realOrder
                  ? `Quedó en ${realOrder.folio} · ${realOrder.description}.`
                  : 'Ya quedó anotado en otro pedido de tu cuenta. Actualiza tus pedidos para verlo.'}
              </Body>
              <Row>
                {realOrder && onOpen && (
                  <Button compact variant="secondary" label="Ver el pedido" disabled={busy}
                    onPress={() => void openOriginalOrder(entry.opId, entry.trace, recoveredInfo.orderId)} />
                )}
                {!realOrder && api.session?.linkedCode && (
                  <Button compact variant="secondary" label="Actualizar" disabled={busy}
                    onPress={() => void api.sync()} />
                )}
                <Button compact variant="quiet" label="Entendido" disabled={busy}
                  onPress={() => void dismissNotice(entry.opId, entry.trace)} />
              </Row>
            </View>
          ) : entry.collisionPending ? (
            <View style={styles.recovered}>
              <Text style={type.strong}>Pago ya anotado</Text>
              <Body muted>Este pago ya quedó anotado en tu cuenta. Actualiza tus pedidos para ver el importe y en cuál quedó.</Body>
              <Row>
                {api.session?.linkedCode && (
                  <Button compact variant="secondary" label="Actualizar" disabled={busy}
                    onPress={() => void api.sync()} />
                )}
                <Button compact variant="quiet" label="Entendido" disabled={busy}
                  onPress={() => void dismissNotice(entry.opId, entry.trace)} />
              </Row>
            </View>
          ) : (
            <View style={styles.recovered}>
              <View style={styles.amountRow}>
                <Text style={type.title}>{formatMoney(Number(entry.fields.amountCents))}</Text>
                <Body muted>{String(entry.fields.effectiveDate)}</Body>
              </View>
              <Body muted>No se sumó al pedido. Revisa si ya se anotó antes de elegir uno.</Body>
              {reviewing !== entry.opId ? <Button compact variant="quiet" label="Revisar pago" disabled={busy}
                onPress={() => { setReviewing(entry.opId); setChosen(null); setConfirmed(false); }} /> : <>
                {Number(entry.fields.amountCents) > 0 ? <>
                  <View accessibilityRole="radiogroup" accessibilityLabel="Elige el pedido">
                    {orders.filter((order) => order.state !== 'cancelado').map((order) => (
                      <PaperRow key={order.id} label={order.folio} detail={order.description}
                        selected={chosen === order.id} onPress={() => { if (!busy) { setChosen(order.id); setConfirmed(false); } }} />
                    ))}
                  </View>
                  {chosen && <Toggle label="Ya revisé que este pago sigue sin anotarse" value={confirmed} onChange={setConfirmed} disabled={busy} />}
                  <Button compact variant="secondary" label="Anotar en el pedido elegido" disabled={!chosen || !confirmed || busy} onPress={() => {
                    if (!chosen || writing.current) return;
                    const callScope = dataScope;
                    writing.current = true;
                    setBusy(true);
                    void api.change((deps) => reconcilePayment(deps, entry, chosen, confirmed), callScope)
                      .then((outcome) => {
                        if (!outcome || scopeRef.current !== callScope) return;
                        if (outcome.status === 'already_recorded') {
                          setRecoveredState((current) => {
                            const base = current.scope === callScope ? current.items : {};
                            return {
                              scope: callScope,
                              items: {
                                ...base,
                                [entry.opId]: {
                                  orderId: outcome.orderId,
                                  paymentId: outcome.paymentId,
                                  amountCents: outcome.amountCents,
                                  effectiveDate: outcome.effectiveDate,
                                  trace: entry.trace,
                                },
                              },
                            };
                          });
                          setFocusOpId(entry.opId);
                        }
                        setReviewing(null);
                      })
                      .finally(() => {
                        writing.current = false;
                        setBusy(false);
                      });
                  }} />
                </> : <Body muted>Abre el pedido correcto y revisa el pago original antes de anularlo.</Body>}
                <Button compact variant="quiet" label="Ya lo revisé por separado" disabled={busy}
                  onPress={() => void dismissNotice(entry.opId, entry.trace)} />
              </>}
            </View>
          )}
        </View>
      );
    })}
    {api.message !== '' && <Notice tone="warn">{api.message}</Notice>}
  </Card>;
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  balance: { flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: color.softGold, borderRadius: radius.xl },
  reviewItem: { gap: space.xs },
  recovered: { gap: space.xs },
  amountRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: space.sm, rowGap: 2 },
});
