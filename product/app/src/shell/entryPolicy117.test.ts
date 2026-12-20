import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  entryNotice117,
  entryPolicy117,
  guestAccess117,
  heldEntry117,
  needsEntry117,
  readGuestPreference117,
  showsEntry117,
  UPDATE_REQUIRED_117,
  writeGuestPreference117,
} from './entryPolicy117';

describe('entryPolicy117', () => {
  it('rejects absent, invalid, and crossed ids', () => {
    expect(entryPolicy117(undefined, undefined, undefined)).toBeNull();
    expect(entryPolicy117('lab-1', undefined, undefined)).toBeNull();
    expect(entryPolicy117(undefined, 'lab-1', undefined)).toBeNull();
    expect(entryPolicy117('', '', undefined)).toBeNull();
    expect(entryPolicy117('-lab', '-lab', undefined)).toBeNull();
    expect(entryPolicy117('lab_1', 'lab_1', undefined)).toBeNull();
    expect(entryPolicy117('lab 1', 'lab 1', undefined)).toBeNull();
    expect(entryPolicy117('lab', 'other', undefined)).toBeNull();
    expect(entryPolicy117('lab', 'other', 'lab')).toBeNull();
  });

  it('rejects uppercase, newline, and surrounding whitespace', () => {
    expect(entryPolicy117('Lab', 'Lab', undefined)).toBeNull();
    expect(entryPolicy117('labA', 'labA', undefined)).toBeNull();
    expect(entryPolicy117('lab\n', 'lab\n', undefined)).toBeNull();
    expect(entryPolicy117('\nlab', '\nlab', undefined)).toBeNull();
    expect(entryPolicy117('lab\nmore', 'lab\nmore', undefined)).toBeNull();
    expect(entryPolicy117('lab\t', 'lab\t', undefined)).toBeNull();
    expect(entryPolicy117(' lab', ' lab', undefined)).toBeNull();
  });

  it('accepts exactly 64 characters and rejects 65', () => {
    const max = 'a'.repeat(64);
    const tooLong = 'a'.repeat(65);
    expect(entryPolicy117(max, max, undefined)).toEqual({ allowGuest: false });
    expect(entryPolicy117(tooLong, tooLong, undefined)).toBeNull();
  });

  it('allows guests only when guest exactly equals workshop', () => {
    expect(entryPolicy117('lab-1', 'lab-1', 'lab-1')).toEqual({ allowGuest: true });
    expect(entryPolicy117('lab-1', 'lab-1', undefined)).toEqual({ allowGuest: false });
    expect(entryPolicy117('lab-1', 'lab-1', '')).toEqual({ allowGuest: false });
    expect(entryPolicy117('lab-1', 'lab-1', 'other')).toEqual({ allowGuest: false });
    expect(entryPolicy117('lab-1', 'lab-1', 'LAB-1')).toEqual({ allowGuest: false });
    expect(entryPolicy117('lab-1', 'lab-1', 'lab-1\n')).toEqual({ allowGuest: false });
  });
});

describe('needsEntry117', () => {
  const restricted = { allowGuest: false };
  const guestAllowed = { allowGuest: true };

  it('returns false without a policy', () => {
    expect(needsEntry117(null, true, true)).toBe(false);
    expect(needsEntry117(null, true, false)).toBe(false);
    expect(needsEntry117(null, false, false)).toBe(false);
  });

  it('shows on restricted entry when the welcome is open', () => {
    expect(needsEntry117(restricted, true, false)).toBe(true);
    expect(needsEntry117(restricted, true, true)).toBe(true);
  });

  it('shows unlinked restricted entry when the welcome is closed', () => {
    expect(needsEntry117(restricted, false, false)).toBe(true);
  });

  it('hides linked active entry when the welcome is closed', () => {
    expect(needsEntry117(restricted, false, true)).toBe(false);
    expect(needsEntry117(guestAllowed, false, true)).toBe(false);
  });

  it('hides guest-allowed entry unless the welcome is open or the browser forbids it', () => {
    expect(needsEntry117(guestAllowed, false, false, true)).toBe(false);
    expect(needsEntry117(guestAllowed, false, true, true)).toBe(false);
    expect(needsEntry117(guestAllowed, true, false, true)).toBe(true);
    expect(needsEntry117(guestAllowed, false, false, false)).toBe(true);
    expect(needsEntry117(guestAllowed, true, false, false)).toBe(true);
    // Sin preferencia guardada manda el despliegue: con invitado permitido, entra.
    expect(needsEntry117(guestAllowed, false, false, null)).toBe(false);
  });

  it('replays deterministically', () => {
    const first = entryPolicy117('lab-1', 'lab-1', 'lab-1');
    const second = entryPolicy117('lab-1', 'lab-1', 'lab-1');
    expect(first).toEqual({ allowGuest: true });
    expect(second).toEqual(first);
    expect(needsEntry117(first, false, false, true)).toBe(false);
    expect(needsEntry117(second, false, false, true)).toBe(false);
  });
});

