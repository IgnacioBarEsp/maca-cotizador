// La palomita de Apartado, Pagado y Entregado (#416): se dibuja una sola vez, en 500 ms. Solo se mueven transformaciones,
// con una ventana que corre de izquierda a derecha sobre el ícono. Con «Reducir movimiento» ya está dibujada.
import { Check } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSystem } from './SystemProvider';

const SIZE = 72;
const MARK = 40;

export function DoneMark() {
  const { c, reduced } = useSystem();
  const shown = useSharedValue(reduced ? 1 : 0);
  useEffect(() => { if (!reduced) shown.set(withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) })); }, [reduced, shown]);
  const opening = useAnimatedStyle(() => ({ transform: [{ translateX: (shown.get() - 1) * MARK }] }));
  const still = useAnimatedStyle(() => ({ transform: [{ translateX: (1 - shown.get()) * MARK }] }));
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" style={[styles.circle, { backgroundColor: c.salvia }]}>
      <Animated.View style={[styles.mark, opening]}>
        <Animated.View style={still}><Check size={MARK} strokeWidth={3} color={c.onPrimary} /></Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center' },
  mark: { width: MARK, height: MARK, overflow: 'hidden' },
});
