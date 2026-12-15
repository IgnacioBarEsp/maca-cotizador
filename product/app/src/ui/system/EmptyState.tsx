// Vacío del sistema base (E10): primer uso y día sin entregas, siempre con acción directa. La búsqueda sin resultados no
// es un vacío: es `SearchCreateRow`, pegada al buscador. El moño de la marca es el único dibujo y va solo en el primer
// uso (veredicto §3, regla 5; nada de íconos de stock ampliados);
// título serif de 20, una frase de 15, el botón a todo el ancho y, si aplica, una segunda salida («Cargar desde Excel»).
import { StyleSheet, Text, View } from 'react-native';
import { SystemButton } from './Button';
import { Bow } from './Bow';
import { useSystem } from './SystemProvider';
import { spacing } from './tokens';

export type EmptyKind = 'primer-uso' | 'sin-entregas';

interface Action { label: string; onPress: () => void }

export function EmptyState({ kind, title, body, action, secondary }: { kind: EmptyKind; title: string; body: string; action: Action; secondary?: Action }) {
  const { c, t } = useSystem();
  return (
    <View style={styles.wrap}>
      <View testID={`vacio-${kind}`} style={kind === 'primer-uso' ? styles.art : null}>{kind === 'primer-uso' ? <Bow size={48} /> : null}</View>
      <Text accessibilityRole="header" style={[t.sheetTitle, styles.center, { color: c.ink }]}>{title}</Text>
      <Text style={[t.body, styles.center, { color: c.meta }]}>{body}</Text>
      <View style={styles.actions}>
        <SystemButton label={action.label} onPress={action.onPress} />
        {secondary ? <SystemButton label={secondary.label} onPress={secondary.onPress} level="terciario" /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingHorizontal: spacing.page, paddingVertical: spacing.s32, gap: spacing.s12 },
  art: { alignItems: 'center', justifyContent: 'center', marginBottom: spacing.s4 },
  center: { textAlign: 'center' },
  actions: { alignSelf: 'stretch', gap: spacing.s8, marginTop: spacing.s8 },
});
