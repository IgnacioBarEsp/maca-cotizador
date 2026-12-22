// Catalog reads and writes of the app. Every write is validated with the shared dictionary before it reaches the
// outbox (10-data-model §1), carries its author and creation instant, and sends only the fields that changed so a
// concurrent edit of another field on the other device is kept by the field merge.

import { MissingMaterialError, duplicateNames, modelTotals, modelsUsingMaterial, normalizeName, recipeLines, type Material, type Model, type RecipeLine, type Variant } from '../../../shared/src/domain/catalog';
import { draftFields, type MaterialDraft } from '../../../shared/src/domain/catalog-import';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import { PricingRangeError, totals, type Factor, type Totals } from '../../../shared/src/domain/pricing';
import { InvalidPresentationError } from '../../../shared/src/domain/material-presentations';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { DEFAULT_PRICING_MODE, initializePrices, isPricingMode, normalizeHistoricalPriceLabels, resolveFactors, type WorkshopPrice, type WorkshopPricing } from '../../../shared/src/domain/workshop-pricing';
import type { SyncEngine } from '../../../shared/src/protocol/engine';
import type { LocalRecord, RecordStore } from '../../../shared/src/protocol/store';
import type { FieldValue, Fields } from '../../../shared/src/protocol/types';
import { isBinned555 } from '../../../shared/src/domain/bin555';
import { applySizes118, hiddenSizeRefs118 } from '../../../shared/src/domain/sizes118';

export interface MaterialRecord extends Material {
  /** In the bin since this instant (#555); while it is, the supply reads as inactive everywhere. */
  binnedAt117?: string;
  notes: string | null;
  /** Key of the supply photo (images.ts), or null while it has none. */
  photoKey: string | null;
  createdBy: string;
  createdAt: string;
}

export interface ModelRecord extends Model {
  /** In the bin since this instant (#555); while it is, the bouquet reads as inactive everywhere. */
  binnedAt117?: string;
  description: string | null;
  /** Key of the bouquet photo (images.ts), or null while it has none. */
  photoKey: string | null;
  createdBy: string;
  createdAt: string;
}

export interface Catalog {
  materials: MaterialRecord[];
  models: ModelRecord[];
  factors: Factor[];
  pricing: WorkshopPricing;
  /** The stored pair can differ from the independent calculation used by the app. */
  storedPricing?: WorkshopPricing;
  /** False while the device has no `setting/global` (unlinked local mode): the seed factors are shown read-only. */
  settingsEditable: boolean;
  rawDates547?: string;
}

export interface CatalogDeps {
  store: RecordStore;
  engine: SyncEngine;
  /** `uid` of the linked account, or "local" in the unlinked local mode. */
  author: string;
  now: () => string;
  newId: () => string;
}

export class ValidationError extends Error {
  constructor(readonly reason: string, message = describeProblem(reason)) {
    super(message);
  }
}

const FIELD_LABELS: Record<string, string> = {
  name: 'el nombre',
  kind: 'el tipo',
  recipeUnit: 'cómo se cuenta en la receta',
  packagePriceCents: 'el precio del paquete',
  unitsPerPackage: 'las unidades por paquete',
  seasonPriceCents: 'el precio de temporada',
  synonyms: 'los sinónimos (hasta 20, de 120 caracteres)',
  notes: 'la nota (hasta 500 caracteres)',
  description: 'la descripción (hasta 500 caracteres)',
  recipe: 'la receta',
  variants: 'los tamaños',
  factors: 'tus precios'
};

/** Spanish message for a dictionary reason such as `bad_fields:recipe:lista`. */
export function describeProblem(reason: string): string {
  const [, field = '', problem = ''] = reason.split(':');
  if (field === 'registro') return 'Es demasiado texto para guardarse; acorta las notas.';
  if (field === 'recipe' && problem === 'lista') return 'La receta debe tener de 1 a 60 líneas.';
  if (field === 'recipe') return 'Revisa la receta: cada flor o insumo necesita una cantidad mayor que cero.';
  if (field === 'factors' && problem === 'lista') return 'Debe haber de 1 a 10 precios, uno de ellos el principal, sin repetir.';
  if (field === 'factors' && problem === 'derivado') return 'Revisa los porcentajes: uno queda fuera de los precios que se pueden guardar.';
  if (field === 'factors') return 'Revisa tus precios: cada uno necesita nombre y un número mayor que cero.';
  if (field === 'variants') return 'Revisa los tamaños: cada uno necesita nombre y un número mayor que cero.';
  const label = FIELD_LABELS[field] ?? field;
  return problem === 'obligatorio' ? `Falta ${label}.` : `Revisa ${label}.`;
}

