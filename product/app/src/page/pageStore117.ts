// Mi página (#565, tarea 2.3): read and write the optional `page117` and `pagePosts117` fields over the read revision.
// A save reads the latest records first and reapplies list operations (add, update, remove, show/hide by id) on the
// list that won; when both phones changed the same scalar to different values it throws `PageConflictError117` so the
// screen shows both values. Price decisions and validations come from shared `page117.ts` and `page-prices117.ts`.

import {
  PROTOCOL_VERSION,
  changesPage117,
  isProtected,
  type Fields,
  type Operation,
  type PageVisibility117Operation,
} from '../../../shared/src/protocol/types';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import {
  PAGE_META_ENTITY_118,
  SIDECAR_ID_118,
  emptyPageMeta118,
  encodePageMeta118,
  prunePageMeta118,
  readPageMeta118,
  safePageMeta118,
  type PageMeta118,
  type PageReviewMeta118,
} from '../../../shared/src/domain/sidecars118';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import { SETTING_ID } from '../../../shared/src/domain/seed';
import {
  BASE_SIZE_ID_117,
  checkModelPage117,
  checkPagePosts117,
  checkSettingPage117,
  isPageImageKey117,
  readModelPage117,
  readPagePosts117,
  readSettingPage117,
  type AuthorizedPrice117,
  type ModelPage117,
  type PagePost117,
  type PagePostKind117,
  type PagePriceMode117,
  type PagePublished117,
  type PriceDecision117,
  type PageReview117,
  type SettingPage117,
} from '../../../shared/src/domain/page117';
import { modelCostUnreviewed117, type CostReview117, type PriceRow117 } from '../../../shared/src/domain/page-prices117';
import { modelMaterialIds117, modelSizes117, publishableModel117 } from '../../../shared/src/domain/public-page117';
import { fromModel117, pricedSize117, type Supply117 } from '../../../shared/src/domain/bouquet-size117';
import { keepImage } from '../catalog/images';
import { readCatalog, type CatalogDeps } from '../catalog/repository';
import {
  PAGE_STALE_117,
  PageConflictError117,
  PageStaleError117,
  PageValidationError117,
  type PageBouquet117,
  type PageChange117,
  type PageModelFields117,
  type PageModelPatch117,
  type PageSource117,
} from './myPageTypes117';

type Latest117 = {
  source: PageSource117;
  setting: LocalRecord;
  models: Map<string, LocalRecord>;
  metaRecord: LocalRecord | null;
};

type ModelPlan117 = {
  id: string;
  page: ModelPage117;
  name: string;
  description: string;
  photoKey: string | null;
  photos?: ReadonlyMap<string, string>;
  /** First explicit visibility decision: the model update carries the setting marker companion in one op. */
  firstVisibility?: boolean;
  explicitVisible?: boolean;
};

type Plan117 = {
  page?: SettingPage117;
  posts?: PagePost117[];
  models: ModelPlan117[];
  prepared?: ReadonlyMap<string, string>;
  meta?: PageMeta118;
};

type RecordUpdate117 = {
  entity: 'setting' | 'model' | 'pageMeta118';
  id: string;
  patch: Fields;
  missingMessage: string;
  check: (existing: LocalRecord) => void;
  create?: boolean;
};

type Binding117 = {
  store: CatalogDeps['store'];
  engine: CatalogDeps['engine'];
  author: string;
  fingerprint: string;
};

const bindings117 = new WeakMap<PageSource117, Binding117>();
const RETRY_MAX_117 = 3;

class Retry117 extends Error {}

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const clonePage = (page: SettingPage117): SettingPage117 => JSON.parse(JSON.stringify(page)) as SettingPage117;
const clonePosts = (posts: readonly PagePost117[]): PagePost117[] => posts.map((post) => ({ ...post }));
const cloneReview = (review: PageReview117): PageReview117 => ({ ...review });
const cloneModelPage = (page: ModelPage117): ModelPage117 => ({
  ...page,
  ...(page.price !== undefined ? {
    price: {
      sizes: { ...page.price.sizes },
      authorizedAt: page.price.authorizedAt,
      ...(page.price.generation === undefined ? {} : { generation: page.price.generation }),
    },
  } : {}),
});

const sameDecision117 = (a: PriceDecision117 | undefined, b: PriceDecision117 | undefined): boolean => {
  if (a === undefined || b === undefined) return a === b;
  return a.generation === b.generation
    && a.selected.length === b.selected.length
    && a.selected.every((id, index) => id === b.selected[index]);
};

function fingerprint117(source: PageSource117): string {
  return JSON.stringify([
    source.settingRevision,
    source.page,
    source.posts,
    source.meta ?? emptyPageMeta118(),
    source.metaRevision ?? null,
    source.bouquets.map((b) => [
      b.id,
      b.revision,
      b.name,
      b.description,
      b.photoKey,
      b.page,
      b.sizes,
      b.currentSizes,
      b.costUnreviewed,
      b.changedAt ?? null,
    ]),
  ]) ?? '';
}

function ensureLive117(deps: CatalogDeps, current: () => boolean, author: string): void {
  if (!current() || deps.author !== author || author.trim() === '') {
    throw new PageStaleError117();
  }
}

function bind117(source: PageSource117, deps: CatalogDeps, author: string): PageSource117 {
  bindings117.set(source, {
    store: deps.store,
    engine: deps.engine,
    author,
    fingerprint: fingerprint117(source),
  });
  return source;
}

function assertBound117(base: PageSource117, deps: CatalogDeps, author: string): void {
  const binding = bindings117.get(base);
  if (
    binding === undefined ||
    binding.store !== deps.store ||
    binding.engine !== deps.engine ||
    binding.author !== author ||
    author.trim() === ''
  ) {
    throw new PageStaleError117();
  }
  if (fingerprint117(base) !== binding.fingerprint) throw new PageStaleError117();
}

