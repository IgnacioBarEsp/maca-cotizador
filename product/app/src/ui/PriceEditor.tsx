import { useEffect, useMemo, useRef } from 'react';
import { PanResponder, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { interpolateColor, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { Rational } from '../../../shared/src/domain/rational';
import { keepTogether } from '../catalog/format';
import { Icon } from './art';
import { priceGainLabel, pricingMoney } from './pricingPreview';
import { color, space, TARGET, type } from './theme';

export function PriceEditor({ name, multiplier, price, cost, promo, editable, selected, focusRequest, faint, flash, reduced,
  onSelect, onEditName, onName, onRemove }: {
  name: string;
  multiplier: string;
  price?: number;
  cost?: number;
  promo: boolean;
  editable: boolean;
  selected: boolean;
  focusRequest: number;
  faint: boolean;
  flash: boolean;
  reduced: boolean;
  onSelect: () => void;
  onEditName: () => void;
  onName: (name: string) => void;
  onRemove?: () => void;
}) {
  const nameInput = useRef<TextInput>(null);
  const highlight = useSharedValue(flash ? 1 : 0);
  useEffect(() => {
    highlight.value = flash && !reduced ? 1 : 0;
    if (flash && !reduced) highlight.value = withTiming(0, { duration: 1000, reduceMotion: ReduceMotion.Never });
  }, [flash, highlight, reduced]);
  const flashStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(highlight.value, [0, 1], ['transparent', color.priceSelected]),
  }));
  const stillFlash = flash && reduced && !selected ? styles.selected : undefined;
  useEffect(() => {
    if (selected && focusRequest > 0) nameInput.current?.focus();
  }, [selected, focusRequest]);
  const remove = useRef(onRemove);
  remove.current = onRemove;
  const swipe = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, { dx, dy }) => !!remove.current && dx < -24 && Math.abs(dx) > Math.abs(dy) * 1.5,
    onPanResponderRelease: (_, { dx }) => { if (dx < -55) remove.current?.(); },
    onPanResponderTerminationRequest: () => true,
  }), []);
  const gain = price === undefined || cost === undefined ? undefined : price - cost;
  return (
    <Animated.View style={[styles.row, selected && styles.selected, stillFlash, flash && !selected && !reduced && flashStyle]} {...swipe.panHandlers}>
      <View style={styles.copy}>
        <View style={styles.nameLine}>
          {selected && editable ? (
            <TextInput ref={nameInput} value={name} placeholder="Nombre" placeholderTextColor={color.pricePlaceholder}
              accessibilityLabel={name ? 'Nombre de ' + name : 'Nombre del precio'} maxLength={SHORT_TEXT_MAX}
              multiline={promo} submitBehavior="blurAndSubmit"
              onChangeText={onName} style={[styles.nameInput, promo && styles.promoInput]}
              {...(Platform.OS === 'android' ? { underlineColorAndroid: 'transparent' } : {})} />
          ) : <Text style={[type.heading, !name && styles.faint]}>{name || 'Nombre'}</Text>}
          {promo && <View accessible accessibilityLabel="Promoción de fecha especial"><Icon name="bow" size={16} /></View>}
        </View>
        {gain !== undefined && price !== undefined && cost !== undefined && (
          <Text style={type.small} accessibilityLiveRegion="polite">
            {keepTogether('Vendes en ' + pricingMoney(price))} · <Text style={gain < 0 && styles.loss} accessibilityLabel={priceGainLabel(price, cost)}>
              {keepTogether(gain < 0 ? 'pierdes ' + pricingMoney(-gain) : 'ganas ' + pricingMoney(gain))}
            </Text>
          </Text>
        )}
      </View>
      <View style={styles.cost}>
        <Text style={type.small}>costo ×</Text>
        <Text style={[type.heading, faint && styles.faint]}>{Rational.fromDecimal(multiplier).toFixed(2)}</Text>
      </View>
      {editable && (
        <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel={'Seleccionar ' + (name || 'precio nuevo')}
          accessibilityState={{ selected }} onPress={onSelect} onLongPress={onEditName} />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.xl,
    paddingVertical: space.sm, borderBottomColor: color.line, borderBottomWidth: StyleSheet.hairlineWidth },
  selected: { backgroundColor: color.priceSelected },
  copy: { flex: 1, minWidth: 0 },
  nameLine: { flexDirection: 'row', gap: space.xs, alignItems: 'center' },
  nameInput: { ...type.heading, minHeight: TARGET, minWidth: TARGET, flex: 1, zIndex: 1, padding: 0,
    textDecorationLine: 'underline', textDecorationColor: color.priceEditableSelected },
  promoInput: { textAlignVertical: 'top' },
  cost: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs, flexShrink: 0 },
  faint: { color: color.pricePlaceholder },
  loss: { color: color.danger },
});
