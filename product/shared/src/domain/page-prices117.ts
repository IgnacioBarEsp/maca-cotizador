// Authorized prices of Mi página (#565, design «Precios»). Pure: the app passes each bouquet with the price it computes
// today per size (Reglas y precios, #549) and whether its materials have a reviewed cost; these functions decide what
// to store, which buttons and status to show and what the public page may carry. A cost is never stored or returned.

import { isValidPresentation, MAX_UNITS_PER_PACKAGE } from './material-presentations';
import type { AuthorizedPrice117, PagePriceMode117, PriceDecision117 } from './page117';
import { isBinnedPresentation } from './presentation-bin117';

/** A material as the cost review sees it: `costChecked117` (dictionary) and the fields a line actually prices. */
export interface CostReview117 {
  costChecked117?: string | null;
  costChangedAt?: string | null;
  /** Raw or catalog fields, used to review the selected presentation and material aliases. */
  active?: unknown;
  packagePriceCents?: unknown;
  unitsPerPackage?: unknown;
  presentations?: unknown;
  colors?: unknown;
  mergedInto117?: unknown;
  binnedAt117?: unknown;
  recipeUnit?: unknown;
}

/** One recipe line as the cost review needs it. */
export interface CostLine117 {
  materialId: string;
  presentationId?: string | null;
  colorId?: string | null;
}

/** Review validity shared by the app and the public page: 72 hours (v1.18 canon). */
export const COST_REVIEW_FRESH_MS_117 = 72 * 60 * 60 * 1000;

/**
 * A cost is unreviewed when it has no valid review instant, the review is in the future, older than 72 hours, or
 * the cost changed after the review. The public route only knows `costChecked117`; the app may add `costChangedAt`.
 */
export function costUnreviewed117(material: CostReview117 | undefined, now: string): boolean {
  if (material === undefined) return true;
  const checked = Date.parse(material.costChecked117 ?? '');
  const nowMs = Date.parse(now);
  if (!Number.isFinite(checked) || !Number.isFinite(nowMs) || checked > nowMs) return true;
  if (nowMs - checked > COST_REVIEW_FRESH_MS_117) return true;
  const changed = Date.parse(material.costChangedAt ?? '');
  return Number.isFinite(changed) && changed > checked;
}

/** Local label instant of a cost review's 72-hour validity (shared by materials and Mi página). */
export function costReviewExpiry117(material: Pick<CostReview117, 'costChecked117'>): number | null {
  const checked = Date.parse(material.costChecked117 ?? '');
  return Number.isFinite(checked) ? checked + COST_REVIEW_FRESH_MS_117 : null;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function readPresentationList117(raw: unknown): unknown[] | null {
  if (raw === undefined || raw === null) return [];
  let parsed: unknown = raw;
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw) as unknown;
    } catch {
      return null;
    }
  }
  return Array.isArray(parsed) ? parsed : null;
}

function readList117(raw: unknown): unknown[] | null {
  if (raw === undefined || raw === null) return [];
  let parsed: unknown = raw;
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw) as unknown;
    } catch {
      return null;
    }
  }
  return Array.isArray(parsed) ? parsed : null;
}

/**
 * Whether one line's material and selected presentation are reviewed. A retired (binned) or pending (`null`)
 * presentation is not a valid price, while a valid cost of zero is accepted. Material aliases (`mergedInto117`)
 * resolve to their canonical material and fail closed when missing or cyclic.
 */
