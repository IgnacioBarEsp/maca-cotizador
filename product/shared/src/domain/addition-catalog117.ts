import type { Fields } from '../protocol/types';
import type { Extra545, Ingredient545 } from './additions117';
import * as pricing from './workshop-pricing';
import { SETTING_ID, SEED_SETTINGS } from './seed';
import { pricedSize117, fromModel117, type Supply117 } from './bouquet-size117';
import { normalizeName, type Model } from './catalog';

type Raw = Record<string, unknown>;
type Rec = { deleted: boolean; fields: Fields } | null;
type Getter = (entity: 'material' | 'model' | 'setting', id: string) => Promise<Rec>;
type Supply = Supply117 & { seasonActive117: boolean };

const raw = (fields: Fields): Raw => fields as unknown as Raw;
const list = (v: unknown): unknown[] => {
  const x = typeof v === 'string' ? JSON.parse(v) as unknown : v;
  if (x === undefined || x === null) return [];
  if (!Array.isArray(x)) throw new Error('array');
  return x;
};
const str = (v: unknown): string => {
  if (typeof v !== 'string') throw new Error('string');
  return v;
};
const optStr = (v: unknown): string | undefined =>
  v === undefined || v === null ? undefined : str(v);
const num = (v: unknown, d?: number): number => {
  if (v === undefined && d !== undefined) return d;
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('number');
  return v;
};

function supplyFrom(id: string, f: Fields, day: string): Supply {
  const r = raw(f);
  const until = optStr(r.seasonUntil117);
  const family = optStr(r.family);
  const cost = optStr(r.costChecked117);
  const s: Supply = {
    id,
    name: str(r.name),
    kind: str(r.kind),
    synonyms: list(r.synonyms) as unknown as string[],
    recipeUnit: str(r.recipeUnit),
    packagePriceCents: num(r.packagePriceCents),
    unitsPerPackage: num(r.unitsPerPackage, 1),
    seasonPriceCents: typeof r.seasonPriceCents === 'number' ? r.seasonPriceCents : null,
    applyFactor: r.applyFactor !== false,
    active: r.active !== false,
    seasonActive117: until !== undefined && until >= day,
    ...(family !== undefined ? { family } : {}),
    ...(until !== undefined ? { seasonUntil117: until } : {}),
    ...(cost !== undefined ? { costChecked117: cost } : {}),
    ...(r.presentations !== undefined
      ? { presentations: list(r.presentations) as unknown as NonNullable<Supply['presentations']> }
      : {}),
    ...(r.colors !== undefined
      ? { colors: list(r.colors) as unknown as NonNullable<Supply['colors']> }
      : {}),
  };
  if (!s.active) throw new Error('inactive');
  return s;
}

function modelFrom(id: string, f: Fields): Model {
  const r = raw(f);
  if (r.active === false) throw new Error('inactive');
  const sizeName = optStr(r.sizeName);
  return {
    id,
    name: str(r.name),
    recipe: list(r.recipe) as unknown as Model['recipe'],
    variants: list(r.variants) as unknown as Model['variants'],
    active: true,
    ...(sizeName !== undefined ? { sizeName } : {}),
  };
}

type PresentationFields545 = Pick<Ingredient545, 'presentationId' | 'presentationLabel'>;

/**
 * Strict effective presentation identity for new extras: the ID is the key, and it may be
 * null only when the catalog recipe has no presentation. The label is optional, but when
 * present it must match the catalog label.
 */
export function sameEffectivePresentation545(
  snapshot: PresentationFields545,
  current: PresentationFields545,
): boolean {
  const idOf = (line: PresentationFields545): string | null | undefined => {
    const value: unknown = line.presentationId;
    if (value === undefined || value === null) return null;
    if (typeof value !== 'string' || value.length === 0 || value.includes('|')) return undefined;
    return value;
  };
  const snapshotId = idOf(snapshot);
  const currentId = idOf(current);
  if (snapshotId === undefined || currentId === undefined || snapshotId !== currentId) return false;
  if (snapshotId === null) return snapshot.presentationLabel === undefined;
  if (snapshot.presentationLabel === undefined) return true;
  return (
    typeof snapshot.presentationLabel === 'string' &&
    snapshot.presentationLabel.length > 0 &&
    snapshot.presentationLabel === current.presentationLabel
  );
}

