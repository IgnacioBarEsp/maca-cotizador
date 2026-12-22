import { pricedSize117, visibleSizes118, type Bouquet117, type Supply117 } from './bouquet-size117';
import { totals, type Factor } from './pricing';
import { normalFloorCents, budgetCharge, BUDGET_CLOSEST } from './budget';
import { isMultiplier } from './workshop-pricing';

export type Sale117 = {
  workshop: string;
  acceptedAtMs: number;
  cancelled: boolean;
  gift: boolean;
  options: readonly { accepted: boolean; modelId: string; sizeId: string | null; priceCents: number }[];
};

export type Offer117 = {
  modelId: string;
  sizeId: string | null;
  label: string;
  normalCents: number;
  minimumCents: number;
  suggestedCents: number;
  shortfallCents: number;
  lastSaleCents: number | null;
};

function regularFactors117(factors: readonly Factor[]): Factor[] | null {
  const regular = factors.filter((factor) => !factor.isPromo);
  if (regular.length === 0) return null;
  const ids = new Set<string>();
  for (const factor of regular) {
    if (!isMultiplier(factor.multiplier) || factor.id.trim().length === 0 || ids.has(factor.id)) return null;
    ids.add(factor.id);
  }
  return regular;
}

type LastSale117 = { acceptedAtMs: number; priceCents: number };

function buildLastSaleIndex117(workshop: string, sales: readonly Sale117[]): Map<string, Map<string | null, LastSale117>> {
  const index = new Map<string, Map<string | null, LastSale117>>();
  for (const sale of sales) {
    if (sale.workshop !== workshop || sale.cancelled !== false || sale.gift !== false) continue;
    if (!Number.isSafeInteger(sale.acceptedAtMs) || sale.acceptedAtMs < 0) continue;
    for (const option of sale.options) {
      if (option.accepted !== true) continue;
      if (typeof option.modelId !== 'string' || option.modelId.trim().length === 0) continue;
      if (option.sizeId !== null && (typeof option.sizeId !== 'string' || option.sizeId.trim().length === 0)) continue;
      if (!Number.isSafeInteger(option.priceCents) || option.priceCents < 0) continue;
      let sizes = index.get(option.modelId);
      if (sizes === undefined) {
        sizes = new Map<string | null, LastSale117>();
        index.set(option.modelId, sizes);
      }
      const existing = sizes.get(option.sizeId);
      if (existing !== undefined && sale.acceptedAtMs <= existing.acceptedAtMs) continue;
      sizes.set(option.sizeId, { acceptedAtMs: sale.acceptedAtMs, priceCents: option.priceCents });
    }
  }
  return index;
}

export type BudgetOffers117 = { fits: Offer117[]; closest: Offer117[]; over: Offer117[] };

export function budgetOffers117(workshop: string, amountCents: number, bouquets: readonly Bouquet117[], supplies: Map<string, Supply117>, factors: Factor[], season: boolean, sales: readonly Sale117[]): BudgetOffers117 {
  if (workshop.trim().length === 0) return { fits: [], closest: [], over: [] };
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) return { fits: [], closest: [], over: [] };
  const regular = regularFactors117(factors);
  if (regular === null) return { fits: [], closest: [], over: [] };
  const offers: Offer117[] = [];
  const lastSales = buildLastSaleIndex117(workshop, sales);
  for (const bouquet of bouquets) {
    if (!bouquet.active || !Array.isArray(bouquet.sizes) || bouquet.sizes.length === 0) continue;
    const offered = visibleSizes118(bouquet);
    if (offered.length === 0) continue;
    const local: Offer117[] = [];
    let failed = false;
    for (const size of offered) {
      if (!size) { failed = true; break; }
      try {
        const priced = pricedSize117(bouquet, size.id, supplies, regular, season);
        if (priced === null) { failed = true; break; }
        const minimumCents = normalFloorCents(totals(priced.lines, regular).references);
        const normalCents = priced.priceCents;
        if (minimumCents === null || !Number.isSafeInteger(minimumCents) || minimumCents < 0) { failed = true; break; }
        if (!Number.isSafeInteger(normalCents) || normalCents <= 0) { failed = true; break; }
        const fits = minimumCents <= amountCents;
        local.push({
          modelId: bouquet.id,
          sizeId: size.id,
          label: size.label,
          normalCents,
          minimumCents,
          suggestedCents: fits ? budgetCharge(amountCents, normalCents) : normalCents,
          shortfallCents: fits ? 0 : minimumCents - amountCents,
          lastSaleCents: lastSales.get(bouquet.id)?.get(size.id)?.priceCents ?? null,
        });
      } catch {
        failed = true;
        break;
      }
    }
    if (!failed) offers.push(...local);
  }
  const fits = offers.filter((offer) => offer.minimumCents <= amountCents).sort((a, b) => b.suggestedCents - a.suggestedCents);
  const over = offers.filter((offer) => offer.minimumCents > amountCents).sort((a, b) => a.minimumCents - b.minimumCents);
  const closest = fits.length > 0 ? [] : over.slice(0, BUDGET_CLOSEST);
  return { fits, closest, over };
}

export function byBudget117(workshop: string, amountCents: number, bouquets: readonly Bouquet117[], supplies: Map<string, Supply117>, factors: Factor[], season: boolean, sales: readonly Sale117[]): { fits: Offer117[]; closest: Offer117[] } {
  const { fits, closest } = budgetOffers117(workshop, amountCents, bouquets, supplies, factors, season, sales);
  return { fits, closest };
}
