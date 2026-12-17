import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
type Props = { label: string; onPress: () => void; primary?: boolean; night: boolean; scale: number; centered: boolean; fontsReady: boolean };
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
export function WelcomeAction117({ label, onPress, primary = false, night, scale, centered, fontsReady }: Props) {
  const [hovered, setHovered] = useState(false);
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
        role="button"
        accessibilityLabel={label}
        onPress={onPress}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        onFocus={(e) => setKeyboardFocus(keyboardFocusVisible(e))}
        onBlur={() => setKeyboardFocus(false)}
        style={[
          primary ? styles.primary : styles.secondary,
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
        <Text
          allowFontScaling={true}
          style={[
            primary ? styles.primaryText : styles.secondaryText,
            { color: textColor, fontFamily: textFont, fontSize, lineHeight, textDecorationLine: !primary && hovered ? 'underline' : 'none' },
          ]}
        >
          {label}
        </Text>
      </Pressable>
      {keyboardFocus ? <View style={[styles.ring, primary ? styles.ringPrimary : styles.ringSecondary, night ? styles.ringNight : null]} /> : null}
    </View>
  );
}
const styles = StyleSheet.create({
  wrap: { position: 'relative', maxWidth: '100%' },
  full: { width: '100%' },
  primary: { width: '100%', minHeight: 56, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 5, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative' },
  secondary: { minHeight: 48, minWidth: 48, paddingHorizontal: 0, paddingVertical: 0, maxWidth: '100%', borderRadius: 4, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  primaryText: { textAlign: 'center' },
  secondaryText: { textAlign: 'center' },
  ring: { position: 'absolute', top: -6, left: -6, right: -6, bottom: -6, borderWidth: 3, borderColor: '#b47713', pointerEvents: 'none' },
  ringPrimary: { borderRadius: 11 },
  ringSecondary: { borderRadius: 10 },
  ringNight: { top: -5, bottom: -5, left: -5, right: -5, borderColor: '#efc17b' },
});