function readLatest117(records: readonly LocalRecord[], now: string): Latest117 {
  const setting = records.find((record) => record.entity === 'setting' && record.id === SETTING_ID && !record.deleted);
  if (!setting) throw new PageValidationError117('No se pudo abrir Mi página.');
  const catalog = readCatalog([...records]);
  const rawModels = new Map<string, LocalRecord>();
  for (const record of records) {
    if (record.entity === 'model' && !record.deleted) rawModels.set(record.id, record);
  }
  const supplies = new Map<string, Supply117>(catalog.materials.map((material) => [material.id, material] as const));
  const settingPage = readSettingPage117(setting.fields.page117);
  const costMaterials = new Map<string, CostReview117>();
  for (const record of records) {
    if (record.entity === 'material' && !record.deleted) {
      costMaterials.set(record.id, record.fields as unknown as CostReview117);
    }
  }

  const bouquets: PageBouquet117[] = [];
  for (const model of catalog.models) {
    const raw = rawModels.get(model.id);
    if (!raw || !publishableModel117(raw.fields)) continue;
    const sizes = modelSizes117(raw.fields);
    const currentSizes: Record<string, number> = {};
    try {
      const bouquet = fromModel117(model);
      for (const size of sizes) {
        const priced = pricedSize117(
          bouquet,
          size.id === BASE_SIZE_ID_117 ? null : size.id,
          supplies,
          catalog.factors,
          false,
        );
        if (priced !== null && Number.isSafeInteger(priced.priceCents) && priced.priceCents > 0) {
          currentSizes[size.id] = priced.priceCents;
        }
      }
    } catch {
      // An unreadable recipe cannot be authorized; it still appears as a row with no current size.
    }
    let page = readModelPage117(raw.fields.page117) ?? { visible: false };
    if (page.price !== undefined) {
      const decision = settingPage.priceDecision;
      const stale = decision === undefined
        ? page.price.generation !== undefined
        : page.price.generation !== decision.generation || !decision.selected.includes(model.id);
      if (stale) {
        page = { ...page };
        delete page.price;
      }
    }
    const costUnreviewed = modelCostUnreviewed117(raw.fields, costMaterials, now);
    bouquets.push({
      id: model.id,
      name: model.name,
      description: model.description ?? '',
      photoKey: model.photoKey,
      page,
      sizes,
      currentSizes,
      costUnreviewed,
      changedAt: null,
      revision: raw.revision,
    });
  }

  const metaRecord = records.find((record) => record.entity === PAGE_META_ENTITY_118 && record.id === SIDECAR_ID_118 && !record.deleted) ?? null;
  const meta = safePageMeta118(metaRecord?.fields);
  const source: PageSource117 = {
    settingRevision: setting.revision,
    page: settingPage,
    posts: readPagePosts117(setting.fields.pagePosts117),
    bouquets,
    meta,
    metaRevision: metaRecord?.revision ?? null,
  };
  return { source, setting, models: rawModels, metaRecord };
}

/** Rows of «Precios «Desde»» in the order of Ramos y precios. */
export function priceRows117(source: PageSource117): PriceRow117[] {
  return source.bouquets.map((b) => ({
    id: b.id,
    name: b.name,
    visible: b.page.visible,
    ...(b.page.price !== undefined ? { price: b.page.price } : {}),
    currentSizes: b.currentSizes,
    costUnreviewed: b.costUnreviewed,
    changedAt: b.changedAt ?? null,
  }));
}

export async function loadPage117(
  deps: CatalogDeps,
  current: () => boolean,
  now = new Date().toISOString(),
): Promise<PageSource117> {
  const author = deps.author;
  ensureLive117(deps, current, author);
  const records = await deps.store.listRecords();
  ensureLive117(deps, current, author);
  const latest = readLatest117(records, now);
  return bind117(latest.source, deps, author);
}

const showVisible = (value: unknown): string => (value === true ? 'Visible' : 'Oculto');
const showPrice = (value: unknown): string => {
  if (value === undefined || value === null) return 'Sin precio';
  if (typeof value === 'object' && 'sizes' in value && value.sizes && typeof value.sizes === 'object') {
    const cents = Object.values(value.sizes as Record<string, unknown>).filter((n): n is number => typeof n === 'number');
    return cents.length > 0 ? `Desde ${Math.min(...cents) / 100}` : 'Autorizado';
  }
  return 'Autorizado';
};
const showText = (value: unknown): string => (value === undefined || value === null || value === '' ? 'Sin dato' : String(value));

/** Applies one scalar and asks the florist when both phones changed it to different values. */
function mergeScalar<T>(
  label: string,
  field: string,
  base: T | undefined,
  latest: T | undefined,
  mine: T | undefined,
  show: (value: T | undefined) => string,
): T | undefined {
  if (same(latest, base)) return mine;
  if (same(mine, base)) return latest;
  if (same(latest, mine)) return latest;
  throw new PageConflictError117({ field, label, theirs: show(latest), mine: show(mine) });
}

function conflict117(label: string, field: string, theirs: string, mine: string): never {
  throw new PageConflictError117({ field, label, theirs, mine });
}

function validatePage117(value: unknown, check: (text: string) => string | null, name: string): string {
  const json = JSON.stringify(value);
  const problem = check(json);
  if (problem !== null) throw new PageValidationError117(`No se pudo guardar Mi página (${name}: ${problem}).`);
  return json;
}

function applyReview117(
  baseList: readonly PageReview117[],
  latestList: readonly PageReview117[],
  change: Extract<PageChange117, { kind: 'review' }>,
): PageReview117[] {
  const list = latestList.map(cloneReview);
  const base = baseList.map(cloneReview);
  const labelOf = (review: PageReview117 | undefined) => review?.alt?.trim() || 'Imagen de reseña';
  const action = change.action;
  if (action === 'add') {
    const review = change.review;
    if (!review) throw new PageValidationError117('Falta la reseña.');
    const latestItem = list.find((item) => item.id === review.id);
    if (latestItem) {
      if (same(latestItem, review)) return list;
      conflict117(labelOf(review), 'reseña', labelOf(latestItem), labelOf(review));
    }
    return [cloneReview(review), ...list];
  }
  const id = change.id ?? change.review?.id;
  if (!id) throw new PageValidationError117('Falta la reseña.');
  const baseItem = base.find((item) => item.id === id);
  const latestAt = list.findIndex((item) => item.id === id);
  const latestItem = latestAt >= 0 ? list[latestAt] : undefined;
  if (action === 'remove') {
    if (!latestItem) return list;
    if (baseItem && !same(latestItem, baseItem)) {
      conflict117(labelOf(baseItem), 'reseña', labelOf(latestItem), 'Quitada');
    }
    return list.filter((item) => item.id !== id);
  }
  if (action === 'visibility') {
    if (!latestItem) {
      if (baseItem) conflict117(labelOf(baseItem), 'reseña', 'Quitada', baseItem.visible ? 'Oculta' : 'Visible');
      return list;
    }
    const visible = Boolean(change.visible);
    if (baseItem && latestItem.visible !== baseItem.visible && latestItem.visible !== visible) {
      conflict117(labelOf(baseItem), 'reseña', latestItem.visible ? 'Visible' : 'Oculta', visible ? 'Visible' : 'Oculta');
    }
    list[latestAt] = { ...latestItem, visible };
    return list;
  }
  const wanted = change.review;
  if (!wanted) throw new PageValidationError117('Falta la reseña.');
  if (!latestItem) {
    if (baseItem) conflict117(labelOf(baseItem), 'reseña', 'Quitada', labelOf(wanted));
    return [cloneReview(wanted), ...list];
  }
  if (baseItem && !same(latestItem, baseItem) && !same(latestItem, wanted)) {
    conflict117(labelOf(baseItem), 'reseña', labelOf(latestItem), labelOf(wanted));
  }
  if (!baseItem && !same(latestItem, wanted)) {
    conflict117(labelOf(wanted), 'reseña', labelOf(latestItem), labelOf(wanted));
  }
  list[latestAt] = cloneReview(wanted);
  return list;
}

