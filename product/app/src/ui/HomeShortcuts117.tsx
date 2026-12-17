import * as React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { HomeGlyph117 } from './HomeGlyph117';
import { QuoteHomeArt117 } from './QuoteHomeArt117';
import { homeLayout117 } from './quoteHome117';
import type { HomeLook117, HomeOpen117 } from './quoteHome117';

type WebStyle117 = ViewStyle & { backgroundImage?: string; boxShadow?: string };
type ShortcutKind117 = 'start' | 'budget';
const isWeb117 = Platform.OS === 'web';
const webPx117 = (value: number, scale: number) => (isWeb117 ? value * scale : value);

function palette117(night: boolean, alt: boolean) {
  const gradient = night ? (alt ? { from: '#41342e', to: '#352f2b' } : { from: '#254459', to: '#243b4b' }) : (alt ? { from: '#f9f0dc', to: '#f4e1b8' } : { from: '#183955', to: '#214b75' });
  const title = night ? (alt ? '#f7dbac' : '#f1e6d5') : alt ? '#583b18' : '#fffdf8';
  const subtitle = night ? (alt ? '#efc17b' : '#c1cfce') : alt ? '#67481c' : '#eff7ff';
  const icon = alt ? (night ? '#f7dbac' : '#754c18') : title;
  const circle = night ? '#516778' : alt ? '#ac7f3c' : '#ffffff91';
  const border = night ? (alt ? '#7e6751' : '#516778') : alt ? '#d4b77e91' : 'transparent';
  const shadow = alt ? 'inset 0 0 0 1px #d4b77e91,0 5px 12px -9px #74532f66' : 'inset 0 1px 1px #fff4d732,0 5px 12px -8px #162e47a1';
  return { gradient, title, subtitle, icon, circle, border, shadow };
}

function Shortcut117({ kind, look, onOpen, stacked, big, phone }: { kind: ShortcutKind117; look: HomeLook117; onOpen: HomeOpen117; stacked: boolean; big: boolean; phone: boolean }) {
  const [focused, setFocused] = React.useState(false);
  const alt = kind === 'budget';
  const title = alt ? 'Por presupuesto' : 'Desde cero';
  const subtitle = alt ? 'Según el monto disponible' : 'Ramo a medida';
  const pal = palette117(look.night, alt);
  const titleBase = phone ? 16 : look.width <= 1200 ? 17.28 : 19.2;
  const circle = phone ? 37 : 42;
  const column = phone && !stacked;
  const inner: ViewStyle = column ? { flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'space-between' } : { flexDirection: 'row', alignItems: 'center', justifyContent: phone ? 'space-between' : 'flex-start' };
  const borderWidth = look.night ? 1 : !isWeb117 && alt ? 1 : 0;
  const gradientCss = `linear-gradient(120deg,${pal.gradient.from},${pal.gradient.to})`;
  const webStyle: WebStyle117 = isWeb117 ? (look.night ? { backgroundImage: gradientCss } : { backgroundImage: gradientCss, boxShadow: pal.shadow }) : {};
  const showArt = !big && !(look.width >= 671 && look.width <= 850 && look.scale > 1);
  const artWidth = phone ? 96 : look.width <= 1200 ? 96 : 125;
  const artHeight = phone ? 95 : 135;
  const artPos: ViewStyle = phone ? { top: -15, right: -17 } : { bottom: -22, right: look.width <= 1200 ? -23 : -19 };
  const focusColor = !look.night && !alt ? '#fffdf8' : look.night ? '#efc17b' : '#895d22';
  const serif = look.fonts ? { fontFamily: 'Caslon400' } : undefined;
  const sans = look.fonts ? { fontFamily: 'Jakarta400' } : undefined;
  const titleStyle = [styles.title, serif, { fontSize: webPx117(titleBase, look.scale), lineHeight: webPx117(titleBase * 1.32, look.scale), color: pal.title }, phone ? { letterSpacing: -0.32 } : undefined];
  const subtitleStyle = [styles.subtitle, sans, { fontSize: webPx117(14.24, look.scale), lineHeight: webPx117(14.24 * 1.3, look.scale), color: pal.subtitle }];
  return (
    <Pressable testID={kind === 'start' ? 'home-start' : 'home-budget'} accessibilityRole="button" accessibilityLabel={title}
      onPress={() => onOpen(kind === 'start' ? { kind: 'start' } : { kind: 'budget' })} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={({ pressed }) => [styles.button, stacked ? styles.buttonStacked : styles.buttonRow, inner,
        { minHeight: big ? 76 : phone ? 98 : 106, paddingVertical: phone ? 12 : 16, paddingHorizontal: phone ? 10 : 16, gap: phone ? 9 : 12, borderWidth, borderColor: pal.border, backgroundColor: pal.gradient.from },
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
          <View style={[styles.art, styles.noPointer, artPos, { width: artWidth, height: artHeight, opacity: alt ? 0.76 : 0.65 }]}>
            <QuoteHomeArt117 second={alt} color={alt ? (look.night ? '#f7dbac' : '#a6782e') : '#e3f1ff'} width={artWidth} height={artHeight} fade={phone} />
          </View>
        </View>
      ) : null}
      {!big ? (
        <View style={[styles.circle, { width: circle, height: circle, borderRadius: circle / 2, borderColor: pal.circle }]}>
          <HomeGlyph117 icon={alt ? 'wallet' : 'plus'} color={pal.icon} size={22} />
        </View>
      ) : null}
      <View style={[styles.textWrap, column ? styles.textColumn : phone && stacked && !big ? { flexGrow: 0, flexShrink: 1 } : styles.textRow]}>
        <Text allowFontScaling={!isWeb117} maxFontSizeMultiplier={2} style={titleStyle}>{title}</Text>
        {!phone ? <Text allowFontScaling={!isWeb117} maxFontSizeMultiplier={2} style={subtitleStyle}>{subtitle}</Text> : null}
      </View>
      {focused ? <View style={[StyleSheet.absoluteFill, styles.noPointer, styles.focus, { borderColor: focusColor }]} /> : null}
    </Pressable>
  );
}

export function HomeShortcuts117({ look, onOpen }: { look: HomeLook117; onOpen: HomeOpen117 }) {
  const layout = homeLayout117(look.width, look.scale);
  const big = look.width / look.scale < 297.6;
  const phone = look.width <= 670;
  return (
    <View testID="home-shortcuts" style={[styles.parent, { flexDirection: layout.stacked ? 'column' : 'row', gap: phone || big ? 12 : 18 }]}>
      <Shortcut117 kind="start" look={look} onOpen={onOpen} stacked={layout.stacked} big={big} phone={phone} />
      <Shortcut117 kind="budget" look={look} onOpen={onOpen} stacked={layout.stacked} big={big} phone={phone} />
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
  textColumn: { alignSelf: 'stretch' },
  title: { flexShrink: 1, minWidth: 0 },
  subtitle: { marginTop: 5, flexShrink: 1, minWidth: 0 },
  focus: { borderRadius: 15, borderWidth: 2, zIndex: 3 },
});
