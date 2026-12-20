// Piezas puras de «Mi cuenta» (#562): perfil, foto y respuestas de las acciones. Sin datos ni credenciales reales.
import type { AccountProfileInput, MyAccount } from '../../../shared/src/domain/accounts';

/** Cuenta de la pantalla derivada de MyAccount; solo añade el correo de la sesión y la marca local. */
export type Account117Account = MyAccount & {
  email?: string | null;
  preview?: boolean;
};

export type { AccountProfileInput };

/**
 * La cuenta vinculada puede tener credencial antes de que el servicio entregue su perfil (carga inicial o sin red).
 * Ese caso nunca es «Sin cuenta»: se explica el estado real y se ofrece reintentar la lectura.
 */
export type AccountProfilePendingState = 'loading' | 'offline' | 'unavailable';
export type AccountViewState = 'profile' | AccountProfilePendingState | 'guest';

export type AccountProfileStateCopy = {
  title: string;
  body: string;
  canRetry: boolean;
};

export const ACCOUNT_PROFILE_STATE_COPY: Readonly<Record<AccountProfilePendingState, AccountProfileStateCopy>> = {
  loading: {
    title: 'Cargando tu cuenta',
    body: 'Tu sesión sigue iniciada en este teléfono. Estamos leyendo tu perfil y permisos.',
    canRetry: false,
  },
  offline: {
    title: 'Sin conexión',
    body: 'Tu sesión sigue iniciada en este teléfono, pero no hay conexión para leer tu perfil. Cuando vuelva la conexión, vuelve a intentarlo.',
    canRetry: true,
  },
  unavailable: {
    title: 'No pude cargar tu cuenta',
    body: 'Tu sesión sigue iniciada en este teléfono. Vuelve a intentarlo para ver tu perfil y permisos.',
    canRetry: true,
  },
};

/**
 * Distingue una cuenta vinculada cuyo perfil aún no llega de un teléfono realmente sin cuenta.
 * `linked` debe venir de la credencial de la sesión, no de que el perfil haya cargado.
 */
export function accountViewState(
  account: Account117Account | null | undefined,
  linked: boolean,
  loading = false,
  offline = false,
): AccountViewState {
  if (account) return 'profile';
  if (!linked && !loading && !offline) return 'guest';
  if (loading) return 'loading';
  return offline ? 'offline' : 'unavailable';
}

export function accountProfileStateCopy(state: AccountProfilePendingState): AccountProfileStateCopy {
  return ACCOUNT_PROFILE_STATE_COPY[state];
}

export const PROFILE_NAME_MAX = 36;
export const PROFILE_BIO_MAX = 140;
export const AVATAR_SIZE = 240;
export const AVATAR_MAX_BYTES = 30 * 1024;
export const AVATAR_ACCEPT = 'image/jpeg,image/png,image/webp';
export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const AVATAR_ERRORS = {
  type: 'Elige una foto JPG, PNG o WebP.',
  decode: 'No pude leer esa foto. Prueba con otra.',
  canvas: 'No pude preparar esa foto. Prueba con otra.',
  size: 'No pude guardar la foto en 30 KB o menos. Prueba con otra.',
} as const;

export type AvatarCrop = { sx: number; sy: number; sw: number; sh: number; size: number };

/** Recorte cuadrado centrado: cubre todo el lienzo de 240 × 240 sin deformar la foto. */
export function avatarCrop(width: number, height: number, size: number = AVATAR_SIZE): AvatarCrop {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error(AVATAR_ERRORS.decode);
  }
  const side = Math.min(width, height);
  return { sx: (width - side) / 2, sy: (height - side) / 2, sw: side, sh: side, size };
}

/** Bytes reales de un data URL base64, sin contar la cabecera. */
export function dataUrlBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(',');
  if (comma < 0) return 0;
  const body = dataUrl.slice(comma + 1);
  const padding = body.endsWith('==') ? 2 : body.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((body.length * 3) / 4) - padding);
}

export function isJpegAvatar(value: string, maxBytes: number = AVATAR_MAX_BYTES): boolean {
  return value.startsWith('data:image/jpeg;base64,') && dataUrlBytes(value) > 0 && dataUrlBytes(value) <= maxBytes;
}

/** Pinta el recorte y busca la mayor calidad JPEG que quepa en 30 KB. */
export function encodeAvatar(canvas: HTMLCanvasElement, maxBytes: number = AVATAR_MAX_BYTES): string {
  let best: string | null = null;
  let low = 0.02;
  let high = 0.94;
  for (let step = 0; step < 11; step += 1) {
    const quality = (low + high) / 2;
    const url = canvas.toDataURL('image/jpeg', quality);
    if (!url.startsWith('data:image/jpeg;base64,')) throw new Error(AVATAR_ERRORS.canvas);
    if (dataUrlBytes(url) <= maxBytes) {
      best = url;
      low = quality;
    } else {
      high = quality;
    }
  }
  if (!best) {
    const smallest = canvas.toDataURL('image/jpeg', 0);
    if (isJpegAvatar(smallest, maxBytes)) best = smallest;
  }
  if (!best) throw new Error(AVATAR_ERRORS.size);
  return best;
}

function readImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(AVATAR_ERRORS.decode));
    image.src = src;
  });
}

function readFile(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof FileReader === 'undefined') {
      reject(new Error(AVATAR_ERRORS.decode));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error(AVATAR_ERRORS.decode));
    reader.readAsDataURL(file);
  });
}

