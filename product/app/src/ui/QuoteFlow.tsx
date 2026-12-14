import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type Ref } from 'react';
import { AccessibilityInfo, AppState, findNodeHandle, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { LIST_MAX_ITEMS, SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { searchMaterials } from '../../../shared/src/domain/catalog';
import { PricingRangeError } from '../../../shared/src/domain/pricing';
import { activeQuotePromo, FINAL_REASONS, factorsOf, lineFromMaterial, pricePosition, quoteNumbers, reasonRequired } from '../../../shared/src/domain/quote';
import { LocalWriteScopeError } from '../../../shared/src/protocol/engine';
import { formatMoney, moneyInput, parseMoney, parseQuoteQuantity } from '../catalog/format';
import type { MaterialRecord, ModelRecord } from '../catalog/repository';
import {
  QUOTE_LINE_UNDO_MS, quoteTitleForClient, removeQuoteLine, restoreQuoteLine, trackRemoval, untrackRemoval, type RemovedQuoteLine,
} from '../quote/actions';
import {
  changedPriceSuggestion, createQuoteAutosave, scratchCardList, discardDraft, draftFromRecord, draftPricesChanged, draftStaleLines, editDraft, repriceDraft, resizeDraft, saveDraft, selectQuoteReference, toggleSeasonPrices, useSuggestedPrice,
  type QuoteDraft, type QuoteRecord,
} from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { bouquetFor, Icon } from './art';
import { ClientPicker } from './ClientsScreen';
import { BackBar, Button, editableInputLine, editableLine, Notice, Photo, RecipeAddRow, RecipeRow, Screen, SearchBox, Stepper, Tap, TextAction, Title, Toggle, useBack, styles as kit } from './kit';
import { percentDifference, referenceName, theUnit, unitPriceCents, unitWord } from './labels';
import { quoteStaleNotice } from './pricingPreview';
import { QuoteShareScreen } from './QuoteShareScreen';
import { color, fontAssets, radius, space, TARGET, textInputTarget, type } from './theme';
import { cappedSize, ONE_LINE_MAX_SCALE } from './textScale';
import { useImageSource } from './useImage';

type ViewState = { kind: 'draft'; quote: QuoteDraft } | { kind: 'preview'; quote: QuoteRecord };
const REASONS = ['', ...FINAL_REASONS, 'Otro'] as const;
const QUOTE_CALCULATION_PROBLEM = 'No pude preparar esta cotización. Revisa el aviso y vuelve a intentar.';
type Reason = (typeof REASONS)[number];
type EditorPanel = 'title' | 'reason' | 'size' | 'client' | 'add' | number;
type EditorFocus = EditorPanel | 'back' | 'keepEditing' | 'send' | 'reasonInput' | 'more' | `quantity-${number}` | `undo-${number}`;
const REASON_NAMES: Record<Reason, string> = {
  '': 'Sin motivo',
  'Cliente recurrente': 'Cliente recurrente',
  'Ramo sencillo': 'Ramo sencillo',
  'Flor de temporada barata': 'Flor de temporada barata',
  Otro: 'Otro',
};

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
    return <DraftEditor api={api} initial={screen.quote} model={model} backLabel={exit.label} onBack={exit.go} onCounter={onCounter} onPreview={(quote) => setScreen({ kind: 'preview', quote })} />;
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

function DraftEditor({ api, initial, model, backLabel, onBack, onPreview, onCounter }: {
  api: SessionApi; initial: QuoteDraft; model?: ModelRecord; backLabel: string; onBack: (saved?: SavedDraft | null) => void; onPreview: (quote: QuoteRecord) => void;
  onCounter: (draft: QuoteDraft) => void;
}) {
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
  const [panel, setPanel] = useState<EditorPanel | null>(null);
  const [showRecipe, setShowRecipe] = useState(false);
  const showRecipeRef = useRef(showRecipe);
  showRecipeRef.current = showRecipe;
  const [creatingClient, setCreatingClient] = useState(false);
  const clientWriting = useRef(false);
  const continueAfterClient = useRef(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const confirmOpen = useRef(false);
  const panelOpener = useRef<EditorFocus | null>(null);
  const controls = useRef(new Map<EditorFocus, View | TextInput>()).current;
  const [focusRequest, setFocusRequest] = useState<{ target: EditorFocus } | null>(null);
  const focus = useCallback((target: EditorFocus) => setFocusRequest({ target }), []);
  const control = (target: EditorFocus) => (node: View | TextInput | null) => {
    if (node) controls.set(target, node);
    else controls.delete(target);
  };
  const editorDisabled = busy || creatingClient || confirmDiscard;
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
  const [removedLines, setRemovedLines] = useState<(RemovedQuoteLine & { id: number })[]>([]);
  const removedRef = useRef(removedLines);
  removedRef.current = removedLines;
  const undoTimers = useRef(new Map<number, ReturnType<typeof setTimeout>>()).current;
  const removalId = useRef(0);
  const { uri: image, pending: imagePending } = useImageSource(api, model?.photoKey);
  const materials = api.catalog?.materials ?? [];
  const client = api.quoteData?.clients.find((item) => item.id === draft.clientId);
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
  useEffect(() => () => {
    for (const timer of undoTimers.values()) clearTimeout(timer);
    undoTimers.clear();
  }, [undoTimers]);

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
        focus('keepEditing');
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };
  function openPanel(next: EditorPanel, opener: EditorFocus = next) {
    continueAfterClient.current = false;
    panelOpener.current = opener;
    setPanel(next);
  }
  const closePanel = useCallback((target = panelOpener.current) => {
    setPanel(null);
    continueAfterClient.current = false;
    panelOpener.current = null;
    if (target !== null) focus(target);
  }, [focus]);
  const togglePanel = (next: EditorPanel) => {
    if (clientWriting.current || busyRef.current || confirmOpen.current) return;
    if (panel === next) closePanel();
    else openPanel(next);
  };

  const requiresReason = draft.finalPriceCents !== null && reasonRequired(draft.lines, draft.references, draft.finalPriceCents);
  const invalidIndex = draft.lines.findIndex((_, index) => quantities[index] !== undefined && parseQuoteQuantity(quantities[index]) === null);
  const invalidQty = invalidIndex !== -1;
  const revealInvalidQuantity = () => {
    setShowChecks(true);
    closePanel(`quantity-${invalidIndex}`);
    setShowRecipe(true);
  };
  const keepEditing = () => {
    if (busyRef.current) return;
    confirmOpen.current = false;
    setConfirmDiscard(false);
    autosave.resumePending();
    focus('back');
  };
  const back = () => {
    if (busyRef.current || clientWriting.current) return;
    if (confirmOpen.current) { keepEditing(); return; }
    if (invalidQty) { revealInvalidQuantity(); return; }
    if (draftRef.current === initial && title === initial.title) {
      // #49: a draft reopened with a new flower list saves that list on the way back; untouched, it just leaves.
      if (reopenedChanged.current) { autosave.change(draftRef.current); void exit(); return; }
      onBack(leftAsItWas());
      return;
    }
    closePanel(null);
    confirmOpen.current = true;
    setConfirmDiscard(true);
    focus('keepEditing');
  };
  useBack(back, api.phase === 'lista');
  useEffect(() => {
    if (Platform.OS !== 'web' || api.phase !== 'lista' || panel === null) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || clientWriting.current || busyRef.current) return;
      event.preventDefault();
      closePanel();
    };
    document.addEventListener('keydown', escape, true);
    return () => document.removeEventListener('keydown', escape, true);
  }, [api.phase, closePanel, panel]);
  const invalidPrice = parseMoney(amount) === null;
  const invalidTitle = quoteTitleForClient(title) === null;
  const invalidReason = requiresReason && !draft.finalReason?.trim();
  const mainReference = draft.references[0];
  const suggestedPrice = changedPriceSuggestion(draft);
  const finalCheck = draft.finalPriceCents !== null
    ? quoteNumbers(draft.lines, factorsOf(draft.references), draft.finalPriceCents).check : null;
  const belowCost = draft.finalPriceCents !== null && draft.finalPriceCents < draft.costCents;
  const stale = draftStaleLines(draft, materials);
  const pricesChanged = api.catalog !== null && draftPricesChanged(draft, api.catalog.factors, api.catalog.pricing.mode);
  const beforePreview = async () => {
    setShowChecks(true);
    if (busyRef.current || clientWriting.current || confirmOpen.current) return;
    if (invalidQty) { revealInvalidQuantity(); return; }
    if (invalidPrice) return;
    if (invalidReason) { openPanel('reason', 'send'); return; }
    if (invalidTitle) { openPanel('title', 'send'); return; }
    if (!client) {
      openPanel('client', 'send');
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

  const chooseReason = (next: Reason) => {
    if (next !== reason) {
      if (!update((current) => editDraft(current, { finalReason: next === 'Otro' ? otherReason.trim() || null : next || null }))) return;
      setReason(next);
    }
    if (next === 'Otro') focus('reasonInput');
    else closePanel();
  };
  const replaceAt = (index: number, replacement: QuoteDraft['lines'][number]) =>
    update((current) => editDraft(current, { lines: current.lines.map((line, i) => i === index ? replacement : line) }));
  const clearRemoval = (id: number, restored = false) => {
    clearTimeout(undoTimers.get(id));
    undoTimers.delete(id);
    setRemovedLines((items) => untrackRemoval(items, id, restored));
  };
  /** The control of the line at a recipe position, or «Ver las N…» when the folded recipe hides it. */
  const lineFocus = (index: number, lines = draftRef.current.lines.length): EditorFocus =>
    lines > 4 && !showRecipeRef.current && index >= 3 ? 'more' : index;
  const expireRemoval = (id: number) => {
    const entry = removedRef.current.find((item) => item.id === id);
    if (!entry) return;
    // The «Deshacer» row is about to leave: if it had the focus, hand it to the line now in its place.
    const node = controls.get(`undo-${entry.id}`) as unknown;
    const focused = Platform.OS === 'web' && node != null && typeof document !== 'undefined' && document.activeElement === node;
    clearRemoval(entry.id);
    const lines = draftRef.current.lines.length;
    if (focused && lines > 0) focus(lineFocus(Math.min(entry.index, lines - 1), lines));
  };
  const removeLine = (index: number) => {
    if (clientWriting.current || busyRef.current || confirmOpen.current) return;
    const current = draftRef.current;
    const removed = removeQuoteLine(current.lines, index);
    if (!removed || !update(() => editDraft(current, { lines: current.lines.filter((_, i) => i !== index) }))) return;
    const id = ++removalId.current;
    if (panel !== null) closePanel(null);
    setRemovedLines((items) => trackRemoval(items, { ...removed, id }));
    undoTimers.set(id, setTimeout(() => expireRemoval(id), QUOTE_LINE_UNDO_MS));
    setQuantities({});
    // «Deshacer» takes the place of the line, so focus lands where the florist's finger already is (P-03).
    focus(`undo-${id}`);
  };
  const undoRemoval = (shown: RemovedQuoteLine & { id: number }) => {
    const entry = removedRef.current.find((item) => item.id === shown.id);
    if (!entry || !undoTimers.has(entry.id)) return;
    const current = draftRef.current;
    const lines = restoreQuoteLine(current.lines, entry);
    if (lines === current.lines || !update(() => editDraft(current, { lines }))) return;
    clearRemoval(entry.id, true);
    if (typeof panel === 'number') closePanel(null);
    setQuantities({});
    focus(lineFocus(Math.min(entry.index, lines.length - 1), lines.length));
  };
  const canAddLine = draft.lines.length + removedLines.length < LIST_MAX_ITEMS;
  const pickMaterial = (item: MaterialRecord) => {
    const current = draftRef.current;
    const old = typeof panel === 'number' ? current.lines[panel] : undefined;
    const updated = typeof panel === 'number' && old?.type === 'material'
      ? replaceAt(panel, lineFromMaterial(item, old.measure, old.qty, current.useSeasonPrices, old.note))
      : panel === 'add' && canAddLine && update(() => editDraft(current, { lines: [...current.lines, lineFromMaterial(item, 'unidad', '1', current.useSeasonPrices)] }));
    if (!updated) return;
    if (typeof panel === 'number') setQuantities(({ [panel]: replaced, ...remaining }) => remaining);
    closePanel();
  };


  const undoAt = (position: number) => removedLines.filter((entry) => Math.min(entry.index, draft.lines.length) === position);
  const undoRow = (entry: RemovedQuoteLine & { id: number }, first: boolean) => {
    const name = entry.line.type === 'material' ? entry.line.name : entry.line.label;
    return (
      <View key={`removed-${entry.id}`} testID="quote-line-removed" style={[styles.feedbackRow, styles.removedRow, !first && kit.recipeLineBorder]}>
        <Text style={[type.small, styles.flex]}>Quitaste {name}.</Text>
        <TextAction label="Deshacer" accessibilityLabel={`Deshacer: volver a poner ${name}`} disabled={editorDisabled}
          controlRef={control(`undo-${entry.id}`)} onPress={() => undoRemoval(entry)} />
      </View>
    );
  };
  const longRecipe = draft.lines.length > 4;
  const visibleLines = longRecipe && !showRecipe ? draft.lines.slice(0, 3) : draft.lines;
  const staleNotice = quoteStaleNotice(pricesChanged, stale.length);

  return (
    <View style={styles.page}>
      <BackBar controlRef={control('back')} label={backLabel} onPress={back} />
      {confirmDiscard && (
        <View style={styles.confirm}>
          <Text style={type.body}>¿Descartar este borrador?</Text>
          <View style={styles.confirmActions}>
            <Tap instant style={styles.confirmAction} disabled={busy} onPress={() => void discard()}>
              <Text style={[styles.confirmText, styles.discardText]}>Descartar</Text>
            </Tap>
            {!invalidQty && <Tap instant style={styles.confirmAction} disabled={busy} onPress={() => void exit()}>
              <Text style={styles.confirmText}>Guardar borrador</Text>
            </Tap>}
            <Tap ref={control('keepEditing')} instant style={styles.confirmAction} disabled={busy} onPress={keepEditing}>
              <Text style={styles.confirmText}>Seguir editando</Text>
            </Tap>
          </View>
          {canLeave && <Button variant="quiet" label="Salir sin guardar los últimos cambios" onPress={() => onBack()} />}
        </View>
      )}
      <Screen contentStyle={styles.editorContent} footer={<View style={styles.footer}>
        <Tap ref={control('send')} instant style={styles.send} disabled={editorDisabled} onPress={() => void beforePreview()}>
          <Text style={styles.sendText}>{busy ? 'Guardando…' : 'Ver la cotización para enviar'}</Text>
        </Tap>
      </View>}>
        <View testID="quote-editor" {...(Platform.OS === 'web' ? { inert: confirmDiscard } : { 'aria-hidden': confirmDiscard })}
          importantForAccessibility={confirmDiscard ? 'no-hide-descendants' : 'auto'}
          onAccessibilityEscape={() => { if (panel !== null && !editorDisabled) closePanel(); }}>
          <Title>Ajustar la cotización</Title>
          {panel === 'title' ? (
            <View style={styles.nameRow}>
              <TextInput autoFocus selectTextOnFocus accessibilityLabel="Nombre del ramo en la tarjeta" value={title}
                enterKeyHint="done" style={[styles.titleInput, invalidTitle && styles.invalid]} editable={!editorDisabled}
                onChangeText={(text) => {
                  setEnteredTitle(text);
                  const next = quoteTitleForClient(text);
                  if (next !== null && next !== draftRef.current.title) update((current) => editDraft(current, { title: next }));
                }} onSubmitEditing={() => { if (!invalidTitle) closePanel(); }} />
              <Icon name="pencil" size={14} />
            </View>
          ) : (
            <Tap ref={control('title')} instant style={styles.nameRow} disabled={editorDisabled} accessibilityLabel={`Nombre del ramo en la tarjeta, ${title}`} onPress={() => togglePanel('title')}>
              <Text style={styles.name} numberOfLines={1}>{title || 'Nombre del ramo en la tarjeta'}</Text>
              <Icon name="pencil" size={14} />
            </Tap>
          )}
          {invalidTitle && <Text style={styles.error}>Escribe un nombre de hasta {SHORT_TEXT_MAX} caracteres.</Text>}
          <Photo uri={image} pending={imagePending} fallback={bouquetFor(draft.modelId ?? draft.title)} height={84} />
          <FinalPrice draft={draft} amount={amount} invalid={showChecks && invalidPrice} busy={editorDisabled}
            onChangeAmount={(text) => {
              if (busyRef.current || clientWriting.current || confirmOpen.current) return;
              setEnteredAmount(text);
              const finalPriceCents = parseMoney(text);
              if (finalPriceCents !== draftRef.current.finalPriceCents || draftRef.current.manualPriceReferenceCents === null) {
                update((current) => editDraft(current, { finalPriceCents }));
              }
            }}
            // Lote 1, E2: on leaving the field a valid price reads in the app's one format («1,040.00»).
            onBlurAmount={() => { if (parseMoney(enteredAmount ?? '') !== null) setEnteredAmount(null); }} />
          {showChecks && invalidPrice && <Text style={styles.error}>Escribe el precio antes de continuar.</Text>}
          {belowCost && <Text style={styles.error}>Con este precio no cubres lo que te cuesta ({formatMoney(draft.costCents)}).</Text>}
          {suggestedPrice !== null && mainReference && (
            <View style={styles.feedbackRow}>
              <Text style={[type.small, styles.flex]}>El precio {referenceName(mainReference).replace(/ /g, '\u00a0')} cambió a {formatMoney(suggestedPrice)}.</Text>
              <Button compact variant="quiet" disabled={editorDisabled} label={`Usar ${formatMoney(suggestedPrice)}`} onPress={() => { setEnteredAmount(null); update(useSuggestedPrice); }} />
            </View>
          )}
          <View style={styles.references}>
            <Text style={type.small}>Precios de tu regla · te cuesta {formatMoney(draft.costCents)}</Text>
            <PriceChoices draft={draft} disabled={editorDisabled} onChoose={(factorId) => {
              setEnteredAmount(null);
              update((current) => selectQuoteReference(current, factorId));
            }} />
            {chosenReference(draft) === null && priceExplanation(draft, finalCheck?.effectiveFactorShown) !== '' && (
              <Text style={type.small}>{priceExplanation(draft, finalCheck?.effectiveFactorShown)}</Text>
            )}
            {/* Below the rule prices, so choosing one never pushes the others under the finger (rule 10). */}
            {(requiresReason || reason !== '' || !atMainPrice(draft)) && (
              <>
                <EditorRow controlRef={control('reason')} disabled={editorDisabled} label="Motivo" value={requiresReason && reason === '' ? 'Elegir' : REASON_NAMES[reason]} expanded={panel === 'reason'} onPress={() => togglePanel('reason')} />
                {panel === 'reason' && (
                  <>
                    <QuoteOptions label="Motivo" options={requiresReason ? REASONS.slice(1) : REASONS} value={reason} names={REASON_NAMES} onChange={chooseReason} />
                    {reason === 'Otro' && <TextInput ref={control('reasonInput')} accessibilityLabel="Motivo del precio" value={otherReason} editable={!busy}
                      placeholder="Motivo del precio" placeholderTextColor={color.muted} style={styles.titleInput}
                      onChangeText={(text) => {
                        setOtherReason(text);
                        update((current) => editDraft(current, { finalReason: text.trim() || null }));
                      }} onSubmitEditing={() => { if (otherReason.trim()) closePanel(); }} />}
                  </>
                )}
                {showChecks && invalidReason && <Text style={styles.error}>Elige un motivo para continuar.</Text>}
              </>
            )}
            {/* Lote 1, V6: the switch only appears when some supply has a season price, so it never changes nothing. */}
            {(draft.useSeasonPrices || materials.some((material) => material.active && typeof material.seasonPriceCents === 'number')) &&
              <Toggle compact label="Precios de temporada" value={draft.useSeasonPrices} disabled={editorDisabled}
                onChange={(on) => { update((current) => current.useSeasonPrices === on ? current : toggleSeasonPrices(current, materials, on)); }} />}
          </View>
          {staleNotice && (
            <View style={styles.feedbackRow}>
              <Text style={[type.small, styles.flex]}>{staleNotice}</Text>
              <Button variant="quiet" compact disabled={editorDisabled} label="Usar los precios de hoy" onPress={() => update((current) => repriceDraft(current, materials, undefined, api.catalog?.factors, api.catalog?.pricing.mode))} />
            </View>
          )}
          {(problem || api.message) !== '' && <Notice tone="error">{problem || api.message}</Notice>}
          {model && model.variants.length > 0 && (
            <>
              <EditorRow controlRef={control('size')} disabled={editorDisabled} label="Tamaño" value={model.variants.find((item) => item.id === draft.variantId)?.label ?? 'Original'}
                expanded={panel === 'size'} onPress={() => togglePanel('size')} />
              {panel === 'size' && <QuoteOptions label="Tamaño" options={['', ...model.variants.map((item) => item.id)]} value={draft.variantId ?? ''}
                names={Object.fromEntries([['', 'Original'], ...model.variants.map((item) => [item.id, item.label])])}
                onChange={(variantId) => {
                  if (invalidQty) {
                    revealInvalidQuantity();
                    setProblem('Revisa la cantidad escrita (hasta 7 decimales) antes de cambiar de tamaño.');
                    return;
                  }
                  try {
                    if (update((current) => resizeDraft(current, variantId || null, model.variants))) {
                      setQuantities({});
                      closePanel();
                    }
                  } catch (error) {
                    setProblem(error instanceof Error ? error.message : 'Revisa las cantidades antes de cambiar de tamaño.');
                  }
                }} />}
            </>
          )}
          <Text style={[type.small, styles.sectionLabel]}>Receta</Text>
          <View style={styles.recipe}>
            {visibleLines.map((line, index) => [
              ...undoAt(index).map((entry, order) => undoRow(entry, index === 0 && order === 0)),
              line.type === 'material' ? (
              <RecipeRow key={`material-${index}`} inline first={index === 0 && undoAt(0).length === 0} name={line.name} detail={lineDetail(line)} note={line.note}
                action={{ label: 'Cambiar', accessibilityLabel: `Cambiar ${line.name}`, expanded: panel === index, disabled: editorDisabled, controlRef: control(index), onPress: () => togglePanel(index) }}
                remove={draft.lines.length > 1 ? { label: 'Quitar', accessibilityLabel: `Quitar ${line.name}`, disabled: editorDisabled, onPress: () => removeLine(index) } : undefined}
                below={panel === index && <MaterialSearch materials={materials} useSeasonPrices={draft.useSeasonPrices}
                  replacing={line} alternatives={model?.recipe.find((item) => item.materialId === line.materialId)?.alternatives ?? []}
                  onPick={pickMaterial} />}
                stepper={<Stepper disabled={editorDisabled} inputRef={control(`quantity-${index}`)} value={quantities[index] ?? line.qty} step={line.measure === 'paquete' ? 0.5 : 1} name={line.name}
                  unit={unitWord(line.measure === 'paquete' ? 'paquete' : line.recipeUnit, Number(quantities[index] ?? line.qty))}
                  invalid={quantities[index] !== undefined && parseQuoteQuantity(quantities[index]) === null}
                  onChange={(text) => {
                    if (busyRef.current || clientWriting.current || confirmOpen.current) return;
                    continueAfterClient.current = false;
                    const qty = parseQuoteQuantity(text);
                    if (qty !== null && qty !== line.qty && !replaceAt(index, { ...line, qty })) return;
                    setQuantities((all) => ({ ...all, [index]: text }));
                  }} />} />
            ) : (
              <View key={`adjustment-${index}`} style={[styles.option, index > 0 && kit.recipeLineBorder]}>
                <Text style={kit.recipeName}>{line.label}</Text>
                <Text style={kit.recipeDetail}>{formatMoney(line.amountCents)}</Text>
              </View>
            )])}
            {removedLines.filter((entry) => Math.min(entry.index, draft.lines.length) >= visibleLines.length).map((entry) => undoRow(entry, visibleLines.length === 0))}
            {longRecipe && (
              <Tap ref={control('more')} wide instant style={styles.more} disabled={editorDisabled} expanded={showRecipe}
                onPress={() => { if (typeof panel === 'number' && panel >= 3) closePanel(null); setShowRecipe(!showRecipe); }}>
                <Text style={styles.actionText}>{showRecipe ? 'Ver menos' : `Ver las ${draft.lines.length} flores e insumos`}</Text>
                <View style={{ transform: [{ rotate: showRecipe ? '-90deg' : '90deg' }] }}>
                  <Icon name="chevron" size={16} tint={color.muted} />
                </View>
              </Tap>
            )}
            {panel === 'add' ? <MaterialSearch materials={materials} useSeasonPrices={draft.useSeasonPrices} onPick={pickMaterial}
              onClose={() => closePanel()} /> : (
              <RecipeAddRow inline controlRef={control('add')} label="Agregar flor o insumo" disabled={editorDisabled || !canAddLine} onPress={() => togglePanel('add')} />
            )}
          </View>
          {showChecks && invalidQty && <Text style={styles.error}>Escribe una cantidad mayor que cero (hasta 7 decimales) en cada línea.</Text>}
          <EditorRow controlRef={control('client')} disabled={editorDisabled} label="Para" value={client?.name ?? 'Elige a la clienta'} expanded={panel === 'client'} onPress={() => togglePanel('client')} />
          {panel === 'client' && (
            <>
              <ClientPicker api={api} onWriting={(writing) => { clientWriting.current = writing; setCreatingClient(writing); }}
                onPick={(clientId) => {
                  const continueToPreview = continueAfterClient.current;
                  if (!update((current) => current.clientId === clientId ? current : editDraft(current, { clientId }))) return;
                  if (continueToPreview) {
                    closePanel(null);
                    void openPreview();
                  } else closePanel();
                }} />
              <Tap wide instant style={styles.counterRow}
                disabled={editorDisabled || invalidTitle || invalidPrice || invalidQty || invalidReason || !api.ordersEnabled}
                onPress={() => void startCounter()}>
                <Text style={styles.actionText}>Venta en tienda</Text>
              </Tap>
            </>
          )}
        </View>
      </Screen>
    </View>
  );
}

/** What one unit of the line costs, in the words of «Ramo»: «$8.00 el tallo» or «$120.00 el paquete» (A-18). */
function lineDetail(line: Extract<QuoteDraft['lines'][number], { type: 'material' }>): string {
  const price = line.measure === 'paquete' ? `${formatMoney(line.packagePriceCents)} el paquete` : `${formatMoney(unitPriceCents(line))} ${theUnit(line.recipeUnit)}`;
  return line.seasonApplied ? `${price} · temporada` : price;
}

/** True while the final price is still the main reference, so there is nothing to explain. */
function atMainPrice(draft: QuoteDraft): boolean {
  const main = draft.references[0];
  return !main || draft.finalPriceCents === null || draft.finalPriceCents === main.priceCents;
}


function EditorRow({ label, value, expanded, disabled, controlRef, onPress }: {
  label: string; value: string; expanded: boolean; disabled: boolean; controlRef: Ref<View>;
  onPress: () => void;
}) {
  return (
    <Tap ref={controlRef} wide instant disabled={disabled} onPress={onPress} expanded={expanded}
      accessibilityLabel={`${label}, ${value}`} style={styles.option}>
      <Text style={type.small}>{label}</Text>
      {/* #353: «Para» opens the client list right here, so it carries the chevron that opens downward. */}
      <View style={styles.rowValue}>
        <Text numberOfLines={1} style={[type.strong, styles.name]}>{value}</Text>
        <View style={{ transform: [{ rotate: expanded ? '-90deg' : '90deg' }] }}>
          <Icon name="chevron" size={16} tint={color.muted} />
        </View>
      </View>
    </Tap>
  );
}

function QuoteOptions<T extends string>({ label, options, value, names, onChange }: {
  label: string; options: readonly T[]; value: T; names: Record<T, string>; onChange: (value: T) => void;
}) {
  const [active, setActive] = useState(() => Math.max(0, options.indexOf(value)));
  const controls = useRef<(View | null)[]>([]);
  useLayoutEffect(() => {
    if (Platform.OS === 'web') controls.current[active]?.focus();
  }, [active]);
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((option, index) => (
        <Tap key={option} ref={(node) => { controls.current[index] = node; }} wide instant accessibilityRole="radio"
          tabIndex={index === active ? 0 : -1} checked={value === option} onPress={() => onChange(option)}
          onKeyDown={(event) => {
            const delta = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1
              : event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 0;
            if (!delta) return;
            event.preventDefault();
            setActive((index + delta + options.length) % options.length);
          }} style={[styles.option, kit.recipeLineBorder]}>
          <Text style={value === option ? type.strong : type.body}>{names[option]}</Text>
          {value === option && <Icon name="check" size={16} />}
        </Tap>
      ))}
    </View>
  );
}

