// Edge walkthrough of «Tu cuenta y este teléfono» for #262 (E-064, E-070): «Se perdió al restaurar tu cuenta» with its
// «Deshacer», the decision when another account signs in (P-13 C) and the work kept aside, at 360 × 800 and at 320 and
// 360 with every text at 200 %. Fictitious data only (D-031). Written in the cloud, where there is no browser: run it
// locally with node --test scripts/test-account-switch.mjs; MACA_ACCOUNT_SWITCH_CAPTURE_DIR keeps the captures.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { scaleEveryText, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const captureDir = process.env.MACA_ACCOUNT_SWITCH_CAPTURE_DIR;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');

test('Tu cuenta y este teléfono en Edge (#262)', { timeout: 300_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-cambio-cuenta-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'settings-routes', wrapper: 'SettingsFixture' }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    if (captureDir) await mkdir(captureDir, { recursive: true });
    const url = 'http://127.0.0.1:' + server.address().port;

    for (const [width, height, percent] of [[360, 800, 100], [320, 640, 200], [360, 800, 200]]) {
      const size = `${width} × ${height}, texto al ${percent} %`;
      const errors = [];
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
      await scaleEveryText(context);
      const page = await context.newPage();
      page.setDefaultTimeout(8000);
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
      await page.route('**/*', (route) => route.request().url().startsWith(url + '/') ? route.continue() : route.abort());

      const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' }).filter({ visible: true });
      const field = (name) => page.getByRole('textbox', { name, exact: typeof name === 'string' });
      // A password box has no textbox role: it is found by its label.
      const secret = (name) => page.getByLabel(name, { exact: true }).filter({ visible: true });
      const text = (name) => page.getByText(name, { exact: typeof name === 'string' }).filter({ visible: true }).first();
      const state = () => page.evaluate(() => globalThis.accountFixture());
      const account = async (query) => {
        await page.goto(url + '/' + query);
        await setTextSize(page, percent);
        await page.getByRole('tab', { name: 'Ajustes', exact: true }).click();
        await button(/^Tu cuenta y este teléfono/).click();
        await text('Tu cuenta y este teléfono').waitFor();
      };
      const fits = async (name) => {
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: desborde`);
        const small = await page.evaluate(() => [...document.querySelectorAll('[role=button],input')]
          .filter((node) => node.getClientRects().length && !node.closest('[aria-hidden=true]'))
          .map((node) => [node.getAttribute('aria-label') ?? node.textContent, node.getBoundingClientRect().height])
          .filter(([, tall]) => tall < 47.5));
        assert.deepEqual(small, [], `${name}: controles de menos de 48 px`);
      };
      const shot = async (name) => {
        if (captureDir) await page.screenshot({ path: join(captureDir, `${name}-${width}-${percent}.png`), fullPage: true });
      };
      const focusedLabel = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent ?? '');
      const step = (name, run) => suite.test(`${name} (${size})`, run);

      await step('M3: «Ya lo volví a capturar» deja «Deshacer» y se escribe al salir', async () => {
        await account('?recuperado');
        await text('Se perdió al restaurar tu cuenta').waitFor();
        await text('Pedido D1-0007').waitFor();
        await fits('se perdió al restaurar');
        await shot('recuperado');
        await button('Ya lo volví a capturar').first().click();
        await text('Quitaste el aviso de pedido D1-0007.').waitFor();
        assert.deepEqual((await state()).recovered, ['Pedido D1-0007', 'Pago de $350.00'], 'nada se escribe con la pantalla abierta');
        await button(/^Deshacer/).first().click();
        await text('Pedido D1-0007').waitFor();
        await button('Ya lo volví a capturar').first().click();
        await button('Regresar a Ajustes').click();
        await page.waitForFunction(() => globalThis.accountFixture().recovered.length === 1);
      });

      await step('P-13 C: la decisión pliega el formulario, lleva el foco y «Volver» pide la contraseña', async () => {
        await account('?cambio');
        await text('Esta cuenta es otra').waitFor();
        assert.equal(await field('Correo de tu cuenta').count(), 0, 'el formulario se pliega');
        assert.match(await focusedLabel(), /Esta cuenta es otra/);
        const back = await button('Volver a la cuenta anterior').boundingBox();
        const keep = await button('Dejar pendiente y entrar').boundingBox();
        assert.ok(back.y < keep.y, '«Volver» va primero');
        await text(/^Sigue solo en este teléfono hasta/).waitFor();
        // Only how much waits and a masked e-mail: no names, folios nor the full address.
        assert.equal(await page.getByText('ana.ficticia', { exact: false }).count(), 0);
        await fits('decisión');
        await shot('decision');
        await button('Volver a la cuenta anterior').click();
        const password = secret('Contraseña de la cuenta anterior');
        await password.waitFor();
        assert.ok(await password.evaluate((node) => node === document.activeElement), 'el foco va a la contraseña');
        await password.fill('clave-ficticia');
        await fits('volver a la cuenta anterior');
        await button('Entrar a la cuenta anterior').click();
        await page.waitForFunction(() => !globalThis.accountFixture().switchPrompt);
      });

      await step('Lo apartado: entrar con esa cuenta y borrar con «Conservar» primero', async () => {
        await account('?apartado');
        await text('Sigue solo en este teléfono').waitFor();
        await text(/^De b•••@/).waitFor();
        assert.equal(await page.getByText('bety.ficticia', { exact: false }).count(), 0);
        await fits('apartado');
        await button('Entrar con esa cuenta').click();
        await secret('Contraseña de esa cuenta').waitFor();
        assert.ok(await button('Borrar sin enviarlo').isDisabled(), 'borrar espera la contraseña');
        await secret('Contraseña de esa cuenta').fill('otra-cuenta');
        await button('Borrar sin enviarlo').click();
        const conservar = await button('Conservar').boundingBox();
        const borrar = await button('Borrar de este teléfono').boundingBox();
        assert.ok(conservar.y < borrar.y, '«Conservar» va primero');
        await fits('ventana de borrar');
        await shot('borrar-apartado');
        await button('Borrar de este teléfono').click();
        await text('Esa contraseña es de otra cuenta. No se borró nada.').waitFor();
        assert.equal((await state()).parked.length, 1);
      });

      assert.deepEqual(errors, [], `${size}: errores en la página`);
      await context.close();
    }
  } finally {
    await browser?.close();
    await new Promise((ready) => server ? server.close(ready) : ready());
    await rm(folder, { recursive: true, force: true });
  }
});
