// Accounts of the shop (P-21, change account-roles): a person asks to join from the app, an administrator approves her
// with a role and permissions, changes them or removes her, and anyone can delete her own account. Access itself is
// still the allowlist; `accounts` keeps who each one is. Nobody enters with the link alone: a request only waits.
import {
  cleanName,
  isRole,
  parsePermissions,
  PENDING_LIMIT,
  PENDING_TTL_MS,
  SIN_ACCESO_TTL_MS,
  type AccountEntry,
  type MyAccount,
  type Permission,
  type Role,
} from '../../shared/src/domain/accounts';
import { effectiveAccountStatus } from './account-status';
import { verifyFirebaseIdentity } from './auth';
import type { DeviceContext, Env } from './env';
import { HttpError } from './http';

/** Legacy: an allowlisted account without a row counts as an administrator. Strict only counts explicit active allowlisted administrators. */
const ADMINS_BUT = `SELECT COUNT(*) FROM allowlist l LEFT JOIN accounts a ON a.uid = l.uid WHERE COALESCE(a.role, 'admin') = 'admin' AND a.removed_at IS NULL AND l.uid != ?`;
const STRICT_ADMINS_BUT = `SELECT COUNT(*) FROM allowlist l JOIN accounts a ON a.uid = l.uid WHERE a.role = 'admin' AND a.status = 'activa' AND a.removed_at IS NULL AND l.uid != ?`;
const NOT_ADMIN_BUT = `COALESCE((SELECT CASE WHEN removed_at IS NOT NULL THEN 'colaboradora' ELSE role END FROM accounts WHERE uid = ?), 'admin') != 'admin'`;
const STRICT_NOT_ADMIN_BUT = `NOT EXISTS (SELECT 1 FROM accounts WHERE uid = ? AND role = 'admin' AND status = 'activa' AND removed_at IS NULL)`;
const UID = /^[A-Za-z0-9_-]{1,128}$/;

function objectOf(raw: unknown): Record<string, unknown> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new HttpError('bad_request', { message: 'JSON inválido.' });
  return raw as Record<string, unknown>;
}

/**
 * True when migration 0007 is applied; readers stay compatible with the previous schema for rollback (#562).
 * A PRAGMA failure is not a verified absence: it throws so mutations never run without knowing the schema.
 */
export async function hasProfileColumns(env: Env): Promise<boolean> {
  const { results } = await env.DB.prepare('PRAGMA table_info(accounts)').all<{ name?: string }>();
  const names = new Set((results ?? []).map((row) => row.name));
  const bio = names.has('bio');
  const photo = names.has('photo');
  // Half-applied schema is not a safe pre-0007 database either: refuse before touching rows.
  if (bio !== photo) throw new Error('profile_schema_incompleta');
  return bio;
}

export interface OwnProfileRow {
  name: string | null;
  bio: string | null;
  photo: string | null;
}

/** Reads only the session's own profile, tolerating the pre-0007 schema (bio/photo read as null). */
export async function readOwnProfile(env: Env, uid: string): Promise<OwnProfileRow> {
  if (!(await hasProfileColumns(env))) {
    const row = await env.DB.prepare('SELECT name FROM accounts WHERE uid = ?').bind(uid).first<{ name: string | null }>();
    return { name: row?.name ?? null, bio: null, photo: null };
  }
  const row = await env.DB.prepare('SELECT name, bio, photo FROM accounts WHERE uid = ?')
    .bind(uid).first<{ name: string | null; bio: string | null; photo: string | null }>();
  return { name: row?.name ?? null, bio: row?.bio ?? null, photo: row?.photo ?? null };
}

function cutoff(now: number): string {
  return new Date(now - PENDING_TTL_MS).toISOString();
}

/** Forgets requests nobody answered in 30 days: their name and e-mail are personal data. */
async function forgetOldRequests(env: Env, now: number): Promise<void> {
  await env.DB.prepare("DELETE FROM accounts WHERE status = 'pendiente' AND removed_at IS NULL AND requested_at < ?").bind(cutoff(now)).run();
}

/** Forget removed accounts after 90 days: name and e-mail stay only while access can be given back. */
export async function forgetRemovedAccounts(env: Env, now = Date.now()): Promise<number> {
  const old = new Date(now - SIN_ACCESO_TTL_MS).toISOString();
  const result = await env.DB.prepare(
    "DELETE FROM accounts WHERE removed_at IS NOT NULL AND removed_at < ?",
  ).bind(old).run();
  return result.meta.changes ?? 0;
}

