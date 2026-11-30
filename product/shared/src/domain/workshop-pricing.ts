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

export function percentOfFactor(base: string, multiplier: string): string {
  return trimFraction(Rational.fromDecimal(multiplier).mul(HUNDRED).div(Rational.fromDecimal(base)).toFixed(16));
}

export function namedPricePercent(label: string): string | null {
  const named = PERCENT_LABEL.exec(label.trim())?.[1]?.replace(',', '.');
  return isPercent(named) ? named : null;
}

export function initializePrices(prices: Factor[]): WorkshopPrice[] {
  const base = prices.find((price) => price.isBase);
  if (!base) return [];
  return prices.map((price) => {
    const named = namedPricePercent(price.label);
    const percent = price.isBase ? '100'
      : named && factorFromPercent(base.multiplier, named) !== null ? named
      : percentOfFactor(base.multiplier, price.multiplier);
    return { ...price, percent, isPromo: false };
  });
}

export function resolveFactors({ mode, prices }: WorkshopPricing): Factor[] | null {
  const base = prices.find((price) => price.isBase);
  if (!base) return null;
  const factors: Factor[] = [];
  for (const { id, label, isBase, multiplier, percent } of prices) {
    const effective = isBase || mode === 'independent' ? multiplier : factorFromPercent(base.multiplier, percent);
    if (!isMultiplier(effective)) return null;
    factors.push({ id, label, multiplier: effective, isBase });
  }
  return factors;
}
