import { useState, useSyncExternalStore } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { orderLabel } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { formatMoney, formatShopDate } from '../catalog/format';
import {
  AGENDA_TABS, agendaDateTime, agendaDayLabel, agendaLocation, agendaOrders, agendaTabMatcher, nextDelivery,
  type AgendaTab,
} from '../order/agenda';
import { paymentSummary, type Payment } from '../order/payments';
import { quoteOrder, rejectedOrderCapture, similarOrders, type OrderRecord } from '../order/repository';
import { useQuoteClock } from '../quote/useQuoteClock';
import type { SessionApi } from '../shell/useSession';
import { paymentReviews } from '../order/payments';
import { useBack } from './back';
import { PaymentReview } from './OrderPayments';
import { rejectedOrderReason } from './deviceNotices';
import { ActionRow, ActionRows, AmountPanel, Body, Button, ChevronRow, Heading, Notice, Row, Screen, SearchBox, StateText, Tap } from './kit';
import { OrderDisclosure, TitleFilter } from './OrderKit';
import { SeasonResultsScreen } from './SeasonResultsScreen';
import { defaultSeason, SEASON_NAMES } from './seasonResults';
import { color, fontAssets, space, TARGET, type } from './theme';
import { StaleViewNotice } from './StaleViewNotice';

export function OrderStatus({ order }: { order: OrderRecord }) {
  return <StateText tone={order.state === 'cancelado' ? 'danger' : order.state === 'pendiente_anticipo' ? 'gold' : 'sage'}>
    {orderLabel(order.state, order.modality)}
  </StateText>;
}

export function PendingOrder({ order, onRetry, neutral }: { order: OrderRecord; onRetry: () => void; neutral?: boolean }) {
  // A practice order says so in the client and folio line of OrderDetail (#204), so nothing is left to retry here.
  if (order.practice) return null;
  if (!order.pending) return null;
  return <View>
    <Notice tone={neutral ? 'info' : 'warn'}>Por guardar en tu cuenta</Notice>
    <Button compact variant="quiet" label="Volver a intentar" onPress={onRetry} />
  </View>;
}

// The day of the Agenda is already 51 px, larger than any other title reaches with its cap (36 px), so it does not grow:
// «Próximos días» would break its words at 320 px. On the web it is a fixed size already (#256, r3).
const DAY_MAX_SCALE = 1;

const DAYS: Record<AgendaTab, string> = {
  hoy: 'Hoy',
  manana: 'Mañana',
  proximos: 'Próximos días',
  cancelados: 'Cancelados',
};

function RejectedOrders({ api, onRecover }: { api: SessionApi; onRecover: (order: OrderRecord) => void }) {
  const [discarding, setDiscarding] = useState<string | null>(null);
  const captures = api.failed.flatMap((entry) => {
    const order = rejectedOrderCapture(entry);
    return order ? [{ order, op: entry.op, why: rejectedOrderReason(entry.reason) }] : [];
  });
  const waiting = new Set(paymentReviews(api.failed, api.conflicts, api.orderData?.payments).map(({ opId }) => opId));
  if (!captures.length) return null;
  const today = new Date();
  return <View style={styles.alertPanel}>
    <Heading>Pedidos por revisar</Heading>
    {captures.map(({ order, op, why }) => <OrderDisclosure key={op.opId} label={order.folio + ' · ' + order.description}>
      <Body>{why} La captura quedó en este teléfono.</Body>
      {/* #262: the other phone got the same refusal and may have recovered it already. Only a warning. */}
      {similarOrders(order, api.orderData?.orders ?? []).map((same) =>
        <Notice key={same.id}>Ya hay un pedido igual en tu cuenta: {same.folio} · {same.description}. Revisa que no sea el mismo antes de recuperarlo.</Notice>)}
      <Body muted>{[formatShopDate(order.deliveryDate, today), order.deliveryTime, order.fields.address, order.fields.addressRefs].filter(Boolean).join(' · ')}</Body>
      {order.fields.recipientName && <Body muted>Recibe {order.fields.recipientName}</Body>}
      {order.fields.cardMessage && <Body muted>Tarjeta · {order.fields.cardMessage}</Body>}
      <AmountPanel label="Total capturado" amount={formatMoney(order.totalCents)} />
      {op.initialPayment && <Body muted>{waiting.has(op.opId) ? 'Anticipo por revisar' : 'Anticipo ya anotado'} · {formatMoney(Number(op.initialPayment.fields.amountCents))}</Body>}
      <Button compact label="Recuperar en una cotización" disabled={!api.catalog} onPress={() => onRecover(order)} />
      {discarding === op.opId ? <>
        <Body>{op.initialPayment && waiting.has(op.opId) ? `¿Descartar este pedido y su anticipo de ${formatMoney(Number(op.initialPayment.fields.amountCents))}?` : '¿Descartar la captura de este pedido?'}</Body>
        <ActionRows>
          <ActionRow label="Sí, descartar" tone="danger" onPress={() => void api.discardFailed(op.opId)} />
          <ActionRow label="Conservar" tone="blue" onPress={() => setDiscarding(null)} />
        </ActionRows>
      </> : <Button compact variant="quiet" label="Descartar captura" onPress={() => setDiscarding(op.opId)} />}
    </OrderDisclosure>)}
  </View>;
}

