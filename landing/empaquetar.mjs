// Deja el paquete de la landing listo para publicar rápido (#650, 21 dic 2026).
//
//   npm ci --prefix landing/herramientas        (una vez)
//   node landing/empaquetar.mjs <paquete> [--sin-mi-pagina]
//
// Trabaja sobre el paquete ya copiado (README, «Publicar en Pages»), nunca sobre landing/:
// 1. Minifica cada JS y cada JSON que pide la página y los guarda en e/ con su huella en el nombre. Así `_headers` los deja en
//    caché un año y una visita que vuelve no los pide otra vez. No se juntan en un solo JS: un archivo grande bloquea más.
// 2. Junta las hojas de estilo, en su mismo orden, en e/estilos.<huella>.css.
// 3. Abre la página en Chrome en varios tamaños y luces, anota qué reglas alcanzan a lo que se ve antes de tocar nada y las
//    escribe dentro de index.html, junto con las letras (#663). La hoja completa se guarda al terminar de cargar y se aplica con
//    el primer gesto (el cargador de index.html): ningún panel ni apartado se arma sin estilos.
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
  const lector = /[ \t]*"pagina-datos\.js[^"]*",\r?\n/;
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
const CARGA = /(<script type="application\/json" id="maca-carga">)([\s\S]*?)(<\/script>)/;
if (!CARGA.test(original)) throw new Error('No encontré la lista de scripts (#maca-carga) de index.html.');
const { vistas, guiones } = JSON.parse(CARGA.exec(original)[2]);
console.log('Scripts y datos:');
const listosEnOrden = [];
for (const guion of guiones) listosEnOrden.push(await preparar(guion.split('?')[0]));
const vistasListas = await preparar(vistas.split('?')[0]);

/* ---------- 2. Una sola hoja de estilos ---------- */
const sinNoscript = original.replace(/<noscript>[\s\S]*?<\/noscript>/g, '');
const hojas = [...sinNoscript.matchAll(/[ \t]*<link rel="stylesheet" href="([\w-]+\.css)(?:\?[^"]*)?"[^>]*>\r?\n?/g)];
const partes = await Promise.all(hojas.map(([, nombre]) => leer(nombre)));
const esFuente = (nombre) => nombre === 'fuentes.css';
const fuentes = await minificar(partes.filter((_, i) => esFuente(hojas[i][1])).join('\n'));
const reglas = await minificar(partes.filter((_, i) => !esFuente(hojas[i][1])).join('\n'));
// Las letras viajan dentro de la página; repetirlas en la hoja las volvería a declarar.
const completa = await guardar('estilos.css', subir(reglas));
for (const [etiqueta] of hojas) pagina = pagina.replace(etiqueta, '');
pagina = pagina.replace(CARGA, (_, abre, _lista, cierra) => `${abre}${JSON.stringify({ hoja: completa, vistas: vistasListas, guiones: listosEnOrden })}${cierra}`)
  .replace(/<noscript><link rel="stylesheet" href="fuentes\.css">/, `<noscript><link rel="stylesheet" href="${completa}">`);
if (!pagina.includes(`<noscript><link rel="stylesheet" href="${completa}">`)) throw new Error('No encontré el <noscript> con fuentes.css en index.html.');

