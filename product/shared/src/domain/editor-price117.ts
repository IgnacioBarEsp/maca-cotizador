import { totals, checkFinalPrice, type Factor, type QuoteLine } from './pricing';
import { isMultiplier } from './workshop-pricing';

export type Intent117 =
  | { kind: 'auto'; reason?: string | null }
  | { kind: 'rule'; id: string; reason?: string | null }
  | { kind: 'fixed'; cents: number; source: 'typed' | 'discount' | 'promo'; reason?: string | null };

const QTY_RE = /^\d{1,9}(?:\.\d{1,7})?$/;

function isPositiveSafeInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function isNonNegativeSafeInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isPositiveQty(value: unknown): value is string {
  return typeof value === 'string' && QTY_RE.test(value) && /[1-9]/.test(value);
}

function hasExplicitPresentation(line: QuoteLine): boolean {
  const presentationId = (line as QuoteLine & { presentationId?: unknown }).presentationId;
  return typeof presentationId === 'string' && presentationId.length > 0 && presentationId.trim() === presentationId;
}

export function editorPrice117(
  lines: readonly QuoteLine[],
  factors: readonly Factor[],
  budget: number | null,
  intent: Intent117,
  status: 'ready' | 'pending' | 'stale',
): {
  priceCents: number;
  normalCents: number;
  minimumCents: number;
  costCents: number;
  reasonSuggested: boolean;
  canAccept: boolean;
} | null {
  try {
    if (status !== 'ready') return null;

    if (!Array.isArray(lines) || lines.length === 0) return null;

    for (const line of lines) {
      if (typeof line.applyFactor !== 'boolean') return null;
      if (line.type === 'material') {
        if (line.measure !== 'unidad' && line.measure !== 'paquete') return null;
        if (line.presentationMissing) return null;
        if (!isNonNegativeSafeInt(line.packagePriceCents)) return null;
        if (line.packagePriceCents === 0 && !hasExplicitPresentation(line)) return null;
        if (!isPositiveSafeInt(line.unitsPerPackage)) return null;
        if (!isPositiveQty(line.qty)) return null;
      } else if (line.type === 'ajuste') {
        if (!isNonNegativeSafeInt(line.amountCents)) return null;
      } else {
        return null;
      }
    }

    if (budget !== null && !isPositiveSafeInt(budget)) return null;

    const regularFactors: Factor[] = [];
    const seen = new Set<string>();

    for (const factor of factors ?? []) {
      if (factor.isPromo !== undefined && typeof factor.isPromo !== 'boolean') return null;
      if (typeof factor.id !== 'string' || factor.id.trim() === '') return null;
      if (seen.has(factor.id)) return null;
      seen.add(factor.id);
      if (factor.isPromo) continue;
      if (!isMultiplier(factor.multiplier)) return null;
      regularFactors.push({ ...factor });
    }

    if (regularFactors.length === 0) return null;
    if (intent.reason !== undefined && intent.reason !== null && (typeof intent.reason !== 'string' || intent.reason.length > 500)) return null;

    if (intent.kind === 'rule') {
      if (typeof intent.id !== 'string' || intent.id.trim() === '') return null;
    } else if (intent.kind === 'fixed') {
      if (!isPositiveSafeInt(intent.cents)) return null;
      if (intent.source !== 'typed' && intent.source !== 'discount' && intent.source !== 'promo') return null;
    } else if (intent.kind !== 'auto') {
      return null;
    }

    let calculated;
    try {
      calculated = totals([...lines], regularFactors);
    } catch {
      return null;
    }

    const costCents = calculated.costCents;
    if ((!isPositiveSafeInt(costCents) && costCents !== 0) || (calculated.factorCost.isZero() && calculated.plainCost.isZero())) return null;

    const references = calculated.references.filter((reference) => !reference.isPromo);
    if (references.length !== regularFactors.length) return null;

    const pricesById = new Map<string, number>();
    for (const reference of references) {
      if (typeof reference.factorId !== 'string') return null;
      if (!isPositiveSafeInt(reference.priceCents) && reference.priceCents !== 0) return null;
      if (pricesById.has(reference.factorId)) return null;
      pricesById.set(reference.factorId, reference.priceCents);
    }

    for (const factor of regularFactors) {
      if (!pricesById.has(factor.id)) return null;
    }

    const firstRegular = regularFactors[0];
    if (firstRegular === undefined) return null;

    const normalCents = pricesById.get(firstRegular.id);
    if (normalCents === undefined) return null;

    let minimumCents: number | null = null;
    for (const priceCents of pricesById.values()) {
      minimumCents = minimumCents === null ? priceCents : Math.min(minimumCents, priceCents);
    }
    if (minimumCents === null) return null;

    let priceCents: number;
    let reasonSuggested = false;

    if (intent.kind === 'auto') {
      priceCents = budget !== null && budget >= minimumCents
        ? Math.min(budget, normalCents)
        : normalCents;
    } else if (intent.kind === 'rule') {
      const rulePrice = pricesById.get(intent.id);
      if (rulePrice === undefined) return null;
      priceCents = rulePrice;
    } else {
      priceCents = intent.cents;
      reasonSuggested =
        intent.source === 'discount' ||
        intent.source === 'promo' ||
        priceCents < minimumCents;
    }

    if (!isPositiveSafeInt(priceCents)) return null;

    const finalCheck = checkFinalPrice(calculated, priceCents, regularFactors);
    if (finalCheck.belowPlainCost) reasonSuggested = true;

    const canAccept = true;

    return {
      priceCents,
      normalCents,
      minimumCents,
      costCents,
      reasonSuggested,
      canAccept,
    };
  } catch {
    return null;
  }
}
