// Esqueleto del sistema base (E10): filas de pedido y tarjetas con foto. No aparece antes de 300 ms, para que una carga
// rápida no parpadee. Pulso de opacidad (Fable eligió la B): un solo valor compartido, sin degradado por bloque; con
// «Reducir movimiento», quieto. Las tarjetas tienen la geometría final del catálogo: dos columnas de 154 a 360 de ancho.
// Es decorativo: el contenedor dice «Cargando» y los bloques quedan fuera del árbol de accesibilidad.
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSystem } from './SystemProvider';
import { heights, motionTokens, radii, spacing } from './tokens';

/** Arranca el reloj de espera: llama a `show` cuando `active` lleva `delay` ms encendido. Devuelve con qué cancelarlo. */
export function startSkeletonGate(active: boolean, delay: number, show: () => void): () => void {
  if (!active) return () => undefined;
  const timer = setTimeout(show, delay);
  return () => clearTimeout(timer);
}

export function useSkeletonGate(active: boolean, delay: number = motionTokens.skeletonDelay): boolean {
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    setWaited(false);
    return startSkeletonGate(active, delay, () => setWaited(true));
  }, [active, delay]);
  return active && waited;
}

export type SkeletonMotion = 'pulso' | 'quieto';

export function skeletonMotion(reduced: boolean): SkeletonMotion {
  return reduced ? 'quieto' : 'pulso';
}

/** Un solo valor de pulso para todos los bloques: se anima una vez, no uno por bloque. */
function usePulse(mode: SkeletonMotion) {
  const progress = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(progress);
    progress.value = 0;
    if (mode === 'pulso') progress.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.ease) }), -1, true);
    return () => cancelAnimation(progress);
  }, [mode, progress]);
  return useAnimatedStyle(() => ({ opacity: 1 - progress.value * 0.45 }));
}

type Pulse = ReturnType<typeof usePulse>;

function Block({ style, pulse }: { style: object; pulse: Pulse }) {
  const { c } = useSystem();
  return <Animated.View style={[styles.block, { backgroundColor: c.skeleton }, style, pulse]} />;
}

export function SkeletonRows({ count, kind, active }: { count: number; kind: 'fila' | 'tarjeta'; active: boolean }) {
  const visible = useSkeletonGate(active);
  return visible ? <SkeletonBody count={count} kind={kind} /> : null;
}

/** Los bloques ya visibles, sin la espera; la vitrina y las pruebas lo dibujan directo. */
export function SkeletonBody({ count, kind }: { count: number; kind: 'fila' | 'tarjeta' }) {
  const { reduced } = useSystem();
  const pulse = usePulse(skeletonMotion(reduced));
  const cards = Array.from({ length: count }, (_, i) => (
    <View key={i} testID="esqueleto-tarjeta" style={styles.card}>
      <Block pulse={pulse} style={styles.photo} />
      <Block pulse={pulse} style={styles.line1} />
      <Block pulse={pulse} style={styles.line2} />
    </View>
  ));
  return (
    <View accessibilityRole="progressbar" accessibilityLabel="Cargando" style={styles.list}>
      <View aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={kind === 'fila' ? styles.list : styles.grid}>
        {kind === 'fila' ? Array.from({ length: count }, (_, i) => (
          <View key={i} testID="esqueleto-fila" style={styles.row}>
            <Block pulse={pulse} style={styles.hour} />
            <View style={styles.lines}>
              <Block pulse={pulse} style={styles.line1} />
              <Block pulse={pulse} style={styles.line2} />
            </View>
          </View>
        )) : cards}
      </View>
    </View>
  );
}

/** Ancho de la tarjeta del catálogo a 360: (360 − 2 × 20 − 12) / 2. */
export const CATALOG_CARD = (360 - 2 * spacing.page - spacing.s12) / 2;

const styles = StyleSheet.create({
  list: { alignSelf: 'stretch', gap: spacing.s8 },
  block: { borderRadius: 6, overflow: 'hidden' },
  row: { height: heights.orderRow, flexDirection: 'row', alignItems: 'center', gap: spacing.s12 },
  hour: { width: 52, height: 18 },
  lines: { flex: 1, gap: spacing.s8 },
  line1: { height: 16, width: '70%' },
  line2: { height: 14, width: '45%' },
  // Dos columnas con 12 entre ellas: a 360 de ancho y 20 de margen, cada tarjeta mide 154.
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.s12, rowGap: spacing.s16 },
  card: { width: CATALOG_CARD, gap: spacing.s8, paddingBottom: spacing.s8 },
  photo: { width: '100%', aspectRatio: 4 / 5, borderRadius: radii.thumb },
});
