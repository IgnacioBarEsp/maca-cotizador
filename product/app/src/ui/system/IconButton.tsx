// Botón de ícono (tokens.css, `.btn-icono`): 48 × 48, sin borde ni relleno en reposo, ícono Lucide de 24. Al presionar
// aparece el relleno tonal en cápsula. El nombre hablado es obligatorio: un ícono solo no dice qué hace.
// Solo tonos neutros (tinta o meta): un ícono que borra no vive aquí, va en un menú con su confirmación o su deshacer.
import type { Ref } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { SystemIcon } from './Icon';
import { useSystem } from './SystemProvider';
import { tonalOf } from './tonal';
import { heights, iconTokens, radii, type Palette } from './tokens';

export type IconTone = 'tinta' | 'meta';

export interface IconButtonProps {
  icon: LucideIcon;
  /** Obligatorio: «Cerrar», «Buscar», «Más opciones». */
  label: string;
  onPress: () => void;
  tone?: IconTone;
  disabled?: boolean;
  /** Para devolverle el foco al cerrar la hoja que abrió (decisión 5 de P-51). */
  controlRef?: Ref<View>;
}

export function iconButtonColor(c: Palette, tone: IconTone): string {
  return tone === 'meta' ? c.meta : c.link;
}

export function IconButton({ icon, label, onPress, tone = 'tinta', disabled = false, controlRef }: IconButtonProps) {
  const { c } = useSystem();
  return (
    <Pressable
      ref={controlRef}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={0}
      // P-53: apagado sin opacidad; el ícono pasa a `offLabel` (4.5:1 o más sobre el fondo y la superficie).
      style={({ pressed }) => [styles.base, { backgroundColor: pressed && !disabled ? tonalOf(c) : 'transparent' }]}
    >
      <View pointerEvents="none">
        <SystemIcon icon={icon} color={disabled ? c.offLabel : iconButtonColor(c, tone)} size={iconTokens.size} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { width: heights.touch, height: heights.touch, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center' },
});
