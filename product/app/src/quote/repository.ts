import { normalizeName, trimDecimal, type Material, type Variant } from '../../../shared/src/domain/catalog';
import { NOTE_MAX, SHORT_TEXT_MAX, validateRecord } from '../../../shared/src/domain/dictionary';
import type { Factor } from '../../../shared/src/domain/pricing';
import type { ReferencePhoto } from '../../../shared/src/domain/reference-photos';
import {
  activeQuotePromo, DEFAULT_QUOTE_VALID_DAYS, factorsOf, lineFromMaterial, linesFromModel,
  refreshLines, staleLines, storedNumbers, transitionAllowed, validUntilFor, WRITTEN_BY_SEND, ACCEPTED_VERSION,
  type ClientChannel, type QuoteEntry, type QuoteMaterialLine, type QuoteReference, type QuoteSnapshotLine, type QuoteStatus,
} from '../../../shared/src/domain/quote';
import { budgetCharge, budgetOptions, lastChargedPrices, normalFloorCents, type BudgetResult } from '../../../shared/src/domain/budget';
import { Rational } from '../../../shared/src/domain/rational';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { LocalWriteScopeError } from '../../../shared/src/protocol/engine';
import type { LocalRecord, RecordStore } from '../../../shared/src/protocol/store';
import { normalizePhone, type Fields, type FieldValue } from '../../../shared/src/protocol/types';
import { ValidationError, loadCatalog, saveModel, type CatalogDeps, type ModelRecord } from '../catalog/repository';
import { completePhone, looksLikePhone, visibleText } from './phone';
import { photoFields, readPhotos } from './referencePhotos';
import { addClientReadGap, clientReadGaps } from './unreadableClients';
import { unwatchUnsent, watchUnsent } from './unsentWatch';
import { isBinned555 } from '../../../shared/src/domain/bin555';
import { parseClientPortrait117, readInstagramHandle117 } from '../../../shared/src/domain/client-portrait117';

interface QuoteValues {
  entry: QuoteEntry;
  modelId: string | null;
  variantId: string | null;
  clientId: string | null;
  title: string;
  lines: QuoteSnapshotLine[];
  useSeasonPrices: boolean;
  costCents: number;
  references: QuoteReference[];
  finalPriceCents: number | null;
  manualPriceReferenceCents: number | null;
  effectiveFactor: string | null;
  finalReason: string | null;
  shareImage: boolean;
  /** Monto de la clienta cuando se cotizó «Por presupuesto» (#48); viaja hasta la cotización guardada. */
  budgetCents: number | null;
  /** Fotos que mandó la clienta (#92). Privadas: nunca entran en lo que se comparte. */
  photos?: ReferencePhoto[];
}

export interface QuoteRecord extends QuoteValues {
  id: string;
  status: QuoteStatus;
  createdBy: string;
  createdAt: string;
  sentAt: string | null;
  validUntil: string | null;
  shareDescription: string | null;
  shareDepositPercent: number | null;
  /** Catalog photo of the bouquet when the quote was sent; never the client's reference image (D-022). */
  sharePhotoKey: string | null;
  acceptedAt: string | null;
  closedAt: string | null;
}

export interface QuoteDraft extends QuoteValues {
  id: string | null;
  status: 'borrador';
  /** Last saved values displayed by this editor, allowing an acknowledgement without overwriting a newer edit. */
  base: Fields | null;
}

export interface ClientInput {
  name: string;
  phone: string;
  channel: ClientChannel;
  notes: string;
  portrait117?: string | null;
  instagramHandle117?: string | null;
}

export interface ClientRecord {
  id: string;
  name: string;
  phone: string | null;
  channel: ClientChannel;
  notes: string | null;
  createdAt: string;
  /** In the bin since this instant (#555): out of Clientes and the pickers; orders and quotes still show it. */
  binnedAt117?: string;
  portrait117?: string | null;
  instagramHandle117?: string | null;
}

export interface QuoteBook {
  quotes: QuoteRecord[];
  /** Quotes made by the quoter that this version cannot read, for example after a newer version adds a field. */
  unreadable: number;
  unreadableClientIds: ReadonlySet<string>;
  unreadableWithoutClient: boolean;
  clients: ClientRecord[];
  validDays: number;
  depositPercent: number;
}

const optionalText = (value: FieldValue | undefined) => typeof value === 'string' && value !== '' ? value : null;
const optionalNumber = (value: FieldValue | undefined) => typeof value === 'number' ? value : null;

function readQuote(record: LocalRecord): QuoteRecord | null {
  // The pre-quoter spike records have no snapshot. They cannot be opened as real quotes.
  if (validateRecord('quote', record.fields) || record.fields.draft117 != null) return null;
  return presentQuote(record.id, record.fields);
}

const spikeQuoteFields = new Set(['totalCents', 'clientId', 'name', 'note']);

function isSpikeQuote(fields: Fields): boolean {
  return typeof fields.totalCents === 'number' && Object.keys(fields).every((field) => spikeQuoteFields.has(field));
}

function presentQuote(id: string, fields: Fields): QuoteRecord {
  const photos = readPhotos(fields);
  return {
    id,
    entry: fields.entry as QuoteEntry,
    modelId: optionalText(fields.modelId),
    variantId: optionalText(fields.variantId),
    clientId: optionalText(fields.clientId),
    title: fields.title as string,
    lines: JSON.parse(fields.lines as string) as QuoteSnapshotLine[],
    useSeasonPrices: fields.useSeasonPrices === true,
    costCents: fields.costCents as number,
    references: JSON.parse(fields.references as string) as QuoteReference[],
    finalPriceCents: optionalNumber(fields.finalPriceCents),
    manualPriceReferenceCents: optionalNumber(fields.manualPriceReferenceCents),
    effectiveFactor: optionalText(fields.effectiveFactor),
    finalReason: optionalText(fields.finalReason),
    shareImage: fields.shareImage === true,
    budgetCents: optionalNumber(fields.budgetCents),
    status: fields.status as QuoteStatus,
    createdBy: fields.createdBy as string,
    createdAt: fields.createdAt as string,
    sentAt: optionalText(fields.sentAt),
    validUntil: optionalText(fields.validUntil),
    shareDescription: optionalText(fields.shareDescription),
    shareDepositPercent: optionalNumber(fields.shareDepositPercent),
    sharePhotoKey: optionalText(fields.sharePhotoKey),
    acceptedAt: optionalText(fields.acceptedAt),
    closedAt: optionalText(fields.closedAt),
    ...(photos.length > 0 ? { photos } : {}),
  };
}

/**
 * Guarda las fotos de la clienta en un borrador, aparte de la receta y del precio. El cambio se aplica sobre las fotos
 * que hay al guardar, no sobre las que se veían: la galería puede tardar y el otro teléfono, agregar una.
 */