function applyPost117(
  baseList: readonly PagePost117[],
  latestList: readonly PagePost117[],
  change: Extract<PageChange117, { kind: 'post' }>,
): PagePost117[] {
  const list = latestList.map((post) => ({ ...post }));
  const base = baseList.map((post) => ({ ...post }));
  const labelOf = (post: PagePost117 | undefined) => post?.title?.trim() || 'Publicación';
  const action = change.action;
  if (action === 'add') {
    const post = change.post;
    if (!post) throw new PageValidationError117('Falta la publicación.');
    const latestItem = list.find((item) => item.id === post.id);
    if (latestItem) {
      if (same(latestItem, post)) return list;
      conflict117(labelOf(post), 'publicación', labelOf(latestItem), labelOf(post));
    }
    return [{ ...post }, ...list];
  }
  const id = change.id ?? change.post?.id;
  if (!id) throw new PageValidationError117('Falta la publicación.');
  const baseItem = base.find((item) => item.id === id);
  const latestAt = list.findIndex((item) => item.id === id);
  const latestItem = latestAt >= 0 ? list[latestAt] : undefined;
  if (action === 'remove') {
    if (!latestItem) return list;
    if (baseItem && !same(latestItem, baseItem)) {
      conflict117(labelOf(baseItem), 'publicación', labelOf(latestItem), 'Quitada');
    }
    return list.filter((item) => item.id !== id);
  }
  if (action === 'visibility') {
    if (!latestItem) {
      if (baseItem) conflict117(labelOf(baseItem), 'publicación', 'Quitada', baseItem.visible ? 'Oculta' : 'Visible');
      return list;
    }
    const visible = Boolean(change.visible);
    if (baseItem && latestItem.visible !== baseItem.visible && latestItem.visible !== visible) {
      conflict117(labelOf(baseItem), 'publicación', latestItem.visible ? 'Visible' : 'Oculta', visible ? 'Visible' : 'Oculta');
    }
    list[latestAt] = { ...latestItem, visible };
    return list;
  }
  const wanted = change.post;
  if (!wanted) throw new PageValidationError117('Falta la publicación.');
  if (!latestItem) {
    if (baseItem) conflict117(labelOf(baseItem), 'publicación', 'Quitada', labelOf(wanted));
    return [{ ...wanted }, ...list];
  }
  if (baseItem && !same(latestItem, baseItem) && !same(latestItem, wanted)) {
    conflict117(labelOf(baseItem), 'publicación', labelOf(latestItem), labelOf(wanted));
  }
  if (!baseItem && !same(latestItem, wanted)) {
    conflict117(labelOf(wanted), 'publicación', labelOf(latestItem), labelOf(wanted));
  }
  list[latestAt] = { ...wanted };
  return list;
}

function applyPagePatch117(
  name: string,
  basePage: ModelPage117,
  latestPage: ModelPage117,
  patch: PageModelPatch117,
  pageName: string,
): ModelPage117 {
  const next: ModelPage117 = cloneModelPage(latestPage);
  if (Object.hasOwn(patch, 'visible') && patch.visible !== undefined) {
    const value = mergeScalar(
      `Visibilidad de ${name}`,
      `${pageName}:visible`,
      basePage.visible,
      latestPage.visible,
      patch.visible,
      showVisible,
    );
    next.visible = value === true;
    delete next.draft;
  }
  if (Object.hasOwn(patch, 'slug')) {
    const mine = patch.slug === null ? undefined : patch.slug;
    const value = mergeScalar(`Enlace de ${name} en la landing`, `${pageName}:slug`, basePage.slug, latestPage.slug, mine, showText);
    if (value === undefined) delete next.slug;
    else next.slug = value;
  }
  if (Object.hasOwn(patch, 'glb')) {
    const mine = patch.glb === null ? undefined : patch.glb;
    const value = mergeScalar(`3D de ${name}`, `${pageName}:glb`, basePage.glb, latestPage.glb, mine, showText);
    if (value === undefined) delete next.glb;
    else next.glb = value;
  }
  if (Object.hasOwn(patch, 'price')) {
    const mine = patch.price === null ? undefined : patch.price;
    const value = mergeScalar(`Precio de ${name}`, `${pageName}:price`, basePage.price, latestPage.price, mine, showPrice);
    if (value === undefined) delete next.price;
    else {
      next.price = {
        sizes: { ...value.sizes },
        authorizedAt: value.authorizedAt,
        ...(value.generation === undefined ? {} : { generation: value.generation }),
      };
    }
  }
  return next;
}

function cloneDecision117(decision: PriceDecision117): PriceDecision117 {
  return { generation: decision.generation, selected: [...decision.selected] };
}

type PriceState117 = { mode: PagePriceMode117; decision?: PriceDecision117 };

const samePriceState117 = (a: PriceState117, b: PriceState117): boolean =>
  a.mode === b.mode && sameDecision117(a.decision, b.decision);

/** Mode + selection is one scalar decision: a concurrent change asks instead of silently replacing either side. */
function mergePriceState117(base: PriceState117, latest: PriceState117, mine: PriceState117): PriceState117 {
  if (samePriceState117(latest, base)) return mine;
  if (samePriceState117(mine, base)) return latest;
  if (samePriceState117(latest, mine)) return latest;
  const showState = (state: PriceState117): string => state.mode === 'off' || state.decision === undefined
    ? state.mode
    : `${state.mode} (${state.decision.selected.join(', ')})`;
  throw new PageConflictError117({
    field: 'setting:prices',
    label: 'Precios «Desde»',
    theirs: showState(latest),
    mine: showState(mine),
  });
}

function resolvePriceDecision117(change: Extract<PageChange117, { kind: 'prices' }>, latestPage: SettingPage117): PriceDecision117 | undefined {
  if (change.decision !== undefined) return change.decision;
  if (change.mode === 'off') return latestPage.priceDecision;
  const generated = Object.entries(change.prices).flatMap(([id, price]) =>
    price !== null && price.generation !== undefined ? [{ id, generation: price.generation }] : []);
  const generations = new Set(generated.map((entry) => entry.generation));
  if (generations.size === 1) return { generation: [...generations][0]!, selected: generated.map((entry) => entry.id) };
  return undefined;
}

/**
 * Adds only the marks decided by this change. Existing true/false keys and absent keys of other groups stay
 * untouched, so a p5 legacy reading remains effective without being materialized into the marker.
 */
function markPublished117(page: SettingPage117, marks: PagePublished117): SettingPage117 {
  const marker = page.published;
  return {
    ...page,
    published: {
      ...(marker ?? {}),
      ...marks,
    },
  };
}

function postKind117(
  base: PageSource117,
  latest: PageSource117,
  change: Extract<PageChange117, { kind: 'post' }>,
): PagePostKind117 | undefined {
  if (change.post !== undefined) return change.post.kind;
  const id = change.id;
  if (!id) return undefined;
  return latest.posts.find((post) => post.id === id)?.kind ?? base.posts.find((post) => post.id === id)?.kind;
}

