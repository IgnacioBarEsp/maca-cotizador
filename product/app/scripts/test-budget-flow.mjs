// Edge walkthrough of «Por presupuesto» (#48, P-09 A, F-04) at 360 × 800 and 320 × 640, and at both with every text at
// 200 %. The fixture (?presupuesto) has four bouquets at $520, $780, $1,040 and $1,560 al 100 %, Luna also in «Grande»,
// and an accepted Luna at $750.00. It measures:
// - $900: the bouquets that fit, closest first, with «ganas» and «último» on one line; Sol is charged $900.00;
// - picking Sol: the editor at $900.00 with «Presupuesto $900.00» and no «cambió a» notice;
// - ‹ Por presupuesto keeps the amount and the list;
// - $300: none fits, the 3 closest with «desde», and the editor at 100 % with «te pasas $220.00».
// Fictitious data only (D-031). Run it with node --test scripts/test-budget-flow.mjs; MACA_BUDGET_CAPTURE_DIR keeps captures.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { brokenWords, scaleEveryText, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const captureDir = process.env.MACA_BUDGET_CAPTURE_DIR;
const photo = resolve(import.meta.dirname, '../../../docs/residencia/landing-archivo/assets/fotos/demo-rosas-pastel.webp');
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');

test('Por presupuesto en Edge (#48, F-04)', { timeout: 400_000 }, async () => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-presupuesto-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'settings-routes', wrapper: 'SettingsFixture', photo }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    if (captureDir) await mkdir(captureDir, { recursive: true });
    const url = 'http://127.0.0.1:' + server.address().port;

    for (const [width, height, percent] of [[360, 800, 100], [320, 640, 100], [360, 800, 200], [320, 640, 200]]) {
      const size = `${width} × ${height}, texto al ${percent} %`;
      const errors = [];
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
      await scaleEveryText(context);
      const page = await context.newPage();
      page.setDefaultTimeout(8000);
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
      await page.route('**/*', (route) => route.request().url().startsWith(url + '/') ? route.continue() : route.abort());

      let taps = 0;
      const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' }).filter({ visible: true }).first();
      const text = (name) => page.getByText(name, { exact: typeof name === 'string' }).filter({ visible: true }).first();
      const tap = async (locator) => { taps += 1; await locator.click(); };
      const amount = () => page.getByLabel('Cuánto tiene la clienta', { exact: true });
      const rows = () => page.evaluate(() => [...document.querySelectorAll('[role=list] [role=button]')]
        .filter((node) => node.getClientRects().length).map((node) => node.getAttribute('aria-label')));
      const capture = async (name) => {
        if (!captureDir) return;
        await page.evaluate(() => document.fonts.ready.then(() => true));
        await page.screenshot({ path: join(captureDir, `${name}-${width}-${percent}.png`), animations: 'disabled' });
      };
      const fits = async (name) => {
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: desborde (${size})`);
        const small = await page.evaluate(() => [...document.querySelectorAll('[role=button],input')]
          .filter((node) => node.getClientRects().length && !node.closest('[aria-hidden=true]'))
          .map((node) => ({ name: node.getAttribute('aria-label') ?? node.textContent, box: node.getBoundingClientRect() }))
          .filter(({ box }) => box.height < 47.5).map(({ name }) => name));
        assert.deepEqual(small, [], `${name}: controles de menos de 48 px (${size})`);
        assert.deepEqual(await brokenWords(page), [], `${name}: palabras partidas (${size})`);
      };

      // 1. Cotizar › «Por presupuesto»: the amount, empty, with the keyboard open.
      await page.goto(url + '/?presupuesto&photo');
      await setTextSize(page, percent);
      await tap(page.getByRole('tab', { name: 'Cotizar', exact: true }));
      await tap(button(/^Por presupuesto/));
      await text('Por presupuesto').waitFor();
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Cuánto tiene la clienta', `el monto abre con el teclado (${size})`);
      await text(/^Escribe cuánto tiene la clienta/).waitFor();
      await fits('Monto vacío');
      await capture('presupuesto-vacio');

      // 2. $900: Luna ($780, último $750), Sol (se cobra $900) and the $520 bouquet; Atardecer and Luna Grande don't fit.
      taps += 1;
      await amount().fill('900');
      await page.waitForFunction(() => document.querySelectorAll('[role=list] [role=button]').length >= 3);
      const fitting = await rows();
      assert.deepEqual(fitting.map((label) => label.split(',')[0]), ['Ramo Luna', 'Ramo Sol', 'Ramo ficticio'], `orden por cercanía (${size})`);
      assert.match(fitting[0], /\$780\.00, ganas \$480\.00 · último \$750\.00$/);
      assert.match(fitting[1], /\$1,040\.00, se cobra \$900\.00, ganas \$500\.00$/);
      await text('ganas $480.00 · último $750.00').waitFor();
      await fits('Ramos que entran');
      await capture('presupuesto-900');

      // 3. Pick Sol: the editor charges $900.00, says «Presupuesto $900.00» and stays quiet about the 100 %.
      await tap(button(/^Ramo Sol,/));
      await text('Ajustar la cotización').waitFor();
      assert.equal(taps, 4, `F-04 llega al editor en 4 toques (${size})`);
      await button('Por presupuesto').waitFor();
      assert.equal(await page.getByLabel('Tu precio final, lo que vas a cobrar').inputValue(), '900.00');
      assert.equal((await page.getByTestId('quote-budget').textContent()).trim(), 'Presupuesto $900.00');
      assert.equal(await page.getByText(/cambió a/).count(), 0, `sin «El precio al 100 % cambió a…» (${size})`);
      await fits('Editor con presupuesto');
      await capture('presupuesto-editor');

      // 4. ‹ Por presupuesto keeps the amount and its list.
      await button('Por presupuesto').click();
      await text('Por presupuesto').waitFor();
      assert.equal(await amount().inputValue(), '900');
      assert.equal((await rows()).length, 3);

      // 5. $300: none fits; the 3 closest by their lowest normal price, then the editor at 100 % with «te pasas».
      await amount().fill('300');
      await text('Ningún ramo entra en $300.00. Los más cercanos:').waitFor();
      const closest = await rows();
      assert.deepEqual(closest.map((label) => label.split(',')[0]), ['Ramo ficticio', 'Ramo Luna', 'Ramo Sol'], `los 3 más cercanos (${size})`);
      assert.match(closest[0], /\$520\.00, desde \$350\.00$/);
      await fits('Ninguno entra');
      await capture('presupuesto-ninguno');
      await button(/^Ramo ficticio,/).click();
      await text('Ajustar la cotización').waitFor();
      assert.equal(await page.getByLabel('Tu precio final, lo que vas a cobrar').inputValue(), '520.00');
      assert.equal((await page.getByTestId('quote-budget').textContent()).trim(), 'Presupuesto $300.00 · te pasas $220.00');
      await fits('Editor que se pasa');
      await capture('presupuesto-te-pasas');

      assert.deepEqual(errors, [], `errores de consola (${size})`);
      await context.close();
    }
  } finally {
    await browser?.close();
    server?.close();
    await rm(folder, { recursive: true, force: true });
  }
});
