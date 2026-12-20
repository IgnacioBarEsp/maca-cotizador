// List projections for issue #614 (grouped vs. separate presentation/size view).
// Grouped keeps the v1.17 single row/card; separate exposes one row/card per
// active presentation or size while both views search the same combined text.

import { normalizeName } from '../../../shared/src/domain/catalog';
import {
  isPendingPresentation,
  purchaseFor,
  unitCostCents,
  type MaterialPresentation,
} from '../../../shared/src/domain/material-presentations';

export type PresentationView117 = 'grouped' | 'separate';

/** Minimal material shape needed by the listing; MaterialRecord satisfies it. */
export type MaterialListingRecord117 = {
  id: string;
  name: string;
  active: boolean;
  recipeUnit: string;
  packagePriceCents: number;
  unitsPerPackage: number;
  seasonPriceCents?: number | null;
  seasonUntil117?: string | null;
  applyFactor?: boolean;
  presentations?: readonly MaterialPresentation[];
};

/** Current-date/season projection for the separate presentation rows. */
export type MaterialPriceProjection117 = {
  /** Quote day (YYYY-MM-DD) used by the base/Actual presentation's season expiry. */
  today?: string;
  /** Current season regime of the quote engine (`ctx.data.season`). */
  season?: boolean;
  /** Alias kept for callers that name the regime like `purchaseFor`. */
  useSeasonPrices?: boolean;
};
export type MaterialProjection117 = MaterialPriceProjection117;

export type MaterialListRow117<T extends MaterialListingRecord117 = MaterialListingRecord117> = {
  key: string;
  material: T;
  /** Null for a grouped row or a legacy material without presentations. */
  presentation: MaterialPresentation | null;
  presentationId: string | null;
  qualifier: string | null;
  unit: string;
  unitsPerPackage: number;
  packageCostCents: number | null;
  /** Unit cost in whole cents, or null when the presentation cost is pending. */
  unitCostCents: number | null;
  /** True only for a real pending cost (a `null` presentation price). */
  pending: boolean;
  /** Whether the projected separate-row price uses an active season price. */
  seasonApplied?: boolean;
  /** The projected price exists but cannot be represented; never fall back to the regular price. */
  priceUnavailable?: true;
  searchText: string;
};

function nonEmptyPart(value: string | null | undefined): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** Normalized text of a listing item: name plus its presentation or size qualifier. */
export function combinedSearchText117(
  parts: readonly (string | null | undefined)[],
): string {
  return normalizeName(
    parts
      .map(nonEmptyPart)
      .filter((part) => part !== '')
      .join(' '),
  );
}

/**
 * Combined search: every normalized query token must appear in the combined
 * name + presentation/size text, regardless of token order. A query such as
 * "Rosa 50" does not match a Rosa presentation/size of 25.
 */
export function matchesCombinedSearch117(
  parts: readonly (string | null | undefined)[],
  query: string,
): boolean {
  const needle = normalizeName(query);
  if (needle === '') return true;
  const haystack = combinedSearchText117(parts);
  return needle.split(' ').every((token) => token !== '' && haystack.includes(token));
}

export function presentationQualifier117(
  presentation: Pick<MaterialPresentation, 'label' | 'size'> | null | undefined,
): string {
  if (!presentation) return '';
  const label = nonEmptyPart(presentation.label);
  const size = nonEmptyPart(presentation.size);
  if (label !== '' && size !== '' && normalizeName(label) !== normalizeName(size)) {
    return `${label} · ${size}`;
  }
  return label || size || 'Sin nombre';
}

export function activeListPresentations117(
  material: Pick<MaterialListingRecord117, 'presentations'>,
): MaterialPresentation[] {
  return (material.presentations ?? []).filter((presentation) => presentation.active);
}

function safeUnitCost117(
  packagePriceCents: number | null,
  unitsPerPackage: number,
): number | null {
  if (packagePriceCents === null) return null;
  if (
    !Number.isSafeInteger(packagePriceCents) ||
    packagePriceCents < 0 ||
    !Number.isSafeInteger(unitsPerPackage) ||
    unitsPerPackage < 1 ||
    unitsPerPackage > 100_000
  ) {
    return null;
  }
  return unitCostCents({ packagePriceCents, unitsPerPackage });
}

