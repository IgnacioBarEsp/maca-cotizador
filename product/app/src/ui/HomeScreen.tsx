// Inicio de Cotizar A sin barra de marca (#171): tres formas de cotizar y «Ver cotizaciones» (P-34, #356), todas con foto demo.
// Con el texto al 150 % o más, cada forma pone la foto arriba y el título a todo el ancho (#190, alternativa A).
import { Image, StyleSheet, Text, View } from 'react-native';
import { keepTogether } from '../catalog/format';
import type { QuoteRecord } from '../quote/repository';
import { isPendingQuote } from '../quote/history';
import type { SessionApi } from '../shell/useSession';
import { Icon } from './art';
import { HOME_DEMO_PHOTOS } from './homeDemoPhotos';
import { BackBar, Button, Notice, Screen, scalableSize, Tap, Title } from './kit';
import { LARGE_TEXT, useTextScale } from './textScale';
import { color, fontAssets, radius, space, TARGET, type } from './theme';

export type QuoteEntryWay = 'presupuesto' | 'especial';
type ModalityId = 'ramo' | QuoteEntryWay | 'cotizaciones';

const DEMO_PHOTOS: Record<ModalityId, number> = HOME_DEMO_PHOTOS;

export function HomeScreen({
  api,
  onCatalog,
  onBouquets,
  onOpenQuote,
  onHistory,
  availableWays = {},
  backLabel,
  onBack,
}: {
  api: SessionApi;
  onCatalog: () => void;
  onBouquets: () => void;
  onOpenQuote: (quote: QuoteRecord) => void;
  onHistory: () => void;
  availableWays?: Partial<Record<QuoteEntryWay, () => void>>;
  backLabel: string;
  onBack: () => void;
}) {
  const activeCount = api.catalog?.models.filter((model) => model.active).length ?? 0;
  const hasRamos = activeCount > 0;
  const quotes = api.quoteData?.quotes ?? [];
  const pendingCount = quotes.filter(isPendingQuote).length;
  const stacked = useTextScale() >= LARGE_TEXT;
  const quotesDetail = pendingCount > 0 ? (pendingCount === 1 ? '1 pendiente' : `${pendingCount} pendientes`)
    : quotes.length > 0 ? 'Ninguna pendiente' : 'Aún no hay cotizaciones';

  const ways: Array<{ id: ModalityId; title: string; detail?: string; onPress?: () => void }> = [
    {
      id: 'ramo',
      title: 'Desde un ramo',
      detail: hasRamos ? (activeCount === 1 ? '1 ramo en tu catálogo' : `${activeCount} ramos en tu catálogo`) : 'Aún no hay ramos',
      onPress: onBouquets,
    },
    { id: 'presupuesto', title: 'Por presupuesto', onPress: availableWays.presupuesto },
    { id: 'especial', title: 'Ramo especial', onPress: availableWays.especial },
    { id: 'cotizaciones', title: 'Ver cotizaciones', detail: quotesDetail, onPress: onHistory },
  ];

  return (
    <View style={styles.flex}>
      <BackBar label={backLabel} onPress={onBack} />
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