export type RequestStatus = 'pendiente' | 'activa';

/**
 * POST /api/v1/accounts/request: an account created in Firebase asks to join. It never links a device: it waits until an
 * administrator approves it. Asking again keeps one request and refreshes its name and e-mail. A row of someone out of
 * the allowlist (removed by the operator) becomes a request again, without the rights it had.
 */
export async function requestAccess(env: Env, raw: unknown, now = Date.now()): Promise<{ status: RequestStatus }> {
  const body = objectOf(raw);
  const identity = await verifyFirebaseIdentity(env, body.idToken, now);
  const name = cleanName(body.name);
  if (!name) throw new HttpError('bad_request', { message: 'Escribe tu nombre (hasta 60 letras).' });
  const strict = env.isolatedWorkshop !== undefined;
  const profileColumns = await hasProfileColumns(env);
  const known = await env.DB.prepare(
    `SELECT l.uid AS allowed, ${effectiveAccountStatus('a')} AS status FROM (SELECT ? AS uid) q LEFT JOIN allowlist l ON l.uid = q.uid LEFT JOIN accounts a ON a.uid = q.uid`,
  ).bind(identity.uid).first<{ allowed: string | null; status: string | null }>();
  if (known?.status === 'sin_acceso') {
    throw new HttpError('not_allowed', {
      account: 'sin_acceso',
      message: 'Tu cuenta no tiene acceso. Pide a una administradora que te devuelva el acceso.',
    });
  }
  if (known?.allowed && (!strict || known.status === 'activa')) return { status: 'activa' };
  await forgetOldRequests(env, now);
  const nowIso = new Date(now).toISOString();
  // One statement: the cap holds even when requests arrive together (D1 runs one statement at a time).
  const result = await env.DB.prepare(
    `INSERT INTO accounts (uid, email, name, email_verified, role, status, permissions, requested_at)
     SELECT ?, ?, ?, ?, 'colaboradora', 'pendiente', '[]', ?
     WHERE EXISTS (SELECT 1 FROM accounts WHERE uid = ?) OR (SELECT COUNT(*) FROM accounts WHERE status = 'pendiente' AND removed_at IS NULL) < ?
     ON CONFLICT (uid) DO UPDATE SET name = excluded.name, email = excluded.email, email_verified = excluded.email_verified,
       requested_at = excluded.requested_at, status = 'pendiente', role = 'colaboradora', permissions = '[]', decided_at = NULL,
       decided_by = NULL, removed_at = NULL, removed_by = NULL${profileColumns ? ', bio = NULL, photo = NULL' : ''}
       WHERE (accounts.status = 'pendiente' OR accounts.uid NOT IN (SELECT uid FROM allowlist))
         AND accounts.removed_at IS NULL`,
  ).bind(identity.uid, identity.email, name, identity.emailVerified ? 1 : 0, nowIso, identity.uid, PENDING_LIMIT).run();
  if (!result.meta.changes) {
    // Approved between the two reads: she already has access.
    const active = strict
      ? await env.DB.prepare("SELECT l.uid FROM allowlist l JOIN accounts a ON a.uid = l.uid WHERE l.uid = ? AND a.status = 'activa' AND a.removed_at IS NULL").bind(identity.uid).first()
      : await env.DB.prepare('SELECT uid FROM allowlist WHERE uid = ?').bind(identity.uid).first();
    if (active) return { status: 'activa' };
    throw new HttpError('rate_limited', { message: 'Hay muchas solicitudes esperando. Pide a una administradora que las revise.' });
  }
  return { status: 'pendiente' };
}

/** GET /api/v1/account: who this device is, with how many requests wait when she is an administrator. */
export async function myAccount(env: Env, device: DeviceContext, now = Date.now()): Promise<MyAccount> {
  const row = await readOwnProfile(env, device.uid);
  const account: MyAccount = {
    uid: device.uid, name: row.name, role: device.role, permissions: device.permissions, bio: row.bio, photo: row.photo,
  };
  if (device.role === 'admin') {
    const waiting = await env.DB.prepare("SELECT COUNT(*) AS n FROM accounts WHERE status = 'pendiente' AND removed_at IS NULL AND requested_at >= ?")
      .bind(cutoff(now)).first<{ n: number }>();
    account.pending = waiting?.n ?? 0;
  }
  return account;
}

