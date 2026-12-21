// Mi página del taller, web v1.17 (#565, openspec/changes/connect-workshop-page-web-v117). Pure checks and readers of
// the three optional JSON fields: `page117` of a model, `page117` of the setting and `pagePosts117` of the setting.
// Every check returns null when the value is valid, or a short reason in the style of dictionary.ts, so the dictionary
// can reuse them as field rules (hot-patch.md, parche 1). Nothing here touches storage.

export const PAGE_SLUG_117 = /^[a-z0-9-]{1,60}$/;
export const PAGE_GLB_117 = /^assets\/3d-web-v2\/[a-z0-9-]{1,60}\.glb$/;
export const PAGE_IMAGE_KEY_117 = /^[0-9a-f]{32}$/;
const PAGE_ID_117 = /^[A-Za-z0-9_-]{1,64}$/;
const PAGE_DATE_117 = /^\d{4}-\d{2}-\d{2}$/;
const PAGE_INSTANT_117 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

export const MODEL_PAGE_MAX_BYTES_117 = 2 * 1024;
export const PAGE_FIELD_MAX_BYTES_117 = 16 * 1024;
export const PAGE_REVIEW_LIMIT_117 = 24;
export const PAGE_REVIEW_ALT_MAX_117 = 120;
export const PAGE_POST_LIMIT_117 = 20;
export const PAGE_POST_TITLE_MAX_117 = 80;
export const PAGE_POST_TEXT_MAX_117 = 400;
export const PAGE_POST_URL_MAX_117 = 300;
/** Sizes a price copy may hold: the model's own recipe plus its variants (at most 10, dictionary.ts). */
export const PAGE_PRICE_SIZES_MAX_117 = 11;
/** Size id of the model's own recipe in a price copy; a variant uses its own id. */
export const BASE_SIZE_ID_117 = 'base';

/** The seven photos of Nosotras that the landing already shows, named by their role and never by a person. */
export const NOSOTRAS_SLOTS_117 = ['retrato-1', 'retrato-2', 'las-dos', 'taller-1', 'taller-2', 'taller-3', 'taller-4'] as const;
export type NosotrasSlot117 = (typeof NOSOTRAS_SLOTS_117)[number];

export const PAGE_PRICE_MODES_117 = ['off', 'all', 'some'] as const;
export type PagePriceMode117 = (typeof PAGE_PRICE_MODES_117)[number];

export const PAGE_POST_KINDS_117 = ['blog', 'red'] as const;
export type PagePostKind117 = (typeof PAGE_POST_KINDS_117)[number];

/** Coherent authorization decision stored once in the setting: branch (`prices`) plus chosen bouquet ids. */
export interface PriceDecision117 {
  generation: string;
  selected: string[];
}

/**
 * Durable authorship by section stored in the setting: keeps a saved section authoritative after hiding or removing
 * its last item (and after a p5 client deletes the last bouquet). Absent keys fall back to the p5 legacy reading.
 */
export interface PagePublished117 {
  bouquets?: boolean;
  reviews?: boolean;
  blog?: boolean;
  redes?: boolean;
}

/** Authorized price: a copy in cents per size taken the day the florist authorized it. Never a cost. */
export interface AuthorizedPrice117 {
  sizes: Record<string, number>;
  authorizedAt: string;
  /** Generation of the coherent authorization decision this copy belongs to; absent on phase A copies. */
  generation?: string;
}

export interface ModelPage117 {
  visible: boolean;
  /** Media saved before deciding visibility: keeps the model hidden and is not a legacy visibility decision. */
  draft?: boolean;
  slug?: string;
  glb?: string;
  price?: AuthorizedPrice117;
}

export interface PageReview117 {
  id: string;
  key: string;
  alt: string;
  visible: boolean;
}

export interface SettingPage117 {
  prices: PagePriceMode117;
  /** Mode + selected ids written together by a CAS save; absent on phase A records. */
  priceDecision?: PriceDecision117;
  /** Durable section authorship; optional per key for p5 legacy records. */
  published?: PagePublished117;
  featuredModelId?: string;
  nosotras?: Partial<Record<NosotrasSlot117, string>>;
  reviews?: PageReview117[];
}