export async function saveQuotePhotos(
  deps: CatalogDeps, id: string, change: readonly ReferencePhoto[] | ((saved: ReferencePhoto[]) => readonly ReferencePhoto[]),
): Promise<QuoteRecord> {
  for (let attempt = 0; ; attempt += 1) {
    const existing = await deps.store.getRecord('quote', id);
    if (!existing || existing.deleted) throw new Error('Esta cotización ya no está disponible.');
    let moved = false;
    const assertSame = (current: LocalRecord) => {
      if (current.fields.draft117 != null || current.fields.status !== 'borrador') throw new Error('Esta cotización ya no es un borrador.');
      moved = current.fields.imageKeys !== existing.fields.imageKeys || current.fields.imageNotes !== existing.fields.imageNotes;
      if (moved) throw new Error('Llegó otra foto. Intenta otra vez.');
    };
    assertSame(existing);
    const patch = photoFields(typeof change === 'function' ? change(readPhotos(existing.fields)) : change, existing.fields);
    const updated = { ...existing.fields, ...patch };
    quoteValidation('quote', updated);
    try {
      await deps.engine.update('quote', id, patch, assertSame);
      return presentQuote(id, updated);
    } catch (error) {
      if (!moved || attempt >= 2) throw error;
    }
  }
}

/** An anonymized client (#97, retention) is treated like a merged or deleted one: never listed nor offered. */
function readClient(record: LocalRecord): ClientRecord | null {
  if (validateRecord('client', record.fields) || record.fields.mergedInto || record.fields.anonymizedAt) return null;
  const portrait117 = parseClientPortrait117(record.fields.portrait117);
  const instagramHandle117 = readInstagramHandle117(record.fields.instagramHandle117);
  return {
    id: record.id,
    name: record.fields.name as string,
    phone: typeof record.fields.phone === 'string' ? normalizePhone(record.fields.phone) || null : null,
    channel: record.fields.channel as ClientChannel,
    notes: optionalText(record.fields.notes),
    createdAt: record.fields.createdAt as string,
    ...(isBinned555(record.fields) ? { binnedAt117: String(record.fields.binnedAt117) } : {}),
    ...(portrait117 !== null ? { portrait117 } : {}),
    ...(instagramHandle117 !== null ? { instagramHandle117 } : {}),
  };
}

function settingValues(fields: Fields | undefined): Pick<QuoteBook, 'validDays' | 'depositPercent'> {
  const days = optionalNumber(fields?.quoteValidDays);
  const deposit = optionalNumber(fields?.depositPercent);
  return {
    validDays: days !== null && Number.isInteger(days) && days >= 1 && days <= 60 ? days : DEFAULT_QUOTE_VALID_DAYS,
    depositPercent: deposit !== null && Number.isInteger(deposit) && deposit >= 0 && deposit <= 100
      ? deposit : (SEED_SETTINGS.depositPercent as number),
  };
}

export function readQuotes(records: LocalRecord[]): QuoteBook {
  const quotes: QuoteRecord[] = [];
  const clients: ClientRecord[] = [];
  let unreadable = 0;
  const gaps = clientReadGaps();
  let settings: Fields | undefined;
  for (const record of records) {
    if (record.deleted) continue;
    if (record.entity === 'quote') {
      const quote = readQuote(record);
      if (quote) quotes.push(quote);
      else if (!isSpikeQuote(record.fields)) {
        // Cotizar keeps its existing count; Clientes also needs to know about incomplete snapshots.
        if ('references' in record.fields && 'lines' in record.fields) unreadable += 1;
        addClientReadGap(gaps, record.fields.clientId);
      }
    } else if (record.entity === 'client') {
      const client = readClient(record);
      if (client) clients.push(client);
    } else if (record.entity === 'setting' && record.id === SETTING_ID) {
      settings = record.fields;
    }
  }
  quotes.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || a.id.localeCompare(b.id));
  clients.sort((a, b) => normalizeName(a.name).localeCompare(normalizeName(b.name), 'es') || a.id.localeCompare(b.id));
  return { quotes, unreadable, ...gaps, clients, ...settingValues(settings) };
}

export async function loadQuotes(store: RecordStore): Promise<QuoteBook> {
  return readQuotes(await store.listRecords());
}

function editableFields(quote: QuoteValues): Fields {
  return {
    variantId: quote.variantId,
    clientId: quote.clientId,
    title: quote.title.trim(),
    lines: JSON.stringify(quote.lines),
    useSeasonPrices: quote.useSeasonPrices,
    costCents: quote.costCents,
    references: JSON.stringify(quote.references),
    finalPriceCents: quote.finalPriceCents,
    manualPriceReferenceCents: quote.manualPriceReferenceCents,
    effectiveFactor: quote.effectiveFactor,
    finalReason: quote.finalReason?.trim() || null,
  };
}

function newDraft(values: Pick<QuoteValues, 'entry' | 'modelId' | 'variantId' | 'clientId' | 'title' | 'lines' | 'useSeasonPrices'> & { budgetCents?: number | null }, factors: Factor[], mode: QuoteReference['pricingMode']): QuoteDraft {
  const { lines, budgetCents = null, ...rest } = values;
  const orderedFactors = orderedQuoteFactors(factors);
  const numbers = storedNumbers(lines, orderedFactors, null);
  const finalPriceCents = numbers.references[0]?.priceCents ?? null;
  return {
    ...rest,
    lines,
    budgetCents,
    id: null,
    status: 'borrador',
    base: null,
    finalPriceCents,
    manualPriceReferenceCents: null,
    finalReason: null,
    shareImage: false,
    ...storedNumbers(lines, orderedFactors, finalPriceCents, mode),
  };
}

/** Just opening the editor does not write a record. */
export function openBouquetQuote(
  model: ModelRecord,
  materials: Material[],
  factors: Factor[],
  variantId: string | null = null,
  useSeasonPrices = false,
  mode?: QuoteReference['pricingMode'],
): QuoteDraft {
  const lines = linesFromModel(model, new Map(materials.map((material) => [material.id, material])), variantId, useSeasonPrices);
  assertRepresentableLines(lines);
  return newDraft({
    entry: 'modelo', modelId: model.id, variantId, clientId: null, title: model.name, useSeasonPrices,
    lines,
  }, factors, mode);
}

/**
 * «Por presupuesto» (#48, P-09 A): el ramo elegido por monto. Si entra, se cobra el monto o el 100 %, lo que sea
 * menor; el monto escrito se queda fijo al cambiar la receta y el 100 % queda ligado a la regla. Si ninguno entra,
 * abre al 100 % para ir quitando flores. Abrir el editor no escribe nada.
 */
export function openBudgetQuote(
  model: ModelRecord,
  materials: Material[],
  factors: Factor[],
  variantId: string | null,
  budgetCents: number,
  mode?: QuoteReference['pricingMode'],
): QuoteDraft {
  const lines = linesFromModel(model, new Map(materials.map((material) => [material.id, material])), variantId, false);
  assertRepresentableLines(lines);
  const draft = newDraft({
    entry: 'presupuesto', modelId: model.id, variantId, clientId: null, title: model.name, useSeasonPrices: false, lines, budgetCents,
  }, factors, mode);
  const full = draft.references[0]?.priceCents ?? null;
  const floor = normalFloorCents(draft.references);
  if (full === null || floor === null || budgetCents < floor || budgetCents >= full) return draft;
  return editDraft(draft, { finalPriceCents: budgetCharge(budgetCents, full) });
}

