// Indicador de guardado (E3; veredicto §3, regla 3). Una sola lista cerrada de textos (Fable R2, ajuste 4; `SAVE_TEXTS`):
// «Guardado»; «Por guardar · N solo aquí», también al reintentar; «Sin conexión · N solo aquí»; «N por resolver», con
// «Sin conexión ·» delante si no hay red; «Comprobando…»; y, sin cuenta, «Solo en este teléfono». «Guardado» es palomita
// salvia y texto meta, sin relleno, para no gritar en cada raíz; «Comprobando…» y «Solo en este teléfono» van igual de
// quietos, sin palomita. Solo ocre (registros solo en el teléfono) y terracota (por resolver) llevan relleno y color.
// Sin red y sin nada pendiente, todo está en la cuenta: dice «Guardado». La píldora mide 32 y su zona táctil 48; al
// 200 % el texto parte en dos renglones en lugar de salirse de la pantalla.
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
  /** Con red y registros sin enviar; `retrying` no cambia el texto. */
  | { kind: 'por-guardar'; local: number; retrying?: boolean }
  | { kind: 'por-resolver'; count: number; offline?: boolean }
  | { kind: 'comprobando' }
  | { kind: 'sin-cuenta' };

/** La lista cerrada: todo texto que el indicador puede decir cabe en uno de estos moldes, y ninguno más. */
export const SAVE_TEXTS = [
  /^Guardado$/,
  /^Por guardar · \d+ solo aquí$/,
  /^Sin conexión · \d+ solo aquí$/,
  /^(Sin conexión · )?\d+ por resolver$/,
  /^Comprobando…$/,
  /^Solo en este teléfono$/,
] as const;

type Look = { text: string; tone: Tone; filled: boolean; check: boolean };

function look(state: SaveState): Look {
  switch (state.kind) {
    case 'guardado': return { text: 'Guardado', tone: 'salvia', filled: false, check: true };
    case 'sin-conexion':
      return state.local > 0
        ? { text: `Sin conexión · ${state.local} solo aquí`, tone: 'ocre', filled: true, check: false }
        : { text: 'Guardado', tone: 'salvia', filled: false, check: true };
    case 'por-guardar': return { text: `Por guardar · ${state.local} solo aquí`, tone: 'ocre', filled: true, check: false };
    case 'por-resolver':
      return { text: `${state.offline ? 'Sin conexión · ' : ''}${state.count} por resolver`, tone: 'terracota', filled: true, check: false };
    case 'comprobando': return { text: 'Comprobando…', tone: 'neutro', filled: false, check: false };
    case 'sin-cuenta': return { text: 'Solo en este teléfono', tone: 'neutro', filled: false, check: false };
  }
}

export function saveIndicatorLook(state: SaveState): Look & { spoken: string } {
  const found = look(state);
  return { ...found, spoken: `${found.text}. Abrir Guardado y avisos` };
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
          {look.check ? <SystemIcon icon={Check} color={colors.text} size={18} /> : null}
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
