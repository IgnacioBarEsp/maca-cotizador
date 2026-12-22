// Quote snapshot, totals, states and validity (10-data-model §4.5 and §5; build-quoter design, decisions 2 to 6).
// The app builds and checks quotes with this module and the Worker recomputes the same numbers, so a quote cannot
// carry a cost or reference that does not follow from its own lines (ADR-001 §5.2: one pricing module).

import { type Material, type Model, recipeLines, trimDecimal } from './catalog';
import { InvalidPresentationError, purchaseFor } from './material-presentations';
import { checkFinalPrice, PricingRangeError, totals, type AdjustmentLine, type Factor, type FinalPriceCheck, type MaterialLine, type Totals } from './pricing';
import { Rational } from './rational';

export const QUOTE_STATUSES = ['borrador', 'enviada', 'aceptada', 'rechazada', 'cancelada'] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const QUOTE_ENTRIES = ['modelo', 'cero', 'presupuesto', 'mostrador'] as const;
export type QuoteEntry = (typeof QUOTE_ENTRIES)[number];

export const CLIENT_CHANNELS = ['whatsapp', 'instagram', 'facebook', 'visita', 'plataforma', 'otro', 'telefono'] as const;
export type ClientChannel = (typeof CLIENT_CHANNELS)[number];

/** New and edited contact data requires a phone only for these two channels. */
export function clientChannelRequiresPhone(channel: ClientChannel): boolean {
  return channel === 'whatsapp' || channel === 'telefono';
}

/** Quick reasons for the final price (10-data-model §4.5); «Otro» takes free text. */
export const FINAL_REASONS = ['Cliente recurrente', 'Ramo sencillo', 'Flor de temporada barata'] as const;

/** Days a sent quote stays valid when the setting has no value (D-043 preloaded value, reviewed by MACA). */
export const DEFAULT_QUOTE_VALID_DAYS = 3;

/** MACA's time zone; Mexico City has no daylight saving time since 2022, so UTC−6 is the fallback. */
export const SHOP_TIME_ZONE = 'America/Mexico_City';

/** Fields that never change once the quote is sent (design decision 5). */
export const FROZEN_AFTER_SEND = [
  'lines', 'costCents', 'references', 'finalPriceCents', 'effectiveFactor', 'useSeasonPrices', 'validUntil',
  'title', 'shareDescription', 'shareDepositPercent', 'sharePhotoKey',
  'finalReason', 'modelId', 'variantId', 'budgetCents', 'manualPriceReferenceCents',
] as const;

/**
 * The version the client answered: recipe, prices, who it is for and the texts (#262, n1). An acceptance repeats these
 * so the server can prove the quote it answered is the one still in the account, not just one sent on the same date.
 */
export const ACCEPTED_VERSION = [...FROZEN_AFTER_SEND, 'clientId'] as const;

/** What sending writes. «No la mandé» clears exactly these and nothing else (P-06). */
export const WRITTEN_BY_SEND = ['sentAt', 'validUntil', 'shareDescription', 'shareDepositPercent', 'sharePhotoKey'] as const;

/** A material line as stored in the quote: the price it was quoted with, plus what the florist reads. */
export interface QuoteMaterialLine extends MaterialLine {
  materialId: string;
  presentationId?: string;
  colorId?: string;
  name: string;
  kind: string;
  recipeUnit: string;
  colorLabel?: string;
  colorHex?: string;
  presentationLabel?: string;
  presentationSize?: string;
  seasonApplied: boolean;
  /** The catalog price that was not applied: regular if this used season, or season (possibly absent) otherwise. */
  otherPriceCents?: number | null;
  note?: string | null;
}

/** A free amount, for example labor or an extra (10-data-model §4.5). */
export interface QuoteAdjustmentLine extends AdjustmentLine {
  label: string;
}

export type QuoteSnapshotLine = QuoteMaterialLine | QuoteAdjustmentLine;

export interface QuoteReference {
  factorId: string;
  label: string;
  multiplier: string;
  priceCents: number;
  pricingMode?: import('./workshop-pricing').PricingMode;
  isPromo?: boolean;
  selected?: boolean;
}