function planModelFields117(
  name: string,
  base: { name: string; description: string; photoKey: string | null },
  latest: { name: string; description: string; photoKey: string | null },
  fields: PageModelFields117,
  photos: ReadonlyMap<string, string> | undefined,
): { name: string; description: string; photoKey: string | null; photos?: ReadonlyMap<string, string> } {
  let nextName = latest.name;
  if (Object.hasOwn(fields, 'name') && fields.name !== undefined) {
    const trimmed = fields.name.trim();
    if (trimmed.length === 0 || trimmed.length > 120) throw new PageValidationError117('Escribe el nombre público del ramo.');
    nextName = mergeScalar(
      `Nombre público de ${name}`,
      'model:name',
      base.name,
      latest.name,
      trimmed,
      (v) => (typeof v === 'string' && v.trim() ? v : 'Sin nombre'),
    ) ?? latest.name;
  }
  let nextDescription = latest.description;
  if (Object.hasOwn(fields, 'description')) {
    const mine = (fields.description ?? '').trim();
    if (mine.length > 500) throw new PageValidationError117('La descripción puede tener hasta 500 caracteres.');
    nextDescription = mergeScalar(
      `Descripción pública de ${name}`,
      'model:description',
      base.description,
      latest.description,
      mine,
      (v) => (typeof v === 'string' && v ? v : 'Sin descripción'),
    ) ?? latest.description;
  }
  let nextPhotoKey = latest.photoKey;
  if (Object.hasOwn(fields, 'photoKey')) {
    const mine = fields.photoKey === null ? null : (fields.photoKey ?? null);
    nextPhotoKey = mergeScalar(
      `Foto de ${name}`,
      'model:photoKey',
      base.photoKey,
      latest.photoKey,
      mine,
      (v) => (typeof v === 'string' && v ? 'Con foto' : 'Sin foto'),
    ) ?? latest.photoKey;
  }
  return {
    name: nextName,
    description: nextDescription,
    photoKey: nextPhotoKey,
    ...(photos && photos.size > 0 ? { photos } : {}),
  };
}


const META_FIELD_LABEL_117: Record<'source' | 'quote' | 'tag' | 'background', string> = {
  source: 'Red de la rese?a',
  quote: 'Cita de la rese?a',
  tag: 'Motivo de la rese?a',
  background: 'Fondo de la rese?a',
};

function cloneMeta118(meta: PageMeta118): PageMeta118 {
  return {
    version: 1,
    ...(meta.featuredReviewId === undefined ? {} : { featuredReviewId: meta.featuredReviewId }),
    ...(meta.publishedBouquets === undefined ? {} : { publishedBouquets: meta.publishedBouquets }),
    reviews: meta.reviews.map((entry) => ({ ...entry })),
  };
}

/** Merges one review's lateral metadata field by field so a concurrent phone change asks instead of overwriting. */
function mergeReviewMeta117(
  base: PageReviewMeta118 | undefined,
  latest: PageReviewMeta118 | undefined,
  mine: PageReviewMeta118,
  key: string,
): PageReviewMeta118 {
  const out: PageReviewMeta118 = { id: mine.id, key };
  const show = (value: string | undefined): string => (value === undefined ? 'Sin dato' : value);
  for (const field of ['source', 'quote', 'tag', 'background'] as const) {
    const baseValue = base?.[field];
    const latestValue = latest?.[field];
    const mineValue = mine[field];
    let chosen: string | undefined;
    if (same(latestValue, baseValue)) chosen = mineValue;
    else if (same(mineValue, baseValue)) chosen = latestValue;
    else if (same(mineValue, latestValue)) chosen = mineValue;
    else conflict117(META_FIELD_LABEL_117[field], `pageMeta118:${mine.id}:${field}`, show(latestValue), show(mineValue));
    if (chosen !== undefined) (out as unknown as Record<string, string>)[field] = chosen;
  }
  return out;
}