/** Accepted quotes that still have no order: what «Apartar un pedido» opens (P-37 A, #353). */
export function acceptedWithoutOrder(api: SessionApi): number {
  const orders = api.orderData?.orders ?? [];
  return (api.quoteData?.quotes ?? []).filter((quote) => quote.status === 'aceptada'
    && !quoteOrder(quote.id, orders, api.conflicts, api.failed)?.order).length;
}

export function OrdersScreen({ api, onSale, onOpen, onRecover, onQuote, onReserve }: {
  api: SessionApi; onSale: () => void; onOpen: (id: string, backLabel?: string) => void; onRecover: (order: OrderRecord) => void; onQuote: () => void;
  onReserve: (accepted: number) => void;
}) {
  const [results, setResults] = useState(false);
  const [tab, setTab] = useState<AgendaTab>('hoy');
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [lastOpenedOrder, setLastOpenedOrder] = useState<{ id: string; seq: number } | null>(null);
  const now = useQuoteClock();
  const openOrder = (id: string, backLabel?: string) => {
    setLastOpenedOrder((current) => ({ id, seq: (current?.seq ?? 0) + 1 }));
    onOpen(id, backLabel);
  };
  useBack(() => setMenuOpen(false), api.phase === 'lista' && menuOpen && !results);
  if (results) return <SeasonResultsScreen api={api} today={now} onDone={() => setResults(false)} onOpen={openOrder} onQuote={onQuote} />;
  const resultsLabel = 'Resultados de ' + SEASON_NAMES[defaultSeason(now).kind];
  return (
    <View style={styles.root}>
      <Screen contentStyle={styles.content}>
        <TitleFilter
          label={DAYS[tab]}
          accessibilityLabel={`Filtrar pedidos: ${DAYS[tab]}`}
          groupLabel="Vista de pedidos"
          open={menuOpen}
          onToggle={() => setMenuOpen((open) => !open)}
          options={AGENDA_TABS}
          value={tab}
          names={DAYS}
          onSelect={(option) => { setTab(option); setMenuOpen(false); }}
          titleStyle={styles.day}
          titleMaxScale={DAY_MAX_SCALE}
          iconSize={20}
        />
        {/* P-27 C2: the season's results start here, one row under the day (F-19). */}
        <ChevronRow label={resultsLabel} onPress={() => setResults(true)} />
        <SearchBox focusFrame value={query} onChangeText={setQuery} placeholder="Clienta o ramo" />
        {/* #353 and 13-referentes: the quick sale sits by the list it adds to, not alone at the foot after a gap (rule 4). */}
        <View style={styles.saleRow}>
          <Button compact variant="quiet" label="Venta en tienda" disabled={!api.ordersEnabled} onPress={onSale} />
        </View>
        {/* P-37 A (#353): an order is born from an accepted quote, so Pedidos names the way there, with how many wait.
            P-41: it sits by «Venta en tienda», the other way in, so at 200 % its count is not under the fold. */}
        {api.ordersEnabled && (() => {
          const accepted = acceptedWithoutOrder(api);
          return (
            <View style={styles.reserve}>
              <ChevronRow label="Apartar un pedido" onPress={() => onReserve(accepted)}
                note={accepted === 0 ? undefined : accepted === 1 ? '1 cotización aceptada sin pedido' : `${accepted} cotizaciones aceptadas sin pedido`} />
            </View>
          );
        })()}
        {!api.ordersEnabled && <Notice>{ORDERS_PAUSED}</Notice>}
        {(api.orderData?.unreadable ?? 0) > 0 && <Notice tone="warn">Hay pedidos o pagos que esta versión no puede mostrar.</Notice>}
        <RejectedOrders api={api} onRecover={onRecover} />
        <PaymentReview api={api} orders={api.orderData?.orders ?? []} payments={api.orderData?.payments ?? []}
          lastOpenedOrder={lastOpenedOrder} onOpen={openOrder} />
        {api.session?.linkedCode && <LastPullLine store={api.lastPull} />}
        <AgendaResults api={api} tab={tab} query={query} now={now} onOpen={openOrder} onTab={setTab} />
      </Screen>
    </View>
  );
}