/** Snapshot lines of a bouquet, with the size and season options; the bouquet itself is never changed. */
export function linesFromModel(model: Model, materials: Map<string, Material>, variantId: string | null, useSeasonPrices: boolean): QuoteMaterialLine[] {
  const variant = variantId ? model.variants.find((entry) => entry.id === variantId) : undefined;
  const selectedRecipe = variant?.recipe117 ?? model.recipe;
  const priced = recipeLines(model, materials, variantId, useSeasonPrices);
  return priced.map((line, index) => {
    const recipeLine = selectedRecipe[index] as Model['recipe'][number];
    const material = materials.get(recipeLine.materialId) as Material;
    return lineFromMaterial(material, line.measure, line.qty, useSeasonPrices, recipeLine.note ?? null, recipeLine.presentationId, recipeLine.colorId);
  });
}

/** A line for «Agregar flor o insumo» or «Cambiar por…», priced from the catalog today. */
export function lineFromMaterial(material: Material, measure: 'unidad' | 'paquete', qty: string, useSeasonPrices: boolean, note: string | null = null, presentationId?: string | null, colorId?: string | null): QuoteMaterialLine {
  const purchase = purchaseFor(material, presentationId, useSeasonPrices);
  const presentation = presentationId == null ? undefined : material.presentations?.find((candidate) => candidate.id === presentationId);
  const color = colorId == null ? undefined : material.colors?.find((candidate) => candidate.id === colorId);
  if (colorId != null && color === undefined) throw new InvalidPresentationError(material.id, presentationId ?? '');
  if (presentation?.colorId != null && presentation.colorId !== colorId) throw new InvalidPresentationError(material.id, presentationId ?? '');
  return {
    type: 'material',
    measure,
    qty,
    packagePriceCents: purchase.packagePriceCents,
    unitsPerPackage: purchase.unitsPerPackage,
    applyFactor: material.applyFactor,
    materialId: material.id,
    ...(presentationId == null ? {} : { presentationId }),
    ...(colorId == null ? {} : { colorId }),
    ...(presentation === undefined ? {} : { presentationLabel: presentation.label }),
    ...(presentation?.size == null ? {} : { presentationSize: presentation.size }),
    ...(color === undefined ? {} : { colorLabel: color.label, colorHex: color.hex }),
    ...(purchase.presentationMissing ? { presentationMissing: true as const } : {}),
    name: material.name,
    kind: material.kind,
    // #607: an explicit presentation carries its own unit; base and legacy presentations inherit the material's.
    recipeUnit: presentation?.recipeUnit ?? material.recipeUnit,
    seasonApplied: purchase.seasonApplied,
    otherPriceCents: purchase.otherPriceCents,
    ...(note === null ? {} : { note }),
  };
}

/** Factors as stored in a quote's references, so the numbers can be recomputed without the settings. */
export function factorsOf(references: QuoteReference[]): Factor[] {
  return references.map((reference, index) => ({
    id: reference.factorId,
    label: reference.label,
    multiplier: reference.multiplier,
    isBase: index === 0,
    ...(reference.isPromo ? { isPromo: true } : {}),
  }));
}

export interface ActiveQuotePromo {
  factorId: string;
  label: string;
  regularPriceCents: number;
  promoPriceCents: number;
}

/** Resolves the active promotional reference when the client price strictly lowers the primary non-promo price. */
export function activeQuotePromo(quote: {
  references?: readonly QuoteReference[] | null;
  finalPriceCents: number | null;
}): ActiveQuotePromo | null {
  const { references, finalPriceCents } = quote;
  if (!references?.length) return null;
  const regular = references[0];
  if (!regular || regular.isPromo || finalPriceCents === null || regular.priceCents <= finalPriceCents) return null;

  const candidates = references.some((reference) => reference.selected !== undefined)
    ? references.filter((reference) => reference.selected === true)
    : references.filter((reference) => reference.priceCents === finalPriceCents);
  const [promo] = candidates;
  if (candidates.length !== 1 || !promo?.isPromo || promo.priceCents !== finalPriceCents) return null;
  return {
    factorId: promo.factorId,
    label: promo.label,
    regularPriceCents: regular.priceCents,
    promoPriceCents: promo.priceCents,
  };
}

