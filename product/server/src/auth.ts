import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';
import { PROTOCOL_VERSION, type LinkResponse } from '../../shared/src/protocol/types';
import type { DeviceContext, Env } from './env';
import { HttpError } from './http';

export const GOOGLE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
/** Linking and revoking require a password entered in the last five minutes. */
const FRESH_AUTH_SECONDS = 5 * 60;
const CLOCK_SKEW_SECONDS = 60;
export const DEVICE_EXPIRY_MS = 30 * 24 * 60 * 60 * 1000;
/** Bounds D1 writes: last_seen moves at most once per hour per device. */
const LAST_SEEN_WRITE_INTERVAL_MS = 60 * 60 * 1000;

let googleKeys: JWTVerifyGetKey | null = null;

function keys(): JWTVerifyGetKey {
  googleKeys ??= createRemoteJWKSet(new URL(GOOGLE_JWKS_URL));
  return googleKeys;
}

/** Verifies a Firebase ID token once, at link or revoke time. The app never keeps a Firebase session. */
export async function verifyFirebaseToken(env: Env, token: unknown, now = Date.now()): Promise<string> {
  if (typeof token !== 'string' || token.length === 0) throw new HttpError('unauthenticated');
  try {
    const { payload } = await jwtVerify(token, keys(), {
      algorithms: ['RS256'],
      issuer: `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`,
      audience: env.FIREBASE_PROJECT_ID,
      currentDate: new Date(now),
      requiredClaims: ['sub', 'iat', 'exp', 'auth_time'],
    });
    const nowSeconds = Math.floor(now / 1000);
    const authTime = Number(payload.auth_time);
    if (typeof payload.sub !== 'string' || payload.sub.length === 0) throw new Error('sub');
    if (!Number.isFinite(authTime) || authTime > nowSeconds + CLOCK_SKEW_SECONDS) throw new Error('auth_time');
    if (nowSeconds - authTime > FRESH_AUTH_SECONDS) throw new Error('stale auth_time');
    if (typeof payload.iat !== 'number' || payload.iat > nowSeconds + CLOCK_SKEW_SECONDS) throw new Error('iat');
    return payload.sub;
  } catch {
    throw new HttpError('unauthenticated', { message: 'Token de identidad inválido.' });
  }
}

async function requireAllowlisted(env: Env, uid: string): Promise<void> {
  const row = await env.DB.prepare('SELECT uid FROM allowlist WHERE uid = ?').bind(uid).first();
  if (!row) throw new HttpError('not_allowed');
}

export async function currentEpoch(env: Env): Promise<{ epoch: string; restoredAtSeq: number }> {
  const { results } = await env.DB.prepare("SELECT key, value FROM meta WHERE key IN ('epoch', 'restored_at_seq')").all<{
    key: string;
    value: string;
  }>();
  const values = Object.fromEntries(results.map((row) => [row.key, row.value]));
  return { epoch: values.epoch ?? '', restoredAtSeq: Number(values.restored_at_seq ?? '0') };
}

interface DeviceRow {
  id: string;
  code: number;
  uid: string;
  credential_hash: string;
  last_seen: string;
  revoked_at: string | null;
  folio_high: number;
  allowed: string | null;
}

const INSTALL_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

type LinkedDevice = { id: string; code: number; folio_high: number };

