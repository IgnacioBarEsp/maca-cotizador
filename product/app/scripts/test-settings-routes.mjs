// Run locally with node --test scripts/test-settings-routes.mjs.
// Set MACA_PLAYWRIGHT_MODULE to the installed Playwright entry point when it isn't in node_modules.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { appendFile, cp, mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { promisify } from 'node:util';

const app = resolve(import.meta.dirname, '..');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const captures = process.env.MACA_PRICE_CAPTURE_DIR;
const photo = process.env.MACA_PRICE_CAPTURE_PHOTO;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const run = promisify(execFile);

async function buildFixture(folder) {
  const project = join(folder, 'product', 'app');
  await mkdir(project, { recursive: true });
  for (const file of ['src', 'assets', 'scripts/fixtures', 'public', 'index.ts', 'package.json', 'app.json', 'metro.config.js', 'tsconfig.json']) {
    await cp(join(app, file), join(project, file), { recursive: true });
  }
  if (photo) await cp(resolve(photo), join(project, 'public/fixture-bouquet.webp'));
  await cp(resolve(app, '../shared/src'), join(project, '../shared/src'), { recursive: true });
  await symlink(join(app, 'node_modules'), join(project, 'node_modules'), 'junction');
  await appendFile(join(project, 'src/shell/Root.tsx'), '\nexport { Gate };\n');
  const notifications = join(project, 'src/platform/notifications.ts');
  const platform = await readFile(notifications, 'utf8');
  await writeFile(notifications, platform.replace('  return () => {};',
    "  (globalThis as typeof globalThis & Record<string, unknown>).openFixtureReminder = _onOpen;\n  return () => {};"));
  await writeFile(join(project, 'App.tsx'), [
    "import { Gate } from './src/shell/Root';",
    "import { SettingsFixture } from './scripts/fixtures/settings-routes';",
    'export default function App() { return <SettingsFixture Gate={Gate} />; }',
  ].join('\n'));
  const web = join(folder, 'web');
  await run(process.execPath, [join(project, 'node_modules/expo/bin/cli'), 'export', '--platform', 'web', '--output-dir', web],
    { cwd: project, windowsHide: true, env: { ...process.env, EXPO_NO_TELEMETRY: '1' } });
  return web;
}

