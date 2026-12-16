import { validateRecord } from '../../../shared/src/domain/dictionary';
import { priceFromCosts, PricingRangeError, type Factor, type Totals } from '../../../shared/src/domain/pricing';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import { factorFromPercent, isMultiplier, isPricingMode, normalizeHistoricalPriceLabels, PERCENT_LABEL, percentOfFactor, realPercentLabels, repeatedPercentFactors, shownPercentCollisions, stalePercentNames, type WorkshopPrice, type WorkshopPricing } from '../../../shared/src/domain/workshop-pricing';
import type { Conflict, FailedOp } from '../../../shared/src/protocol/store';
import { changesPricing } from '../../../shared/src/protocol/types';
import { formatMoney } from '../catalog/format';
import { modelCost, readWorkshopPricing, type Catalog } from '../catalog/repository';
import { referenceName } from './labels';

export const pricingMoney = (cents: number | bigint) => formatMoney(cents);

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

export function formatCalculatedFactor(multiplier: string): string {
  const [whole, fraction = ''] = multiplier.split('.');
  return whole + '.' + fraction.replace(/0+$/, '').padEnd(2, '0');
}

export function calculatorAmounts(totals: Totals | undefined, base: string, multiplier: string | null) {
  if (!totals) return {};
  try {
    const full = priceFromCosts(totals, base);
    if (multiplier === null) return { full };
    const sale = priceFromCosts(totals, multiplier);
    return { full, sale, gain: sale - totals.costCents };
  } catch (error) {
    if (error instanceof PricingRangeError) return null;
    throw error;
  }
}

export const baseFirst = (left: WorkshopPrice, right: WorkshopPrice) => Number(right.isBase) - Number(left.isBase);

/**
 * The saved list with a removed price back where it was, and the row it takes on screen, where the full price goes first.
 * Its «Deshacer» line is in that row.
 */
export function withPriceBack(prices: readonly WorkshopPrice[], { price, index }: { price: WorkshopPrice; index: number }) {
  const back = [...prices.slice(0, index), price, ...prices.slice(index)];
  return { prices: back, row: [...back].sort(baseFirst).indexOf(price) };
}

export function priceName(price: WorkshopPrice): string {
  const label = referenceName(price);
  if (PERCENT_LABEL.test(price.label.trim())) return label[0]!.toUpperCase() + label.slice(1);
  return label;
}

export interface PriceDraft {
  pricing: WorkshopPricing;
  newIds: string[];
}

export function compilePriceDraft({ pricing, newIds }: PriceDraft): WorkshopPricing {
  const base = pricing.prices.find((price) => price.isBase);
  return { mode: 'independent', prices: realPercentLabels(pricing.prices.map((price) => ({
    ...price,
    label: price.label.trim(),
    percent: base && isMultiplier(base.multiplier) && isMultiplier(price.multiplier) && newIds.includes(price.id) ? percentOfFactor(base.multiplier, price.multiplier) : price.percent,
  }))) };
}

export function quoteStaleNotice(pricesChanged: boolean, staleCount: number): string | null {
  if (pricesChanged && staleCount > 0) {
    return `Este borrador usa precios anteriores de «Precios» y hay ${staleCount === 1 ? 'un precio' : `${staleCount} precios`} para revisar en tu cotización.`;
  }
  if (pricesChanged) return 'Este borrador usa precios anteriores de «Precios».';
  if (staleCount === 1) return 'Hay un precio para revisar en tu cotización.';
  if (staleCount > 1) return `Hay ${staleCount} precios para revisar en tu cotización.`;
  return null;
}

const listWords = (names: string[]) => `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`;

/**
 * Why the list can't be saved because an «Al N %» name would contradict its multiplier, or null. Rule (revisión #402,
 * punto 9 and revisión D): every «Al N %» must show a whole percentage no other one shows, and say it. In order:
 * 1. Two on the same multiplier: «al 69 % −33 %» and «al 67 %» were the same ×1.75.
 * 2. Two on different multipliers that round to the same percentage: ×1.75 and ×1.768 are both 69 % of ×2.55.
 * 3. A name left with another percentage (the rename was refused): «Al 68 % −31 %».
 * She changes or removes one; no saved name is changed for her, so sent quotes keep theirs.
 */
export function repeatedPercentPriceNotice(pricing: WorkshopPricing, nameOf: (price: WorkshopPrice) => string = priceName): string | null {
  const listNames = (prices: readonly WorkshopPrice[]) => listWords(prices.map((price) => `«${nameOf(price)}»`));
  const group = repeatedPercentFactors(pricing.prices)[0];
  if (group) return `${listNames(group)} quedaron en el mismo ×${group[0]!.multiplier.trim()}. Cambia uno o quita uno para guardar.`;
  const shown = shownPercentCollisions(pricing.prices)[0];
  if (shown) {
    const multipliers = shown.prices.map(({ multiplier }) => `×${multiplier.trim()}`);
    return `${listNames(shown.prices)} se ven como el mismo ${shown.percent} % (${multipliers.slice(0, -1).join(', ')} y ${multipliers.at(-1)}). Cambia uno o quita uno para guardar.`;
  }
  const stale = stalePercentNames(pricing.prices)[0];
  if (stale) return `«${nameOf(stale.price)}» ya no dice su porcentaje: ×${stale.price.multiplier.trim()} es el ${stale.percent} % de tu precio completo. Cambia ese precio o quítalo para guardar.`;
  return null;
}

/** Whether «Guardar precios» can save the compiled list, and the notice that says why not (only while she edits). */
export function pricingSaveState(compiled: WorkshopPricing, editing: boolean, nameOf?: (price: WorkshopPrice) => string) {
  const readable = !validateRecord('setting', { ...SEED_SETTINGS, pricingMode: compiled.mode, factors: JSON.stringify(compiled.prices) });
  const notice = editing ? repeatedPercentPriceNotice(compiled, nameOf) : null;
  return { readable, notice, valid: readable && !notice };
}

export function invalidPricingPriceNames(pricing: WorkshopPricing): string[] {
  const base = pricing.prices.find((price) => price.isBase);
  if (!base) return [];
  if (!isMultiplier(base.multiplier)) return [priceName(base)];
  return pricing.prices.flatMap((price) => {
    const multiplier = !price.isBase
      ? factorFromPercent(base.multiplier, price.percent)
      : price.multiplier;
    return isMultiplier(price.multiplier) && isMultiplier(multiplier) ? [] : [priceName(price)];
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
  if (isPricingMode(fields.pricingMode)) return { ...proposed, prices: normalizeHistoricalPriceLabels(proposed.prices) };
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
