import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  PIN_FIRST_WAIT_MS,
  PIN_INACTIVITY_MS,
  PIN_ITERATIONS,
  PIN_LOCKOUT_KEY,
  PIN_MAX_ATTEMPTS,
  PIN_MAX_WAIT_MS,
  PIN_STORAGE_KEY,
  clearPin117,
  createPin117,
  hasPin117,
  pinLockoutRemaining117,
  pinWaitText117,
  recordPinFailure117,
  resetPinAttempts117,
  shouldLock117,
  signOutThenClearPin117,
  verifyPin117,
} from './pinLock117';

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key: string) => (data.has(key) ? data.get(key) ?? null : null),
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    removeItem: (key: string) => {
      data.delete(key);
    },
    clear: () => data.clear(),
    key: (index: number) => Array.from(data.keys())[index] ?? null,
    get length() {
      return data.size;
    },
  } as Storage;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('pinLock117', () => {
  it('valida formato y coincidencia antes de guardar', async () => {
    const store = memoryStorage();
    vi.stubGlobal('localStorage', store);

    for (const bad of ['', '123', '12345', '12a4', ' 1234', '١٢٣٤']) {
      const result = await createPin117(bad, bad);
      expect(result).toEqual({ ok: false, error: 'Escribe cuatro dígitos.' });
    }
    expect(await createPin117('1234', '1235')).toEqual({
      ok: false,
      error: 'Los dos PIN deben coincidir.',
    });
    expect(hasPin117()).toBe(false);
    expect(store.data.size).toBe(0);
  });

  it('crea el PIN con PBKDF2-SHA256 y verifica bien o mal', async () => {
    const store = memoryStorage();
    vi.stubGlobal('localStorage', store);

    expect(PIN_ITERATIONS).toBe(100000);
    const result = await createPin117('2580', '2580');
    expect(result).toEqual({ ok: true });
    expect(hasPin117()).toBe(true);

    const raw = store.getItem(PIN_STORAGE_KEY);
    expect(raw).not.toBeNull();
    expect(raw).not.toContain('2580');
    const record = JSON.parse(raw ?? '{}') as { salt: string; proof: string };
    expect(record.salt).toMatch(/^[A-Za-z0-9+/]+=*$/);
    expect(record.proof).toMatch(/^[A-Za-z0-9+/]+=*$/);
    expect(atob(record.salt).length).toBe(16);
    expect(atob(record.proof).length).toBe(32);

    await expect(verifyPin117('2580')).resolves.toBe(true);
    await expect(verifyPin117('2581')).resolves.toBe(false);
    await expect(verifyPin117('0000')).resolves.toBe(false);
    await expect(verifyPin117('258')).resolves.toBe(false);

    const second = memoryStorage();
    vi.stubGlobal('localStorage', second);
    await createPin117('2580', '2580');
    const other = JSON.parse(second.getItem(PIN_STORAGE_KEY) ?? '{}') as { salt: string };
    expect(other.salt).not.toBe(record.salt);
  });

  it('clearPin117 borra el PIN y hasPin117 deja de encontrarlo', async () => {
    const store = memoryStorage();
    vi.stubGlobal('localStorage', store);
    await createPin117('1357', '1357');
    expect(hasPin117()).toBe(true);

    clearPin117();
    expect(hasPin117()).toBe(false);
    expect(store.getItem(PIN_STORAGE_KEY)).toBeNull();
    await expect(verifyPin117('1357')).resolves.toBe(false);
  });

  it('avisa sin WebCrypto y si falla el guardado', async () => {
    const store = memoryStorage();
    vi.stubGlobal('localStorage', store);
    vi.stubGlobal('crypto', undefined);
    expect(await createPin117('1234', '1234')).toEqual({
      ok: false,
      error: 'No se pudo crear el PIN en este navegador.',
    });

    vi.unstubAllGlobals();
    vi.stubGlobal('localStorage', store);
    vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) });
    expect(await createPin117('1234', '1234')).toEqual({
      ok: false,
      error: 'No se pudo crear el PIN en este navegador.',
    });

    vi.unstubAllGlobals();
    const failing = memoryStorage();
    failing.setItem = () => {
      throw new Error('quota');
    };
    vi.stubGlobal('localStorage', failing);
    expect(await createPin117('1234', '1234')).toEqual({
      ok: false,
      error: 'No se guardó el PIN. Revisa el espacio disponible.',
    });
  });

  it('bloquea tras 15 minutos exactos y al abrir si hay PIN', async () => {
    const store = memoryStorage();
    vi.stubGlobal('localStorage', store);
    const now = 1_800_000_000_000;

    expect(PIN_INACTIVITY_MS).toBe(15 * 60 * 1000);
    expect(shouldLock117(now - PIN_INACTIVITY_MS, now)).toBe(false);
    expect(shouldLock117(null, now)).toBe(false);

    await createPin117('2468', '2468');

    expect(shouldLock117(now - (PIN_INACTIVITY_MS - 1), now)).toBe(false);
    expect(shouldLock117(now, now)).toBe(false);
    expect(shouldLock117(now - PIN_INACTIVITY_MS, now)).toBe(true);
    expect(shouldLock117(now - PIN_INACTIVITY_MS - 1, now)).toBe(true);
    expect(shouldLock117(null, now)).toBe(true);
    expect(shouldLock117(undefined, now)).toBe(true);
    expect(shouldLock117(Number.NaN, now)).toBe(true);
    expect(shouldLock117(Number.POSITIVE_INFINITY, now)).toBe(true);
    expect(shouldLock117(now, Number.NaN)).toBe(true);
    expect(shouldLock117(now, Number.POSITIVE_INFINITY)).toBe(true);

    clearPin117();
    expect(shouldLock117(now - PIN_INACTIVITY_MS, now)).toBe(false);
    expect(shouldLock117(null, now)).toBe(false);
  });

  it('a los 14 minutos no bloquea y la actividad reinicia la cuenta', async () => {
    const store = memoryStorage();
    vi.stubGlobal('localStorage', store);
    const now = 1_800_000_000_000;
    const minute = 60 * 1000;
    await createPin117('2468', '2468');

    expect(shouldLock117(now, now + 14 * minute)).toBe(false);
    // 10 min + actividad (pointerdown o keydown reinician la cuenta) + 10 min no bloquea.
    const activity = now + 10 * minute;
    expect(shouldLock117(activity, activity + 10 * minute)).toBe(false);
    // 10 min + actividad + 15 min sí bloquea.
    expect(shouldLock117(activity, activity + 15 * minute)).toBe(true);
  });

  it('tras 5 intentos espera 30 s, duplica la espera en cada tanda con tope de 15 min y la guarda', () => {
    const store = memoryStorage();
    vi.stubGlobal('localStorage', store);
    const now = 1_800_000_000_000;

    expect(PIN_MAX_ATTEMPTS).toBe(5);
    expect(PIN_FIRST_WAIT_MS).toBe(30_000);
    expect(PIN_MAX_WAIT_MS).toBe(15 * 60 * 1000);

    for (let i = 1; i < PIN_MAX_ATTEMPTS; i += 1) {
      expect(recordPinFailure117(now)).toEqual({ remainingMs: 0, attempts: i });
    }
    expect(recordPinFailure117(now)).toEqual({ remainingMs: 30_000, attempts: 0 });
    expect(store.getItem(PIN_LOCKOUT_KEY)).not.toBeNull();
    expect(pinLockoutRemaining117(now + 10_000)).toBe(20_000);
    // Persistido: otra lectura (como tras recargar) conserva la espera.
    expect(pinLockoutRemaining117(now)).toBe(30_000);
    // Durante la espera no se acumulan intentos nuevos.
    expect(recordPinFailure117(now + 1000)).toEqual({ remainingMs: 29_000, attempts: 0 });

    const afterFirst = now + 30_000;
    for (let i = 0; i < PIN_MAX_ATTEMPTS; i += 1) recordPinFailure117(afterFirst);
    expect(pinLockoutRemaining117(afterFirst)).toBe(60_000);

    let t = afterFirst + 60_000;
    const waits: number[] = [];
    for (let round = 0; round < 8; round += 1) {
      for (let i = 0; i < PIN_MAX_ATTEMPTS; i += 1) recordPinFailure117(t);
      const remaining = pinLockoutRemaining117(t);
      waits.push(remaining);
      t += remaining;
    }
    expect(waits).toEqual([120_000, 240_000, 480_000, 900_000, 900_000, 900_000, 900_000, 900_000]);

    resetPinAttempts117();
    expect(store.getItem(PIN_LOCKOUT_KEY)).toBeNull();
    expect(pinLockoutRemaining117(t)).toBe(0);
  });

  it('formatea la espera y solo borra el PIN si cerrar sesión termina bien', async () => {
    expect(pinWaitText117(30_000)).toBe('30 s');
    expect(pinWaitText117(60_000)).toBe('1 min');
    expect(pinWaitText117(900_000)).toBe('15 min');
    expect(pinWaitText117(61_000)).toBe('1 min 1 s');

    const store = memoryStorage();
    vi.stubGlobal('localStorage', store);
    await createPin117('1357', '1357');
    expect(hasPin117()).toBe(true);

    expect(await signOutThenClearPin117(async () => false)).toBe(false);
    expect(hasPin117()).toBe(true);
    expect(await signOutThenClearPin117(async () => {
      throw new Error('sin red');
    })).toBe(false);
    expect(hasPin117()).toBe(true);

    expect(await signOutThenClearPin117(async () => true)).toBe(true);
    expect(hasPin117()).toBe(false);
  });
});
