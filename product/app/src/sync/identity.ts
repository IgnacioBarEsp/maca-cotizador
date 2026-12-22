import type { AccountAction, AccountEntry, AccountProfileInput, MyAccount } from '../../../shared/src/domain/accounts';
import {
  CLIENT_PROFILES_JOIN_PATH117,
  CLIENT_PROFILES_KEEP_SEPARATE_PATH117,
  CLIENT_PROFILES_PATH117,
  CLIENT_PROFILES_SPLIT_PATH117,
  CLIENT_PROFILES_UNDO_PATH117,
  type ClientProfileErrorReason117,
  type ClientProfileErrorResponse117,
  type ClientProfileJoinRequest117,
  type ClientProfileKeepSeparateRequest117,
  type ClientProfileProjectionResponse117,
  type ClientProfileResultResponse117,
  type ClientProfileSplitRequest117,
  type ClientProfileUndoRequest117,
} from '../../../shared/src/domain/client-profiles-api117';
import {
  MATERIAL_MERGE_PATH117,
  MATERIAL_MERGE_PREVIEW_PATH117,
  type MaterialMergeConfirmRequest117,
  type MaterialMergeErrorReason117,
  type MaterialMergeErrorResponse117,
  type MaterialMergeListResponse117,
  type MaterialMergePreviewRequest117,
  type MaterialMergePreviewResponse117,
  type MaterialMergeResultResponse117,
  type MaterialMergeUndoRequest117,
} from '../../../shared/src/domain/material-merge-api117';
import {
  RETENTION_ACTIONS_PATH118,
  RETENTION_PATH118,
  RETENTION_POLICY_PATH118,
  retentionUndoPath118,
  type RetentionActionRequest118,
  type RetentionMutationResponse118,
  type RetentionPolicyRequest118,
  type RetentionProjectionResponse118,
  type RetentionUndoRequest118,
} from '../../../shared/src/domain/retention-api118';
import { PROTOCOL_VERSION, type ErrorBody, type ErrorCode, type LinkResponse } from '../../../shared/src/protocol/types';
import { esSinAcceso117, SIN_ACCESO_TEXTO117 } from '../order/people117';

/**
 * Firebase is used only here, through its REST API, to prove the password once. The ID token goes
 * straight to the Worker; the refresh token is ignored and nothing from Firebase is stored.
 */
export async function signInWithPassword(apiKey: string, email: string, password: string): Promise<string> {
  const response = await reach(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  const body = (await response.json().catch(() => ({}))) as { idToken?: string; error?: { message?: string } };
  if (!response.ok || typeof body.idToken !== 'string') throw new Error(firebaseMessage(body.error?.message));
  return body.idToken;
}

/** Creates the account in Firebase (P-21) and returns its token: it still waits for an administrator to enter MACA. */
export async function signUpWithPassword(apiKey: string, email: string, password: string): Promise<string> {
  const response = await reach(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  const body = (await response.json().catch(() => ({}))) as { idToken?: string; error?: { message?: string } };
  if (!response.ok || typeof body.idToken !== 'string') throw new SignUpError(body.error?.message, signUpMessage(body.error?.message));
  return body.idToken;
}

/**
 * Changes the password (#174): proves the current one with signInWithPassword, then accounts:update with the fresh token.
 * Returns the new ID token. Passwords go only in the request bodies and never in a message or a log.
 * `onProof` sees the token of the proof before anything changes and may throw to stop: the app checks there that the
 * saved e-mail still opens the account inside this phone, so a re-created account's password is never changed (#174).
 */
export async function changePassword(
  apiKey: string, email: string, currentPassword: string, newPassword: string, onProof?: (idToken: string) => void,
): Promise<string> {
  const post = async (endpoint: string, payload: object): Promise<{ idToken?: string; error?: { message?: string } }> => {
    let response: Response;
    try {
      response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:${endpoint}?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload),
      });
    } catch {
      throw new Error(PASSWORD_OFFLINE);
    }
    const body = (await response.json().catch(() => ({}))) as { idToken?: string; error?: { message?: string } };
    if (!response.ok || typeof body.idToken !== 'string') throw new Error(changePasswordMessage(body.error?.message, endpoint === 'signInWithPassword'));
    return body;
  };
  const proof = await post('signInWithPassword', { email, password: currentPassword, returnSecureToken: true });
  onProof?.(proof.idToken as string);
  const changed = await post('update', { idToken: proof.idToken, password: newPassword, returnSecureToken: true });
  return changed.idToken as string;
}

