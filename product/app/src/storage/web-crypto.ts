// Web encryption for the IndexedDB store (adversarial review A3, D-020 on the web).
// A key derived from the user's passphrase with PBKDF2 encrypts every `fields` object and meta value
// with AES-GCM. The key is never stored: it lives in memory while the app is open, so a copy of the
// browser profile only holds ciphertext, a salt and a check value. Such a copy can still be attacked
// offline: at 600,000 iterations a current GPU tries in the order of 10^4 keys per second, so a
// 6-digit PIN would fall in minutes (review N5). Hence a passphrase of 10+ characters with letters.
// Since «Máxima seguridad» (off by default) the passphrase is optional: off, the data key stays in this browser.
// The inactivity lock in the product is a screen lock: the key stays in memory and sync goes on
// (review N6); closing the tab or the browser drops the key.
import type { ValueCodec } from './indexeddb-store';

/** OWASP guidance (2023) for PBKDF2-HMAC-SHA256. */
export const PBKDF2_ITERATIONS = 600_000;
export const MIN_PASSPHRASE_LENGTH = 10;
const CHECK = 'maca-llave-ok';

interface Sealed {
  sealed: 1;
  iv: Uint8Array<ArrayBuffer>;
  data: Uint8Array<ArrayBuffer>;
}

/**
 * «Máxima seguridad» on (#maxima-seguridad). Two shapes: the first keyrings sealed the data with the key derived from the
 * passphrase itself; since the option exists, the passphrase derives a key that wraps the data key (`wrapped`), so
 * turning the option on or off never re-encrypts a record: the data key stays the same.
 */
interface Keyring {
  id: 'lock';
  salt: Uint8Array<ArrayBuffer>;
  iterations: number;
  check: Sealed;
  wrapped?: Sealed;
}

/**
 * «Máxima seguridad» off: the data key lives next to the data, in this browser. Records stay encrypted, but anyone who
 * opens this browser profile opens MACA: the protection is the computer's own session.
 */
interface DeviceKey {
  id: 'device';
  raw: Uint8Array<ArrayBuffer>;
}

function isSealed(value: unknown): value is Sealed {
  return typeof value === 'object' && value !== null && (value as Sealed).sealed === 1 && (value as Sealed).iv instanceof Uint8Array && (value as Sealed).data instanceof Uint8Array;
}

/** Why a passphrase is too weak to protect a copied browser profile, or null when it is acceptable. */
export function passphraseProblem(passphrase: string): string | null {
  if ([...passphrase].length < MIN_PASSPHRASE_LENGTH) return `Tu clave debe tener al menos ${MIN_PASSPHRASE_LENGTH} letras o números.`;
  if (!/\p{L}/u.test(passphrase)) return 'Tu clave debe llevar letras, no solo números.';
  return null;
}

export async function deriveKey(passphrase: string, salt: Uint8Array<ArrayBuffer>, iterations = PBKDF2_ITERATIONS, extractable = false): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    material,
    { name: 'AES-GCM', length: 256 },
    extractable,
    ['encrypt', 'decrypt'],
  );
}

function importDataKey(raw: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

async function sealBytes(key: CryptoKey, bytes: Uint8Array<ArrayBuffer>): Promise<Sealed> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return { sealed: 1, iv, data: new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes)) };
}

export class AesGcmCodec implements ValueCodec {
  constructor(private readonly key: CryptoKey) {}

  async seal(value: unknown): Promise<Sealed> {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plain = new TextEncoder().encode(JSON.stringify(value));
    const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, plain));
    return { sealed: 1, iv, data };
  }

  async open(stored: unknown): Promise<unknown> {
    if (!isSealed(stored)) throw new Error('Hay un dato sin cifrar en un almacén cifrado.');
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: stored.iv }, this.key, stored.data);
    return JSON.parse(new TextDecoder().decode(plain)) as unknown;
  }
}

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function openKeyring(name: string, factory: IDBFactory): Promise<IDBDatabase> {
  const openRequest = factory.open(name, 1);
  openRequest.onupgradeneeded = () => openRequest.result.createObjectStore('keyring', { keyPath: 'id' });
  return request(openRequest);
}


async function readEntry<T>(db: IDBDatabase, id: 'lock' | 'device'): Promise<T | undefined> {
  return (await request(db.transaction('keyring', 'readonly').objectStore('keyring').get(id))) as T | undefined;
}

/** Writes one entry and deletes the other in a single transaction: the keyring never holds both or neither. */
function swapEntry(db: IDBDatabase, put: Keyring | DeviceKey, remove: 'lock' | 'device'): Promise<void> {
  return new Promise((resolve, reject) => {
    const write = db.transaction('keyring', 'readwrite');
    write.objectStore('keyring').put(put);
    write.objectStore('keyring').delete(remove);
    write.oncomplete = () => resolve();
    write.onerror = () => reject(write.error);
    write.onabort = () => reject(write.error ?? new Error('No se pudo guardar la llave.'));
  });
}

/** The raw data key behind a passphrase, or "Esa clave no es la correcta." Legacy keyrings derive it extractable. */
async function dataKeyFromPassphrase(existing: Keyring, passphrase: string): Promise<Uint8Array<ArrayBuffer>> {
  let raw: Uint8Array<ArrayBuffer> | null = null;
  try {
    if (existing.wrapped) {
      const wrapping = await deriveKey(passphrase, existing.salt, existing.iterations);
      raw = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: existing.wrapped.iv }, wrapping, existing.wrapped.data));
    } else {
      const legacy = await deriveKey(passphrase, existing.salt, existing.iterations, true);
      raw = new Uint8Array(await crypto.subtle.exportKey('raw', legacy));
    }
    if ((await new AesGcmCodec(await importDataKey(raw)).open(existing.check)) !== CHECK) raw = null;
  } catch {
    // AES-GCM rejects a wrong key through its authentication tag.
    raw = null;
  }
  if (!raw) throw new Error('Esa clave no es la correcta.');
  return raw;
}

