// Bouquet photos (D-044, ADR-001 §5.1). A photo is compressed on the device to 400 KB or less, kept in the encrypted
// local store under a random key, and uploaded to the server when there is a connection. The bouquet record only
// stores the key (`photoKey`), so the other device downloads the photo the first time it shows it.
import { IMAGE_META_PREFIX, IMAGE_QUEUE_META as QUEUE_META, imagesInUse } from '../../../shared/src/protocol/retention';
import type { RecordStore } from '../../../shared/src/protocol/store';

export const IMAGE_MAX_BYTES = 400 * 1024;
const REJECTED_META = 'rejectedPhotos';
const imageMeta = (key: string) => IMAGE_META_PREFIX + key;

export interface StoredImage {
  type: string;
  base64: string;
}

export interface ImageTransport {
  putImage(key: string, type: string, bytes: Uint8Array): Promise<'ok' | 'retry' | 'rejected' | 'limited'>;
  getImage(key: string): Promise<StoredImage | null>;
}

export function newImageKey(randomBytes: (count: number) => Uint8Array): string {
  return Array.from(randomBytes(16), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function base64Bytes(base64: string): number {
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

export function toDataUri(image: StoredImage): string {
  return `data:${image.type};base64,${image.base64}`;
}

function decode(value: string | null): StoredImage | null {
  if (!value) return null;
  const split = value.indexOf(';');
  if (split <= 0) return null;
  return { type: value.slice(0, split), base64: value.slice(split + 1) };
}

async function storedKeys(store: RecordStore, field: string): Promise<string[]> {
  try {
    const parsed: unknown = JSON.parse((await store.getMeta(field)) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((key): key is string => typeof key === 'string') : [];
  } catch {
    return [];
  }
}

/** The real type of a photo from its first bytes: some browsers label a PNG as WebP when they cannot encode WebP. */
export function sniffType(base64: string): string | null {
  if (base64.startsWith('/9j/')) return 'image/jpeg';
  if (base64.startsWith('iVBOR')) return 'image/png';
  if (base64.startsWith('UklGR')) return 'image/webp';
  return null;
}

/** Keeps a new photo on this device and schedules its upload. Rejects a photo that is still over 400 KB. */
export async function keepImage(store: RecordStore, key: string, image: StoredImage): Promise<void> {
  if (base64Bytes(image.base64) > IMAGE_MAX_BYTES) throw new Error('La foto sigue pesando más de 400 KB. Prueba con otra.');
  const pending = await storedKeys(store, QUEUE_META);
  await store.setMeta({ [imageMeta(key)]: `${image.type};${image.base64}`, [QUEUE_META]: JSON.stringify([...new Set([...pending, key])]) });
}

export async function readImage(store: RecordStore, key: string): Promise<StoredImage | null> {
  return decode(await store.getMeta(imageMeta(key)));
}

/** Photos taken here and not yet on the server; shown as pending in the saving state. */
export async function rejectedPhotos(store: RecordStore): Promise<ReadonlySet<string>> {
  return new Set(await storedKeys(store, REJECTED_META));
}

export async function pendingImages(store: RecordStore): Promise<number> {
  return (await storedKeys(store, QUEUE_META)).length;
}

function bytesOf(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

/**
 * Uploads the queued photos. A photo the server rejects (too large, wrong type, a key already taken) leaves the queue
 * so it does not retry forever; it stays on this device. A network failure keeps it queued for the next sync. When the
 * server asks to wait (429) the pass stops: the rest would be sent only to be refused (X-02 review m2).
 */
export async function uploadQueued(store: RecordStore, transport: ImageTransport, serialize: (work: () => Promise<void>) => Promise<void> = (work) => work()): Promise<{ uploaded: number; rejected: number }> {
  const pending = await storedKeys(store, QUEUE_META);
  let uploaded = 0;
  const rejected = new Set<string>();
  const done = new Set<string>();
  for (const key of pending) {
    const image = await readImage(store, key);
    if (!image) {
      done.add(key);
      continue;
    }
    let bytes: Uint8Array;
    try {
      bytes = bytesOf(image.base64);
    } catch {
      rejected.add(key);
      done.add(key);
      continue;
    }
    const outcome = await transport.putImage(key, image.type, bytes).catch(() => 'retry' as const);
    if (outcome === 'limited') break;
    if (outcome === 'ok') uploaded++;
    if (outcome === 'rejected') rejected.add(key);
    if (outcome !== 'retry') done.add(key);
  }
  // The queue is read again: a photo taken while these uploads ran must stay queued (review M1).
  if (done.size > 0) {
    await serialize(async () => {
      await store.setMeta({
        ...(rejected.size > 0 ? { [REJECTED_META]: JSON.stringify([...new Set([...await rejectedPhotos(store), ...rejected])]) } : {}),
        [QUEUE_META]: JSON.stringify((await storedKeys(store, QUEUE_META)).filter((key) => !done.has(key))),
      });
    });
  }
  return { uploaded, rejected: rejected.size };
}

/** The photo of a key: from this device, or downloaded once from the server and kept. */
export const IMAGE_KEY = /^[0-9a-f]{32}$/;

export async function resolveImage(store: RecordStore, key: string, transport: ImageTransport | null): Promise<StoredImage | null> {
  // A key comes from a synced record: anything but 32 hex characters is never put in a URL.
  if (!IMAGE_KEY.test(key)) return null;
  const local = await readImage(store, key);
  if (local || !transport) return local;
  const remote = await transport.getImage(key).catch(() => null);
  // The record can be deleted, anonymized or wiped while its photo downloads: nothing would ever remove it then (#222).
  const used = remote && (await store.listRecords()).some((record) => imagesInUse(record.fields).includes(key));
  if (used) await store.setMeta({ [imageMeta(key)]: `${remote.type};${remote.base64}` });
  return remote;
}
