// Generates dist/sw.js after `expo export --platform web`. It precaches the app shell so the web app
// opens without a connection (D-021). API and image requests are never cached: the outbox handles them.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { generateSW, getManifest } from 'workbox-build';
import { exportedFiles, exportedFonts, fontsMissingFromPrecache, pathsServedWithRedirect } from './precache-fonts.mjs';

const headers = readFileSync('dist/_headers');
if (headers.length === 0) {
  console.error('dist/_headers está vacío.');
  process.exit(1);
}

const bindIndexRevision = (manifest) => {
  let found = false;
  const transformed = manifest.map((entry) => {
    if (entry.url === '_headers') throw new Error('_headers no debe entrar al manifiesto.');
    if (entry.url !== 'index.html') return entry;
    found = true;
    if (typeof entry.revision !== 'string' || entry.revision.length === 0) {
      throw new Error('index.html no tiene revisión.');
    }
    const revision = createHash('sha256').update(entry.revision, 'utf8').update(headers).digest('hex');
    return { ...entry, revision };
  });
  if (!found) throw new Error('Falta index.html en el manifiesto.');
  return { manifest: transformed, warnings: [] };
};

const shell = {
  globDirectory: 'dist',
  globPatterns: ['**/*.{html,js,css,png,ico,json,ttf,woff2}'],
  maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
  manifestTransforms: [bindIndexRevision],
};

// Without its fonts the offline app falls back to the system ones (#233): every exported font must be precached.
const { manifestEntries } = await getManifest(shell);
const missing = fontsMissingFromPrecache(exportedFonts(shell.globDirectory), manifestEntries.map((entry) => entry.url));
if (missing.length > 0) {
  console.error(`Fuentes que no quedarían en la copia sin conexión:\n${missing.join('\n')}`);
  process.exit(1);
}
// Every file the server hands out counts, not only those in the offline copy (pictures, maps, anything Expo adds).
const redirected = pathsServedWithRedirect([...exportedFiles(shell.globDirectory), ...manifestEntries.map((entry) => entry.url)]);
if (redirected.length > 0) {
  console.error(`Rutas que Cloudflare respondería con una redirección (307) en vez del archivo:\n${[...new Set(redirected)].join('\n')}`);
  process.exit(1);
}

const { count, size, warnings } = await generateSW({
  ...shell,
  swDest: 'dist/sw.js',
  mode: 'production',
  inlineWorkboxRuntime: true,
  sourcemap: false,
  navigateFallback: '/index.html',
  navigateFallbackDenylist: [/^\/api\//, /^\/img\//],
  skipWaiting: true,
  clientsClaim: true,
  cleanupOutdatedCaches: true,
});

if (warnings.length > 0) {
  console.error(`Workbox reportó avisos:\n${warnings.join('\n')}`);
  process.exit(1);
}
console.log(`Service worker generado: ${count} archivos precargados (${Math.round(size / 1024)} KB).`);