export function materialUseUnreviewed117(
  materials: ReadonlyMap<string, CostReview117>,
  use: CostLine117,
  now: string,
): boolean {
  let currentId = use.materialId;
  const seen = new Set<string>();
  let current = materials.get(currentId);
  while (current !== undefined && current.mergedInto117 !== undefined && current.mergedInto117 !== null) {
    if (typeof current.mergedInto117 !== 'string' || current.mergedInto117.length === 0 || seen.has(currentId)) return true;
    seen.add(currentId);
    currentId = current.mergedInto117;
    current = materials.get(currentId);
  }
  if (current === undefined) return true;
  if (costUnreviewed117(current, now)) return true;
  if (current.active === false) return true;
  if (current.binnedAt117 !== undefined && current.binnedAt117 !== null) return true;

  const presentations = readPresentationList117(current.presentations);
  if (presentations === null) return true;
  const presentationId = use.presentationId ?? null;
  if (presentationId !== null) {
    const matches = presentations.filter((entry) => isRecord(entry) && entry.id === presentationId);
    if (matches.length !== 1) return true;
    const presentation = matches[0] as Record<string, unknown>;
    if (presentation.packagePriceCents === null || presentation.packagePriceCents === undefined) return true;
    if (typeof presentation.packagePriceCents !== 'number'
      || !Number.isSafeInteger(presentation.packagePriceCents) || presentation.packagePriceCents < 0) return true;
    if (typeof presentation.active !== 'boolean') return true;
    if (isBinnedPresentation(presentation)) return true;
    if (!isValidPresentation({
      unitsPerPackage: presentation.unitsPerPackage,
      packagePriceCents: presentation.packagePriceCents,
      seasonPriceCents: presentation.seasonPriceCents,
      recipeUnit: presentation.recipeUnit,
      base: presentation.base,
      active: presentation.active,
      binnedAt117: presentation.binnedAt117,
      previousActive117: presentation.previousActive117,
    })) return true;
    if (presentation.colorId != null && presentation.colorId !== use.colorId) return true;
  } else {
    if (current.packagePriceCents !== undefined) {
      if (typeof current.packagePriceCents !== 'number'
        || !Number.isSafeInteger(current.packagePriceCents) || current.packagePriceCents < 0) return true;
    }
    if (current.unitsPerPackage !== undefined) {
      if (typeof current.unitsPerPackage !== 'number'
        || !Number.isSafeInteger(current.unitsPerPackage)
        || current.unitsPerPackage < 1 || current.unitsPerPackage > MAX_UNITS_PER_PACKAGE) return true;
    }
  }

  if (use.colorId != null) {
    const colors = readList117(current.colors);
    if (colors === null
      || !colors.some((entry) => isRecord(entry) && entry.id === use.colorId)) return true;
  }
  return false;
}

/** Whether any recipe line of the bouquet (base recipe, variants and alternatives) has an unreviewed cost. */
export function modelCostUnreviewed117(
  fields: Record<string, unknown>,
  materials: ReadonlyMap<string, CostReview117>,
  now: string,
): boolean {
  const checkLines = (raw: unknown): boolean => {
    const lines = readList117(raw);
    if (lines === null) return true;
    for (const line of lines) {
      if (!isRecord(line) || typeof line.materialId !== 'string' || line.materialId.length === 0) return true;
      const presentationId = typeof line.presentationId === 'string' ? line.presentationId : null;
      if (line.presentationId !== undefined && line.presentationId !== null && typeof line.presentationId !== 'string') return true;
      const colorId = typeof line.colorId === 'string' ? line.colorId : null;
      if (line.colorId !== undefined && line.colorId !== null && typeof line.colorId !== 'string') return true;
      if (materialUseUnreviewed117(materials, { materialId: line.materialId, presentationId, colorId }, now)) return true;
      if (line.alternatives !== undefined) {
        if (!Array.isArray(line.alternatives)) return true;
        for (const alternative of line.alternatives) {
          if (typeof alternative !== 'string' || alternative.length === 0) return true;
          if (materialUseUnreviewed117(materials, { materialId: alternative }, now)) return true;
        }
      }
    }
    return false;
  };

  if (checkLines(fields.recipe)) return true;
  const variants = readList117(fields.variants);
  if (variants === null) return true;
  for (const variant of variants) {
    if (!isRecord(variant)) return true;
    if (variant.recipe117 !== undefined && checkLines(variant.recipe117)) return true;
  }
  return false;
}

/** One row of Ramos y precios as these functions need it. */
export interface PriceRow117 {
  id: string;
  name: string;
  visible: boolean;
  /** Stored copy, when the bouquet was authorized. */
  price?: AuthorizedPrice117;
  /** Price in cents per size that the app computes today. */
  currentSizes: Record<string, number>;
  /** True when a material of the bouquet has an unreviewed cost (costUnreviewed117). */
  costUnreviewed: boolean;
  /** Last change of a cost or a pricing factor that this bouquet uses, when the app knows it. */
  changedAt?: string | null;
}

const sameSizes = (a: Record<string, number>, b: Record<string, number>): boolean => {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => Object.hasOwn(b, key) && a[key] === b[key]);
};

