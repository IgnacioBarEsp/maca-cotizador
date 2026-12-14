// «Resultados de la temporada» (#66, P-27 C2) in Edge: entry from Pedidos, the three answers, a row that lists its
// orders, «Otra» with two written days, the empty state, 48 px targets, focus on the title and the text at 200 %.
// Fictitious data only. MACA_SEASON_CAPTURE_DIR saves resultados-66-real-*.png.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { brokenWords, scaleEveryText, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const captureDir = process.env.MACA_SEASON_CAPTURE_DIR;
const temp = await realpath(tmpdir());
const folder = await mkdtemp(join(temp, 'maca-season-results-'));

async function customize(project) {
  const fixturePath = join(project, 'scripts/fixtures/settings-routes.tsx');
  const fixture = await readFile(fixturePath, 'utf8');
  const from = fixture.indexOf('  const orderData = { ...readOrders([]), orders: [');
  const end = fixture.indexOf('\n  return { catalog,', from);
  assert(from > 0 && end > from);
  const seeded = `  const seasonOrder = (n: number, deliveryDate: string, state: OrderRecord['state'], totalCents: number, description: string): OrderRecord =>
    ({ ...order('temporada-' + n, 'D1-' + String(100 + n), description), deliveryDate, state, totalCents, itemsCents: totalCents });
  const plan: Array<[string, OrderRecord['state'], number, number, string]> = [
    ['2026-05-02', 'pendiente_anticipo', 1, 120000, 'Ramo ficticio por apartar'], ['2026-05-03', 'pendiente_anticipo', 1, 200000, 'Caja ficticia por apartar'],
    ['2026-05-08', 'confirmado', 6, 150000, 'Ramo ficticio apartado'], ['2026-05-09', 'en_produccion', 4, 200000, 'Ramo ficticio en armado'],
    ['2026-05-10', 'entregado', 12, 200000, 'Ramo ficticio entregado'], ['2026-05-09', 'cancelado', 1, 90000, 'Ramo ficticio cancelado'],
    ['2026-02-14', 'entregado', 1, 99000, 'Ramo ficticio de febrero'], ['2026-02-13', 'confirmado', 1, 99000, 'Caja ficticia de febrero'],
  ];
  let n = 0;
  const orderData = { ...readOrders([]), orders: plan.flatMap(([date, state, count, cents, text]) =>
    Array.from({ length: count }, () => seasonOrder(++n, date, state, cents, text))) };
  const loaded = await loadQuotes(store);
  const quoteAt = (i: number, status: 'aceptada' | 'rechazada' | 'enviada', sentAt: string) => ({ ...loaded.quotes[0]!, id: 'cotizacion-temporada-' + i, status, sentAt });
  const seasonQuotes = [
    ...Array.from({ length: 19 }, (_, i) => quoteAt(i, 'aceptada', '2026-05-03T16:00:00Z')),
    ...Array.from({ length: 12 }, (_, i) => quoteAt(100 + i, 'rechazada', '2026-05-04T16:00:00Z')),
    quoteAt(200, 'aceptada', '2026-02-10T16:00:00Z'), quoteAt(201, 'enviada', '2026-02-11T16:00:00Z'), quoteAt(202, 'rechazada', '2026-02-12T16:00:00Z'),
  ];
  return { catalog, quoteData: { ...loaded, quotes: [...loaded.quotes, ...seasonQuotes] }, orderData };`;
  const next = fixture.indexOf('\n}', end);
  await writeFile(fixturePath, fixture.slice(0, from) + seeded + fixture.slice(next));
}