// How wide the price field grows: 190 px at 100 %, and as much more as the price grows with the text (#48).
const PRICE_FIELD_MOST = Math.round(190 * ONE_LINE_MAX_SCALE);

function FinalPrice({ draft, amount, invalid, busy, onChangeAmount, onBlurAmount }: {
  draft: QuoteDraft; amount: string; invalid: boolean; busy: boolean; onChangeAmount: (text: string) => void; onBlurAmount: () => void;
}) {
  const [amountWidth, setAmountWidth] = useState(0);
  const gain = draft.finalPriceCents === null ? null : draft.finalPriceCents - draft.costCents;
  return (
    <View style={styles.price} testID="quote-editor-price">
      <View style={styles.priceColumn}>
        <View style={styles.priceEntry}>
          <Text aria-hidden maxFontSizeMultiplier={ONE_LINE_MAX_SCALE} style={[styles.amountType, styles.priceMeasure]}
            onLayout={({ nativeEvent }) => setAmountWidth(nativeEvent.layout.width)}>{'$' + (amount || '0.00')}</Text>
          <Text maxFontSizeMultiplier={ONE_LINE_MAX_SCALE} style={[styles.amountType, styles.priceSign]}>$</Text>
          <TextInput maxFontSizeMultiplier={ONE_LINE_MAX_SCALE} value={amount} onChangeText={onChangeAmount} onBlur={onBlurAmount} editable={!busy} tabIndex={busy ? -1 : undefined} keyboardType="decimal-pad" inputMode="decimal" enterKeyHint="done" selectTextOnFocus
            accessibilityLabel="Tu precio final, lo que vas a cobrar" placeholder="0.00" placeholderTextColor={color.muted}
            style={[styles.amountType, styles.priceInput, { width: Math.max(TARGET, Math.min(PRICE_FIELD_MOST, Math.ceil(amountWidth) - 12)) }]} />
          <View testID="quote-price-underline" style={[styles.priceUnderline, invalid && styles.invalid, { width: Math.min(PRICE_FIELD_MOST + 20, amountWidth + 2) }]} />
          <Icon name="pencil" size={14} />
        </View>
        {gain !== null && <Text style={[type.small, styles.gain]} accessibilityLiveRegion="polite">ganas <Text maxFontSizeMultiplier={ONE_LINE_MAX_SCALE} style={styles.gainAmount}>{formatMoney(gain)}</Text></Text>}
        {draft.budgetCents !== null && <BudgetLine budgetCents={draft.budgetCents} finalPriceCents={draft.finalPriceCents} />}
      </View>
    </View>
  );
}

