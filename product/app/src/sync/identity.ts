import type { LinkResponse } from '../../../shared/src/protocol/types';

/**
 * Firebase is used only here, through its REST API, to prove the password once. The ID token goes
 * straight to the Worker; the refresh token is ignored and nothing from Firebase is stored.
 */
export async function signInWithPassword(apiKey: string, email: string, password: string): Promise<string> {
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  const body = (await response.json().catch(() => ({}))) as { idToken?: string; error?: { message?: string } };
  if (!response.ok || typeof body.idToken !== 'string') throw new Error(firebaseMessage(body.error?.message));
  return body.idToken;
}

/** The device asked for again was revoked on the server: what it kept on this phone can never be sent (D-054). */
export class DeviceRevokedError extends Error {
  constructor() {
    super('No se pudo entrar con tu cuenta. Revisa tu internet y vuelve a intentar.');
    this.name = 'DeviceRevokedError';
  }
}

export async function linkDevice(
  baseUrl: string,
  idToken: string,
  options: { relinkDeviceId?: string; installId?: string } = {},
): Promise<LinkResponse> {
  const response = await fetch(`${baseUrl}/api/v1/link`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ idToken, ...options }),
  });
  const body = (await response.json().catch(() => ({}))) as LinkResponse & { error?: string };
  if (!response.ok && body.error === 'device_revoked') throw new DeviceRevokedError();
  if (!response.ok) {
    throw new Error(body.error === 'not_allowed' ? 'Esta cuenta no está autorizada para MACA.' : 'No se pudo entrar con tu cuenta. Revisa tu internet y vuelve a intentar.');
  }
  return body;
}

function firebaseMessage(code: string | undefined): string {
  // Firebase answers the same for a wrong e-mail or password when enumeration protection is on.
  if (code === 'INVALID_LOGIN_CREDENTIALS' || code === 'INVALID_PASSWORD' || code === 'EMAIL_NOT_FOUND') return 'Correo o contraseña incorrectos.';
  if (code?.startsWith('TOO_MANY_ATTEMPTS_TRY_LATER')) return 'Demasiados intentos. Espera unos minutos.';
  return 'No se pudo iniciar sesión.';
}
