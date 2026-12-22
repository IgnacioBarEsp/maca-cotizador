import * as React from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type TextStyle, type ViewStyle } from 'react-native';
import { HomeGlyph117 } from './HomeGlyph117';
import type { HomeFeed117, HomeLook117, HomeOpen117, HomeRow117 } from './quoteHome117';

type WebStyle117 = ViewStyle & { backgroundImage?: string; boxShadow?: string };
type Family117 = 'Jakarta400' | 'Jakarta600' | 'Caslon400';

function rowLabel117(row: HomeRow117): string {
  return [row.title, row.detail, row.badge, row.balance].filter((part): part is string => Boolean(part)).join(' · ');
}

export function HomeQuotes117({
  look,
  feed,
  onOpen,
}: {
  look: HomeLook117;
  feed: HomeFeed117;
  onOpen: HomeOpen117;
}) {
  const web = Platform.OS === 'web';
  const allow = !web;
  const ink = look.night ? '#f2e6d2' : '#183551';
  const muted = look.night ? '#c1cfce' : '#516173';
  const gold = look.night ? '#efc17b' : '#895d22';
  const paper = look.night ? '#26231f' : '#f7f3ea';
  const txt = (size: number, family: Family117, color: string, weight: 'normal' | '600' = 'normal'): TextStyle => ({
    ...(look.fonts ? { fontFamily: family, fontWeight: 'normal' as const } : { fontWeight: weight }),
    fontSize: web ? size * look.scale : size,
    lineHeight: web ? size * 1.3 * look.scale : size * 1.3,
    color,
  });
  const paperStyle: WebStyle117 = web
    ? {
        backgroundColor: paper,
        backgroundImage: 'radial-gradient(circle at 20% 30%, rgba(120,100,70,.05) 0 1px, transparent 1.5px)',
        boxShadow: look.night
          ? '0 0 0 1px rgba(255,255,255,.08), 0 10px 20px -16px rgba(0,0,0,.6)'
          : '0 0 0 1px rgba(120,100,70,.12), 0 10px 20px -16px rgba(60,45,25,.4)',
      }
    : { backgroundColor: paper };
  const cord = look.night ? '#6a5738' : '#a88a64';
  const cordStyle: WebStyle117 = web && !look.night
    ? { backgroundColor: '#a88a64', backgroundImage: 'repeating-linear-gradient(170deg,#a88a64 0 3px,#8a6e4c 3px 5px)' }
    : { backgroundColor: cord };
  const headingBase = look.width / look.scale < 170 ? 19.2 : 22.72;
  const headingSize = web ? headingBase * look.scale : headingBase;
  const headingLine = headingSize * 1.28;
  const rows = feed.drafts.slice(0, 3);
  return (
    <View testID="home-quotes" style={[styles.wrap, paperStyle]}>
      <View pointerEvents="none" style={[styles.cordLeft, cordStyle]} />
      <View pointerEvents="none" style={[styles.cordTop, cordStyle]} />
      <View style={styles.head}>
        <Text allowFontScaling={allow} accessibilityRole="header" style={[txt(headingBase, 'Caslon400', ink), styles.shrink, { fontSize: headingSize, lineHeight: headingLine }]}>Mis cotizaciones</Text>
        <Pressable
          testID="home-quotes-all"
          accessibilityRole="button"
          accessibilityLabel="Ver todas las cotizaciones"
          onPress={() => onOpen({ kind: 'quotes' })}
          style={({ pressed }) => [styles.all, pressed && styles.pressed]}
        >
          <Text allowFontScaling={allow} style={[txt(14.72, 'Jakarta600', ink, '600'), styles.shrink, { textDecorationLine: 'underline' }]}>Ver todas</Text>
          <HomeGlyph117 icon="next" color={ink} size={18} />
        </Pressable>
      </View>
      {rows.length === 0 ? (
        <Text allowFontScaling={allow} style={[txt(14.72, 'Jakarta400', muted), styles.shrink]}>No hay cotizaciones abiertas.</Text>
      ) : (
        <View style={{ gap: 2 }}>
          {rows.map((row) => (
            <Pressable
              key={row.id}
              accessibilityRole="button"
              accessibilityLabel={rowLabel117(row)}
              onPress={() => onOpen({ kind: 'quote', id: row.id })}
              {...(web ? ({ dataSet: { gestosInicioFila: 'quote', gestosInicioId: row.id } } as unknown as Partial<React.ComponentProps<typeof Pressable>>) : {})}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <View style={styles.rowBody}>
                <Text allowFontScaling={allow} style={[txt(17.12, 'Caslon400', ink), styles.shrink]}>{row.title}</Text>
                <Text allowFontScaling={allow} style={[txt(13.44, 'Jakarta400', muted), styles.shrink]}>{row.detail}</Text>
              </View>
              {row.balance || row.badge ? (
                <Text allowFontScaling={allow} style={[txt(13.44, 'Jakarta600', row.balance ? ink : gold, '600'), styles.shrink]}>
                  {row.balance || row.badge}
                </Text>
              ) : null}
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'relative', marginTop: 24, borderRadius: 4, paddingTop: 17, paddingBottom: 12, paddingLeft: 26, paddingRight: 14, gap: 8 },
  cordLeft: { position: 'absolute', left: 11, top: 0, bottom: 0, width: 2.5, borderRadius: 2 },
  cordTop: { position: 'absolute', left: 0, right: 0, top: 9, height: 2.5, borderRadius: 2 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  all: { minHeight: 48, minWidth: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 2, flexShrink: 1 },
  shrink: { flexShrink: 1 },
  pressed: { opacity: 0.72 },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5, paddingHorizontal: 2 },
  rowBody: { flex: 1, minWidth: 0, gap: 1 },
});
