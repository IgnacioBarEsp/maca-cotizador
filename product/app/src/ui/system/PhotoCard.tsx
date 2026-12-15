// Tarjeta con foto (lote 5, P-54; prototipo p6-catalogo): la rejilla de Ramos. Foto 4:5 arriba, en la superficie con
// radio de tarjeta; debajo el nombre (rowTitle) y la cifra en Caslon con cifras tabulares (§2.10). Sin foto, el sustituto
// «Sin foto» ocupa el mismo 4:5 sobre el tonal, sin dibujo (el moño es solo para vacíos y documentos, veredicto §6.7);
// mientras la foto se lee, el mismo hueco en color de esqueleto. Ningún texto se corta: el nombre parte en renglones.
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSystem } from './SystemProvider';
import { tonalOf } from './tonal';
import { AmountText } from './AmountText';
import { PRESSED_OVERLAY, radii, spacing } from './tokens';

export const PHOTO_ASPECT = 4 / 5;

export type PhotoView = 'foto' | 'esperando' | 'sin-foto';

/** Qué ocupa el hueco de la foto: la foto, su espera o el sustituto. */
export function photoView(uri: string | null | undefined, pending: boolean): PhotoView {
  if (uri) return 'foto';
  return pending ? 'esperando' : 'sin-foto';
}

export interface PhotoCardProps {
  title: string;
  /** «Desde $520.00» o «$910.00», en Caslon. */
  figure?: string | null;
  /** Lo que falta en lugar de la cifra («Revisa la receta»), en terracota. */
  warning?: string;
  uri?: string | null;
  pending?: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  testID?: string;
}

export function PhotoCard({ title, figure, warning, uri, pending = false, onPress, accessibilityLabel, testID }: PhotoCardProps) {
  const { c, t } = useSystem();
  const view = photoView(uri, pending);
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? [title, figure ?? warning].filter(Boolean).join(', ')}
      onPress={onPress} style={[styles.card, { backgroundColor: c.surface }]}>
      {({ pressed }) => (
        <>
          {view === 'foto' ? (
            <Image source={{ uri: uri ?? undefined }} resizeMode="cover" accessibilityIgnoresInvertColors style={styles.photo} />
          ) : (
            <View testID={view === 'esperando' ? 'foto-esperando' : 'sin-foto'} style={[styles.photo, styles.empty, { backgroundColor: view === 'esperando' ? c.skeleton : tonalOf(c) }]}>
              {view === 'sin-foto' ? <Text style={[t.meta, { color: c.meta }]}>Sin foto</Text> : null}
            </View>
          )}
          <View style={styles.texts}>
            <Text style={[t.rowTitle, { color: c.ink }]}>{title}</Text>
            {/* P-53 §2.10 (QA R1 del #414, m2): «Desde» en la letra del texto y el importe en Caslon tabular y `figure`. */}
            {figure ? <Text style={[t.value, { color: c.ink }]}><AmountText text={figure} /></Text> : null}
            {!figure && warning ? <Text style={[t.metaStrong, { color: c.terracota }]}>{warning}</Text> : null}
          </View>
          {pressed ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.overlay]} /> : null}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { alignSelf: 'stretch', borderRadius: radii.card, overflow: 'hidden' },
  photo: { width: '100%', aspectRatio: PHOTO_ASPECT },
  empty: { alignItems: 'center', justifyContent: 'center' },
  texts: { paddingHorizontal: spacing.s12, paddingTop: spacing.s8, paddingBottom: spacing.s12, gap: spacing.s4 },
  overlay: { backgroundColor: PRESSED_OVERLAY },
});
