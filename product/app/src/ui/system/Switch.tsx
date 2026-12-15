// Interruptor del sistema base (lote 4, P-50; tokens.css `.switch-btn`): el nombre a la izquierda y, a la derecha, una
// pista de 52 × 32 con bola de 26 dentro de una zona de 48. Apagado, la pista va en el borde de campo y la bola clara;
// encendido, la pista en el primario y la bola en su texto, así se invierte sola en Noche. La bola corre 20 en 120 ms;
// con «Reducir movimiento», salta. Deshabilitado: el mismo control al 38 %.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useSystem } from './SystemProvider';
import { DISABLED_OPACITY, heights, luminance, motionTokens, PRESSED_OVERLAY, radii, spacing, type Palette } from './tokens';

export interface SwitchLook { track: string; knob: string; }

export function switchLook(c: Palette, on: boolean): SwitchLook {
  if (on) return { track: c.primary, knob: c.onPrimary };
  // La bola apagada va en el más claro de superficie y tinta: la superficie en Día, la tinta marfil en Noche.
  return { track: c.fieldBorder, knob: luminance(c.surface) >= luminance(c.ink) ? c.surface : c.ink };
}

const TRACK = { width: 52, height: 32 } as const;
const KNOB = 26;
const TRAVEL = TRACK.width - KNOB - 6;

export interface SwitchProps {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  /** Una línea bajo el nombre: «Hay insumos con precio en temporada». */
  hint?: string;
  disabled?: boolean;
  /** Divisor fino debajo, como ListRow, para ir entre filas sueltas (P-54). */
  divider?: boolean;
}

export function SystemSwitch({ label, value, onChange, hint, disabled = false, divider = false }: SwitchProps) {
  const { c, t, reduced } = useSystem();
  const look = switchLook(c, value);
  const target = value ? TRAVEL : 0;
  const duration = reduced ? 0 : motionTokens.state;
  const knobStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: withTiming(target, { duration, easing: Easing.out(Easing.ease), reduceMotion: ReduceMotion.Never }) }],
  }));
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityHint={hint}
      accessibilityState={{ checked: value, disabled }} aria-checked={value} disabled={disabled} onPress={() => onChange(!value)}
      style={[styles.row, divider && [styles.divided, { borderBottomColor: c.line }], { opacity: disabled ? DISABLED_OPACITY : 1 }]}>
      {({ pressed }) => (
        <>
          <View style={styles.text}>
            <Text style={[t.rowTitle, { color: c.ink }]}>{label}</Text>
            {hint ? <Text style={[t.meta, { color: c.meta }]}>{hint}</Text> : null}
          </View>
          <View style={[styles.track, { backgroundColor: look.track }]}>
            {pressed && !disabled ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.overlay]} /> : null}
            <Animated.View style={[styles.knob, { backgroundColor: look.knob }, knobStyle]} />
          </View>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: heights.touch, flexDirection: 'row', alignItems: 'center', gap: spacing.s12 },
  // Lote 5 (P-54, Fable): en una lista de filas sueltas, el interruptor lleva el mismo divisor fino que ListRow.
  divided: { minHeight: heights.row, paddingVertical: spacing.s12, borderBottomWidth: 1 },
  text: { flex: 1, minWidth: 0 },
  track: { ...TRACK, borderRadius: radii.pill, padding: 3, justifyContent: 'center', overflow: 'hidden', flexShrink: 0 },
  knob: { width: KNOB, height: KNOB, borderRadius: radii.pill },
  overlay: { backgroundColor: PRESSED_OVERLAY },
});