export interface PagePost117 {
  id: string;
  kind: PagePostKind117;
  title: string;
  text?: string;
  date: string;
  photoKey?: string;
  url?: string;
  visible: boolean;
}

/** Value of the setting when no florist saved Mi página yet: prices start off (design, «Precios»). */
export function defaultSettingPage117(): SettingPage117 {
  return { prices: 'off' };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const onlyKeys = (value: Record<string, unknown>, allowed: readonly string[]): boolean =>
  Object.keys(value).every((key) => allowed.includes(key));

const hasControl = (value: string): boolean => {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if ((code <= 0x1f && code !== 0x0a) || (code >= 0x7f && code <= 0x9f)) return true;
  }
  return false;
};

/** Trimmed, non-empty text of at most `max` characters, without control characters except line breaks. */
const isPageText = (value: unknown, max: number): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= max && !hasControl(value);

const isCents = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

export const isPageImageKey117 = (value: unknown): value is string =>
  typeof value === 'string' && PAGE_IMAGE_KEY_117.test(value);

/** A real calendar day (2026-02-30 is refused). */
export function isPageDate117(value: unknown): value is string {
  if (typeof value !== 'string' || !PAGE_DATE_117.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

const isInstant = (value: unknown): value is string =>
  typeof value === 'string' && PAGE_INSTANT_117.test(value) && Number.isFinite(Date.parse(value));

// Social links (m8 of #565). The same rule, case by case, lives in landing/pagina-datos.js (enlaceRed); the table of
// product/shared/test/social-url117.test.ts runs against both, so they cannot drift apart.
const INSTAGRAM_HOSTS_117 = ['www.instagram.com', 'instagram.com'];
const FACEBOOK_HOSTS_117 = ['www.facebook.com', 'facebook.com', 'm.facebook.com'];
/** `/p/<código>/`, `/reel/<código>/` or `/<usuario>/p|reel/<código>/`. */
const INSTAGRAM_POST_117 = /^\/(?:[A-Za-z0-9_](?:[A-Za-z0-9._]{0,28}[A-Za-z0-9_])?\/)?(p|reel)\/([A-Za-z0-9_-]{1,64})\/?$/;
const FACEBOOK_ID_117 = /^[A-Za-z0-9_-]{1,100}$/;
/** `/<usuario>/posts|videos/<id>`. */
const FACEBOOK_USER_POST_117 = /^\/([A-Za-z0-9](?:[A-Za-z0-9.]{0,48}[A-Za-z0-9])?)\/(posts|videos)\/([A-Za-z0-9_-]{1,100})\/?$/;
const FACEBOOK_REEL_117 = /^\/reel\/([A-Za-z0-9_-]{1,100})\/?$/;
const FACEBOOK_SHARE_117 = /^\/share\/(p|r|v)\/([A-Za-z0-9_-]{1,100})\/?$/;

/** The listed query parameters of a Facebook link, each a valid id, or null when one is missing or malformed. */
function facebookParams117(url: URL, names: readonly string[]): string | null {
  const parts: string[] = [];
  for (const name of names) {
    const value = url.searchParams.get(name);
    if (value === null || !FACEBOOK_ID_117.test(value)) return null;
    parts.push(`${name}=${value}`);
  }
  return parts.join('&');
}

function facebookPost117(url: URL): string | null {
  const base = 'https://www.facebook.com';
  const path = url.pathname;
  const userPost = FACEBOOK_USER_POST_117.exec(path);
  if (userPost && !/\.php$/i.test(userPost[1]!)) return `${base}/${userPost[1]}/${userPost[2]}/${userPost[3]}`;
  const reel = FACEBOOK_REEL_117.exec(path);
  if (reel) return `${base}/reel/${reel[1]}`;
  const share = FACEBOOK_SHARE_117.exec(path);
  if (share) return `${base}/share/${share[1]}/${share[2]}/`;
  const withQuery = (canonicalPath: string, names: readonly string[]): string | null => {
    const query = facebookParams117(url, names);
    return query === null ? null : `${base}${canonicalPath}?${query}`;
  };
  if (path === '/watch' || path === '/watch/') return withQuery('/watch/', ['v']);
  if (path === '/photo' || path === '/photo/') return withQuery('/photo/', ['fbid']);
  if (path === '/photo.php') return withQuery('/photo.php', ['fbid']);
  if (path === '/permalink.php') return withQuery('/permalink.php', ['story_fbid', 'id']);
  if (path === '/story.php') return withQuery('/story.php', ['story_fbid', 'id']);
  return null;
}

/**
 * Canonical link of «Agregar de redes», or null. Only https, without user, password or port, and only a post:
 * Instagram `/p/<código>/`, `/reel/<código>/` or `/<usuario>/p|reel/<código>/` → `https://www.instagram.com/p|reel/<código>/`;
 * Facebook `/<usuario>/posts|videos/<id>`, `/reel/<id>`, `/share/p|r|v/<id>/`, `/watch/?v=`, `/photo/?fbid=`,
 * `/photo.php?fbid=`, `/permalink.php?story_fbid=&id=` or `/story.php?story_fbid=&id=` → the same post on
 * www.facebook.com with only those parameters. The hash and any other parameter are removed. Profiles, `l.php`
 * (Facebook's redirect), `profile.php`, `sharer`, dialogs and any other path are refused.
 */
export function normalizeSocialUrl117(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > PAGE_POST_URL_MAX_117 || hasControl(value) || /\s/.test(value)) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username !== '' || url.password !== '' || url.port !== '') return null;
  if (INSTAGRAM_HOSTS_117.includes(url.hostname)) {
    const post = INSTAGRAM_POST_117.exec(url.pathname);
    return post ? `https://www.instagram.com/${post[1]}/${post[2]}/` : null;
  }
  if (FACEBOOK_HOSTS_117.includes(url.hostname)) return facebookPost117(url);
  return null;
}

