import * as React from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type ImageSourcePropType, type ViewStyle } from 'react-native';
import { useFonts } from 'expo-font';
import { SvgXml } from 'react-native-svg';
import { AndroidDownload } from './AndroidDownload';
import { MoreGlyph117 } from './MoreGlyph117';
import { moreRows117, type MoreAccess117, type MoreTarget117 } from './moreMenu117';
import { moreGroups118 } from './workshopMore118';
import { WelcomeBackground117 } from './WelcomeBackground117';

const SVG_DATA_PREFIX = 'data:image/svg+xml;charset=utf-8,';

const decodeSvgData = (uri: string): string | null => {
  try {
    return uri.startsWith(SVG_DATA_PREFIX) ? decodeURIComponent(uri.slice(SVG_DATA_PREFIX.length)) : null;
  } catch {
    return null;
  }
};

const webDropShadow =
  Platform.OS === 'web' ? ({ filter: 'drop-shadow(1px 3px 2px #5b472323)' } as unknown as ViewStyle) : null;
const clampTextScale = (value: number): number => Math.min(2, Math.max(1, value));

export function More117({ access, night, installed, textScale, flower, transparentHost = false, onOpen, variant118 = false }: {
  access: MoreAccess117; night: boolean; installed: string;
  textScale?: number; flower?: ImageSourcePropType; transparentHost?: boolean; onOpen: (target: MoreTarget117) => void;
  variant118?: boolean;
}) {
  const { width: screenWidth, fontScale } = useWindowDimensions();
  const [measuredWidth, setMeasuredWidth] = React.useState<number | null>(null);
  const windowWidth = measuredWidth ?? screenWidth;
  const [fontsLoaded, fontError] = useFonts({
    Jakarta400: require('../../assets/fonts/Jakarta400.ttf'),
    Caslon400: require('../../assets/fonts/Caslon400.ttf'),
  });
  const fontsOk = fontsLoaded && !fontError;
  const caslon = fontsOk ? 'Caslon400' : undefined;
  const jakarta = fontsOk ? 'Jakarta400' : undefined;
  const rows = React.useMemo(() => moreRows117(access), [access]);
  const groups118 = React.useMemo(() => (variant118 ? moreGroups118(access) : []), [access, variant118]);
  const [failedUri, setFailedUri] = React.useState<string | null>(null);

  const compact = windowWidth < 851;
  const contentWidth = Math.max(0, compact ? Math.min(windowWidth - 40, 760) : Math.min(windowWidth - 48, 970));
  const webScale = clampTextScale(textScale ?? 1);
  const layoutScale = Platform.OS === 'web' ? webScale : fontScale;
  const fontFactor = Platform.OS === 'web' ? webScale : 1;
  const twoColumns = !compact && windowWidth / layoutScale >= 912;
  const columnWidth = (contentWidth - 48) / 2;
  const topPad = compact ? 20 : 38;
  const rowPad = compact ? 16 : 19;
  const rowGap = windowWidth <= 670 ? 8 : 15;
  const titleSize = (windowWidth >= 1060 && windowWidth / layoutScale >= 912 ? 50.4 : 35.52) * fontFactor;
  const mainSize = (windowWidth <= 670 ? 17.6 : windowWidth <= 1059 ? 18.4 : 19.84) * fontFactor;
  const subSize = (windowWidth <= 670 ? 13.68 : windowWidth <= 1059 ? 14.08 : 14.72) * fontFactor;
  const bg = night ? '#16232d' : '#fffcf6';
  const mainColor = night ? '#f2e6d2' : '#183551';
  const subColor = night ? '#c1cfce' : '#516173';
  const leftIconColor = night ? '#f2e6d2' : '#335572';
  const rightIconColor = night ? '#f2e6d2' : '#50677c';
  const hairline = night ? '#556976' : '#dcd6c9';
  const focusColor = night ? '#efc17b' : '#895d22';

  const rawFlowerUri = flower && typeof flower === 'object' && !Array.isArray(flower) && 'uri' in flower && typeof flower.uri === 'string' ? flower.uri : undefined;
  const isSvgData = rawFlowerUri?.startsWith(SVG_DATA_PREFIX) ?? false;
  const flowerUri = rawFlowerUri === '/flower.svg' || isSvgData ? rawFlowerUri : undefined;
  const svgXml = Platform.OS !== 'web' && isSvgData && flowerUri ? decodeSvgData(flowerUri) : null;
  const flowerWidth = compact ? Math.min(contentWidth * 0.34, 144) : 158;
  const flowerHeight = (flowerWidth * 166) / 310;
  const showFlower = flowerUri !== undefined && failedUri !== flowerUri && layoutScale < 1.5 && (Platform.OS === 'web' || svgXml !== null);
  const focusStyle = Platform.OS === 'web' ? ({ outlineWidth: 3, outlineStyle: 'solid', outlineColor: focusColor } as unknown as ViewStyle) : null;

  return (
    <View style={[styles.root, transparentHost ? null : { backgroundColor: bg }]}>
      {transparentHost ? null : <WelcomeBackground117 night={night} />}
      <ScrollView style={styles.root}>
      <View style={{ width: '100%' }} onLayout={(e) => setMeasuredWidth(e.nativeEvent.layout.width)}>
        <View testID="more-body" style={[styles.body, { width: contentWidth, paddingTop: topPad }]}>
        <View style={styles.header}>
          <Text testID="more-title" accessibilityRole="header" style={[{ color: mainColor, fontSize: titleSize, lineHeight: titleSize * 1.22 }, caslon ? { fontFamily: caslon } : null]}>Más</Text>
          {showFlower ? (
            <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={[{ width: flowerWidth, height: flowerHeight }, webDropShadow]}>
              {Platform.OS === 'web' ? (
                <Image source={{ uri: flowerUri }} resizeMode="contain" style={{ width: flowerWidth, height: flowerHeight }} onError={() => setFailedUri(flowerUri ?? null)} />
              ) : svgXml ? (
                <SvgXml xml={svgXml} width={flowerWidth} height={flowerHeight} />
              ) : null}
            </View>
          ) : null}
        </View>
        {variant118 ? (
          <View testID="more-groups118" style={[styles.groups118, twoColumns ? styles.groupsGrid118 : null]}>
            {groups118.map((group) => (
              <View
                key={group.id}
                testID={`more-group-${group.id}`}
                style={[
                  styles.groupCard118,
                  { width: twoColumns ? columnWidth : '100%', backgroundColor: night ? '#20323f' : '#fffdf8', borderColor: hairline },
                  !twoColumns ? styles.groupCardMobile118 : null,
                ]}
              >
                <View style={styles.groupHead118}>
                  <View style={styles.groupIcon118}><MoreGlyph117 icon={group.icon} color={night ? '#efc17b' : '#895d22'} size={22} /></View>
                  <Text accessibilityRole="header" style={[{ color: mainColor, fontFamily: caslon ? 'Caslon400' : undefined }, styles.groupTitle118]}>{group.title}</Text>
                </View>
                {group.rows.map((row, index) => (
                  <Pressable
                    key={row.id}
                    testID={'more-' + row.id}
                    accessibilityRole="button"
                    accessibilityLabel={row.target === 'catalogPermission' ? `${row.title}, ${row.subtitle}, Requiere permiso para editar catálogo, precios y reglas` : `${row.title}, ${row.subtitle}`}
                    onPress={() => onOpen(row.target)}
                    style={({ hovered, focused }: { pressed: boolean; hovered?: boolean; focused?: boolean }) => [
                      styles.row,
                      styles.groupRow118,
                      { borderTopWidth: index === 0 ? 0 : 1, borderTopColor: night ? '#3b4f5c' : '#e3e2dc' },
                      hovered ? styles.hover : null,
                      Platform.OS === 'web' && focused ? focusStyle : null,
                    ]}
                  >
                    <View style={[styles.rowInner, { gap: rowGap }]}>
                      <MoreGlyph117 icon={row.icon} color={leftIconColor} size={22} />
                      <View style={styles.copy}>
                        <Text style={[{ color: mainColor, fontFamily: caslon ? 'Caslon400' : undefined }, styles.groupRowTitle118]}>{row.title}</Text>
                        <Text style={[{ color: subColor, fontFamily: jakarta ? 'Jakarta400' : undefined }, styles.groupRowSub118]}>{row.subtitle}</Text>
                      </View>
                      <MoreGlyph117 icon="next" color={rightIconColor} size={18} />
                    </View>
                  </Pressable>
                ))}
              </View>
            ))}
          </View>
        ) : (
        <View style={[twoColumns ? styles.rowsGrid : styles.rowsColumn, twoColumns ? { columnGap: 48, alignItems: 'stretch' } : null]}>
          {rows.map((row, index) => {
            const borderTopWidth = compact && index === 0 ? 0 : 1;
            return (
              <Pressable
                key={row.id}
                testID={'more-' + row.id}
                accessibilityRole="button"
                accessibilityLabel={row.target === 'catalogPermission' ? `${row.title}, ${row.subtitle}, Requiere permiso para editar catálogo, precios y reglas` : `${row.title}, ${row.subtitle}`}
                onPress={() => onOpen(row.target)}
                style={({ hovered, focused }: { pressed: boolean; hovered?: boolean; focused?: boolean }) => [
                  styles.row,
                  { width: twoColumns ? columnWidth : ('100%' as const), paddingVertical: rowPad, borderTopWidth, borderTopColor: hairline },
                  hovered ? styles.hover : null,
                  Platform.OS === 'web' && focused ? focusStyle : null,
                ]}
              >
                <View style={[styles.rowInner, { gap: rowGap }]}>
                  <MoreGlyph117 icon={row.icon} color={leftIconColor} size={24} />
                  <View style={styles.copy}>
                    <Text style={[{ color: mainColor, fontSize: mainSize, lineHeight: mainSize * 1.38 }, caslon ? { fontFamily: caslon } : null]}>{row.title}</Text>
                    <Text style={[{ color: subColor, marginTop: 4, fontSize: subSize, lineHeight: subSize * 1.48 }, jakarta ? { fontFamily: jakarta } : null]}>{row.subtitle}</Text>
                  </View>
                  <MoreGlyph117 icon="next" color={rightIconColor} size={19} />
                </View>
              </Pressable>
            );
          })}
        </View>
        )}
        <View style={{ width: twoColumns ? columnWidth : ('100%' as const) }}>
          <AndroidDownload placement="more" night={night} installed={installed} textScale={textScale} />
        </View>
        </View>
      </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  rowsColumn: { flexDirection: 'column' },
  rowsGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  row: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 0 },
  rowInner: { flexDirection: 'row', alignItems: 'center' },
  copy: { flex: 1, minWidth: 0 },
  hover: { backgroundColor: '#314e6909' },
  groups118: { flexDirection: 'column', gap: 18, width: '100%' },
  groupsGrid118: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch', columnGap: 32, rowGap: 20 },
  groupCard118: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 },
  groupCardMobile118: { borderRadius: 14 },
  groupHead118: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36, paddingBottom: 6 },
  groupIcon118: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  groupTitle118: { fontSize: 17, lineHeight: 22, flexShrink: 1 },
  groupRow118: { minHeight: 56, paddingVertical: 8 },
  groupRowTitle118: { fontSize: 16, lineHeight: 21 },
  groupRowSub118: { fontSize: 13, lineHeight: 18, marginTop: 2 },
});
