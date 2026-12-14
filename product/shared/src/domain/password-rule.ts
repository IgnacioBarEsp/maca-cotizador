// NUBE-232B (#232, E-079 M1, ASVS 6.2.1 y 6.2.4): la regla de una contraseña nueva, la misma en «Crear cuenta» y en
// «Cambiar contraseña». Vale solo al elegirla: una cuenta que ya tiene una de 6 sigue entrando con ella.
import { COMMON_PASSWORDS } from './common-passwords';

export const MIN_PASSWORD = 8;

export const PASSWORD_TOO_SHORT = 'Usa al menos 8 letras o números.';
export const PASSWORD_TOO_COMMON = 'Esa contraseña es muy común; elige otra.';

const COMMON = new Set(COMMON_PASSWORDS);

/** True when the password is on the list, without caring about upper or lower case. */
export function isCommonPassword(password: string): boolean {
  return COMMON.has(password.normalize('NFC').toLowerCase());
}

/**
 * Why a new password is not accepted, in her words, or null when it is. The length counts characters as she typed
 * them (an emoji or an «ñ» is one); nothing is trimmed, because the password is used as typed (ASVS 6.2.8).
 */
export function newPasswordProblem(password: string): string | null {
  if ([...password].length < MIN_PASSWORD) return PASSWORD_TOO_SHORT;
  if (isCommonPassword(password)) return PASSWORD_TOO_COMMON;
  return null;
}