function requireAdmin(device: DeviceContext): void {
  if (device.role !== 'admin') throw new HttpError('not_allowed', { message: 'Solo una administradora puede hacer esto.' });
}

interface AccountRow {
  uid: string;
  email: string | null;
  name: string | null;
  email_verified: number;
  role: string | null;
  status: string | null;
  permissions: string | null;
  requested_at: string | null;
  removed_at: string | null;
  bio?: string | null;
  photo?: string | null;
}

/** GET /api/v1/accounts: requests and members, for an administrator. Founders without a row show as administrators. */
export async function listAccounts(env: Env, device: DeviceContext, now = Date.now()): Promise<{ accounts: AccountEntry[] }> {
  requireAdmin(device);
  await forgetOldRequests(env, now);
  await forgetRemovedAccounts(env, now);
  const strict = env.isolatedWorkshop !== undefined;
  const profile = await hasProfileColumns(env);
  const extraA = profile ? 'a.bio, a.photo' : 'NULL AS bio, NULL AS photo';
  const extra = profile ? 'bio, photo' : 'NULL AS bio, NULL AS photo';
  const { results } = await env.DB.prepare(
    strict
      ? `SELECT l.uid AS uid, a.email, a.name, COALESCE(a.email_verified, 0) AS email_verified, a.role,
           ${effectiveAccountStatus('a', "'activa'")} AS status, a.permissions, a.requested_at,
           a.removed_at AS removed_at, ${extraA}
         FROM allowlist l JOIN accounts a ON a.uid = l.uid
         WHERE a.status = 'activa' AND a.removed_at IS NULL AND a.role IN ('admin', 'colaboradora')
         UNION ALL
         SELECT uid, email, name, email_verified,
                CASE WHEN status = 'pendiente' AND removed_at IS NULL THEN 'colaboradora' ELSE role END AS role,
                ${effectiveAccountStatus()} AS status, permissions, requested_at,
                removed_at, ${extra}
         FROM accounts
         WHERE status = 'pendiente' OR removed_at IS NOT NULL
         ORDER BY 6 DESC, 8`
      : `SELECT l.uid AS uid, a.email, a.name, COALESCE(a.email_verified, 0) AS email_verified, COALESCE(a.role, 'admin') AS role,
           ${effectiveAccountStatus('a', "'activa'")} AS status, a.permissions, a.requested_at,
           a.removed_at AS removed_at, ${extraA}
         FROM allowlist l LEFT JOIN accounts a ON a.uid = l.uid
         UNION ALL
         SELECT uid, email, name, email_verified, role, ${effectiveAccountStatus()} AS status, permissions, requested_at,
                removed_at, ${extra}
         FROM accounts
         WHERE (status = 'pendiente' OR removed_at IS NOT NULL) AND uid NOT IN (SELECT uid FROM allowlist)
         ORDER BY 6 DESC, 8`,
  ).all<AccountRow>();
  return {
    accounts: results.map((row) => {
      const role: Role = row.role === 'colaboradora' ? 'colaboradora' : 'admin';
      const status = row.status === 'pendiente' ? 'pendiente' : row.status === 'sin_acceso' ? 'sin_acceso' : 'activa';
      return {
        uid: row.uid, name: row.name, email: row.email, emailVerified: row.email_verified === 1, role,
        status,
        permissions: role === 'admin' ? [] : parsePermissions(row.permissions), requestedAt: row.requested_at,
        removedAt: status === 'sin_acceso' ? row.removed_at : null,
        bio: status === 'activa' ? row.bio ?? null : null,
        photo: status === 'activa' ? row.photo ?? null : null,
      };
    }),
  };
}

function rightsOf(body: Record<string, unknown>): { role: Role; permissions: Permission[] } {
  if (!isRole(body.role)) throw new HttpError('bad_request', { message: 'Rol desconocido.' });
  return { role: body.role, permissions: body.role === 'admin' ? [] : parsePermissions(body.permissions) };
}

const LAST_ADMIN = () => new HttpError('bad_request', { account: 'last_admin', message: 'MACA necesita al menos una administradora.' });