/** Only this line follows the time of the last sync, so a quiet 12 s poll redraws nothing else (#233). */
function LastPullLine({ store }: { store: SessionApi['lastPull'] }) {
  const lastPullAt = useSyncExternalStore(store.subscribe, store.get, store.get);
  return <Body muted>{lastPullAt ? 'Última actualización desde tu cuenta · ' + agendaDateTime(lastPullAt) : 'Todavía no llegaron pedidos de tu cuenta.'}</Body>;
}

/**
 * What the right of an agenda row says (P-41, #349). Gold only for «Pagado», nothing left (rule 5); «Falta $X» never,
 * and neither «Pagado de más», which is money to give back, not something done.
 */
export function agendaAmount(state: OrderRecord['state'], balance: bigint, stale = false): { amount: string; paid: boolean } {
  if (state === 'cancelado') return { amount: 'Cancelado', paid: false };
  // R3 (2): a write whose view was not read again leaves this balance old; no figure until a read works.
  if (stale) return { amount: 'Saldo por leer', paid: false };
  if (balance > 0n) return { amount: 'Falta ' + formatMoney(balance), paid: false };
  if (balance < 0n) return { amount: 'Pagado de más ' + formatMoney(-balance), paid: false };
  return { amount: 'Pagado', paid: true };
}

