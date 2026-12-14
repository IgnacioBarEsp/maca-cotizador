import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { PanResponder, Platform, Pressable, StyleSheet, Text, TextInput, View, type TextStyle } from 'react-native';
import Animated, { interpolateColor, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { Rational } from '../../../shared/src/domain/rational';
import { keepTogether } from '../catalog/format';
import { Icon } from './art';
import { priceGainLabel, pricingMoney } from './pricingPreview';
import { useTextScale } from './textScale';
import { color, space, TARGET, type } from './theme';

// From 130 % text the multiplier goes under the name: a price in thousands no longer fits beside it at 320 px, and a cut
// «$32 / 0» reads as another price (P-07, M2).
const STACKED_TEXT = 1.3;

export function PriceEditor({ name, multiplier, price, cost, promo, editable, selectable = editable, children, selected, focusRequest, faint, flash, reduced,
  onSelect, onEditName, onName, onRemove }: {
  name: string;
  multiplier: string;
  price?: number;
  cost?: number;
  promo: boolean;
  editable: boolean;
  /** #352: the tutorial opened from Ayuda lets her touch a row without an account; the name stays read-only. */
  selectable?: boolean;
  /** #352: the tutorial line and the ruler, inside the same chosen block and its one gold (under the row, not under its tap). */
  children?: ReactNode;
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
  const scale = useTextScale();
  const stacked = scale >= STACKED_TEXT;
  // Rule 7 (P-39 round 2, #387): the pencil sits at the end of the name, not at the end of the row, and grows with the text.
  // The one-line field takes the width of its text: native TextInput measures its content, and the web asks the browser
  // for `field-sizing: content`.
  const pencil = Math.round(14 * Math.min(Math.max(scale, 1), 2));
  return (
    <Animated.View style={[styles.row, selected && styles.selected, stillFlash, flash && !selected && !reduced && flashStyle]}>
      <View style={[styles.line, stacked && styles.rowStacked]} {...swipe.panHandlers}>
      <View style={stacked ? undefined : styles.copy}>
        <View style={styles.nameLine}>
          {selected && editable ? (
            <TextInput ref={nameInput} value={name} placeholder="Nombre" placeholderTextColor={color.pricePlaceholder}
              accessibilityLabel={name ? 'Nombre de ' + name : 'Nombre del precio'} maxLength={SHORT_TEXT_MAX}
              multiline={promo} submitBehavior="blurAndSubmit"
              onChangeText={onName} style={[styles.nameInput, promo && styles.promoInput, !promo && styles.nameFit]}
              {...(Platform.OS === 'android' ? { underlineColorAndroid: 'transparent' } : {})} />
          ) : <Text style={[type.heading, !name && styles.faint]}>{name || 'Nombre'}</Text>}
          {/* Rule 7 (P-39 round 2): the name she renames here carries the house's fine line and the pencil at its end. */}
          {selected && editable && <View pointerEvents="none"><Icon name="pencil" size={pencil} tint={color.priceEditableSelected} /></View>}
          {promo && <View accessible accessibilityLabel="Promoción de fecha especial"><Icon name="bow" size={16} /></View>}
        </View>
        {gain !== undefined && price !== undefined && cost !== undefined && (stacked ? (
          // Two lines that break between words, so each figure stays whole.
          <View>
            <Text style={type.small}>Vendes en {pricingMoney(price)}</Text>
            <Text style={[type.small, gain < 0 && styles.loss]} accessibilityLiveRegion="polite" accessibilityLabel={priceGainLabel(price, cost)}>
              {gain < 0 ? 'pierdes ' + pricingMoney(-gain) : 'ganas ' + pricingMoney(gain)}
            </Text>
          </View>
        ) : (
          <Text style={type.small} accessibilityLiveRegion="polite">
            {keepTogether('Vendes en ' + pricingMoney(price))} · <Text style={gain < 0 && styles.loss} accessibilityLabel={priceGainLabel(price, cost)}>
              {keepTogether(gain < 0 ? 'pierdes ' + pricingMoney(-gain) : 'ganas ' + pricingMoney(gain))}
            </Text>
          </Text>
        ))}
      </View>
      <View style={styles.cost}>
        <Text style={type.small}>costo ×</Text>
        <Text style={[type.heading, faint && styles.faint]}>{Rational.fromDecimal(multiplier).toFixed(2)}</Text>
      </View>
      {selectable && (
        <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel={'Seleccionar ' + (name || 'precio nuevo')}
          accessibilityState={{ selected }} onPress={onSelect} onLongPress={onEditName} />
      )}
      </View>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: space.xl, borderBottomColor: color.line, borderBottomWidth: StyleSheet.hairlineWidth },
  line: { minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm },
  rowStacked: { flexDirection: 'column', alignItems: 'stretch', gap: 0 },
  selected: { backgroundColor: color.priceSelected },
  copy: { flex: 1, minWidth: 0 },
  nameLine: { flexDirection: 'row', gap: space.xs, alignItems: 'center' },
  nameInput: { ...type.heading, minHeight: TARGET, minWidth: TARGET, zIndex: 1, padding: 0,
    textDecorationLine: 'underline', textDecorationColor: color.priceEditableSelected,
    ...(Platform.OS === 'web' ? { textUnderlineOffset: '3px', textDecorationThickness: '1px' } : null) } as TextStyle,
  promoInput: { flex: 1, textAlignVertical: 'top' },
  nameFit: { flexGrow: 0, flexShrink: 1, flexBasis: 'auto', ...(Platform.OS === 'web' ? { fieldSizing: 'content', paddingRight: 2 } : null) } as TextStyle,
  cost: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs, flexShrink: 0 },
  faint: { color: color.pricePlaceholder },
  loss: { color: color.danger },
});