describe('preferencia Permitir entrar sin cuenta', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('lee la preferencia del navegador y solo la enciende si el despliegue ya permite entrar sin cuenta', () => {
    const values = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => {
        values.set(key, value);
      },
    });
    const deploymentAllows = entryPolicy117('lab-1', 'lab-1', 'lab-1');
    const deploymentForbids = entryPolicy117('lab-1', 'lab-1', undefined);

    // Sin preferencia guardada manda el despliegue: «Seguir sin cuenta» aparece.
    expect(readGuestPreference117()).toBeNull();
    expect(guestAccess117(deploymentAllows)).toBe(true);
    expect(needsEntry117(deploymentAllows, false, false)).toBe(false);
    expect(needsEntry117(deploymentAllows, true, false)).toBe(true);
    expect(guestAccess117(deploymentForbids)).toBe(false);
    expect(needsEntry117(deploymentForbids, false, false)).toBe(true);

    writeGuestPreference117(true);
    expect(readGuestPreference117()).toBe(true);
    expect(guestAccess117(deploymentAllows)).toBe(true);
    expect(needsEntry117(deploymentAllows, false, false)).toBe(false);
    expect(guestAccess117(deploymentForbids)).toBe(false);
    expect(needsEntry117(deploymentForbids, false, false)).toBe(true);

    // La preferencia explícita false apaga la entrada sin cuenta aunque el despliegue la permita.
    writeGuestPreference117(false);
    expect(readGuestPreference117()).toBe(false);
    expect(guestAccess117(deploymentAllows)).toBe(false);
    expect(needsEntry117(deploymentAllows, false, false)).toBe(true);
  });
});

