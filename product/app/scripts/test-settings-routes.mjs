// Run locally with node --test scripts/test-settings-routes.mjs.
// Set MACA_PLAYWRIGHT_MODULE to the installed Playwright entry point when it isn't in node_modules.
import assert from 'node:assert/strict';
import { buildRouteFixture, serveRouteFixture, skipWelcome } from './web-route-fixture.mjs';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';

const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const captures = process.env.MACA_PRICE_CAPTURE_DIR;
const photo = resolve(import.meta.dirname, '../../../docs/residencia/landing-archivo/assets/fotos/demo-rosas-pastel.webp');
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');

async function customizeNotifications(project) {
  const notifications = join(project, 'src/platform/notifications.ts');
  const platform = await readFile(notifications, 'utf8');
  await writeFile(notifications, platform.replace('  return () => {};',
    "  (globalThis as typeof globalThis & Record<string, unknown>).openFixtureReminder = _onOpen;\n  return () => {};"));

}
// The phone app: sounds and order reminders exist there, so the fixture's reminders match their real hint (#116 review D2).
async function customizePhone(project) {
  await customizeNotifications(project);
  const patch = async (file, from, to) => {
    const path = join(project, file);
    const source = await readFile(path, 'utf8');
    if (!source.includes(from)) throw new Error('No encontré el texto a cambiar en ' + file);
    await writeFile(path, source.replace(from, to));
  };
  await patch('src/platform/sounds.ts', "export const soundsSupported = typeof Audio !== 'undefined';", 'export const soundsSupported = true;');
  await patch('scripts/fixtures/settings-routes.tsx', "preferences: { vibration: false, sounds: true, reminders: true, motion: 'reducido' },",
    "preferences: { vibration: true, sounds: true, reminders: true, motion: 'sistema' }, remindersSupported: true,");
}

test('Preferencias del teléfono con «Sonidos» en Edge (#116)', { timeout: 120_000 }, async () => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-settings-phone-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'settings-routes', wrapper: 'SettingsFixture', photo, customize: customizePhone }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const url = 'http://127.0.0.1:' + server.address().port;
    for (const [width, height] of [[360, 800], [320, 560]]) {
      await page.setViewportSize({ width, height });
      await page.goto(url);
      await page.getByRole('tab', { name: 'Ajustes', exact: true }).click();
      await page.getByRole('button', { name: /^Preferencias/ }).click();
      const sounds = page.getByRole('switch', { name: 'Sonidos' });
      await sounds.waitFor();
      assert.equal(await sounds.getAttribute('aria-checked'), 'true');
      assert.notEqual(await sounds.getAttribute('aria-disabled'), 'true');
      // The hint says when it sounds, in one line even at 320 px.
      const hint = sounds.getByText('Ramos, envíos, pagos y entregas', { exact: true });
      const lines = await hint.evaluate((node) => node.getBoundingClientRect().height / parseFloat(getComputedStyle(node).lineHeight));
      assert.ok(lines < 1.5, 'la ayuda de «Sonidos» ocupa ' + lines.toFixed(2) + ' líneas a ' + width + ' px');
      assert.equal(await page.getByRole('switch', { name: 'Avisos de pedidos' }).getByText('Antes del próximo turno', { exact: true }).count(), 1);
      assert.ok((await sounds.boundingBox()).height >= 48);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (captures) await page.screenshot({ path: join(resolve(captures), `edge-116-preferencias-telefono-${width}.png`), animations: 'disabled' });
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
    // mkdtemp owns this single child of the system's temporary directory.
    if (dirname(folder) === resolve(tmpdir())) await rm(folder, { recursive: true, force: true });
  }
});

