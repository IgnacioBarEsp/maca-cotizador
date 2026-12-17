import { describe, expect, it } from 'vitest';

type MediaGrant = { readonly file: string; readonly expiresAt: number };
type PriceGrant = { readonly cents: number; readonly expiresAt: number };
type BouquetGrant = { readonly photo: MediaGrant; readonly glb?: MediaGrant; readonly price?: PriceGrant };
type Grants = Readonly<Record<string, BouquetGrant>>;
type PublicBouquet = {
  readonly id: string; readonly name: string; readonly description: string; readonly photo: string;
  readonly priceCents?: number; readonly glb?: string;
};
type Draft = { -readonly [K in keyof PublicBouquet]: PublicBouquet[K] };
type Preview = { readonly baseRevision: number; readonly items: readonly PublicBouquet[] };
type State = { readonly revision: number; readonly items: readonly PublicBouquet[] };

const PUBLIC_KEYS = new Set(['id', 'name', 'description', 'photo', 'priceCents', 'glb']);
const ID_RE = /^bq_[a-f0-9]{10}$/;
const JPG_RE = /^[a-z0-9][a-z0-9_-]{0,30}\.jpg$/;
const GLB_RE = /^[a-z0-9][a-z0-9_-]{0,30}\.glb$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function isNonNegativeSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}
function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`invalid ${field}`);
  return value;
}
function freezeItems(items: readonly PublicBouquet[]): readonly PublicBouquet[] {
  return Object.freeze(items.map((item) => Object.freeze({ ...item })));
}
function sameItem(a: PublicBouquet, b: PublicBouquet | undefined): boolean {
  return b !== undefined && a.id === b.id && a.name === b.name && a.description === b.description &&
    a.photo === b.photo && a.priceCents === b.priceCents && a.glb === b.glb;
}
function assertAllowed(item: PublicBouquet, grants: Grants, now: number): void {
  if (!isNonNegativeSafeInteger(now)) throw new Error('invalid now');
  const grant = grants[item.id];
  if (grant === undefined) throw new Error('forbidden bouquet');
  const photo = grant.photo;
  const photoExpiresAt = photo.expiresAt;
  if (!isNonNegativeSafeInteger(photoExpiresAt) || photo.file !== item.photo || photoExpiresAt <= now) throw new Error('forbidden photo');
  if (item.glb !== undefined) {
    const glb = grant.glb;
    if (glb === undefined) throw new Error('forbidden glb');
    const glbExpiresAt = glb.expiresAt;
    if (!isNonNegativeSafeInteger(glbExpiresAt) || glb.file !== item.glb || glbExpiresAt <= now) throw new Error('forbidden glb');
  }
  const priceCents = item.priceCents;
  if (priceCents !== undefined) {
    const price = grant.price;
    if (price === undefined) throw new Error('forbidden price');
    const grantedCents = price.cents;
    const priceExpiresAt = price.expiresAt;
    if (!isNonNegativeSafeInteger(grantedCents) || grantedCents !== priceCents || !isNonNegativeSafeInteger(priceExpiresAt) || priceExpiresAt <= now) throw new Error('forbidden price');
  }
}
function previewCatalog(raw: readonly unknown[], grants: Grants, now: number, baseRevision: number): Preview {
  if (!isNonNegativeSafeInteger(now)) throw new Error('invalid now');
  if (!isNonNegativeSafeInteger(baseRevision)) throw new Error('invalid revision');
  if (raw.length === 0) throw new Error('empty catalog');
  const seen = new Set<string>();
  const items: PublicBouquet[] = [];
  for (const entry of raw) {
    if (!isRecord(entry)) throw new Error('invalid bouquet');
    if (Object.keys(entry).some((key) => !PUBLIC_KEYS.has(key))) throw new Error('extra field');
    const id = requireString(entry.id, 'id');
    if (!ID_RE.test(id) || seen.has(id)) throw new Error('invalid or duplicate id');
    seen.add(id);
    const item: Draft = {
      id, name: requireString(entry.name, 'name'), description: requireString(entry.description, 'description'),
      photo: requireString(entry.photo, 'photo'),
    };
    if (!JPG_RE.test(item.photo)) throw new Error('invalid photo');
    const priceCents = entry.priceCents;
    if (priceCents !== undefined) {
      if (!isNonNegativeSafeInteger(priceCents)) throw new Error('invalid price');
      item.priceCents = priceCents;
    }
    if (entry.glb !== undefined) {
      const glb = requireString(entry.glb, 'glb');
      if (!GLB_RE.test(glb)) throw new Error('invalid glb');
      item.glb = glb;
    }
    assertAllowed(item, grants, now);
    items.push(item);
  }
  return Object.freeze({ baseRevision, items: freezeItems(items) });
}
function confirmCatalog(
  state: State, preview: Preview, candidate: readonly PublicBouquet[],
  expectedRevision: number, grants: Grants, now: number,
): State {
  if (!isNonNegativeSafeInteger(now)) throw new Error('invalid now');
  if (
    !isNonNegativeSafeInteger(state.revision) || !isNonNegativeSafeInteger(expectedRevision) ||
    !isNonNegativeSafeInteger(preview.baseRevision)
  ) throw new Error('invalid revision');
  if (state.revision !== expectedRevision || preview.baseRevision !== expectedRevision) throw new Error('stale revision');
  if (state.revision >= Number.MAX_SAFE_INTEGER) throw new Error('revision overflow');
  const next = previewCatalog(candidate, grants, now, expectedRevision).items;
  if (next.length !== preview.items.length || !preview.items.every((item, i) => sameItem(item, next[i]))) {
    throw new Error('content changed');
  }
  return Object.freeze({ revision: state.revision + 1, items: next });
}

