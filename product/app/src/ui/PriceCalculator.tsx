import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Totals } from '../../../shared/src/domain/pricing';
import { Rational } from '../../../shared/src/domain/rational';
import { factorFromPercent, MAX_PRICES, priceNameKey, type WorkshopPrice } from '../../../shared/src/domain/workshop-pricing';
import { Icon } from './art';
import { BackBar, Tap, Title } from './kit';
import { useTextScale } from './textScale';
import { FixedPriceScale } from './FixedPriceScale';
import { keepTogether } from '../catalog/format';
import { calculatorAmounts, formatCalculatedFactor, priceGainLabel, pricingMoney } from './pricingPreview';
import { color, space, TARGET, type } from './theme';
import { tutorialCalculatorLine } from './pricingTutorial';

const displayMultiplier = (value: string) => Rational.fromDecimal(value).toFixed(2);

function parsePercent(text: string): number | null {
  const value = Number(text);
  return /^\d{2,3}$/.test(text) && value >= 50 && value <= 100 ? value : null;
}

// The complete factor is read-only here: it is edited only in the first row of the list (Ignacio, 1 Dec 2026).
export function PriceCalculator({ base, prices, totals, editable, vibration, tutorialBase, onBack, onAdd }: {
  base: WorkshopPrice; prices: WorkshopPrice[]; totals?: Totals; editable: boolean; vibration: boolean;
  /** #352: while the tutorial of Precios is on, the name of her full price for the line inside the result. */
  tutorialBase?: string;
  onBack: () => void; onAdd: (label: string, multiplier: string) => void;
}) {
  const [percent, setPercent] = useState(80);
  const [editing, setEditing] = useState(false);
  const [input, setInput] = useState('80');
  const typedPercent = parsePercent(input);
  const invalidInput = editing && typedPercent === null;
  const candidate = (editing ? typedPercent : null) ?? percent;
  const label = 'Al ' + candidate + ' %';
  const multiplier = factorFromPercent(base.multiplier, String(candidate));
  const factor = multiplier === null ? null : formatCalculatedFactor(multiplier);
  const key = priceNameKey(label);
  const unavailable = candidate === 100 ? 'Ya es tu precio al 100 %'
    : prices.some((price) => priceNameKey(price.label) === key) ? 'Ya tienes «' + label + '»'
    : prices.length >= MAX_PRICES ? 'Ya tienes 10 precios' : null;
  const amounts = calculatorAmounts(totals, base.multiplier, multiplier);
  const { full, sale, gain } = amounts ?? {};
  const pencil = Math.round(14 * Math.min(Math.max(useTextScale(), 1), 2));
  const disabled = !editable || invalidInput || !!unavailable || !multiplier || amounts === null;
  // On web, clicking the disabled action must not blur the field and re-enable it mid-click.
  const invalidPress = Platform.OS === 'web' && invalidInput
    ? { onPointerDown: (event: { preventDefault(): void }) => event.preventDefault() }
    : {};
  const activeLabel = unavailable ?? (factor ? 'Agregar «' + label + '» con × ' + factor : 'Agregar «' + label + '»');

  function finishPercent() {
    if (typedPercent !== null) setPercent(typedPercent);
    setEditing(false);
  }

  return <View style={styles.flex}>
    <BackBar label="Precios y descuentos" onPress={onBack} />
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View>
        <Title>Calcular porcentaje</Title>
        <View style={styles.reference}>
          <Text style={type.small}>
            Sobre tu precio completo{full !== undefined ? ' · ' + pricingMoney(full) : ''} (×{'\u00A0' + displayMultiplier(base.multiplier)})
          </Text>
        </View>
      </View>
      <View>
        <View style={styles.result}>
          <View style={styles.percentage}>
            <Text style={styles.amount}>Al </Text>
            {editing ? <TextInput autoFocus selectTextOnFocus accessibilityLabel="Porcentaje"
              inputMode="numeric" keyboardType="number-pad" value={input} aria-invalid={invalidInput}
              accessibilityHint={Platform.OS !== 'web' && invalidInput ? 'Escribe un entero de 50 a 100.' : undefined}
              onChangeText={setInput} onBlur={finishPercent} onSubmitEditing={finishPercent}
              style={[styles.amount, styles.underline, styles.percentInput]} />
              : <Tap instant onPress={() => { setInput(String(percent)); setEditing(true); }}
                accessibilityLabel={'Editar porcentaje ' + percent} style={styles.percentTarget}>
                <Text style={[styles.amount, styles.underline]}>{percent} %</Text>
                {/* Rule 7 (P-39 round 2): the pencil at the end of what she edits, as big as the text lets it be. */}
                <Icon name="pencil" size={pencil} tint={color.priceEditableSelected} />
              </Tap>}
          </View>
          {factor && <View style={styles.percentage}>
            <Text style={type.small}>× </Text>
            <Text style={styles.amount}>{factor}</Text>
          </View>}
        </View>
        {sale !== undefined && gain !== undefined && totals && <Text style={type.small} accessibilityLiveRegion="polite">
          {keepTogether('Vendes en ' + pricingMoney(sale))} · <Text style={gain < 0 && styles.loss} accessibilityLabel={priceGainLabel(sale, totals.costCents)}>
            {keepTogether(gain < 0 ? 'pierdes ' + pricingMoney(-gain) : 'ganas ' + pricingMoney(gain))}
          </Text>
        </Text>}
        {tutorialBase && sale !== undefined && totals && <Text style={type.body} accessibilityLiveRegion="polite" aria-live="polite">
          {tutorialCalculatorLine({ percent: candidate, saleCents: sale, costCents: totals.costCents })}
        </Text>}
      </View>
      <FixedPriceScale min={50} max={100} step={1} majorEvery={5} labelEvery={10} value={candidate}
        format={String} label="Porcentaje de tu precio completo" vibration={vibration} autoFocus={false} onChange={setPercent} />
      <View style={styles.divider} />
      <Pressable {...invalidPress} accessibilityRole="button" disabled={disabled} style={[styles.add, disabled && styles.addDisabled]}
        accessibilityLabel={activeLabel} onPress={() => { if (!disabled && multiplier) onAdd(label, multiplier); }}>
        <Text style={[styles.addText, disabled && styles.textDisabled]}>{activeLabel}</Text>
      </Pressable>
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  content: { paddingHorizontal: space.xl, paddingTop: space.xl, paddingBottom: space.xl, gap: space.sm },
  reference: { minHeight: TARGET, flexDirection: 'row', alignItems: 'flex-start', flexWrap: 'wrap' },
  result: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md, justifyContent: 'space-between', alignItems: 'center' },
  percentage: { flexDirection: 'row', alignItems: 'baseline' },
  percentTarget: { minHeight: TARGET, minWidth: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.xs },
  percentInput: { minHeight: TARGET, minWidth: 64, padding: 0 },
  amount: { ...type.title, fontSize: 24, lineHeight: 30 },
  underline: { textDecorationLine: 'underline', textDecorationColor: color.priceEditable },
  loss: { color: color.danger },
  divider: { borderBottomColor: color.line, borderBottomWidth: StyleSheet.hairlineWidth },
  add: { minHeight: 52, borderWidth: 1, borderColor: color.ink, borderRadius: 12, justifyContent: 'center', alignItems: 'center', paddingHorizontal: space.sm },
  addDisabled: { borderColor: color.line },
  addText: { ...type.heading, fontSize: 17, textAlign: 'center' },
  textDisabled: { color: color.muted },
});
