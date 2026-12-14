// Touch walkthrough of the real web app without an account, in Edge at 360 × 800 with touch emulation.
// Ignacio reported on QA that «several switches, buttons and clicks» did not respond on his phone. This walkthrough
// builds the real app (no fixture), creates a fictitious local key, never signs in, and checks that the main
// controls of the five tabs answer a finger: Playwright's tap, and a touch that moves a few pixels before it lifts,
// as a real finger does. Controls that are off on purpose must say why next to them.
//
//   node --test scripts/test-mobile-taps.mjs
//
// Optional: MACA_EDGE_BINARY (Edge or Chrome), MACA_PLAYWRIGHT_MODULE (Playwright entry point when it isn't in
// node_modules) and MACA_TAPS_WEB (an already exported web folder, to skip the export).
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { test } from 'node:test';
import { serveRouteFixture } from './web-route-fixture.mjs';

const app = resolve(import.meta.dirname, '..');
const defaultEdge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const edge = process.env.MACA_EDGE_BINARY ?? (existsSync(defaultEdge) ? defaultEdge : undefined);
const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
// Fictitious, made for this walkthrough only.
const KEY = 'ficticia-tulipan-azul-toques';

async function exportWeb(folder) {
  if (process.env.MACA_TAPS_WEB) return resolve(process.env.MACA_TAPS_WEB);
  const web = join(folder, 'web');
  await promisify(execFile)(process.execPath, [join(app, 'node_modules/expo/bin/cli'), 'export', '--platform', 'web', '--output-dir', web],
    { cwd: app, windowsHide: true, env: { ...process.env, EXPO_NO_TELEMETRY: '1' } });
  return web;
}

