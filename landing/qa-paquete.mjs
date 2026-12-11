// Comprueba referencias locales de HTML y CSS antes de publicar: node landing/qa-paquete.mjs <paquete>
import { readFile, access } from 'node:fs/promises';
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
if (missing.length) { console.error(`FAIL: ${missing.length} referencias ausentes:\n${missing.join('\n')}`); process.exitCode = 1; }
else console.log(`PASS: ${checked} referencias locales en HTML y ${visited.size} CSS; incluye srcset y preload.`);
