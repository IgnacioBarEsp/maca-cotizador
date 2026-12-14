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
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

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
    .replace('import type { Fields }', 'import { ORDERS_CAPABILITY, type Fields }'));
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

  async function open(viewport, large = false) {
    const context = await browser.newContext({ viewport, colorScheme: 'light', reducedMotion: 'reduce', deviceScaleFactor: 1,
      ...(viewport.width < 600 ? { hasTouch: true, isMobile: true } : {}) });
    if (large) await scaleEveryText(context);
    await context.route(/^https?:/, (route) => route.request().url().startsWith(`http://127.0.0.1:${server.address().port}/`) ? route.continue() : route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(15_000);
    await page.clock.setFixedTime(new Date('2026-11-30T18:00:00Z'));
    await page.goto(url);
    await page.getByRole('tab', { name: 'Cotizar', exact: true }).waitFor({ timeout: 40_000 });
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
  let real = process.env.MACA_ASPECTO_REAL_WEB && resolve(process.env.MACA_ASPECTO_REAL_WEB);
  if (!real) {
    folder ??= await mkdtemp(join(await realpath(tmpdir()), 'maca-aspecto-'));
    real = join(folder, 'real');
    await promisify(execFile)(process.execPath, [join(app, 'node_modules/expo/bin/cli'), 'export', '--platform', 'web', '--output-dir', real],
      { cwd: app, windowsHide: true, env: { ...process.env, EXPO_NO_TELEMETRY: '1' } });
  }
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

  index.sort();
  await writeFile(join(out, 'indice.md'), ['# Capturas del aspecto general', '',
    'Datos de fixture (D-031), modo Día, Edge. Se generan con `node product/app/scripts/capturar-aspecto.mjs`. Teléfono 360 × 800 salvo que se diga otra cosa.', '',
    ...index, ''].join('\n'));
  console.log(`${index.length} capturas en ${out}`);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser?.close();
  server?.close();
  if (folder) await rm(folder, { recursive: true, force: true }).catch(() => undefined);
}