/** «Presupuesto $500.00 · te pasas $280.00»: what the client has, and how far the price goes over it (#48, P-09). */
// At 200 % «Presupuesto» and its amount do not fit in one line of 320 dp, so it wraps at any space; an amount has none (#48).
function BudgetLine({ budgetCents, finalPriceCents }: { budgetCents: number; finalPriceCents: number | null }) {
  const over = finalPriceCents === null ? 0 : finalPriceCents - budgetCents;
  return (
    <Text style={[type.body, styles.gain]} testID="quote-budget" accessibilityLiveRegion="polite">
      {'Presupuesto ' + formatMoney(budgetCents)}{over > 0 && <Text style={styles.over}>{' · te pasas ' + formatMoney(over)}</Text>}
    </Text>
  );
}

/**
 * The rule price the final price stands on, or null when the florist wrote her own amount (P-03). An explicit choice
 * wins; an older draft without one shows the check on the first regular price that equals the final price, or on the
 * promotion the card will show, so the check and the card always agree.
 */
function chosenReference(draft: QuoteDraft): QuoteDraft['references'][number] | null {
  if (draft.finalPriceCents === null) return null;
  const explicit = draft.references.find((reference) => reference.selected === true);
  if (explicit) return explicit.priceCents === draft.finalPriceCents ? explicit : null;
  const regular = draft.references.find((reference) => !reference.isPromo && reference.priceCents === draft.finalPriceCents);
  const promo = activeQuotePromo(draft);
  return regular ?? (promo && draft.references.find((reference) => reference.isPromo && reference.factorId === promo.factorId)) ?? null;
}

