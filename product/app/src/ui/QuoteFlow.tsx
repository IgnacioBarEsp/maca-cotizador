import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, StyleSheet, Text, TextInput, View } from 'react-native';
import { LIST_MAX_ITEMS, SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { searchMaterials } from '../../../shared/src/domain/catalog';
import { PricingRangeError } from '../../../shared/src/domain/pricing';
import { FINAL_REASONS, factorsOf, lineFromMaterial, pricePosition, quoteNumbers, reasonRequired } from '../../../shared/src/domain/quote';
import { formatMoney, moneyInput, parseMoney, parseQuantity } from '../catalog/format';
import type { MaterialRecord, ModelRecord } from '../catalog/repository';
import { QUOTE_LINE_UNDO_MS, quoteTitleForClient, removeQuoteLine, restoreQuoteLine, type RemovedQuoteLine } from '../quote/actions';
import {
  changedPriceSuggestion, createQuoteAutosave, discardDraft, draftFromRecord, draftPricesChanged, draftStaleLines, editDraft, repriceDraft, resizeDraft, saveDraft, saveQuoteAsModel, toggleSeasonPrices, useSuggestedPrice,
  type QuoteDraft, type QuoteRecord,
} from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { bouquetFor } from './art';
import { ClientPicker } from './ClientsScreen';
import { BackBar, Body, Button, Card, Chips, Eyebrow, Field, Heading, ListItem, Notice, Photo, RecipeAddRow, RecipeRow, Row, Screen, SearchBox, Stepper, Title, Toggle, useBack, styles as kit } from './kit';
import { describeInsumo, referenceName, unitPriceCents, unitWord } from './labels';
import { quoteStaleNotice } from './pricingPreview';
import { QuoteShareScreen } from './QuoteShareScreen';
import { color, fontAssets, radius, space, textInputTarget, type } from './theme';
import { useImage } from './useImage';

type ViewState = { kind: 'draft'; quote: QuoteDraft } | { kind: 'preview'; quote: QuoteRecord };
const REASONS = ['', ...FINAL_REASONS, 'Otro'] as const;
const QUOTE_CALCULATION_PROBLEM = 'No pude preparar esta cotización. Revisa el aviso y vuelve a intentar.';
type Reason = (typeof REASONS)[number];
const REASON_NAMES: Record<Reason, string> = {
  '': 'Sin motivo',
  'Cliente recurrente': 'Cliente recurrente',
  'Ramo sencillo': 'Ramo sencillo',
  'Flor de temporada barata': 'Flor de temporada barata',
  Otro: 'Otro',
};

export function QuoteFlow({ api, initial, backLabel, onBack, onConvert, onCounter, onOrder }: {
  api: SessionApi; initial: QuoteDraft | QuoteRecord; backLabel: string; onBack: () => void;
  onConvert: (id: string) => void; onCounter: (draft: QuoteDraft) => void; onOrder: (id: string) => void;
}) {
  const [screen, setScreen] = useState<ViewState>(() => 'base' in initial
    ? { kind: 'draft', quote: initial }
    : { kind: 'preview', quote: initial });
  const model = api.catalog?.models.find((item) => item.id === screen.quote.modelId);
  if (screen.kind === 'draft') {
    return <DraftEditor api={api} initial={screen.quote} model={model} backLabel={backLabel} onBack={onBack} onCounter={onCounter} onPreview={(quote) => setScreen({ kind: 'preview', quote })} />;
  }
  const current = api.quoteData?.quotes.find((quote) => quote.id === screen.quote.id) ?? screen.quote;
  const edit = () => {
    if (current.status === 'borrador') setScreen({ kind: 'draft', quote: draftFromRecord(current) });
    else onBack();
  };
  return (
    <QuoteShareScreen
      api={api}
      quote={current}
      description={model?.description}
      photoKey={model?.photoKey}
      backLabel={current.status === 'borrador' ? 'Editar cotización' : backLabel}
      onBack={edit}
      onUpdated={(quote) => setScreen({ kind: 'preview', quote })}
      onVersion={(quote) => setScreen({ kind: 'draft', quote: draftFromRecord(quote) })}
      onConvert={onConvert}
      onOrder={onOrder}
    />
  );
}

function DraftEditor({ api, initial, model, backLabel, onBack, onPreview, onCounter }: {
  api: SessionApi; initial: QuoteDraft; model?: ModelRecord; backLabel: string; onBack: () => void; onPreview: (quote: QuoteRecord) => void;
  onCounter: (draft: QuoteDraft) => void;
}) {
  const [draft, setDraft] = useState(initial);
  const draftRef = useRef(initial);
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
  const [saved, setSaved] = useState<QuoteRecord | null>(null);
  const [problem, setProblem] = useState('');
  const [showChecks, setShowChecks] = useState(false);
  const [canLeave, setCanLeave] = useState(false);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [pickingClient, setPickingClient] = useState(false);
  // True when the client was asked for by «Lista para enviar»: choosing one continues to the preview.
  const continueAfterClient = useRef(false);
  const [pickingMaterial, setPickingMaterial] = useState<number | 'new' | null>(null);
  const [copyName, setCopyName] = useState<string | null>(null);
  const [copyDone, setCopyDone] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [removedLines, setRemovedLines] = useState<(RemovedQuoteLine & { id: number })[]>([]);
  const undoTimers = useRef(new Map<number, ReturnType<typeof setTimeout>>()).current;
  const removalId = useRef(0);
  const image = useImage(api, model?.photoKey);
  const materials = api.catalog?.materials ?? [];
  const client = api.quoteData?.clients.find((item) => item.id === draft.clientId);
  const change = api.change;
  const autosave = useMemo(() => createQuoteAutosave(
    async (editing: QuoteDraft) => {
      const result = await change((deps) => saveDraft(deps, editing));
      if (!result) throw new Error('No pude guardar la cotización. Revisa el aviso y vuelve a intentar.');
      return result;
    }, {
      onSaved: (record) => { setSaved(record); setCanLeave(false); },
      onError: (error) => setProblem(error instanceof Error ? error.message : 'No pude guardar la cotización.'),
    },
  ), [change]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') void autosave.flush().catch(() => {});
    });
    return () => subscription.remove();
  }, [autosave]);
  useEffect(() => () => {
    for (const timer of undoTimers.values()) clearTimeout(timer);
    undoTimers.clear();
  }, [undoTimers]);

  const update = (calculate: (current: QuoteDraft) => QuoteDraft): boolean => {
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

  const exit = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await autosave.flush();
      onBack();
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
      const latest = await autosave.flush();
      if (!latest && !draftRef.current.id) return;
      const discarded = await change(async (deps) => discardDraft(deps, latest ?? await saveDraft(deps, draftRef.current)));
      if (discarded) onBack();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'No pude descartar este borrador.');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };
  useBack(() => void exit(), api.phase === 'lista' && !pickingClient && pickingMaterial === null);

  const requiresReason = draft.finalPriceCents !== null && reasonRequired(draft.lines, draft.references, draft.finalPriceCents);
  const invalidQty = Object.values(quantities).some((value) => parseQuantity(value) === null);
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
    if (invalidQty || invalidPrice || invalidReason || invalidTitle || busyRef.current) return;
    if (!client) {
      continueAfterClient.current = true;
      setPickingClient(true);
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
    } catch {
      setProblem(QUOTE_CALCULATION_PROBLEM);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const chooseReason = (next: Reason) => {
    if (next === reason) return;
    setReason(next);
    update((current) => editDraft(current, { finalReason: next === 'Otro' ? otherReason.trim() || null : next || null }));
  };
  const replaceAt = (index: number, replacement: QuoteDraft['lines'][number]) =>
    update((current) => editDraft(current, { lines: current.lines.map((line, i) => i === index ? replacement : line) }));
  const clearRemoval = (id: number) => {
    clearTimeout(undoTimers.get(id));
    undoTimers.delete(id);
    setRemovedLines((items) => items.filter((item) => item.id !== id));
  };
  const removeLine = (index: number) => {
    const current = draftRef.current;
    const removed = removeQuoteLine(current.lines, index);
    if (!removed || !update(() => editDraft(current, { lines: current.lines.filter((_, i) => i !== index) }))) return;
    const id = ++removalId.current;
    setRemovedLines((items) => [...items, { ...removed, id }]);
    undoTimers.set(id, setTimeout(() => clearRemoval(id), QUOTE_LINE_UNDO_MS));
    setQuantities({});
  };
  const undoRemoval = (entry: RemovedQuoteLine & { id: number }) => {
    if (!undoTimers.has(entry.id)) return;
    const current = draftRef.current;
    const lines = restoreQuoteLine(current.lines, entry);
    if (lines === current.lines || !update(() => editDraft(current, { lines }))) return;
    clearRemoval(entry.id);
    setQuantities({});
  };
  const canAddLine = draft.lines.length + removedLines.length < LIST_MAX_ITEMS;
  const pickMaterial = (item: MaterialRecord) => {
    const current = draftRef.current;
    const old = typeof pickingMaterial === 'number' ? current.lines[pickingMaterial] : undefined;
    const updated = typeof pickingMaterial === 'number' && old?.type === 'material'
      ? replaceAt(pickingMaterial, lineFromMaterial(item, old.measure, old.qty, current.useSeasonPrices, old.note))
      : canAddLine && update(() => editDraft(current, { lines: [...current.lines, lineFromMaterial(item, 'unidad', '1', current.useSeasonPrices)] }));
    if (updated) setQuantities({});
    setPickingMaterial(null);
  };

  if (pickingClient) return <ClientPicker api={api} onBack={() => { continueAfterClient.current = false; setPickingClient(false); }} onPick={(clientId) => {
    update((current) => editDraft(current, { clientId }));
    setPickingClient(false);
    if (continueAfterClient.current) {
      continueAfterClient.current = false;
      void openPreview();
    }
  }} />;
  if (pickingMaterial !== null) {
    const old = typeof pickingMaterial === 'number' ? draft.lines[pickingMaterial] : undefined;
    const oldId = old?.type === 'material' ? old.materialId : null;
    const alternatives = model?.recipe.find((line) => line.materialId === oldId)?.alternatives ?? [];
    const index = typeof pickingMaterial === 'number' ? pickingMaterial : null;
    const removable = index !== null && old?.type === 'material' && draft.lines.length > 1;
    return <MaterialsPicker enabled={api.phase === 'lista'} materials={materials.filter((item) => item.active && item.id !== oldId)} alternatives={alternatives}
      replacing={old?.type === 'material' ? old.name : null} onPick={pickMaterial} onBack={() => setPickingMaterial(null)}
      onRemove={removable ? () => { removeLine(index); setPickingMaterial(null); } : undefined} />;
  }

  return (
    <View style={styles.page}>
      <BackBar label={backLabel} onPress={() => void exit()} />
      <Screen footer={<View style={styles.footer}>
        <Button label={busy ? 'Guardando…' : 'Lista para enviar'} disabled={busy} onPress={() => void beforePreview()} />
      </View>}>
        <View style={styles.title}>
          <Eyebrow>Cotización desde un ramo</Eyebrow>
          <Title>{draft.title}</Title>
          <Photo uri={image} fallback={bouquetFor(draft.modelId ?? draft.title)} height={150} />
        </View>
        <FinalPrice draft={draft} amount={amount} invalid={showChecks && invalidPrice} times={finalCheck?.effectiveFactorShown ?? null}
          onChangeAmount={(text) => {
            setEnteredAmount(text);
            const finalPriceCents = parseMoney(text);
            if (finalPriceCents !== draftRef.current.finalPriceCents || draftRef.current.manualPriceReferenceCents === null) {
              update((current) => editDraft(current, { finalPriceCents }));
            }
          }}
          suggestion={suggestedPrice !== null && mainReference ? {
            text: `El precio ${referenceName(mainReference)} cambió a ${formatMoney(suggestedPrice)}.`,
            label: `Usar ${formatMoney(suggestedPrice)}`,
            onUse: () => { setEnteredAmount(null); update(useSuggestedPrice); },
          } : null} />
        {belowCost && <Notice tone="warn">Con este precio no cubres lo que te cuesta ({formatMoney(draft.costCents)}).</Notice>}
        {(requiresReason || reason !== '' || !atMainPrice(draft)) && (
          <Chips label={requiresReason ? 'Motivo del precio' : 'Motivo del precio (opcional)'} options={REASONS} value={reason} names={REASON_NAMES} onChange={chooseReason} />
        )}
        {reason === 'Otro' && <Field label="Escribe el motivo" value={otherReason} onChangeText={(text) => {
          setOtherReason(text);
          update((current) => editDraft(current, { finalReason: text.trim() || null }));
        }} />}
        {invalidReason && <Notice tone={showChecks ? 'error' : 'warn'}>{belowCost
          ? 'Elige o escribe un motivo para enviarlo.'
          : 'Este precio está por debajo de lo habitual. Elige o escribe un motivo para enviarlo.'}</Notice>}
        {problem !== '' && <Notice animated tone="error">{problem}</Notice>}
        {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
        {canLeave && <Button variant="secondary" label="Salir sin guardar los últimos cambios" onPress={onBack} />}
        {quoteStaleNotice(pricesChanged, stale.length) && (
          <Card>
            <Notice animated tone="warn">{quoteStaleNotice(pricesChanged, stale.length)}</Notice>
            <Button variant="secondary" label="Usar los precios de hoy" onPress={() => update((current) => repriceDraft(current, materials, undefined, api.catalog?.factors, api.catalog?.pricing.mode))} />
          </Card>
        )}
        <Heading>¿Qué lleva este ramo?</Heading>
        {(model?.variants.length ?? 0) > 0 && model && <Chips label="Tamaño" options={['', ...model.variants.map((item) => item.id)]} value={draft.variantId ?? ''}
          names={Object.fromEntries([['', 'Original'], ...model.variants.map((item) => [item.id, item.label])])}
          onChange={(variantId) => {
            try {
              if (update((current) => resizeDraft(current, variantId || null, model.variants))) setQuantities({});
            } catch {
              setProblem('Revisa las cantidades antes de cambiar de tamaño.');
            }
          }} />}
        <Toggle label="Usar precios de temporada" value={draft.useSeasonPrices} onChange={(value) => update((current) => toggleSeasonPrices(current, materials, value))} />
        <Card style={kit.recipeCard}>
          {draft.lines.map((line, index) => line.type === 'material' ? (
            <RecipeRow key={`${line.materialId}-${index}`} first={index === 0} name={line.name} detail={lineDetail(line)} note={line.note}
              action={{ label: 'Cambiar', accessibilityLabel: `Cambiar o quitar ${line.name}`, onPress: () => setPickingMaterial(index) }}
              stepper={<Stepper value={quantities[index] ?? line.qty} step={line.measure === 'paquete' ? 0.5 : 1} name={line.name}
                unit={unitWord(line.measure === 'paquete' ? 'paquete' : line.recipeUnit, Number(quantities[index] ?? line.qty))}
                invalid={quantities[index] !== undefined && parseQuantity(quantities[index]) === null}
                onChange={(text) => {
                  const qty = parseQuantity(text);
                  if (qty !== null && qty !== line.qty && !replaceAt(index, { ...line, qty })) return;
                  setQuantities((all) => ({ ...all, [index]: text }));
                }} />} />
          ) : (
            <View key={`adjustment-${index}`} style={[kit.recipeLine, index > 0 && kit.recipeLineBorder]}>
              <Text style={kit.recipeName}>{line.label}</Text>
              <Text style={kit.recipeDetail}>{formatMoney(line.amountCents)}</Text>
            </View>
          ))}
          {removedLines.map((entry) => {
            const name = entry.line.type === 'material' ? entry.line.name : entry.line.label;
            return (
              <View key={entry.id} style={[kit.recipeLine, kit.recipeLineBorder, styles.undo]}>
                <Text style={[kit.recipeDetail, styles.flex]}>Quitaste {name}.</Text>
                <Button compact variant="quiet" label="Deshacer" accessibilityLabel={`Deshacer: volver a poner ${name}`} onPress={() => undoRemoval(entry)} />
              </View>
            );
          })}
          <RecipeAddRow label="Agregar flor o insumo" disabled={!canAddLine} onPress={() => setPickingMaterial('new')} />
        </Card>
        {showChecks && invalidQty && <Notice tone="error">Escribe una cantidad mayor que cero en cada línea.</Notice>}
        <Heading>Para tu cliente</Heading>
        <Field label="Nombre del ramo en la tarjeta" value={title} error={invalidTitle ? `Escribe un nombre corto (hasta ${SHORT_TEXT_MAX} caracteres).` : null}
          onChangeText={(text) => {
            setEnteredTitle(text);
            const next = quoteTitleForClient(text);
            if (next !== null && next !== draftRef.current.title) update((current) => editDraft(current, { title: next }));
          }} />
        <ListItem title={client?.name ?? '¿Para quién es?'} detail={client ? 'Cambiar cliente' : 'Elige o agrega un cliente'} onPress={() => setPickingClient(true)} />
        <Button variant="quiet" label="Venta en tienda" disabled={busy || invalidTitle || invalidPrice || invalidQty || invalidReason}
          onPress={() => onCounter(draftRef.current)} />
        {copyName === null ? <Button variant="quiet" label="Guardar como ramo nuevo" onPress={() => { setCopyDone(false); setCopyName(draft.title); }} /> : (
          <Card>
            <Field label="Nombre del ramo nuevo" value={copyName} onChangeText={setCopyName} />
            <Button label="Guardar ramo nuevo" disabled={!copyName.trim() || invalidQty || busy} onPress={() => {
              if (busyRef.current) return;
              busyRef.current = true;
              setBusy(true);
              void change((deps) => saveQuoteAsModel(deps, draftRef.current, copyName.trim(), model?.description ?? '')).then((result) => {
                if (result) { setCopyDone(true); setCopyName(null); }
              }).finally(() => { setBusy(false); busyRef.current = false; });
            }} />
            <Button variant="quiet" label="Cancelar" onPress={() => setCopyName(null)} />
          </Card>
        )}
        {copyDone && <Notice animated tone="ok">El ramo nuevo ya está en tu catálogo.</Notice>}
        {(initial.id || saved) && <Body muted>Si quieres, puedes retomar esta cotización en «Borradores».</Body>}
        {(initial.id || draft !== initial) && (confirmDiscard ? (
          <Card>
            <Body>¿Descartar este borrador? Ya no lo verás en «Borradores».</Body>
            <Row>
              <Button variant="danger" label="Sí, descartar borrador" disabled={busy} onPress={() => void discard()} />
              <Button variant="quiet" label="No, seguir editando" disabled={busy} onPress={() => setConfirmDiscard(false)} />
            </Row>
          </Card>
        ) : <Button variant="quiet" label="Descartar borrador" disabled={busy} onPress={() => setConfirmDiscard(true)} />)}
      </Screen>
    </View>
  );
}

/** What one unit of the line costs, in the words of «Ramo»: «$8.00 c/u» or «$120.00 el paquete». */
function lineDetail(line: Extract<QuoteDraft['lines'][number], { type: 'material' }>): string {
  const price = line.measure === 'paquete' ? `${formatMoney(line.packagePriceCents)} el paquete` : `${formatMoney(unitPriceCents(line))} c/u`;
  return line.seasonApplied ? `${price} · temporada` : price;
}

/** True while the final price is still the main reference, so there is nothing to explain. */
function atMainPrice(draft: QuoteDraft): boolean {
  const main = draft.references[0];
  return !main || draft.finalPriceCents === null || draft.finalPriceCents === main.priceCents;
}

/**
 * The final price as the client will see it on the card: one cream-gold panel with the amount in the serif, written
 * in place, and the references beside it. It replaces the separate reference box and the form field (D-046).
 */
function FinalPrice({ draft, amount, invalid, times, onChangeAmount, suggestion }: {
  draft: QuoteDraft; amount: string; invalid: boolean; times: string | null; onChangeAmount: (text: string) => void;
  suggestion: { text: string; label: string; onUse: () => void } | null;
}) {
  const detail = `${times != null && !times.startsWith('-') ? `Tu costo ×${times}` : ''}${priceDetail(draft)}`.replace(/^ · /, '');
  return (
    <View style={styles.price}>
      <View style={styles.priceTop}>
        <View style={styles.priceMain}>
          <Text style={type.eyebrow}>Tu precio final</Text>
          <View style={[styles.priceEntry, invalid && styles.priceEntryInvalid]}>
            <Text style={styles.priceSign}>$</Text>
            <TextInput value={amount} onChangeText={onChangeAmount} keyboardType="decimal-pad" inputMode="decimal" enterKeyHint="done" selectTextOnFocus
              accessibilityLabel="Tu precio final, lo que vas a cobrar" placeholder="0.00" placeholderTextColor={color.muted} style={styles.priceInput} />
          </View>
        </View>
        <View style={styles.priceRefs}>
          {draft.references.map((reference) => (
            <Text key={reference.factorId} style={styles.priceRef}>{referenceName(reference)}: {formatMoney(reference.priceCents)}</Text>
          ))}
          <Text style={styles.priceRef}>Te cuesta {formatMoney(draft.costCents)}</Text>
        </View>
      </View>
      {detail !== '' && <Text style={styles.priceDetail}>{detail}</Text>}
      {invalid && <Text style={styles.priceError}>Escribe el precio antes de continuar.</Text>}
      {suggestion && (
        <View style={styles.priceSuggestion}>
          <Text style={[styles.priceDetail, styles.flex]}>{suggestion.text}</Text>
          <Button compact variant="secondary" label={suggestion.label} onPress={suggestion.onUse} />
        </View>
      )}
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

function MaterialsPicker({ enabled, materials, alternatives, replacing, onPick, onRemove, onBack }: {
  enabled: boolean; materials: MaterialRecord[]; alternatives: string[]; replacing: string | null; onPick: (item: MaterialRecord) => void;
  onRemove?: () => void; onBack: () => void;
}) {
  const [query, setQuery] = useState('');
  useBack(onBack, enabled);
  const hits = searchMaterials(materials, query);
  const options = materials.filter((item) => hits.some((hit) => hit.id === item.id));
  const preferred = options.filter((item) => alternatives.includes(item.id));
  const rest = options.filter((item) => !alternatives.includes(item.id));
  const row = (item: MaterialRecord) => <ListItem key={item.id} title={item.name} detail={describeInsumo(item)} onPress={() => onPick(item)} />;
  return (
    <View style={styles.page}>
      <BackBar label="Cotización" onPress={onBack} />
      <Screen>
        <Title>{replacing ? `Cambiar ${replacing}` : 'Elige una flor o un insumo'}</Title>
        {onRemove && replacing && <Button variant="secondary" label={`Quitar ${replacing} de esta cotización`} onPress={onRemove} />}
        <SearchBox value={query} onChangeText={setQuery} placeholder="Busca por nombre" />
        {preferred.length > 0 && <><Heading>Alternativas del ramo</Heading>{preferred.map(row)}</>}
        {preferred.length > 0 && rest.length > 0 && <Heading>Todas tus flores e insumos</Heading>}
        {rest.map(row)}
        {options.length === 0 && <Body muted>No encontré flores o insumos disponibles.</Body>}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.cream },
  title: { gap: space.sm },
  footer: { padding: space.lg, backgroundColor: color.paper, borderTopWidth: 1, borderTopColor: color.line },
  flex: { flex: 1 },
  undo: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  price: { backgroundColor: color.softGold, borderRadius: radius.xl, padding: space.lg, gap: space.sm },
  priceTop: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: space.md },
  priceMain: { flex: 1, gap: 2 },
  priceEntry: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', borderBottomWidth: 1.5, borderBottomColor: 'rgba(117, 91, 0, 0.28)' },
  priceEntryInvalid: { borderBottomColor: color.danger },
  priceSign: { fontFamily: fontAssets.serif, fontSize: 30, color: color.ink, marginRight: 2 },
  priceInput: { ...textInputTarget, minWidth: 120, maxWidth: 190, fontFamily: fontAssets.serif, fontSize: 34, color: color.ink, paddingVertical: 2, paddingHorizontal: 0 },
  priceRefs: { alignItems: 'flex-end', gap: 2, paddingBottom: 6 },
  priceRef: { fontFamily: fontAssets.sans, fontSize: 12.5, lineHeight: 17, color: color.text },
  priceDetail: { fontFamily: fontAssets.sans, fontSize: 13, lineHeight: 19, color: color.goldInk },
  priceError: { fontFamily: fontAssets.sansSemibold, fontSize: 13, color: color.danger },
  priceSuggestion: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingTop: space.sm, borderTopWidth: 1, borderTopColor: 'rgba(117, 91, 0, 0.18)' },
});