function list<T>(value: FieldValue | undefined): T[] {
  if (typeof value !== 'string') return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

const str = (value: FieldValue | undefined): string => (typeof value === 'string' ? value : '');
const optionalStr = (value: FieldValue | undefined): string | null => (typeof value === 'string' && value !== '' ? value : null);
const num = (value: FieldValue | undefined, fallback = 0): number => (typeof value === 'number' ? value : fallback);

function toMaterial(record: Pick<LocalRecord, 'id' | 'fields'>): MaterialRecord {
  const f = record.fields;
  return {
    id: record.id,
    name: str(f.name),
    kind: str(f.kind),
    synonyms: list<string>(f.synonyms),
    icon: optionalStr(f.icon),
    color: optionalStr(f.color),
    ...(f.colors !== undefined ? { colors: list<NonNullable<Material['colors']>[number]>(f.colors) } : {}),
    ...(f.presentations !== undefined ? { presentations: list<NonNullable<Material['presentations']>[number]>(f.presentations) } : {}),
    recipeUnit: str(f.recipeUnit),
    packagePriceCents: num(f.packagePriceCents),
    unitsPerPackage: num(f.unitsPerPackage, 1),
    seasonPriceCents: typeof f.seasonPriceCents === 'number' ? f.seasonPriceCents : null,
    ...(f.family !== undefined ? { family: optionalStr(f.family) } : {}),
    ...(f.seasonUntil117 !== undefined ? { seasonUntil117: optionalStr(f.seasonUntil117) } : {}),
    ...(f.costChecked117 !== undefined ? { costChecked117: optionalStr(f.costChecked117) } : {}),
    applyFactor: f.applyFactor !== false,
    active: f.active !== false && !isBinned555(f),
    ...(isBinned555(f) ? { binnedAt117: String(f.binnedAt117) } : {}),
    notes: optionalStr(f.notes),
    photoKey: optionalStr(f.photoKey),
    createdBy: str(f.createdBy),
    createdAt: str(f.createdAt),
  };
}

function toModel(record: LocalRecord): ModelRecord {
  const f = record.fields;
  return {
    id: record.id,
    name: str(f.name),
    description: optionalStr(f.description),
    photoKey: optionalStr(f.photoKey),
    recipe: list<RecipeLine>(f.recipe),
    variants: list<Variant>(f.variants),
    sizeName: optionalStr(f.sizeName),
    active: f.active !== false && !isBinned555(f),
    ...(isBinned555(f) ? { binnedAt117: String(f.binnedAt117) } : {}),
    ...(f.favorite117 === true ? { favorite: true } : {}),
    createdBy: str(f.createdBy),
    createdAt: str(f.createdAt),
  };
}

const byName = <T extends { name: string }>(a: T, b: T) => normalizeName(a.name).localeCompare(normalizeName(b.name), 'es');

export function readWorkshopPricing(fields: Fields): WorkshopPricing {
  const prices = list<WorkshopPrice>(fields.factors);
  return isPricingMode(fields.pricingMode)
    ? { mode: fields.pricingMode, prices }
    : { mode: DEFAULT_PRICING_MODE, prices: initializePrices(prices) };
}

export function readCatalog(records: LocalRecord[]): Catalog {
  const live = records.filter((record) => !record.deleted);
  const setting = live.find((record) => record.entity === 'setting' && record.id === SETTING_ID);
  const storedPricing = readWorkshopPricing(setting?.fields ?? SEED_SETTINGS);
  const pricing = { mode: DEFAULT_PRICING_MODE, prices: normalizeHistoricalPriceLabels(storedPricing.prices) };
  const storedDates547 = setting?.fields?.dates117;
  const rawDates547 = typeof storedDates547 === 'string' ? storedDates547 : undefined;
  return {
    materials: live.filter((record) => record.entity === 'material').map(toMaterial).sort(byName),
    models: live.filter((record) => record.entity === 'model').map(toModel).sort(byName),
    factors: resolveFactors(pricing) ?? [],
    pricing,
    storedPricing,
    settingsEditable: setting !== undefined,
    ...(rawDates547 !== undefined ? { rawDates547 } : {}),
  };
}

export async function loadCatalog(store: RecordStore): Promise<Catalog> {
  return readCatalog(await store.listRecords());
}

export type CostResult = { ok: true; totals: Totals } | { ok: false; missingMaterialId: string } | { ok: false; overflow: true };

/** Current cost and references of a model or variant, always computed from today's catalog prices. */
export function modelCost(model: Model, materials: Material[], factors: Factor[], variantId?: string | null): CostResult {
  try {
    return { ok: true, totals: modelTotals(model, new Map(materials.map((material) => [material.id, material])), factors, variantId) };
  } catch (error) {
    if (error instanceof PricingRangeError) return { ok: false, overflow: true };
    if (error instanceof MissingMaterialError || error instanceof InvalidPresentationError) return { ok: false, missingMaterialId: error.materialId };
    throw error;
  }
}

export interface MaterialInput {
  name: string;
  kind: string;
  recipeUnit: string;
  packagePriceCents: number;
  unitsPerPackage: number;
  seasonPriceCents: number | null;
  icon?: string | null;
  color?: string | null;
  family?: string | null;
  seasonUntil117?: string | null;
  costChecked117?: string | null;
  applyFactor: boolean;
  synonyms: string[];
  notes: string;
  photoKey?: string | null;
  active: boolean;
  colors?: Material['colors'];
  presentations?: Material['presentations'];
}

/** The form values of a stored material; also the base its edit is compared against. */
export function materialInputOf(material: MaterialRecord): MaterialInput {
  return {
    name: material.name,
    kind: material.kind,
    recipeUnit: material.recipeUnit,
    packagePriceCents: material.packagePriceCents,
    unitsPerPackage: material.unitsPerPackage,
    seasonPriceCents: material.seasonPriceCents ?? null,
    icon: material.icon ?? null,
    color: material.color ?? null,
    ...(material.family !== undefined ? { family: material.family } : {}),
    ...(material.seasonUntil117 !== undefined ? { seasonUntil117: material.seasonUntil117 } : {}),
    ...(material.costChecked117 !== undefined ? { costChecked117: material.costChecked117 } : {}),
    applyFactor: material.applyFactor,
    synonyms: material.synonyms,
    notes: material.notes ?? '',
    photoKey: material.photoKey,
    active: material.active,
    ...(material.colors !== undefined ? { colors: material.colors } : {}),
    ...(material.presentations !== undefined ? { presentations: material.presentations } : {}),
  };
}

export function materialFields(input: MaterialInput): Fields {
  const synonyms = [...new Set(input.synonyms.map((entry) => entry.trim()).filter(Boolean))];
  return {
    name: input.name.trim(),
    kind: input.kind,
    recipeUnit: input.recipeUnit,
    packagePriceCents: input.packagePriceCents,
    unitsPerPackage: input.unitsPerPackage,
    seasonPriceCents: input.seasonPriceCents,
    ...(input.icon !== undefined ? { icon: input.icon } : {}),
    ...(input.color !== undefined ? { color: input.color } : {}),
    ...(input.family !== undefined ? { family: input.family } : {}),
    ...(input.seasonUntil117 !== undefined ? { seasonUntil117: input.seasonUntil117 } : {}),
    ...(input.costChecked117 !== undefined ? { costChecked117: input.costChecked117 } : {}),
    applyFactor: input.applyFactor,
    synonyms: JSON.stringify(synonyms),
    notes: input.notes.trim() || null,
    photoKey: input.photoKey ?? null,
    active: input.active,
    ...(input.colors !== undefined ? { colors: JSON.stringify(input.colors) } : {}),
    ...(input.presentations !== undefined ? { presentations: JSON.stringify(input.presentations) } : {}),
  };
}

export interface ModelInput {
  name: string;
  description: string;
  photoKey?: string | null;
  recipe: RecipeLine[];
  variants: Variant[];
  sizeName?: string | null;
  active: boolean;
}

/** The form values of a stored model; also the base its edit is compared against. */
export function modelInputOf(model: ModelRecord): ModelInput {
  return { name: model.name, description: model.description ?? '', photoKey: model.photoKey, recipe: model.recipe, variants: model.variants, sizeName: model.sizeName ?? null, active: model.active };
}

function canonicalRecipe(lines: RecipeLine[]) {
  return lines.map((line) => {
    const note = line.note?.trim();
    return {
      materialId: line.materialId,
      measure: line.measure,
      qty: line.qty,
      alternatives: [...new Set(line.alternatives)],
      ...(line.presentationId !== undefined && line.presentationId !== null ? { presentationId: line.presentationId } : {}),
      ...(line.colorId !== undefined && line.colorId !== null ? { colorId: line.colorId } : {}),
      ...(note ? { note } : {}),
    };
  });
}

function allRecipeLines(recipes: { recipe: RecipeLine[]; variants: Variant[] }): RecipeLine[] {
  const lines = [...recipes.recipe];
  for (const variant of recipes.variants) {
    if (variant.recipe117) lines.push(...variant.recipe117);
  }
  return lines;
}

export function modelFields(input: ModelInput): Fields {
  const recipe = canonicalRecipe(input.recipe);
  return {
    name: input.name.trim(),
    description: input.description.trim() || null,
    photoKey: input.photoKey ?? null,
    recipe: JSON.stringify(recipe),
    variants: JSON.stringify(applySizes118(
      input.variants.map((variant) => ({
        id: variant.id,
        label: variant.label.trim(),
        multiplier: variant.multiplier,
        ...(variant.recipe117 !== undefined ? { recipe117: canonicalRecipe(variant.recipe117) } : {}),
        ...(variant.sizes118 !== undefined ? { sizes118: variant.sizes118 } : {}),
      })),
      hiddenSizeRefs118({ variants: input.variants }),
      { explicit: input.variants.some((variant) => variant.sizes118 !== undefined) },
    )),
    sizeName: input.sizeName?.trim() || null,
    active: input.active,
  };
}

const withoutNulls = (fields: Fields): Fields => Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== null));

