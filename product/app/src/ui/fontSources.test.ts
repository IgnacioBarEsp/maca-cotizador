import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fontAssets } from './theme';

const app = join(__dirname, '..', '..');
const fontsDir = join(app, 'assets', 'fonts', 'web');
const read = (path: string) => readFileSync(join(__dirname, path), 'utf8');

describe('fuentes de la marca por plataforma (#233)', () => {
  const names = Object.values(fontAssets);

  it('la web carga las seis en WOFF2 válido, sin TTF', () => {
    const web = read('fontSources.ts');
    expect(web).not.toMatch(/\.ttf|@expo-google-fonts/);
    for (const name of names) {
      expect(web).toContain(`${name}: require('../../assets/fonts/web/${name}.woff2')`);
      const bytes = readFileSync(join(fontsDir, `${name}.woff2`));
      expect(String.fromCharCode(...bytes.subarray(0, 4))).toBe('wOF2');
      // A full TTF of these families is 92 to 100 KB; the Latin WOFF2 stays well under a third.
      expect(bytes.length).toBeLessThan(32 * 1024);
    }
  });

  it('Android e iPhone siguen con los TTF completos de @expo-google-fonts', () => {
    const native = read('fontSources.native.ts');
    expect(native).not.toMatch(/woff2/);
    for (const name of names) expect(native).toMatch(new RegExp(`\\b${name},`));
  });

  it('las fuentes web llevan su licencia', () => {
    for (const licence of ['OFL-LibreCaslonText.txt', 'OFL-PlusJakartaSans.txt']) {
      expect(readFileSync(join(fontsDir, licence), 'utf8')).toContain('SIL OPEN FONT LICENSE Version 1.1');
    }
    expect(existsSync(join(fontsDir, 'README.md'))).toBe(true);
  });

  it('sin preload de fuentes en la página', () => {
    expect(readFileSync(join(app, 'public', 'index.html'), 'utf8')).not.toMatch(/rel=["']?preload/);
  });
});
