import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

const platform = vi.hoisted(() => ({ OS: 'web' }));
vi.mock('react-native', () => ({ Platform: platform, useWindowDimensions: () => ({ fontScale: 1 }) }));
import { cappedSize, LARGE_TEXT, ONE_LINE_MAX_SCALE, pixelsOf, readRootScale } from './textScale';

describe('escala de texto compartida (#190)', () => {
  it('convierte a píxeles el renglón de un texto escalable, con su tope (#250)', () => {
    expect(pixelsOf(19, 2)).toBe(19);
    expect(pixelsOf('1.5rem', 2)).toBe(48);
    expect(pixelsOf('min(2rem, 48px)', 1)).toBe(32);
    expect(pixelsOf('min(2rem, 48px)', 2)).toBe(48);
  });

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

describe('tope de los títulos de pantalla (#256, r2-1)', () => {
  it('ningún texto de 28 px usa el estilo sin tope fuera de kit.tsx', () => {
    const root = join(__dirname, '..');
    const files = (dir: string): string[] => readdirSync(dir).flatMap((name) => statSync(join(dir, name)).isDirectory()
      ? files(join(dir, name)) : /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [join(dir, name)] : []);
    const uncapped = files(root).filter((file) => !file.endsWith(join('ui', 'kit.tsx')) && !file.endsWith(join('ui', 'theme.ts'))
      && /\btype\.display\b/.test(readFileSync(file, 'utf8'))).map((file) => file.slice(root.length + 1));
    expect(uncapped).toEqual([]);
  });

  it('cada título con filtro (Agenda, Cotizaciones) lleva su tope (#256, r3)', () => {
    const root = join(__dirname, '..');
    const files = (dir: string): string[] => readdirSync(dir).flatMap((name) => statSync(join(dir, name)).isDirectory()
      ? files(join(dir, name)) : /\.tsx$/.test(name) && !/\.test\.tsx$/.test(name) ? [join(dir, name)] : []);
    const uses = files(root).flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/<TitleFilter\b[\s\S]*?\/>/g)]
      .map((match) => ({ file: file.slice(root.length + 1), capped: /\btitleMaxScale=\{/.test(match[0]) })));
    expect(uses.length).toBeGreaterThanOrEqual(2);
    expect(uses.filter((use) => !use.capped)).toEqual([]);
  });
});
