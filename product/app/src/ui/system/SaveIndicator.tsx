// Indicador de guardado (E3): tres estados y solo tres. Nunca dice «Guardado» sin red, con registros solo en el teléfono o
// con rechazos: quien lo use le pasa el estado verdadero. Vive en la cabecera de las raíces y abre «Guardado y avisos».
// No reemplaza todavía a `saveStatus.ts`, que es del lote 1.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CircleAlert, CircleCheck, CloudOff, type LucideIcon } from 'lucide-react-native';
import { SystemIcon } from './Icon';
import { useSystem } from './SystemProvider';
import { toneColors, type Tone } from './Pills';
import { heights, radii, spacing } from './tokens';

export type SaveState =
  | { kind: 'guardado' }
  | { kind: 'sin-conexion'; local: number }
  | { kind: 'por-resolver'; count: number };

export function saveIndicatorLook(state: SaveState): { text: string; tone: Tone; icon: LucideIcon; spoken: string } {
  if (state.kind === 'guardado') return { text: 'Guardado', tone: 'salvia', icon: CircleCheck, spoken: 'Guardado. Abrir Guardado y avisos' };
  if (state.kind === 'sin-conexion') {
    const text = state.local > 0 ? `Sin conexión · ${state.local} solo aquí` : 'Sin conexión';
    return { text, tone: 'ocre', icon: CloudOff, spoken: `${text}. Abrir Guardado y avisos` };
  }
  const text = `${state.count} por resolver`;
  return { text, tone: 'terracota', icon: CircleAlert, spoken: `${text}. Abrir Guardado y avisos` };
}

export function SaveIndicator({ state, onPress }: { state: SaveState; onPress: () => void }) {
  const { c, t, variants } = useSystem();
  const look = saveIndicatorLook(state);
  const colors = toneColors(c, look.tone);
  const pill = variants.saveIndicator === 'A';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={look.spoken} onPress={onPress} style={styles.target}>
      <View style={[styles.inner, pill && { backgroundColor: colors.back, paddingHorizontal: spacing.s12 }]}>
        {pill ? <View style={[styles.dot, { backgroundColor: colors.text }]} /> : <SystemIcon icon={look.icon} color={colors.text} size={18} />}
        <Text style={[t.metaStrong, { color: colors.text }]} numberOfLines={1}>{look.text}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: { minHeight: heights.touch, justifyContent: 'center', alignSelf: 'flex-start' },
  inner: { flexDirection: 'row', alignItems: 'center', gap: spacing.s8, minHeight: 32, borderRadius: radii.pill },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
