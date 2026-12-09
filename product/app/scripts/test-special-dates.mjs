// Run locally with node --test scripts/test-special-dates.mjs.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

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
          await page.goto(url + '/?sin-fechas');
          await page.getByRole('tab', { name: 'Ajustes', exact: true }).click();
          await page.getByRole('button', { name: 'Restaurar fechas de México' }).click();
          await page.getByRole('button', { name: 'Ver tus 7 fechas' }).waitFor();

          await page.goto(url);
          await page.getByRole('tab', { name: 'Ajustes', exact: true }).click();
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
          await page.getByRole('textbox', { name: 'Nombre de la fecha' }).fill('Fecha ficticia');
          await page.getByRole('textbox', { name: 'Día', exact: true }).fill('31');
          await page.getByRole('textbox', { name: 'Mes (1 a 12)' }).fill('2');
          await page.getByRole('button', { name: 'Guardar fecha' }).click();
          await page.getByText('Revisa el día y el mes de esa fecha.', { exact: true }).waitFor();
          await page.getByRole('textbox', { name: 'Día', exact: true }).fill('28');
          await page.getByRole('button', { name: 'Guardar fecha' }).click();
          await page.getByRole('button', { name: 'Ver tus 8 fechas' }).click();
          await page.getByRole('button', { name: 'Fecha ficticia, 28 de febrero' }).click();
          await page.getByRole('button', { name: 'Quitar fecha' }).click();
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
          await page.getByRole('button', { name: 'Ver tarjeta', exact: true }).click();
          const oldPrice = page.getByLabel(/Precio anterior/);
          await oldPrice.waitFor();
          assert.ok((await oldPrice.evaluate((price) => getComputedStyle(price).textDecorationLine)).includes('line-through'));
          await page.getByText('Promoción de Fiesta ficticia', { exact: true }).waitFor();
          await page.getByRole('button', { name: 'Compartir', exact: true })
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
  } finally {
    await browser?.close();
    await new Promise((ready) => server ? server.close(ready) : ready());
    await rm(folder, { recursive: true, force: true });
  }
});