/** A flower or supply picked in «Ramo especial» (#49) and how many, as the florist wrote it. */
export interface ScratchPick { materialId: string; qty: string }

/**
 * The amount of a pick as a recipe line takes it, or null when it does not count. What is still being typed counts as
 * written: «.5» is 0.5 and «5.» is 5, so what the box shows is what the recipe and the sum use (revisión nube #49, M1).
 */
export function pickQty(qty: string): string | null {
  let amount = qty.trim();
  if (amount.startsWith('.')) amount = `0${amount}`;
  if (amount.endsWith('.')) amount = amount.slice(0, -1);
  amount = amount.replace(/^0+(?=\d)/, '');
  return QUOTE_LINE_QTY.test(amount) && Number(amount) > 0 ? amount : null;
}

/**
 * The quote lines of «Ramo especial», in the order picked; a pick without a positive amount or out of the catalog is left
 * out. With season prices on, a flower enters with its season price, as in the editor (revisión nube #49, m1).
 */
export function scratchLines(materials: readonly Material[], picks: readonly ScratchPick[], useSeasonPrices = false): QuoteMaterialLine[] {
  const byId = new Map(materials.map((material) => [material.id, material]));
  return picks.flatMap(({ materialId, qty }) => {
    const material = byId.get(materialId);
    const amount = pickQty(qty);
    if (!material || !material.active || amount === null) return [];
    return [lineFromMaterial(material, 'unidad', amount, useSeasonPrices)];
  });
}

/**
 * What «Ramo especial» costs at 100 % while the florist picks, or null before the first flower (#49). With the draft
 * open in season prices, the flowers count at their season price, as the editor shows (re-revisión nube #49, m-N2).
 */
export function scratchFullCents(
  materials: readonly Material[], factors: Factor[], picks: readonly ScratchPick[], useSeasonPrices = false,
): number | null {
  const lines = scratchLines(materials, picks, useSeasonPrices);
  if (lines.length === 0) return null;
  return storedNumbers(lines, orderedQuoteFactors(factors), null).references[0]?.priceCents ?? null;
}

/**
 * «Ramo especial» (#49, P-09 A, F-03): a quote from zero, with no bouquet behind it. It opens at 100 %, linked to the
 * rule, so the price follows the recipe. Coming from «Por presupuesto», the amount travels and the editor says how far
 * the price goes over it. Opening the editor writes nothing; the first save needs at least one line.
 */
export function openScratchQuote(
  materials: readonly Material[],
  factors: Factor[],
  picks: readonly ScratchPick[],
  budgetCents: number | null = null,
  mode?: QuoteReference['pricingMode'],
): QuoteDraft {
  const lines = scratchLines(materials, picks);
  if (lines.length === 0) throw new Error('Elige al menos una flor o un insumo.');
  return newDraft({
    entry: 'cero', modelId: null, variantId: null, clientId: null, title: SCRATCH_TITLE, useSeasonPrices: false, lines, budgetCents,
  }, factors, mode);
}

/**
 * What a «Ramo especial» draft has, as picks: its flowers and supplies counted by unit, in the order of its recipe. A
 * flower the editor has in more than one line by unit («Agregar» adds another) is one pick with their sum, so its row
 * shows what the draft has and + adds one (re-revisión nube #49, m-N1).
 */
export function scratchPicks(lines: readonly QuoteSnapshotLine[]): ScratchPick[] {
  const sums = new Map<string, Rational>();
  for (const line of lines) {
    if (line.type !== 'material' || line.measure !== 'unidad') continue;
    sums.set(line.materialId, (sums.get(line.materialId) ?? Rational.of(0)).add(Rational.fromDecimal(line.qty)));
  }
  return [...sums].map(([materialId, sum]) => ({ materialId, qty: trimDecimal(sum.toFixed(7)) }));
}

/** The amount by unit of each flower in a recipe, summed over its lines, to compare with what the list asks. */
function unitSums(lines: readonly QuoteSnapshotLine[]): Map<string, string> {
  return new Map(scratchPicks(lines).map(({ materialId, qty }) => [materialId, qty]));
}

/** Whether two lists of picks hold the same flowers in the same amounts (2 and 2.0 are the same). */
export function samePicks(a: readonly ScratchPick[], b: readonly ScratchPick[]): boolean {
  const amounts = (picks: readonly ScratchPick[]) => picks.flatMap(({ materialId, qty }) => {
    const amount = pickQty(qty);
    return amount === null ? [] : [`${materialId}:${Number(amount)}`];
  }).join('|');
  return amounts(a) === amounts(b);
}

/**
 * Back from the editor, «Seguir» opens the same draft and not a new one (Orquestador, Edge review of #49). Without
 * changes it is the draft as saved, price and client included. With other flowers its recipe changes: a flower that
 * stays keeps its line with the new amount, one that left goes, a new one is added, and the price follows the rule the
 * editor uses when the recipe changes (a typed price stays; one linked to the rule follows it).
 */
export function reopenScratchQuote(record: QuoteRecord, materials: readonly Material[], picks: readonly ScratchPick[]): QuoteDraft {
  const draft = draftFromRecord(record);
  if (samePicks(scratchPicks(record.lines), picks)) return draft;
  const wanted = new Map(picks.flatMap(({ materialId, qty }) => {
    const amount = pickQty(qty);
    return amount === null ? [] : [[materialId, amount] as const];
  }));
  // A flower whose amount did not change keeps its lines as they are. One that changed is left in its first line by unit
  // with the new amount, so two lines do not both take it (re-revisión nube #49, m-N1).
  const had = unitSums(record.lines);
  const placed = new Set<string>();
  const kept = record.lines.flatMap((line): QuoteSnapshotLine[] => {
    if (line.type !== 'material' || line.measure !== 'unidad') return [line];
    const qty = wanted.get(line.materialId);
    if (qty === undefined) return [];
    const before = had.get(line.materialId);
    if (before !== undefined && Number(before) === Number(qty)) return [line];
    if (placed.has(line.materialId)) return [];
    placed.add(line.materialId);
    return [{ ...line, qty }];
  });
  // Only lines by unit come from the list: a flower the editor counts by package stays, and picking it by unit adds a
  // line by unit beside it instead of being lost (revisión nube #49, m2).
  const present = new Set(kept.flatMap((line) => line.type === 'material' && line.measure === 'unidad' ? [line.materialId] : []));
  const added = scratchLines(materials, picks.filter(({ materialId }) => !present.has(materialId)), record.useSeasonPrices);
  const lines = [...kept, ...added];
  if (lines.length === 0) throw new Error('Elige al menos una flor o un insumo.');
  return editDraft(draft, { lines });
}

export const SCRATCH_TITLE = 'Ramo especial';
const CLIENT_KINDS = new Set(['flor', 'surtido', 'follaje']);

