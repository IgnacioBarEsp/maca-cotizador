// Public data of Mi página (#565, design «Vía de publicación»). Builds the read-only response of
// GET /api/v1/public/page field by field from a whitelist: it never forwards a record. No cost, recipe, material,
// factor, note, client, order, quote, account or reference photo key can reach it.

import { modelCostUnreviewed117, publishesPrice117, type CostReview117 } from './page-prices117';
import {
  BASE_SIZE_ID_117,
  NOSOTRAS_SLOTS_117,
  checkPagePosts117,
  checkSettingPage117,
  isPageImageKey117,
  modelPageDecidesVisibility117,
  readModelPage117,
  readPagePosts117,
  readSettingPage117,
  type NosotrasSlot117,
  type PagePost117,
  type PagePostKind117,
} from './page117';
import {
  explicitlyPublishedBouquets118,
  readPageMeta118,
  resolveFeaturedReview118,
  reviewMeta118For,
  type PageReviewMeta118,
  type PageReviewSource118,
} from './sidecars118';
import type { Fields } from '../protocol/types';

export const PUBLIC_PAGE_VERSION_117 = 1;
/** Validated capability: `published.bouquets` comes from the explicit v1.18 lateral marker. */
export const PUBLIC_PAGE_CAPABILITY_BOUQUETS_V118 = 'bouquets-explicit-v118';
export const PUBLIC_PAGE_CAPABILITIES_118 = [PUBLIC_PAGE_CAPABILITY_BOUQUETS_V118] as const;

export interface PublicSize117 {
  label: string;
  cents: number;
}

export interface PublicBouquet117 {
  /** Record id of the bouquet in the app: opaque, used to match the showcase. */
  id: string;
  /** `id` of the bouquet in the landing's ramos.json, when the florist linked it. */
  slug?: string;
  name: string;
  description?: string;
  technique?: string;
  photoKey?: string;
  glb?: string;
  /** Only with prices on and an authorized, unpaused copy: «Desde» is the lowest size. */
  prices?: { fromCents: number; sizes: PublicSize117[] };
}

export interface PublicReview117 {
  key: string;
  alt: string;
  /** Present only when the v1.18 lateral pageMeta118 exists: stable review id and bounded presentation metadata. */
  id?: string;
  source?: PageReviewSource118;
  quote?: string;
  tag?: string;
  background?: string;
}

export interface PublicPost117 {
  id: string;
  kind: PagePostKind117;
  title: string;
  text?: string;
  date: string;
  photoKey?: string;
  url?: string;
}

/**
 * Canonical, backward-compatible signal of the groups the florist saved, including a group left intentionally empty
 * after hiding or removing its last item. It is only four booleans: never hidden ids, names, keys or any other data.
 */
export interface PublicPagePublished117 {
  bouquets: boolean;
  reviews: boolean;
  blog: boolean;
  redes: boolean;
}

export interface PublicPage117 {
  version: typeof PUBLIC_PAGE_VERSION_117;
  /** Additive capability marker for the new landing reader; old readers ignore it. */
  capabilities: typeof PUBLIC_PAGE_CAPABILITIES_118;
  published: PublicPagePublished117;
  bouquets: PublicBouquet117[];
  /** Bouquet id that opens the 3D showcase, or null: the landing keeps its packaged showcase. */
  showcase: string | null;
  nosotras: Partial<Record<NosotrasSlot117, string>>;
  reviews: PublicReview117[];
  /** Present only when a valid lateral pageMeta118 exists and names a visible canonical review. */
  featuredReviewId?: string;
  posts: PublicPost117[];
}

/** A live record (not deleted) as the server reads it. */
export interface PageRecord117 {
  id: string;
  fields: Record<string, unknown>;
}

export interface PublicPageInput117 {
  /** Live bouquets in the order of Ramos y precios. */
  models: readonly PageRecord117[];
  /** Fields of the setting record, or null. */
  setting: Record<string, unknown> | null;
  /** Live materials by id, only for the cost review. */
  materials: ReadonlyMap<string, CostReview117>;
  /** Keys that a quote or an order lists in imageKeys: never published. */
  blockedKeys: ReadonlySet<string>;
  /** Fields of the live lateral pageMeta118/global record, when it exists. */
  pageMeta?: Fields | null;
  now: string;
}

const str = (value: unknown, max: number): string | undefined =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= max ? value : undefined;

