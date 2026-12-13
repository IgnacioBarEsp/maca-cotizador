// Pruebas del Blog (L-08): node --test landing/qa-blog.mjs
// No abre navegador: prueba qué entradas de blog.json se ven hoy, el HTML que sale y que blog.json sea válido.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const blog = require(path.join(aqui, 'blog.js'));

const HOY = '2026-12-13';
const base = (extra) => ({ id: 'x', tipo: 'aviso', titulo: 'Título', fecha: '2026-12-10', ...extra });
const ver = (entradas, opc = {}) => blog.preparar({ entradas }, { hoy: HOY, ...opc });

test('hoy se calcula con la hora de Zamora, no con la del aparato', () => {
  // 14 dic 03:00 UTC = 13 dic 21:00 en Zamora.
  assert.equal(blog.hoyZamora(new Date('2026-12-14T03:00:00Z')), '2026-12-13');
  assert.equal(blog.hoyZamora(new Date('2026-12-14T06:30:00Z')), '2026-12-14');
});

test('vigencia: lo programado no se ve antes de "desde" y lo vencido se quita solo', () => {
  const r = ver([
    base({ id: 'futuro', desde: '2026-12-14' }),
    base({ id: 'vencido', hasta: '2026-12-12' }),
    base({ id: 'ultimo-dia', hasta: '2026-12-13' }),
    base({ id: 'hoy-empieza', desde: '2026-12-13' }),
  ]);
  assert.deepEqual(r.novedades.map((e) => e.id).sort(), ['hoy-empieza', 'ultimo-dia']);
  assert.equal(blog.vigencia(r.novedades.find((e) => e.id === 'ultimo-dia'), HOY), 'Último día: hoy');
  assert.equal(blog.vigencia({ hasta: '2026-12-24' }, HOY), 'Hasta el 24 de diciembre');
  assert.equal(blog.vigencia({ hasta: '2027-01-06' }, HOY), 'Hasta el 6 de enero de 2027');
});

test('los ejemplos solo se ven en la vista previa', () => {
  const e = [base({ id: 'ej', ejemplo: true })];
  assert.equal(ver(e).novedades.length, 0);
  assert.equal(ver(e, { ejemplos: true }).novedades.length, 1);
});

test('orden: fijadas primero, luego la más nueva', () => {
  const r = ver([
    base({ id: 'vieja', fecha: '2026-12-01' }),
    base({ id: 'nueva', fecha: '2026-12-12' }),
    base({ id: 'fija', fecha: '2026-11-01', fijado: true }),
  ]);
  assert.deepEqual(r.novedades.map((e) => e.id), ['fija', 'nueva', 'vieja']);
});

test('entradas inválidas se descartan con su motivo y nunca se muestran a medias', () => {
  const r = ver([
    base({ id: 'Mayusculas' }),
    base({ id: 'tipo-raro', tipo: 'noticia' }),
    base({ id: 'sin-titulo', titulo: '  ' }),
    base({ id: 'fecha-mala', fecha: '2026-02-30' }),
    base({ id: 'promo-sin-fin', tipo: 'promo' }),
    base({ id: 'cartel-sin-foto', tipo: 'cartel' }),
    base({ id: 'foto-ajena', imagen: 'https://otro.sitio/x.jpg', alt: 'x' }),
    base({ id: 'foto-sin-alt', imagen: 'assets/fotos/maca-ig/blog/a.webp' }),
    base({ id: 'subir-carpeta', imagen: 'assets/fotos/maca-ig/blog/../a.webp', alt: 'x' }),
    base({ id: 'enlace-js', enlace: { url: 'javascript:alert(1)' } }),
    base({ id: 'enlace-http', enlace: { url: 'http://maca.mx' } }),
    base({ id: 'destacada-ajena', tipo: 'destacada', url: 'https://ejemplo.com/p/1' }),
    base({ id: 'al-reves', desde: '2026-12-20', hasta: '2026-12-01' }),
    base({ id: 'ok' }),
    base({ id: 'ok' }),
    base({ id: 'svg-real', imagen: 'assets/blog-ejemplos/cartel-ejemplo.svg', alt: 'x' }),
  ]);
  assert.deepEqual(r.novedades.map((e) => e.id), ['ok']);
  assert.equal(r.descartadas.length, 15);
  for (const d of r.descartadas) assert.ok(d.motivo, `sin motivo: ${d.id}`);
  assert.equal(r.descartadas.find((d) => d.id === 'ok').motivo, 'id repetido');
});