const PASSWORD_OFFLINE = 'No pude cambiar tu contraseña. Revisa tu internet y vuelve a intentar.';
export const PASSWORD_ACCOUNT_GONE = 'Esta cuenta ya no está activa. Pide ayuda a quien administra.';

function changePasswordMessage(code: string | undefined, reauth: boolean): string {
  if (code === 'INVALID_PASSWORD' || code === 'INVALID_LOGIN_CREDENTIALS') return 'Tu contraseña actual no es correcta.';
  if (code?.startsWith('WEAK_PASSWORD')) return 'La contraseña nueva necesita al menos 8 letras o números.';
  if (code?.startsWith('TOO_MANY_ATTEMPTS_TRY_LATER')) return 'Demasiados intentos. Espera unos minutos.';
  if (code === 'CREDENTIAL_TOO_OLD_LOGIN_AGAIN' || code === 'TOKEN_EXPIRED' || code === 'INVALID_ID_TOKEN') return 'Tu sesión venció. Entra de nuevo con tu contraseña actual y vuelve a intentar.';
  // A disabled or deleted account is not a network problem: «Revisa tu internet» would send her to retry forever (NUBE-174B, m2).
  if (code === 'USER_DISABLED' || code === 'USER_NOT_FOUND' || code === 'EMAIL_NOT_FOUND') return PASSWORD_ACCOUNT_GONE;
  return reauth ? 'No pude comprobar tu contraseña actual. Revisa tu internet y vuelve a intentar.' : 'No pude cambiar tu contraseña. Tu contraseña anterior sigue igual.';
}

/** A refused sign-up, with Firebase's code: EMAIL_EXISTS lets the app ask again with the same password (P-21). */
export class SignUpError extends Error {
  constructor(readonly code: string | undefined, message: string) {
    super(message);
  }
}

/** Deletes the Firebase account after the Worker forgot it (P-21). The token is the fresh one of the password asked. */
export async function deleteFirebaseAccount(apiKey: string, idToken: string): Promise<void> {
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  if (!response.ok) throw new Error(ACCOUNT_LEFT_FIREBASE);
}

/** MACA forgot her, but the sign-in itself stayed: the next sign-up with that e-mail says it exists. */
export const ACCOUNT_LEFT_FIREBASE = 'Borré tu cuenta de MACA. Tu correo y contraseña quedaron registrados, pero ya no abren nada.';
export const REQUEST_SENT = 'Listo: tu solicitud llegó a las administradoras. Cuando te aprueben, entra con «Iniciar sesión».';
export const REQUEST_WAITS = 'Tu cuenta todavía espera a que una administradora la apruebe.';

/** La cuenta quedó en «Sin acceso»: la app muestra la pantalla explicativa, no un error de red. */
export class SinAccesoError extends Error {
  constructor() {
    super(SIN_ACCESO_TEXTO117);
    this.name = 'SinAccesoError';
  }
}

/** Asks to join the shop with a new account; `activa` when it was already allowed. */
export async function requestAccess(baseUrl: string, idToken: string, name: string): Promise<'pendiente' | 'activa'> {
  const response = await reach(`${baseUrl}/api/v1/accounts/request`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken, name }),
  });
  const body = (await response.json().catch(() => ({}))) as { status?: string } & Partial<ErrorBody>;
  if (!response.ok) {
    if (esSinAcceso117(body)) throw new SinAccesoError();
    throw new Error(body.error === 'rate_limited' || body.error === 'bad_request' ? (body.message ?? NOT_SENT) : NOT_SENT);
  }
  return body.status === 'activa' ? 'activa' : 'pendiente';
}

const NOT_SENT = 'No pude enviar tu solicitud. Revisa tu internet y vuelve a intentar.';

/** The Worker forgets the account and disconnects its phones (P-21). */
export async function deleteServerAccount(baseUrl: string, idToken: string): Promise<void> {
  const response = await fetch(`${baseUrl}/api/v1/account/delete`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken }),
  });
  const body = (await response.json().catch(() => ({}))) as Partial<ErrorBody>;
  if (body.account === 'last_admin') throw new Error(LAST_ADMIN);
  if (!response.ok) throw new Error('No pude borrar tu cuenta. Revisa tu internet y vuelve a intentar. No se borró nada.');
}

