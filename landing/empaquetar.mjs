// Deja el paquete de la landing listo para publicar rápido (#650, 21 dic 2026).
//
//   npm ci --prefix landing/herramientas        (una vez)
//   node landing/empaquetar.mjs <paquete> [--sin-mi-pagina]
//
// Trabaja sobre el paquete ya copiado (README, «Publicar en Pages»), nunca sobre landing/:
// 1. Minifica cada JS y cada JSON que pide la página y los guarda en e/ con su huella en el nombre. Así `_headers` los deja en
//    caché un año y una visita que vuelve no los pide otra vez. No se juntan en un solo JS: un archivo grande bloquea más.
// 2. Junta las hojas de estilo, en su mismo orden, en e/estilos.<huella>.css.
// 3. Abre la página en Chrome en varios tamaños y luces, anota qué reglas usa al cargar y las escribe dentro de index.html. La
//    página se pinta con ellas y la hoja completa llega después, antes que los scripts: ningún apartado se arma sin estilos.
// Con --sin-mi-pagina la landing no lee Mi página (#565) y muestra los ramos, reseñas y entradas del paquete.
// Los archivos originales se quedan en el paquete para 404.html y seguimiento.html. Los de e/ cambian de nombre con su contenido: quien
// tenga abierta la versión anterior y pida tarde uno que ya no existe (las ramas, las letras) lo verá al recargar.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const raiz = path.resolve(process.argv[2] || '');
if (!process.argv[2] || !existsSync(path.join(raiz, 'index.html'))) {
  console.error('Uso: node landing/empaquetar.mjs <paquete> [--sin-mi-pagina]  (carpeta ya copiada, con index.html)');
  process.exit(1);
}
if (existsSync(path.join(raiz, 'README.md')) || raiz === import.meta.dirname) {
  console.error('FAIL: esa carpeta parece el código fuente. Copia primero el paquete (README, «Publicar en Pages»).');
  process.exit(1);
}
const { transform } = createRequire(path.join(import.meta.dirname, 'herramientas', 'package.json'))('esbuild');
const SALIDA = 'e';
const TIPOS = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', webp: 'image/webp', png: 'image/png',
  jpg: 'image/jpeg', svg: 'image/svg+xml', woff2: 'font/woff2', ico: 'image/x-icon', wasm: 'application/wasm', glb: 'model/gltf-binary', m4a: 'audio/mp4', wav: 'audio/wav' };
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const leer = (nombre) => readFile(path.join(raiz, nombre), 'utf8');

let original = await leer('index.html');
if (original.includes(`"${SALIDA}/`)) { console.error('FAIL: este paquete ya pasó por empaquetar.mjs; vuelve a copiarlo.'); process.exit(1); }
if (process.argv.includes('--sin-mi-pagina')) {
  const lector = /[ \t]*<script src="pagina-datos\.js[^>]*><\/script>\r?\n/;
  if (!lector.test(original)) { console.error('FAIL: no encontré el script de Mi página en index.html.'); process.exit(1); }
  original = original.replace(lector, '');
}
await rm(path.join(raiz, SALIDA), { recursive: true, force: true });
await mkdir(path.join(raiz, SALIDA));