/** «Revisar precio»: the authorized copy differs from today's price, or a cost or factor changed after it. */
export function priceNeedsReview117(row: PriceRow117): boolean {
  if (row.price === undefined) return false;
  if (!sameSizes(row.price.sizes, row.currentSizes)) return true;
  const changed = Date.parse(row.changedAt ?? '');
  return Number.isFinite(changed) && changed > Date.parse(row.price.authorizedAt);
}

/** Copy of today's price per size, only sizes with a positive whole number of cents. */
export function authorizedCopy117(
  currentSizes: Record<string, number>,
  now: string,
  generation?: string,
): AuthorizedPrice117 | null {
  const sizes: Record<string, number> = {};
  for (const [size, cents] of Object.entries(currentSizes)) {
    if (Number.isSafeInteger(cents) && cents > 0) sizes[size] = cents;
  }
  return Object.keys(sizes).length > 0
    ? { sizes, authorizedAt: now, ...(generation === undefined ? {} : { generation }) }
    : null;
}

let generationSequence117 = 0;

/** Safe decision token for a new authorization action; explicit callers may pass their own deterministic token. */
export function newPriceGeneration117(now: string): string {
  generationSequence117 += 1;
  const base = now.replace(/[^0-9A-Za-z_-]/g, '').slice(0, 48) || 'precio';
  return `${base}-${generationSequence117.toString(36)}`;
}

function priceDecision117(selected: readonly string[], now: string, generation?: string): PriceDecision117 {
  return {
    generation: generation ?? newPriceGeneration117(now),
    selected: [...new Set(selected)],
  };
}

/** Result of a price action: the mode to store, the coherent decision and, per bouquet id, the copy (null removes). */
export interface PriceAction117 {
  mode: PagePriceMode117;
  decision?: PriceDecision117;
  prices: Record<string, AuthorizedPrice117 | null>;
  /** Bouquets that stopped the authorization because of an unreviewed cost, in row order. */
  paused: string[];
}

/**
 * «Mostrar precios» and «Mostrar todos»: authorize every visible bouquet together. If one visible bouquet has an
 * unreviewed cost, none is authorized and all stay paused (the mode is still `all`, so the status says why).
 */
export function showAllPrices117(rows: readonly PriceRow117[], now: string, generation?: string): PriceAction117 {
  const visible = rows.filter((row) => row.visible);
  const decision = priceDecision117(visible.map((row) => row.id), now, generation);
  const paused = visible.filter((row) => row.costUnreviewed).map((row) => row.id);
  if (paused.length > 0) return { mode: 'all', decision, prices: {}, paused };
  const prices: Record<string, AuthorizedPrice117 | null> = {};
  for (const row of visible) {
    const copy = authorizedCopy117(row.currentSizes, now, decision.generation);
    if (copy !== null) prices[row.id] = copy;
  }
  return { mode: 'all', decision, prices, paused: [] };
}

/**
 * «Elegir por ramo»: authorize only the chosen visible bouquets, each with the same cost check; the others lose
 * their copy. A hidden bouquet is never authorized and keeps what it had.
 */
export function choosePrices117(
  rows: readonly PriceRow117[],
  chosen: readonly string[],
  now: string,
  generation?: string,
): PriceAction117 {
  const wanted = new Set(chosen);
  const decision = priceDecision117(rows.filter((row) => row.visible && wanted.has(row.id)).map((row) => row.id), now, generation);
  const prices: Record<string, AuthorizedPrice117 | null> = {};
  const paused: string[] = [];
  for (const row of rows) {
    // A hidden bouquet keeps whatever it had: hiding keeps content, and the public page never lists it.
    if (!row.visible) continue;
    if (!wanted.has(row.id)) {
      if (row.price !== undefined) prices[row.id] = null;
      continue;
    }
    if (row.costUnreviewed) {
      paused.push(row.id);
      if (row.price !== undefined) prices[row.id] = null;
      continue;
    }
    const copy = authorizedCopy117(row.currentSizes, now, decision.generation);
    if (copy !== null) prices[row.id] = copy;
    else if (row.price !== undefined) prices[row.id] = null;
  }
  return { mode: 'some', decision, prices, paused };
}