export const LAST_ADMIN = 'Eres la única administradora: antes, haz administradora a otra persona en «Personas».';

/** #609: a failed material-merge request keeps the server's typed code and reason. */
export type MaterialMergeFailureBody = Omit<MaterialMergeErrorResponse117, 'reason'> &
  Omit<ErrorBody, 'reason'> & {
    reason?: MaterialMergeErrorReason117 | ErrorBody['reason'];
  };

export class MaterialMergeError extends Error {
  readonly error: ErrorCode;
  readonly code: ErrorCode;
  readonly reason?: MaterialMergeErrorReason117 | ErrorBody['reason'];
  readonly status: number;
  readonly body: MaterialMergeFailureBody;
  readonly revoked?: ErrorBody['revoked'];
  readonly account?: ErrorBody['account'];
  readonly diagnostics?: string[];
  readonly epoch?: string;
  readonly restoredAtSeq?: number;
  readonly minProtocolVersion?: number;
  readonly deleted: boolean;
  readonly conflict: boolean;

  constructor(body: MaterialMergeFailureBody, status: number) {
    super(body.message ?? (body.reason === 'merge_conflict'
      ? 'Otra persona cambió las fichas de flores e insumos. Vuelve a revisar la vista previa.'
      : 'No pude completar la fusión de fichas de flores e insumos. Revisa tu internet y vuelve a intentar.'));
    this.name = 'MaterialMergeError';
    this.body = body;
    this.status = status;
    this.error = body.error;
    this.code = body.error;
    this.reason = body.reason;
    this.revoked = body.revoked;
    this.account = body.account;
    this.diagnostics = body.diagnostics;
    this.epoch = body.epoch;
    this.restoredAtSeq = body.restoredAtSeq;
    this.minProtocolVersion = body.minProtocolVersion;
    this.deleted = body.error === 'device_revoked' && body.reason === 'deleted';
    this.conflict = body.reason === 'merge_conflict';
  }
}

export { MaterialMergeError as MaterialMergeApiError, MaterialMergeError as MaterialMergeRequestError };

/** #629: a failed client-profile request keeps the server's typed code and reason. */
export type ClientProfilesFailureBody = Omit<ClientProfileErrorResponse117, 'reason'> &
  Omit<ErrorBody, 'reason'> & {
    reason?: ClientProfileErrorReason117 | ErrorBody['reason'];
  };

export class ClientProfilesError extends Error {
  readonly error: ErrorCode;
  readonly code: ErrorCode;
  readonly reason?: ClientProfileErrorReason117 | ErrorBody['reason'];
  readonly status: number;
  readonly body: ClientProfilesFailureBody;
  readonly revoked?: ErrorBody['revoked'];
  readonly account?: ErrorBody['account'];
  readonly epoch?: string;
  readonly restoredAtSeq?: number;
  readonly minProtocolVersion?: number;

  constructor(body: ClientProfilesFailureBody, status: number) {
    super(body.message ?? 'No pude completar la operación de fichas. Revisa tu internet y vuelve a intentar.');
    this.name = 'ClientProfilesError';
    this.body = body;
    this.status = status;
    this.error = body.error;
    this.code = body.error;
    this.reason = body.reason;
    this.revoked = body.revoked;
    this.account = body.account;
    this.epoch = body.epoch;
    this.restoredAtSeq = body.restoredAtSeq;
    this.minProtocolVersion = body.minProtocolVersion;
  }
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isClientProfileProjection117(value: unknown): value is ClientProfileProjectionResponse117 {
  return isObjectRecord(value)
    && typeof value.workshop === 'string'
    && typeof value.epoch === 'string'
    && typeof value.baseSeq === 'number'
    && Array.isArray(value.profiles)
    && Array.isArray(value.groups)
    && Array.isArray(value.suggestions)
    && Array.isArray(value.separations)
    && Array.isArray(value.receipts);
}

function isClientProfileResult117(value: unknown): value is ClientProfileResultResponse117 {
  return isObjectRecord(value)
    && (value.status === 'applied' || value.status === 'duplicate')
    && isObjectRecord(value.receipt)
    && typeof value.receipt.opId === 'string';
}

/** Account calls of a linked device: who it is, and for an administrator the people of the shop (P-21). */
export class AccountClient {
  constructor(
    private readonly baseUrl: string,
    private readonly credential: () => string | null,
    private readonly timeoutMs = 10_000,
  ) {}

