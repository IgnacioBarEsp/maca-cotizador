import { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { useFonts } from 'expo-font';
import { DraftRows117 } from './DraftRows117';
import { HomeGlyph117 } from './HomeGlyph117';
import { selectDrafts117, type DraftRow117 } from '../quote/listDrafts117';

type DraftList117Props = {
  rows: readonly DraftRow117[];
  lastId: string | null;
  night: boolean;
  textScale: number;
  back: boolean;
  waiting: boolean;
  /** #597 · Filtro con el que abre, si no es Todas ni Por responder. */
  filter?: DraftFilter117;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  /** Avisa que la florista filtra; con el filtro elegido cuando toca una pestaña de la lista. */
  onFilter: (filter?: DraftFilter117) => void;
  onHome: () => void;
  onPick: (id: string) => void;
};

const FILTERS = [
  'Todas',
  'Borradores',
  'Por responder',
  'Aceptadas',
  'Sin interés',
  'Falta apartar',
] as const;

export type DraftFilter117 = (typeof FILTERS)[number];

export function DraftList117({
  rows,
  lastId,
  night,
  textScale,
  back,
  waiting,
  filter,
  loading,
  failed,
  onRetry,
  onFilter,
  onHome,
  onPick,
}: DraftList117Props) {
  const [fontsLoaded] = useFonts({
    Jakarta400: require('../../assets/fonts/Jakarta400.ttf'),
    Jakarta600: require('../../assets/fonts/Jakarta600.ttf'),
    Caslon400: require('../../assets/fonts/Caslon400.ttf'),
  });

  const { width, fontScale: nativeFontScale } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const effectiveTextScale = isWeb && Number.isFinite(textScale) && textScale > 0 ? textScale : 1;
  const fontScale = isWeb ? effectiveTextScale : (Number.isFinite(nativeFontScale) && nativeFontScale > 0 ? nativeFontScale : 1);
  const px = (value: number): number => (isWeb ? value * effectiveTextScale : value);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<number>(filter !== undefined ? FILTERS.indexOf(filter) : waiting ? 2 : 0);
  const [searchFocused, setSearchFocused] = useState(false);

  const contentWidth = Math.max(0, Math.min(width - 40, 760));
  const showSearchHint = fontScale * 188 + 38 > contentWidth;
  const compactHeader = width < 480;
  const largeHeader = width >= 1160;
  const mediumHeader = !compactHeader && !largeHeader;
  const topPadding = width > 850 ? 38 : 20;
  const headerMarginBottom = compactHeader ? 16 : 20;

  const h1Size = largeHeader ? 43.52 : mediumHeader ? 33.28 : 30.56;
  const h1Line = largeHeader ? 53.08 : mediumHeader ? 40.6 : 37.28;
  const softHeaderBreak = h1Size * 6.3 * fontScale > contentWidth;

  const palette = {
    ink: night ? '#f2e6d2' : '#183551',
    muted: night ? '#c1cfce' : '#516173',
    gold: night ? '#efc17b' : '#895d22',
    hairline: night ? '#556976' : '#dcd6c9',
    primaryBg: night ? '#eedec0' : '#183551',
    primaryInk: night ? '#16232d' : '#fffef9',
  };

  const selection = useMemo(
    () => selectDrafts117(rows, query, category, lastId),
    [rows, query, category, lastId],
  );

  const trimmedQuery = query.trim();
  const isEmpty = selection.resume === null && selection.rest.length === 0;
  const isApartados = category === 5;
  const isResponderWithoutQuery = category === 2 && trimmedQuery.length === 0;

  let emptyMessage = 'Sin cotizaciones en esta vista.';
  if (isApartados) {
    emptyMessage = trimmedQuery.length > 0
      ? 'No se encontraron apartados.'
      : 'No tienes apartados pendientes.';
  } else if (isResponderWithoutQuery) {
    emptyMessage = 'No hay cotizaciones por responder.';
  }

  const emptyActionLabel = isApartados ? 'Ver todas' : 'Cotizar un ramo';
  const onEmptyAction = (): void => {
    if (isApartados) {
      setQuery('');
      setCategory(0);
      return;
    }
    onHome();
  };

  const h1Font = fontsLoaded ? styles.fontCaslon400 : null;
  const bodyFont = fontsLoaded ? styles.fontJakarta400 : null;
  const strongFont = fontsLoaded ? styles.fontJakarta600 : null;
  const compactH1MinWidth = compactHeader ? Math.min(224, contentWidth) : undefined;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <View
        style={[
          styles.content,
          {
            width: contentWidth,
            paddingTop: topPadding,
          },
        ]}
      >
        {back ? (
          <Pressable
            testID="draft-back"
            accessibilityRole="button"
            accessibilityLabel="Volver"
            onPress={onHome}
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.backIconFlip}>
              <HomeGlyph117 icon="arrow" color={palette.ink} size={20} />
            </View>
            <Text
              allowFontScaling={!isWeb}
              style={[
                styles.backText,
                strongFont,
                {
                  color: palette.ink,
                  fontSize: px(14.4),
                  lineHeight: px(20),
                },
              ]}
            >
              Volver
            </Text>
          </Pressable>
        ) : null}

        <View style={[styles.headerRow, { marginBottom: headerMarginBottom }]}>
          <Text
            accessibilityRole="header"
            accessibilityLabel="Mis cotizaciones"
            allowFontScaling={!isWeb}
            style={[
              styles.h1,
              h1Font,
              {
                color: palette.ink,
                fontSize: px(h1Size),
                lineHeight: px(h1Line),
                minWidth: compactH1MinWidth,
              },
            ]}
          >
            {softHeaderBreak ? 'Mis cotiza­ciones' : 'Mis cotizaciones'}
          </Text>

          <Pressable
            testID="draft-start"
            accessibilityRole="button"
            accessibilityLabel="Cotizar"
            onPress={onHome}
            style={({ pressed }) => [
              styles.primaryButton,
              compactHeader && styles.primaryButtonCompact,
              {
                backgroundColor: palette.primaryBg,
                ...(isWeb
                  ? ({
                      backgroundImage: night
                        ? 'linear-gradient(150deg, #f3e6d2, #e6d3b3)'
                        : 'linear-gradient(155deg, #2c5475, #173654 78%)',
                      boxShadow:
                        '0 2px 4px #17365529,0 7px 14px -9px #1736556b,inset 0 1px 1px #ffffff3b',
                    } as ViewStyle)
                  : {}),
              },
              pressed && styles.pressed,
            ]}
          >
            <HomeGlyph117 icon="plus" color={palette.primaryInk} size={20} />
            <Text
              allowFontScaling={!isWeb}
              style={[
                styles.primaryText,
                h1Font,
                {
                  color: palette.primaryInk,
                  fontSize: px(compactHeader ? 14.4 : 16),
                  lineHeight: px((compactHeader ? 14.4 : 16) * 1.35),
                },
              ]}
            >
              Cotizar
            </Text>
          </Pressable>
        </View>

        {showSearchHint ? (
          <Text
            allowFontScaling={!isWeb}
            style={[
              bodyFont,
              {
                color: palette.muted,
                fontSize: px(15.04),
                lineHeight: px(21),
              },
            ]}
          >
            Folio, encargo o cliente
          </Text>
        ) : null}
        <View
          style={[
            styles.searchRow,
            { borderBottomColor: searchFocused ? palette.gold : palette.muted },
          ]}
        >
          <HomeGlyph117 icon="search" color={palette.muted} size={20} />
          <TextInput
            testID="draft-search"
            accessible
            accessibilityLabel="Buscar cotizaciones"
            accessibilityHint={showSearchHint ? 'Folio, encargo o cliente' : undefined}
            value={query}
            onChangeText={(value) => { onFilter(); setQuery(value); }}
            placeholder={showSearchHint ? '' : 'Folio, encargo o cliente'}
            placeholderTextColor={palette.muted}
            selectionColor={palette.gold}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            underlineColorAndroid="transparent"
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            allowFontScaling={!isWeb}
            style={[
              styles.searchInput,
              bodyFont,
              {
                color: palette.ink,
                fontSize: px(15.04),
                lineHeight: px(21),
              },
            ]}
          />
        </View>

        <View style={[styles.filterRow, { borderBottomColor: palette.hairline, columnGap: Math.min(24, Math.max(12, width * 0.02)) }]}>
          {FILTERS.map((label, index) => {
            const active = category === index;
            const filterFont = fontsLoaded
              ? active
                ? styles.fontJakarta600
                : styles.fontJakarta400
              : null;

            return (
              <Pressable
                key={label}
                testID={`draft-filter-${index}`}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ selected: active }}
                onPress={() => { onFilter(FILTERS[index]); setCategory(index); }}
                style={({ pressed }) => [
                  styles.filterButton,
                  { borderBottomColor: active ? palette.gold : 'transparent' },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  allowFontScaling={!isWeb}
                  style={[
                    styles.filterText,
                    filterFont,
                    {
                      color: night ? (active ? palette.gold : palette.muted) : (active ? palette.ink : '#324f67'),
                      fontSize: px(14.56),
                      lineHeight: px(20),
                    },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {failed ? (
          <View style={styles.stateBox}>
            <Text
              accessibilityLiveRegion="polite"
              allowFontScaling={!isWeb}
              style={[
                styles.stateText,
                bodyFont,
                {
                  color: palette.ink,
                  fontSize: px(15.04),
                  lineHeight: px(22),
                },
              ]}
            >
              No se pudieron leer las cotizaciones
            </Text>
            <Pressable
              testID="draft-retry"
              accessibilityRole="button"
              accessibilityLabel="Reintentar"
              onPress={onRetry}
              style={({ pressed }) => [
                styles.actionButton,
                { borderColor: palette.gold },
                pressed && styles.pressed,
              ]}
            >
              <Text
                allowFontScaling={!isWeb}
                style={[
                  styles.actionText,
                  strongFont,
                  {
                    color: palette.gold,
                    fontSize: px(14.4),
                    lineHeight: px(20),
                  },
                ]}
              >
                Reintentar
              </Text>
            </Pressable>
          </View>
        ) : loading ? (
          <View style={styles.stateBox}>
            <Text
              accessibilityLiveRegion="polite"
              allowFontScaling={!isWeb}
              style={[
                styles.stateText,
                bodyFont,
                {
                  color: palette.muted,
                  fontSize: px(15.04),
                  lineHeight: px(22),
                },
              ]}
            >
              Cargando…
            </Text>
          </View>
        ) : isEmpty ? (
          <View style={styles.stateBox}>
            <HomeGlyph117 icon="flower" color={night ? palette.ink : '#926627'} size={32} />
            <Text
              accessibilityLiveRegion="polite"
              allowFontScaling={!isWeb}
              style={[
                styles.emptyText,
                bodyFont,
                {
                  color: palette.ink,
                  fontSize: px(15.04),
                  lineHeight: px(22),
                },
              ]}
            >
              {emptyMessage}
            </Text>
            <Pressable
              testID="draft-empty-action"
              accessibilityRole="button"
              accessibilityLabel={emptyActionLabel}
              onPress={onEmptyAction}
              style={({ pressed }) => [
                styles.actionButton,
                { borderColor: palette.gold },
                pressed && styles.pressed,
              ]}
            >
              <Text
                allowFontScaling={!isWeb}
                style={[
                  styles.actionText,
                  strongFont,
                  {
                    color: night ? '#c9dfec' : '#204766',
                    fontSize: px(14.72),
                    lineHeight: px(20),
                  },
                ]}
              >
                {emptyActionLabel}
              </Text>
            </Pressable>
          </View>
        ) : (
          <DraftRows117
            resume={selection.resume}
            rest={selection.rest}
            night={night}
            fonts={fontsLoaded}
            textScale={textScale}
            onPick={onPick}
          />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
  },
  content: {
    paddingBottom: 142,
  },
  backButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    marginBottom: 4,
    minWidth: 48,
    gap: 6,
    paddingRight: 8,
  },
  backIconFlip: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '180deg' }],
  },
  backText: {
    includeFontPadding: false,
  },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  h1: {
    flexShrink: 1,
    maxWidth: '100%',
    includeFontPadding: false,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 100,
    minHeight: 48,
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 5,
  },
  primaryButtonCompact: {
    minWidth: 100.31,
    paddingHorizontal: 10,
  },
  primaryText: {
    includeFontPadding: false,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: 3,
    gap: 10,
    borderBottomWidth: 1,
  },
  searchInput: {
    flex: 1,
    ...(Platform.OS === 'web' ? { minWidth: 0, width: 0 } : {}),
    minHeight: 48,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 12,
    rowGap: 0,
    marginTop: 6,
    marginBottom: 18,
    borderBottomWidth: 1,
  },
  filterButton: {
    minWidth: 48,
    minHeight: 48,
    maxWidth: '100%',
    paddingHorizontal: 2,
    justifyContent: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  filterText: {
    textAlign: 'center',
    includeFontPadding: false,
  },
  stateBox: {
    alignItems: 'center',
    marginTop: 32,
    paddingHorizontal: 12,
  },
  stateText: {
    textAlign: 'center',
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 10,
  },
  actionButton: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 0,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 5,
    borderWidth: 0,
  },
  actionText: {
    includeFontPadding: false,
  },
  pressed: {
    opacity: 0.7,
  },
  fontJakarta400: {
    fontFamily: 'Jakarta400',
  },
  fontJakarta600: {
    fontFamily: 'Jakarta600',
  },
  fontCaslon400: {
    fontFamily: 'Caslon400',
  },
});
