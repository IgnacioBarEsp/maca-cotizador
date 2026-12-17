import type { Factor } from './pricing';
import type { Supply117, Bouquet117, Size117 } from './bouquet-size117';
import { pricedSize117 } from './bouquet-size117';
import { normalizeName } from './catalog';

export type Filter117 = { kind: 'all' | 'favorites' | 'review' } | { kind: 'flower'; key: string };
type Price = ReturnType<typeof pricedSize117>;
type SizeInfo = { size: Size117; fams: Set<string>; price: Price };
type Row = { bouquet: Bouquet117; sizes: SizeInfo[]; review: boolean; search: string };
type Family = { name: string; count: number };
type Card = { id: string; sizeId: string | null; minimumCents: number | null; review: boolean };
type Catalog = { families: { key: string; name: string; count: number }[]; cards: Card[]; filter: Filter117; hasReview: boolean };


export function catalog117(bouquets: readonly Bouquet117[], supplies: Map<string, Supply117>, factors: Factor[], season: boolean, filter: Filter117, search: string): Catalog {
  const families = new Map<string, Family>();
  const rows: Row[] = [];
  let hasReview = false;

  for (const bouquet of bouquets) {
    if (!bouquet.active || bouquet.sizes.length === 0) continue;
    const parts: string[] = [bouquet.name, bouquet.group ?? ''];
    const sizeInfos: SizeInfo[] = [];
    const bouquetFams = new Set<string>();

    for (const size of bouquet.sizes) {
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
      sizeInfos.push({ size, fams, price: pricedSize117(bouquet, size.id, supplies, factors, season) });
    }

    for (const key of bouquetFams) {
      const family = families.get(key) ?? { name: key === '*mix' ? 'Mixtos' : '', count: 0 };
      family.count += 1;
      families.set(key, family);
    }
    const review = sizeInfos.some((info) => info.price === null);
    if (review) hasReview = true;
    rows.push({ bouquet, sizes: sizeInfos, review, search: normalizeName(parts.join(' ')) });
  }

  const sought = normalizeName(search);
  let activeFilter = filter;
  if (rows.length === 0) activeFilter = { kind: 'all' };
  else if (activeFilter.kind === 'flower' && !families.has(activeFilter.key)) activeFilter = { kind: 'all' };
  else if (activeFilter.kind === 'review' && !hasReview) activeFilter = { kind: 'all' };

  const cards: Card[] = [];
  for (const row of rows) {
    const { bouquet } = row;
    if (activeFilter.kind === 'favorites' && bouquet.favorite !== true) continue;
    if (activeFilter.kind === 'review' && !row.review) continue;
    if (sought !== '' && !row.search.includes(sought)) continue;

    const flowerKey = activeFilter.kind === 'flower' ? activeFilter.key : null;
    const selected = flowerKey === null ? row.sizes[0] : row.sizes.find((info) => info.fams.has(flowerKey));
    if (!selected) continue;

    let minimumCents: number | null = null;
    if (!row.review) {
      let minimum = Infinity;
      for (const info of row.sizes) {
        if ((flowerKey === null || info.fams.has(flowerKey)) && info.price !== null && info.price.priceCents < minimum) minimum = info.price.priceCents;
      }
      minimumCents = Number.isFinite(minimum) ? minimum : null;
    }
    cards.push({ id: bouquet.id, sizeId: selected.size.id, minimumCents, review: row.review });
  }

  const familyList = Array.from(families, ([key, value]) => ({ key, name: value.name, count: value.count }));
  familyList.sort((a, b) => {
    const am = a.key === '*mix' ? 0 : 1;
    const bm = b.key === '*mix' ? 0 : 1;
    if (am !== bm) return am - bm;
    return b.count - a.count || a.name.localeCompare(b.name, 'es');
  });
  return { families: familyList, cards, filter: activeFilter, hasReview };
}