let server;
let browser;
try {
  server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'settings-routes', wrapper: 'SettingsFixture', customize }));
  const url = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: edge, headless: true });
  const context = await browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
  await scaleEveryText(context);
  const page = await context.newPage();
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route(/^https?:/, (route) => route.request().url().startsWith(`${url}/`) ? route.continue() : route.abort());
  const button = (name) => page.getByRole('button', { name, exact: true });
  const text = (name) => page.getByText(name, { exact: true }).filter({ visible: true });
  const capture = async (name) => {
    if (captureDir) await page.screenshot({ path: join(captureDir, 'resultados-66-real-' + name + '.png') });
  };
  const titleHasFocus = (name) => page.waitForFunction((name) =>
    document.activeElement?.getAttribute('role') === 'heading' && document.activeElement.textContent === name, name);
  const tall = async (locator) => assert((await locator.boundingBox()).height >= 48, 'objetivo menor a 48 px');
  if (captureDir) await mkdir(captureDir, { recursive: true });
  await page.clock.setFixedTime(new Date('2026-12-14T18:00:00Z'));
  await page.goto(url);

  await page.getByRole('tab', { name: 'Pedidos', exact: true }).click();
  const entry = button('Resultados de Día de las Madres');
  await tall(entry);
  await capture('entrada');
  await entry.click();

  await titleHasFocus('Resultados');
  const season = button('Temporada: Día de las Madres. Entregas del 1 al 10 de mayo. Cambiar');
  await tall(season);
  for (const line of ['¿Cuánto vendí?', '$41,000.00 ·', '22 pedidos', 'Además, $3,200.00 en 2 por apartar', '¿Cómo van los pedidos?', '¿Cuántas cotizaciones se aceptaron?',
    '19 de 31 enviadas · 61 %']) await text(line).waitFor();
  assert.equal(await page.getByText('Los pedidos cuentan por su fecha de entrega.').count(), 0, 'sin pie de fechas');
  for (const row of ['Además, $3,200.00 en 2 por apartar, ver pedidos', 'Apartados, 6 pedidos, ver', 'Armando, 4 pedidos, ver', 'Entregados, 12 pedidos, ver', 'Cancelados, 1 pedido, ver']) {
    await tall(button(row));
  }
  assert.equal(await page.getByText(/minuto|segundo|cronómetro/i).count(), 0, 'sin tiempos (D-052)');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360);
  await capture('normal');

  await button('Apartados, 6 pedidos, ver').click();
  await titleHasFocus('Apartados · Día de las Madres');
  assert.equal(await page.getByRole('button', { name: /^Ver pedido D1-/ }).count(), 6);
  await button('Regresar a Resultados').click();
  await titleHasFocus('Resultados');

  await season.click();
  const dialog = page.getByRole('dialog', { name: 'Temporada' });
  await dialog.waitFor();
  await page.getByRole('radio', { name: /^San Valentín, / }).click();
  await button('Listo').click();
  await text('1 de 3 enviadas').waitFor();
  assert.equal(await page.getByText(/1 de 3 enviadas ·/).count(), 0, 'sin porcentaje con menos de 10 enviadas');
  await text('$1,980.00 ·').waitFor();
  await text('2 pedidos').waitFor();
  await capture('pocos');

  await button('Temporada: San Valentín. Entregas del 1 al 16 de febrero. Cambiar').click();
  await page.getByRole('radio', { name: /^Otra, / }).click();
  await page.getByRole('textbox', { name: 'Entregas desde' }).fill('1 de agosto');
  await page.getByRole('textbox', { name: 'Hasta' }).fill('31 de agosto');
  await capture('otra');
  await button('Listo').click();
  await text('Sin pedidos en estas fechas').waitFor();
  await tall(button('Cotizar un ramo'));
  await capture('vacio');

  await button('Temporada: Otra. Entregas del 1 al 31 de agosto. Cambiar').click();
  await page.getByRole('radio', { name: /^Día de las Madres, / }).click();
  await button('Listo').click();
  await text('19 de 31 enviadas · 61 %').waitFor();
  await setTextSize(page, 200);
  assert.deepEqual(await brokenWords(page), []);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360);
  await capture('200');
  // The wheel does not move the app's ScrollView in headless Edge: scroll the element that actually scrolls.
  const moved = await page.evaluate(() => {
    const box = [...document.querySelectorAll('div')].filter((node) => node.scrollHeight > node.clientHeight + 10
      && /auto|scroll/.test(getComputedStyle(node).overflowY)).sort((a, b) => b.clientHeight - a.clientHeight)[0];
    if (!box) return 0;
    box.scrollTop = box.scrollHeight;
    return box.scrollTop;
  });
  assert(moved > 200, 'la pantalla al 200 % debe desplazarse');
  await text('19 de 31 enviadas · 61 %').waitFor();
  assert((await text('19 de 31 enviadas · 61 %').boundingBox()).y < 800);
  await capture('200-abajo');
  await setTextSize(page, 100);

  assert.deepEqual(errors, []);
  console.log('PASS resultados de la temporada en Edge');
} finally {
  await browser?.close();
  server?.close();
  await rm(folder, { recursive: true, force: true });
}
