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
  changedPriceSuggestion, createClientFromPicker, createQuoteAutosave, scratchCardList, discardDraft, draftFromRecord, draftPricesChanged, draftStaleLines, editDraft,
  repriceDraft, resizeDraft, saveDraft, selectQuoteReference, toggleSeasonPrices, useSuggestedPrice,
  type QuoteDraft, type QuoteRecord,
} from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { bouquetFor } from './art';
import { Photo, useBack } from './kit';
import { quoteStaleNotice } from './pricingPreview';
import {
  AddLineButton, AdjustmentLine, CounterBanner, EditorNotice, EditorProblem, EditorTopBar, IdentityCard, IdentityForm, MaterialList, PriceSummary,
  ReasonChoice, RecipeCard, RecipeHeader, RecipeLine, SeasonRow, SizeChoice, TariffChips,
} from './quoteEditorParts';
import { useCounterView } from './counterView';
import { counterSaleReason, editorFooter, manualPriceNote, recipeSubtotalCents, quantityStep, seasonAvailable, tariffChips, tariffName, type MaterialLine } from './quoteEditorView';
import { QuoteShareScreen } from './QuoteShareScreen';
import { ActionFooter } from './system/ActionFooter';
import { AmountField } from './system/AmountField';
import { SystemSheet } from './system/BottomSheet';
import { SystemButton } from './system/Button';
import { SystemProvider, useSystem, type SchemeChoice } from './system/SystemProvider';
import { qaScheme } from './system/vitrinaGate';
import { ToastProvider, toastCopyFits, useToast } from './system/Toast';
import { radii, spacing } from './system/tokens';
import { TITLE_MAX_SCALE } from './textScale';
import { useImageSource } from './useImage';

type ViewState = { kind: 'draft'; quote: QuoteDraft } | { kind: 'preview'; quote: QuoteRecord };
const REASONS = ['', ...FINAL_REASONS, 'Otro'] as const;
const QUOTE_CALCULATION_PROBLEM = 'No pude preparar esta cotización. Revisa el aviso y vuelve a intentar.';
type Reason = (typeof REASONS)[number];
/** Las hojas del editor: nombre y clienta, agregar, cambiar la línea N y descartar. */
type EditorSheet = 'identity' | 'add' | 'discard' | number;
type EditorFocus = 'back' | 'identity' | 'price' | 'add' | `quantity-${number}` | `change-${number}`;
const REASON_NAMES: Record<Reason, string> = {
  '': 'Sin motivo',
  'Cliente recurrente': 'Cliente recurrente',
  'Ramo sencillo': 'Ramo sencillo',
  'Flor de temporada barata': 'Flor de temporada barata',
  Otro: 'Otro',
};

/**
 * Día fijo hasta el lote 7 (orquestador, 15 dic): Noche se enciende para toda la app de una vez cuando el lote 7 monte
 * SystemProvider arriba. El editor ya está hecho solo con tokens, así que está listo para Noche; las capturas de Noche
 * usan `?tema=noche` en una exportación de QA (`qaScheme`), y la florista no llega a ese modo.
 */
export const EDITOR_SCHEME: SchemeChoice = qaScheme(
  typeof __DEV__ !== 'undefined' && __DEV__,
  process.env.EXPO_PUBLIC_VITRINA,
  Platform.OS === 'web' && typeof window !== 'undefined' && window.location ? window.location.search : '',
);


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

