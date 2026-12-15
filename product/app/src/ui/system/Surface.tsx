// Superficie (tokens.css, `.superficie`): agrupa filas sobre el fondo (la receta, un interruptor suelto). Color de
// superficie, radio de tarjeta y 16 a los lados; sin borde ni sombra. Lote 4 (P-50, revisión de QA del #404): las
// pantallas ya no pintan su propia superficie, así que un cambio aquí llega a todas.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSystem } from './SystemProvider';
import { radii, spacing } from './tokens';

export function Surface({ children, testID }: { children: ReactNode; testID?: string }) {
  const { c } = useSystem();
  return <View testID={testID} style={[styles.surface, { backgroundColor: c.surface }]}>{children}</View>;
}

const styles = StyleSheet.create({
  surface: { borderRadius: radii.card, paddingVertical: spacing.s4, paddingHorizontal: spacing.s16, alignSelf: 'stretch' },
});
