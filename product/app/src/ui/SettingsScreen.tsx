import { randomUUID } from 'expo-crypto';
import { useRef, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { MAX_PRICES, PRICING_MODES, resolveFactors, type WorkshopPrice, type WorkshopPricing } from '../../../shared/src/domain/workshop-pricing';
import type { SessionApi } from '../shell/useSession';
import { saveFactors } from '../catalog/repository';
import { Icon } from './art';
import { BackBar, Body, Button, Loading, Notice, Screen, Tap, Title, useBack, useReducedMotion } from './kit';
import { BowRule } from './OrderKit';
import { PriceEditor, PriceGain } from './PriceEditor';
import { PRICING_NAMES, firstPricingExample, moveRadioIndex, priceFormula, priceGainLabel, priceName, priceValue, pricingExampleInMode, pricingMoney, proposedPricing } from './pricingPreview';
import { color, radius, space, TARGET, type } from './theme';
import { useImage } from './useImage';

type Edit = { pricing: WorkshopPricing; seen: WorkshopPricing; conflictId?: string };
type Editor = { initial: WorkshopPrice; pricing: WorkshopPricing; seen: WorkshopPricing };

export function SettingsScreen({ api, onDone, active = true }: { api: SessionApi; onDone: () => void; active?: boolean }) {
  const { catalog } = api;
  const [edit, setEdit] = useState<Edit | null>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const radioRefs = useRef<Array<View | null>>([]);
  const reduced = useReducedMotion();
  useBack(onDone, api.phase === 'lista' && !editor);

  const saved = catalog?.pricing;
  const pricing = edit?.pricing ?? saved;
  const editable = !!catalog?.settingsEditable && !saving;
  const base = pricing?.prices.find((price) => price.isBase);
  const nextPrice = pricing?.prices.find((price) => !price.isBase);
  const factors = pricing && resolveFactors(pricing);
  const example = catalog && base ? firstPricingExample(catalog, factors ?? [base]) : null;
  const photo = useImage(api, example?.model.photoKey);
  const formula = base && example ? priceFormula(example.totals, base) : null;
  const equation = base ? (
    <Text style={type.heading}>
      {formula ? 'Te cuesta ' + formula.cost + ' ' : 'Tu costo '}
      <Text style={editable && styles.editableFactor}>× {base.multiplier}</Text>
      {formula ? `${formula.extra ? ' + ' + formula.extra : ''} ${formula.symbol} ${formula.price}, precio completo` : ''}
    </Text>
  ) : null;

  if (!catalog || !pricing || !saved) return <Screen><Loading label="Cargando tus precios" /></Screen>;
  const choices = PRICING_MODES.map((mode) => {
    const totals = example && nextPrice ? pricingExampleInMode(catalog, example.model, { ...pricing, mode }) : null;
    const reference = totals?.references.find((ref) => ref.factorId === nextPrice?.id);
    return { mode, example: nextPrice && reference ? priceName(nextPrice) + ' · ' + pricingMoney(reference.priceCents) : null };
  });
  const sample = base && nextPrice ? [base, nextPrice].map((price) => {
    const totals = example ? pricingExampleInMode(catalog, example.model, pricing) : null;
    const reference = totals?.references.find((ref) => ref.factorId === price.id);
    return reference ? `${priceName(price)} · ${pricingMoney(reference.priceCents)}` : null;
  }).filter(Boolean).join(' y ') : null;
  const reviews = api.conflicts.flatMap((conflict) => {
    const proposed = proposedPricing(conflict, saved);
    return proposed ? [{ conflictId: conflict.opId, pricing: proposed, seen: saved }] : [];
  });

  function openEditor(initial: WorkshopPrice) {
    if (saved && pricing) setEditor({ initial, pricing, seen: edit?.seen ?? saved });
  }

  function apply(next: WorkshopPricing, seen = edit?.seen ?? saved) {
    if (!seen) return;
    setEdit({ ...edit, seen, pricing: next });
    setNotice('');
    setEditor(null);
  }

  async function save() {
    if (!edit || saving) return;
    setSaving(true);
    const ok = await api.change(async (deps) => {
      await saveFactors(deps, edit.pricing, {}, edit.seen);
      return true;
    });
    if (ok) {
      setEdit(null);
      setNotice('Guardé tus precios en este teléfono.');
      if (edit.conflictId) await api.dismissConflict(edit.conflictId);
    }
    setSaving(false);
  }

  return (
    <View style={styles.flex}>
      <BackBar label="Ajustes" onPress={onDone} />
      <Screen>
        <Title>Precios y descuentos</Title>
        <BowRule />
        {!catalog.settingsEditable && <Notice>Para cambiar precios, entra con tu cuenta en «Tu cuenta y este teléfono».</Notice>}
        {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
        {notice !== '' && <Notice>{notice}</Notice>}
        {api.pending > 0 && <Body muted>Tienes cambios por enviar.</Body>}
        {reviews.length > 0 && !edit && editable && reviews.map((review) =>
          <Button key={review.conflictId} variant="secondary" label="Revisar un cambio de precios pendiente"
            onPress={() => { setEdit(review); setNotice('Revisa estos precios antes de guardarlos.'); }} />)}

        {base && <View style={styles.hero}>
          {photo && <Image source={{ uri: photo }} resizeMode="cover" style={styles.photo} />}
          <View style={styles.copy}>
            {example && <Text style={type.small}>{example.model.name}</Text>}
            {editable ? <Tap wide instant style={styles.editFormula} onPress={() => openEditor(base)}
              accessibilityLabel={`Cambiar × ${base.multiplier} del precio completo`}>
              {equation}
              <Text style={type.small}>Toca × {base.multiplier} para cambiar el precio completo</Text>
            </Tap> : equation}
            {formula?.extra && <Text style={type.small}>{formula.extra} de adicionales a su precio</Text>}
          </View>
        </View>}

        <View>
          {[...pricing.prices].sort((a, b) => Number(b.isBase) - Number(a.isBase)).map((price, index) => {
            const value = priceValue(price, pricing.mode);
            const ref = example?.totals.references.find((reference) => reference.factorId === price.id);
            const belowCost = ref && example && ref.priceCents < example.totals.costCents;
            const amount = ref ? pricingMoney(ref.priceCents) : undefined;
            const name = priceName(price);
            const row = (
              <>
                <View style={styles.copy}>
                  <View style={styles.priceTitle}>
                    <Text style={type.heading}>{name}{value && ' · ' + value}</Text>
                    {price.isPromo && <Icon name="bow" size={18} />}
                  </View>
                  {ref && example && <PriceGain priceCents={ref.priceCents} costCents={example.totals.costCents} />}
                  {!editable && price.isPromo && <Text style={type.small}>Promoción de fecha especial · Se usará en Fechas especiales</Text>}
                </View>
                {amount && <Text style={[type.title, belowCost && styles.loss]}>{amount}</Text>}
                {editable && <Icon name="chevron" size={14} tint={color.muted} />}
              </>
            );
            return <View key={price.id} style={index > 0 && pricing.prices.length >= 4 && styles.divider}>
              {editable ? <Tap wide instant style={styles.row} onPress={() => openEditor(price)}
                accessibilityLabel={[`Editar ${name}`, value, amount, ref && example ? priceGainLabel(ref.priceCents, example.totals.costCents) : null, price.isPromo && 'Promoción de fecha especial'].filter(Boolean).join('. ')}>
                {row}
              </Tap> : <View style={styles.row}>{row}</View>}
            </View>;
          })}
        </View>

        {editable && base && pricing.prices.length < MAX_PRICES && <Button label="Agregar precio" onPress={() => openEditor({
          id: randomUUID(), label: '', multiplier: base.multiplier, percent: '100', isBase: false, isPromo: false,
        })} />}

        <View style={styles.mode}>
          <Text style={type.title}>Forma de calcular</Text>
          <Text style={type.small}>
            {sample
              ? `Al pasar a «Porcentajes actualizados», ${sample} suben con el completo. Para volver: «Porcentajes de antes (como en tu Excel)» y «Guardar precios».`
              : '«Porcentajes actualizados» calcula con el completo (× 1.8 pasa a × 2.08 en 80 %). «Porcentajes de antes (como en tu Excel)» conserva los precios que ya tenías. Para volver: «Porcentajes de antes (como en tu Excel)» y «Guardar precios».'}
          </Text>
          <View role="radiogroup" accessibilityLabel="Forma de calcular">
            {choices.map(({ mode, example: effect }, index) => {
              const selected = mode === pricing.mode;
              const move = (delta: 1 | -1) => {
                const nextIndex = moveRadioIndex(index, delta, choices.length);
                if (nextIndex === null) return;
                radioRefs.current[nextIndex]?.focus();
                const choice = choices[nextIndex];
                if (choice && editable && choice.mode !== pricing.mode) apply({ ...pricing, mode: choice.mode });
              };
              return (
                <Tap key={mode} ref={(node) => { radioRefs.current[index] = node; }} wide instant style={styles.row} accessibilityRole="radio" checked={selected}
                  accessibilityLabel={[PRICING_NAMES[mode], effect].filter(Boolean).join('. ')}
                  disabled={!editable} onPress={() => { if (mode !== pricing.mode) apply({ ...pricing, mode }); }}
                  onKeyDown={(event) => {
                    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') { event.preventDefault(); move(1); }
                    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') { event.preventDefault(); move(-1); }
                  }}>
                  <View style={styles.copy}>
                    <Text style={type.heading}>{PRICING_NAMES[mode]}</Text>
                    {effect && <Text style={type.small}>{effect}</Text>}
                  </View>
                  {selected && <Icon name="check" size={18} />}
                </Tap>
              );
            })}
          </View>
        </View>
        {edit && <View style={styles.actions}>
          <Button label={saving ? 'Guardando…' : 'Guardar precios'} disabled={saving || !factors} onPress={() => void save()} />
          <Button variant="secondary" label="Descartar cambios" disabled={saving}
            onPress={() => { setEdit(null); setNotice(''); api.setMessage(''); }} />
        </View>}
      </Screen>
      {editor && <PriceEditor key={editor.initial.id} initial={editor.initial} pricing={editor.pricing} visible={active && api.phase === 'lista'} catalog={catalog} model={example?.model}
        reduced={reduced} vibration={api.preferences.vibration} onClose={() => setEditor(null)} onApply={(next) => apply(next, editor.seen)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  hero: { flexDirection: 'row', backgroundColor: color.paper, padding: space.sm, borderRadius: radius.lg, gap: space.md },
  photo: { width: 66, height: 66, borderRadius: radius.md },
  copy: { flex: 1, minWidth: 0, gap: space.xs },
  editFormula: { minHeight: TARGET, justifyContent: 'center', gap: space.xs },
  editableFactor: { textDecorationLine: 'underline' },
  row: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm },
  priceTitle: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexWrap: 'wrap' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  loss: { color: color.danger },
  mode: { backgroundColor: color.paper, padding: space.md, borderRadius: radius.md },
  actions: { gap: space.sm },
});