const same = (a: FieldValue | undefined, b: FieldValue | undefined) => (a ?? null) === (b ?? null);

/**
 * Creates the record or updates only the fields the user changed, after validating the whole resulting record.
 * `base` holds the fields as the form showed them when it opened: comparing against it, and not against the store,
 * keeps an edit that the other device synced meanwhile on a field this user did not touch (review M1).
 */
async function write(deps: CatalogDeps, entity: 'material' | 'model', id: string | null, fields: Fields, base?: Fields) {
  if (id === null) {
    const created = { createdBy: deps.author, createdAt: deps.now(), ...withoutNulls(fields) };
    const problem = validateRecord(entity, created);
    if (problem) throw new ValidationError(problem);
    const newId = deps.newId();
    await deps.engine.create(entity, newId, created);
    return { id: newId };
  }
  const existing = await deps.store.getRecord(entity, id);
  if (!existing || existing.deleted) throw new Error('Esto ya no existe: tu socia lo borró.');
  const reference = base ?? existing.fields;
  const patch = Object.fromEntries(Object.entries(fields).filter(([key, value]) => !same(reference[key], value)));
  if (Object.keys(patch).length === 0) return { id };
  let edited: { before: Fields; after: Fields } | undefined;
  await deps.engine.update(entity, id, patch, (current) => {
    const after = { ...current.fields, ...patch };
    const problem = validateRecord(entity, after);
    if (problem) throw new ValidationError(problem);
    edited = { before: current.fields, after };
  });
  return { id, edited };
}