// #594: una cuenta vinculada que no puede llegar a v1.17 va a la entrada v1.17, nunca a la app anterior (#416).
describe('heldEntry117, showsEntry117 y entryNotice117 (#594)', () => {
  const restricted = { allowGuest: false };
  const guestAllowed = { allowGuest: true };
  const linked = (credential: boolean | 'none' = true) => ({
    linkedCode: 'D1',
    ...(credential === 'none' ? {} : { hasCredential: () => credential }),
  });
  const local = { linkedCode: null };
  const report = (state: string, revoked?: 'device' | 'account') => ({ state, ...(revoked ? { revoked } : {}) });
  const view = (session: Parameters<typeof heldEntry117>[1], state: ReturnType<typeof report> | null, welcomeOpen = false) =>
    ({ session, report: state, welcomeOpen });

  const PASSWORD = 'Escribe otra vez tu contraseña para seguir. Lo pendiente se conserva.';
  const DEVICE_GONE = 'Este teléfono se desconectó de la cuenta. Entra otra vez con tu cuenta.';
  const ACCOUNT_GONE = 'Tu cuenta ya no tiene acceso a MACA.';

  it('needs_password: la entrada v1.17 pide la contraseña otra vez', () => {
    for (const policy of [restricted, guestAllowed]) {
      expect(heldEntry117(policy, linked(), report('needs_password'))).toBe('needs_password');
      expect(showsEntry117(policy, view(linked(), report('needs_password')))).toBe(true);
      expect(entryNotice117(policy, linked(), report('needs_password'))).toBe(PASSWORD);
    }
  });

  it('sin credencial (hasCredential() !== true): la misma entrada, aunque la cuenta no haya respondido', () => {
    for (const session of [linked(false), linked('none')]) {
      for (const state of [null, report('synced'), report('offline'), report('backoff')]) {
        expect(heldEntry117(restricted, session, state)).toBe('needs_password');
        expect(showsEntry117(restricted, view(session, state))).toBe(true);
        expect(entryNotice117(restricted, session, state)).toBe(PASSWORD);
      }
    }
  });

  it('update_required: la entrada v1.17 dice que hay que actualizar, también sin credencial', () => {
    expect(heldEntry117(restricted, linked(), report('update_required'))).toBe('update_required');
    expect(heldEntry117(restricted, linked(false), report('update_required'))).toBe('update_required');
    expect(showsEntry117(restricted, view(linked(), report('update_required')))).toBe(true);
    expect(entryNotice117(restricted, linked(), report('update_required'))).toBe(UPDATE_REQUIRED_117);
    expect(UPDATE_REQUIRED_117).toBe('Hay una versión nueva de MACA: actualiza la app para seguir guardando en tu cuenta.');
  });

  it('revoked: la entrada v1.17 para volver a entrar, por teléfono o por cuenta', () => {
    expect(heldEntry117(restricted, linked(), report('revoked', 'device'))).toBe('revoked');
    expect(heldEntry117(restricted, linked(false), report('revoked'))).toBe('revoked');
    expect(showsEntry117(restricted, view(linked(), report('revoked', 'account')))).toBe(true);
    expect(entryNotice117(restricted, linked(), report('revoked', 'device'))).toBe(DEVICE_GONE);
    expect(entryNotice117(restricted, linked(), report('revoked'))).toBe(DEVICE_GONE);
    expect(entryNotice117(restricted, linked(), report('revoked', 'account'))).toBe(ACCOUNT_GONE);
  });

  it('tras la desconexión, ya sin cuenta, la entrada conserva el aviso; sin forzar la entrada si hay modo sin cuenta', () => {
    expect(heldEntry117(restricted, local, report('revoked', 'device'))).toBeNull();
    expect(entryNotice117(restricted, local, report('revoked', 'device'))).toBe(DEVICE_GONE);
    expect(entryNotice117(restricted, local, report('revoked', 'account'))).toBe(ACCOUNT_GONE);
    expect(showsEntry117(restricted, view(local, report('revoked')))).toBe(true);
    expect(showsEntry117(guestAllowed, view(local, report('revoked')))).toBe(false);
  });

  it('sin cuenta, un aviso viejo de la cuenta no se repite', () => {
    for (const state of ['needs_password', 'update_required', 'synced', 'offline']) {
      expect(heldEntry117(restricted, local, report(state))).toBeNull();
      expect(entryNotice117(restricted, local, report(state))).toBeUndefined();
    }
    expect(entryNotice117(restricted, local, null)).toBeUndefined();
  });

  it('una cuenta sana con credencial sigue a v1.17 sin aviso', () => {
    for (const state of [null, report('synced'), report('offline'), report('backoff')]) {
      expect(heldEntry117(restricted, linked(), state)).toBeNull();
      expect(showsEntry117(restricted, view(linked(), state))).toBe(false);
      expect(entryNotice117(restricted, linked(), state)).toBeUndefined();
    }
    expect(showsEntry117(restricted, view(linked(), report('synced'), true))).toBe(true);
  });

  it('sin la política 117 (la app de laboratorio) nada cambia: nunca retiene ni avisa', () => {
    const sessions = [linked(), linked(false), linked('none'), local, null];
    const states = [null, ...['synced', 'offline', 'backoff', 'needs_password', 'update_required', 'revoked'].map((state) => report(state))];
    for (const session of sessions) {
      for (const state of states) {
        expect(heldEntry117(null, session, state)).toBeNull();
        expect(entryNotice117(null, session, state)).toBeUndefined();
        expect(showsEntry117(null, view(session, state))).toBe(false);
        expect(showsEntry117(null, view(session, state, true))).toBe(false);
      }
    }
  });

  it('sin sesión abierta todavía no decide nada', () => {
    expect(heldEntry117(restricted, null, report('needs_password'))).toBeNull();
    expect(showsEntry117(restricted, view(null, report('revoked')))).toBe(false);
    expect(entryNotice117(restricted, undefined, report('revoked'))).toBeUndefined();
  });
});