/** «Ocultar precios»: prices off; a previous decision keeps its selected ids for the next time it is shown. */
export function hidePrices117(decision?: PriceDecision117): PriceAction117 {
  return {
    mode: 'off',
    ...(decision === undefined ? {} : {
      decision: { generation: decision.generation, selected: [...decision.selected] },
    }),
    prices: {},
    paused: [],
  };
}

/** Selected ids for «Elegir por ramo» and «Ocultar precios»: explicit decision, else deterministic phase A copies. */
export function priceSelection117(
  _mode: PagePriceMode117,
  rows: readonly PriceRow117[],
  decision?: PriceDecision117,
): string[] {
  if (decision !== undefined) {
    const known = new Set(rows.map((row) => row.id));
    return decision.selected.filter((id) => known.has(id));
  }
  return rows.filter((row) => row.visible && row.price !== undefined).map((row) => row.id);
}

/** Bouquets that keep prices paused: with prices on, visible, and (when chosen by bouquet) authorized. */
export function pausedRows117(mode: PagePriceMode117, rows: readonly PriceRow117[]): PriceRow117[] {
  if (mode === 'off') return [];
  return rows.filter((row) => row.visible && row.costUnreviewed && (mode === 'all' || row.price !== undefined));
}

/** The buttons of «Precios «Desde»»: «Ocultar precios» while prices are on, and the other one, the first that applies. */
export function priceButtons117(mode: PagePriceMode117, rows: readonly PriceRow117[]): {
  hide: 'Ocultar precios' | null;
  primary: 'Revisar autorización' | 'Mostrar todos' | 'Mostrar precios';
} {
  const hide = mode === 'off' ? null : 'Ocultar precios';
  if (pausedRows117(mode, rows).length > 0) return { hide, primary: 'Revisar autorización' };
  return { hide, primary: mode === 'some' ? 'Mostrar todos' : 'Mostrar precios' };
}

/** «a», «a y b», «a, b y c». */
export function joinNames117(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`;
}

/** Status message (role="status") of the price section, the first that applies, with the v1.17 texts. */
export function priceStatus117(mode: PagePriceMode117, rows: readonly PriceRow117[]): string {
  const visible = rows.filter((row) => row.visible);
  if (visible.length === 0) return 'Primero elige qué ramos mostrar.';
  const unauthorized = visible.filter((row) => row.price === undefined);
  if (mode === 'some' && unauthorized.length > 0) {
    return `Precios en pausa. Falta autorizar ${joinNames117(unauthorized.map((row) => row.name))}.`;
  }
  const paused = pausedRows117(mode, rows);
  if (paused.length > 0) {
    return `Todos los precios están en pausa. Revisa los costos de ${joinNames117(paused.map((row) => row.name))}.`;
  }
  if (mode === 'off') return 'Precios ocultos. Conservamos tu selección por ramo.';
  const toReview = visible.filter(priceNeedsReview117).length;
  if (unauthorized.length === 0 && toReview === 0) {
    return visible.length === 1 ? 'El ramo visible muestra su precio.' : `Los ${visible.length} ramos visibles muestran su precio.`;
  }
  const withPrice = visible.length - unauthorized.length;
  return `${withPrice} de ${visible.length} con precio.${toReview > 0 ? ` ${toReview} por revisar.` : ''}`;
}

/**
 * Whether the public page may carry a bouquet's authorized price. Off: never. With a coherent decision only copies
 * from that generation and selected id are eligible. Without a decision the phase A deterministic mode rules remain
 * for existing callers; the public builder separately rejects a mixed generated copy with no setting decision.
 */
export function publishesPrice117(
  mode: PagePriceMode117,
  row: { id?: string; visible: boolean; costUnreviewed: boolean; price?: AuthorizedPrice117 },
  anyVisibleUnreviewed: boolean,
  decision?: PriceDecision117,
): boolean {
  if (mode === 'off' || !row.visible || row.price === undefined) return false;
  if (decision !== undefined) {
    if (row.id === undefined || !decision.selected.includes(row.id)) return false;
    if (row.price.generation !== decision.generation) return false;
    if (mode === 'all') return !anyVisibleUnreviewed;
    return !row.costUnreviewed;
  }
  if (mode === 'all') return !anyVisibleUnreviewed;
  return !row.costUnreviewed;
}
