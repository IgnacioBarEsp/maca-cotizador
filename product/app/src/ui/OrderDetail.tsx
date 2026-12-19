// El pedido (#416, paso 11): a dónde va, cuánto falta y qué lleva, con el paso siguiente siempre abajo. Lo que se hace
// pocas veces (comprobante, corregir, cancelar) queda al final.
import { useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { correctionStates, deliveriesOf, type OrderState } from '../../../shared/src/domain/order';
import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { formatMoney, formatShopClockTime, formatShopDate } from '../catalog/format';
import { startMaking, UNDONE } from '../order/advance';
import { agendaDateTime, agendaDayLabel } from '../order/agenda';
import { PAYMENT_NAMES, paymentSummary, type Payment } from '../order/payments';
import { cancelAgreement } from '../order/receipt';
import type { OrderRecord } from '../order/repository';
import { moveOrder } from '../order/state';
import { openClientContact } from '../platform/clientContact';
import { successHaptic } from '../platform/haptics';
import { openMap } from '../platform/maps';
import { shareQuoteText } from '../platform/share';
import { shareFeedback } from '../platform/share-result';
import { completePhone, looksLikePhone, visibleText } from '../quote/phone';
import { readPhotos } from '../quote/referencePhotos';
import { REFRESH_FAILED } from '../shell/session-action';
import type { SessionApi } from '../shell/useSession';
import { useBack } from './kit';
import { phoneForDisplay, unbrokenFolio, unitWord } from './labels';
import { OrderOutcome } from './OrderOutcome';
import { OrderPayments } from './OrderPayments';
import { clientNews, correctionStages, NEXT_LABEL, newsLabel, nextStep, receiverLine, stageDetail, stageIndex, stageLabel, STAGES } from '../order/stage';
import { StoredPhoto } from './QuotePhotos';
import { screenMessage, StaleViewNotice } from './StaleViewNotice';
import { SystemSheet } from './system/BottomSheet';
import { SystemButton } from './system/Button';
import { Chip } from './system/Chips';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { PhotoFrame } from './system/PhotoCard';
import { useSystem } from './system/SystemProvider';
import { SystemField } from './system/TextField';
import { TopBar } from './system/TopBar';
import { spacing } from './system/tokens';
import { useImageSource } from './useImage';

type Panel = 'correction' | 'cancel' | 'payments' | 'payment-history' | 'history';
const REREAD = 'Se activa al volver a leer el pedido';

const dialable = (number: string): string | null => (looksLikePhone(number) ? completePhone(number) : null);
const shownPhone = (number: string): string => {
  const phone = dialable(number);
  return phone ? phoneForDisplay(phone).replace(/ /g, ' ') : number;
};

export function OrderDetail({ api, order, onBack, recovered, backLabel = 'Pedidos', savedNotice, onDeliver, onReceipt }: {
  api: SessionApi; order: OrderRecord; onBack: () => void; recovered: boolean; backLabel?: string; savedNotice?: string; onDeliver: () => void; onReceipt: () => void;
}) {
  const { c, t } = useSystem();
  const insets = useSafeAreaInsets();
  const [now] = useState(() => new Date());
  const [mode, setMode] = useState<Panel | null>(null);
  const [reason, setReason] = useState('');
  const [target, setTarget] = useState<OrderState | null>(null);
  const [busy, setBusy] = useState(false);
  const [paymentSaved, setPaymentSaved] = useState<number | null>(null);
  // El estado de antes del último avance, para deshacerlo, y el que quedó: si cambia por otra vía, ya no se ofrece.
  const [advanced, setAdvanced] = useState<{ from: OrderState; to: OrderState } | null>(null);
  const [feedback, setFeedback] = useState('');
  const writing = useRef(false);
  const state = order.state;
  const step = nextStep(state);
  const earlier = correctionStages(correctionStates(state, order.modality), state);
  const shift = api.orderData?.shifts.find(({ id }) => id === order.shiftId)?.label;
  const client = api.quoteData?.clients.find(({ id }) => id === order.clientId);
  const model = api.catalog?.models.find(({ id }) => id === order.modelId);
  const { uri: photo, pending: photoPending } = useImageSource(api, model?.photoKey);
  const clientPhotos = readPhotos(order.fields);
  const payments = (api.orderData?.payments ?? []).filter(({ orderId }) => orderId === order.id);
  const { paid, balance } = paymentSummary(order.totalCents, payments);
  // Lote 1 (Astra B2, R2): the write was saved but the view was not read again, so the balance on screen is old. Until a
  // read works no figure of that balance is shown and nothing that depends on it is offered.
  const stale = api.viewStale === true;
  const paused = !api.ordersEnabled;
  const locked = busy || paused || stale;
  const why = stale ? REREAD : paused ? 'Los pedidos están en pausa' : undefined;
  const shipping = order.modality === 'envio';
  const gift = order.fields.gift === true || order.id.startsWith('cf-');
  const text = (key: string) => (typeof order.fields[key] === 'string' ? String(order.fields[key]).trim() : '');
  const when = [agendaDayLabel(order, now), shift, order.deliveryTime && formatShopClockTime(order.deliveryTime)].filter(Boolean).join(' · ');
  const recipient = text('recipientName');
  const address = shipping ? text('address') : '';
  const recipientPhone = shipping && !order.fields.anonymizedAt ? visibleText(text('recipientPhone')) : '';
  const pickupName = order.fields.pickupByOther === true ? recipient || 'otra persona' : client?.name || recipient;
  // #288 (P-10) in the detail: the folio never splits at its hyphen at 200 %, and the reader still hears it as stored.
  const clientLine = [client?.name, order.folio, order.practice ? 'Práctica' : null].filter(Boolean).join(' · ');

  const setSaving = (value: boolean) => { writing.current = value; setBusy(value); };
  const showPanel = (panel: Panel | null) => {
    // REFRESH_FAILED stays until a read works: closing the sheet must not hide that the view is out of date.
    api.setMessage((message) => (message === REFRESH_FAILED ? message : ''));
    setMode(panel);
    setPaymentSaved(null);
    setFeedback('');
    setReason('');
    setTarget(null);
  };
  const closePanel = () => showPanel(null);
  const select = (panel: Panel) => { if (!writing.current) showPanel(panel); };
  const back = () => {
    if (writing.current) return;
    if (mode) closePanel();
    else onBack();
  };
  useBack(back, api.phase === 'lista');
  const run = async (action: () => Promise<boolean | null>): Promise<boolean> => {
    if (writing.current || !api.ordersEnabled) return false;
    setSaving(true);
    try {
      const done = Boolean(await action());
      if (done) closePanel();
      return done;
    } finally {
      setSaving(false);
    }
  };
  const move = (to: OrderState, note?: string) => run(() => api.change((deps) => moveOrder(deps, order, to, note ? { reason: note } : {})));
  const advance = async (to: OrderState) => {
    const from = state;
    const done = to === 'en_produccion' ? await run(() => api.change((deps) => startMaking(deps, order, paid > 0n))) : await move(to);
    if (!done) return;
    successHaptic();
    setAdvanced({ from, to });
  };
  const goNext = () => {
    if (locked || !step) return undefined;
    if (step !== 'entregar') return advance(step === 'armar' ? 'en_produccion' : 'listo');
    api.setMessage('');
    onDeliver();
    return undefined;
  };
  const undo = async () => { if (advanced && await move(advanced.from, UNDONE)) setAdvanced(null); };
  const correct = async () => { if (target && await move(target, reason)) setAdvanced(null); };
  const tell = newsLabel(client?.name ?? null);
  const share = async () => setFeedback(shareFeedback(await shareQuoteText(clientNews(order, client?.name ?? null))));

  const paymentNotice = mode ? null : paymentSavedNotice(paymentSaved, state, balance, stale);
  const problem = mode ? '' : screenMessage(api.message);
  const at = stageIndex(state);
  const movements = orderMovements(order, payments, api.session?.author, now);
  const contact = (who: string, number: string) => {
    const phone = dialable(number);
    return phone ? (
      <View style={styles.actions}>
        <SystemButton level="terciario" inline label="Llamar" accessibilityLabel={`Llamar a ${who}`} disabled={busy} onPress={() => { void openClientContact('call', phone).catch(() => {}); }} />
        <SystemButton level="terciario" inline label="Escribir" accessibilityLabel={`Escribir a ${who}`} disabled={busy} onPress={() => { void openClientContact('write', phone).catch(() => {}); }} />
      </View>
    ) : null;
  };

  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <TopBar backLabel={backLabel} onBack={back} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.head}>
          <PhotoFrame uri={photo} pending={photoPending} size="mini" style={styles.photo} />
          <View style={styles.copy}>
            <Text accessibilityRole="header" style={[t.screenTitle, { color: c.ink }]}>{order.description}</Text>
            <Text style={[t.meta, { color: c.meta }]}>{unbrokenFolio(clientLine)}</Text>
            <Text style={[t.rowTitle, { color: c.ink }]}>{when}</Text>
          </View>
        </View>

        {state === 'cancelado' ? (
          <View>
            <Text style={[t.sectionTitle, { color: c.terracota }]}>Cancelado</Text>
            {text('cancelNote') ? <Text style={[t.body, { color: c.ink }]}>{text('cancelNote')}</Text> : null}
          </View>
        ) : (
          <View accessible accessibilityRole="image" accessibilityLabel={`Va en ${stageLabel(state)}${state === 'en_camino' ? ', ya salió' : ''}. Paso ${at + 1} de 4`} style={styles.stages}>
            {STAGES.map((label, index) => (
              <View key={label} aria-hidden importantForAccessibility="no-hide-descendants" style={styles.stage}>
                <View style={[styles.bar, { backgroundColor: index > at ? c.line : at === 3 ? c.salvia : c.ink }]} />
                <Text style={[index === at ? t.metaStrong : t.meta, { color: index === at ? c.ink : c.meta }]}>{index === at ? stageDetail(state) : label}</Text>
              </View>
            ))}
          </View>
        )}

        {recovered ? <Notice text="Tu socia ya había convertido esta cotización. Usa el folio que quedó en la cuenta." /> : null}
        {savedNotice && !mode && !advanced && (order.origin !== 'mostrador' || (state === 'entregado' && balance === 0n)) ? <Notice tone="salvia" text={savedNotice} /> : null}
        {/* Lote 1: without an account the order lives only on this phone, so there is nothing to retry. */}
        {api.session?.linkedCode && order.pending && !order.practice
          ? <Notice text="Por guardar en tu cuenta" action={{ label: 'Volver a intentar', onPress: () => { if (!writing.current) void api.sync(); } }} /> : null}
        {paused ? <Notice tone="ocre" text={ORDERS_PAUSED} /> : null}
        {order.folioReview ? <Notice tone="ocre" text={unbrokenFolio(`Confirma el folio ${order.folio} con tu cliente.`)} /> : null}
        <StaleViewNotice api={api} label="Volver a leer el pedido" />
        {paymentNotice ? <Notice tone="salvia" text={paymentNotice} /> : null}
        {feedback ? <Notice text={feedback} /> : null}
        {problem ? <Notice tone="terracota" text={problem} /> : null}

        <Section title={shipping ? 'A domicilio' : 'Recoge en tienda'}>
          {gift ? (
            <View>
              <Text style={[t.meta, { color: c.meta }]}>Modalidad: Recoge en tienda · Envío: $0</Text>
            </View>
          ) : null}
          {address ? (
            <View>
              <Text selectable style={[t.body, { color: c.ink }]}>{address}</Text>
              {text('addressRefs') ? <Text style={[t.meta, { color: c.meta }]}>{text('addressRefs')}</Text> : null}
              <View style={styles.actions}>
                <SystemButton level="terciario" inline label="Abrir mapa" disabled={busy} onPress={() => { void openMap(address).catch(() => {}); }} />
              </View>
            </View>
          ) : null}
          {shipping && (recipient || recipientPhone) ? (
            <View>
              <Text style={[t.body, { color: c.ink }]}>{recipient ? `Recibe ${recipient}` : 'Teléfono de quien recibe'}</Text>
              {recipientPhone ? <Text selectable style={[t.meta, { color: c.meta }]}>{shownPhone(recipientPhone)}</Text> : null}
              {recipientPhone ? contact('quien recibe', recipientPhone) : null}
            </View>
          ) : null}
          {shipping ? null : <Text style={[t.body, { color: c.ink }]}>{pickupName ? `Recoge ${pickupName}` : 'No se anotó quién recoge.'}</Text>}
          {client?.phone && !order.fields.anonymizedAt ? (
            <View>
              <Text style={[t.body, { color: c.ink }]}>{`Clienta: ${client.name}`}</Text>
              {contact('la clienta', client.phone)}
            </View>
          ) : null}
          {text('cardMessage') ? (
            <View>
              <Text style={[t.label, { color: c.meta }]}>Mensaje para la tarjeta</Text>
              <Text selectable style={[t.body, { color: c.ink }]}>{text('cardMessage')}</Text>
            </View>
          ) : null}
        </Section>

        <Section title="Pago">
          {stale ? <Text style={[t.body, { color: c.meta }]}>{state === 'cancelado' ? 'Lo pagado se ve al volver a leer el pedido.' : 'El saldo se ve al volver a leer el pedido.'}</Text> : (
            <View>
              <Text style={[t.label, { color: state !== 'cancelado' && balance > 0n ? c.ocre : c.salvia }]}>
                {state === 'cancelado' ? 'Pagado' : balance > 0n ? 'Falta cobrar' : balance < 0n ? 'Pagado de más' : 'Pagado completo'}
              </Text>
              <Figure figure={formatMoney(state === 'cancelado' ? paid : balance === 0n ? order.totalCents : balance < 0n ? -balance : balance)} />
              {state === 'cancelado' ? null : (
                <Text style={[t.meta, { color: c.meta }]}>
                  {`Pagado ${formatMoney(paid)} de ${formatMoney(order.totalCents)}${shipping && order.shippingCents > 0 ? `, con envío de ${formatMoney(order.shippingCents)}` : ''}`}
                </Text>
              )}
            </View>
          )}
          {state === 'cancelado' ? <Text style={[t.body, { color: c.meta }]}>{cancelAgreement(order)}</Text> : null}
          {state === 'pendiente_anticipo' && paid <= 0n && !stale ? <Text style={[t.body, { color: c.meta }]}>Todavía no da el anticipo.</Text> : null}
          <View>
            {balance > 0n && state !== 'cancelado' ? <ListRow title="Anotar pago" meta={why && `${why}.`} disabled={locked} onPress={() => select('payments')} /> : null}
            {payments.length > 0 ? <ListRow title="Ver pagos" meta={stale ? `${REREAD}.` : movementCount(payments.length)} disabled={busy || stale} onPress={() => select('payment-history')} /> : null}
          </View>
        </Section>

        <Section title="Qué lleva">
          {order.lines.length === 0 ? <Text style={[t.body, { color: c.meta }]}>Este pedido no tiene receta guardada.</Text> : null}
          {order.lines.map((line, index) => line.type === 'material'
            ? <ListRow key={index} title={line.name} meta={line.note || undefined} value={`${line.qty} ${unitWord(line.measure === 'paquete' ? 'paquete' : line.recipeUnit, Number(line.qty))}`} />
            : <ListRow key={index} title={line.label} value={formatMoney(line.amountCents)} />)}
        </Section>

        {clientPhotos.length > 0 ? (
          <Section title="Fotos de la clienta">
            <View style={styles.photos}>
              {clientPhotos.map((item, index) => (
                <View key={item.key} style={styles.clientPhoto}>
                  <View accessible accessibilityRole="image" accessibilityLabel={item.note || `Foto de la clienta ${index + 1}`}><StoredPhoto api={api} photo={item} size="grande" /></View>
                  {item.note ? <Text style={[t.meta, { color: c.meta }]}>{item.note}</Text> : null}
                </View>
              ))}
            </View>
          </Section>
        ) : null}

        <View>
          <ListRow title="Comprobante del pedido" meta={stale ? `${REREAD}.` : undefined} disabled={busy || stale} onPress={() => { api.setMessage(''); onReceipt(); }} />
          <ListRow title="Historial del pedido" meta={stale ? `${REREAD}.` : movementCount(movements.length)} disabled={busy || stale} onPress={() => select('history')} />
          {!paused && earlier.length > 0 ? <ListRow title="Corregir la etapa" meta="Si la marcaste por error" disabled={busy} onPress={() => select('correction')} /> : null}
          {!paused && state !== 'entregado' && state !== 'cancelado'
            ? <View style={styles.cancel}><SystemButton level="terciario" destructive inline style={styles.textAction} label="Cancelar pedido" disabled={busy} onPress={() => select('cancel')} /></View> : null}
        </View>
      </ScrollView>

      {step ? (
        <View style={[styles.footer, { borderTopColor: c.line, backgroundColor: c.surface, paddingBottom: spacing.s12 + insets.bottom }]}>
          {/* Fijo en el pie: se ve aunque el pedido esté desplazado, y dura hasta el siguiente paso o salir. */}
          {advanced && advanced.to === state && !mode && !stale ? (
            <View style={styles.undo}>
              <Notice tone="salvia" text={state === 'en_camino' ? 'Ya salió.' : `Pasó a ${stageLabel(state)}.`} action={{ label: 'Deshacer', disabled: busy, onPress: () => void undo() }} />
            </View>
          ) : null}
          <SystemButton label={NEXT_LABEL[step]} haptic busy={busy && !mode} busyLabel="Guardando…" disabled={locked} reason={why} onPress={goNext} />
          {state === 'listo' && shipping ? <SystemButton level="terciario" label="Ya salió" disabled={locked} onPress={() => advance('en_camino')} /> : null}
          {state === 'listo' && !shipping && tell ? <SystemButton level="terciario" label={`${tell} que ya está listo`} disabled={busy} onPress={share} /> : null}
        </View>
      ) : null}

      <SystemSheet open={mode === 'payments' || mode === 'payment-history'} title={mode === 'payment-history' ? 'Pagos' : 'Anotar pago'} dismissible={!busy} onClose={back}>
        <OrderPayments key={mode ?? 'cerrada'} api={api} order={order} payments={payments} historyFirst={mode === 'payment-history'} saving={busy}
          onPaymentSaved={(cents) => { closePanel(); setPaymentSaved(cents); }} onSavingChange={setSaving} />
      </SystemSheet>
      <SystemSheet open={mode === 'history' && !stale} title="Historial del pedido" onClose={back}>
        <OrderHistory movements={movements} />
      </SystemSheet>
      <SystemSheet open={mode === 'cancel' && state !== 'entregado' && state !== 'cancelado'} title="Cancelar pedido" dismissible={!busy} onClose={back}>
        <OrderOutcome api={api} order={order} busy={busy} paidLabel={stale ? undefined : 'Pagado ' + formatMoney(paid)} run={(action) => void run(action)} onBack={back} />
      </SystemSheet>
      <SystemSheet open={mode === 'correction' && earlier.length > 0} title="Corregir la etapa" dismissible={!busy} onClose={back}
        footer={<SystemButton label="Guardar cambio" busy={busy} busyLabel="Guardando…" disabled={busy || !target || !reason.trim()}
          reason={!target ? 'Elige la etapa' : !reason.trim() ? 'Escribe qué pasó' : undefined} onPress={correct} />}>
        <Text style={[t.body, { color: c.meta }]}>{`Ahora va en ${stageLabel(state)}. ¿En cuál va de verdad?`}</Text>
        <View accessibilityRole="radiogroup" accessibilityLabel="Etapa" style={styles.chips}>
          {earlier.map((item) => <Chip key={item.state} role="radio" label={item.label} selected={target === item.state} disabled={busy} onPress={() => setTarget(item.state)} />)}
        </View>
        <SystemField label="Qué pasó" multiline editable={!busy} value={reason} onChangeText={setReason} />
        {screenMessage(api.message) !== '' ? <Notice tone="terracota" text={api.message} /> : null}
      </SystemSheet>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const { c, t } = useSystem();
  return <View style={styles.section}><Text accessibilityRole="header" style={[t.sectionTitle, { color: c.ink }]}>{title}</Text>{children}</View>;
}