  me(): Promise<MyAccount> {
    return this.call<MyAccount>('/api/v1/account');
  }

  async people(): Promise<AccountEntry[]> {
    return (await this.call<{ accounts: AccountEntry[] }>('/api/v1/accounts')).accounts;
  }

  async change(uid: string, action: AccountAction): Promise<void> {
    await this.call(`/api/v1/accounts/${encodeURIComponent(uid)}`, { method: 'POST', body: JSON.stringify(action) });
  }

  /** Edits only her own profile; the Worker identifies the account by this device's session. */
  updateProfile(profile: AccountProfileInput): Promise<MyAccount> {
    const body: AccountProfileInput = { name: profile.name, bio: profile.bio, photo: profile.photo };
    return this.call<MyAccount>('/api/v1/account/profile', { method: 'POST', body: JSON.stringify(body) });
  }

  /** #609: previews a material merge without changing data. */
  previewMaterialMerge(request: MaterialMergePreviewRequest117): Promise<MaterialMergePreviewResponse117> {
    return this.callMerge<MaterialMergePreviewResponse117>(MATERIAL_MERGE_PREVIEW_PATH117, {
      method: 'POST', body: JSON.stringify(request),
    });
  }

  /** #609: confirms with the preview token and the UI-generated, retry-stable `opId`. */
  confirmMaterialMerge(request: MaterialMergeConfirmRequest117): Promise<MaterialMergeResultResponse117> {
    return this.callMerge<MaterialMergeResultResponse117>(MATERIAL_MERGE_PATH117, {
      method: 'POST', body: JSON.stringify(request),
    });
  }

  listMaterialMerges(): Promise<MaterialMergeListResponse117> {
    return this.callMerge<MaterialMergeListResponse117>(MATERIAL_MERGE_PATH117, { method: 'GET' });
  }

  undoMaterialMerge(mergeOpId: string, request: MaterialMergeUndoRequest117): Promise<MaterialMergeResultResponse117> {
    return this.callMerge<MaterialMergeResultResponse117>(`${MATERIAL_MERGE_PATH117}/${encodeURIComponent(mergeOpId)}/undo`, {
      method: 'POST', body: JSON.stringify({ undoOpId: request.undoOpId }),
    });
  }

  /** #651: workshop cleaning projection (pure read; never applies due actions). */
  retentionProjection(): Promise<RetentionProjectionResponse118> {
    return this.callRetention<RetentionProjectionResponse118>(RETENTION_PATH118, { method: 'GET' });
  }

  updateRetentionPolicy(request: RetentionPolicyRequest118): Promise<RetentionMutationResponse118> {
    return this.callRetention<RetentionMutationResponse118>(RETENTION_POLICY_PATH118, {
      method: 'POST', body: JSON.stringify(request),
    });
  }

  retentionAction(request: RetentionActionRequest118): Promise<RetentionMutationResponse118> {
    return this.callRetention<RetentionMutationResponse118>(RETENTION_ACTIONS_PATH118, {
      method: 'POST', body: JSON.stringify(request),
    });
  }

  undoRetentionAction(actionId: string, request: RetentionUndoRequest118): Promise<RetentionMutationResponse118> {
    return this.callRetention<RetentionMutationResponse118>(retentionUndoPath118(actionId), {
      method: 'POST', body: JSON.stringify(request),
    });
  }

  /** #629: reads the client-profile projection without changing data. */
  clientProfileProjection(): Promise<ClientProfileProjectionResponse117> {
    return this.callClientProfiles<ClientProfileProjectionResponse117>(
      CLIENT_PROFILES_PATH117, { method: 'GET' }, isClientProfileProjection117,
    );
  }

  join(request: ClientProfileJoinRequest117): Promise<ClientProfileResultResponse117> {
    return this.callClientProfiles<ClientProfileResultResponse117>(
      CLIENT_PROFILES_JOIN_PATH117, { method: 'POST', body: JSON.stringify(request) }, isClientProfileResult117,
    );
  }

