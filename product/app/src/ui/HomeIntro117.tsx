import * as React from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { HomeGlyph117 } from './HomeGlyph117';
import { saveLabel117 } from './quoteHome117';
import type { HomeLook117, HomeOpen117, Save117 } from './quoteHome117';

type ResolvedFlower117 =
  | { readonly mode: 'web'; readonly uri: string }
  | { readonly mode: 'native'; readonly xml: string };

const FLOWER_RATIO117 = 166 / 310;
const DATA_SVG_PREFIX117 = 'data:image/svg+xml;charset=utf-8,';

function flowerUri117(src: ImageSourcePropType | undefined): string | undefined {
  if (src === undefined) return undefined;
  const first: unknown = Array.isArray(src) ? src[0] : src;
  if (first === null || typeof first !== 'object') return undefined;
  if (!('uri' in first)) return undefined;
  const uri: unknown = first.uri;
  return typeof uri === 'string' ? uri : undefined;
}

function resolveFlower117(src: ImageSourcePropType | undefined): ResolvedFlower117 | undefined {
  const uri = flowerUri117(src);
  if (uri === undefined) return undefined;

  const isDataSvg = uri.startsWith(DATA_SVG_PREFIX117);
  const isWebPath = Platform.OS === 'web' && uri === '/flower.svg';
  if (!isDataSvg && !isWebPath) return undefined;

  if (!isDataSvg) return { mode: 'web', uri };

  const encoded = uri.slice(DATA_SVG_PREFIX117.length);
  if (encoded.length === 0) return undefined;
  if (Platform.OS === 'web') return { mode: 'web', uri };

  try {
    const xml = decodeURIComponent(encoded);
    if (xml.trim().length === 0) return undefined;
    return { mode: 'native', xml };
  } catch {
    return undefined;
  }
}

function FlowerArt117({
  source,
  width,
  height,
}: {
  source: ResolvedFlower117 | undefined;
  width: number;
  height: number;
}): React.ReactElement | null {
  if (source === undefined) return null;
  if (source.mode === 'web') {
    return (
      <Image
        accessible={false}
        resizeMode="contain"
        source={{ uri: source.uri }}
        style={styles.flowerImage}
      />
    );
  }
  return <SvgXml xml={source.xml} width={width} height={height} />;
}

function FlowerSlot117({
  source,
  width,
  height,
}: {
  source: ResolvedFlower117 | undefined;
  width: number;
  height: number;
}): React.ReactElement {
  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.flower, { width, height, marginTop: -2 }]}
    >
      <FlowerArt117 source={source} width={width} height={height} />
    </View>
  );
}

