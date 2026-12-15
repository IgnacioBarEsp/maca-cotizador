// Selector de cantidad: − y + de 48 × 48 en relleno tonal (sin contorno), cifra tabular al centro. En el mínimo el −
// queda al 38 % y no responde; en el máximo, el +. El lector oye «Quitar uno, Tallos» y «Agregar uno, Tallos», y la
// cifra se anuncia al cambiar. Cuenta piezas, no dinero.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Minus, Plus, type LucideIcon } from 'lucide-react-native';
import { SystemIcon } from './Icon';
import { useSystem } from './SystemProvider';
import { tonalOf } from './tonal';
import { DISABLED_OPACITY, heights, iconTokens, PRESSED_OVERLAY, radii, spacing } from './tokens';

export interface StepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** «Tallos», «Ramos». */
  label: string;
  /** «tallos», «pzas». */
  unit?: string;
}

/** El siguiente valor, siempre dentro de [min, max]. */
export function stepValue(value: number, delta: 1 | -1, min: number, max: number): number {
  return Math.min(max, Math.max(min, value + delta));
}

function StepButton({ icon, spoken, disabled, onPress }: { icon: LucideIcon; spoken: string; disabled: boolean; onPress: () => void }) {
  const { c } = useSystem();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={spoken} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={[styles.step, { backgroundColor: tonalOf(c), opacity: disabled ? DISABLED_OPACITY : 1 }]}>
      {({ pressed }) => (
        <>
          {pressed && !disabled ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.overlay]} /> : null}
          <SystemIcon icon={icon} color={c.ink} size={iconTokens.size} />
        </>
      )}
    </Pressable>
  );
}

export function Stepper({ value, onChange, min = 0, max = Number.POSITIVE_INFINITY, label, unit }: StepperProps) {
  const { c, t } = useSystem();
  const atMin = value <= min;
  const atMax = value >= max;
  const figure = unit ? `${value} ${unit}` : String(value);
  return (
    <View style={styles.wrap}>
      <Text style={[t.label, { color: c.meta }]}>{label}</Text>
      <View style={styles.row}>
        <StepButton icon={Minus} spoken={`Quitar uno, ${label}`} disabled={atMin} onPress={() => onChange(stepValue(value, -1, min, max))} />
        <Text accessibilityLabel={`${label}: ${figure}`} accessibilityLiveRegion="polite"
          style={[t.rowTitle, t.money, styles.figure, { color: c.ink }]}>{figure}</Text>
        <StepButton icon={Plus} spoken={`Agregar uno, ${label}`} disabled={atMax} onPress={() => onChange(stepValue(value, 1, min, max))} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.s4, alignSelf: 'flex-start', maxWidth: '100%' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.s8 },
  step: { width: heights.touch, height: heights.touch, borderRadius: radii.control, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  overlay: { backgroundColor: PRESSED_OVERLAY },
  figure: { minWidth: heights.touch, textAlign: 'center', flexShrink: 1 },
});