test('Toques en el teléfono sin cuenta: las cinco pestañas responden al dedo', { timeout: 300_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-mobile-taps-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await exportWeb(folder));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    const context = await browser.newContext({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const url = 'http://127.0.0.1:' + server.address().port;
    const tab = (name) => page.getByRole('tab', { name, exact: true });
    const button = (name) => page.getByRole('button', { name });
    const toggle = (name) => page.getByRole('switch', { name, exact: true });
    const checked = (name) => page.evaluate((label) =>
      document.querySelector(`[role=switch][aria-label="${label}"]`)?.getAttribute('aria-checked'), name);
    const turns = async (name, act) => {
      const before = await checked(name);
      await act();
      await page.waitForFunction(([label, value]) =>
        document.querySelector(`[role=switch][aria-label="${label}"]`)?.getAttribute('aria-checked') !== value, [name, before], { timeout: 3000 });
    };

    // A finger: down, a small slide, up. A pressable that cancels on the slightest move fails here and passes tap().
    async function finger(locator) {
      await locator.scrollIntoViewIfNeeded();
      const box = await locator.boundingBox();
      assert.ok(box, 'el control no está en pantalla');
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      const cdp = await context.newCDPSession(page);
      const at = (dx, dy) => [{ x: x + dx, y: y + dy, id: 1, radiusX: 8, radiusY: 8, force: 1 }];
      try {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0, 0) });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(2, 4) });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } finally {
        await cdp.detach();
      }
    }
    // MACA_TAPS_CAPTURES: folder for the screenshots of the gallery (P-31), at 100 % and with the text at 200 %.
    const captures = process.env.MACA_TAPS_CAPTURES;
    async function capture(file, scale = 1) {
      if (!captures) return;
      await page.evaluate((size) => { document.documentElement.style.fontSize = size; }, `${16 * scale}px`);
      await page.waitForTimeout(300);
      await page.screenshot({ path: join(resolve(captures), file) });
      await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
    }
    const selected = (name) => tab(name).and(page.locator('[aria-selected=true]')).waitFor({ timeout: 5000 });

    await page.goto(url);
    await page.getByLabel('Tu clave secreta').fill(KEY);
    await page.getByLabel('Escríbela otra vez').fill(KEY);
    await page.getByLabel('Escríbela otra vez').press('Enter');
    await selected('Cotizar');

    await suite.test('la barra de pestañas cambia con tap y con un dedo que se mueve', async () => {
      for (const name of ['Pedidos', 'Clientes', 'Catálogo', 'Ajustes', 'Cotizar']) {
        await tab(name).tap();
        await selected(name);
      }
      for (const name of ['Ajustes', 'Catálogo', 'Clientes', 'Pedidos', 'Cotizar']) {
        await finger(tab(name));
        await selected(name);
      }
    });

    await suite.test('Cotizar abre sus tres maneras y vuelve', async () => {
      for (const way of [/^Desde un ramo/, /^Por presupuesto$/, /^Ramo especial$/]) {
        await finger(button(way));
        await button('Regresar a Cotizar').waitFor();
        await finger(button('Regresar a Cotizar'));
        await button(way).waitFor();
      }
    });

    await suite.test('Pedidos: el filtro abre y elige con el dedo', async () => {
      await finger(tab('Pedidos'));
      await finger(button(/^Filtrar pedidos/));
      await finger(page.getByRole('radio', { name: 'Mañana', exact: true }));
      await button('Filtrar pedidos: Mañana').waitFor();
    });

    await suite.test('Clientes: la ficha nueva abre y se cancela', async () => {
      await finger(tab('Clientes'));
      await finger(button('Agregar clienta'));
      await page.getByLabel('Nombre', { exact: true }).waitFor();
      await finger(button('Cancelar'));
      await page.getByLabel('Nombre', { exact: true }).waitFor({ state: 'hidden' });
    });

    await suite.test('Catálogo: el interruptor cambia y «Agregar un ramo» abre', async () => {
      await finger(tab('Catálogo'));
      const name = 'Mostrar lo que no está disponible';
      await turns(name, () => finger(toggle(name)));
      await turns(name, () => toggle(name).tap());
      await finger(button('Agregar un ramo'));
      await page.getByLabel('Nombre del ramo').waitFor();
    });

    // P-31 (fix/modo-sin-cuenta): a new bouquet with nothing written leaves with one «‹ Catálogo», without asking.
    await suite.test('Catálogo: un ramo nuevo vacío sale con un solo «‹ Catálogo»', async () => {
      await finger(button('Regresar a Catálogo'));
      await page.getByLabel('Nombre del ramo').waitFor({ state: 'hidden', timeout: 3000 });
      assert.equal(await button('Descartar cambios').count(), 0, 'un ramo vacío no debería preguntar');
    });

    await suite.test('Catálogo sin cuenta dice dónde está el del taller y «Entrar con mi cuenta» abre Cuenta (P-31 B)', async () => {
      await page.getByText('Tu catálogo del taller está en tu cuenta', { exact: true }).waitFor();
      await capture('sin-cuenta-real-100.png');
      await capture('sin-cuenta-real-200.png', 2);
      await finger(button('Entrar con mi cuenta'));
      await selected('Ajustes');
      await button('Regresar a Ajustes').waitFor();
      await finger(button('Regresar a Ajustes'));
      await finger(tab('Catálogo'));
      await selected('Catálogo');
    });

    await suite.test('Ajustes › Preferencias: los interruptores responden y los apagados dicen por qué', async () => {
      // The new bouquet asks before leaving; the tab bar keeps working under it.
      await tab('Ajustes').tap();
      const discard = button('Descartar cambios');
      if (await discard.isVisible().catch(() => false)) await discard.tap();
      await selected('Ajustes');
      await finger(button(/^Preferencias/));
      for (const name of ['Vibración', 'Reducir movimiento']) {
        await turns(name, () => finger(toggle(name)));
        await turns(name, () => toggle(name).tap());
      }
      await capture('sin-cuenta-real-interruptores-100.png');
      await capture('sin-cuenta-real-interruptores-200.png', 2);
      // Off on the web on purpose: the reason is written in the row itself.
      for (const name of ['Sonidos', 'Avisos de pedidos']) {
        const control = toggle(name);
        assert.equal(await control.getAttribute('aria-disabled'), 'true', `${name} debería estar apagado en la web`);
        assert.equal(await control.getByText('Solo en la app del teléfono', { exact: true }).count(), 1, `${name} no dice por qué está apagado`);
      }
    });

    await suite.test('Ajustes › Precios sin cuenta dice cómo cambiarlos', async () => {
      await finger(button('Regresar a Ajustes'));
      await finger(button(/^Precios y descuentos/));
      await page.getByText('Para cambiar precios, entra con tu cuenta en «Cuenta».', { exact: true }).waitFor();
      await finger(button('Regresar a Ajustes'));
      await button(/^Cuenta/).waitFor();
    });

    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
    // mkdtemp owns this single child of the system's temporary directory.
    if (dirname(folder) === resolve(tmpdir())) await rm(folder, { recursive: true, force: true });
  }
});
