import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, findNodeHandle, Platform, StyleSheet, Text, View } from 'react-native';
import { PAYMENT_METHODS, type PaymentMethod } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { amountOnBlur, formatMoney, formatShopDate, moneyInput, parseMoney } from '../catalog/format';
import {
  CANCELLED_TAKES_NO_PAYMENT, futurePaymentDate, PAYMENT_NAMES, paymentReviewLine, paymentReviews, paymentSummary, reconcilePayment, reversePayment, savePayment, similarNotice, similarPayments, suggestedAdvance,
  type Payment, type RecoveredPaymentInfo,
} from '../order/payments';
import type { OrderRecord } from '../order/repository';
import { successHaptic } from '../platform/haptics';
import { paymentCue, playSound, type SoundCue } from '../platform/sounds';
import type { SessionApi } from '../shell/useSession';
import { ActionRow, ActionRows, Body, Button, Heading, Notice, Row, Toggle } from './kit';
import { GoldDrawing, OrderDisclosure, OrderWrite, PaperRow, ShopDateWrite } from './OrderKit';
import { useSheetState } from './sheet';
import { space, type } from './theme';

/**
 * Lote 1 (Astra B1): an amount she wrote (or a shortcut filled) remembers the balance she saw. If another payment moves
 * that balance first, the sheet asks her to review before saving, and the write itself checks that balance under the
 * lock, so «Liquidar restante» never pays twice. After «Ya revisé el importe» an overpayment is deliberate.
 */
export function paymentGuard(draft: { amount: string; balance: bigint } | null, balance: bigint, settleBalance: boolean) {
  if (draft) return { stale: draft.balance !== balance, reviewedBalance: draft.balance };
  return { stale: false, reviewedBalance: settleBalance ? balance : undefined };
}

/**
 * Lote 1 (R2 de Fable, punto 4): a payment larger than what is owed is kept, as the spec keeps two offline deposits that
 * add up to more than the total, but only after she confirms the excess as a balance in the client's favour. A change of
 * the amount after confirming asks again.
 */
export function overpayment(cents: number | null, balance: bigint, confirmed: { cents: number; balance: bigint } | null): { excess: bigint; needsConfirm: boolean } {
  if (!cents || cents <= 0) return { excess: 0n, needsConfirm: false };
  // Astra R2 (O): what stays in the client's favour after this payment, adding what was already in her favour.
  const after = BigInt(cents) - balance;
  const excess = after > 0n ? after : 0n;
  // Astra R2 (N): she confirmed this amount over this balance; another payment arriving meanwhile asks again.
  return { excess, needsConfirm: excess > 0n && !(confirmed?.cents === cents && confirmed.balance === balance) };
}

