// Edge walkthrough of «Cuenta» for #262 (E-064, E-070): «Se perdió al restaurar tu cuenta» with its
// «Deshacer», the decision when another account signs in (P-13 C), reached by typing the e-mail and password as in the
// app, what is left of it after leaving the screen, and the work kept aside, with and without its e-mail, at 360 × 800 and at 320 and 360 with every
// text at 200 %. Fictitious data only (D-031). Written in the cloud, where there is no browser: run it
// locally with node --test scripts/test-account-switch.mjs; MACA_ACCOUNT_SWITCH_CAPTURE_DIR keeps the captures.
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
const captureDir = process.env.MACA_ACCOUNT_SWITCH_CAPTURE_DIR;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');

test('Cuenta en Edge (#262)', { timeout: 300_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-cambio-cuenta-'));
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
      const field = (name) => page.getByRole('textbox', { name, exact: typeof name === 'string' });
      // A password box has no textbox role: it is found by its label.
      const secret = (name) => page.getByLabel(name, { exact: true }).filter({ visible: true });
      const text = (name) => page.getByText(name, { exact: typeof name === 'string' }).filter({ visible: true }).first();
      const state = () => page.evaluate(() => globalThis.accountFixture());
      // #174 (B-R2): Ajustes lists «Cuenta»; «Guardado» is reached from Cuenta, and what a restore lost lives there.
      const PAGES = { cuenta: [/^Cuenta/, 'Cuenta'], guardado: [/^Guardado/, 'Guardado'] };
      const openPage = async (which) => {
        const [row, title] = PAGES[which];
        const targetRow = button(row);
        await targetRow.waitFor();
        await whole(targetRow);
        await targetRow.click();
        const target = page.getByRole('heading', { name: title, exact: true }).filter({ visible: true }).first();
        await target.waitFor();
        await whole(target);
      };
      const account = async (query, which = 'cuenta') => {
        const linked = which === 'guardado' ? '&cuenta=colaboradora' : '';
        await page.goto(url + '/' + query + linked);
        await setTextSize(page, percent);
        await button('Ajustes').click();
        await openPage('cuenta');
        if (which === 'guardado') await openPage('guardado');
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
      // The window grows in; a capture waits until it is whole (#262, Orquestador).
      const whole = async (locator) => page.waitForFunction((node) => {
        for (let at = node; at; at = at.parentElement) if (Number(getComputedStyle(at).opacity) < 1) return false;
        return true;
      }, await locator.elementHandle());
      // The decision is reached as in the app: e-mail, password and «Entrar con mi cuenta» (#262, Orquestador).
      const signIn = async () => {
        await field('Correo de tu cuenta').fill('bety.ficticia@ejemplo.com');
        await secret('Contraseña').fill('clave-ficticia');
        await button('Entrar con mi cuenta').click();
      };
      const reopen = async (which = 'cuenta') => {
        if (which === 'guardado') {
          await button('Regresar a Cuenta').click();
          const back = page.getByRole('heading', { name: 'Cuenta', exact: true }).filter({ visible: true }).first();
          await back.waitFor();
          await whole(back);
          await openPage('guardado');
        } else {
          await button('Regresar a Ajustes').click();
          await openPage('cuenta');
        }
      };
      const noDecision = async (name) => {
        assert.equal(await page.getByText('Esta cuenta es otra', { exact: false }).filter({ visible: true }).count(), 0, `${name}: sin decisión ni su aviso`);
        assert.equal((await state()).switchPrompt, false, `${name}: la decisión se cerró`);
        assert.equal(await field('Correo de tu cuenta').inputValue(), '', `${name}: el formulario vuelve vacío`);
        assert.ok(await button('Entrar con mi cuenta').isVisible(), `${name}: el formulario está a la vista`);
      };
      const focusedLabel = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent ?? '');
      const step = (name, run) => suite.test(`${name} (${size})`, run);

      await step('M3: «Borrar pedido D1-0007» deja «Deshacer» y se escribe al salir (P-18)', async () => {
        await account('?recuperado', 'guardado');
        await text('Se perdió al restaurar tu cuenta').waitFor();
        await text('Pedido D1-0007').waitFor();
        await fits('se perdió al restaurar');
        await shot('recuperado');
        await button('Borrar pedido D1-0007').first().click();
        await text(/^Pedido D1-\u2060?0007 se borra al salir de aquí\.$/).waitFor(); // #288: word joiner invisible tras el guion
        assert.deepEqual((await state()).recovered, ['Pedido D1-0007', 'Pago de $350.00'], 'nada se escribe con la pantalla abierta');
        await button(/^Deshacer/).first().click();
        await text('Pedido D1-0007').waitFor();
        await button('Borrar pedido D1-0007').first().click();
        await button('Regresar a Cuenta').click();
        await page.waitForFunction(() => globalThis.accountFixture().recovered.length === 1);
      });

      await step('P-19 B: «Ya lo capturé» oculta con «Deshacer» y «Volver a mostrarlos»', async () => {
        const broken = [];
        const checkAndShot = async (stage) => {
          await fits(stage);
          for (const word of await brokenWords(page)) broken.push(`${stage}: ${word}`);
          await shot(stage);
        };
        await account('?recuperado', 'guardado');
        await text('Se perdió al restaurar tu cuenta').waitFor();
        await text('Pedido D1-0007').waitFor();
        await text('Pago de $350.00').waitFor();
        const hideOrder = button(/^Ya lo capturé/).first();
        const eraseOrder = button('Borrar pedido D1-0007').first();
        assert.ok((await hideOrder.boundingBox()).y < (await eraseOrder.boundingBox()).y, '«Ya lo capturé» va antes que «Borrar …»');
        await checkAndShot('p19b-lista');
        if (captureDir) {
          await eraseOrder.scrollIntoViewIfNeeded();
          await shot('p19b-pedido');
          const borrarPagoP19b = button('Borrar pago de $350.00').first();
          await borrarPagoP19b.scrollIntoViewIfNeeded();
          await shot('p19b-pago');
        }

        await hideOrder.click();
        assert.equal(await page.getByText('Pedido D1-0007', { exact: true }).filter({ visible: true }).count(), 0, 'la fila se va');
        await text('Pedido D1-0007 se quita de la lista al salir de aquí; su copia sigue en este teléfono.').waitFor();
        const undo = button(/^Deshacer/).first();
        await undo.waitFor();
        assert.deepEqual((await state()).recovered, ['Pedido D1-0007', 'Pago de $350.00'], 'no se oculta antes de salir');
        await checkAndShot('p19b-deshacer');

        await undo.click();
        await text('Pedido D1-0007').waitFor();
        assert.match(await focusedLabel(), /^Ya lo capturé/, 'tras «Deshacer» el foco vuelve a «Ya lo capturé»');

        // Hide the first row again, commit on leaving «Guardado», then hide the remaining row to test «Volver a mostrarlos».
        await button(/^Ya lo capturé/).first().click();
        await reopen('guardado');
        await text('Marcaste 1 registro como ya capturado; su copia sigue guardada en este teléfono.').waitFor();
        await button('Volver a mostrarlo').waitFor();
        assert.deepEqual((await state()).recovered, ['Pago de $350.00']);
        await checkAndShot('p19b-uno-oculto');

        await button(/^Ya lo capturé/).first().click();
        await reopen('guardado');
        await text('Tu cuenta volvió a una copia anterior. Ya capturaste lo que quedó en este teléfono.').waitFor();
        const showAgain = button('Volver a mostrarlos');
        await showAgain.waitFor();
        assert.deepEqual((await state()).recovered, []);
        await checkAndShot('p19b-ocultos');

        await showAgain.click();
        await text('Pedido D1-0007').waitFor();
        await text('Pago de $350.00').waitFor();
        assert.deepEqual((await state()).recovered, ['Pedido D1-0007', 'Pago de $350.00']);
        await checkAndShot('p19b-mostrados');
        assert.deepEqual(broken, [], 'palabras partidas en P-19 B');
      });

      await step('P-13 C: la decisión pliega el formulario, lleva el foco y «Volver» pide la contraseña', async () => {
        await account('?cambio');
        await signIn();
        await text('Esta cuenta es otra').waitFor();
        assert.ok(await button('Dejar pendiente y entrar').isEnabled(), '«Dejar pendiente y entrar» está activo');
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

      await step('«Dejar pendiente y entrar» entra con el correo que escribió', async () => {
        await account('?cambio');
        await signIn();
        await text('Esta cuenta es otra').waitFor();
        await button('Dejar pendiente y entrar').click();
        await page.waitForFunction(() => !globalThis.accountFixture().switchPrompt);
        assert.deepEqual((await state()).links, [
          { email: 'bety.ficticia@ejemplo.com', keepUnsent: false },
          { email: 'bety.ficticia@ejemplo.com', keepUnsent: true },
        ]);
      });

      await step('Salir con la decisión abierta y volver muestra el formulario, sin un botón apagado', async () => {
        await account('?cambio');
        await signIn();
        await text('Esta cuenta es otra').waitFor();
        await reopen();
        await noDecision('al volver');
        await fits('al volver');
        // She can ask again, and the decision comes back whole with its button on.
        await signIn();
        await text('Esta cuenta es otra').waitFor();
        assert.ok(await button('Dejar pendiente y entrar').isEnabled(), '«Dejar pendiente y entrar» está activo otra vez');
      });

      await step('Una entrada que termina con la pantalla cerrada no deja la decisión a medias', async () => {
        await account('?cambio=lento');
        await signIn();
        await reopen();
        await page.waitForFunction(() => globalThis.accountFixture().links.length === 1);
        await page.waitForTimeout(2000);
        await noDecision('tras la entrada lenta');
      });

      await step('Lo apartado: entrar con esa cuenta y borrar con «Borrar de este teléfono» arriba de «Cancelar»', async () => {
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
        const dialog = page.getByRole('dialog', { name: '¿Borrar 2 pedidos y 1 pago?', exact: true });
        await dialog.waitFor();
        assert.equal(await dialog.getAttribute('aria-modal'), 'true');
        const question = await dialog.getAttribute('aria-label');
        assert.match(question ?? '', /^¿[^?]+\?$/, 'la ventana se llama solo con la pregunta');
        const heading = dialog.getByRole('heading');
        assert.equal(await heading.count(), 1, 'la ventana tiene un solo encabezado');
        assert.equal((await heading.innerText()).trim(), question, 'el encabezado es exactamente la pregunta');
        const consequence = dialog.getByText('Se pierde sin llegar a ninguna cuenta.', { exact: true });
        assert.equal(await consequence.count(), 1, 'la consecuencia va como texto aparte');
        assert.ok(await consequence.isVisible(), 'la consecuencia se ve');
        assert.ok(!(await consequence.innerText()).includes(question), 'la consecuencia no repite la pregunta');
        const borrar = button('Borrar de este teléfono');
        const cancelar = button('Cancelar');
        assert.ok(await borrar.isVisible(), '«Borrar de este teléfono» se ve');
        assert.ok(await cancelar.isVisible(), '«Cancelar» se ve');
        assert.equal(await button('Conservar').count(), 0, 'ya no hay «Conservar»');
        const borrarBox = await borrar.boundingBox();
        const cancelarBox = await cancelar.boundingBox();
        assert.ok(borrarBox && cancelarBox, 'los dos botones tienen caja');
        assert.ok(borrarBox.y < cancelarBox.y, '«Borrar de este teléfono» va primero');
        await whole(borrar);
        await whole(cancelar);
        await fits('ventana de borrar');
        await shot('borrar-apartado');
        await cancelar.click();
        await dialog.waitFor({ state: 'hidden' });
        assert.equal((await state()).parked.length, 1, 'cancelar no borra lo apartado');
        await secret('Contraseña de esa cuenta').fill('otra-cuenta');
        await button('Borrar sin enviarlo').click();
        await button('Borrar de este teléfono').click();
        await text('Esa contraseña es de otra cuenta. No se borró nada.').waitFor();
        assert.equal((await state()).parked.length, 1);
      });

      // Revisión nube 262b (M1): a phone linked before #262 kept no e-mail; the row asks for it instead of switching off.
      await step('Lo apartado sin correo pide el correo de esa cuenta antes de entrar o borrar', async () => {
        await account('?apartado=sin-correo');
        await text(/^De otra cuenta, desde/).waitFor();
        assert.ok(await button('Entrar con esa cuenta').isEnabled(), '«Entrar con esa cuenta» está activo');
        await button('Entrar con esa cuenta').click();
        const email = field('Correo de esa cuenta');
        await email.waitFor();
        assert.ok(await email.evaluate((node) => node === document.activeElement), 'el foco va al correo');
        await secret('Contraseña de esa cuenta').fill('otra-cuenta');
        assert.ok(await button('Entrar y enviarlo').isDisabled(), 'entrar espera el correo');
        assert.ok(await button('Borrar sin enviarlo').isDisabled(), 'borrar espera el correo');
        await email.fill('carla.ficticia@ejemplo.com');
        await fits('apartado sin correo');
        await shot('apartado-sin-correo');
        await button('Borrar sin enviarlo').click();
        await button('Borrar de este teléfono').click();
        await text('Ese correo es de otra cuenta. No se borró nada.').waitFor();
        assert.equal((await state()).parked.length, 1);
      });

      // Rerevisión 2 de 262b (m4): a row with only what a restore took has nothing to send, so it never says «enviarlo».
      await step('Lo apartado que solo trae lo perdido dice «verlo», no «enviarlo»', async () => {
        await account('?apartado=perdido');
        await text(/Solo esa cuenta puede verlo o borrarlo\.$/).waitFor();
        await button('Entrar con esa cuenta').click();
        await secret('Contraseña de esa cuenta').fill('otra-cuenta');
        assert.ok(await button('Entrar y verlo').isEnabled(), '«Entrar y verlo» está activo');
        assert.equal(await page.getByText('enviarlo', { exact: false }).count(), 0);
        await fits('apartado solo perdido');
        await shot('apartado-solo-perdido');
        await button('Borrar sin verlo').click();
        const sheet = page.getByRole('dialog', { name: '¿Borrar 3 cosas perdidas al restaurar?', exact: true });
        await sheet.waitFor();
        assert.equal(await sheet.getAttribute('aria-modal'), 'true');
        const heading = sheet.getByRole('heading');
        assert.equal(await heading.count(), 1, 'la ventana tiene un solo encabezado');
        assert.equal((await heading.innerText()).trim(), '¿Borrar 3 cosas perdidas al restaurar?', 'el encabezado es exactamente la pregunta');
        await sheet.getByText('Es la única copia que queda.', { exact: true }).waitFor();
        const borrar = button('Borrar de este teléfono');
        const cancelar = button('Cancelar');
        assert.ok(await borrar.isVisible(), '«Borrar de este teléfono» se ve');
        assert.ok(await cancelar.isVisible(), '«Cancelar» se ve');
        assert.equal(await button('Conservar').count(), 0, 'ya no hay «Conservar»');
        const borrarBox = await borrar.boundingBox();
        const cancelarBox = await cancelar.boundingBox();
        assert.ok(borrarBox && cancelarBox, 'los dos botones tienen caja');
        assert.ok(borrarBox.y < cancelarBox.y, '«Borrar de este teléfono» va primero');
        await cancelar.click();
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
