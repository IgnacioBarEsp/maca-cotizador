// Inicio de Cotizar A sin barra de marca (#171): las tres formas con foto real demo, «Pendientes» y «Ver todas».
// Con el texto al 150 % o más, cada forma pone la foto arriba y el título a todo el ancho (#190, alternativa A).
import { Image, StyleSheet, Text, View } from 'react-native';
import { formatMoney, formatShopDate, keepTogether } from '../catalog/format';
import type { QuoteRecord } from '../quote/repository';
import { displayQuoteState } from '../quote/history';
import { useQuoteClock } from '../quote/useQuoteClock';
import type { SessionApi } from '../shell/useSession';
import { Icon } from './art';
import { HOME_DEMO_PHOTOS } from './homeDemoPhotos';
import { Button, Heading, Notice, Row, Screen, scalableSize, Tap, Title } from './kit';
import { LARGE_TEXT, useTextScale } from './textScale';
import { color, fontAssets, radius, space, TARGET, type } from './theme';

export type QuoteEntryWay = 'presupuesto' | 'especial';
type ModalityId = 'ramo' | QuoteEntryWay;

const DEMO_PHOTOS: Record<ModalityId, number> = HOME_DEMO_PHOTOS;

const STATE_NAMES = {
  enviada: 'Por responder',
  vencida: 'Vencida',
  borrador: 'Borrador',
} as const;

const STATE_ORDER = { enviada: 0, vencida: 1, borrador: 2 } as const;

function shortDate(iso: string, now: Date = new Date()): string {
  return formatShopDate(new Date(iso), now);
}

