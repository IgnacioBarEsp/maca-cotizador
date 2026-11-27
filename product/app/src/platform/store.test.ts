import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { forgetLocalData, openPlatformStore, passphraseExists } from './store';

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
});