/** A link of «Agregar de redes» already in its canonical form (normalizeSocialUrl117); the app saves only that form. */
export function isSocialUrl117(value: unknown): value is string {
  return typeof value === 'string' && normalizeSocialUrl117(value) === value;
}

function parseJson(value: unknown, maxBytes: number): { ok: true; value: unknown } | { ok: false; reason: string } {
  if (typeof value !== 'string') return { ok: false, reason: 'json' };
  if (new TextEncoder().encode(value).length > maxBytes) return { ok: false, reason: 'tamaño' };
  try {
    return { ok: true, value: JSON.parse(value) };
  } catch {
    return { ok: false, reason: 'json' };
  }
}

function checkPrice(value: unknown): string | null {
  if (!isRecord(value) || !onlyKeys(value, ['sizes', 'authorizedAt', 'generation'])) return 'precio';
  if (!isInstant(value.authorizedAt)) return 'precio';
  if (value.generation !== undefined && (typeof value.generation !== 'string' || !PAGE_ID_117.test(value.generation))) {
    return 'precio';
  }
  if (!isRecord(value.sizes)) return 'precio';
  const entries = Object.entries(value.sizes);
  if (entries.length === 0 || entries.length > PAGE_PRICE_SIZES_MAX_117) return 'precio';
  return entries.every(([size, cents]) => PAGE_ID_117.test(size) && isCents(cents)) ? null : 'precio';
}

function checkPriceDecision(value: unknown): string | null {
  if (!isRecord(value) || !onlyKeys(value, ['generation', 'selected'])) return 'decision';
  if (typeof value.generation !== 'string' || !PAGE_ID_117.test(value.generation)) return 'decision';
  if (!Array.isArray(value.selected)) return 'decision';
  const seen = new Set<string>();
  for (const id of value.selected) {
    if (typeof id !== 'string' || !PAGE_ID_117.test(id) || seen.has(id)) return 'decision';
    seen.add(id);
  }
  return null;
}

