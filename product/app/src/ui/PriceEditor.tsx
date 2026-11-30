import { useMemo } from 'react';
import { PanResponder, StyleSheet, Text, TextInput, View } from 'react-native';
import { SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { Icon } from './art';
import { Tap } from './kit';
import { priceGainLabel, pricingMoney } from './pricingPreview';
import { color, space, type } from './theme';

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
    <TextInput accessibilityLabel={activeLabel ?? label} value={value} placeholder="0" placeholderTextColor={color.muted}
      inputMode="decimal" keyboardType="decimal-pad" selectTextOnFocus onFocus={onFocus} onChangeText={onChange} onBlur={onBlur}
      style={[base ? styles.baseNumber : styles.factor, styles.editable, base ? styles.baseUnderline : styles.rowUnderline]} />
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
  const swipe = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, { dx, dy }) => editable && dx < -24 && Math.abs(dx) > Math.abs(dy) * 1.5,
    onPanResponderRelease: (_, { dx }) => { if (dx < -42) onRevealRemove(); },
    onPanResponderTerminationRequest: () => true,
  }), [editable, onRevealRemove]);
  const gain = price === undefined || cost === undefined ? undefined : price - cost;
  return (
    <View style={styles.row} {...swipe.panHandlers}>
      <View style={styles.columns}>
        <View style={styles.nameColumn}>
          {editable ? (
            <TextInput accessibilityLabel={nameLabel} placeholder="Nombre del precio" placeholderTextColor={color.muted}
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
          accessibilityLabel={priceGainLabel(price!, cost!)} accessibilityLiveRegion="polite">
          {gain < 0 ? 'pierdes ' + pricingMoney(-gain) : 'ganas ' + pricingMoney(gain)}
        </Text>}
        {removing && <Tap instant accessibilityLabel={'Quitar ' + (name || 'precio nuevo')} style={styles.remove} onPress={onRemove}>
          <Text style={type.strong}>Quitar</Text>
        </Tap>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: space.xs },
  columns: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  nameColumn: { flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: 0, gap: space.xs },
  name: { flex: 1, minWidth: 0 },
  emptyName: { fontSize: 16 },
  factorColumn: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flex: 0.46, minWidth: 0 },
  factor: { ...type.heading, fontSize: 16 },
  amountColumn: { alignItems: 'flex-end', flex: 0.49, minWidth: 0 },
  before: { ...type.small, textDecorationLine: 'line-through', textAlign: 'right' },
  editable: { padding: 0, minHeight: 40, maxWidth: '100%', alignSelf: 'center' },
  rowUnderline: { textDecorationLine: 'underline', textDecorationColor: color.lineStrong },
  baseUnderline: { textDecorationLine: 'underline', textDecorationColor: color.goldText },
  baseNumber: { ...type.display, textAlign: 'center' },
  gainLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  loss: { color: color.danger },
  remove: { minHeight: 48, justifyContent: 'center', paddingHorizontal: space.sm },
});
