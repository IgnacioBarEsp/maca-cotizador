// Campo del sistema base (E6, E9): uno solo para todo. Etiqueta arriba de 13 en meta, caja de superficie con borde de
// campo de 1 px, 52 de alto, valor de 16. Foco: borde 2 tinta y halo de 3 px al 15 %. Error: borde terracota y mensaje
// de 13 debajo. Importe: «$» fijo y formato al salir; sin «MXN» (veredicto §2.6). `suffix` es para unidades como «c/tallo». Sin subrayados ni lápices.
// Solo lectura (un folio) no es un campo apagado: es un dato, etiqueta en meta y valor en tinta, sin caja. El 38 % queda
// para lo que aún no se puede usar (`editable={false}`).
import { useState, type Ref } from 'react';
import { Platform, StyleSheet, Text, TextInput, View, type KeyboardTypeOptions, type TextInputProps } from 'react-native';
import { AmountText } from './AmountText';
import { useSystem } from './SystemProvider';
import type { Palette } from './tokens';
import { DISABLED_OPACITY, heights, radii, spacing } from './tokens';

export interface FieldLook { border: string; borderWidth: number; halo: string | null; background: string; opacity: number; }

/** La tinta al 15 %, para el halo de foco. */
export function haloOf(ink: string): string {
  const n = Number.parseInt(ink.replace('#', ''), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, 0.15)`;
}

/** Borde, grosor y halo según el estado; puro, para probarlo en Día y en Noche. El error manda sobre el foco. */
export function fieldLook(c: Palette, { focused, error, disabled }: { focused: boolean; error: boolean; disabled: boolean }): FieldLook {
  const border = error ? c.terracota : focused ? c.link : c.fieldBorder;
  return {
    border,
    borderWidth: focused || error ? 2 : 1,
    halo: focused && !disabled ? haloOf(error ? c.terracota : c.link) : null,
    background: c.surface,
    opacity: disabled ? DISABLED_OPACITY : 1,
  };
}

export interface SystemFieldProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string | null;
  hint?: string;
  placeholder?: string;
  prefix?: string;
  suffix?: string;
  keyboardType?: KeyboardTypeOptions;
  inputMode?: TextInputProps['inputMode'];
  editable?: boolean;
  /** Un dato que no se edita (folio): se lee en tinta, sin caja y sin el 38 %. */
  readOnly?: boolean;
  onBlur?: () => void;
  /** Al perder el foco, el texto se reescribe con este formato (p. ej. `$1,040.00` sin el signo). */
  format?: (value: string) => string;
  /** Dibuja el foco sin foco real, para la vitrina. */
  showFocus?: boolean;
  /** Varios renglones (lote 4, P-51: la lista de flores de la tarjeta). */
  multiline?: boolean;
  maxLength?: number;
  /** Enfoca al abrir la hoja que lo contiene. */
  autoFocus?: boolean;
  selectTextOnFocus?: boolean;
  /** Para devolverle el foco al campo, por ejemplo cuando una hoja anterior termina de irse en la web. */
  inputRef?: Ref<TextInput>;
}

export function SystemField({ label, value, onChangeText, error, hint, placeholder, prefix, suffix, keyboardType, inputMode, editable = true, readOnly = false, onBlur, format, showFocus = false, multiline = false, maxLength, autoFocus, selectTextOnFocus, inputRef }: SystemFieldProps) {
  const { c, t } = useSystem();
  const [focused, setFocused] = useState(false);
  if (readOnly) {
    return (
      <View accessible accessibilityLabel={`${label}: ${value}`} style={styles.wrap}>
        <Text style={[t.label, { color: c.meta }]}>{label}</Text>
        <Text selectable style={[t.value, styles.money, styles.readOnly, { color: c.ink }]}>{prefix ? `${prefix} ${value}` : value}</Text>
      </View>
    );
  }
  const look = fieldLook(c, { focused: focused || showFocus, error: Boolean(error), disabled: !editable });
  const haloStyle = look.halo
    ? Platform.OS === 'web' ? { boxShadow: `0 0 0 3px ${look.halo}` } : { borderColor: look.halo }
    : { borderColor: 'transparent' };
  const blur = () => {
    setFocused(false);
    if (format && value !== '') {
      const next = format(value);
      if (next !== value) onChangeText(next);
    }
    onBlur?.();
  };
  return (
    <View style={[styles.wrap, { opacity: look.opacity }]}>
      <Text style={[t.label, { color: c.meta }]}>{label}</Text>
      <View style={[styles.halo, Platform.OS === 'web' ? styles.haloWeb : styles.haloNative, haloStyle]}>
        <View style={[styles.box, multiline && styles.boxMultiline, { backgroundColor: look.background, borderColor: look.border, borderWidth: look.borderWidth }]}>
          {prefix ? <Text style={[t.value, styles.money, { color: c.ink }]}>{prefix}</Text> : null}
          <TextInput
            ref={inputRef}
            accessibilityLabel={error ? `${label}. ${error}` : label}
            aria-invalid={error ? true : undefined}
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={c.meta}
            keyboardType={keyboardType ?? (prefix === '$' ? 'decimal-pad' : undefined)}
            inputMode={inputMode ?? (prefix === '$' ? 'decimal' : undefined)}
            editable={editable}
            onFocus={() => setFocused(true)}
            onBlur={blur}
            multiline={multiline || undefined}
            maxLength={maxLength}
            autoFocus={autoFocus}
            selectTextOnFocus={selectTextOnFocus}
            style={[t.value, styles.input, multiline && styles.inputMultiline, prefix === '$' && styles.money, { color: c.ink }]}
          />
          {suffix ? <Text style={[t.meta, { color: c.meta }]}>{suffix}</Text> : null}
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
  haloWeb: { padding: 0 },
  haloNative: { borderWidth: 3, margin: -3 },
  box: { minHeight: heights.field, borderRadius: radii.field, flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.s16, gap: spacing.s8 },
  input: { flex: 1, flexBasis: 0, minWidth: 0, minHeight: heights.touch, paddingVertical: 0, outlineStyle: 'none' } as object,
  money: { fontVariant: ['tabular-nums'] },
  boxMultiline: { alignItems: 'flex-start', paddingVertical: spacing.s12 },
  inputMultiline: { minHeight: heights.touch * 2, textAlignVertical: 'top' },
  readOnly: { minHeight: heights.touch - spacing.s16, paddingTop: spacing.s4 },
});
