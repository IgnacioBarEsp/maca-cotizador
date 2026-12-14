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
