// Edge walkthrough of «Por presupuesto» (#48, P-09 A, F-04) at 360 × 800 and 320 × 640, and at both with every text at
// 200 %. The fixture (?presupuesto) has five bouquets at $520, $780, $1,040, $1,560 and $10,400 al 100 %, Luna also in
// «Grande», and an accepted Luna at $750.00. It measures:
// - $900: the bouquets that fit, closest first, with «ganas» and «último» on one line; Sol shows what is charged, $900.00,
//   and «normal $1,040.00» below;
// - picking Sol: the editor at $900.00 with «Presupuesto $900.00» and no «cambió a» notice;
// - ‹ Regresar a Por presupuesto keeps the amount and the list;
// - $12,500: Jardín at $10,400.00 comes first and every figure fits on screen, also at 320 dp and 200 % (revisión nube
//   #48, m2);
// - «1.250»: the amount isn't understood, so it says so and lists nothing (m5);
// - $300: none fits, the 3 closest with «desde», and the editor at 100 % with «te pasas $220.00».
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

      // 4. ‹ Regresar a Por presupuesto keeps the amount and its list.
      await button('Regresar a Por presupuesto').click();
      await text('Por presupuesto').waitFor();
      assert.equal(await amount().inputValue(), '900');
      assert.equal((await rows()).length, 3);

      // 4b. $12,500: a five-figure bouquet first; no figure leaves the screen (revisión nube #48, m2).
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
      await fits('Ramo de cinco cifras');
      await capture('presupuesto-cinco-cifras');

      // 4c. «1.250» is not an amount: the line says so and nothing is listed (m5).
      await amount().fill('1.250');
      await text('No entiendo ese monto. Escríbelo así: 1250 o 1,250.50.').waitFor();
      assert.equal((await rows()).length, 0, `sin ramos con un monto que no se entiende (${size})`);
      await fits('Monto que no se entiende');
      await capture('presupuesto-monto-invalido');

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

      assert.deepEqual(errors, [], `errores de consola (${size})`);
      await context.close();
    }
  } finally {
    await browser?.close();
    server?.close();
    await rm(folder, { recursive: true, force: true });
  }
});