/** POST /api/v1/accounts/:uid with an action, for an administrator. */
export async function changeAccount(env: Env, device: DeviceContext, uid: string, raw: unknown, now = Date.now()): Promise<{ uid: string; status: 'activa' | 'quitada' | 'rechazada' }> {
  requireAdmin(device);
  const body = objectOf(raw);
  if (!UID.test(uid)) throw new HttpError('bad_request', { message: 'Cuenta desconocida.' });
  // Nadie se cambia su propia cuenta desde Personas: la baja propia va por /api/v1/account/delete.
  if (uid === device.uid) {
    throw new HttpError('not_allowed', { message: 'No puedes cambiar tu propia cuenta aquí. Hazlo desde «Mi cuenta».' });
  }
  const nowIso = new Date(now).toISOString();
  switch (body.action) {
    case 'aprobar': {
      const { role, permissions } = rightsOf(body);
      const statements = [
        ...(env.isolatedWorkshop !== undefined
          ? [
              // Rotate credentials instead of setting revoked_at: revoked_at means theft and wipes unrelated accounts.
              // Only this pending uid's still-unrevoked devices change; explicit revocations and record identities stay intact.
              // Old credentials stop authenticating and force a fresh password, while parked work survives.
              env.DB.prepare(
                "UPDATE devices SET credential_hash = lower(hex(randomblob(32))) WHERE uid = ? AND revoked_at IS NULL AND EXISTS (SELECT 1 FROM accounts WHERE uid = ? AND status = 'pendiente' AND removed_at IS NULL)",
              ).bind(uid, uid),
            ]
          : []),
        env.DB.prepare(
          "UPDATE accounts SET status = 'activa', role = ?, permissions = ?, decided_at = ?, decided_by = ?, removed_at = NULL, removed_by = NULL WHERE uid = ? AND status = 'pendiente' AND removed_at IS NULL",
        ).bind(role, JSON.stringify(permissions), nowIso, device.uid, uid),
        // Only a request just approved enters the allowlist: the same batch, so neither happens without the other.
        // decided_at and decided_by of this very approval: an old «activa» row out of the allowlist is not let back in.
        env.DB.prepare(
          "INSERT INTO allowlist (uid) SELECT uid FROM accounts WHERE uid = ? AND status = 'activa' AND removed_at IS NULL AND decided_at = ? AND decided_by = ? ON CONFLICT (uid) DO NOTHING",
        ).bind(uid, nowIso, device.uid),
      ];
      const results = await env.DB.batch(statements);
      const update = results[env.isolatedWorkshop !== undefined ? 1 : 0];
      if (!update?.meta.changes) throw new HttpError('not_found', { message: 'Esa solicitud ya no está.' });
      return { uid, status: 'activa' };
    }
    case 'devolver': {
      // Back to active with the previous role and permissions; the allowlist row returns in the same batch.
      // In the isolated workshop old phones must prove themselves again, exactly like `aprobar`: rotate credentials.
      const strict = env.isolatedWorkshop !== undefined;
      // Resolve the profile schema before mutating: a transient PRAGMA failure must not re-expose a legacy profile.
      const clearProfile = (await hasProfileColumns(env)) ? ', bio = NULL, photo = NULL' : '';
      const rotate = strict
        ? [
            env.DB.prepare(
              "UPDATE devices SET credential_hash = lower(hex(randomblob(32))) WHERE uid = ? AND revoked_at IS NULL AND EXISTS (SELECT 1 FROM accounts WHERE uid = ? AND removed_at IS NOT NULL)",
            ).bind(uid, uid),
          ]
        : [];
      const results = await env.DB.batch([
        ...rotate,
        env.DB.prepare(
          `UPDATE accounts SET status = 'activa', removed_at = NULL, removed_by = NULL, decided_at = ?, decided_by = ?${clearProfile} WHERE uid = ? AND removed_at IS NOT NULL`,
        ).bind(nowIso, device.uid, uid),
        env.DB.prepare(
          "INSERT INTO allowlist (uid) SELECT uid FROM accounts WHERE uid = ? AND status = 'activa' AND removed_at IS NULL AND decided_at = ? AND decided_by = ? ON CONFLICT (uid) DO NOTHING",
        ).bind(uid, nowIso, device.uid),
      ]);
      const update = results[strict ? 1 : 0];
      if (!update?.meta.changes) throw new HttpError('not_found', { message: 'Esa cuenta ya no está sin acceso.' });
      return { uid, status: 'activa' };
    }
    case 'rechazar': {
      // A refused request is forgotten: nothing personal stays. She may ask again, within the cap of pending requests.
      const result = env.isolatedWorkshop !== undefined
        ? (await env.DB.batch([
            env.DB.prepare(
              "DELETE FROM allowlist WHERE uid = ? AND EXISTS (SELECT 1 FROM accounts WHERE uid = ? AND status = 'pendiente' AND removed_at IS NULL)",
            ).bind(uid, uid),
            env.DB.prepare("DELETE FROM accounts WHERE uid = ? AND status = 'pendiente' AND removed_at IS NULL").bind(uid),
          ]))[1]!
        : await env.DB.prepare("DELETE FROM accounts WHERE uid = ? AND status = 'pendiente' AND removed_at IS NULL AND uid NOT IN (SELECT uid FROM allowlist)")
          .bind(uid).run();
      if (!result.meta.changes) throw new HttpError('not_found', { message: 'Esa solicitud ya no está.' });
      return { uid, status: 'rechazada' };
    }
    case 'cambiar': {
      const { role, permissions } = rightsOf(body);
      const strict = env.isolatedWorkshop !== undefined;
      const membership = strict
        ? "SELECT l.uid FROM allowlist l JOIN accounts a ON a.uid = l.uid WHERE l.uid = ? AND a.status = 'activa' AND a.removed_at IS NULL"
        : 'SELECT uid FROM allowlist WHERE uid = ? AND NOT EXISTS (SELECT 1 FROM accounts WHERE uid = allowlist.uid AND removed_at IS NOT NULL)';
      if (!(await env.DB.prepare(membership).bind(uid).first())) {
        throw new HttpError('not_found', { message: 'Esa cuenta ya no está.' });
      }
      // One statement: the last administrator never becomes a collaborator, even with two changes at once.
      const result = strict
        ? await env.DB.prepare(
            `UPDATE accounts SET role = ?, permissions = ?, decided_at = ?, decided_by = ?
             WHERE uid = ? AND status = 'activa' AND removed_at IS NULL AND EXISTS (SELECT 1 FROM allowlist WHERE uid = ?) AND (? = 'admin' OR (${STRICT_ADMINS_BUT}) >= 1)`,
          ).bind(role, JSON.stringify(permissions), nowIso, device.uid, uid, uid, role, uid).run()
        : await env.DB.prepare(
            `INSERT INTO accounts (uid, role, status, permissions, decided_at, decided_by)
             SELECT ?, ?, 'activa', ?, ?, ? WHERE EXISTS (SELECT 1 FROM allowlist WHERE uid = ?)
             AND NOT EXISTS (SELECT 1 FROM accounts WHERE uid = ? AND removed_at IS NOT NULL)
             AND (? = 'admin' OR (${ADMINS_BUT}) >= 1)
             ON CONFLICT (uid) DO UPDATE SET role = excluded.role, permissions = excluded.permissions, decided_at = excluded.decided_at,
               decided_by = excluded.decided_by WHERE accounts.removed_at IS NULL`,
          ).bind(uid, role, JSON.stringify(permissions), nowIso, device.uid, uid, uid, role, uid).run();
      if (!result.meta.changes) {
        // Removed meanwhile (quitar won the race) or the last administrator.
        if (!(await env.DB.prepare(membership).bind(uid).first())) throw new HttpError('not_found', { message: 'Esa cuenta ya no está.' });
        throw LAST_ADMIN();
      }
      return { uid, status: 'activa' };
    }
    case 'quitar': {
      if (env.HOLD_ACCOUNT_REMOVAL117 === 'true') throw new HttpError('bad_request', { message: 'La opción de quitar acceso estará disponible al terminar la actualización.' });
      // Her phones erase only her data at their next sync (D-054); other accounts' work stays.
      const strict = env.isolatedWorkshop !== undefined;
      const notAdmin = strict ? STRICT_NOT_ADMIN_BUT : NOT_ADMIN_BUT;
      const adminsBut = strict ? STRICT_ADMINS_BUT : ADMINS_BUT;
      // Must resolve before any write: a failed PRAGMA aborts instead of revoking without clearing the profile.
      const clearProfile = (await hasProfileColumns(env)) ? ', bio = NULL, photo = NULL' : '';
      // In strict only an active account becomes sin_acceso. In legacy a founder in the allowlist without an accounts
      // row is an admin (same rule as auth.ts): she gets a row with removed_at and removed_by, so «Devolver acceso»
      // finds her (#557 m7). Last-admin protection is the same in both paths: no false LAST_ADMIN.
      const updateAccounts = strict
        ? env.DB.prepare(
            `UPDATE accounts SET removed_at = ?, removed_by = ?${clearProfile}
             WHERE uid = ? AND status = 'activa' AND removed_at IS NULL AND uid IN (SELECT uid FROM allowlist) AND (${notAdmin} OR (${adminsBut}) >= 1)`,
          ).bind(nowIso, device.uid, uid, uid, uid)
        : env.DB.prepare(
            `INSERT INTO accounts (uid, role, status, permissions, removed_at, removed_by)
             SELECT ?, 'admin', 'activa', '[]', ?, ?
             WHERE ? IN (SELECT uid FROM allowlist) AND (${notAdmin} OR (${adminsBut}) >= 1)
             ON CONFLICT (uid) DO UPDATE SET removed_at = excluded.removed_at, removed_by = excluded.removed_by${clearProfile}
               WHERE accounts.removed_at IS NULL`,
          ).bind(uid, nowIso, device.uid, uid, uid, uid);
      const removeAllowlist = strict
        ? env.DB.prepare(
            `DELETE FROM allowlist WHERE uid = ? AND EXISTS (SELECT 1 FROM accounts WHERE uid = ? AND removed_at IS NOT NULL)`,
          ).bind(uid, uid)
        : env.DB.prepare(
            `DELETE FROM allowlist WHERE uid = ?
             AND (uid NOT IN (SELECT uid FROM accounts WHERE status = 'activa' AND removed_at IS NULL)
                  OR EXISTS (SELECT 1 FROM accounts WHERE uid = ? AND removed_at IS NOT NULL))
             AND (${notAdmin} OR (${adminsBut}) >= 1)`,
          ).bind(uid, uid, uid, uid);
      const [, removed] = await env.DB.batch([updateAccounts, removeAllowlist]);
      if (!removed?.meta.changes) {
        if (await env.DB.prepare('SELECT uid FROM allowlist WHERE uid = ?').bind(uid).first()) throw LAST_ADMIN();
        throw new HttpError('not_found', { message: 'Esa cuenta ya no está.' });
      }
      return { uid, status: 'quitada' };
    }
    default:
      throw new HttpError('bad_request', { message: 'Acción desconocida.' });
  }
}

