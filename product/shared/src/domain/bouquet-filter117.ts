import type { Factor } from './pricing';
import type { Supply117, Bouquet117, Size117 } from './bouquet-size117';
import { pricedSize117, visibleSizes118 } from './bouquet-size117';
import { normalizeName } from './catalog';

export type Filter117 = { kind: 'all' | 'favorites' | 'review' | 'best' } | { kind: 'flower'; key: string; keys?: string[] };
export type CatalogOptions117 =
  | 'grouped'
  | 'separate'
  | boolean
  | {
      view?: 'grouped' | 'separate';
      mode?: 'grouped' | 'separate' | 'perSize' | 'bySize';
      bySize?: boolean;
      perSize?: boolean;
      separate?: boolean;
      sizeCards?: boolean;
      cardPerSize?: boolean;
      oneCardPerSize?: boolean;
      presentationView?: 'grouped' | 'separate';
    };
type Price = ReturnType<typeof pricedSize117>;
type SizeInfo = {
  size: Size117;
  fams: Set<string>;
  price: Price;
  search: string;
  combinedSearch: string;
};
type Row = { bouquet: Bouquet117; sizes: SizeInfo[]; review: boolean };
type SizeRow = {
  bouquet: Bouquet117;
  size: Size117;
  label: string;
  fams: Set<string>;
  price: Price;
  review: boolean;
  search: string;
  combinedSearch: string;
};
type Family = { name: string; count: number };
type Card = { id: string; sizeId: string | null; label?: string; minimumCents: number | null; review: boolean };
type Catalog = { families: { key: string; name: string; count: number }[]; cards: Card[]; filter: Filter117; hasReview: boolean };

function perSizeOption117(options?: CatalogOptions117): boolean {
  if (options === true || options === 'separate') return true;
  if (!options || typeof options !== 'object') return false;
  return (
    options.view === 'separate' ||
    options.mode === 'separate' ||
    options.mode === 'perSize' ||
    options.mode === 'bySize' ||
    options.bySize === true ||
    options.perSize === true ||
    options.separate === true ||
    options.sizeCards === true ||
    options.cardPerSize === true ||
    options.oneCardPerSize === true ||
    options.presentationView === 'separate'
  );
}

function searchTokensMatch117(haystack: string, sought: string): boolean {
  return sought.split(' ').every((token) => token !== '' && haystack.includes(token));
}

function matchesSizeSearch117(search: string, combinedSearch: string, sought: string): boolean {
  return sought === '' || search.includes(sought) || searchTokensMatch117(combinedSearch, sought);
}

function groupedReview117(row: Row, eligible: SizeInfo[], sought: string): boolean {
  return sought === '' ? row.review : eligible.some((info) => info.price === null);
}

function groupedMinimumCents117(eligible: SizeInfo[], review: boolean): number | null {
  if (review) return null;
  let minimum = Infinity;
  for (const info of eligible) {
    if (info.price !== null && info.price.priceCents < minimum) minimum = info.price.priceCents;
  }
  return Number.isFinite(minimum) ? minimum : null;
}

function sortedFamilies117(families: Map<string, Family>): { key: string; name: string; count: number }[] {
  const familyList = Array.from(families, ([key, value]) => ({ key, name: value.name, count: value.count }));
  familyList.sort((a, b) => {
    const am = a.key === '*mix' ? 0 : 1;
    const bm = b.key === '*mix' ? 0 : 1;
    if (am !== bm) return am - bm;
    return b.count - a.count || a.name.localeCompare(b.name, 'es');
  });
  return familyList;
}

function sizeLabel117(size: Size117): string {
  return (size.label ?? '').trim() || 'Normal';
}

export function catalogPerSize117(
  bouquets: readonly Bouquet117[],
  supplies: Map<string, Supply117>,
  factors: Factor[],
  season: boolean,
  filter: Filter117,
  search: string,
): Catalog {
  const families = new Map<string, Family>();
  const rows: SizeRow[] = [];
  let hasReview = false;

  for (const bouquet of bouquets) {
    const sizes = visibleSizes118(bouquet);
    if (!bouquet.active || sizes.length === 0) continue;
    for (const size of sizes) {
      const label = sizeLabel117(size);
      const parts: string[] = [bouquet.name, bouquet.group ?? '', label];
      const fams = new Set<string>();
      for (const line of size.recipe) {
        const material = supplies.get(line.materialId);
        parts.push(material?.name ?? '', material?.kind === 'flor' ? material?.family ?? '' : '');
        if (!material) continue;
        const qty = Number(line.qty);
        if (!/^\d{1,9}(?:\.\d{1,3})?$/.test(line.qty) || !(Number.isFinite(qty) && qty > 0)) continue;
        if (material.id !== line.materialId) continue;
        if (material.active !== true || material.pending === true || material.kind !== 'flor') continue;
        const display = (material.family ?? '').trim() || material.name.trim();
        const key = `f:${normalizeName(display)}`;
        fams.add(key);
        families.set(key, { name: display, count: families.get(key)?.count ?? 0 });
      }
      if (fams.size > 1) fams.add('*mix');
      for (const key of fams) {
        const family = families.get(key) ?? { name: key === '*mix' ? 'Mixtos' : '', count: 0 };
        family.count += 1;
        families.set(key, family);
      }
      const price = pricedSize117(bouquet, size.id, supplies, factors, season);
      const review = price === null;
      if (review) hasReview = true;
      rows.push({
        bouquet,
        size,
        label,
        fams,
        price,
        review,
        search: normalizeName(parts.join(' ')),
        combinedSearch: normalizeName([bouquet.name, label].join(' ')),
      });
    }
  }

  const sought = normalizeName(search);
  let activeFilter = filter;
  const familyKeys = (value: Filter117): string[] =>
    value.kind === 'flower' ? [value.key, ...(value.keys ?? []).filter((key) => key !== value.key)] : [];
  const wantedFamilies = familyKeys(activeFilter);
  if (rows.length === 0) activeFilter = { kind: 'all' };
  else if (activeFilter.kind === 'flower' && !wantedFamilies.some((key) => families.has(key))) activeFilter = { kind: 'all' };
  else if (activeFilter.kind === 'review' && !hasReview) activeFilter = { kind: 'all' };
  const wantedActive = familyKeys(activeFilter);

  const cards: Card[] = [];
  for (const row of rows) {
    const { bouquet, size } = row;
    if (activeFilter.kind === 'favorites' && bouquet.favorite !== true) continue;
    if (activeFilter.kind === 'review' && !row.review) continue;
    if (!matchesSizeSearch117(row.search, row.combinedSearch, sought)) {
      continue;
    }
    if (activeFilter.kind === 'flower' && !wantedActive.some((key) => row.fams.has(key))) continue;

    cards.push({
      id: bouquet.id,
      sizeId: size.id,
      label: row.label,
      minimumCents: row.price === null ? null : row.price.priceCents,
      review: row.review,
    });
  }

  return { families: sortedFamilies117(families), cards, filter: activeFilter, hasReview };
}