/* ---------- 3. Reglas de la página en reposo ---------- */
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
const AGRUPA = /^@(media|supports|container|layer|starting-style)/;
// Separa por comas sin romper :is(a, b) ni [x="a,b"].
function separar(selector) {
  const partes = ['']; let nivel = 0, cita = '';
  for (const c of selector) {
    if (cita) { if (c === cita) cita = ''; } else if (c === '"' || c === "'") cita = c;
    else if ('(['.includes(c)) nivel += 1; else if (')]'.includes(c)) nivel -= 1;
    else if (c === ',' && !nivel) { partes.push(''); continue; }
    partes[partes.length - 1] += c;
  }
  return partes.map((p) => p.trim());
}
// Todos los selectores de la hoja, sin ::before ni ::after, para preguntarle a la página cuáles alcanzan a algo. No importa si
// su @media se cumple: así valen en cualquier ancho, no solo en los que se miden.
// Una pieza que no se dibuja (un panel cerrado, el ramo sin abrir) solo necesita en reposo lo que la mantiene así; sus colores y
// adornos llegan con la hoja completa, que se espera antes de abrirla.
const ACOMODO = /^(display|position|opacity|(content-)?visibility|pointer-events|z-index|inset.*|top|right|bottom|left|((min|max)-)?(width|height|inline-size|block-size)|margin.*|overflow.*|transform|translate|scale|rotate|animation.*|clip-path|float)$/;
function selectores(css, base = 0, lista = []) {
  for (const { inicio, abre, fin } of trozos(css)) {
    const cabeza = (abre < 0 ? '' : css.slice(inicio, abre)).trim();
    if (AGRUPA.test(cabeza)) { if (!/^@media print/.test(cabeza)) selectores(css.slice(abre + 1, fin - 1), base + abre + 1, lista); } else if (cabeza && !cabeza.startsWith('@')) {
      const acomoda = [...css.slice(abre + 1, fin - 1).matchAll(/(?:^|;)([\w-]+):/g)].some(([, propiedad]) => ACOMODO.test(propiedad));
      separar(cabeza).forEach((s, i) => {
        if (/::?view-transition/.test(s)) return;
        const resto = s.replace(/::[\w-]+(\([^)]*\))?|:(before|after|first-line|first-letter)(?![\w-])/g, '');
        lista.push([`${base + inicio}.${i}`, /(^|[>+~\s])$/.test(resto) ? `${resto}*` : resto, acomoda && resto === s]);
      });
    }
  }
  return lista;
}
function escoger(css, base, usadas) {
  let salida = '';
  for (const { inicio, abre, fin } of trozos(css)) {
    const texto = css.slice(inicio, fin), cabeza = (abre < 0 ? texto : css.slice(inicio, abre)).trim();
    if (/^@(property|layer [^{]*;|charset)/.test(cabeza)) salida += texto;
    else if (AGRUPA.test(cabeza) && abre > 0) {
      const dentro = escoger(css.slice(abre + 1, fin - 1), base + abre + 1, usadas);
      if (dentro) salida += `${cabeza}{${dentro}}`;
    } else if (/^@(-webkit-)?keyframes/.test(cabeza)) salida += `\u0000${texto}\u0000`;
    else if (!cabeza.startsWith('@')) {
      const quedan = separar(cabeza).filter((_, i) => usadas.has(`${base + inicio}.${i}`));
      if (quedan.length) salida += `${quedan.join(',')}${css.slice(abre, fin)}`;
    }
  }
  return salida;
}
async function enReposo(usadas) {
  const texto = escoger(reglas, 0, usadas);
  const sinCuadros = texto.replace(/\u0000[\s\S]*?\u0000/g, '');
  const codigos = (await Promise.all(listosEnOrden.map(leer))).join('\n'); // Un script también puede nombrar una animación.
  return texto.replace(/\u0000([\s\S]*?)\u0000/g, (_, cuadros) => {
    const nombre = /keyframes\s+"?([\w-]+)/.exec(cuadros)[1];
    return new RegExp(`[:,\\s]${nombre}(?![\\w-])`).test(sinCuadros) || codigos.includes(nombre) ? cuadros : '';
  });
}

const conHoja = (estilo) => pagina.replace('</head>', () => `${estilo}</head>`);
let servida = conHoja(`<style id="estilos-en-reposo"></style><link rel="stylesheet" href="${completa}">`);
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

async function abrir({ ancho, alto, luz, quieta, bloquear = [], antes = '' }, tarea) {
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
  // Sin el visor 3D: solo se monta al deslizar y dibujarlo aquí tarda. El azar siempre igual, para poder comparar fotos.
  await cdp('Network.enable');
  await cdp('Network.setBlockedURLs', { urls: ['*.glb', '*model-viewer*', ...bloquear] });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `{ let n = 1; Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647; }${antes}` });
  const ir = async (ms) => {
    eventos.length = 0;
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

// Corren dentro de la página. Una pieza cuenta si su contenedor se dibuja y no está dentro de algo suelto e invisible (un globo o un
// panel que espera con opacidad 0): eso no ocupa lugar y solo aparece tras un gesto.
const crearCuenta = () => {
  const vistos = new Map();
  const visible = (el) => {
    if (!el) return true;
    if (vistos.has(el)) return vistos.get(el);
    if (el.classList.contains('motivo-egg')) return false; // El susurro de Madrugada pide antes la hoja completa.
    const estilo = getComputedStyle(el);
    const suelta = /absolute|fixed/.test(estilo.position) && (estilo.opacity === '0' || estilo.visibility === 'hidden');
    const si = estilo.display !== 'none' && !suelta && visible(el.parentElement);
    vistos.set(el, si);
    return si;
  };
  return (el, dibujada) => !el.classList.contains('motivo-egg') && visible(el.parentElement) && !(dibujada && getComputedStyle(el).display === 'none');
};
const lista = selectores(reglas);
const observar = (faltan, crearCuenta) => {
  const hallados = window.__hallados = [];
  const mirar = () => {
    const cuenta = crearCuenta();
    faltan = faltan.filter(([id, selector, acomoda]) => {
      try { if (![...document.querySelectorAll(selector)].some((el) => cuenta(el, !acomoda))) return true; } catch { return false; }
      hallados.push(id);
      return false;
    });
  };
  document.addEventListener('DOMContentLoaded', () => { mirar(); setInterval(mirar, 250); });
};
const LUCES = ['dia', 'atardecer', 'noche', 'madrugada'];
let codigo = 0;
try {
  const casos = [[360, 780], [768, 1024], [1440, 900]].flatMap(([ancho, alto]) => LUCES.map((luz) => ({ ancho, alto, luz })));
  // Sin animaciones, y la página entera a la vista (así la dibuja un buscador).
  casos.push({ ancho: 360, alto: 780, luz: 'dia', quieta: true }, { ancho: 1440, alto: 900, luz: 'noche', quieta: true },
    { ancho: 412, alto: 9000, luz: 'dia' }, { ancho: 1440, alto: 6000, luz: 'dia' });
  const antes = `(${observar})(${JSON.stringify(lista)}, ${crearCuenta});`;
  const usadas = new Set((await enTandas(casos, 4, (caso) => abrir({ ...caso, antes }, async ({ cdp, ir }) => {
    const salida = [];
    // Dos veces: la entrada de la primera visita y la corta de quien recarga.
    for (const ms of [6500, 3500]) {
      await ir(ms);
      const { result } = await cdp('Runtime.evaluate', { returnByValue: true, expression: 'window.__hallados' });
      if (!(result.value?.length > 300)) throw new Error(`Solo ${result.value?.length} reglas en ${caso.ancho} px, ${caso.luz}: la página no cargó.`);
      salida.push(...result.value);
    }
    return salida;
  }))).flat());
  const reposo = await enReposo(usadas);
  pagina = conHoja(`<style>${fuentes}</style>\n<style id="estilos-en-reposo">${reposo}</style>\n`);
  // Los comentarios del código fuente no viajan; los scripts en línea no se tocan porque su huella está en _headers.
  pagina = pagina.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>)/).map((t, i) => (i % 2 ? t : t.replace(/[ \t]*<!--(?!\[)[\s\S]*?-->\r?\n?/g, ''))).join('');
  console.log(`Estilos: completos ${kb(fuentes.length + reglas.length)}, en reposo ${kb(reposo.length)} (${usadas.size} de ${lista.length} selectores, ${casos.length} cargas).`);

  /* ---------- 4. Aplicar la hoja completa no cambia nada de lo que se ve en reposo ---------- */
  servida = pagina;
  // En la misma página, antes y después de la hoja: los estilos calculados de cada pieza dibujada (y de su ::before y ::after), sus
  // animaciones y las letras cargadas. Lo que ya se movía solo entre dos lecturas iguales no cuenta.
  const revision = async (crearCuenta, ACOMODO) => {
    // Propiedad por propiedad: el cssText de un estilo calculado llega vacío en Chrome.
    const texto = (estilo, cual = () => true) => [...estilo].filter(cual).map((p) => `${p}: ${estilo.getPropertyValue(p)}`).join('; ');
    // Leer un estilo puede arrancar una transición o una pausa pendientes. En lo que el navegador se salta (content-visibility) su valor
    // no avanza y se suelta en un momento que no controlamos (#688); a la vista, una transición en marcha taparía una diferencia real.
    // Por eso cada lectura las arranca y las deja en su valor final antes de anotar. Terminar una puede arrancar otra en lo que hereda.
    const asentar = () => {
      for (let i = 0; i < 5; i++) {
        for (const el of document.querySelectorAll('html, body, body *')) for (const parte of [null, '::before', '::after']) getComputedStyle(el, parte).opacity;
        let arranca = false;
        for (const x of document.getAnimations()) {
          if (x instanceof CSSTransition) { x.finish(); arranca = true; } else if (x.playState === 'paused') x.currentTime = x.currentTime;
        }
        if (!arranca) return;
      }
      throw new Error('Las transiciones de la página no terminan de asentarse; no se pueden comparar los estilos.');
    };
    const leer = () => {
      asentar();
      const hojas = new Map(), cuenta = crearCuenta();
      for (const el of document.querySelectorAll('html, body, body *')) {
        if (!cuenta(el)) continue;
        if (!cuenta(el, true)) { hojas.set(`${numero(el)}`, texto(getComputedStyle(el), (p) => ACOMODO.test(p))); continue; }
        for (const parte of [null, '::before', '::after']) {
          const estilo = getComputedStyle(el, parte);
          if (parte && estilo.content === 'none') { hojas.set(`${numero(el)}${parte}`, 'sin pieza'); continue; }
          // Las filas de una rejilla invisible (la cortina) miden su contenido, que todavía no se viste.
          hojas.set(`${numero(el)}${parte || ''}`, texto(estilo, estilo.visibility === 'hidden' ? (p) => !p.startsWith('grid-template-') : undefined));
        }
      }
      hojas.set('animaciones', document.getAnimations().map((x) => x.animationName).filter(Boolean).sort().join(', '));
      hojas.set('letras', [...document.fonts].map((x) => `${x.family} ${x.weight} ${x.style}`).sort().join(', '));
      return hojas;
    };
    const numeros = new Map(), elementos = [];
    const numero = (el) => { if (!numeros.has(el)) { numeros.set(el, elementos.length); elementos.push(el); } return numeros.get(el); };
    const cambios = (x, y) => [...x].flatMap(([k, v]) => {
      const w = y.get(k) ?? '';
      if (v === w) return [];
      const otro = new Set(w.split('; '));
      return v.split('; ').filter((p) => !otro.has(p)).map((p) => `${k}|${p.split(':')[0]}`).concat(w ? [] : `${k}|ya no se dibuja`);
    });
    const cuadro = (ms) => new Promise((ok) => setTimeout(ok, ms));
    // Lo que una animación en marcha está moviendo cambia solo, aunque haga pausas (el brillo de los botones).
    const animadas = () => document.getAnimations().filter((x) => x.playState === 'running' && x.effect?.target).flatMap(({ effect }) => effect.getKeyframes()
      .flatMap(Object.keys).map((p) => `${numero(effect.target)}${effect.pseudoElement || ''}|${p.replace(/[A-Z]/g, (l) => `-${l.toLowerCase()}`)}`));
    // Los adornos que entran y se van solos (pétalos del arco, estrellas) terminan antes de comparar.
    const pasajeras = () => document.getAnimations().some((x) => x.playState === 'running' && Number.isFinite(x.effect.getComputedTiming().endTime));
    for (let i = 0; i < 24 && pasajeras(); i++) await cuadro(250);
    const uno = leer(); await cuadro(400);
    const dos = leer();
    if (!await MacaCarga.completos()) return ['la hoja completa no cargó'];
    await cuadro(400);
    const tres = leer(); // Antes de animadas(): una transición que arrancó la hoja no debe pasar por algo que se mueve solo.
    const propios = new Set([...cambios(uno, dos), ...animadas()]);
    const sigue = (c) => elementos[parseInt(c, 10)]?.isConnected !== false;
    return cambios(dos, tres).filter((c) => !propios.has(c) && sigue(c)).map((c) => {
      const [k, p] = c.split('|'), el = elementos[parseInt(k, 10)];
      return `${el ? `${el.localName}${el.id ? `#${el.id}` : ''}${el.classList.length ? `.${[...el.classList].join('.')}` : ''}${k.replace(/^\d+/, '')}` : k} → ${p}`;
    });
  };
  // Lo que la página guarda sola en la primera visita: index.html no lo toma por preferencia y el reposo no debe cambiar.
  const MARCAS = `try { localStorage.setItem('maca_landing_music_welcome_gear_v2', '1'); localStorage.setItem('maca_landing_music_track_v1', 'petals-on-glass'); } catch {}`;
  const revisar = [[320, 568, 'dia'], [360, 780, 'dia', true], [360, 780, 'noche'], [768, 1024, 'atardecer'], [1100, 760, 'madrugada'], [1440, 900, 'dia'], [740, 360, 'dia'], [360, 9000, 'dia'], [1920, 5000, 'atardecer'], [412, 823, 'noche', false, true]]
    .map(([ancho, alto, luz, quieta, regreso]) => ({ ancho, alto, luz, quieta, regreso, antes: regreso ? MARCAS : '' }));
  const cambios = await enTandas(revisar, 3, (caso) => abrir(caso, async ({ cdp, ir }) => {
    await ir(4500); // La entrada y el aro que invita a Ajustes ya terminaron.
    const { result, exceptionDetails } = await cdp('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(${revision})(${crearCuenta}, ${ACOMODO})` });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  }));
  cambios.forEach((lista, i) => {
    const { ancho, alto, luz, quieta, regreso } = revisar[i];
    if (lista.length) codigo = 1;
    console.log(`${lista.length ? 'FAIL' : 'PASS'}: ${ancho} × ${alto} px, ${luz}${quieta ? ', sin movimiento' : ''}${regreso ? ', de regreso' : ''}: ${lista.length} estilos cambian al llegar la hoja completa.${lista.slice(0, 12).map((x) => `\n    ${x}`).join('')}`);
  });
  if (codigo) console.error('No se escribió index.html: el paquete sigue sin empaquetar.');
  else await writeFile(path.join(raiz, 'index.html'), pagina);
  if (!codigo) console.log(`index.html ${kb(original.length)} → ${kb(pagina.length)}, ${listos.size + 1} archivos en ${SALIDA}/.`);
} finally {
  await mandar('Browser.close').catch(() => {});
  enchufe.close();
  proceso.kill();
  servidor.close();
  await espera(500);
  await rm(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }).catch(() => {});
}
process.exit(codigo);
