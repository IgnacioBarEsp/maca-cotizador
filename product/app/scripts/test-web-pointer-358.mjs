// #358: on the web, Preferencias and Precios y descuentos in Edge, at 1280 × 800 with mouse and 360 × 800 with touch.
// Checks the hand cursor on everything that can be pressed, that a phone-only switch looks off and says why in its own
// row, and that a double click or double tap on «Quitar» leaves «Quitaste …» with «Deshacer» in sight and nothing else.
//   node --test scripts/test-web-pointer-358.mjs        (MACA_PLAYWRIGHT_MODULE if Playwright is not in node_modules)
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const { chromium } = await import(process.env.MACA_PLAYWRIGHT_MODULE ? pathToFileURL(resolve(process.env.MACA_PLAYWRIGHT_MODULE)).href : 'playwright');

test('Web: cursor de mano, interruptores del teléfono y doble clic en Precios (#358)', { timeout: 420_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-web-358-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'settings-routes', wrapper: 'SettingsFixture' }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    const url = 'http://127.0.0.1:' + server.address().port;
    for (const [name, options] of [['ratón 1280 × 800', { viewport: { width: 1280, height: 800 } }],
      ['toque 360 × 800', { viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true }]]) {
      const touch = !!options.hasTouch;
      const context = await browser.newContext({ ...options, reducedMotion: 'reduce' });
      const page = await context.newPage();
      page.setDefaultTimeout(8000);
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      const button = (label) => page.getByRole('button', { name: label, exact: typeof label === 'string' });
      const press = (locator) => touch ? locator.tap() : locator.click();
      const twice = async (locator) => {
        await locator.scrollIntoViewIfNeeded();
        const box = await locator.boundingBox();
        const x = box.x + box.width / 2;
        const y = box.y + box.height / 2;
        if (touch) { await page.touchscreen.tap(x, y); await page.touchscreen.tap(x, y); } else await page.mouse.dblclick(x, y);
      };
      const state = () => page.evaluate(() => ({
        prices: [...document.querySelectorAll('[aria-label^="Seleccionar"]')].map((node) => node.getAttribute('aria-label')),
        undo: [...document.querySelectorAll('[aria-label^="Deshacer"]')].length,
        text: document.body.innerText,
      }));
      await page.goto(url);
      await page.getByRole('tab', { name: 'Ajustes', exact: true }).click();

      await suite.test(`${name}: Preferencias, mano en lo que responde y «Sonidos» apagado con su razón`, async () => {
        await press(button(/^Preferencias/));
        await page.getByRole('heading', { name: 'Preferencias' }).waitFor();
        const rows = await page.evaluate(() => [...document.querySelectorAll('[role=switch]')].map((node) => ({
          label: node.getAttribute('aria-label'), disabled: node.getAttribute('aria-disabled') === 'true',
          cursor: getComputedStyle(node).cursor, opacity: getComputedStyle(node).opacity, switchOpacity: Number(getComputedStyle(node.querySelector('[aria-hidden=true]') ?? node).opacity), text: node.textContent })));
        for (const row of rows.filter((item) => !item.disabled)) assert.equal(row.cursor, 'pointer', `${row.label}: sin mano`);
        const sounds = rows.find((row) => row.label === 'Sonidos');
        assert.ok(sounds?.disabled, 'Sonidos debería estar apagado en la web');
        assert.equal(sounds.cursor, 'not-allowed');
        assert.equal(sounds.opacity, '1', 'la razón no se atenúa');
        assert.ok(sounds.switchOpacity < 0.7, 'el interruptor de Sonidos debería verse apagado');
        assert.match(sounds.text, /Solo en la app del teléfono/);
        const noHand = await page.evaluate(() => [...document.querySelectorAll('[role=button],[role=tab],[role=radio],[role=checkbox]')]
          .filter((node) => node.getClientRects().length && node.getAttribute('aria-disabled') !== 'true' && getComputedStyle(node).cursor !== 'pointer')
          .map((node) => node.getAttribute('aria-label')));
        assert.deepEqual(noHand, []);
      });

      await suite.test(`${name}: Precios, doble clic en una fila y en «Quitar» dejan «Deshacer» a la vista`, async () => {
        await press(button('Regresar a Ajustes'));
        await press(button(/^Precios y descuentos/));
        await button('Seleccionar Al 67 %').waitFor();
        const start = await state();
        await twice(button('Seleccionar Al 67 %'));
        assert.deepEqual((await state()).prices, start.prices, 'doble clic en una fila no quita nada');
        await press(button('Seleccionar Al 67 %'));
        await twice(button('Quitar Al 67 %'));
        const after = await state();
        assert.deepEqual(after.prices, start.prices.filter((label) => label !== 'Seleccionar Al 67 %'));
        assert.equal(after.undo, 1, '«Deshacer» a la vista');
        assert.match(after.text, /Quitaste Al 67 %\./);
        assert.doesNotMatch(after.text, /Descartaste/, 'el segundo clic no debe caer en «Descartar cambios»');
        await press(page.getByRole('button', { name: /^Deshacer/ }));
        assert.deepEqual((await state()).prices, start.prices);
      });
      await suite.test(`${name}: sin errores en la página`, () => assert.deepEqual(errors, []));
      await context.close();
    }
  } finally {
    await browser?.close();
    server?.close();
    await rm(folder, { recursive: true, force: true });
  }
});
