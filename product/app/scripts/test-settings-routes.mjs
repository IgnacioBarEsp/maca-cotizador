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
      await select('Al 69 %');
      const name = box('Nombre de Al 69 %');
      await page.getByLabel('ganas $160', { exact: true }).waitFor();
      await name.focus();
      await name.fill('Eventos ficticios');
      const proposed = box('Nombre de Eventos ficticios');
      await proposed.waitFor();
      await page.evaluate(() => globalThis.priceFromOtherPhone());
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
        await page.screenshot({ path: join(resolve(captures), 'edge-e1-nombres.png'), animations: 'disabled' });
      }

      await select('Al 69 %');
      const ruler = slider('Al 69 %');
      await ruler.waitFor();
      await page.waitForFunction(() => {
        const grip = document.querySelector('[role=slider]');
        const panel = grip?.parentElement?.parentElement;
        return grip && panel && grip.getBoundingClientRect().height >= 48 && Number(getComputedStyle(panel).opacity) >= .99;
      });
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
      await select('Al 67 %');
      await button('Quitar Al 67 %').click();
      await text('Al 67 %').waitFor({ state: 'hidden' });
      await button('Deshacer').click();
      await text('Al 67 %').waitFor();
      await button('Agregar precio').click();
      const newName = box('Nombre del precio');
      await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Nombre del precio');
      assert.equal(await newName.getAttribute('placeholder'), 'Nombre');
      const added = slider('precio nuevo');
      assert.equal(await added.getAttribute('aria-valuetext'), 'costo × 1.75');
      await text('Ramo de demostración · te cuesta $200').click();
      assert.equal(await newName.count(), 0);
      const row = button('Seleccionar Al 67 %');
      const point = await row.boundingBox();
      await page.mouse.move(point.x + point.width / 2, point.y + point.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(550);
      await page.mouse.up();
      await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Nombre de Al 67 %');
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

    await suite.test('G1 calcula, ajusta el completo y únicamente agrega una fila disponible', async () => {
      await prices(photo ? '?photo' : '');
      await button('Calcular porcentaje').click();
      const percentScale = page.getByRole('slider', { name: 'Porcentaje de tu precio completo' });
      const at80 = button('Agregar «Al 80 %» con × 2.08');
      await at80.waitFor();
      await page.getByLabel('ganas $216', { exact: true }).waitFor();
      if (captures) await page.screenshot({ path: join(resolve(captures), 'edge-g1-80.png'), animations: 'disabled' });

      await button('Cambiar tu precio completo').click();
      const baseScale = page.getByRole('slider', { name: 'Ajustar tu precio completo' });
      await baseScale.focus();
      await page.keyboard.press('ArrowRight');
      await button('Agregar «Al 80 %» con × 2.12').waitFor();
      assert.equal(await baseScale.getAttribute('aria-valuemin'), '1');
      assert.equal(await baseScale.getAttribute('aria-valuemax'), '5');
      assert.equal(await baseScale.getAttribute('aria-valuenow'), '2.65');
      await page.keyboard.press('ArrowLeft');
      await at80.waitFor();
      await button('Cambiar tu precio completo').click();

      const scaleBox = await percentScale.boundingBox();
      await page.mouse.move(scaleBox.x + scaleBox.width * 0.4, scaleBox.y + 20);
      await page.mouse.down();
      assert.equal(await percentScale.getAttribute('aria-valuenow'), '70');
      await page.mouse.move(scaleBox.x + scaleBox.width * 0.8, scaleBox.y + 20, { steps: 6 });
      await page.mouse.up();
      assert.equal(await percentScale.getAttribute('aria-valuenow'), '90');
      await page.mouse.click(scaleBox.x + scaleBox.width - 1, scaleBox.y + 20);
      const complete = button('Ya es tu precio al 100 %');
      await complete.waitFor();
      assert.equal(await complete.isDisabled(), true);
      if (captures) await page.screenshot({ path: join(resolve(captures), 'edge-g1-100.png'), animations: 'disabled' });

      async function enter(previous, next) {
        await button('Editar porcentaje ' + previous).click();
        const field = box('Porcentaje');
        await field.fill(String(next));
        await field.press('Enter');
      }
      await enter(100, 69);
      assert.equal(await button('Ya tienes «Al 69 %»').isDisabled(), true);
      await percentScale.focus();
      await page.keyboard.press('ArrowRight');
      assert.equal(await percentScale.getAttribute('aria-valuenow'), '70');
      await enter(70, 80);
      await at80.click();
      const inserted = button('Seleccionar Al 80 %');
      await inserted.waitFor();
      assert.equal(await inserted.evaluate((node) => getComputedStyle(node.parentElement).backgroundColor), 'rgb(241, 229, 195)');
      assert.deepEqual((await page.getByRole('button', { name: /^Seleccionar Al / }).evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('aria-label')))), ['Seleccionar Al 100 %', 'Seleccionar Al 80 %', 'Seleccionar Al 69 %', 'Seleccionar Al 67 %']);
      await page.waitForFunction(() => {
        const row = document.querySelector('[aria-label="Seleccionar Al 80 %"]')?.parentElement;
        return row && getComputedStyle(row).backgroundColor === 'rgba(0, 0, 0, 0)';
      });
      await button('Guardar precios').click();
      await text('Guardé tus precios en este teléfono.').waitFor();
      const saved = await page.evaluate(() => globalThis.pricingFixture());
      assert.equal(saved.prices.find(({ label }) => label === 'Al 80 %').multiplier, '2.08');
      assert.equal(saved.prices.find(({ id }) => id === 'f80').multiplier, '1.8');

      await button('Calcular porcentaje').click();
      await button('Cambiar tu precio completo').click();
      await baseScale.focus();
      await page.keyboard.press('ArrowRight');
      await button('Regresar a Precios y descuentos').click();
      await text('2.65').waitFor();
      await button('Guardar precios').click();
      await text('Guardé tus precios en este teléfono.').waitFor();
      assert.equal((await page.evaluate(() => globalThis.pricingFixture())).prices[0].multiplier, '2.65');

      await prices('?full');
      await button('Calcular porcentaje').click();
      assert.equal(await button('Ya tienes 10 precios').isDisabled(), true);

      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await prices();
      await select('Al 69 %');
      const originalRuler = slider('Al 69 %');
      await page.waitForFunction(() => {
        const scale = document.querySelector('[aria-label="Ajustar precio de Al 69 %"]');
        return scale?.getBoundingClientRect().height >= 48;
      });
      await originalRuler.press('ArrowLeft');
      await text('1.75').waitFor();
      await originalRuler.press('ArrowLeft');
      await text('1.70').waitFor();
      await button('Calcular porcentaje').click();
      await at80.click();
      await inserted.waitFor();
      assert.deepEqual(await page.getByRole('button', { name: /^Seleccionar Al / }).evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('aria-label'))), ['Seleccionar Al 100 %', 'Seleccionar Al 80 %', 'Seleccionar Al 67 %', 'Seleccionar Al 69 %']);
      await page.waitForFunction(() => {
        const row = document.querySelector('[aria-label="Seleccionar Al 80 %"]')?.parentElement;
        if (!row) return false;
        const faded = getComputedStyle(row).backgroundColor.match(/^rgba\([^,]+,[^,]+,[^,]+, ([\d.]+)\)$/);
        return !!faded && Number(faded[1]) > 0 && Number(faded[1]) < 1;
      }, undefined, { timeout: 900 });
    });

    await suite.test('G1 descarta entradas inválidas y conserva el último porcentaje confirmado', async () => {
      await prices();
      await button('Calcular porcentaje').click();
      const scale = page.getByRole('slider', { name: 'Porcentaje de tu precio completo' });
      const add = button('Agregar «Al 80 %» con × 2.08');

      for (const [invalid, blur] of [['', false], ['49', false], ['101', false], ['81.5', false], ['100.5', true]]) {
        await button('Editar porcentaje 80').click();
        const field = box('Porcentaje');
        await field.fill('');
        if (invalid) await field.pressSequentially(invalid);
        assert.equal(await field.inputValue(), invalid);
        assert.equal(await field.getAttribute('aria-invalid'), 'true');
        assert.equal(await add.isDisabled(), true);
        if (invalid === '49') await add.click({ force: true });
        if (await field.count()) {
          if (blur) await text('Calcular porcentaje').click();
          else await field.press('Enter');
        }

        await button('Editar porcentaje 80').waitFor();
        assert.equal(await scale.getAttribute('aria-valuenow'), '80');
        await text('2.08').waitFor();
        await page.getByLabel('ganas $216', { exact: true }).waitFor();
        assert.equal(await add.isEnabled(), true);
      }

      await add.click();
      await button('Seleccionar Al 80 %').waitFor();
      await text('2.08').waitFor();
      assert.equal(await page.getByRole('button', { name: /^Seleccionar Al / }).count(), 4);
    });

    await suite.test('G1 permite el 80 % con las etiquetas de una configuración v3 antigua', async () => {
      await prices('?legacy-v3');
      await button('Seleccionar Al 69 %').waitFor();
      await button('Seleccionar Al 67 %').waitFor();
      await button('Seleccionar Al 85 %').waitFor();
      await button('Seleccionar Clienta ficticia frecuente').waitFor();
      await page.getByLabel('ganas $160', { exact: true }).waitFor();
      await page.getByLabel('Promoción de fecha especial', { exact: true }).waitFor();
      await button('Calcular porcentaje').click();
      assert.equal(await button('Agregar «Al 80 %» con × 2.08').isEnabled(), true);
      assert.equal(await page.evaluate(() => globalThis.pricingPendingFixture()), 0);
    });

    await suite.test('G1 abre una regla a la vez, recupera el foco y agrega el factor exacto', async () => {
      await prices();
      await button('Calcular porcentaje').click();
      const scale = page.getByRole('slider', { name: 'Porcentaje de tu precio completo' });
      const baseScale = page.getByRole('slider', { name: 'Ajustar tu precio completo' });
      const toggle = button('Cambiar tu precio completo');
      await scale.focus();
      await scale.press('ArrowUp');
      await scale.press('ArrowRight');
      await scale.press('ArrowRight');
      assert.equal(await scale.getAttribute('aria-valuenow'), '83');

      await toggle.click();
      await baseScale.waitFor();
      assert.equal(await page.getByRole('slider').count(), 1);
      assert.equal(await scale.count(), 0);
      await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Ajustar tu precio completo');
      await page.keyboard.press('ArrowRight');
      const add = button('Agregar «Al 83 %» con × 2.1995');
      await add.waitFor();
      await text('2.1995').waitFor();
      await page.getByLabel('ganas $239.90', { exact: true }).waitFor();
      if (captures) await page.screenshot({ path: join(resolve(captures), 'edge-g1-regla-completo.png'), animations: 'disabled' });

      await toggle.click();
      await scale.waitFor();
      assert.equal(await page.getByRole('slider').count(), 1);
      assert.equal(await baseScale.count(), 0);
      assert.equal(await scale.getAttribute('aria-valuenow'), '83');
      await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Porcentaje de tu precio completo');
      if (captures) await page.screenshot({ path: join(resolve(captures), 'edge-g1-factor-preciso.png'), animations: 'disabled' });

      await add.click();
      await button('Seleccionar Al 83 %').waitFor();
      await text('2.20').waitFor();
      await button('Guardar precios').click();
      await text('Guardé tus precios en este teléfono.').waitFor();
      const saved = await page.evaluate(() => globalThis.pricingFixture());
      assert.equal(saved.prices.find(({ label }) => label === 'Al 83 %').multiplier, '2.1995');
    });

    await suite.test('consultar G1 sigue la revisión remota y una edición real conserva su par visto', async () => {
      await prices();
      const calc = button('Calcular porcentaje');
      const backToPrices = button('Regresar a Precios y descuentos');
      const toggle = button('Cambiar tu precio completo');
      const baseScale = page.getByRole('slider', { name: 'Ajustar tu precio completo' });
      await calc.click();
      await button('Agregar «Al 80 %» con × 2.08').waitFor();
      await page.evaluate(() => globalThis.priceFromOtherPhone(true));
      await button('Agregar «Al 80 %» con × 2.40').waitFor();
      await backToPrices.click();
      await text('3.00').waitFor();
      assert.equal(await button('Descartar cambios').count(), 0);
      assert.equal(await page.evaluate(() => globalThis.pricingPendingFixture()), 0);

      await prices();
      await select('Al 69 %');
      const originalRuler = slider('Al 69 %');
      await originalRuler.waitFor();
      await page.waitForFunction(() => document.querySelector('[aria-label="Ajustar precio de Al 69 %"]')?.getBoundingClientRect().height >= 48);
      await originalRuler.press('ArrowRight');
      await text('1.85').waitFor();
      await calc.click();
      await toggle.click();
      await baseScale.focus();
      await page.keyboard.press('ArrowRight');
      await button('Agregar «Al 80 %» con × 2.12').waitFor();
      await page.evaluate(() => globalThis.priceFromOtherPhone(true));
      await button('Agregar «Al 80 %» con × 2.12').waitFor();
      await backToPrices.click();
      await text('2.65').waitFor();
      await text('1.85').waitFor();
      await button('Guardar precios').click();
      await page.getByText(/cambiaron mientras los editabas/).waitFor();
      assert.equal(await page.evaluate(() => globalThis.pricingPendingFixture()), 0);
      await button('Descartar cambios').click();
      await text('3.00').waitFor();
    });

    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
    // mkdtemp owns this single child of the system's temporary directory.
    if (dirname(folder) === resolve(tmpdir())) await rm(folder, { recursive: true, force: true });
  }
});
