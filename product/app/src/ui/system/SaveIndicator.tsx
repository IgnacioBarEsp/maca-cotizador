// Indicador de guardado (E3; veredicto §3, regla 3). Una sola lista cerrada de textos (Fable R2, ajuste 4; `SAVE_TEXTS`):
// «Guardado»; «Por guardar · N solo aquí», también al reintentar; «Sin conexión», sin nada pendiente; «Sin conexión · N solo
// aquí»; «N por resolver», con «Sin conexión ·» delante si no hay red; «Comprobando…»; y, sin cuenta, «Solo en este
// teléfono». Sin red y sin nada pendiente dice «Sin conexión» a secas, con la nube tachada y sin palomita (decisión de
// Fable, J): lo anterior está en la cuenta y lo nuevo se quedará aquí (`OFFLINE_EMPTY_DETAIL`).
// Forma «sin slop» (P-53, D1, elegida por Ignacio el 15 dic): ningún texto lleva fondo, cápsula ni punto. Es glifo de trazo
// 1.75 más texto de 13, con 7 entre los dos, y zona táctil de 48; al 200 % el texto parte en renglones.
// - «Guardado»: palomita salvia y texto meta 400.
// - «Por guardar · N solo aquí» (flecha arriba) y «Sin conexión · N solo aquí» (nube tachada): glifo y texto ocre 500.
// - «Sin conexión» sin pendientes (nube tachada), «Comprobando…» y «Solo en este teléfono»: texto meta 400.
// - «N por resolver» (triángulo) y «Sin conexión · N por resolver» (nube tachada): glifo y texto terracota 600.
// Ningún glifo es un círculo: los círculos son del estado del pedido. Nunca dice «Guardado» sin red, con registros solo en
// el teléfono o con rechazos: quien lo use le pasa el estado verdadero. Abre «Guardado y avisos».
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowUp, Check, CloudOff, TriangleAlert, type LucideIcon } from 'lucide-react-native';
import { SystemIcon } from './Icon';
import { useSystem } from './SystemProvider';
import { toneColors, type Tone } from './Pills';
import { heights } from './tokens';
import { OFFLINE_EMPTY_DETAIL, saveStateText } from '../saveStatus';
import { useTextScale } from '../textScale';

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
  /** Color del glifo y, salvo en «Guardado» (texto meta), del texto. */
  tone: Tone;
  /** Peso del texto: 400 quieto, 500 si algo espera, 600 si pide resolver. */
  weight: 400 | 500 | 600;
  /** Palomita solo para «Guardado»; flecha arriba si algo espera con red; nube tachada sin red; triángulo por resolver. */
  icon: 'check' | 'subir' | 'sin-red' | 'resolver' | null;
  /** La línea de «Guardado y avisos» que explica el estado, cuando hace falta. */
  detail?: string;
};

/** Fable (J): sin red y sin nada pendiente. Nunca «Guardado»: lo de antes está en la cuenta, lo nuevo se queda aquí. */
// One text for the app and the system (#402): the closed list and the offline detail are written in `saveStatus.ts`.
export { OFFLINE_EMPTY_DETAIL };

function look(state: SaveState): Look {
  switch (state.kind) {
    case 'guardado': return { text: saveStateText(state), tone: 'salvia', weight: 400, icon: 'check' };
    case 'sin-conexion':
      return state.local > 0
        ? { text: saveStateText(state), tone: 'ocre', weight: 500, icon: 'sin-red' }
        : { text: saveStateText(state), tone: 'neutro', weight: 400, icon: 'sin-red', detail: OFFLINE_EMPTY_DETAIL };
    case 'por-guardar': return { text: saveStateText(state), tone: 'ocre', weight: 500, icon: 'subir' };
    case 'por-resolver':
      return { text: saveStateText(state), tone: 'terracota', weight: 600, icon: state.offline ? 'sin-red' : 'resolver' };
    case 'comprobando': return { text: saveStateText(state), tone: 'neutro', weight: 400, icon: null };
    case 'sin-cuenta': return { text: saveStateText(state), tone: 'neutro', weight: 400, icon: null };
  }
}

const GLYPHS: Record<NonNullable<Look['icon']>, LucideIcon> = { check: Check, subir: ArrowUp, 'sin-red': CloudOff, resolver: TriangleAlert };

export function saveIndicatorLook(state: SaveState): Look & { spoken: string } {
  const found = look(state);
  return { ...found, spoken: `${found.text}. Abrir Guardado y avisos` };
}

/**
 * El glifo crece con el texto: 16 al 100 % y 24 a × 2; desde 150 % se alinea arriba, con el primer renglón, como
 * `prototipos/sin-slop.css` (QA #411, m2). Nunca se encoge cuando el texto parte en dos renglones.
 */
export function saveGlyphSize(textScale: number): { size: number; top: boolean } {
  const scale = Math.max(1, Math.min(textScale, 2));
  return { size: Math.round(16 + 8 * (scale - 1)), top: scale >= 1.5 };
}

export function SaveIndicator({ state, onPress }: { state: SaveState; onPress: () => void }) {
  const { c, t } = useSystem();
  const look = saveIndicatorLook(state);
  const glyph = toneColors(c, look.tone).text;
  // «Guardado» lleva la palomita en salvia y el texto quieto en meta; los demás, glifo y texto del mismo color.
  const text = look.icon === 'check' ? c.meta : glyph;
  const font = look.weight === 600 ? t.metaStrong : look.weight === 500 ? t.label : t.meta;
  const Glyph = look.icon ? GLYPHS[look.icon] : null;
  const sized = saveGlyphSize(useTextScale());
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={look.spoken} onPress={onPress} style={styles.target}>
      <View style={[styles.quiet, sized.top && styles.quietTop]}>
        {Glyph ? <View style={[styles.glyph, sized.top && styles.glyphTop]}><SystemIcon icon={Glyph} color={glyph} size={sized.size} /></View> : null}
        <Text style={[font, styles.text, { color: text, lineHeight: t.meta.lineHeight }]}>{look.text}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: { minHeight: heights.touch, minWidth: heights.touch, justifyContent: 'center', alignSelf: 'flex-start', maxWidth: '100%' },
  quiet: { flexDirection: 'row', alignItems: 'center', gap: 7, flexShrink: 1 },
  quietTop: { alignItems: 'flex-start' },
  glyph: { flexShrink: 0 },
  glyphTop: { marginTop: 4 },
  text: { flexShrink: 1, minWidth: 0 },
});
