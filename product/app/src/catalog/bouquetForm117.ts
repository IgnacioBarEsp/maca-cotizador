import { normalizeName, type RecipeLine, type Variant } from '../../../shared/src/domain/catalog';
import { Rational } from '../../../shared/src/domain/rational';
import type { Part117 } from '../../../shared/src/domain/quote-options117';
import {
  applySizes118,
  hasSizes118Carrier,
  isSizeHidden118,
  sizeRef118,
  type SizeRef118,
} from '../../../shared/src/domain/sizes118';
import type { ModelInput, ModelRecord } from './repository';

export type EditSize117 = { id: string | null; label: string; recipe: RecipeLine[]; hidden?: boolean };
export type BouquetForm117 = { name: string; photoKey: string | null; sizes: EditSize117[] };

const decimal = (text: string, message: string): Rational => {
  let value: Rational;
  try { value = Rational.fromDecimal(text); } catch { throw new Error(message); }
  if (value.num <= 0n) throw new Error(message);
  return value;
};
const qtyOf = (text: string): Rational => {
  const value = decimal(text, 'La cantidad de un material no es válida');
  if (1000n % value.den !== 0n) throw new Error('La cantidad de un material no es válida');
  return value;
};
const amount = (value: Rational): string => {
  if (value.num <= 0n || 1000n % value.den !== 0n) throw new Error('La cantidad no se puede representar con 3 decimales');
  const scaled = value.num * (1000n / value.den);
  const fraction = (scaled % 1000n).toString().padStart(3, '0').replace(/0+$/, '');
  return fraction ? `${scaled / 1000n}.${fraction}` : `${scaled / 1000n}`;
};
const copyLine = (line: RecipeLine, emptyAlternatives = false): RecipeLine => {
  qtyOf(line.qty);
  return {
    materialId: line.materialId, measure: line.measure, qty: line.qty,
    alternatives: emptyAlternatives ? [] : [...line.alternatives],
    ...(line.note !== undefined ? { note: line.note } : {}),
    ...(line.presentationId !== undefined ? { presentationId: line.presentationId } : {}),
    ...(line.colorId !== undefined ? { colorId: line.colorId } : {}),
  };
};
const copyRecipe = (recipe: readonly RecipeLine[], emptyMessage: string, emptyAlternatives = false): RecipeLine[] => {
  if (recipe.length === 0) throw new Error(emptyMessage);
  return recipe.map((line) => copyLine(line, emptyAlternatives));
};
const scaleRecipe = (recipe: readonly RecipeLine[], multiplier: string): RecipeLine[] => {
  const factor = decimal(multiplier, 'El multiplicador de la talla no es válido');
  return recipe.map((line) => {
    const copied = copyLine(line);
    return { ...copied, qty: amount(Rational.fromDecimal(line.qty).mul(factor)) };
  });
};
const checkLabels = (name: string, sizes: readonly EditSize117[], restNeedId: boolean): void => {
  if (sizes.length === 0) throw new Error('El ramo necesita al menos una talla');
  if (normalizeName(name).length === 0) throw new Error('El ramo necesita un nombre');
  const labels = new Set<string>();
  const ids = new Set<string>();
  sizes.forEach((size, index) => {
    const key = normalizeName(size.label);
    if (key.length === 0) throw new Error('La talla necesita un nombre');
    if (labels.has(key)) throw new Error('No puedes repetir el nombre de una talla');
    labels.add(key);
    if (size.id !== null) {
      if (!size.id.trim()) throw new Error('La talla no tiene identificador');
      if (ids.has(size.id)) throw new Error('No puedes repetir el identificador de una talla');
      ids.add(size.id);
    } else if (restNeedId && index > 0) throw new Error('La talla no tiene identificador');
  });
};
const sameLine = (a: RecipeLine, b: RecipeLine): boolean =>
  a.materialId === b.materialId &&
  a.measure === b.measure &&
  qtyOf(a.qty).compare(qtyOf(b.qty)) === 0 &&
  a.alternatives.length === b.alternatives.length &&
  a.alternatives.every((value, index) => value === b.alternatives[index]) &&
  (a.note ?? null) === (b.note ?? null) &&
  (a.presentationId ?? null) === (b.presentationId ?? null) &&
  (a.colorId ?? null) === (b.colorId ?? null);