export function HomeIntro117({
  look,
  dateLabel,
  save,
  flower,
  onOpen,
}: {
  look: HomeLook117;
  dateLabel: string;
  save: Save117;
  flower?: ImageSourcePropType;
  onOpen: HomeOpen117;
}): React.ReactElement {
  const [focused, setFocused] = React.useState(false);

  const width = Number.isFinite(look.width) && look.width > 0 ? look.width : 0;
  const scale = Number.isFinite(look.scale) ? Math.min(2, Math.max(1, look.scale)) : 1;
  const effectiveWidth = width / scale;

  const phone = width <= 670;
  const tablet = width > 670 && width < 851;
  const desktop = width >= 851;

  const big = effectiveWidth < 297.6;
  const dense = width >= 1060 && effectiveWidth >= 912;
  const wide = width >= 1060;

  const isWeb = Platform.OS === 'web';
  const scaleWeb = isWeb ? scale : 1;

  const titleBase = wide ? 50.4 : width <= 390 ? 29.76 : 33.28;
  const metaBase = phone ? 12.48 : tablet ? 13.28 : 15.04;

  const titleSize = titleBase * scaleWeb;
  const titleLineHeight = titleSize * 1.22;
  const metaSize = metaBase * scaleWeb;
  const metaLineHeight = metaSize * 1.4;

  const allowFontScaling = !isWeb;

  const ink = look.night ? '#f2e6d2' : '#183551';
  const muted = look.night ? '#c1cfce' : '#516173';
  const gold = look.night ? '#efc17b' : '#895d22';
  const confirmed = save === 'local' || save === 'synced';
  const status = confirmed && !look.night ? '#286048' : muted;

  const hideFlower = big || scale >= 1.5;
  const showFlower = !hideFlower;
  const resolvedFlower = React.useMemo(() => resolveFlower117(flower), [flower]);

  const marginBottom = desktop ? 28 : phone ? 12 : 18;
  const leftGap = dense ? 2.25 : 4.2;

  const mobileFlowerWidth = phone ? 76 : 125;
  const mobileFlowerHeight = mobileFlowerWidth * FLOWER_RATIO117;
  const desktopFlowerWidth = 190;
  const desktopFlowerHeight = desktopFlowerWidth * FLOWER_RATIO117;

  const saveText = saveLabel117(save);

  const title = (
    <Text
      accessibilityRole="header"
      testID="home-title"
      allowFontScaling={allowFontScaling}
      style={[
        styles.title,
        desktop ? styles.titleDesktop : styles.titleMobile,
        {
          color: ink,
          fontFamily: look.fonts ? 'Caslon400' : undefined,
          fontWeight: look.fonts ? undefined : 'normal',
          fontSize: titleSize,
          lineHeight: titleLineHeight,
        },
      ]}
    >
      ¿Cómo quieres cotizar hoy?
    </Text>
  );

  const dateText = (
    <Text
      testID="home-date"
      allowFontScaling={allowFontScaling}
      style={[
        styles.date,
        {
          color: muted,
          fontFamily: look.fonts ? 'Jakarta400' : undefined,
          fontWeight: look.fonts ? undefined : 'normal',
          fontSize: metaSize,
          lineHeight: metaLineHeight,
        },
      ]}
    >
      {dateLabel}
    </Text>
  );

  const saveButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={saveText}
      testID="home-save"
      onPress={() => onOpen({ kind: 'sync' })}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.saveButton,
        focused && Platform.OS === 'web' ? { outlineColor: gold, outlineStyle: 'solid' as const, outlineWidth: 3 } : null,
        pressed ? styles.saveButtonPressed : null,
      ]}
    >
      {width > 350 && confirmed ? (
        <HomeGlyph117 icon="cloud" color={status} size={phone ? 17 : 19} />
      ) : null}
      <Text
        allowFontScaling={allowFontScaling}
        style={[
          styles.saveText,
          {
            color: status,
            fontFamily: look.fonts ? 'Jakarta400' : undefined,
            fontWeight: look.fonts ? undefined : 'normal',
            fontSize: metaSize,
            lineHeight: metaLineHeight,
          },
        ]}
      >
        {saveText}
      </Text>
    </Pressable>
  );

  return (
    <View testID="home-intro" style={[styles.root, { marginBottom }]}>
      {desktop ? (
        <View style={[styles.desktopRow, { columnGap: 8 }]}>
          <View
            style={[
              styles.leftColumn,
              {
                rowGap: leftGap,
                minHeight: showFlower ? 99.734375 : undefined,
              },
            ]}
          >
            {title}
            <View style={[styles.desktopMetaRow, { columnGap: 24 }]}>
              {dateText}
              {saveButton}
            </View>
          </View>
          {showFlower ? (
            <FlowerSlot117
              source={resolvedFlower}
              width={desktopFlowerWidth}
              height={desktopFlowerHeight}
            />
          ) : null}
        </View>
      ) : (
        <>
          <View
            style={[
              styles.mobileTop,
              {
                flexDirection: big ? 'column' : 'row',
                justifyContent: big ? 'flex-start' : 'space-between',
                alignItems: big ? 'flex-start' : 'center',
                columnGap: width <= 350 ? 2 : 6,
              },
            ]}
          >
            {dateText}
            {saveButton}
          </View>
          <View style={[styles.mobileMainRow, { columnGap: 8 }]}>
            {title}
            {showFlower ? (
              <FlowerSlot117
                source={resolvedFlower}
                width={mobileFlowerWidth}
                height={mobileFlowerHeight}
              />
            ) : null}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: 'transparent',
    width: '100%',
  },
  mobileTop: {
    minHeight: 48,
    width: '100%',
    flexWrap: 'wrap',
  },
  mobileMainRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
  },
  desktopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  leftColumn: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'column',
  },
  desktopMetaRow: {
    width: '100%',
    minHeight: 48,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  title: {
    flexShrink: 1,
    maxWidth: '100%',
  },
  titleMobile: {
    flex: 1,
    minWidth: 0,
  },
  titleDesktop: {
    alignSelf: 'stretch',
  },
  date: {
    flexShrink: 1,
    minWidth: 0,
    maxWidth: '100%',
  },
  saveButton: {
    minHeight: 48,
    minWidth: 48,
    maxWidth: '100%',
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 4,
    borderRadius: 8,
    backgroundColor: 'transparent',
  },
  saveButtonPressed: {
    opacity: 0.72,
  },
  saveText: {
    flexShrink: 1,
    minWidth: 0,
    maxWidth: '100%',
  },
  flower: {
    flexShrink: 0,
    alignSelf: 'center',
    backgroundColor: 'transparent',
  },
  flowerImage: {
    width: '100%',
    height: '100%',
  },
});
