// Run locally with node --test scripts/test-special-dates.mjs.
import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { brokenWords, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture, skipWelcome } from './web-route-fixture.mjs';

const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const captureDir = process.env.MACA_SPECIAL_DATES_CAPTURE_DIR;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');

async function exposeNativeOpen(project) {
  const source = join(project, 'src/platform/notifications.ts');
  const code = await readFile(source, 'utf8');
  const start = 'export function listenForSpecialDateReminder(_onOpen: (payload: SpecialDateNotificationPayload) => void): () => void {';
  assert.ok(code.includes(start));
  await writeFile(source, code.replace(start, start + '\n'
    + '  (globalThis as typeof globalThis & Record<string, unknown>).openDateFixture = _onOpen;'));
}

test('El aviso de una fecha abre Precios sobre Ajustes', { timeout: 120_000 }, async () => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-promo-ruta-'));
  let server;
  let browser;
  try {
    const web = await buildRouteFixture(folder, {
      fixture: 'settings-routes', wrapper: 'SettingsFixture',
      photo: resolve(import.meta.dirname, '../../../docs/residencia/landing-archivo/assets/fotos/demo-rosas-pastel.webp'),
      customize: async (project) => {
        await exposeNativeOpen(project);
        await cp(resolve(import.meta.dirname, '../babel.config.js'), join(project, 'babel.config.js'));
      },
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
    const orders = page.getByRole('tab', { name: 'Pedidos', exact: true });
    const name = page.getByRole('textbox', { name: 'Nombre', exact: true }).filter({ visible: true });
    await page.goto(url);
    await skipWelcome(page);
    await orders.click();
    await page.waitForFunction(() => typeof globalThis.openDateFixture === 'function');
    const before = await page.evaluate(() => globalThis.pricingPendingFixture());
    await page.evaluate(() => globalThis.openDateFixture({ dateId: 'navidad' }));
    assert.equal(await name.inputValue(), 'Promoción de Navidad');
    await button('Cerrar').click();
    await name.waitFor({ state: 'hidden' });
    await button('Regresar a Ajustes').click();
    await button(/^Precios(?:,|$)/).waitFor();
    await button('Regresar a Pedidos').click();
    await button('Venta en tienda').waitFor();
    assert.equal(await page.evaluate(() => globalThis.pricingPendingFixture()), before);

    await page.getByRole('tab', { name: 'Clientas', exact: true }).click();
    await button('Agregar clienta').click();
    await name.fill('Alma Ficticia');
    await page.evaluate(() => globalThis.openDateFixture({ dateId: 'navidad' }));
    await button('Seguir editando').click();
    assert.equal(await name.inputValue(), 'Alma Ficticia');
    await page.evaluate(() => globalThis.openDateFixture({ dateId: 'navidad' }));
    await button('Descartar').click();
    const promotion = name.and(page.locator('input[value="Promoción de Navidad"]'));
    await promotion.waitFor();
    assert.equal(await page.evaluate(() => globalThis.pricingPendingFixture()), before);
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
    if (dirname(folder) === resolve(tmpdir())) await rm(folder, { recursive: true, force: true });
  }
});

test('Fechas especiales en Edge', { timeout: 120_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-fechas-edge-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, {
      fixture: 'settings-routes', wrapper: 'SettingsFixture', customize: exposeNativeOpen,
    }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    if (captureDir) await mkdir(captureDir, { recursive: true });
    for (const [width, height] of [[360, 800], [320, 560]]) {
      await suite.test(`${width}×${height}: fechas en Ajustes y promoción preparada`, async () => {
        const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
        page.setDefaultTimeout(8000);
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        try {
          const url = 'http://127.0.0.1:' + server.address().port;
          await page.route('**/*', (route) => route.request().url().startsWith(url + '/') ? route.continue() : route.abort());
          await page.goto(url);
          await page.getByRole('tab', { name: 'Ajustes', exact: true }).click();
          await page.getByRole('button', { name: /^Preferencias/ }).click();
          const reminders = page.getByRole('switch', { name: 'Fechas especiales' });
          await reminders.waitFor();
          assert.equal(await reminders.getAttribute('aria-checked'), 'false');
          assert.ok((await reminders.boundingBox())?.height >= 48);
          if (captureDir) {
            await reminders.scrollIntoViewIfNeeded();
            await page.screenshot({ path: join(captureDir, `ajustes-fechas-${width}.png`) });
          }
          await reminders.focus();
          await page.keyboard.press('Space');
          await reminders.and(page.locator('[aria-checked=true]')).waitFor();

          await page.getByRole('button', { name: 'Agregar fecha especial' }).click();
          const sheet = page.getByRole('dialog', { name: 'Fecha nueva' });
          await sheet.getByRole('textbox', { name: 'Nombre' }).fill('Fecha ficticia');
          await sheet.getByRole('textbox', { name: 'Día' }).fill('31 de febrero');
          await sheet.getByRole('button', { name: 'Guardar fecha' }).click();
          await sheet.getByText('Febrero no tiene día 31.', { exact: true }).waitFor();
          await sheet.getByRole('textbox', { name: 'Día' }).fill('28 de febrero');
          await sheet.getByRole('button', { name: 'Guardar fecha' }).click();
          await page.getByRole('button', { name: 'Fecha ficticia, 28 de febrero' }).click();
          await page.getByRole('button', { name: 'Quitar fecha' }).click();
          await page.getByRole('button', { name: 'Deshacer: volver a poner Fecha ficticia' }).waitFor();
          await page.getByRole('button', { name: 'Fecha ficticia, 28 de febrero' }).waitFor({ state: 'hidden' });
          await reminders.click();
          await reminders.and(page.locator('[aria-checked=false]')).waitFor();

          const before = await page.evaluate(() => globalThis.pricingPendingFixture());
          await page.getByRole('tab', { name: 'Cotizar', exact: true }).click();
          await page.evaluate(() => globalThis.openDateFixture({ dateId: 'fecha-quitada', name: 'Fiesta ficticia' }));
          const save = page.getByRole('button', { name: 'Guardar precios', exact: true });
          await save.waitFor();
          await page.getByLabel('Promoción de fecha especial', { exact: true }).waitFor();
          const promoName = page.getByRole('textbox', { name: 'Nombre de Promoción de Fiesta ficticia' });
          await promoName.waitFor();
          assert.equal(await promoName.evaluate((input) => input === document.activeElement), false);
          if (captureDir) await page.screenshot({ path: join(captureDir, `promo-preparada-${width}.png`) });
          assert.equal(await page.evaluate(() => globalThis.pricingPendingFixture()), before);
          await page.getByRole('button', { name: 'Descartar cambios', exact: true }).click();
          await promoName.waitFor({ state: 'hidden' });
          assert.equal(await page.evaluate(() => globalThis.pricingPendingFixture()), before);

          await page.goto(url + '/?promo');
          await page.getByRole('tab', { name: 'Clientes', exact: true }).click();
          await page.getByRole('button', { name: /Florista ficticia/ }).click();
          await page.getByRole('button', { name: /Cotización de prueba/ }).click();
          await page.getByRole('button', { name: 'Ver para enviar', exact: true }).click();
          const oldPrice = page.getByLabel(/Precio anterior/);
          await oldPrice.waitFor();
          assert.ok((await oldPrice.evaluate((price) => getComputedStyle(price).textDecorationLine)).includes('line-through'));
          await page.getByText('Promoción de Fiesta ficticia', { exact: true }).waitFor();
          await page.getByRole('button', { name: 'Enviar', exact: true })
            .and(page.locator(':not([aria-disabled=true])')).waitFor();
          if (captureDir) await page.screenshot({ path: join(captureDir, `tarjeta-promocion-${width}.png`) });

          // El aviso de una fecha no descarta en silencio un ramo con cambios sin guardar (#168).
          await page.goto(url);
          await page.getByRole('tab', { name: 'Catálogo', exact: true }).click();
          await page.getByRole('button', { name: /^Ramo ficticio/ }).click();
          await page.getByRole('button', { name: /^Nombre del ramo/ }).click();
          const bouquetName = page.getByRole('textbox', { name: 'Nombre del ramo' });
          await bouquetName.fill('Ramo sin guardar');
          await bouquetName.press('Enter');
          await page.evaluate(() => globalThis.openDateFixture({ dateId: 'fecha-quitada', name: 'Fiesta ficticia' }));
          const leaveWindow = page.getByRole('dialog', { name: '¿Salir sin guardar los cambios?' });
          await leaveWindow.waitFor();
          await page.getByRole('button', { name: 'Seguir editando', exact: true }).click();
          await page.getByText('Ramo sin guardar', { exact: true }).first().waitFor();
          assert.equal(await page.getByRole('button', { name: 'Guardar precios', exact: true }).count(), 0);
          await page.evaluate(() => globalThis.openDateFixture({ dateId: 'fecha-quitada', name: 'Fiesta ficticia' }));
          await leaveWindow.waitFor();
          await page.getByRole('button', { name: 'Descartar cambios', exact: true }).click();
          await page.getByRole('textbox', { name: 'Nombre de Promoción de Fiesta ficticia' }).waitFor();
          assert.deepEqual(errors, []);
        } catch (error) {
          if (captureDir) await page.screenshot({ path: join(captureDir, `fallo-fechas-${width}.png`) });
          throw error;
        } finally {
          await page.close();
        }
      });
    }

    await suite.test('360×800: el general apagado oculta la lista y cada fecha dice su día (P-29 ronda 2)', async () => {
      const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
      page.setDefaultTimeout(8000);
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      try {
        const url = 'http://127.0.0.1:' + server.address().port;
        await page.route('**/*', (route) => route.request().url().startsWith(url + '/') ? route.continue() : route.abort());
        await page.goto(url);
        await page.getByRole('tab', { name: 'Ajustes', exact: true }).click();
        await page.getByRole('button', { name: /^Preferencias/ }).click();
        const general = page.getByRole('switch', { name: 'Fechas especiales' });
        await general.waitFor();
        const shoot = async (name) => {
          if (!captureDir) return;
          await general.scrollIntoViewIfNeeded();
          await page.screenshot({ path: join(captureDir, name + '.png') });
        };
        // Con el general apagado no queda nada que parezca activo: ni fechas, ni «Ver tus…», ni «Agregar fecha».
        assert.equal(await page.getByRole('button', { name: /^Navidad/ }).count(), 0);
        assert.equal(await page.getByRole('button', { name: 'Agregar fecha especial' }).count(), 0);
        assert.equal(await page.getByRole('button', { name: /^Ver tus/ }).count(), 0);
        await shoot('fechas-ronda2-real-general-apagado');
        await general.click();
        await general.and(page.locator('[aria-checked=true]')).waitFor();
        await page.getByText('25 de diciembre', { exact: true }).waitFor();
        const christmas = page.getByRole('switch', { name: 'Avisar de Navidad, 25 de diciembre' });
        await christmas.click();
        await christmas.and(page.locator('[aria-checked=false]')).waitFor();
        // Apagada sigue en su lugar y con su día: nada se mueve bajo el dedo (regla 10), sin «sin aviso».
        const box = await page.getByRole('button', { name: 'Navidad, 25 de diciembre' }).boundingBox();
        await page.getByText('25 de diciembre', { exact: true }).waitFor();
        await christmas.click();
        await christmas.and(page.locator('[aria-checked=true]')).waitFor();
        assert.deepEqual(await page.getByRole('button', { name: 'Navidad, 25 de diciembre' }).boundingBox(), box);
        await christmas.click();
        await christmas.and(page.locator('[aria-checked=false]')).waitFor();
        assert.equal(await page.getByText(/sin aviso/).count(), 0);
        await page.getByRole('button', { name: /^Ver tus 6 fechas/ }).click();
        assert.equal(await page.getByText('8 de marzo', { exact: true }).count(), 0);
        assert.equal(await page.getByText('Día de la Mujer').count(), 0);
        assert.ok(await page.getByText('14 de febrero', { exact: true }).count() > 0);
        await shoot('fechas-ronda2-real-100');
        await setTextSize(page, 200);
        assert.deepEqual(await brokenWords(page), []);
        // Al 200 % «Fechas especiales» no pasa al título: es una preferencia más.
        const size = (locator) => locator.evaluate((node) => parseFloat(getComputedStyle(node).fontSize));
        assert.ok(await size(page.getByText('Fechas especiales', { exact: true })) < await size(page.getByRole('heading', { name: 'Preferencias' }).first()));
        await shoot('fechas-ronda2-real-200');
        await setTextSize(page, 100);
        await christmas.click();
        await christmas.and(page.locator('[aria-checked=true]')).waitFor();
        assert.deepEqual(errors, []);
      } finally {
        await page.close();
      }
    });
  } finally {
    await browser?.close();
    await new Promise((ready) => server ? server.close(ready) : ready());
    await rm(folder, { recursive: true, force: true });
  }
});
