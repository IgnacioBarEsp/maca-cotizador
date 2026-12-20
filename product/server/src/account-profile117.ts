// Own profile (#562): only the active session edits its own account (never an id from the body),
// name is unique among active accounts and photo is a valid 240x240 JPEG up to 30 KB.
import {
  PROFILE_BIO_MAX,
  PROFILE_PHOTO_MAX_BYTES,
  PROFILE_PHOTO_PREFIX,
  PROFILE_PHOTO_SIZE,
  cleanBio,
  cleanProfileName,
  profileNameKey,
  type MyAccount,
} from '../../shared/src/domain/accounts';
import { effectiveAccountStatus } from './account-status';
import { hasProfileColumns, myAccount } from './accounts';
import type { DeviceContext, Env } from './env';
import { HttpError } from './http';

function objectOf(raw: unknown): Record<string, unknown> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new HttpError('bad_request', { message: 'JSON inválido.' });
  return raw as Record<string, unknown>;
}

const NAME_TAKEN = () => new HttpError('bad_request', { message: 'Escribe un nombre distinto. Puedes añadir un apellido.' });
const BAD_PHOTO = () => new HttpError('bad_request', { message: 'No se pudo abrir esa foto. Prueba otra.' });
const NOT_ALLOWED = () => new HttpError('not_allowed', { message: 'Solo una cuenta activa puede editar su perfil.' });
export const PROFILE_SCHEMA_UNAVAILABLE_MESSAGE =
  'No se puede guardar el perfil porque falta completar la actualización de la base de datos. Inténtalo de nuevo en unos minutos.';
/** Operational 503 while migration 0007 is pending: never pretend to save name/bio/photo without its columns. */
export class ProfileSchemaUnavailableError extends HttpError {
  readonly status = 503;
  constructor() {
    super('server_error', { message: PROFILE_SCHEMA_UNAVAILABLE_MESSAGE });
  }
}
const PROFILE_KEYS = new Set(['name', 'bio', 'photo']);

function hasOwn(body: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(body, key);
}

function isSof(marker: number): boolean {
  return marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
}

/** Structural JPEG check: SOI, one SOF with 8-bit 240x240 frame, SOS and EOI, within 30 KB. */
export function isValidProfileJpeg(bytes: Uint8Array): boolean {
  if (bytes.length < 4 || bytes.length > PROFILE_PHOTO_MAX_BYTES) return false;
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return false;
  let index = 2;
  let width = 0;
  let height = 0;
  let sof = false;
  let sos = false;
  while (index < bytes.length) {
    if (bytes[index] !== 0xff) return false;
    while (index < bytes.length && bytes[index] === 0xff) index += 1;
    if (index >= bytes.length) return false;
    const marker = bytes[index]!;
    index += 1;
    if (marker === 0xd9) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (marker === 0xda) {
      sos = true;
      break;
    }
    if (index + 2 > bytes.length) return false;
    const length = (bytes[index]! << 8) | bytes[index + 1]!;
    if (length < 2 || index + length > bytes.length) return false;
    if (isSof(marker)) {
      if (sof || length < 7 || bytes[index + 2] !== 8) return false;
      height = (bytes[index + 3]! << 8) | bytes[index + 4]!;
      width = (bytes[index + 5]! << 8) | bytes[index + 6]!;
      sof = true;
    }
    index += length;
  }
  return sof && sos && width === PROFILE_PHOTO_SIZE && height === PROFILE_PHOTO_SIZE
    && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9;
}

const CANONICAL_BASE64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

/** Canonical contract: exactly `data:image/jpeg;base64,<standard base64>`; null clears the photo. */
export function parseProfilePhoto(value: unknown): { ok: true; value: string | null } | { ok: false } {
  if (value === null) return { ok: true, value: null };
  if (typeof value !== 'string' || !value.startsWith(PROFILE_PHOTO_PREFIX)) return { ok: false };
  const encoded = value.slice(PROFILE_PHOTO_PREFIX.length);
  if (encoded.length === 0 || encoded.length > Math.ceil(PROFILE_PHOTO_MAX_BYTES / 3) * 4) return { ok: false };
  if (encoded.length % 4 !== 0 || !CANONICAL_BASE64.test(encoded)) return { ok: false };
  let binary: string;
  try {
    binary = atob(encoded);
  } catch {
    return { ok: false };
  }
  if (btoa(binary) !== encoded) return { ok: false };
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  if (!isValidProfileJpeg(bytes)) return { ok: false };
  return { ok: true, value: `${PROFILE_PHOTO_PREFIX}${encoded}` };
}

/**
 * Snapshot of the other active accounts (uid + name) as seen before the atomic write.
 * The upsert only runs while that exact set is unchanged; if it changed in the meantime
 * the statement touches nothing, and the caller re-reads peers to detect name conflicts.
 * This keeps Unicode/case-folded name uniqueness atomic even when SQLite's lower() is ASCII-only.
 */
const PEERS_UNCHANGED = `(SELECT COUNT(*) FROM accounts p WHERE p.uid != ? AND p.status = 'activa' AND p.removed_at IS NULL) = ?
  AND NOT EXISTS (
    SELECT 1 FROM accounts p
    WHERE p.uid != ? AND p.status = 'activa' AND p.removed_at IS NULL
      AND instr(char(30) || ? || char(30), char(30) || p.uid || char(31) || CASE WHEN p.name IS NULL THEN char(26) ELSE p.name END || char(30)) = 0
  )`;

/**
 * The SQL guard reused by the insert and the update: the session's device id/uid must still exist and be
 * unrevoked at write time (revocation semantics stay untouched; this only refuses a stale/revoked session).
 */
