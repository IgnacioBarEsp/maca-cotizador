import type { Permission, Role } from '../../shared/src/domain/accounts';
import { canonicalInstant117 } from '../../shared/src/domain/club-redemption117';
import type { BackupParams } from './backup';

export interface Env {
  DB: D1Database;
  KV: KVNamespace;
  /** Public Firebase project id; the web API key stays in the client and is not a secret. */
  FIREBASE_PROJECT_ID: string;
  /** Daily backup Workflow (D-036). */
  BACKUP_WORKFLOW: Workflow<BackupParams>;
  /** MACA's RSA-OAEP public key as a JWK; public, not a secret. Without it no backup is written. */
  BACKUP_PUBLIC_JWK?: string;
  /**
   * Workers Rate Limiting binding (X-02 m3), keyed by client IP before authentication and by account after it.
   * Required for API requests unless local or test diagnostics are enabled.
   */
  RATE_LIMITER?: RateLimit;
  /** "1" adds the x-d1-statements and x-batch-retries headers (QA checks only, X-02 m7). */
  DIAGNOSTICS?: string;
  /**
   * Workshop whose Mi página the public read-only routes publish (#565). Unset: both public routes answer 404. With the
   * isolated entry it must equal WORKSHOP_ID. #640: only the real active workshop may publish its public page; it must
   * match WORKSHOP_ID.
   */
  PUBLIC_PAGE_WORKSHOP?: string;
  /** Workers Rate Limiting binding of the public page JSON, 60 requests a minute per address (hot-patch.md of #565). */
  PUBLIC_RATE_LIMITER?: RateLimit;
  /** Workers Rate Limiting binding of the public page images, 240 requests a minute per address (hot-patch.md of #565). */
  PUBLIC_IMAGE_RATE_LIMITER?: RateLimit;
  /**
   * Secret shared with the landing's Pages function (its PAGINA_API_SECRETO, same value; set with `wrangler secret put`,
   * never in the repository). With it, and only on the two public paths, the visitor address the function forwards
   * counts for the rate limits instead of Cloudflare's own address. Unset or shorter than 32: cf-connecting-ip counts.
   */
  PUBLIC_PAGE_PROXY_SECRET?: string;
  /** "true" holds account removal during the current update (#557). */
  HOLD_ACCOUNT_REMOVAL117?: string;
  /** "true" holds the #615 reader phase: material presentation lists and presentation stock rows off. */
  HOLD_MATERIAL_PRESENTATIONS117?: string;
  /**
   * "true" enables the v1.17 order-extension writers (#624 counter sale and reversal, #622 «Editar entrega»,
   * #560 tracking fields and trackNew117, #94 platform orders) in the Worker before the cut; readers stay
   * compatible and replays/native sales stay available. Only the exact literal "true" enables them; absent,
   * false or aliases keep them blocked.
   */
  ORDER_EXTENSIONS117_ENABLED?: string;
  /**
   * #566/#640 (D-063 p7): only the exact literal "true" enables Club redemption/gift writes in the Worker. Absent or any
   * other value holds new Club writes; reads, existing data and prior valid replays stay working. The DIAGNOSTICS
   * fixture keeps the old tests writing by default; production never sets DIAGNOSTICS=1.
   */
  CLUB_REDEMPTION117_ENABLED?: string;
  /**
   * #566/#640: canonical ISO instant (`toISOString()` form) of the first paused reader publication. Only legacy
   * historical uploads before this instant are accepted. Missing or malformed values reject historical uploads and
   * never disable a valid current redemption; required to activate the p7 workshop.
   */
  CLUB_HISTORICAL_CUTOFF117?: string;
  /** "1" monta el seguimiento público (#560); cualquier otro valor responde 404 (reversión). */
  PUBLIC_TRACK?: string;
  /**
   * #635/#640: exact literal "true" enables #635 reversible discard/restore of an own paired v1.17 quote draft in the
   * Worker. Only the exact literal "true" enables these writes; absent, false or aliases keep them blocked while
   * replays stay idempotent, and production requires it for the active p7 workshop.
   */
  QUOTE_DRAFT_DISCARD117_ENABLED?: string;
  /**
   * "true" enables the v1.17 client-profile extension writers (#636 portrait117 and instagramHandle117) in the
   * Worker before the cut; ordinary client fields stay free and replays remain compatible. Only the exact literal
   * "true" enables them; absent, false or aliases keep them paused.
   */
  CLIENT_PROFILE_EXTENSIONS117_ENABLED?: string;
  /**
   * #629: only the exact literal "true" enables the authenticated join/keep-separate/split/undo writes.
   * Absent, false or aliases keep the HTTP writers paused while the authorized projection stays live.
   */
  CLIENT_PROFILES_WRITES117?: string;
  /** "true" enables the v1.17 page editor writes (#565 p7); only the exact literal "true" enables them. */
  PAGE_EDITOR117_ENABLED?: string;
  /** #651 rollback switch: only the exact literal "true" pauses automatic and manual workshop cleaning. */
  RETENTION118_PAUSED?: string;
  /** Workers Rate Limiting del seguimiento público: 10 consultas por minuto por dirección (#560). */
  TRACK_RATE_LIMITER?: RateLimit;
  /** Set only by the isolated server entry; legacy requests leave it undefined. */
  isolatedWorkshop?: { id: unknown };
  /** Cloudflare version metadata binding, present only in workshop deployments. */
  MACA_VERSION_METADATA?: { id: string };
}

