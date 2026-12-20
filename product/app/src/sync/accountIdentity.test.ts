// P-21: las llamadas de cuenta de la app (crear cuenta, pedir acceso, borrar, Personas) dicen en palabras de la tienda
// lo que pasó, y nunca mandan la credencial del teléfono sin tenerla.
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AccountClient, ACCOUNT_LEFT_FIREBASE, changePassword, PASSWORD_ACCOUNT_GONE, SignUpError, SinAccesoError, deleteFirebaseAccount, deleteServerAccount, LAST_ADMIN, linkDevice, OFFLINE, requestAccess, signUpWithPassword,
} from './identity';
import { SIN_ACCESO_TEXTO117 } from '../order/people117';
import { floristError } from '../shell/floristError';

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
    await expect(signUpWithPassword('clave', 'ana@ejemplo.test', '123')).rejects.toThrow('al menos 8');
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

  it('traduce not_allowed/sin_acceso a SinAccesoError y nunca a «Revisa tu internet»', async () => {
    vi.stubGlobal('fetch', answer(403, { error: 'not_allowed', account: 'sin_acceso' }));
    const error = await requestAccess('https://api.ejemplo.test', 't', 'Ana').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(SinAccesoError);
    expect((error as Error).message).toBe(SIN_ACCESO_TEXTO117);
    expect((error as Error).message).not.toMatch(/internet/i);
    vi.stubGlobal('fetch', answer(403, { error: 'not_allowed', account: 'pending' }));
    await expect(requestAccess('https://api.ejemplo.test', 't', 'Ana')).rejects.toThrow('No pude enviar tu solicitud');
  });

  it('vincular una cuenta sin_acceso también lanza SinAccesoError', async () => {
    vi.stubGlobal('fetch', answer(403, { error: 'not_allowed', account: 'sin_acceso' }));
    await expect(linkDevice('https://api.ejemplo.test', 't', { installId: 'i' })).rejects.toBeInstanceOf(SinAccesoError);
    await expect(linkDevice('https://api.ejemplo.test', 't', { installId: 'i' })).rejects.toThrow(SIN_ACCESO_TEXTO117);
  });
});

