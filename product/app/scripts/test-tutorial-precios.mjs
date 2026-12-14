// #352 (P-39, variant B): Edge walkthrough of the tutorial of Precios y descuentos. No notice on entering; touching a
// price writes one line inside the chosen row, between the row and the ruler, in a polite live region that never takes the
// focus; letting go of the ruler says where the price ended. «Entendido» marks it once; Ayuda › «Cómo sale el precio»
// shows it again without touching the mark. At 360 × 800 with the text at 100 % and at 200 %: targets of 48 px, and at
// 200 % the row, the line and the ruler fit together on screen. Fictitious data from the settings-routes fixture only.
// Run locally with node --test scripts/test-tutorial-precios.mjs; MACA_TUTORIAL_CAPTURE_DIR keeps the captures.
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
const captureDir = process.env.MACA_TUTORIAL_CAPTURE_DIR;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');

test('Tutorial de Precios y descuentos en Edge (P-39)', { timeout: 300_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-tutorial-precios-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'settings-routes', wrapper: 'SettingsFixture' }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    if (captureDir) await mkdir(captureDir, { recursive: true });
    const url = 'http://127.0.0.1:' + server.address().port;

    for (const percent of [100, 200]) {
      await suite.test(`360 × 800, texto al ${percent} %`, async () => {
        const errors = [];
        const context = await browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
        await scaleEveryText(context);
        const page = await context.newPage();
        page.setDefaultTimeout(8000);
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
        await page.route('**/*', (route) => route.request().url().startsWith(url + '/') ? route.continue() : route.abort());
        const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' }).filter({ visible: true });
        const live = page.locator('[aria-live="polite"]').filter({ hasText: /lo das en|Queda en/ });
        const slider = page.getByRole('slider').filter({ visible: true });
        const marks = () => page.evaluate(() => Number(globalThis.tutorialMarks) || 0);
        const target = async (control) => {
          const box = await control.boundingBox();
          assert.ok(box && box.height >= 48 && box.width >= 48, 'objetivo menor a 48 px: ' + JSON.stringify(box));
        };
        const onScreen = async (control, what) => {
          const box = await control.boundingBox();
          assert.ok(box && box.y >= 0 && box.y + box.height <= 800, `${what} fuera de la pantalla: ${JSON.stringify(box)}`);
        };
        const capture = async (name) => {
          if (captureDir) await page.screenshot({ path: join(captureDir, `tutorial-precios-${name}-${percent}.png`) });
        };
        const openPrices = async (query) => {
          await page.goto(url + '/' + query);
          await setTextSize(page, percent);
          await page.getByRole('tab', { name: 'Ajustes', exact: true }).click();
          await button(/^Precios y descuentos/).click();
          await page.getByRole('heading', { name: 'Precios y descuentos', exact: true }).waitFor();
        };

        await openPrices('?tutorial');
        // Her bouquet names the example; no notice on entering (rule 8).
        await page.getByText(/^Con tu ramo «Ramo ficticio» · te cuesta \$/).waitFor();
        assert.equal(await live.count(), 0, 'no hay aviso al entrar');
        await capture('entrar');

        // Calcular porcentaje carries the same line inside its result, live and under the same mark (ronda1 §4).
        await button('Calcular porcentaje').click();
        const calculated = page.locator('[aria-live="polite"]').filter({ hasText: /^Lo das en / });
        await calculated.waitFor();
        assert.match(await calculated.innerText(), /^Lo das en \$[\d,]+: es .+ con 20 % menos y (te quedan|pierdes) \$[\d,]+\.$/);
        await page.getByRole('slider').filter({ visible: true }).press('ArrowLeft');
        await calculated.filter({ hasText: / con 21 % menos / }).waitFor();
        assert.notEqual(await page.evaluate(() => document.activeElement?.getAttribute('role')), null, 'el foco no se pierde');
        await capture('calcular');
        assert.equal(await marks(), 0, 'Calcular porcentaje no marca el tutorial');
        await button('Regresar a Precios y descuentos').click();
        await page.getByRole('heading', { name: 'Precios y descuentos', exact: true }).waitFor();

        // Touch the full price (first row): where its price comes from, without moving the focus.
        const base = button(/^Seleccionar /).first();
        const baseName = (await base.getAttribute('aria-label')).replace(/^Seleccionar /, '');
        await base.click();
        await live.first().waitFor();
        assert.match(await live.first().innerText(),
          /^Te cuesta \$[\d,]+ y .+ lo multiplica por [\d.]+: lo das en \$[\d,]+ y te quedan \$[\d,]+\. Desliza para cambiarlo\.$/);
        assert.equal(await page.evaluate(() => !!document.activeElement?.closest('[aria-live]')), false, 'el foco no va a la línea');
        assert.equal(await button('Entendido').count(), 0, '«Entendido» llega al soltar');
        await target(slider);
        await capture('normal');

        // Touch a discount further down: at 200 % «reveal» brings up the row, its line and the ruler together.
        const discount = button(/^Seleccionar /).nth(1);
        const discountName = (await discount.getAttribute('aria-label')).replace(/^Seleccionar /, '');
        await discount.click();
        await live.first().filter({ hasText: /; .+ le (baja|sube)/ }).waitFor();
        assert.match(await live.first().innerText(),
          new RegExp(`^.+ lo das en \\$[\\d,]+; ${discountName.replace(/[%]/g, '%')} le (baja|sube) \\d+ %: lo das en \\$[\\d,]+ y te quedan \\$[\\d,]+\\. Desliza para cambiarlo\\.$`));
        await page.waitForTimeout(150);
        await onScreen(button('Seleccionar ' + discountName), 'la fila');
        await onScreen(live.first(), 'la línea');
        await onScreen(slider, 'la regla');
        await capture('descuento');

        // Let go of the ruler (one step from the keyboard, like the screen reader's adjust): it says where it ended and the
        // focus stays on the ruler.
        await slider.focus();
        await page.keyboard.press('ArrowRight');
        await live.first().filter({ hasText: /^Queda en/ }).waitFor();
        assert.match(await live.first().innerText(), /^Queda en \$[\d,]+ y (te quedan|pierdes) \$[\d,]+\.$/);
        assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('role')), 'slider', 'el foco se queda en la regla');
        const understood = button('Entendido');
        await target(understood);
        await capture('soltar');
        assert.equal(await marks(), 0, 'nada se marca antes de «Entendido»');
        await understood.click();
        assert.equal(await live.count(), 0);
        assert.equal(await marks(), 1, '«Entendido» lo marca como visto');
        await button('Seleccionar ' + baseName).click();
        await page.waitForTimeout(150);
        assert.equal(await live.count(), 0, 'visto, ya no aparece solo');
        assert.ok(await button('Guardar precios').isVisible(), 'nunca guarda por ella');

        // Ayuda › «Volver a ver» › «Cómo sale el precio»: from step 1, and the mark does not change.
        await button('Descartar cambios').click();
        await button('Regresar a Ajustes').first().click();
        await button(/^Ayuda/).click();
        await page.getByRole('heading', { name: 'Volver a ver', exact: true }).waitFor();
        await target(button('Cómo sale el precio'));
        await capture('ayuda');
        await button('Cómo sale el precio').click();
        await page.getByRole('heading', { name: 'Precios y descuentos', exact: true }).waitFor();
        await button('Seleccionar ' + baseName).click();
        await live.first().filter({ hasText: /^Te cuesta/ }).waitFor();
        await slider.focus();
        await page.keyboard.press('ArrowLeft');
        await button('Entendido').click();
        assert.equal(await marks(), 1, 'desde Ayuda no cambia la marca');

        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'sin desplazamiento lateral');
        assert.deepEqual(errors, []);
        await context.close();
      });
    }
  } finally {
    await browser?.close();
    await new Promise((done) => (server ? server.close(done) : done()));
    await rm(folder, { recursive: true, force: true });
  }
});