export interface QuoteNumbers {
  totals: Totals;
  /** Null until the florist has a final price. */
  check: FinalPriceCheck | null;
}

export function quoteNumbers(lines: QuoteSnapshotLine[], factors: Factor[], finalPriceCents: number | null): QuoteNumbers {
  const result = totals(lines, factors);
  return { totals: result, check: finalPriceCents === null ? null : checkFinalPrice(result, finalPriceCents, factors) };
}

/** The stored numbers of a quote, computed from its lines (cost, references and effective factor). */
export function storedNumbers(lines: QuoteSnapshotLine[], factors: Factor[], finalPriceCents: number | null, pricingMode?: QuoteReference['pricingMode']): { costCents: number; references: QuoteReference[]; effectiveFactor: string | null } {
  const { totals: result, check } = quoteNumbers(lines, factors, finalPriceCents);
  const references: QuoteReference[] = result.references;
  if (pricingMode && references[0]) references[0].pricingMode = pricingMode;
  return { costCents: result.costCents, references, effectiveFactor: check?.effectiveFactor ?? null };
}

/**
 * Checks that the stored cost, references and effective factor follow from the lines (design decision 3).
 * Returns the first field that does not match, or null.
 */
export function inconsistentNumbers(input: { lines: QuoteSnapshotLine[]; references: QuoteReference[]; costCents: number; finalPriceCents?: number | null; effectiveFactor?: string | null }): 'costCents' | 'references' | 'effectiveFactor' | null {
  let expected: ReturnType<typeof storedNumbers>;
  try {
    expected = storedNumbers(input.lines, factorsOf(input.references), input.finalPriceCents ?? null);
  } catch (error) {
    return error instanceof PricingRangeError ? error.field : 'costCents';
  }
  if (expected.costCents !== input.costCents) return 'costCents';
  if (expected.references.some((reference, index) => reference.priceCents !== input.references[index]?.priceCents)) return 'references';
  if (typeof input.finalPriceCents === 'number' && (input.effectiveFactor ?? null) !== expected.effectiveFactor) return 'effectiveFactor';
  if (typeof input.finalPriceCents !== 'number' && input.effectiveFactor != null) return 'effectiveFactor';
  return null;
}

/** Offer an optional reason below the lowest reference or below the cost of lines charged at their own price. */
export function reasonSuggested(lines: QuoteSnapshotLine[], references: QuoteReference[], finalPriceCents: number): boolean {
  const factors = factorsOf(references);
  return checkFinalPrice(totals(lines, factors), finalPriceCents, factors).reasonSuggested;
}

/** The current catalog line, if its material and purchase are still usable. */
function currentQuoteLine(line: QuoteMaterialLine, material: Material | undefined, useSeasonPrices: boolean): QuoteMaterialLine | undefined {
  if (!material?.active) return undefined;
  if (line.presentationMissing && !line.presentationId) return undefined;
  try {
    const current = lineFromMaterial(material, line.measure, line.qty, useSeasonPrices, line.note ?? null, line.presentationId, line.colorId);
    // A vanished presentation never falls back to the base price on a stored line: the snapshot stays.
    return current.presentationMissing ? undefined : current;
  } catch (error) {
    if (error instanceof InvalidPresentationError) return undefined;
    throw error;
  }
}

/** Indices of material lines whose catalog price or rule changed, or whose purchase is gone (HU-05). */
export function staleLines(lines: QuoteSnapshotLine[], materials: Map<string, Material>, useSeasonPrices?: boolean): number[] {
  const stale: number[] = [];
  lines.forEach((line, index) => {
    if (line.type !== 'material') return;
    const current = currentQuoteLine(line, materials.get(line.materialId), useSeasonPrices ?? line.seasonApplied);
    if (line.presentationMissing === true || !current || current.packagePriceCents !== line.packagePriceCents || current.seasonApplied !== line.seasonApplied
      || (line.otherPriceCents !== undefined && line.otherPriceCents !== current.otherPriceCents)
      || current.unitsPerPackage !== line.unitsPerPackage || current.applyFactor !== line.applyFactor
      || current.recipeUnit !== line.recipeUnit) stale.push(index);
  });
  return stale;
}

