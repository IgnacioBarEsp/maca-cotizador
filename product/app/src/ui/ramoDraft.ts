// El borrador de la ficha de un ramo, sin React: leerlo de lo guardado, compararlo, cambiar de unidad y revisar sus precios.
import type { Material, Model, RecipeLine } from '../../../shared/src/domain/catalog';
import { Rational } from '../../../shared/src/domain/rational';
import { parseMultiplier, parseQuantity } from '../catalog/format';
import { modelCost, modelInputOf, type ModelInput, type ModelRecord } from '../catalog/repository';

type Factor = Parameters<typeof modelCost>[2][number];

export const MAX_ALTERNATIVES = 10;
export const MAX_SIZES = 10;
/** Los tamaños de siempre, con cuánto cambian la receta; se pueden ajustar después. */
export const SIZE_PRESETS = [
  { label: 'Chico', multiplier: '0.75' },
  { label: 'Mediano', multiplier: '1.25' },
  { label: 'Grande', multiplier: '1.5' },
] as const;
/** Cómo se llama el tamaño de la propia receta; sin elegir, «Normal». */
export const RECIPE_SIZE_NAMES = ['Chico', 'Mediano', 'Grande'] as const;

export interface LineDraft {
  key: string;
  materialId: string;
  measure: 'unidad' | 'paquete';
  qty: string;
  alternatives: string[];
  note: string;
  presentationId?: string | null;
  colorId?: string | null;
}

export interface SizeDraft {
  id: string;
  label: string;
  multiplier: string;
}

export type BouquetCostValidation =
  | { ok: true }
  | { ok: false; target: 'base'; reason: 'missing' | 'overflow' }
  | { ok: false; target: 'size'; sizeId: string; sizeLabel: string; reason: 'missing' | 'overflow' };

let counter = 0;
export const draftKey = () => `l${Date.now().toString(36)}${(counter++).toString(36)}`;

export function purchaseUnits(material: Material, presentationId?: string | null): number {
  if (!presentationId) return material.unitsPerPackage;
  const presentation = material.presentations?.find((item) => item.id === presentationId);
  return presentation?.unitsPerPackage ?? material.unitsPerPackage;
}

export function normalizedModelBase(model: ModelRecord): ModelInput {
  const input = modelInputOf(model);
  return {
    ...input,
    recipe: input.recipe.map((line) => ({
      ...line,
      qty: parseQuantity(line.qty) ?? line.qty,
      alternatives: [...line.alternatives],
      note: line.note ?? '',
    })),
    variants: input.variants.map((variant) => ({
      ...variant,
      multiplier: parseMultiplier(variant.multiplier) ?? variant.multiplier,
    })),
  };
}

export function convertMeasureQty(
  qty: string,
  from: 'unidad' | 'paquete',
  to: 'unidad' | 'paquete',
  unitsPerPackage: number,
): string | null {
  if (from === to) return qty;
  const clean = parseQuantity(qty);
  if (!clean) return null;
  if (unitsPerPackage <= 1) return from === 'paquete' ? clean : null;
  const ratio = Rational.of(unitsPerPackage);
  const current = Rational.fromDecimal(clean);
  const converted = to === 'unidad' ? current.mul(ratio) : current.div(ratio);
  const candidate = parseQuantity(converted.toFixed(3));
  if (!candidate) return null;
  return Rational.fromDecimal(candidate).compare(converted) === 0 ? candidate : null;
}

export function validateBouquetCosts(model: Model, materials: Material[], factors: Factor[]): BouquetCostValidation {
  const base = modelCost(model, materials, factors, null);
  if (!base.ok) return { ok: false, target: 'base', reason: 'missingMaterialId' in base ? 'missing' : 'overflow' };
  for (const variant of model.variants) {
    const res = modelCost(model, materials, factors, variant.id);
    if (!res.ok) {
      return {
        ok: false,
        target: 'size',
        sizeId: variant.id,
        sizeLabel: variant.label,
        reason: 'missingMaterialId' in res ? 'missing' : 'overflow',
      };
    }
  }
  return { ok: true };
}

export function bouquetPriceForSize(
  model: Model, materials: Material[], factors: Factor[], mainFactorId: string | undefined, variantId: string | null,
): number | null {
  const result = modelCost(model, materials, factors, variantId);
  if (!result.ok) return null;
  const reference = mainFactorId
    ? result.totals.references.find((entry) => entry.factorId === mainFactorId)
    : result.totals.references[0];
  return reference?.priceCents ?? null;
}

export function linesFromInput(recipe: RecipeLine[]): LineDraft[] {
  return recipe.map((line) => ({
    key: draftKey(),
    materialId: line.materialId,
    measure: line.measure,
    qty: line.qty,
    alternatives: [...line.alternatives],
    note: line.note ?? '',
    ...(line.presentationId !== undefined ? { presentationId: line.presentationId } : {}),
    ...(line.colorId !== undefined ? { colorId: line.colorId } : {}),
  }));
}

export function inputSnapshot(input: ModelInput): string {
  return JSON.stringify({
    name: input.name,
    description: input.description,
    photoKey: input.photoKey ?? null,
    active: input.active,
    sizes: input.variants.map((variant) => ({ id: variant.id, label: variant.label, multiplier: variant.multiplier })),
    sizeName: input.sizeName ?? null,
    lines: input.recipe.map((line) => [
      line.materialId, line.measure, line.qty, line.alternatives, line.note ?? '',
      ...((line.presentationId ?? null) !== null || (line.colorId ?? null) !== null
        ? [line.presentationId ?? null, line.colorId ?? null]
        : []),
    ]),
  });
}

export const EMPTY_BOUQUET: ModelInput = { name: '', description: '', photoKey: null, recipe: [], variants: [], sizeName: null, active: true };
