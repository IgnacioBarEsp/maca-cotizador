import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { contractCases } from '../../../shared/src/protocol/contract';
import { IndexedDbRecordStore } from './indexeddb-store';
import { AesGcmCodec, deriveKey, keyringExists, lockWithPassphrase, openWithDeviceKey, PBKDF2_ITERATIONS, passphraseProblem, unlockToDeviceKey, unlockWithPassphrase, verifyWithPassphrase } from './web-crypto';

// Review A3: D-020 on the web. Fewer iterations keep the suite fast; one case checks the default.
const FAST = 1_000;

async function encryptedStore(factory: IDBFactory, name = `cifrado-${crypto.randomUUID()}`, passphrase = 'rosa-ficticia-48') {
  return IndexedDbRecordStore.open(name, factory, await unlockWithPassphrase(name, passphrase, factory, FAST));
}

function readAll(factory: IDBFactory, name: string, store: string): Promise<unknown[]> {
  return new Promise((resolve, reject) => {
    const open = factory.open(name);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const request = open.result.transaction(store, 'readonly').objectStore(store).getAll();
      request.onsuccess = () => {
        open.result.close();
        resolve(request.result as unknown[]);
      };
      request.onerror = () => reject(request.error);
    };
  });
}

/** Everything IndexedDB holds for a store, with typed arrays decoded as text, to look for plaintext. */
function rawText(values: unknown[]): string {
  return JSON.stringify(values, (_key, value: unknown) => (value instanceof Uint8Array ? new TextDecoder().decode(value) : value));
}

describe('contrato de RecordStore: IndexedDB cifrado con una llave derivada de la frase de acceso', () => {
  for (const contractCase of contractCases) {
    it(contractCase.name, async () => {
      const store = await encryptedStore(new IDBFactory());
      try {
        await contractCase.run(store);
      } finally {
        store.close();
      }
    });
  }
});

describe('cifrado web', () => {
  it('no deja texto legible de campos, operaciones ni metadatos en IndexedDB', async () => {
    const factory = new IDBFactory();
    const name = `crudo-${crypto.randomUUID()}`;
    const store = await encryptedStore(factory, name);
    await store.saveLocalMutation(
      { entity: 'client', id: 'c1', revision: 0, lastOpId: null, updatedBy: 'D1', seq: 0, deleted: false, fields: { name: 'Cliente ficticio secreto', phone: '555 000 0009' } },
      { opId: 'op-1', deviceId: 'dev', entity: 'client', entityId: 'c1', kind: 'create', fields: { name: 'Cliente ficticio secreto', phone: '555 000 0009' }, protocolVersion: 1 },
      { credential: 'credencial-ficticia-secreta' },
    );
    expect((await store.getRecord('client', 'c1'))?.fields.name).toBe('Cliente ficticio secreto');
    store.close();

    const raw = rawText([...(await readAll(factory, name, 'records')), ...(await readAll(factory, name, 'outbox')), ...(await readAll(factory, name, 'meta'))]);
    for (const secret of ['Cliente ficticio secreto', '555 000 0009', 'credencial-ficticia-secreta']) expect(raw).not.toContain(secret);
    // Ids stay readable: they index the data and carry no personal information.
    expect(raw).toContain('client:c1');
  });

  it('la misma frase vuelve a abrir los datos y una equivocada no', async () => {
    const factory = new IDBFactory();
    const name = `pin-${crypto.randomUUID()}`;
    const first = await encryptedStore(factory, name, 'rosa-ficticia-48');
    await first.setMeta({ cursor: '7' });
    first.close();

    await expect(unlockWithPassphrase(name, 'clavel-equivocado-1', factory, FAST)).rejects.toThrow('Esa clave no es la correcta');
    const again = await encryptedStore(factory, name, 'rosa-ficticia-48');
    expect(await again.getMeta('cursor')).toBe('7');
    again.close();
  });

  it('un almacén abierto con otra llave no puede leer los datos', async () => {
    const factory = new IDBFactory();
    const name = `ajeno-${crypto.randomUUID()}`;
    const store = await encryptedStore(factory, name, 'rosa-ficticia-48');
    await store.setMeta({ cursor: '7' });
    store.close();
    // Same database, a codec derived from another store's keyring.
    const intruder = await IndexedDbRecordStore.open(name, factory, await unlockWithPassphrase(`otro-${name}`, 'rosa-ficticia-48', factory, FAST));
    await expect(intruder.getMeta('cursor')).rejects.toThrow();
    intruder.close();
  });

  it('rechaza una frase corta o solo de dígitos y por omisión deriva la llave con 600 000 iteraciones', async () => {
    const factory = new IDBFactory();
    // A 6-digit PIN falls in minutes on a GPU at 600,000 iterations (review N5).
    await expect(unlockWithPassphrase('corto', 'rosa-12', factory, FAST)).rejects.toThrow('al menos 10');
    await expect(unlockWithPassphrase('digitos', '4829150173', factory, FAST)).rejects.toThrow('letras');
    expect(passphraseProblem('rosa ficticia')).toBeNull();
    const name = `iteraciones-${crypto.randomUUID()}`;
    await unlockWithPassphrase(name, 'rosa-ficticia-48', factory);
    const [keyring] = (await readAll(factory, `${name}-llave`, 'keyring')) as Array<{ iterations: number; salt: Uint8Array }>;
    expect(keyring?.iterations).toBe(PBKDF2_ITERATIONS);
    expect(PBKDF2_ITERATIONS).toBe(600_000);
    expect(keyring?.salt).toHaveLength(16);
  });
});

