// Pie de acción de las pantallas hijas (E5): franja fija de 72 más el área segura, superficie con línea superior.
// Izquierda, la etiqueta de 13 y la cifra serif de 22; derecha, el único botón lleno. Al 200 % (texto ≥ 1.5×) la cifra va
// arriba del botón y el botón ocupa todo el ancho, para que nada se corte (E13).
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LARGE_TEXT, useTextScale } from '../textScale';
import { SystemButton, type ButtonProps } from './Button';
import { useSystem } from './SystemProvider';
import { heights, spacing } from './tokens';

export interface ActionFooterProps {
  /** «Falta», «Pagado», «Total». */
  label?: string;
  /** La cifra ya formateada: «$480.00». */
  figure?: string;
  action: ButtonProps;
}

export function footerStacks(textScale: number): boolean {
  return textScale >= LARGE_TEXT;
}

export function ActionFooter({ label, figure, action }: ActionFooterProps) {
  const { c, t } = useSystem();
  const insets = useSafeAreaInsets();
  const stacked = footerStacks(useTextScale());
  const summary = label || figure ? (
    <View style={stacked ? styles.summaryStacked : styles.summary} accessible accessibilityLabel={[label, figure].filter(Boolean).join(' ')}>
      {label ? <Text style={[t.label, { color: c.meta }]}>{label}</Text> : null}
      {figure ? <Text style={[t.footerFigure, { color: c.ink }]} numberOfLines={1}>{figure}</Text> : null}
    </View>
  ) : null;
  return (
    <View
      testID="pie-de-accion"
      style={[styles.bar, { backgroundColor: c.surface, borderTopColor: c.line, paddingBottom: spacing.s12 + insets.bottom },
        stacked ? styles.barStacked : styles.barRow]}
    >
      {summary}
      <View style={stacked || !summary ? styles.actionWide : styles.action}>
        <SystemButton {...action} level="primario" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { minHeight: heights.footer, borderTopWidth: 1, paddingTop: spacing.s12, paddingHorizontal: spacing.page },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.s16 },
  barStacked: { flexDirection: 'column', alignItems: 'stretch', gap: spacing.s8 },
  summary: { flexShrink: 0 },
  summaryStacked: {},
  action: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 140 },
  actionWide: { alignSelf: 'stretch', flexGrow: 1 },
});