function planChange117(
  base: PageSource117,
  latest: PageSource117,
  change: PageChange117,
  rawModels: ReadonlyMap<string, LocalRecord>,
): Plan117 {
  const plan: Plan117 = { models: [] };
  if (change.kind === 'review-costs') return plan;
  const basePage = base.page;
  const latestPage = latest.page;

  if (change.kind === 'setting') {
    const nextPage = clonePage(latestPage);
    if (Object.hasOwn(change.patch, 'prices') && change.patch.prices !== undefined) {
      const value = mergeScalar(
        'Precios «Desde»',
        'setting:prices',
        basePage.prices,
        latestPage.prices,
        change.patch.prices,
        (v) => String(v ?? ''),
      );
      nextPage.prices = (value ?? 'off') as PagePriceMode117;
    }
    if (Object.hasOwn(change.patch, 'featuredModelId')) {
      const mine = change.patch.featuredModelId === null ? undefined : change.patch.featuredModelId;
      const value = mergeScalar(
        'Protagonista de la vitrina',
        'setting:featuredModelId',
        basePage.featuredModelId,
        latestPage.featuredModelId,
        mine,
        showText,
      );
      if (value === undefined) delete nextPage.featuredModelId;
      else nextPage.featuredModelId = value;
    }
    plan.page = nextPage;
    return plan;
  }

  if (change.kind === 'prices') {
    const nextPage = clonePage(latestPage);
    const mineDecision = resolvePriceDecision117(change, latestPage);
    const state = mergePriceState117(
      { mode: basePage.prices, ...(basePage.priceDecision === undefined ? {} : { decision: basePage.priceDecision }) },
      { mode: latestPage.prices, ...(latestPage.priceDecision === undefined ? {} : { decision: latestPage.priceDecision }) },
      { mode: change.mode, ...(mineDecision === undefined ? {} : { decision: mineDecision }) },
    );
    nextPage.prices = state.mode as PagePriceMode117;
    if (state.decision === undefined) delete nextPage.priceDecision;
    else nextPage.priceDecision = cloneDecision117(state.decision);
    plan.page = nextPage;
    for (const [id, price] of Object.entries(change.prices)) {
      const baseBouquet = base.bouquets.find((b) => b.id === id);
      const latestBouquet = latest.bouquets.find((b) => b.id === id);
      if (!latestBouquet) continue;
      const basePrice = baseBouquet?.page.price;
      const mine = price === null ? undefined : price;
      const value = mergeScalar(
        `Precio de ${latestBouquet.name}`,
        `model:price:${id}`,
        basePrice,
        latestBouquet.page.price,
        mine,
        showPrice,
      );
      let next = cloneModelPage(latestBouquet.page);
      if (value === undefined) delete next.price;
      else {
        next.price = {
          sizes: { ...value.sizes },
          authorizedAt: value.authorizedAt,
          ...(value.generation === undefined ? {} : { generation: value.generation }),
        };
      }
      const rawModel = rawModels.get(id);
      const existingPage = rawModel ? readModelPage117(rawModel.fields.page117) : null;
      if (existingPage === null && next.visible === false && !same(next, latestBouquet.page)) {
        next = { ...next, draft: true };
      }
      plan.models.push({
        id,
        page: next,
        name: latestBouquet.name,
        description: latestBouquet.description,
        photoKey: latestBouquet.photoKey,
      });
    }
    return plan;
  }

  if (change.kind === 'review') {
    const nextReviews = applyReview117(basePage.reviews ?? [], latestPage.reviews ?? [], change);
    const nextPage = clonePage(latestPage);
    nextPage.reviews = nextReviews;
    plan.page = markPublished117(nextPage, { reviews: true });
    if (change.photos && change.photos.size > 0) plan.prepared = change.photos;

    const baseMeta = base.meta ?? emptyPageMeta118();
    const latestMeta = latest.meta ?? emptyPageMeta118();
    const nextMeta = cloneMeta118(latestMeta);
    const targetId = change.id ?? change.review?.id;
    if (change.action === 'remove' && targetId !== undefined) {
      nextMeta.reviews = nextMeta.reviews.filter((entry) => entry.id !== targetId);
    }
    if (change.action === 'update' && change.review !== undefined && change.meta === undefined) {
      // A v1.17-style review edit keeps the lateral metadata with the same stable review id; if the image key changed,
      // the metadata follows the new key so it remains bound to the canonical review.
      nextMeta.reviews = nextMeta.reviews.map((entry) =>
        entry.id === change.review!.id ? { ...entry, key: change.review!.key } : entry);
    }
    if (change.meta !== undefined) {
      if (targetId === undefined || change.meta.id !== targetId) {
        throw new PageValidationError117('La reseña de los metadatos no coincide.');
      }
      const clean: PageReviewMeta118 = { ...change.meta };
      const canonicalKey = nextReviews.find((review) => review.id === clean.id)?.key ?? clean.key;
      const baseEntry = baseMeta.reviews.find((entry) => entry.id === clean.id);
      const latestEntry = latestMeta.reviews.find((entry) => entry.id === clean.id);
      const merged = mergeReviewMeta117(baseEntry, latestEntry, clean, canonicalKey);
      const at = nextMeta.reviews.findIndex((entry) => entry.id === clean.id);
      if (at >= 0) nextMeta.reviews[at] = merged;
      else nextMeta.reviews.push(merged);
    }
    if (targetId !== undefined && change.featured !== undefined
      && (change.featured === true || targetId === baseMeta.featuredReviewId)) {
      // Editing a non-featured review with featured=false must not clear another review's star.
      let mine: string | undefined;
      if (change.featured === true) {
        const target = nextReviews.find((review) => review.id === targetId && review.visible);
        if (!target) throw new PageValidationError117('Elige una reseña visible para destacar.');
        mine = target.id;
      }
      const featured = mergeScalar(
        'Reseña destacada',
        'review:featured',
        baseMeta.featuredReviewId,
        latestMeta.featuredReviewId,
        mine,
        (value) => (typeof value === 'string' && value ? 'Destacada' : 'Ninguna'),
      );
      if (featured === undefined) delete nextMeta.featuredReviewId;
      else nextMeta.featuredReviewId = featured;
    }
    let pruned = prunePageMeta118(nextPage, nextMeta);
    if (change.action === 'remove' && targetId !== undefined) {
      // Keep the removed review's lateral metadata orphaned for an immediate «Deshacer»; it is never published
      // without a matching canonical id+key and the next lateral save prunes it if it stays orphaned.
      const kept = latestMeta.reviews.find((entry) => entry.id === targetId);
      if (kept !== undefined && !pruned.reviews.some((entry) => entry.id === targetId)) {
        pruned = { ...pruned, reviews: [...pruned.reviews, { ...kept }] };
      }
    }
    const problem = validateRecord('pageMeta118', {
      ...encodePageMeta118(pruned),
      ...(pruned.featuredReviewId === undefined ? { featuredReviewId: null } : {}),
    });
    if (problem !== null) throw new PageValidationError117('Revisa los datos de la reseña.');
    if (!same(pruned, latestMeta)) plan.meta = pruned;
    return plan;
  }

  if (change.kind === 'featured') {
    const baseMeta = base.meta ?? emptyPageMeta118();
    const latestMeta = latest.meta ?? emptyPageMeta118();
    const nextMeta = cloneMeta118(latestMeta);
    const featured = mergeScalar(
      'Reseña destacada',
      'setting:featuredReviewId',
      baseMeta.featuredReviewId,
      latestMeta.featuredReviewId,
      change.id ?? undefined,
      (value) => (typeof value === 'string' && value ? 'Destacada' : 'Ninguna'),
    );
    if (featured === undefined) {
      delete nextMeta.featuredReviewId;
    } else {
      const target = (latestPage.reviews ?? []).find((review) => review.id === featured && review.visible);
      if (!target) throw new PageValidationError117('Elige una reseña visible para destacar.');
      nextMeta.featuredReviewId = target.id;
    }
    const pruned = prunePageMeta118(latestPage, nextMeta);
    if (!same(pruned, latestMeta)) plan.meta = pruned;
    return plan;
  }

  if (change.kind === 'post') {
    const nextPosts = applyPost117(base.posts, latest.posts, change);
    const kind = postKind117(base, latest, change);
    if (kind !== undefined) {
      plan.page = markPublished117(
        clonePage(latestPage),
        kind === 'blog' ? { blog: true } : { redes: true },
      );
    }
    plan.posts = nextPosts;
    if (change.photos && change.photos.size > 0) plan.prepared = change.photos;
    return plan;
  }

  if (change.kind === 'nosotras') {
    const nextPage = clonePage(latestPage);
    const baseKey = basePage.nosotras?.[change.slot];
    const latestKey = latestPage.nosotras?.[change.slot];
    const mine = change.key;
    const resolved = mergeScalar(
      'Foto de Nosotras',
      `setting:nosotras:${change.slot}`,
      baseKey,
      latestKey,
      mine === null ? undefined : mine,
      (v) => (typeof v === 'string' && v ? 'Renovada' : 'Del paquete'),
    );
    const nosotras = { ...(nextPage.nosotras ?? {}) };
    if (resolved === undefined) delete nosotras[change.slot];
    else nosotras[change.slot] = resolved;
    if (Object.keys(nosotras).length === 0) delete nextPage.nosotras;
    else nextPage.nosotras = nosotras;
    plan.page = nextPage;
    if (change.photos && change.photos.size > 0) plan.prepared = change.photos;
    return plan;
  }

  // Model change: merge its page117 and editable catalog fields over the latest model.
  const latestBouquet = latest.bouquets.find((b) => b.id === change.id);
  if (!latestBouquet) throw new PageValidationError117('Este ramo ya no está disponible.');
  const baseBouquet = base.bouquets.find((b) => b.id === change.id) ?? latestBouquet;
  const rawModel = rawModels.get(change.id);
  const existingPage = rawModel ? readModelPage117(rawModel.fields.page117) : null;
  let nextPage = change.page
    ? applyPagePatch117(latestBouquet.name, baseBouquet.page, latestBouquet.page, change.page, `model:${change.id}`)
    : cloneModelPage(latestBouquet.page);
  // Explicit visibility decides Ramos and removes any media draft mark. Legacy rows keep the mark absent.
  const decidesVisibility = change.page !== undefined
    && Object.hasOwn(change.page, 'visible')
    && change.page.visible !== undefined;
  if (
    change.page !== undefined && !decidesVisibility
    && existingPage === null && nextPage.visible === false && !same(nextPage, latestBouquet.page)
  ) {
    nextPage = { ...nextPage, draft: true };
  }
  const latestMeta = latest.meta ?? emptyPageMeta118();
  const markerAlready = latestMeta.publishedBouquets === true;
  const firstVisibility = decidesVisibility && !markerAlready;
  if (firstVisibility) {
    // First explicit decision (#565/#653): model + canonical setting marker + lateral pageMeta118 marker travel in one
    // typed companion operation. A real v1.17 legacy may already have setting.published.bouquets=true: the lateral
    // marker is what distinguishes an intentional v1.18 empty group from that legacy fallback.
    plan.page = markPublished117(clonePage(latestPage), { bouquets: true });
    plan.meta = { ...cloneMeta118(latestMeta), publishedBouquets: true };
  } else {
    // A media draft or ordinary edit never writes the setting, not even a false fallback marker.
    plan.page = undefined;
  }
  const fields = change.fields
    ? planModelFields117(
        latestBouquet.name,
        { name: baseBouquet.name, description: baseBouquet.description, photoKey: baseBouquet.photoKey },
        { name: latestBouquet.name, description: latestBouquet.description, photoKey: latestBouquet.photoKey },
        change.fields,
        change.photos,
      )
    : {
        name: latestBouquet.name,
        description: latestBouquet.description,
        photoKey: latestBouquet.photoKey,
      };
  plan.models.push({
    id: change.id,
    page: nextPage,
    name: fields.name,
    description: fields.description,
    photoKey: fields.photoKey,
    ...(fields.photos ? { photos: fields.photos } : {}),
    ...(firstVisibility ? { firstVisibility: true, explicitVisible: change.page?.visible === true } : {}),
  });
  return plan;
}