function timestampMs(iso: string): number {
  const parsed = Date.parse(iso);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function pendingSortKey(quote: QuoteRecord, now: Date): [number, number] {
  const state = displayQuoteState(quote, now);
  const rank = state === 'enviada' ? STATE_ORDER.enviada : state === 'vencida' ? STATE_ORDER.vencida : STATE_ORDER.borrador;
  return [rank, timestampMs(quote.sentAt ?? quote.createdAt)];
}

export function HomeScreen({
  api,
  onCatalog,
  onBouquets,
  onOpenQuote,
  onHistory,
  availableWays = {},
}: {
  api: SessionApi;
  onCatalog: () => void;
  onBouquets: () => void;
  onOpenQuote: (quote: QuoteRecord) => void;
  onHistory: () => void;
  availableWays?: Partial<Record<QuoteEntryWay, () => void>>;
}) {
  const activeCount = api.catalog?.models.filter((model) => model.active).length ?? 0;
  const hasRamos = activeCount > 0;
  const quotes = api.quoteData?.quotes ?? [];
  const hasSent = quotes.some((quote) => quote.status === 'enviada');
  const now = useQuoteClock(hasSent);
  const clients = new Map(api.quoteData?.clients.map((client) => [client.id, client.name]));
  const stacked = useTextScale() >= LARGE_TEXT;

  const pending = quotes
    .filter((quote) => quote.status === 'enviada' || quote.status === 'borrador')
    .sort((left, right) => {
      const [leftRank, leftTime] = pendingSortKey(left, now);
      const [rightRank, rightTime] = pendingSortKey(right, now);
      return leftRank !== rightRank ? leftRank - rightRank : rightTime !== leftTime ? rightTime - leftTime : left.id.localeCompare(right.id);
    });

  const ways: Array<{ id: ModalityId; title: string; detail?: string; onPress?: () => void }> = [
    {
      id: 'ramo',
      title: 'Desde un ramo',
      detail: hasRamos ? (activeCount === 1 ? '1 ramo en tu catálogo' : `${activeCount} ramos en tu catálogo`) : 'Aún no hay ramos',
      onPress: onBouquets,
    },
    { id: 'presupuesto', title: 'Por presupuesto', onPress: availableWays.presupuesto },
    { id: 'especial', title: 'Ramo especial', onPress: availableWays.especial },
  ];

  return (
    <View style={styles.flex}>
      <Screen>
        <Title>{keepTogether('¿Qué cotizamos hoy?')}</Title>
        {api.lockNote !== '' && <Notice tone="warn">{api.lockNote}</Notice>}
        {/* #137 (P-32): one tip after the welcome, next to where she starts; it goes with «Entendido» or her first tap. */}
        {api.firstTip && (
          <View>
            <Notice>{hasRamos ? 'Empieza aquí: elige un ramo y MACA saca el precio con tus reglas.' : 'Empieza por tu Catálogo: ahí cargas tus ramos y sus precios.'}</Notice>
            <Button variant="quiet" label="Entendido" onPress={api.dismissFirstTip} />
          </View>
        )}
        <View style={styles.waysList}>
          {ways.map(({ id, title, detail, onPress }) => {
            const photo = (size: 'hero' | 'soon') => (
              <Image source={DEMO_PHOTOS[id]} aria-hidden importantForAccessibility="no-hide-descendants" resizeMode="cover"
                style={size === 'hero' ? styles.heroPhoto : styles.soonPhoto} />
            );
            const chevron = <Icon name="chevron" size={16} tint={color.muted} />;
            return onPress ? (
              <Tap
                key={id}
                wide
                onPress={onPress}
                accessibilityLabel={detail ? `${title}. ${detail}` : title}
                style={[styles.heroWay, stacked && styles.stackedWay]}
              >
                {stacked ? <View style={styles.stackedTop}>{photo('hero')}{chevron}</View> : photo('hero')}
                <View style={[styles.heroBody, stacked && styles.stackedText]}>
                  <Text style={styles.heroTitle}>{title}</Text>
                  {detail ? <Text style={styles.small}>{detail}</Text> : null}
                </View>
                {!stacked && chevron}
              </Tap>
            ) : (
              <View key={id} style={[styles.soonWay, stacked && styles.stackedWay]}>
                {photo('soon')}
                <Text style={[styles.soonTitle, stacked && styles.stackedText]}>{title}</Text>
                <Text style={styles.small}>Muy pronto</Text>
              </View>
            );
          })}
        </View>
        {pending.length > 0 && (
          <View style={styles.pendingWrap}>
            <Row style={styles.sectionHead}>
              <Heading>Pendientes</Heading>
              <Text style={type.small}>{pending.length}</Text>
            </Row>
            <View style={styles.pendingList}>
              {pending.slice(0, 3).map((quote) => {
                const state = displayQuoteState(quote, now);
                const stateLabel = state === 'enviada' || state === 'vencida' ? STATE_NAMES[state] : STATE_NAMES.borrador;
                const client = clients.get(quote.clientId ?? '') ?? 'Sin cliente';
                const dateText = shortDate(quote.createdAt);
                const price = quote.finalPriceCents === null ? 'Sin precio final' : formatMoney(quote.finalPriceCents);
                return (
                  <Tap
                    key={quote.id}
                    wide
                    onPress={() => onOpenQuote(quote)}
                    accessibilityLabel={`${quote.title}. ${client}, ${stateLabel}, ${dateText}, ${price}`}
                    style={styles.pendingRow}
                  >
                    <View style={styles.pendingTop}>
                      <Text style={[styles.pendingTitle, styles.pendingTitleText]} numberOfLines={1}>{quote.title}</Text>
                      <Text style={styles.pendingPrice}>{price}</Text>
                    </View>
                    <View style={styles.pendingMetaRow}>
                      <Text style={[type.small, styles.pendingClient]} numberOfLines={1}>{client}</Text>
                      <Text style={[type.small, styles.pendingStateDate]}>{` · ${stateLabel} · ${dateText}`}</Text>
                    </View>
                  </Tap>
                );
              })}
            </View>
          </View>
        )}
        <Tap wide onPress={onHistory} accessibilityLabel="Ver todas las cotizaciones" style={styles.allRow}>
          <Text style={styles.allLabel}>Ver todas</Text>
          <Icon name="chevron" size={16} tint={color.blue} />
        </Tap>
        {!hasRamos && (
          <Tap wide onPress={onCatalog} accessibilityLabel="Agregar mis ramos" style={styles.allRow}>
            <Text style={styles.allLabel}>Agregar mis ramos</Text>
            <Icon name="chevron" size={16} tint={color.blue} />
          </Tap>
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  waysList: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  heroWay: {
    minHeight: 72,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: color.line,
  },
  heroPhoto: { width: 64, height: 64, borderRadius: radius.md, backgroundColor: color.photo },
  // Stacked: the photo (and the chevron of a way that opens) above, the title alone on the full width below.
  stackedWay: { flexDirection: 'column', alignItems: 'stretch' },
  stackedTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stackedText: { flex: 0 },
  heroBody: { flex: 1, minWidth: 0, gap: 2 },
  heroTitle: { fontFamily: fontAssets.serif, fontSize: scalableSize(22), lineHeight: scalableSize(28), color: color.ink },
  small: { ...type.small, fontSize: scalableSize(type.small.fontSize), lineHeight: scalableSize(type.small.lineHeight) },
  soonWay: {
    minHeight: TARGET,
    paddingVertical: space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: color.line,
  },
  soonPhoto: { width: 48, height: 48, borderRadius: radius.md, backgroundColor: color.photo },
  soonTitle: { flex: 1, minWidth: 0, fontFamily: fontAssets.serif, fontSize: scalableSize(18), lineHeight: scalableSize(24), color: color.ink },
  pendingWrap: { marginTop: space.xs },
  sectionHead: { justifyContent: 'space-between', alignItems: 'baseline', marginBottom: space.xs },
  pendingList: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  pendingRow: {
    minHeight: 56,
    paddingVertical: space.sm,
    justifyContent: 'center',
    gap: 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: color.line,
  },
  pendingTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: space.sm,
    rowGap: 2,
  },
  pendingTitleText: { flexShrink: 1, minWidth: 80 },
  pendingMetaRow: { flexDirection: 'row', alignItems: 'center', minWidth: 0 },
  pendingClient: { flexShrink: 1, minWidth: 0 },
  pendingStateDate: { flexShrink: 0 },
  pendingTitle: { fontFamily: fontAssets.serif, fontSize: 18, lineHeight: 24, color: color.ink },
  pendingPrice: { fontFamily: fontAssets.serif, fontSize: 18, lineHeight: 24, color: color.ink, flexShrink: 0 },
  allRow: {
    minHeight: TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.line,
  },
  allLabel: { ...type.button, color: color.blue },
});