export interface BouquetPriceImpact {
  priceChanges: number;
  seasonalPriceChanges: number;
  needsReview: number;
}

/** Compare the visible cents before and after the save. An alternative is not part of the current price. */
function bouquetPriceImpact(catalog: Catalog, id: string, edit?: { before: Fields; after: Fields }): BouquetPriceImpact {
  const impact = { priceChanges: 0, seasonalPriceChanges: 0, needsReview: 0 };
  if (!edit) return impact;
  const before = toMaterial({ id, fields: edit.before });
  const after = toMaterial({ id, fields: edit.after });
  const bouquets = catalog.models.filter((model) => allRecipeLines(model).some((line) => line.materialId === id));
  if (before.active && !after.active) impact.needsReview = bouquets.length;

  const ruleChanged =
    before.unitsPerPackage !== after.unitsPerPackage ||
    before.applyFactor !== after.applyFactor ||
    edit.before.presentations !== edit.after.presentations ||
    edit.before.colors !== edit.after.colors;
  const regularChanged = ruleChanged || before.packagePriceCents !== after.packagePriceCents;
  const seasonalChanged = ruleChanged || (before.seasonPriceCents ?? before.packagePriceCents) !== (after.seasonPriceCents ?? after.packagePriceCents);
  if (!regularChanged && !seasonalChanged) return impact;

  const pricedBefore = new Map(catalog.materials.map((material) => [material.id, material]));
  const pricedAfter = new Map(pricedBefore);
  pricedBefore.set(id, before);
  pricedAfter.set(id, after);

  const references = (model: Model, materials: Map<string, Material>, variantId: string | null, useSeason: boolean) => {
    try {
      return totals(recipeLines(model, materials, variantId, useSeason), catalog.factors).references;
    } catch (error) {
      if (error instanceof PricingRangeError || error instanceof InvalidPresentationError) return null;
      throw error;
    }
  };
  const changesPrice = (model: Model, useSeason: boolean) => [null, ...model.variants.map(({ id: variantId }) => variantId)].some((variantId) => {
    const previous = references(model, pricedBefore, variantId, useSeason);
    const next = references(model, pricedAfter, variantId, useSeason);
    if (!previous || !next) return previous !== next;
    return previous.some((reference, index) => reference.priceCents !== next[index]?.priceCents);
  });

  for (const model of bouquets) {
    if (allRecipeLines(model).some((line) => !pricedBefore.has(line.materialId))) continue;
    if (regularChanged && changesPrice(model, false)) impact.priceChanges += 1;
    // Count a bouquet once if its regular and seasonal prices both change.
    else if (seasonalChanged && changesPrice(model, true)) impact.seasonalPriceChanges += 1;
  }
  return impact;
}