function checkPublished(value: unknown): string | null {
  if (!isRecord(value) || !onlyKeys(value, ['bouquets', 'reviews', 'blog', 'redes'])) return 'publicado';
  for (const flag of Object.values(value)) if (typeof flag !== 'boolean') return 'publicado';
  return null;
}

/** Check of `page117` of a model: `{ visible, draft?, slug?, glb?, price? }`, at most 2 KiB. */
export function checkModelPage117(value: unknown): string | null {
  const parsed = parseJson(value, MODEL_PAGE_MAX_BYTES_117);
  if (!parsed.ok) return parsed.reason;
  const page = parsed.value;
  if (!isRecord(page)) return 'objeto';
  if (!onlyKeys(page, ['visible', 'draft', 'slug', 'glb', 'price'])) return 'desconocido';
  if (typeof page.visible !== 'boolean') return 'visible';
  if (page.draft !== undefined && typeof page.draft !== 'boolean') return 'borrador';
  if (page.draft === true && page.visible !== false) return 'borrador';
  if (page.slug !== undefined && (typeof page.slug !== 'string' || !PAGE_SLUG_117.test(page.slug))) return 'slug';
  if (page.glb !== undefined && (typeof page.glb !== 'string' || !PAGE_GLB_117.test(page.glb))) return 'glb';
  if (page.price !== undefined) return checkPrice(page.price);
  return null;
}

function checkReviews(value: unknown): string | null {
  if (!Array.isArray(value) || value.length > PAGE_REVIEW_LIMIT_117) return 'reseñas';
  const ids = new Set<string>();
  for (const review of value) {
    if (!isRecord(review) || !onlyKeys(review, ['id', 'key', 'alt', 'visible'])) return 'reseña';
    if (typeof review.id !== 'string' || !PAGE_ID_117.test(review.id) || ids.has(review.id)) return 'reseña';
    ids.add(review.id);
    if (!isPageImageKey117(review.key)) return 'llave';
    if (!isPageText(review.alt, PAGE_REVIEW_ALT_MAX_117)) return 'alt';
    if (typeof review.visible !== 'boolean') return 'reseña';
  }
  return null;
}

/** Check of `page117` of the setting: `{ prices, priceDecision?, featuredModelId?, published?, nosotras?, reviews? }`, at most 16 KiB. */
export function checkSettingPage117(value: unknown): string | null {
  const parsed = parseJson(value, PAGE_FIELD_MAX_BYTES_117);
  if (!parsed.ok) return parsed.reason;
  const page = parsed.value;
  if (!isRecord(page)) return 'objeto';
  if (!onlyKeys(page, ['prices', 'priceDecision', 'featuredModelId', 'published', 'nosotras', 'reviews'])) return 'desconocido';
  if (!(PAGE_PRICE_MODES_117 as readonly unknown[]).includes(page.prices)) return 'precios';
  if (page.priceDecision !== undefined) {
    const problem = checkPriceDecision(page.priceDecision);
    if (problem !== null) return problem;
  }
  if (page.published !== undefined) {
    const problem = checkPublished(page.published);
    if (problem !== null) return problem;
  }
  if (page.featuredModelId !== undefined && (typeof page.featuredModelId !== 'string' || !PAGE_ID_117.test(page.featuredModelId))) {
    return 'protagonista';
  }
  if (page.nosotras !== undefined) {
    if (!isRecord(page.nosotras)) return 'nosotras';
    for (const [slot, key] of Object.entries(page.nosotras)) {
      if (!(NOSOTRAS_SLOTS_117 as readonly string[]).includes(slot)) return 'ranura';
      if (!isPageImageKey117(key)) return 'llave';
    }
  }
  if (page.reviews !== undefined) return checkReviews(page.reviews);
  return null;
}

