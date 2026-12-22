import * as React from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useFonts } from 'expo-font';
import { HomeCatalog117 } from './HomeCatalog117';
import { HomeGlyph117 } from './HomeGlyph117';
import { homeLayout117 } from './quoteHome117';
import type { HomeData117, HomeLook117, HomeOpen117 } from './quoteHome117';

/** F2 · Desde un ramo: dedicated catalog view with its own search, filters and arch cards. */
export function CatalogScreen117({
  night,
  textScale,
  data,
  onOpen,
}: {
  night: boolean;
  textScale?: number;
  data: HomeData117;
  onOpen: HomeOpen117;
}) {
  const [fontsLoaded] = useFonts({
    Jakarta400: require('../../assets/fonts/Jakarta400.ttf'),
    Jakarta600: require('../../assets/fonts/Jakarta600.ttf'),
    Caslon400: require('../../assets/fonts/Caslon400.ttf'),
  });
  const win = useWindowDimensions();
  const rawScale = Platform.OS === 'web' ? (textScale ?? 1) : win.fontScale;
  const scale = Math.min(2, Math.max(1, Number.isFinite(rawScale) ? rawScale : 1));
  const width = win.width;
  const layout = homeLayout117(width, scale);
  const look: HomeLook117 = { night, width, scale, fonts: fontsLoaded };
  const ink = night ? '#f2e6d2' : '#183551';
  const muted = night ? '#c1cfce' : '#516173';
  const isWeb = Platform.OS === 'web';
  const px = (value: number) => (isWeb ? value * scale : value);
  const content = Math.max(0, Math.min(width - 40, 1240));
  const compact = width < 480;

  return (
    <ScrollView testID="catalog-scroll" style={styles.scroll} keyboardShouldPersistTaps="handled">
      <View testID="catalog-body" style={[styles.body, { width: content, paddingTop: width <= 850 ? 8 : 30, paddingBottom: 70 }]}>
        <Pressable
          testID="catalog-back"
          accessibilityRole="button"
          accessibilityLabel="Volver"
          onPress={() => onOpen({ kind: 'catalogBack' })}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <View style={styles.backFlip}>
            <HomeGlyph117 icon="arrow" color={ink} size={20} />
          </View>
          <Text allowFontScaling={!isWeb} style={[styles.backText, { color: ink, fontFamily: fontsLoaded ? 'Jakarta600' : undefined, fontSize: px(14.4), lineHeight: px(20) }]}>
            Volver
          </Text>
        </Pressable>
        <Text
          accessibilityRole="header"
          testID="catalog-title"
          allowFontScaling={!isWeb}
          style={[styles.title, { color: ink, fontFamily: fontsLoaded ? 'Caslon400' : undefined, fontSize: px(compact ? 30.56 : 43.52), lineHeight: px(compact ? 37.28 : 53.08) }]}
        >
          Desde un ramo
        </Text>
        <Text allowFontScaling={!isWeb} style={[styles.subtitle, { color: muted, fontFamily: fontsLoaded ? 'Jakarta400' : undefined, fontSize: px(15.04), lineHeight: px(22) }]}>
          Elige uno del catálogo
        </Text>
        <View style={{ width: layout.column, maxWidth: '100%' }}>
          <HomeCatalog117 look={look} data={data} onOpen={onOpen} embedded />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  body: { alignSelf: 'center' },
  back: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48, minWidth: 48, marginBottom: 4 },
  backFlip: { transform: [{ rotate: '180deg' }] },
  backText: { includeFontPadding: false },
  title: { flexShrink: 1, maxWidth: '100%', includeFontPadding: false },
  subtitle: { marginTop: 2, marginBottom: 8 },
  pressed: { opacity: 0.72 },
});