function Figure({ figure }: { figure: string }) {
  const { c, t } = useSystem();
  return <Text style={[t.screenTitle, t.money, { color: c.figure }]}>{figure}</Text>;
}

/** R2 de Astra (E): the notice of a saved payment says a balance; once the order is cancelled it owes none, so it goes. */
export function paymentSavedNotice(cents: number | null, state: OrderRecord['state'], balance: bigint, stale: boolean): string | null {
  return cents === null || state === 'cancelado' ? null : paymentSavedLine(cents, balance, stale);
}

/** Lote 1, punto 1: the notice after a payment says how much and what is left, from the balance just recomputed. */
export function paymentSavedLine(cents: number, balance: bigint, stale = false): string {
  if (stale) return 'Pago de ' + formatMoney(cents) + ' anotado. El saldo se ve al volver a leer el pedido.';
  const rest = balance < 0n ? 'Pagado de más ' + formatMoney(-balance) : balance === 0n ? 'Ya está pagado' : 'Falta ' + formatMoney(balance);
  return 'Pago de ' + formatMoney(cents) + ' anotado · ' + rest;
}

const movementCount = (count: number) => (count === 1 ? '1 movimiento' : `${count} movimientos`);

export interface OrderMovement { id: string; at: string; title: string; detail: string; note: string | null }