export async function link(
  env: Env,
  body: { idToken?: unknown; relinkDeviceId?: unknown; installId?: unknown },
  now = Date.now(),
): Promise<LinkResponse> {
  const uid = await verifyFirebaseToken(env, body.idToken, now);
  await requireAllowlisted(env, uid);
  if (body.installId !== undefined && (typeof body.installId !== 'string' || !INSTALL_ID.test(body.installId))) {
    throw new HttpError('bad_request', { message: 'installId inválido.' });
  }
  const installId = typeof body.installId === 'string' ? body.installId : null;
  const secret = randomSecret();
  const credentialHash = await sha256Hex(secret);
  const nowIso = new Date(now).toISOString();
  const rotate = (device: LinkedDevice) =>
    env.DB.prepare('UPDATE devices SET credential_hash = ?, last_seen = ? WHERE id = ?').bind(credentialHash, nowIso, device.id).run();
  const sameInstall = () =>
    installId
      ? env.DB.prepare('SELECT id, code, folio_high FROM devices WHERE uid = ? AND install_id = ? AND revoked_at IS NULL')
          .bind(uid, installId)
          .first<LinkedDevice>()
      : Promise.resolve(null);

  let device: LinkedDevice;
  if (typeof body.relinkDeviceId === 'string') {
    // Expired device: rotate the credential and keep the code, the folio counter and the local outbox.
    const row = await env.DB.prepare('SELECT id, code, uid, revoked_at, folio_high FROM devices WHERE id = ?')
      .bind(body.relinkDeviceId)
      .first<Pick<DeviceRow, 'id' | 'code' | 'uid' | 'revoked_at' | 'folio_high'>>();
    if (!row || row.uid !== uid) throw new HttpError('not_allowed');
    if (row.revoked_at) throw new HttpError('device_revoked');
    await env.DB.prepare('UPDATE devices SET credential_hash = ?, last_seen = ? WHERE id = ?').bind(credentialHash, nowIso, row.id).run();
    device = row;
  } else {
    // The same installation retrying (a lost response, a double tap) gets its device back with a
    // rotated credential, instead of leaving orphan devices behind (finding of the device tests).
    const existing = await sameInstall();
    if (existing) {
      await rotate(existing);
      device = existing;
    } else {
      try {
        const row = await env.DB.prepare(
          'INSERT INTO devices (id, uid, credential_hash, created_at, last_seen, install_id) VALUES (?, ?, ?, ?, ?, ?) RETURNING id, code, folio_high',
        )
          .bind(crypto.randomUUID(), uid, credentialHash, nowIso, nowIso, installId)
          .first<LinkedDevice>();
        if (!row) throw new HttpError('server_error');
        device = row;
      } catch (error) {
        // A concurrent request of the same installation won the unique index: reuse its device.
        const winner = await sameInstall();
        if (!winner) throw error;
        await rotate(winner);
        device = winner;
      }
    }
  }

  const { epoch } = await currentEpoch(env);
  return {
    deviceId: device.id,
    deviceCode: `D${device.code}`,
    uid,
    credential: `${device.id}.${secret}`,
    epoch,
    folioHighWater: device.folio_high,
    protocolVersion: PROTOCOL_VERSION,
  };
}

/** Every request after linking carries `Authorization: Device <deviceId>.<secret>`. */
export async function authenticate(env: Env, request: Request, now = Date.now()): Promise<DeviceContext> {
  const header = request.headers.get('authorization') ?? '';
  const match = /^Device ([0-9a-f-]{36})\.([A-Za-z0-9_-]{43})$/.exec(header);
  if (!match) throw new HttpError('unauthenticated');
  const [, id, secret] = match as unknown as [string, string, string];
  const row = await env.DB.prepare(
    'SELECT d.id, d.code, d.uid, d.credential_hash, d.last_seen, d.revoked_at, d.folio_high, a.uid AS allowed FROM devices d LEFT JOIN allowlist a ON a.uid = d.uid WHERE d.id = ?',
  )
    .bind(id)
    .first<DeviceRow>();
  const presented = await sha256Hex(secret);
  // The credential is checked before any state is revealed, so a wrong secret cannot probe devices.
  if (!row || !constantTimeEqual(presented, row.credential_hash)) throw new HttpError('unauthenticated');
  if (row.revoked_at) throw new HttpError('device_revoked');
  // The device is fine but its account left the allowlist: the phone erases only that account's data (D-054).
  if (!row.allowed) throw new HttpError('device_revoked', { revoked: 'account' });
  const lastSeen = Date.parse(row.last_seen);
  if (now - lastSeen > DEVICE_EXPIRY_MS) throw new HttpError('device_expired');
  if (now - lastSeen > LAST_SEEN_WRITE_INTERVAL_MS) {
    await env.DB.prepare('UPDATE devices SET last_seen = ? WHERE id = ?').bind(new Date(now).toISOString(), row.id).run();
  }
  return { id: row.id, code: `D${row.code}`, uid: row.uid };
}

/** Revoking a device needs a password entered in the last five minutes by an allowlisted account. */
export async function revoke(env: Env, targetDeviceId: string, idToken: unknown, now = Date.now()): Promise<void> {
  const uid = await verifyFirebaseToken(env, idToken, now);
  await requireAllowlisted(env, uid);
  const result = await env.DB.prepare('UPDATE devices SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL')
    .bind(new Date(now).toISOString(), targetDeviceId)
    .run();
  if (!result.meta.changes) {
    const exists = await env.DB.prepare('SELECT id FROM devices WHERE id = ?').bind(targetDeviceId).first();
    if (!exists) throw new HttpError('bad_request', { message: 'Dispositivo desconocido.' });
  }
}

function randomSecret(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let index = 0; index < a.length; index += 1) difference |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return difference === 0;
}