async function storePrepared117(store: CatalogDeps['store'], prepared: ReadonlyMap<string, string> | undefined): Promise<void> {
  if (!prepared || prepared.size === 0) return;
  for (const [key, value] of prepared) {
    if (!isPageImageKey117(key)) throw new PageValidationError117('La foto no es válida.');
    const split = value.indexOf(';');
    const type = split < 0 ? '' : value.slice(0, split);
    const base64 = split < 0 ? '' : value.slice(split + 1);
    if ((type !== 'image/jpeg' && type !== 'image/png' && type !== 'image/webp') || base64.length === 0) {
      throw new PageValidationError117('La foto no es válida.');
    }
    await keepImage(store, key, { type, base64 });
  }
}

function expects117(
  deps: CatalogDeps,
  current: () => boolean,
  author: string,
  missingMessage: string,
  expected: Record<string, unknown>,
): (existing: LocalRecord) => void {
  return (existing) => {
    ensureLive117(deps, current, author);
    if (existing.deleted) throw new PageValidationError117(missingMessage);
    for (const [field, value] of Object.entries(expected)) {
      if (!same(existing.fields[field] ?? null, value)) throw new Retry117();
    }
  };
}

/**
 * First explicit visibility decision (#565 p7): one typed companion op writes the model and the setting marker in the
 * same local transaction and reaches the Worker as a single operation, so the server applies both in one D1 batch.
 */
async function attemptCompanion117(
  deps: CatalogDeps,
  current: () => boolean,
  author: string,
  base: PageSource117,
  rawModel: LocalRecord,
  latestSetting: LocalRecord,
  latestMetaRecord: LocalRecord | null,
  modelPlan: ModelPlan117,
  modelPatch: Fields,
  settingPageJson: string,
  metaFields: Fields,
): Promise<void> {
  const engine = deps.engine as unknown as {
    withImageQueue?: (work: () => Promise<void>) => Promise<void>;
    identity?: { deviceId?: unknown };
  };
  const deviceId = engine.identity?.deviceId;
  if (typeof engine.withImageQueue !== 'function' || typeof deviceId !== 'string' || deviceId.length === 0) {
    throw new PageValidationError117('No se pudo guardar Mi página.');
  }
  await engine.withImageQueue(async () => {
    ensureLive117(deps, current, author);
    const pending = await deps.store.listPending();
    const hasPendingTarget = pending.some(({ op }) =>
      (op.entity === 'model' && op.entityId === modelPlan.id)
      || (op.entity === 'setting' && op.entityId === SETTING_ID)
      || (op.entity === 'pageMeta118' && op.entityId === SIDECAR_ID_118)
      || op.pageVisibility117?.settingId === SETTING_ID);
    if (hasPendingTarget) {
      throw new PageValidationError117('Hay cambios pendientes de sincronizar. Espera a que se sincronicen y vuelve a intentar.');
    }
    const modelExisting = await deps.store.getRecord('model', modelPlan.id);
    const settingExisting = await deps.store.getRecord('setting', SETTING_ID);
    const metaExisting = await deps.store.getRecord('pageMeta118', SIDECAR_ID_118);
    ensureLive117(deps, current, author);
    if (!modelExisting || modelExisting.deleted) throw new PageValidationError117('Este ramo ya no está disponible.');
    if (!settingExisting || settingExisting.deleted) throw new PageValidationError117('El ajuste global ya no existe.');
    if (modelExisting.revision !== rawModel.revision || settingExisting.revision !== latestSetting.revision
      || !same(modelExisting.fields, rawModel.fields) || !same(settingExisting.fields, latestSetting.fields)) {
      throw new Retry117();
    }
    if (latestMetaRecord === null) {
      if (metaExisting && !metaExisting.deleted) throw new Retry117();
    } else if (!metaExisting || metaExisting.deleted || metaExisting.revision !== latestMetaRecord.revision
      || !same(metaExisting.fields, latestMetaRecord.fields)) {
      throw new Retry117();
    }
    const baseBouquet = base.bouquets.find((b) => b.id === modelPlan.id);
    const modelBaseRevision = baseBouquet?.revision ?? rawModel.revision;
    const settingBaseRevision = base.settingRevision;
    const companion: PageVisibility117Operation = {
      settingId: SETTING_ID,
      settingBaseRevision,
      visible: modelPlan.explicitVisible === true,
      fields: { page117: settingPageJson },
      pageMeta: {
        create: latestMetaRecord === null,
        baseRevision: latestMetaRecord?.revision ?? 0,
        fields: metaFields,
      },
      previousModelFields: { ...modelExisting.fields },
      previousSettingFields: { ...settingExisting.fields },
      previousPageMetaFields: latestMetaRecord === null ? null : { ...latestMetaRecord.fields },
    };
    const op: Operation = {
      opId: deps.newId(),
      deviceId,
      entity: 'model',
      entityId: modelPlan.id,
      kind: 'update',
      fields: { ...modelPatch },
      protocolVersion: PROTOCOL_VERSION,
      baseRevision: modelBaseRevision,
      prevOpId: null,
      pageVisibility117: companion,
    };
    const nextModel: LocalRecord = { ...modelExisting, fields: { ...modelExisting.fields, ...modelPatch } };
    const nextSetting: LocalRecord = { ...settingExisting, fields: { ...settingExisting.fields, page117: settingPageJson } };
    const nextMetaRecord: LocalRecord = metaExisting && !metaExisting.deleted
      ? { ...metaExisting, fields: metaFields }
      : { entity: 'pageMeta118', id: SIDECAR_ID_118, revision: 0, lastOpId: null, updatedBy: deviceId, seq: 0, deleted: false, fields: metaFields };
    ensureLive117(deps, current, author);
    await deps.store.saveLocalMutation(nextModel, op, {}, [nextSetting, nextMetaRecord]);
    ensureLive117(deps, current, author);
  });
}