/**
 * The list the card of a «Ramo especial» carries, one line each: «Rosas rojas, 12 tallos». Without it the client would
 * see only a name and a total (P-09, Decisión). It lists what she sees in the bouquet (flowers, assortments and foliage),
 * or every line when there is none of those. It fits the card's 500 characters; the rest is counted at the end.
 */
export function scratchCardList(lines: readonly QuoteSnapshotLine[]): string {
  const materials = lines.filter((line): line is QuoteMaterialLine => line.type === 'material');
  const seen = materials.filter((line) => CLIENT_KINDS.has(line.kind));
  const shown = (seen.length > 0 ? seen : materials).map((line) => {
    const amount = Number(line.qty);
    return `${line.name}, ${trimDecimal(line.qty)} ${recipeQuantityUnit117(line, amount)}`;
  });
  const kept: string[] = [];
  for (const [index, entry] of shown.entries()) {
    const rest = shown.length - index - 1;
    const tail = rest > 0 ? `\ny ${rest} más` : '';
    if ([...kept, entry].join('\n').length + tail.length > NOTE_MAX) {
      kept.push(`y ${shown.length - index} más`);
      break;
    }
    kept.push(entry);
  }
  return kept.join('\n');
}

const UNIT_PLURAL: Record<string, string> = { tallo: 'tallos', pieza: 'piezas', varita: 'varitas', manojo: 'manojos', pliego: 'pliegos', cuadro: 'cuadros', metro: 'metros', paquete: 'paquetes', caja: 'cajas' };

export function recipeQuantityUnit117(line: QuoteMaterialLine, amount: number): string {
  const unit = line.measure === 'paquete' ? 'paquete' : line.recipeUnit;
  return amount <= 1 ? unit : (UNIT_PLURAL[unit] ?? `${unit}s`);
}

/** Los ramos que entran en el monto, o los 3 más cercanos, con su último precio cobrado (#48). */
export function budgetChoices(
  catalog: { models: ModelRecord[]; materials: Material[]; factors: Factor[] },
  quotes: readonly QuoteRecord[],
  budgetCents: number,
): BudgetResult {
  return budgetOptions(budgetCents, catalog.models, catalog.materials, orderedQuoteFactors(catalog.factors), lastChargedPrices(quotes));
}

export function recoverQuoteDraft(values: Pick<QuoteValues, 'entry' | 'modelId' | 'variantId' | 'clientId' | 'title' | 'lines' | 'finalPriceCents'>, factors: Factor[], mode?: QuoteReference['pricingMode']): QuoteDraft {
  const { finalPriceCents, ...snapshot } = values;
  return editDraft(newDraft({ ...snapshot, useSeasonPrices: false }, factors, mode), { finalPriceCents });
}

export function draftFromRecord(quote: QuoteRecord): QuoteDraft {
  if (quote.status !== 'borrador') throw new Error('Esta cotización ya no es un borrador.');
  const reference = quote.references[0]?.priceCents ?? null;
  // A rule price the florist chose stays linked to its rule (P-03): it is not a typed amount, even below the 100 %.
  const linked = quote.manualPriceReferenceCents === null
    && quote.references.some((item) => item.selected === true && item.priceCents === quote.finalPriceCents);
  const manualPriceReferenceCents = linked ? null
    : quote.manualPriceReferenceCents ?? (quote.finalPriceCents !== reference ? reference : null);
  return { ...quote, manualPriceReferenceCents, status: 'borrador', base: editableFields(quote) };
}

type QuoteEdits = Pick<QuoteDraft, 'title' | 'variantId' | 'clientId' | 'lines' | 'useSeasonPrices' | 'finalPriceCents' | 'finalReason'>;

function chosenReference(draft: QuoteDraft): QuoteReference | undefined {
  const explicit = draft.references.find((reference) => reference.selected === true);
  if (explicit) return explicit;
  const legacy = activeQuotePromo(draft);
  return legacy ? draft.references.find((reference) => reference.factorId === legacy.factorId) : undefined;
}

function recordReferenceChoice(references: QuoteReference[], selected: QuoteReference | undefined, price: number | null): QuoteReference[] {
  const match = selected && references.find((reference) => reference.factorId === selected.factorId
    && Boolean(reference.isPromo) === Boolean(selected.isPromo) && reference.priceCents === price);
  if (match) return references.map((reference) => reference === match ? { ...reference, selected: true } : reference);
  if (!references.some((reference) => reference.isPromo)) return references;
  // Distinguish an explicit custom amount from an older draft that has no choice metadata.
  return references.map((reference, index) => index === 0 ? { ...reference, selected: false } : reference);
}

/**
 * The rule price the final price follows (P-03): a price chosen from the rule, never a typed amount. While it holds,
 * changing the recipe recalculates the final price with that rule instead of freezing it.
 */
function linkedReference(draft: QuoteDraft): QuoteReference | undefined {
  if (draft.manualPriceReferenceCents !== null) return undefined;
  const explicit = draft.references.find((reference) => reference.selected === true);
  return explicit && explicit.priceCents === draft.finalPriceCents ? explicit : undefined;
}

function followLink(draft: QuoteDraft, link: QuoteReference | undefined): QuoteDraft {
  if (!link || draft.manualPriceReferenceCents !== null) return draft;
  const target = draft.references.find((reference) => reference.factorId === link.factorId
    && Boolean(reference.isPromo) === Boolean(link.isPromo));
  if (!target) return draft;
  const numbers = storedNumbers(draft.lines, factorsOf(draft.references), target.priceCents, draft.references[0]?.pricingMode);
  return {
    ...draft, ...numbers, finalPriceCents: target.priceCents,
    references: recordReferenceChoice(numbers.references, target, target.priceCents),
  };
}

export function editDraft(draft: QuoteDraft, changes: Partial<QuoteEdits>): QuoteDraft {
  return followLink(applyEdits(draft, changes), 'finalPriceCents' in changes ? undefined : linkedReference(draft));
}

function applyEdits(draft: QuoteDraft, changes: Partial<QuoteEdits>): QuoteDraft {
  const next = { ...draft, ...changes };
  const factors = factorsOf(draft.references);
  const mode = draft.references[0]?.pricingMode;
  const manualEdit = 'finalPriceCents' in changes;
  const previousSelected = manualEdit ? undefined : chosenReference(draft);
  const numbers = storedNumbers(next.lines, factors, next.finalPriceCents, mode);
  const reference = numbers.references[0]?.priceCents ?? null;
  if (manualEdit) next.manualPriceReferenceCents = reference;
  if (next.manualPriceReferenceCents === null && next.finalPriceCents !== reference) {
    return { ...next, finalPriceCents: reference, ...storedNumbers(next.lines, factors, reference, mode) };
  }
  const references = recordReferenceChoice(numbers.references, previousSelected, next.finalPriceCents);
  return { ...next, ...numbers, references };
}