/** Convierte la foto elegida en un data URL JPEG de 240 × 240, de `maxBytes` como máximo (30 KB para Cuenta). */
export async function fileToAvatar(file: Blob & { type?: string }, maxBytes: number = AVATAR_MAX_BYTES): Promise<string> {
  if (!file || !(AVATAR_TYPES as readonly string[]).includes(file.type ?? '')) {
    throw new Error(AVATAR_ERRORS.type);
  }
  const canObjectUrl = typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function';
  let objectUrl = '';
  try {
    if (canObjectUrl) objectUrl = URL.createObjectURL(file);
    const source = objectUrl || await readFile(file);
    const image = await readImage(source);
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    const crop = avatarCrop(width, height);
    const canvas = document.createElement('canvas');
    canvas.width = AVATAR_SIZE;
    canvas.height = AVATAR_SIZE;
    const context = canvas.getContext('2d');
    if (!context) throw new Error(AVATAR_ERRORS.canvas);
    context.fillStyle = '#fbfaf6';
    context.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
    context.drawImage(image, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
    return encodeAvatar(canvas, maxBytes);
  } catch (error) {
    if (error instanceof Error) {
      const message = error.message;
      if (Object.values(AVATAR_ERRORS).some((text) => text === message)) throw error;
    }
    throw new Error(AVATAR_ERRORS.canvas);
  } finally {
    if (objectUrl && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(objectUrl);
  }
}

export function photoOf(account: Account117Account | null | undefined): string | null {
  return typeof account?.photo === 'string' && account.photo.trim() !== '' ? account.photo : null;
}

export type ProfileErrors = { name?: string | undefined; bio?: string | undefined };

/** Lo mismo que comprueba la hoja antes de enviar: nombre obligatorio (36) y bio opcional (140). */
export function profileFormErrors(name: string, bio: string): ProfileErrors {
  const clean = name.trim();
  return {
    ...(clean === '' ? { name: 'Escribe tu nombre.' } : clean.length > PROFILE_NAME_MAX ? { name: `El nombre puede tener hasta ${PROFILE_NAME_MAX} caracteres.` } : {}),
    ...(bio.trim().length > PROFILE_BIO_MAX ? { bio: `Sobre mí puede tener hasta ${PROFILE_BIO_MAX} caracteres.` } : {}),
  };
}

export function profilePayload(name: string, bio: string, photo: string | null): AccountProfileInput {
  return { name: name.replace(/\s+/g, ' ').trim(), bio: bio.trim(), photo: photo || null };
}

export type ActionOutcome = { ok: true; message?: string } | { ok: false; message: string };

/** Un void/true es éxito; false, un texto o un error es un rechazo con palabras para mostrar. */
export function actionOutcome(result: unknown, fallback = 'No se pudo completar. Inténtalo de nuevo.'): ActionOutcome {
  if (result === undefined || result === null || result === true) return { ok: true };
  if (result === false) return { ok: false, message: fallback };
  if (typeof result === 'string') return result.trim() === '' ? { ok: true } : { ok: false, message: result.trim() };
  if (result instanceof Error) return { ok: false, message: result.message.trim() || fallback };
  if (typeof result === 'object') {
    const value = result as { ok?: unknown; message?: unknown; error?: unknown };
    const shown = typeof value.message === 'string' && value.message.trim() !== '' ? value.message.trim()
      : typeof value.error === 'string' && value.error.trim() !== '' ? value.error.trim()
        : value.error instanceof Error && value.error.message.trim() !== '' ? value.error.message.trim() : '';
    if (value.ok === false) return { ok: false, message: shown || fallback };
    if (value.ok === true) return shown ? { ok: true, message: shown } : { ok: true };
    if (shown && ('error' in value) && value.message === undefined) return { ok: false, message: shown };
  }
  return { ok: true };
}

export function pendingLogoutLine(pending: number): string {
  const count = Number.isFinite(pending) && pending > 0 ? Math.floor(pending) : 0;
  if (count === 0) return 'Lo de la cuenta sigue guardado.';
  if (count === 1) return 'Un cambio sin enviar queda apartado en este teléfono hasta que vuelvas a entrar.';
  return `${count} cambios sin enviar quedan apartados en este teléfono hasta que vuelvas a entrar.`;
}

export function pendingDeleteLine(pending: number): string {
  const count = Number.isFinite(pending) && pending > 0 ? Math.floor(pending) : 0;
  if (count === 0) return 'No se puede deshacer.';
  if (count === 1) return 'Un cambio sin enviar se pierde. No se puede deshacer.';
  return `${count} cambios sin enviar se pierden. No se puede deshacer.`;
}

export function nameProblem(name: string): string | null {
  return profileFormErrors(name, '').name ?? null;
}

export function bioProblem(bio: string): string | null {
  return profileFormErrors('', bio).bio ?? null;
}

export function photoTypeProblem(file: { type?: string } | null | undefined): string | null {
  return (AVATAR_TYPES as readonly string[]).includes(file?.type ?? '') ? null : AVATAR_ERRORS.type;
}

export function avatarProblem(value: string | null | undefined, maxBytes: number = AVATAR_MAX_BYTES): string | null {
  if (!value) return AVATAR_ERRORS.type;
  if (isJpegAvatar(value, maxBytes)) return null;
  return value.startsWith('data:image/jpeg;base64,') ? AVATAR_ERRORS.size : AVATAR_ERRORS.type;
}

export function profileDraftOf(account: Account117Account | null | undefined): AccountProfileInput {
  return { name: account?.name ?? '', bio: account?.bio ?? '', photo: photoOf(account) };
}