test('una publicación destacada reconoce su red y va aparte de los avisos', () => {
  const r = ver([
    base({ id: 'ig', tipo: 'destacada', url: 'https://www.instagram.com/p/abc/' }),
    base({ id: 'fb', tipo: 'destacada', url: 'https://www.facebook.com/permalink.php?story_fbid=1' }),
    base({ id: 'tt', tipo: 'destacada', url: 'https://www.tiktok.com/@maca/video/1' }),
    base({ id: 'aviso' }),
  ]);
  assert.deepEqual(r.destacadas.map((e) => e.red).sort(), ['facebook', 'instagram', 'tiktok']);
  assert.deepEqual(r.novedades.map((e) => e.id), ['aviso']);
});

test('filtros: solo los tipos que tienen algo, y ninguno con un solo tipo', () => {
  assert.deepEqual(blog.filtros(ver([base({ id: 'a' }), base({ id: 'b' })])), []);
  const r = ver([base({ id: 'a' }), base({ id: 'p', tipo: 'promo', hasta: '2026-12-20' })]);
  assert.deepEqual(blog.filtros(r), ['aviso', 'promo']);
});

test('el HTML escapa lo que escriben ellas y abre fuera con noopener', () => {
  const r = ver([
    base({ id: 'xss', titulo: '<img src=x onerror=alert(1)>', texto: '"comillas" & <b>' }),
    base({ id: 'ig', tipo: 'destacada', url: 'https://www.instagram.com/p/abc/' }),
    base({ id: 'p', tipo: 'promo', hasta: '2026-12-20' }),
  ]);
  const html = blog.cuerpoHtml(r, { waUrl: (m) => `https://wa.me/523512035945?text=${encodeURIComponent(m)}` });
  assert.ok(!html.includes('<img src=x'));
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(html.includes('&quot;comillas&quot; &amp; &lt;b&gt;'));
  for (const a of html.match(/<a [^>]*target="_blank"[^>]*>/g)) assert.match(a, /rel="noopener noreferrer"/);
  assert.match(html, /Ver en Instagram/);
  assert.match(html, /Pedir por WhatsApp/);
  // Sin incrustaciones de terceros.
  assert.ok(!/<iframe|instagram-media|embed\.js/.test(html));
});

test('una promoción de ejemplo no ofrece WhatsApp (nadie pide algo que no existe)', () => {
  const r = ver([base({ id: 'p', tipo: 'promo', hasta: '2026-12-20', ejemplo: true })], { ejemplos: true });
  const html = blog.cuerpoHtml(r, { waUrl: () => 'https://wa.me/1' });
  assert.ok(!html.includes('Pedir por WhatsApp'));
  assert.match(html, /Ejemplo/);
});

test('sin entradas: lo dice y deja las redes', () => {
  const html = blog.cuerpoHtml(ver([]), { redes: [{ nombre: 'Instagram', url: 'https://www.instagram.com/maca_dtallitos/' }] });
  assert.match(html, /no hay avisos ni promociones/);
  assert.match(html, /Instagram/);
});

test('vista previa por la dirección', () => {
  assert.deepEqual(blog.opcionesDeUrl('?vista-blog=ejemplos&vista-blog-hoy=2026-12-24'), { ejemplos: true, revisar: false, hoy: '2026-12-24' });
  assert.deepEqual(blog.opcionesDeUrl('?vista-blog-hoy=mañana'), { ejemplos: false, revisar: false, hoy: undefined });
});

