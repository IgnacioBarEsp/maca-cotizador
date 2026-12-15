// Aviso en banda de color, con su arreglo a la mano (lote 4, P-50): la barra de la vista de mostrador y los avisos del
// editor («El precio al 100 % cambió…» · «Usar $1,040.00»). El fondo y el texto salen de `toneColors`, el mismo par de las
// píldoras, y la acción es un terciario del sistema: el rediseño de los fondos de color llega aquí sin tocar pantallas.
import { StyleSheet, Text, View } from 'react-native';
import { LARGE_TEXT, useTextScale } from '../textScale';
import { SystemButton } from './Button';
import { toneColors, type Tone } from './Pills';
import { useSystem } from './SystemProvider';
import { radii, spacing } from './tokens';

export interface NoticeAction { label: string; onPress: () => void; disabled?: boolean; accessibilityLabel?: string; }

export interface NoticeProps {
  text: string;
  tone?: Exclude<Tone, 'neutro'>;
  action?: NoticeAction;
  /** Texto en seminegrita: un modo encendido («Vista de mostrador · …»), no un aviso pasajero. */
  strong?: boolean;
  testID?: string;
}

export function Notice({ text, tone = 'pizarra', action, strong = false, testID }: NoticeProps) {
  const { c, t } = useSystem();
  // A 100 % el texto parte en renglones y la acción se queda a la derecha; al 200 % la acción baja.
  const wrap = useTextScale() >= LARGE_TEXT;
  const look = toneColors(c, tone);
  return (
    <View testID={testID} accessibilityLiveRegion="polite" style={[styles.band, { backgroundColor: look.back, flexWrap: wrap ? 'wrap' : 'nowrap' }]}>
      <Text style={[strong ? t.metaStrong : t.meta, styles.text, { color: look.text }]}>{text}</Text>
      {action ? (
        <SystemButton level="terciario" inline label={action.label} accessibilityLabel={action.accessibilityLabel}
          onPress={action.onPress} disabled={action.disabled} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', columnGap: spacing.s8,
    paddingVertical: spacing.s4, paddingLeft: spacing.s16, paddingRight: spacing.s4, borderRadius: radii.field,
  },
  text: { flexShrink: 1, minWidth: 0, paddingVertical: spacing.s8 },
});
