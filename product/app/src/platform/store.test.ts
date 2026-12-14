import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { forgetLocalData, openPlatformStore, passphraseExists, readMaxSecurity, verifyPassphrase, writeMaxSecurity } from './store';

// Web store with the real PBKDF2 cost; fake-indexeddb stands in for the browser.
const withTimeout = <T>(promise: Promise<T>, ms: number) =>
  Promise.race([promise, new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`sin respuesta en ${ms} ms`)), ms))]);

describe('almacén web con frase de acceso', () => {
  it('olvidar la frase con el almacén abierto lo borra y deja abrir con una frase nueva (revisión M3)', async () => {
    const first = await openPlatformStore('frase ficticia uno');
    await first.store.setMeta({ deviceCode: 'D1' });
    expect(await passphraseExists()).toBe(true);

    await withTimeout(forgetLocalData(first.store), 5000);
    expect(await passphraseExists()).toBe(false);

    const second = await withTimeout(openPlatformStore('frase ficticia dos'), 10_000);
    expect(second.freshDatabase).toBe(true);
    expect(await second.store.getMeta('deviceCode')).toBeNull();
    await expect(openPlatformStore('frase ficticia uno')).rejects.toThrow('Esa clave no es la correcta.');
    await forgetLocalData(second.store);
  }, 30_000);

  it('P-30: sin «Máxima seguridad» abre sin clave; activarla y quitarla conserva los datos', async () => {
    const first = await openPlatformStore();
    expect(first.freshDatabase).toBe(true);
    expect(await readMaxSecurity(first.freshDatabase)).toBe(false);
    await first.store.setMeta({ deviceCode: 'D7' });
    (first.store as unknown as { close(): void }).close();

    await writeMaxSecurity(true, 'clave ficticia siete');
    expect(await readMaxSecurity(false)).toBe(true);
    await expect(openPlatformStore()).rejects.toThrow('Escribe tu clave secreta.');
    const locked = await openPlatformStore('clave ficticia siete');
    expect(locked.freshDatabase).toBe(false);
    expect(await locked.store.getMeta('deviceCode')).toBe('D7');
    (locked.store as unknown as { close(): void }).close();

    await expect(writeMaxSecurity(false, 'otra clave ficticia')).rejects.toThrow('Esa clave no es la correcta.');
    expect(await verifyPassphrase('clave ficticia siete')).toBe(true);
    await expect(verifyPassphrase('otra clave ficticia')).rejects.toThrow('Esa clave no es la correcta.');
    await writeMaxSecurity(false, 'clave ficticia siete');
    // Review M1 of #337: once the key is off, the lock screen of another window cannot create one with any key.
    expect(await verifyPassphrase('clave de un tercero ficticia')).toBe(false);
    expect(await passphraseExists()).toBe(false);
    const open = await openPlatformStore();
    expect(open.freshDatabase).toBe(false);
    expect(await open.store.getMeta('deviceCode')).toBe('D7');
    await forgetLocalData(open.store);
  }, 30_000);
});
