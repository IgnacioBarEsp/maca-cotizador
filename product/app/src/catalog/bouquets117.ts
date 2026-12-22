import type { CatalogDeps, MaterialRecord, ModelInput, ModelRecord } from './repository';
import { modelFields, readCatalog } from './repository';
import { modelInputOf } from './repository';
import type { Fields } from '../../../shared/src/protocol/types';
import { applySizes118, hiddenSizeRefs118 } from '../../../shared/src/domain/sizes118';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import { normalizeName, type RecipeLine } from '../../../shared/src/domain/catalog';
const FAIL = 'No se pudo guardar.';
function fail(): never { throw new Error(FAIL); }
const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
const withoutNulls = (fields: Fields): Fields =>
  Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== null));
const same = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((value, index) => same(value, b[index]));
  }
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length && keys.every((key) => Object.prototype.hasOwnProperty.call(right, key) && same(left[key], right[key]));
};
const recordFields = (model: ModelRecord): Fields => ({
  name: model.name,
  description: model.description,
  photoKey: model.photoKey,
  recipe: JSON.stringify(model.recipe),
  variants: JSON.stringify(model.variants),
  sizeName: model.sizeName ?? null,
  active: model.active,
  createdBy: model.createdBy,
  createdAt: model.createdAt,
  ...(model.favorite !== undefined ? { favorite117: model.favorite } : {}),
});
const validateInput = (input: ModelInput): void => {
  if (!input.name.trim() || input.recipe.length === 0 || input.variants.length > 10) fail();
  const labels = new Set<string>();
  const sizeName = input.sizeName?.trim();
  if (sizeName) labels.add(normalizeName(sizeName));
  const ids = new Set<string>();
  for (const variant of input.variants) {
    if (!SAFE_ID.test(variant.id) || ids.has(variant.id)) fail();
    ids.add(variant.id);
    const label = variant.label.trim();
    if (!label) fail();
    const key = normalizeName(label);
    if (labels.has(key)) fail();
    labels.add(key);
    if (variant.recipe117 !== undefined && (variant.multiplier !== '1' || variant.recipe117.length === 0)) fail();
  }
};
const validateRecipe = (recipe: readonly RecipeLine[], byId: ReadonlyMap<string, MaterialRecord>): void => {
  for (const line of recipe) {
    const material = byId.get(line.materialId);
    if (!material || !material.active || line.alternatives.includes(line.materialId)) fail();
    for (const alternative of line.alternatives) {
      if (!byId.get(alternative)?.active) fail();
    }
    const presentation = line.presentationId == null ? undefined : material.presentations?.find((entry) => entry.id === line.presentationId);
    if (line.presentationId != null && (!presentation || presentation.active === false || presentation.packagePriceCents == null)) fail();
    if (presentation?.colorId != null && presentation.colorId !== line.colorId) fail();
    const color = line.colorId == null ? undefined : material.colors?.find((entry) => entry.id === line.colorId);
    if (line.colorId != null && (!color || color.active === false)) fail();
  }
};
export const SIZE_IN_USE_ERROR = 'Hay una cotización que usa este tamaño. Consérvalo en el ramo.';
export function quoteReferencesRemovedSize(
  records: readonly { readonly entity: string; readonly deleted: boolean; readonly fields: Fields }[],
  removed: ReadonlySet<string>,
  targetId: string,
): boolean {
  for (const record of records) {
    if (record.entity !== 'quote' || record.deleted) continue;
    const fields = record.fields;
    if (fields.modelId === targetId && typeof fields.variantId === 'string' && removed.has(fields.variantId)) return true;
    const draft = fields.draft117;
    if (draft === null || draft === undefined) continue;
    if (typeof draft !== 'string') return true;
    let parsed: unknown;
    try { parsed = JSON.parse(draft); } catch { return true; }
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return true;
    const root = parsed as { readonly version?: unknown; readonly parts?: unknown };
    if (root.version !== 1 || !Array.isArray(root.parts)) return true;
    for (const part of root.parts) {
      if (typeof part !== 'object' || part === null || Array.isArray(part)) return true;
      const entry = part as { readonly model?: unknown; readonly size?: unknown };
      if (!(entry.model === null || typeof entry.model === 'string') || !(entry.size === null || typeof entry.size === 'string')) return true;
      if (entry.model === targetId && typeof entry.size === 'string' && removed.has(entry.size)) return true;
    }
  }
  return false;
}
const checkFresh = async (
  deps: CatalogDeps,
  current: () => boolean,
  input: ModelInput,
  targetId: string,
  targetName: string,
  base: ModelRecord | null,
): Promise<ModelRecord | null> => {
  if (!current() || deps.author.trim().length === 0) fail();
  const records = await deps.store.listRecords();
  const catalog = readCatalog(records);
  if (!current()) fail();
  let stored: ModelRecord | null = null;
  if (base !== null) {
    stored = catalog.models.find((model) => model.id === base.id) ?? null;
    if (!stored || !same(stored, base)) fail();
  } else if (catalog.models.some((model) => model.id === targetId)) fail();
  if (input.active && catalog.models.some((model) => model.id !== targetId && model.active && normalizeName(model.name) === targetName)) fail();
  const byId = new Map(catalog.materials.map((material) => [material.id, material] as const));
  validateRecipe(input.recipe, byId);
  for (const variant of input.variants) {
    if (variant.recipe117 !== undefined) validateRecipe(variant.recipe117, byId);
  }
  if (base !== null) {
    const kept = new Set(input.variants.map((variant) => variant.id));
    const removed = new Set(base.variants.map((variant) => variant.id).filter((id) => !kept.has(id)));
    if (removed.size > 0 && quoteReferencesRemovedSize(records, removed, targetId)) throw new Error(SIZE_IN_USE_ERROR);
  }
  return stored;
};
export async function saveBouquet117(
  deps: CatalogDeps,
  current: () => boolean,
  base: ModelRecord | null,
  input: ModelInput,
  photos?: ReadonlyMap<string, string>,
): Promise<string> {
  if (!current() || deps.author.trim().length === 0) fail();
  validateInput(input);
  const hiddenRefs = hiddenSizeRefs118({ variants: input.variants });
  const totalSizes = 1 + input.variants.length;
  if (hiddenRefs.length >= totalSizes) fail();
  const targetName = normalizeName(input.name.trim());
  const patch = modelFields(input);
  const guard = (): void => { if (!current() || deps.author.trim().length === 0) fail(); };
  if (base === null) {
    const id = deps.newId();
    if (!SAFE_ID.test(id)) fail();
    const fields: Fields = { createdBy: deps.author, createdAt: deps.now(), ...withoutNulls(patch) };
    const complete: Fields = { ...patch, ...fields };
    if (validateRecord('model', complete) !== null) fail();
    const asyncCheck = async (): Promise<void> => {
      await checkFresh(deps, current, input, id, targetName, null);
      if (validateRecord('model', complete) !== null) fail();
    };
    await deps.engine.create('model', id, fields, asyncCheck, guard, photos);
    return id;
  }
  if (!SAFE_ID.test(base.id)) fail();
  const asyncCheck = async (): Promise<void> => {
    const stored = await checkFresh(deps, current, input, base.id, targetName, base);
    if (!stored) fail();
    const merged: Fields = { ...recordFields(stored), ...patch, createdBy: stored.createdBy, createdAt: stored.createdAt, ...(stored.favorite !== undefined ? { favorite117: stored.favorite } : {}) };
    if (validateRecord('model', merged) !== null) fail();
  };
  const baseFields = modelFields(modelInputOf(base));
  const same = (a: unknown, b: unknown): boolean => a === b || ((a === null || a === undefined) && (b === null || b === undefined));
  const changes: Fields = Object.fromEntries(Object.entries(patch).filter(([key, value]) => !same(baseFields[key], value)));
  if (Object.keys(changes).length === 0) {
    await asyncCheck();
    guard();
    return base.id;
  }
  await deps.engine.update('model', base.id, changes, guard, Object.prototype.hasOwnProperty.call(changes, 'photoKey') ? photos : undefined, asyncCheck);
  return base.id;
}
export async function favorite117(deps: CatalogDeps, current: () => boolean, base: ModelRecord): Promise<void> {
  if (!current() || deps.author.trim().length === 0 || !SAFE_ID.test(base.id)) fail();
  const baseFavorite = base.favorite ?? false;
  const patch: Fields = { favorite117: !baseFavorite };
  const guard = (): void => { if (!current() || deps.author.trim().length === 0) fail(); };
  const asyncCheck = async (): Promise<void> => {
    if (!current() || deps.author.trim().length === 0) fail();
    const catalog = readCatalog(await deps.store.listRecords());
    if (!current()) fail();
    const stored = catalog.models.find((model) => model.id === base.id);
    if (!stored || (stored.favorite ?? false) !== baseFavorite) fail();
  };
  await deps.engine.update('model', base.id, patch, guard, undefined, asyncCheck);
}
