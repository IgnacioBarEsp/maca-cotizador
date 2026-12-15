// Botón flotante extendido (tokens.css §20): solo en raíces, 56 de alto, lleno tinta con texto marfil. Desde P-53 tiene la
// forma del botón lleno (B3: radio 4 y etiqueta en Caslon) y su profundidad (5B): brillo interior y sombra baja teñida de
// tinta en Día, que al presionar se queda solo con el brillo; en Noche, sin sombra y con un filete claro de 1 px. `compact` deja solo el ícono, 56 × 56, con el mismo nombre
// hablado; por omisión se compacta al 200 % (texto ≥ 1.5×), para no tapar media lista. La pantalla decide dónde va
// (abajo a la derecha, sobre la barra) y deja `heights.listBottom` libre al final de la lista.
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { LARGE_TEXT, useTextScale } from '../textScale';
import { SystemIcon } from './Icon';
import { useSystem } from './SystemProvider';
import { floatShadow, heights, iconTokens, PRESSED_OVERLAY, radii, shadowTransition, spacing, type Scheme } from './tokens';

export interface FabProps {
  icon: LucideIcon;
  /** «Nuevo pedido». Se oye siempre, también compacto. */
  label: string;
  onPress: () => void;
  /**
   * Lote 5 (P-54): lo que se oye cuando el texto visible es corto («+ Ramo» se oye «Agregar un ramo»). Sin valor, se
   * oye `label`.
   */
  accessibilityLabel?: string;
  /** Solo ícono. Sin valor, se compacta solo con texto grande. */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Al 200 % el botón extendido se vuelve solo ícono. */
export function fabCompacts(textScale: number): boolean {
  return textScale >= LARGE_TEXT;
}

/** Profundidad del flotante (P-53, 5B): en Día, brillo y sombra baja (solo brillo al presionar); en Noche, filete claro. */
export function fabShadow(scheme: Scheme, pressed = false): object {
  return scheme === 'noche'
    ? { borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.14)' }
    : floatShadow(scheme, pressed ? 'boton-presionado' : 'boton');
}

export function Fab({ icon, label, onPress, accessibilityLabel, compact, style }: FabProps) {
  const { c, t, scheme, reduced } = useSystem();
  const small = compact ?? fabCompacts(useTextScale());
  const [pressed, setPressed] = useState(false);
  return (
    <View style={[styles.wrap, fabShadow(scheme, pressed), shadowTransition(reduced, Platform.OS === 'web'), style]}>
      <Pressable
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        onPress={onPress}
        style={[styles.base, small ? styles.compact : styles.extended, { backgroundColor: c.primary }]}
      >
        {({ pressed }) => (
          <>
            {pressed ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.overlay]} /> : null}
            <SystemIcon icon={icon} color={c.onPrimary} size={iconTokens.size} />
            {small ? null : <Text style={[t.button, styles.label, { color: c.onPrimary }]}>{label}</Text>}
          </>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'flex-end', borderRadius: radii.button },
  base: { minHeight: heights.fab, borderRadius: radii.button, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  extended: { paddingLeft: spacing.s16, paddingRight: spacing.page, gap: spacing.s8, maxWidth: 320 },
  compact: { width: heights.fab, height: heights.fab },
  overlay: { backgroundColor: PRESSED_OVERLAY },
  label: { flexShrink: 1 },
});