const idA = 'bq_1a2b3c4d5e';
const idB = 'bq_9f8e7d6c5b';
const now = 1_000;
function rawV1(): Record<string, unknown>[] {
  return [
    { id: idA, name: 'Ramo Aurora', description: 'Sintético', photo: 'aurora-v1.jpg', priceCents: 4500, glb: 'aurora.glb' },
    { id: idB, name: 'Ramo Loto', description: 'Sintético', photo: 'loto-v1.jpg' },
  ];
}
function rawV2(): Record<string, unknown>[] {
  const items = rawV1();
  items[0] = { ...items[0]!, photo: 'aurora-v2.jpg' };
  return items;
}
function grantsV1(): Grants {
  return {
    [idA]: { photo: { file: 'aurora-v1.jpg', expiresAt: 2_000 }, glb: { file: 'aurora.glb', expiresAt: 2_000 }, price: { cents: 4500, expiresAt: 2_000 } },
    [idB]: { photo: { file: 'loto-v1.jpg', expiresAt: 2_000 } },
  };
}
function grantsV2(): Grants {
  const base = grantsV1();
  return { ...base, [idA]: { ...base[idA]!, photo: { file: 'aurora-v2.jpg', expiresAt: 2_000 } } };
}

describe('catálogo público', () => {
  it('proyecta en orden solo campos públicos', () => {
    const g = grantsV1();
    const input = rawV1();
    const preview = previewCatalog(input, g, now, 0);
    expect(preview.items.map((item) => item.id)).toEqual([idA, idB]);
    expect(Object.keys(preview.items[0]!).sort()).toEqual(['description', 'glb', 'id', 'name', 'photo', 'priceCents']);
    expect(Object.isFrozen(preview)).toBe(true);
    expect(Object.isFrozen(preview.items)).toBe(true);
    expect(preview.items.every((item) => Object.isFrozen(item))).toBe(true);
    input.reverse();
    input[0]!.name = 'Mutado';
    expect(preview.items.map((item) => item.id)).toEqual([idA, idB]);
    expect(preview.items[0]!.name).toBe('Ramo Aurora');
    expect(preview.items[1]!.name).toBe('Ramo Loto');
    const first = rawV1()[0]!;
    expect(() => previewCatalog([{ ...first, extra: true }], g, now, 0)).toThrow(/extra field/);
    expect(() => previewCatalog([first, first], g, now, 0)).toThrow(/duplicate/);
    expect(() => previewCatalog([{ ...first, id: 'ramo-1' }], g, now, 0)).toThrow(/id/);
    expect(() => previewCatalog([], g, now, 0)).toThrow(/empty/);
  });

  it('valida precio y medios con permisos vigentes', () => {
    const g = grantsV1();
    const first = rawV1()[0]!;
    expect(() => previewCatalog(rawV1(), g, now, 0)).not.toThrow();
    const onlyA: Grants = { [idA]: g[idA]! };
    expect(() => previewCatalog(rawV1(), onlyA, now, 0)).toThrow(/forbidden bouquet/);
    expect(() => previewCatalog([{ ...first, priceCents: 45.5 }], g, now, 0)).toThrow(/invalid price/);
    expect(() => previewCatalog([{ ...first, priceCents: -1 }], g, now, 0)).toThrow(/invalid price/);
    expect(() => previewCatalog([{ ...first, priceCents: Number.MAX_SAFE_INTEGER + 1 }], g, now, 0)).toThrow(/invalid price/);
    expect(() => previewCatalog([{ ...first, priceCents: 4501 }], g, now, 0)).toThrow(/forbidden price/);
    const expiredPrice: Grants = { ...g, [idA]: { ...g[idA]!, price: { cents: 4500, expiresAt: now } } };
    expect(() => previewCatalog(rawV1(), expiredPrice, now, 0)).toThrow(/forbidden price/);
    expect(() => previewCatalog([{ ...first, photo: 'aurora-v2.jpg' }], g, now, 0)).toThrow(/forbidden photo/);
    const expiredPhoto: Grants = { ...g, [idA]: { ...g[idA]!, photo: { file: 'aurora-v1.jpg', expiresAt: now } } };
    expect(() => previewCatalog(rawV1(), expiredPhoto, now, 0)).toThrow(/forbidden photo/);
    const nanPhoto: Grants = { ...g, [idA]: { ...g[idA]!, photo: { file: 'aurora-v1.jpg', expiresAt: Number.NaN } } };
    expect(() => previewCatalog(rawV1(), nanPhoto, now, 0)).toThrow(/forbidden photo/);
    const infinitePrice: Grants = { ...g, [idA]: { ...g[idA]!, price: { cents: 4500, expiresAt: Number.POSITIVE_INFINITY } } };
    expect(() => previewCatalog(rawV1(), infinitePrice, now, 0)).toThrow(/forbidden price/);
    expect(() => previewCatalog(rawV1(), g, Number.NaN, 0)).toThrow(/invalid now/);
    expect(() => previewCatalog(rawV1(), g, Number.NEGATIVE_INFINITY, 0)).toThrow(/invalid now/);
    expect(() => previewCatalog(rawV1(), g, now, -1)).toThrow(/invalid revision/);
    expect(() => previewCatalog(rawV1(), g, now, Number.MAX_SAFE_INTEGER + 1)).toThrow(/invalid revision/);
    const noGlb: Grants = { ...g, [idA]: { photo: g[idA]!.photo, price: g[idA]!.price } };
    expect(() => previewCatalog(rawV1(), noGlb, now, 0)).toThrow(/forbidden glb/);
    expect(() => previewCatalog([{ ...first, photo: 'dir/aurora-v1.jpg' }], g, now, 0)).toThrow(/invalid photo/);
    expect(() => previewCatalog([{ ...first, glb: 'aurora.glb.txt' }], g, now, 0)).toThrow(/invalid glb/);
  });

  it('confirma la revisión exacta y revierte sin recuperar medios retirados', () => {
    const s0: State = Object.freeze({ revision: 0, items: Object.freeze([]) });
    const g1 = grantsV1();
    const p1 = previewCatalog(rawV1(), g1, now, s0.revision);
    expect(() => confirmCatalog(s0, p1, p1.items, 1, g1, now)).toThrow(/stale revision/);
    const changed = Object.freeze([{ ...p1.items[0]!, name: 'Otro' }, ...p1.items.slice(1)]);
    expect(() => confirmCatalog(s0, p1, changed, 0, g1, now)).toThrow(/content changed/);
    const swapped = Object.freeze([p1.items[1]!, p1.items[0]!]);
    expect(() => confirmCatalog(s0, p1, swapped, 0, g1, now)).toThrow(/content changed/);
    const extra = { ...p1.items[0]!, privateNote: 'x' };
    const leaked: readonly PublicBouquet[] = [extra, ...p1.items.slice(1)];
    expect(() => confirmCatalog(s0, p1, leaked, 0, g1, now)).toThrow(/extra field/);
    const repriced = Object.freeze([{ ...p1.items[0]!, priceCents: 4501 }, ...p1.items.slice(1)]);
    expect(() => confirmCatalog(s0, p1, repriced, 0, g1, now)).toThrow(/forbidden price/);
    const g2: Grants = {
      ...g1,
      [idA]: { ...g1[idA]!, price: { cents: 4501, expiresAt: 2000 } },
    };
    expect(() => confirmCatalog(s0, p1, repriced, 0, g2, now)).toThrow(/content changed/);
    const s1 = confirmCatalog(s0, p1, p1.items, 0, g1, now);
    expect(s1.revision).toBe(1);
    expect(s0.revision).toBe(0);
    expect(() => confirmCatalog(s1, p1, p1.items, 1, g1, now)).toThrow(/stale revision/);
    expect(s1.items).not.toBe(p1.items);
    expect(Object.isFrozen(s1)).toBe(true);
    expect(s1.items.every((item) => Object.isFrozen(item))).toBe(true);
    const p2 = previewCatalog(rawV2(), grantsV2(), now, s1.revision);
    expect(() => confirmCatalog(s1, p2, p2.items, 1, g1, now)).toThrow(/forbidden photo/);
    const s2 = confirmCatalog(s1, p2, p2.items, 1, grantsV2(), now);
    expect(s2.revision).toBe(2);
    expect(s1.items[0]!.photo).toBe('aurora-v1.jpg');
    expect(s2.items[0]!.photo).toBe('aurora-v2.jpg');
    expect(() => confirmCatalog(s2, p2, p2.items, 1, grantsV2(), now)).toThrow(/stale revision/);
    const rollback = previewCatalog(s1.items, g1, now, s2.revision);
    const lost: Grants = { ...g1, [idA]: { ...g1[idA]!, photo: { file: 'aurora-v1.jpg', expiresAt: now } } };
    expect(() => confirmCatalog(s2, rollback, rollback.items, 2, lost, now)).toThrow(/forbidden photo/);
    const s3 = confirmCatalog(s2, rollback, rollback.items, 2, g1, now);
    expect(s3.revision).toBe(3);
    expect(s3.items[0]!.photo).toBe('aurora-v1.jpg');
    expect(() => previewCatalog(s2.items, g1, now, s3.revision)).toThrow(/forbidden photo/);
    const maxRevision = Number.MAX_SAFE_INTEGER;
    const pMax = previewCatalog(rawV1(), g1, now, maxRevision);
    const sMax: State = Object.freeze({ revision: maxRevision, items: pMax.items });
    expect(() => confirmCatalog(sMax, pMax, pMax.items, maxRevision, g1, now)).toThrow(/revision overflow/);
  });
});
