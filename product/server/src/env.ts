import type { Permission, Role } from '../../shared/src/domain/accounts';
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
   * isolated entry it must equal WORKSHOP_ID.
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
  /** "true" enables the v1.17 page editor writes (#565 p7); only the exact literal "true" enables them. */
  PAGE_EDITOR117_ENABLED?: string;
  /** "1" monta el seguimiento público (#560); cualquier otro valor responde 404 (reversión). */
  PUBLIC_TRACK?: string;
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

/** Alias kept for callers of the branch name. */
export const pageEditorEnabled117 = pageEditor117Enabled;

/** #624 alias kept for callers of the branch name. */
export const orderExtensionsEnabled117 = orderExtensions117Enabled;