/** «Tu costo ×2.10 · Entre al 69 % y al 100 %» under the rule prices, only for an amount the florist wrote. */
function priceExplanation(draft: QuoteDraft, factor: string | null | undefined): string {
  const position = priceDetail(draft);
  if (factor && !factor.startsWith('-')) return `Tu costo ×${factor}${position}`;
  return position.replace(/^ · /, '');
}

/** The rule prices, always in sight under the final price: one ink check on the chosen one, no lines between them (P-03). */
function PriceChoices({ draft, disabled, onChoose }: { draft: QuoteDraft; disabled: boolean; onChoose: (factorId: string) => void }) {
  const chosen = chosenReference(draft);
  const chosenIndex = chosen ? draft.references.indexOf(chosen) : -1;
  const [active, setActive] = useState<number | null>(null);
  const controls = useRef<(View | null)[]>([]);
  useLayoutEffect(() => {
    if (active !== null && Platform.OS === 'web') controls.current[active]?.focus();
  }, [active]);
  const tabStop = active ?? Math.max(0, chosenIndex);
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Precios de tu regla">
      {draft.references.map((reference, index) => {
        const checked = reference === chosen;
        const name = referenceName(reference);
        const difference = percentDifference(reference, draft.references[0]);
        return (
          <Tap key={`${reference.factorId}-${reference.isPromo ? 'promo' : 'regular'}`} ref={(node) => { controls.current[index] = node; }}
            wide instant accessibilityRole="radio" checked={checked} disabled={disabled}
            accessibilityLabel={`${name}${difference ? ` (${difference})` : ''}, ${formatMoney(reference.priceCents)}`}
            tabIndex={index === tabStop ? 0 : -1}
            onPress={() => onChoose(reference.factorId)}
            onKeyDown={(event) => {
              const delta = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1
                : event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 0;
              if (!delta) return;
              event.preventDefault();
              setActive((index + delta + draft.references.length) % draft.references.length);
            }} style={styles.option}>
            <Text style={[type.body, styles.flex]}>{name}{difference && <Text style={styles.difference}>{'  ' + difference}</Text>}</Text>
            <View style={styles.referencePrice}>
              <Text style={styles.referenceAmount}>{formatMoney(reference.priceCents)}</Text>
              <View style={styles.checkSlot}>{checked && <Icon name="check" size={16} />}</View>
            </View>
          </Tap>
        );
      })}
    </View>
  );
}

