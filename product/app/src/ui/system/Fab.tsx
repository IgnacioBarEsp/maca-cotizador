// Botón flotante extendido (tokens.css §20): solo en raíces, 56 de alto, lleno tinta con texto marfil, radio de cápsula y
// sombra (la única pieza con sombra además de hojas y avisos). `compact` deja solo el ícono, 56 × 56, con el mismo nombre
// hablado; por omisión se compacta al 200 % (texto ≥ 1.5×), para no tapar media lista. La pantalla decide dónde va
// (abajo a la derecha, sobre la barra) y deja `heights.listBottom` libre al final de la lista.
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { LARGE_TEXT, useTextScale } from '../textScale';
import { SystemIcon } from './Icon';
import { useSystem } from './SystemProvider';
import { heights, iconTokens, PRESSED_OVERLAY, radii, spacing, type Scheme } from './tokens';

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

/** Sombra de Fable: Día 0 4 14 tinta al 22 %; Noche 0 6 18 negro al 40 %. */
export function fabShadow(scheme: Scheme) {
  return scheme === 'noche'
    ? { shadowColor: '#000000', shadowOpacity: 0.4, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 8 }
    : { shadowColor: '#2E4A63', shadowOpacity: 0.22, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 6 };
}

export function Fab({ icon, label, onPress, accessibilityLabel, compact, style }: FabProps) {
  const { c, t, scheme } = useSystem();
  const small = compact ?? fabCompacts(useTextScale());
  return (
    <View style={[styles.wrap, fabShadow(scheme), style]}>
      <Pressable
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
  wrap: { alignSelf: 'flex-end', borderRadius: radii.pill },
  base: { minHeight: heights.fab, borderRadius: radii.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  extended: { paddingLeft: spacing.s16, paddingRight: spacing.page, gap: spacing.s8, maxWidth: 320 },
  compact: { width: heights.fab, height: heights.fab },
  overlay: { backgroundColor: PRESSED_OVERLAY },
  label: { flexShrink: 1 },
});
