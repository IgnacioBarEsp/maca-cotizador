import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { priceFromCosts, type Totals } from '../../../shared/src/domain/pricing';
import { Rational } from '../../../shared/src/domain/rational';
import { factorFromPercent, MAX_PRICES, priceNameKey, type WorkshopPrice } from '../../../shared/src/domain/workshop-pricing';
import { BackBar, Tap, Title } from './kit';
import { FixedPriceScale } from './FixedPriceScale';
import { priceGainLabel, pricingMoney } from './pricingPreview';
import { color, space, TARGET, type } from './theme';

const displayMultiplier = (value: string) => Rational.fromDecimal(value).toFixed(2);

export function PriceCalculator({ base, prices, totals, editable, vibration, onBack, onBase, onAdd }: {
  base: WorkshopPrice; prices: WorkshopPrice[]; totals?: Totals; editable: boolean; vibration: boolean;
  onBack: () => void; onBase: (multiplier: string) => void; onAdd: (label: string, multiplier: string) => void;
}) {
  const [percent, setPercent] = useState(80);
  const [editing, setEditing] = useState(false);
  const [input, setInput] = useState('80');
  const [baseOpen, setBaseOpen] = useState(false);
  const label = 'Al ' + percent + ' %';
  const multiplier = factorFromPercent(base.multiplier, String(percent));
  const key = priceNameKey(label);
  const unavailable = percent === 100 ? 'Ya es tu precio al 100 %'
    : prices.some((price) => priceNameKey(price.label) === key) ? 'Ya tienes «' + label + '»'
    : prices.length >= MAX_PRICES ? 'Ya tienes 10 precios' : null;
  const full = totals ? priceFromCosts(totals, base.multiplier) : undefined;
  const sale = totals && multiplier ? priceFromCosts(totals, multiplier) : undefined;
  const gain = sale !== undefined && totals ? sale - totals.costCents : undefined;
  const disabled = !editable || !!unavailable || !multiplier;
  const activeLabel = unavailable ?? (multiplier ? 'Agregar «' + label + '» con × ' + displayMultiplier(multiplier) : 'Agregar «' + label + '»');
  const baseValue = Math.max(100, Math.min(500, Math.round(Number(base.multiplier) * 10000) / 100));

  function enterPercent(value: string) {
    setInput(value);
    if (/^\d{2,3}$/.test(value) && Number(value) >= 50 && Number(value) <= 100) setPercent(Number(value));
  }

  return <View style={styles.flex}>
    <BackBar label="Precios y descuentos" onPress={onBack} />
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View>
        <Title>Calcular porcentaje</Title>
        <View style={styles.reference}>
          <Text style={type.small}>Sobre tu precio completo{full !== undefined ? ' · ' + pricingMoney(full) : ''}</Text>
          <Tap instant onPress={() => setBaseOpen(!baseOpen)} expanded={baseOpen} disabled={!editable}
            accessibilityLabel="Cambiar tu precio completo" style={styles.referenceTarget}>
            <Text style={type.small}> (<Text style={styles.underline}>× {displayMultiplier(base.multiplier)}</Text>)</Text>
          </Tap>
        </View>
      </View>
      {baseOpen && editable && <FixedPriceScale min={100} max={500} step={5} majorEvery={5} labelEvery={10} value={baseValue}
          format={(value) => (value / 100).toFixed(2)} label="Ajustar tu precio completo" vibration={vibration}
          onChange={(value) => onBase((value / 100).toFixed(2))} />}
      <View>
        <View style={styles.result}>
          <View style={styles.percentage}>
            <Text style={styles.amount}>Al </Text>
            {editing ? <TextInput autoFocus selectTextOnFocus accessibilityLabel="Porcentaje"
              inputMode="numeric" keyboardType="number-pad" value={input} maxLength={3}
              onChangeText={enterPercent} onBlur={() => setEditing(false)} onSubmitEditing={() => setEditing(false)}
              style={[styles.amount, styles.underline, styles.percentInput]} />
              : <Tap instant onPress={() => { setInput(String(percent)); setEditing(true); }}
                accessibilityLabel={'Editar porcentaje ' + percent} style={styles.percentTarget}>
                <Text style={[styles.amount, styles.underline]}>{percent} %</Text>
              </Tap>}
          </View>
          {multiplier && <View style={styles.percentage}>
            <Text style={type.small}>× </Text>
            <Text style={styles.amount}>{displayMultiplier(multiplier)}</Text>
          </View>}
        </View>
        {sale !== undefined && gain !== undefined && totals && <Text style={type.small} accessibilityLiveRegion="polite">
          Lo vendes en {pricingMoney(sale)} · <Text style={gain < 0 && styles.loss} accessibilityLabel={priceGainLabel(sale, totals.costCents)}>
            {gain < 0 ? 'pierdes ' + pricingMoney(-gain) : 'ganas ' + pricingMoney(gain)}
          </Text>
        </Text>}
      </View>
      <FixedPriceScale min={50} max={100} step={1} majorEvery={5} labelEvery={10} value={percent}
        format={String} label="Porcentaje de tu precio completo" vibration={vibration} onChange={setPercent} />
      <View style={styles.divider} />
      <Pressable accessibilityRole="button" disabled={disabled} style={[styles.add, disabled && styles.addDisabled]}
        accessibilityLabel={activeLabel} onPress={() => { if (!disabled && multiplier) onAdd(label, multiplier); }}>
        <Text style={[styles.addText, disabled && styles.textDisabled]}>{activeLabel}</Text>
      </Pressable>
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  content: { paddingHorizontal: space.xl, paddingBottom: space.xl, gap: space.sm },
  reference: { minHeight: TARGET, flexDirection: 'row', alignItems: 'flex-start', flexWrap: 'wrap' },
  referenceTarget: { minHeight: TARGET, minWidth: TARGET },
  result: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  percentage: { flexDirection: 'row', alignItems: 'baseline' },
  percentTarget: { minHeight: TARGET, minWidth: TARGET, justifyContent: 'center' },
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
