import { describe, expect, it } from 'vitest';
import { AVATAR_MAX_BYTES, dataUrlBytes, encodeAvatar, isJpegAvatar } from './accountProfile117';

function canvasOf(sourceBytes: number): HTMLCanvasElement {
  return {
    toDataURL: (_type: string, quality = 0.92) => {
      const bytes = Math.max(1, Math.round(sourceBytes * quality));
      return `data:image/jpeg;base64,${'A'.repeat(Math.ceil(bytes / 3) * 4)}`;
    },
  } as unknown as HTMLCanvasElement;
}

describe('accountProfile117 · avatar Cap opcional', () => {
  it('conserva 30 KB por defecto en Cuenta y acepta un tope menor sin cambiar su firma', () => {
    const canvas = canvasOf(40_000);
    expect(AVATAR_MAX_BYTES).toBe(30 * 1024);
    const normal = encodeAvatar(canvas);
    const capped = encodeAvatar(canvas, 12 * 1024);
    expect(dataUrlBytes(normal)).toBeLessThanOrEqual(30 * 1024);
    expect(dataUrlBytes(normal)).toBeGreaterThan(12 * 1024);
    expect(isJpegAvatar(normal)).toBe(true);
    expect(dataUrlBytes(capped)).toBeLessThanOrEqual(12 * 1024);
    expect(isJpegAvatar(capped, 12 * 1024)).toBe(true);
  });
});
