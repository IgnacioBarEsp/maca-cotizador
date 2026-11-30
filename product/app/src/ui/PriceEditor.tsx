import { useMemo, useRef } from 'react';
import { PanResponder, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { Icon } from './art';
import { Tap } from './kit';
import { priceGainLabel, pricingMoney } from './pricingPreview';
import { color, space, TARGET, type } from './theme';

export function PriceFactor({ label, value, activeLabel, base, editable, onFocus, onChange, onBlur }: {
  label: string;
  value: string;
  activeLabel?: string;
  base?: boolean;
  editable: boolean;
  onFocus?: () => void;
  onChange?: (value: string) => void;
  onBlur?: () => void;
}) {
  return editable ? (
    <TextInput accessibilityLabel={activeLabel ?? label} value={value} placeholder="0" placeholderTextColor={color.pricePlaceholder}
      inputMode="decimal" keyboardType="decimal-pad" selectTextOnFocus onFocus={onFocus} onChangeText={onChange} onBlur={onBlur}
      style={[base ? styles.baseNumber : styles.factor, styles.editable, styles.factorTarget, base ? styles.baseUnderline : styles.rowUnderline]} />
  ) : <Text style={base ? styles.baseNumber : styles.factor}>{value || '0'}</Text>;
}

export function PriceEditor({ name, factor, nameLabel, factorLabel, price, cost, previousPrice, promo, editable,
  factorEditable, removing, onFocus, onName, onFactor, onBlur, onRevealRemove, onRemove }: {
  name: string;
  factor: string;
  nameLabel: string;
  factorLabel: string;
  price?: number;
  cost: number | undefined;
  previousPrice?: number;
  promo: boolean;
  editable: boolean;
  factorEditable: boolean;
  removing: boolean;
  onFocus: () => void;
  onName: (name: string) => void;
  onFactor: (factor: string) => void;
  onBlur: () => void;
  onRevealRemove: () => void;
  onRemove: () => void;
}) {
  const removeButton = useRef<View>(null);
  const swipe = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, { dx, dy }) => editable && dx < -24 && Math.abs(dx) > Math.abs(dy) * 1.5,
    onPanResponderRelease: (_, { dx }) => { if (dx < -42) onRevealRemove(); },
    onPanResponderTerminationRequest: () => true,
  }), [editable, onRevealRemove]);
  const gain = price === undefined || cost === undefined ? undefined : price - cost;
  return (
    <View style={styles.row} {...swipe.panHandlers}>
      <Pressable accessible={false} focusable={false}
        onLongPress={editable ? onRevealRemove : undefined}
        {...(Platform.OS === 'web' && editable ? { tabIndex: -1 as const, onKeyDownCapture: (event: KeyboardEvent) => {
          if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
            event.preventDefault();
            onRevealRemove();
            requestAnimationFrame(() => removeButton.current?.focus());
          }
        } } : {})}>
        <View style={styles.columns}>
          <View style={styles.nameColumn}>
            {editable ? (
              <TextInput accessibilityLabel={nameLabel} placeholder="Nombre del precio" placeholderTextColor={color.pricePlaceholder}
                value={name} maxLength={SHORT_TEXT_MAX} onChangeText={onName} onFocus={onFocus} onBlur={onBlur}
                style={[type.heading, styles.editable, styles.rowUnderline, styles.name, !name && styles.emptyName]} />
            ) : <Text style={type.heading}>{name}</Text>}
            {promo && <View accessible accessibilityLabel="Promoción de fecha especial"><Icon name="bow" size={16} /></View>}
          </View>
          <View style={styles.factorColumn}>
            <Text style={styles.factor} accessibilityElementsHidden importantForAccessibility="no">×</Text>
            <PriceFactor label={factorLabel} value={factor} editable={factorEditable}
              onFocus={onFocus} onChange={onFactor} onBlur={onBlur} />
          </View>
          <View style={styles.amountColumn}>
            {price !== undefined && <Text style={type.heading}>{pricingMoney(price)}</Text>}
            {previousPrice !== undefined && previousPrice !== price &&
              <Text style={styles.before}>antes {pricingMoney(previousPrice)}</Text>}
          </View>
        </View>
        <View style={styles.gainLine}>
          {gain !== undefined && <Text style={[type.small, gain < 0 && styles.loss]}
            accessibilityLabel={priceGainLabel(price!, cost!)} accessibilityLiveRegion="polite"
            accessibilityActions={editable ? [{ name: 'showRemove', label: 'Mostrar Quitar' }] : undefined}
            onAccessibilityAction={editable ? (event) => { if (event.nativeEvent.actionName === 'showRemove') onRevealRemove(); } : undefined}>
            {gain < 0 ? 'pierdes ' + pricingMoney(-gain) : 'ganas ' + pricingMoney(gain)}
          </Text>}
          {removing && <Tap ref={removeButton} instant accessibilityLabel={'Quitar ' + (name || 'precio nuevo')} style={styles.remove} onPress={onRemove}>
            <Text style={type.strong}>Quitar</Text>
          </Tap>}
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: 1 },
  columns: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  nameColumn: { flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: 0, gap: space.xs },
  name: { flex: 1, minWidth: TARGET },
  emptyName: { fontSize: 16 },
  factorColumn: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flex: 0.46, minWidth: 0 },
  factor: { ...type.heading, fontSize: 16 },
  amountColumn: { alignItems: 'flex-end', flex: 0.49, minWidth: 0 },
  before: { ...type.small, textDecorationLine: 'line-through', textAlign: 'right' },
  editable: { padding: 0, minHeight: TARGET, maxWidth: '100%', alignSelf: 'center' },
  factorTarget: { minWidth: TARGET },
  rowUnderline: { textDecorationLine: 'underline', textDecorationColor: color.priceEditable },
  baseUnderline: { textDecorationLine: 'underline', textDecorationColor: color.goldText },
  baseNumber: { ...type.display, textAlign: 'center' },
  gainLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  loss: { color: color.danger },
  remove: { minHeight: 48, justifyContent: 'center', paddingHorizontal: space.sm },
});