const sameRecipe = (a: readonly RecipeLine[], b: readonly RecipeLine[]): boolean =>
  a.length === b.length && a.every((line, index) => {
    const other = b[index];
    return other !== undefined && sameLine(line, other);
  });

export function beginBouquet117(model: ModelRecord): BouquetForm117 {
  const mainLabel = model.sizeName ?? 'Normal';
  const main = copyRecipe(model.recipe, 'La receta del ramo está vacía');
  const sizes: EditSize117[] = [{
    id: null,
    label: mainLabel,
    recipe: main,
    ...(isSizeHidden118(model, null) ? { hidden: true } : {}),
  }];
  for (const variant of model.variants) {
    let recipe: RecipeLine[];
    if (variant.multiplier === '1') {
      recipe = variant.recipe117 === undefined ? copyRecipe(model.recipe, 'La receta del ramo está vacía') : copyRecipe(variant.recipe117, 'La receta de la talla está vacía');
    } else {
      if (variant.recipe117 !== undefined) throw new Error('Los datos de la talla no son válidos');
      recipe = scaleRecipe(main, variant.multiplier);
    }
    sizes.push({
      id: variant.id,
      label: variant.label,
      recipe,
      ...(isSizeHidden118(model, variant.id) ? { hidden: true } : {}),
    });
  }
  checkLabels(model.name, sizes, true);
  return { name: model.name, photoKey: model.photoKey, sizes };
}

export function bouquetInput117(form: BouquetForm117, base: ModelRecord): ModelInput {
  checkLabels(form.name, form.sizes, true);
  const first = form.sizes[0];
  if (first === undefined) throw new Error('El ramo necesita al menos una talla');
  if (form.sizes.every((size) => size.hidden === true)) {
    throw new Error('Siempre queda una talla a la venta.');
  }
  const hidden = form.sizes.some((size) => size.hidden === true);
  const recipe = copyRecipe(first.recipe, 'La receta del ramo está vacía');
  const mainUnchanged = sameRecipe(recipe, base.recipe);
  const variants: Variant[] = [];
  for (let index = 1; index < form.sizes.length; index += 1) {
    const size = form.sizes[index];
    if (size === undefined) continue;
    const id = size.id;
    if (id === null) throw new Error('La talla no tiene identificador');
    const sizeRecipe = copyRecipe(size.recipe, 'La receta de la talla está vacía');
    const prior = base.variants.find((variant) => variant.id === id);
    if (prior !== undefined && prior.recipe117 === undefined && mainUnchanged) {
      let legacy: RecipeLine[] | null = null;
      try { legacy = scaleRecipe(base.recipe, prior.multiplier); } catch { legacy = null; }
      if (legacy !== null && sameRecipe(sizeRecipe, legacy)) {
        variants.push({ id, label: size.label, multiplier: prior.multiplier });
        continue;
      }
    }
    variants.push({ id, label: size.label, multiplier: '1', recipe117: sizeRecipe });
  }
  const hiddenRefs: SizeRef118[] = form.sizes
    .filter((size) => size.hidden === true)
    .map((size) => sizeRef118(size.id));
  const explicit = hidden || hasSizes118Carrier(base);
  const withContract = applySizes118(variants, hiddenRefs, { explicit });
  return {
    name: form.name,
    description: base.description ?? '',
    recipe,
    variants: withContract,
    sizeName: base.sizeName == null && first.label === 'Normal' ? null : first.label,
    photoKey: form.photoKey,
    active: base.active,
  };
}

export function fromPart117(part: Part117, name: string, photoKey: string | null, sizeName: string): ModelInput {
  if (normalizeName(name).length === 0) throw new Error('El ramo necesita un nombre');
  if (normalizeName(sizeName).length === 0) throw new Error('La talla necesita un nombre');
  if (part.recipe.rows.length === 0) throw new Error('La parte no tiene materiales');
  const recipe = part.recipe.rows.map((row) => copyLine({ ...row.line, alternatives: [] }, true));
  return { name, description: '', recipe, variants: [], sizeName, photoKey, active: true };
}
