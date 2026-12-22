// Versioned v1.18 sidecars (#653). Canonical v1.17 JSON (`dates117`, `page117`, `pagePosts117`) stays closed;
// calendar retirement marks and review presentation metadata live in separate records with stable id `global`.
// The v1.17 reader ignores these entities, the v1.17 writer never touches them, and the Worker gates them with
// the `catalogo` permission through the shared dictionary and accounts table.

import { FIXED_ANNUAL_IDS_547, type Dates547, type FixedAnnualId547 } from './dates117';
import type { PageReview117, SettingPage117 } from './page117';
import type { Fields } from '../protocol/types';

export const SIDECAR_ID_118 = 'global';
export const SIDECAR_VERSION_118 = 1;
export const CALENDAR_META_ENTITY_118 = 'calendarMeta118' as const;
export const PAGE_META_ENTITY_118 = 'pageMeta118' as const;

export const CALENDAR_META_MAX_BYTES_118 = 4 * 1024;
export const PAGE_META_MAX_BYTES_118 = 12 * 1024;
export const PAGE_REVIEW_META_LIMIT_118 = 24;
export const PAGE_REVIEW_QUOTE_MAX_118 = 260;
export const PAGE_REVIEW_TAG_MAX_118 = 40;
export const PAGE_REVIEW_SOURCES_118 = ['whatsapp', 'instagram', 'facebook'] as const;
export type PageReviewSource118 = (typeof PAGE_REVIEW_SOURCES_118)[number];

export interface CalendarMeta118 {
  version: 1;
  removedAnnual: FixedAnnualId547[];
}

export interface PageReviewMeta118 {
  id: string;
  key: string;
  source?: PageReviewSource118;
  quote?: string;
  tag?: string;
  background?: string;
}

export interface PageMeta118 {
  version: 1;
  featuredReviewId?: string;
  /** v1.18 explicit visibility decision for the bouquets group; absent for legacy or review-only sidecars. */
  publishedBouquets?: boolean;
  reviews: PageReviewMeta118[];
}

export function emptyCalendarMeta118(): CalendarMeta118 {
  return { version: SIDECAR_VERSION_118, removedAnnual: [] };
}

export function emptyPageMeta118(): PageMeta118 {
  return { version: SIDECAR_VERSION_118, reviews: [] };
}

const FIXED_SET: ReadonlySet<string> = new Set<string>(FIXED_ANNUAL_IDS_547);
const PAGE_REVIEW_META_ID = /^[A-Za-z0-9_-]{1,64}$/;
const IMAGE_KEY = /^[0-9a-f]{32}$/;
const COLOR = /^#[0-9A-Fa-f]{6}$/;
const UTF8 = new TextEncoder();

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function exactKeys(value: Record<string, unknown>, allowed: readonly string[], required: readonly string[]): boolean {
  const own = Object.keys(value);
  return own.every((key) => allowed.includes(key)) && required.every((key) => Object.hasOwn(value, key));
}

function hasControl(value: string, allowNewline: boolean): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f && !(allowNewline && code === 0x0a)) return true;
    if (code === 0x7f) return true;
  }
  return false;
}

function byteSize(value: unknown): number {
  try {
    return UTF8.encode(JSON.stringify(value) ?? '').length;
  } catch {
    return Number.POSITIVE_INFINITY;
  }
}

function isMetaText(value: unknown, max: number, allowNewline = false): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max && !hasControl(value, allowNewline);
}

function isFixedId(value: unknown): value is FixedAnnualId547 {
  return typeof value === 'string' && FIXED_SET.has(value);
}

/** Field-level checks used by the shared dictionary. */
export function checkCalendarMetaVersion118(value: unknown): string | null {
  return value === SIDECAR_VERSION_118 ? null : 'version';
}

export function checkCalendarRemovedAnnual118(value: unknown): string | null {
  if (typeof value !== 'string' || UTF8.encode(value).length > CALENDAR_META_MAX_BYTES_118) return 'json';
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return 'json';
  }
  if (!Array.isArray(parsed) || parsed.length > FIXED_ANNUAL_IDS_547.length) return 'lista';
  const seen = new Set<string>();
  for (const item of parsed) {
    if (!isFixedId(item) || seen.has(item)) return 'lista';
    seen.add(item);
  }
  return null;
}

export function checkPageMetaVersion118(value: unknown): string | null {
  return value === SIDECAR_VERSION_118 ? null : 'version';
}

export function checkPageReviewMetaId118(value: unknown): string | null {
  return typeof value === 'string' && PAGE_REVIEW_META_ID.test(value) ? null : 'id';
}