/** One transaction for every record of the save when the store exposes the optional atomic batch port. */
async function attemptAtomic117(
  deps: CatalogDeps,
  current: () => boolean,
  author: string,
  updates: readonly RecordUpdate117[],
): Promise<boolean> {
  const save = deps.store.saveBatch117;
  if (typeof save !== 'function') return false;
  const engine = deps.engine as unknown as {
    withImageQueue?: (work: () => Promise<void>) => Promise<void>;
    identity?: { deviceId?: unknown };
  };
  if (typeof engine.withImageQueue !== 'function') return false;
  const deviceId = engine.identity?.deviceId;
  if (typeof deviceId !== 'string' || deviceId.length === 0) return false;
  await engine.withImageQueue(async () => {
    ensureLive117(deps, current, author);
    const pending = await deps.store.listPending();
    const previous = new Map<string, string>();
    for (const { op } of pending) {
      previous.set(`${op.entity}:${op.entityId}`, op.opId);
      if (op.pageVisibility117) previous.set(`setting:${op.pageVisibility117.settingId}`, op.opId);
    }
    const entries: Array<{ record: LocalRecord; op: Operation }> = [];
    for (const update of updates) {
      ensureLive117(deps, current, author);
      const existing = await deps.store.getRecord(update.entity, update.id);
      ensureLive117(deps, current, author);
      if (update.create) {
        if (existing) throw new Retry117();
        const op: Operation = {
          opId: deps.newId(),
          deviceId,
          entity: update.entity,
          entityId: update.id,
          kind: 'create',
          fields: { ...update.patch },
          protocolVersion: PROTOCOL_VERSION,
          ...(isProtected(update.entity) ? { baseRevision: 0, prevOpId: null } : {}),
        };
        entries.push({
          record: {
            entity: update.entity,
            id: update.id,
            revision: 0,
            lastOpId: null,
            updatedBy: deviceId,
            seq: 0,
            deleted: false,
            fields: { ...update.patch },
          },
          op,
        });
        continue;
      }
      if (!existing || existing.deleted) throw new PageValidationError117(update.missingMessage);
      update.check(existing);
      const chain = isProtected(update.entity) || changesPage117(update.entity, update.patch)
        ? { baseRevision: existing.revision, prevOpId: previous.get(`${update.entity}:${update.id}`) ?? null }
        : {};
      const op: Operation = {
        opId: deps.newId(),
        deviceId,
        entity: update.entity,
        entityId: update.id,
        kind: 'update',
        fields: { ...update.patch },
        protocolVersion: PROTOCOL_VERSION,
        ...chain,
      };
      entries.push({
        record: { ...existing, fields: { ...existing.fields, ...update.patch } },
        op,
      });
    }
    await save.call(deps.store, entries, {}, () => ensureLive117(deps, current, author));
  });
  return true;
}

/**
 * Without an atomic store port the bouquet state is written before the setting marker. A failed bouquet write
 * therefore never leaves the marker publishing an empty catalog, and the error is propagated instead of claiming success.
 */
async function saveSequential117(
  deps: CatalogDeps,
  current: () => boolean,
  author: string,
  updates: readonly RecordUpdate117[],
): Promise<void> {
  const ordered = [
    ...updates.filter((update) => update.entity === 'model'),
    ...updates.filter((update) => update.entity !== 'model'),
  ];
  const previous: Fields[] = [];
  for (const update of ordered) {
    ensureLive117(deps, current, author);
    const existing = await deps.store.getRecord(update.entity, update.id);
    ensureLive117(deps, current, author);
    if (update.create) {
      if (existing) throw new Retry117();
      previous.push({});
      continue;
    }
    if (!existing || existing.deleted) throw new PageValidationError117(update.missingMessage);
    update.check(existing);
    previous.push({ ...existing.fields });
  }
  const applied: number[] = [];
  try {
    for (const [index, update] of ordered.entries()) {
      if (update.create) {
        await deps.engine.create(update.entity, update.id, update.patch, async () => {
          ensureLive117(deps, current, author);
          const existing = await deps.store.getRecord(update.entity, update.id);
          ensureLive117(deps, current, author);
          if (existing) throw new Retry117();
        });
      } else {
        await deps.engine.update(update.entity, update.id, update.patch, (existing) => {
          update.check(existing);
        });
      }
      applied.push(index);
    }
  } catch (error) {
    // A failed later write restores what the earlier writes changed; the failure is never reported as success.
    for (const index of applied.reverse()) {
      const update = ordered[index]!;
      if (update.create) continue;
      const before = previous[index]!;
      const rollback: Fields = {};
      for (const field of Object.keys(update.patch)) rollback[field] = before[field] ?? null;
      try {
        await deps.engine.update(update.entity, update.id, rollback);
      } catch {
        // Keep the original failure; an adapter that cannot write cannot undo either.
      }
    }
    throw error;
  }
}