function priceDetail(draft: QuoteDraft): string {
  if (draft.finalPriceCents === null) return '';
  const position = pricePosition(draft.finalPriceCents, draft.references);
  if (!position) return '';
  const name = (label: string) => referenceName({ label });
  if (position.kind === 'between') return ` · Entre ${name(position.lower)} y ${name(position.upper)}`;
  return ` · ${{ equal: 'Igual al precio', above: 'Por encima del precio', below: 'Por debajo del precio' }[position.kind]} ${name(position.label)}`;
}


function MaterialSearch({ materials, useSeasonPrices, replacing, alternatives = [], onPick, onClose }: {
  materials: MaterialRecord[]; useSeasonPrices: boolean;
  replacing?: Extract<QuoteDraft['lines'][number], { type: 'material' }>; alternatives?: string[];
  onPick: (item: MaterialRecord) => void; onClose?: () => void;
}) {
  const [query, setQuery] = useState('');
  const matches = searchMaterials(materials.filter((item) => item.active && item.id !== replacing?.materialId), query);
  const options = [...matches.filter((item) => alternatives.includes(item.id)), ...matches.filter((item) => !alternatives.includes(item.id))];
  return (
    <View style={styles.search}>
      <SearchBox autoFocus focusFrame value={query} onChangeText={setQuery} placeholder="Buscar flor o insumo" />
      {options.map((item) => (
        <Tap key={item.id} wide instant onPress={() => onPick(item)} style={[styles.option, kit.recipeLineBorder]}>
          <Text style={[type.strong, styles.flex]}>{item.name}</Text>
          <Text style={type.small}>{lineDetail(lineFromMaterial(item, replacing?.measure ?? 'unidad', '1', useSeasonPrices))}</Text>
        </Tap>
      ))}
      {options.length === 0 && <Text style={type.small}>No encontré flores o insumos disponibles.</Text>}
      {onClose && <Button compact variant="quiet" label="Cancelar" onPress={onClose} />}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.cream },
  editorContent: { paddingTop: space.sm, paddingBottom: space.lg },
  // P-37 A (#353): the next step is the only action of this work screen, so it is a full-width outline, not loose text.
  footer: { paddingHorizontal: space.xl, alignItems: 'stretch', backgroundColor: color.cream },
  send: { minHeight: TARGET, justifyContent: 'center', alignItems: 'center', borderRadius: radius.lg, borderWidth: 1.5, borderColor: color.ink },
  difference: { ...type.small, color: color.muted },
  rowValue: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexShrink: 1 },
  sendText: { ...type.button, color: color.ink, textAlign: 'center' },
  confirm: {
    marginHorizontal: space.xl, paddingVertical: space.sm,
    borderTopWidth: 1, borderTopColor: color.line, borderBottomWidth: 1, borderBottomColor: color.line,
  },
  confirmActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: space.sm },
  confirmAction: { minHeight: TARGET, minWidth: TARGET, justifyContent: 'center' },
  confirmText: { ...type.strong, fontSize: 14, color: color.blue },
  discardText: { color: color.danger },
  flex: { flex: 1 },
  nameRow: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.xs },
  name: {
    ...type.strong, ...editableLine, flexShrink: 1,
  },
  titleInput: {
    ...type.strong, ...textInputTarget, ...editableInputLine, flex: 1, padding: 0,
  },
  option: {
    minHeight: TARGET, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm,
  },
  counterRow: { minHeight: TARGET, justifyContent: 'center' },
  more: {
    minHeight: TARGET, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderTopWidth: 1, borderTopColor: color.line,
  },
  actionText: { ...type.strong, color: color.blue },
  recipe: { borderTopWidth: 1, borderTopColor: color.line },
  search: { paddingVertical: space.sm },
  references: { paddingTop: space.lg, paddingBottom: space.sm },
  referencePrice: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  referenceAmount: { ...type.body, fontFamily: fontAssets.serif, color: color.ink },
  checkSlot: { width: 16, alignItems: 'center' },
  sectionLabel: { paddingTop: space.md, paddingBottom: space.xs },
  removedRow: { minHeight: 56 },
  feedbackRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  price: {
    flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap',
    columnGap: space.sm, paddingTop: space.sm,
  },
  // The column shrinks to the screen so the lines under the price wrap instead of spilling out (#48).
  priceColumn: { flexShrink: 1, maxWidth: '100%' },
  priceEntry: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start',
  },
  invalid: { borderBottomColor: color.danger },
  // The price stays on one line: it grows at most to 1.2× with the text, like the preview total (#190, #48).
  amountType: { fontFamily: fontAssets.serif, fontSize: cappedSize(34, ONE_LINE_MAX_SCALE), color: color.ink },
  priceSign: { marginRight: 2 },
  priceInput: { ...textInputTarget, padding: 0, marginRight: space.xs },
  // The hidden measure sits over the field; it must let the tap through to the price (found by the P-03 walkthrough).
  priceMeasure: { position: 'absolute', opacity: 0, left: 0, top: 0, pointerEvents: 'none' },
  priceUnderline: { position: 'absolute', bottom: 0, left: 0, borderBottomWidth: 1, borderBottomColor: color.clientEditable },
  gain: { marginTop: space.xs },
  // The gain grows no more than the price (1.2×), so at 200 % the price stays the main figure (Orquestador, #49).
  gainAmount: { ...type.title, fontSize: cappedSize(type.title.fontSize, ONE_LINE_MAX_SCALE), lineHeight: cappedSize(type.title.lineHeight, ONE_LINE_MAX_SCALE) },
  over: { fontFamily: fontAssets.sansSemibold },
  error: { ...type.small, color: color.danger },
});