export function catalog117(
  bouquets: readonly Bouquet117[],
  supplies: Map<string, Supply117>,
  factors: Factor[],
  season: boolean,
  filter: Filter117,
  search: string,
  options?: CatalogOptions117,
): Catalog {
  if (perSizeOption117(options)) {
    return catalogPerSize117(bouquets, supplies, factors, season, filter, search);
  }
  const families = new Map<string, Family>();
  const rows: Row[] = [];
  let hasReview = false;

  for (const bouquet of bouquets) {
    const sizes = visibleSizes118(bouquet);
    if (!bouquet.active || sizes.length === 0) continue;
    const sizeInfos: SizeInfo[] = [];
    const bouquetFams = new Set<string>();

    for (const size of sizes) {
      const label = sizeLabel117(size);
      const parts: string[] = [bouquet.name, bouquet.group ?? '', label];
      const fams = new Set<string>();
      for (const line of size.recipe) {
        const material = supplies.get(line.materialId);
        parts.push(material?.name ?? '', material?.kind === 'flor' ? material?.family ?? '' : '');
        if (!material) continue;
        const qty = Number(line.qty);
        if (!/^\d{1,9}(?:\.\d{1,3})?$/.test(line.qty) || !(Number.isFinite(qty) && qty > 0)) continue;
        if (material.id !== line.materialId) continue;
        if (material.active !== true || material.pending === true || material.kind !== 'flor') continue;
        const display = (material.family ?? '').trim() || material.name.trim();
        const key = `f:${normalizeName(display)}`;
        fams.add(key);
        families.set(key, { name: display, count: families.get(key)?.count ?? 0 });
      }
      if (fams.size > 1) fams.add('*mix');
      for (const key of fams) bouquetFams.add(key);
      sizeInfos.push({
        size,
        fams,
        price: pricedSize117(bouquet, size.id, supplies, factors, season),
        search: normalizeName(parts.join(' ')),
        combinedSearch: normalizeName([bouquet.name, label].join(' ')),
      });
    }

    for (const key of bouquetFams) {
      const family = families.get(key) ?? { name: key === '*mix' ? 'Mixtos' : '', count: 0 };
      family.count += 1;
      families.set(key, family);
    }
    const review = sizeInfos.some((info) => info.price === null);
    if (review) hasReview = true;
    rows.push({ bouquet, sizes: sizeInfos, review });
  }

  const sought = normalizeName(search);
  let activeFilter = filter;
  const familyKeys = (value: Filter117): string[] =>
    value.kind === 'flower' ? [value.key, ...(value.keys ?? []).filter((key) => key !== value.key)] : [];
  const wantedFamilies = familyKeys(activeFilter);
  if (rows.length === 0) activeFilter = { kind: 'all' };
  else if (activeFilter.kind === 'flower' && !wantedFamilies.some((key) => families.has(key))) activeFilter = { kind: 'all' };
  else if (activeFilter.kind === 'review' && !hasReview) activeFilter = { kind: 'all' };
  const wantedActive = familyKeys(activeFilter);

  const cards: Card[] = [];
  for (const row of rows) {
    const { bouquet } = row;
    if (activeFilter.kind === 'favorites' && bouquet.favorite !== true) continue;

    const eligible = row.sizes.filter(
      (info) =>
        (wantedActive.length === 0 || wantedActive.some((key) => info.fams.has(key))) &&
        matchesSizeSearch117(info.search, info.combinedSearch, sought),
    );
    if (eligible.length === 0) continue;

    const review = groupedReview117(row, eligible, sought);
    if (activeFilter.kind === 'review' && !review) continue;

    const preferred =
      sought !== ''
        ? eligible.find((info) =>
            searchTokensMatch117(info.combinedSearch, sought),
          )
        : undefined;
    const selected = preferred ?? eligible[0];
    if (!selected) continue;

    const minimumCents = groupedMinimumCents117(eligible, review);
    cards.push({ id: bouquet.id, sizeId: selected.size.id, minimumCents, review });
  }

  return { families: sortedFamilies117(families), cards, filter: activeFilter, hasReview };
}
