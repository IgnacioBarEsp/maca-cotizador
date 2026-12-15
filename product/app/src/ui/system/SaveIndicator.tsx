// Indicador de guardado (E3; veredicto §3, regla 3): cuatro estados. «Guardado» es palomita salvia y texto meta,
// sin relleno, para no gritar en cada raíz; solo ocre (sin conexión, o con red y registros
// sin enviar: «Por guardar · N solo aquí») y terracota (por resolver) llevan relleno y color. La píldora mide 32 y su zona
// táctil 48; al 200 % el texto parte en dos renglones en lugar de salirse de la pantalla.
// Nunca dice «Guardado» sin red, con registros solo en el teléfono o con rechazos: quien lo use le pasa el estado
// verdadero. Abre «Guardado y avisos». No reemplaza todavía a `saveStatus.ts`, que es del lote 1.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { SystemIcon } from './Icon';
import { useSystem } from './SystemProvider';
import { toneColors, type Tone } from './Pills';
import { heights, radii, spacing } from './tokens';

export type SaveState =
  | { kind: 'guardado' }
  | { kind: 'sin-conexion'; local: number }
  | { kind: 'por-guardar'; local: number }
  | { kind: 'por-resolver'; count: number };

export function saveIndicatorLook(state: SaveState): { text: string; tone: Tone; filled: boolean; spoken: string } {
  if (state.kind === 'guardado') return { text: 'Guardado', tone: 'salvia', filled: false, spoken: 'Guardado. Abrir Guardado y avisos' };
  if (state.kind === 'sin-conexion') {
    const text = state.local > 0 ? `Sin conexión · ${state.local} solo aquí` : 'Sin conexión';
    return { text, tone: 'ocre', filled: true, spoken: `${text}. Abrir Guardado y avisos` };
  }
  if (state.kind === 'por-guardar') {
    const text = `Por guardar · ${state.local} solo aquí`;
    return { text, tone: 'ocre', filled: true, spoken: `${text}. Abrir Guardado y avisos` };
  }
  const text = `${state.count} por resolver`;
  return { text, tone: 'terracota', filled: true, spoken: `${text}. Abrir Guardado y avisos` };
}

export function SaveIndicator({ state, onPress }: { state: SaveState; onPress: () => void }) {
  const { c, t } = useSystem();
  const look = saveIndicatorLook(state);
  const colors = toneColors(c, look.tone);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={look.spoken} onPress={onPress} style={styles.target}>
      {look.filled ? (
        <View style={[styles.pill, { backgroundColor: colors.back }]}>
          <View style={[styles.dot, { backgroundColor: colors.text }]} />
          <Text style={[t.metaStrong, styles.text, { color: colors.text }]}>{look.text}</Text>
        </View>
      ) : (
        <View style={styles.quiet}>
          <SystemIcon icon={Check} color={colors.text} size={18} />
          <Text style={[t.meta, styles.text, { color: c.meta }]}>{look.text}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: { minHeight: heights.touch, minWidth: heights.touch, justifyContent: 'center', alignSelf: 'flex-start', maxWidth: '100%' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: spacing.s8, minHeight: 32, borderRadius: radii.pill, paddingHorizontal: spacing.s12, paddingVertical: spacing.s4, flexShrink: 1 },
  quiet: { flexDirection: 'row', alignItems: 'center', gap: spacing.s4, flexShrink: 1 },
  text: { flexShrink: 1, minWidth: 0 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
