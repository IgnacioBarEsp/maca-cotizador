// Pedidos (#416, 5.1): lo que falta entregar, las cotizaciones y lo entregado, en tres pestañas; un buscador para todo, el
// calendario y «Por cobrar». Un solo botón lleno, abajo: «Nueva cotización».
import { CalendarDays, Plus } from 'lucide-react-native';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { localDate } from '../../../shared/src/domain/quote';
import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { formatMoney, formatShopDate } from '../catalog/format';
import { paymentReviews } from '../order/payments';
import { rejectedOrderCapture, similarOrders, type OrderRecord } from '../order/repository';
import type { QuoteRecord } from '../quote/repository';
import { useQuoteClock } from '../quote/useQuoteClock';
import type { SessionApi } from '../shell/useSession';
import { useBack } from './back';
import { rejectedOrderReason } from './deviceNotices';
import { PaymentReview } from './OrderPayments';
import { ordersPerDay } from './orderReserveView';
import { OrderRow, QuoteRow } from './OrderRow';
import { delivered, ordersOn, owing, quoteSections, quoteWord, searchAll, toDeliver, type OrderSection, type OrdersFocus, type OrdersTab } from './ordersView';
import { StaleViewNotice } from './StaleViewNotice';
import { SystemSheet } from './system/BottomSheet';
import { SystemButton } from './system/Button';
import { dayTitle } from './system/calendar';
import { CalendarPicker } from './system/CalendarPicker';
import { ActionChip } from './system/Chips';
import { ConfirmSheet } from './system/ConfirmSheet';
import { IconButton } from './system/IconButton';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { SystemSearch } from './system/SearchField';
import { useSystem } from './system/SystemProvider';
import { Tabs } from './system/Tabs';
import { LARGE_TEXT, useTextScale } from './textScale';
import { spacing } from './system/tokens';

const TABS = [{ id: 'entregar', label: 'Por entregar' }, { id: 'cotizaciones', label: 'Cotizaciones' }, { id: 'entregados', label: 'Entregados' }] as const;
const NOTHING: Record<OrdersTab, string> = {
  entregar: 'No hay pedidos por entregar.', cotizaciones: 'No hay cotizaciones en espera.', entregados: 'Aún no hay pedidos entregados.',
};

type Item =
  | { key: string; kind: 'titulo'; text: string; late: boolean }
  | { key: string; kind: 'pedido'; order: OrderRecord; when: 'hora' | 'dia' }
  | { key: string; kind: 'cotizacion'; quote: QuoteRecord; word?: string }
  | { key: string; kind: 'abrir'; label: string; count: number }
  | { key: string; kind: 'nada'; text: string };

const title = (text: string, late = false): Item => ({ key: `titulo-${text}`, kind: 'titulo', text, late });
const orderItems = (sections: readonly OrderSection[]): Item[] => sections.flatMap((section) => [title(section.title, section.late),
  ...section.orders.map((order): Item => ({ key: order.id, kind: 'pedido', order, when: section.when }))]);
const nothing = (text: string): Item => ({ key: 'nada', kind: 'nada', text });

export interface OrdersScreenProps {
  api: SessionApi;
  onQuote: () => void;
  onSale: () => void;
  onOpen: (id: string) => void;
  onOpenQuote: (quote: QuoteRecord) => void;
  onRecover: (order: OrderRecord) => void;
  /** La pestaña que pidió otra pantalla, como «Ver todas» en Hoy; se avisa al abrirla. */
  requested?: OrdersTab;
  onRequestSeen?: () => void;
}

