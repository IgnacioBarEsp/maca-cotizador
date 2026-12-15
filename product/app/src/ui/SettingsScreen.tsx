import { randomUUID } from 'expo-crypto';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View, type ScrollView } from 'react-native';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import { MAX_PRICES, priceNameKey, realPercentLabels, type WorkshopPrice, type WorkshopPricing } from '../../../shared/src/domain/workshop-pricing';
import { changesPricing } from '../../../shared/src/protocol/types';
import { saveFactors } from '../catalog/repository';
import { pricingTutorialMarks, pricingTutorialOn } from '../shell/firstRun';
import type { SessionApi } from '../shell/useSession';
import { promoDraftLabel } from '../specialDates/dates';
import { Icon } from './art';
import { failedChangeNotice } from './deviceNotices';
import { ActionRow, ActionRows, BackBar, Body, Button, ChevronRow, Loading, Notice, Screen, Tap, Title, useBack, useReducedMotion } from './kit';
import { beyondPreview, previewRows } from './longList';
import { PriceCalculator } from './PriceCalculator';
import { PriceEditor } from './PriceEditor';
import { PriceRuler } from './PriceRuler';
import { baseFirst, compilePriceDraft, failedPricingDraft, invalidPricingPriceNames, priceName, pricingMoney, proposedPricing, repeatedPercentPriceNotice, withPriceBack, type PriceDraft } from './pricingPreview';
import { color, radius, space, TARGET, type } from './theme';
import { pricingExamples, tutorialReleaseLine, tutorialTapLine } from './pricingTutorial';
import { useTextScale } from './textScale';
import { UndoLine, useControlFocus } from './UndoLine';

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