export function QuoteFlow({ api, initial, backLabel, onBack, sentBackLabel = backLabel, onSentBack = onBack, onConvert, onCounter, onOrder }: {
  api: SessionApi; initial: QuoteDraft | QuoteRecord; backLabel: string;
  /** With the draft left saved, so the list behind can reopen it and not start another (#49); null if discarded. */
  onBack: (saved?: SavedDraft | null) => void;
  /** Once the quote was sent, choosing a bouquet is over: going back leads to where the quote is followed up (P-06). */
  sentBackLabel?: string; onSentBack?: () => void;
  /** Both carry the quote, so coming back opens this card and not the draft it started from (P-06). */
  onConvert: (quote: QuoteRecord) => void; onCounter: (draft: QuoteDraft) => void; onOrder: (id: string, quote: QuoteRecord) => void;
}) {
  const [screen, setScreen] = useState<ViewState>(() => 'base' in initial
    ? { kind: 'draft', quote: initial }
    : { kind: 'preview', quote: initial });
  const [wasSent, setWasSent] = useState(initial.status !== 'borrador');
  const [, setListWritten] = useState(0);
  const exit = wasSent ? { label: sentBackLabel, go: onSentBack } : { label: backLabel, go: onBack };
  const model = api.catalog?.models.find((item) => item.id === screen.quote.modelId);
  if (screen.kind === 'draft') {
    return <DraftEditorPage api={api} initial={screen.quote} model={model} backLabel={exit.label} onBack={exit.go} onCounter={onCounter} onPreview={(quote) => setScreen({ kind: 'preview', quote })} />;
  }
  const current = api.quoteData?.quotes.find((quote) => quote.id === screen.quote.id) ?? screen.quote;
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
  const edit = () => {
    if (current.status === 'borrador') setScreen({ kind: 'draft', quote: draftFromRecord(current) });
    else exit.go();
  };
  return (
    <QuoteShareScreen
      api={api}
      quote={current}
      description={scratch ? cardList : model?.description}
      onChangeDescription={scratch ? writeList : undefined}
      photoKey={model?.photoKey}
      backLabel={current.status === 'borrador' ? 'Ajustar la cotización' : exit.label}
      onBack={edit}
      onUpdated={(quote) => {
        if (quote.status !== 'borrador') setWasSent(true);
        setScreen({ kind: 'preview', quote });
      }}
      onVersion={(quote) => setScreen({ kind: 'draft', quote: draftFromRecord(quote) })}
      onConvert={() => onConvert(current)}
      onOrder={(id) => onOrder(id, current)}
    />
  );
}

type EditorProps = {
  api: SessionApi; initial: QuoteDraft; model?: ModelRecord; backLabel: string; onBack: (saved?: SavedDraft | null) => void; onPreview: (quote: QuoteRecord) => void;
  onCounter: (draft: QuoteDraft) => void;
};

/** P-50: el editor sobre el sistema base, con su tema y su aviso con «Deshacer». */
function DraftEditorPage(props: EditorProps) {
  return (
    <SystemProvider scheme={EDITOR_SCHEME}>
      <EditorPage><DraftEditor {...props} /></EditorPage>
    </SystemProvider>
  );
}

function EditorPage({ children }: { children: ReactNode }) {
  const { c } = useSystem();
  return <View style={[styles.page, { backgroundColor: c.bg }]}><ToastProvider>{children}</ToastProvider></View>;
}

