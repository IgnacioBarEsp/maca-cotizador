import * as Crypto from 'expo-crypto';
import {
  base64Bytes,
  IMAGE_KEY,
  IMAGE_MAX_BYTES,
  newImageKey,
  resolveImage,
  sniffType,
  toDataUri,
} from '../catalog/images';
import type { ImageTransport, StoredImage } from '../catalog/images';
import { takePhoto } from '../platform/photo';
import type { PhotoResult } from '../platform/photo';
import type { RecordStore } from '../../../shared/src/protocol/store';

export type PrivatePhotos117 = {
  pick(): Promise<PhotoResult>;
  stage(image: StoredImage): string;
  preview(key: string): Promise<string | null>;
  prepare(keys: readonly string[]): ReadonlyMap<string, string>;
  retain(keys: readonly string[]): void;
  clear(): void;
};

function validImage(image: StoredImage): boolean {
  const sniffed = sniffType(image.base64);
  return (
    sniffed !== null &&
    image.type === sniffed &&
    base64Bytes(image.base64) <= IMAGE_MAX_BYTES
  );
}

export function privatePhotos117(
  store: RecordStore,
  transport: ImageTransport | null,
): PrivatePhotos117 {
  const staged = new Map<string, StoredImage>();

  return {
    pick: () => takePhoto('library', { crop: false }),

    stage(image) {
      if (!validImage(image)) throw new Error('invalid image');
      const key = newImageKey((count) => Crypto.getRandomBytes(count));
      staged.set(key, { type: image.type, base64: image.base64 });
      return key;
    },

    async preview(key) {
      if (!IMAGE_KEY.test(key)) throw new Error('invalid image key');

      const local = staged.get(key);
      if (local !== undefined) {
        if (!validImage(local)) {
          staged.delete(key);
          return null;
        }
        return toDataUri(local);
      }

      const image = await resolveImage(store, key, transport);
      if (image === null || !validImage(image)) return null;
      return toDataUri(image);
    },

    prepare(keys) {
      const active = new Map<string, string>();
      for (const key of keys) {
        const image = staged.get(key);
        if (image === undefined) continue;
        if (!validImage(image)) {
          staged.delete(key);
          continue;
        }
        active.set(key, `${image.type};${image.base64}`);
      }
      return active;
    },

    retain(keys) {
      const active = new Set(keys);
      for (const key of staged.keys()) {
        if (!active.has(key)) staged.delete(key);
      }
    },

    clear() {
      staged.clear();
    },
  };
}
