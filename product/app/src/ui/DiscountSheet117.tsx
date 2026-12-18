import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View} from 'react-native';
import type {TextStyle, ViewStyle} from 'react-native';
import Svg, {Defs, LinearGradient, Path, Rect, Stop} from 'react-native-svg';
import {Modal, KeyboardRoom} from './sheet';
import {mxn117} from './budgetPanel117';

type Props = {locked: boolean; night: boolean; textScale: number; price: number | null; reason: string; onClose: () => void; onApply: (amount: string, reason: string) => boolean; missing?: number};
type Focusable = {focus?: () => void; isConnected?: boolean};
type KeyLike = {key?: string; preventDefault?: () => void};
type DocLike = {activeElement?: unknown; addEventListener?: (type: 'keydown', listener: (event: KeyLike) => void) => void; removeEventListener?: (type: 'keydown', listener: (event: KeyLike) => void) => void};

const SERIF = 'Caslon400';
const SANS = 'Jakarta400';
const ERR_DAY = '#932d29';
const ERR_NIGHT = '#ffb4a8';
const HEADER_DAY = ['#fff5df', '#fffdf8', '#fffefa', '#edf4f7'] as const;
const HEADER_NIGHT = ['#263946', '#202e39', '#302f31'] as const;
const BTN_DAY = ['#2c5475', '#294f70', '#244a6b', '#1e4262', '#173654'] as const;

const DialogView = View as unknown as React.ComponentType<Omit<React.ComponentProps<typeof View>, 'role' | 'aria-modal'> & {role?: 'dialog'; 'aria-modal'?: boolean}>;
const webFocusRing: TextStyle | null = Platform.OS === 'web' ? ({outlineWidth: 2, outlineStyle: 'solid', outlineColor: '#b7873f', outlineOffset: 2} as unknown as TextStyle) : null;
const webBlur: ViewStyle | null = Platform.OS === 'web' ? ({backdropFilter: 'blur(2px)', WebkitBackdropFilter: 'blur(2px)'} as unknown as ViewStyle) : null;

const sz = (n: number, scale: number) => (Platform.OS === 'web' ? n * scale : n);
const isFocusable = (value: unknown): value is Focusable => typeof value === 'object' && value !== null && typeof (value as Focusable).focus === 'function';
const getDoc = (): DocLike | undefined => (Platform.OS === 'web' ? (globalThis as unknown as {document?: DocLike}).document : undefined);

function Gradient({colors}: {colors: readonly string[]}) {
  if (Platform.OS === 'web') {
    return <View pointerEvents="none" style={[styles.grad, {backgroundImage: `linear-gradient(${colors === BTN_DAY ? 155 : 108}deg, ${colors.join(', ')})`} as ViewStyle]} />;
  }
  return (
    <View pointerEvents="none" style={styles.grad}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="grad" x1="0" y1="0" x2="1" y2="0">
            {colors.map((color, index) => (
              <Stop key={index} offset={colors.length > 1 ? index / (colors.length - 1) : 0} stopColor={color} />
            ))}
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#grad)" />
      </Svg>
    </View>
  );
}

const isFocusVisible = (event: unknown): boolean => {
  const target = (event as {target?: {matches?: (selector: string) => boolean}} | null)?.target;
  return target && typeof target.matches === 'function' ? target.matches(':focus-visible') : true;
};
const webPrimaryShadow: ViewStyle = {boxShadow: '0 2px 4px #17365529,0 7px 14px -9px #1736556b,inset 0 1px 1px #ffffff3b'};
const webInputShadow: ViewStyle = {boxShadow: 'inset 0 2px 4px #65482808'};
const NIGHT_BTN = ['#f3e6d2', '#e6d3b3'] as const;
function PrimaryButton({label, onPress, night, textScale, testID}: {label: string; onPress: () => void; night: boolean; textScale: number; testID: string}) {
  const [focused, setFocused] = useState(false);
  return (
    <Pressable testID={testID} onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessible focusable onFocus={(e) => setFocused(isFocusVisible(e))} onBlur={() => setFocused(false)}
      style={({pressed}) => [styles.primary, {backgroundColor: night ? '#f2e6d2' : '#173654'}, pressed && styles.pressed, focused && webFocusRing, Platform.OS === 'web' && webPrimaryShadow]}>
      {(!night || Platform.OS === 'web') && <Gradient colors={night ? NIGHT_BTN : BTN_DAY} />}
      <Text allowFontScaling={Platform.OS !== 'web'} style={[styles.primaryText, {fontSize: sz(17.12, textScale), lineHeight: sz(22.2, textScale), color: night ? '#173654' : '#ffffff'}]}>{label}</Text>
    </Pressable>
  );
}