export function AgendaResults({ api, tab, query, now, onOpen, onTab }: {
  api: SessionApi; tab: AgendaTab; query: string; now: Date; onOpen: (id: string) => void; onTab?: (tab: AgendaTab) => void;
}) {
  const orders = api.orderData?.orders ?? [];
  const clients = new Map(api.quoteData?.clients.map(({ id, name }) => [id, name]));
  const shifts = api.orderData?.shifts ?? [];
  const zones = api.orderData?.zones ?? [];
  const paymentsByOrder = new Map<string, Payment[]>();
  for (const payment of api.orderData?.payments ?? []) {
    const list = paymentsByOrder.get(payment.orderId);
    if (list) list.push(payment);
    else paymentsByOrder.set(payment.orderId, [payment]);
  }
  const dayLabels = new Map<string, string>();
  const labelForDay = (order: OrderRecord) => {
    let cached = dayLabels.get(order.deliveryDate);
    if (!cached) {
      cached = agendaDayLabel(order, now);
      dayLabels.set(order.deliveryDate, cached);
    }
    return cached;
  };
  const agenda = agendaOrders(orders, tab, now, query, clients, shifts.map(({ id }) => id));
  const matchesTab = agendaTabMatcher(tab, now);
  const today = localDate(now);
  const searching = query.trim() !== '';

  if (!agenda.orders.length) {
    const next = !searching && onTab && (tab === 'hoy' || tab === 'manana') ? nextDelivery(orders, tab, now) : null;
    return (
      <View style={styles.emptyWrap}>
        <Body muted>
          {searching ? 'No encontré pedidos con esa búsqueda.' : tab === 'cancelados' ? 'No hay pedidos cancelados.'
            : tab === 'proximos' ? 'No hay entregas programadas para después de mañana.' : `${DAYS[tab]} no hay entregas.`}
        </Body>
        {next && onTab && <ChevronRow label={`La próxima entrega: ${next.tab === "manana" ? "mañana" : next.label} · ${next.count} ${next.count === 1 ? 'pedido' : 'pedidos'}`}
          onPress={() => onTab(next.tab)} />}
      </View>
    );
  }

  return (
    <View style={styles.rows}>
      {/* R4 (Y): with «Saldo por leer» on every row, the same fixed notice says why and how to read again. */}
      <StaleViewNotice api={api} />
      {agenda.orders.map((order, index) => {
        const client = clients.get(order.clientId ?? '') ?? null;
        const shift = shifts.find(({ id }) => id === order.shiftId);
        const time = order.deliveryTime?.trim() || null;
        const { balance } = paymentSummary(order.totalCents, paymentsByOrder.get(order.id) ?? []);
        const showDay = tab === 'proximos' || tab === 'cancelados' || (tab === 'hoy' && order.deliveryDate < today)
          || (searching && !matchesTab(order));
        const detail = [
          client,
          // P-41 (#349, Von Restorff): the stage rides in the detail; what is left to charge sits on the right.
          order.state !== 'cancelado' ? orderLabel(order.state, order.modality) : null,
          !time && shift ? shift.label : null,
          agendaLocation(order, zones),
          showDay ? labelForDay(order) : null,
          order.practice ? 'Práctica' : order.pending ? 'Por guardar' : null,
        ].filter(Boolean).join(' · ');
        const { amount, paid } = agendaAmount(order.state, balance, api.viewStale === true);
        return (
          <Tap key={order.id} wide instant
            accessibilityLabel={`Ver pedido ${order.folio}, ${order.description}${time ? `, ${time}` : ''}, ${detail}, ${amount}`}
            style={[styles.agendaRow, index > 0 && styles.rowBorder]} onPress={() => onOpen(order.id)}>
            <Text style={styles.agendaTime}>{time ?? 'Sin hora'}</Text>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>{order.description}</Text>
              <Text style={type.small}>{detail}</Text>
            </View>
            <Text style={[styles.rowPrice, paid && styles.paid]}>{amount}</Text>
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.cream },
  content: { gap: space.md },
  day: { fontFamily: fontAssets.serif, fontSize: 51, lineHeight: 59, color: color.ink },
  alertPanel: { gap: space.sm, paddingVertical: space.sm, borderTopWidth: 1, borderBottomWidth: 1, borderColor: color.line },
  rows: { borderTopWidth: 1, borderColor: color.line },
  agendaRow: { minHeight: TARGET + 8, flexDirection: 'row', alignItems: 'baseline', gap: space.sm, paddingVertical: space.sm },
  rowBorder: { borderTopWidth: 1, borderTopColor: color.line },
  // P-53 (ronda 9, condición 1): las horas de la agenda van en Caslon tabular; Libre Franklin no trae `tnum` (QA #410, m1).
  agendaTime: { width: 58, flexShrink: 0, fontFamily: fontAssets.sansSemibold, fontSize: 13.5, lineHeight: 22, color: color.ink, fontVariant: ['tabular-nums'] },
  rowCopy: { flex: 1, minWidth: 0, gap: 2 },
  rowTitle: { fontFamily: fontAssets.serif, fontSize: 18, lineHeight: 24, color: color.ink },
  rowPrice: { flexShrink: 1, maxWidth: '45%', textAlign: 'right', fontFamily: fontAssets.sansSemibold, fontSize: 18, lineHeight: 24, color: color.ink, fontVariant: ['tabular-nums'] },
  paid: { color: color.goldText },
  emptyWrap: { paddingVertical: space.lg },
  // AG-370: air, not a divider, sets it apart from the order rows; the count is inside the target.
  reserve: {},
  saleRow: { alignItems: 'flex-end', marginTop: -space.sm },
});