/**
 * POST /api/v1/account/delete: she deletes her own account with a password typed in the last five minutes. Her access,
 * her row go, and her phones stop at their next request (D-054); the shop's records she wrote stay, signed by an id that no longer names anyone. The app then
 * deletes the Firebase account with the same token. The last administrator cannot leave.
 */
export async function deleteOwnAccount(env: Env, raw: unknown, now = Date.now()): Promise<{ deleted: true }> {
  const { uid } = await verifyFirebaseIdentity(env, objectOf(raw).idToken, now);
  const strict = env.isolatedWorkshop !== undefined;
  const notAdmin = strict ? STRICT_NOT_ADMIN_BUT : NOT_ADMIN_BUT;
  const adminsBut = strict ? STRICT_ADMINS_BUT : ADMINS_BUT;
  const [removed] = await env.DB.batch([
    env.DB.prepare(
      `DELETE FROM allowlist WHERE uid = ? AND (${notAdmin} OR (${adminsBut}) >= 1)`,
    ).bind(uid, uid, uid),
    // A removed account can delete itself with a fresh Firebase token too: deletes its `sin_acceso` row.
    env.DB.prepare("DELETE FROM accounts WHERE uid = ? AND (uid NOT IN (SELECT uid FROM allowlist) OR removed_at IS NOT NULL)").bind(uid),
    // Her phones are not revoked: out of the allowlist they get device_revoked with revoked: 'account' and erase only her
    // data (D-054), so work another account parked on a shared phone stays (revisión independiente, M1).
  ]);
  if (!removed?.meta.changes && (await env.DB.prepare('SELECT uid FROM allowlist WHERE uid = ?').bind(uid).first())) throw LAST_ADMIN();
  return { deleted: true };
}
