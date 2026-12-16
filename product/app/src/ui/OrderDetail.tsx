import { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { correctionStates, deliveriesOf, nextOrderState, orderLabel, type OrderState } from '../../../shared/src/domain/order';
import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { formatMoney, formatShopClockTime, formatShopDate } from '../catalog/format';
import { agendaDateTime, agendaDayLabel } from '../order/agenda';
import { PAYMENT_NAMES, paymentSummary, type Payment } from '../order/payments';
import type { OrderRecord } from '../order/repository';
import { moveOrder, NEXT_ACTION } from '../order/state';
import { openClientContact } from '../platform/clientContact';
import { successHaptic } from '../platform/haptics';
import { playSound } from '../platform/sounds';
import { completePhone, looksLikePhone, visibleText } from '../quote/phone';
import type { SessionApi } from '../shell/useSession';
import { bouquetFor } from './art';
import { ActionRow, ActionRows, BackBar, Body, Button, Heading, Notice, Photo, RecipeRow, Screen, TextAction, Title, useBack } from './kit';
import { phoneForDisplay } from './labels';
import { OrderDisclosure, OrderWrite, PaperRow } from './OrderKit';
import { OrderOutcome } from './OrderOutcome';
import { cancelAgreement } from '../order/receipt';
import { REFRESH_FAILED } from '../shell/session-action';
import { readPhotos } from '../quote/referencePhotos';
import { StoredPhoto } from './QuotePhotos';
import { OrderPayments } from './OrderPayments';
import { OrderReceiptScreen } from './OrderReceiptScreen';
import { PendingOrder } from './OrdersScreen';
import { KeyboardRoom, Modal } from './sheet';
import { screenMessage, StaleViewNotice } from './StaleViewNotice';
import { color, fontAssets, radius, space, type } from './theme';
import { useImageSource } from './useImage';

type Panel = 'correction' | 'advance' | 'deposit' | 'delivery' | 'delivery-payment' | 'cancel' | 'payments' | 'payment-history' | 'receipt';
// P-41 (#349, goal gradient): an order is born reserved, so «Apartado» is the first stretch and fills on «Confirmado»;
// «Armar» fills only once the bouquet is being made. «Falta anticipo» has no stretch filled yet.
const DELIVERY_STEPS = ['Apartado', 'Armar', 'Listo', 'Entregar'];
const STEP_OF: Partial<Record<OrderState, number>> = { confirmado: 0, en_produccion: 1, listo: 2, en_camino: 3, entregado: 4 };

/** Which stretch of the order's bar is the current one; -1 before the deposit, 4 once delivered. */
export function orderStep(state: OrderState): number {
  return STEP_OF[state] ?? -1;
}

export function OrderDetail({ api, order, onBack, recovered, backLabel = 'Pedidos', onAgenda, savedNotice }: {
  api: SessionApi; order: OrderRecord; onBack: () => void; recovered: boolean; backLabel?: string; onAgenda: () => void; savedNotice?: string;
}) {
  const [now] = useState(() => new Date());
  const [mode, setMode] = useState<Panel | null>(null);
  const [reason, setReason] = useState('');
  const [target, setTarget] = useState<OrderState | null>(null);
  const [busy, setBusy] = useState(false);
  const [paymentSaved, setPaymentSaved] = useState<number | null>(null);
  const [showSavedNotice, setShowSavedNotice] = useState(Boolean(savedNotice));
  const writing = useRef(false);
  const sheet = useRef<View>(null);
  const state = order.state;
  const next = nextOrderState(state, order.modality);
  const earlier = correctionStates(state, order.modality);
  const shift = api.orderData?.shifts.find(({ id }) => id === order.shiftId)?.label;
  const client = api.quoteData?.clients.find(({ id }) => id === order.clientId);
  const model = api.catalog?.models.find(({ id }) => id === order.modelId);
  const { uri: photo, pending: photoPending } = useImageSource(api, model?.photoKey);
  const payments = (api.orderData?.payments ?? []).filter(({ orderId }) => orderId === order.id);
  const { paid, balance } = paymentSummary(order.totalCents, payments);
  const needsAdvance = state === 'pendiente_anticipo' && paid <= 0n;
  const nextLabel = next === 'entregado' ? 'Marcar entregado'
    : needsAdvance ? 'Anotar anticipo' : state === 'en_produccion' && order.modality === 'envio' ? 'Marcar en espera de envío' : NEXT_ACTION[state];
  // Lote 1 (Astra B2, R2): the write was saved but the view was not read again, so the balance on screen is old. Until a
  // read works (the session's `viewStale`, never the notice: R2 A) no figure of that balance is shown and nothing that depends on it
  // is offered: no payment, no delivery with «Cobrar ahora», no receipt to share (R2, A).
  const stale = api.viewStale === true;
  const locked = busy || !api.ordersEnabled || stale;
  // Lote 1: the big figure is the balance, so at zero it reads «Saldo $0.00», never «Pagado $0.00» over a paid order.
  const balanceLabel = balance < 0n ? 'Pagado de más' : balance === 0n ? 'Saldo' : 'Falta cobrar';
  const shipping = order.modality === 'envio';
  const timing = [agendaDayLabel(order, now), shift, order.deliveryTime && formatShopClockTime(order.deliveryTime)].filter(Boolean).join(' · ');
  const recipient = typeof order.fields.recipientName === 'string' ? order.fields.recipientName.trim() : '';
  const pickupName = order.fields.pickupByOther === true ? recipient : client?.name || recipient;
  const pickup = order.fields.pickupByOther === true ? 'Recoge otra persona' : 'Recolección';
  const handoff = shipping ? (recipient ? 'Recibe ' + recipient : 'Envío') : (pickupName ? 'Recoge ' + pickupName : pickup);
  const address = shipping && typeof order.fields.address === 'string' && order.fields.address !== '' ? order.fields.address : null;
  const recipientPhone = shipping && !order.fields.anonymizedAt && typeof order.fields.recipientPhone === 'string'
    ? visibleText(order.fields.recipientPhone) : '';
  const contactPhone = looksLikePhone(recipientPhone) ? completePhone(recipientPhone) : null;
  const step = orderStep(state);
  const correctable = api.ordersEnabled && earlier.length > 0;
  const cancelable = api.ordersEnabled && state !== 'entregado' && state !== 'cancelado';
  const paymentOpen = mode === 'payments' || mode === 'deposit' || mode === 'delivery-payment' || mode === 'payment-history';
  const deliveryOpen = mode === 'delivery' && next === 'entregado';
  const cancelOpen = mode === 'cancel' && state !== 'entregado' && state !== 'cancelado';
  const sheetOpen = deliveryOpen || paymentOpen || cancelOpen;
  const keepDeliveryDraft = (mode === 'delivery' || mode === 'delivery-payment') && next === 'entregado';

  const focusSheet = () => {
    if (Platform.OS !== 'web') return;
    const element = sheet.current as unknown as HTMLElement | null;
    const heading = element?.querySelector<HTMLElement>('[data-testid="active-order-sheet"] [role="heading"]');
    heading?.setAttribute('tabindex', '-1');
    heading?.focus();
  };
  useEffect(() => {
    if (!sheetOpen) return;
    const frame = requestAnimationFrame(focusSheet);
    return () => cancelAnimationFrame(frame);
  }, [mode, sheetOpen]);

  const setSaving = (value: boolean) => {
    writing.current = value;
    setBusy(value);
  };
  const showPanel = (panel: Panel | null) => {
    // REFRESH_FAILED stays until a read works: closing the sheet must not hide that the view is out of date.
    api.setMessage((message) => (message === REFRESH_FAILED ? message : ''));
    setMode(panel);
    setPaymentSaved(null);
    setShowSavedNotice(false);
    setReason('');
    setTarget(null);
  };
  const closePanel = () => showPanel(null);
  const select = (panel: Panel) => { if (!writing.current) showPanel(panel); };
  const back = () => {
    if (writing.current) return;
    if (mode === 'delivery-payment') showPanel(next === 'entregado' ? 'delivery' : null);
    else if (mode) closePanel();
    else onBack();
  };
  useBack(back, api.phase === 'lista' && mode !== 'receipt');

  const run = async (action: () => Promise<boolean | null>) => {
    if (writing.current || !api.ordersEnabled) return;
    setSaving(true);
    try {
      if (await action()) {
        if (mode === 'delivery') {
          successHaptic();
          playSound('agua');
        }
        closePanel();
      }
    } finally {
      setSaving(false);
    }
  };
  const move = (to: OrderState, options: Parameters<typeof moveOrder>[3] = {}) => run(() => api.change((deps) => moveOrder(deps, order, to, options)));
  const goNext = () => {
    if (!next || writing.current) return;
    if (next === 'entregado') select('delivery');
    else if (needsAdvance) select('deposit');
    else {
      closePanel();
      void move(next, { hasAdvance: paid > 0n });
    }
  };
  const finishPayment = (cents: number) => {
    showPanel(mode === 'delivery-payment' && next === 'entregado' ? 'delivery' : null);
    setPaymentSaved(cents);
  };
  const paymentNotice = paymentSavedNotice(paymentSaved, state, balance, stale);
  const receiptRow = state !== 'entregado' && <>
    <ActionRow label="Comprobante del pedido" disabled={busy || stale} onPress={() => select('receipt')} />
    {stale && <Body muted>Se activa al volver a leer el pedido.</Body>}
  </>;
  const correctionRow = correctable && <ActionRow label="Volver a un estado anterior" disabled={busy} onPress={() => select('correction')} />;
  const cancelRow = cancelable && <ActionRow label="Cancelar pedido" tone="danger" disabled={busy} onPress={() => select('cancel')} />;
  if (mode === 'receipt' && !stale) return <OrderReceiptScreen api={api} order={order} onBack={closePanel} />;
  const footer = state !== 'cancelado' && <View style={styles.footer}>
    {state === 'entregado'
      ? <Button label="Ver comprobante" disabled={busy || stale} onPress={() => select('receipt')} />
      : nextLabel && <Button wrapLabel label={nextLabel} disabled={locked} onPress={goNext} />}
    {/* R3 (S): a button turned off says why, under it. */}
    {stale && <Body muted>Se activa al volver a leer el pedido.</Body>}
  </View>;
  const deliverySummary = (
    <OrderDisclosure inkSign label={shipping ? 'Datos del envío' : 'Datos de recolección'}>
      {address && <Body muted>{address}</Body>}
      {typeof order.fields.addressRefs === 'string' && order.fields.addressRefs !== '' && <Body muted>{order.fields.addressRefs}</Body>}
      {/* #260, P-12 A: one column. The label goes above and the number gets its own line, so with large text it keeps
          the whole width and never splits between two lines; the actions sit right under the number they dial. */}
      {recipientPhone && <View>
        <Body muted>Teléfono de quien recibe</Body>
        <Text selectable style={type.body}>{contactPhone ? phoneForDisplay(contactPhone).replace(/ /g, ' ') : recipientPhone}</Text>
        {contactPhone && <View style={styles.contactActions}>
          <TextAction label="Llamar" accessibilityLabel="Llamar a quien recibe" disabled={busy}
            onPress={() => { void openClientContact('call', contactPhone).catch(() => {}); }} />
          <TextAction label="Escribir" accessibilityLabel="Escribir a quien recibe" disabled={busy}
            onPress={() => { void openClientContact('write', contactPhone).catch(() => {}); }} />
        </View>}
      </View>}
      {shipping && order.shippingCents > 0 && <Body>{`Costo de envío\u00a0·\u00a0${formatMoney(order.shippingCents)}`}</Body>}
      {typeof order.fields.cardMessage === 'string' && order.fields.cardMessage !== '' && <Body muted>Tarjeta · {order.fields.cardMessage}</Body>}
      <Button compact variant="quiet" label="Ver en agenda" disabled={busy} onPress={() => { if (!writing.current) onAgenda(); }} />
    </OrderDisclosure>
  );
  const amountDue = balance > 0n ? formatMoney(balance) : undefined;
  const sheetLabel = cancelOpen ? 'Cancelar pedido' : deliveryOpen ? 'Entrega del ramo'
    : mode === 'deposit' ? 'Anotar anticipo' : mode === 'payment-history' ? 'Ver pagos' : 'Anotar pago';
  const clientPhotos = readPhotos(order.fields);
  const stepDescription = DELIVERY_STEPS.map((label, index) =>
    label + ': ' + (index === step ? 'paso actual' : index < step ? 'completado' : 'pendiente')).join('. ');

  return (
    <View style={styles.root}>
      <BackBar label={mode && !sheetOpen ? 'Pedido' : backLabel} onPress={back} />
      <Screen contentStyle={styles.content} footer={footer}>
        <View style={styles.group}>
          <View style={styles.titleRow}>
            <View style={styles.titleCopy}><Title>{order.description}</Title></View>
            <Photo uri={photo} pending={photoPending} fallback={bouquetFor(order.modelId ?? order.description)} height={64} style={styles.thumbnail} />
          </View>
          {/* #204, alternative B: «Práctica» is one more word of the line, with no pill. */}
          <Body muted>{[client?.name, order.folio, order.practice ? 'Práctica' : null].filter(Boolean).join(' · ')}</Body>
          <Text style={type.strong}>{timing}</Text>
          <Heading>{handoff}</Heading>
        </View>
        {state !== 'cancelado' && <View style={styles.steps} accessible accessibilityRole="image" accessibilityLabel={stepDescription}>
          {DELIVERY_STEPS.map((label, index) => (
            <View key={label} aria-hidden importantForAccessibility="no-hide-descendants" style={styles.step}>
              <View style={[styles.stepLine, index <= step && styles.reached, index === step && styles.current]} />
              <Text style={index === step ? styles.currentStep : type.small}>{label}</Text>
            </View>
          ))}
        </View>}
        <View style={styles.status}>
          <Heading>{orderLabel(state, order.modality)}</Heading>
        </View>
        {recovered && <Notice>Tu socia ya había convertido esta cotización. Usa el folio que quedó en la cuenta.</Notice>}
        {showSavedNotice && savedNotice && (order.origin !== 'mostrador' || (state === 'entregado' && balance === 0n))
          && <Notice tone="ok">{savedNotice}</Notice>}
        {/* Lote 1 (veredicto de Fable): without an account the order lives only on this phone, as «Solo en este teléfono» says,
            so there is no account to save it to and nothing to retry. */}
        {api.session?.linkedCode && <PendingOrder order={order} neutral onRetry={() => { if (!writing.current) void api.sync(); }} />}
        {!api.ordersEnabled && <Notice>{ORDERS_PAUSED}</Notice>}
        {order.folioReview && <Notice>Confirma el folio {order.folio} con tu cliente.</Notice>}
        {/* R4 (Fable): the notice of a view not read again is a state, fixed until a read works. */}
        <StaleViewNotice api={api} label="Volver a leer el pedido" />
        {!mode && screenMessage(api.message) !== '' && <Notice tone="error">{api.message}</Notice>}

        <View style={styles.group}>
          {state === 'cancelado' && stale ? <>
            {/* R3 (2): what was paid may have changed (a voided payment); that figure guides a refund, so it waits too. */}
            <Body muted>Pagado</Body>
            <Body>Lo pagado se ve al volver a leer el pedido.</Body>
            <Body muted>{cancelAgreement(order)}</Body>
          </> : state === 'cancelado' ? <>
            {/* Lote 1, punto 2 (V2): a cancelled order owes nothing; it shows what was paid and what was agreed. */}
            <Body muted>Pagado</Body>
            <Text style={type.bigPrice}>{formatMoney(paid)}</Text>
            <Body muted>{cancelAgreement(order)}</Body>
          </> : stale ? <>
            <Body muted>Saldo</Body>
            <Body>El saldo se ve al volver a leer el pedido.</Body>
          </> : <>
            <Body muted>{balanceLabel}</Body>
            <Text style={[type.bigPrice, balance > 0n && styles.positiveBalance]}>{formatMoney(balance < 0n ? -balance : balance)}</Text>
            <Body muted>Pagado {formatMoney(paid)} de {formatMoney(order.totalCents)}</Body>
          </>}
          {!mode && paymentNotice !== null && <Notice tone="ok">{paymentNotice}</Notice>}
          {balance > 0n && state !== 'cancelado'
            ? <><Button variant="ruled" label="Anotar pago" disabled={locked} onPress={() => select('payments')} />{stale && <Body muted>Se activa al volver a leer el pedido.</Body>}</>
            : (state !== 'cancelado' || payments.length > 0) && <>
              <ActionRow label="Ver pagos" disabled={busy || stale} onPress={() => select('payment-history')} />
              {stale && <Body muted>Se activa al volver a leer el pedido.</Body>}
            </>}
        </View>
        {needsAdvance && api.ordersEnabled && (mode === 'advance' ? <View style={styles.panel}>
          <Heading>Continuar sin anticipo</Heading>
          <OrderWrite plainLabel inkControl label="¿Por qué confirmas sin anticipo?" multiline editable={!busy} value={reason} onChangeText={setReason} />
          <Button variant="quiet" label="Confirmar pedido" disabled={busy || !reason.trim()} onPress={() => void move('confirmado', { advanceReason: reason })} />
          {screenMessage(api.message) !== '' && <Notice tone="error">{api.message}</Notice>}
          <Button variant="quiet" label="Volver al pedido" disabled={busy} onPress={back} />
        </View> : <Button variant="quiet" label="Continuar sin anticipo" disabled={busy} onPress={() => select('advance')} />)}

        {deliverySummary}

        {clientPhotos.length > 0 && <View style={styles.group}>
          <Heading>Fotos de la clienta</Heading>
          <View style={styles.clientPhotos}>
            {clientPhotos.map((item, index) => (
              <View key={item.key} accessible accessibilityRole="image" accessibilityLabel={item.note || `Foto de la clienta ${index + 1}`}><StoredPhoto api={api} photo={item} size="grande" /></View>
            ))}
          </View>
        </View>}

        {/* R3 (2): the history comes from the same old read; a voided payment would still show as paid. */}
        <OrderMovements order={order} payments={payments} author={api.session?.author} stale={stale} />
        <OrderDisclosure inkSign label="Receta del ramo">
          {/* #204, alternative A: rows on the cream with a thin line above each one; the first footer row closes them. */}
          <View>
            {order.lines.map((line, index) => <RecipeRow key={index} plain
              name={line.type === 'material' ? line.name : line.label}
              detail={line.type === 'material' ? line.qty + ' · ' + (line.measure === 'paquete' ? 'paquete' : line.recipeUnit) : formatMoney(line.amountCents)}
              stepper={null} note={line.type === 'material' ? line.note : undefined} />)}
          </View>
        </OrderDisclosure>

        {/* #204, footer round (C, chosen by Ignacio on 9 Dec 2026): the footer actions are house rows, red for what
            cancels, and each one opens its panel where it was. */}
        {mode === 'correction' && correctable ? <>
          <ActionRows>{receiptRow}</ActionRows>
          <View style={styles.panel}>
            <Heading>Volver a un estado anterior</Heading>
            <View accessibilityRole="radiogroup" accessibilityLabel="Estado anterior">
              {earlier.map((item) => <PaperRow key={item} plain selected={target === item} label={orderLabel(item, order.modality)}
                disabled={busy} onPress={() => setTarget(item)} />)}
            </View>
            <OrderWrite plainLabel inkControl label="Motivo del cambio" multiline editable={!busy} value={reason} onChangeText={setReason} />
            <Button variant="quiet" label="Guardar cambio" disabled={busy || !target || !reason.trim()}
              onPress={() => { if (target) void move(target, { reason }); }} />
            {screenMessage(api.message) !== '' && <Notice tone="error">{api.message}</Notice>}
            <Button variant="quiet" label="Volver al pedido" disabled={busy} onPress={back} />
          </View>
          <ActionRows>{cancelRow}</ActionRows>
        </> : <ActionRows>{receiptRow}{correctionRow}{cancelRow}</ActionRows>}
      </Screen>
      {sheetOpen && (
        <Modal transparent visible animationType="none" onRequestClose={back} onShow={focusSheet}
          aria-label={Platform.OS === 'web' ? sheetLabel : undefined}>
          <KeyboardRoom style={styles.veil}>
            <SafeAreaView ref={sheet} edges={['bottom']} style={styles.sheet}
              accessibilityViewIsModal={Platform.OS !== 'web'}>
              {keepDeliveryDraft && (
                <ScrollView style={!deliveryOpen && styles.hidden} aria-hidden={!deliveryOpen}
                  importantForAccessibility={deliveryOpen ? 'auto' : 'no-hide-descendants'}
                  keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sheetContent}>
                  <View testID={deliveryOpen ? 'active-order-sheet' : undefined} style={styles.sheetFields}>
                    <OrderOutcome api={api} order={order} mode="delivery" busy={busy}
                      deliveryContext={[timing, handoff, address].filter(Boolean).join(' · ')}
                      pickupName={shipping ? undefined : pickupName} amountDue={amountDue}
                      onCollect={() => select('delivery-payment')}
                      run={(action) => void run(action)} onBack={back} />
                  </View>
                </ScrollView>
              )}
              {paymentOpen && (
                <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sheetContent}>
                  <View testID="active-order-sheet" style={styles.sheetFields}>
                    <OrderPayments key={mode} api={api} order={order} payments={payments} advance={mode === 'deposit'}
                      historyFirst={mode === 'payment-history'} saving={busy}
                      settleBalance={mode === 'delivery-payment'}
                      onBack={back} onPaymentSaved={finishPayment} onSavingChange={setSaving} />
                  </View>
                </ScrollView>
              )}
              {cancelOpen && (
                <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sheetContent}>
                  <View testID="active-order-sheet" style={styles.sheetFields}>
                    <OrderOutcome api={api} order={order} mode="cancel" busy={busy} paidLabel={stale ? undefined : 'Pagado ' + formatMoney(paid)} run={(action) => void run(action)} onBack={back} />
                  </View>
                </ScrollView>
              )}
            </SafeAreaView>
          </KeyboardRoom>
        </Modal>
      )}
    </View>
  );
}

