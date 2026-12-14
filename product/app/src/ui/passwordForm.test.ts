import { describe, expect, it } from 'vitest';
import { createSubmitGuard, passwordField, passwordFormErrors, privacyUrl, runOnce } from './passwordForm';

describe('«Cambiar contraseña» y aviso de privacidad (#174, B-R2)', () => {
  it('revisa los tres campos antes de enviar y pone cada error bajo su campo', () => {
    expect(passwordFormErrors('', '', '')).toEqual({ current: 'Escribe tu contraseña actual.', next: 'Usa al menos 8 letras o números.' });
    expect(passwordFormErrors('vieja1', 'corta', 'corta')).toEqual({ next: 'Usa al menos 8 letras o números.' });
    expect(passwordFormErrors('vieja123', 'vieja123', 'vieja123')).toEqual({ next: 'La contraseña nueva es igual a la actual.' });
    expect(passwordFormErrors('vieja123', 'nueva-ficticia', 'nueva-ficticia2')).toEqual({ repeat: 'No es igual a la contraseña nueva.' });
    expect(passwordFormErrors('vieja123', 'nueva-ficticia', 'nueva-ficticia')).toEqual({});
  });

  it('pide 8 o más y rechaza una común al cambiarla, aunque la actual tenga 6 (NUBE-232B, E-079 M1)', () => {
    // Una cuenta con contraseña de 6 sigue entrando: la regla solo mira la nueva.
    expect(passwordFormErrors('vieja1', 'nueva12', 'nueva12')).toEqual({ next: 'Usa al menos 8 letras o números.' });
    expect(passwordFormErrors('vieja1', 'Password1', 'Password1')).toEqual({ next: 'Esa contraseña es muy común; elige otra.' });
    expect(passwordFormErrors('vieja1', 'contraseña', 'contraseña')).toEqual({ next: 'Esa contraseña es muy común; elige otra.' });
    expect(passwordFormErrors('vieja1', 'rama-de-olivo', 'rama-de-olivo')).toEqual({});
  });

  it('lleva el mensaje del servicio al campo del que habla; lo demás va sobre el botón', () => {
    expect(passwordField('Tu contraseña actual no es correcta.')).toBe('current');
    expect(passwordField('La contraseña nueva necesita al menos 8 letras o números.')).toBe('next');
    expect(passwordField('Tu sesión venció. Entra de nuevo con tu contraseña actual y vuelve a intentar.')).toBeUndefined();
    expect(passwordField('No pude cambiar tu contraseña. Tu contraseña anterior sigue igual.')).toBeUndefined();
  });

  it('el aviso de privacidad solo aparece con una dirección https del build', () => {
    expect(privacyUrl(undefined)).toBeNull();
    expect(privacyUrl('')).toBeNull();
    expect(privacyUrl('http://ejemplo.invalid/privacidad')).toBeNull();
    expect(privacyUrl('javascript:alert(1)')).toBeNull();
    expect(privacyUrl('https://ejemplo.invalid/a b')).toBeNull();
    expect(privacyUrl('  https://ejemplo.invalid/privacidad  ')).toBe('https://ejemplo.invalid/privacidad');
  });

  it('un doble toque o Enter más toque envía una sola vez (NUBE-174B)', async () => {
    const guard = createSubmitGuard();
    let release: () => void = () => {};
    let calls = 0;
    const task = () => { calls += 1; return new Promise<string>((resolve) => { release = () => resolve('listo'); }); };
    const first = runOnce(guard, task);
    const second = runOnce(guard, task);
    expect(calls).toBe(1);
    await expect(second).resolves.toBeUndefined();
    release();
    await expect(first).resolves.toBe('listo');
    // Después de terminar (o de fallar) se puede volver a intentar.
    await expect(runOnce(guard, () => Promise.reject(new Error('sin red')))).rejects.toThrow('sin red');
    await expect(runOnce(guard, async () => 'otra vez')).resolves.toBe('otra vez');
  });
});
