// #137 (P-32): «Olvidé mi contraseña» never tells whether an e-mail has an account.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendPasswordReset } from './identity';

const answer = (status: number, body: unknown) => vi.fn(async () => new Response(JSON.stringify(body), { status }));
afterEach(() => vi.unstubAllGlobals());

describe('enlace para crear una contraseña nueva', () => {
  it('responde igual exista o no el correo', async () => {
    const sent = answer(200, { email: 'ana@ejemplo.test' });
    vi.stubGlobal('fetch', sent);
    const known = await sendPasswordReset('clave', 'ana@ejemplo.test');
    expect(sent).toHaveBeenCalledWith(expect.stringContaining('accounts:sendOobCode'), expect.objectContaining({
      method: 'POST', body: JSON.stringify({ requestType: 'PASSWORD_RESET', email: 'ana@ejemplo.test' }),
    }));
    vi.stubGlobal('fetch', answer(400, { error: { message: 'EMAIL_NOT_FOUND' } }));
    const unknown = await sendPasswordReset('clave', 'nadie@ejemplo.test');
    expect(unknown).toEqual(known);
  });

  it('dice qué pasó con un correo mal escrito, demasiados intentos o sin internet', async () => {
    vi.stubGlobal('fetch', answer(400, { error: { message: 'INVALID_EMAIL' } }));
    await expect(sendPasswordReset('clave', 'ana@')).rejects.toThrow('Revisa el correo.');
    vi.stubGlobal('fetch', answer(400, { error: { message: 'RESET_PASSWORD_EXCEED_LIMIT' } }));
    await expect(sendPasswordReset('clave', 'ana@ejemplo.test')).rejects.toThrow('Demasiados intentos');
    vi.stubGlobal('fetch', answer(500, {}));
    await expect(sendPasswordReset('clave', 'ana@ejemplo.test')).rejects.toThrow('No se pudo enviar el enlace');
  });
});

// Lote 1, punto 5: one message per cause when entering or creating an account, and none says «Failed to fetch».
describe('mensajes al entrar o crear cuenta (lote 1, punto 5)', () => {
  const OFFLINE = 'No hay conexión. Revisa tu internet y vuelve a intentar.';
  const offline = vi.fn(async () => { throw new TypeError('Failed to fetch'); });

  it('sin internet dice que no hay conexión en las tres llamadas', async () => {
    const { signInWithPassword, signUpWithPassword } = await import('./identity');
    vi.stubGlobal('fetch', offline);
    await expect(signInWithPassword('clave', 'ana@ejemplo.test', 'x')).rejects.toThrow(OFFLINE);
    await expect(signUpWithPassword('clave', 'ana@ejemplo.test', 'x')).rejects.toThrow(OFFLINE);
    await expect(sendPasswordReset('clave', 'ana@ejemplo.test')).rejects.toThrow(OFFLINE);
  });

  it.each([
    ['INVALID_LOGIN_CREDENTIALS', 'Correo o contraseña incorrectos.'],
    ['TOO_MANY_ATTEMPTS_TRY_LATER : x', 'Demasiados intentos. Espera unos minutos.'],
    ['USER_DISABLED', 'Esta cuenta está desactivada. Pide ayuda a quien administra tu taller.'],
    ['INVALID_EMAIL', 'Revisa el correo.'],
  ])('al entrar, %s dice «%s»', async (code, message) => {
    const { signInWithPassword } = await import('./identity');
    vi.stubGlobal('fetch', answer(400, { error: { message: code } }));
    await expect(signInWithPassword('clave', 'ana@ejemplo.test', 'x')).rejects.toThrow(message);
  });

  it('al crear cuenta con un correo que ya tiene cuenta, manda a entrar', async () => {
    const { signUpWithPassword } = await import('./identity');
    vi.stubGlobal('fetch', answer(400, { error: { message: 'EMAIL_EXISTS' } }));
    await expect(signUpWithPassword('clave', 'ana@ejemplo.test', 'x')).rejects.toThrow('Ese correo ya tiene cuenta. Entra con tu contraseña.');
  });
});