export function DiscountSheet117({locked, night, textScale, price, reason, onClose, onApply, missing}: Props) {
  const {width} = useWindowDimensions();
  const centered = width > 670;
  const missingIndex = missing !== undefined && missing > 0 ? missing : null;
  const [amount, setAmount] = useState('');
  const [motive, setMotive] = useState(reason);
  const [error, setError] = useState(false);
  const [amountFocused, setAmountFocused] = useState(false);
  const [reasonFocused, setReasonFocused] = useState(false);
  const [closeFocused, setCloseFocused] = useState(false);
  const closeEl = useRef<Focusable | null>(null);
  const previousEl = useRef<Focusable | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const setCloseEl = useCallback((node: unknown) => { closeEl.current = isFocusable(node) ? node : null; }, []);

  useEffect(() => {
    if (locked) return;
    const doc = getDoc();
    const active = doc?.activeElement;
    if (isFocusable(active)) previousEl.current = active;
    const onKey = (event: KeyLike) => {
      if (event.key === 'Escape' || event.key === 'Esc') {
        event.preventDefault?.();
        onCloseRef.current();
      }
    };
    doc?.addEventListener?.('keydown', onKey);
    const frame = requestAnimationFrame(() => {
      closeEl.current?.focus?.();
    });
    return () => {
      cancelAnimationFrame(frame);
      doc?.removeEventListener?.('keydown', onKey);
      const previous = previousEl.current;
      if (previous && previous.isConnected !== false) previous.focus?.();
    };
  }, [locked]);

  const submit = () => { const ok = onApply(amount, motive); setError(!ok); };
  const ink = night ? '#f2e6d2' : '#183551';
  const muted = night ? '#c1cfce' : '#516173';
  const bodyBg = night ? '#1c2c38' : '#fffbf6';
  const inputBg = night ? '#1c2c38' : '#fffdf7';
  const inputBorder = night ? '#93a5ad' : '#778778';
  const headerBorder = night ? '#334955' : '#e6dac6';
  const errColor = night ? ERR_NIGHT : ERR_DAY;
  const title = missingIndex !== null ? 'Falta un detalle' : 'Descuento';
  const web = Platform.OS === 'web';

  const closeButton = (
    <Pressable testID="discount-close" ref={setCloseEl} onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar" accessible focusable hitSlop={8}
      onFocus={(e) => setCloseFocused(isFocusVisible(e))} onBlur={() => setCloseFocused(false)}
      style={({pressed}) => [styles.close, pressed && styles.pressed, closeFocused && webFocusRing]}>
      <Svg width={22} height={22} viewBox="0 0 22 22"><Path d="M4 4l14 14M18 4L4 18" stroke={ink} strokeWidth={1.8} strokeLinecap="round" fill="none" /></Svg>
    </Pressable>
  );

  const header = (
    <View style={[styles.header, {borderBottomColor: headerBorder}]}>
      <Gradient colors={night ? HEADER_NIGHT : HEADER_DAY} />
      <Text allowFontScaling={!web} style={[styles.title, {color: ink, fontSize: sz(22.72, textScale), lineHeight: sz(27.7, textScale)}]}>{title}</Text>
      {closeButton}
    </View>
  );

  if (locked) return null;
  return (
    <Modal visible transparent onRequestClose={onClose}>
      <KeyboardRoom style={styles.room}>
        <View style={[styles.overlay, centered ? styles.overlayCentered : styles.overlayBottom]}>
          <Pressable accessible={false} focusable={false} onPress={onClose} style={[styles.backdrop, webBlur]} />
          <DialogView testID="discount-sheet" accessibilityViewIsModal importantForAccessibility="yes" accessibilityLabel={title}
            role={web ? 'dialog' : undefined} aria-modal={web ? true : undefined}
            style={[styles.sheet, centered ? styles.sheetCentered : styles.sheetBottom, {backgroundColor: bodyBg}]}>
            {header}
            <ScrollView style={styles.scroll} contentContainerStyle={[styles.body, {paddingBottom: centered ? 32 : 24}]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              {missingIndex !== null ? (
                <>
                  <Text allowFontScaling={!web} style={[styles.copy, {color: ink, fontSize: sz(15.36, textScale), lineHeight: sz(23.04, textScale)}]}>Escribe el motivo del descuento.</Text>
                  <PrimaryButton testID="discount-return" label={`Volver a la opción ${missingIndex}`} onPress={onClose} night={night} textScale={textScale} />
                </>
              ) : (
                <>
                  <View style={styles.infoRow}>
                    <Text allowFontScaling={!web} style={[styles.infoLabel, {color: muted, fontSize: sz(15.36, textScale), lineHeight: sz(23.04, textScale)}]}>Precio actual</Text>
                    <Text allowFontScaling={!web} style={[styles.infoValue, {color: ink, fontSize: sz(15.36, textScale), lineHeight: sz(23.04, textScale)}]}>{mxn117(price ?? 0)}</Text>
                  </View>
                  <View style={styles.field}>
                    <Text allowFontScaling={!web} style={[styles.label, {color: ink, fontSize: sz(14.4, textScale), lineHeight: sz(21.6, textScale)}]}>Descuento en pesos</Text>
                    <TextInput testID="discount-amount" accessibilityLabel="Descuento en pesos" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" autoCapitalize="none" autoCorrect={false} allowFontScaling={!web} placeholderTextColor={muted}
                      onFocus={() => setAmountFocused(true)} onBlur={() => setAmountFocused(false)}
                      style={[styles.input, {backgroundColor: inputBg, borderColor: amountFocused ? '#b7873f' : inputBorder, color: ink, fontSize: sz(16, textScale), lineHeight: sz(22, textScale)}, amountFocused && webFocusRing]} />
                  </View>
                  <View style={styles.field}>
                    <Text allowFontScaling={!web} style={[styles.label, {color: ink, fontSize: sz(14.4, textScale), lineHeight: sz(21.6, textScale)}]}>Motivo</Text>
                    <TextInput testID="discount-reason" maxLength={500} accessibilityLabel="Motivo" value={motive} onChangeText={setMotive} autoCapitalize="sentences" autoCorrect={false} allowFontScaling={!web} placeholderTextColor={muted}
                      onFocus={() => setReasonFocused(true)} onBlur={() => setReasonFocused(false)}
                      style={[styles.input, {backgroundColor: inputBg, borderColor: reasonFocused ? '#b7873f' : inputBorder, color: ink, fontSize: sz(16, textScale), lineHeight: sz(22, textScale)}, reasonFocused && webFocusRing]} />
                  </View>
                  <View testID="discount-error" accessible={error} accessibilityRole={error ? 'alert' : undefined} accessibilityLiveRegion={error ? 'assertive' : undefined} style={error ? styles.errorOn : styles.errorOff}>
                    {error && (
                      <>
                        <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.warn}>
                          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                            <Path d="M12 3.5 2.5 20h19L12 3.5Z" stroke={errColor} strokeWidth={1.8} strokeLinejoin="round" />
                            <Path d="M12 9v5.5" stroke={errColor} strokeWidth={1.8} strokeLinecap="round" />
                            <Path d="M12 17.2h.01" stroke={errColor} strokeWidth={1.8} strokeLinecap="round" />
                          </Svg>
                        </View>
                        <Text allowFontScaling={!web} style={[styles.errorText, {color: errColor, fontSize: sz(15.68, textScale), lineHeight: sz(23.84, textScale)}]}>Indica un descuento menor al precio y escribe el motivo.</Text>
                      </>
                    )}
                  </View>
                  <PrimaryButton testID="discount-apply" label="Aplicar descuento" onPress={submit} night={night} textScale={textScale} />
                </>
              )}
            </ScrollView>
          </DialogView>
        </View>
      </KeyboardRoom>
    </Modal>
  );
}

