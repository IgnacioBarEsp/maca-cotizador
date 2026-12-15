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
        const live = page.locator('[aria-live="polite"]').filter({ hasText: /lo vendes en|Ahora es/ });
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
        const calculated = page.locator('[aria-live="polite"]').filter({ hasText: /^Es \d+ % / });
        await calculated.waitFor();
        assert.match(await calculated.innerText(), /^Es 20 % menos que tu primer precio( y pierdes \$[\d,]+\.\d{2})?\.$/);
        await page.getByRole('slider').filter({ visible: true }).press('ArrowLeft');
        await calculated.filter({ hasText: /^Es 21 % menos / }).waitFor();
        // INFORME-GEMINI-387 Major 1: the figures sit inside the slider's box, so its focus ring never crosses them.
        const inside = await page.getByRole('slider').filter({ visible: true }).evaluate((element) => {
          const box = element.getBoundingClientRect();
          return [...element.querySelectorAll('div')].filter((node) => !node.children.length && /^\d+$/.test(node.textContent ?? ''))
            .filter((node) => { const range = document.createRange(); range.selectNodeContents(node); const r = range.getBoundingClientRect();
              return !(r.left >= box.left + 2 && r.right <= box.right - 2 && r.bottom <= box.bottom); })
            .map((node) => { const range = document.createRange(); range.selectNodeContents(node); const r = range.getBoundingClientRect(); return `${node.textContent} ${Math.round(r.left)}..${Math.round(r.right)} y${Math.round(r.top)}..${Math.round(r.bottom)} en ${Math.round(box.left)}..${Math.round(box.right)} y${Math.round(box.top)}..${Math.round(box.bottom)}`; });
        });
        assert.deepEqual(inside, [], 'las cifras de Calcular porcentaje quedan dentro del borde de su foco');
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
          /^Te cuesta \$[\d,]+\.\d{2} y aquí lo vendes en [\d.]+ veces eso: \$[\d,]+\.\d{2}\. Desliza para cambiarlo\.$/);
        // Round 2 (Blocker): the row's name, her data, never enters the sentence.
        assert.equal((await live.first().innerText()).includes(baseName), false, 'el nombre de la fila no entra en la línea');
        assert.equal(await page.evaluate(() => !!document.activeElement?.closest('[aria-live]')), false, 'el foco no va a la línea');
        assert.equal(await button('Entendido').count(), 0, '«Entendido» llega al soltar');
        await target(slider);
        await capture('normal');

        // Touch a discount further down: at 200 % «reveal» brings up the row, its line and the ruler together.
        const discount = button(/^Seleccionar /).nth(1);
        const discountName = (await discount.getAttribute('aria-label')).replace(/^Seleccionar /, '');
        await discount.click();
        await live.first().filter({ hasText: /^Aquí es / }).waitFor();
        assert.match(await live.first().innerText(),
          /^Aquí es (\d+ % (menos|más) que|lo mismo que) tu primer precio, que es \$[\d,]+\.\d{2}: lo vendes en \$[\d,]+\.\d{2}( y pierdes \$[\d,]+\.\d{2})?\. Desliza para cambiarlo\.$/);
        assert.equal((await live.first().innerText()).includes(discountName), false, 'el nombre del descuento no entra en la línea');
        // The figures of the ruler grow with the text up to 200 % (round 2, Major 4).
        const figure = await slider.evaluate((element) => {
          const label = [...element.querySelectorAll('div')].find((node) => !node.children.length && /^\d\.\d$/.test(node.textContent ?? ''));
          return label ? Number.parseFloat(getComputedStyle(label).fontSize) : 0;
        });
        assert.ok(figure >= 11 * Math.min(percent, 200) / 100 - 0.5, 'las cifras de la regla crecen con el texto: ' + figure);
        await page.waitForTimeout(150);
        await onScreen(button('Seleccionar ' + discountName), 'la fila');
        await onScreen(live.first(), 'la línea');
        await onScreen(slider, 'la regla');
        await capture('descuento');

        // Let go of the ruler (one step from the keyboard, like the screen reader's adjust): it says where it ended and the
        // focus stays on the ruler.
        await slider.focus();
        await page.keyboard.press('ArrowRight');
        await live.first().filter({ hasText: /^Ahora es/ }).waitFor();
        assert.match(await live.first().innerText(), /^Ahora es (\d+ % (menos|más) que|lo mismo que) tu primer precio: lo vendes en \$[\d,]+\.\d{2}( y pierdes \$[\d,]+\.\d{2})?\.$/);
        assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('role')), 'slider', 'el foco se queda en la regla');
        const understood = button('Entendido');
        await target(understood);
        // Round 2 (Major 4): «Entendido» and «Quitar» keep 8 px of air from the ruler, and «Quitar» is not underlined.
        // Lote 1: a tier named «Al N %» shows its real percentage while it is edited, so after the step it may be renamed.
        const remove = button(/^Al \d+ %$/.test(discountName) ? /^Quitar Al \d+ %$/ : 'Quitar ' + discountName);
        await target(remove);
        const [above, ruler, below] = await Promise.all([understood.boundingBox(), slider.boundingBox(), remove.boundingBox()]);
        assert.ok(ruler.y - (above.y + above.height) >= 7.5, 'aire entre «Entendido» y la regla: ' + (ruler.y - above.y - above.height));
        assert.ok(below.y - (ruler.y + ruler.height) >= 7.5, 'aire entre la regla y «Quitar»: ' + (below.y - ruler.y - ruler.height));
        assert.equal(await remove.getByText('Quitar', { exact: true }).evaluate((node) => getComputedStyle(node).textDecorationLine), 'none');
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
        // A double click on «Descartar cambios» (#380 review, #387 Major): the first click discards, the block of «Guardar
        // precios» closes and the rows below rise. A second click inside 600 ms on «Calcular porcentaje», wherever it now
        // is, must not open the calculator. Playwright's dblclick fires both clicks before React re-renders, so the test
        // clicks, waits for the discard to show in the DOM, and clicks again on the risen row.
        const firstClick = Date.now();
        await button('Descartar cambios').click();
        await page.getByText(/^Descartaste /).waitFor({ timeout: 400 });
        const risen = await button('Calcular porcentaje').boundingBox();
        await page.mouse.click(risen.x + risen.width / 2, risen.y + risen.height / 2);
        assert.ok(Date.now() - firstClick < 550, 'el segundo clic llega dentro de la ventana de 600 ms: ' + (Date.now() - firstClick));
        await page.waitForTimeout(150);
        assert.equal(await button('Regresar a Precios y descuentos').count(), 0, 'el segundo clic no abre la calculadora');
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

        // With two or more bouquets with a cost, «Cambiar» opens them in place (ronda1 §2); with one, there is nothing to change.
        await openPrices('?tutorial&presupuesto');
        const change = button('Cambiar el ramo del ejemplo');
        await target(change);
        await capture('con-cambiar');
        await change.click();
        const bouquets = page.getByRole('radio').filter({ visible: true });
        assert.ok(await bouquets.count() >= 2, 'la lista de sus ramos se abre en su lugar');
        await capture('cambiar');
        await bouquets.nth(1).click();
        await button('Listo, cerrar tus ramos').click();
        await page.getByText(/^Con tu ramo «Ramo (Luna|Sol|Atardecer|Jardín|ficticio)» · te cuesta \$/).waitFor();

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