export async function validExtrasCatalog545(
  extras: readonly Extra545[],
  get: Getter,
  day: string,
): Promise<boolean> {
  try {
    if (!Array.isArray(extras) || typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
    const cache = new Map<string, Promise<Rec>>();
    let reads = 0;
    const read = (entity: 'material' | 'model' | 'setting', id: string): Promise<Rec> => {
      const key = `${entity}\u0000${id}`;
      const hit = cache.get(key);
      if (hit) return hit;
      if (++reads > 80) return Promise.reject(new Error('reads'));
      const p = Promise.resolve().then(() => get(entity, id));
      cache.set(key, p);
      return p;
    };
    const materials = new Map<string, Supply>();
    const loadMaterial = async (id: string): Promise<Supply> => {
      const hit = materials.get(id);
      if (hit) return hit;
      const rec = await read('material', id);
      if (!rec || rec.deleted) throw new Error('material');
      const s = supplyFrom(id, rec.fields, day);
      materials.set(id, s);
      return s;
    };
    let factors: ReturnType<typeof pricing.resolveFactors> | null = null;
    const getFactors = async () => {
      if (factors) return factors;
      const setting = await read('setting', SETTING_ID);
      const fields = setting && !setting.deleted ? setting.fields : SEED_SETTINGS;
      const prices = list(fields.factors) as pricing.WorkshopPrice[]; const stored = { prices: pricing.isPricingMode(fields.pricingMode) ? prices : pricing.initializePrices(prices) };
      const p = {
        mode: pricing.DEFAULT_PRICING_MODE,
        prices: pricing.normalizeHistoricalPriceLabels(stored.prices),
      };
      const f = pricing.resolveFactors(p);
      if (!f || f.length === 0) throw new Error('factors');
      factors = f;
      return f;
    };

    for (const extra of extras) {
      if (!extra || typeof extra !== 'object') return false;
      if (extra.kind === 'same') continue;
      if (extra.kind === 'detail') {
        if (extra.materialId === null) continue;
        if (typeof extra.materialId !== 'string' || extra.materialId.length === 0) return false;
        const s = await loadMaterial(extra.materialId);
        if (s.applyFactor !== false || s.recipeUnit !== extra.unit) return false;
        if (normalizeName(s.name) !== normalizeName(extra.name)) return false;
        continue;
      }
      if (extra.kind !== 'model') return false;
      if (typeof extra.id !== 'string' || extra.id.length === 0 || !Array.isArray(extra.lines)) return false;
      if (typeof extra.name !== 'string' || typeof extra.size !== 'string' ||
        typeof extra.price !== 'number' || !Number.isSafeInteger(extra.price)) return false;
      const rec = await read('model', extra.id);
      if (!rec || rec.deleted) return false;
      const model = modelFrom(extra.id, rec.fields);
      if (model.name !== extra.name) return false;
      const bouquet = fromModel117(model);
      const base = bouquet.sizes[0];
      if (!base || base.label !== extra.size) return false;
      const supplies = new Map<string, Supply117>();
      for (const line of extra.lines) {
        if (!line || typeof line !== 'object' ||
          typeof line.materialId !== 'string' || line.materialId.length === 0) return false;
        supplies.set(line.materialId, await loadMaterial(line.materialId));
      }
      const quoted = pricedSize117(bouquet, null, supplies, await getFactors(), false);
      if (!quoted || quoted.priceCents !== extra.price ||
        quoted.lines.length !== extra.lines.length || quoted.lines.length === 0) return false;
      for (let i = 0; i < quoted.lines.length; i++) {
        const q = quoted.lines[i];
        const e = extra.lines[i];
        if (!q || !e) return false;
        if(q.presentationMissing) return false;
        if (q.materialId !== e.materialId || q.name !== e.name || q.recipeUnit !== e.recipeUnit ||
          q.qty !== e.qty || q.measure !== e.measure ||
          q.unitsPerPackage !== e.unitsPerPackage) return false;
        if (!sameEffectivePresentation545(e, q)) return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}