test('Rutas y edición de Ajustes en Edge', { timeout: 120_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-settings-routes-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'settings-routes', wrapper: 'SettingsFixture', photo, customize: customizeNotifications }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const url = 'http://127.0.0.1:' + server.address().port;
    const button = (name) => page.getByRole('button', { name });
    const tab = (name) => page.getByRole('tab', { name, exact: true });
    const text = (name) => page.getByText(name, { exact: true }).filter({ visible: true }).first();
    const box = (name) => page.getByRole('textbox', { name });
    const slider = (name) => page.getByRole('slider', { name: 'Ajustar precio de ' + name });
    const select = (name) => button('Seleccionar ' + name).click();
    const back = async () => assert.equal(await page.evaluate(() => globalThis.backFixture()), true);
    const home = () => tab('Cotizar').and(page.locator('[aria-selected=true]')).waitFor();
    const prices = async (query = '') => {
      await page.goto(url + query);
      await tab('Ajustes').click();
      await button(/^Precios y descuentos/).click();
    };

    await suite.test('Ajustes abre Cuenta, Atrás recorre la pila y el aviso abre el pedido por ID', async () => {
      await page.goto(url);
      await tab('Ajustes').click();
      await button(/^Cuenta/).click();
      await text('Cuenta').waitFor();
      // P-21: con los campos vacíos el contorno se vuelve gris a propósito; se llenan para ver el contorno de tinta activo.
      await page.getByLabel('Correo de tu cuenta').fill('prueba@example.com');
      await page.getByLabel('Contraseña').fill('prueba');
      // #201, ronda 2, alternativa A: Tu cuenta va sobre el crema y «Entrar con mi cuenta» es un contorno de tinta sin relleno.
      const signIn = await button('Entrar con mi cuenta').evaluate((node) => {
        // Tap draws its look on the Animated.View inside the Pressable.
        const style = getComputedStyle(node.firstElementChild ?? node);
        let paper = false;
        for (let parent = node.parentElement; parent; parent = parent.parentElement) {
          if (getComputedStyle(parent).backgroundColor === 'rgb(255, 253, 249)') paper = true;
        }
        return { fill: style.backgroundColor, border: style.borderTopColor, width: style.borderTopWidth, height: node.getBoundingClientRect().height, paper };
      });
      // At device scale 1 the browser draws the 1.5 px border as 1 px.
      assert.deepEqual(signIn, { ...signIn, fill: 'rgba(0, 0, 0, 0)', border: 'rgb(46, 74, 99)', paper: false });
      assert.ok(parseFloat(signIn.width) >= 1, `el contorno mide ${signIn.width}`);
      assert.ok(signIn.height >= 48, `«Entrar con mi cuenta» mide ${signIn.height} px`);
      if (captures) {
        await mkdir(resolve(captures), { recursive: true });
        await page.screenshot({ path: join(resolve(captures), 'edge-201-cuenta.png'), animations: 'disabled' });
      }
      await back();
      await text('Taller MACA').waitFor();
      await back();
      await home();

      await tab('Clientes').click();
      await button(/Florista ficticia/).click();
      await button(/Cotización de prueba/).click();
      await button('Regresar a Clientes').waitFor();
      await back();
      await button(/Editar nombre, Florista ficticia/).waitFor();
      await back();
      await button(/Florista ficticia/).waitFor();
      await back();
      await home();

      await page.evaluate(() => globalThis.openFixtureReminder(['target-order']));
      await button('Regresar a Pedidos').waitFor();
      await text('D1-0002').waitFor();
      assert.equal(await text('D1-0001').count(), 0);
      await back();
      await tab('Pedidos').and(page.locator('[aria-selected=true]')).waitFor();
      await back();
      await home();
    });

    await suite.test('se puede reutilizar la décima plaza y el control impide agregar la undécima', async () => {
      await prices('?full');
      assert.equal(await button('Agregar precio').count(), 0);
      await button('Ver tus 10 precios').click();
      await select('Precio 10');
      await button('Quitar Precio 10').click();
      await button('Agregar precio').click();
      assert.equal(await button('Guardar precios').count(), 0);
      await box('Nombre del precio').fill('Décimo precio');
      const ruler = slider('Décimo precio');
      await ruler.focus();
      await page.keyboard.press('ArrowRight');
      await page.getByLabel('ganas $160.00', { exact: true }).last().waitFor();
      assert.equal(await button('Agregar precio').count(), 0);
      await button('Guardar precios').click();
      await text('Guardé tus precios en este teléfono.').waitFor();
      assert.equal((await page.evaluate(() => globalThis.pricingFixture())).prices.length, 10);
    });

    await suite.test('conserva el borrador al bloquear, cambiar pestaña y recibir una revisión remota', async () => {
      await prices();
      await select('Al 69 %');
      const name = box('Nombre de Al 69 %');
      await page.getByLabel('ganas $160.00', { exact: true }).waitFor();
      await name.focus();
      await name.fill('Eventos ficticios');
      const proposed = box('Nombre de Eventos ficticios');
      await proposed.waitFor();
      await page.evaluate(() => globalThis.priceFromOtherPhone());
      await page.evaluate(() => globalThis.lockFixture());
      await text('MACA se bloqueó').waitFor();
      assert.equal(await proposed.count(), 0);
      assert.equal(await text('Eventos ficticios').count(), 0);
      assert.equal(await page.getByText(/Lo vendes en \$360/).filter({ visible: true }).count(), 0);
      assert.equal(await page.getByRole('heading', { name: 'Precios y descuentos' }).count(), 0);
      assert.equal(await page.evaluate(() => document.activeElement?.closest('[aria-hidden=true]') !== null), false);
      await button('Desbloquear').click();
      assert.equal(await proposed.inputValue(), 'Eventos ficticios');
      await tab('Catálogo').click();
      await page.getByRole('tab', { name: 'Ramos' }).waitFor();
      await tab('Ajustes').click();
      assert.equal(await proposed.inputValue(), 'Eventos ficticios');
      await back();
      await back();
      await button(/^Cuenta/).click();
      await text('Cuenta').waitFor();
      await back();
      await button(/^Precios y descuentos/).click();
      await select('Eventos ficticios');
      assert.equal(await proposed.inputValue(), 'Eventos ficticios');
      await button('Regresar a Ajustes').click();
      await button(/^Cuenta/).click();
      await text('Cuenta').waitFor();
      await back();
      await button(/^Precios y descuentos/).click();
      assert.equal(await proposed.inputValue(), 'Eventos ficticios');
      await button('Guardar precios').click();
      await page.getByText(/Los precios cambiaron mientras los editabas/).waitFor();
      const state = await page.evaluate(() => globalThis.pricingFixture());
      assert.equal(state.prices.find(({ id }) => id === 'f80').multiplier, '1.65');
      assert.equal(state.prices.find(({ id }) => id === 'f80').isPromo, true);
      await proposed.waitFor();
      await button('Descartar cambios').click();
      const bow = page.getByLabel('Promoción de fecha especial');
      await bow.locator('svg').waitFor();
    });

    await suite.test('descarta el borrador oculto al cambiar de taller', async () => {
      await prices();
      await select('Al 69 %');
      await box('Nombre de Al 69 %').fill('Promoción del primer taller ficticio');
      await box('Nombre de Promoción del primer taller ficticio').waitFor();
      await tab('Catálogo').click();
      await page.getByRole('tab', { name: 'Ramos' }).waitFor();
      await page.evaluate(() => globalThis.changeScopeFixture());
      await tab('Ajustes').click();
      await button(/^Precios y descuentos/).click();
      assert.equal(await button('Seleccionar Promoción del primer taller ficticio').count(), 0);
      assert.equal(await button('Guardar precios').count(), 0);
      await select('Al 69 %');
      assert.equal(await box('Nombre de Al 69 %').inputValue(), 'Al 69 %');
    });

    await suite.test('E1 muestra una sola regla, calcula en vivo y conserva la primera fila', async () => {
      await prices(photo ? '?photo' : '');
      // P-39 (#352): no photo; the caption names her own bouquet.
      assert.equal(await page.getByRole('slider').count(), 0);
      for (const oldText of ['Forma de calcular', 'Porcentajes corregidos']) assert.equal(await text(oldText).count(), 0);
      await text('Con tu ramo «Ramo ficticio» · te cuesta $200.00').waitFor();
      await text('2.60').waitFor();
      await page.getByLabel('ganas $160.00', { exact: true }).waitFor();
      if (captures) {
        await mkdir(resolve(captures), { recursive: true });
        await page.screenshot({ path: join(resolve(captures), 'edge-e1-nombres.png'), animations: 'disabled' });
      }

      await select('Al 69 %');
      const ruler = slider('Al 69 %');
      await ruler.waitFor();
      await page.waitForFunction(() => {
        const grip = document.querySelector('[role=slider]');
        const panel = grip?.parentElement?.parentElement;
        return grip && panel && grip.getBoundingClientRect().height >= 48 && Number(getComputedStyle(panel).opacity) >= .99;
      });
      await ruler.focus();
      await page.keyboard.press('ArrowRight');
      await text('1.85').waitFor();
      await page.getByLabel('ganas $170.00', { exact: true }).waitFor();
      // Lote 1 (V5): an «Al N %» row shows its real percentage while it is edited: × 1.85 of × 2.60 is «Al 71 %».
      const grip = await slider('Al 71 %').boundingBox();
      await page.mouse.move(grip.x + 80, grip.y + 24);
      await page.mouse.down();
      await page.mouse.move(grip.x + 56, grip.y + 24, { steps: 6 });
      await page.mouse.up();
      await text('2.00').waitFor();
      await page.getByLabel('ganas $200.00', { exact: true }).waitFor();

      await select('Al 100 %');
      await slider('Al 100 %').waitFor();
      assert.equal(await button(/^Quitar/).count(), 0);
      await select('Al 100 %');
      assert.equal(await page.getByRole('slider').count(), 0);
      await select('Al 67 %');
      await button('Quitar Al 67 %').click();
      await text('Al 67 %').waitFor({ state: 'hidden' });
      await button('Deshacer').click();
      await text('Al 67 %').waitFor();
      await button('Agregar precio').click();
      const newName = box('Nombre del precio');
      await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Nombre del precio');
      assert.equal(await newName.getAttribute('placeholder'), 'Nombre');
      const added = slider('precio nuevo');
      assert.equal(await added.getAttribute('aria-valuetext'), 'costo × 1.75');
      await text('Con tu ramo «Ramo ficticio» · te cuesta $200.00').click();
      assert.equal(await newName.count(), 0);
      const row = button('Seleccionar Al 67 %');
      const point = await row.boundingBox();
      await page.mouse.move(point.x + point.width / 2, point.y + point.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(550);
      await page.mouse.up();
      await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Nombre de Al 67 %');
      await text('Con tu ramo «Ramo ficticio» · te cuesta $200.00').click();
      const swipe = await row.boundingBox();
      await page.mouse.move(swipe.x + swipe.width - 32, swipe.y + swipe.height / 2);
      await page.mouse.down();
      await page.mouse.move(swipe.x + swipe.width - 132, swipe.y + swipe.height / 2, { steps: 8 });
      await page.mouse.up();
      await row.waitFor({ state: 'detached' });
      await button('Deshacer').click();
      await row.waitFor();
    });

    await suite.test('G1 calcula con el completo de solo lectura y únicamente agrega una fila disponible', async () => {
      await prices(photo ? '?photo' : '');
      await button('Calcular porcentaje').click();
      const percentScale = page.getByRole('slider', { name: 'Porcentaje de tu precio completo' });
      const at80 = button('Agregar «Al 80 %» con × 2.08');
      await at80.waitFor();
      await page.getByLabel('ganas $216.00', { exact: true }).waitFor();
      if (captures) await page.screenshot({ path: join(resolve(captures), 'edge-g1-80.png'), animations: 'disabled' });

      // The complete factor is plain text in G1: one ruler and no control for the base.
      await page.getByText(/\(×\s2\.60\)/).waitFor();
      assert.equal(await button('Cambiar tu precio completo').count(), 0);
      assert.equal(await page.getByRole('slider').count(), 1);

      // P-39 round 2: the slider's box reaches 20 px past its track on each side, so its figures stay inside its focus ring.
      const outer = await percentScale.boundingBox();
      const scaleBox = { x: outer.x + 20, y: outer.y, width: outer.width - 40, height: outer.height };
      await page.mouse.move(scaleBox.x + scaleBox.width * 0.4, scaleBox.y + 20);
      await page.mouse.down();
      assert.equal(await percentScale.getAttribute('aria-valuenow'), '70');
      await page.mouse.move(scaleBox.x + scaleBox.width * 0.8, scaleBox.y + 20, { steps: 6 });
      await page.mouse.up();
      assert.equal(await percentScale.getAttribute('aria-valuenow'), '90');
      await page.mouse.click(scaleBox.x + scaleBox.width - 1, scaleBox.y + 20);
      const complete = button('Ya es tu precio al 100 %');
      await complete.waitFor();
      assert.equal(await complete.isDisabled(), true);
      if (captures) await page.screenshot({ path: join(resolve(captures), 'edge-g1-100.png'), animations: 'disabled' });

      async function enter(previous, next) {
        await button('Editar porcentaje ' + previous).click();
        const field = box('Porcentaje');
        await field.fill(String(next));
        await field.press('Enter');
      }
      await enter(100, 69);
      assert.equal(await button('Ya tienes «Al 69 %»').isDisabled(), true);
      await percentScale.focus();
      await page.keyboard.press('ArrowRight');
      assert.equal(await percentScale.getAttribute('aria-valuenow'), '70');
      await enter(70, 80);
      await at80.click();
      const inserted = button('Seleccionar Al 80 %');
      await inserted.waitFor();
      assert.equal(await inserted.evaluate((node) => getComputedStyle(node.parentElement.parentElement).backgroundColor), 'rgb(241, 229, 195)');
      assert.deepEqual((await page.getByRole('button', { name: /^Seleccionar Al / }).evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('aria-label')))), ['Seleccionar Al 100 %', 'Seleccionar Al 80 %', 'Seleccionar Al 69 %', 'Seleccionar Al 67 %']);
      await page.waitForFunction(() => {
        const row = document.querySelector('[aria-label="Seleccionar Al 80 %"]')?.parentElement?.parentElement;
        return row && getComputedStyle(row).backgroundColor === 'rgba(0, 0, 0, 0)';
      });
      await button('Guardar precios').click();
      await text('Guardé tus precios en este teléfono.').waitFor();
      const saved = await page.evaluate(() => globalThis.pricingFixture());
      assert.equal(saved.prices.find(({ label }) => label === 'Al 80 %').multiplier, '2.08');
      assert.equal(saved.prices.find(({ id }) => id === 'f80').multiplier, '1.8');

      // The base is edited in the first row of the list, and G1 reads the same draft.
      await select('Al 100 %');
      await slider('Al 100 %').press('ArrowRight');
      await text('2.65').waitFor();
      await button('Calcular porcentaje').click();
      await page.getByText(/\(×\s2\.65\)/).waitFor();
      await text('2.12').waitFor();
      assert.equal(await button('Ya tienes «Al 80 %»').isDisabled(), true);
      await button('Regresar a Precios y descuentos').click();
      await text('2.65').waitFor();
      await button('Guardar precios').click();
      await text('Guardé tus precios en este teléfono.').waitFor();
      assert.equal((await page.evaluate(() => globalThis.pricingFixture())).prices[0].multiplier, '2.65');

      await prices('?full');
      await button('Calcular porcentaje').click();
      assert.equal(await button('Ya tienes 10 precios').isDisabled(), true);

      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await prices();
      await select('Al 69 %');
      const originalRuler = slider('Al 69 %');
      await page.waitForFunction(() => {
        const scale = document.querySelector('[aria-label="Ajustar precio de Al 69 %"]');
        return scale?.getBoundingClientRect().height >= 48;
      });
      await originalRuler.press('ArrowLeft');
      await text('1.75').waitFor();
      await originalRuler.press('ArrowLeft');
      await text('1.70').waitFor();
      await button('Calcular porcentaje').click();
      await at80.click();
      await inserted.waitFor();
      assert.deepEqual(await page.getByRole('button', { name: /^Seleccionar Al / }).evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('aria-label'))), ['Seleccionar Al 100 %', 'Seleccionar Al 80 %', 'Seleccionar Al 67 %', 'Seleccionar Al 65 %']);
      await page.waitForFunction(() => {
        const row = document.querySelector('[aria-label="Seleccionar Al 80 %"]')?.parentElement?.parentElement;
        if (!row) return false;
        const faded = getComputedStyle(row).backgroundColor.match(/^rgba\([^,]+,[^,]+,[^,]+, ([\d.]+)\)$/);
        return !!faded && Number(faded[1]) > 0 && Number(faded[1]) < 1;
      }, undefined, { timeout: 900 });
    });

    await suite.test('G1 descarta entradas inválidas y conserva el último porcentaje confirmado', async () => {
      await prices();
      await button('Calcular porcentaje').click();
      const scale = page.getByRole('slider', { name: 'Porcentaje de tu precio completo' });
      const add = button('Agregar «Al 80 %» con × 2.08');

      for (const [invalid, blur] of [['', false], ['49', false], ['101', false], ['81.5', false], ['100.5', true]]) {
        await button('Editar porcentaje 80').click();
        const field = box('Porcentaje');
        await field.fill('');
        if (invalid) await field.pressSequentially(invalid);
        assert.equal(await field.inputValue(), invalid);
        assert.equal(await field.getAttribute('aria-invalid'), 'true');
        assert.equal(await add.isDisabled(), true);
        if (invalid === '49') await add.click({ force: true });
        if (await field.count()) {
          if (blur) await text('Calcular porcentaje').click();
          else await field.press('Enter');
        }

        await button('Editar porcentaje 80').waitFor();
        assert.equal(await scale.getAttribute('aria-valuenow'), '80');
        await text('2.08').waitFor();
        await page.getByLabel('ganas $216.00', { exact: true }).waitFor();
        assert.equal(await add.isEnabled(), true);
      }

      await add.click();
      await button('Seleccionar Al 80 %').waitFor();
      await text('2.08').waitFor();
      assert.equal(await page.getByRole('button', { name: /^Seleccionar Al / }).count(), 4);
    });

    await suite.test('G1 permite el 80 % con las etiquetas de una configuración v3 antigua', async () => {
      await prices('?legacy-v3');
      await button('Ver tus 5 precios').click();
      await button('Seleccionar Al 69 %').waitFor();
      await button('Seleccionar Al 67 %').waitFor();
      // Lote 1 (V5): the old «Al 85 %» at × 1.60 of × 2.60 shows its real percentage.
      await button('Seleccionar Al 62 %').waitFor();
      await button('Seleccionar Clienta ficticia frecuente').waitFor();
      await page.getByLabel('ganas $160.00', { exact: true }).waitFor();
      await page.getByLabel('Promoción de fecha especial', { exact: true }).waitFor();
      await button('Calcular porcentaje').click();
      assert.equal(await button('Agregar «Al 80 %» con × 2.08').isEnabled(), true);
      assert.equal(await page.evaluate(() => globalThis.pricingPendingFixture()), 0);
    });

    await suite.test('G1 muestra una sola regla y agrega el factor exacto', async () => {
      await prices();
      await select('Al 100 %');
      await slider('Al 100 %').press('ArrowRight');
      await text('2.65').waitFor();
      await button('Calcular porcentaje').click();
      const scale = page.getByRole('slider', { name: 'Porcentaje de tu precio completo' });
      await scale.focus();
      await scale.press('ArrowUp');
      await scale.press('ArrowRight');
      await scale.press('ArrowRight');
      assert.equal(await scale.getAttribute('aria-valuenow'), '83');
      assert.equal(await page.getByRole('slider').count(), 1);
      assert.equal(await button('Cambiar tu precio completo').count(), 0);

      const add = button('Agregar «Al 83 %» con × 2.1995');
      await add.waitFor();
      await text('2.1995').waitFor();
      await page.getByLabel('ganas $239.90', { exact: true }).waitFor();
      if (captures) await page.screenshot({ path: join(resolve(captures), 'edge-g1-factor-preciso.png'), animations: 'disabled' });

      await add.click();
      await button('Seleccionar Al 83 %').waitFor();
      await text('2.20').waitFor();
      await button('Guardar precios').click();
      await text('Guardé tus precios en este teléfono.').waitFor();
      const saved = await page.evaluate(() => globalThis.pricingFixture());
      assert.equal(saved.prices.find(({ label }) => label === 'Al 83 %').multiplier, '2.1995');
    });

    await suite.test('consultar G1 sigue la revisión remota y una edición real conserva su par visto', async () => {
      await prices();
      const calc = button('Calcular porcentaje');
      const backToPrices = button('Regresar a Precios y descuentos');
      await calc.click();
      await button('Agregar «Al 80 %» con × 2.08').waitFor();
      await page.evaluate(() => globalThis.priceFromOtherPhone(true));
      await button('Agregar «Al 80 %» con × 2.40').waitFor();
      await backToPrices.click();
      await text('3.00').waitFor();
      assert.equal(await button('Descartar cambios').count(), 0);
      assert.equal(await page.evaluate(() => globalThis.pricingPendingFixture()), 0);

      await prices();
      await select('Al 69 %');
      const originalRuler = slider('Al 69 %');
      await originalRuler.waitFor();
      await page.waitForFunction(() => document.querySelector('[aria-label="Ajustar precio de Al 69 %"]')?.getBoundingClientRect().height >= 48);
      await originalRuler.press('ArrowRight');
      await text('1.85').waitFor();
      await select('Al 100 %');
      await slider('Al 100 %').press('ArrowRight');
      await text('2.65').waitFor();
      await calc.click();
      await button('Agregar «Al 80 %» con × 2.12').waitFor();
      await page.evaluate(() => globalThis.priceFromOtherPhone(true));
      await button('Agregar «Al 80 %» con × 2.12').waitFor();
      await backToPrices.click();
      await text('2.65').waitFor();
      await text('1.85').waitFor();
      await button('Guardar precios').click();
      await page.getByText(/cambiaron mientras los editabas/).waitFor();
      assert.equal(await page.evaluate(() => globalThis.pricingPendingFixture()), 0);
      await button('Descartar cambios').click();
      await text('3.00').waitFor();
    });

    const rows = () => page.getByRole('button', { name: /^Seleccionar / });
    async function withinViewport(control) {
      await page.waitForFunction((label) => {
        const element = [...document.querySelectorAll('[aria-label]')].find((node) => node.getAttribute('aria-label') === label);
        const box = element?.getBoundingClientRect();
        return box && box.top >= 56 && box.bottom <= innerHeight;
      }, await control.getAttribute('aria-label'));
    }

    await suite.test('D11 muestra 3 o 4 filas completas y deja desplegar 5, 9 y 10', async () => {
      for (const count of [3, 4, 5, 9, 10]) {
        const withPhoto = count === 9;
        await prices('?long=' + count + (withPhoto ? '&photo' : ''));
        await button('Seleccionar Al 100 %').waitFor();
        assert.equal(await rows().count(), count > 4 ? 3 : count);
        const expand = button('Ver tus ' + count + ' precios');
        if (count <= 4) assert.equal(await expand.count(), 0);
        else {
          assert.equal(await expand.getAttribute('aria-expanded'), 'false');
          if (count < 10) await withinViewport(button('Agregar precio'));
          await withinViewport(button('Calcular porcentaje'));
          if (withPhoto && captures) {
            await text('Con tu ramo «Ramo ficticio» · te cuesta $200.00').waitFor();
            await page.evaluate(() => document.fonts.ready.then(() => true));
            await mkdir(resolve(captures), { recursive: true });
            await page.screenshot({ path: join(resolve(captures), 'edge-e1-lista-larga.png'), animations: 'disabled' });
          }
          await expand.click();
          assert.equal(await rows().count(), count);
        }
      }
    });

    await suite.test('D11 despliega al agregar y lleva la selección y edición a la fila que se movió', async () => {
      await prices('?long=5');
      assert.equal(await box('Nombre de Precio ficticio 5').count(), 0);
      await button('Agregar precio').click();
      await box('Nombre del precio').waitFor();
      await withinViewport(box('Nombre del precio'));
      assert.equal(await box('Nombre del precio').evaluate((node) => document.activeElement === node), true);
      assert.equal(await rows().count(), 6);

      await prices('?long=5');
      await select('Precio ficticio 2');
      await box('Nombre de Precio ficticio 2').focus();
      await page.evaluate(() => globalThis.movePriceFromOtherPhone('long-0'));
      await page.waitForFunction(() => [...document.querySelectorAll('[aria-label^="Seleccionar "]')].at(-1)?.getAttribute('aria-label') === 'Seleccionar Precio ficticio 2');
      assert.equal(await rows().count(), 5);
      await withinViewport(box('Nombre de Precio ficticio 2'));
      await box('Nombre de Precio ficticio 2').fill('Precio editado ficticio');
      await box('Nombre de Precio editado ficticio').waitFor();
    });

    await suite.test('D11 muestra el precio de G1 insertado fuera del corte con su resaltado', async () => {
      for (const reducedMotion of ['reduce', 'no-preference']) {
        await page.emulateMedia({ reducedMotion });
        await prices('?long=9');
        await button('Calcular porcentaje').click();
        await button('Agregar «Al 80 %» con × 2.08').click();
        const inserted = button('Seleccionar Al 80 %');
        await inserted.waitFor();
        await withinViewport(inserted);
        assert.equal(await rows().count(), 10);
        assert.equal(await rows().nth(5).getAttribute('aria-label'), 'Seleccionar Al 80 %');
        await page.waitForFunction(() => {
          const row = document.querySelector('[aria-label="Seleccionar Al 80 %"]')?.parentElement?.parentElement;
          const background = row && getComputedStyle(row).backgroundColor;
          return background && background !== 'transparent' && !/^rgba\([^)]*, 0\)$/.test(background);
        }, undefined, { timeout: 1200 });
        await page.waitForFunction(() => {
          const row = document.querySelector('[aria-label="Seleccionar Al 80 %"]')?.parentElement?.parentElement;
          return row && /^rgba\([^)]*, 0\)$/.test(getComputedStyle(row).backgroundColor);
        }, undefined, { timeout: 3500 });
      }
    });

    await suite.test('D11 despliega al deshacer una fila que quedaría oculta', async () => {
      await prices('?long=4');
      await select('Precio ficticio 4');
      await button('Quitar Precio ficticio 4').click();
      await button('Calcular porcentaje').click();
      await button('Editar porcentaje 80').click();
      await box('Porcentaje').fill('95');
      await box('Porcentaje').press('Enter');
      await button('Agregar «Al 95 %» con × 2.47').click();
      assert.equal(await rows().count(), 4);
      await button('Deshacer').click();
      const restored = button('Seleccionar Precio ficticio 4');
      await withinViewport(restored);
      assert.equal(await rows().count(), 5);
      assert.equal(await button('Ver tus 5 precios').count(), 0);
    });

    await suite.test('Preferencias pone «Sonidos» tras «Vibración» y en la web lo deja apagado y disponible (#116, #548)', async () => {
      for (const [width, height] of [[360, 800], [320, 560]]) {
        await page.setViewportSize({ width, height });
        await page.goto(url);
        await tab('Ajustes').click();
        await button(/^Preferencias/).click();
        await text('Preferencias').waitFor();
        assert.deepEqual(await page.getByRole('switch').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label'))),
          ['Vibración', 'Sonidos', 'Avisos de pedidos', 'Reducir movimiento', 'Máxima seguridad', 'Fechas especiales']); // P-21: «Fechas especiales» vive dentro de Preferencias; P-30 suma «Máxima seguridad»
        const sounds = page.getByRole('switch', { name: 'Sonidos' });
        assert.equal(await sounds.getAttribute('aria-checked'), 'false');
        // #548: la web reproduce los sonidos con HTMLAudioElement; empiezan apagados y se pueden encender.
        assert.notEqual(await sounds.getAttribute('aria-disabled'), 'true');
        assert.equal(await sounds.getByText('Solo en la app del teléfono', { exact: true }).count(), 0);
        assert.ok((await sounds.boundingBox()).height >= 48);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      }
      await page.setViewportSize({ width: 360, height: 800 });
    });

    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
    // mkdtemp owns this single child of the system's temporary directory.
    if (dirname(folder) === resolve(tmpdir())) await rm(folder, { recursive: true, force: true });
  }
});

