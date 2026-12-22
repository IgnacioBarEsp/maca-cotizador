import * as React from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { HomeGlyph117 } from './HomeGlyph117';
import { homeLayout117, type HomeAction117, type HomeFeed117, type HomeLook117, type HomeOpen117, type HomeRow117 } from './quoteHome117';

type Quick117 = { id: string; name: string; sizeId: string | null; favorite: boolean };
type FollowProps117 = { look: HomeLook117; feed: HomeFeed117; onOpen: HomeOpen117; quick?: readonly Quick117[] };
type ButtonProps117 = { label: string; onPress: () => void; focusColor: string; style?: StyleProp<ViewStyle>; testID?: string; gestos?: { kind: 'quote' | 'order'; id: string }; children: React.ReactNode };
type Family117 = 'Jakarta400' | 'Jakarta600' | 'Caslon400';

function rowLabel117(row: HomeRow117, prefix = ''): string {
  return [prefix + row.title, row.detail, row.badge, row.balance].filter((part): part is string => Boolean(part)).join(' · ');
}

function FollowButton117({ label, onPress, focusColor, style, testID, gestos, children }: ButtonProps117) {
  const [focused, setFocused] = React.useState(false);
  const webGestos = Platform.OS === 'web' && gestos
    ? ({ dataSet: { gestosInicioFila: gestos.kind, gestosInicioId: gestos.id } } as unknown as Partial<React.ComponentProps<typeof Pressable>>)
    : {};
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} testID={testID} onPress={onPress}
      {...webGestos}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={[styles.press, focused && Platform.OS === 'web' ? { outlineWidth: 2, outlineColor: focusColor } : null, style]}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  press: { minHeight: 48, minWidth: 48, borderRadius: 6 },
  follow: { gap: 6 },
  followBorder: { borderTopWidth: 1, borderBottomWidth: 1, borderTopColor: '#948775', borderBottomColor: '#948775' },
  summary: { margin: 0, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  summaryButton: { flexDirection: 'row', alignItems: 'center', flexShrink: 1, maxWidth: '100%', paddingVertical: 6 },
  shrink: { flexShrink: 1 },
  link: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingVertical: 6 },
  headLink: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6, paddingHorizontal: 4, flexShrink: 1 },
  aside: { borderLeftWidth: 1, borderLeftColor: '#d4c9b6', gap: 18 },
  panel: { gap: 8, paddingVertical: 2 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  rule: { height: 1 },
  row: { width: '100%', flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingVertical: 6, paddingHorizontal: 4 },
  rowBody: { flex: 1, minWidth: 0, gap: 2 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  quickCard: { position: 'relative', borderRadius: 2, marginTop: 16, paddingTop: 26, paddingBottom: 18, paddingHorizontal: 18 },
  tape: { position: 'absolute', top: -8, width: 68, height: 19, borderRadius: 1, zIndex: 0 },
  tapeLeft: { left: 12, transform: [{ rotate: '-7deg' }] },
  tapeRight: { right: 12, transform: [{ rotate: '6deg' }] },
});