/** Lote 1, punto 1: the notice after a payment says how much and what is left, from the balance just recomputed. */
/** R2 de Astra (E): the notice of a saved payment says a balance; once the order is cancelled it owes none, so it goes. */
export function paymentSavedNotice(cents: number | null, state: OrderRecord['state'], balance: bigint, stale: boolean): string | null {
  return cents === null || state === 'cancelado' ? null : paymentSavedLine(cents, balance, stale);
}

export function paymentSavedLine(cents: number, balance: bigint, stale = false): string {
  if (stale) return 'Pago de ' + formatMoney(cents) + ' anotado. El saldo se ve al volver a leer el pedido.';
  const rest = balance < 0n ? 'Pagado de más ' + formatMoney(-balance) : 'Saldo ' + formatMoney(balance);
  return 'Pago de ' + formatMoney(cents) + ' anotado · ' + rest;
}

/** Lote 1, punto 2: «Cancelado · Acuerdo: Crédito», the agreement she chose when cancelling. */
function OrderMovements({ order, payments, author, stale = false }: { order: OrderRecord; payments: Payment[]; author?: string | null; stale?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const [now] = useState(() => new Date());
  const movements = [
    { id: 'created', at: order.createdAt, title: 'Pedido guardado', detail: agendaDateTime(order.createdAt), note: null },
    ...order.stateHistory.map((change, index) => ({
      id: 'state-' + index, at: change.at, title: orderLabel(change.to, order.modality),
      detail: agendaDateTime(change.at) + (change.by === author ? ' · Lo cambiaste tú' : ' · Lo cambió tu socia'),
      note: change.reason,
    })),
    ...deliveriesOf(order.fields).map((delivery, index) => ({
      id: 'delivery-' + index, at: delivery.deliveryCapturedAt, title: 'Entrega · ' + agendaDateTime(delivery.deliveredAt),
      detail: [delivery.receiverName, delivery.receiverRelation, delivery.deliveryCapturedBy === author ? 'La anotaste tú' : 'La anotó tu socia'].filter(Boolean).join(' · '),
      note: null,
    })),
    ...payments.map((payment) => ({
      id: 'payment-' + payment.id, at: payment.createdAt,
      title: (payment.reverses ? 'Pago anulado' : 'Pago') + ' · ' + formatMoney(payment.amountCents),
      detail: [formatShopDate(payment.effectiveDate, now), PAYMENT_NAMES[payment.method], payment.createdBy === author ? 'Lo anotaste tú' : 'Lo anotó tu socia'].join(' · '),
      note: payment.note,
    })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const long = movements.length > 4;
  const visible = long && !expanded ? movements.slice(0, 3) : movements;
  // R4 (Fable): the movements come from the same old read; the title stays and no figure is shown.
  if (stale) return <View style={styles.group}>
    <Heading>Historial del pedido</Heading>
    <Body muted>El historial se ve al volver a leer el pedido.</Body>
  </View>;
  return <View style={styles.group}>
    <Heading>Historial del pedido</Heading>
    {visible.map((entry) => <View key={entry.id} style={styles.entry}>
      <Body>{entry.title}</Body>
      <Body muted>{entry.detail}</Body>
      {entry.note && <Body muted>{entry.note}</Body>}
    </View>)}
    {order.state === 'cancelado' && typeof order.fields.cancelNote === 'string' && <Body muted>{order.fields.cancelNote}</Body>}
    {long && <Button compact variant="quiet" label={expanded ? 'Ver menos' : 'Ver los ' + movements.length + ' movimientos'}
      onPress={() => setExpanded(!expanded)} />}
  </View>;
}

const styles = StyleSheet.create({
  clientPhotos: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  root: { flex: 1, backgroundColor: color.cream },
  content: { gap: space.sm, paddingBottom: space.xxl },
  group: { gap: space.xs },
  contactActions: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  titleCopy: { flex: 1, minWidth: 0 },
  thumbnail: { width: 64 },
  steps: { flexDirection: 'row', gap: space.sm },
  step: { flex: 1, minWidth: 0 },
  stepLine: { height: 3, marginBottom: space.xs + 3, backgroundColor: color.switchOff },
  reached: { backgroundColor: color.ink },
  current: { height: 6, marginBottom: space.xs },
  currentStep: { ...type.small, fontFamily: fontAssets.sansBold, color: color.ink },
  status: { backgroundColor: color.paper, borderLeftWidth: 3, borderLeftColor: color.ink, padding: space.md, gap: space.xs },
  positiveBalance: { color: color.goldText },
  footer: { backgroundColor: color.cream, borderTopWidth: 1, borderTopColor: color.line, paddingHorizontal: space.xl, paddingVertical: space.sm },
  veil: { flex: 1, justifyContent: 'flex-end', backgroundColor: color.ink + '99' },
  sheet: { backgroundColor: color.cream, borderTopLeftRadius: radius.md, borderTopRightRadius: radius.md, maxHeight: '90%' },
  sheetContent: { padding: space.xl },
  sheetFields: { gap: space.sm },
  hidden: { display: 'none' },
  panel: { gap: space.sm },
  entry: { gap: space.xs },
});