export function SettingsScreen({ api, onDone, active = true, preparedPromo = null, onConsumePreparedPromo, onDirtyChange,
  tutorialReplay = false, onTutorialEnd }: {
  api: SessionApi;
  onDone: () => void;
  active?: boolean;
  preparedPromo?: { key: string; name: string } | null;
  onConsumePreparedPromo?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  /** #352 (P-39): opened from Ayuda › «Cómo sale el precio». */
  tutorialReplay?: boolean;
  onTutorialEnd?: () => void;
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
  const discardedAt = useRef(0);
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
  // #352 (P-39): her own bouquet is the example; «Cambiar» lists up to five, the most recently quoted first.
  const [exampleId, setExampleId] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const examples = catalog && compiled ? pricingExamples(catalog, compiled.prices, api.quoteData?.quotes ?? []) : [];
  const example = examples.find(({ model }) => model.id === exampleId) ?? examples[0] ?? null;
  const large = useTextScale() >= 1.3;
  const [tutorialLine, setTutorialLine] = useState<{ text: string; released: boolean } | null>(null);
  const [released, setReleased] = useState(0);
  const [tutorialClosed, setTutorialClosed] = useState(false);
  const pendingReview = !!saved && (api.conflicts.some((conflict) => proposedPricing(conflict, saved))
    || api.failed.some(({ op }) => changesPricing(op.entity, op.fields)));
  const tutorialEditable = !!catalog?.settingsEditable && sessionVisible;
  const tutorialOn = !tutorialClosed && pricingTutorialOn({ seen: api.pricingTutorialSeen, replay: tutorialReplay,
    editable: tutorialEditable, firstTipPending: api.firstTip, pendingReview });
  const selected = pricing?.prices.find(({ id }) => selectedId === id);
  const ordered = [...(pricing?.prices ?? [])].sort(baseFirst);
  const hiddenSelection = !expanded && beyondPreview(ordered, selectedId) ? selectedId : null;
  const shown = previewRows(ordered, expanded || !!hiddenSelection);
  // V5: a row shows the name it will be saved with, so «Al N %» follows its multiplier live.
  const liveLabels = new Map(realPercentLabels(pricing?.prices ?? []).map(({ id, label }) => [id, label]));
  const liveName = (price: WorkshopPrice) => priceName({ ...price, label: liveLabels.get(price.id) ?? price.label });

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
      // The row lands flush under «‹ Ajustes»: with the screen's 20 px above it, the end of the caption showed cut at the
      // seam at 200 % (P-39 round 2, Minor).
      scroll.current?.scrollTo({ y: y + space.xl, animated: false });
      if (reveal.flash) setFlashId(reveal.id);
      setReveal((current) => current === reveal ? null : current);
    }, () => {});
  }, [reveal]);

  useEffect(() => { if (tutorialReplay) setTutorialClosed(false); }, [tutorialReplay]);
  useEffect(() => { if (!active && tutorialReplay) onTutorialEnd?.(); }, [active, tutorialReplay, onTutorialEnd]);
  // The line is written when she touches a row and when she lets go of the ruler, never while she slides: the live region
  // speaks those two moments only, and the focus never moves (TalkBack keeps the ruler).
  const tutorialRow = (id: string) => {
    const row = pricing?.prices.find((price) => price.id === id);
    const base = pricing?.prices.find((price) => price.isBase);
    const cents = (price: WorkshopPrice) => example?.totals.references.find(({ factorId }) => factorId === price.id)?.priceCents;
    if (!row || !base || !example || cents(row) === undefined || cents(base) === undefined) return null;
    return { row: { isBase: row.isBase, multiplier: row.multiplier, priceCents: cents(row)! },
      base: { isBase: true, multiplier: base.multiplier, priceCents: cents(base)! }, costCents: example.totals.costCents };
  };
  const latestRow = useRef(tutorialRow);
  latestRow.current = tutorialRow;
  useEffect(() => {
    const data = tutorialOn && selectedId ? latestRow.current(selectedId) : null;
    setTutorialLine(data ? { text: tutorialTapLine({ ...data, editable: tutorialEditable }), released: false } : null);
  }, [selectedId, tutorialOn, tutorialEditable, example?.model.id]);
  useEffect(() => {
    if (!released) return;
    const data = tutorialOn && selectedId ? latestRow.current(selectedId) : null;
    if (data) setTutorialLine({ text: tutorialReleaseLine(data), released: true });
  }, [released]);

  function understood() {
    if (pricingTutorialMarks({ replay: tutorialReplay, editable: tutorialEditable })) api.finishPricingTutorial();
    setTutorialClosed(true);
    setTutorialLine(null);
    onTutorialEnd?.();
  }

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
    discardedAt.current = 0;
    setSelectedId(id);
    if (id) {
      setFlashId(null);
      if (!expanded) revealPrice(ordered, id);
      // At 200 % the chosen block (row, line and ruler) goes up so the three fit together; instant, so Reduced too.
      if (large && !beyondPreview(ordered, id)) setReveal({ id });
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
  const readable = !validateRecord('setting', { ...SEED_SETTINGS, pricingMode: compiled.mode, factors: JSON.stringify(compiled.prices) });
  // Two «Al N %» on one multiplier would keep contradictory names (revisión #402, punto 9): she fixes one before saving.
  const repeated = edit ? repeatedPercentPriceNotice(compiled) : null;
  const valid = readable && !repeated;
  const changed = !!edit && hasPriceChanges(edit, compiled);
  const incomplete = !!edit?.newIds.some((id) => pricing.prices.some((row) => row.id === id && !row.label.trim()));
  const invalidNames = edit && !readable && !incomplete ? invalidPricingPriceNames(compiled) : [];

  function patch(update: (draft: Edit) => Edit) {
    setEdit((current) => update(current ?? makeEdit(savedPrices, beforeEdit)));
    setNotice('');
    api.setMessage('');
  }

  function changePrice(id: string, fields: Pick<WorkshopPrice, 'label'> | Pick<WorkshopPrice, 'multiplier'>) {
    const row = (edit?.pricing ?? savedPrices).prices.find((price) => price.id === id);
    if (!row || ('label' in fields ? row.label === fields.label : row.multiplier === fields.multiplier)) return;
    // A real edit in between: the next press is hers, not the second half of a double tap (#358), so it is never dropped.
    settledAt.current = 0;
    discardedAt.current = 0;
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
    // Another action in between means the next press on «Deshacer» is no longer the second half of a double tap. #352
    discardedAt.current = 0;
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
    // The chosen block (row, line and ruler) closes, so «Deshacer» can land under the same pointer: its click waits. #352
    discardedAt.current = Date.now();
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
    if (!discarded || Date.now() - discardedAt.current < 600) return;
    setEdit(discarded.edit);
    setTouched(discarded.touched);
    setRemoved(discarded.removed);
    setNotice(discarded.notice);
    setDiscarded(null);
    // «Descartar cambios» comes back under the same pointer: a double tap on «Deshacer» must not discard again (#358).
    settledAt.current = Date.now();
    focus('discard');
  }

  function undo() {
    if (!removed || !pricing || pricing.prices.length >= MAX_PRICES) return;
    // «Deshacer» is her own press: the guard of «Quitar» no longer covers the next one.
    settledAt.current = 0;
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
    editable={editable} vibration={api.preferences.vibration} tutorialBase={tutorialOn ? priceName(base) : undefined}
    onBack={back} onAdd={addCalculatedPrice} />;

  return <View style={styles.flex}>
    <BackBar label="Ajustes" onPress={onDone} />
    <Screen scrollRef={scroll}>
      <View ref={content} collapsable={false} style={styles.content}>
        <Pressable accessible={false} focusable={false} onPress={selected ? () => select(null) : undefined} style={styles.intro}>
          <Title>Precios y descuentos</Title>
          {example && (catalog.settingsEditable ? <View style={styles.captionLine}>
            <Text style={[styles.caption, styles.captionText]}>Con tu ramo «{example.model.name}» · te cuesta {pricingMoney(example.totals.costCents)}</Text>
            {examples.length > 1 && <Tap instant style={styles.change} accessibilityLabel={picking ? 'Listo, cerrar tus ramos' : 'Cambiar el ramo del ejemplo'}
              expanded={picking} onPress={() => setPicking((open) => !open)}>
              <Text style={styles.changeLabel}>{picking ? 'Listo' : 'Cambiar'}</Text>
            </Tap>}
          </View> : <Text style={styles.caption}>Ramo de demostración · te cuesta {pricingMoney(example.totals.costCents)}</Text>)}
        </Pressable>
        {picking && <View style={styles.pick}>
          {examples.map(({ model, totals }) => {
            const chosen = model.id === example?.model.id;
            return <Tap key={model.id} instant style={styles.pickRow} accessibilityRole="radio" checked={chosen}
              accessibilityLabel={`${model.name}, te cuesta ${pricingMoney(totals.costCents)}`} onPress={() => setExampleId(model.id)}>
              <Text style={[type.body, chosen && styles.pickChosen]}>{model.name} · {pricingMoney(totals.costCents)}</Text>
              {chosen && <Icon name="check" size={16} tint={color.ink} />}
            </Tap>;
          })}
        </View>}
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
              <PriceEditor name={liveName(price)} multiplier={price.multiplier}
                price={example?.totals.references.find(({ factorId }) => factorId === price.id)?.priceCents}
                cost={example?.totals.costCents} promo={price.isPromo} editable={editable}
                selected={(editable || tutorialOn) && selectedId === price.id} focusRequest={focusRequest}
                flash={sessionVisible && flashId === price.id && !selectedId} reduced={reduced}
                faint={!!edit?.newIds.includes(price.id) && !touched.includes(price.id)}
                onSelect={() => select(selectedId === price.id ? null : price.id)}
                onEditName={() => select(price.id, true)} onName={(label) => changePrice(price.id, { label })}
                onRemove={price.isBase || !editable ? undefined : () => removePrice(price)}
                selectable={editable || tutorialOn}>
              {selectedId === price.id && (editable || tutorialOn) && <View style={styles.chosen}>
                {tutorialOn && tutorialLine && <View style={styles.explain}>
                  <Text style={type.body} accessibilityLiveRegion="polite" aria-live="polite">{tutorialLine.text}</Text>
                  {(tutorialLine.released || !tutorialEditable) && <Tap instant style={styles.understood} onPress={understood}>
                    <Text style={styles.understoodLabel}>Entendido</Text>
                  </Tap>}
                </View>}
                {editable && <PriceRuler priceId={price.id} name={liveName(price)} value={price.multiplier}
                  reduced={reduced} vibration={api.preferences.vibration}
                  onTouch={() => setTouched((ids) => ids.includes(price.id) ? ids : [...ids, price.id])}
                  onChange={(multiplier) => changePrice(price.id, { multiplier })}
                  onRelease={() => setReleased((count) => count + 1)}
                  onRemove={price.isBase ? undefined : () => removePrice(price)} />}
              </View>}
              </PriceEditor>
            </View>
          </Fragment>))}
          {removedAt >= shown.rows.length && undoRemoved}
        </View>
        {shown.collapsed && <ChevronRow label={`Ver tus ${ordered.length} precios`} expanded={false} onPress={() => setExpanded(true)} />}
        {editable && pricing.prices.length < MAX_PRICES && <Tap instant accessibilityLabel="Agregar precio" style={styles.plus} onPress={addPrice}>
          <Icon name="plus" size={18} tint={color.ink} />
          <Text style={type.strong}>Agregar precio</Text>
        </Tap>}
        {invalidNames.length > 0 && <Notice tone="error">Revisa el precio de {invalidNames.join(', ')}.</Notice>}
        {repeated && <Notice tone="error">{repeated}</Notice>}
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
          // The block of «Guardar precios» and «Descartar cambios» closes on discarding, so this row rises under the same
          // pointer: the second click of a double click must not open the calculator (#380 review). Same window as #358.
          if (Date.now() - discardedAt.current < 600) return;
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
  // P-39 round 2: on the screen's left edge, with «Cambiar» or «Listo» at the right of the same line (ronda1-b1).
  caption: { ...type.small, marginBottom: space.sm },
  captionLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: space.sm },
  captionText: { marginBottom: 0, flexShrink: 1 },
  change: { minHeight: TARGET, minWidth: TARGET, justifyContent: 'center', alignItems: 'center' },
  changeLabel: { ...type.strong, color: color.blue },
  pick: { marginTop: -space.xs },
  pickRow: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  pickChosen: { color: color.ink },
  // The line lives inside the chosen row, in its cream gold, between the row and the ruler: no edge and no bold (P-39).
  chosen: { paddingBottom: space.sm, gap: space.xs },
  // With the block's own 4 px, 8 px of air before the ruler, so a tap on «Entendido» never lands on the slider (P-39 round 2).
  explain: { gap: 0, marginBottom: space.xs },
  understood: { minHeight: TARGET, minWidth: TARGET, alignSelf: 'flex-start', justifyContent: 'center' },
  // On priceSelected blue gives 4.34:1; ink gives 7.35:1 (INFORME-GEMINI-387, Major 3).
  understoodLabel: { ...type.strong, color: color.ink },
  table: { marginHorizontal: -space.xl, borderTopColor: color.line, borderTopWidth: StyleSheet.hairlineWidth },
  undoPrice: { paddingHorizontal: space.xl },
  plus: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  dismissArea: { minHeight: TARGET },
  actions: { gap: space.sm },
});