export function HomeFollow117({ look, feed, onOpen, quick = [] }: FollowProps117) {
  const { desktop } = homeLayout117(look.width, look.scale);
  const web = Platform.OS === 'web';
  const allow = !web;
  const ink = look.night ? '#f2e6d2' : '#183551';
  const muted = look.night ? '#c1cfce' : '#516173';
  const gold = look.night ? '#efc17b' : '#895d22';
  const hairline = look.night ? '#556976' : '#dcd6c9';
  const quickInk = look.night ? ink : '#2e2213';
  const quickMuted = look.night ? muted : '#56432b';
  const txt = (size: number, family: Family117, color: string, weight: 'normal' | '600' = 'normal'): TextStyle => ({
    ...(look.fonts ? { fontFamily: family, fontWeight: 'normal' as const } : { fontWeight: weight }),
    fontSize: web ? size * look.scale : size, lineHeight: web ? size * 1.3 * look.scale : size * 1.3, color,
  });
  const rowView = (row: HomeRow117, _index: number, action: HomeAction117, prefix = '', glyph?: 'pin' | 'bag') => (
    <FollowButton117 key={`${action.kind}-${row.id}`} label={rowLabel117(row, prefix)} focusColor={gold} onPress={() => onOpen(action)} style={styles.row}
      gestos={action.kind === 'quote' || action.kind === 'order' ? { kind: action.kind, id: row.id } : undefined}>
      {glyph ? <HomeGlyph117 icon={glyph} color={gold} size={18} /> : null}
      <View style={styles.rowBody}>
        <Text allowFontScaling={allow} style={[txt(17.12, 'Caslon400', ink), styles.shrink]}>{prefix}{row.title}</Text>
        <Text allowFontScaling={allow} style={[txt(13.44, 'Jakarta400', muted), styles.shrink]}>{row.detail}</Text>
        {row.badge || row.balance ? (
          <View style={styles.meta}>
            {row.badge ? <Text allowFontScaling={allow} style={txt(13.44, 'Jakarta600', gold, '600')}>{row.badge}</Text> : null}
            {row.balance ? <Text allowFontScaling={allow} style={txt(13.44, 'Jakarta600', ink, '600')}>{row.balance}</Text> : null}
          </View>
        ) : null}
      </View>
    </FollowButton117>
  );
  const fullLink = (label: string, action: HomeAction117, testID?: string, icon: 'next' | 'arrow' = 'next') => (
    <FollowButton117 label={label} focusColor={gold} onPress={() => onOpen(action)} testID={testID} style={styles.link}>
      <Text allowFontScaling={allow} style={[txt(14.72, 'Jakarta600', ink, '600'), styles.shrink]}>{label}</Text>
      <HomeGlyph117 icon={icon} color={ink} size={18} />
    </FollowButton117>
  );
  const waitingPanel = feed.waiting.length > 0 && desktop ? (
    <View testID="home-waiting" style={styles.panel}>
      <View style={styles.head}>
        <Text allowFontScaling={allow} style={[txt(21.6, 'Caslon400', ink), styles.shrink]}>Por responder · {feed.waiting.length}</Text>
        <FollowButton117 label="Ver todas" focusColor={gold} onPress={() => onOpen({ kind: 'waiting' })} style={styles.headLink}>
          <Text allowFontScaling={allow} style={[txt(14.72, 'Jakarta600', ink, '600'), styles.shrink]}>Ver todas</Text>
          <HomeGlyph117 icon="next" color={ink} size={18} />
        </FollowButton117>
      </View>
      {feed.waiting.slice(0, 2).map((row, index) => rowView(row, index, { kind: 'quote', id: row.id }))}
    </View>
  ) : null;
  const followBody = (
    <>
      {feed.pending > 0 ? fullLink(`Falta apartar · ${feed.pending}`, { kind: 'pending' }, 'home-pending') : null}
      {feed.review.map((row, index) => rowView(row, index, { kind: 'quote', id: row.id }, '¿La enviaste? · '))}
      {feed.waiting.length === 0 && feed.review.length === 0 ? fullLink('Por responder · 0', { kind: 'waiting' }, 'home-waiting') : null}
      {!desktop && feed.waiting.length > 0 ? fullLink(`Por responder · ${feed.waiting.length}`, { kind: 'waiting' }, 'home-waiting') : null}
      {waitingPanel}
    </>
  );
  if (!desktop) {
    return (
      <View testID="home-follow" style={[styles.follow, styles.followBorder, { marginTop: 20 }, look.night ? { borderTopColor: hairline, borderBottomColor: hairline } : null]}>
        {followBody}
      </View>
    );
  }
  return (
    <View testID="home-aside" style={[styles.aside, { paddingLeft: look.width <= 1170 ? 18 : 26 }, look.night ? { borderLeftColor: hairline } : null]}>
      <View testID="home-follow" style={styles.follow}>{followBody}</View>
      <View
        testID="home-quick"
        style={[
          styles.panel,
          styles.quickCard,
          look.night
            ? { backgroundColor: '#3a2e20' }
            : { backgroundColor: '#e6cc9f', boxShadow: '0 1px 2px rgba(0,0,0,.1), 0 14px 24px -16px rgba(60,35,10,.55)' },
        ]}
      >
        <View pointerEvents="none" style={[styles.tape, styles.tapeLeft, { backgroundColor: look.night ? 'rgba(200,190,165,.35)' : 'rgba(240,232,210,.82)' }]} />
        <View pointerEvents="none" style={[styles.tape, styles.tapeRight, { backgroundColor: look.night ? 'rgba(200,190,165,.35)' : 'rgba(240,232,210,.82)' }]} />
        <View style={{ marginBottom: -2 }}>
          <View style={[styles.head, { marginBottom: 8 }]}>
            <Text allowFontScaling={allow} style={[txt(21.6, 'Caslon400', quickInk), styles.shrink]}>Para cotizar rápido</Text>
          </View>
          {quick.length === 0 ? (
            <Text allowFontScaling={allow} style={[txt(14.72, 'Jakarta400', quickMuted), styles.shrink]}>Aún no tienes ramos en el catálogo.</Text>
          ) : (
            quick.map((item) => (
              <FollowButton117 key={item.id} label={item.name} focusColor={gold} testID={`home-quick-${item.id}`}
                onPress={() => onOpen({ kind: 'bouquet', id: item.id, sizeId: item.sizeId })} style={styles.row}>
                <HomeGlyph117 icon="flower" color={look.night ? gold : '#5a3b12'} size={18} />
                <View style={styles.rowBody}>
                  <Text allowFontScaling={allow} style={[txt(17.12, 'Caslon400', quickInk), styles.shrink]}>{item.name}</Text>
                  <Text allowFontScaling={allow} style={[txt(13.44, 'Jakarta400', quickMuted), styles.shrink]}>{item.favorite ? 'Favorito' : 'Del catálogo'}</Text>
                </View>
              </FollowButton117>
            ))
          )}
        </View>
      </View>
      <View testID="home-agenda" style={styles.panel}>
        <View style={{ borderTopWidth: 1, borderTopColor: hairline, paddingTop: 22.6, marginTop: -2, marginBottom: -2 }}>
          <View style={[styles.head, { gap: 6, marginBottom: 12, flexWrap: 'nowrap' }]}>
            <HomeGlyph117 icon="cal" color={ink} size={22} />
            <Text allowFontScaling={allow} style={[txt(21.6, 'Caslon400', ink), styles.shrink, { lineHeight: web ? 26.35 * look.scale : 26.35 }]}>Agenda de hoy</Text>
            <Text allowFontScaling={allow} style={[txt(13.44, 'Jakarta600', muted, '600'), { marginLeft: 'auto' }]}>{feed.today.length}</Text>
          </View>
          <View style={[styles.rule, { backgroundColor: hairline }]} />
          {feed.today.length === 0 ? (
            <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 32, paddingHorizontal: 16 }}>
              <View style={{ marginBottom: 10 }}>
                <HomeGlyph117 icon="flower" color={gold} size={32} />
              </View>
              <Text allowFontScaling={allow} style={[txt(15.2, 'Jakarta400', ink), { lineHeight: web ? 22.8 * look.scale : 22.8, textAlign: 'center' }]}>Todo listo por hoy.</Text>
            </View>
          ) : (
            feed.today.slice(0, 3).map((row, index) => rowView(row, index, { kind: 'order', id: row.id }, '', row.delivery ? 'pin' : 'bag'))
          )}
          <FollowButton117 label="Ver agenda" focusColor={gold} onPress={() => onOpen({ kind: 'agenda' })} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 6, minHeight: 48 }}>
            <HomeGlyph117 icon="arrow" color={ink} size={18} />
            <Text allowFontScaling={allow} style={[txt(14.72, 'Jakarta600', ink, '600'), styles.shrink]}>Ver agenda</Text>
          </FollowButton117>
        </View>
      </View>
    </View>
  );
}