/** Lo que pasó con el pedido, de lo último a lo primero. Sin saber quién usa el teléfono no dice quién lo hizo. */
export function orderMovements(order: OrderRecord, payments: Payment[], author: string | null | undefined, now: Date): OrderMovement[] {
  const who = (by: string | null | undefined) => (!author ? null : by === author ? 'Tú' : 'Tu socia');
  const line = (...parts: (string | null)[]) => parts.filter(Boolean).join(' · ');
  return [
    { id: 'created', at: order.createdAt, title: 'Pedido guardado', detail: agendaDateTime(order.createdAt), note: null },
    ...order.stateHistory.map((change, index) => ({
      id: 'state-' + index, at: change.at, title: change.to === 'en_camino' ? 'Ya salió' : stageLabel(change.to),
      detail: line(agendaDateTime(change.at), who(change.by)), note: change.reason ?? null,
    })),
    ...deliveriesOf(order.fields).map((delivery, index) => ({
      id: 'delivery-' + index, at: delivery.deliveryCapturedAt, title: 'Entrega · ' + agendaDateTime(delivery.deliveredAt),
      detail: line(receiverLine(delivery), who(delivery.deliveryCapturedBy)), note: null,
    })),
    ...payments.map((payment) => ({
      id: 'payment-' + payment.id, at: payment.createdAt,
      title: (payment.reverses ? 'Pago anulado' : 'Pago') + ' · ' + formatMoney(payment.amountCents),
      detail: line(formatShopDate(payment.effectiveDate, now), PAYMENT_NAMES[payment.method], who(payment.createdBy)), note: payment.note,
    })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

/** Va en su hoja: se consulta pocas veces y no debe pesar más que la receta. */
export function OrderHistory({ movements }: { movements: readonly OrderMovement[] }) {
  return <View>{movements.map(({ id, title, detail, note }) => <ListRow key={id} title={title} meta={[detail, note ?? ''].filter(Boolean)} />)}</View>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing.page, paddingBottom: spacing.s32, gap: spacing.s24 },
  head: { flexDirection: 'row', gap: spacing.s16 },
  photo: { width: 88 },
  copy: { flex: 1, minWidth: 0, gap: spacing.s4 },
  stages: { flexDirection: 'row', gap: spacing.s8 },
  stage: { flex: 1, minWidth: 0, gap: spacing.s4 },
  bar: { height: 4, borderRadius: 2 },
  section: { gap: spacing.s12 },
  // El texto del botón cae en el margen; su zona de toque sobresale 12 a la izquierda.
  actions: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.s8, marginLeft: -spacing.s12 },
  textAction: { marginLeft: -spacing.s12 },
  photos: { flexDirection: 'row', gap: spacing.s12 },
  clientPhoto: { flex: 1, maxWidth: '50%', gap: spacing.s4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 },
  cancel: { paddingTop: spacing.s12 },
  undo: { paddingBottom: spacing.s8 },
  footer: { borderTopWidth: 1, paddingHorizontal: spacing.page, paddingTop: spacing.s12, gap: spacing.s4 },
});