/** Check of `pagePosts117` of the setting: at most 20 entries and 16 KiB. */
export function checkPagePosts117(value: unknown): string | null {
  const parsed = parseJson(value, PAGE_FIELD_MAX_BYTES_117);
  if (!parsed.ok) return parsed.reason;
  const posts = parsed.value;
  if (!Array.isArray(posts) || posts.length > PAGE_POST_LIMIT_117) return 'lista';
  const ids = new Set<string>();
  for (const post of posts) {
    if (!isRecord(post) || !onlyKeys(post, ['id', 'kind', 'title', 'text', 'date', 'photoKey', 'url', 'visible'])) return 'entrada';
    if (typeof post.id !== 'string' || !PAGE_ID_117.test(post.id) || ids.has(post.id)) return 'entrada';
    ids.add(post.id);
    if (!(PAGE_POST_KINDS_117 as readonly unknown[]).includes(post.kind)) return 'tipo';
    if (!isPageText(post.title, PAGE_POST_TITLE_MAX_117)) return 'titulo';
    if (post.text !== undefined && !isPageText(post.text, PAGE_POST_TEXT_MAX_117)) return 'texto';
    if (!isPageDate117(post.date)) return 'fecha';
    if (post.photoKey !== undefined && !isPageImageKey117(post.photoKey)) return 'llave';
    if (typeof post.visible !== 'boolean') return 'entrada';
    if (post.kind === 'red' ? !isSocialUrl117(post.url) : post.url !== undefined) return 'enlace';
  }
  return null;
}

/** Valid `page117` of a model, or null when absent or invalid (a record from before #565 behaves as today). */
export function readModelPage117(value: unknown): ModelPage117 | null {
  return value != null && checkModelPage117(value) === null ? (JSON.parse(value as string) as ModelPage117) : null;
}

/**
 * Whether a valid `page117` of a model is a p5 legacy visibility decision. Legacy rows without `draft` count; a
 * media draft (`draft: true`) stays hidden without making Ramos y precios authoritative.
 */
export function modelPageDecidesVisibility117(value: unknown): boolean {
  const page = readModelPage117(value);
  return page !== null && page.draft !== true;
}

/** Valid `page117` of the setting, or the default (prices off) when absent or invalid. */
export function readSettingPage117(value: unknown): SettingPage117 {
  return value != null && checkSettingPage117(value) === null
    ? (JSON.parse(value as string) as SettingPage117)
    : defaultSettingPage117();
}

/** Valid `pagePosts117` of the setting, or an empty list. */
export function readPagePosts117(value: unknown): PagePost117[] {
  return value != null && checkPagePosts117(value) === null ? (JSON.parse(value as string) as PagePost117[]) : [];
}

/**
 * Image keys of KV that Mi página holds in the setting: Nosotras, reviews (shown or hidden) and post photos. The
 * retention must count them as live (hot-patch.md, parche 3) and the server checks them against reference photos.
 */
export function settingPageImageKeys117(page: SettingPage117, posts: readonly PagePost117[]): string[] {
  const keys = new Set<string>();
  for (const key of Object.values(page.nosotras ?? {})) if (isPageImageKey117(key)) keys.add(key);
  for (const review of page.reviews ?? []) keys.add(review.key);
  for (const post of posts) if (post.photoKey !== undefined) keys.add(post.photoKey);
  return [...keys];
}

/** Path of the prepared model that «Subir modelo 3D» links for a slug, or null when the slug is not valid. */
export function glbPathOf117(slug: string): string | null {
  return PAGE_SLUG_117.test(slug) ? `assets/3d-web-v2/${slug}.glb` : null;
}

/** «N de M visibles», with «visible» in singular when N is 1. */
export function visibleCountLabel117(shown: number, total: number): string {
  return `${shown} de ${total} ${shown === 1 ? 'visible' : 'visibles'}`;
}

/** Count of a section list: items with `visible: true` over all items (hidden items stay stored). */
export function visibleCount117(items: readonly { visible: boolean }[]): { shown: number; total: number } {
  return { shown: items.filter((item) => item.visible).length, total: items.length };
}

/**
 * Row of «Fotos de Nosotras». Every slot is shown, with its renewed photo or with the packaged one of the landing,
 * so the count is over the seven slots (design, «Datos guardados»).
 */
export function nosotrasRowLabel117(): string {
  const total = NOSOTRAS_SLOTS_117.length;
  return `Retratos y taller · ${visibleCountLabel117(total, total)}`;
}