  keepSeparate(request: ClientProfileKeepSeparateRequest117): Promise<ClientProfileResultResponse117> {
    return this.callClientProfiles<ClientProfileResultResponse117>(
      CLIENT_PROFILES_KEEP_SEPARATE_PATH117, { method: 'POST', body: JSON.stringify(request) }, isClientProfileResult117,
    );
  }

  split(request: ClientProfileSplitRequest117): Promise<ClientProfileResultResponse117> {
    return this.callClientProfiles<ClientProfileResultResponse117>(
      CLIENT_PROFILES_SPLIT_PATH117, { method: 'POST', body: JSON.stringify(request) }, isClientProfileResult117,
    );
  }

  undo(request: ClientProfileUndoRequest117): Promise<ClientProfileResultResponse117> {
    return this.callClientProfiles<ClientProfileResultResponse117>(
      CLIENT_PROFILES_UNDO_PATH117, { method: 'POST', body: JSON.stringify(request) }, isClientProfileResult117,
    );
  }

  private async request(path: string, init: RequestInit, protocol: boolean): Promise<{ response: Response; body: unknown }> {
    const credential = this.credential();
    if (!credential) throw new Error('Entra con tu cuenta primero.');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        signal: controller.signal,
        headers: {
          authorization: `Device ${credential}`,
          'content-type': 'application/json',
          ...(protocol ? { 'x-protocol-version': String(PROTOCOL_VERSION) } : {}),
        },
      });
      const body = await response.json().catch(() => ({}));
      return { response, body };
    } finally {
      clearTimeout(timer);
    }
  }

  private async call<T>(path: string, init: RequestInit = {}): Promise<T> {
    const { response, body: raw } = await this.request(path, init, false);
    const body = (raw && typeof raw === 'object' ? raw : {}) as T & Partial<ErrorBody>;
    if (body.account === 'last_admin') throw new Error(LAST_ADMIN);
    if (!response.ok) {
      const message = typeof body.message === 'string' && body.message.trim() !== '' ? body.message.trim() : NOT_SAVED;
      throw new Error(message);
    }
    return body;
  }

  private async callMerge<T>(path: string, init: RequestInit = {}): Promise<T> {
    const { response, body: raw } = await this.request(path, init, true);
    const body = (raw && typeof raw === 'object' ? raw : {}) as T & Partial<MaterialMergeFailureBody>;
    if (!response.ok) {
      const failure: MaterialMergeFailureBody = {
        ...body,
        error: body.error ?? 'server_error',
      };
      throw new MaterialMergeError(failure, response.status);
    }
    return body as T;
  }

  private async callRetention<T>(path: string, init: RequestInit = {}): Promise<T> {
    const { response, body: raw } = await this.request(path, init, false);
    const body = (raw && typeof raw === 'object' ? raw : {}) as T & { error?: string; reason?: string; message?: string };
    if (!response.ok) {
      const reason = typeof body.reason === 'string' ? body.reason : undefined;
      const message = typeof body.message === 'string' && body.message.trim() !== ''
        ? body.message.trim()
        : 'No se pudo guardar el cambio de limpieza. Revisa tu conexión y vuelve a intentar.';
      throw new RetentionRequestError118(message, typeof body.error === 'string' ? body.error : 'server_error', reason, response.status);
    }
    return body as T;
  }

  private async callClientProfiles<T>(
    path: string,
    init: RequestInit,
    valid: (body: unknown) => body is T,
  ): Promise<T> {
    const { response, body: raw } = await this.request(path, init, true);
    const body = (isObjectRecord(raw) ? raw : {}) as Partial<ClientProfilesFailureBody> & Record<string, unknown>;
    if (!response.ok) {
      const failure: ClientProfilesFailureBody = {
        ...body,
        error: typeof body.error === 'string' ? body.error as ErrorCode : 'server_error',
      };
      throw new ClientProfilesError(failure, response.status);
    }
    if (!valid(raw)) {
      throw new ClientProfilesError({
        error: 'server_error',
        reason: 'server_error',
        message: 'La respuesta de fichas no es válida. Vuelve a intentar.',
      }, response.status);
    }
    return raw;
  }
}

