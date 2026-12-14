// P-21: las llamadas de cuenta de la app (crear cuenta, pedir acceso, borrar, Personas) dicen en palabras de la tienda
// lo que pasó, y nunca mandan la credencial del teléfono sin tenerla.
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AccountClient, ACCOUNT_LEFT_FIREBASE, SignUpError, deleteFirebaseAccount, deleteServerAccount, LAST_ADMIN, requestAccess, signUpWithPassword,
} from './identity';

const answer = (status: number, body: unknown) => vi.fn(async () => new Response(JSON.stringify(body), { status }));
afterEach(() => vi.unstubAllGlobals());

describe('crear cuenta y pedir acceso', () => {
  it('devuelve el token de Firebase y traduce sus errores', async () => {
    vi.stubGlobal('fetch', answer(200, { idToken: 'token-ficticio' }));
    await expect(signUpWithPassword('clave', 'ana@ejemplo.test', 'secreto1')).resolves.toBe('token-ficticio');
    vi.stubGlobal('fetch', answer(400, { error: { message: 'EMAIL_EXISTS' } }));
    await expect(signUpWithPassword('clave', 'ana@ejemplo.test', 'secreto1')).rejects.toThrow('Ese correo ya tiene cuenta');
    // The app asks again with the same password on this code instead of looping (revisión independiente, M2).
    await expect(signUpWithPassword('clave', 'ana@ejemplo.test', 'secreto1')).rejects.toMatchObject({ code: 'EMAIL_EXISTS' });
    await expect(signUpWithPassword('clave', 'ana@ejemplo.test', 'secreto1')).rejects.toBeInstanceOf(SignUpError);
    vi.stubGlobal('fetch', answer(400, { error: { message: 'WEAK_PASSWORD : Password should be at least 6 characters' } }));
    await expect(signUpWithPassword('clave', 'ana@ejemplo.test', '123')).rejects.toThrow('al menos 6');
    vi.stubGlobal('fetch', answer(400, { error: { message: 'OPERATION_NOT_ALLOWED' } }));
    await expect(signUpWithPassword('clave', 'ana@ejemplo.test', 'secreto1')).rejects.toThrow('Todavía no se pueden crear cuentas');
  });

  it('la solicitud queda pendiente salvo que la cuenta ya entrara; el tope dice su mensaje', async () => {
    const fetch = answer(202, { status: 'pendiente' });
    vi.stubGlobal('fetch', fetch);
    await expect(requestAccess('https://api.ejemplo.test', 't', 'Ana')).resolves.toBe('pendiente');
    expect(fetch).toHaveBeenCalledWith('https://api.ejemplo.test/api/v1/accounts/request', expect.objectContaining({ method: 'POST' }));
    vi.stubGlobal('fetch', answer(200, { status: 'activa' }));
    await expect(requestAccess('https://api.ejemplo.test', 't', 'Ana')).resolves.toBe('activa');
    vi.stubGlobal('fetch', answer(429, { error: 'rate_limited', message: 'Hay muchas solicitudes esperando.' }));
    await expect(requestAccess('https://api.ejemplo.test', 't', 'Ana')).rejects.toThrow('Hay muchas solicitudes esperando.');
    vi.stubGlobal('fetch', answer(500, { error: 'internal', message: 'detalle interno' }));
    await expect(requestAccess('https://api.ejemplo.test', 't', 'Ana')).rejects.toThrow('No pude enviar tu solicitud');
  });
});

describe('borrar la cuenta', () => {
  it('la última administradora no se borra; si Firebase falla lo dice', async () => {
    vi.stubGlobal('fetch', answer(400, { error: 'bad_request', account: 'last_admin' }));
    await expect(deleteServerAccount('https://api.ejemplo.test', 't')).rejects.toThrow(LAST_ADMIN);
    vi.stubGlobal('fetch', answer(503, {}));
    await expect(deleteServerAccount('https://api.ejemplo.test', 't')).rejects.toThrow('No se borró nada');
    vi.stubGlobal('fetch', answer(400, {}));
    await expect(deleteFirebaseAccount('clave', 't')).rejects.toThrow(ACCOUNT_LEFT_FIREBASE);
  });
});

describe('Personas', () => {
  it('manda la credencial del teléfono y no llama sin ella', async () => {
    const fetch = answer(200, { accounts: [] });
    vi.stubGlobal('fetch', fetch);
    let credential: string | null = null;
    const client = new AccountClient('https://api.ejemplo.test', () => credential);
    await expect(client.people()).rejects.toThrow('Entra con tu cuenta primero.');
    expect(fetch).not.toHaveBeenCalled();
    credential = 'telefono.secreto';
    await expect(client.people()).resolves.toEqual([]);
    expect(fetch).toHaveBeenCalledWith('https://api.ejemplo.test/api/v1/accounts',
      expect.objectContaining({ headers: expect.objectContaining({ authorization: 'Device telefono.secreto' }) }));
  });

  it('quitar a la última administradora devuelve el aviso, no un error genérico', async () => {
    vi.stubGlobal('fetch', answer(400, { error: 'bad_request', account: 'last_admin' }));
    const client = new AccountClient('https://api.ejemplo.test', () => 'telefono.secreto');
    await expect(client.change('ficticia-1', { action: 'quitar' })).rejects.toThrow(LAST_ADMIN);
  });
});