/** True when «Máxima seguridad» is on: the keyring holds the salt and the check value of a passphrase. */
export async function keyringExists(storeName: string, factory: IDBFactory = indexedDB): Promise<boolean> {
  const db = await openKeyring(`${storeName}-llave`, factory);
  try {
    return (await readEntry<Keyring>(db, 'lock')) !== undefined;
  } finally {
    db.close();
  }
}

/**
 * The codec of a store with «Máxima seguridad» off: the data key kept in this browser, created on the first call.
 * `fresh` says there was no key of any kind, so the store must start empty.
 */
export async function openWithDeviceKey(storeName: string, factory: IDBFactory = indexedDB): Promise<{ codec: AesGcmCodec; fresh: boolean }> {
  const db = await openKeyring(`${storeName}-llave`, factory);
  try {
    if (await readEntry<Keyring>(db, 'lock')) throw new Error('Escribe tu clave secreta.');
    const existing = await readEntry<DeviceKey>(db, 'device');
    if (existing) return { codec: new AesGcmCodec(await importDataKey(existing.raw)), fresh: false };
    const raw = crypto.getRandomValues(new Uint8Array(32));
    const device: DeviceKey = { id: 'device', raw };
    await request(db.transaction('keyring', 'readwrite').objectStore('keyring').put(device));
    return { codec: new AesGcmCodec(await importDataKey(raw)), fresh: true };
  } finally {
    db.close();
  }
}

/**
 * Turns «Máxima seguridad» on: the passphrase wraps the data key already in use and the browser forgets the bare key.
 * No record is re-encrypted, so nothing can be lost halfway.
 */
export async function lockWithPassphrase(storeName: string, passphrase: string, factory: IDBFactory = indexedDB, iterations = PBKDF2_ITERATIONS): Promise<void> {
  const problem = passphraseProblem(passphrase);
  if (problem) throw new Error(problem);
  const db = await openKeyring(`${storeName}-llave`, factory);
  try {
    if (await readEntry<Keyring>(db, 'lock')) throw new Error('Máxima seguridad ya está activa.');
    const device = await readEntry<DeviceKey>(db, 'device');
    if (!device) throw new Error('No encontré la llave de este navegador. Recarga la página.');
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const wrapping = await deriveKey(passphrase, salt, iterations);
    const codec = new AesGcmCodec(await importDataKey(device.raw));
    const keyring: Keyring = { id: 'lock', salt, iterations, check: await codec.seal(CHECK), wrapped: await sealBytes(wrapping, device.raw) };
    await swapEntry(db, keyring, 'device');
  } finally {
    db.close();
  }
}

/** Turns «Máxima seguridad» off with the current passphrase: the same data key goes back to this browser. */
export async function unlockToDeviceKey(storeName: string, passphrase: string, factory: IDBFactory = indexedDB): Promise<void> {
  const db = await openKeyring(`${storeName}-llave`, factory);
  try {
    const existing = await readEntry<Keyring>(db, 'lock');
    if (!existing) return;
    const raw = await dataKeyFromPassphrase(existing, passphrase);
    await swapEntry(db, { id: 'device', raw }, 'lock');
  } finally {
    db.close();
  }
}

/**
 * Checks the passphrase for the inactivity lock. Never creates a keyring: without one («Máxima seguridad» was turned off,
 * for instance in another window) it answers false, so a key typed on the lock screen cannot take the store over.
 * Throws "Esa clave no es la correcta." when a keyring exists and the passphrase does not open it.
 */
export async function verifyWithPassphrase(storeName: string, passphrase: string, factory: IDBFactory = indexedDB): Promise<boolean> {
  const db = await openKeyring(`${storeName}-llave`, factory);
  let existing: Keyring | undefined;
  try {
    existing = await readEntry<Keyring>(db, 'lock');
  } finally {
    db.close();
  }
  if (!existing) return false;
  await dataKeyFromPassphrase(existing, passphrase);
  return true;
}

/**
 * Returns the codec of a store with «Máxima seguridad» on. Without a keyring (only after «Olvidé mi clave») the first
 * call creates the data key and wraps it with this passphrase; later calls throw "Esa clave no es la correcta." when it
 * does not open the check. A forgotten passphrase means wiping the local data and linking again.
 */
export async function unlockWithPassphrase(
  storeName: string,
  passphrase: string,
  factory: IDBFactory = indexedDB,
  iterations = PBKDF2_ITERATIONS,
): Promise<AesGcmCodec> {
  const db = await openKeyring(`${storeName}-llave`, factory);
  let existing: Keyring | undefined;
  try {
    existing = await readEntry<Keyring>(db, 'lock');
  } finally {
    db.close();
  }
  if (existing) return new AesGcmCodec(await importDataKey(await dataKeyFromPassphrase(existing, passphrase)));
  // The strength rule applies when the passphrase is chosen.
  const problem = passphraseProblem(passphrase);
  if (problem) throw new Error(problem);
  await openWithDeviceKey(storeName, factory);
  await lockWithPassphrase(storeName, passphrase, factory, iterations);
  return unlockWithPassphrase(storeName, passphrase, factory, iterations);
}
