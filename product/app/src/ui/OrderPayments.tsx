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
import { Toggle } from './kit';
import { PaperRow } from './OrderKit';
import { useSheetState } from './sheet';
import { SystemButton } from './system/Button';
import { DayChips } from './system/CalendarPicker';
import { Chip } from './system/Chips';
import { Notice as SystemNotice } from './system/Notice';
import { useSystem } from './system/SystemProvider';
import { SystemField } from './system/TextField';
import { spacing } from './system/tokens';

/**
 * Lote 1 (Astra B1): an amount she wrote (or a shortcut filled) remembers the balance she saw. If another payment moves
 * that balance first, the sheet asks her to review before saving, and the write itself checks that balance under the
 * lock, so «Todo» never pays twice. After «Ya revisé el importe» an overpayment is deliberate.
 */
export function paymentGuard(draft: { amount: string; balance: bigint } | null, balance: bigint) {
  return draft ? { stale: draft.balance !== balance, reviewedBalance: draft.balance } : { stale: false, reviewedBalance: undefined };
}

export { overpayment } from './overpayment';
import { overpayment } from './overpayment';

/** «Anotar pago» y «Ver pagos», con las piezas del sistema (#416, F4). El título lo pone la hoja. */
export function OrderPayments({ api, order, payments, historyFirst = false, saving = false, onPaymentSaved, onSavingChange }: {
  api: SessionApi; order: OrderRecord; payments: Payment[]; historyFirst?: boolean; saving?: boolean;
  onPaymentSaved: (cents: number) => void; onSavingChange: (saving: boolean) => void;
}) {
  const { c, t } = useSystem();
  const { balance } = paymentSummary(order.totalCents, payments);
  const reversed = new Set(payments.map((payment) => payment.reverses));
  const replaced = new Set(payments.map((payment) => payment.replaces).filter((id): id is string => typeof id === 'string'));
  const suggestMethod = () => payments.reduce<Payment | undefined>((latest, item) =>
    !item.reverses && !reversed.has(item.id) && !replaced.has(item.id) && (!latest || item.createdAt > latest.createdAt) ? item : latest, undefined)?.method ?? null;
  const [adding, setAdding] = useSheetState('payment.adding', !historyFirst);
  const [draft, setDraft] = useSheetState<{ amount: string; balance: bigint } | null>('payment.draft', null);
  // Se propone lo último con lo que pagó; si es su primer pago, ella elige: nunca se supone efectivo.
  const [method, setMethod] = useSheetState<PaymentMethod | null>('payment.method', suggestMethod);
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
  const paid = BigInt(order.totalCents) - balance;
  const quote = api.quoteData?.quotes?.find(({ id }) => id === order.quoteId);
  // El anticipo es el que se prometió al cotizar: del ramo, sin el envío, y con el porcentaje que se envió. El atajo
  // llena solo lo que le falta; ya cubierto, se va.
  const deposit = suggestedAdvance(order.itemsCents, quote?.shareDepositPercent ?? api.quoteData?.depositPercent ?? 0);
  const suggested = Math.max(0, deposit - Number(paid > 0n ? paid : 0n));
  const amount = draft?.amount ?? '';
  const setAmount = (next: string) => setDraft({ amount: next, balance: draft?.balance ?? balance });
  const { stale: balanceChanged, reviewedBalance } = paymentGuard(draft, balance);
  const balanceMessage = balance < 0n ? 'Pagado de más: ' + formatMoney(-balance) + '.'
    : balance === 0n ? 'El pedido ya está pagado.' : 'El saldo cambió a ' + formatMoney(balance) + '.';
  const cents = parseMoney(amount);
  const { excess, needsConfirm } = overpayment(cents, balance, overConfirmed);
  const rejected = api.conflicts.some(({ op }) => op.entity === 'payment' && op.fields.orderId === order.id && op.fields.reverses);
  const locked = busy || !api.ordersEnabled;
  const cancelled = order.state === 'cancelado';
  const reason = cents === null || cents <= 0 ? 'Escribe cuánto pagó' : balanceChanged ? 'Revisa el importe'
    : needsConfirm ? 'Confirma que pagó de más' : !method ? 'Elige cómo pagó' : undefined;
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
  const error = api.message !== '' ? <SystemNotice tone="terracota" text={api.message} /> : null;
  return (
    <View style={formStyles.form}>
      {!api.ordersEnabled ? <SystemNotice tone="ocre" text={ORDERS_PAUSED} /> : null}
      {saved !== '' ? <SystemNotice tone="salvia" text={saved} /> : null}
      {/* R2 de Astra (Major 12): a cancellation that arrives with the sheet open ends the payment being written. */}
      {!reversing && adding && cancelled && !historyFirst ? <SystemNotice tone="ocre" text={CANCELLED_TAKES_NO_PAYMENT} /> : null}
      {!reversing && adding && !cancelled ? (
        <>
          {balance > 0n ? <Text style={[t.rowTitle, { color: c.ink }]}>{`Falta ${formatMoney(balance)}`}</Text> : null}
          <SystemField label="Importe del pago" prefix="$" placeholder="0.00" inputMode="decimal" keyboardType="decimal-pad" editable={!locked}
            value={amount} onChangeText={setAmount} onBlur={() => { if (amountOnBlur(amount) !== amount) setAmount(amountOnBlur(amount)); }} />
          {balance > 0n ? (
            <View style={formStyles.chips}>
              <Chip label="Todo" detail={formatMoney(balance)} selected={cents !== null && BigInt(cents) === balance} disabled={locked} onPress={() => setAmount(moneyInput(Number(balance)))} />
              {suggested > 0 && BigInt(suggested) < balance
                ? <Chip label={paid > 0n ? 'Completar anticipo' : 'Anticipo'} detail={formatMoney(suggested)} selected={cents === suggested} disabled={locked} onPress={() => setAmount(moneyInput(suggested))} /> : null}
            </View>
          ) : null}
          {balanceChanged ? <SystemNotice tone="ocre" text={`${balanceMessage} Revisa el importe antes de guardar.`}
            action={{ label: 'Ya revisé el importe', disabled: locked, onPress: () => setDraft((current) => current && { ...current, balance }) }} /> : null}
          {!balanceChanged && excess > 0n ? <SystemNotice tone="ocre" text={(balance > 0n ? 'Es más de lo que falta' : 'Ya está pagado') + ': quedan ' + formatMoney(excess) + ' a favor de la clienta.'}
            action={needsConfirm ? { label: 'Sí, anotar de más', disabled: locked, onPress: () => { if (cents) setOverConfirmed({ cents, balance }); } } : undefined} /> : null}
          <View style={formStyles.group}>
            <Text style={[t.label, { color: c.meta }]}>Cómo pagó</Text>
            <View accessibilityRole="radiogroup" accessibilityLabel="Cómo pagó" style={formStyles.chips}>
              {PAYMENT_METHODS.map((item) => <Chip key={item} role="radio" label={PAYMENT_NAMES[item]} selected={method === item} disabled={locked} onPress={() => setMethod(item)} />)}
            </View>
          </View>
          <View style={formStyles.group}>
            <Text style={[t.label, { color: c.meta }]}>Qué día</Text>
            <DayChips value={date} today={localDate(today)} onChange={setDate} />
          </View>
          <SystemField label="Nota (opcional)" editable={!locked} multiline value={note} onChangeText={setNote} />
          {error}
          <SystemButton label="Guardar pago" busy={busy} busyLabel="Guardando…" disabled={locked || reason !== undefined} reason={busy ? undefined : reason}
            onPress={() => {
              if (!cents || !method || reason) return;
              savedCents.current = cents;
              void run(() => api.change((deps) => savePayment(deps, order.id, { amountCents: cents, method, effectiveDate: date, note }, undefined,
                reviewedBalance ?? (excess > 0n ? balance : undefined))), paymentCue(balance, cents));
            }} />
        </>
      ) : null}
      {rejected ? <SystemNotice tone="ocre" text="Ya se anuló este pago." /> : null}
      {historyFirst ? payments.map((payment) => (
        <View key={payment.id} style={[formStyles.payment, { borderBottomColor: c.line }]}>
          <Text style={[t.rowTitle, { color: c.ink }]}>{`${payment.reverses ? 'Pago anulado' : PAYMENT_NAMES[payment.method]} · ${formatMoney(payment.amountCents)}`}</Text>
          <Text style={[t.meta, { color: c.meta }]}>{`${formatShopDate(payment.effectiveDate, today)} · ${payment.createdBy === api.session?.author ? 'Lo anotaste tú' : 'Lo anotó tu socia'}`}</Text>
          {payment.note ? <Text style={[t.meta, { color: c.meta }]}>{payment.note}</Text> : null}
          {reversing === payment.id ? (
            <View style={formStyles.group}>
              <Text style={[t.body, { color: c.ink }]}>El pago se anula y los dos movimientos quedan en el historial.</Text>
              {error}
              <SystemButton destructive label="Confirmar anulación" busy={busy} busyLabel="Anulando…" disabled={locked}
                onPress={() => void run(() => api.change((deps) => reversePayment(deps, payment)))} />
              <SystemButton level="terciario" label="Conservar pago" disabled={busy} onPress={() => setReversing(null)} />
            </View>
          ) : payment.amountCents <= 0 ? null : reversed.has(payment.id)
            ? <Text style={[t.meta, { color: c.meta }]}>Ya se anuló este pago.</Text>
            : replaced.has(payment.id)
              ? <Text style={[t.meta, { color: c.meta }]}>Corregido</Text>
              : <View style={formStyles.start}><SystemButton level="terciario" inline destructive label="Anular pago" disabled={locked} onPress={() => setReversing(payment.id)} /></View>}
        </View>
      )) : null}
      {historyFirst && payments.length === 0 ? <Text style={[t.body, { color: c.meta }]}>Todavía no hay pagos anotados.</Text> : null}
      {reversing !== null && !payments.some((payment) => payment.id === reversing) ? error : null}
      {/* Lote 1 (Astra M12): a cancelled order keeps its history and «Anular pago», never another payment. */}
      {historyFirst && !adding && !reversing && !cancelled ? <SystemButton level="secundario" label="Anotar otro pago" disabled={locked} onPress={() => setAdding(true)} /> : null}
    </View>
  );
}

