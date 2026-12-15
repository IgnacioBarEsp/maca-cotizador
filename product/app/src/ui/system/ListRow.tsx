// Fila de lista (tokens.css §16, `.fila-lista`): 56 de alto, línea inferior y ninguna caja. Título rowTitle en tinta, meta
// de 13 debajo, valor a la derecha y chevrón si navega. Al presionar, relleno tonal. Al 200 % (texto ≥ 1.5×) el valor
// baja debajo del título para que nada se corte en 360 px.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { LARGE_TEXT, useTextScale } from '../textScale';
import { SystemIcon } from './Icon';
import { useSystem } from './SystemProvider';
import { tonalOf } from './tonal';
import { heights, spacing } from './tokens';

export interface ListRowProps {
  title: string;
  meta?: string;
  value?: string;
  onPress?: () => void;
  /** Por omisión, sí cuando la fila navega. */
  chevron?: boolean;
}

export function rowStacks(textScale: number): boolean {
  return textScale >= LARGE_TEXT;
}

export function ListRow({ title, meta, value, onPress, chevron }: ListRowProps) {
  const { c, t } = useSystem();
  const stacked = rowStacks(useTextScale());
  const showChevron = chevron ?? Boolean(onPress);
  const spoken = [title, meta, value].filter(Boolean).join(', ');
  const body = (
    <>
      <View style={[styles.texts, stacked && styles.textsStacked]}>
        <View style={styles.main}>
          <Text style={[t.rowTitle, { color: c.ink }]}>{title}</Text>
          {meta ? <Text style={[t.meta, { color: c.meta }]}>{meta}</Text> : null}
        </View>
        {value ? <Text style={[t.value, t.money, styles.value, { color: c.ink }]}>{value}</Text> : null}
      </View>
      {showChevron ? <SystemIcon icon={ChevronRight} color={c.meta} size={20} /> : null}
    </>
  );
  const base = [styles.row, { borderBottomColor: c.line }];
  if (!onPress) return <View accessible accessibilityLabel={spoken} style={base}>{body}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={spoken} onPress={onPress}
      style={({ pressed }) => [...base, { backgroundColor: pressed ? tonalOf(c) : 'transparent' }]}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: heights.row, flexDirection: 'row', alignItems: 'center', gap: spacing.s12, paddingVertical: spacing.s12, borderBottomWidth: 1, alignSelf: 'stretch' },
  texts: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: spacing.s12 },
  textsStacked: { flexDirection: 'column', alignItems: 'flex-start', gap: spacing.s4 },
  main: { flexShrink: 1, flexGrow: 1, minWidth: 0 },
  value: { flexShrink: 1, textAlign: 'right' },
});
