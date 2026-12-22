import * as React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { HomeGlyph117 } from './HomeGlyph117';
import { QuoteHomeArt117 } from './QuoteHomeArt117';
import { homeLayout117 } from './quoteHome117';
import type { HomeLook117, HomeOpen117 } from './quoteHome117';

type WebStyle117 = ViewStyle & { backgroundImage?: string; boxShadow?: string };
type ShortcutKind117 = 'start' | 'catalog' | 'budget';
const SHORTCUT_COPY117: Record<ShortcutKind117, { title: string; subtitle: string; icon: 'plus' | 'flower' | 'wallet' }> = {
  start: { title: 'Desde cero', subtitle: 'Ramo a medida', icon: 'plus' },
  catalog: { title: 'Desde un ramo', subtitle: 'Elige uno del catálogo', icon: 'flower' },
  budget: { title: 'Por monto', subtitle: 'Según el presupuesto', icon: 'wallet' },
};
const isWeb117 = Platform.OS === 'web';
const webPx117 = (value: number, scale: number) => (isWeb117 ? value * scale : value);

function palette117(night: boolean, kind: ShortcutKind117) {
  if (kind === 'start') {
    return night
      ? { gradient: { from: '#31536b', to: '#27445a' }, title: '#f4ead8', subtitle: '#d6e2e6', icon: '#f4ead8', circle: '#ffffff42', border: '#5c7486', shadow: 'inset 0 1px 0 #ffffff1f,0 5px 12px -8px #00000080', art: '#cfe1ea' }
      : { gradient: { from: '#e8f3fa', to: '#d5e8f4' }, title: '#183551', subtitle: '#355a73', icon: '#183551', circle: '#ffffffb3', border: '#b7d1e2', shadow: 'inset 0 0 0 1px #ffffffb3,0 5px 12px -9px #355a734d', art: '#6f9cb9' };
  }
  if (kind === 'catalog') {
    return night
      ? { gradient: { from: '#254459', to: '#243b4b' }, title: '#f1e6d5', subtitle: '#c1cfce', icon: '#f1e6d5', circle: '#516778', border: '#516778', shadow: 'inset 0 1px 1px #fff4d71f,0 5px 12px -8px #00000080', art: '#cfe1ea' }
      : { gradient: { from: '#183955', to: '#214b75' }, title: '#fffdf8', subtitle: '#eff7ff', icon: '#fffdf8', circle: '#ffffff91', border: 'transparent', shadow: 'inset 0 1px 1px #fff4d732,0 5px 12px -8px #162e47a1', art: '#e3f1ff' };
  }
  return night
    ? { gradient: { from: '#3a2e20', to: '#30261a' }, title: '#f4e2c2', subtitle: '#d8c3a0', icon: '#efc17b', circle: '#7e6751', border: '#7e6751', shadow: 'inset 0 1px 0 #ffffff14,0 5px 12px -8px #00000080', art: '#f7dbac' }
    : { gradient: { from: '#ecd9b6', to: '#dfc594' }, title: '#3a2814', subtitle: '#5a4124', icon: '#6b4a24', circle: '#fffdf6a6', border: '#c9ab78', shadow: 'inset 0 0 0 1px #ffffff80,0 5px 12px -9px #6b4a2459', art: '#a6782e' };
}

