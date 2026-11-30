import { validateRecord } from '../../../shared/src/domain/dictionary';
import type { Factor, Totals } from '../../../shared/src/domain/pricing';
import { Rational } from '../../../shared/src/domain/rational';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import { factorFromPercent, isMultiplier, isPricingMode, namedPricePercent, PERCENT_LABEL, percentOfFactor, resolveFactors, type PricingMode, type WorkshopPrice, type WorkshopPricing } from '../../../shared/src/domain/workshop-pricing';
import type { Conflict, FailedOp } from '../../../shared/src/protocol/store';
import { changesPricing } from '../../../shared/src/protocol/types';
import { formatMoney, parseMultiplier } from '../catalog/format';
import { modelCost, readWorkshopPricing, type Catalog } from '../catalog/repository';
import { referenceName } from './labels';

export const PRICING_NAMES: Record<PricingMode, string> = {
  percentage: 'Porcentajes corregidos',
  independent: 'Como en tu Excel',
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

export function priceName(price: WorkshopPrice): string {
  if (price.isBase && /^\s*(?:al\s+)?100\s*%\s*$/i.test(price.label)) return 'Precio completo';
  const label = referenceName(price);
  if (PERCENT_LABEL.test(price.label.trim())) return label[0]!.toUpperCase() + label.slice(1);
  return label;
}

export interface PriceDraft {
  pricing: WorkshopPricing;
  inputs: Record<string, string>;
  newIds: string[];
  seen?: WorkshopPricing;
}

export function compilePriceDraft({ pricing, inputs, newIds, seen }: PriceDraft): WorkshopPricing {
  const base = pricing.prices.find((price) => price.isBase);
  const baseFactor = base && parseMultiplier(inputs[base.id] ?? base.multiplier);
  return { ...pricing, prices: pricing.prices.map((price) => {
    const label = price.label.trim();
    const raw = inputs[price.id];
    const isNew = newIds.includes(price.id);
    const entered = raw === undefined ? null : parseMultiplier(raw);
    if (price.isBase) return { ...price, label, multiplier: baseFactor ?? '' };

    const previous = (seen ?? pricing).prices.find(({ id }) => id === price.id);
    const fromName = isNew || previous?.label.trim() !== label ? namedPricePercent(label) : null;
    const named = fromName && factorFromPercent(baseFactor ?? '', fromName) !== null ? fromName : null;
    const corrected = pricing.mode === 'percentage';
    const fromFactor = entered && baseFactor ? percentOfFactor(baseFactor, entered) : null;
    const percent = named ?? (corrected && raw !== undefined
      ? fromFactor ?? '' : isNew ? fromFactor ?? '' : price.percent);
    const multiplier = corrected && named && isNew
      ? factorFromPercent(baseFactor ?? '', named) ?? ''
      : raw !== undefined && (!corrected || isNew) ? entered ?? '' : price.multiplier;
    return { ...price, label, percent, multiplier };
  }) };
}

export function historicalPricingExplanation(pricing: WorkshopPricing, totals: Totals | null): string | null {
  const base = pricing.prices.find((price) => price.isBase);
  if (!base) return null;
  const full = totals?.references.find(({ factorId }) => factorId === base.id);
  const sentences = ['80', '75'].flatMap((percent) => {
    const price = pricing.prices.find((row) => !row.isBase && namedPricePercent(row.label) === percent);
    if (!price || !isMultiplier(price.multiplier) || !isMultiplier(base.multiplier)) return [];
    const ref = totals?.references.find(({ factorId }) => factorId === price.id);
    const ratio = (ref && full && full.priceCents > 0
      ? Rational.of(ref.priceCents).div(Rational.of(full.priceCents))
      : Rational.fromDecimal(price.multiplier).div(Rational.fromDecimal(base.multiplier))).mul(Rational.of(100));
    if (ratio.toFixed(0) === percent) return [];
    return [ref && full
      ? '«' + priceName(price) + '» daba ' + pricingMoney(ref.priceCents) + ', que es el ' + ratio.toFixed(0) + ' % del precio completo y no el ' + percent + ' %.'
      : '«' + priceName(price) + '» usaba × ' + price.multiplier + ', el ' + ratio.toFixed(0) + ' % de × ' + base.multiplier + '.'];
  });
  return sentences.length ? 'En tu Excel, ' + sentences.join(' ') + ' Puedes seguir usando esos precios si los prefieres.' : null;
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
  if (!base) return [];
  if (!isMultiplier(base.multiplier)) return [priceName(base)];
  return pricing.prices.flatMap((price) => {
    const multiplier = pricing.mode === 'percentage' && !price.isBase
      ? factorFromPercent(base.multiplier, price.percent)
      : price.multiplier;
    return typeof multiplier === 'string' && isMultiplier(multiplier) ? [] : [priceName(price)];
  });
}

export function failedPricingDraft(entry: FailedOp, current: WorkshopPricing): WorkshopPricing {
  const proposed = proposedPricing(entry, current);
  if (proposed) return proposed;
  const fields = { ...SEED_SETTINGS, pricingMode: current.mode, ...entry.op.fields };
  if (typeof entry.op.fields.factors === 'string' && !validateRecord('setting', fields)) return readWorkshopPricing(fields);
  return current;
}

export function proposedPricing(conflict: Conflict | FailedOp, current: WorkshopPricing): WorkshopPricing | null {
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