const styles = StyleSheet.create({
  room: {flex: 1, width: '100%'},
  overlay: {flex: 1, width: '100%', alignItems: 'center'},
  overlayBottom: {justifyContent: 'flex-end'},
  overlayCentered: {justifyContent: 'center'},
  backdrop: {position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#0e233e75'},
  sheet: {width: '100%', maxHeight: '90%', overflow: 'hidden', elevation: 12},
  sheetBottom: {width: '100%', borderTopLeftRadius: 24, borderTopRightRadius: 24},
  sheetCentered: {width: 530, maxWidth: '100%', borderRadius: 24},
  header: {minHeight: 73, paddingHorizontal: 20, paddingVertical: 10, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center'},
  grad: {position: 'absolute', top: 0, right: 0, bottom: 0, left: 0},
  title: {fontFamily: SERIF, fontWeight: '400', flex: 1, flexShrink: 1, textAlign: 'left', marginRight: 12},
  close: {width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', flexShrink: 0},
  pressed: {opacity: 0.86},
  scroll: {flexShrink: 1},
  body: {paddingHorizontal: 20, paddingTop: 20, gap: 16},
  copy: {fontFamily: SANS, fontWeight: '400'},
  infoRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap'},
  infoLabel: {fontFamily: SANS, fontWeight: '400', flexShrink: 1},
  infoValue: {fontFamily: 'Jakarta600', textAlign: 'right', flexShrink: 1},
  field: {gap: 6},
  label: {fontFamily: 'Jakarta600'},
  input: {minHeight: 48, borderWidth: 1, borderRadius: 6, paddingVertical: 11, paddingHorizontal: 12, width: '100%', fontFamily: SANS, ...(Platform.OS === 'web' ? webInputShadow : {})},
  errorOff: {height: 0},
  errorOn: {minHeight: 24, flexDirection: 'row', alignItems: 'flex-start', gap: 11, paddingVertical: 9},
  warn: {width: 18, height: 16, alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 3},
  errorText: {fontFamily: 'Jakarta600', flexShrink: 1},
  primary: {width: '100%', minHeight: 56, borderRadius: 5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, overflow: 'hidden'},
  primaryText: {fontFamily: SERIF, fontWeight: '400', textAlign: 'center', zIndex: 1},
});
