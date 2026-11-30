import { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { factorFromPercent, percentOfFactor, resolveFactors, type WorkshopPrice, type WorkshopPricing } from '../../../shared/src/domain/workshop-pricing';
import { parseMultiplier } from '../catalog/format';
import type { Catalog } from '../catalog/repository';
import { selectionTick } from '../platform/haptics';
import { Body, Button, Field, Tap, Title, Toggle } from './kit';
import { invalidPricingPriceNames, parsePricePercent, pricingExampleInMode, pricingMoney, pricingStep } from './pricingPreview';
import { color, radius, space, TARGET, type } from './theme';

const SUGGESTED_NAMES = ['Temporada alta', 'San Valentín', 'Día de las Madres', 'Clienta frecuente', 'Eventos'];

export function PriceGain({ priceCents, costCents }: { priceCents: number; costCents: number }) {
  const gain = priceCents - costCents;
  return <Text style={[type.small, gain < 0 && styles.loss]}>
    {gain < 0 ? `Queda debajo de tu costo · pierdes ${pricingMoney(-gain)}` : `ganas ${pricingMoney(gain)}`}
  </Text>;
}

export function PriceEditor({ initial, pricing, catalog, model, vibration, reduced, visible, onClose, onApply }: {
  initial: WorkshopPrice;
  pricing: WorkshopPricing;
  catalog: Catalog;
  model?: Catalog['models'][number];
  vibration: boolean;
  reduced: boolean;
  visible: boolean;
  onClose: () => void;
  onApply: (pricing: WorkshopPricing) => void;
}) {
  const existing = pricing.prices.some(({ id }) => id === initial.id);
  const [price, setPrice] = useState(initial);
  const [entry, setEntry] = useState<'percent' | 'factor'>('percent');
  const base = pricing.prices.find((other) => other.isBase)?.multiplier ?? '1';
  const enteredFactor = parseMultiplier(price.multiplier);
  const enteredPercent = parsePricePercent(price.percent);
  const showPercent = !price.isBase && (pricing.mode === 'percentage' || !existing);
  const showFactor = price.isBase || pricing.mode === 'independent';
  const usesPercent = !existing && (pricing.mode === 'percentage' || entry === 'percent');
  const multiplier = usesPercent && enteredPercent ? factorFromPercent(base, enteredPercent)
    : existing && !showFactor ? initial.multiplier : enteredFactor;
  const percent = !existing && !usesPercent && multiplier ? percentOfFactor(base, multiplier)
    : !showPercent ? initial.percent : enteredPercent;
  const candidate = { ...price, label: price.label.trim(), multiplier: multiplier ?? '', percent: percent ?? '' };
  const prices = existing
    ? pricing.prices.map((previous) => previous.id === price.id ? candidate : price.isBase ? { ...previous, isBase: false } : previous)
    : [...pricing.prices, candidate];
  const next = { ...pricing, prices };
  const validFactors = multiplier !== null && percent !== null && resolveFactors({ ...next, mode: 'percentage' }) !== null;
  const invalidNames = validFactors ? [] : invalidPricingPriceNames({ ...next, mode: 'percentage' });
  const validName = candidate.label.length > 0 && candidate.label.length <= SHORT_TEXT_MAX;
  const result = model && validFactors ? pricingExampleInMode(catalog, model, next) : null;
  const ref = result?.references.find((reference) => reference.factorId === price.id);
  const stepValue = !existing && entry === 'factor' && percent ? percent : price.percent;
  const step = (change: -5 | 5) => pricingStep(stepValue, change, vibration);
  const changePercent = (value: string) => {
    setEntry('percent');
    setPrice((current) => ({ ...current, percent: value }));
  };
  const applyStep = (change: -5 | 5) => {
    const value = step(change);
    if (!value) return;
    changePercent(value.value);
    if (value.tick) selectionTick();
  };
  const changeFactor = (value: string) => {
    setEntry('factor');
    setPrice((current) => ({ ...current, multiplier: value }));
  };
  const remove = () => onApply({ ...pricing, prices: pricing.prices.filter(({ id }) => id !== price.id) });
  if (!visible) return null;
  return (
    <Modal transparent animationType={reduced ? 'none' : 'slide'} onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet} accessibilityViewIsModal>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
            <View style={styles.header}>
              <Title size="title">{existing ? 'Editar precio' : 'Agregar precio'}</Title>
              <Button variant="quiet" compact label="Cerrar" onPress={onClose} />
            </View>
            <Field plain label="Nombre del precio" value={price.label}
              error={candidate.label.length > SHORT_TEXT_MAX ? 'Usa un nombre más corto.' : null}
              onChangeText={(label) => setPrice((current) => ({ ...current, label }))} />
            {!existing && <View style={styles.suggestions}>
              {SUGGESTED_NAMES.map((label) => <Tap key={label} instant
                style={styles.suggestion} accessibilityLabel={`Usar el nombre ${label}`}
                onPress={() => setPrice((current) => ({ ...current, label }))}>
                <Text style={styles.suggestionText}>{label}</Text>
              </Tap>)}
            </View>}
            {showPercent && <View style={styles.stepper}>
              <Button instant compact variant="secondary" label="− 5" accessibilityLabel="Restar 5 puntos al porcentaje"
                disabled={!step(-5)} onPress={() => applyStep(-5)} />
              <View style={styles.input}>
                <Text style={type.strong}>Porcentaje del completo</Text>
                <View style={styles.percentField}>
                  <TextInput accessibilityLabel="Porcentaje del completo" value={stepValue}
                    inputMode="decimal" keyboardType="decimal-pad" onChangeText={changePercent} style={styles.percentValue} />
                  <Text style={type.title}>%</Text>
                </View>
              </View>
              <Button instant compact variant="secondary" label="+ 5" accessibilityLabel="Sumar 5 puntos al porcentaje"
                disabled={!step(5)} onPress={() => applyStep(5)} />
            </View>}
            {showFactor && <Field plain label="Tu costo ×" prefix="×" keyboardType="decimal-pad"
              value={usesPercent ? multiplier ?? '' : price.multiplier} onChangeText={changeFactor} />}
            {!validFactors && <Text accessibilityLiveRegion="polite" style={styles.loss}>
              {invalidNames.length === 1
                ? `Revisa este precio: ${invalidNames[0]} queda fuera del rango.`
                : invalidNames.length > 1
                  ? `Revisa estos precios: ${invalidNames.join(', ')} quedan fuera del rango.`
                  : 'Revisa este precio: uno de los importes queda fuera del rango.'}
            </Text>}
            {ref && result && <View style={styles.preview} accessibilityLiveRegion="polite">
              <Text style={styles.amount}>{pricingMoney(ref.priceCents)}</Text>
              <PriceGain priceCents={ref.priceCents} costCents={result.costCents} />
            </View>}
            <Toggle label="Es promoción de fecha especial" value={price.isPromo}
              hint="Se usará en Fechas especiales"
              onChange={(isPromo) => setPrice((current) => ({ ...current, isPromo }))} />
            {existing && !initial.isBase && <Toggle label="Es el precio completo" value={price.isBase}
              onChange={(isBase) => setPrice((current) => ({ ...current, isBase }))} />}
            {initial.isBase && <Body muted>Este es el precio completo.</Body>}
            <Button label={existing ? 'Aplicar cambios a la lista' : 'Agregar a la lista'} disabled={!validName || !validFactors}
              onPress={() => onApply(next)} />
            {existing && !initial.isBase && <Button variant="danger" label="Quitar este precio de la lista" onPress={remove} />}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: '#2E4A635C' },
  sheet: { width: '100%', maxWidth: 620, maxHeight: '92%', backgroundColor: color.paper, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  content: { padding: space.lg, gap: space.md },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md },
  suggestion: { minHeight: TARGET, justifyContent: 'center' },
  suggestionText: { ...type.small, color: color.ink, textDecorationLine: 'underline' },
  stepper: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  input: { flex: 1, minWidth: 0 },
  percentField: { minHeight: TARGET, marginTop: space.xs, paddingHorizontal: space.sm, gap: space.xs, borderWidth: 1,
    borderColor: color.lineStrong, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center' },
  percentValue: { ...type.title, minWidth: 0, flex: 1, minHeight: TARGET, padding: 0 },
  preview: { alignItems: 'center', gap: space.xs },
  amount: { ...type.display, color: color.goldText },
  loss: { ...type.small, color: color.danger },
});
