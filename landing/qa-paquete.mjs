// Comprueba el paquete antes de publicar: node landing/qa-paquete.mjs <paquete>
// 1. Referencias locales de HTML y CSS, y los archivos de vendor/ que cargan los JS.
// 2. Que no viajen archivos internos (README, sondas qa-*.mjs, fuentes de 3D y sonido, capturas) (X-02 m6, #247).
// 3. Que cada <script> en línea de index.html y 404.html tenga su hash en la CSP de _headers (X-02 m1).
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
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
  try {
    await access(target);
  } catch {
    // Las rutas sin extensión pueden resolverse por una Pages Function (p. ej. functions/seguimiento.js).
    const rutaFuncion = name.startsWith('/') ? path.join(root, 'functions', name.slice(1) + '.js') : null;
    if (rutaFuncion) {
      try { await access(rutaFuncion); return; } catch (_err) { /* se reporta como ausente abajo */ }
    }
    missing.push(`${path.relative(root, from)} → ${ref}`);
    return;
  }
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
// Lo que #maca-carga pide después de la primera pintura: la hoja completa, los scripts y los apartados.
const carga = JSON.parse(content.match(/<script type="application\/json" id="maca-carga">([\s\S]*?)<\/script>/)?.[1] ?? 'null');
if (!carga?.guiones?.length || !carga.vistas) { console.error('FAIL: index.html no trae #maca-carga con sus guiones y sus vistas.'); process.exitCode = 1; }
for (const ref of [carga?.hoja, carga?.vistas, ...(carga?.guiones ?? [])]) if (ref) await check(ref, html);
// Archivos de vendor/ y de e/ que los JS cargan en tiempo de ejecución (model-viewer, Draco, ramas, letras, ramos.json).
const empaquetado = existsSync(path.join(root, 'e'));
if (empaquetado && !carga?.hoja?.startsWith('e/estilos.')) { console.error('FAIL: hay carpeta e/ pero index.html no la usa; vuelve a correr empaquetar.mjs.'); process.exitCode = 1; }
console.log(empaquetado ? 'PASS: paquete minificado y con huellas (empaquetar.mjs).' : 'WARN: paquete sin empaquetar.mjs; antes de publicar, córrelo.');
if (carga?.guiones?.some(guion => guion.includes('pagina-datos'))) console.log('WARN: el paquete lee Mi página. Si el taller guardó Ramos sin ninguno visible, el catálogo sale vacío: revisa /datos/pagina.json en la vista previa.');
const guiones = [...(await readdir(root)), ...(empaquetado ? (await readdir(path.join(root, 'e'))).map(name => `e/${name}`) : [])];
for (const file of guiones.filter(name => name.endsWith('.js'))) {
  const js = path.join(root, file);
  for (const m of (await readFile(js, 'utf8')).matchAll(/["'`]((?:vendor|e)\/[^"'`?#\s]+)/g)) {
    const ref = m[1].endsWith('/') ? `${m[1]}draco_wasm_wrapper.js` : m[1];
    await check(ref, path.join(root, 'index.html'));
  }
}
// La 404 se sirve en cualquier ruta (/ramos/lyla), así que sus referencias van desde la raíz (#259).
const page404 = path.join(root, '404.html');
const relativas404 = [];
for (const m of (await readFile(page404, 'utf8')).matchAll(/\b(?:src|href)\s*=\s*["']([^"']*)["']/gi)) {
  if (!/^(?:\/|#|[a-z][\w+.-]*:)/i.test(m[1])) relativas404.push(m[1]);
  else await check(m[1], page404);
}
if (relativas404.length) { console.error(`FAIL: 404.html usa rutas relativas, que se rompen en rutas anidadas: ${relativas404.join(', ')}`); process.exitCode = 1; }
else console.log('PASS: 404.html con rutas desde la raíz.');
if (missing.length) { console.error(`FAIL: ${missing.length} referencias ausentes:\n${missing.join('\n')}`); process.exitCode = 1; }
else console.log(`PASS: ${checked} referencias locales en HTML, ${visited.size} CSS y vendor/ de los JS; incluye srcset y preload.`);

// Archivos internos: se publican solo si alguien copió la carpeta landing/ entera.
const INTERNAL = [/^README\.md$/i, /\.mjs$/i, /\.py$/i, /^3d-fuente(\/|$)/, /^sonidos-fuente(\/|$)/, /^capturas(\/|$)/, /^herramientas(\/|$)/, /^referencia(\/|$)/,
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
    if (/\bsrc\s*=/i.test(attrs) || /application\/(ld\+)?json/i.test(attrs)) continue;
    inline++;
    const hash = `'sha256-${createHash('sha256').update(m[2], 'utf8').digest('base64')}'`;
    if (!scriptSrc.includes(hash)) unhashed.push(`${page}: ${hash}`);
  }
  if (/\son[a-z]+\s*=\s*["']/i.test(html.replace(/<script[\s\S]*?<\/script>/gi, ''))) unhashed.push(`${page}: atributo on…= en línea (la CSP no lo permite)`);
}
if (!scriptSrc) { console.error('FAIL: _headers no tiene script-src.'); process.exitCode = 1; }
// 'unsafe-inline' solo es respaldo de navegadores sin huellas: con huellas y 'strict-dynamic' los demás lo ignoran.
else if (!scriptSrc.includes("'strict-dynamic'") || !scriptSrc.includes("'sha256-") || /cdn\.jsdelivr\.net/.test(scriptSrc)) { console.error("FAIL: script-src perdió 'strict-dynamic' o las huellas, o vuelve a permitir jsDelivr."); process.exitCode = 1; }
else if (unhashed.length) {
  console.error(`FAIL: scripts en línea sin su hash en script-src de _headers; añade estos y quita los viejos:\n${unhashed.join('\n')}`);
  process.exitCode = 1;
} else console.log(`PASS: ${inline} scripts en línea con su hash en la CSP, con 'strict-dynamic' y sin jsDelivr.`);

// Archivo de verificación de Search Console: Google lo vuelve a leer, así que viaja siempre y sin cambios.
const googleFile = 'googlef6e9a120f747c528.html';
const google = await readFile(path.join(root, googleFile), 'utf8').catch(() => '');
if (google !== `google-site-verification: ${googleFile}`) { console.error(`FAIL: falta ${googleFile} o cambió su contenido (Search Console perdería la verificación).`); process.exitCode = 1; }
else console.log('PASS: archivo de verificación de Search Console intacto.');

// Vista previa al compartir (#259): JPEG opaco de 1200 × 630 que crea 3d-fuente/imagen_compartir.py, y medidas declaradas.
const og = (name) => content.match(new RegExp(`property="og:${name}" content="([^"]+)"`))?.[1] ?? '';
const imagen = await readFile(path.join(root, new URL(og('image')).pathname)).catch(() => null);
let medidas = '';
for (let i = 2; imagen && i < imagen.length - 9;) { // busca el marco SOF del JPEG
  if (imagen[i] !== 0xff) break;
  const marca = imagen[i + 1];
  if (marca >= 0xc0 && marca <= 0xc3) { medidas = `${imagen.readUInt16BE(i + 7)}x${imagen.readUInt16BE(i + 5)}`; break; }
  i += 2 + imagen.readUInt16BE(i + 2);
}
if (medidas !== '1200x630' || `${og('image:width')}x${og('image:height')}` !== medidas) {
  console.error(`FAIL: la imagen para compartir (${og('image') || 'sin og:image'}) mide «${medidas || 'no está'}» y debe medir 1200x630. Ejecuta: python landing/3d-fuente/imagen_compartir.py <paquete>`);
  process.exitCode = 1;
} else console.log(`PASS: imagen para compartir de ${medidas}, ${(imagen.length / 1024).toFixed(0)} kB.`);

// Textos que viven dos veces (#259): los conteos del HTML siguen a ramos.json y lo estático repite a landings-vistas.js.
const ramos = JSON.parse(await readFile(path.join(root, 'ramos.json'), 'utf8')).ramos.filter(r => r.habilitado !== false);
const estilo = ramos.map(r => r.tecnica.toLowerCase()).map(t => (t.includes('bouquet') ? 'bouquet' : t.includes('redondo') ? 'redondo' : 'especial'));
const esperado = { todos: ramos.length, redondo: estilo.filter(e => e === 'redondo').length, bouquet: estilo.filter(e => e === 'bouquet').length };
const viejos = [...content.matchAll(/data-count="(\w+)">\((\d+)\)/g)].filter(m => Number(m[2]) !== esperado[m[1]]).map(m => `${m[1]}: dice ${m[2]} y son ${esperado[m[1]]}`);
if (!content.includes(`Mostrando ${ramos.length} ramos.`)) viejos.push(`#catalog-status no dice ${ramos.length}`);
const vistas = await readFile(path.join(root, 'landings-vistas.js'), 'utf8');
const copias = [...content.matchAll(/data-copia>([^<]+)</g)].map(m => m[1]);
viejos.push(...copias.filter(texto => !vistas.includes(texto)).map(texto => `ya no está en landings-vistas.js: «${texto.slice(0, 60)}…»`));
if (viejos.length || !copias.length) { console.error(`FAIL: textos fijos de index.html fuera de fecha:\n${viejos.join('\n') || 'no hay ningún [data-copia]'}`); process.exitCode = 1; }
else console.log(`PASS: conteos iguales a ramos.json (${ramos.length} ramos) y ${copias.length} textos sin JavaScript iguales a landings-vistas.js.`);