async function serveFixture(web) {
  const fontRoot = join(app, 'node_modules/@expo-google-fonts');
  const fonts = (await readdir(fontRoot, { recursive: true })).filter((file) => file.endsWith('.ttf'));
  const contentType = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.png': 'image/png', '.webp': 'image/webp' };
  const server = createServer(async (request, response) => {
    const url = new URL(request.url, 'http://127.0.0.1');
    const file = resolve(web, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
    if (!file.startsWith(web + sep)) { response.writeHead(404).end(); return; }
    const kind = extname(file);
    let body = await readFile(file).catch(() => null);
    if (!body && kind === '.ttf') {
      const name = basename(file).replace(/\.[a-f0-9]{32}\.ttf$/, '.ttf');
      const local = fonts.find((candidate) => basename(candidate) === name);
      if (local) body = await readFile(join(fontRoot, local));
    }
    if (!body) { response.writeHead(404).end(); return; }
    response.writeHead(200, { 'content-type': contentType[kind] ?? 'application/octet-stream' }).end(body);
  });
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
  return server;
}

test('Rutas y edición de Ajustes en Edge', { timeout: 120_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-settings-routes-'));
  let server;
  let browser;
  try {
    server = await serveFixture(await buildFixture(folder));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const url = 'http://127.0.0.1:' + server.address().port;
    const button = (name) => page.getByRole('button', { name });
    const tab = (name) => page.getByRole('tab', { name, exact: true });
    const text = (name) => page.getByText(name, { exact: true }).filter({ visible: true }).first();
    const box = (name) => page.getByRole('textbox', { name });
    const slider = (name) => page.getByRole('slider', { name: 'Ajustar precio de ' + name });
    const select = (name) => button('Seleccionar ' + name).click();
    const back = async () => assert.equal(await page.evaluate(() => globalThis.backFixture()), true);
    const home = () => tab('Cotizar').and(page.locator('[aria-selected=true]')).waitFor();
    const prices = async (query = '') => {
      await page.goto(url + query);
      await tab('Ajustes').click();
      await button(/^Precios y descuentos/).click();
    };

    await suite.test('la marca abre Cuenta, Atrás recorre la pila y el aviso abre el pedido por ID', async () => {
      await page.goto(url);
      await button(/Abrir.*Tu cuenta y este teléfono/).click();
      await text('Tu cuenta y este teléfono').waitFor();
      await back();
      await text('Taller MACA').waitFor();
      await back();
      await home();

      await tab('Clientes').click();
      await button(/Florista ficticia/).click();
      await button(/Cotización de prueba/).click();
      await button('Regresar a Clientes').waitFor();
      await back();
      await text('Contacto').waitFor();
      await back();
      await button(/Florista ficticia/).waitFor();
      await back();
      await home();

      await page.evaluate(() => globalThis.openFixtureReminder(['target-order']));
      await button('Regresar a Pedidos').waitFor();
      await text('D1-0002').waitFor();
      assert.equal(await text('D1-0001').count(), 0);
      await back();
      await tab('Pedidos').and(page.locator('[aria-selected=true]')).waitFor();
      await back();
      await home();
    });

    await suite.test('se puede reutilizar la décima plaza y el control impide agregar la undécima', async () => {
      await prices('?full');
      assert.equal(await button('Agregar precio').count(), 0);
      await select('Precio 10');
      await button('Quitar Precio 10').click();
      await button('Agregar precio').click();
      assert.equal(await button('Guardar precios').count(), 0);
      await box('Nombre del precio').fill('Décimo precio');
      const ruler = slider('Décimo precio');
      await ruler.focus();
      await page.keyboard.press('ArrowRight');
      await page.getByLabel('ganas $160', { exact: true }).last().waitFor();
      assert.equal(await button('Agregar precio').count(), 0);
      await button('Guardar precios').click();
      await text('Guardé tus precios en este teléfono.').waitFor();
      assert.equal((await page.evaluate(() => globalThis.pricingFixture())).prices.length, 10);
    });

    await suite.test('conserva el borrador al bloquear, cambiar pestaña y recibir una revisión remota', async () => {
      await prices();
      await select('Al 80 %');
      const name = box('Nombre de Al 80 %');
      await page.getByLabel('ganas $160', { exact: true }).waitFor();
      await name.focus();
      await page.evaluate(() => globalThis.priceFromOtherPhone());
      await name.fill('Eventos ficticios');
      const proposed = box('Nombre de Eventos ficticios');
      await proposed.waitFor();
      await page.evaluate(() => globalThis.lockFixture());
      await text('MACA se bloqueó').waitFor();
      assert.equal(await proposed.count(), 0);
      assert.equal(await text('Eventos ficticios').count(), 0);
      assert.equal(await page.getByText(/Lo vendes en \$360/).filter({ visible: true }).count(), 0);
      assert.equal(await page.getByRole('heading', { name: 'Precios y descuentos' }).count(), 0);
      assert.equal(await page.evaluate(() => document.activeElement?.closest('[aria-hidden=true]') !== null), false);
      await button('Desbloquear').click();
      assert.equal(await proposed.inputValue(), 'Eventos ficticios');
      await tab('Catálogo').click();
      await button(/Abrir.*Tu cuenta y este teléfono/).click();
      await text('Tu cuenta y este teléfono').waitFor();
      await back();
      assert.equal(await proposed.inputValue(), 'Eventos ficticios');
      await button('Guardar precios').click();
      await page.getByText(/Los precios cambiaron mientras los editabas/).waitFor();
      const state = await page.evaluate(() => globalThis.pricingFixture());
      assert.equal(state.prices.find(({ id }) => id === 'f80').multiplier, '1.65');
      assert.equal(state.prices.find(({ id }) => id === 'f80').isPromo, true);
      await proposed.waitFor();
      await button('Descartar cambios').click();
      const bow = page.getByLabel('Promoción de fecha especial');
      await bow.locator('svg').waitFor();
    });

    await suite.test('E1 muestra una sola regla, calcula en vivo y conserva la primera fila', async () => {
      await prices(photo ? '?photo' : '');
      if (photo) await page.getByAltText('Ramo de demostración', { exact: true }).evaluate((image) => image.decode());
      assert.equal(await page.getByRole('slider').count(), 0);
      for (const oldText of ['Forma de calcular', 'Porcentajes corregidos']) assert.equal(await text(oldText).count(), 0);
      await text('Ramo de demostración · te cuesta $200').waitFor();
      await text('2.60').waitFor();
      await page.getByLabel('ganas $160', { exact: true }).waitFor();
      if (captures) {
        await mkdir(resolve(captures), { recursive: true });
        await page.screenshot({ path: join(resolve(captures), 'edge-e1-reposo.png'), animations: 'disabled' });
      }

      await select('Al 80 %');
      const ruler = slider('Al 80 %');
      await ruler.waitFor();
      await page.waitForFunction(() => {
        const grip = document.querySelector('[role=slider]');
        const panel = grip?.parentElement?.parentElement;
        return grip && panel && grip.getBoundingClientRect().height >= 48 && Number(getComputedStyle(panel).opacity) >= .99;
      });
      if (captures) await page.screenshot({ path: join(resolve(captures), 'edge-e1-seleccion.png'), animations: 'disabled' });
      await ruler.focus();
      await page.keyboard.press('ArrowRight');
      await text('1.85').waitFor();
      await page.getByLabel('ganas $170', { exact: true }).waitFor();
      const grip = await ruler.boundingBox();
      await page.mouse.move(grip.x + 80, grip.y + 24);
      await page.mouse.down();
      await page.mouse.move(grip.x + 56, grip.y + 24, { steps: 6 });
      await page.mouse.up();
      await text('2.00').waitFor();
      await page.getByLabel('ganas $200', { exact: true }).waitFor();

      await select('Al 100 %');
      await slider('Al 100 %').waitFor();
      assert.equal(await button(/^Quitar/).count(), 0);
      await select('Al 100 %');
      assert.equal(await page.getByRole('slider').count(), 0);
      await select('Al 75 %');
      await button('Quitar Al 75 %').click();
      await text('Al 75 %').waitFor({ state: 'hidden' });
      await button('Deshacer').click();
      await text('Al 75 %').waitFor();
      await button('Agregar precio').click();
      const newName = box('Nombre del precio');
      await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Nombre del precio');
      assert.equal(await newName.getAttribute('placeholder'), 'Nombre');
      const added = slider('precio nuevo');
      assert.equal(await added.getAttribute('aria-valuetext'), 'costo × 1.75');
      await text('Ramo de demostración · te cuesta $200').click();
      assert.equal(await newName.count(), 0);
      const row = button('Seleccionar Al 75 %');
      const point = await row.boundingBox();
      await page.mouse.move(point.x + point.width / 2, point.y + point.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(550);
      await page.mouse.up();
      await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Nombre de Al 75 %');
      await text('Ramo de demostración · te cuesta $200').click();
      const swipe = await row.boundingBox();
      await page.mouse.move(swipe.x + swipe.width - 32, swipe.y + swipe.height / 2);
      await page.mouse.down();
      await page.mouse.move(swipe.x + swipe.width - 132, swipe.y + swipe.height / 2, { steps: 8 });
      await page.mouse.up();
      await row.waitFor({ state: 'detached' });
      await button('Deshacer').click();
      await row.waitFor();
    });

    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
    // mkdtemp owns this single child of the system's temporary directory.
    if (dirname(folder) === resolve(tmpdir())) await rm(folder, { recursive: true, force: true });
  }
});
