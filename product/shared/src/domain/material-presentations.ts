// Purchase presentations of a material (issue #176, minimal cut): a package of N units at a price.
// The recipe consumes units; the cost is per unit. A material without presentations keeps its base purchase.

import { Rational } from './rational';

/** Same ceiling as the material's `unitsPerPackage` in the data dictionary. */
export const MAX_UNITS_PER_PACKAGE = 100_000;

export interface MaterialPresentation {
  /** Stable id: renaming the label never changes it, so saved recipes keep their reference. */
  id: string;
  label: string;
  /** Units the package contains, in the material's recipe unit. */
  unitsPerPackage: number;
  packagePriceCents: number;
  seasonPriceCents?: number | null;
  /** An inactive presentation is not offered for new choices but still prices the recipes that use it. */
  active: boolean;
}

/** The purchase a recipe line is priced with: the base one or a presentation. */
export interface Purchase {
  presentationId: string | null;
  packagePriceCents: number;
  unitsPerPackage: number;
  seasonApplied: boolean;
  otherPriceCents: number | null;
  /** The recipe named a presentation that no longer exists: the base purchase prices the line. */
  presentationMissing?: true;
}

interface PricedMaterial {
  id: string;
  packagePriceCents: number;
  unitsPerPackage: number;
  seasonPriceCents?: number | null;
  presentations?: MaterialPresentation[];
}

export class InvalidPresentationError extends RangeError {
  constructor(readonly materialId: string, readonly presentationId: string) {
    super(`Presentación inválida: ${presentationId}`);
    this.name = 'InvalidPresentationError';
  }
}

function validCents(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

/** A package of 1 to 100 000 whole units, with a price in whole non-negative cents. Zero is a valid price. */
export function isValidPresentation(presentation: {
  unitsPerPackage: unknown;
  packagePriceCents: unknown;
  seasonPriceCents?: unknown;
}): boolean {
  const { unitsPerPackage } = presentation;
  return typeof unitsPerPackage === 'number' && Number.isSafeInteger(unitsPerPackage)
    && unitsPerPackage >= 1 && unitsPerPackage <= MAX_UNITS_PER_PACKAGE
    && validCents(presentation.packagePriceCents)
    && (presentation.seasonPriceCents == null || validCents(presentation.seasonPriceCents));
}

/** Presentations that can be chosen for a new recipe line. */
export function selectablePresentations(material: Pick<PricedMaterial, 'presentations'>): MaterialPresentation[] {
  return (material.presentations ?? []).filter((presentation) => presentation.active && isValidPresentation(presentation));
}

/**
 * The purchase that prices a line. Without a presentation id the base purchase is returned exactly as before
 * presentations existed; with one, its own price and units are used, even if it was deactivated later. A dangling id never throws: the base purchase
 * prices the line and `presentationMissing` flags it, so a synced record cannot break a recipe or a quote.
 */
export function purchaseFor(material: PricedMaterial, presentationId?: string | null, useSeasonPrices = false): Purchase {
  let purchase: Pick<PricedMaterial, 'packagePriceCents' | 'unitsPerPackage' | 'seasonPriceCents'> = material;
  let missing = false;
  if (presentationId != null) {
    const presentation = material.presentations?.find((entry) => entry.id === presentationId);
    if (!presentation) missing = true;
    else {
      if (!isValidPresentation(presentation)) throw new InvalidPresentationError(material.id, presentationId);
      purchase = presentation;
    }
  }
  const { packagePriceCents, seasonPriceCents, unitsPerPackage } = purchase;
  const seasonal = useSeasonPrices && typeof seasonPriceCents === 'number';
  return {
    presentationId: missing ? null : presentationId ?? null,
    packagePriceCents: seasonal ? seasonPriceCents : packagePriceCents,
    unitsPerPackage,
    seasonApplied: seasonal,
    otherPriceCents: seasonal ? packagePriceCents : seasonPriceCents ?? null,
    ...(missing ? { presentationMissing: true as const } : {}),
  };
}

function toSafeWholeCents(value: bigint): number {
  if (value < 0n || value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new RangeError('centavos fuera del rango seguro');
  }
  return Number(value);
}

/** Exact cost of one unit: package price divided by its units. */
export function unitCost(purchase: Pick<Purchase, 'packagePriceCents' | 'unitsPerPackage'>): Rational {
  if (!validCents(purchase.packagePriceCents)) {
    throw new RangeError('packagePriceCents debe ser un entero seguro no negativo');
  }
  if (!Number.isSafeInteger(purchase.unitsPerPackage) || purchase.unitsPerPackage < 1 || purchase.unitsPerPackage > MAX_UNITS_PER_PACKAGE) {
    throw new RangeError('unitsPerPackage debe ser un entero de 1 a 100 000');
  }
  return Rational.of(purchase.packagePriceCents, purchase.unitsPerPackage);
}

/** Cost of one unit in whole cents, rounded half up (for display only; totals use the exact value). */
export function unitCostCents(purchase: Pick<Purchase, 'packagePriceCents' | 'unitsPerPackage'>): number {
  return toSafeWholeCents(unitCost(purchase).roundHalfUp());
}

/** Cost of consuming `qty` units (decimal string), rounded half up to whole cents once, at the end. */
export function consumedCostCents(purchase: Pick<Purchase, 'packagePriceCents' | 'unitsPerPackage'>, qty: string): number {
  const parsedQty = Rational.fromDecimal(qty);
  if (parsedQty.num < 0n) {
    throw new RangeError('La cantidad no puede ser negativa.');
  }
  return toSafeWholeCents(unitCost(purchase).mul(parsedQty).roundHalfUp());
}
