// Vacío del sistema base (E10): un componente para primer uso, búsqueda sin resultados y día sin entregas, siempre con
// acción directa. Dibujo de línea de 96, título serif de 20, una frase de 15 y el botón.
import { StyleSheet, Text, View } from 'react-native';
import { CalendarX, Flower2, SearchX, type LucideIcon } from 'lucide-react-native';
import { SystemButton } from './Button';
import { SystemIcon } from './Icon';
import { useSystem } from './SystemProvider';
import { spacing } from './tokens';

export type EmptyKind = 'primer-uso' | 'sin-resultados' | 'sin-entregas';

export const EMPTY_ICONS: Record<EmptyKind, LucideIcon> = { 'primer-uso': Flower2, 'sin-resultados': SearchX, 'sin-entregas': CalendarX };

interface Action { label: string; onPress: () => void }

export function EmptyState({ kind, title, body, action, secondary }: { kind: EmptyKind; title: string; body: string; action: Action; secondary?: Action }) {
  const { c, t } = useSystem();
  return (
    <View style={styles.wrap}>
      <View style={[styles.art, { backgroundColor: c.pizarraSoft }]}>
        <SystemIcon icon={EMPTY_ICONS[kind]} color={c.pizarra} size={40} />
      </View>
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
  art: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.s4 },
  center: { textAlign: 'center' },
  actions: { alignSelf: 'stretch', gap: spacing.s8, marginTop: spacing.s8 },
});
