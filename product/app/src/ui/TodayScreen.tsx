// Hoy (#416): lo que hay que hacer, en orden. Atrasados, entregas del día, mañana en una línea y quién no ha contestado.
// Un solo botón lleno, abajo: «Nueva cotización».
import { Plus, Settings } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatMoney, formatShopDate } from '../catalog/format';
import { paymentSummary } from '../order/payments';
import type { OrderRecord } from '../order/repository';
import { stageDetail } from '../order/stage';
import type { QuoteRecord } from '../quote/repository';
import { useQuoteClock } from '../quote/useQuoteClock';
import type { SessionApi } from '../shell/useSession';
import { agendaAmount } from './OrdersScreen';
import { StaleViewNotice } from './StaleViewNotice';
import { SystemButton } from './system/Button';
import { IconButton } from './system/IconButton';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { PhotoFrame } from './system/PhotoCard';
import { useSystem } from './system/SystemProvider';
import { spacing } from './system/tokens';
import { deliveredOwing, deliveriesIn, overdueOrders, waitingQuotes } from './today';
import { useImageSource } from './useImage';

export interface TodayScreenProps {
  api: SessionApi;
  onNewQuote: () => void;
  onOpenQuote: (quote: QuoteRecord) => void;
  onOpenOrder: (id: string) => void;
  onSettings: () => void;
  onQuotes: () => void;
  onOrders: () => void;
}

const QUOTES_SHOWN = 4;

export function TodayScreen({ api, onNewQuote, onOpenQuote, onOpenOrder, onSettings, onQuotes, onOrders }: TodayScreenProps) {
  const { c, t } = useSystem();
  const now = useQuoteClock();
  const orders = api.orderData?.orders ?? [];
  const shifts = (api.orderData?.shifts ?? []).map(({ id }) => id);
  const late = overdueOrders(orders, now, shifts);
  const today = deliveriesIn(orders, now, 0, shifts);
  const tomorrow = deliveriesIn(orders, now, 1).length;
  const waiting = waitingQuotes(api, now);
  // Sin una lectura buena no se sabe quién debe: no se reclama un saldo viejo.
  const owing = api.viewStale ? [] : deliveredOwing(orders, api.orderData?.payments ?? []);
  const clients = new Map(api.quoteData?.clients.map(({ id, name }) => [id, name]));
  const row = (order: OrderRecord, isLate = false) => (
    <OrderRow key={order.id} api={api} order={order} client={clients.get(order.clientId ?? '') ?? null} late={isLate ? formatShopDate(order.deliveryDate, now) : null}
      onPress={() => onOpenOrder(order.id)} />
  );
  const date = new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Mexico_City' }).format(now).replace(',', '');
  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.flexCopy}>
            <Text accessibilityRole="header" style={[t.screenTitle, { color: c.ink }]}>Hoy</Text>
            <Text style={[t.body, { color: c.meta }]}>{date.charAt(0).toUpperCase() + date.slice(1)}</Text>
          </View>
          <IconButton icon={Settings} label="Ajustes" onPress={onSettings} />
        </View>
        {api.lockNote ? <Notice tone="ocre" text={api.lockNote} /> : null}
        {api.message ? <Notice text={api.message} /> : null}
        {api.firstTip && <Notice text="Empieza aquí: toca «Nueva cotización» y elige un ramo." action={{ label: 'Entendido', onPress: api.dismissFirstTip }} />}
        <StaleViewNotice api={api} />
        {late.length > 0 && <Section title={late.length === 1 ? '1 atrasado' : `${late.length} atrasados`} tone={c.terracota}>{late.map((order) => row(order, true))}</Section>}
        <Section title="Entregas de hoy">
          {today.length > 0 ? today.map((order) => row(order)) : <Text style={[t.body, styles.empty, { color: c.meta }]}>No hay entregas para hoy.</Text>}
          {tomorrow > 0 && <ListRow title="Mañana" value={tomorrow === 1 ? '1 entrega' : `${tomorrow} entregas`} onPress={onOrders} divider={false} />}
        </Section>
        {owing.length > 0 && <Section title="Por cobrar">{owing.map((order) => row(order))}</Section>}
        {waiting.length > 0 && (
          <Section title="Cotizaciones">
            {waiting.slice(0, QUOTES_SHOWN).map(({ quote, accepted }) => {
              const client = clients.get(quote.clientId ?? '') ?? null;
              return <ListRow key={quote.id} title={accepted ? `${client ?? 'Tu clienta'} ya aceptó` : `${client ?? 'Tu clienta'} no ha contestado`}
                meta={accepted ? `${quote.title} · falta apartar` : quote.title} value={quote.finalPriceCents === null ? undefined : formatMoney(quote.finalPriceCents)} onPress={() => onOpenQuote(quote)} />;
            })}
            <ListRow title="Ver todas" onPress={onQuotes} divider={false} />
          </Section>
        )}
        {waiting.length === 0 && (api.quoteData?.quotes.length ?? 0) > 0 && <ListRow title="Ver cotizaciones" onPress={onQuotes} divider={false} />}
      </ScrollView>
      <View style={styles.footer}><SystemButton icon={Plus} label="Nueva cotización" onPress={onNewQuote} /></View>
    </View>
  );
}

function Section({ title, tone, children }: { title: string; tone?: string; children: ReactNode }) {
  const { c, t } = useSystem();
  return <View><Text accessibilityRole="header" style={[t.sectionTitle, { color: tone ?? c.ink }]}>{title}</Text>{children}</View>;
}

function OrderRow({ api, order, client, late, onPress }: { api: SessionApi; order: OrderRecord; client: string | null; late: string | null; onPress: () => void }) {
  const photoKey = api.catalog?.models.find(({ id }) => id === order.modelId)?.photoKey;
  const { uri, pending } = useImageSource(api, photoKey);
  const payments = (api.orderData?.payments ?? []).filter((payment) => payment.orderId === order.id);
  const { amount } = agendaAmount(order.state, paymentSummary(order.totalCents, payments).balance, api.viewStale === true);
  const shift = api.orderData?.shifts.find(({ id }) => id === order.shiftId)?.label;
  const when = late ? `Era para ${late}` : order.state === 'entregado' ? null : order.deliveryTime?.trim() || shift || 'Sin hora';
  return <ListRow title={order.description} meta={[[when, client].filter(Boolean).join(' · '), `${stageDetail(order.state)} · ${amount}`]}
    leading={<PhotoFrame uri={uri} pending={pending} size="mini" />} onPress={onPress} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flexCopy: { flex: 1, minWidth: 0 },
  content: { paddingHorizontal: spacing.page, paddingTop: spacing.s16, paddingBottom: spacing.s24, gap: spacing.s24 },
  header: { flexDirection: 'row', alignItems: 'flex-start' },
  empty: { paddingVertical: spacing.s12 },
  footer: { paddingHorizontal: spacing.page, paddingVertical: spacing.s12 },
});