export function OrderPayments({ api, order, payments, advance, settleBalance, historyFirst, saving = false, onBack, onPaymentSaved, onSavingChange }: {
  api: SessionApi; order: OrderRecord; payments: Payment[]; advance: boolean; onBack: () => void;
  settleBalance?: boolean; historyFirst?: boolean; saving?: boolean; onPaymentSaved: (cents: number) => void; onSavingChange: (saving: boolean) => void;
}) {
  const { balance } = paymentSummary(order.totalCents, payments);
  const reversed = new Set(payments.map((payment) => payment.reverses));
  const suggestMethod = () => payments.reduce<Payment | undefined>((latest, item) =>
    !item.reverses && !reversed.has(item.id) && (!latest || item.createdAt > latest.createdAt) ? item : latest, undefined)?.method ?? 'efectivo';
  const [draft, setDraft] = useSheetState<{ amount: string; balance: bigint } | null>('payment.draft', null);
  const [method, setMethod] = useSheetState<PaymentMethod | null>('payment.method', () => historyFirst ? null : suggestMethod());
  const [today] = useState(() => new Date());
  const [date, setDate] = useSheetState('payment.date', () => localDate(today));
  const [note, setNote] = useSheetState('payment.note', '');
  const [reversing, setReversing] = useSheetState<string | null>('payment.reversing', null);
  const [overConfirmed, setOverConfirmed] = useSheetState<{ cents: number; balance: bigint } | null>('payment.overpay', null);
  // `saving` is the order's: a write that started before the lock still blocks the buttons when the sheet opens again.
  const [writingHere, setBusy] = useState(false);
  const busy = writingHere || saving;
  const [saved, setSaved] = useState('');
  const writing = useRef(false);
  const savedCents = useRef(0);
  // Lote 1 (veredicto de Fable): the shortcut fills what is still missing of the deposit, never the whole deposit again;
  // once the deposit is covered it goes, and «Liquidar restante» is the only shortcut left.
  const paid = BigInt(order.totalCents) - balance;
  const deposit = suggestedAdvance(order.totalCents, api.quoteData?.depositPercent ?? 0);
  const suggested = Math.max(0, deposit - Number(paid > 0n ? paid : 0n));
  const suggestedLabel = (paid > 0n ? 'Completar anticipo · ' : 'Anticipo sugerido · ') + formatMoney(suggested);
  const amount = draft?.amount ?? (settleBalance && balance > 0n ? moneyInput(Number(balance)) : '');
  const setAmount = (amount: string) => setDraft({ amount, balance: draft?.balance ?? balance });
  const { stale: balanceChanged, reviewedBalance } = paymentGuard(draft, balance, !!settleBalance);
  const balanceMessage = balance < 0n ? 'Pagado de más: ' + formatMoney(-balance) + '.'
    : balance === 0n ? 'El pedido ya está liquidado.' : 'El saldo cambió a ' + formatMoney(balance) + '.';
  const cents = parseMoney(amount);
  const { excess, needsConfirm } = overpayment(cents, balance, overConfirmed);
  const rejected = api.conflicts.some(({ op }) => op.entity === 'payment' && op.fields.orderId === order.id && op.fields.reverses);
  const locked = busy || !api.ordersEnabled;
  const run = async (write: () => Promise<boolean | null>, cue?: SoundCue) => {
    if (writing.current || saving || !api.ordersEnabled) return;
    writing.current = true;
    onSavingChange(true);
    setBusy(true);
    setSaved('');
    try {
      if (await write()) {
        successHaptic();
        if (cue) playSound(cue);
        if (reversing) {
          setSaved('Pago anulado.');
          setReversing(null);
        } else {
          // If MACA locked while it was being saved, the sheet must not open again with a payment already written.
          setDraft(null);
          setOverConfirmed(null);
          setNote('');
          onPaymentSaved(savedCents.current);
        }
      }
    } finally {
      writing.current = false;
      onSavingChange(false);
      setBusy(false);
    }
  };
  // #204: without its box, the error is a note right under what failed: «Guardar pago» or «Confirmar anulación».
  const error = api.message !== '' && <Notice tone="error">{api.message}</Notice>;
  return <>
    <Heading>{advance ? 'Anotar anticipo' : historyFirst ? 'Ver pagos' : 'Anotar pago'}</Heading>
    {/* Lote 1, punto 1: what is still owed stays in sight while she writes the amount. */}
    {!historyFirst && balance > 0n && order.state !== 'cancelado' && <Body>Falta {formatMoney(balance)}</Body>}
    {!api.ordersEnabled && <Notice>{ORDERS_PAUSED}</Notice>}
    {saved !== '' && <Notice tone="ok">{saved}</Notice>}
    {/* Lote 1 (Astra M12): a cancelled order keeps its history and «Anular pago», never another payment. */}
    {historyFirst && method === null && !reversing && order.state !== 'cancelado' && <Button variant="quiet" label="Anotar pago adicional" disabled={locked} onPress={() => setMethod(suggestMethod())} />}
    {/* R2 de Astra (Major 12): a cancellation that arrives with the sheet open ends the payment being written. */}
    {!reversing && method !== null && order.state === 'cancelado' && !historyFirst && <Notice>{CANCELLED_TAKES_NO_PAYMENT}</Notice>}
    {!reversing && method !== null && order.state !== 'cancelado' && <View>
      <OrderWrite plainLabel inkControl label="Importe del pago" emphasis="amount" placeholder="0.00" inputMode="decimal" keyboardType="decimal-pad" suffix="MXN"
        editable={!locked} value={amount} onChangeText={setAmount} onBlur={() => { if (amountOnBlur(amount) !== amount) setAmount(amountOnBlur(amount)); }} />
      <Row>
        {suggested > 0 && (advance || (!settleBalance && !historyFirst)) &&
          <Button compact variant="quiet" label={suggestedLabel} disabled={locked} onPress={() => setAmount(moneyInput(suggested))} />}
        <Button compact variant="quiet" label={'Liquidar restante' + (balance > 0n ? ' · ' + formatMoney(balance) : '')} disabled={locked || balance <= 0n}
          onPress={() => settleBalance ? setDraft(null) : setAmount(moneyInput(Number(balance)))} />
      </Row>
      {balanceChanged && <>
        <Notice>{balanceMessage} Revisa el importe antes de guardar.</Notice>
        <Button compact variant="quiet" label="Ya revisé el importe" disabled={locked}
          onPress={() => setDraft((current) => current && { ...current, balance })} />
      </>}
      {settleBalance && !balanceChanged && balance <= 0n && <Notice>{balanceMessage}</Notice>}
      {!balanceChanged && excess > 0n && <>
        <Notice>{(balance > 0n ? 'Es más de lo que falta' : 'Ya está liquidado') + ': quedan ' + formatMoney(excess) + ' a favor de la clienta.'}</Notice>
        {needsConfirm && <Button compact variant="quiet" label="Sí, anotar de más" disabled={locked} onPress={() => cents && setOverConfirmed({ cents, balance })} />}
      </>}
      <Heading>Forma de pago</Heading>
      <View accessibilityRole="radiogroup" accessibilityLabel="Forma de pago">
        {PAYMENT_METHODS.map((item) => <PaperRow key={item} plain label={PAYMENT_NAMES[item]} selected={method === item}
          disabled={locked} onPress={() => setMethod(item)} />)}
      </View>
      <OrderDisclosure inkSign label="Fecha y nota del pago">
        <ShopDateWrite plainLabel inkControl label="Fecha en que se recibió" now={today} editable={!locked} value={date} onDate={setDate} />
        <OrderWrite plainLabel inkControl label="Nota del pago" accessibilityHint="Opcional" editable={!locked} multiline value={note} onChangeText={setNote} />
      </OrderDisclosure>
      <Button label={advance ? 'Guardar anticipo' : 'Guardar pago'} busy={busy} disabled={locked || balanceChanged || needsConfirm || cents === null || cents <= 0}
        onPress={() => {
          if (!cents || balanceChanged || needsConfirm) return;
          savedCents.current = cents;
          void run(() => api.change((deps) => savePayment(deps, order.id,
            { amountCents: cents, method, effectiveDate: date, note }, undefined, reviewedBalance ?? (excess > 0n ? balance : undefined))), paymentCue(balance, cents));
        }} />
      {error}
    </View>}
    {rejected && <Notice>Ya se anuló este pago.</Notice>}
    {payments.length > 0 && <OrderDisclosure inkSign label="Historial de pagos" openByDefault={historyFirst}>
    {payments.map((payment) => <View key={payment.id}>
      <Body>{payment.reverses ? 'Pago anulado' : PAYMENT_NAMES[payment.method]} · {formatMoney(payment.amountCents)}</Body>
      <Body muted>{formatShopDate(payment.effectiveDate, today)} · {payment.createdBy === api.session?.author ? 'Lo anotaste tú' : 'Lo anotó tu socia'}</Body>
      {payment.note && <Body muted>{payment.note}</Body>}
      {reversing === payment.id ? <View>
        <Body>Se agrega una anulación y se conserva el pago original en el historial.</Body>
        <Button compact variant="quiet" label="Confirmar anulación" disabled={busy || !api.ordersEnabled} onPress={() => void run(() => api.change((deps) => reversePayment(deps, payment)))} />
        {error}
        <Button compact variant="quiet" label="Conservar pago" disabled={busy} onPress={() => setReversing(null)} />
      </View> : payment.amountCents > 0 && (reversed.has(payment.id)
        ? <Body muted>Ya se anuló este pago.</Body>
        : <Button compact variant="quiet" label="Anular pago" disabled={busy || !api.ordersEnabled} onPress={() => setReversing(payment.id)} />)}
    </View>)}
    </OrderDisclosure>}
    {historyFirst && payments.length === 0 && <Body muted>Todavía no hay pagos anotados.</Body>}
    {reversing !== null && !payments.some((payment) => payment.id === reversing) && error}
    <Button compact variant="quiet" label={settleBalance ? 'Volver a la entrega' : 'Volver al pedido'} disabled={busy} onPress={onBack} />
  </>;
}