export function selectQuoteReference(draft: QuoteDraft, factorId: string): QuoteDraft {
  const chosen = draft.references.find((item) => item.factorId === factorId);
  if (!chosen) return draft;
  const factors = factorsOf(draft.references);
  const mode = draft.references[0]?.pricingMode;
  const numbers = storedNumbers(draft.lines, factors, chosen.priceCents, mode);
  const references = recordReferenceChoice(numbers.references, chosen, chosen.priceCents);
  // Choosing a rule price links the final price to that rule; only a typed amount is a fixed override (P-03).
  return { ...draft, ...numbers, references, finalPriceCents: chosen.priceCents, manualPriceReferenceCents: null };
}

export function useSuggestedPrice(draft: QuoteDraft): QuoteDraft {
  return editDraft({ ...draft, manualPriceReferenceCents: null }, {});
}

export function changedPriceSuggestion(draft: QuoteDraft): number | null {
  const reference = draft.references[0]?.priceCents ?? null;
  // Charging the client's budget is not an amount to correct: stay quiet while it stays inside the rule, between the
  // lowest regular price and the 100 % (#48). Once the recipe grows past it the budget is a discount, so say why.
  const floor = normalFloorCents(draft.references);
  if (draft.budgetCents !== null && draft.finalPriceCents === draft.budgetCents && reference !== null && reference >= draft.budgetCents
    && floor !== null && floor <= draft.budgetCents) return null;
  return draft.manualPriceReferenceCents !== null && draft.manualPriceReferenceCents !== reference ? reference : null;
}

const QUOTE_LINE_QTY = /^\d{1,9}(?:\.\d{1,7})?$/;
const unscaledByLine = new WeakMap<QuoteSnapshotLine, Rational>();

function formatScaledQuantity(value: Rational): string {
  const exact7 = trimDecimal(value.toFixed(7));
  if (Rational.fromDecimal(exact7).compare(value) === 0) return exact7;
  // Divisions after manual edits (e.g., 1 / 3) may be non-terminating; keep 3 decimals for catalog copy
  // unless rounding to 3 places would collapse a valid positive quote quantity to zero (e.g., 0.001 / 3).
  const approx3 = trimDecimal(value.toFixed(3));
  return approx3 !== '0' ? approx3 : exact7;
}

function assertRepresentableLines(lines: readonly QuoteSnapshotLine[]): void {
  for (const line of lines) {
    if (line.type !== 'material') continue;
    if (line.qty === '0') throw new Error('Con ese tamaño, una cantidad quedaría en cero.');
    if (!QUOTE_LINE_QTY.test(line.qty)) throw new Error('Con ese tamaño, una cantidad pasa del límite permitido.');
  }
}

/** Resizes the quantities shown in the editor, including lines added or changed since opening it. */
export function resizeDraft(draft: QuoteDraft, variantId: string | null, variants: Variant[]): QuoteDraft {
  if (draft.variantId === variantId) return draft;
  const before = Rational.fromDecimal(variants.find((variant) => variant.id === draft.variantId)?.multiplier ?? '1');
  const after = Rational.fromDecimal(variants.find((variant) => variant.id === variantId)?.multiplier ?? '1');
  const bases = draft.lines.map((line) => {
    if (line.type !== 'material') return null;
    return unscaledByLine.get(line) ?? Rational.fromDecimal(line.qty).div(before);
  });
  const lines = draft.lines.map((line, index) => {
    if (line.type !== 'material') return line;
    const base = bases[index] as Rational;
    return { ...line, qty: formatScaledQuantity(base.mul(after)) };
  });
  assertRepresentableLines(lines);
  lines.forEach((line, index) => {
    const base = bases[index];
    if (base) unscaledByLine.set(line, base);
  });
  return editDraft(draft, { lines, variantId });
}

export function draftStaleLines(quote: Pick<QuoteRecord, 'status' | 'lines' | 'useSeasonPrices'>, materials: Material[]): number[] {
  if (quote.status !== 'borrador') return [];
  const byId = new Map(materials.map((material) => [material.id, material]));
  return staleLines(quote.lines, byId, quote.useSeasonPrices);
}

function orderedQuoteFactors(factors: Factor[]): Factor[] {
  return [...factors].sort((a, b) => Number(b.isBase) - Number(a.isBase));
}

export function draftPricesChanged(draft: Pick<QuoteDraft, 'references'>, factors: Factor[], mode?: QuoteReference['pricingMode']): boolean {
  if (mode !== undefined && (draft.references[0]?.pricingMode ?? 'independent') !== mode) return true;
  const previous = factorsOf(draft.references);
  const current = orderedQuoteFactors(factors);
  return previous.length !== current.length || current.some((factor, index) => {
    const before = previous[index];
    return !before || before.id !== factor.id || before.label !== factor.label
      || !Rational.fromDecimal(before.multiplier).sub(Rational.fromDecimal(factor.multiplier)).isZero()
      || before.isBase !== factor.isBase
      || Boolean(before.isPromo) !== Boolean(factor.isPromo);
  });
}

export function repriceDraft(
  draft: QuoteDraft, materials: Material[], useSeasonPrices = draft.useSeasonPrices,
  factors = factorsOf(draft.references), mode = draft.references[0]?.pricingMode,
): QuoteDraft {
  const lines = refreshLines(draft.lines, new Map(materials.map((material) => [material.id, material])), useSeasonPrices);
  lines.forEach((line, index) => {
    const oldLine = draft.lines[index];
    const base = oldLine ? unscaledByLine.get(oldLine) : undefined;
    if (base) unscaledByLine.set(line, base);
  });
  const numbers = storedNumbers(lines, orderedQuoteFactors(factors), draft.finalPriceCents, mode);
  const references = recordReferenceChoice(numbers.references, chosenReference(draft), draft.finalPriceCents);
  return followLink(editDraft({ ...draft, references }, { lines, useSeasonPrices }), linkedReference(draft));
}

/**
 * «Usar precios de temporada»: only the lines whose flower has a season price switch price; every other line keeps the
 * price it was quoted with, so a pending price notice stays until the florist chooses «Usar los precios de hoy».
 */
export function toggleSeasonPrices(draft: QuoteDraft, materials: Material[], useSeasonPrices: boolean): QuoteDraft {
  const byId = new Map(materials.map((material) => [material.id, material]));
  const lines = draft.lines.map((line) => {
    if (line.type !== 'material') return line;
    const material = byId.get(line.materialId);
    const selectedPresentation =
      material && line.presentationId
        ? material.presentations?.find((presentation) => presentation.id === line.presentationId)
        : null;
    if (
      !material ||
      !material.active ||
      line.presentationMissing ||
      (line.colorId != null &&
        !material.colors?.some((color) => color.id === line.colorId)) ||
      (line.presentationId &&
        (!selectedPresentation || typeof selectedPresentation.packagePriceCents !== 'number')) ||
      (selectedPresentation &&
        selectedPresentation.colorId != null &&
        selectedPresentation.colorId !== line.colorId) ||
      typeof (selectedPresentation ?? material).seasonPriceCents !== 'number'
    ) return line;
    const updated = lineFromMaterial(material, line.measure, line.qty, useSeasonPrices, line.note ?? null, line.presentationId, line.colorId);
    const base = unscaledByLine.get(line);
    if (base) unscaledByLine.set(updated, base);
    return updated;
  });
  return editDraft(draft, { lines, useSeasonPrices });
}