function legacyRow117<T extends MaterialListingRecord117>(
  material: T,
  query: string,
): MaterialListRow117<T> | null {
  if (!matchesCombinedSearch117([material.name], query)) return null;
  const unitCost = safeUnitCost117(material.packagePriceCents, material.unitsPerPackage);
  return {
    key: material.id,
    material,
    presentation: null,
    presentationId: null,
    qualifier: null,
    unit: material.recipeUnit,
    unitsPerPackage: material.unitsPerPackage,
    packageCostCents: material.packagePriceCents,
    unitCostCents: unitCost,
    pending: unitCost === 0,
    searchText: combinedSearchText117([material.name]),
  };
}

function projectedMaterial117(
  material: MaterialListingRecord117,
  today: string | undefined,
): MaterialListingRecord117 & { seasonActive117?: boolean } {
  if (typeof material.seasonUntil117 !== 'string' || today === undefined) {
    return material;
  }
  // Same date regime as the quote catalog: base/Actual season is active until its day.
  return {
    ...material,
    seasonActive117: material.seasonUntil117 >= today,
  };
}

function presentationRow117<T extends MaterialListingRecord117>(
  material: T,
  presentation: MaterialPresentation,
  query: string,
  projection?: MaterialPriceProjection117,
): MaterialListRow117<T> | null {
  if (
    !matchesCombinedSearch117(
      [material.name, presentation.label, presentation.size],
      query,
    )
  ) {
    return null;
  }
  const qualifier = presentationQualifier117(presentation);
  const unit = nonEmptyPart(presentation.recipeUnit) || material.recipeUnit;
  const pending = isPendingPresentation(presentation);
  let packageCostCents: number | null;
  let unitCostCents: number | null;
  let seasonApplied: boolean | undefined;
  let priceUnavailable = false;

  if (projection === undefined) {
    packageCostCents = presentation.packagePriceCents;
    unitCostCents = pending
      ? null
      : safeUnitCost117(presentation.packagePriceCents, presentation.unitsPerPackage);
  } else {
    seasonApplied = false;
    if (pending) {
      packageCostCents = null;
      unitCostCents = null;
    } else {
      try {
        const useSeason =
          projection.season ?? projection.useSeasonPrices ?? false;
        const purchase = purchaseFor(
          projectedMaterial117(material, projection.today) as unknown as Parameters<
            typeof purchaseFor
          >[0],
          presentation.id,
          useSeason,
        );
        const projectedUnitCost = safeUnitCost117(
          purchase.packagePriceCents,
          purchase.unitsPerPackage,
        );
        if (projectedUnitCost === null) {
          packageCostCents = null;
          unitCostCents = null;
          priceUnavailable = true;
        } else {
          packageCostCents = purchase.packagePriceCents;
          unitCostCents = projectedUnitCost;
          seasonApplied = purchase.seasonApplied;
        }
      } catch {
        // A price that cannot be projected/represented is never replaced by the habitual one.
        packageCostCents = null;
        unitCostCents = null;
        priceUnavailable = true;
      }
    }
  }

  return {
    key: `${material.id}:${presentation.id}`,
    material,
    presentation,
    presentationId: presentation.id,
    qualifier,
    unit,
    unitsPerPackage: presentation.unitsPerPackage,
    packageCostCents,
    unitCostCents,
    pending,
    ...(seasonApplied === undefined ? {} : { seasonApplied }),
    ...(priceUnavailable ? { priceUnavailable: true as const } : {}),
    searchText: combinedSearchText117([
      material.name,
      presentation.label,
      presentation.size,
    ]),
  };
}

/**
 * Material listing rows.
 * - grouped: one row per active material (legacy v1.17). It matches when the
 *   query matches the name or any active presentation/size.
 * - separate: one row per active presentation; a legacy material without
 *   presentations keeps its single exact row.
 * An active material whose presentations are all inactive keeps its base row
 * in both views so its administrative record remains reachable.
 */