export function OrdersScreen({ api, onQuote, onSale, onOpen, onOpenQuote, onRecover, requested, onRequestSeen }: OrdersScreenProps) {
  const stackTabs = useTextScale() >= LARGE_TEXT;
  const { c, t } = useSystem();
  const now = useQuoteClock();
  const [tab, setTab] = useState<OrdersTab>(requested ?? 'entregar');
  const [focus, setFocus] = useState<OrdersFocus | null>(null);
  const [query, setQuery] = useState('');
  const [calendar, setCalendar] = useState(false);
  const [opened, setOpened] = useState(false);
  const [lastOpenedOrder, setLastOpenedOrder] = useState<{ id: string; seq: number } | null>(null);
  const tabRefs = useRef<Partial<Record<OrdersTab, View | null>>>({});
  const go = (next: OrdersTab) => { setTab(next); setFocus(null); setOpened(false); };
  const onTabKey = (current: OrdersTab, event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const index = TABS.findIndex((item) => item.id === current);
    const back = stackTabs ? event.key === 'ArrowUp' : event.key === 'ArrowLeft';
    const forward = stackTabs ? event.key === 'ArrowDown' : event.key === 'ArrowRight';
    let next: OrdersTab | null = null;
    if (event.key === 'Home') next = TABS[0].id;
    else if (event.key === 'End') next = TABS[TABS.length - 1]!.id;
    else if (back) next = TABS[(index - 1 + TABS.length) % TABS.length]!.id;
    else if (forward) next = TABS[(index + 1) % TABS.length]!.id;
    if (!next) return;
    event.preventDefault();
    go(next);
    (tabRefs.current[next] as unknown as { focus?: () => void } | null)?.focus?.();
  };
  useEffect(() => {
    if (!requested) return;
    go(requested);
    setQuery('');
    onRequestSeen?.();
  }, [requested]);
  const searching = query.trim() !== '';
  // Atrás deshace lo más reciente, en el orden en que se abrió: búsqueda, día del calendario y lo plegado.
  useBack(() => {
    if (searching) setQuery('');
    else if (focus !== null) setFocus(null);
    else setOpened(false);
  }, api.phase === 'lista' && !calendar && (searching || focus !== null || opened));

  const orders = api.orderData?.orders ?? [];
  const shifts = (api.orderData?.shifts ?? []).map(({ id }) => id);
  // Sin una lectura buena no se sabe quién debe: no se reclama un saldo viejo.
  const debt = api.viewStale ? null : owing(orders, api.orderData?.payments ?? []);
  const openOrder = (id: string) => {
    setLastOpenedOrder((current) => ({ id, seq: (current?.seq ?? 0) + 1 }));
    onOpen(id);
  };

  const quoteItem = (quote: QuoteRecord, word?: string): Item => ({ key: quote.id, kind: 'cotizacion', quote, word });
  const past = (label: string, rows: Item[]): Item[] => (rows.length === 0 ? [] : opened ? [title(label), ...rows] : [{ key: 'abrir', kind: 'abrir', label, count: rows.length }]);
  const items = (): Item[] => {
    if (searching) {
      const found = searchAll(api, query, now);
      return found.orders.length + found.quotes.length === 0 ? [nothing(`No encontré «${query.trim()}».`)] : [
        ...orderItems(found.orders.length ? [{ title: 'Pedidos', when: 'dia', orders: found.orders }] : []),
        ...(found.quotes.length ? [title('Cotizaciones'), ...found.quotes.map((quote) => quoteItem(quote, quoteWord(api, quote, now)))] : []),
      ];
    }
    if (focus?.kind === 'cobrar') return debt?.count ? orderItems(debt.sections) : [nothing(debt ? 'Nadie te debe.' : 'Los saldos se ven al volver a leer.')];
    if (focus?.kind === 'dia') {
      const day = ordersOn(orders, focus.date, shifts);
      return day.length ? day.map((order): Item => ({ key: order.id, kind: 'pedido', order, when: 'hora' })) : [nothing('No hay pedidos ese día.')];
    }
    if (tab === 'cotizaciones') {
      const { sections, past: done } = quoteSections(api, now);
      const waiting = sections.flatMap((section) => [title(section.title), ...section.quotes.map((quote) => quoteItem(quote))]);
      return [...(waiting.length ? waiting : [nothing(NOTHING[tab])]), ...past('Anteriores', done.map((quote) => quoteItem(quote, quoteWord(api, quote, now))))];
    }
    if (tab === 'entregados') {
      const { sections, cancelled } = delivered(orders);
      return [...(sections.length ? orderItems(sections) : [nothing(NOTHING[tab])]),
        ...past('Cancelados', cancelled.map((order): Item => ({ key: order.id, kind: 'pedido', order, when: 'dia' })))];
    }
    const pending = toDeliver(orders, now, shifts);
    return pending.length ? orderItems(pending) : [nothing(NOTHING[tab])];
  };

  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <FlatList testID="order-list" style={styles.flex} data={items()} keyExtractor={({ key }) => key} contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled" initialNumToRender={12} maxToRenderPerBatch={10} windowSize={7}
        ListHeaderComponent={(
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Text accessibilityRole="header" style={[t.screenTitle, { color: c.ink }]}>Pedidos</Text>
              {api.ordersEnabled ? <ActionChip icon={Plus} label="Venta en tienda" onPress={onSale} /> : null}
            </View>
            <View style={styles.searchRow}>
              <View style={styles.search}><SystemSearch value={query} onChangeText={setQuery} placeholder="Clienta, ramo o folio" /></View>
              <IconButton icon={CalendarDays} label="Ver un día en el calendario" onPress={() => setCalendar(true)} />
            </View>
            {api.lockNote ? <Notice tone="ocre" text={api.lockNote} /> : null}
            {api.message ? <Notice tone="terracota" text={api.message} /> : null}
            {!api.ordersEnabled ? <Notice tone="ocre" text={ORDERS_PAUSED} /> : null}
            {(api.orderData?.unreadable ?? 0) > 0 ? <Notice tone="ocre" text="Hay pedidos o pagos que esta versión no puede mostrar." /> : null}
            {(api.quoteData?.unreadable ?? 0) > 0 ? <Notice tone="ocre" text="Hay cotizaciones que esta versión no puede mostrar." /> : null}
            <StaleViewNotice api={api} />
            <RejectedOrders api={api} onRecover={onRecover} />
            <PaymentReview api={api} orders={orders} payments={api.orderData?.payments ?? []} lastOpenedOrder={lastOpenedOrder} onOpen={openOrder} />
            {searching ? null : focus ? (
              <View>
                <View style={styles.titleRow}>
                  <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[t.sheetTitle, styles.shrink, { color: c.ink }]}>{focus.kind === 'dia' ? dayTitle(focus.date) : 'Por cobrar'}</Text>
                  <View style={styles.edge}><SystemButton level="terciario" inline label="Ver todos" onPress={() => setFocus(null)} /></View>
                </View>
                {focus.kind === 'cobrar' && debt?.count ? <Text style={[t.body, { color: c.ink }]}>{`${formatMoney(debt.totalCents)} en ${debt.count === 1 ? '1 pedido' : `${debt.count} pedidos`}`}</Text> : null}
              </View>
            ) : (
              <View>
                <Tabs items={TABS} value={tab} label="Vistas de Pedidos" onChange={go} onKeyDown={onTabKey}
                  tabRef={(id, node) => { tabRefs.current[id] = node; }} stack={stackTabs} />
                {tab !== 'cotizaciones' && debt?.count ? (
                  <ListRow title="Por cobrar" meta={debt.count === 1 ? '1 pedido' : `${debt.count} pedidos`} value={formatMoney(debt.totalCents)} onPress={() => setFocus({ kind: 'cobrar' })} />
                ) : null}
              </View>
            )}
          </View>
        )}
        renderItem={({ item, index }) => {
          if (item.kind === 'titulo') return <Text accessibilityRole="header" style={[t.sectionTitle, index > 0 && styles.section, { color: item.late ? c.terracota : c.ink }]}>{item.text}</Text>;
          if (item.kind === 'nada') return <Text accessibilityLiveRegion="polite" style={[t.body, styles.nothing, { color: c.meta }]}>{item.text}</Text>;
          if (item.kind === 'abrir') return <View style={styles.section}><ListRow title={item.label} value={String(item.count)} onPress={() => setOpened(true)} divider={false} /></View>;
          if (item.kind === 'cotizacion') return <QuoteRow api={api} quote={item.quote} word={item.word} now={now} onPress={() => onOpenQuote(item.quote)} />;
          return <OrderRow api={api} order={item.order} when={item.when} place now={now} onPress={() => openOrder(item.order.id)} />;
        }} />
      <View style={styles.footer}><SystemButton icon={Plus} label="Nueva cotización" onPress={onQuote} /></View>
      <SystemSheet open={calendar} title="¿Qué día?" onClose={() => setCalendar(false)}>
        <CalendarPicker value={focus?.kind === 'dia' ? focus.date : null} today={localDate(now)} counts={ordersPerDay(orders)}
          onChange={(date) => { setFocus({ kind: 'dia', date }); setQuery(''); setCalendar(false); }} />
      </SystemSheet>
    </View>
  );
}

