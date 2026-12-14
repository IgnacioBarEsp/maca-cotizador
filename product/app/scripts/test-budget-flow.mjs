// Edge walkthrough of «Por presupuesto» (#48, P-09 A, F-04) at 360 × 800 and 320 × 640, and at both with every text at
// 200 %. The fixture (?presupuesto) has five bouquets at $520, $780, $1,040, $1,560 and $10,400 al 100 %, Luna also in
// «Grande», and an accepted Luna at $750.00. It measures:
// - $900: the bouquets that fit, closest first, with «ganas» and «último» on one line; Sol shows what is charged, $900.00,
//   and «normal $1,040.00» below;
// - picking Sol: the editor at $900.00 with «Presupuesto $900.00», recipe changes inside and outside the normal floor (m1);
// - ‹ Regresar a Por presupuesto keeps the amount and the list;
// - $12,500: Jardín at $10,400.00 comes first, stacks at 200 %, fits on screen and opens the editor at $10,400.00 (m2);
// - «1.250» (and «12.500»): the amount isn't understood, red underline, says so and lists nothing (m5); «12345678» says the top (nit 4);
// - $300: none fits, the 3 closest with «desde», and the editor at 100 % with «te pasas $220.00»;
// - «Hacer otra versión» on a sent budget quote keeps the $900 budget;
// - an active promotion does not lower the floor (?promo).
// In the editor the price is never cut and the budget line wraps between words, never inside an amount.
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

