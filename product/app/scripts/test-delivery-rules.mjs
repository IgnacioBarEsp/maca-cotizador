// Edge walkthrough of «Días y horas de envío» and «Zonas de envío» (P-11, F-18) at 360 × 800 and 320 × 640, and at both
// with every text at 200 %. It measures the two cases the brief names: a day left without shifts («Domingo») and a shift
// with future orders turned off («Tarde», 3 orders), plus the question when another phone changed the same shift.
// Fictitious data only (D-031). Written in the cloud, where there is no browser: it has not run yet. Run it locally with
// node --test scripts/test-delivery-rules.mjs; MACA_DELIVERY_CAPTURE_DIR keeps the captures.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { brokenWords, scaleEveryText, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const captureDir = process.env.MACA_DELIVERY_CAPTURE_DIR;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');

test('Días y horas de envío y zonas en Edge (P-11, F-18)', { timeout: 400_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-turnos-zonas-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'settings-routes', wrapper: 'SettingsFixture' }));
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

      const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' }).filter({ visible: true });
      const toggle = (name) => page.getByRole('switch', { name, exact: typeof name === 'string' }).filter({ visible: true });
      const text = (name) => page.getByText(name, { exact: typeof name === 'string' }).filter({ visible: true }).first();
      const state = () => page.evaluate(() => globalThis.deliveryFixture());
      const shift = async (id) => (await state()).shifts.find((item) => item.id === id);
      const open = async () => {
        await page.goto(url + '/?turnos');
        await setTextSize(page, percent);
        await page.getByRole('tab', { name: 'Ajustes', exact: true }).click();
        await button(/^Reglas de tus cotizaciones/).click();
      };
      const days = async () => {
        await open();
        await button(/^Días y horas de envío\./).click();
        await text('Días y horas de envío').waitFor();
      };
      const fits = async (name) => {
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: desborde`);
        const small = await page.evaluate(() => [...document.querySelectorAll('[role=button],[role=switch],[role=checkbox],input')]
          .filter((node) => node.getClientRects().length && !node.closest('[aria-hidden=true]'))
          .map((node) => [node.getAttribute('aria-label') ?? node.textContent, node.getBoundingClientRect().height])
          .filter(([, tall]) => tall < 47.5));
        assert.deepEqual(small, [], `${name}: controles de menos de 48 px`);
        assert.deepEqual(await brokenWords(page), [], `${name}: palabras partidas`);
      };
      const shot = async (name) => {
        if (captureDir) await page.screenshot({ path: join(captureDir, `${name}-${width}-${percent}.png`), fullPage: true });
      };
      const step = (name, run) => suite.test(`${name} (${size})`, run);
      // «Deshacer» has to be in the window when the line appears, under the row that caused it (Orquestador).
      const inView = async (locator, name) => {
        // The focus scrolls the line into view a moment after it appears; the tab bar covers what is under its top edge.
        const bar = (await page.getByRole('tablist').last().boundingBox())?.y ?? height;
        let box = null;
        for (let tries = 0; tries < 20; tries += 1) {
          box = await locator.boundingBox();
          if (box && box.y >= 0 && box.y + box.height <= bar) break;
          await page.waitForTimeout(50);
        }
        assert.ok(box && box.y >= 0 && box.y + box.height <= bar, `${name}: «Deshacer» fuera de la ventana (${JSON.stringify(box)})`);
      };
      // A switch slides: a capture waits until nothing in it moves for 5 frames.
      const still = (locator) => locator.evaluate((node) => new Promise((done) => {
        let last = '';
        let same = 0;
        const tick = () => {
          const now = [node, ...node.querySelectorAll('*')].map((child) => {
            const box = child.getBoundingClientRect();
            const style = getComputedStyle(child);
            return [box.x, box.y, box.width, style.backgroundColor, style.opacity, style.transform].join();
          }).join('|');
          same = now === last ? same + 1 : 0;
          last = now;
          if (same >= 5) done();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }));

      await step('Reglas muestra el resumen de días y de zonas', async () => {
        await open();
        await button(/^Días y horas de envío\. Toda la semana · 2 fechas sin envío$/).waitFor();
        await button(/^Zonas de envío\. 4 zonas, de \$90 a \$250$/).waitFor();
        await fits('reglas');
        await shot('reglas');
      });

      await step('Un día que se queda sin turnos: el domingo', async () => {
        await days();
        await fits('semana');
        await shot('semana');
        await button(/^Domingo: /).click();
        const sunday = toggle(/^Domingo, .*, el domingo$/);
        assert.equal(await sunday.getAttribute('aria-checked'), 'true');
        await fits('hoja del domingo');
        await sunday.click();
        // The sheet says it at once, in words, and the switch stays as a way back.
        await text('El domingo queda sin envío. Ese día solo se recoge en tienda.').waitFor();
        assert.equal(await sunday.getAttribute('aria-checked'), 'false');
        await still(sunday);
        assert.deepEqual((await shift('domingo')).weekdays, [], 'el turno ya no sale el domingo');
        await fits('domingo sin turnos');
        await shot('domingo-sin-turnos');
        await button('Listo').click();
        await button(/^Domingo: Sin envío$/).waitFor();
        await fits('semana sin domingo');
        // Back to Reglas: the summary no longer says the whole week.
        await button('Regresar a Reglas').click();
        await button(/^Días y horas de envío\. Lunes a sábado · 2 fechas sin envío$/).waitFor();
      });

      await step('Un turno con pedidos futuros que se apaga: Tarde', async () => {
        await days();
        await button(/^Tarde, /).click();
        await text('3 pedidos apartados lo usan.').waitFor();
        assert.equal(await button('Quitar turno').count(), 0, 'con pedidos no se ofrece quitarlo');
        await fits('hoja de Tarde');
        await shot('tarde');
        await button('Apagar turno').click();
        const done = 'Apagaste Tarde. Sus 3 pedidos apartados lo conservan; ya no se ofrece en pedidos nuevos.';
        await text(done).waitFor();
        assert.equal((await shift('tarde')).off, true);
        await button('Ver pedidos').waitFor();
        await button(`Deshacer: ${done}`).waitFor();
        await inView(button(`Deshacer: ${done}`), 'Tarde apagado');
        await inView(button('Ver pedidos'), 'Tarde apagado, «Ver pedidos»');
        await fits('Tarde apagado');
        await shot('tarde-apagado');
        await button(`Deshacer: ${done}`).click();
        await page.waitForFunction(() => globalThis.deliveryFixture().then((state) => !state.shifts.find((item) => item.id === 'tarde').off));
        await button(/^Tarde, /).click();
        await button('Apagar turno').click();
        await button('Ver pedidos').click();
        assert.equal(await page.getByRole('tab', { name: 'Pedidos', exact: true }).getAttribute('aria-selected'), 'true');
      });

      await step('Copiar a otros días iguala la semana y avisa lo que cambia', async () => {
        await days();
        await button(/^Miércoles: /).click();
        await button('Copiar a otros días').click();
        const monday = page.getByRole('checkbox', { name: 'Lunes', exact: true });
        await monday.click();
        assert.equal(await monday.getAttribute('aria-checked'), 'true');
        await fits('copiar a otros días');
        await shot('copiar');
        await button('Igualar 1 día').click();
        await button(/^Lunes: Mañana ·.*Noche/).waitFor();
        await inView(button(/^Deshacer: /), 'semana igualada');
        await fits('semana igualada');
      });

      await step('Horas nuevas con pedidos: «Deshacer» deja la lista como estaba', async () => {
        await days();
        const before = (await state()).shifts;
        await button(/^Tarde, /).click();
        await page.getByRole('textbox', { name: 'Termina', exact: true }).fill('8:00 p. m.');
        await button('Guardar turno').click();
        const kept = button(/^Deshacer: 3 pedidos ya apartados en Tarde conservan/);
        await kept.waitFor();
        await inView(kept, 'horas nuevas');
        assert.equal((await state()).shifts.length, before.length + 1, 'un turno nuevo con las horas nuevas');
        await shot('horas-nuevas');
        await kept.click();
        await page.waitForFunction((count) => globalThis.deliveryFixture().then((state) => state.shifts.length === count), before.length);
        assert.deepEqual((await state()).shifts, before, 'la lista vuelve como estaba');
      });

      await step('La pregunta cuando el otro teléfono cambió el mismo turno', async () => {
        await days();
        await button(/^Noche, /).click();
        await page.getByRole('textbox', { name: 'Termina', exact: true }).fill('9:30 p. m.');
        await button('Guardar turno').click();
        const asked = await page.evaluate(() => globalThis.deliveryFromOtherPhone('noche', '19:00', '22:00'));
        assert.equal(asked.questions, 1, 'solo se pregunta por el mismo dato');
        await text(/^En el otro teléfono dejaron Noche en 7:00 a 10:00\sp\.\sm\. Tú pusiste 7:00 a 9:30\sp\.\sm\.$/).waitFor();
        await button('Conservar la otra').waitFor();
        await button('Usar la mía').waitFor();
        await fits('pregunta');
        await shot('pregunta');
        await button('Usar la mía').click();
        await page.waitForFunction(() => globalThis.deliveryFixture().then((state) => state.questions === 0));
        assert.equal((await shift('noche')).end, '21:30');
      });

      await step('Zonas: quitar con «Deshacer» en su lugar', async () => {
        await open();
        await button(/^Zonas de envío\./).click();
        await button(/^Zona Norte/).click();
        await fits('hoja de zona');
        await button('Quitar zona').click();
        await button(/^Deshacer/).waitFor();
        assert.equal((await state()).zones.length, 3);
        await fits('zona quitada');
        await shot('zonas');
        await button(/^Deshacer/).click();
        await page.waitForFunction(() => globalThis.deliveryFixture().then((state) => state.zones.length === 4));
      });

      assert.deepEqual(errors, [], `${size}: errores en la consola`);
      await context.close();
    }
  } finally {
    await browser?.close();
    server?.close();
    // mkdtemp owns this single child of the system's temporary directory.
    if (dirname(folder) === resolve(tmpdir())) await rm(folder, { recursive: true, force: true });
  }
});