/* ---------- 1. JS, JSON y hojas sueltas, con huella ---------- */
const listos = new Map();
async function guardar(nombre, contenido) {
  const { name, ext } = path.parse(nombre);
  const destino = `${SALIDA}/${name}.${createHash('sha256').update(contenido).digest('hex').slice(0, 10)}${ext}`;
  await writeFile(path.join(raiz, destino), contenido);
  return destino;
}
// Los JS nombran otros archivos de la raíz ("ramos.json?v=…"). Primero se guarda el nombrado y luego se escribe su nombre nuevo.
const REFERENCIA = /(["'])([\w-]+\.(?:js|css|json))(\?[^"'\s]*)?\1/g;
async function preparar(nombre, cadena = []) {
  if (listos.has(nombre)) return listos.get(nombre);
  if (cadena.includes(nombre)) throw new Error(`Referencia circular: ${[...cadena, nombre].join(' → ')}`);
  let texto = await leer(nombre);
  const antes = texto.length;
  if (nombre.endsWith('.js')) {
    const nombrados = new Set([...texto.matchAll(REFERENCIA)].map((m) => m[2]).filter((f) => existsSync(path.join(raiz, f))));
    const nuevos = new Map();
    for (const f of nombrados) nuevos.set(f, await preparar(f, [...cadena, nombre]));
    texto = texto.replace(REFERENCIA, (todo, comilla, f) => (nuevos.has(f) ? `${comilla}${nuevos.get(f)}${comilla}` : todo));
    texto = (await transform(texto, { loader: 'js', minify: true, target: 'es2022', charset: 'utf8', legalComments: 'none' })).code;
  } else if (nombre.endsWith('.json')) texto = JSON.stringify(JSON.parse(texto));
  else texto = await hoja(texto);
  const destino = await guardar(nombre, texto);
  console.log(`  ${nombre} ${kb(antes)} → ${kb(texto.length)}`);
  listos.set(nombre, destino);
  return destino;
}
// Dentro de e/ las direcciones relativas suben un nivel. En la página (criticas) se quedan como están.
const subir = (css) => css.replace(/url\((["']?)(?!["']?(?:data:|#|\/|https?:|\.\.\/))/g, 'url($1../');
const minificar = async (css) => (await transform(css, { loader: 'css', minify: true, target: 'esnext', charset: 'utf8', legalComments: 'none' })).code.trim();
const hoja = async (css) => subir(await minificar(css));

let pagina = original;
const guiones = [...original.matchAll(/<script src="([\w-]+\.js)(?:\?[^"]*)?" defer><\/script>/g)];
if (!guiones.length) throw new Error('No encontré los <script defer> de index.html.');
console.log('Scripts y datos:');
for (const [etiqueta, nombre] of guiones) pagina = pagina.replace(etiqueta, `<script src="${await preparar(nombre)}" defer></script>`);

/* ---------- 2. Una sola hoja de estilos ---------- */
const sinNoscript = original.replace(/<noscript>[\s\S]*?<\/noscript>/g, '');
const hojas = [...sinNoscript.matchAll(/[ \t]*<link rel="stylesheet" href="([\w-]+\.css)(?:\?[^"]*)?"[^>]*>\r?\n?/g)];
const partes = await Promise.all(hojas.map(([, nombre]) => leer(nombre)));
// fuentes.css no entra en las reglas críticas: la letra llega con la hoja completa, como antes.
const esFuente = (nombre) => nombre === 'fuentes.css';
const fuentes = await minificar(partes.filter((_, i) => esFuente(hojas[i][1])).join('\n'));
const reglas = await minificar(partes.filter((_, i) => !esFuente(hojas[i][1])).join('\n'));
const completa = await guardar('estilos.css', subir(`${fuentes}\n${reglas}`));
for (const [etiqueta] of hojas) pagina = pagina.replace(etiqueta, '');
const cierre = pagina.indexOf(`<script src="${SALIDA}/`);
pagina = `${pagina.slice(0, cierre)}<link rel="stylesheet" href="${completa}">\n  ${pagina.slice(cierre)}`;

/* ---------- 3. Reglas críticas ---------- */
function trozos(css) {
  const lista = [];
  let inicio = 0, nivel = 0, cita = '', abre = -1;
  for (let i = 0; i < css.length; i += 1) {
    const c = css[i];
    if (c === '\\') { i += 1; continue; }
    if (cita) { if (c === cita) cita = ''; continue; }
    if (c === '"' || c === "'") cita = c;
    else if (c === '{') { if (!nivel) abre = i; nivel += 1; }
    else if (c === '}') { nivel -= 1; if (!nivel) { lista.push({ inicio, abre, fin: i + 1 }); inicio = i + 1; abre = -1; } }
    else if (c === ';' && !nivel) { lista.push({ inicio, abre: -1, fin: i + 1 }); inicio = i + 1; }
  }
  return lista;
}
function escoger(css, base, usadas) {
  let salida = '';
  for (const { inicio, abre, fin } of trozos(css)) {
    const texto = css.slice(inicio, fin), cabeza = (abre < 0 ? texto : css.slice(inicio, abre)).trim();
    if (/^@(property|layer [^{]*;|charset)/.test(cabeza)) salida += texto;
    else if (/^@(media|supports|container|layer|starting-style)/.test(cabeza) && abre > 0) {
      const dentro = escoger(css.slice(abre + 1, fin - 1), base + abre + 1, usadas);
      if (dentro) salida += `${cabeza}{${dentro}}`;
    } else if (/^@(-webkit-)?keyframes/.test(cabeza)) salida += `\u0000${texto}\u0000`;
    else if (!cabeza.startsWith('@') && usadas.some((u) => u[0] < base + fin && u[1] > base + inicio)) salida += texto;
  }
  return salida;
}
function criticas(usadas) {
  const texto = escoger(reglas, 0, usadas);
  const sinCuadros = texto.replace(/\u0000[\s\S]*?\u0000/g, '');
  return texto.replace(/\u0000([\s\S]*?)\u0000/g, (_, cuadros) => {
    const nombre = /keyframes\s+"?([\w-]+)/.exec(cuadros)[1];
    return new RegExp(`[:,\\s]${nombre}(?![\\w-])`).test(sinCuadros) ? cuadros : '';
  });
}

const conHoja = (estilo, extra = '') => pagina.replace('</head>', () => `${estilo}${extra}</head>`);
let servida = conHoja(`<link rel="stylesheet" href="${SALIDA}/_medir.css">`);
await writeFile(path.join(raiz, SALIDA, '_medir.css'), reglas.replace(/url\((["']?)assets\//g, 'url($1/assets/'));
const servidor = http.createServer(async (req, res) => {
  const ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  try {
    const cuerpo = ruta === '/' ? servida : await readFile(path.join(raiz, path.normalize(ruta)));
    res.writeHead(200, { 'content-type': TIPOS[ruta === '/' ? 'html' : ruta.split('.').pop()] || 'application/octet-stream' });
    res.end(cuerpo);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
const origen = `http://127.0.0.1:${servidor.address().port}`;

const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((ruta) => ruta && existsSync(ruta));
if (!chrome) throw new Error('No encontré Chrome; indica su ruta en la variable CHROME.');
const perfil = await mkdtemp(path.join(os.tmpdir(), 'maca-empaquetar-'));
const proceso = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--mute-audio', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
for (const aviso of ['SIGINT', 'SIGTERM']) process.on(aviso, () => { proceso.kill(); process.exit(1); });
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
const direccion = await new Promise((ok, mal) => {
  let texto = '';
  const reloj = setTimeout(() => mal(new Error('Chrome no abrió en 20 s.')), 20000);
  proceso.stderr.on('data', (dato) => { texto += dato; const m = /ws:\/\/\S+/.exec(texto); if (m) { clearTimeout(reloj); ok(m[0]); } });
});
const enchufe = new WebSocket(direccion);
await new Promise((ok) => { enchufe.onopen = ok; });
let numero = 0;
const pendientes = new Map(), oyentes = new Map();
enchufe.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.id) { const espera = pendientes.get(m.id); pendientes.delete(m.id); if (m.error) espera?.mal(new Error(m.error.message)); else espera?.ok(m.result); }
  else oyentes.get(m.sessionId)?.(m);
};
const mandar = (method, params = {}, sessionId) => new Promise((ok, mal) => {
  const id = ++numero;
  const reloj = setTimeout(() => { pendientes.delete(id); mal(new Error(`Chrome no respondió a ${method} en 45 s.`)); }, 45000);
  pendientes.set(id, { ok: (v) => { clearTimeout(reloj); ok(v); }, mal: (e) => { clearTimeout(reloj); mal(e); } });
  enchufe.send(JSON.stringify({ id, method, params, sessionId }));
});

async function abrir({ ancho, alto, luz, quieta, bloquear = [] }, tarea) {
  const { browserContextId } = await mandar('Target.createBrowserContext');
  const { targetId } = await mandar('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await mandar('Target.attachToTarget', { targetId, flatten: true });
  const cdp = (metodo, datos) => mandar(metodo, datos, sessionId);
  const eventos = [];
  oyentes.set(sessionId, (m) => eventos.push(m));
  const tactil = ancho < 960;
  await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: 1, mobile: tactil });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: tactil });
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: quieta ? 'reduce' : 'no-preference' }] });
  // Sin los JS externos: la hoja completa siempre llega antes que ellos, así que lo que arman no cuenta como primera pintura.
  await cdp('Network.enable');
  await cdp('Network.setBlockedURLs', { urls: [`*/${SALIDA}/*.js`, ...bloquear] });
  const ir = async (ms) => {
    await cdp('Page.navigate', { url: `${origen}/?${luz === 'madrugada' ? 'hora=05:00' : `ambiente=${luz}`}` });
    for (let i = 0; i < 150 && !eventos.some((e) => e.method === 'Page.loadEventFired'); i += 1) await espera(100);
    await espera(ms);
  };
  try { return await tarea({ cdp, ir, eventos }); }
  finally { oyentes.delete(sessionId); await mandar('Target.disposeBrowserContext', { browserContextId }); }
}
async function enTandas(casos, cuantos, tarea) {
  const cola = [...casos.entries()], salidas = [];
  await Promise.all(Array.from({ length: cuantos }, async () => { for (let c = cola.shift(); c; c = cola.shift()) salidas[c[0]] = await tarea(c[1]); }));
  return salidas;
}

const TAMANOS = [[320, 568], [344, 882], [360, 780], [412, 823], [780, 360], [768, 1024], [1024, 768], [1440, 900], [1920, 1080]];
const LUCES = ['dia', 'atardecer', 'noche', 'madrugada'];
let codigo = 0;
try {
  const casos = TAMANOS.flatMap(([ancho, alto]) => LUCES.map((luz) => ({ ancho, alto, luz })));
  casos.push({ ancho: 360, alto: 780, luz: 'dia', quieta: true }, { ancho: 1440, alto: 900, luz: 'noche', quieta: true });
  const usadas = (await enTandas(casos, 4, (caso) => abrir(caso, async ({ cdp, ir, eventos }) => {
    await cdp('DOM.enable');
    await cdp('CSS.enable');
    await cdp('CSS.startRuleUsageTracking');
    await ir(2600);
    const { ruleUsage } = await cdp('CSS.stopRuleUsageTracking');
    const hojaMedida = eventos.find((e) => e.method === 'CSS.styleSheetAdded' && e.params.header.sourceURL.endsWith('/_medir.css'))?.params.header.styleSheetId;
    const lista = ruleUsage.filter((r) => r.used && r.styleSheetId === hojaMedida).map((r) => [r.startOffset, r.endOffset]);
    if (lista.length < 100) throw new Error(`Solo ${lista.length} reglas usadas en ${caso.ancho} px, ${caso.luz}: la página no cargó.`);
    return lista;
  }))).flat();
  const unicas = [...new Map(usadas.map((u) => [u.join('-'), u])).values()];
  // El texto original usa /assets solo al medir; los lugares cambian, así que se corrigen contra la hoja servida.
  const medida = reglas.replace(/url\((["']?)assets\//g, 'url($1/assets/');
  const corridas = [...medida.matchAll(/url\((["']?)\/assets\//g)].map((m) => m.index);
  const alOriginal = (n) => n - corridas.filter((c) => c < n).length;
  const critica = criticas(unicas.map(([a, b]) => [alOriginal(a), alOriginal(b)]));
  pagina = conHoja(`<style>${critica}</style>\n`);
  // Los comentarios del código fuente no viajan; los scripts en línea no se tocan porque su huella está en _headers.
  pagina = pagina.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>)/).map((t, i) => (i % 2 ? t : t.replace(/[ \t]*<!--(?!\[)[\s\S]*?-->\r?\n?/g, ''))).join('');
  console.log(`Estilos: completos ${kb(fuentes.length + reglas.length)}, críticos ${kb(critica.length)} (${unicas.length} reglas de ${casos.length} cargas).`);

  /* ---------- 4. La página con solo las reglas críticas se ve igual que con todas ---------- */
  servida = pagina.replace('</head>', () => `<style>${fuentes.replace(/url\((["']?)assets\//g, 'url($1/assets/')}</style></head>`);
  const foto = (caso, bloquear) => abrir({ ...caso, quieta: true, bloquear }, async ({ cdp, ir }) => {
    await cdp('Emulation.setScrollbarsHidden', { hidden: true }); // En el celular la barra se desvanece sola y cambia la foto.
    await ir(300);
    // Letras e imágenes listas, y dos fotos seguidas iguales: con la computadora ocupada una espera fija no alcanza.
    await cdp('Runtime.evaluate', { awaitPromise: true, expression: `Promise.race([new Promise((ok) => setTimeout(ok, 3000)), document.fonts.ready.then(() => Promise.all([...document.images]
      .filter((i) => { const r = i.getBoundingClientRect(); return i.currentSrc && r.height && r.top < innerHeight; }).map((i) => i.decode().catch(() => {}))))]).then(() => 1)` });
    let data = '', previa;
    for (let i = 0; i < 12 && (i < 2 || data !== previa); i += 1) { previa = data; await espera(250); ({ data } = await cdp('Page.captureScreenshot', { format: 'png' })); }
    if (process.env.FOTOS) await writeFile(path.join(process.env.FOTOS, `primera-${caso.ancho}-${bloquear.length ? 'criticas' : 'completa'}.png`), data, 'base64');
    return data;
  });
  const revisar = [[320, 568], [360, 780], [768, 1024], [1440, 900]].map(([ancho, alto]) => ({ ancho, alto, luz: 'dia' }));
  // Cuenta los píxeles que cambian más de 8 de 255; por debajo es redondeo del dibujo, no una regla que falta.
  const comparar = (a, b) => abrir({ ancho: 1024, alto: 768, luz: 'dia' }, async ({ cdp }) => {
    const { result, exceptionDetails } = await cdp('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `Promise.all(${JSON.stringify([a, b])}.map(async (d) => {
      const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode();
      const c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); return c.getImageData(0, 0, i.width, i.height).data;
    })).then(([x, y]) => { let n = 0; for (let k = 0; k < x.length; k += 4) if (Math.max(Math.abs(x[k] - y[k]), Math.abs(x[k + 1] - y[k + 1]), Math.abs(x[k + 2] - y[k + 2])) > 8) n += 1; return x.length === y.length ? n : -1; })` });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  });
  const cambios = await enTandas(revisar, 3, async (caso) => comparar(await foto(caso, []), await foto(caso, ['*/estilos.*.css'])));
  cambios.forEach((n, i) => { if (n) codigo = 1; console.log(`${n ? 'FAIL' : 'PASS'}: primera pintura a ${revisar[i].ancho} px con las reglas críticas y con la hoja completa, ${n} píxeles distintos.`); });
  if (codigo) console.error('No se escribió index.html: el paquete sigue sin empaquetar.');
  else await writeFile(path.join(raiz, 'index.html'), pagina);
  if (!codigo) console.log(`index.html ${kb(original.length)} → ${kb(pagina.length)}, ${listos.size + 1} archivos en ${SALIDA}/.`);
} finally {
  await mandar('Browser.close').catch(() => {});
  enchufe.close();
  proceso.kill();
  servidor.close();
  await rm(path.join(raiz, SALIDA, '_medir.css'), { force: true });
  await espera(500);
  await rm(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }).catch(() => {});
}
process.exit(codigo);