async function attemptSave117(
  deps: CatalogDeps,
  current: () => boolean,
  base: PageSource117,
  change: PageChange117,
  now: string,
): Promise<void> {
  const author = deps.author;
  ensureLive117(deps, current, author);
  const records = await deps.store.listRecords();
  ensureLive117(deps, current, author);
  const latest = readLatest117(records, now);
  if (change.kind === 'review-costs') {
    await reviewPageCosts118(deps, current, records, now);
    return;
  }
  const plan = planChange117(base, latest.source, change, latest.models);
  const prepared = plan.prepared ?? (change.kind !== 'setting' && 'photos' in change ? change.photos : undefined);
  await storePrepared117(deps.store, prepared);

  const companionModel = plan.models.find((modelPlan) => modelPlan.firstVisibility === true);
  if (companionModel) {
    if (plan.models.length !== 1 || change.kind !== 'model' || plan.page === undefined) {
      throw new PageValidationError117('No se pudo guardar Mi página.');
    }
    const latestBouquet = latest.source.bouquets.find((b) => b.id === companionModel.id);
    const rawModel = latest.models.get(companionModel.id);
    if (!latestBouquet || !rawModel) throw new PageValidationError117('Este ramo ya no está disponible.');
    const settingPageJson = validatePage117(plan.page, checkSettingPage117, 'precios o secciones');
    const modelPatch: Fields = {};
    if (!same(companionModel.page, latestBouquet.page)) {
      modelPatch.page117 = validatePage117(companionModel.page, checkModelPage117, 'ramo');
    }
    if (companionModel.name !== latestBouquet.name) modelPatch.name = companionModel.name;
    if (companionModel.description !== latestBouquet.description) {
      modelPatch.description = companionModel.description.trim() === '' ? null : companionModel.description;
    }
    if (companionModel.photoKey !== latestBouquet.photoKey) modelPatch.photoKey = companionModel.photoKey;
    const nextMeta = plan.meta ?? { ...cloneMeta118(latest.source.meta ?? emptyPageMeta118()), publishedBouquets: true };
    const metaFields = encodePageMeta118(nextMeta);
    await attemptCompanion117(
      deps, current, author, base, rawModel, latest.setting, latest.metaRecord, companionModel, modelPatch, settingPageJson, metaFields,
    );
    return;
  }

  const updates: RecordUpdate117[] = [];
  if (plan.page !== undefined) {
    const currentPage = latest.source.page;
    const mergedPage = plan.page;
    const nextPosts = plan.posts;
    const patch: Fields = {};
    if (!same(mergedPage, currentPage)) {
      patch.page117 = validatePage117(mergedPage, checkSettingPage117, 'precios o secciones');
    }
    if (nextPosts !== undefined && !same(nextPosts, latest.source.posts)) {
      patch.pagePosts117 = validatePage117(nextPosts, checkPagePosts117, 'publicaciones');
    }
    if (Object.keys(patch).length > 0) {
      updates.push({
        entity: 'setting',
        id: SETTING_ID,
        patch,
        missingMessage: 'El ajuste global ya no existe.',
        check: expects117(deps, current, author, 'El ajuste global ya no existe.', {
          page117: latest.setting.fields.page117 ?? null,
          pagePosts117: latest.setting.fields.pagePosts117 ?? null,
        }),
      });
    }
  } else if (plan.posts !== undefined && !same(plan.posts, latest.source.posts)) {
    updates.push({
      entity: 'setting',
      id: SETTING_ID,
      patch: { pagePosts117: validatePage117(plan.posts, checkPagePosts117, 'publicaciones') },
      missingMessage: 'El ajuste global ya no existe.',
      check: expects117(deps, current, author, 'El ajuste global ya no existe.', {
        page117: latest.setting.fields.page117 ?? null,
        pagePosts117: latest.setting.fields.pagePosts117 ?? null,
      }),
    });
  }
  for (const modelPlan of plan.models) {
    const latestBouquet = latest.source.bouquets.find((b) => b.id === modelPlan.id);
    const rawModel = latest.models.get(modelPlan.id);
    if (!latestBouquet || !rawModel) throw new PageValidationError117('Este ramo ya no está disponible.');
    const patch: Fields = {};
    if (!same(modelPlan.page, latestBouquet.page)) {
      patch.page117 = validatePage117(modelPlan.page, checkModelPage117, 'ramo');
    }
    if (modelPlan.name !== latestBouquet.name) patch.name = modelPlan.name;
    if (modelPlan.description !== latestBouquet.description) {
      patch.description = modelPlan.description.trim() === '' ? null : modelPlan.description;
    }
    if (modelPlan.photoKey !== latestBouquet.photoKey) patch.photoKey = modelPlan.photoKey;
    if (Object.keys(patch).length === 0) continue;
    updates.push({
      entity: 'model',
      id: modelPlan.id,
      patch,
      missingMessage: 'Este ramo ya no está disponible.',
      check: expects117(deps, current, author, 'Este ramo ya no está disponible.', {
        page117: rawModel.fields.page117 ?? null,
        name: rawModel.fields.name ?? null,
        description: rawModel.fields.description ?? null,
        photoKey: rawModel.fields.photoKey ?? null,
      }),
    });
  }
  const latestMeta = latest.source.meta ?? emptyPageMeta118();
  if (plan.meta !== undefined && !same(plan.meta, latestMeta)) {
    const nextMeta = plan.meta;
    const encodedMeta = encodePageMeta118(nextMeta);
    const createMeta = latest.metaRecord === null;
    const metaPatch: Fields = {
      ...encodedMeta,
      ...(createMeta ? {} : { featuredReviewId: nextMeta.featuredReviewId ?? null }),
    };
    const metaProblem = validateRecord('pageMeta118', metaPatch);
    if (metaProblem !== null) throw new PageValidationError117('Revisa los datos de la reseña.');
    const expectedMeta = latestMeta;
    const expectedRevision = latest.source.metaRevision ?? null;
    const sidecarUpdate: RecordUpdate117 = {
      entity: 'pageMeta118',
      id: SIDECAR_ID_118,
      patch: metaPatch,
      missingMessage: 'No se pudo guardar Mi página.',
      ...(createMeta ? { create: true } : {}),
      check: (existing) => {
        ensureLive117(deps, current, author);
        if (existing.deleted || existing.revision !== expectedRevision) throw new Retry117();
        const currentMeta = readPageMeta118(existing.fields);
        if (currentMeta === null || !same(currentMeta, expectedMeta)) throw new Retry117();
      },
    };
    const canonicalFirst = change.kind === 'review'
      && (change.action === 'remove' || (change.action === 'visibility' && change.visible === false));
    if (canonicalFirst) updates.push(sidecarUpdate);
    else updates.unshift(sidecarUpdate);
  }
  if (updates.length === 0) return;
  if (await attemptAtomic117(deps, current, author, updates)) return;
  await saveSequential117(deps, current, author, updates);
}

/**
 * "Ya revisé los costos de hoy": writes only `costChecked117` on the materials used by visible bouquets, through the
 * real material writer. Prices, package costs, stock and page settings are untouched.
 */
export async function reviewPageCosts118(
  deps: CatalogDeps,
  current: () => boolean,
  records: readonly LocalRecord[],
  now: string,
): Promise<void> {
  const author = deps.author;
  ensureLive117(deps, current, author);
  const materialRecords = new Map<string, LocalRecord>();
  for (const record of records) {
    if (record.entity === 'material' && !record.deleted) materialRecords.set(record.id, record);
  }
  const targets = new Set<string>();
  for (const record of records) {
    if (record.entity !== 'model' || record.deleted || !publishableModel117(record.fields)) continue;
    const page = readModelPage117(record.fields.page117);
    if (page?.visible !== true) continue;
    for (const id of modelMaterialIds117(record.fields)) {
      let target = id;
      const seen = new Set<string>();
      let material = materialRecords.get(target);
      while (material && typeof material.fields.mergedInto117 === 'string') {
        if (seen.has(target)) break;
        seen.add(target);
        target = material.fields.mergedInto117;
        material = materialRecords.get(target);
      }
      if (material && material.fields.active !== false && material.fields.binnedAt117 == null) targets.add(target);
    }
  }
  for (const id of [...targets].sort()) {
    ensureLive117(deps, current, author);
    const expected = materialRecords.get(id);
    if (!expected) continue;
    await deps.engine.update(
      'material',
      id,
      { costChecked117: now },
      (existing) => {
        ensureLive117(deps, current, author);
        if (existing.deleted) throw new PageValidationError117('Este insumo ya no está disponible.');
        if (existing.revision !== expected.revision) throw new PageStaleError117();
        if (existing.fields.active === false || existing.fields.binnedAt117 != null) {
          throw new PageValidationError117('Este insumo ya no está disponible.');
        }
      },
    );
  }
}

/** Saves over the read revision, rebasing list operations and asking about a scalar both phones changed. */
export async function savePage117(
  deps: CatalogDeps,
  current: () => boolean,
  base: PageSource117,
  change: PageChange117,
  now = new Date().toISOString(),
): Promise<PageSource117> {
  const author = deps.author;
  ensureLive117(deps, current, author);
  assertBound117(base, deps, author);
  let lastRetry: unknown;
  for (let attempt = 0; attempt < RETRY_MAX_117; attempt += 1) {
    try {
      await attemptSave117(deps, current, base, change, now);
      return await loadPage117(deps, current, now);
    } catch (error) {
      if (error instanceof Retry117) {
        lastRetry = error;
        continue;
      }
      throw error;
    }
  }
  if (lastRetry) throw new PageStaleError117();
  throw new PageStaleError117();
}

/** Text for an error thrown by the screen's save callback. */
export function pageSaveError117(error: unknown): string {
  if (error instanceof PageStaleError117) return PAGE_STALE_117;
  if (error instanceof Error && error.message.trim()) return error.message;
  return 'No se pudo guardar. Intenta de nuevo.';
}

// Keep the type import used for callers that want the exact change without reaching into shared.
export type { AuthorizedPrice117 };
