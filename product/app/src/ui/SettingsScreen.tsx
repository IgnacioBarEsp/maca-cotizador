import { randomUUID } from 'expo-crypto';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Image, Keyboard, Pressable, StyleSheet, Text, View, type ScrollView } from 'react-native';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import { MAX_PRICES, priceNameKey, type WorkshopPrice, type WorkshopPricing } from '../../../shared/src/domain/workshop-pricing';
import { changesPricing } from '../../../shared/src/protocol/types';
import { saveFactors } from '../catalog/repository';
import type { SessionApi } from '../shell/useSession';
import { promoDraftLabel } from '../specialDates/dates';
import { Icon } from './art';
import { failedChangeNotice } from './deviceNotices';
import { ActionRow, ActionRows, BackBar, Body, Button, ChevronRow, Loading, Notice, Screen, Tap, Title, useBack, useReducedMotion } from './kit';
import { beyondPreview, previewRows } from './longList';
import { PriceCalculator } from './PriceCalculator';
import { PriceEditor } from './PriceEditor';
import { PriceRuler } from './PriceRuler';
import { baseFirst, compilePriceDraft, failedPricingDraft, firstPricingExample, invalidPricingPriceNames, priceName, pricingMoney, proposedPricing, withPriceBack, type PriceDraft } from './pricingPreview';
import { color, radius, space, TARGET, type } from './theme';
import { UndoLine, useControlFocus } from './UndoLine';
import { useImage } from './useImage';

type Edit = PriceDraft & { seen: WorkshopPricing; initialPrices: WorkshopPrice[]; conflictId?: string; failedId?: string };
type Removed = { price: WorkshopPrice; index: number };
/** What «Descartar cambios» took away, whole, until she leaves the screen or starts another change. */
type Discarded = { edit: Edit; touched: string[]; removed: Removed | null; notice: string; text: string };

const makeEdit = (pricing: WorkshopPricing, seen = pricing): Edit => ({ pricing, seen, initialPrices: pricing.prices, newIds: [] });
const hasPriceChanges = (edit: Edit, compiled = compilePriceDraft(edit)) => JSON.stringify(compiled.prices) !== JSON.stringify(edit.initialPrices);
const changeCount = ({ initialPrices }: Edit, prices: readonly WorkshopPrice[]) => {
  const before = new Map(initialPrices.map((row) => [row.id, row]));
  const kept = prices.filter(({ id }) => before.has(id));
  return prices.length - kept.length + before.size - kept.length + kept.filter((row) => {
    const old = before.get(row.id)!;
    return old.label !== row.label || old.multiplier !== row.multiplier || old.isPromo !== row.isPromo;
  }).length;
};