function quoteValidation(entity: 'client' | 'quote', fields: Fields, options?: Parameters<typeof validateRecord>[2]): void {
  const problem = validateRecord(entity, fields, options);
  if (!problem) return;
  const [, field, detail] = problem.split(':');
  const labels: Record<string, string> = {
    clientId: 'Primero elige para quién es la cotización.',
    phone: 'Revisa el número de teléfono.',
    channel: 'Elige cómo te contactó.',
    finalReason: 'El motivo del precio es demasiado largo.',
    finalPriceCents: 'Revisa el precio final.',
    lines: detail === 'tamaño' ? 'La receta ocupa más de 16 KB. Quita algunas líneas o acorta las notas.'
      : 'La receta debe tener de 1 a 60 líneas con cantidades y precios válidos.',
    title: 'Escribe un título corto para la cotización.',
  };
  throw new ValidationError(problem, field ? labels[field] : undefined);
}

function fieldsChanged(before: Fields, after: Fields): Fields {
  return Object.fromEntries(Object.entries(after).filter(([key, value]) => (before[key] ?? null) !== (value ?? null)));
}

export function counterQuoteFields(draft: QuoteDraft, author: string, at: string): Fields {
  const fields = {
    ...editableFields(draft),
    ...(draft.photos?.length ? photoFields(draft.photos, {}) : {}),
    modelId: draft.modelId, entry: 'mostrador', status: 'aceptada',
    createdBy: author, createdAt: at, acceptedAt: at, shareImage: false,
  };
  quoteValidation('quote', fields);
  return fields;
}

export async function saveDraft(deps: CatalogDeps, draft: QuoteDraft): Promise<QuoteRecord> {
  const values = editableFields(draft);
  if (draft.id === null) {
    if (values.manualPriceReferenceCents === null) delete values.manualPriceReferenceCents;
    const fields = {
      createdBy: deps.author, createdAt: deps.now(), entry: draft.entry,
      modelId: draft.modelId, status: 'borrador', shareImage: false, ...values,
      ...(draft.budgetCents === null ? {} : { budgetCents: draft.budgetCents }),
    };
    quoteValidation('quote', fields);
    const id = deps.newId();
    await deps.engine.create('quote', id, fields);
    return presentQuote(id, fields);
  }

  const existing = await deps.store.getRecord('quote', draft.id);
  if (!existing || existing.deleted) throw new Error('Esta cotización ya no está disponible.');
  const assertDraft = (current: LocalRecord) => {
    if (current.fields.draft117 != null || current.fields.status !== 'borrador') throw new Error('Esta cotización ya no es un borrador.');
    if (draft.base && Object.keys(fieldsChanged(current.fields, draft.base)).length > 0) {
      throw new Error('Tu socia cambió esta cotización mientras la tenías abierta. Vuelve a abrirla para ver sus cambios.');
    }
  };
  assertDraft(existing);
  const patch = fieldsChanged(existing.fields, values);
  const updated = { ...existing.fields, ...patch };
  quoteValidation('quote', updated);
  if (Object.keys(patch).length > 0) await deps.engine.update('quote', draft.id, patch, assertDraft);
  return presentQuote(draft.id, updated);
}

interface AutosaveCallbacks {
  onSaved?: (saved: QuoteRecord) => void;
  onError?: (error: unknown) => void;
}

/** One writer per editor. The engine links the resulting updates to the pending operation on this phone. */
export function createQuoteAutosave(
  source: CatalogDeps | ((draft: QuoteDraft) => Promise<QuoteRecord>),
  callbacks: AutosaveCallbacks = {},
) {
  const write = typeof source === 'function' ? source : (draft: QuoteDraft) => saveDraft(source, draft);
  let pending: QuoteDraft | null = null;
  let saved: QuoteRecord | null = null;
  let active: { input: QuoteDraft; result: Promise<QuoteRecord> } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let invalidated: LocalWriteScopeError | null = null;

  function invalidate(error: LocalWriteScopeError): void {
    if (timer !== undefined) clearTimeout(timer);
    pending = null;
    invalidated = error;
  }

  function savePending() {
    if (active) return active;
    if (!pending) return null;
    const next = pending;
    pending = null;
    const draft = saved ? { ...next, id: saved.id, base: editableFields(saved) } : next;
    const result = Promise.resolve().then(() => write(draft)).then((record) => {
      saved = record;
      callbacks.onSaved?.(record);
      return record;
    }, (error: unknown) => {
      if (error instanceof LocalWriteScopeError) {
        invalidate(error);
      } else {
        pending ??= next;
      }
      throw error;
    }).finally(() => {
      active = null;
    });
    active = { input: next, result };
    return active;
  }

  async function flush(): Promise<QuoteRecord | null> {
    if (timer !== undefined) clearTimeout(timer);
    for (;;) {
      if (invalidated) throw invalidated;
      const save = savePending();
      if (!save) return saved;
      try {
        await save.result;
      } catch (error) {
        // A failed write must not consume a different edit queued while it was running.
        if (invalidated || pending === save.input) throw error;
      }
    }
  }

  function resumePending(): void {
    if (!pending) return;
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(() => {
      void flush().catch((error) => {
        if (!(error instanceof LocalWriteScopeError)) callbacks.onError?.(error);
      });
    }, 1500);
  }

  function change(draft: QuoteDraft): void {
    if (invalidated) return;
    pending = draft;
    if (timer !== undefined) clearTimeout(timer);
    if (!draft.id && !saved && !active) {
      void savePending()?.result.catch((error) => {
        if (pending === draft) callbacks.onError?.(error);
      });
      return;
    }
    resumePending();
  }

  async function discardPending(discard: (latest: QuoteRecord | null) => Promise<void>): Promise<void> {
    if (timer !== undefined) clearTimeout(timer);
    // Let an in-flight autosave settle before discarding its record. Do not write queued edits just to discard them.
    const queued = pending;
    pending = null;
    try {
      await active?.result.catch(() => {});
      if (invalidated) throw invalidated;
      await discard(saved);
      pending = null;
    } catch (error) {
      if (error instanceof LocalWriteScopeError) invalidate(error);
      else pending = queued ?? pending;
      throw error;
    }
  }

  return { change, flush, discardPending, resumePending };
}