export class RetentionRequestError118 extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly reason: string | undefined,
    readonly status: number,
  ) {
    super(message);
    this.name = 'RetentionRequestError118';
  }
}

const NOT_SAVED = 'No pude guardar ese cambio de la cuenta. Revisa tu internet y vuelve a intentar.';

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
  const response = await reach(`${baseUrl}/api/v1/link`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ idToken, ...options }),
  });
  const body = (await response.json().catch(() => ({}))) as LinkResponse & Partial<ErrorBody>;
  if (!response.ok && body.error === 'device_revoked') throw new DeviceRevokedError();
  if (!response.ok && esSinAcceso117(body)) throw new SinAccesoError();
  if (!response.ok && body.error === 'not_allowed' && body.account === 'pending') throw new Error(REQUEST_WAITS);
  if (!response.ok) {
    throw new Error(body.error === 'not_allowed'
      ? 'Esta cuenta no tiene acceso a MACA. Para pedirlo, usa «Crear cuenta» con el mismo correo y contraseña.'
      : 'No se pudo entrar con tu cuenta. Revisa tu internet y vuelve a intentar.');
  }
  return body;
}

/** #137: what «Enviarme el enlace» says, whether or not the e-mail has an account (it never tells which). */
export const RESET_SENT = 'Si ese correo tiene cuenta, te llegó un enlace para crear una contraseña nueva.';

/** #137 (P-32): «Olvidé mi contraseña». Firebase e-mails its own link to choose a new password. */
export async function sendPasswordReset(apiKey: string, email: string): Promise<void> {
  const response = await reach(`https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ requestType: 'PASSWORD_RESET', email }),
  });
  if (response.ok) return;
  const body = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
  const code = body.error?.message;
  if (code === 'EMAIL_NOT_FOUND') return;
  if (code === 'INVALID_EMAIL' || code === 'MISSING_EMAIL') throw new Error('Revisa el correo.');
  if (code?.startsWith('TOO_MANY_ATTEMPTS_TRY_LATER') || code === 'RESET_PASSWORD_EXCEED_LIMIT') throw new Error('Demasiados intentos. Espera unos minutos.');
  throw new Error('No se pudo enviar el enlace. Revisa tu internet y vuelve a intentarlo.');
}

/**
 * Without network fetch throws a TypeError («Failed to fetch»): she reads the cause instead (lote 1, punto 5). Also the
 * link and the access request after authenticating (revisión Astra #402, punto 10).
 */
export const OFFLINE = 'No hay conexión. Revisa tu internet y vuelve a intentar.';

async function reach(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch {
    throw new Error(OFFLINE);
  }
}

function firebaseMessage(code: string | undefined): string {
  // Firebase answers the same for a wrong e-mail or password when enumeration protection is on.
  if (code === 'INVALID_LOGIN_CREDENTIALS' || code === 'INVALID_PASSWORD' || code === 'EMAIL_NOT_FOUND') return 'Correo o contraseña incorrectos.';
  if (code?.startsWith('TOO_MANY_ATTEMPTS_TRY_LATER')) return 'Demasiados intentos. Espera unos minutos.';
  if (code === 'USER_DISABLED') return 'Esta cuenta está desactivada. Pide ayuda a quien administra tu taller.';
  if (code === 'INVALID_EMAIL' || code === 'MISSING_EMAIL') return 'Revisa el correo.';
  return 'No se pudo iniciar sesión.';
}

function signUpMessage(code: string | undefined): string {
  if (code === 'EMAIL_EXISTS') return 'Ese correo ya tiene cuenta. Entra con tu contraseña.';
  if (code?.startsWith('WEAK_PASSWORD')) return 'La contraseña necesita al menos 8 letras o números.';
  if (code === 'INVALID_EMAIL') return 'Revisa el correo.';
  if (code === 'OPERATION_NOT_ALLOWED' || code === 'ADMIN_ONLY_OPERATION') return 'Todavía no se pueden crear cuentas desde MACA. Pide ayuda.';
  if (code?.startsWith('TOO_MANY_ATTEMPTS_TRY_LATER')) return 'Demasiados intentos. Espera unos minutos.';
  return 'No pude crear tu cuenta. Revisa tu internet y vuelve a intentar.';
}
