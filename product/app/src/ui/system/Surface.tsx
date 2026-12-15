// Superficie (tokens.css, `.superficie`): agrupa filas sobre el fondo (la receta, un interruptor suelto). Lote 4 (P-50,
// revisión de QA del #404): las pantallas ya no pintan su propia superficie, así que un cambio aquí llega a todas.
// P-53, ronda 9 (4B «sin caja, entre filetes»): sin relleno ni radio; un filete de 1 px arriba y otro abajo, en `rule`
// (el gris de la línea del campo, 3:1), y el texto alineado con el resto de la página. El papel se ve detrás.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSystem } from './SystemProvider';
import { spacing } from './tokens';

export function Surface({ children, testID }: { children: ReactNode; testID?: string }) {
  const { c } = useSystem();
  return <View testID={testID} style={[styles.surface, { borderColor: c.rule }]}>{children}</View>;
}

const styles = StyleSheet.create({
  surface: { borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: spacing.s4, alignSelf: 'stretch' },
});