export function checkPageMetaReviews118(value: unknown): string | null {
  if (typeof value !== 'string' || UTF8.encode(value).length > PAGE_META_MAX_BYTES_118) return 'json';
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return 'json';
  }
  if (!Array.isArray(parsed) || parsed.length > PAGE_REVIEW_META_LIMIT_118) return 'lista';
  const ids = new Set<string>();
  for (const entry of parsed) {
    if (!isObject(entry)) return 'reseña';
    if (!exactKeys(entry, ['id', 'key', 'source', 'quote', 'tag', 'background'], ['id', 'key'])) return 'reseña';
    if (typeof entry['id'] !== 'string' || !PAGE_REVIEW_META_ID.test(entry['id']) || ids.has(entry['id'])) return 'id';
    ids.add(entry['id']);
    if (typeof entry['key'] !== 'string' || !IMAGE_KEY.test(entry['key'])) return 'llave';
    if (entry['source'] !== undefined && !(PAGE_REVIEW_SOURCES_118 as readonly unknown[]).includes(entry['source'])) return 'red';
    if (entry['quote'] !== undefined && !isMetaText(entry['quote'], PAGE_REVIEW_QUOTE_MAX_118, true)) return 'cita';
    if (entry['tag'] !== undefined && !isMetaText(entry['tag'], PAGE_REVIEW_TAG_MAX_118)) return 'motivo';
    if (entry['background'] !== undefined && (typeof entry['background'] !== 'string' || !COLOR.test(entry['background']))) return 'fondo';
  }
  return null;
}

function readRemovedAnnualList(value: unknown): FixedAnnualId547[] | null {
  if (checkCalendarRemovedAnnual118(value) !== null) return null;
  return JSON.parse(value as string) as FixedAnnualId547[];
}

/** Reads a stored `calendarMeta118` field map; null when absent, partial or invalid. */
export function readCalendarMeta118(fields: Fields | null | undefined): CalendarMeta118 | null {
  if (!fields || !isObject(fields)) return null;
  if (!exactKeys(fields as Record<string, unknown>, ['version', 'removedAnnual'], ['version', 'removedAnnual'])) return null;
  if (checkCalendarMetaVersion118(fields['version']) !== null) return null;
  const list = readRemovedAnnualList(fields['removedAnnual']);
  if (list === null) return null;
  return { version: SIDECAR_VERSION_118, removedAnnual: list };
}

/** Canonical field map of a calendar sidecar, in the same shape the Worker validates. */
export function encodeCalendarMeta118(meta: CalendarMeta118): Fields {
  const removed = [...new Set(meta.removedAnnual)];
  if (removed.some((id) => !isFixedId(id))) throw new Error('invalid calendarMeta118');
  const fields: Fields = {
    version: SIDECAR_VERSION_118,
    removedAnnual: JSON.stringify(removed),
  };
  if (readCalendarMeta118(fields) === null) throw new Error('invalid calendarMeta118');
  return fields;
}

/** Safe reader: any missing/invalid sidecar behaves as an empty retirement list. */
export function safeCalendarMeta118(fields: Fields | null | undefined): CalendarMeta118 {
  return readCalendarMeta118(fields) ?? emptyCalendarMeta118();
}

function parsePageReviews(value: unknown): PageReviewMeta118[] | null {
  if (checkPageMetaReviews118(value) !== null) return null;
  const parsed = JSON.parse(value as string) as unknown[];
  return parsed.map((entry) => {
    const item = entry as Record<string, unknown>;
    const out: PageReviewMeta118 = { id: item['id'] as string, key: item['key'] as string };
    if (item['source'] !== undefined) out.source = item['source'] as PageReviewSource118;
    if (item['quote'] !== undefined) out.quote = item['quote'] as string;
    if (item['tag'] !== undefined) out.tag = item['tag'] as string;
    if (item['background'] !== undefined) out.background = item['background'] as string;
    return out;
  });
}

/** Reads a stored `pageMeta118` field map; null when absent, partial or invalid. */
export function readPageMeta118(fields: Fields | null | undefined): PageMeta118 | null {
  if (!fields || !isObject(fields)) return null;
  const record = fields as Record<string, unknown>;
  if (!exactKeys(record, ['version', 'featuredReviewId', 'publishedBouquets', 'reviews'], ['version', 'reviews'])) return null;
  if (checkPageMetaVersion118(record['version']) !== null) return null;
  if (record['publishedBouquets'] !== undefined && typeof record['publishedBouquets'] !== 'boolean') return null;
  let featured: string | undefined;
  if (record['featuredReviewId'] !== undefined && record['featuredReviewId'] !== null) {
    if (checkPageReviewMetaId118(record['featuredReviewId']) !== null) return null;
    featured = record['featuredReviewId'] as string;
  }
  const reviews = parsePageReviews(record['reviews']);
  if (reviews === null) return null;
  return {
    version: SIDECAR_VERSION_118,
    ...(featured === undefined ? {} : { featuredReviewId: featured }),
    ...(record['publishedBouquets'] === undefined ? {} : { publishedBouquets: record['publishedBouquets'] as boolean }),
    reviews,
  };
}