const formStyles = StyleSheet.create({
  form: { gap: spacing.s16 },
  group: { gap: spacing.s8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 },
  payment: { gap: spacing.s4, paddingBottom: spacing.s12, borderBottomWidth: 1 },
  start: { flexDirection: 'row' },
});

type CachedRecovered = RecoveredPaymentInfo & { trace: 'failed' | 'conflict' };

export function PaymentReview({ api, orders, payments = [], lastOpenedOrder = null, onOpen }: {
  api: SessionApi; orders: OrderRecord[]; payments?: readonly Payment[]; lastOpenedOrder?: { id: string; seq: number } | null; onOpen?: (id: string) => void;
}) {
  const { c, t } = useSystem();
  const [today] = useState(() => new Date());
  const dataScope = api.session?.dataScope;
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [picked, setChosen] = useState<string | null>(null);
  // Lote 1 (Astra B3): an order cancelled after she picked it leaves the list, and her choice and review go with it.
  const chosen = picked && orders.some((order) => order.id === picked && order.state !== 'cancelado') ? picked : null;
  const [checked, setConfirmed] = useState(false);
  const confirmed = chosen !== null && checked;
  // #262: the day she chooses when the refused payment carried a future one.
  const [fixedDate, setFixedDate] = useState<string | null>(null);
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

  return <View style={styles.section}>
    <Text accessibilityRole="header" style={[t.sectionTitle, { color: c.ink }]}>Pagos por revisar</Text>
    {entries.map((entry) => {
      const recoveredInfo = entry.recoveredPayment ?? recovered[entry.opId] ?? null;
      const realOrder = recoveredInfo ? orders.find((item) => item.id === recoveredInfo.orderId) : undefined;
      // #262: two phones with the same refusal: the other may have captured it already. Only a warning.
      const similar = recoveredInfo || entry.collisionPending ? [] : similarPayments(entry.fields, payments, [entry.paymentId]);
      const future = futurePaymentDate(entry.fields, today);
      const methodName = 'method' in entry.fields ? PAYMENT_NAMES[entry.fields.method as PaymentMethod] : undefined;
      const dateWrong = future && (fixedDate === null || !/^\d{4}-\d{2}-\d{2}$/.test(fixedDate) || fixedDate > localDate(today));
      const receivedDate = future ? fixedDate : undefined;
      return (
        <View key={entry.opId} style={styles.reviewItem}>
          {recoveredInfo ? (
            <View ref={(node) => { if (node) viewRefs.set(entry.opId, node); else viewRefs.delete(entry.opId); }} tabIndex={-1} style={styles.recovered}>
              <Text style={[t.rowTitle, { color: c.ink }]}>Pago ya anotado</Text>
              <View style={styles.amountRow}>
                <Text style={[t.rowTitle, { color: c.ink }]}>{formatMoney(recoveredInfo.amountCents)}</Text>
                <Text style={[t.meta, { color: c.meta }]}>{formatShopDate(recoveredInfo.effectiveDate, today)}</Text>
              </View>
              <Text style={[t.meta, { color: c.meta }]}>
                {realOrder
                  ? `Quedó en ${realOrder.folio} · ${realOrder.description}.`
                  : 'Ya quedó anotado en otro pedido de tu cuenta. Actualiza tus pedidos para verlo.'}
              </Text>
              <View style={styles.actions}>
                {realOrder && onOpen && (
                  <SystemButton level="terciario" inline label="Ver el pedido" disabled={busy}
                    onPress={() => void openOriginalOrder(entry.opId, entry.trace, recoveredInfo.orderId)} />
                )}
                {!realOrder && api.session?.linkedCode && (
                  <SystemButton level="terciario" inline label="Actualizar" disabled={busy} onPress={() => void api.sync()} />
                )}
                <SystemButton level="terciario" inline label="Entendido" disabled={busy} onPress={() => void dismissNotice(entry.opId, entry.trace)} />
              </View>
            </View>
          ) : entry.collisionPending ? (
            <View style={styles.recovered}>
              <Text style={[t.rowTitle, { color: c.ink }]}>Pago ya anotado</Text>
              <Text style={[t.meta, { color: c.meta }]}>Este pago ya quedó anotado en tu cuenta. Actualiza tus pedidos para ver el importe y en cuál quedó.</Text>
              <View style={styles.actions}>
                {api.session?.linkedCode && (
                  <SystemButton level="terciario" inline label="Actualizar" disabled={busy} onPress={() => void api.sync()} />
                )}
                <SystemButton level="terciario" inline label="Entendido" disabled={busy} onPress={() => void dismissNotice(entry.opId, entry.trace)} />
              </View>
            </View>
          ) : (
            <View style={styles.recovered}>
              <View style={styles.amountRow}>
                <Text style={[t.rowTitle, { color: c.ink }]}>{formatMoney(Number(entry.fields.amountCents))}</Text>
                {/* #262: what she tried to save, so she can tell which payment it is. */}
                <Text style={[t.meta, { color: c.meta }]}>{formatShopDate(String(entry.fields.effectiveDate), today)}{methodName ? ' · ' + methodName : ''}</Text>
              </View>
              <Text style={[t.meta, { color: c.meta }]}>{paymentReviewLine(entry, today)}</Text>
              {similar.length > 0 && <SystemNotice tone="ocre" text={similarNotice(similar, orders)} />}
              {reviewing !== entry.opId ? <SystemButton level="terciario" label="Revisar pago" disabled={busy}
                onPress={() => { setReviewing(entry.opId); setChosen(null); setConfirmed(false); setFixedDate(null); }} /> : <>
                {future && (
                  <View style={styles.dateField}>
                    <Text style={[t.label, { color: c.meta }]}>Fecha en que se recibió</Text>
                    <DayChips value={fixedDate} today={localDate(today)} disabled={busy}
                      onChange={(next) => { if (!busy) { setFixedDate(next); setConfirmed(false); } }} />
                  </View>
                )}
                {future && dateWrong && <SystemNotice tone="terracota" text="Elige un día de hoy o anterior." />}
                {Number(entry.fields.amountCents) > 0 ? <>
                  <View accessibilityRole="radiogroup" accessibilityLabel="Elige el pedido">
                    {orders.filter((order) => order.state !== 'cancelado').map((order) => (
                      <PaperRow key={order.id} label={order.folio} detail={order.description}
                        plain selected={chosen === order.id} disabled={busy} onPress={() => { if (!busy) { setChosen(order.id); setConfirmed(false); } }} />
                    ))}
                  </View>
                  {chosen && <Toggle label="Ya revisé que este pago sigue sin anotarse" value={confirmed} onChange={setConfirmed} disabled={busy} />}
                </> : <Text style={[t.body, { color: c.meta }]}>Abre el pedido correcto y revisa el pago original antes de anularlo.</Text>}
                <View style={styles.reviewActions}>
                  {Number(entry.fields.amountCents) > 0 && <SystemButton label="Anotar en el pedido elegido" disabled={!chosen || !confirmed || busy || dateWrong} onPress={() => {
                    if (!chosen || !confirmed || writing.current || dateWrong || receivedDate === null) return;
                    const callScope = dataScope;
                    writing.current = true;
                    setBusy(true);
                    void api.change((deps) => reconcilePayment(deps, entry, chosen, confirmed, receivedDate ?? undefined), callScope)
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
                    ? <SystemButton level="terciario" label="Cerrar" disabled={busy} onPress={() => setReviewing(null)} />
                    : <SystemButton level="terciario" label="Ya lo revisé por separado" disabled={busy}
                      onPress={() => void dismissNotice(entry.opId, entry.trace)} />}
                </View>
              </>}
            </View>
          )}
        </View>
      );
    })}
    {api.message !== '' && <SystemNotice tone="ocre" text={api.message} />}
  </View>;
}

const styles = StyleSheet.create({
  section: { gap: spacing.s12 },
  reviewItem: { gap: spacing.s4 },
  recovered: { gap: spacing.s4 },
  amountRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: spacing.s8, rowGap: 2 },
  dateField: { gap: spacing.s8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.s8 },
  reviewActions: { gap: spacing.s8 },
});