// P-30 «Máxima seguridad»: off by default, and turning it on or off never re-encrypts nor loses a record.
describe('máxima seguridad', () => {
  async function seeded(factory: IDBFactory, name: string, codec: Awaited<ReturnType<typeof unlockWithPassphrase>>) {
    const store = await IndexedDbRecordStore.open(name, factory, codec);
    await store.setMeta({ ramo: 'Ramo Aurora ficticio' });
    store.close();
  }
  async function read(factory: IDBFactory, name: string, codec: Awaited<ReturnType<typeof unlockWithPassphrase>>) {
    const store = await IndexedDbRecordStore.open(name, factory, codec);
    try {
      return await store.getMeta('ramo');
    } finally {
      store.close();
    }
  }

  it('un navegador nuevo abre sin clave, con los datos cifrados por la llave de este navegador', async () => {
    const factory = new IDBFactory();
    const name = `sin-clave-${crypto.randomUUID()}`;
    const first = await openWithDeviceKey(name, factory);
    expect(first.fresh).toBe(true);
    expect(await keyringExists(name, factory)).toBe(false);
    await seeded(factory, name, first.codec);
    expect(rawText(await readAll(factory, name, 'meta'))).not.toContain('Aurora');
    const again = await openWithDeviceKey(name, factory);
    expect(again.fresh).toBe(false);
    expect(await read(factory, name, again.codec)).toBe('Ramo Aurora ficticio');
  });

  it('activarla envuelve la misma llave: pide la clave, la equivocada no abre y no se pierde nada', async () => {
    const factory = new IDBFactory();
    const name = `activar-${crypto.randomUUID()}`;
    await seeded(factory, name, (await openWithDeviceKey(name, factory)).codec);
    await expect(lockWithPassphrase(name, '123456789012', factory, FAST)).rejects.toThrow('letras');
    await lockWithPassphrase(name, 'girasol-ficticio-7', factory, FAST);
    expect(await keyringExists(name, factory)).toBe(true);
    await expect(openWithDeviceKey(name, factory)).rejects.toThrow('clave');
    await expect(unlockWithPassphrase(name, 'otra-clave-ficticia', factory, FAST)).rejects.toThrow('no es la correcta');
    expect(await read(factory, name, await unlockWithPassphrase(name, 'girasol-ficticio-7', factory, FAST))).toBe('Ramo Aurora ficticio');
    const keyring = await readAll(factory, `${name}-llave`, 'keyring');
    expect(keyring.map((entry) => (entry as { id: string }).id)).toEqual(['lock']);
  });

  it('verificar la clave nunca crea un llavero (revisión M1 de #337)', async () => {
    const factory = new IDBFactory();
    const name = `verificar-${crypto.randomUUID()}`;
    await openWithDeviceKey(name, factory);
    expect(await verifyWithPassphrase(name, 'clave de un tercero ficticia', factory)).toBe(false);
    expect(await keyringExists(name, factory)).toBe(false);
    const keyring = await readAll(factory, `${name}-llave`, 'keyring');
    expect(keyring.map((entry) => (entry as { id: string }).id)).toEqual(['device']);
    await lockWithPassphrase(name, 'girasol-ficticio-7', factory, FAST);
    expect(await verifyWithPassphrase(name, 'girasol-ficticio-7', factory)).toBe(true);
    await expect(verifyWithPassphrase(name, 'otra-clave-ficticia', factory)).rejects.toThrow('no es la correcta');
  });

  it('desactivarla pide la clave actual y devuelve la llave a este navegador sin borrar datos', async () => {
    const factory = new IDBFactory();
    const name = `desactivar-${crypto.randomUUID()}`;
    await seeded(factory, name, (await openWithDeviceKey(name, factory)).codec);
    await lockWithPassphrase(name, 'girasol-ficticio-7', factory, FAST);
    await expect(unlockToDeviceKey(name, 'otra-clave-ficticia', factory)).rejects.toThrow('no es la correcta');
    expect(await keyringExists(name, factory)).toBe(true);
    await unlockToDeviceKey(name, 'girasol-ficticio-7', factory);
    expect(await keyringExists(name, factory)).toBe(false);
    const reopened = await openWithDeviceKey(name, factory);
    expect(reopened.fresh).toBe(false);
    expect(await read(factory, name, reopened.codec)).toBe('Ramo Aurora ficticio');
  });

  it('migración: un navegador con la clave de antes la conserva y puede quitarla sin perder datos', async () => {
    const factory = new IDBFactory();
    const name = `antes-${crypto.randomUUID()}`;
    // The keyring of before #maxima-seguridad: the passphrase key seals the data itself, with no wrapped key.
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const legacy = new AesGcmCodec(await deriveKey('rosa-ficticia-48', salt, FAST));
    await new Promise<void>((resolve, reject) => {
      const open = factory.open(`${name}-llave`, 1);
      open.onupgradeneeded = () => open.result.createObjectStore('keyring', { keyPath: 'id' });
      open.onerror = () => reject(open.error);
      open.onsuccess = async () => {
        const check = await legacy.seal('maca-llave-ok');
        const write = open.result.transaction('keyring', 'readwrite');
        write.objectStore('keyring').put({ id: 'lock', salt, iterations: FAST, check });
        write.oncomplete = () => { open.result.close(); resolve(); };
      };
    });
    await seeded(factory, name, legacy);
    expect(await keyringExists(name, factory)).toBe(true);
    expect(await read(factory, name, await unlockWithPassphrase(name, 'rosa-ficticia-48', factory, FAST))).toBe('Ramo Aurora ficticio');
    await unlockToDeviceKey(name, 'rosa-ficticia-48', factory);
    const device = await openWithDeviceKey(name, factory);
    expect(await read(factory, name, device.codec)).toBe('Ramo Aurora ficticio');
    // And on again with a new key, still the same data.
    await lockWithPassphrase(name, 'tulipan-ficticio-9', factory, FAST);
    expect(await read(factory, name, await unlockWithPassphrase(name, 'tulipan-ficticio-9', factory, FAST))).toBe('Ramo Aurora ficticio');
  });
});
