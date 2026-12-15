// Auditoría del aspecto general: captura las pantallas principales de la app web con datos de fixture (D-031), en Edge.
// Modo Día, 360 × 800 (3 también al 200 % de texto, 2 en escritorio 1280 × 800). No cambia código de producto.
// Uso: node scripts/capturar-aspecto.mjs [carpeta-de-salida]
//   MACA_PLAYWRIGHT_MODULE  Playwright sin node_modules (ruta a index.mjs)
//   MACA_EDGE_BINARY        Edge (por omisión, el de Program Files (x86))
//   MACA_ASPECTO_WEB / MACA_ASPECTO_REAL_WEB  carpetas ya exportadas (fixture y app real), para no volver a compilar
// Puerto aleatorio (nunca el 8090). Genera las capturas NN-pantalla[-200|-escritorio].png y indice.md.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { scaleEveryText, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture, skipWelcome } from './web-route-fixture.mjs';

const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const app = resolve(import.meta.dirname, '..');
const out = resolve(process.argv[2] ?? join(import.meta.dirname, '../../../docs/residencia/ux/propuestas/aspecto-general/capturas'));

// El mismo taller ficticio de test-order-detail.mjs: cuatro pedidos y cinco pagos, más lo que siembra ?presupuesto.
async function customize(project) {
  const path = join(project, 'scripts/fixtures/settings-routes.tsx');
  const fixture = await readFile(path, 'utf8');
  const source = await readFile(join(import.meta.dirname, 'test-order-detail.mjs'), 'utf8');
  const start = source.indexOf('const orders = `') + 'const orders = `'.length;
  const orders = source.slice(start, source.indexOf('}`;', start) + 1);
  const from = fixture.indexOf('  const orderData = {');
  const end = fixture.indexOf('\n  return { catalog,', from);
  assert(from > 0 && end > from && orders.includes('target-order'));
  await writeFile(path, (fixture.slice(0, from) + orders + fixture.slice(end))
    .replace('import { SyncEngine }', 'import { META, SyncEngine }')
    .replace('import type { Fields }', 'import { ORDERS_CAPABILITY, type Fields }')
    // Lote 1, V1: like test-order-detail.mjs, a write reloads the orders and payments, so the balance on screen is
    // the one in the store (sin esto, «Pago anotado» quedaba con el saldo de antes en la toma 234).
    .replace('...current, catalog, quoteData', '...current, catalog, quoteData, orderData')
    .replace('        const result = await action(deps);', '        const result = await action(deps);\n        await fakePush();\n        const orderData = readOrders(await store.listRecords());')
    // Lote 1, veredicto de Fable (E3): with an account and network the app sends the outbox and counts what is left. The
    // fixture did neither (its count was a fixed 1 and nothing was sent), so the order said «Por guardar» while Ajustes
    // said «Guardado». Now a write is «sent» when the page is online, and the count is the real outbox.
    .replace('        setPending(1);\n        return result;', '        setPending((await store.listPending()).length);\n        return result;')
    .replace('    sync: async () => true,', '    sync: async () => { await fakePush(); setPending((await store.listPending()).length); const orderData = readOrders(await store.listRecords()); setData((current) => current && { ...current, ...(current.orderData && { orderData }) }); return true; },')
    // …and the session carries its author, as useSession does, so what she wrote says «tú» and not «tu socia».
    .replace('session: { ...session, dataScope },', 'session: { ...session, dataScope, author: deps.author },')
    // Lote 1 (Astra M14): like useSession, losing or getting back the network redraws the open screen, so «Guardado y
    // avisos» changes in front of her instead of only after she goes back to Ajustes.
    .replace('  const [pending, setPending] = useState(0);', "  const [pending, setPending] = useState(0);\n  const [, setNetwork] = useState(0);\n  useEffect(() => { const redraw = () => setNetwork((n) => n + 1); addEventListener('offline', redraw); addEventListener('online', redraw); return () => { removeEventListener('offline', redraw); removeEventListener('online', redraw); }; }, []);")
    // Lote 1, V14: ids that repeat on every fresh page, so the same order keeps the same drawing between takes.
    .replace('const newId = () => crypto.randomUUID();', "let fixtureIds = 0;\nconst newId = () => keepsRecords ? crypto.randomUUID() : '00000000-0000-4000-8000-' + String(++fixtureIds).padStart(12, '0');\n"
      + 'let fakeSeq = 1000;\nlet fakePulls = 0;\n'
      + 'async function fakePush() {\n'
      + '  if (!SELF || !navigator.onLine) return;\n'
      // R2 de Fable, punto 1: como el motor (engine.ts, META.lastPullAt), cada pasada completa con red mueve la hora de «Guardado · hora»; aquí avanza un minuto por pasada para que la captura lo demuestre.
      + '  lastPull.set(new Date(Date.parse(FIXTURE_LAST_PULL) + (++fakePulls) * 60000).toISOString());\n'
      + '  const sent = await store.listPending();\n'
      + '  if (!sent.length) return;\n'
      + '  const records = [];\n'
      + '  for (const entry of sent) { const record = await store.getRecord(entry.op.entity, entry.op.entityId); if (record) records.push({ ...record, seq: ++fakeSeq }); }\n'
      + '  await store.applyPushResults({ removeOpIds: sent.map((entry) => entry.op.opId), records, conflicts: [], failed: [] });\n'
      + '}'));
}

