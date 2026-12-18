// Authorized prices of Mi página (#565, design «Precios»). Pure: the app passes each bouquet with the price it computes
// today per size (Reglas y precios, #549) and whether its materials have a reviewed cost; these functions decide what
// to store, which buttons and status to show and what the public page may carry. A cost is never stored or returned.

import type { AuthorizedPrice117, PagePriceMode117 } from './page117';

/** A material as the cost review sees it: `costChecked117` (dictionary) and, when the app knows it, its last cost change. */
export interface CostReview117 {
  costChecked117?: string | null;
  costChangedAt?: string | null;
}

/**
 * A cost is unreviewed when it has no valid review instant, the review is in the future, or the cost changed after
 * the review. The public route only knows `costChecked117`; the app may add `costChangedAt`.
 */
export function costUnreviewed117(material: CostReview117 | undefined, now: string): boolean {
  if (material === undefined) return true;
  const checked = Date.parse(material.costChecked117 ?? '');
  if (!Number.isFinite(checked) || checked > Date.parse(now)) return true;
  const changed = Date.parse(material.costChangedAt ?? '');
  return Number.isFinite(changed) && changed > checked;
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
export function authorizedCopy117(currentSizes: Record<string, number>, now: string): AuthorizedPrice117 | null {
  const sizes: Record<string, number> = {};
  for (const [size, cents] of Object.entries(currentSizes)) {
    if (Number.isSafeInteger(cents) && cents > 0) sizes[size] = cents;
  }
  return Object.keys(sizes).length > 0 ? { sizes, authorizedAt: now } : null;
}

/** Result of a price action: the mode to store and, per bouquet id, the copy to store (null removes it). */
export interface PriceAction117 {
  mode: PagePriceMode117;
  prices: Record<string, AuthorizedPrice117 | null>;
  /** Bouquets that stopped the authorization because of an unreviewed cost, in row order. */
  paused: string[];
}

/**
 * «Mostrar precios» and «Mostrar todos»: authorize every visible bouquet together. If one visible bouquet has an
 * unreviewed cost, none is authorized and all stay paused (the mode is still `all`, so the status says why).
 */
export function showAllPrices117(rows: readonly PriceRow117[], now: string): PriceAction117 {
  const visible = rows.filter((row) => row.visible);
  const paused = visible.filter((row) => row.costUnreviewed).map((row) => row.id);
  if (paused.length > 0) return { mode: 'all', prices: {}, paused };
  const prices: Record<string, AuthorizedPrice117 | null> = {};
  for (const row of visible) {
    const copy = authorizedCopy117(row.currentSizes, now);
    if (copy !== null) prices[row.id] = copy;
  }
  return { mode: 'all', prices, paused: [] };
}

/**
 * «Elegir por ramo»: authorize only the chosen visible bouquets, each with the same cost check; the others lose
 * their copy. A hidden bouquet is never authorized and keeps what it had.
 */
export function choosePrices117(rows: readonly PriceRow117[], chosen: readonly string[], now: string): PriceAction117 {
  const wanted = new Set(chosen);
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
      continue;
    }
    prices[row.id] = authorizedCopy117(row.currentSizes, now);
  }
  return { mode: 'some', prices, paused };
}

/** «Ocultar precios»: prices off, every copy kept for the next time prices are shown. */
export function hidePrices117(): PriceAction117 {
  return { mode: 'off', prices: {}, paused: [] };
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
 * Whether the public page may carry a bouquet's authorized price. Off: never. All: only while no visible bouquet
 * has an unreviewed cost (all paused together). Some: only if that bouquet's own cost is reviewed.
 */
export function publishesPrice117(
  mode: PagePriceMode117,
  row: { visible: boolean; costUnreviewed: boolean; price?: AuthorizedPrice117 },
  anyVisibleUnreviewed: boolean,
): boolean {
  if (mode === 'off' || !row.visible || row.price === undefined) return false;
  if (mode === 'all') return !anyVisibleUnreviewed;
  return !row.costUnreviewed;
}
