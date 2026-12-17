import { describe, expect, it } from 'vitest';
import {
  matchesWorkshopInstall,
  needsWorkshopCheck,
} from './workshop-install';

const sha256 = async (value: string): Promise<string> => {
  const digest = await globalThis.crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
};

const workshop = 'a';
const otherWorkshop = 'b';
const origin = 'https://a.workshop.invalid';
const otherOrigin = 'https://b.workshop.invalid';
const key = 'synthetic-key-a';
const otherKey = 'synthetic-key-b';
const nativeId =
  'com.residencia.maca.w' +
  (await sha256(JSON.stringify([workshop, origin, key])))
    .toLowerCase()
    .slice(0, 32);

describe('matchesWorkshopInstall', () => {
  it('matches the native ID derived from A', async () => {
    await expect(
      matchesWorkshopInstall(nativeId, workshop, origin, key, sha256),
    ).resolves.toBe(true);
  });

  it('rejects native A when JavaScript uses B', async () => {
    await expect(
      matchesWorkshopInstall(nativeId, otherWorkshop, origin, key, sha256),
    ).resolves.toBe(false);
  });

  it('rejects a mismatched origin', async () => {
    await expect(
      matchesWorkshopInstall(nativeId, workshop, otherOrigin, key, sha256),
    ).resolves.toBe(false);
  });

  it('rejects a mismatched key', async () => {
    await expect(
      matchesWorkshopInstall(nativeId, workshop, origin, otherKey, sha256),
    ).resolves.toBe(false);
  });

  it('fails when the workshop or native ID is missing', async () => {
    await expect(
      matchesWorkshopInstall(nativeId, undefined, origin, key, sha256),
    ).resolves.toBe(false);
    await expect(
      matchesWorkshopInstall(undefined, workshop, origin, key, sha256),
    ).resolves.toBe(false);
  });

  it('fails closed when the digest rejects', async () => {
    const rejectingSha256 = (): Promise<string> =>
      Promise.reject(new Error('synthetic digest failure'));
    await expect(
      matchesWorkshopInstall(nativeId, workshop, origin, key, rejectingSha256),
    ).resolves.toBe(false);
  });
});

describe('needsWorkshopCheck', () => {
  it('requires a check for a native isolated bundle without a marker', () => {
    expect(
      needsWorkshopCheck('com.residencia.maca.wsynthetic', undefined),
    ).toBe(true);
  });

  it('requires a check when a workshop marker exists', () => {
    expect(needsWorkshopCheck('app', workshop)).toBe(true);
  });

  it('bypasses QA and prod synchronously without a marker', () => {
    expect(needsWorkshopCheck('qa', undefined)).toBe(false);
    expect(needsWorkshopCheck('prod', undefined)).toBe(false);
  });
});
