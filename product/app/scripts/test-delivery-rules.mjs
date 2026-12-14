// Edge walkthrough of «Días y horas de envío» and «Zonas de envío» (P-11, F-18) at 360 × 800 and 320 × 640, and at both
// with every text at 200 %. Includes the limits, undo, conflicts from another phone and delivery settings lost after a restore.
// Fictitious data only (D-031). Run with node --test scripts/test-delivery-rules.mjs;
// MACA_DELIVERY_CAPTURE_DIR keeps the captures.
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
      const settings = async (fixtureCase = '') => {
        await page.goto(`${url}/?turnos=${fixtureCase}`);
        await setTextSize(page, percent);
        await page.getByRole('tab', { name: 'Ajustes', exact: true }).click();
      };
      const open = async (fixtureCase) => {
        await settings(fixtureCase);
        await button(/^Reglas de tus cotizaciones/).click();
      };
      const days = async (fixtureCase) => {
        await open(fixtureCase);
        await button(/^Días y horas de envío\./).click();
        await text('Días y horas de envío').waitFor();
      };
      const field = (name) => page.getByRole('textbox', { name, exact: true });
      const addSundayShift = async (name, end) => {
        await button('Agregar turno el domingo').click();
        await field('Nombre').fill(name);
        await field('Empieza').fill('2:00 p. m.');
        await field('Termina').fill(end);
        await button('Agregar turno').click();
      };
      const editTarde = async (end) => {
        await button(/^Tarde, /).click();
        await field('Termina').fill(end);
        await button('Guardar turno').click();
      };
      const undoHours = button(/^Deshacer: 3 pedidos ya apartados en Tarde conservan/);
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

      await step('D-057: el décimo turno a la vista cabe, el siguiente muestra el aviso', async () => {
        await days('visible');
        await button(/^Domingo: /).click();
        await addSundayShift('Turno adicional', '3:00 p. m.');
        await toggle(/^Turno adicional,/).waitFor();
        const { shifts } = await state();
        assert.equal(shifts.filter((item) => !item.replacedBy).length, 10);
        assert.ok(shifts.some((item) => item.off && !item.replacedBy), 'los apagados también ocupan lugar');
        await addSundayShift('Turno que no cabe', '4:00 p. m.');
        const notice = text('Caben 10 turnos, contando los apagados. Quita uno que ningún pedido use.');
        await notice.scrollIntoViewIfNeeded();
        assert.deepEqual((await state()).shifts, shifts);
        await shot('tope-turnos-visibles');
        await fits('tope de 10 turnos a la vista');
      });

      await step('D-057: las horas nuevas llenan las 30 filas guardadas y el siguiente cambio muestra el aviso', async () => {
        await days('guardados');
        assert.equal((await state()).shifts.length, 29);
        await editTarde('8:00 p. m.');
        await undoHours.waitFor();
        const { shifts } = await state();
        assert.equal(shifts.length, 30);
        assert.equal(shifts.filter((item) => !item.replacedBy).length, 6);
        // The new row needs an order of its own for the next edit to require another row.
        const replacement = shifts.find((item) => item.id === 'tarde').replacedBy;
        assert.ok(replacement);
        await page.evaluate((id) => globalThis.deliveryTakeOrder(id), replacement);
        await page.waitForFunction((id) => globalThis.deliveryFixture().then(({ orderShiftIds }) => orderShiftIds.includes(id)), replacement);
        await editTarde('9:00 p. m.');
        const notice = text('Ya hay 30 turnos guardados, contando los anteriores que conservan sus pedidos. Quita uno que ningún pedido use para cambiar estas horas.');
        await notice.scrollIntoViewIfNeeded();
        assert.deepEqual((await state()).shifts, shifts);
        await shot('tope-turnos-guardados');
        await fits('tope de 30 filas guardadas');
      });

      await step('m-N1: «Deshacer» de unas horas recuperadas cuenta solo el pedido nuevo', async () => {
        await days('deshacer');
        const before = await state();
        assert.equal(before.orderShiftIds.filter((id) => id === 'tarde-anterior').length, 1);
        await editTarde('8:00 p. m.');
        await undoHours.waitFor();
        assert.equal((await shift('tarde')).replacedBy, 'tarde-anterior');
        assert.equal((await state()).shifts.length, before.shifts.length, 'volvió la fila anterior');
        await page.evaluate(() => globalThis.deliveryTakeOrder('tarde-anterior'));
        await page.waitForFunction(() => globalThis.deliveryFixture().then(({ orderShiftIds }) =>
          orderShiftIds.filter((id) => id === 'tarde-anterior').length === 2));
        await shot('deshacer-turno-recuperado');
        await fits('horas recuperadas');
        await inView(undoHours, 'horas recuperadas');
        await undoHours.click();
        const notice = text('Tarde volvió a 4:00 a 7:00 p. m. El turno de 4:00 a 8:00 p. m. queda apagado: 1 pedido ya lo usa.');
        await notice.scrollIntoViewIfNeeded();
        assert.deepEqual((await state()).shifts, before.shifts, 'la fila vuelve a quedar escondida con ambos pedidos');
        assert.equal((await state()).orderShiftIds.filter((id) => id === 'tarde-anterior').length, 2);
        await shot('turno-recuperado-deshecho');
        await fits('conteo después de deshacer');
      });

      await step('m-N2: la lista llena en el otro teléfono deja una pregunta al reaplicar «Deshacer»', async () => {
        await days('reintento');
        assert.equal((await state()).shifts.filter((item) => !item.replacedBy).length, 10);
        await editTarde('8:00 p. m.');
        await undoHours.waitFor();
        const { shifts } = await state();
        const replacement = shifts.find((item) => item.id === 'tarde').replacedBy;
        assert.ok(replacement);
        await page.evaluate(() => globalThis.deliveryAcceptHours());
        await undoHours.click();
        await undoHours.waitFor({ state: 'hidden' });
        assert.equal((await shift('tarde')).end, '19:00', 'se deshicieron las horas en este teléfono');

        // The other phone removed the replacement and filled its place before this phone sent its undo.
        const remote = shifts.filter((item) => item.id !== replacement);
        remote.push({ id: 'turno-del-otro-telefono', label: 'Turno del otro teléfono', start: '14:00', end: '15:00', weekdays: [0] });
        const questions = await page.evaluate((rows) => globalThis.deliveryFullFromOtherPhone(rows), remote);
        assert.deepEqual(questions.map(({ conflict }) => [conflict.kind, conflict.list, conflict.op.kind]), [['full', 'shifts', 'shift-unreplace']]);
        const notice = text('En el otro teléfono llenaron la lista de turnos y tu cambio no cupo.');
        await notice.scrollIntoViewIfNeeded();
        await button('Entendido').waitFor();
        assert.deepEqual((await state()).shifts, remote);
        await shot('deshacer-reaplicado-lista-llena');
        await fits('pregunta de lista llena');
        await button('Entendido').click();
        await notice.waitFor({ state: 'hidden' });
        assert.equal((await state()).questions, 0);
        assert.deepEqual((await state()).shifts, remote);
      });

      await step('m-B: Tu cuenta muestra el turno, la fecha y la zona del ajuste perdido', async () => {
        await settings('recuperado');
        await button(/^Tu cuenta y este teléfono/).click();
        await text('Se perdió al restaurar tu cuenta').waitFor();
        const hours = text('Turno «Turno de recuperación»: 10:00 a. m. a 2:00 p. m., sale de lunes a viernes');
        await hours.scrollIntoViewIfNeeded();
        const row = hours.locator('..');
        await row.getByText('Reglas de tus cotizaciones', { exact: true }).waitFor();
        await row.getByText(/^Días sin envío: 15 de enero de \d{4}$/).waitFor();
        await row.getByText('Zona «Zona ficticia de recuperación»: $55', { exact: true }).waitFor();
        await row.getByText('Tu cuenta tiene otra versión, en Reglas de tus cotizaciones: compárala y corrige lo que falte.', { exact: true }).waitFor();
        await row.getByRole('button', { name: 'Quitar la copia de este ajuste', exact: true }).waitFor();
        await shot('ajuste-de-envio-perdido');
        await fits('ajuste de envío perdido al restaurar');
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
