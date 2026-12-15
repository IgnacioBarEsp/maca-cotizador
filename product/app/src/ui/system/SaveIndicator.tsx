// Indicador de guardado (E3; veredicto §3, regla 3). Una sola lista cerrada de textos (Fable R2, ajuste 4; `SAVE_TEXTS`):
// «Guardado»; «Por guardar · N solo aquí», también al reintentar; «Sin conexión», sin nada pendiente; «Sin conexión · N solo
// aquí»; «N por resolver», con
// «Sin conexión ·» delante si no hay red; «Comprobando…»; y, sin cuenta, «Solo en este teléfono». «Guardado» es palomita
// salvia y texto meta, sin relleno, para no gritar en cada raíz; «Comprobando…» y «Solo en este teléfono» van igual de
// quietos, sin palomita. Solo ocre (registros solo en el teléfono) y terracota (por resolver) llevan relleno y color.
// Sin red y sin nada pendiente dice «Sin conexión» a secas, con la nube tachada y sin palomita (decisión de Fable, J): lo
// anterior está en la cuenta y lo nuevo se quedará aquí (`OFFLINE_EMPTY_DETAIL`). La píldora mide 32 y su zona táctil 48; al
// 200 % el texto parte en dos renglones en lugar de salirse de la pantalla.
// Nunca dice «Guardado» sin red, con registros solo en el teléfono o con rechazos: quien lo use le pasa el estado
// verdadero. Abre «Guardado y avisos». No reemplaza todavía a `saveStatus.ts`, que es del lote 1.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, CloudOff } from 'lucide-react-native';
import { SystemIcon } from './Icon';
import { useSystem } from './SystemProvider';
import { toneColors, type Tone } from './Pills';
import { heights, radii, spacing } from './tokens';
import { OFFLINE_EMPTY_DETAIL, saveStateText } from '../saveStatus';

export type SaveState =
  | { kind: 'guardado' }
  | { kind: 'sin-conexion'; local: number }
  /** Con red y registros sin enviar; `retrying` no cambia el texto. */
  | { kind: 'por-guardar'; local: number; retrying?: boolean }
  | { kind: 'por-resolver'; count: number; offline?: boolean }
  | { kind: 'comprobando' }
  | { kind: 'sin-cuenta' };

/** La lista cerrada: todo texto que el indicador puede decir cabe en uno de estos moldes, y ninguno más; nunca «0». */
export const SAVE_TEXTS = [
  /^Guardado$/,
  /^Por guardar · [1-9]\d* solo aquí$/,
  /^Sin conexión$/,
  /^Sin conexión · [1-9]\d* solo aquí$/,
  /^(Sin conexión · )?[1-9]\d* por resolver$/,
  /^Comprobando…$/,
  /^Solo en este teléfono$/,
] as const;

type Look = {
  text: string;
  tone: Tone;
  filled: boolean;
  /** Palomita solo para «Guardado»; nube tachada para «Sin conexión» sin nada pendiente. */
  icon: 'check' | 'sin-red' | null;
  /** La línea de «Guardado y avisos» que explica el estado, cuando hace falta. */
  detail?: string;
};

/** Fable (J): sin red y sin nada pendiente. Nunca «Guardado»: lo de antes está en la cuenta, lo nuevo se queda aquí. */
// One text for the app and the system (#402): the closed list and the offline detail are written in `saveStatus.ts`.
export { OFFLINE_EMPTY_DETAIL };

function look(state: SaveState): Look {
  switch (state.kind) {
    case 'guardado': return { text: saveStateText(state), tone: 'salvia', filled: false, icon: 'check' };
    case 'sin-conexion':
      return state.local > 0
        ? { text: saveStateText(state), tone: 'ocre', filled: true, icon: null }
        : { text: saveStateText(state), tone: 'neutro', filled: false, icon: 'sin-red', detail: OFFLINE_EMPTY_DETAIL };
    case 'por-guardar': return { text: saveStateText(state), tone: 'ocre', filled: true, icon: null };
    case 'por-resolver':
      return { text: saveStateText(state), tone: 'terracota', filled: true, icon: null };
    case 'comprobando': return { text: saveStateText(state), tone: 'neutro', filled: false, icon: null };
    case 'sin-cuenta': return { text: saveStateText(state), tone: 'neutro', filled: false, icon: null };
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
          {look.icon === 'check' ? <SystemIcon icon={Check} color={colors.text} size={18} /> : null}
          {look.icon === 'sin-red' ? <SystemIcon icon={CloudOff} color={c.meta} size={18} /> : null}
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