function DraftEditor({ api, initial, model, backLabel, onBack, onPreview, onCounter }: EditorProps) {
  const { c, t } = useSystem();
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
  // Vista de mostrador (P-50): oculta costo, ganancia, tarifas y temporada para enseñar la pantalla a la clienta.
  const [counter, setCounter] = useCounterView();
  const [sheet, setSheet] = useState<EditorSheet | null>(null);
  const [materialQuery, setMaterialQuery] = useState('');
  const [clientQuery, setClientQuery] = useState('');
  const [creatingClient, setCreatingClient] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const clientWriting = useRef(false);
  const continueAfterClient = useRef(false);
  const confirmOpen = useRef(false);
  const sheetOpener = useRef<EditorFocus | null>(null);
  const controls = useRef(new Map<EditorFocus, View | TextInput>()).current;
  const [focusRequest, setFocusRequest] = useState<{ target: EditorFocus } | null>(null);
  const focus = useCallback((target: EditorFocus) => setFocusRequest({ target }), []);
  const control = (target: EditorFocus) => (node: View | TextInput | null) => {
    if (node) controls.set(target, node);
    else controls.delete(target);
  };
  const editorDisabled = busy || creatingClient;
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
  const clients = api.quoteData?.clients ?? [];
  const client = clients.find((item) => item.id === draft.clientId);
  const depositPercent = api.quoteData?.depositPercent ?? 0;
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
    if (busyRef.current || clientWriting.current || confirmOpen.current) return false;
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
      continueAfterClient.current = false;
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
    if (clientWriting.current || busyRef.current || confirmOpen.current) return;
    continueAfterClient.current = false;
    sheetOpener.current = opener;
    if (next === 'add' || typeof next === 'number') setMaterialQuery('');
    if (next === 'identity') { setClientQuery(''); setClientError(null); }
    setSheet(next);
  }
  // El foco se pide al cerrar y otra vez cuando la hoja ya se fue: en la web la ventana devuelve el foco a quien la abrió
  // al desmontarse, y el renglón cambiado ya es otro (R-07 de los recorridos de Edge).
  const focusAfterSheet = useRef<EditorFocus | null>(null);
  const closeSheet = useCallback((target = sheetOpener.current) => {
    setSheet(null);
    continueAfterClient.current = false;
    sheetOpener.current = null;
    focusAfterSheet.current = target;
    if (target !== null) focus(target);
  }, [focus]);
  const sheetClosed = useCallback(() => {
    const target = focusAfterSheet.current;
    focusAfterSheet.current = null;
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
    focus('back');
  };
  const back = () => {
    if (busyRef.current || clientWriting.current) return;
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
  const beforePreview = async () => {
    setShowChecks(true);
    if (busyRef.current || clientWriting.current || confirmOpen.current) return;
    if (invalidQty) { revealInvalidQuantity(); return; }
    if (invalidPrice) { focus('price'); return; }
    if (invalidReason) return;
    if (invalidTitle) { openSheet('identity', 'identity'); return; }
    if (!client) {
      openSheet('identity', 'identity');
      continueAfterClient.current = true;
      return;
    }
    await openPreview();
  };

  const openPreview = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const editing = draftRef.current;
      autosave.change(editing);
      const ready = await autosave.flush();
      if (ready) onPreview(ready);
    } catch (error) {
      if (!(error instanceof LocalWriteScopeError)) setProblem(QUOTE_CALCULATION_PROBLEM);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const startCounter = async () => {
    if (busyRef.current || clientWriting.current || confirmOpen.current || invalidQty || invalidPrice || invalidTitle || invalidReason || !api.ordersEnabled) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const saved = await autosave.flush();
      onCounter(saved ? draftFromRecord(saved) : draftRef.current);
    } catch (error) {
      if (!(error instanceof LocalWriteScopeError)) setProblem('No pude guardar la cotización antes de abrir la venta.');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const pickClient = (clientId: string) => {
    if (clientWriting.current) return;
    const continueToPreview = continueAfterClient.current;
    if (!update((current) => current.clientId === clientId ? current : editDraft(current, { clientId }))) return;
    if (continueToPreview && !invalidTitle) {
      closeSheet(null);
      void openPreview();
    } else closeSheet();
  };
  const createClient = async (name: string) => {
    if (clientWriting.current) return;
    clientWriting.current = true;
    setCreatingClient(true);
    setClientError(null);
    let created: string | undefined;
    try {
      const result = await api.change((deps) => createClientFromPicker(deps, name));
      if (result?.status === 'saved') created = result.id;
      else if (!result) setClientError(api.message || 'No se guardó la ficha.');
    } catch {
      setClientError('No se guardó la ficha.');
    } finally {
      clientWriting.current = false;
      setCreatingClient(false);
    }
    if (created) pickClient(created);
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
    if (clientWriting.current || busyRef.current || confirmOpen.current) return;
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
    if (busyRef.current || clientWriting.current || confirmOpen.current) return;
    continueAfterClient.current = false;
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
    if (busyRef.current || clientWriting.current || confirmOpen.current) return;
    setEnteredAmount(text);
    const finalPriceCents = parseMoney(text);
    if (finalPriceCents !== draftRef.current.finalPriceCents || draftRef.current.manualPriceReferenceCents === null) {
      update((current) => editDraft(current, { finalPriceCents }));
    }
  };

  const subtotals = recipeSubtotalCents(draft.lines);
  const staleNotice = quoteStaleNotice(pricesChanged, stale.length);
  const footer = editorFooter(draft, counter, depositPercent);
  // En mostrador el motivo solo aparece cuando hace falta para seguir (M2, revisión de QA del PR A): sus opciones no enseñan costos.
  const showReason = requiresReason || (!counter && (reason !== '' || !atMainPrice(draft)));
  const priceError = amount.trim() !== '' && invalidPrice ? 'Escribe solo números en el precio.'
    : showChecks && invalidPrice ? 'Escribe el precio antes de continuar.' : null;
  const replacing = typeof sheet === 'number' ? draft.lines[sheet] : undefined;
  const replacingLine = replacing?.type === 'material' ? replacing : undefined;
  const sizeOptions = model && model.variants.length > 0
    ? [{ value: '', label: 'Original' }, ...model.variants.map((item) => ({ value: item.id, label: item.label }))] : null;

  return (
    <>
      <EditorTopBar backLabel={backLabel} onBack={back} backRef={control('back')} counter={counter} onToggleCounter={() => setCounter((on) => !on)} />
      <ScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View testID="quote-editor" style={styles.body}>
          {counter ? <CounterBanner onShow={() => setCounter(false)} /> : null}
          <Text accessibilityRole="header" maxFontSizeMultiplier={TITLE_MAX_SCALE} style={[t.cardTitle, { color: c.ink }]}>Ajustar la cotización</Text>
          <IdentityCard controlRef={control('identity')} title={title} clientName={client?.name ?? null} disabled={editorDisabled}
            photo={<Photo uri={image} pending={imagePending} fallback={bouquetFor(draft.modelId ?? draft.title)} height={55} style={styles.photo} />}
            onPress={() => openSheet('identity', 'identity')} />
          <View style={styles.price} testID="quote-editor-price">
            <AmountField inputRef={control('price')} label="Precio de la cotización" value={amount} error={priceError}
              onChangeText={changeAmount} onBlur={() => { if (!invalidPrice) setEnteredAmount(null); }} />
            <PriceSummary draft={draft} counter={counter} depositPercent={depositPercent} />
          </View>
          {!counter && suggestedPrice !== null && mainReference ? (
            <EditorNotice text={`El precio ${tariffName(mainReference, mainReference).toLowerCase()} cambió a ${formatMoney(suggestedPrice)}.`}
              action={{ label: `Usar ${formatMoney(suggestedPrice)}`, disabled: editorDisabled, onPress: () => { setEnteredAmount(null); update(useSuggestedPrice); } }} />
          ) : null}
          {!counter ? (
            <TariffChips chips={tariffChips(draft)} note={manualPriceNote(draft)} disabled={editorDisabled}
              onChoose={(factorId) => { setEnteredAmount(null); update((current) => selectQuoteReference(current, factorId)); }} />
          ) : null}
          {showReason ? (
            <ReasonChoice options={requiresReason ? REASONS.slice(1) : REASONS} names={REASON_NAMES} value={reason} onChange={chooseReason}
              other={reason === 'Otro' ? { text: otherReason, onChangeText: (text) => { setOtherReason(text); update((current) => editDraft(current, { finalReason: text.trim() || null })); } } : null}
              error={showChecks && invalidReason ? 'Elige un motivo para continuar.' : null} />
          ) : null}
          {sizeOptions ? <SizeChoice options={sizeOptions} value={draft.variantId ?? ''} onChange={chooseSize} /> : null}
          {!counter && seasonAvailable(draft.useSeasonPrices, materials) ? (
            <SeasonRow on={draft.useSeasonPrices} disabled={editorDisabled}
              onChange={(on) => { update((current) => current.useSeasonPrices === on ? current : toggleSeasonPrices(current, materials, on)); }} />
          ) : null}
          {!counter && staleNotice ? (
            <EditorNotice text={staleNotice} action={{ label: 'Usar los precios de hoy', disabled: editorDisabled,
              onPress: () => { update((current) => repriceDraft(current, materials, undefined, api.catalog?.factors, api.catalog?.pricing.mode)); } }} />
          ) : null}
          {(problem || api.message) !== '' ? <EditorProblem>{problem || api.message}</EditorProblem> : null}
          <View style={styles.recipe}>
            <RecipeHeader cost={formatMoney(draft.costCents)} counter={counter} />
            <RecipeCard>
              {draft.lines.map((line, index) => line.type === 'material' ? (
                <RecipeLine key={`material-${index}-${line.materialId}`} line={line} cents={subtotals[index] ?? null} counter={counter}
                  text={quantities[index] ?? line.qty} invalid={quantities[index] !== undefined && parseQuoteQuantity(quantities[index]) === null}
                  canRemove={draft.lines.length > 1} disabled={editorDisabled}
                  inputRef={control(`quantity-${index}`)} changeRef={control(`change-${index}`)}
                  onStep={(value) => stepLine(index, line, value)} onType={(text) => typeLine(index, line, text)}
                  onChange={() => openSheet(index, `change-${index}`)} />
              ) : (
                <AdjustmentLine key={`adjustment-${index}`} label={line.label} amount={formatMoney(line.amountCents)} />
              ))}
              <AddLineButton controlRef={control('add')} disabled={editorDisabled || !canAddLine}
                reason={!canAddLine ? `La receta llegó a su tope de ${LIST_MAX_ITEMS} renglones.` : undefined} onPress={() => openSheet('add', 'add')} />
            </RecipeCard>
            {showChecks && invalidQty ? <EditorProblem>Escribe una cantidad mayor que cero (hasta 7 decimales) en cada línea.</EditorProblem> : null}
          </View>
        </View>
      </ScrollView>
      <ActionFooter figure={footer.figure || undefined} detail={footer.detail ?? undefined} detailTone={footer.tone}
        action={{ label: 'Ver para enviar', busy, busyLabel: 'Guardando…', disabled: editorDisabled, onPress: () => beforePreview() }} />

      <SystemSheet onClosed={sheetClosed} open={sheet === 'identity'} title="Nombre y clienta" dismissible={!creatingClient} onClose={() => closeSheet()}
        footer={<SystemButton label="Listo" disabled={invalidTitle || creatingClient} reason={invalidTitle ? 'Escribe el nombre del ramo' : undefined} onPress={() => closeSheet()} />}>
        <IdentityForm title={title} titleError={invalidTitle ? `Escribe un nombre de hasta ${SHORT_TEXT_MAX} caracteres.` : null}
          onTitle={(text) => {
            setEnteredTitle(text);
            const next = quoteTitleForClient(text);
            if (next !== null && next !== draftRef.current.title) update((current) => editDraft(current, { title: next }));
          }}
          clients={clients} clientId={draft.clientId} query={clientQuery} onQuery={(query) => { if (!clientWriting.current) { setClientQuery(query); setClientError(null); } }}
          onPick={pickClient} onCreate={(name) => void createClient(name)} creating={creatingClient} createError={clientError}
          counterSale={api.ordersEnabled ? {
            onPress: () => { closeSheet(null); void startCounter(); },
            disabled: editorDisabled || invalidTitle || invalidPrice || invalidQty || invalidReason,
            reason: counterSaleReason({ title: invalidTitle, price: invalidPrice, quantity: invalidQty, reason: invalidReason }),
          } : null} />
      </SystemSheet>

      <SystemSheet onClosed={sheetClosed} open={sheet === 'add' || typeof sheet === 'number'} onClose={() => closeSheet()}
        title={replacingLine ? `Cambiar ${replacingLine.name}` : 'Agregar flor o insumo'}>
        <MaterialList materials={materials} query={materialQuery} onQuery={setMaterialQuery} useSeasonPrices={draft.useSeasonPrices} counter={counter}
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

/** True while the final price is still the main reference, so there is nothing to explain. */
function atMainPrice(draft: QuoteDraft): boolean {
  const main = draft.references[0];
  return !main || draft.finalPriceCents === null || draft.finalPriceCents === main.priceCents;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  flex: { flex: 1 },
  content: { paddingTop: spacing.s4, paddingHorizontal: spacing.page, paddingBottom: spacing.s32 },
  body: { gap: spacing.s16 },
  photo: { width: 44, borderRadius: radii.thumb },
  price: { gap: spacing.s8 },
  recipe: { gap: spacing.s8 },
  sheetActions: { gap: spacing.s8 },
});
