// Esqueleto del sistema base (E10): filas de pedido y tarjetas con foto. No aparece antes de 300 ms, para que una carga
// rápida no parpadee. Variante A: brillo que recorre; B: pulso de opacidad; con «Reducir movimiento», quieto.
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

export type SkeletonMotion = 'brillo' | 'pulso' | 'quieto';

export function skeletonMotion(variant: 'A' | 'B', reduced: boolean): SkeletonMotion {
  if (reduced) return 'quieto';
  return variant === 'A' ? 'brillo' : 'pulso';
}

function Block({ style, mode }: { style: object; mode: SkeletonMotion }) {
  const { c, scheme } = useSystem();
  const progress = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(progress);
    progress.value = 0;
    if (mode !== 'quieto') progress.value = withRepeat(withTiming(1, { duration: mode === 'brillo' ? 1200 : 900, easing: Easing.inOut(Easing.ease) }), -1, mode === 'pulso');
    return () => cancelAnimation(progress);
  }, [mode, progress]);
  const pulse = useAnimatedStyle(() => ({ opacity: mode === 'pulso' ? 1 - progress.value * 0.45 : 1 }));
  const shine = useAnimatedStyle(() => ({ transform: [{ translateX: -120 + progress.value * 480 }] }));
  const band = scheme === 'noche' ? 'rgba(255, 255, 255, 0.06)' : 'rgba(255, 253, 249, 0.55)';
  return (
    <Animated.View style={[styles.block, { backgroundColor: c.skeleton }, style, pulse]}>
      {mode === 'brillo' ? <Animated.View style={[styles.band, { backgroundColor: band }, shine]} /> : null}
    </Animated.View>
  );
}

export function SkeletonRows({ count, kind, active }: { count: number; kind: 'fila' | 'tarjeta'; active: boolean }) {
  const visible = useSkeletonGate(active);
  return visible ? <SkeletonBody count={count} kind={kind} /> : null;
}

/** Los bloques ya visibles, sin la espera; la vitrina y las pruebas lo dibujan directo. */
export function SkeletonBody({ count, kind }: { count: number; kind: 'fila' | 'tarjeta' }) {
  const { reduced, variants } = useSystem();
  const mode = skeletonMotion(variants.skeleton, reduced);
  return (
    <View accessibilityRole="progressbar" accessibilityLabel="Cargando" style={styles.list}>
      <View aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={styles.list}>
        {Array.from({ length: count }, (_, i) => kind === 'fila' ? (
          <View key={i} testID="esqueleto-fila" style={styles.row}>
            <Block mode={mode} style={styles.hour} />
            <View style={styles.lines}>
              <Block mode={mode} style={styles.line1} />
              <Block mode={mode} style={styles.line2} />
            </View>
          </View>
        ) : (
          <View key={i} testID="esqueleto-tarjeta" style={styles.card}>
            <Block mode={mode} style={styles.photo} />
            <Block mode={mode} style={styles.line1} />
            <Block mode={mode} style={styles.line2} />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { alignSelf: 'stretch', gap: spacing.s8 },
  block: { borderRadius: 6, overflow: 'hidden' },
  band: { position: 'absolute', top: 0, bottom: 0, width: 120 },
  row: { height: heights.orderRow, flexDirection: 'row', alignItems: 'center', gap: spacing.s12 },
  hour: { width: 52, height: 18 },
  lines: { flex: 1, gap: spacing.s8 },
  line1: { height: 16, width: '70%' },
  line2: { height: 14, width: '45%' },
  card: { gap: spacing.s8, paddingBottom: spacing.s8 },
  photo: { width: '100%', aspectRatio: 4 / 5, borderRadius: radii.thumb },
});
