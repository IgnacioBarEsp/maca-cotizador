import type { Factor } from './pricing';
import { Rational } from './rational';

export const PRICING_MODES = ['independent', 'percentage'] as const;
export type PricingMode = typeof PRICING_MODES[number];
export const DEFAULT_PRICING_MODE: PricingMode = 'independent';
export const MAX_PRICES = 10;

export interface WorkshopPrice extends Factor {
  percent: string;
  isPromo: boolean;
}

export interface WorkshopPricing {
  mode: PricingMode;
  prices: WorkshopPrice[];
}

const HUNDRED = Rational.of(100);
const MULTIPLIER = /^\d{1,9}(?:\.\d{1,4})?$/;
const PERCENT = /^\d{1,15}(?:\.\d{1,16})?$/;
export const PERCENT_LABEL = /^(?:al\s+)?(\d+(?:[.,]\d+)?)\s*%$/i;

export const isPricingMode = (value: unknown): value is PricingMode =>
  value === 'percentage' || value === 'independent';

export const isMultiplier = (value: unknown): value is string =>
  typeof value === 'string' && MULTIPLIER.test(value) && /[1-9]/.test(value);

export const isPercent = (value: unknown): value is string =>
  typeof value === 'string' && PERCENT.test(value) && /[1-9]/.test(value);

function trimFraction(value: string): string {
  return value.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
}

export function factorFromPercent(base: string, percent: string): string | null {
  if (!isMultiplier(base) || !isPercent(percent)) return null;
  const factor = Rational.fromDecimal(base).mul(Rational.fromDecimal(percent)).div(HUNDRED).toFixed(4);
  return isMultiplier(factor) ? trimFraction(factor) : null;
}

function factorRatio(base: string, multiplier: string): Rational {
  return Rational.fromDecimal(multiplier).mul(HUNDRED).div(Rational.fromDecimal(base));
}

export function percentOfFactor(base: string, multiplier: string): string {
  return trimFraction(factorRatio(base, multiplier).toFixed(16));
}

/** The whole percentage a percent name shows, «67» for ×1.80 against ×2.70 (half up, as the «Al N %» names). */
export function roundedPercentOfFactor(base: string, multiplier: string): string | null {
  return isMultiplier(base) && isMultiplier(multiplier) ? factorRatio(base, multiplier).toFixed(0) : null;
}

export function priceNameKey(label: string): string {
  const name = label.trim().replace(/\s+/g, ' ').toLowerCase();
  const numeric = PERCENT_LABEL.exec(name)?.[1];
  return numeric === undefined ? name : trimFraction(numeric.replace(',', '.').replace(/^0+(?=\d)/, '')) + '%';
}

function normalizePriceLabels<T extends Factor>(prices: T[], base: string, shouldRename: (price: T) => boolean): T[] {
  const rows = prices.map((price) => {
    const proposed = !price.isBase && shouldRename(price) ? `Al ${factorRatio(base, price.multiplier).toFixed(0)} %` : price.label;
    return { price, proposed, originalKey: priceNameKey(price.label), proposedKey: priceNameKey(proposed) };
  });
  const occupied = new Map<string, 'original' | 'renamed'>();
  const labels = prices.map(({ label }) => label);

  // Try renames in list order. A later row may vacate an original name or need it as a fallback.
  // There are at most ten rows. Existing duplicate names may remain, but a rename cannot create one.
  function assign(index: number): boolean {
    const row = rows[index];
    if (!row) return true;
    if (row.proposedKey !== row.originalKey && !occupied.has(row.proposedKey)) {
      occupied.set(row.proposedKey, 'renamed');
      if (assign(index + 1)) {
        labels[index] = row.proposed;
        return true;
      }
      occupied.delete(row.proposedKey);
    }

    const previous = occupied.get(row.originalKey);
    if (previous === 'renamed') return false;
    occupied.set(row.originalKey, 'original');
    if (assign(index + 1)) return true;
    if (!previous) occupied.delete(row.originalKey);
    return false;
  }

  assign(0);
  const keys = labels.map(priceNameKey);
  return rows.map(({ price, proposed, originalKey, proposedKey }, index) => {
    const sameUniqueName = originalKey === proposedKey && keys.indexOf(originalKey) === keys.lastIndexOf(originalKey);
    const label = sameUniqueName ? proposed : labels[index]!;
    return label === price.label ? price : { ...price, label };
  });
}

export function initializePrices(prices: Factor[]): WorkshopPrice[] {
  const base = prices.find((price) => price.isBase);
  if (!base) return [];
  return normalizePriceLabels(prices, base.multiplier, (price) => PERCENT_LABEL.test(price.label.trim()))
    .map((price) => ({ ...price, percent: percentOfFactor(base.multiplier, price.multiplier), isPromo: false }));
}

