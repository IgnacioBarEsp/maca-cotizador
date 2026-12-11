// Comprueba el paquete antes de publicar: node landing/qa-paquete.mjs <paquete>
// 1. Referencias locales de HTML y CSS, y los archivos de vendor/ que cargan los JS.
// 2. Que no viajen archivos internos (README, sondas qa-*.mjs, fuentes de 3D y sonido, capturas) (X-02 m6, #247).
// 3. Que cada <script> en línea de index.html y 404.html tenga su hash en la CSP de _headers (X-02 m1).
import { createHash } from 'node:crypto';
import { readFile, readdir, access } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(process.argv[2] || 'landing');
const visited = new Set();
const missing = [];
let checked = 0;
async function check(ref, from) {
  ref = ref.trim().replace(/^['"]|['"]$/g, '');
  if (!ref || /^(?:[a-z][\w+.-]*:|\/\/|#|data:)/i.test(ref)) return;
  const name = decodeURIComponent(ref.split(/[?#]/)[0]);
  if (!name) return;
  const target = path.resolve(name.startsWith('/') ? root : path.dirname(from), name.replace(/^\//, ''));
  if (target !== root && !target.startsWith(root + path.sep)) throw new Error(`Fuera del paquete: ${ref}`);
  checked++;
  try { await access(target); } catch { missing.push(`${path.relative(root, from)} → ${ref}`); return; }
  if (/\.css$/i.test(target)) await css(target);
}
async function css(file) {
  if (visited.has(file)) return;
  visited.add(file);
  const content = await readFile(file, 'utf8');
  for (const m of content.matchAll(/url\(\s*([^)]*?)\s*\)|@import\s+['"]([^'"]+)['"]/gi)) await check(m[1] || m[2], file);
}
const html = path.join(root, 'index.html');
const content = await readFile(html, 'utf8');
for (const m of content.matchAll(/\b(src|srcset|imagesrcset|href)\s*=\s*["']([^"']*)["']/gi)) {
  for (const ref of m[1].toLowerCase().endsWith('srcset') ? m[2].split(',').map(x => x.trim().split(/\s+/)[0]) : [m[2]]) await check(ref, html);
}
// Archivos de vendor/ que los JS cargan en tiempo de ejecución (model-viewer, Draco, GSAP).
for (const file of (await readdir(root)).filter(name => name.endsWith('.js'))) {
  const js = path.join(root, file);
  for (const m of (await readFile(js, 'utf8')).matchAll(/["'](vendor\/[^"'?#]+)/g)) {
    const ref = m[1].endsWith('/') ? `${m[1]}draco_wasm_wrapper.js` : m[1];
    await check(ref, path.join(root, 'index.html'));
  }
}
if (missing.length) { console.error(`FAIL: ${missing.length} referencias ausentes:\n${missing.join('\n')}`); process.exitCode = 1; }
else console.log(`PASS: ${checked} referencias locales en HTML, ${visited.size} CSS y vendor/ de los JS; incluye srcset y preload.`);

// Archivos internos: se publican solo si alguien copió la carpeta landing/ entera.
const INTERNAL = [/^README\.md$/i, /\.mjs$/i, /\.py$/i, /^3d-fuente(\/|$)/, /^sonidos-fuente(\/|$)/, /^capturas(\/|$)/, /^referencia(\/|$)/,
  /^capturas-normalizadas\.jpg$/, /^assets\/3d-crudo(\/|$)/, /^assets\/3d-proyectado[^/]*(\/|$)/];
const internal = [];
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const rel = path.relative(root, path.join(dir, entry.name)).split(path.sep).join('/');
    if (['node_modules', '.git', '.wrangler'].includes(entry.name)) continue; // Wrangler tampoco los sube.
    if (INTERNAL.some(rule => rule.test(rel))) { internal.push(entry.isDirectory() ? `${rel}/` : rel); continue; }
    if (entry.isDirectory()) await walk(path.join(dir, entry.name));
  }
}
await walk(root);
if (internal.length) {
  console.error(`FAIL: ${internal.length} archivos internos en el paquete (no se publican):\n${internal.join('\n')}`);
  process.exitCode = 1;
} else console.log('PASS: sin README, sondas qa-*.mjs, scripts .py ni carpetas de fuentes o capturas.');

// Hashes de los scripts en línea frente a la CSP.
const headers = await readFile(path.join(root, '_headers'), 'utf8').catch(() => '');
const csp = headers.match(/Content-Security-Policy:\s*(.+)/)?.[1] ?? '';
const scriptSrc = csp.split(';').map(part => part.trim()).find(part => part.startsWith('script-src')) ?? '';
const unhashed = [];
let inline = 0;
for (const page of ['index.html', '404.html']) {
  const html = await readFile(path.join(root, page), 'utf8').catch(() => '');
  for (const m of html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1] || '';
    if (/\bsrc\s*=/i.test(attrs) || /application\/ld\+json/i.test(attrs)) continue;
    inline++;
    const hash = `'sha256-${createHash('sha256').update(m[2], 'utf8').digest('base64')}'`;
    if (!scriptSrc.includes(hash)) unhashed.push(`${page}: ${hash}`);
  }
  if (/\son[a-z]+\s*=\s*["']/i.test(html.replace(/<script[\s\S]*?<\/script>/gi, ''))) unhashed.push(`${page}: atributo on…= en línea (la CSP no lo permite)`);
}
if (!scriptSrc) { console.error('FAIL: _headers no tiene script-src.'); process.exitCode = 1; }
else if (/'unsafe-inline'|cdn\.jsdelivr\.net/.test(scriptSrc)) { console.error("FAIL: script-src vuelve a permitir 'unsafe-inline' o jsDelivr."); process.exitCode = 1; }
else if (unhashed.length) {
  console.error(`FAIL: scripts en línea sin su hash en script-src de _headers; añade estos y quita los viejos:\n${unhashed.join('\n')}`);
  process.exitCode = 1;
} else console.log(`PASS: ${inline} scripts en línea con su hash en la CSP, sin 'unsafe-inline' ni jsDelivr.`);

// Archivo de verificación de Search Console: Google lo vuelve a leer, así que viaja siempre y sin cambios.
const googleFile = 'googlef6e9a120f747c528.html';
const google = await readFile(path.join(root, googleFile), 'utf8').catch(() => '');
if (google !== `google-site-verification: ${googleFile}`) { console.error(`FAIL: falta ${googleFile} o cambió su contenido (Search Console perdería la verificación).`); process.exitCode = 1; }
else console.log('PASS: archivo de verificación de Search Console intacto.');
