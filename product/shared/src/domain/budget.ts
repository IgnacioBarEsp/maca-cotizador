// Por presupuesto (#48, P-09 A; CA-COT-05, D-012, HU-04). Funciones puras: qué ramos y tamaños entran en un monto,
// cuánto se cobra por cada uno y su último precio cobrado. No eligen flores ni cambian el catálogo.

import { MissingMaterialError, modelTotals, type Material, type Model } from './catalog';
import { PricingRangeError, type Factor } from './pricing';
import { InvalidPresentationError } from './material-presentations';

export interface BudgetOption {
  modelId: string;
  variantId: string | null;
  variantLabel: string | null;
  /** Precio al 100 % (la referencia base) del ramo en ese tamaño. */
  fullCents: number;
  /** Precio más bajo normal de la regla, sin promociones: el piso que el monto debe alcanzar. */
  floorCents: number;
  /** Lo que se cobra: el monto o el 100 %, lo que sea menor; al 100 % si ninguno entra. */
  chargeCents: number;
  costCents: number;
  gainCents: number;
  /** Cuánto pasa el cobro al presupuesto («te pasas»); 0 cuando entra. */
  overCents: number;
  lastChargedCents: number | null;
}

export interface BudgetResult {
  /** Los que entran, del 100 % más cercano al monto al más lejano. */
  fits: BudgetOption[];
  /** Solo cuando ninguno entra: los 3 cuyo piso queda más cerca del monto. */
  closest: BudgetOption[];
}

export const BUDGET_CLOSEST = 3;

/**
 * El piso del presupuesto: el precio más bajo de la regla sin contar promociones. Una promoción encendida no lo baja
 * sin que nadie la elija (#48). El motivo de descuento de D-013 sigue comparando contra todas (checkFinalPrice).
 */
export function normalFloorCents(references: readonly { priceCents: number; isPromo?: boolean }[]): number | null {
  const normal = references.filter((reference) => !reference.isPromo);
  return normal.length === 0 ? null : Math.min(...normal.map((reference) => reference.priceCents));
}

/** Se cobra el monto o el 100 %, lo que sea menor; así nunca se sugiere menos que la regla. */
export function budgetCharge(budgetCents: number, fullCents: number): number {
  return Math.min(budgetCents, fullCents);
}

export function budgetKey(modelId: string, variantId: string | null): string {
  return `${modelId}\u0000${variantId ?? ''}`;
}

function priced(model: Model, materials: Map<string, Material>, factors: Factor[], variantId: string | null) {
  try {
    return modelTotals(model, materials, factors, variantId);
  } catch (error) {
    if (error instanceof MissingMaterialError || error instanceof PricingRangeError || error instanceof InvalidPresentationError) return null;
    throw error;
  }
}

export function budgetOptions(
  budgetCents: number,
  models: readonly Model[],
  materials: Map<string, Material> | readonly Material[],
  factors: Factor[],
  lastCharged: ReadonlyMap<string, number> = new Map(),
): BudgetResult {
  if (!Number.isInteger(budgetCents) || budgetCents <= 0) return { fits: [], closest: [] };
  const byId = materials instanceof Map ? materials : new Map(materials.map((material) => [material.id, material]));
  const base = factors.find((factor) => factor.isBase && !factor.isPromo) ?? factors.find((factor) => !factor.isPromo);
  if (!base) return { fits: [], closest: [] };
  const all: BudgetOption[] = [];
  for (const model of models) {
    if (!model.active) continue;
    for (const variant of [null, ...model.variants]) {
      const variantId = variant?.id ?? null;
      const totals = priced(model, byId, factors, variantId);
      const fullCents = totals?.references.find((reference) => reference.factorId === base.id)?.priceCents;
      const floorCents = totals ? normalFloorCents(totals.references) : null;
      // A bouquet without a price (no recipe cost) is not something to offer for an amount.
      if (!totals || fullCents === undefined || floorCents === null || fullCents <= 0) continue;
      const fits = budgetCents >= floorCents;
      const chargeCents = fits ? budgetCharge(budgetCents, fullCents) : fullCents;
      all.push({
        modelId: model.id,
        variantId,
        variantLabel: variant?.label ?? null,
        fullCents,
        floorCents,
        chargeCents,
        costCents: totals.costCents,
        gainCents: chargeCents - totals.costCents,
        overCents: Math.max(0, chargeCents - budgetCents),
        lastChargedCents: lastCharged.get(budgetKey(model.id, variantId)) ?? null,
      });
    }
  }
  const byName = (left: BudgetOption, right: BudgetOption) =>
    left.modelId.localeCompare(right.modelId) || (left.variantId ?? '').localeCompare(right.variantId ?? '');
  const fits = all
    .filter((option) => budgetCents >= option.floorCents)
    .sort((left, right) => Math.abs(left.fullCents - budgetCents) - Math.abs(right.fullCents - budgetCents) || byName(left, right));
  if (fits.length > 0) return { fits, closest: [] };
  const closest = [...all]
    .sort((left, right) => left.floorCents - right.floorCents || byName(left, right))
    .slice(0, BUDGET_CLOSEST);
  return { fits: [], closest };
}

export interface ChargedQuote {
  status: string;
  modelId: string | null;
  variantId: string | null;
  finalPriceCents: number | null;
  acceptedAt: string | null;
}

/** Último precio cobrado por ramo y tamaño: el precio final de su cotización aceptada más reciente (10-data-model). */
export function lastChargedPrices(quotes: readonly ChargedQuote[]): Map<string, number> {
  const newest = new Map<string, { at: number; cents: number }>();
  for (const quote of quotes) {
    if (quote.status !== 'aceptada' || quote.modelId === null || quote.finalPriceCents === null || quote.acceptedAt === null) continue;
    const at = Date.parse(quote.acceptedAt);
    if (Number.isNaN(at)) continue;
    const key = budgetKey(quote.modelId, quote.variantId);
    const seen = newest.get(key);
    if (!seen || at > seen.at) newest.set(key, { at, cents: quote.finalPriceCents });
  }
  return new Map([...newest].map(([key, { cents }]) => [key, cents]));
}