export interface DeviceContext {
  id: string;
  code: string;
  uid: string;
  /** Role and permissions of the device's account (P-21); an administrator may write everything. */
  role: Role;
  permissions: Permission[];
}

/** #615: only the exact marker, typed on Env, holds writes; aliases and other values do not. */
export function presentationWriterHeld(env: Env): boolean {
  return env.HOLD_MATERIAL_PRESENTATIONS117 === 'true';
}

/** #624/#560/#622/#94: only the exact literal "true" enables order-extension writes; duplicates and native sales stay free. */
export function orderExtensions117Enabled(env: Pick<Env, 'ORDER_EXTENSIONS117_ENABLED'>): boolean {
  return env.ORDER_EXTENSIONS117_ENABLED === 'true';
}

/** #565 p7: only the exact literal "true" enables the page editor writes; absent, false or aliases keep it off. */
export function pageEditor117Enabled(env: Pick<Env, 'PAGE_EDITOR117_ENABLED'>): boolean {
  return env.PAGE_EDITOR117_ENABLED === 'true';
}

/** #651 rollback: cleaning stays inert while this exact flag is set; absent or any other value keeps it available. */
export function retention118Paused(env: Pick<Env, 'RETENTION118_PAUSED'>): boolean {
  return env.RETENTION118_PAUSED === 'true';
}

/** Alias kept for callers of the branch name. */
export const pageEditorEnabled117 = pageEditor117Enabled;

/** #624 alias kept for callers of the branch name. */
export const orderExtensionsEnabled117 = orderExtensions117Enabled;

/** #640: all four p7 writers require the exact literal "true"; aliases or absent values stay paused. */
export function workshopP7WritersEnabled(env: Pick<
  Env,
  | 'QUOTE_DRAFT_DISCARD117_ENABLED'
  | 'CLIENT_PROFILE_EXTENSIONS117_ENABLED'
  | 'CLUB_REDEMPTION117_ENABLED'
  | 'PAGE_EDITOR117_ENABLED'
>): boolean {
  return env.QUOTE_DRAFT_DISCARD117_ENABLED === 'true'
    && env.CLIENT_PROFILE_EXTENSIONS117_ENABLED === 'true'
    && env.CLUB_REDEMPTION117_ENABLED === 'true'
    && env.PAGE_EDITOR117_ENABLED === 'true';
}

const ISO_UTC_CANONICAL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;
const ISO_UTC_WITH_ZONE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?(Z|[+-]\d{2}:\d{2})$/;

function daysInMonth(year: number, month: number): number {
  if (month === 2) return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** #640: true only for a canonical ISO UTC instant with no impossible date. */
export function isCanonicalIsoUtc(value: unknown): value is string {
  if (typeof value !== 'string' || !ISO_UTC_CANONICAL.test(value)) return false;
  const at = Date.parse(value);
  if (!Number.isFinite(at)) return false;
  const canonical = new Date(at).toISOString();
  return value.length === 20
    ? canonical === `${value.slice(0, 19)}.000Z`
    : canonical === value;
}

/** #640: normalizes an official ISO timestamp with an explicit timezone to canonical UTC; null otherwise. */
export function normalizeIsoUtc(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const match = ISO_UTC_WITH_ZONE.exec(value);
  if (!match) return null;
  const zone = match[8];
  if (zone === undefined) return null;
  const [, yearText, monthText, dayText, hourText, minuteText, secondText, fraction] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);
  if (
    month < 1 || month > 12 ||
    day < 1 || day > daysInMonth(year, month) ||
    hour > 23 || minute > 59 || second > 59
  ) return null;
  let offsetMinutes = 0;
  if (zone !== 'Z') {
    const zoneHourText = zone.slice(1, 3);
    const zoneMinuteText = zone.slice(4, 6);
    const zoneHour = Number(zoneHourText);
    const zoneMinute = Number(zoneMinuteText);
    if (zoneHour > 23 || zoneMinute > 59) return null;
    offsetMinutes = (zone.startsWith('+') ? 1 : -1) * (zoneHour * 60 + zoneMinute);
  }
  const milliseconds = fraction ? Number(fraction.slice(0, 3).padEnd(3, '0')) : 0;
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, milliseconds);
  const at = date.getTime() - offsetMinutes * 60_000;
  return Number.isFinite(at) ? new Date(at).toISOString() : null;
}