const parseList = (value: unknown): unknown[] => {
  if (typeof value !== 'string') return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A bouquet can be published only while active and outside the Papelera (#555), whatever page117 says. */
export function publishableModel117(fields: Record<string, unknown>): boolean {
  return fields.active === true && (fields.binnedAt117 === undefined || fields.binnedAt117 === null);
}

/** Every material id a bouquet uses: its recipe, the recipes of its sizes and their alternatives. */
export function modelMaterialIds117(fields: Record<string, unknown>): string[] {
  const ids = new Set<string>();
  const addLines = (lines: unknown[]) => {
    for (const line of lines) {
      if (!isObject(line)) continue;
      if (typeof line.materialId === 'string') ids.add(line.materialId);
      if (Array.isArray(line.alternatives)) for (const alt of line.alternatives) if (typeof alt === 'string') ids.add(alt);
    }
  };
  addLines(parseList(fields.recipe));
  for (const variant of parseList(fields.variants)) {
    if (isObject(variant) && Array.isArray(variant.recipe117)) addLines(variant.recipe117);
  }
  return [...ids];
}

/** Sizes of a bouquet in order, with their public label: its own recipe first, then its variants. */
export function modelSizes117(fields: Record<string, unknown>): { id: string; label: string }[] {
  const sizes = [{ id: BASE_SIZE_ID_117, label: str(fields.sizeName, 120) ?? 'Ramo' }];
  for (const variant of parseList(fields.variants)) {
    if (isObject(variant) && typeof variant.id === 'string' && variant.id !== BASE_SIZE_ID_117) {
      const label = str(variant.label, 120);
      if (label !== undefined) sizes.push({ id: variant.id, label });
    }
  }
  return sizes;
}

/**
 * The 3D showcase: the featured bouquet if it is published with a model; otherwise the first published bouquet with
 * a model, in the order given; otherwise null.
 */
export function resolveShowcase117(
  bouquets: readonly { id: string; glb?: string }[],
  featuredModelId: string | undefined,
): string | null {
  const withModel = bouquets.filter((bouquet) => bouquet.glb !== undefined);
  return withModel.find((bouquet) => bouquet.id === featuredModelId)?.id ?? withModel[0]?.id ?? null;
}

/** Row of «Vitrina 3D»: «Abre con <ramo>» or «Elige un ramo visible». */
export function showcaseRowLabel117(name: string | null): string {
  return name === null ? 'Elige un ramo visible' : `Abre con ${name}`;
}

export function buildPublicPage117(input: PublicPageInput117): PublicPage117 {
  const page = readSettingPage117(input.setting?.page117);
  const posts = readPagePosts117(input.setting?.pagePosts117);
  const okKey = (key: unknown): key is string => isPageImageKey117(key) && !input.blockedKeys.has(key);

  const rawSettingPage = input.setting?.page117;
  const settingPage = typeof rawSettingPage === 'string' && checkSettingPage117(rawSettingPage) === null
    ? (JSON.parse(rawSettingPage) as Record<string, unknown>)
    : null;
  const rawPosts = input.setting?.pagePosts117;
  const savedPosts = typeof rawPosts === 'string' && checkPagePosts117(rawPosts) === null
    ? (JSON.parse(rawPosts) as PagePost117[])
    : null;
  // p5 legacy reading: used for any key absent from the durable setting marker, so old records keep their behavior.
  const legacyPublished = {
    // A valid legacy page117 (no `draft: true`) on any live bouquet means Ramos y precios was saved. A media draft does
    // not decide visibility. With no published legacy bouquet the durable explicit v1.18 marker is still absent, so
    // the landing keeps its packaged catalog instead of going empty by default (E-650, #653 F21).
    bouquets: input.models.some((model) => modelPageDecidesVisibility117(model.fields.page117)),
    // Only an explicit reviews list counts: saving prices alone does not make the packaged reviews disappear.
    reviews: settingPage !== null && Object.hasOwn(settingPage, 'reviews'),
    // A saved list made both groups authoritative on p5; new saves write separate blog and redes markers.
    blog: savedPosts !== null,
    redes: savedPosts !== null,
  };
  const marker = page.published;

  const published = input.models
    .filter((model) => model.id.length > 0 && publishableModel117(model.fields))
    .map((model) => ({ model, page: readModelPage117(model.fields.page117) }))
    .filter((entry) => entry.page?.visible === true && entry.page.draft !== true);

  const hasUnreviewedCost = (fields: Record<string, unknown>) =>
    modelCostUnreviewed117(fields, input.materials, input.now);
  // With prices off nothing is published, so the materials are not even looked at.
  const unreviewed = new Map(published.map((entry) => [entry.model.id, page.prices !== 'off' && hasUnreviewedCost(entry.model.fields)]));
  const anyVisibleUnreviewed = [...unreviewed.values()].some(Boolean);

  const bouquets: PublicBouquet117[] = [];
  for (const { model, page: modelPage } of published) {
    const fields = model.fields;
    const name = str(fields.name, 120);
    if (name === undefined || modelPage === null) continue;
    const bouquet: PublicBouquet117 = { id: model.id, name };
    if (modelPage.slug !== undefined) bouquet.slug = modelPage.slug;
    const description = str(fields.description, 500);
    if (description !== undefined) bouquet.description = description;
    const technique = str(fields.technique, 120);
    if (technique !== undefined) bouquet.technique = technique;
    if (okKey(fields.photoKey)) bouquet.photoKey = fields.photoKey;
    if (modelPage.glb !== undefined) bouquet.glb = modelPage.glb;
    const row = { id: model.id, visible: true, costUnreviewed: unreviewed.get(model.id) === true, ...(modelPage.price ? { price: modelPage.price } : {}) };
    const completePrice = modelPage.price !== undefined
      && (page.priceDecision !== undefined || modelPage.price.generation === undefined);
    if (completePrice && publishesPrice117(page.prices, row, anyVisibleUnreviewed, page.priceDecision)) {
      const sizes = modelSizes117(fields)
        .filter((size) => Object.hasOwn(modelPage.price!.sizes, size.id))
        .map((size) => ({ label: size.label, cents: modelPage.price!.sizes[size.id]! }));
      if (sizes.length > 0) bouquet.prices = { fromCents: Math.min(...sizes.map((size) => size.cents)), sizes };
    }
    bouquets.push(bouquet);
  }

  const meta = readPageMeta118(input.pageMeta);
  // Legacy v1.17 already writes `page117.published`, so `published.bouquets` alone cannot tell an explicit v1.18
  // empty group from a legacy hidden row. Only the lateral v1.18 marker makes the group authoritative when empty;
  // without it, a legacy group with at least one visible bouquet publishes those and an empty legacy group falls
  // back to the landing package.
  const publishedGroups: PublicPagePublished117 = {
    bouquets: explicitlyPublishedBouquets118(meta) ? true : (legacyPublished.bouquets && bouquets.length > 0),
    reviews: marker?.reviews ?? legacyPublished.reviews,
    blog: marker?.blog ?? legacyPublished.blog,
    redes: marker?.redes ?? legacyPublished.redes,
  };

  const nosotras: Partial<Record<NosotrasSlot117, string>> = {};
  for (const slot of NOSOTRAS_SLOTS_117) {
    const key = page.nosotras?.[slot];
    if (okKey(key)) nosotras[slot] = key;
  }

  const visibleReviews = (page.reviews ?? []).filter((review) => review.visible && okKey(review.key));
  const publicReviews: PublicReview117[] = visibleReviews.map((review) => {
    const entry: PublicReview117 = { key: review.key, alt: review.alt };
    if (meta === null) return entry;
    entry.id = review.id;
    const extra: PageReviewMeta118 | undefined = reviewMeta118For(review, meta);
    if (extra?.source !== undefined) entry.source = extra.source;
    if (extra?.quote !== undefined) entry.quote = extra.quote;
    if (extra?.tag !== undefined) entry.tag = extra.tag;
    if (extra?.background !== undefined) entry.background = extra.background;
    return entry;
  });
  const featuredReviewId = meta === null
    ? null
    : resolveFeaturedReview118(
        (page.reviews ?? []).filter((review) => okKey(review.key)),
        meta,
      );

  const publicPosts: PublicPost117[] = posts
    .filter((post) => post.visible)
    .map((post) => {
      const entry: PublicPost117 = { id: post.id, kind: post.kind, title: post.title, date: post.date };
      if (post.text !== undefined) entry.text = post.text;
      if (okKey(post.photoKey)) entry.photoKey = post.photoKey;
      if (post.kind === 'red' && post.url !== undefined) entry.url = post.url;
      return entry;
    });

  return {
    version: PUBLIC_PAGE_VERSION_117,
    capabilities: PUBLIC_PAGE_CAPABILITIES_118,
    published: publishedGroups,
    bouquets,
    showcase: resolveShowcase117(bouquets, page.featuredModelId),
    nosotras,
    reviews: publicReviews,
    ...(featuredReviewId === null ? {} : { featuredReviewId }),
    posts: publicPosts,
  };
}

/** Image keys that the public image route may serve: exactly the keys in this response. */
export function publicPageImageKeys117(page: PublicPage117): Set<string> {
  const keys = new Set<string>();
  for (const bouquet of page.bouquets) if (bouquet.photoKey !== undefined) keys.add(bouquet.photoKey);
  for (const key of Object.values(page.nosotras)) if (key !== undefined) keys.add(key);
  for (const review of page.reviews) keys.add(review.key);
  for (const post of page.posts) if (post.photoKey !== undefined) keys.add(post.photoKey);
  return keys;
}

/**
 * Keys the page would publish before the reference photo check: the server asks D1 which of them a quote or an order
 * lists, and builds again with those blocked.
 */
export function candidatePageImageKeys117(input: Omit<PublicPageInput117, 'blockedKeys'>): string[] {
  return [...publicPageImageKeys117(buildPublicPage117({ ...input, blockedKeys: new Set() }))];
}
