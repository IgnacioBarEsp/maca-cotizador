import { randomUUID } from 'expo-crypto';
import { useEffect, useRef, useState } from 'react';
import { Image, Keyboard, StyleSheet, Text, View } from 'react-native';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import { MAX_PRICES, PRICING_MODES, factorFromPercent, namedPricePercent, resolveFactors, type PricingMode, type WorkshopPrice, type WorkshopPricing } from '../../../shared/src/domain/workshop-pricing';
import { parseMultiplier } from '../catalog/format';
import { saveFactors } from '../catalog/repository';
import type { SessionApi } from '../shell/useSession';
import { changesPricing } from '../../../shared/src/protocol/types';
import { failedChangeNotice } from './deviceNotices';
import { Icon } from './art';
import { BackBar, Body, Button, Loading, Notice, Screen, Tap, Title, useBack } from './kit';
import { PriceEditor, PriceFactor } from './PriceEditor';
import { PRICING_NAMES, compilePriceDraft, failedPricingDraft, firstPricingExample, historicalPricingExplanation, invalidPricingPriceNames, moveRadioIndex, priceFormula, priceName, pricingExampleInMode, pricingMoney, proposedPricing, type PriceDraft } from './pricingPreview';
import { color, radius, space, TARGET, type } from './theme';
import { useImage } from './useImage';

type Edit = PriceDraft & { seen: WorkshopPricing; conflictId?: string; failedId?: string };
type Removed = { price: WorkshopPrice; index: number; factor: string | undefined; isNew: boolean };

const makeEdit = (pricing: WorkshopPricing, seen = pricing, conflictId?: string): Edit => ({
  pricing, seen, conflictId, inputs: {}, newIds: [],
});