function Shortcut117({ kind, look, onOpen, stacked, big, phone }: { kind: ShortcutKind117; look: HomeLook117; onOpen: HomeOpen117; stacked: boolean; big: boolean; phone: boolean }) {
  const [focused, setFocused] = React.useState(false);
  const { title, subtitle, icon } = SHORTCUT_COPY117[kind];
  const pal = palette117(look.night, kind);
  const titleBase = phone ? 16 : look.width <= 1200 ? 17.28 : 19.2;
  const subtitleBase = phone ? 13.44 : 14.24;
  const circle = phone ? 37 : 42;
  const inner: ViewStyle = { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start' };
  const borderWidth = look.night || kind === 'start' || kind === 'budget' ? 1 : 0;
  const gradientCss = `linear-gradient(120deg,${pal.gradient.from},${pal.gradient.to})`;
  const webStyle: WebStyle117 = isWeb117 ? (look.night ? { backgroundImage: gradientCss } : { backgroundImage: gradientCss, boxShadow: pal.shadow }) : {};
  const showArt = !big && !(look.width >= 671 && look.width <= 850 && look.scale > 1);
  const artWidth = phone ? 92 : look.width <= 1200 ? 96 : 125;
  const artHeight = phone ? 104 : 135;
  const artPos: ViewStyle = phone ? { bottom: -23, right: -16 } : { bottom: -22, right: look.width <= 1200 ? -23 : -19 };
  const focusColor = kind === 'catalog' ? (look.night ? '#efc17b' : '#fffdf8') : look.night ? '#efc17b' : '#895d22';
  const serif = look.fonts ? { fontFamily: 'Caslon400' } : undefined;
  const sans = look.fonts ? { fontFamily: 'Jakarta400' } : undefined;
  const titleStyle = [styles.title, serif, { fontSize: webPx117(titleBase, look.scale), lineHeight: webPx117(titleBase * 1.28, look.scale), color: pal.title }];
  const subtitleStyle = [styles.subtitle, sans, { fontSize: webPx117(subtitleBase, look.scale), lineHeight: webPx117(subtitleBase * 1.3, look.scale), color: pal.subtitle }];
  return (
    <Pressable testID={kind === 'start' ? 'home-start' : kind === 'catalog' ? 'home-catalog-mode' : 'home-budget'} accessibilityRole="button" accessibilityLabel={title}
      onPress={() => onOpen(kind === 'start' ? { kind: 'start' } : kind === 'catalog' ? { kind: 'catalog' } : { kind: 'budget' })} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={({ pressed }) => [styles.button, stacked ? styles.buttonStacked : styles.buttonRow, inner,
        { minHeight: big ? 86 : phone ? 98 : 106, paddingVertical: phone ? 13 : 16, paddingHorizontal: phone ? 12 : 16, paddingRight: showArt && phone ? 76 : undefined, gap: phone ? 11 : 12, borderWidth, borderColor: pal.border, backgroundColor: pal.gradient.from },
        webStyle, pressed ? styles.pressed : undefined]}>
      {!isWeb117 ? (
        <View style={[StyleSheet.absoluteFill, styles.noPointer, styles.gradient]}>
          <Svg width="100%" height="100%">
            <Defs><LinearGradient id={`hs-${kind}-gradient`} x1="0%" y1="0%" x2="100%" y2="100%"><Stop offset="0" stopColor={pal.gradient.from} /><Stop offset="1" stopColor={pal.gradient.to} /></LinearGradient></Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill={`url(#hs-${kind}-gradient)`} />
          </Svg>
        </View>
      ) : null}
      {showArt ? (
        <View style={[StyleSheet.absoluteFill, styles.noPointer, { overflow: 'hidden' }]}>
          <View style={[styles.art, styles.noPointer, artPos, { width: artWidth, height: artHeight, opacity: kind === 'budget' ? 0.72 : 0.58 }]}>
            <QuoteHomeArt117 second={kind === 'budget'} color={pal.art} width={artWidth} height={artHeight} fade={phone} />
          </View>
        </View>
      ) : null}
      <View style={[styles.circle, { width: circle, height: circle, borderRadius: circle / 2, borderColor: pal.circle }]}>
        <HomeGlyph117 icon={icon} color={pal.icon} size={21} />
      </View>
      <View style={[styles.textWrap, stacked ? styles.textColumn : styles.textRow]}>
        <Text allowFontScaling={!isWeb117} maxFontSizeMultiplier={2} style={titleStyle}>{title}</Text>
        <Text allowFontScaling={!isWeb117} maxFontSizeMultiplier={2} style={subtitleStyle}>{subtitle}</Text>
      </View>
      {focused ? <View style={[StyleSheet.absoluteFill, styles.noPointer, styles.focus, { borderColor: focusColor }]} /> : null}
    </Pressable>
  );
}

export function HomeShortcuts117({ look, onOpen }: { look: HomeLook117; onOpen: HomeOpen117 }) {
  const layout = homeLayout117(look.width, look.scale);
  const big = look.width / look.scale < 297.6;
  const phone = look.width <= 670;
  const stacked = layout.stacked || phone;
  return (
    <View testID="home-shortcuts" style={[styles.parent, { flexDirection: stacked ? 'column' : 'row', gap: phone || big ? 12 : 18 }]}>
      <Shortcut117 kind="start" look={look} onOpen={onOpen} stacked={stacked} big={big} phone={phone} />
      <Shortcut117 kind="catalog" look={look} onOpen={onOpen} stacked={stacked} big={big} phone={phone} />
      <Shortcut117 kind="budget" look={look} onOpen={onOpen} stacked={stacked} big={big} phone={phone} />
    </View>
  );
}

const styles = StyleSheet.create({
  parent: { width: '100%', backgroundColor: 'transparent' },
  button: { overflow: 'hidden', borderRadius: 15, minWidth: 48, minHeight: 48, position: 'relative' },
  buttonStacked: { width: '100%' },
  buttonRow: { flex: 1 },
  pressed: { opacity: 0.94 },
  noPointer: { pointerEvents: 'none' },
  gradient: { zIndex: 0 },
  art: { position: 'absolute', zIndex: 0 },
  circle: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, flexShrink: 0, zIndex: 1 },
  textWrap: { flexShrink: 1, minWidth: 0, zIndex: 1 },
  textRow: { flex: 1 },
  textColumn: { flex: 1, minWidth: 0 },
  title: { flexShrink: 1, minWidth: 0 },
  subtitle: { marginTop: 4, flexShrink: 1, minWidth: 0 },
  focus: { borderRadius: 15, borderWidth: 2, zIndex: 3 },
});