test('Cuenta devuelve el foco al renglón que abrió cada pantalla', { timeout: 120_000 }, async () => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-account-focus-'));
  let server;
  let browser;
  try {
    const web = await buildRouteFixture(folder, {
      fixture: 'settings-routes', wrapper: 'SettingsFixture', photo,
      customize: (project) => cp(resolve(import.meta.dirname, '../babel.config.js'), join(project, 'babel.config.js')),
    });
    server = await serveRouteFixture(web);
    browser = await chromium.launch({ executablePath: edge, headless: true });
    const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(10_000);
    const url = 'http://127.0.0.1:' + server.address().port;
    await page.route(/^https?:/, (route) => route.request().url().startsWith(url + '/') ? route.continue() : route.abort());
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));

    const button = (name) => page.getByRole('button', { name, exact: true }).filter({ visible: true });
    const back = button('Regresar a Cuenta');
    const people = button(/^Personas del taller(?:,|$)/);
    const password = button('Cambiar contraseña');
    const focused = (row) => row.and(page.locator(':focus')).waitFor();
    await page.goto(url + '/?cuenta=admin');
    await skipWelcome(page);
    await button('Ajustes').click();
    await button(/^Cuenta(?:,|$)/).click();

    await people.press('Enter');
    await back.click();
    await focused(people);

    await password.press('Enter');
    await back.click();
    await focused(password);

    await password.press('Enter');
    await page.getByLabel('Contraseña actual', { exact: true }).fill('anterior-ficticia-1');
    await page.getByLabel('Contraseña nueva', { exact: true }).fill('ramo-ficticio-2026');
    await page.getByLabel('Repite la contraseña nueva', { exact: true }).fill('ramo-ficticio-2026');
    await password.click();
    await page.getByText('Cambiaste tu contraseña.', { exact: true }).waitFor();
    await focused(password);
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
    if (dirname(folder) === resolve(tmpdir())) await rm(folder, { recursive: true, force: true });
  }
});