const index = [];
let folder;
let server;
let browser;
try {
  await mkdir(out, { recursive: true });
  let web = process.env.MACA_ASPECTO_WEB && resolve(process.env.MACA_ASPECTO_WEB);
  if (!web) {
    folder = await mkdtemp(join(await realpath(tmpdir()), 'maca-aspecto-'));
    web = await buildRouteFixture(folder, { fixture: 'settings-routes', wrapper: 'SettingsFixture', customize });
  }
  server = await serveRouteFixture(web);
  const url = `http://127.0.0.1:${server.address().port}/?presupuesto`;
  browser = await chromium.launch({ executablePath: edge, headless: true });

  // `query` elige las banderas de la fixture (?avisos, ?cuenta=admin, ?tutorial…); `scale` agranda para los acercamientos;
  // `motion` deja correr las animaciones; `slowImages` retrasa las imágenes para cazar el esqueleto.
  async function open(viewport, large = false, { query = '?presupuesto', scale = 1, motion = false, slowImages = false } = {}) {
    const context = await browser.newContext({ viewport, colorScheme: 'light', reducedMotion: motion ? 'no-preference' : 'reduce', deviceScaleFactor: scale,
      ...(viewport.width < 600 ? { hasTouch: true, isMobile: true } : {}) });
    if (large) await scaleEveryText(context);
    await context.route(/^https?:/, (route) => route.request().url().startsWith(`http://127.0.0.1:${server.address().port}/`) ? route.continue() : route.abort());
    if (slowImages) await context.route(/\/assets\/.*\.(png|webp|jpe?g)/, async (route) => { await new Promise((done) => setTimeout(done, 6000)); await route.fallback(); });
    const page = await context.newPage();
    page.setDefaultTimeout(15_000);
    // V9: the clock starts at the same date but keeps running, so Date.now advances and the 600 ms guards of
    // SettingsScreen (settling, discardedAt) expire; a fixed time ignored «Descartar cambios» forever.
    await page.clock.install({ time: new Date('2026-11-30T18:00:00Z') });
    await page.clock.resume();
    await page.goto(`http://127.0.0.1:${server.address().port}/${query}`);
    if (!slowImages) await page.getByRole('tab', { name: 'Cotizar', exact: true }).waitFor({ timeout: 40_000 });
    return page;
  }
  const settle = (page) => page.waitForTimeout(1000);
  const shot = async (page, name, description) => {
    await settle(page);
    await page.screenshot({ path: join(out, name + '.png') });
    index.push(`- \`${name}.png\`: ${description}`);
  };
  const tab = (page, name) => page.getByRole('tab', { name, exact: true }).click();
  const press = (page, name, exact = false) => page.getByRole('button', { name, exact }).first().click();
  const back = async (page) => { await page.evaluate(() => globalThis.backFixture()); await settle(page); };
  const large = async (page, name, description) => {
    await setTextSize(page, 200);
    await shot(page, name + '-200', description + ', con el texto al 200 %');
    await setTextSize(page, 100);
  };

  let realPath = process.env.MACA_ASPECTO_REAL_WEB && resolve(process.env.MACA_ASPECTO_REAL_WEB);
  // La app real, exportada con una llave de Firebase ficticia: el acceso responde a lo que simulamos con page.route.
  const realWeb = async () => {
    if (!realPath) {
      folder ??= await mkdtemp(join(await realpath(tmpdir()), 'maca-aspecto-'));
      realPath = join(folder, 'real');
      await promisify(execFile)(process.execPath, [join(app, 'node_modules/expo/bin/cli'), 'export', '--platform', 'web', '--output-dir', realPath],
        { cwd: app, windowsHide: true, maxBuffer: 1 << 26, env: { ...process.env, EXPO_NO_TELEMETRY: '1', EXPO_PUBLIC_FIREBASE_API_KEY: 'ficticia' } });
    }
    return realPath;
  };
  const solo = process.env.MACA_ASPECTO_SOLO?.split(',');
  const partsDir = join(out, '..', 'partes');
  const coverFile = (name) => join(partsDir, name + '.json');
  const saveSlice = async (name, from) => {
    await mkdir(partsDir, { recursive: true });
    await writeFile(coverFile(name), JSON.stringify({ index: index.slice(from[0]), missing: missing.slice(from[1]), failures: failures.slice(from[2]) }, null, 1));
  };
  const current = { part: 'base' };
  const failures = [];
  const missing = [];
  const attempt = async (name, work) => {
    try { await work(); } catch (error) { failures.push(`${current.part}/${name}: ${String(error.message).split('\n').find((line) => line.trim())}`); }
  };
  const frame = async (page, name, description) => { await page.screenshot({ path: join(out, name + '.png') }); index.push(`- \`${name}.png\`: ${description}`); };
  const zoom = async (page, name, description, target) => {
    await settle(page);
    const box = 'boundingBox' in target ? await target.boundingBox() : target;
    assert(box, 'sin caja para ' + name);
    const x = Math.max(0, box.x - 6);
    const y = Math.max(0, box.y - 6);
    await page.screenshot({ path: join(out, name + '.png'), clip: { x, y, width: Math.min(box.width + 12, 360 - x), height: Math.min(box.height + 12, 800 - y) } });
    index.push(`- \`${name}.png\`: ${description}`);
  };
  const leave = async (page) => { const b = page.getByRole('button', { name: /^(Regresar|Volver)/ }).first(); if (await b.count()) await b.click(); await settle(page); };
  const phone = { width: 360, height: 800 };
  const base = async () => {
  const page = await open({ width: 360, height: 800 }, true);
  // 01 Inicio (Cotizar).
  await shot(page, '01-inicio', 'Inicio: «¿Qué cotizamos hoy?» con las tres maneras de cotizar');
  await large(page, '01-inicio', 'Inicio');
  // 02-03 Cotizaciones.
  await press(page, 'Ver cotizaciones');
  await shot(page, '02-cotizaciones-lista', 'Lista de cotizaciones (una aceptada, una borrador)');
  await page.getByRole('button', { name: /^Ver cotización|^Cotización|Ramo Luna|Cotización de prueba/ }).first().click();
  await shot(page, '03-cotizaciones-detalle', 'Detalle de una cotización');
  await back(page);
  await back(page);
  // 04 Cotizar: armar una desde un ramo.
  await tab(page, 'Cotizar');
  await press(page, 'Desde un ramo');
  await page.getByRole('button', { name: /^Ramo Luna/ }).first().click();
  await shot(page, '04-cotizar-armar', 'Cotizar: una cotización armada desde un ramo');
  await back(page);
  await back(page);
  // 05-06 Pedidos.
  await tab(page, 'Pedidos');
  await shot(page, '05-pedidos-lista', 'Lista de pedidos de hoy');
  await page.getByRole('button', { name: /^Ver pedido D1-0002, / }).click();
  await shot(page, '06-pedidos-detalle', 'Detalle de un pedido con sus pagos');
  await large(page, '06-pedidos-detalle', 'Detalle de un pedido');
  await back(page);
  // 07-08 Clientas.
  await tab(page, 'Clientes');
  await shot(page, '07-clientas-lista', 'Lista de clientas');
  await page.getByRole('button', { name: /^Florista ficticia/ }).click();
  await shot(page, '08-clientas-ficha', 'Ficha de una clienta');
  await back(page);
  // 09-11 Precios, Ajustes, Ayuda.
  await tab(page, 'Ajustes');
  await shot(page, '10-ajustes', 'Ajustes: lista de secciones');
  await large(page, '10-ajustes', 'Ajustes');
  await page.getByRole('button', { name: /^Precios y descuentos/ }).click();
  await shot(page, '09-precios', 'Precios y descuentos');
  await back(page);
  await press(page, 'Ayuda', true);
  await shot(page, '11-ayuda', 'Ayuda');
  await page.context().close();

  // 12 Bienvenida: la app real (sin la fixture), en un navegador nuevo y sin cuenta.
  const real = await realWeb();
  const realServer = await serveRouteFixture(real);
  try {
    const context = await browser.newContext({ viewport: { width: 360, height: 800 }, colorScheme: 'light', reducedMotion: 'reduce', hasTouch: true, isMobile: true });
    const welcome = await context.newPage();
    await welcome.goto(`http://127.0.0.1:${realServer.address().port}/`);
    await welcome.getByText('Bienvenida a MACA').waitFor({ timeout: 40_000 });
    await shot(welcome, '12-bienvenida', 'Bienvenida de la primera vez (app real, sin cuenta)');
    await context.close();
  } finally {
    realServer.close();
  }

  // Escritorio, 1280 × 800.
  const desk = await open({ width: 1280, height: 800 });
  await shot(desk, '01-inicio-escritorio', 'Inicio, en escritorio 1280 × 800');
  await tab(desk, 'Pedidos');
  await shot(desk, '05-pedidos-lista-escritorio', 'Lista de pedidos, en escritorio 1280 × 800');
  await desk.context().close();


  // ====== Ampliación: cada aspecto de la app (grupos vacio, carga, aviso, imagen, dock, mov, oscuro) ======

  // -- Vacíos: la app real, navegador nuevo y sin datos.
  const emptyServer = await serveRouteFixture(real);
  const emptyContext = await browser.newContext({ viewport: phone, colorScheme: 'light', reducedMotion: 'reduce', hasTouch: true, isMobile: true });
  const empty = await emptyContext.newPage();
  empty.setDefaultTimeout(15_000);
  await empty.goto(`http://127.0.0.1:${emptyServer.address().port}/`);
  await skipWelcome(empty);
  await empty.getByRole('tab', { name: 'Cotizar', exact: true }).waitFor({ timeout: 40_000 });
  await attempt('18', () => shot(empty, '18-vacio-cotizar', 'Cotizar sin ramos ni cotizaciones, con el aviso de primer uso «Empieza por tu Catálogo»'));
  await attempt('19', async () => { await press(empty, 'Entendido', true); await shot(empty, '19-vacio-cotizar-sin-aviso', 'Cotizar sin datos, ya sin el aviso de primer uso'); });
  await attempt('20', async () => { await tab(empty, 'Catálogo'); await shot(empty, '20-vacio-catalogo-ramos', 'Catálogo, pestaña Ramos, vacío'); });
  await attempt('21', async () => { await tab(empty, 'Insumos'); await shot(empty, '21-vacio-catalogo-insumos', 'Catálogo, pestaña Insumos, vacío'); });
  await attempt('22', async () => { await tab(empty, 'Pedidos'); await shot(empty, '22-vacio-pedidos', 'Pedidos sin pedidos de hoy'); });
  await attempt('23', async () => { await tab(empty, 'Clientes'); await shot(empty, '23-vacio-clientas', 'Clientas sin ninguna clienta'); });
  await attempt('24', async () => { await tab(empty, 'Cotizar'); await press(empty, 'Ver cotizaciones'); await shot(empty, '24-vacio-cotizaciones', 'Lista de cotizaciones vacía'); await leave(empty); });
  await attempt('25', async () => { await tab(empty, 'Cotizar'); await press(empty, 'Desde un ramo'); await shot(empty, '25-vacio-desde-un-ramo', 'Cotizar › Desde un ramo, sin ramos'); await leave(empty); });
  await attempt('26', async () => { await tab(empty, 'Cotizar'); await press(empty, 'Por presupuesto'); await shot(empty, '26-vacio-por-presupuesto', 'Cotizar › Por presupuesto, sin ramos'); await leave(empty); });
  missing.push('- Precios vacíos: no existe. «Precios y descuentos» siempre trae los tres precios de la semilla (al 100 %, 69 % y 67 %).');
  await emptyContext.close();

  // -- Carga.
  await attempt('27', async () => {
    const context = await browser.newContext({ viewport: phone, colorScheme: 'light', hasTouch: true, isMobile: true });
    await context.route(/\.js(\?|$)/, async (route) => { await new Promise((done) => setTimeout(done, 5000)); await route.fallback(); });
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${emptyServer.address().port}/`, { waitUntil: 'commit' });
    await page.waitForTimeout(1500);
    await frame(page, '27-carga-codigo-lento', 'Primera carga con el código lento: pantalla en blanco antes de que arranque la app');
    await context.close();
  });
  const slow = await open(phone, false, { slowImages: true });
  await attempt('29', async () => { await slow.getByRole('tab', { name: 'Cotizar', exact: true }).waitFor(); await slow.waitForTimeout(1500); await frame(slow, '29-carga-imagenes-lentas-cotizar', 'Cotizar con las imágenes tardando (6 s): lo que se ve mientras llegan'); });
  await attempt('30', async () => { await tab(slow, 'Catálogo'); await slow.waitForTimeout(1200); await frame(slow, '30-carga-imagenes-lentas-catalogo', 'Catálogo con las imágenes tardando'); });
  await attempt('31', async () => { await slow.waitForTimeout(3500); await frame(slow, '31-carga-imagenes-lentas-pulso', 'Catálogo, 5 s después, con la espera larga (el esqueleto empieza a pulsar)'); });
  await slow.context().close();
  missing.push('- Esqueletos de lista o pantalla: no existe. Solo hay esqueleto en las fotos (kit.tsx, SkeletonBlock); una pantalla que carga se ve en blanco o con «Abriendo MACA…».');
  missing.push('- Spinner: solo en los botones que guardan (kit.tsx, ActivityIndicator); no hay spinner de pantalla.');

  // -- Avisos, errores, ventanas, menús y hojas.
  const warn = await open(phone, false, { query: '?avisos' });
  await attempt('32', async () => { await tab(warn, 'Ajustes'); await press(warn, 'Guardado y avisos'); await shot(warn, '32-aviso-guardado-y-avisos', 'Ajustes › Guardado y avisos con cambios que la cuenta rechazó'); });
  await attempt('33', async () => { await tab(warn, 'Catálogo'); await shot(warn, '33-aviso-catalogo-con-avisos', 'Catálogo con cambios rechazados'); });
  await warn.context().close();
  const account = await open(phone, false, { query: '?cuenta=admin&recuperado&apartado' });
  await attempt('34', async () => { await tab(account, 'Ajustes'); await shot(account, '34-aviso-ajustes-cuenta-vinculada', 'Ajustes con una cuenta vinculada y una solicitud esperando'); });
  await attempt('35', async () => { await press(account, 'Cuenta'); await shot(account, '35-aviso-cuenta-recuperado-apartado', 'Cuenta: «Se perdió al restaurar tu cuenta» y trabajo de otra cuenta apartado'); });
  await attempt('36', async () => { await account.context().setOffline(true); await account.evaluate(() => window.dispatchEvent(new Event('offline'))); await leave(account); await press(account, 'Guardado y avisos'); await shot(account, '36-aviso-sin-conexion', 'Guardado y avisos con el navegador sin conexión'); await account.context().setOffline(false); });
  await account.context().close();
  missing.push('- Aviso global de «sin conexión»: no existe. La app trabaja guardando en el teléfono; solo «Cambiar contraseña» dice «Sin conexión».');
  missing.push('- Toast flotante: no existe. Los avisos son franjas dentro de la pantalla (Notice), y «Deshacer» es una línea (UndoLine) o un botón de texto.');

  const rich = await open(phone);
  await attempt('37', async () => { await tab(rich, 'Catálogo'); await rich.getByRole('button', { name: /^Ramo Luna/ }).click(); await shot(rich, '37-confirmacion-ramo-luna', 'Pantalla de un ramo, antes de abrir el menú'); });
  await attempt('38', async () => { await press(rich, 'Ofrecer o borrar el ramo'); await shot(rich, '38-menu-ofrecer-o-borrar', 'Menú ⋮ del ramo (ConfirmWindow)'); });
  await attempt('39', async () => { await rich.getByRole('button', { name: /^Borrar ramo/ }).click(); await shot(rich, '39-confirmacion-borrar-ramo', 'Ventana «¿Borrar el ramo?» (ConfirmWindow, acción de borrar)'); await rich.keyboard.press('Escape'); await settle(rich); });
  await attempt('40', async () => {
    await rich.getByRole('button', { name: /^(Más|Aumentar|Sumar|Agregar uno)/ }).first().click();
    await rich.evaluate(() => globalThis.backFixture());
    await shot(rich, '40-confirmacion-salir-sin-guardar', 'Ventana «¿Salir sin guardar los cambios?» con «Descartar cambios»');
    await press(rich, 'Descartar cambios');
  });
  await attempt('41', async () => { await tab(rich, 'Clientes'); await press(rich, 'Agregar clienta'); await shot(rich, '41-hoja-agregar-clienta', 'Hoja «Agregar clienta»'); await rich.keyboard.press('Escape'); });
  await attempt('42', async () => { await tab(rich, 'Pedidos'); await rich.getByRole('button', { name: /^Ver pedido D1-0002, / }).click(); await press(rich, 'Anotar pago', true); await shot(rich, '42-hoja-anotar-pago', 'Hoja «Anotar pago» del pedido'); await rich.keyboard.press('Escape'); });
  await rich.context().close();
  // -- Imágenes y dibujos, con acercamiento (la pantalla a 3x).
  const near = await open(phone, false, { scale: 3 });
  await attempt('46', () => zoom(near, '46-imagen-cotizar-desde-un-ramo', 'Acercamiento: tarjeta «Desde un ramo» de Cotizar', near.getByRole('button', { name: /^Desde un ramo/ })));
  await attempt('47', () => zoom(near, '47-imagen-cotizar-por-presupuesto', 'Acercamiento: tarjeta «Por presupuesto» de Cotizar', near.getByRole('button', { name: /^Por presupuesto/ })));
  await attempt('48', () => zoom(near, '48-imagen-cotizar-ramo-especial', 'Acercamiento: tarjeta «Ramo especial» de Cotizar', near.getByRole('button', { name: /^Ramo especial/ })));
  await attempt('49', () => zoom(near, '49-imagen-cotizar-encabezado-mono', 'Acercamiento: encabezado de Cotizar con su moño separador', { x: 0, y: 40, width: 360, height: 130 }));
  await attempt('50', async () => { await tab(near, 'Pedidos'); await near.getByRole('button', { name: /^Ver pedido D1-0002, / }).click(); await zoom(near, '50-imagen-pedido-ilustracion', 'Acercamiento: ilustración del ramo en el detalle de un pedido', { x: 264, y: 70, width: 90, height: 80 }); });
  await attempt('51', async () => { await near.evaluate(() => globalThis.backFixture()); await tab(near, 'Catálogo'); await zoom(near, '51-imagen-catalogo-lista', 'Acercamiento: filas del catálogo con su ilustración', { x: 0, y: 100, width: 360, height: 220 }); });
  await attempt('52', async () => { await tab(near, 'Ajustes'); await press(near, 'Ayuda', true); await zoom(near, '52-imagen-mono-separador', 'Acercamiento: moño que separa el título (Ayuda)', { x: 0, y: 115, width: 360, height: 40 }); });
  // Dock: cada pestaña activa y un acercamiento.
  for (const [number, name] of [['53', 'Cotizar'], ['54', 'Pedidos'], ['55', 'Clientes'], ['56', 'Catálogo'], ['57', 'Ajustes']]) {
    await attempt(number, async () => {
      await tab(near, name);
      await zoom(near, `${number}-dock-${name.toLowerCase().replace('á', 'a')}-activa`, `Barra inferior con «${name}» activa`, { x: 0, y: 730, width: 360, height: 70 });
    });
  }
  await attempt('58', () => zoom(near, '58-dock-acercamiento-ajustes', 'Acercamiento: la pestaña activa «Ajustes» (ícono, subrayado y texto)', near.getByRole('tab', { name: 'Ajustes', exact: true })));
  await near.context().close();
  // Logo de la bienvenida (app real).
  await attempt('59', async () => {
    const context = await browser.newContext({ viewport: phone, colorScheme: 'light', reducedMotion: 'reduce', deviceScaleFactor: 3, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${emptyServer.address().port}/`);
    await page.getByText('Bienvenida a MACA').waitFor({ timeout: 40_000 });
    await zoom(page, '59-imagen-logo-bienvenida', 'Acercamiento: logo de la bienvenida', { x: 0, y: 0, width: 360, height: 200 });
    await context.close();
  });

  // -- Modo Oscuro.
  await attempt('69', async () => {
    const context = await browser.newContext({ viewport: phone, colorScheme: 'dark', reducedMotion: 'reduce', hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await page.route(/^https?:/, (route) => route.request().url().startsWith(`http://127.0.0.1:${server.address().port}/`) ? route.continue() : route.abort());
    await page.goto(`http://127.0.0.1:${server.address().port}/?presupuesto`);
    await page.getByRole('tab', { name: 'Cotizar', exact: true }).waitFor({ timeout: 40_000 });
    await shot(page, '69-oscuro-inicio-con-preferencia-del-sistema-oscura', 'Inicio con el navegador en modo oscuro: la app sigue en Día');
    await tab(page, 'Ajustes');
    await press(page, 'Preferencias');
    await shot(page, '70-oscuro-preferencias-sin-modo', 'Ajustes › Preferencias: no hay selector de modo Oscuro');
    await context.close();
  });
  missing.push('- Modo Oscuro: no existe en la versión 0.6.2 (no hay ningún selector ni paleta oscura en `src/`); la app ignora la preferencia oscura del sistema. Se muestran 2 capturas que lo prueban.');
  emptyServer.close();

  };
  const env = { browser, server, out, open, settle, shot, frame, zoom, tab, press, back, leave, attempt, phone, realWeb, index, missing, failures, current,
    scaleEveryText, setTextSize, serveRouteFixture, skipWelcome, assert, join, resolve };
  const run = async (name, work) => {
    if (solo && !solo.includes(name)) return;
    current.part = name;
    const from = [index.length, missing.length, failures.length];
    await attempt('parte', work);
    await saveSlice(name, from);
  };
  await run('base', base);
  // «humo» (lote 1) corre solo si se pide: MACA_ASPECTO_SOLO=humo.
  for (const name of ['acceso', 'flujos', 'borrar', 'ajustes', 'completar', ...(solo?.includes('humo') ? ['humo'] : [])]) {
    await run(name, async () => (await import(`./capturar-aspecto-${name}.mjs`)).default(env));
  }
  // Índice y tabla de cobertura: se arman con lo que dejó cada parte.
  const { readdir } = await import('node:fs/promises');
  const all = { index: [], missing: [], failures: [] };
  for (const file of (await readdir(partsDir)).sort()) {
    const part = JSON.parse(await readFile(join(partsDir, file), 'utf8'));
    for (const key of Object.keys(all)) all[key].push(...part[key]);
  }
  const rows = all.index.map((line) => {
    const [, name, description] = /^- `(.+)\.png`: (.*)$/.exec(line) ?? [];
    return `| ${description} | \`${name}.png\` | existe |`;
  });
  const notRows = all.missing.map((line) => { const [, state, why] = /^- ([^:]+): (.*)$/.exec(line) ?? [null, line, '']; return `| ${state} | sin captura | no existe: ${why} |`; });
  const failRows = all.failures.map((line) => `| ${line.split(':')[0]} | sin captura | existe, no se pudo capturar |`);
  await writeFile(join(out, 'indice.md'), ['# Capturas del aspecto general', '',
    'Datos de fixture (D-031), modo Día, Edge. Se generan con `node product/app/scripts/capturar-aspecto.mjs` (y sus partes `capturar-aspecto-*.mjs`). Teléfono 360 × 800 salvo que se diga otra cosa.', '',
    '## Tabla de cobertura', '', '| Pantalla o estado | Captura | Existe |', '|---|---|---|', ...rows, ...notRows, ...failRows, '',
    '## Capturas (una línea cada una)', '', ...all.index.sort(), '',
    '## Estados que no existen', '', ...all.missing, '',
    '## Capturas fallidas o equivocadas en la última ejecución', '', ...(all.failures.length ? all.failures.map((line) => `- ${line}`) : ['- Ninguna.']), ''].join('\n'));
  console.log(`${all.index.length} capturas en ${out}; fallidas: ${all.failures.length}`);
  // Astra R2 (14, Q): a figure that fails or a take that could not be made ends the run with an error, so nobody
  // reads a green exit over discrepancies in the index.
  const failedFigures = all.index.filter((line) => /^- FAIL · /.test(line)).length;
  if (all.failures.length || failedFigures) {
    console.error(`FALLA: ${all.failures.length} tomas o cifras fallidas, ${failedFigures} cifras FAIL en el índice.`);
    process.exitCode = 1;
  }
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser?.close();
  server?.close();
  if (folder) await rm(folder, { recursive: true, force: true }).catch(() => undefined);
}
