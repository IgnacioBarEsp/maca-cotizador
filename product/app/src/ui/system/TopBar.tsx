// Barra superior del sistema (lote 4): «‹ Regreso» a la izquierda, el título si lo hay y una acción a la derecha.
// Una sola barra para el editor, la tarjeta y apartar: los tres centran sus piezas en la misma línea (Fable y QA, 9 px).
import type { ReactNode, Ref } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { LARGE_TEXT, useTextScale } from '../textScale';
import { SystemButton } from './Button';
import { useSystem } from './SystemProvider';
import { heights, spacing } from './tokens';

export interface TopBarProps {
  /** El nombre de la pantalla a la que regresa, sin «‹»; el lector oye «Regresar a …». */
  backLabel: string;
  onBack: () => void;
  backRef?: Ref<View>;
  title?: string;
  /** La acción de la derecha (⋮, «Mostrador»…). Sin ella queda un hueco del mismo ancho para que el título no se corra. */
  trailing?: ReactNode;
  testID?: string;
}

export function TopBar({ backLabel, onBack, backRef, title, trailing, testID }: TopBarProps) {
  const { c, t } = useSystem();
  // Al 200 % la barra puede bajar de renglón; a 100 % se queda en uno y el nombre de «‹» se encoge.
  const large = useTextScale() >= LARGE_TEXT;
  return (
    <View testID={testID} style={[styles.bar, large ? styles.wrap : styles.row]}>
      <SystemButton level="terciario" inline icon={ChevronLeft} label={backLabel} accessibilityLabel={`Regresar a ${backLabel}`}
        onPress={onBack} controlRef={backRef} style={styles.back} />
      {title ? <Text accessibilityRole="header" style={[t.rowTitle, styles.title, { color: c.ink }]}>{title}</Text> : <View style={styles.title} />}
      {trailing ? <View style={styles.side}>{trailing}</View> : <View style={styles.room} />}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { minHeight: heights.bar, alignItems: 'center', columnGap: spacing.s8, paddingHorizontal: spacing.s12 },
  row: { flexDirection: 'row', flexWrap: 'nowrap' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  // El botón en línea se pega arriba (`alignSelf: flex-start`); en la barra va al centro, como el título y la acción.
  back: { flexShrink: 1, minWidth: 0, alignSelf: 'center' },
  title: { flexGrow: 1, flexShrink: 1, minWidth: 0, textAlign: 'center' },
  // `marginLeft: auto`: al 200 % la acción que baja de renglón se queda a la derecha (QA R2 del #406, n5).
  side: { flexShrink: 0, alignSelf: 'center', marginLeft: 'auto' },
  room: { width: heights.touch },
});
