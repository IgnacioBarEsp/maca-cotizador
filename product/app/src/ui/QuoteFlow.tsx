import { Pencil } from 'lucide-react-native';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, AppState, findNodeHandle, Platform, ScrollView, StyleSheet, Text, View, type TextInput } from 'react-native';
import { LIST_MAX_ITEMS, SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { PricingRangeError } from '../../../shared/src/domain/pricing';
import { FINAL_REASONS, lineFromMaterial, reasonRequired } from '../../../shared/src/domain/quote';
import { LocalWriteScopeError } from '../../../shared/src/protocol/engine';
import { formatMoney, moneyInput, parseMoney, parseQuoteQuantity, stepQuantity } from '../catalog/format';
import type { MaterialRecord, ModelRecord } from '../catalog/repository';
import { quoteTitleForClient, removeQuoteLine, restoreQuoteLine, type RemovedQuoteLine } from '../quote/actions';
import {
  changedPriceSuggestion, createQuoteAutosave, scratchCardList, discardDraft, draftPricesChanged, draftStaleLines, editDraft,
  repriceDraft, resizeDraft, saveDraft, selectQuoteReference, toggleSeasonPrices, useSuggestedPrice,
  type QuoteDraft, type QuoteRecord,
} from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { useBack } from './kit';
import { quoteStaleNotice } from './pricingPreview';
import {
  AddLineButton, AdjustmentLine, BudgetLine, EditorNotice, EditorProblem, MaterialList, PriceSummary, ReasonChoice, RecipeHeader, RecipeLine, SeasonRow,
  SizeChoice, TariffChips,
} from './quoteEditorParts';
import { quantityStep, seasonAvailable, tariffChips, tariffName, type MaterialLine } from './quoteEditorView';
import { EDITOR_SCHEME } from './quoteScheme';
import { QuoteShareScreen } from './QuoteShareScreen';
import { sheetFocusMemory } from './sheetFocus';
import { ActionFooter } from './system/ActionFooter';
import { AmountField } from './system/AmountField';
import { SystemSheet } from './system/BottomSheet';
import { SystemButton } from './system/Button';
import { IconButton } from './system/IconButton';
import { Paper } from './system/Paper';
import { PhotoFrame } from './system/PhotoCard';
import { SystemProvider, useSystem } from './system/SystemProvider';
import { SystemField } from './system/TextField';
import { ToastProvider, toastCopyFits, useToast } from './system/Toast';
import { TopBar } from './system/TopBar';
import { spacing } from './system/tokens';
import { useCounted } from './system/useCounted';
import { TITLE_MAX_SCALE } from './textScale';
import { useImageSource } from './useImage';

const REASONS = ['', ...FINAL_REASONS, 'Otro'] as const;
const QUOTE_CALCULATION_PROBLEM = 'No pude preparar esta cotización. Revisa el aviso y vuelve a intentar.';
type Reason = (typeof REASONS)[number];
/** Las hojas del editor: precio, nombre, agregar, cambiar la línea N y descartar. */
type EditorSheet = 'price' | 'name' | 'add' | 'discard' | number;
type EditorFocus = 'back' | 'name' | 'price' | 'add' | `quantity-${number}` | `change-${number}`;
const REASON_NAMES: Record<Reason, string> = {
  '': 'Sin motivo',
  'Cliente recurrente': 'Cliente recurrente',
  'Ramo sencillo': 'Ramo sencillo',
  'Flor de temporada barata': 'Flor de temporada barata',
  Otro: 'Otro',
};

export { EDITOR_SCHEME };


/**
 * The list of flowers the florist wrote for the card of a «Ramo especial», by quote, while the app is open: leaving the
 * editor for the list behind it and coming back keeps it (revisión nube #49, m3). Once sent, the quote stores it.
 */
const writtenLists = new Map<string, { key: string; text: string }>();

/** The draft the editor left saved: enough for the list behind it to reopen the same one (#49). */
export type SavedDraft = Pick<QuoteRecord, 'id' | 'lines'>;

export function scratchDraftChanged(draft: QuoteDraft, saved: QuoteRecord | undefined): boolean {
  return draft.entry === 'cero' && !!saved && JSON.stringify(draft.lines) !== JSON.stringify(saved.lines);
}

/** Pasos 5 y 6: la tarjeta que recibe la clienta y, ya enviada, lo que contestó. */
export function QuoteReview({ api, quote, ...actions }: {
  api: SessionApi; quote: QuoteRecord; backLabel: string; onBack: () => void;
  onAdjust: (quote: QuoteRecord) => void; onClient: (quote: QuoteRecord) => void; onSent: () => void;
  onVersion: (quote: QuoteRecord) => void; onConvert: (quote: QuoteRecord) => void; onOrder: (id: string) => void;
}) {
  const [updated, setUpdated] = useState<QuoteRecord | null>(null);
  const [, setListWritten] = useState(0);
  const { onAdjust, onClient, onSent, onConvert, ...rest } = actions;
  const current = api.quoteData?.quotes.find(({ id }) => id === quote.id) ?? updated ?? quote;
  const model = api.catalog?.models.find(({ id }) => id === current.modelId);
  // A «Ramo especial» has no bouquet to describe it: its card carries the list of flowers, which the florist can change
  // before sending (#49). A change to the flowers in the editor writes the list again.
  const scratch = current.entry === 'cero' && !model;
  const listKey = JSON.stringify(current.lines);
  const writtenList = writtenLists.get(current.id);
  const cardList = scratch ? (writtenList?.key === listKey ? writtenList.text : scratchCardList(current.lines)) : null;
  const writeList = (text: string) => {
    writtenLists.set(current.id, { key: listKey, text });
    setListWritten((count) => count + 1);
  };
  return (
    <QuoteShareScreen {...rest} api={api} quote={current} description={scratch ? cardList : model?.description}
      onChangeDescription={scratch ? writeList : undefined} photoKey={model?.photoKey}
      onUpdated={(next) => { setUpdated(next); if (next.status !== 'borrador') onSent(); }}
      onAdjust={() => onAdjust(current)} onClient={() => onClient(current)} onConvert={() => onConvert(current)} />
  );
}

export interface QuoteEditorProps {
  api: SessionApi; initial: QuoteDraft; backLabel: string;
  /** With the draft left saved, so the list behind can reopen it and not start another (#49); null if discarded. */
  onBack: (saved?: SavedDraft | null) => void;
  /** «Continuar», con todo guardado. */
  onNext: (quote: QuoteRecord) => void;
}

/** Paso 3: la foto, la receta y, en su hoja, el precio. */
export function QuoteEditor(props: QuoteEditorProps) {
  const model = props.api.catalog?.models.find(({ id }) => id === props.initial.modelId);
  return (
    <SystemProvider scheme={EDITOR_SCHEME}>
      <EditorPage><DraftEditor {...props} model={model} /></EditorPage>
    </SystemProvider>
  );
}

function EditorPage({ children }: { children: ReactNode }) {
  return <Paper style={styles.page}><ToastProvider>{children}</ToastProvider></Paper>;
}

function DraftEditor({ api, initial, model, backLabel, onBack, onNext }: QuoteEditorProps & { model?: ModelRecord }) {
  const { c, t, reduced } = useSystem();
  const toast = useToast();
  const [draft, setDraft] = useState(initial);
  const draftRef = useRef(initial);
  const reopenedChanged = useRef(scratchDraftChanged(initial, api.quoteData?.quotes.find((quote) => quote.id === initial.id)));
  const [enteredTitle, setEnteredTitle] = useState<string | null>(null);
  const title = enteredTitle ?? draft.title;
  const [enteredAmount, setEnteredAmount] = useState<string | null>(null);
  const amount = enteredAmount ?? moneyInput(draft.finalPriceCents);
  const [reason, setReason] = useState<Reason>(() => {
    const initialReason = initial.finalReason ?? '';
    return REASONS.find((option) => option === initialReason) ?? 'Otro';
  });
  const [otherReason, setOtherReason] = useState(() => initial.finalReason && !REASONS.includes(initial.finalReason as Reason) ? initial.finalReason : '');
  const [quantities, setQuantities] = useState<Record<number, string>>({});
  const [problem, setProblem] = useState('');
  const [showChecks, setShowChecks] = useState(false);
  const [canLeave, setCanLeave] = useState(false);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [sheet, setSheet] = useState<EditorSheet | null>(null);
  const [materialQuery, setMaterialQuery] = useState('');
  const confirmOpen = useRef(false);
  const sheetOpener = useRef<EditorFocus | null>(null);
  const controls = useRef(new Map<EditorFocus, View | TextInput>()).current;
  const [focusRequest, setFocusRequest] = useState<{ target: EditorFocus } | null>(null);
  const focus = useCallback((target: EditorFocus) => setFocusRequest({ target }), []);
  const control = (target: EditorFocus) => (node: View | TextInput | null) => {
    if (node) controls.set(target, node);
    else controls.delete(target);
  };
  useLayoutEffect(() => {
    if (!focusRequest) return;
    const node = controls.get(focusRequest.target) ?? controls.get('add');
    if (!node) return;
    node.focus();
    if (Platform.OS !== 'web') {
      const tag = findNodeHandle(node);
      if (tag !== null) AccessibilityInfo.setAccessibilityFocus(tag);
    }
  }, [controls, focusRequest]);
  const { uri: image, pending: imagePending } = useImageSource(api, model?.photoKey);
  const materials = api.catalog?.materials ?? [];
  const dataScope = useRef(api.session?.dataScope).current;
  const change = useRef(api.change);
  change.current = api.change;
  const autosave = useMemo(() => createQuoteAutosave(
    async (editing: QuoteDraft) => {
      const result = await change.current((deps) => saveDraft(deps, editing), dataScope);
      if (!result) throw new Error('No pude guardar la cotización. Revisa el aviso y vuelve a intentar.');
      return result;
    }, {
      onSaved: () => setCanLeave(false),
      onError: (error) => setProblem(error instanceof Error ? error.message : 'No pude guardar la cotización.'),
    },
  ), [dataScope]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active' && !busyRef.current) void autosave.flush().catch(() => {});
    });
    return () => subscription.remove();
  }, [autosave]);

  const update = (calculate: (current: QuoteDraft) => QuoteDraft): boolean => {
    if (busyRef.current || confirmOpen.current) return false;
    const current = draftRef.current;
    let next: QuoteDraft;
    try {
      next = calculate(current);
    } catch (error) {
      if (!(error instanceof PricingRangeError)) throw error;
      setProblem(QUOTE_CALCULATION_PROBLEM);
      return false;
    }
    if (next !== current) {
      draftRef.current = next;
      setDraft(next);
      setCanLeave(false);
      setProblem('');
      autosave.change(next);
    }
    return true;
  };

  // A draft that already had its record and was not written again in this visit.
  const leftAsItWas = (): SavedDraft | undefined => initial.id ? { id: initial.id, lines: draftRef.current.lines } : undefined;
  const exit = async () => {
    if (busyRef.current || invalidQty) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const saved = await autosave.flush();
      onBack(saved ?? leftAsItWas());
    } catch {
      setCanLeave(true);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };
  const discard = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await autosave.discardPending(async (latest) => {
        if (!latest && initial.id === null) return;
        const discarded = await change.current((deps) => discardDraft(deps, latest ?? initial), dataScope);
        if (!discarded) throw new Error('No pude descartar este borrador.');
      });
      onBack(null);
    } catch (error) {
      if (error instanceof LocalWriteScopeError) {
        setCanLeave(true);
      } else {
        setProblem(error instanceof Error ? error.message : 'No pude descartar este borrador.');
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };
  function openSheet(next: EditorSheet, opener: EditorFocus) {
    if (busyRef.current || confirmOpen.current) return;
    sheetOpener.current = opener;
    if (next === 'add' || typeof next === 'number') setMaterialQuery('');
    setSheet(next);
  }
  // El foco se pide al cerrar y otra vez cuando la hoja ya se fue: en la web la ventana devuelve el foco a quien la abrió
  // al desmontarse, y el renglón cambiado ya es otro (R-07 de los recorridos de Edge).
  const focusAfterSheet = useRef(sheetFocusMemory<EditorFocus>()).current;
  // La hoja abierta en este render: `closeSheet` también se llama sin hoja (una cantidad inválida al enviar).
  const sheetNow = useRef(sheet);
  sheetNow.current = sheet;
  const closeSheet = useCallback((target = sheetOpener.current) => {
    setSheet(null);
    sheetOpener.current = null;
    focusAfterSheet.closing(target, sheetNow.current !== null);
    if (target !== null) focus(target);
  }, [focus]);
  const sheetClosed = useCallback(() => {
    const target = focusAfterSheet.closed();
    if (target !== null) focus(target);
  }, [focus]);

  const requiresReason = draft.finalPriceCents !== null && reasonRequired(draft.lines, draft.references, draft.finalPriceCents);
  const invalidIndex = draft.lines.findIndex((_, index) => quantities[index] !== undefined && parseQuoteQuantity(quantities[index]) === null);
  const invalidQty = invalidIndex !== -1;
  const revealInvalidQuantity = () => {
    setShowChecks(true);
    closeSheet(`quantity-${invalidIndex}`);
  };
  const keepEditing = () => {
    if (busyRef.current) return;
    confirmOpen.current = false;
    setSheet(null);
    autosave.resumePending();
    focusAfterSheet.forget();
    focus('back');
  };
  const back = () => {
    if (busyRef.current) return;
    if (confirmOpen.current) { keepEditing(); return; }
    if (sheet !== null) { closeSheet(); return; }
    if (invalidQty) { revealInvalidQuantity(); return; }
    if (draftRef.current === initial && title === initial.title) {
      // #49: a draft reopened with a new flower list saves that list on the way back; untouched, it just leaves.
      if (reopenedChanged.current) { autosave.change(draftRef.current); void exit(); return; }
      onBack(leftAsItWas());
      return;
    }
    confirmOpen.current = true;
    sheetOpener.current = 'back';
    setSheet('discard');
  };
  useBack(back, api.phase === 'lista');
  const invalidPrice = parseMoney(amount) === null;
  const invalidTitle = quoteTitleForClient(title) === null;
  const invalidReason = requiresReason && !draft.finalReason?.trim();
  const mainReference = draft.references[0];
  const suggestedPrice = changedPriceSuggestion(draft);
  const stale = draftStaleLines(draft, materials);
  const pricesChanged = api.catalog !== null && draftPricesChanged(draft, api.catalog.factors, api.catalog.pricing.mode);
  const goOn = async () => {
    setShowChecks(true);
    if (busyRef.current || confirmOpen.current) return;
    if (invalidQty) { revealInvalidQuantity(); return; }
    if (invalidPrice || invalidReason) { openSheet('price', 'price'); return; }
    if (invalidTitle) { openSheet('name', 'name'); return; }
    busyRef.current = true;
    setBusy(true);
    try {
      autosave.change(draftRef.current);
      const ready = await autosave.flush();
      if (ready) onNext(ready);
    } catch (error) {
      if (!(error instanceof LocalWriteScopeError)) setProblem(QUOTE_CALCULATION_PROBLEM);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const chooseReason = (next: Reason) => {
    if (next === reason) return;
    if (!update((current) => editDraft(current, { finalReason: next === 'Otro' ? otherReason.trim() || null : next || null }))) return;
    setReason(next);
  };
  const replaceAt = (index: number, replacement: QuoteDraft['lines'][number]) =>
    update((current) => editDraft(current, { lines: current.lines.map((line, i) => i === index ? replacement : line) }));
  const undoRemoval = (entry: RemovedQuoteLine) => {
    const current = draftRef.current;
    const lines = restoreQuoteLine(current.lines, entry);
    if (lines === current.lines || !update(() => editDraft(current, { lines }))) return;
    setQuantities({});
    focus(`quantity-${Math.min(entry.index, lines.length - 1)}`);
  };
  // «−» desde un paso quita la línea; el aviso dice cuál y la devuelve a su lugar con «Deshacer» durante 5 s (P-03).
  const removeLine = (index: number) => {
    if (busyRef.current || confirmOpen.current) return;
    const current = draftRef.current;
    const removed = removeQuoteLine(current.lines, index);
    if (!removed || !update(() => editDraft(current, { lines: current.lines.filter((_, i) => i !== index) }))) return;
    setQuantities({});
    const name = removed.line.type === 'material' ? removed.line.name : removed.line.label;
    const said = `Quitaste ${name}`;
    toast.show({ text: toastCopyFits(said) ? said : 'Quitaste una línea de la receta', onUndo: () => undoRemoval(removed) });
    const left = current.lines.length - 1;
    focus(left > 0 ? `quantity-${Math.min(index, left - 1)}` : 'add');
  };
  const stepLine = (index: number, line: MaterialLine, value: number) => {
    const direction = value > Number(line.qty) ? 1 : -1;
    const next = stepQuantity(quantities[index] ?? line.qty, quantityStep(line), direction);
    if (next === null) { removeLine(index); return; }
    if (replaceAt(index, { ...line, qty: next })) setQuantities(({ [index]: _typed, ...rest }) => rest);
  };
  const typeLine = (index: number, line: MaterialLine, text: string) => {
    if (busyRef.current || confirmOpen.current) return;
    const qty = parseQuoteQuantity(text);
    if (qty !== null && qty !== line.qty && !replaceAt(index, { ...line, qty })) return;
    setQuantities((all) => ({ ...all, [index]: text }));
  };
  const canAddLine = draft.lines.length < LIST_MAX_ITEMS;
  const inRecipe = new Set(draft.lines.flatMap((line) => line.type === 'material' ? [line.materialId] : []));
  const pickMaterial = (item: MaterialRecord) => {
    const current = draftRef.current;
    if (typeof sheet === 'number') {
      const old = current.lines[sheet];
      if (old?.type !== 'material' || !replaceAt(sheet, lineFromMaterial(item, old.measure, old.qty, current.useSeasonPrices, old.note))) return;
      setQuantities(({ [sheet]: _replaced, ...remaining }) => remaining);
      closeSheet(`change-${sheet}`);
      return;
    }
    // Lo que ya está en la receta suma un paso («+ 1»); lo nuevo entra al final con 1.
    const at = current.lines.findIndex((line) => line.type === 'material' && line.materialId === item.id);
    const existing = current.lines[at];
    if (existing?.type === 'material') {
      const next = stepQuantity(existing.qty, quantityStep(existing), 1);
      if (next === null || !replaceAt(at, { ...existing, qty: next })) return;
      closeSheet(`quantity-${at}`);
      return;
    }
    if (!canAddLine || !update(() => editDraft(current, { lines: [...current.lines, lineFromMaterial(item, 'unidad', '1', current.useSeasonPrices)] }))) return;
    closeSheet(`quantity-${current.lines.length}`);
  };
  const chooseSize = (variantId: string) => {
    if (!model) return;
    if (invalidQty) {
      revealInvalidQuantity();
      setProblem('Revisa la cantidad escrita (hasta 7 decimales) antes de cambiar de tamaño.');
      return;
    }
    try {
      if (update((current) => resizeDraft(current, variantId || null, model.variants))) setQuantities({});
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Revisa las cantidades antes de cambiar de tamaño.');
    }
  };
  const changeAmount = (text: string) => {
    if (busyRef.current || confirmOpen.current) return;
    setEnteredAmount(text);
    const finalPriceCents = parseMoney(text);
    if (finalPriceCents !== draftRef.current.finalPriceCents || draftRef.current.manualPriceReferenceCents === null) {
      update((current) => editDraft(current, { finalPriceCents }));
    }
  };

  const staleNotice = quoteStaleNotice(pricesChanged, stale.length);
  const counted = useCounted(draft.finalPriceCents, reduced);
  const priceError = amount.trim() !== '' && invalidPrice ? 'Escribe solo números en el precio.'
    : showChecks && invalidPrice ? 'Escribe el precio antes de continuar.' : null;
  const replacing = typeof sheet === 'number' ? draft.lines[sheet] : undefined;
  const replacingLine = replacing?.type === 'material' ? replacing : undefined;
  const sizeOptions = model && model.variants.length > 0
    ? [{ value: '', label: 'Original' }, ...model.variants.map((item) => ({ value: item.id, label: item.label }))] : null;

  const photo = (size: 'grande' | 'mini') => <PhotoFrame uri={image} pending={imagePending} size={size} style={size === 'grande' ? styles.hero : styles.noPhoto} />;
  const hasPhoto = image !== null || imagePending;

  return (
    <>
      <TopBar backLabel={backLabel} onBack={back} backRef={control('back')} />
      <ScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View testID="quote-editor" style={styles.body}>
          {hasPhoto ? photo('grande') : null}
          <View>
            <View style={styles.heading}>
              {!hasPhoto && draft.modelId ? photo('mini') : null}
              <Text accessibilityRole="header" maxFontSizeMultiplier={TITLE_MAX_SCALE} style={[t.cardTitle, styles.name, { color: c.ink }]}>{title}</Text>
              <IconButton icon={Pencil} label="Cambiar el nombre" controlRef={control('name')} disabled={busy} onPress={() => openSheet('name', 'name')} />
            </View>
            <BudgetLine draft={draft} />
          </View>
          {sizeOptions ? <SizeChoice options={sizeOptions} value={draft.variantId ?? ''} onChange={chooseSize} /> : null}
          {staleNotice ? (
            <EditorNotice text={staleNotice} action={{ label: 'Usar los precios de hoy', disabled: busy,
              onPress: () => { update((current) => repriceDraft(current, materials, undefined, api.catalog?.factors, api.catalog?.pricing.mode)); } }} />
          ) : null}
          {suggestedPrice !== null && mainReference ? (
            <EditorNotice text={`Con esta receta, el precio ${tariffName(mainReference)} es ${formatMoney(suggestedPrice)}.`}
              action={{ label: `Usar ${formatMoney(suggestedPrice)}`, disabled: busy, onPress: () => { setEnteredAmount(null); update(useSuggestedPrice); } }} />
          ) : null}
          {(problem || api.message) !== '' ? <EditorProblem>{problem || api.message}</EditorProblem> : null}
          <View>
            <RecipeHeader />
            {draft.lines.map((line, index) => line.type === 'material' ? (
              <RecipeLine key={`material-${index}-${line.materialId}`} line={line}
                text={quantities[index] ?? line.qty} invalid={quantities[index] !== undefined && parseQuoteQuantity(quantities[index]) === null}
                canRemove={draft.lines.length > 1} disabled={busy}
                inputRef={control(`quantity-${index}`)} changeRef={control(`change-${index}`)}
                onStep={(value) => stepLine(index, line, value)} onType={(text) => typeLine(index, line, text)}
                onChange={() => openSheet(index, `change-${index}`)} />
            ) : (
              <AdjustmentLine key={`adjustment-${index}`} label={line.label} amount={formatMoney(line.amountCents)} />
            ))}
            <AddLineButton controlRef={control('add')} disabled={busy || !canAddLine}
              reason={!canAddLine ? `La receta llegó a su tope de ${LIST_MAX_ITEMS} renglones.` : undefined} onPress={() => openSheet('add', 'add')} />
            {showChecks && invalidQty ? <EditorProblem>Escribe una cantidad mayor que cero (hasta 7 decimales) en cada línea.</EditorProblem> : null}
          </View>
        </View>
      </ScrollView>
      <ActionFooter figure={counted === null ? undefined : formatMoney(counted)} figureLabel={draft.finalPriceCents === null ? undefined : formatMoney(draft.finalPriceCents)} money="total"
        figureAction={{ label: draft.finalPriceCents === null ? 'Poner precio' : 'Cambiar precio', controlRef: control('price'), disabled: busy, onPress: () => openSheet('price', 'price') }}
        action={{ label: 'Continuar', busy, busyLabel: 'Guardando…', onPress: () => goOn() }} />

      <SystemSheet onClosed={sheetClosed} open={sheet === 'price'} title="Precio" onClose={() => closeSheet()}
        footer={<SystemButton label="Listo" disabled={invalidPrice || invalidReason} reason={invalidPrice ? 'Escribe el precio' : invalidReason ? 'Elige el motivo' : undefined} onPress={() => closeSheet()} />}>
        <TariffChips chips={tariffChips(draft)} disabled={busy}
          onChoose={(factorId) => { setEnteredAmount(null); update((current) => selectQuoteReference(current, factorId)); }} />
        <AmountField label="Otro precio" value={amount} error={priceError}
          onChangeText={changeAmount} onBlur={() => { if (!invalidPrice) setEnteredAmount(null); }} />
        <PriceSummary draft={draft} />
        {requiresReason ? (
          <ReasonChoice options={REASONS.slice(1)} names={REASON_NAMES} value={reason} onChange={chooseReason}
            other={reason === 'Otro' ? { text: otherReason, onChangeText: (text) => { setOtherReason(text); update((current) => editDraft(current, { finalReason: text.trim() || null })); } } : null}
            error={showChecks && invalidReason ? 'Elige un motivo para continuar.' : null} />
        ) : null}
        {seasonAvailable(draft.useSeasonPrices, materials) ? (
          <SeasonRow on={draft.useSeasonPrices} disabled={busy}
            onChange={(on) => { update((current) => current.useSeasonPrices === on ? current : toggleSeasonPrices(current, materials, on)); }} />
        ) : null}
      </SystemSheet>

      <SystemSheet onClosed={sheetClosed} open={sheet === 'name'} title="Nombre del ramo" onClose={() => closeSheet()}
        footer={<SystemButton label="Listo" disabled={invalidTitle} reason={invalidTitle ? 'Escribe el nombre del ramo' : undefined} onPress={() => closeSheet()} />}>
        <SystemField label="Nombre en la tarjeta" value={title} autoFocus error={invalidTitle ? `Escribe un nombre de hasta ${SHORT_TEXT_MAX} caracteres.` : null}
          onChangeText={(text) => {
            setEnteredTitle(text);
            const next = quoteTitleForClient(text);
            if (next !== null && next !== draftRef.current.title) update((current) => editDraft(current, { title: next }));
          }} />
      </SystemSheet>

      <SystemSheet onClosed={sheetClosed} open={sheet === 'add' || typeof sheet === 'number'} onClose={() => closeSheet()}
        title={replacingLine ? `Cambiar ${replacingLine.name}` : 'Agregar flor o insumo'}>
        <MaterialList materials={materials} query={materialQuery} onQuery={setMaterialQuery}
          replacing={replacingLine} alternatives={model?.recipe.find((item) => item.materialId === replacingLine?.materialId)?.alternatives ?? []}
          inRecipe={inRecipe} onPick={pickMaterial} />
      </SystemSheet>

      <SystemSheet onClosed={sheetClosed} open={sheet === 'discard'} title="¿Descartar este borrador?" dismissible={!busy} onClose={keepEditing}
        footer={(
          <View style={styles.sheetActions}>
            {!invalidQty ? <SystemButton label="Guardar borrador" busy={busy} busyLabel="Guardando…" onPress={() => exit()} /> : null}
            <SystemButton level="terciario" destructive label="Descartar" disabled={busy} onPress={() => discard()} />
            <SystemButton level="terciario" label="Seguir editando" disabled={busy} onPress={keepEditing} />
            {canLeave ? <SystemButton level="terciario" label="Salir sin guardar los últimos cambios" onPress={() => onBack()} /> : null}
          </View>
        )}>
        <Text style={[t.body, { color: c.meta }]}>Si lo descartas, la receta y el precio de esta cotización no se pueden recuperar.</Text>
        {problem !== '' ? <EditorProblem>{problem}</EditorProblem> : null}
      </SystemSheet>
    </>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  flex: { flex: 1 },
  content: { paddingTop: spacing.s4, paddingHorizontal: spacing.page, paddingBottom: spacing.s32 },
  body: { gap: spacing.s24 },
  hero: { maxWidth: 300, alignSelf: 'center' },
  noPhoto: { width: 72 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.s12 },
  name: { flex: 1, minWidth: 0 },
  sheetActions: { gap: spacing.s8 },
});