export function SettingsScreen({ api, onDone, active = true }: { api: SessionApi; onDone: () => void; active?: boolean }) {
  const { catalog } = api;
  const [edit, setEdit] = useState<Edit | null>(null);
  const [modeOpen, setModeOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [removed, setRemoved] = useState<Removed | null>(null);
  const radioRefs = useRef<Array<View | null>>([]);
  const focusedRow = useRef<string | null>(null);
  const sessionVisible = active && api.phase === 'lista';
  const back = () => modeOpen ? setModeOpen(false) : onDone();
  useEffect(() => { if (!active) setEdit((draft) => withoutEmptyPriceRows(draft)); }, [active]);
  useBack(back, sessionVisible);
  useEffect(() => { if (!sessionVisible) Keyboard.dismiss(); }, [sessionVisible]);

  const saved = catalog?.pricing;
  const pricing = edit?.pricing ?? saved;
  const compiled = edit ? compilePriceDraft(edit) : pricing;
  const base = compiled?.prices.find((price) => price.isBase);
  const focus = (id: string | null = null) => {
    focusedRow.current = id;
    if (saved) setEdit((current) => withoutEmptyPriceRows(current ?? makeEdit(saved), undefined, id));
  };
  function blurRow(id: string) {
    focusedRow.current = null;
    requestAnimationFrame(() => {
      if (focusedRow.current !== id) setEdit((draft) => withoutEmptyPriceRows(draft, id));
    });
  }
  const editable = !!catalog?.settingsEditable && !saving && sessionVisible;
  const factors = compiled ? compiled.prices.flatMap((price) => {
    const multiplier = compiled.mode === 'percentage' && !price.isBase
      ? factorFromPercent(base?.multiplier ?? '', price.percent) : parseMultiplier(price.multiplier);
    return multiplier ? [{ ...price, multiplier }] : [];
  }) : [];
  const example = catalog ? firstPricingExample(catalog, factors) : null;
  const photo = useImage(api, example?.model.photoKey);
  const formula = base && example ? priceFormula(example.totals, base) : null;

  if (!catalog || !pricing || !saved || !compiled || !base) return <Screen><Loading label="Cargando tus precios" /></Screen>;

  const current = saved;
  const valid = !validateRecord('setting', { ...SEED_SETTINGS, pricingMode: compiled.mode, factors: JSON.stringify(compiled.prices) });
  const changed = !!edit && JSON.stringify(compiled) !== JSON.stringify(edit.seen);
  const invalidNames = edit && !valid ? [...new Set(PRICING_MODES.flatMap((mode) =>
    invalidPricingPriceNames({ ...compiled, mode }),
  ))].filter(Boolean) : [];
  const historical = compiled.mode === 'percentage' && example
    ? pricingExampleInMode(catalog, example.model, { mode: 'independent', prices: compiled.prices.filter((row) => parseMultiplier(row.multiplier)) }) : null;

  function patch(update: (draft: Edit) => Edit) {
    setEdit((existing) => update(existing ?? makeEdit(current)));
    setNotice('');
    api.setMessage('');
  }

  function changeName(id: string, label: string) {
    patch((draft) => ({ ...draft, pricing: { ...draft.pricing,
      prices: draft.pricing.prices.map((row) => row.id === id ? { ...row, label } : row),
    } }));
  }

  function changeFactor(id: string, value: string) {
    patch((draft) => ({ ...draft, inputs: { ...draft.inputs, [id]: value } }));
  }

  function chooseMode(mode: PricingMode) {
    if (!compiled || compiled.mode === mode || !valid || !editable) return;
    patch((draft) => ({ ...draft, pricing: { ...compiled, mode }, inputs: {}, newIds: [] }));
  }

  const unfinished = edit?.newIds.some((id) => compiled.prices.some((row) =>
    row.id === id && (!row.label || !parseMultiplier(row.multiplier))));
  function addPrice() {
    if (!editable || !pricing || unfinished || pricing.prices.length >= MAX_PRICES) return;
    if (pricing.prices.length === MAX_PRICES - 1) setRemoved(null);
    const id = randomUUID();
    const price: WorkshopPrice = { id, label: '', multiplier: '', percent: '100', isBase: false, isPromo: false };
    patch((draft) => ({ ...draft, newIds: [...draft.newIds, id],
      pricing: { ...draft.pricing, prices: [...draft.pricing.prices, price] },
    }));
  }

  function removePrice(price: WorkshopPrice) {
    if (!pricing || price.isBase) return;
    const index = pricing.prices.findIndex(({ id }) => price.id === id);
    setRemoved({ price, index, factor: edit?.inputs[price.id], isNew: edit?.newIds.includes(price.id) ?? false });
    patch((draft) => ({ ...draft, pricing: { ...draft.pricing, prices: draft.pricing.prices.filter(({ id }) => id !== price.id) } }));
    setRemoveId(null);
  }

  function undo() {
    if (!removed || !pricing || pricing.prices.length >= MAX_PRICES) return;
    patch((draft) => {
      const prices = [...draft.pricing.prices];
      prices.splice(removed.index, 0, removed.price);
      const inputs = removed.factor === undefined ? draft.inputs : { ...draft.inputs, [removed.price.id]: removed.factor };
      return { ...draft, pricing: { ...draft.pricing, prices }, inputs,
        newIds: removed.isNew && !draft.newIds.includes(removed.price.id) ? [...draft.newIds, removed.price.id] : draft.newIds };
    });
    setRemoved(null);
  }

  async function save() {
    if (!edit || !compiled || !valid || saving) return;
    setSaving(true);
    try {
      const ok = await api.change(async (deps) => {
        await saveFactors(deps, compiled, {}, edit.seen);
        return true;
      });
      if (ok) {
        setEdit(null);
        setRemoved(null);
        setNotice('Guardé tus precios en este teléfono.');
        if (edit.conflictId) await api.dismissConflict(edit.conflictId);
        if (edit.failedId) await api.discardFailed(edit.failedId);
      }
    } finally {
      setSaving(false);
    }
  }

  if (modeOpen) {
    const sample = compiled.prices.find((row) => !row.isBase && namedPricePercent(row.label) === '80') ??
      compiled.prices.find((row) => !row.isBase);
    const explanation = compiled.mode === 'percentage' ? historicalPricingExplanation(compiled, historical) : null;
    return <View style={styles.flex}>
      <BackBar label="Precios y descuentos" onPress={back} />
      <Screen>
        <Title>Forma de calcular</Title>
        {explanation && <Body>{explanation}</Body>}
        <View role="radiogroup" accessibilityLabel="Forma de calcular">
          {PRICING_MODES.map((mode, index) => {
            const selected = mode === compiled.mode;
            const option = { ...compiled, mode };
            const totals = example && pricingExampleInMode(catalog, example.model, option);
            const reference = totals?.references.find(({ factorId }) => factorId === sample?.id);
            const effective = resolveFactors(option)?.find(({ id }) => id === sample?.id)?.multiplier;
            const effect = sample && effective ? priceName(sample) + ' · ' + (reference ? pricingMoney(reference.priceCents) : '× ' + effective) : null;
            return <Tap key={mode} ref={(node) => { radioRefs.current[index] = node; }} wide instant style={styles.modeRow}
              accessibilityRole="radio" checked={selected} disabled={!editable || !valid}
              accessibilityLabel={[PRICING_NAMES[mode], effect].filter(Boolean).join('. ')}
              onPress={() => chooseMode(mode)}
              onKeyDown={(event) => {
                const delta = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1
                  : event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : null;
                if (delta === null) return;
                event.preventDefault();
                const next = moveRadioIndex(index, delta, PRICING_MODES.length);
                if (next !== null) {
                  radioRefs.current[next]?.focus();
                  chooseMode(PRICING_MODES[next]!);
                }
              }}>
              <View style={styles.modeCopy}>
                <Text style={styles.optionName}>{PRICING_NAMES[mode]}</Text>
                {effect && <Text style={type.small}>{effect}</Text>}
              </View>
              {selected && <View style={styles.optionSelected}><Icon name="check" size={18} /></View>}
            </Tap>;
          })}
        </View>
      </Screen>
    </View>;
  }

  const baseValue = edit?.inputs[base.id] ?? base.multiplier;
  const separateCosts = Boolean(formula?.extra);
  return <View style={styles.flex}>
    <BackBar label="Ajustes" onPress={back} />
    <Screen>
      <View style={styles.content}>
        <Title>Precios y descuentos</Title>
        {!catalog.settingsEditable && <Notice>Para cambiar precios, entra con tu cuenta en «Tu cuenta y este teléfono».</Notice>}
        {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
        {notice !== '' && <Notice>{notice}</Notice>}
        {api.pending > 0 && <Body muted>Tienes cambios por enviar.</Body>}
        {!changed && editable && api.conflicts.map((conflict) => {
          const proposal = proposedPricing(conflict, current);
          return proposal && <Button key={conflict.opId} variant="secondary" label="Revisar un cambio de precios pendiente"
            onPress={() => { setEdit(makeEdit(proposal, current, conflict.opId)); setNotice('Revisa estos precios antes de guardarlos.'); }} />;
        })}
        {!edit?.failedId && !changed && editable && api.failed.filter(({ op }) => changesPricing(op.entity, op.fields)).map((entry) =>
          <Button key={entry.op.opId} variant="secondary" label="Revisar un precio que no se guardó"
            onPress={() => {
              setEdit({ ...makeEdit(failedPricingDraft(entry, current), current), failedId: entry.op.opId });
              setNotice(failedChangeNotice(entry));
            }} />)}
        {photo && <Image source={{ uri: photo }} resizeMode="cover" style={styles.photo}
          accessibilityLabel="Ramo de demostración" accessibilityRole="image" />}
        {example && <Text style={styles.caption}>Ramo de demostración para calcular tus precios</Text>}
        <View style={styles.formula}>
          <View style={styles.formulaPart}>
            {formula && <Text style={type.display}>{separateCosts && example ? pricingMoney(example.totals.costCents) : formula.cost}</Text>}
            <Text style={type.small}>te cuesta</Text>
          </View>
          {!separateCosts && <Text style={styles.operator}>×</Text>}
          <View style={styles.formulaPart}>
            <PriceFactor base label="Tu ganancia del precio completo" value={baseValue} editable={editable}
              onFocus={() => focus()} onChange={(value) => changeFactor(base.id, value)} />
            <Text style={type.small}>tu ganancia</Text>
          </View>
          {!separateCosts && <Text style={styles.operator}>{formula?.symbol ?? ''}</Text>}
          <View style={styles.formulaPart}>
            {formula && <Text style={type.display}>{formula.price}</Text>}
            <Text style={type.small}>lo vendes</Text>
          </View>
        </View>
        <View>
          {pricing.prices.filter((price) => !price.isBase).map((price, index, rows) => {
            const resolved = factors.find(({ id }) => id === price.id);
            const currentPrice = example?.totals.references.find(({ factorId }) => factorId === price.id)?.priceCents;
            const originalPrice = historical?.references.find(({ factorId }) => factorId === price.id)?.priceCents;
            const name = priceName(price);
            const isNew = edit?.newIds.includes(price.id) ?? false;
            const blank = isNew && !resolved;
            const factorEditable = editable && (pricing.mode === 'independent' || !namedPricePercent(price.label));
            return <View key={price.id} style={index > 0 && rows.length >= 4 && styles.divider}>
              <PriceEditor name={name} factor={(factorEditable ? edit?.inputs[price.id] : undefined) ?? resolved?.multiplier ?? ''}
                nameLabel={name ? 'Nombre de ' + name : 'Nombre del precio'} factorLabel={name ? 'Tu costo por ' + name : 'Tu costo por el precio nuevo'}
                price={blank ? 0 : currentPrice} cost={blank ? 0 : example?.totals.costCents} previousPrice={originalPrice}
                promo={price.isPromo} editable={editable} factorEditable={factorEditable} removing={editable && removeId === price.id}
                onFocus={() => focus(price.id)} onName={(value) => changeName(price.id, value)} onFactor={(value) => changeFactor(price.id, value)}
                onBlur={() => { if (sessionVisible) blurRow(price.id); }} onRevealRemove={() => setRemoveId(price.id)} onRemove={() => removePrice(price)} />
            </View>;
          })}
        </View>
        {editable && pricing.prices.length < MAX_PRICES && <Tap instant accessibilityLabel="Agregar precio" style={styles.plus} onPress={addPrice}>
          <Icon name="plus" size={22} weight={1.65} />
        </Tap>}
        {removed && <Button compact variant="quiet" label="Deshacer" onPress={undo} />}
        <Tap wide instant style={[styles.modeRow, styles.modeLink]} onPress={() => { focus(); setModeOpen(true); }}
          accessibilityLabel={'Forma de calcular. ' + PRICING_NAMES[pricing.mode]}>
          <View style={styles.modeCopy}>
            <Text style={type.heading}>Forma de calcular</Text>
            <Text style={type.small}>{PRICING_NAMES[pricing.mode]}</Text>
          </View>
          <Icon name="chevron" size={15} tint={color.muted} />
        </Tap>
        {invalidNames.length > 0 && <Notice tone="error">
          {invalidNames.length === 1 ? 'Revisa este precio: ' : 'Revisa estos precios: '}{invalidNames.join(', ')}{invalidNames.length === 1 ? ' queda fuera del rango.' : ' quedan fuera del rango.'}
        </Notice>}
        {edit && (edit.conflictId || edit.failedId || (changed && !unfinished)) && <View style={styles.actions}>
          <Button label={saving ? 'Guardando…' : 'Guardar precios'} disabled={saving || !valid}
            onPress={() => void save()} />
          <Button variant="secondary" label="Descartar cambios" disabled={saving}
            onPress={() => { setEdit(null); setRemoved(null); setRemoveId(null); setNotice(''); api.setMessage(''); }} />
        </View>}
      </View>
    </Screen>
  </View>;
}

function withoutEmptyPriceRows(edit: Edit | null, onlyId?: string, keepId?: string | null): Edit | null {
  if (!edit) return null;
  const emptyIds = edit.newIds.filter((id) => id !== keepId && (!onlyId || onlyId === id)
    && edit.pricing.prices.some((price) => price.id === id && !price.label.trim())
    && (!edit.inputs[id]?.trim() || /^0+(?:[.,]0*)?$/.test(edit.inputs[id]!)));
  if (emptyIds.length === 0) return edit;
  const inputs = Object.fromEntries(Object.entries(edit.inputs).filter(([id]) => !emptyIds.includes(id)));
  return { ...edit, inputs, newIds: edit.newIds.filter((id) => !emptyIds.includes(id)),
    pricing: { ...edit.pricing, prices: edit.pricing.prices.filter(({ id }) => !emptyIds.includes(id)) } };
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  content: { gap: space.sm },
  photo: { width: '100%', height: 150, borderRadius: radius.lg },
  caption: { ...type.small, textAlign: 'center' },
  formula: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space.sm },
  formulaPart: { alignItems: 'center', flex: 1 },
  operator: { ...type.heading, color: color.muted, alignSelf: 'flex-start', marginTop: space.sm },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  plus: { minHeight: TARGET, width: TARGET, alignItems: 'center', justifyContent: 'center' },
  modeRow: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm },
  modeCopy: { flex: 1, minWidth: 0 },
  optionName: { ...type.heading, fontSize: 14.5, lineHeight: 22 },
  optionSelected: { position: 'absolute', right: 0, bottom: space.sm },
  modeLink: { marginTop: space.md },
  actions: { gap: space.sm },
});