test('cargar: sin respuesta a tiempo o con error, devuelve null sin romper', async () => {
  assert.equal(await blog.cargar(async () => ({ ok: false })), null);
  assert.equal(await blog.cargar(async () => { throw new Error('red'); }), null);
  const lento = (_u, o) => new Promise((_r, rej) => o.signal.addEventListener('abort', () => rej(new Error('abort'))));
  assert.equal(await blog.cargar(lento, 20), null);
});

test('blog.json: todas las entradas son válidas y lo público hoy no incluye ejemplos', async () => {
  const datos = JSON.parse(await readFile(path.join(aqui, 'blog.json'), 'utf8'));
  assert.ok(Array.isArray(datos.como_se_usa) && datos.como_se_usa.length > 0, 'faltan las instrucciones para MACA');
  const todo = blog.preparar(datos, { hoy: HOY, ejemplos: true });
  assert.deepEqual(todo.descartadas, []);
  const publico = blog.preparar(datos, { hoy: HOY });
  assert.ok(publico.novedades.concat(publico.destacadas).every((e) => !e.ejemplo));
  // Las publicaciones destacadas de fábrica son las reales de publicaciones.json (nada inventado).
  const reales = new Set(JSON.parse(await readFile(path.join(aqui, 'publicaciones.json'), 'utf8')).publicaciones.map((p) => p.url));
  for (const e of publico.destacadas) assert.ok(reales.has(e.url), `destacada que no está en publicaciones.json: ${e.id}`);
  // Los ejemplos se llaman ejemplo en el título, para que nadie los confunda con un aviso real.
  for (const e of todo.novedades.filter((x) => x.ejemplo)) assert.match(e.titulo, /^Ejemplo/);
});

test('una fecha futura sin "desde" espera a su día', () => {
  assert.equal(ver([base({ fecha: '2026-12-20' })]).novedades.length, 0);
  assert.equal(ver([base({ fecha: '2026-12-13' })]).novedades.length, 1);
});

test('?vista-blog=revisar: muestra ejemplos y dice qué no se ve y por qué, o el error del archivo', async () => {
  assert.deepEqual(blog.opcionesDeUrl('?vista-blog=revisar'), { ejemplos: true, revisar: true, hoy: undefined });
  const estado = ver([base({ id: 'bien' }), base({ id: 'Mal Id' })]);
  const html = blog.revisionHtml(estado, '');
  assert.match(html, /1 entrada no se muestra/);
  assert.match(html, /Mal Id/);
  assert.match(blog.revisionHtml(ver([base()]), ''), /Todo bien/);
  const roto = await blog.traer(async () => ({ ok: true, text: async () => '{"entradas": [ {"id": "a",}, ] }' }));
  assert.equal(roto.datos, null);
  assert.match(roto.error, /error de escritura/);
  assert.match(blog.revisionHtml(ver([]), '<b>x</b>'), /&lt;b&gt;x/);
});

test('el Blog conserva los accesos rápidos de Redes (pagos, políticas, mapa)', () => {
  const html = blog.vistaHtml({ redes: [{ nombre: 'Instagram', url: 'https://www.instagram.com/x', ico: '<svg></svg>' }], mapa: 'https://maps.app.goo.gl/x' });
  for (const sel of ['data-focus-target="#pagos-liquidacion"', 'data-focus-target="#politicas-oficiales"', 'data-switch-view="resenas"', 'Visítanos', 'red-historia']) {
    assert.ok(html.includes(sel), sel);
  }
  assert.ok(!blog.vistaHtml({}).includes('highlights-rail'));
  // El título de cada tarjeta va antes de su línea de tipo y fecha.
  const tarjetas = blog.cuerpoHtml(ver([base({ fijado: true })]));
  assert.ok(tarjetas.indexOf('blog-titulo') < tarjetas.indexOf('blog-kicker'));
});
