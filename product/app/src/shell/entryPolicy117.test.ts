import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  entryPolicy117,
  guestAccess117,
  needsEntry117,
  readGuestPreference117,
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