export function normalizeHistoricalPriceLabels(prices: WorkshopPrice[]): WorkshopPrice[] {
  const base = prices.find((price) => price.isBase);
  if (!base) return prices;
  // v3 kept these original seed labels and their nominal percentages without marking their provenance.
  return normalizePriceLabels(prices, base.multiplier, ({ id, label, percent }) =>
    (id === 'f80' && label === '80 %' && percent === '80') || (id === 'f75' && label === '75 %' && percent === '75'));
}

/**
 * Every «Al N %» name renamed to its real percentage against the 100 % price (V5): a stored name is never recomputed
 * elsewhere, so it says what the multiplier really is. Free names and rows without a valid multiplier keep theirs.
 */
export function realPercentLabels<T extends Factor>(prices: T[]): T[] {
  const base = prices.find((price) => price.isBase);
  if (!base || !isMultiplier(base.multiplier)) return prices;
  return normalizePriceLabels(prices, base.multiplier, (price) => isMultiplier(price.multiplier) && PERCENT_LABEL.test(price.label.trim()));
}

/**
 * Groups of two or more «Al N %» prices (the 100 % included) on the same multiplier, in list order (revisión #402,
 * punto 9). Their names would contradict each other («Al 69 %» and «Al 67 %» both ×1.75) and the rename can't fix it
 * without a repeated name, so the screen refuses to save them. Nothing is renamed here: saved quotes keep their names.
 */
export function repeatedPercentFactors<T extends Factor>(prices: readonly T[]): T[][] {
  const groups: T[][] = [];
  for (const price of prices) {
    if (!isMultiplier(price.multiplier) || !PERCENT_LABEL.test(price.label.trim())) continue;
    const value = Rational.fromDecimal(price.multiplier);
    const group = groups.find(([first]) => Rational.fromDecimal(first!.multiplier).compare(value) === 0);
    if (group) group.push(price);
    else groups.push([price]);
  }
  return groups.filter((group) => group.length > 1);
}

/**
 * Groups of two or more «Al N %» prices (the 100 % included) on different multipliers that show the same whole
 * percentage against the 100 % price (revisión D): ×1.75 and ×1.768 both read «69 %» against ×2.55. The rename can't
 * give both the name «Al 69 %», so one keeps an old name that its «−31 %» contradicts. Same-multiplier groups are left
 * to repeatedPercentFactors. Nothing is renamed here either.
 */
export function shownPercentCollisions<T extends Factor>(prices: readonly T[]): { percent: string; prices: T[] }[] {
  const base = prices.find((price) => price.isBase);
  if (!base || !isMultiplier(base.multiplier)) return [];
  const groups = new Map<string, T[]>();
  for (const price of prices) {
    const percent = PERCENT_LABEL.test(price.label.trim()) ? roundedPercentOfFactor(base.multiplier, price.multiplier) : null;
    if (percent !== null) groups.set(percent, [...groups.get(percent) ?? [], price]);
  }
  return [...groups].filter(([, group]) => group.length > 1
    && group.some(({ multiplier }) => Rational.fromDecimal(multiplier).compare(Rational.fromDecimal(group[0]!.multiplier)) !== 0))
    .map(([percent, group]) => ({ percent, prices: group }));
}

/**
 * «Al N %» prices (not the 100 %) whose name, rounded half up, is not the whole percentage their multiplier shows
 * (revisión D): «Al 68 %» on ×1.768 against ×2.55 is really 69 % and the quote would read «Al 68 % −31 %». After
 * realPercentLabels this only remains when a rename was refused, so the screen refuses to save it too.
 */
export function stalePercentNames<T extends Factor>(prices: readonly T[]): { price: T; percent: string }[] {
  const base = prices.find((price) => price.isBase);
  if (!base || !isMultiplier(base.multiplier)) return [];
  return prices.flatMap((price) => {
    const named = price.isBase ? undefined : PERCENT_LABEL.exec(price.label.trim())?.[1];
    const percent = named === undefined ? null : roundedPercentOfFactor(base.multiplier, price.multiplier);
    if (named === undefined || percent === null) return [];
    return Rational.fromDecimal(named.replace(',', '.')).toFixed(0) === percent ? [] : [{ price, percent }];
  });
}

export function resolveFactors({ mode, prices }: WorkshopPricing): Factor[] | null {
  const base = prices.find((price) => price.isBase);
  if (!base) return null;
  const factors: Factor[] = [];
  for (const { id, label, isBase, isPromo, multiplier, percent } of prices) {
    const effective = isBase || mode === 'independent' ? multiplier : factorFromPercent(base.multiplier, percent);
    if (!isMultiplier(effective)) return null;
    factors.push({ id, label, multiplier: effective, isBase, ...(isPromo ? { isPromo: true } : {}) });
  }
  return factors;
}
