import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const source = (file: string) => readFileSync(join(__dirname, file), 'utf8');

function contrast(a: string, b: string): number {
  const luminance = (hex: string) => [0.2126, 0.7152, 0.0722].reduce((sum, weight, index) => {
    const channel = Number.parseInt(hex.slice(1 + 2 * index, 3 + 2 * index), 16) / 255;
    return sum + weight * (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  }, 0);
  const levels = [luminance(a), luminance(b)].sort((left, right) => right - left);
  return (levels[0]! + 0.05) / (levels[1]! + 0.05);
}

describe('NUBE-174D: Cuenta al 200 % y campos de contraseña (B-R2)', () => {
  it('la línea de un campo B-R2 contrasta 3:1 con la crema; la caja blanca anterior no', async () => {
    const { color } = await import('./theme');
    expect(contrast(color.fieldLine, color.cream)).toBeGreaterThanOrEqual(3);
    expect(contrast(color.lineStrong, color.cream)).toBeLessThan(3);
  });

  it('la línea es tinta con el foco, roja con error y no mueve el texto', async () => {
    const { fieldLineLook } = await import('./fieldLine');
    const { color } = await import('./theme');
    expect(fieldLineLook(false, false)).toEqual({ borderBottomColor: color.fieldLine, borderBottomWidth: 1, paddingBottom: 1 });
    expect(fieldLineLook(true, false)).toEqual({ borderBottomColor: color.ink, borderBottomWidth: 2, paddingBottom: 0 });
    expect(fieldLineLook(true, true).borderBottomColor).toBe(color.danger);
    expect(fieldLineLook(false, true).borderBottomColor).toBe(color.danger);
    for (const focused of [false, true]) {
      const look = fieldLineLook(focused, false);
      expect(look.borderBottomWidth + look.paddingBottom).toBe(2);
    }
  });

  it('el foco de un campo en línea lo dibuja su línea, también en la web', () => {
    expect(source('../../public/index.html')).toContain('[data-maca-line]:focus-within');
  });
});
