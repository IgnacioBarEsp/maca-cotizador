// The pure parts of «Cambiar contraseña» and of the privacy notice in «Cuenta» (#174, B-R2), kept apart from the
// screens so they are tested without React Native.

// NUBE-232B (#232, E-079 M1): the rule of a new password lives in shared, the same as in «Crear cuenta».
import { newPasswordProblem } from '../../../shared/src/domain/password-rule';

/** The outcome of «Cambiar contraseña»: which field the message belongs to, when it belongs to one. */
export type PasswordChange = { ok: true } | { ok: false; message: string; field?: 'current' | 'next' };

/** The checks made before anything is sent; the words match the ones the account service gives. */
export function passwordFormErrors(current: string, next: string, repeat: string): { current?: string; next?: string; repeat?: string } {
  const problem = newPasswordProblem(next) ?? (next === current ? 'La contraseña nueva es igual a la actual.' : null);
  return {
    ...(current === '' ? { current: 'Escribe tu contraseña actual.' } : {}),
    ...(problem ? { next: problem } : {}),
    ...(repeat !== next ? { repeat: 'No es igual a la contraseña nueva.' } : {}),
  };
}

/** Puts a message of the account service under the field it speaks of; any other message goes above the button. */
export function passwordField(message: string): 'current' | 'next' | undefined {
  if (message.includes('contraseña actual no es correcta')) return 'current';
  if (message.includes('La contraseña nueva')) return 'next';
  return undefined;
}

/**
 * The approved privacy notice opens in the browser. Its address comes from the build (EXPO_PUBLIC_PRIVACY_URL);
 * without an https one the row is not drawn, because the destination is a manual gate (approved-privacy-notice).
 */
export function privacyUrl(value: string | undefined = process.env.EXPO_PUBLIC_PRIVACY_URL): string | null {
  const url = value?.trim() ?? '';
  return /^https:\/\/[^\s]+$/.test(url) ? url : null;
}

/**
 * One «Cambiar contraseña» at a time (NUBE-174B, m1): a double tap, or Enter plus a tap, lands before React re-renders
 * with `saving`, so the state alone lets a second request out. The screen keeps one guard in a ref.
 */
export interface SubmitGuard {
  busy: boolean;
}

export function createSubmitGuard(): SubmitGuard {
  return { busy: false };
}

/** Runs `task` unless one is already running; a call made meanwhile returns `undefined` and sends nothing. */
export async function runOnce<T>(guard: SubmitGuard, task: () => Promise<T>): Promise<T | undefined> {
  if (guard.busy) return undefined;
  guard.busy = true;
  try {
    return await task();
  } finally {
    guard.busy = false;
  }
}
