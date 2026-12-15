// Selector de cantidad: − y + de 48 × 48 en relleno tonal (sin contorno), cifra tabular al centro. En el mínimo el −
// queda al 38 % y no responde; en el máximo, el +. El lector oye «Quitar uno, Tallos» y «Agregar uno, Tallos», y la
// cifra se anuncia al cambiar. Cuenta piezas, no dinero.
// Lote 4 (P-50, receta del editor de cotización): con `input` la cifra es un campo numérico que se escribe («½» de
// paquete, 7 decimales), con anillo de foco visible y borde terracota si lo escrito no se lee; `step` da pasos de medio
// paquete y `labelHidden` quita el nombre de arriba cuando ya lo dice la fila.
import { useState, type Ref } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Minus, Plus, type LucideIcon } from 'lucide-react-native';
import { SystemIcon } from './Icon';
import { useSystem } from './SystemProvider';
import { useTextScale } from '../textScale';
import { haloOf } from './TextField';
import { tonalOf } from './tonal';
import { heights, iconTokens, PRESSED_OVERLAY, radii, spacing } from './tokens';

export interface StepperInput {
  /** Lo escrito, tal cual: «4», «0.5». */
  text: string;
  onChangeText: (text: string) => void;
  /** Lo escrito no se lee como cantidad: se marca en terracota. */
  invalid?: boolean;
  inputRef?: Ref<TextInput>;
}

export interface StepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** De cuánto en cuánto: 1 pieza, 0.5 paquete. */
  step?: number;
  /** «Tallos», «Ramos», o el nombre de la flor en la receta. */
  label: string;
  /** «tallos», «pzas». */
  unit?: string;
  /** El nombre ya lo dice la fila: no se escribe arriba, solo se oye. */
  labelHidden?: boolean;
  input?: StepperInput;
  disabled?: boolean;
}

/** El siguiente valor, siempre dentro de [min, max]. */
export function stepValue(value: number, delta: 1 | -1, min: number, max: number, step = 1): number {
  // En décimos de paso para que 0.5 + 0.5 no arrastre decimales de coma flotante.
  const next = Math.round((value + delta * step) * 1e7) / 1e7;
  return Math.min(max, Math.max(min, next));
}

function StepButton({ icon, spoken, disabled, onPress }: { icon: LucideIcon; spoken: string; disabled: boolean; onPress: () => void }) {
  const { c } = useSystem();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={spoken} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      // P-53: apagado como el botón lleno: el relleno tonal se queda, sin opacidad, y el ícono pasa a `offLabel`.
      style={[styles.step, { backgroundColor: tonalOf(c) }]}>
      {({ pressed }) => (
        <>
          {pressed && !disabled ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.overlay]} /> : null}
          <SystemIcon icon={icon} color={disabled ? c.offLabel : c.link} size={iconTokens.size} />
        </>
      )}
    </Pressable>
  );
}

/**
 * Ancho del campo de la cantidad: 48 de mínimo (el prototipo) y lo que pida la cifra escrita con el tamaño de texto,
 * hasta 96. Así «18» deja a la fila el ancho del nombre y «0.1234567» al 200 % no se recorta.
 */
export function quantityFieldWidth(text: string, textScale: number): number {
  return Math.min(QUANTITY_MOST, Math.max(heights.touch, Math.ceil(spacing.s16 + text.length * DIGIT_WIDTH * textScale)));
}

/**
 * P-53 (Fable por delegación, §2.9 corregido): la cantidad va en Libre Franklin 600, centrada en un hueco de ancho fijo
 * para que los pasos no se muevan al escribir; el hueco cabe tres cifras y solo crece con una cantidad más larga.
 */
export function quantitySlotWidth(text: string, textScale: number): number {
  return quantityFieldWidth(text.length < QUANTITY_SLOT.length ? QUANTITY_SLOT : text, textScale);
}

const QUANTITY_SLOT = '000';
const DIGIT_WIDTH = 10;
const QUANTITY_MOST = 96;

function QuantityInput({ label, unit, input, disabled }: { label: string; unit?: string; input: StepperInput; disabled: boolean }) {
  const { c, t } = useSystem();
  const scale = useTextScale();
  const [focused, setFocused] = useState(false);
  const ring = input.invalid ? c.terracota : focused ? c.ink : 'transparent';
  const halo = focused && Platform.OS === 'web' ? { boxShadow: `0 0 0 3px ${haloOf(c.ink)}` } : null;
  return (
    <TextInput
      ref={input.inputRef}
      accessibilityLabel={unit ? `Cantidad de ${label}, en ${unit}` : `Cantidad de ${label}`}
      aria-invalid={input.invalid ? true : undefined}
      value={input.text}
      onChangeText={input.onChangeText}
      editable={!disabled}
      keyboardType="decimal-pad"
      inputMode="decimal"
      enterKeyHint="done"
      selectTextOnFocus
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[t.rowTitle, styles.input, { width: quantitySlotWidth(input.text, scale), color: c.ink, borderColor: ring }, halo]}
    />
  );
}

export function Stepper({ value, onChange, min = 0, max = Number.POSITIVE_INFINITY, step = 1, label, unit, labelHidden = false, input, disabled = false }: StepperProps) {
  const { c, t } = useSystem();
  const scale = useTextScale();
  const atMin = disabled || value <= min;
  const atMax = disabled || value >= max;
  const figure = unit ? `${value} ${unit}` : String(value);
  return (
    <View style={styles.wrap}>
      {labelHidden ? null : <Text style={[t.label, { color: c.meta }]}>{label}</Text>}
      <View style={[styles.row, input ? styles.rowCompact : null]}>
        <StepButton icon={Minus} spoken={`Quitar uno, ${label}`} disabled={atMin} onPress={() => onChange(stepValue(value, -1, min, max, step))} />
        {input ? <QuantityInput label={label} unit={unit} input={input} disabled={disabled} /> : (
          <Text accessibilityLabel={`${label}: ${figure}`} accessibilityLiveRegion="polite"
            style={[t.rowTitle, styles.figure, { minWidth: quantitySlotWidth('', scale), color: c.ink }]}>{figure}</Text>
        )}
        <StepButton icon={Plus} spoken={`Agregar uno, ${label}`} disabled={atMax} onPress={() => onChange(stepValue(value, 1, min, max, step))} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.s4, alignSelf: 'flex-start', maxWidth: '100%' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.s8 },
  // Con la cifra escrita, en una fila de receta: los pasos pegados al campo, como el prototipo (2 px, el token de 4).
  rowCompact: { gap: spacing.s4 },
  step: { width: heights.touch, height: heights.touch, borderRadius: radii.control, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  overlay: { backgroundColor: PRESSED_OVERLAY },
  figure: { minWidth: heights.touch, textAlign: 'center', flexShrink: 1 },
  // 48 de alto y de ancho mínimo; el borde de 2 es el anillo de foco (tinta) o el error (terracota), transparente en reposo.
  input: {
    minWidth: heights.touch, minHeight: heights.touch, maxWidth: QUANTITY_MOST, paddingHorizontal: spacing.s4, paddingVertical: 0, textAlign: 'center',
    borderWidth: 2, borderRadius: radii.control, outlineStyle: 'none',
  } as object,
});
