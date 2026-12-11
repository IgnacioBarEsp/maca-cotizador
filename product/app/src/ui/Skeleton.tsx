// P-14 · bloque de esqueleto reutilizable. Es decorativo: queda fuera del árbol de accesibilidad, porque la tarjeta o
// la pantalla que lo contiene ya tiene su nombre; así el lector no repite «Cargando» por cada foto.
import { useEffect, useState } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { SKELETON_DELAY_MS, skeletonPulse } from './skeletonState';
import { color, radius } from './theme';

/** true solo cuando `active` lleva al menos `delay` ms encendido; vuelve a false en cuanto se apaga. */
export function useSkeletonDelay(active: boolean, delay: number = SKELETON_DELAY_MS): boolean {
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    if (!active) {
      setWaited(false);
      return undefined;
    }
    const timer = setTimeout(() => setWaited(true), delay);
    return () => clearTimeout(timer);
  }, [active, delay]);
  return active && waited;
}

/** Un bloque de esqueleto con pulso de opacidad; quieto cuando `reduced` es true. */
export function SkeletonBlock({ reduced, style }: { reduced: boolean; style?: StyleProp<ViewStyle> }) {
  const opacity = useSharedValue(1);
  useEffect(() => {
    const pulse = skeletonPulse(reduced);
    cancelAnimation(opacity);
    if (!pulse) {
      opacity.value = 1;
      return undefined;
    }
    opacity.value = pulse.from;
    opacity.value = withRepeat(withTiming(pulse.to, { duration: pulse.duration, easing: Easing.inOut(Easing.ease) }), -1, true);
    return () => cancelAnimation(opacity);
  }, [reduced, opacity]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View
      pointerEvents="none"
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.block, style, animated]}
    />
  );
}

const styles = StyleSheet.create({
  block: { backgroundColor: color.skeleton, borderRadius: radius.sm },
});
