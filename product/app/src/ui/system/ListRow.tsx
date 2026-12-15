// Fila de lista (tokens.css §16, `.fila-lista`): 56 de alto, línea inferior y ninguna caja. Título rowTitle en tinta, meta
// de 13 debajo, valor a la derecha y chevrón si navega. Al presionar, relleno tonal. Al 200 % (texto ≥ 1.5×) el valor
// baja debajo del título para que nada se corte en 360 px.
//
// Lote 4 (P-50, revisión de QA del #404): una miniatura a la izquierda (`leading`), varias líneas de meta, y un control
// propio a la derecha (`trailing`, por ejemplo el selector de cantidad) que queda fuera de la parte que se toca: nunca un
// botón dentro de otro. Al 200 % el control baja debajo del texto.
import type { ReactNode, Ref } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { LARGE_TEXT, useTextScale } from '../textScale';
import { AmountText } from './AmountText';
import { SystemIcon } from './Icon';
import { useSystem } from './SystemProvider';
import { tonalOf } from './tonal';
import { floatShadow, heights, radii, spacing } from './tokens';

export interface ListRowProps {
  title: string;
  /** Una línea, o varias una debajo de otra. */
  meta?: string | readonly string[];
  value?: string;
  /** Lote 5 (P-54): una línea bajo el valor, a la derecha: «c/tallo» bajo el precio por pieza. */
  valueMeta?: string;
  /**
   * Lote 5 (P-54): una palabra de estado bajo el título, en tinta seminegrita y sin caja: «No disponible», «Nuevo»
   * (§2.9, fuera de la vitrina). Nunca una píldora ni opacidad.
   */
  status?: string;
  onPress?: () => void;
  /** Por omisión, sí cuando la fila navega. */
  chevron?: boolean;
  /** Una miniatura antes del texto. */
  leading?: ReactNode;
  /** Un control propio después del texto, fuera de la parte que se toca. */
  trailing?: ReactNode;
  disabled?: boolean;
  /** Lo que se oye en lugar de título, meta y valor juntos. */
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
  controlRef?: Ref<View>;
  /** Sin el divisor fino de abajo, cuando la fila va sola entre filetes (4B, la ficha del ramo). */
  divider?: boolean;
  /** La miniatura con la sombra baja en Día (5B: la foto del ramo; ESPECIFICACION §2.10). */
  liftLeading?: boolean;
}

/**
 * Las cifras tabulares solo para dinero: en Plus Jakarta Sans el «1» tabular lleva pie y en «+ 1» o «Elegida» se lee como
 * otra letra (Fable, lote 4).
 */
export function isMoney(value: string): boolean {
  return value.includes('$');
}

export function rowStacks(textScale: number): boolean {
  return textScale >= LARGE_TEXT;
}

export function ListRow({ title, meta, value, valueMeta, status, onPress, chevron, leading, trailing, disabled = false, accessibilityLabel, accessibilityHint, testID, controlRef, divider = true, liftLeading = false }: ListRowProps) {
  const { c, t, scheme } = useSystem();
  const stacked = rowStacks(useTextScale());
  const showChevron = chevron ?? Boolean(onPress);
  const metas = meta === undefined ? [] : typeof meta === 'string' ? [meta] : meta;
  const spoken = accessibilityLabel ?? [title, status, ...metas, value, valueMeta].filter(Boolean).join(', ');
  const body = (
    <>
      {leading ? <View testID={liftLeading ? 'fila-foto' : undefined} style={[styles.leading, liftLeading && [styles.lifted, floatShadow(scheme, 'baja')]]}>{leading}</View> : null}
      <View style={[styles.texts, stacked && styles.textsStacked]}>
        <View style={styles.main}>
          <Text style={[t.rowTitle, { color: c.ink }]}>{title}</Text>
          {status ? <Text style={[t.metaStrong, { color: c.ink }]}>{status}</Text> : null}
          {/* §2.10: el importe de un renglón («18 tallos · $162.02») en Caslon y `figure`; el resto, en meta. */}
          {metas.map((line, index) => <Text key={index} style={[t.meta, { color: c.meta }]}><AmountText text={line} /></Text>)}
        </View>
        {/* P-53 (§2.9 y §2.10, 1A): un importe va en Caslon tabular y en `figure`, también dentro de una fila (QA #410 R2, m1).
            P-54: «c/tallo» va debajo, en meta (QA R1 del #414, m2). */}
        {value && valueMeta ? (
          <View style={[styles.valueBox, stacked && styles.valueBoxStacked]}>
            <Text style={[t.value, isMoney(value) && t.money, styles.value, stacked && styles.valueStacked, { color: isMoney(value) ? c.figure : c.ink }]}>{value}</Text>
            <Text style={[t.meta, styles.value, stacked && styles.valueStacked, { color: c.meta }]}>{valueMeta}</Text>
          </View>
        ) : value ? <Text style={[t.value, isMoney(value) && t.money, styles.value, { color: isMoney(value) ? c.figure : c.ink }]}>{value}</Text> : null}
      </View>
      {showChevron ? <SystemIcon icon={ChevronRight} color={c.meta} size={20} /> : null}
    </>
  );
  const line = divider ? { borderBottomColor: c.line } : { borderBottomWidth: 0 };
  const press = (inner: object[]) => onPress ? (
    <Pressable ref={controlRef} testID={trailing ? undefined : testID} accessibilityRole="button" accessibilityLabel={spoken}
      accessibilityHint={accessibilityHint} accessibilityState={{ disabled }} aria-disabled={disabled || undefined} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [...inner, { backgroundColor: pressed && !disabled ? tonalOf(c) : 'transparent' }]}>
      {body}
    </Pressable>
  ) : <View ref={controlRef} testID={trailing ? undefined : testID} accessible accessibilityLabel={spoken} style={inner}>{body}</View>;
  if (!trailing) return press([styles.row, line]);
  return (
    <View testID={testID} style={[styles.row, styles.withTrailing, stacked && styles.withTrailingStacked, line]}>
      {press(stacked ? [styles.area, styles.areaStacked] : [styles.area])}
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: heights.row, flexDirection: 'row', alignItems: 'center', gap: spacing.s12, paddingVertical: spacing.s12, borderBottomWidth: 1, alignSelf: 'stretch' },
  withTrailing: { gap: spacing.s8 },
  withTrailingStacked: { flexDirection: 'column', alignItems: 'flex-start' },
  // La parte que se toca: 48 de alto como mínimo, al lado del control.
  area: { flex: 1, minWidth: 0, minHeight: heights.touch, flexDirection: 'row', alignItems: 'center', gap: spacing.s12 },
  // Sin `flex`: react-native-web traduce `flex: 0` a «0 1 0%» y en la columna el texto se quedaba en 48 (Edge al 200 %).
  areaStacked: { flex: undefined, alignSelf: 'stretch' },
  leading: { flexShrink: 0 },
  lifted: { borderRadius: radii.thumb },
  texts: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: spacing.s12 },
  textsStacked: { flexDirection: 'column', alignItems: 'flex-start', gap: spacing.s4 },
  main: { flexShrink: 1, flexGrow: 1, minWidth: 0 },
  value: { flexShrink: 1, textAlign: 'right' },
  valueBox: { flexShrink: 0, maxWidth: '45%', alignItems: 'flex-end' },
  valueBoxStacked: { maxWidth: '100%', alignItems: 'flex-start', flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.s8 },
  valueStacked: { textAlign: 'left' },
});
