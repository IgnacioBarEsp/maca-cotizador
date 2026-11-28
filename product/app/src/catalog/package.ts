// Loads a whole-catalog package (#43): first the flowers and supplies, then the bouquets with their recipe, sizes and
// photo. Every write goes through the same repository functions as the screens, so the dictionary validates it and
// the outbox syncs it to the account. Names the catalog already has were left out by the plan, so loading the same
// file twice never duplicates.

import { normalizeName } from '../../../shared/src/domain/catalog';
import type { CatalogPlan } from '../../../shared/src/domain/catalog-package';
import { keepImage, newImageKey } from './images';
import { loadCatalog, saveMaterial, saveModel, type CatalogDeps } from './repository';

export interface PackageResult {
  materials: number;
  bouquets: number;
  photos: number;
}

export async function importCatalogPackage(deps: CatalogDeps, plan: CatalogPlan, randomBytes: (count: number) => Uint8Array): Promise<PackageResult> {
  const result: PackageResult = { materials: 0, bouquets: 0, photos: 0 };
  for (const draft of plan.materials) {
    await saveMaterial(deps, null, {
      name: draft.name,
      kind: draft.kind,
      recipeUnit: draft.recipeUnit,
      packagePriceCents: draft.packagePriceCents,
      unitsPerPackage: draft.unitsPerPackage,
      seasonPriceCents: draft.seasonPriceCents,
      applyFactor: draft.applyFactor,
      synonyms: draft.synonyms,
      notes: draft.notes ?? '',
      active: true,
    });
    result.materials += 1;
  }
  const catalog = await loadCatalog(deps.store);
  const byName = new Map(catalog.materials.map((material) => [normalizeName(material.name), material.id]));
  for (const bouquet of plan.bouquets) {
    const recipe = bouquet.recipe.map((line) => {
      const materialId = byName.get(normalizeName(line.materialName));
      if (!materialId) throw new Error(`El ramo «${bouquet.name}» usa «${line.materialName}», que no está en tu catálogo.`);
      return { materialId, measure: line.measure, qty: line.qty, alternatives: [], note: line.note };
    });
    let photoKey: string | null = null;
    if (bouquet.photo) {
      photoKey = newImageKey(randomBytes);
      await keepImage(deps.store, photoKey, bouquet.photo);
      result.photos += 1;
    }
    await saveModel(deps, null, { name: bouquet.name, description: bouquet.description, photoKey, recipe, variants: bouquet.variants, active: true });
    result.bouquets += 1;
  }
  return result;
}
