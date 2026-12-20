// Purchase presentations of a material (issue #176, minimal cut): a package of N units at a price.
// The recipe consumes units; the cost is per unit. A material without presentations keeps its base purchase.

import { Rational } from './rational';

/** Same ceiling as the material's `unitsPerPackage` in the data dictionary. */
export const MAX_UNITS_PER_PACKAGE = 100_000;
/** Recipe units accepted by the catalog (#607); a presentation may declare its own. */
export const RECIPE_UNITS = ['tallo', 'pieza', 'varita', 'manojo', 'pliego', 'cuadro', 'metro', 'paquete', 'caja'] as const;

export interface MaterialPresentation {
  /** Stable id: renaming the label never changes it, so saved recipes keep their reference. */
  id: string;
  label: string;
  /** Units the package contains, in the material's recipe unit unless this presentation declares its own. */
  unitsPerPackage: number;
  /** Optional own recipe unit (#607). Absent inherits the material's recipeUnit. */
  recipeUnit?: string;
  /** Optional size name; the id stays stable if the label or size changes. */
  size?: string;
  /** Only for a color-specific price. Absent means any active color at this price. */
  colorId?: string;
  /** `null` means the price is still pending: it never costs zero and cannot be selected. */
  packagePriceCents: number | null;
  seasonPriceCents?: number | null;
  /** An inactive presentation is not offered for new choices but still prices the recipes that use it. */
  active: boolean;
  /** Optional additive marker: this presentation mirrors the legacy base purchase, including its season date. */
  base?: true;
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
  seasonActive117?: boolean;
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

/** A package of 1 to 100 000 whole units, with a priced whole non-negative cents amount. Zero is a valid price; null is pending and not valid. */
export function isValidPresentation(presentation: {
  unitsPerPackage: unknown;
  packagePriceCents: unknown;
  seasonPriceCents?: unknown;
  recipeUnit?: unknown;
  base?: unknown;
}): boolean {
  const { unitsPerPackage } = presentation;
  return typeof unitsPerPackage === 'number' && Number.isSafeInteger(unitsPerPackage)
    && unitsPerPackage >= 1 && unitsPerPackage <= MAX_UNITS_PER_PACKAGE
    && validCents(presentation.packagePriceCents)
    && (presentation.seasonPriceCents == null || validCents(presentation.seasonPriceCents))
    && (presentation.base === undefined || presentation.base === true)
    && (presentation.recipeUnit === undefined
      || (typeof presentation.recipeUnit === 'string' && (RECIPE_UNITS as readonly string[]).includes(presentation.recipeUnit)));
}

/** True when the presentation exists but its package price is still pending (`null`). */
export function isPendingPresentation(presentation: { packagePriceCents: unknown }): boolean {
  return presentation.packagePriceCents === null;
}

/**
 * Package season price for `toUnitsPerPackage` units that keeps the exact unit season price of
 * `seasonPriceCents` over `fromUnitsPerPackage`, rounded half up once at the end.
 * `null`/`undefined` means there is no season price to preserve.
 */
export function seasonPriceForUnits(
  seasonPriceCents: number | null | undefined,
  fromUnitsPerPackage: number,
  toUnitsPerPackage: number,
): number | null {
  if (seasonPriceCents == null) return null;
  if (!Number.isSafeInteger(toUnitsPerPackage) || toUnitsPerPackage < 1 || toUnitsPerPackage > MAX_UNITS_PER_PACKAGE) {
    throw new RangeError('toUnitsPerPackage debe ser un entero de 1 a 100 000');
  }
  return toSafeWholeCents(
    unitCost({ packagePriceCents: seasonPriceCents, unitsPerPackage: fromUnitsPerPackage })
      .mul(Rational.of(toUnitsPerPackage))
      .roundHalfUp(),
  );
}

/** Presentations that can be chosen for a new recipe line. */
export function selectablePresentations(
  material: Pick<PricedMaterial, 'presentations'> & { colors?: readonly { id: string; active: boolean }[] },
): MaterialPresentation[] {
  return (material.presentations ?? []).filter((presentation) =>
    presentation.active &&
    isValidPresentation(presentation) &&
    (!presentation.colorId || (material.colors ?? []).some((color) => color.active && color.id === presentation.colorId)),
  );
}

/**
 * The purchase that prices a line. Without a presentation id the base purchase is returned exactly as before
 * presentations existed; with one, its own price and units are used, even if it was deactivated later. A dangling id never throws: the base purchase
 * prices the line and `presentationMissing` flags it, so a synced record cannot break a recipe or a quote.
 */
export function purchaseFor(material: PricedMaterial, presentationId?: string | null, useSeasonPrices = false): Purchase {
  let purchase: Pick<PricedMaterial, 'packagePriceCents' | 'unitsPerPackage' | 'seasonPriceCents'> = material;
  let usesBaseSeason = true;
  let missing = false;
  if (presentationId != null) {
    const presentation = material.presentations?.find((entry) => entry.id === presentationId);
    if (!presentation) missing = true;
    else {
      const packagePriceCents = presentation.packagePriceCents;
      if (packagePriceCents === null) throw new InvalidPresentationError(material.id, presentationId);
      if (!isValidPresentation(presentation)) throw new InvalidPresentationError(material.id, presentationId);
      usesBaseSeason = presentation.base === true;
      const seasonPriceCents = usesBaseSeason
        ? seasonPriceForUnits(material.seasonPriceCents, material.unitsPerPackage, presentation.unitsPerPackage)
        : presentation.seasonPriceCents;
      purchase = {
        packagePriceCents,
        unitsPerPackage: presentation.unitsPerPackage,
        ...(seasonPriceCents === undefined ? {} : { seasonPriceCents }),
      };
    }
  }
  const { packagePriceCents, seasonPriceCents, unitsPerPackage } = purchase;
  const seasonal = (usesBaseSeason && material.seasonActive117 !== undefined ? material.seasonActive117 : useSeasonPrices) && typeof seasonPriceCents === 'number';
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
export function unitCost(purchase: Pick<MaterialPresentation, 'packagePriceCents' | 'unitsPerPackage'>): Rational {
  if (!validCents(purchase.packagePriceCents)) {
    throw new RangeError('packagePriceCents debe ser un entero seguro no negativo');
  }
  if (!Number.isSafeInteger(purchase.unitsPerPackage) || purchase.unitsPerPackage < 1 || purchase.unitsPerPackage > MAX_UNITS_PER_PACKAGE) {
    throw new RangeError('unitsPerPackage debe ser un entero de 1 a 100 000');
  }
  return Rational.of(purchase.packagePriceCents, purchase.unitsPerPackage);
}

/** Cost of one unit in whole cents, rounded half up (for display only; totals use the exact value). */
export function unitCostCents(purchase: Pick<MaterialPresentation, 'packagePriceCents' | 'unitsPerPackage'>): number {
  return toSafeWholeCents(unitCost(purchase).roundHalfUp());
}

/** Cost of consuming `qty` units (decimal string), rounded half up to whole cents once, at the end. */
export function consumedCostCents(purchase: Pick<MaterialPresentation, 'packagePriceCents' | 'unitsPerPackage'>, qty: string): number {
  const parsedQty = Rational.fromDecimal(qty);
  if (parsedQty.num < 0n) {
    throw new RangeError('La cantidad no puede ser negativa.');
  }
  return toSafeWholeCents(unitCost(purchase).mul(parsedQty).roundHalfUp());
}
