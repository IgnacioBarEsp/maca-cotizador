import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { getManifest } from 'workbox-build';
import { exportedFiles, exportedFonts, fontsMissingFromPrecache, pathsServedWithRedirect } from './precache-fonts.mjs';

const dist = mkdtempSync(join(tmpdir(), 'maca-fuentes-'));
after(() => rmSync(dist, { recursive: true, force: true }));
const put = (path) => {
  mkdirSync(join(dist, path, '..'), { recursive: true });
  writeFileSync(join(dist, path), 'x');
};

describe('fuentes en la copia sin conexión (#233)', () => {
  it('encuentra las fuentes de la exportación, también las de node_modules', () => {
    put('index.html');
    put('assets/assets/fonts/web/PlusJakartaSans_400Regular.abc.woff2');
    put('assets/node_modules/@expo-google-fonts/x/X.def.ttf');
    assert.deepEqual(exportedFonts(dist), [
      'assets/assets/fonts/web/PlusJakartaSans_400Regular.abc.woff2',
      'assets/node_modules/@expo-google-fonts/x/X.def.ttf',
    ]);
  });

  it('señala la fuente que Workbox deja fuera por estar en node_modules', async () => {
    const { manifestEntries } = await getManifest({ globDirectory: dist, globPatterns: ['**/*.{html,ttf,woff2}'] });
    const missing = fontsMissingFromPrecache(exportedFonts(dist), manifestEntries.map((entry) => entry.url));
    assert.deepEqual(missing, ['assets/node_modules/@expo-google-fonts/x/X.def.ttf']);
  });

  it('no señala nada cuando todas están precargadas', () => {
    assert.deepEqual(fontsMissingFromPrecache(['a/b.woff2'], ['/a/b.woff2']), []);
  });
});

describe('rutas que Cloudflare redirige (#231, #233)', () => {
  it('señala la ruta con @ que QA respondía con 307', () => {
    assert.deepEqual(pathsServedWithRedirect([
      'assets/node_modules/@expo-google-fonts/x/X.def.ttf',
      '/assets/assets/fonts/web/PlusJakartaSans_400Regular.abc.woff2',
      '_expo/static/js/web/index-0a1b.js',
      'index.html',
    ]), ['assets/node_modules/@expo-google-fonts/x/X.def.ttf']);
  });

  it('revisa todo dist, también lo que no entra en la copia sin conexión', async () => {
    const other = mkdtempSync(join(tmpdir(), 'maca-dist-'));
    try {
      mkdirSync(join(other, 'assets/node_modules/@react-navigation/elements'), { recursive: true });
      writeFileSync(join(other, 'index.html'), 'x');
      writeFileSync(join(other, 'assets/node_modules/@react-navigation/elements/back-icon.svg'), 'x');
      const { manifestEntries } = await getManifest({ globDirectory: other, globPatterns: ['**/*.{html,png}'] });
      // The offline copy alone misses it; walking every exported file finds it.
      assert.deepEqual(pathsServedWithRedirect(manifestEntries.map((entry) => entry.url)), []);
      assert.deepEqual(pathsServedWithRedirect(exportedFiles(other)), ['assets/node_modules/@react-navigation/elements/back-icon.svg']);
    } finally {
      rmSync(other, { recursive: true, force: true });
    }
  });

  it('es conservadora: señala cualquier carácter fuera de letras, dígitos y . _ ~ / -', () => {
    assert.deepEqual(pathsServedWithRedirect(['a b.png', 'a+b.png', 'ñ.png']), ['a b.png', 'a+b.png', 'ñ.png']);
  });
});