// Revisión Astra #402, punto 10: tras autenticar, una caída de red al vincular o al pedir acceso dice la causa.
describe('sin conexión después de autenticar', () => {
  const offline = vi.fn(async () => { throw new TypeError('Failed to fetch'); });

  it('vincular el teléfono dice que no hay conexión', async () => {
    vi.stubGlobal('fetch', offline);
    const error = await linkDevice('https://api.ejemplo.test', 't', { installId: 'i' }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe(OFFLINE);
    expect(floristError(error)).toBe(OFFLINE);
  });

  it('pedir acceso dice que no hay conexión', async () => {
    vi.stubGlobal('fetch', offline);
    const error = await requestAccess('https://api.ejemplo.test', 't', 'Ana').catch((caught: unknown) => caught);
    expect((error as Error).message).toBe(OFFLINE);
    expect(floristError(error, 'No pude crear tu cuenta.')).toBe(OFFLINE);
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

describe('cambiar la contraseña (#174)', () => {
  const steps = (...answers: Array<[number, unknown] | Error>) => {
    const queue = [...answers];
    return vi.fn(async (..._args: [string, RequestInit?]) => {
      const next = queue.shift() as [number, unknown] | Error;
      if (next instanceof Error) throw next;
      return new Response(JSON.stringify(next[1]), { status: next[0] });
    });
  };

  it('prueba la actual y cambia con el token fresco; devuelve el token nuevo', async () => {
    const fetch = steps([200, { idToken: 'prueba' }], [200, { idToken: 'nuevo' }]);
    vi.stubGlobal('fetch', fetch);
    await expect(changePassword('clave', 'ana@ejemplo.test', 'actual1', 'nueva22')).resolves.toBe('nuevo');
    expect(String(fetch.mock.calls[0]![0])).toContain('accounts:signInWithPassword');
    expect(String(fetch.mock.calls[1]![0])).toContain('accounts:update');
    expect(JSON.parse((fetch.mock.calls[1]![1] as RequestInit).body as string)).toEqual({ idToken: 'prueba', password: 'nueva22', returnSecureToken: true });
  });

  it('contraseña actual mal: no llega a cambiar nada', async () => {
    for (const code of ['INVALID_PASSWORD', 'INVALID_LOGIN_CREDENTIALS']) {
      const fetch = steps([400, { error: { message: code } }]);
      vi.stubGlobal('fetch', fetch);
      await expect(changePassword('clave', 'ana@ejemplo.test', 'mala', 'nueva22')).rejects.toThrow('contraseña actual no es correcta');
      expect(fetch).toHaveBeenCalledTimes(1);
    }
  });

  it('nueva débil, demasiados intentos y sesión vencida dicen su mensaje', async () => {
    vi.stubGlobal('fetch', steps([200, { idToken: 'p' }], [400, { error: { message: 'WEAK_PASSWORD : Password should be at least 6 characters' } }]));
    await expect(changePassword('clave', 'a@e.test', 'actual1', '123')).rejects.toThrow('al menos 8');
    vi.stubGlobal('fetch', steps([400, { error: { message: 'TOO_MANY_ATTEMPTS_TRY_LATER' } }]));
    await expect(changePassword('clave', 'a@e.test', 'actual1', 'nueva22')).rejects.toThrow('Demasiados intentos');
    vi.stubGlobal('fetch', steps([200, { idToken: 'p' }], [400, { error: { message: 'CREDENTIAL_TOO_OLD_LOGIN_AGAIN' } }]));
    await expect(changePassword('clave', 'a@e.test', 'actual1', 'nueva22')).rejects.toThrow('Tu sesión venció');
  });

  it('cuenta desactivada o inexistente dice que ya no está activa, no que revise internet (NUBE-174B)', async () => {
    for (const code of ['USER_DISABLED', 'USER_NOT_FOUND', 'EMAIL_NOT_FOUND']) {
      vi.stubGlobal('fetch', steps([400, { error: { message: code } }]));
      await expect(changePassword('clave', 'a@e.test', 'actual1', 'nueva22')).rejects.toThrow(PASSWORD_ACCOUNT_GONE);
      vi.stubGlobal('fetch', steps([200, { idToken: 'p' }], [400, { error: { message: code } }]));
      await expect(changePassword('clave', 'a@e.test', 'actual1', 'nueva22')).rejects.toThrow(PASSWORD_ACCOUNT_GONE);
    }
    expect(PASSWORD_ACCOUNT_GONE).not.toContain('internet');
  });

  it('sin red dice que revise internet, en cualquiera de los dos pasos', async () => {
    vi.stubGlobal('fetch', steps(new TypeError('Failed to fetch')));
    await expect(changePassword('clave', 'a@e.test', 'actual1', 'nueva22')).rejects.toThrow('Revisa tu internet');
    vi.stubGlobal('fetch', steps([200, { idToken: 'p' }], new TypeError('Failed to fetch')));
    await expect(changePassword('clave', 'a@e.test', 'actual1', 'nueva22')).rejects.toThrow('Revisa tu internet');
  });

  it('nunca registra ni muestra las contraseñas', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
    const secrets = ['actualSecreta9', 'nuevaSecreta9'] as [string, string];
    const failures = [[400, { error: { message: 'INVALID_PASSWORD' } }], [400, { error: { message: 'WEAK_PASSWORD' } }]] as const;
    const messages: string[] = [];
    vi.stubGlobal('fetch', steps([200, { idToken: 'p' }], [200, { idToken: 'n' }]));
    await changePassword('clave', 'a@e.test', secrets[0], secrets[1]);
    vi.stubGlobal('fetch', steps([failures[0][0], failures[0][1]]));
    await changePassword('clave', 'a@e.test', secrets[0], secrets[1]).catch((e: Error) => messages.push(e.message));
    vi.stubGlobal('fetch', steps([200, { idToken: 'p' }], [failures[1][0], failures[1][1]]));
    await changePassword('clave', 'a@e.test', secrets[0], secrets[1]).catch((e: Error) => messages.push(e.message));
    const logged = JSON.stringify(spies.flatMap((s) => s.mock.calls));
    for (const secret of secrets) {
      expect(logged).not.toContain(secret);
      for (const message of messages) expect(message).not.toContain(secret);
    }
    spies.forEach((s) => s.mockRestore());
  });

  it('si la prueba es de otra cuenta, se detiene antes de cambiar nada', async () => {
    const fetch = steps([200, { idToken: 'de-otra' }], [200, { idToken: 'nuevo' }]);
    vi.stubGlobal('fetch', fetch);
    const stop = (token: string) => { if (token !== 'mia') throw new Error('Esa cuenta ya no es la de este teléfono.'); };
    await expect(changePassword('clave', 'ana@ejemplo.test', 'actual1', 'nueva22', stop)).rejects.toThrow('ya no es la de este teléfono');
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