const CURRENT_DEVICE = `SELECT 1 FROM devices d WHERE d.id = ? AND d.uid = ? AND d.revoked_at IS NULL`;

const FULL_UPSERT = `INSERT INTO accounts (uid, name, bio, photo, role, status, permissions)
SELECT ?, ?, CASE WHEN ? = 1 THEN ? ELSE NULL END, CASE WHEN ? = 1 THEN ? ELSE NULL END, 'admin', 'activa', '[]'
WHERE EXISTS (SELECT 1 FROM allowlist WHERE uid = ?)
  AND EXISTS (${CURRENT_DEVICE})
  AND NOT EXISTS (SELECT 1 FROM accounts a WHERE a.uid = ? AND (a.status != 'activa' OR a.removed_at IS NOT NULL))
  AND ${PEERS_UNCHANGED}
ON CONFLICT (uid) DO UPDATE SET name = excluded.name,
  bio = CASE WHEN ? = 1 THEN excluded.bio ELSE accounts.bio END,
  photo = CASE WHEN ? = 1 THEN excluded.photo ELSE accounts.photo END
WHERE accounts.status = 'activa' AND accounts.removed_at IS NULL
  AND EXISTS (SELECT 1 FROM allowlist WHERE uid = ?)
  AND EXISTS (${CURRENT_DEVICE})
  AND ${PEERS_UNCHANGED}`;

function peerSnapshot(peers: readonly { uid: string; name: string | null }[]): string {
  return peers.map((peer) => `${peer.uid}\u001f${peer.name === null ? '\u001a' : peer.name}`).join('\u001e');
}

/**
 * POST /api/v1/account/profile: strict body with only name, bio and photo.
 * Absent fields keep their stored value; null clears the optional bio/photo. Unknown keys (including uid) are rejected.
 * The session always edits only its own row, identified by device.uid, and the SQL write itself requires
 * device.id/uid to still exist and be unrevoked, so a revocation racing the read never updates the profile.
 */
export async function updateOwnProfile117(
  env: Env,
  device: DeviceContext,
  raw: unknown,
  now = Date.now(),
): Promise<MyAccount> {
  const body = objectOf(raw);
  for (const key of Reflect.ownKeys(body)) {
    if (typeof key !== 'string' || !PROFILE_KEYS.has(key)) {
      throw new HttpError('bad_request', { message: 'El perfil solo admite name, bio y photo.' });
    }
  }
  const nameProvided = hasOwn(body, 'name');
  const bioProvided = hasOwn(body, 'bio');
  const photoProvided = hasOwn(body, 'photo');
  let name: string | null = null;
  if (nameProvided) {
    name = cleanProfileName(body.name);
    if (!name) throw new HttpError('bad_request', { message: 'Escribe tu nombre (hasta 36 letras).' });
  }
  let bio: string | null = null;
  if (bioProvided) {
    const cleaned = cleanBio(body.bio);
    if (!cleaned.ok) throw new HttpError('bad_request', { message: `Sobre mí admite hasta ${PROFILE_BIO_MAX} caracteres.` });
    bio = cleaned.value;
  }
  let photo: string | null = null;
  if (photoProvided) {
    const parsed = parseProfilePhoto(body.photo);
    if (!parsed.ok) throw BAD_PHOTO();
    photo = parsed.value;
  }
  const uid = device.uid;
  if (!(await hasProfileColumns(env))) throw new ProfileSchemaUnavailableError();
  const bioFlag = bioProvided ? 1 : 0;
  const photoFlag = photoProvided ? 1 : 0;
  // A concurrent rename/insert can invalidate the peer snapshot; re-read and re-check before giving up.
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const state = await env.DB.prepare(
      `SELECT l.uid AS allowed, a.name AS name, ${effectiveAccountStatus('a')} AS status
       FROM (SELECT ? AS uid) q
       LEFT JOIN allowlist l ON l.uid = q.uid
       LEFT JOIN accounts a ON a.uid = q.uid`,
    ).bind(uid).first<{ allowed: string | null; name: string | null; status: string | null }>();
    if (!state?.allowed || (state.status !== null && state.status !== 'activa')) throw NOT_ALLOWED();
    const targetName = nameProvided ? name : state.name;
    const { results: peers } = await env.DB.prepare(
      "SELECT uid, name FROM accounts WHERE uid != ? AND status = 'activa' AND removed_at IS NULL ORDER BY uid",
    ).bind(uid).all<{ uid: string; name: string | null }>();
    if (targetName !== null) {
      const key = profileNameKey(targetName);
      if (peers.some((peer) => peer.name !== null && profileNameKey(peer.name) === key)) throw NAME_TAKEN();
    }
    const snapshot = peerSnapshot(peers);
    const result = await env.DB.prepare(FULL_UPSERT).bind(
      uid, targetName, bioFlag, bio, photoFlag, photo,
      uid, device.id, uid,
      uid,
      uid, peers.length, uid, snapshot,
      bioFlag, photoFlag,
      uid, device.id, uid,
      uid, peers.length, uid, snapshot,
    ).run();
    if (result.meta.changes) return myAccount(env, device, now);
    const currentDevice = await env.DB.prepare('SELECT 1 AS ok FROM devices WHERE id = ? AND uid = ? AND revoked_at IS NULL')
      .bind(device.id, uid).first<{ ok: number }>();
    if (!currentDevice) throw NOT_ALLOWED();
  }
  throw NAME_TAKEN();
}

export { hasProfileColumns };