test('Por presupuesto en Edge (#48, F-04)', { timeout: 400_000 }, async (t) => {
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
      await t.test(size, async () => {
        const errors = [];
        const layoutFindings = [];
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
          if (!await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)) {
            layoutFindings.push(`${name}: desborde (${size})`);
          }
          const small = await page.evaluate(() => [...document.querySelectorAll('[role=button],input')]
            .filter((node) => node.getClientRects().length && !node.closest('[aria-hidden=true]'))
            .map((node) => ({ name: node.getAttribute('aria-label') ?? node.textContent, box: node.getBoundingClientRect() }))
            .filter(({ box }) => box.height < 47.5).map(({ name }) => name));
          if (small.length > 0) layoutFindings.push(`${name}: controles de menos de 48 px: ${small.join(', ')} (${size})`);
          const broken = await brokenWords(page);
          if (broken.length > 0) layoutFindings.push(`${name}: palabras partidas/desborde: ${broken.join(', ')} (${size})`);
        };
      const budgetLine = async () => (await page.getByTestId('quote-budget').textContent()).replace(/\u00a0/g, ' ').trim();
      // The price field shows every figure, and each amount of the budget line sits whole on one line.
      const editorWhole = async (name) => {
        const price = page.getByLabel('Tu precio final, lo que vas a cobrar');
        assert.ok(await price.evaluate((input) => input.scrollWidth <= input.clientWidth + 1),
          `${name}: el precio final se corta (${size})`);
        const amounts = await page.getByTestId('quote-budget').evaluate((line) => {
          const found = [];
          const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            for (const match of node.textContent.matchAll(/\$[\d,]+\.\d\d/g)) {
              const range = document.createRange();
              range.setStart(node, match.index);
              range.setEnd(node, match.index + match[0].length);
              const boxes = [...range.getClientRects()].filter((box) => box.width > 0);
              if (boxes.length !== 1 || boxes[0].right > innerWidth) found.push(match[0]);
            }
          }
          return found;
        });
        assert.deepEqual(amounts, [], `${name}: monto partido o fuera de la pantalla (${size})`);
      };

      // 1. Cotizar › «Por presupuesto» (64 × 64 px photo row): the amount, empty, with the keyboard open.
      await page.goto(url + '/?presupuesto&photo');
      await setTextSize(page, percent);
      await tap(page.getByRole('tab', { name: 'Cotizar', exact: true }));
      const wayPhotos = await page.evaluate(() => ['Desde un ramo', 'Por presupuesto'].map((label) => {
        const row = [...document.querySelectorAll('[role=button]')].find((node) => (node.getAttribute('aria-label') ?? '').startsWith(label));
        const img = row?.querySelector('img');
        const box = img?.getBoundingClientRect();
        return box ? [Math.round(box.width), Math.round(box.height)] : null;
      }));
      assert.deepEqual(wayPhotos, [[64, 64], [64, 64]], `fila de 64 × 64 px en Cotizar (${size})`);
      await tap(button(/^Por presupuesto/));
      await text('Por presupuesto').waitFor();
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Cuánto tiene la clienta', `el monto abre con el teclado (${size})`);
      await text(/^Escribe cuánto tiene la clienta/).waitFor();
      await fits('Monto vacío');
      await capture('presupuesto-vacio');

      // 2. $900: Luna ($780, último $750), Sol ($900, normal $1,040) and the $520 bouquet; Atardecer and Luna Grande don't fit.
      taps += 1;
      await amount().fill('900');
      await page.waitForFunction(() => document.querySelectorAll('[role=list] [role=button]').length >= 3);
      const fitting = await rows();
      assert.deepEqual(fitting.map((label) => label.split(',')[0]), ['Ramo Luna', 'Ramo Sol', 'Ramo ficticio'], `orden por cercanía (${size})`);
      assert.match(fitting[0], /\$780\.00, ganas \$480\.00 · último \$750\.00$/);
      assert.match(fitting[1], /\$900\.00, normal \$1,040\.00 · ganas \$500\.00$/);
      await text('normal $1,040.00 · ganas $500.00').waitFor();
      await text('ganas $480.00 · último $750.00').waitFor();
      await fits('Ramos que entran');
      await capture('presupuesto-900');

      // 3. Pick Sol: the editor charges $900.00, says «Presupuesto $900.00» and stays quiet about the 100 %.
      await tap(button(/^Ramo Sol,/));
      await text('Ajustar la cotización').waitFor();
      assert.equal(taps, 4, `F-04 llega al editor en 4 toques (${size})`);
      await button('Regresar a Por presupuesto').waitFor();
      assert.equal(await page.getByLabel('Tu precio final, lo que vas a cobrar').inputValue(), '900.00');
      assert.equal(await budgetLine(), 'Presupuesto $900.00');
      await editorWhole('Editor con presupuesto');
      assert.equal(await page.getByText(/cambió a/).count(), 0, `sin «El precio al 100 % cambió a…» (${size})`);
      await fits('Editor con presupuesto');
      await capture('presupuesto-editor');
      // Changing the recipe keeps the $900.00 amount: quiet while $900 stays between normal floor and 100 %, warning outside (m1).
      const roseQty = page.locator('input[aria-label^="Cantidad de Rosa ficticia"]').first();
      await roseQty.fill('4.5');
      assert.equal(await page.getByLabel('Tu precio final, lo que vas a cobrar').inputValue(), '900.00', `el monto escrito se queda al cambiar la receta (${size})`);
      assert.equal(await page.getByText(/cambió a/).count(), 0, `sigue callado dentro del piso normal (${size})`);
      await roseQty.fill('6');
      await text('El precio al 100 % cambió a $1,560.00.').waitFor();
      await fits('Editor con aviso bajo el piso normal');
      await capture('presupuesto-aviso-100');
      await roseQty.fill('3');
      await text('El precio al 100 % cambió a $780.00.').waitFor();
      await roseQty.fill('4');
      assert.equal(await page.getByText(/cambió a/).count(), 0);

      // 4. ‹ Regresar a Por presupuesto keeps the amount and its list.
      await button('Regresar a Por presupuesto').click();
      await button('Guardar borrador').click();
      await text('Por presupuesto').waitFor();
      assert.equal(await amount().inputValue(), '900');
      assert.equal((await rows()).length, 3);

      // 4b. $12,500: Ramo Jardín ($10,400.00, five figures) first; stacks at 200 %, no figure leaves the screen (m2), and editor keeps it whole.
      await amount().fill('12,500');
      await page.waitForFunction(() => document.querySelectorAll('[role=list] [role=button]').length >= 6);
      const wide = await rows();
      assert.equal(wide[0].split(',')[0], 'Ramo Jardín', `el más cercano a $12,500 (${size})`);
      assert.match(wide[0], /\$10,400\.00, ganas \$6,400\.00$/);
      const figuresOut = await page.evaluate(() => [...document.querySelectorAll('[role=list] [role=button] *')]
        .filter((node) => node.childElementCount === 0 && /^\$[\d,]+\.\d\d$/.test(node.textContent ?? ''))
        .filter((node) => { const box = node.getBoundingClientRect(); return box.right > innerWidth || node.scrollWidth > node.clientWidth + 1; })
        .map((node) => node.textContent));
      assert.deepEqual(figuresOut, [], `cifras fuera de la pantalla (${size})`);
      if (percent === 200) {
        const stackedRow = await page.evaluate(() => {
          const row = document.querySelector('[role=list] [role=button]');
          const img = row?.querySelector('img');
          const name = [...(row?.querySelectorAll('div') ?? [])].find((node) => node.textContent === 'Ramo Jardín');
          return Boolean(img && name && img.getBoundingClientRect().bottom <= name.getBoundingClientRect().top + 1);
        });
        assert.ok(stackedRow, `al 200 % la fila apila la foto arriba (${size})`);
      }
      await fits('Ramo de cinco cifras');
      await capture('presupuesto-cinco-cifras');
      await button(/^Ramo Jardín,/).click();
      await text('Ajustar la cotización').waitFor();
      assert.equal(await page.getByLabel('Tu precio final, lo que vas a cobrar').inputValue(), '10400.00');
      assert.equal(await budgetLine(), 'Presupuesto $12,500.00');
      await editorWhole('Editor con Ramo Jardín');
      await fits('Editor con Ramo Jardín');
      await button('Regresar a Por presupuesto').click();
      await text('Por presupuesto').waitFor();
      assert.equal(await amount().inputValue(), '12,500');

      // 4c. «1.250» (and «12.500», con punto de miles) is not an amount: red underline, says so and nothing is listed (m5); «12345678» says the top (nit 4).
      for (const bad of ['1.250', '12.500']) {
        await amount().fill(bad);
        await text('No entiendo ese monto. Escríbelo así: 1250 o 1,250.50.').waitFor();
        assert.equal((await rows()).length, 0, `sin ramos con «${bad}» (${size})`);
        assert.equal(await page.getByRole('button', { name: 'Armar uno desde cero', exact: true }).count(), 0, `sin Armar desde cero con «${bad}» (${size})`);
        if (bad === '1.250') {
          const redUnderline = await page.evaluate(() => {
            const err = [...document.querySelectorAll('div')].find((node) => node.textContent === 'No entiendo ese monto. Escríbelo así: 1250 o 1,250.50.');
            const input = document.querySelector('input[aria-label="Cuánto tiene la clienta"]');
            const line = [...(input?.parentElement?.children ?? [])].find((node) => parseFloat(getComputedStyle(node).borderBottomWidth) > 0);
            return Boolean(err && line && getComputedStyle(err).color === getComputedStyle(line).borderBottomColor);
          });
          assert.ok(redUnderline, `subrayado rojo en «1.250» (${size})`);
          await fits('Monto que no se entiende');
          await capture('presupuesto-monto-invalido');
        }
      }
      await amount().fill('12345678');
      await text('Ese monto pasa del tope. El más alto es $9,999,999.99.').waitFor();
      assert.equal((await rows()).length, 0, `sin ramos sobre el tope (${size})`);
      await fits('Monto sobre el tope');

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
      assert.equal(await budgetLine(), 'Presupuesto $300.00 · te pasas $220.00');
      await editorWhole('Editor que se pasa');
      await fits('Editor que se pasa');
      await capture('presupuesto-te-pasas');

      // 6. «Hacer otra versión» on a sent $900 budget quote keeps the $900 budget.
      await button('Regresar a Por presupuesto').click();
      await text('Por presupuesto').waitFor();
      await amount().fill('900');
      await button(/^Ramo Sol,/).click();
      await text('Ajustar la cotización').waitFor();
      await button('Ver la cotización para enviar').click();
      await page.getByRole('button', { name: /Florista ficticia/ }).filter({ visible: true }).first().click();
      await text('Lista para enviar').waitFor();
      await button('Ya la mandé').click();
      await text('Por responder').waitFor();
      await button('Hacer otra versión').click();
      await text('Ajustar la cotización').waitFor();
      assert.equal(await budgetLine(), 'Presupuesto $900.00', `Hacer otra versión conserva el presupuesto (${size})`);
      await editorWhole('Otra versión con presupuesto');
      await fits('Otra versión con presupuesto');

      // 7. An active promotion (×1.6) does not lower the floor (regular ×1.75: Ramo ficticio $350, Luna $525, Sol $700).
      await page.goto(url + '/?presupuesto&promo&photo');
      await setTextSize(page, percent);
      await page.getByRole('tab', { name: 'Cotizar', exact: true }).click();
      await button(/^Por presupuesto/).click();
      await text('Por presupuesto').waitFor();
      await amount().fill('660');
      await page.waitForFunction(() => document.querySelectorAll('[role=list] [role=button]').length === 2);
      assert.deepEqual((await rows()).map((label) => label.split(',')[0]), ['Ramo Luna', 'Ramo ficticio'], `la promoción no mete a Ramo Sol (${size})`);
      await amount().fill('330');
      await text('Ningún ramo entra en $330.00. Los más cercanos:').waitFor();
      await fits('Promoción no baja el piso');

      assert.deepEqual(errors, [], `errores de consola (${size})`);
      await context.close();
      assert.deepEqual(layoutFindings, [], `hallazgos visuales (${size})`);
      });
    }
  } finally {
    await browser?.close();
    server?.close();
    await rm(folder, { recursive: true, force: true });
  }
});
