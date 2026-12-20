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
  /** "true" holds account removal during the current update (#557). */
  HOLD_ACCOUNT_REMOVAL117?: string;
  /** "true" holds the #615 reader phase: material presentation lists and presentation stock rows off. */
  HOLD_MATERIAL_PRESENTATIONS117?: string;
  /**
   * "true" enables the v1.17 order-extension writers (#622 «Editar entrega» and #560 tracking fields and
   * trackNew117) in the Worker before the #628 cut; readers stay compatible. Only the exact literal "true"
   * enables them; absent or any other value keeps them blocked.
   */
  ORDER_EXTENSIONS117_ENABLED?: string;
  /**
   * #566 (D-063 p7): only the exact literal "true" enables Club redemption/gift writes in the Worker. Absent or any
   * other value holds new Club writes; reads, existing data and prior valid replays stay working. The DIAGNOSTICS
   * fixture keeps the old tests writing by default; production never sets DIAGNOSTICS=1.
   */
  CLUB_REDEMPTION117_ENABLED?: string;
  /**
   * #566: canonical ISO instant (`toISOString()` form) of the first paused reader publication. Only legacy historical
   * uploads before this instant are accepted. Missing or malformed values reject historical uploads and never
   * disable a valid current redemption.
   */
  CLUB_HISTORICAL_CUTOFF117?: string;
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

/** #560/#622/#628: only the exact literal "true" enables order-extension writes (tracking and «Editar entrega»); absent, false or aliases keep them blocked. */
export function orderExtensions117Enabled(env: Pick<Env, 'ORDER_EXTENSIONS117_ENABLED'>): boolean {
  return env.ORDER_EXTENSIONS117_ENABLED === 'true';
}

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