export async function transitionQuote(
  deps: CatalogDeps,
  id: string,
  status: QuoteStatus,
  options: {
    expected?: QuoteRecord; checkPreview?: (candidate: QuoteRecord) => void;
    /** When the florist tapped «Enviar»: the share sheet may return after midnight, and the client already has that date. */
    at?: string;
    /** «No la mandé» was a mistake: the quote goes back to exactly this one, with the dates the client has. */
    restore?: QuoteRecord;
    /**
     * The text the card showed, for a quote with no bouquet behind it («Ramo especial»): its list of flowers, as
     * generated or as the florist wrote it. Without it, sending stores the list its recipe makes (revisión nube #49, B1).
     */
    description?: string | null;
  } = {},
): Promise<QuoteRecord> {
  const existing = await deps.store.getRecord('quote', id);
  const quote = existing && !existing.deleted ? readQuote(existing) : null;
  if (!existing || !quote) throw new Error('Esta cotización ya no está disponible.');
  const { restore } = options;
  const changed = status === 'enviada' && !restore ? 'Esta cotización cambió mientras la enviabas. Revísala y envíala otra vez.'
    : 'Esta cotización cambió. Ábrela otra vez para continuar.';
  if (options.expected && JSON.stringify(options.expected) !== JSON.stringify(quote)) throw new Error(changed);
  if (quote.status === status) return quote;
  if (!transitionAllowed(quote.status, status, quote.entry)) throw new Error('Esta cotización ya no se puede cambiar de estado.');
  const now = options.at ?? deps.now();
  const patch: Fields = { status };
  if (restore) {
    for (const field of WRITTEN_BY_SEND) patch[field] = restore[field];
  } else if (status === 'enviada') {
    const [settings, model] = await Promise.all([
      deps.store.getRecord('setting', SETTING_ID),
      quote.modelId ? deps.store.getRecord('model', quote.modelId) : Promise.resolve(null),
    ]);
    const { validDays, depositPercent } = settingValues(settings?.deleted ? undefined : settings?.fields);
    patch.sentAt = now;
    patch.validUntil = validUntilFor(new Date(now), validDays);
    patch.shareDescription = quote.modelId
      ? optionalText(model && !model.deleted ? model.fields.description : null)?.trim() || null
      : (options.description !== undefined ? options.description?.trim() || null
        : quote.entry === 'cero' ? scratchCardList(quote.lines) || null : null);
    patch.shareDepositPercent = depositPercent;
    patch.sharePhotoKey = model && !model.deleted ? optionalText(model.fields.photoKey) : null;
  } else if (status === 'borrador') {
    // «No la mandé» (P-06): the quote is an ordinary draft again, so only what sending wrote goes away.
    for (const field of WRITTEN_BY_SEND) patch[field] = null;
  } else if (status === 'aceptada') {
    patch.acceptedAt = now;
    // Repeats what sending wrote: if the other phone took the quote back meanwhile, the server can tell what the client
    // accepted and keeps the answer, with the order and the payment that follow it (P-06).
    // #262 (n1): and the version the client answered, so a quote sent again with another price does not take her answer.
    if (quote.status === 'enviada') {
      for (const field of [...WRITTEN_BY_SEND, ...ACCEPTED_VERSION]) if (existing.fields[field] !== undefined) patch[field] = existing.fields[field]!;
    }
  } else {
    patch.closedAt = now;
  }
  const updated = { ...existing.fields, ...patch };
  quoteValidation('quote', updated);
  const candidate = presentQuote(id, updated);
  if (restore && JSON.stringify(candidate) !== JSON.stringify(restore)) throw new Error(changed);
  if (status === 'enviada') options.checkPreview?.(candidate);
  await deps.engine.update('quote', id, patch, (current) => {
    if (current.fields.draft117 != null || Object.keys(fieldsChanged(current.fields, existing.fields)).length > 0
      || Object.keys(fieldsChanged(existing.fields, current.fields)).length > 0) {
      throw new Error(changed);
    }
  });
  // #262 (n2): after «No la mandé» this phone watches the quote, to tell if the partner's answer brings it back accepted.
  if (status === 'borrador' && quote.status === 'enviada') await watchUnsent(deps.store, id);
  if (restore) await unwatchUnsent(deps.store, id);
  return candidate;
}

export async function anotherVersion(deps: CatalogDeps, quote: QuoteRecord): Promise<QuoteRecord> {
  const { materials, factors, pricing } = await loadCatalog(deps.store);
  const lines = refreshLines(quote.lines, new Map(materials.map((material) => [material.id, material])), quote.useSeasonPrices);
  const draft = newDraft({
    entry: quote.entry, modelId: quote.modelId, variantId: quote.variantId, clientId: quote.clientId,
    title: quote.title, lines, useSeasonPrices: quote.useSeasonPrices, budgetCents: quote.budgetCents,
  }, factors, pricing.mode);
  const copy = quote.finalPriceCents === null ? draft : editDraft(draft, {
    finalPriceCents: quote.finalPriceCents, finalReason: quote.finalReason,
  });
  const saved = await saveDraft(deps, {
    ...copy,
    manualPriceReferenceCents: quote.finalPriceCents === null ? null : quote.references[0]?.priceCents ?? copy.manualPriceReferenceCents,
  });
  return quote.photos ? saveQuotePhotos(deps, saved.id, quote.photos) : saved;
}

export async function discardDraft(deps: CatalogDeps, quote: QuoteRecord | QuoteDraft): Promise<QuoteRecord> {
  if (quote.status !== 'borrador' || quote.id === null) throw new Error('Esta cotización ya no es un borrador.');
  if (!('base' in quote)) return transitionQuote(deps, quote.id, 'cancelada', { expected: quote });

  const existing = await deps.store.getRecord('quote', quote.id);
  const record = existing && !existing.deleted ? readQuote(existing) : null;
  if (!record || !quote.base || Object.keys(fieldsChanged(editableFields(record), quote.base)).length > 0) {
    throw new Error('Esta cotización cambió. Ábrela otra vez para continuar.');
  }
  return transitionQuote(deps, quote.id, 'cancelada', { expected: record });
}

/** Una venta en tienda que salió de una cotización a medias cierra ese borrador; si ya no es borrador, no hace nada. */
export async function closeSoldDraft(deps: CatalogDeps, id: string): Promise<boolean> {
  const existing = await deps.store.getRecord('quote', id);
  const record = existing && !existing.deleted ? readQuote(existing) : null;
  if (record?.status === 'borrador') await transitionQuote(deps, id, 'cancelada', { expected: record });
  return true;
}

export async function saveQuoteAsModel(deps: CatalogDeps, quote: Pick<QuoteValues, 'lines'>, name: string, description = '') {
  const recipe = quote.lines.flatMap((line) => line.type === 'material' ? [{
    materialId: line.materialId, measure: line.measure, qty: trimDecimal(line.qty), note: line.note ?? undefined,
    presentationId: line.presentationId, colorId: line.colorId, alternatives: [],
  }] : []);
  if (recipe.some(({ qty }) => (qty.split('.')[1]?.length ?? 0) > 3)) {
    throw new ValidationError('bad_fields:recipe:elemento', 'Una cantidad tiene más de tres decimales. Ajústala antes de guardar el ramo nuevo.');
  }
  return saveModel(deps, null, {
    name, description, active: true, variants: [], recipe,
  });
}

