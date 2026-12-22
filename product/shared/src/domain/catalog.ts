// Catalog rules: search, model cost and materials in use (10-data-model §4.2-§4.3, CA-CAT-01 to CA-CAT-06).

import { Rational } from './rational';
import { totals, type Factor, type MaterialLine, type Totals } from './pricing';
import { InvalidPresentationError, purchaseFor, type MaterialPresentation } from './material-presentations';

export interface MaterialColor {
  id: string;
  label: string;
  hex: string;
  active: boolean;
}

export interface Material {
  id: string;
  name: string;
  kind: string;
  synonyms: string[];
  recipeUnit: string;
  packagePriceCents: number;
  unitsPerPackage: number;
  seasonPriceCents?: number | null;
  family?: string | null;
  seasonUntil117?: string | null;
  costChecked117?: string | null;
  applyFactor: boolean;
  active: boolean;
  /** Optional decoration metadata (#607). Absent reads as null; independent from `colors`. */
  icon?: string | null;
  color?: string | null;
  /** Optional purchase presentations (#176). Absent or empty: the material behaves exactly as before. */
  presentations?: MaterialPresentation[];
  /** Optional color choices (#176). */
  colors?: MaterialColor[];
}

export interface RecipeLine {
  materialId: string;
  measure: 'unidad' | 'paquete';
  qty: string;
  alternatives: string[];
  note?: string | null;
  /** Presentation that prices this line (#176). Absent or null: the material's base purchase. */
  presentationId?: string | null;
  /** Color selected for this line (#176). Absent or null: any color at the same price. */
  colorId?: string | null;
}

export interface Variant {
  id: string;
  label: string;
  multiplier: string;
  recipe117?: RecipeLine[];
  /** Contrato v1.18 de tamaños ocultos (#649); el lector v1.17 lo tolera como clave extra. */
  sizes118?: { version: 1; hidden: ({ kind: 'base' } | { kind: 'variant'; id: string })[] };
}

export interface Model {
  id: string;
  name: string;
  recipe: RecipeLine[];
  variants: Variant[];
  /** Name of the recipe's own size (#359); without it the recipe is «Normal». */
  sizeName?: string | null;
  active: boolean;
  favorite?: boolean;
}

/** Lowercase without accents, collapsed spaces: "Eucalipto  Baby" and "eucalipto baby" match. */
export function normalizeName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Materials whose name or a synonym contains the query, ignoring case and accents. */
export function searchMaterials<T extends Pick<Material, 'name' | 'synonyms'>>(materials: T[], query: string): T[] {
  const needle = normalizeName(query);
  if (!needle) return materials;
  return materials.filter((material) =>
    [material.name, ...material.synonyms].some((candidate) => normalizeName(candidate).includes(needle)));
}

/** Other active records with the same normalized name; used for the duplicate warning, never to block. */
export function duplicateNames<T extends { id: string; name: string; active: boolean }>(records: T[], candidate: { id?: string; name: string }): T[] {
  const name = normalizeName(candidate.name);
  return records.filter((record) => record.active && record.id !== candidate.id && normalizeName(record.name) === name);
}

/** Models that use a material in a line or as an alternative: such a material can only be deactivated. */
export function modelsUsingMaterial(models: Model[], materialId: string): Model[] {
  return models.filter((model) =>
    model.recipe.some((line) => line.materialId === materialId || line.alternatives.includes(materialId))
    || model.variants.some((variant) => variant.recipe117?.some((line) => line.materialId === materialId || line.alternatives.includes(materialId))));
}

/** "2.5000000" → "2.5", "10.0000000" → "10". */
export function trimDecimal(value: string): string {
  if (!value.includes('.')) return value;
  let end = value.length;
  while (value[end - 1] === '0') end -= 1;
  if (value[end - 1] === '.') end -= 1;
  return value.slice(0, end);
}

export class MissingMaterialError extends Error {
  constructor(readonly materialId: string) {
    super(`La receta usa un material que no existe: ${materialId}`);
  }
}

/** Quote-style lines for a model recipe, with the variant multiplier applied to every quantity. */
export function recipeLines(model: Model, materials: Map<string, Material>, variantId?: string | null, useSeasonPrices = false): MaterialLine[] {
  const variant = variantId ? model.variants.find((entry) => entry.id === variantId) : undefined;
  if (variantId && !variant) throw new RangeError(`Variante inexistente: ${variantId}`);
  const explicitRecipe = variant?.recipe117;
  const multiplier = explicitRecipe ? Rational.of(1) : variant ? Rational.fromDecimal(variant.multiplier) : Rational.of(1);
  return (explicitRecipe ?? model.recipe).map((line) => {
    const material = materials.get(line.materialId);
    if (!material) throw new MissingMaterialError(line.materialId);
    const presentation = line.presentationId
      ? material.presentations?.find((entry) => entry.id === line.presentationId)
      : undefined;
    if (presentation?.colorId != null && line.colorId !== presentation.colorId) {
      throw new InvalidPresentationError(material.id, presentation.id);
    }
    if (
      line.colorId != null &&
      !material.colors?.some((color) => color.id === line.colorId)
    ) {
      throw new InvalidPresentationError(
        material.id,
        presentation?.id ?? line.presentationId ?? '',
      );
    }
    const qty = Rational.fromDecimal(line.qty).mul(multiplier);
    const purchase = purchaseFor(material, line.presentationId, useSeasonPrices);
    return {
      type: 'material',
      measure: line.measure,
      // qty has up to 3 decimals and the multiplier up to 4, so 7 places keep the product exact.
      qty: trimDecimal(qty.toFixed(7)),
      packagePriceCents: purchase.packagePriceCents,
      unitsPerPackage: purchase.unitsPerPackage,
      applyFactor: material.applyFactor,
      ...(purchase.presentationMissing ? { presentationMissing: true as const } : {}),
    };
  });
}

/** Current cost and reference prices of a model, always from the catalog prices (CA-CAT-04). */
export function modelTotals(model: Model, materials: Map<string, Material>, factors: Factor[], variantId?: string | null): Totals {
  return totals(recipeLines(model, materials, variantId), factors);
}
