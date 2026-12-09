import { describe, expect, it, vi } from 'vitest';

const platform = vi.hoisted(() => ({ OS: 'web' }));
vi.mock('react-native', () => ({ Platform: platform, useWindowDimensions: () => ({ fontScale: 1 }) }));
import { cappedSize, LARGE_TEXT, ONE_LINE_MAX_SCALE, readRootScale } from './textScale';

describe('escala de texto compartida (#190)', () => {
  it('en la web, el tope sigue al rem hasta el máximo en px; en Android lo aplica maxFontSizeMultiplier', () => {
    platform.OS = 'web';
    expect(cappedSize(32, ONE_LINE_MAX_SCALE)).toBe('min(2rem, 38.4px)');
    expect(cappedSize(28, LARGE_TEXT)).toBe('min(1.75rem, 42px)');
    platform.OS = 'android';
    expect(cappedSize(32, ONE_LINE_MAX_SCALE)).toBe(32);
    platform.OS = 'web';
  });

  it('lee la escala de la web del tamaño de la raíz y vuelve a 1 si no puede leerla', () => {
    expect(readRootScale({ fontSize: '32px' })).toBe(2);
    expect(readRootScale({ fontSize: '20.8px' })).toBeCloseTo(1.3);
    expect(readRootScale({ fontSize: '' })).toBe(1);
    expect(readRootScale({ fontSize: '0px' })).toBe(1);
    expect(readRootScale(null)).toBe(1);
  });
});