/** «Usar los precios de hoy»: the same lines and quantities with today's catalog prices. Missing purchases keep their snapshots. */
export function refreshLines(lines: QuoteSnapshotLine[], materials: Map<string, Material>, useSeasonPrices: boolean): QuoteSnapshotLine[] {
  return lines.map((line) => {
    if (line.type !== 'material') return line;
    return currentQuoteLine(line, materials.get(line.materialId), useSeasonPrices) ?? line;
  });
}

/** Quantity × a size multiplier, as `recipeLines` does, for the lines of a quote. */
export function scaleQty(qty: string, multiplier: string): string {
  return trimDecimal(Rational.fromDecimal(qty).mul(Rational.fromDecimal(multiplier)).toFixed(7));
}

const TRANSITIONS: Record<QuoteStatus, readonly QuoteStatus[]> = {
  borrador: ['enviada', 'cancelada', 'aceptada'],
  // Back to `borrador` is «No la mandé»: the share sheet cannot always tell that nothing was sent (P-06).
  enviada: ['aceptada', 'rechazada', 'cancelada', 'borrador'],
  aceptada: [],
  rechazada: [],
  cancelada: [],
};

/** Status changes of 10-data-model §5. `borrador` → `aceptada` only at the counter (D-017). Same status is not a change. */
export function transitionAllowed(from: QuoteStatus, to: QuoteStatus, entry: QuoteEntry): boolean {
  if (from === to) return true;
  if (from === 'borrador' && to === 'aceptada') return entry === 'mostrador';
  return TRANSITIONS[from].includes(to);
}

/** Local calendar date of an instant in the shop's time zone, as YYYY-MM-DD. */
export function localDate(instant: Date, timeZone: string = SHOP_TIME_ZONE): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(instant);
    const get = (type: string) => parts.find((part) => part.type === type)?.value;
    const year = get('year');
    const month = get('month');
    const day = get('day');
    if (year && month && day) return `${year}-${month}-${day}`;
  } catch {
    // Fall through to the fixed offset.
  }
  const shifted = new Date(instant.getTime() - 6 * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 10);
}

/** YYYY-MM-DD plus whole days, on the calendar (no time zone involved). */
export function addDays(date: string, days: number): string {
  const [year = 1970, month = 1, day = 1] = date.split('-').map(Number);
  const result = new Date(Date.UTC(year, month - 1, day + days));
  return result.toISOString().slice(0, 10);
}

/** Last day a quote sent at `sentAt` is valid. */
export function validUntilFor(sentAt: Date, validDays: number = DEFAULT_QUOTE_VALID_DAYS): string {
  return addDays(localDate(sentAt), validDays);
}

/** «Vencida» is derived and never stored (design decision 6). */
export function isExpired(quote: { status: string; validUntil?: string | null }, now: Date): boolean {
  return quote.status === 'enviada' && typeof quote.validUntil === 'string' && quote.validUntil < localDate(now);
}

/** Where the final price sits among the references, for «entre al 80 % y al 100 %». */
export type PricePosition =
  | { kind: 'equal'; label: string }
  | { kind: 'between'; lower: string; upper: string }
  | { kind: 'above'; label: string }
  | { kind: 'below'; label: string };

export function pricePosition(finalPriceCents: number, references: QuoteReference[]): PricePosition | null {
  if (references.length === 0) return null;
  const sorted = [...references].sort((a, b) => a.priceCents - b.priceCents);
  const exact = sorted.find((reference) => reference.priceCents === finalPriceCents);
  if (exact) return { kind: 'equal', label: exact.label };
  const lowest = sorted[0] as QuoteReference;
  const top = sorted[sorted.length - 1] as QuoteReference;
  if (finalPriceCents < lowest.priceCents) return { kind: 'below', label: lowest.label };
  if (finalPriceCents > top.priceCents) return { kind: 'above', label: top.label };
  const upperIndex = sorted.findIndex((reference) => reference.priceCents > finalPriceCents);
  const lower = sorted[upperIndex - 1];
  const upper = sorted[upperIndex];
  return lower && upper ? { kind: 'between', lower: lower.label, upper: upper.label } : null;
}