/** Los pedidos que la cuenta no tomó: siguen completos en este teléfono y se recuperan o se descartan. */
function RejectedOrders({ api, onRecover }: { api: SessionApi; onRecover: (order: OrderRecord) => void }) {
  const { c, t } = useSystem();
  const [discarding, setDiscarding] = useState<string | null>(null);
  const captures = api.failed.flatMap((entry) => {
    const order = rejectedOrderCapture(entry);
    return order ? [{ order, op: entry.op, why: rejectedOrderReason(entry.reason) }] : [];
  });
  const waiting = new Set(paymentReviews(api.failed, api.conflicts, api.orderData?.payments).map(({ opId }) => opId));
  if (!captures.length) return null;
  const today = new Date();
  const advance = (op: (typeof captures)[number]['op']) => (op.initialPayment ? formatMoney(Number(op.initialPayment.fields.amountCents)) : null);
  const asked = captures.find(({ op }) => op.opId === discarding);
  return (
    <View style={styles.review}>
      <Text accessibilityRole="header" style={[t.sectionTitle, { color: c.ink }]}>Pedidos por revisar</Text>
      {captures.map(({ order, op, why }) => (
        <View key={op.opId} style={styles.capture}>
          <Text style={[t.rowTitle, { color: c.ink }]}>{`${order.folio} · ${order.description}`}</Text>
          <Text style={[t.body, { color: c.ink }]}>{`${why} La captura quedó en este teléfono.`}</Text>
          {/* #262: el otro teléfono pudo recibir el mismo rechazo y ya recuperarlo. Solo avisa. */}
          {similarOrders(order, api.orderData?.orders ?? []).map((same) => (
            <Notice key={same.id} tone="ocre" text={`Ya hay un pedido igual en tu cuenta: ${same.folio} · ${same.description}. Revisa que no sea el mismo antes de recuperarlo.`} />
          ))}
          {[
            [formatShopDate(order.deliveryDate, today), order.deliveryTime, order.fields.address, order.fields.addressRefs].filter(Boolean).join(' · '),
            order.fields.recipientName ? `Recibe ${String(order.fields.recipientName)}` : null,
            order.fields.cardMessage ? `Tarjeta · ${String(order.fields.cardMessage)}` : null,
            `Total ${formatMoney(order.totalCents)}`,
            op.initialPayment ? `${waiting.has(op.opId) ? 'Anticipo por revisar' : 'Anticipo ya anotado'} · ${advance(op)}` : null,
          ].filter((line) => line !== null).map((line) => <Text key={line} style={[t.meta, { color: c.meta }]}>{line}</Text>)}
          <View style={styles.actions}>
            <SystemButton level="terciario" inline label="Recuperar en una cotización" disabled={!api.catalog} onPress={() => onRecover(order)} />
            <SystemButton level="terciario" inline destructive label="Descartar captura" onPress={() => setDiscarding(op.opId)} />
          </View>
        </View>
      ))}
      <ConfirmSheet open={asked !== undefined} question="¿Descartar este pedido?" confirmLabel="Sí, descartar"
        consequence={asked?.op.initialPayment && waiting.has(asked.op.opId) ? `También se descarta su anticipo de ${advance(asked.op)}.` : 'Se borra de este teléfono y no se puede recuperar.'}
        onConfirm={() => { if (discarding) void api.discardFailed(discarding); setDiscarding(null); }} onCancel={() => setDiscarding(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  list: { paddingHorizontal: spacing.page, paddingTop: spacing.s16, paddingBottom: spacing.s24 },
  header: { gap: spacing.s12, paddingBottom: spacing.s16 },
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: spacing.s12 },
  // El texto llega al margen; su zona de toque sobresale 12.
  edge: { marginRight: -spacing.s12 },
  searchRow: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.s4 },
  search: { flex: 1, minWidth: 0 },
  section: { marginTop: spacing.s24 },
  nothing: { paddingVertical: spacing.s12 },
  review: { gap: spacing.s12 },
  capture: { gap: spacing.s4 },
  // El texto del botón cae en el margen; su zona de toque sobresale 12 a la izquierda.
  actions: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.s8, marginLeft: -spacing.s12 },
  footer: { paddingHorizontal: spacing.page, paddingVertical: spacing.s12 },
});