/**
 * #640: a single configured p7 state derived only from env, never from the request.
 * Pause requires every writer flag absent or exactly "false" and PUBLIC_PAGE_WORKSHOP absent or empty.
 * Active requires every writer flag exactly "true", the real workshop matching PUBLIC_PAGE_WORKSHOP and a valid Club cutoff.
 * Anything else is invalid so the strict p7 health probe rejects it.
 */
export function workshopP7State(env: Pick<
  Env,
  | 'QUOTE_DRAFT_DISCARD117_ENABLED'
  | 'CLIENT_PROFILE_EXTENSIONS117_ENABLED'
  | 'CLUB_REDEMPTION117_ENABLED'
  | 'PAGE_EDITOR117_ENABLED'
  | 'PUBLIC_PAGE_WORKSHOP'
  | 'CLUB_HISTORICAL_CUTOFF117'
> & { WORKSHOP_ID?: unknown }): 'activo' | 'pausa' | 'invalido' {
  const flags = [
    env.QUOTE_DRAFT_DISCARD117_ENABLED,
    env.CLIENT_PROFILE_EXTENSIONS117_ENABLED,
    env.CLUB_REDEMPTION117_ENABLED,
    env.PAGE_EDITOR117_ENABLED,
  ];
  const publicWorkshop = env.PUBLIC_PAGE_WORKSHOP;
  const cutoff = env.CLUB_HISTORICAL_CUTOFF117;
  if (
    flags.every((flag) => flag === undefined || flag === 'false')
    && (publicWorkshop === undefined || publicWorkshop === '')
    && (cutoff === undefined || cutoff === '' || isCanonicalIsoUtc(cutoff))
  ) return 'pausa';
  const workshop = env.WORKSHOP_ID;
  const validWorkshop = typeof workshop === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(workshop);
  return flags.every((flag) => flag === 'true')
    && validWorkshop
    && workshop === publicWorkshop
    && isCanonicalIsoUtc(env.CLUB_HISTORICAL_CUTOFF117)
    ? 'activo'
    : 'invalido';
}

/** #640: true only for the real active workshop with every p7 writer enabled. */
export function workshopP7Active(env: Parameters<typeof workshopP7State>[0]): boolean {
  return workshopP7State(env) === 'activo';
}

/** #636: only the exact literal "true" enables client-profile extension writes; ordinary client fields stay free. */
export function clientProfileExtensions117Enabled(env: Pick<Env, 'CLIENT_PROFILE_EXTENSIONS117_ENABLED'>): boolean {
  return env.CLIENT_PROFILE_EXTENSIONS117_ENABLED === 'true';
}

export const clientProfileExtensionsEnabled117 = clientProfileExtensions117Enabled;

/** #629: only the exact literal "true" enables client-profile reunion HTTP writes; default is paused. */
export function clientProfilesWrites117Enabled(env: Pick<Env, 'CLIENT_PROFILES_WRITES117'>): boolean {
  return env.CLIENT_PROFILES_WRITES117 === 'true';
}

export const clientProfilesWritesEnabled117 = clientProfilesWrites117Enabled;

/**
 * #566 (D-063 p7): only the exact literal "true" enables Club writes. When the flag is absent, DIAGNOSTICS=1 fixtures
 * keep their previous behavior; outside those fixtures (production) the default is false. Any explicit value other
 * than "true" disables the writes, including inside fixtures.
 */
export function clubRedemption117Enabled(env: Pick<Env, 'CLUB_REDEMPTION117_ENABLED' | 'DIAGNOSTICS'>): boolean {
  if (env.CLUB_REDEMPTION117_ENABLED !== undefined) return env.CLUB_REDEMPTION117_ENABLED === 'true';
  return env.DIAGNOSTICS === '1';
}

/** #566: canonical historical cutoff from the environment, or null when absent or not a canonical ISO instant. */
export function clubHistoricalCutoff117(env: Pick<Env, 'CLUB_HISTORICAL_CUTOFF117'>): string | null {
  return canonicalInstant117(env.CLUB_HISTORICAL_CUTOFF117);
}

/** #635: only the exact literal "true" enables new paired draft discard/restore writes; aliases keep them blocked. */
export function quoteDraftDiscard117Enabled(env: Pick<Env, 'QUOTE_DRAFT_DISCARD117_ENABLED'>): boolean {
  return env.QUOTE_DRAFT_DISCARD117_ENABLED === 'true';
}

/** #635 alias in the same order as the existing order-extensions helpers. */
export const quoteDraftDiscardEnabled117 = quoteDraftDiscard117Enabled;
