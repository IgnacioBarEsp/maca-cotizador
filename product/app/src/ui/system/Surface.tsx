// Superficie (tokens.css, `.superficie`): agrupa filas sobre el fondo (la receta, un interruptor suelto). Color de
// superficie, radio de tarjeta y 16 a los lados; sin borde ni sombra. Lote 4 (P-50, revisión de QA del #404): las
// pantallas ya no pintan su propia superficie, así que un cambio aquí llega a todas.
// Lote 5 (P-54): una lista larga (Insumos) dibuja cada fila por separado; `part` dice qué pedazo de la misma superficie es
// cada una, así la lista se ve como una sola tarjeta sin que la pantalla escriba radios.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSystem } from './SystemProvider';
import { radii, spacing } from './tokens';

export type SurfacePart = 'whole' | 'top' | 'middle' | 'bottom';

/** Los radios de cada pedazo: arriba los de arriba, abajo los de abajo, en medio ninguno. */
export function surfaceRadii(part: SurfacePart) {
  if (part === 'whole') return { borderRadius: radii.card };
  const top = part === 'top' ? radii.card : 0;
  const bottom = part === 'bottom' ? radii.card : 0;
  return { borderTopLeftRadius: top, borderTopRightRadius: top, borderBottomLeftRadius: bottom, borderBottomRightRadius: bottom };
}

export function Surface({ children, testID, part = 'whole' }: { children: ReactNode; testID?: string; part?: SurfacePart }) {
  const { c } = useSystem();
  const pad = part === 'whole' ? styles.whole : part === 'top' ? styles.top : part === 'bottom' ? styles.bottom : null;
  return <View testID={testID} style={[styles.surface, pad, surfaceRadii(part), { backgroundColor: c.surface }]}>{children}</View>;
}

const styles = StyleSheet.create({
  surface: { paddingHorizontal: spacing.s16, alignSelf: 'stretch' },
  whole: { paddingVertical: spacing.s4 },
  top: { paddingTop: spacing.s4 },
  bottom: { paddingBottom: spacing.s4 },
});
