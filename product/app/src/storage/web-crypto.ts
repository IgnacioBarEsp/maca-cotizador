// Web encryption for the IndexedDB store (adversarial review A3, D-020 on the web).
// A key derived from the user's passphrase with PBKDF2 encrypts every `fields` object and meta value
// with AES-GCM. The key is never stored: it lives in memory while the app is open, so a copy of the
// browser profile only holds ciphertext, a salt and a check value. Such a copy can still be attacked
// offline: at 600,000 iterations a current GPU tries in the order of 10^4 keys per second, so a
// 6-digit PIN would fall in minutes (review N5). Hence a passphrase of 10+ characters with letters.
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

interface Keyring {
  id: 'lock';
  salt: Uint8Array<ArrayBuffer>;
  iterations: number;
  check: Sealed;
}

function isSealed(value: unknown): value is Sealed {
  return typeof value === 'object' && value !== null && (value as Sealed).sealed === 1 && (value as Sealed).iv instanceof Uint8Array && (value as Sealed).data instanceof Uint8Array;
}

/** Why a passphrase is too weak to protect a copied browser profile, or null when it is acceptable. */
export function passphraseProblem(passphrase: string): string | null {
  if ([...passphrase].length < MIN_PASSPHRASE_LENGTH) return `La frase de acceso debe tener al menos ${MIN_PASSPHRASE_LENGTH} caracteres.`;
  if (!/\p{L}/u.test(passphrase)) return 'La frase de acceso debe incluir letras, no solo números.';
  return null;
}

export async function deriveKey(passphrase: string, salt: Uint8Array<ArrayBuffer>, iterations = PBKDF2_ITERATIONS): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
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

/** True when this store already has a passphrase (its keyring holds the salt and the check value). */
export async function keyringExists(storeName: string, factory: IDBFactory = indexedDB): Promise<boolean> {
  const db = await openKeyring(`${storeName}-llave`, factory);
  try {
    const read = db.transaction('keyring', 'readonly');
    return (await request(read.objectStore('keyring').get('lock'))) !== undefined;
  } finally {
    db.close();
  }
}

/**
 * Returns the codec of a store: the first call creates the keyring (salt and check value) with this
 * passphrase; later calls derive the key again and throw "Frase de acceso incorrecta" when it does
 * not open the check. A forgotten passphrase means wiping the local data and linking again
 * (unsynced changes are lost).
 */
export async function unlockWithPassphrase(
  storeName: string,
  passphrase: string,
  factory: IDBFactory = indexedDB,
  iterations = PBKDF2_ITERATIONS,
): Promise<AesGcmCodec> {
  const db = await openKeyring(`${storeName}-llave`, factory);
  try {
    const read = db.transaction('keyring', 'readonly');
    const existing = (await request(read.objectStore('keyring').get('lock'))) as Keyring | undefined;
    if (existing) {
      const codec = new AesGcmCodec(await deriveKey(passphrase, existing.salt, existing.iterations));
      let opened: unknown = null;
      try {
        opened = await codec.open(existing.check);
      } catch {
        // AES-GCM rejects a wrong key through its authentication tag.
      }
      if (opened !== CHECK) throw new Error('Frase de acceso incorrecta.');
      return codec;
    }
    // The strength rule applies when the passphrase is chosen.
    const problem = passphraseProblem(passphrase);
    if (problem) throw new Error(problem);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const codec = new AesGcmCodec(await deriveKey(passphrase, salt, iterations));
    const keyring: Keyring = { id: 'lock', salt, iterations, check: await codec.seal(CHECK) };
    const write = db.transaction('keyring', 'readwrite');
    await request(write.objectStore('keyring').put(keyring));
    return codec;
  } finally {
    db.close();
  }
}
