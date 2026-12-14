// The pure parts of «Cambiar contraseña» and of the privacy notice in «Cuenta» (#174, B-R2), kept apart from the
// screens so they are tested without React Native.

export const MIN_PASSWORD = 6;

/** The outcome of «Cambiar contraseña»: which field the message belongs to, when it belongs to one. */
export type PasswordChange = { ok: true } | { ok: false; message: string; field?: 'current' | 'next' };

/** The checks made before anything is sent; the words match the ones the account service gives. */
export function passwordFormErrors(current: string, next: string, repeat: string): { current?: string; next?: string; repeat?: string } {
  return {
    ...(current === '' ? { current: 'Escribe tu contraseña actual.' } : {}),
    ...(next.length < MIN_PASSWORD ? { next: 'Escribe al menos 6 letras o números.' } : next === current ? { next: 'La contraseña nueva es igual a la actual.' } : {}),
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
