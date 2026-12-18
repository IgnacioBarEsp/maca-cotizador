import { describe, expect, it, vi } from 'vitest';
import type { RecordStore } from '../../../shared/src/protocol/store';
import { IMAGE_MAX_BYTES } from '../catalog/images';
import { takePhoto } from '../platform/photo';
import { privatePhotos117 } from './privatePhotos117';

vi.mock('expo-crypto', () => {
  let call = 0;
  return {
    getRandomBytes: vi.fn((count: number) => {
      call += 1;
      return new Uint8Array(count).fill(call);
    }),
  };
});

vi.mock('../platform/photo', () => ({
  takePhoto: vi.fn(async () => ({ cancelled: true })),
}));

const JPEG = { type: 'image/jpeg', base64: '/9j/AA==' };

function fakeStore(): RecordStore {
  return {
    getMeta: vi.fn(async () => null),
    setMeta: vi.fn(async () => undefined),
    listRecords: vi.fn(async () => []),
  } as unknown as RecordStore;
}

describe('privatePhotos117', () => {
  it('previews staged jpeg and returns null for missing key', async () => {
    const photos = privatePhotos117(fakeStore(), null);
    const key = photos.stage(JPEG);

    await expect(photos.preview(key)).resolves.toBe('data:image/jpeg;base64,/9j/AA==');
    await expect(photos.preview('0'.repeat(32))).resolves.toBeNull();
  });

  it('uses different deterministic keys for staged images', () => {
    const photos = privatePhotos117(fakeStore(), null);
    const first = photos.stage(JPEG);
    const second = photos.stage(JPEG);

    expect(first).toHaveLength(32);
    expect(second).toHaveLength(32);
    expect(first).not.toBe(second);
  });

  it('prepares only requested staged keys with no extras', () => {
    const photos = privatePhotos117(fakeStore(), null);
    const used = photos.stage(JPEG);
    const unused = photos.stage(JPEG);
    const missing = 'f'.repeat(32);
    const prepared = photos.prepare([used, missing]);

    expect(prepared.size).toBe(1);
    expect(prepared.get(used)).toBe('image/jpeg;/9j/AA==');
    expect(prepared.has(unused)).toBe(false);
    expect(prepared.has(missing)).toBe(false);
  });

  it('retains only referenced staged keys', async () => {
    const photos = privatePhotos117(fakeStore(), null);
    const keep = photos.stage(JPEG);
    const drop = photos.stage(JPEG);

    photos.retain([keep]);

    expect(photos.prepare([keep, drop]).size).toBe(1);
    await expect(photos.preview(drop)).resolves.toBeNull();
    await expect(photos.preview(keep)).resolves.toBe('data:image/jpeg;base64,/9j/AA==');
  });

  it('clears staged keys', async () => {
    const photos = privatePhotos117(fakeStore(), null);
    const key = photos.stage(JPEG);

    photos.clear();

    expect(photos.prepare([key]).size).toBe(0);
    await expect(photos.preview(key)).resolves.toBeNull();
  });

  it('rejects mime mismatch and oversize images', () => {
    const photos = privatePhotos117(fakeStore(), null);
    const oversized = '/9j/' + 'A'.repeat(Math.ceil(((IMAGE_MAX_BYTES + 1) * 4) / 3) + 4);

    expect(() => photos.stage({ type: 'image/png', base64: '/9j/AA==' })).toThrow('invalid image');
    expect(() => photos.stage({ type: 'image/jpeg', base64: oversized })).toThrow('invalid image');
  });

  it('rejects invalid image key', async () => {
    const photos = privatePhotos117(fakeStore(), null);

    await expect(photos.preview('not-a-key')).rejects.toThrow('invalid image key');
  });

  it('returns pick cancellation', async () => {
    const photos = privatePhotos117(fakeStore(), null);

    await expect(photos.pick()).resolves.toEqual({ cancelled: true });
    expect(takePhoto).toHaveBeenCalledWith('library', { crop: false });
  });
});