export function searchClients(clients: ClientRecord[], query: string): ClientRecord[] {
  const name = normalizeName(visibleText(query));
  if (!name) return clients;
  const phone = looksLikePhone(name) ? name.replace(/\D/g, '') : '';
  const phoneDigits = /^521\d{10}$/.test(phone) ? normalizePhone(phone).slice(1) : phone;
  return clients.filter((client) => normalizeName(client.name).includes(name) || (phoneDigits !== '' && client.phone?.includes(phoneDigits)));
}

export function newClientName(clients: readonly ClientRecord[], query: string): string | null {
  const name = visibleText(query);
  const normalized = normalizeName(name);
  return name && name.length <= SHORT_TEXT_MAX && !looksLikePhone(name)
    && !clients.some((client) => normalizeName(client.name) === normalized) ? name : null;
}

export function clientInputOf(client?: ClientRecord): ClientInput {
  // The dictionary requires a channel. Only use a specific one when the florist supplied it.
  return {
    name: client?.name ?? '',
    phone: client?.phone ?? '',
    channel: client?.channel ?? 'otro',
    notes: client?.notes ?? '',
    ...(client?.portrait117 !== undefined ? { portrait117: client.portrait117 } : {}),
    ...(client?.instagramHandle117 !== undefined ? { instagramHandle117: client.instagramHandle117 } : {}),
  };
}

type ClientConflict = { status: 'conflict'; client: ClientRecord; field: keyof ClientInput };
type ClientSaveResult = { status: 'saved'; id: string } | { status: 'duplicate'; client: ClientRecord } | ClientConflict;

class ClientChanged extends Error {
  constructor(readonly conflict: ClientConflict) {
    super('La ficha cambió mientras la editabas.');
  }
}

const clientWrites = new WeakMap<RecordStore, Promise<unknown>>();

class ClientNameTaken extends Error {}

async function createClientRecord(deps: CatalogDeps, fields: Fields, checkBeforeWrite?: () => Promise<void>) {
  const created = { createdBy: deps.author, createdAt: deps.now(), ...fields };
  quoteValidation('client', created, { create: true });
  const id = deps.newId();
  await deps.engine.create('client', id, created, checkBeforeWrite);
  return { status: 'saved', id } as const;
}

export async function createClientFromPicker(deps: CatalogDeps, name: string) {
  const wanted = normalizeName(name);
  try {
    return await createClientRecord(deps, clientFields({ ...clientInputOf(), name }), async () => {
      const records = await deps.store.listRecords();
      if (records.some((record) => {
        const client = record.entity === 'client' && !record.deleted ? readClient(record) : null;
        return client && normalizeName(client.name) === wanted;
      })) throw new ClientNameTaken();
    });
  } catch (error) {
    if (error instanceof ClientNameTaken) return { status: 'exists' } as const;
    throw error;
  }
}

export function saveClientField<K extends keyof ClientInput>(
  deps: CatalogDeps, id: string, base: ClientInput, field: K, value: ClientInput[K],
): Promise<ClientSaveResult> {
  return saveClient(deps, id, { ...base, [field]: value }, base);
}

export function saveClient(
  deps: CatalogDeps,
  id: string | null,
  input: ClientInput,
  base?: ClientInput,
  live?: () => boolean,
): Promise<ClientSaveResult> {
  const unauthorized = (): never => { throw new Error('La sesión cambió. Vuelve a abrir la ficha.'); };
  const previous = clientWrites.get(deps.store) ?? Promise.resolve();
  const write = previous.catch(() => undefined).then(async (): Promise<ClientSaveResult> => {
    if (live && !live()) return unauthorized();
    const fields = clientFields(input);
    const existing = id === null ? null : await deps.store.getRecord('client', id);
    if (id !== null && (!existing || existing.deleted)) throw new Error('Esta ficha ya no está disponible.');
    const snapshot = existing && readClient(existing);
    if (existing && !snapshot) throw new Error('Esta ficha ya no está disponible.');
    const currentFields = snapshot ? clientFields(clientInputOf(snapshot)) : {};
    const seen = base ? clientFields(base) : currentFields;
    const proposed = snapshot ? fieldsChanged(seen, fields) : fields;
    const patch = fieldsChanged(currentFields, proposed);
    function conflictWith(client: ClientRecord, values: Fields): ClientConflict | null {
      const field = (Object.keys(patch) as (keyof ClientInput)[]).find((key) =>
        (values[key] ?? null) !== (seen[key] ?? null) && (values[key] ?? null) !== patch[key]);
      return field ? { status: 'conflict', client, field } : null;
    }
    const conflict = snapshot && conflictWith(snapshot, currentFields);
    if (conflict) return conflict;
    if (patch.phone) {
      if (!completePhone(input.phone)) throw new ValidationError('bad_fields:phone:telefono', 'Revisa el número de teléfono.');
      const duplicate = (await deps.store.listRecords()).find((record) =>
        !record.deleted && record.entity === 'client' && record.id !== id && !record.fields.mergedInto
        && !isBinned555(record.fields)
        && typeof record.fields.phone === 'string' && normalizePhone(record.fields.phone) === patch.phone);
      const client = duplicate ? readClient(duplicate) : null;
      if (client) return { status: 'duplicate', client };
    }
    if (id === null) {
      if (live && !live()) return unauthorized();
      return createClientRecord(deps, fields, live ? async () => { if (!live()) unauthorized(); } : undefined);
    }
    if (Object.keys(patch).length > 0) {
      if (live && !live()) return unauthorized();
      try {
        await deps.engine.update('client', id, patch, (current) => {
          const client = readClient(current);
          if (!client) throw new Error('Esta ficha ya no está disponible.');
          const conflict = conflictWith(client, clientFields(clientInputOf(client)));
          if (conflict) throw new ClientChanged(conflict);
          quoteValidation('client', { ...current.fields, ...patch }, { before: current.fields });
        });
      } catch (error) {
        if (error instanceof ClientChanged) return error.conflict;
        throw error;
      }
    }
    return { status: 'saved', id };
  });
  clientWrites.set(deps.store, write);
  return write;
}

function clientFields(input: ClientInput): Fields {
  const phone = visibleText(input.phone);
  const fields: Fields = {
    name: input.name.trim(),
    phone: phone ? normalizePhone(phone) : null,
    channel: input.channel,
    notes: input.notes.trim() || null,
  };
  if (input.portrait117 !== undefined) {
    const portrait117 = input.portrait117 === null ? null : parseClientPortrait117(input.portrait117);
    if (input.portrait117 !== null && portrait117 === null) {
      throw new ValidationError('bad_fields:portrait117:retrato', 'La foto debe ser un retrato JPEG de 12 KB o menos.');
    }
    fields.portrait117 = portrait117;
  }
  if (input.instagramHandle117 !== undefined) {
    const instagramHandle117 = input.instagramHandle117 === null ? null : readInstagramHandle117(input.instagramHandle117);
    if (input.instagramHandle117 !== null && instagramHandle117 === null) {
      throw new ValidationError('bad_fields:instagramHandle117:instagram', 'Revisa el usuario de Instagram.');
    }
    fields.instagramHandle117 = instagramHandle117;
  }
  return fields;
}
