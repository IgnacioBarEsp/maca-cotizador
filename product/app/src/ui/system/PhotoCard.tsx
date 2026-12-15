// Foto real primero (#416, 5.3): un solo formato vertical 4:5. Sin foto, una caja sobria que lo dice; nunca un dibujo.
// `PhotoFrame` es la foto sola; `PhotoCard`, la tarjeta de un ramo con su nombre y su precio.
import { Camera } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { SystemIcon } from './Icon';
import { pressScale } from './motion';
import { useSystem } from './SystemProvider';
import { motionTokens, PHOTO_RATIO, radii, spacing } from './tokens';

export function PhotoFrame({ uri, pending = false, size = 'grande', label = 'Sin foto', style }: {
  uri?: string | null;
  /** Se está leyendo o bajando: la caja espera en silencio, sin decir «Sin foto». */
  pending?: boolean;
  size?: 'grande' | 'mini';
  label?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { c, t } = useSystem();
  return (
    <View style={[styles.frame, size === 'mini' && styles.mini, { backgroundColor: c.tonal }, style]}>
      {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors />
        : pending ? null : (
          <>
            <SystemIcon icon={Camera} color={c.offLabel} size={size === 'mini' ? 18 : 24} />
            {size === 'grande' ? <Text style={[t.meta, { color: c.offLabel }]}>{label}</Text> : null}
          </>
        )}
    </View>
  );
}

export interface PhotoCardProps {
  title: string;
  price?: string;
  note?: string;
  uri?: string | null;
  pending?: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function PhotoCard({ title, price, note, uri, pending, onPress, accessibilityLabel, style }: PhotoCardProps) {
  const { c, t, reduced } = useSystem();
  const [pressed, setPressed] = useState(false);
  const target = pressScale(pressed, reduced);
  const never = ReduceMotion.Never;
  const ms = motionTokens.press;
  const scale = useAnimatedStyle(() => ({ transform: [{ scale: withTiming(target, { duration: ms, easing: Easing.out(Easing.ease), reduceMotion: never }) }] }));
  return (
    <Animated.View style={[scale, style]}>
      <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? [title, price, note].filter(Boolean).join(', ')} onPress={onPress}
        onPressIn={() => setPressed(true)} onPressOut={() => setPressed(false)} style={styles.card}>
        <PhotoFrame uri={uri} pending={pending} />
        <View style={styles.copy}>
          <Text style={[t.bouquetName, { color: c.ink }]}>{title}</Text>
          {price ? <Text style={[t.value, t.money, { color: c.ink }]}>{price}</Text> : null}
          {note ? <Text style={[t.meta, { color: c.meta }]}>{note}</Text> : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: { aspectRatio: PHOTO_RATIO, width: '100%', borderRadius: radii.card, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', gap: spacing.s4,
    ...(Platform.OS === 'web' ? {} : { borderCurve: 'continuous' as const }) },
  mini: { width: 56, borderRadius: radii.thumb },
  card: { gap: spacing.s8 },
  copy: { gap: 2, paddingBottom: spacing.s8 },
});
