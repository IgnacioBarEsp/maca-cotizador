import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
type Props = { label: string; onPress: () => void; primary?: boolean; night: boolean; scale: number; centered: boolean; fontsReady: boolean; compact?: boolean; back?: boolean; busy?: boolean; focusOnMount?: boolean };
type WStyle = ViewStyle & { backgroundImage?: string; boxShadow?: string; filter?: string; outlineStyle?: 'solid'; outlineWidth?: number; outlineColor?: string };
const SYSTEM_FONT = Platform.OS === 'web' ? 'system-ui' : Platform.select({ ios: 'System', android: 'sans-serif', default: 'System' });
const webOutline: WStyle = Platform.OS === 'web' ? { outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent' } : {};
const primaryWeb = (night: boolean, hovered: boolean): WStyle => ({
  backgroundImage: night ? 'linear-gradient(150deg,#f3e6d2,#e6d3b3)' : 'linear-gradient(155deg,#2c5475,#173654 78%)',
  boxShadow: night ? 'none' : '0 2px 4px #17365529,0 7px 14px -9px #1736556b,inset 0 1px 1px #ffffff3b',
  ...(hovered ? { filter: 'brightness(0.94)' } : {}),
});
const keyboardFocusVisible = (e: unknown): boolean => {
  if (Platform.OS !== 'web') return true;
  const target = (e as { target?: { matches?: (selector: string) => boolean } }).target;
  return !!target?.matches?.(':focus-visible');
};
export function WelcomeAction117({ label, onPress, primary = false, night, scale, centered, fontsReady, compact = false, back = false, busy = false, focusOnMount = false }: Props) {
  const [hovered, setHovered] = useState(false);
  const pressableRef = useRef<View>(null);
  useEffect(() => {
    if (Platform.OS === 'web' && focusOnMount) {
      pressableRef.current?.focus();
    }
  }, [focusOnMount]);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const align: 'center' | 'flex-start' = centered ? 'center' : 'flex-start';
  const gradientId = night ? 'wa117Night' : 'wa117Day';
  const textFont = fontsReady ? (primary ? 'Caslon400' : 'Jakarta600') : SYSTEM_FONT;
  const fontSize = (primary ? 17.12 : 14.72) * scale;
  const lineHeight = (primary ? 23.112 : 19.136) * scale;
  const textColor = primary ? (night ? '#16232d' : '#fffef9') : night ? '#c9dfec' : hovered ? '#784912' : '#204766';
  return (
    <View style={[styles.wrap, primary ? styles.full : { alignSelf: align }]}>
      <Pressable
        ref={pressableRef}
        role="button"
        accessibilityLabel={label}
        accessibilityState={{ busy, disabled: busy }}
        accessible
        disabled={busy}
        onPress={busy ? undefined : onPress}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        onFocus={(e) => setKeyboardFocus(keyboardFocusVisible(e))}
        onBlur={() => setKeyboardFocus(false)}
        style={[
          primary ? styles.primary : styles.secondary,
          compact && primary ? styles.primaryCompact : null,
          !primary && { alignSelf: align, backgroundColor: night && hovered ? '#304452' : 'transparent' },
          webOutline,
          primary && Platform.OS === 'web' ? primaryWeb(night, hovered) : null,
          primary && hovered && Platform.OS !== 'web' ? { opacity: 0.94 } : null,
        ]}
      >
        {primary && Platform.OS !== 'web' ? (
          <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
            <Defs>
              <LinearGradient id={gradientId} x1={night ? 0.25 : 0.29} y1={night ? 0.07 : 0.05} x2={night ? 0.75 : 0.71} y2={night ? 0.93 : 0.95}>
                <Stop offset="0" stopColor={night ? '#f3e6d2' : '#2c5475'} />
                <Stop offset={night ? '1' : '0.78'} stopColor={night ? '#e6d3b3' : '#173654'} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradientId})`} />
          </Svg>
        ) : null}
        <View style={styles.contentRow}>
          {back ? (
            <Svg width={19} height={19} viewBox="0 0 24 24" fill="none" style={styles.arrow}>
              <Path d="M19 12H5m7 7-7-7 7-7" stroke={textColor} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </Svg>
          ) : null}
          <Text
            allowFontScaling={true}
            style={[
              primary ? styles.primaryText : styles.secondaryText,
              { color: textColor, fontFamily: textFont, fontSize, lineHeight, textDecorationLine: !primary && hovered ? 'underline' : 'none' },
            ]}
          >
            {label}
          </Text>
        </View>
      </Pressable>
      {keyboardFocus ? <View style={[styles.ring, primary ? styles.ringPrimary : styles.ringSecondary, night ? styles.ringNight : null]} /> : null}
    </View>
  );
}
const styles = StyleSheet.create({
  wrap: { position: 'relative', maxWidth: '100%' },
  full: { width: '100%' },
  primary: { width: '100%', minHeight: 56, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 14, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative' },
  primaryCompact: { minHeight: 48, paddingVertical: 12 },
  secondary: { minHeight: 48, minWidth: 48, paddingHorizontal: 0, paddingVertical: 0, maxWidth: '100%', borderRadius: 4, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  contentRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, maxWidth: '100%' },
  arrow: { flexShrink: 0 },
  primaryText: { textAlign: 'center', flexShrink: 1 },
  secondaryText: { textAlign: 'center', flexShrink: 1 },
  ring: { position: 'absolute', top: -6, left: -6, right: -6, bottom: -6, borderWidth: 3, borderColor: '#b47713', pointerEvents: 'none' },
  ringPrimary: { borderRadius: 11 },
  ringSecondary: { borderRadius: 10 },
  ringNight: { top: -5, bottom: -5, left: -5, right: -5, borderColor: '#efc17b' },
});
