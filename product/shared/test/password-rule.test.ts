import { describe, expect, it } from 'vitest';
import { COMMON_PASSWORDS } from '../src/domain/common-passwords';
import { isCommonPassword, MIN_PASSWORD, newPasswordProblem, PASSWORD_TOO_COMMON, PASSWORD_TOO_SHORT } from '../src/domain/password-rule';

describe('regla de una contraseña nueva (NUBE-232B, #232, E-079 M1)', () => {
  it('pide 8 o más, contados como ella los escribe', () => {
    expect(MIN_PASSWORD).toBe(8);
    expect(newPasswordProblem('')).toBe(PASSWORD_TOO_SHORT);
    expect(newPasswordProblem('abc1234')).toBe(PASSWORD_TOO_SHORT);
    expect(newPasswordProblem('rama-ola')).toBeNull();
    // Una «ñ» o un emoji cuentan como uno, y no se recortan espacios.
    expect(newPasswordProblem('ñandú🌷1')).toBe(PASSWORD_TOO_SHORT);
    expect(newPasswordProblem('ñandú🌷12')).toBeNull();
    expect(newPasswordProblem('  rosa  ')).toBeNull();
  });

  it('rechaza las comunes sin mirar mayúsculas ni la forma de los acentos', () => {
    expect(newPasswordProblem('password')).toBe(PASSWORD_TOO_COMMON);
    expect(newPasswordProblem('PassWord')).toBe(PASSWORD_TOO_COMMON);
    expect(newPasswordProblem('12345678')).toBe(PASSWORD_TOO_COMMON);
    expect(newPasswordProblem('Contraseña')).toBe(PASSWORD_TOO_COMMON);
    expect(newPasswordProblem('Contraseña')).toBe(PASSWORD_TOO_COMMON);
    expect(isCommonPassword('girasoles')).toBe(true);
    expect(isCommonPassword('girasoles-de-marzo')).toBe(false);
  });

  it('la lista es corta, local, en minúsculas, sin repetidos y solo con las de 8 o más', () => {
    expect(COMMON_PASSWORDS.length).toBeGreaterThanOrEqual(200);
    expect(COMMON_PASSWORDS.length).toBeLessThanOrEqual(1000);
    expect(new Set(COMMON_PASSWORDS).size).toBe(COMMON_PASSWORDS.length);
    for (const entry of COMMON_PASSWORDS) {
      expect(entry).toBe(entry.normalize('NFC').toLowerCase());
      expect([...entry].length).toBeGreaterThanOrEqual(MIN_PASSWORD);
    }
  });
});