/** Canonical field map of a page sidecar, in the same shape the Worker validates. */
export function encodePageMeta118(meta: PageMeta118): Fields {
  const ids = new Set<string>();
  for (const review of meta.reviews) {
    if (ids.has(review.id)) throw new Error('invalid pageMeta118');
    ids.add(review.id);
  }
  const fields: Fields = {
    version: SIDECAR_VERSION_118,
    reviews: JSON.stringify(meta.reviews),
    ...(meta.featuredReviewId === undefined ? {} : { featuredReviewId: meta.featuredReviewId }),
    ...(meta.publishedBouquets === undefined ? {} : { publishedBouquets: meta.publishedBouquets }),
  };
  if (readPageMeta118(fields) === null) throw new Error('invalid pageMeta118');
  return fields;
}

/** Safe reader: any missing/invalid sidecar behaves as empty review metadata. */
export function safePageMeta118(fields: Fields | null | undefined): PageMeta118 {
  return readPageMeta118(fields) ?? emptyPageMeta118();
}

/** True only when the v1.18 lateral explicitly made the bouquets group authoritative. */
export function explicitlyPublishedBouquets118(meta: PageMeta118 | null | undefined): boolean {
  return meta?.publishedBouquets === true;
}

/** Canonical dates with retired fixed annual entries hidden; custom dates are never hidden by this sidecar. */
export function mergeCalendarDates118(dates: Dates547, meta: CalendarMeta118 | null | undefined): Dates547 {
  const removed = new Set(meta?.removedAnnual ?? []);
  if (removed.size === 0) return dates;
  return {
    ...dates,
    annual: dates.annual.filter((entry) => entry.custom || !removed.has(entry.id as FixedAnnualId547)),
  };
}

/** Whether an annual entry is a fixed factory date retired by the lateral mark. */
export function isAnnualRetired118(meta: CalendarMeta118 | null | undefined, id: string): boolean {
  return meta?.removedAnnual.includes(id as FixedAnnualId547) === true;
}

export function toggleRetiredAnnual118(meta: CalendarMeta118, id: FixedAnnualId547, retired: boolean): CalendarMeta118 {
  const set = new Set(meta.removedAnnual);
  if (retired) set.add(id);
  else set.delete(id);
  return {
    version: SIDECAR_VERSION_118,
    removedAnnual: FIXED_ANNUAL_IDS_547.filter((fixed) => set.has(fixed)),
  };
}

/** Metadata bound to the same stable id and current image key of a canonical review. */
export function reviewMeta118For(
  review: Pick<PageReview117, 'id' | 'key'>,
  meta: PageMeta118 | null | undefined,
): PageReviewMeta118 | undefined {
  const entry = meta?.reviews.find((item) => item.id === review.id);
  return entry !== undefined && entry.key === review.key ? entry : undefined;
}

/**
 * Effective featured review over canonical visible reviews. A hidden, removed, re-keyed or unknown choice never
 * survives; it falls back to the first visible review. Returns null when there is no visible review.
 */
export function resolveFeaturedReview118(
  reviews: readonly PageReview117[],
  meta: PageMeta118 | null | undefined,
): string | null {
  const visible = reviews.filter((review) => review.visible);
  if (visible.length === 0) return null;
  const wanted = meta?.featuredReviewId;
  if (wanted !== undefined) {
    const match = visible.find((review) => review.id === wanted);
    if (match !== undefined) return match.id;
  }
  return visible[0]?.id ?? null;
}

/** Removes metadata entries that no longer match a canonical review id+key; returns a new sidecar. */
export function prunePageMeta118(
  page: Pick<SettingPage117, 'reviews'>,
  meta: PageMeta118,
): PageMeta118 {
  const canonical = new Map((page.reviews ?? []).map((review) => [review.id, review.key] as const));
  const reviews = meta.reviews.filter((entry) => canonical.get(entry.id) === entry.key);
  const featured = meta.featuredReviewId;
  const exists = featured !== undefined && canonical.has(featured);
  return {
    version: SIDECAR_VERSION_118,
    ...(featured !== undefined && exists ? { featuredReviewId: featured } : {}),
    ...(meta.publishedBouquets === undefined ? {} : { publishedBouquets: meta.publishedBouquets }),
    reviews,
  };
}

/** True when the sidecar only stores bounded strings and has no cost/private payloads. */
export function isSafeSidecarSize118(entity: 'calendarMeta118' | 'pageMeta118', fields: Fields): boolean {
  const max = entity === 'calendarMeta118' ? CALENDAR_META_MAX_BYTES_118 : PAGE_META_MAX_BYTES_118;
  return byteSize(fields) <= max + 256;
}
