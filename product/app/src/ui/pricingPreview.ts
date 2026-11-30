import { validateRecord } from '../../../shared/src/domain/dictionary';
import type { Factor, Totals } from '../../../shared/src/domain/pricing';
import { Rational } from '../../../shared/src/domain/rational';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import { factorFromPercent, isMultiplier, isPercent, isPricingMode, resolveFactors, type PricingMode, type WorkshopPrice, type WorkshopPricing } from '../../../shared/src/domain/workshop-pricing';
import type { Conflict } from '../../../shared/src/protocol/store';
import { changesPricing } from '../../../shared/src/protocol/types';
import { formatMoney } from '../catalog/format';
import { modelCost, readWorkshopPricing, type Catalog } from '../catalog/repository';
import { referenceName } from './labels';

export const PRICING_NAMES: Record<PricingMode, string> = {
  percentage: 'Porcentajes actualizados',
  independent: 'Porcentajes de antes (como en tu Excel)',
};

export const pricingMoney = (cents: number | bigint) => formatMoney(cents).replace(/\.00$/, '');

export function priceGainLabel(priceCents: number, costCents: number): string {
  const gain = priceCents - costCents;
  return gain < 0 ? `queda ${pricingMoney(-gain)} debajo de tu costo` : `ganas ${pricingMoney(gain)}`;
}

export function firstPricingExample(catalog: Catalog, factors: Factor[]) {
  for (const model of catalog.models) {
    const cost = modelCost(model, catalog.materials, factors);
    if (cost.ok) return { model, totals: cost.totals };
  }
  return null;
}

export function priceFormula(totals: Totals, base: Factor) {
  const price = totals.references.find((ref) => ref.factorId === base.id)?.priceCents;
  if (price === undefined) return null;
  const cost = totals.factorCost.roundHalfUp();
  const extra = totals.plainCost.roundHalfUp();
  const visiblePrice = Rational.of(cost).mul(Rational.fromDecimal(base.multiplier)).add(Rational.of(extra)).roundHalfUp();
  return {
    cost: pricingMoney(cost), extra: totals.plainCost.isZero() ? null : pricingMoney(extra),
    symbol: visiblePrice === BigInt(price) ? '=' : '≈', price: pricingMoney(price),
  };
}

export function pricingExampleInMode(catalog: Catalog, model: Catalog['models'][number], pricing: WorkshopPricing) {
  const factors = resolveFactors(pricing);
  if (!factors) return null;
  const totals = modelCost(model, catalog.materials, factors);
  return totals.ok ? totals.totals : null;
}

const PERCENT_LABEL = /^(?:al\s+)?\d+(?:[.,]\d+)?\s*%$/i;

export function priceName(price: WorkshopPrice): string {
  if (price.isBase && /^\s*(?:al\s+)?100\s*%\s*$/i.test(price.label)) return 'Precio completo';
  const label = referenceName(price);
  if (PERCENT_LABEL.test(price.label.trim())) return label[0]!.toUpperCase() + label.slice(1);
  return label;
}

export function priceValue(price: WorkshopPrice, mode: PricingMode): string {
  if (price.isBase) return '100 %';
  if (mode === 'independent') return '× ' + price.multiplier;
  const percent = Rational.fromDecimal(price.percent);
  const discount = Rational.of(100).sub(percent);
  const percentText = (value: Rational) => value.toFixed(16).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  if (/^\s*(?:al\s+)?\d+(?:[.,]\d+)?\s*%\s*$/i.test(price.label)) {
    const named = price.label.match(/\d+(?:[.,]\d+)?/)?.[0]?.replace(',', '.');
    if (named && percent.compare(Rational.fromDecimal(named)) === 0) return '';
  }
  return discount.compare(Rational.of(0)) > 0 ? '−' + percentText(discount) + ' %' : percentText(percent) + ' %';
}

export function parsePricePercent(value: string): string | null {
  const parsed = value.trim().replace(',', '.').replace(/^0+(?=\d)/, '').replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  return isPercent(parsed) ? parsed : null;
}

export function pricingStep(value: string, change: -5 | 5, vibration: boolean) {
  const previous = parsePricePercent(value);
  if (previous === null) return null;
  const before = Rational.fromDecimal(previous);
  const after = before.add(Rational.of(change));
  const next = parsePricePercent(after.toFixed(16));
  if (next === null) return null;
  const tick = vibration && [100, 90, 80, 75, 50].some((level) => {
    const mark = Rational.of(level);
    return change > 0 ? before.compare(mark) < 0 && after.compare(mark) >= 0 : before.compare(mark) > 0 && after.compare(mark) <= 0;
  });
  return { value: next, tick };
}

export function moveRadioIndex(current: number, delta: 1 | -1, length: number): number | null {
  const next = current + delta;
  return next >= 0 && next < length ? next : null;
}

export function quoteStaleNotice(pricesChanged: boolean, staleCount: number): string | null {
  if (pricesChanged && staleCount > 0) {
    return `Este borrador usa precios anteriores de «Precios y descuentos» y hay ${staleCount === 1 ? 'un precio' : `${staleCount} precios`} para revisar en tu cotización.`;
  }
  if (pricesChanged) return 'Este borrador usa precios anteriores de «Precios y descuentos».';
  if (staleCount === 1) return 'Hay un precio para revisar en tu cotización.';
  if (staleCount > 1) return `Hay ${staleCount} precios para revisar en tu cotización.`;
  return null;
}

export function invalidPricingPriceNames(pricing: WorkshopPricing): string[] {
  const base = pricing.prices.find((price) => price.isBase);
  if (!base || !isMultiplier(base.multiplier)) return [];
  return pricing.prices.flatMap((price) => {
    const multiplier = pricing.mode === 'percentage' && !price.isBase
      ? factorFromPercent(base.multiplier, price.percent)
      : price.multiplier;
    return typeof multiplier === 'string' && isMultiplier(multiplier) ? [] : [priceName(price)];
  });
}

export function proposedPricing(conflict: Conflict, current: WorkshopPricing): WorkshopPricing | null {
  if (!changesPricing(conflict.op.entity, conflict.op.fields)) return null;
  const fields = { ...SEED_SETTINGS, ...conflict.op.fields };
  if (validateRecord('setting', fields)) return null;
  const proposed = readWorkshopPricing(fields);
  if (isPricingMode(fields.pricingMode)) return proposed;
  const byId = new Map(current.prices.map((price) => [price.id, price]));
  const base = proposed.prices.find((price) => price.isBase);
  return {
    mode: 'independent',
    prices: proposed.prices.map((price) => {
      const saved = byId.get(price.id);
      if (!saved) return price;
      const keepPercent = price.isBase || (base && factorFromPercent(base.multiplier, saved.percent) !== null);
      return { ...price, percent: keepPercent ? saved.percent : price.percent, isPromo: saved.isPromo };
    }),
  };
}