/**
 * The same count before saving: how many bouquets change their price if the material goes from `base` to `input`. A new
 * material is in no recipe yet, so it changes none.
 */
export function materialPriceImpact(catalog: Catalog, id: string | null, base: MaterialInput | undefined, input: MaterialInput): BouquetPriceImpact {
  if (id === null || !base) return { priceChanges: 0, seasonalPriceChanges: 0, needsReview: 0 };
  return bouquetPriceImpact(catalog, id, { before: materialFields(base), after: { ...materialFields(base), ...materialFields(input) } });
}

/** Saves a material, then reports duplicate names and the effect on existing bouquets. */
export async function saveMaterial(deps: CatalogDeps, id: string | null, input: MaterialInput, base?: MaterialInput): Promise<{ id: string; duplicates: string[]; impact: BouquetPriceImpact }> {
  const catalog = await loadCatalog(deps.store);
  const duplicates = input.active ? duplicateNames(catalog.materials, { id: id ?? undefined, name: input.name }).map((material) => material.name) : [];
  const written = await write(deps, 'material', id, materialFields(input), base ? materialFields(base) : undefined);
  return { id: written.id, duplicates, impact: bouquetPriceImpact(catalog, written.id, written.edited) };
}

/** Saves the bouquet and returns it as it was stored, so «Guardar y cotizar» quotes exactly what was saved (#245). */
export async function saveModel(deps: CatalogDeps, id: string | null, input: ModelInput, base?: ModelInput): Promise<{ id: string; duplicates: string[]; model: ModelRecord }> {
  const { materials, models } = await loadCatalog(deps.store);
  const materialById = new Map<string, (typeof materials)[number]>();
  for (const material of materials) {
    materialById.set(material.id, material);
  }
  const previousModel = id === null ? undefined : models.find((model) => model.id === id);
  for (const variant of previousModel?.variants ?? []) {
    if (variant.recipe117 === undefined) continue;
    const next = input.variants.find((candidate) => candidate.id === variant.id);
    if (!next || next.recipe117 === undefined) {
      throw new ValidationError('bad_fields:variants', 'La receta de la variante no se puede quitar aquí.');
    }
  }
  for (const variant of input.variants) {
    if (variant.recipe117 !== undefined && variant.multiplier !== '1') {
      throw new ValidationError('bad_fields:variants', 'Revisa la receta de este tamaño.');
    }
  }
  const remainingInactiveLines = new Map<string, number>();
  for (const line of previousModel ? allRecipeLines(previousModel) : []) {
    const key = JSON.stringify([line.materialId, line.presentationId ?? null, line.colorId ?? null]);
    remainingInactiveLines.set(key, (remainingInactiveLines.get(key) ?? 0) + 1);
  }
  for (const line of allRecipeLines(input)) {
    if (!materialById.has(line.materialId) || line.alternatives.some((alternative) => !materialById.has(alternative))) {
      throw new ValidationError('bad_fields:recipe:elemento', 'La receta lleva algo que ya no está en tu catálogo.');
    }
    if (line.alternatives.includes(line.materialId)) {
      throw new ValidationError('bad_fields:recipe:elemento', 'No se puede cambiar algo por sí mismo.');
    }
    const material = materialById.get(line.materialId);
    if (!material) {
      throw new ValidationError('bad_fields:recipe:elemento', 'La receta lleva algo que ya no está en tu catálogo.');
    }
    const presentation = line.presentationId == null
      ? undefined
      : material.presentations?.find((option) => option.id === line.presentationId);
    if (presentation?.packagePriceCents === null) {
      throw new ValidationError('bad_fields:recipe:elemento', 'La receta lleva algo que ya no está en tu catálogo.');
    }
    const selectedColor = line.colorId == null
      ? undefined
      : material.colors?.find((color) => color.id === line.colorId);
    if (line.colorId != null && !selectedColor) {
      throw new ValidationError('bad_fields:recipe:elemento', 'La receta lleva algo que ya no está en tu catálogo.');
    }
    if (presentation?.colorId != null && presentation.colorId !== line.colorId) {
      throw new ValidationError('bad_fields:recipe:elemento', 'La receta lleva algo que ya no está en tu catálogo.');
    }
    if (presentation?.active === false || selectedColor?.active === false) {
      const key = JSON.stringify([line.materialId, line.presentationId ?? null, line.colorId ?? null]);
      const remaining = remainingInactiveLines.get(key) ?? 0;
      if (remaining === 0) {
        throw new ValidationError('bad_fields:recipe:elemento', 'La receta lleva algo que ya no está en tu catálogo.');
      }
      remainingInactiveLines.set(key, remaining - 1);
    }
  }
  const duplicates = input.active ? duplicateNames(models, { id: id ?? undefined, name: input.name }).map((model) => model.name) : [];
  const written = await write(deps, 'model', id, modelFields(input), base ? modelFields(base) : undefined);
  const stored = await deps.store.getRecord('model', written.id);
  if (!stored || stored.deleted) throw new Error('Esto ya no existe: tu socia lo borró.');
  return { id: written.id, duplicates, model: toModel(stored) };
}