export function materialListRows117<T extends MaterialListingRecord117>(
  items: readonly T[],
  view: PresentationView117,
  query = '',
  projection?: MaterialPriceProjection117,
): MaterialListRow117<T>[] {
  const rows: MaterialListRow117<T>[] = [];

  for (const material of items) {
    if (!material.active) continue;
    const presentations = material.presentations ?? [];

    if (presentations.length === 0) {
      const row = legacyRow117(material, query);
      if (row) rows.push(row);
      continue;
    }

    const active = activeListPresentations117(material);
    if (active.length === 0) {
      const row = legacyRow117(material, query);
      if (row) rows.push(row);
      continue;
    }

    if (view === 'grouped') {
      const matches = active.some((presentation) =>
        matchesCombinedSearch117(
          [material.name, presentation.label, presentation.size],
          query,
        ),
      );
      if (!matches) continue;
      const row = legacyRow117(material, '');
      if (row) rows.push(row);
      continue;
    }

    for (const presentation of active) {
      const row = presentationRow117(material, presentation, query, projection);
      if (row) rows.push(row);
    }
  }

  return rows;
}

/** Minimal bouquet size shape; `fromModel117` sizes satisfy it. */
export type BouquetSizeChoice117 = {
  id: string | null;
  label: string;
};

export type BouquetSizeRow117 = {
  key: string;
  modelId: string;
  sizeId: string | null;
  sizeLabel: string;
  qualifier: string;
  searchText: string;
};

export type BouquetListingModel117 = {
  id: string;
  name: string;
  active?: boolean;
  sizes: readonly BouquetSizeChoice117[];
};

export type BouquetListRow117 = {
  key: string;
  modelId: string;
  sizeId: string | null;
  sizeLabel: string | null;
  qualifier: string | null;
  searchText: string;
};

export function bouquetSizeKey117(modelId: string, sizeId: string | null): string {
  return `${modelId}:${sizeId === null ? 'base' : sizeId}`;
}

function normalizedSizes117(
  sizes: readonly BouquetSizeChoice117[],
): BouquetSizeChoice117[] {
  return sizes.length > 0 ? [...sizes] : [{ id: null, label: 'Normal' }];
}

export function bouquetSizeRows117(
  modelId: string,
  modelName: string,
  sizes: readonly BouquetSizeChoice117[],
): BouquetSizeRow117[] {
  return normalizedSizes117(sizes).map((size) => {
    const sizeLabel = nonEmptyPart(size.label) || 'Normal';
    return {
      key: bouquetSizeKey117(modelId, size.id),
      modelId,
      sizeId: size.id,
      sizeLabel,
      qualifier: sizeLabel,
      searchText: combinedSearchText117([modelName, sizeLabel]),
    };
  });
}

export function matchingBouquetSizeRows117(
  modelId: string,
  modelName: string,
  sizes: readonly BouquetSizeChoice117[],
  query: string,
): BouquetSizeRow117[] {
  return bouquetSizeRows117(modelId, modelName, sizes).filter((row) =>
    matchesCombinedSearch117([modelName, row.sizeLabel], query),
  );
}

export function bouquetMatchesSearch117(
  modelName: string,
  sizes: readonly BouquetSizeChoice117[],
  query: string,
): boolean {
  return normalizedSizes117(sizes).some((size) =>
    matchesCombinedSearch117([modelName, nonEmptyPart(size.label) || 'Normal'], query),
  );
}

/**
 * Bouquet listing projections.
 * - grouped: one row per model when any size matches the combined search.
 * - separate: one row per matching size with its real size id.
 * Distinct model ids are the same logical set in both views.
 */
export function bouquetListRows117(
  models: readonly BouquetListingModel117[],
  view: PresentationView117,
  query = '',
): BouquetListRow117[] {
  const rows: BouquetListRow117[] = [];

  for (const model of models) {
    if (model.active === false) continue;
    if (view === 'grouped') {
      if (!bouquetMatchesSearch117(model.name, model.sizes, query)) continue;
      rows.push({
        key: model.id,
        modelId: model.id,
        sizeId: null,
        sizeLabel: null,
        qualifier: null,
        searchText: combinedSearchText117([model.name]),
      });
      continue;
    }

    for (const row of matchingBouquetSizeRows117(
      model.id,
      model.name,
      model.sizes,
      query,
    )) {
      rows.push({
        key: row.key,
        modelId: row.modelId,
        sizeId: row.sizeId,
        sizeLabel: row.sizeLabel,
        qualifier: row.qualifier,
        searchText: row.searchText,
      });
    }
  }

  return rows;
}
