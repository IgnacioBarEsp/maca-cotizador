// Generates dist/sw.js after `expo export --platform web`. It precaches the app shell so the web app
// opens without a connection (D-021). API and image requests are never cached: the outbox handles them.
import { generateSW } from 'workbox-build';

const { count, size, warnings } = await generateSW({
  globDirectory: 'dist',
  globPatterns: ['**/*.{html,js,css,png,ico,json,ttf,woff2}'],
  swDest: 'dist/sw.js',
  mode: 'production',
  inlineWorkboxRuntime: true,
  sourcemap: false,
  navigateFallback: '/index.html',
  navigateFallbackDenylist: [/^\/api\//, /^\/img\//],
  skipWaiting: true,
  clientsClaim: true,
  cleanupOutdatedCaches: true,
  maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
});

if (warnings.length > 0) {
  console.error(`Workbox reportó avisos:\n${warnings.join('\n')}`);
  process.exit(1);
}
console.log(`Service worker generado: ${count} archivos precargados (${Math.round(size / 1024)} KB).`);