export async function setActive(deps: CatalogDeps, entity: 'material' | 'model', id: string, active: boolean): Promise<void> {
  await write(deps, entity, id, { active });
}

export async function deactivateMaterial(deps: CatalogDeps, id: string): Promise<BouquetPriceImpact> {
  const catalog = await loadCatalog(deps.store);
  const written = await write(deps, 'material', id, { active: false });
  return bouquetPriceImpact(catalog, id, written.edited);
}

/** A material used by a recipe is only deactivated (CA-CAT-06); the caller offers that instead. */
export async function removeMaterial(deps: CatalogDeps, id: string): Promise<{ status: 'deleted' } | { status: 'in_use'; models: string[] }> {
  const { models } = await loadCatalog(deps.store);
  const users = modelsUsingMaterial(models, id);
  if (users.length > 0) return { status: 'in_use', models: users.map((model) => model.name) };
  await deps.engine.remove('material', id);
  return { status: 'deleted' };
}

export async function removeModel(deps: CatalogDeps, id: string): Promise<void> {
  await deps.engine.remove('model', id);
}

/**
 * Creates one material per imported draft (CA-CAT-07). Every draft passed the dictionary in `importCatalog`; it is
 * validated again with its author before it reaches the outbox. Returns how many were created.
 */
export async function importMaterials(deps: CatalogDeps, drafts: MaterialDraft[]): Promise<number> {
  const { created, failure } = await importMaterialsWithIds(deps, drafts);
  if (failure) throw failure;
  return created.length;
}