export function SettingsScreen({ api, onDone, active = true, preparedPromo = null, onConsumePreparedPromo, onDirtyChange }: {
  api: SessionApi;
  onDone: () => void;
  active?: boolean;
  preparedPromo?: { key: string; name: string } | null;
  onConsumePreparedPromo?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const { catalog } = api;
  const [edit, setEdit] = useState<Edit | null>(null);
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [flashId, setFlashId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusRequest, setFocusRequest] = useState(0);
  const [touched, setTouched] = useState<string[]>([]);
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [removed, setRemoved] = useState<Removed | null>(null);
  const [discarded, setDiscarded] = useState<Discarded | null>(null);
  const [expanded, setExpanded] = useState(false);
  const { control, focus } = useControlFocus();
  const [reveal, setReveal] = useState<{ id: string; flash?: boolean } | null>(null);
  // A double click or tap lands twice on the same spot: the second press must not reach what the first one brought
  // under the pointer («Descartar cambios» appears where «Quitar» was). #358
  const settledAt = useRef(0);
  const settling = () => Date.now() - settledAt.current < 600;
  const scroll = useRef<ScrollView>(null);
  const content = useRef<View>(null);
  const revealRow = useRef<View>(null);
  const completedReveal = useRef<typeof reveal>(null);
  const consumedPromoKey = useRef<string | null>(null);
  const reduced = useReducedMotion();
  const sessionVisible = active && api.phase === 'lista';
  const editable = !!catalog?.settingsEditable && !saving && sessionVisible;
  const saved = catalog?.pricing;
  const stored = catalog?.storedPricing ?? saved;
  const pricing = edit?.pricing ?? saved;
  const compiled = edit ? compilePriceDraft(edit) : pricing;
  const example = catalog && compiled ? firstPricingExample(catalog, compiled.prices) : null;
  const photo = useImage(api, example?.model.photoKey);
  const selected = pricing?.prices.find(({ id }) => selectedId === id);
  const ordered = [...(pricing?.prices ?? [])].sort(baseFirst);
  const hiddenSelection = !expanded && beyondPreview(ordered, selectedId) ? selectedId : null;
  const shown = previewRows(ordered, expanded || !!hiddenSelection);

  function revealPrice(prices: WorkshopPrice[], id: string, flash = false) {
    if (!beyondPreview([...prices].sort(baseFirst), id)) return false;
    setExpanded(true);
    setReveal({ id, flash });
    return true;
  }

  const scrollToReveal = useCallback(() => {
    if (!reveal || !content.current || completedReveal.current === reveal) return;
    revealRow.current?.measureLayout(content.current, (_x, y) => {
      if (completedReveal.current === reveal) return;
      completedReveal.current = reveal;
      scroll.current?.scrollTo({ y, animated: false });
      if (reveal.flash) setFlashId(reveal.id);
      setReveal((current) => current === reveal ? null : current);
    }, () => {});
  }, [reveal]);

  useEffect(() => {
    if (hiddenSelection) {
      setExpanded(true);
      setReveal({ id: hiddenSelection });
    }
  }, [hiddenSelection]);

  useEffect(() => {
    if (!reveal || calculatorOpen) return;
    const frame = requestAnimationFrame(scrollToReveal);
    return () => cancelAnimationFrame(frame);
  }, [calculatorOpen, reveal, scrollToReveal]);

  function select(id: string | null, focusName = false) {
    setSelectedId(id);
    if (id) {
      setFlashId(null);
      if (!expanded) revealPrice(ordered, id);
    }
    setFocusRequest((current) => focusName ? current + 1 : 0);
    setEdit((current) => {
      const next = withoutEmptyPriceRows(current, id);
      if (next && !next.conflictId && !next.failedId && !hasPriceChanges(next)) return null;
      return next;
    });
    if (!focusName) Keyboard.dismiss();
  }

  function back() {
    if (calculatorOpen) setCalculatorOpen(false);
    else if (selectedId) select(null);
    else onDone();
  }

  useBack(back, sessionVisible);
  // A real change takes the place of the discarded ones; an empty row is not one yet. Leaving the tab is leaving Precios.
  const written = !!withoutEmptyPriceRows(edit, null) && (!!edit?.conflictId || !!edit?.failedId || hasPriceChanges(withoutEmptyPriceRows(edit, null)!));
  useEffect(() => { if (written || !active) setDiscarded(null); }, [written, active]);
  useEffect(() => { if (!sessionVisible) Keyboard.dismiss(); }, [sessionVisible]);
  useEffect(() => {
    if (!flashId) return;
    const timeout = setTimeout(() => setFlashId(null), 1000);
    return () => clearTimeout(timeout);
  }, [flashId]);

  useEffect(() => {
    if (!preparedPromo || !saved || !stored || !sessionVisible || saving) return;
    if (consumedPromoKey.current === preparedPromo.key) return;
    consumedPromoKey.current = preparedPromo.key;
    onConsumePreparedPromo?.();
    const label = promoDraftLabel(preparedPromo.name);
    if (!catalog?.settingsEditable) {
      setNotice(`Entra con tu cuenta en «Cuenta» para preparar ${label}.`);
      return;
    }
    const baseDraft = withoutEmptyPriceRows(edit ?? makeEdit(saved, stored), null)!;
    const prices = [...baseDraft.pricing.prices];
    const existing = prices.find((row) => priceNameKey(row.label) === priceNameKey(label));
    if (existing) {
      const updated = existing.isPromo
        ? prices
        : prices.map((row) => row.id === existing.id ? { ...row, isPromo: true } : row);
      if (!existing.isPromo) {
        setEdit({ ...baseDraft, pricing: { ...baseDraft.pricing, prices: updated } });
      }
      setExpanded(true);
      setReveal({ id: existing.id, flash: true });
      setSelectedId(existing.id);
      setFocusRequest(0);
      return;
    }
    if (prices.length >= MAX_PRICES) {
      setNotice(`Ya tienes 10 precios. Quita o ajusta uno para preparar ${label}.`);
      return;
    }
    if (prices.length === MAX_PRICES - 1) setRemoved(null);
    const previous = prices[prices.length - 1];
    const promoPrice: WorkshopPrice = {
      id: randomUUID(),
      label,
      multiplier: previous?.multiplier ?? '2',
      percent: previous?.percent ?? '100',
      isBase: false,
      isPromo: true,
    };
    const nextPrices = [...prices, promoPrice];
    setEdit({
      ...baseDraft,
      pricing: { ...baseDraft.pricing, prices: nextPrices },
      newIds: [...baseDraft.newIds, promoPrice.id],
    });
    setTouched((current) => [...current, promoPrice.id]);
    setExpanded(true);
    setReveal({ id: promoPrice.id, flash: true });
    setSelectedId(promoPrice.id);
    setFocusRequest(0);
  }, [preparedPromo, saved, stored, sessionVisible, saving, catalog?.settingsEditable, edit, onConsumePreparedPromo]);
  const dirtyNow = !!catalog && !!pricing && !!saved && !!stored && !!compiled && !!edit
    && (hasPriceChanges(edit, compiled) || edit.newIds.length > 0 || !!edit.conflictId || !!edit.failedId);
  useEffect(() => {
    onDirtyChange?.(dirtyNow);
  }, [dirtyNow, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  if (!catalog || !pricing || !saved || !stored || !compiled) return <Screen><Loading label="Cargando tus precios" /></Screen>;
  const beforeEdit = stored;
  const savedPrices = saved;
  const valid = !validateRecord('setting', { ...SEED_SETTINGS, pricingMode: compiled.mode, factors: JSON.stringify(compiled.prices) });
  const changed = !!edit && hasPriceChanges(edit, compiled);
  const incomplete = !!edit?.newIds.some((id) => pricing.prices.some((row) => row.id === id && !row.label.trim()));
  const invalidNames = edit && !valid && !incomplete ? invalidPricingPriceNames(compiled) : [];

  function patch(update: (draft: Edit) => Edit) {
    setEdit((current) => update(current ?? makeEdit(savedPrices, beforeEdit)));
    setNotice('');
    api.setMessage('');
  }

  function changePrice(id: string, fields: Pick<WorkshopPrice, 'label'> | Pick<WorkshopPrice, 'multiplier'>) {
    const row = (edit?.pricing ?? savedPrices).prices.find((price) => price.id === id);
    if (!row || ('label' in fields ? row.label === fields.label : row.multiplier === fields.multiplier)) return;
    if (!expanded) revealPrice(ordered, id);
    patch((draft) => ({ ...draft, pricing: { ...draft.pricing,
      prices: draft.pricing.prices.map((row) => row.id === id ? { ...row, ...fields } : row),
    } }));
  }

  function addPrice() {
    const draft = withoutEmptyPriceRows(edit ?? makeEdit(savedPrices, beforeEdit), null)!;
    if (!editable || draft.pricing.prices.length >= MAX_PRICES) return;
    if (draft.pricing.prices.length === MAX_PRICES - 1) setRemoved(null);
    const last = draft.pricing.prices.at(-1);
    if (!last) return;
    settledAt.current = Date.now();
    const price: WorkshopPrice = { id: randomUUID(), label: '', multiplier: last.multiplier, percent: '100', isBase: false, isPromo: false };
    const prices = [...draft.pricing.prices, price];
    setEdit({ ...draft, newIds: [...draft.newIds, price.id], pricing: { ...draft.pricing, prices } });
    setExpanded(true);
    revealPrice(prices, price.id);
    setSelectedId(price.id);
    setFocusRequest((current) => current + 1);
  }

  function addCalculatedPrice(label: string, multiplier: string) {
    const draft = withoutEmptyPriceRows(edit ?? makeEdit(savedPrices, beforeEdit), null)!;
    const prices = [...draft.pricing.prices];
    const key = priceNameKey(label);
    if (!editable || prices.length >= MAX_PRICES || prices.some((row) => priceNameKey(row.label) === key)) return;
    if (prices.length === MAX_PRICES - 1) setRemoved(null);
    const price: WorkshopPrice = { id: randomUUID(), label, multiplier, percent: '100', isBase: false, isPromo: false };
    prices.push(price);
    prices.sort((left, right) => baseFirst(left, right) || Number(right.multiplier) - Number(left.multiplier));
    // The list was sorted again, and a removed price goes back by that order too.
    if (removed && prices.length < MAX_PRICES) setRemoved({ price: removed.price,
      index: prices.filter((row) => row.isBase || Number(row.multiplier) >= Number(removed.price.multiplier)).length });
    setEdit({ ...draft, pricing: { ...draft.pricing, prices }, newIds: [...draft.newIds, price.id] });
    setSelectedId(null);
    setFocusRequest(0);
    setTouched((current) => [...current, price.id]);
    if (!revealPrice(prices, price.id, true)) setFlashId(price.id);
    setCalculatorOpen(false);
  }

  function removePrice(price: WorkshopPrice) {
    if (!pricing || price.isBase || !editable) return;
    settledAt.current = Date.now();
    setRemoved({ price, index: pricing.prices.findIndex(({ id }) => price.id === id) });
    patch((draft) => ({ ...draft, pricing: { ...draft.pricing,
      prices: draft.pricing.prices.filter(({ id }) => id !== price.id),
    } }));
    if (selectedId === price.id) {
      setSelectedId(null);
      setFocusRequest(0);
      Keyboard.dismiss();
    }
    focus('removed');
  }

  function discard() {
    if (!edit || !compiled || settling()) return;
    const count = changeCount(edit, compiled.prices);
    setDiscarded({ edit, touched, removed, notice,
      text: edit.conflictId || edit.failedId || !count ? 'Dejaste esos precios sin guardar.' : `Descartaste ${count === 1 ? 'un cambio' : `${count} cambios`}.` });
    setEdit(null);
    setSelectedId(null);
    setFocusRequest(0);
    setTouched([]);
    setRemoved(null);
    setNotice('');
    api.setMessage('');
    focus('discard');
  }

  function bringBackChanges() {
    if (!discarded) return;
    setEdit(discarded.edit);
    setTouched(discarded.touched);
    setRemoved(discarded.removed);
    setNotice(discarded.notice);
    setDiscarded(null);
    focus('discard');
  }

  function undo() {
    if (!removed || !pricing || pricing.prices.length >= MAX_PRICES) return;
    patch((draft) => ({ ...draft, pricing: { ...draft.pricing, prices: withPriceBack(draft.pricing.prices, removed).prices } }));
    revealPrice(withPriceBack(pricing.prices, removed).prices, removed.price.id);
    setRemoved(null);
  }

  async function save() {
    if (settling()) return;
    if (!edit || !compiled || !valid || saving) return;
    setSaving(true);
    try {
      const ok = await api.change(async (deps) => {
        await saveFactors(deps, compiled, {}, edit.seen);
        return true;
      });
      if (ok) {
        setEdit(null);
        setSelectedId(null);
        setFocusRequest(0);
        setTouched([]);
        setRemoved(null);
        setNotice('Guardé tus precios en este teléfono.');
        if (edit.conflictId) await api.dismissConflict(edit.conflictId);
        if (edit.failedId) await api.discardFailed(edit.failedId);
      }
    } finally {
      setSaving(false);
    }
  }

  // «Deshacer» takes the line the price had.
  const removedAt = removed ? Math.min(withPriceBack(pricing.prices, removed).row, shown.rows.length) : -1;
  const undoRemoved = removed && <View style={styles.undoPrice}><UndoLine text={`Quitaste ${priceName(removed.price)}.`}
    spoken={`volver a poner ${priceName(removed.price)}`} controlRef={control('removed')} onUndo={undo} /></View>;
  const base = pricing.prices.find((row) => row.isBase);
  if (calculatorOpen && base) return <PriceCalculator base={base} prices={pricing.prices} totals={example?.totals}
    editable={editable} vibration={api.preferences.vibration} onBack={back} onAdd={addCalculatedPrice} />;

  return <View style={styles.flex}>
    <BackBar label="Ajustes" onPress={onDone} />
    <Screen scrollRef={scroll}>
      <View ref={content} collapsable={false} style={styles.content}>
        <Pressable accessible={false} focusable={false} onPress={selected ? () => select(null) : undefined} style={styles.intro}>
          <Title>Precios y descuentos</Title>
          {photo && <Image source={{ uri: photo }} resizeMode="cover" style={styles.photo}
            accessibilityLabel="Ramo de demostración" accessibilityRole="image" />}
          {example && <Text style={styles.caption}>Ramo de demostración · te cuesta {pricingMoney(example.totals.costCents)}</Text>}
        </Pressable>
        {!catalog.settingsEditable && <Notice>Para cambiar precios, entra con tu cuenta en «Cuenta».</Notice>}
        {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
        {notice !== '' && <Notice>{notice}</Notice>}
        {api.pending > 0 && <Body muted>Tienes cambios por enviar.</Body>}
        <ActionRows>
          {!changed && editable && api.conflicts.map((conflict) => {
            const proposal = proposedPricing(conflict, saved);
            return proposal && <ActionRow key={conflict.opId} label="Revisar un cambio de precios pendiente"
              onPress={() => { setEdit({ ...makeEdit(proposal, stored), conflictId: conflict.opId }); setNotice('Revisa estos precios antes de guardarlos.'); }} />;
          })}
          {!edit?.failedId && !changed && editable && api.failed.filter(({ op }) => changesPricing(op.entity, op.fields)).map((entry) =>
            <ActionRow key={entry.op.opId} label="Revisar un precio que no se guardó"
              onPress={() => {
                setEdit({ ...makeEdit(failedPricingDraft(entry, saved), stored), failedId: entry.op.opId });
                setNotice(failedChangeNotice(entry));
              }} />)}
        </ActionRows>
        <View style={styles.table}>
          {shown.rows.map((price, row) => (<Fragment key={price.id}>
            {removedAt === row && undoRemoved}
            <View collapsable={false} ref={reveal?.id === price.id ? revealRow : undefined}
              onLayout={reveal?.id === price.id ? scrollToReveal : undefined}>
              <PriceEditor name={priceName(price)} multiplier={price.multiplier}
                price={example?.totals.references.find(({ factorId }) => factorId === price.id)?.priceCents}
                cost={example?.totals.costCents} promo={price.isPromo} editable={editable}
                selected={editable && selectedId === price.id} focusRequest={focusRequest}
                flash={sessionVisible && flashId === price.id && !selectedId} reduced={reduced}
                faint={!!edit?.newIds.includes(price.id) && !touched.includes(price.id)}
                onSelect={() => select(selectedId === price.id ? null : price.id)}
                onEditName={() => select(price.id, true)} onName={(label) => changePrice(price.id, { label })}
                onRemove={price.isBase || !editable ? undefined : () => removePrice(price)} />
            </View>
          </Fragment>))}
          {removedAt >= shown.rows.length && undoRemoved}
        </View>
        {shown.collapsed && <ChevronRow label={`Ver tus ${ordered.length} precios`} expanded={false} onPress={() => setExpanded(true)} />}
        {editable && pricing.prices.length < MAX_PRICES && <Tap instant accessibilityLabel="Agregar precio" style={styles.plus} onPress={addPrice}>
          <Icon name="plus" size={18} tint={color.ink} />
          <Text style={type.strong}>Agregar precio</Text>
        </Tap>}
        {editable && selected && <PriceRuler priceId={selected.id} name={priceName(selected)} value={selected.multiplier}
          reduced={reduced} vibration={api.preferences.vibration}
          onTouch={() => setTouched((ids) => ids.includes(selected.id) ? ids : [...ids, selected.id])}
          onChange={(multiplier) => changePrice(selected.id, { multiplier })}
          onRemove={selected.isBase ? undefined : () => removePrice(selected)} />}
        {invalidNames.length > 0 && <Notice tone="error">Revisa el precio de {invalidNames.join(', ')}.</Notice>}
        {edit && (edit.conflictId || edit.failedId || (changed && !incomplete)) && <View style={styles.actions}>
          {!selected?.isPromo && <Button label={saving ? 'Guardando…' : 'Guardar precios'} disabled={saving || !valid} variant="outline" wrapLabel onPress={() => void save()} />}
          <ActionRows>
            {selected?.isPromo && <ActionRow label={saving ? 'Guardando…' : 'Guardar precios'} disabled={saving || !valid} onPress={() => void save()} />}
            <ActionRow ref={control('discard')} tone={selected?.isPromo ? 'blue' : 'ink'} label="Descartar cambios" disabled={saving} onPress={discard} />
          </ActionRows>
        </View>}
        {!written && discarded && editable && <UndoLine text={discarded.text} spoken="recuperar los cambios de precios"
          controlRef={control('discard')} onUndo={bringBackChanges} />}
        {selected && <Pressable accessible={false} focusable={false} style={styles.dismissArea} onPress={() => select(null)} />}
        <ChevronRow label="Calcular porcentaje" onPress={() => {
          select(null);
          setFlashId(null);
          setCalculatorOpen(true);
        }} />
      </View>
    </Screen>
  </View>;
}

function withoutEmptyPriceRows(edit: Edit | null, keepId: string | null): Edit | null {
  if (!edit) return null;
  const emptyIds = edit.newIds.filter((id) => id !== keepId
    && edit.pricing.prices.some((row) => row.id === id && !row.label.trim()));
  if (!emptyIds.length) return edit;
  return { ...edit, newIds: edit.newIds.filter((id) => !emptyIds.includes(id)),
    pricing: { ...edit.pricing, prices: edit.pricing.prices.filter(({ id }) => !emptyIds.includes(id)) } };
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  content: { gap: space.xs },
  intro: { gap: space.md },
  photo: { width: '100%', height: 120, borderRadius: radius.lg, backgroundColor: color.photo },
  caption: { ...type.small, textAlign: 'center', marginBottom: space.sm },
  table: { marginHorizontal: -space.xl, borderTopColor: color.line, borderTopWidth: StyleSheet.hairlineWidth },
  undoPrice: { paddingHorizontal: space.xl },
  plus: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  dismissArea: { minHeight: TARGET },
  actions: { gap: space.sm },
});
