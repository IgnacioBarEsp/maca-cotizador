import * as React from 'react';
import { Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { useFonts } from 'expo-font';
import { HomeIntro117 } from './HomeIntro117';
import { HomeShortcuts117 } from './HomeShortcuts117';
import { HomeFollow117 } from './HomeFollow117';
import { HomeQuotes117 } from './HomeQuotes117';
import { homeLayout117 } from './quoteHome117';
import { visibleSizes118 } from '../../../shared/src/domain/bouquet-size117';
import type { HomeData117, HomeLook117, HomeOpen117 } from './quoteHome117';

type QuoteHome117Props = {
  night: boolean;
  textScale?: number;
  data: HomeData117;
  flower?: ImageSourcePropType;
  onOpen: HomeOpen117;
};

export function QuoteHome117(props: QuoteHome117Props) {
  return <QuoteHomeBody117 key={props.data.sessionKey} {...props} />;
}

function QuoteHomeBody117({ night, textScale, data, flower, onOpen }: QuoteHome117Props) {
  const [fontsLoaded, fontError] = useFonts({
    Jakarta400: require('../../assets/fonts/Jakarta400.ttf'),
    Jakarta600: require('../../assets/fonts/Jakarta600.ttf'),
    Caslon400: require('../../assets/fonts/Caslon400.ttf'),
  });
  const win = useWindowDimensions();
  const [measured, setMeasured] = React.useState<number | null>(null);
  if (!fontsLoaded && !fontError) return null;
  const width = measured ?? win.width;
  const rawScale = Platform.OS === 'web' ? (textScale ?? 1) : win.fontScale;
  const scale = Math.min(2, Math.max(1, Number.isFinite(rawScale) ? rawScale : 1));
  const layout = homeLayout117(width, scale);
  const look: HomeLook117 = { night, width, scale, fonts: fontsLoaded && !fontError };
  const active = data.bouquets.filter((bouquet) => bouquet.active && visibleSizes118(bouquet).length > 0);
  const quick = [...active.filter((bouquet) => bouquet.favorite === true), ...active.filter((bouquet) => bouquet.favorite !== true)]
    .slice(0, 4)
    .map((bouquet) => ({
      id: bouquet.id,
      name: bouquet.name,
      sizeId: visibleSizes118(bouquet)[0]?.id ?? null,
      favorite: bouquet.favorite === true,
    }));
  return (
    <ScrollView style={styles.scroll} testID="home-scroll" keyboardShouldPersistTaps="handled">
      <View style={styles.measure} onLayout={({ nativeEvent }) => setMeasured(nativeEvent.layout.width)}>
        <View
          testID="home-body"
          style={[styles.body, { width: layout.content, paddingTop: width <= 850 ? 6 : 38, paddingBottom: 70 }]}
        >
          <HomeIntro117 look={look} dateLabel={data.dateLabel} save={data.save} flower={flower} onOpen={onOpen} />
          <View testID="home-layout" style={[styles.layout, { gap: layout.gap }]}>
            <View style={[styles.primary, { width: layout.column }]}>
              <HomeShortcuts117 look={look} onOpen={onOpen} />
              <HomeQuotes117 look={look} feed={data.feed} onOpen={onOpen} />
              {!layout.desktop ? <HomeFollow117 look={look} feed={data.feed} onOpen={onOpen} /> : null}
            </View>
            {layout.desktop ? (
              <View style={{ width: layout.aside }}>
                <HomeFollow117 look={look} feed={data.feed} onOpen={onOpen} quick={quick} />
              </View>
            ) : null}
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: 'transparent' },
  measure: { width: '100%' },
  body: { alignSelf: 'center' },
  layout: { flexDirection: 'row', alignItems: 'flex-start' },
  primary: { flexDirection: 'column' },
});