/** One material a sheet load created, with the fields it was written with, so «Deshacer» can tell if it changed since. */
export interface ImportedMaterial {
  id: string;
  fields: Fields;
}

/**
 * What one sheet load wrote (#245): the materials created, in order, and the error that stopped it half way, if any.
 * A failed row no longer loses what entered before it: Catálogo still marks those «Nuevo» and offers «Deshacer».
 */
export interface MaterialImport {
  created: ImportedMaterial[];
  failure: ValidationError | null;
}

/** The same import, returning what it created so Catálogo can mark it «Nuevo» and undo the load (#245). */
export async function importMaterialsWithIds(deps: CatalogDeps, drafts: MaterialDraft[]): Promise<MaterialImport> {
  const createdAt = deps.now();
  const created: ImportedMaterial[] = [];
  for (const draft of drafts) {
    const fields = { createdBy: deps.author, createdAt, ...draftFields(draft) };
    const problem = validateRecord('material', fields);
    if (problem) {
      const failure = new ValidationError(problem, `La fila ${draft.line} no se pudo importar: ${describeProblem(problem)} Se importaron ${created.length} antes de ella.`);
      return { created, failure };
    }
    const id = deps.newId();
    await deps.engine.create('material', id, fields);
    created.push({ id, fields });
  }
  return { created, failure: null };
}

const sameFields = (a: Fields, b: Fields) => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].every((key) => JSON.stringify(a[key] ?? null) === JSON.stringify(b[key] ?? null));
};

/**
 * «Deshacer» of one sheet load (#245, review M1): removes only what that load created and nobody touched since. A
 * material edited after the load (price, photo, name…) or already used by a bouquet stays exactly as it is, active,
 * and is named in the notice, so undoing never loses what the florist wrote and never hides a supply that a reload
 * would then duplicate. What it removes equals the sheet row, so loading the same file again brings it back. A
 * material already removed elsewhere is skipped. Returns how many left and the names that stayed.
 */
export async function undoImport(deps: CatalogDeps, created: ImportedMaterial[]): Promise<{ removed: number; kept: string[] }> {
  const { models } = await loadCatalog(deps.store);
  let removed = 0;
  const kept: string[] = [];
  for (const entry of created) {
    const record = await deps.store.getRecord('material', entry.id);
    if (!record || record.deleted) continue;
    if (!sameFields(record.fields, entry.fields) || modelsUsingMaterial(models, entry.id).length > 0) {
      kept.push(toMaterial(record).name);
      continue;
    }
    await deps.engine.remove('material', entry.id);
    removed += 1;
  }
  return { removed, kept };
}

export async function saveFactors(
  deps: CatalogDeps,
  pricing?: WorkshopPricing,
  { quoteValidDays, depositPercent }: { quoteValidDays?: number; depositPercent?: number } = {},
  expectedPricing?: WorkshopPricing,
): Promise<void> {
  const existing = await deps.store.getRecord('setting', SETTING_ID);
  if (!existing || existing.deleted) throw new Error('Entra con tu cuenta para cambiar tus precios; así también los ve tu socia.');
  const patch: Fields = {};
  if (pricing !== undefined) {
    const { prices, mode } = pricing;
    const value = JSON.stringify(prices.map((price) => ({ ...price, label: price.label.trim() })));
    if (existing.fields.factors !== value || existing.fields.pricingMode !== mode) {
      patch.factors = value;
      patch.pricingMode = mode;
    }
  }
  if (quoteValidDays !== undefined && existing.fields.quoteValidDays !== quoteValidDays) patch.quoteValidDays = quoteValidDays;
  if (depositPercent !== undefined && existing.fields.depositPercent !== depositPercent) patch.depositPercent = depositPercent;
  if (Object.keys(patch).length === 0) return;
  await deps.engine.update('setting', SETTING_ID, patch, (current) => {
    if (expectedPricing && JSON.stringify(readWorkshopPricing(current.fields)) !== JSON.stringify(expectedPricing)) {
      throw new Error('Los precios cambiaron mientras los editabas. Descarta los cambios y ábrelos de nuevo para revisar lo que quedó.');
    }
    const problem = validateRecord('setting', { ...current.fields, ...patch });
    if (problem) throw new ValidationError(problem);
  });
}
