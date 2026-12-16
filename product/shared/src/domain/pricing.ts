import { Rational } from './rational';

// Cost and reference prices of a quote (10-data-model §4.2, §4.5; D-012, D-027, D-044).

export interface MaterialLine {
  type: 'material';
  measure: 'unidad' | 'paquete';
  qty: string;
  packagePriceCents: number;
  unitsPerPackage: number;
  applyFactor: boolean;
  /** Set when the recipe named a presentation that no longer exists; the base purchase priced the line. */
  presentationMissing?: true;
}

export interface AdjustmentLine {
  type: 'ajuste';
  amountCents: number;
  applyFactor: boolean;
}

export type QuoteLine = MaterialLine | AdjustmentLine;

export interface Factor {
  id: string;
  label: string;
  multiplier: string;
  isBase: boolean;
  isPromo?: boolean;
}

export interface Totals {
  /** Unrounded cost of the lines with factor (C_f) and without factor (C_p). */
  factorCost: Rational;
  plainCost: Rational;
  costCents: number;
  references: { factorId: string; label: string; multiplier: string; priceCents: number; isPromo?: boolean }[];
}

export function lineCost(line: QuoteLine): Rational {
  if (line.type === 'ajuste') return Rational.of(line.amountCents);
  const qty = Rational.fromDecimal(line.qty);
  const packagePrice = Rational.of(line.packagePriceCents);
  if (line.measure === 'paquete') return qty.mul(packagePrice);
  if (!Number.isInteger(line.unitsPerPackage) || line.unitsPerPackage < 1) {
    throw new RangeError('unitsPerPackage debe ser un entero mayor o igual a 1');
  }
  // Divide, never multiply (H3 records a sheet row that multiplied).
  return qty.mul(packagePrice).div(Rational.of(line.unitsPerPackage));
}

const MAX_PERSISTED_CENTS = BigInt(Number.MAX_SAFE_INTEGER);

export class PricingRangeError extends RangeError {
  constructor(readonly field: 'costCents' | 'references') {
    super('Importe fuera del rango de centavos persistibles');
    this.name = 'PricingRangeError';
  }
}

function persistableCents(amount: Rational, field: PricingRangeError['field']): number {
  const cents = amount.roundHalfUp();
  if (cents < 0n || cents > MAX_PERSISTED_CENTS) throw new PricingRangeError(field);
  return Number(cents);
}

export function priceFromCosts(costs: Pick<Totals, 'factorCost' | 'plainCost'>, multiplier: string): number {
  return persistableCents(costs.factorCost.mul(Rational.fromDecimal(multiplier)).add(costs.plainCost), 'references');
}

export function totals(lines: QuoteLine[], factors: Factor[]): Totals {
  let factorCost = Rational.of(0);
  let plainCost = Rational.of(0);
  for (const line of lines) {
    const cost = lineCost(line);
    if (line.applyFactor) factorCost = factorCost.add(cost);
    else plainCost = plainCost.add(cost);
  }
  const costCents = persistableCents(factorCost.add(plainCost), 'costCents');
  const references = factors.map((factor) => ({
    factorId: factor.id,
    label: factor.label,
    multiplier: factor.multiplier,
    priceCents: priceFromCosts({ factorCost, plainCost }, factor.multiplier),
    ...(factor.isPromo ? { isPromo: true } : {}),
  }));
  return { factorCost, plainCost, costCents, references };
}

export interface FinalPriceCheck {
  /** Stored with 4 decimals; null when there is no cost with factor. */
  effectiveFactor: string | null;
  /** Shown with 2 decimals. */
  effectiveFactorShown: string | null;
  reasonSuggested: boolean;
  belowPlainCost: boolean;
}

export function checkFinalPrice(result: Totals, finalPriceCents: number, factors: Factor[]): FinalPriceCheck {
  const final = Rational.of(finalPriceCents);
  const belowPlainCost = final.compare(result.plainCost) < 0;
  // A price below the lowest reference is a discount and needs a reason (D-013); otherwise the reason is optional (D-012).
  const lowest = result.references.reduce((min, reference) => Math.min(min, reference.priceCents), Number.POSITIVE_INFINITY);
  const belowLowest = finalPriceCents < lowest;
  if (result.factorCost.isZero()) {
    return { effectiveFactor: null, effectiveFactorShown: null, reasonSuggested: belowPlainCost, belowPlainCost };
  }
  const factor = final.sub(result.plainCost).div(result.factorCost);
  return {
    effectiveFactor: factor.toFixed(4),
    effectiveFactorShown: factor.toFixed(2),
    reasonSuggested: belowPlainCost || belowLowest,
    belowPlainCost,
  };
}