type CachedRecovered = RecoveredPaymentInfo & { trace: 'failed' | 'conflict' };

export function PaymentReview({ api, orders, payments = [], lastOpenedOrder = null, onOpen }: {
  api: SessionApi; orders: OrderRecord[]; payments?: readonly Payment[]; lastOpenedOrder?: { id: string; seq: number } | null; onOpen?: (id: string) => void;
}) {
  const [today] = useState(() => new Date());
  const dataScope = api.session?.dataScope;
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [picked, setChosen] = useState<string | null>(null);
  // Lote 1 (Astra B3): an order cancelled after she picked it leaves the list, and her choice and review go with it.
  const chosen = picked && orders.some((order) => order.id === picked && order.state !== 'cancelado') ? picked : null;
  const [checked, setConfirmed] = useState(false);
  const confirmed = chosen !== null && checked;
  // #262: the day she writes when the refused payment carried a future one.
  const [fixedDate, setFixedDate] = useState('');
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
      rejectedOrder: undefined,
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

  // #204, alternative A: on the cream without paper; the gold drawing stays as the section's gold moment.
  return <View style={styles.section}>
    <GoldDrawing kind="message" size={43} />
    <Heading>Pagos por revisar</Heading>
    {entries.map((entry) => {
      const recoveredInfo = entry.recoveredPayment ?? recovered[entry.opId] ?? null;
      const realOrder = recoveredInfo ? orders.find((item) => item.id === recoveredInfo.orderId) : undefined;
      // #262: two phones with the same refusal: the other may have captured it already. Only a warning.
      const similar = recoveredInfo || entry.collisionPending ? [] : similarPayments(entry.fields, payments, [entry.paymentId]);
      const future = futurePaymentDate(entry.fields, today);
      const methodName = 'method' in entry.fields ? PAYMENT_NAMES[entry.fields.method as PaymentMethod] : undefined;
      const dateWrong = future && (!/^\d{4}-\d{2}-\d{2}$/.test(fixedDate) || fixedDate > localDate(today));
      return (
        <View key={entry.opId} style={styles.reviewItem}>
          {recoveredInfo ? (
            <View ref={(node) => { if (node) viewRefs.set(entry.opId, node); else viewRefs.delete(entry.opId); }} tabIndex={-1} style={styles.recovered}>
              <Text style={type.strong}>Pago ya anotado</Text>
              <View style={styles.amountRow}>
                <Text style={type.title}>{formatMoney(recoveredInfo.amountCents)}</Text>
                <Body muted>{formatShopDate(recoveredInfo.effectiveDate, today)}</Body>
              </View>
              <Body muted>
                {realOrder
                  ? `Quedó en ${realOrder.folio} · ${realOrder.description}.`
                  : 'Ya quedó anotado en otro pedido de tu cuenta. Actualiza tus pedidos para verlo.'}
              </Body>
              <ActionRows>
                {realOrder && onOpen && (
                  <ActionRow label="Ver el pedido" disabled={busy}
                    onPress={() => void openOriginalOrder(entry.opId, entry.trace, recoveredInfo.orderId)} />
                )}
                {!realOrder && api.session?.linkedCode && (
                  <ActionRow label="Actualizar" disabled={busy} onPress={() => void api.sync()} />
                )}
                <ActionRow label="Entendido" tone="blue" disabled={busy} onPress={() => void dismissNotice(entry.opId, entry.trace)} />
              </ActionRows>
            </View>
          ) : entry.collisionPending ? (
            <View style={styles.recovered}>
              <Text style={type.strong}>Pago ya anotado</Text>
              <Body muted>Este pago ya quedó anotado en tu cuenta. Actualiza tus pedidos para ver el importe y en cuál quedó.</Body>
              <ActionRows>
                {api.session?.linkedCode && (
                  <ActionRow label="Actualizar" disabled={busy} onPress={() => void api.sync()} />
                )}
                <ActionRow label="Entendido" tone="blue" disabled={busy} onPress={() => void dismissNotice(entry.opId, entry.trace)} />
              </ActionRows>
            </View>
          ) : (
            <View style={styles.recovered}>
              <View style={styles.amountRow}>
                <Text style={type.title}>{formatMoney(Number(entry.fields.amountCents))}</Text>
                {/* #262: what she tried to save, so she can tell which payment it is. */}
                <Body muted>{formatShopDate(String(entry.fields.effectiveDate), today)}{methodName ? ' · ' + methodName : ''}</Body>
              </View>
              <Body muted>{paymentReviewLine(entry, today)}</Body>
              {similar.length > 0 && <Notice>{similarNotice(similar, orders)}</Notice>}
              {reviewing !== entry.opId ? <Button compact variant="quiet" label="Revisar pago" disabled={busy}
                onPress={() => { setReviewing(entry.opId); setChosen(null); setConfirmed(false); setFixedDate(localDate(today)); }} /> : <>
                {future && <ShopDateWrite plainLabel inkControl label="Fecha en que se recibió" now={today} editable={!busy}
                  value={fixedDate} onDate={setFixedDate} />}
                {future && dateWrong && <Notice tone="error">Escribe un día de hoy o anterior.</Notice>}
                {Number(entry.fields.amountCents) > 0 ? <>
                  <View accessibilityRole="radiogroup" accessibilityLabel="Elige el pedido">
                    {orders.filter((order) => order.state !== 'cancelado').map((order) => (
                      <PaperRow key={order.id} label={order.folio} detail={order.description}
                        selected={chosen === order.id} onPress={() => { if (!busy) { setChosen(order.id); setConfirmed(false); } }} />
                    ))}
                  </View>
                  {chosen && <Toggle label="Ya revisé que este pago sigue sin anotarse" value={confirmed} onChange={setConfirmed} disabled={busy} />}
                </> : <Body muted>Abre el pedido correcto y revisa el pago original antes de anularlo.</Body>}
                <ActionRows>
                  {Number(entry.fields.amountCents) > 0 && <ActionRow label="Anotar en el pedido elegido" disabled={!chosen || !confirmed || busy || dateWrong} onPress={() => {
                    if (!chosen || writing.current) return;
                    const callScope = dataScope;
                    writing.current = true;
                    setBusy(true);
                    void api.change((deps) => reconcilePayment(deps, entry, chosen, confirmed, future ? fixedDate : undefined), callScope)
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
                  }} />}
                  {/* Dismissing it here would discard the whole order: that question lives in «Pedidos por revisar». */}
                  {entry.rejectedOrder
                    ? <ActionRow label="Cerrar" tone="blue" disabled={busy} onPress={() => setReviewing(null)} />
                    : <ActionRow label="Ya lo revisé por separado" tone="blue" disabled={busy}
                      onPress={() => void dismissNotice(entry.opId, entry.trace)} />}
                </ActionRows>
              </>}
            </View>
          )}
        </View>
      );
    })}
    {api.message !== '' && <Notice tone="warn">{api.message}</Notice>}
  </View>;
}

const styles = StyleSheet.create({
  section: { gap: space.md },
  reviewItem: { gap: space.xs },
  recovered: { gap: space.xs },
  amountRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: space.sm, rowGap: 2 },
});
