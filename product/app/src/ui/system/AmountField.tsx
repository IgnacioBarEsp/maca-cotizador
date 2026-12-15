// Campo de importe héroe (tokens.css, `.campo-importe`): la cifra en serif de 34 como el importe héroe de la vitrina,
// que crece hasta 1.3× (`cappedSize` y TITLE_MAX_SCALE) para que «$10,040.00» quepa al 200 % en 360 px. «$» fijo a la
// izquierda en meta, sin «MXN» (veredicto §2.6), teclado decimal. Caja de superficie con el borde de campo de 1 px; foco
// de 2 px en tinta con halo y error en terracota, igual que el campo único (reutiliza `fieldLook` y su halo).
import { useState, type Ref } from 'react';
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { cappedSize, TITLE_MAX_SCALE } from '../textScale';
import { AmountText } from './AmountText';
import { useSystem } from './SystemProvider';
import { fieldLook } from './TextField';
import { radii, spacing } from './tokens';

export interface AmountFieldProps {
  label: string;
  /** El texto tal como se escribe: «480» o «1,040.00», sin el signo. */
  value: string;
  onChangeText: (text: string) => void;
  hint?: string;
  error?: string | null;
  /** Al salir del campo (lote 4, P-50): el editor reescribe la cifra con su formato, «1,040.00» (E2). */
  onBlur?: () => void;
  /** Para llevar el foco al precio cuando falta antes de seguir. */
  inputRef?: Ref<TextInput>;
  /** Dibuja el foco sin foco real, para la vitrina. */
  showFocus?: boolean;
}

/** Alto mínimo de la caja: 64, más que un campo normal (52) porque la cifra mide 34. */
export const AMOUNT_FIELD_HEIGHT = 64;

export function AmountField({ label, value, onChangeText, hint, error, onBlur, inputRef, showFocus = false }: AmountFieldProps) {
  const { c, t } = useSystem();
  const [focused, setFocused] = useState(false);
  const look = fieldLook(c, { focused: focused || showFocus, error: Boolean(error), disabled: false });
  const haloStyle = look.halo
    ? Platform.OS === 'web' ? { boxShadow: `0 0 0 3px ${look.halo}` } : { borderColor: look.halo }
    : { borderColor: 'transparent' };
  const hero = { fontSize: cappedSize(34, TITLE_MAX_SCALE), lineHeight: undefined };
  return (
    <View style={styles.wrap}>
      <Text style={[t.label, { color: c.meta }]}>{label}</Text>
      <View style={[styles.halo, Platform.OS === 'web' ? null : styles.haloNative, haloStyle]}>
        <View style={[styles.box, { backgroundColor: look.background, borderColor: look.border, borderWidth: look.borderWidth }]}>
          <Text aria-hidden accessibilityElementsHidden importantForAccessibility="no" maxFontSizeMultiplier={TITLE_MAX_SCALE}
            style={[t.hero, hero, { color: c.meta }]}>$</Text>
          <TextInput
            ref={inputRef}
            accessibilityLabel={error ? `${label}, en pesos. ${error}` : `${label}, en pesos`}
            aria-invalid={error ? true : undefined}
            value={value}
            onChangeText={onChangeText}
            placeholder="0.00"
            placeholderTextColor={c.meta}
            keyboardType="decimal-pad"
            inputMode="decimal"
            maxFontSizeMultiplier={TITLE_MAX_SCALE}
            onFocus={() => setFocused(true)}
            onBlur={() => { setFocused(false); onBlur?.(); }}
            style={[t.hero, hero, styles.input, { color: c.ink }]}
          />
        </View>
      </View>
      {error ? <Text accessibilityLiveRegion="polite" style={[t.meta, { color: c.terracota }]}>{error}</Text>
        : hint ? <Text style={[t.meta, { color: c.meta }]}><AmountText text={hint} /></Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'stretch', gap: spacing.s4 },
  halo: { borderRadius: radii.field + 3 },
  haloNative: { borderWidth: 3, margin: -3 },
  box: { minHeight: AMOUNT_FIELD_HEIGHT, borderRadius: radii.field, flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.s16, paddingVertical: 6, gap: spacing.s8 },
  input: { flex: 1, flexBasis: 0, minWidth: 0, minHeight: 48, paddingVertical: 0, outlineStyle: 'none' } as object,
});
