// #250, review M1: MACA locks with each window open, in Edge. No window may stay over the lock, show its data or take a
// key, with the passphrase lock of the web and with the phone's; what was written comes back after unlocking, and
// nothing is saved meanwhile. Fictitious data only.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const captureDir = process.env.MACA_LOCK_CAPTURE_DIR;
const { chromium } = await import(process.env.MACA_PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.MACA_PLAYWRIGHT_MODULE)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const photo = resolve(import.meta.dirname, '../../../docs/residencia/landing-archivo/assets/fotos/demo-rosas-pastel.webp');

async function ordersToDeliver(project) {
  const path = join(project, 'scripts/fixtures/settings-routes.tsx');
  const fixture = await readFile(path, 'utf8');
  assert(fixture.includes("state: 'confirmado'") && fixture.includes('        const result = await action(deps);'));
  assert(fixture.includes("browser.lockFixture = () => setPhase('bloqueada');"));
  await writeFile(path, fixture.replace("state: 'confirmado'", "state: 'listo'")
    .replace("browser.lockFixture = () => setPhase('bloqueada');", "browser.lockFixture = (next = 'bloqueada') => setPhase(next);")
    .replace('        const result = await action(deps);', '        browser.fixtureWrites = Number(browser.fixtureWrites ?? 0) + 1;\n        const result = await action(deps);'));
}

async function walk(fixture, steps) {
  const folder = await mkdtemp(join(await realpath(tmpdir()), 'maca-lock-sheets-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, { ...fixture, photo }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(10000);
    const url = 'http://127.0.0.1:' + server.address().port;
    await page.route(/^https?:/, (route) => route.request().url().startsWith(url + '/') ? route.continue() : route.abort());
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const button = (name) => page.getByRole('button', { name, exact: true }).filter({ visible: true });
    const field = (name) => page.getByRole('textbox', { name, exact: true });
    const dialog = page.getByRole('dialog');
    /** Locks with a window open, in both ways, and checks that it is gone with its text until MACA is unlocked. */
    const lock = async (name, secrets, returned) => {
      await dialog.first().waitFor();
      for (const phase of ['frase', 'bloqueada']) {
        await page.evaluate((next) => globalThis.lockFixture(next), phase);
        await page.getByRole('heading', { name: 'MACA se bloqueó', exact: true }).waitFor();
        assert.equal(await dialog.count(), 0, `${name}: ventana sobre el bloqueo`);
        const seen = await page.evaluate(() => document.body.innerText);
        for (const secret of secrets) assert.ok(!seen.includes(secret), `${name}: se lee «${secret}»`);
        // Nothing of the app takes the focus, so neither a key nor Enter reaches what is behind.
        for (let index = 0; index < 8; index += 1) {
          await page.keyboard.press('Tab');
          const label = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent ?? '');
          const inLock = await page.evaluate(() => {
            const active = document.activeElement;
            return !active || active === document.body || /clave|Abrir|Desbloquear|Crear|Olvid/i.test((active.getAttribute('aria-label') ?? '') + active.textContent);
          });
          assert.ok(inLock, `${name}: el foco llegó a «${label}»`);
        }
        await page.keyboard.press('Escape');
        if (captureDir) {
          await mkdir(captureDir, { recursive: true });
          await page.screenshot({ path: join(captureDir, `${name}-${phase}.png`), animations: 'disabled' });
        }
        await page.evaluate(() => globalThis.lockFixture('lista'));
        await dialog.first().waitFor();
        await returned?.();
      }
    };
    await steps({ page, url, button, field, dialog, lock });
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
    await rm(folder, { recursive: true, force: true });
  }
}

test('Clientas: la hoja y el canal no quedan sobre el bloqueo', { timeout: 300_000 }, () =>
  walk({ fixture: 'client-relationships', wrapper: 'ClientRelationshipsFixture' }, async ({ page, url, button, field, dialog, lock }) => {
    await page.goto(url);
    await page.getByRole('tab', { name: 'Clientes', exact: true }).click();
    const before = await page.evaluate(() => globalThis.clientState());
    await button('Agregar clienta').click();
    await field('Nombre').fill('Alma Ficticia');
    await field('Teléfono').fill('55 5000 0001');
    await page.getByText('Ese teléfono es de', { exact: true }).waitFor();
    await lock('clienta-nueva', ['Alma Ficticia', 'Lía Ficticia', 'Ese teléfono es de', 'Usar esa ficha', 'Clienta nueva'], async () => {
      assert.deepEqual([await field('Nombre').inputValue(), await field('Teléfono').inputValue()], ['Alma Ficticia', '55 5000 0001']);
    });
    await button('Cancelar').click();
    await button('Lía Ficticia, 6 pedidos, Clienta de casa').click();
    await page.getByRole('button', { name: /^Editar canal, / }).click();
    await lock('canal', ['Instagram', 'Plataforma', 'Lía Ficticia']);
    await page.getByRole('radio', { name: 'WhatsApp', exact: true }).click();
    await dialog.waitFor({ state: 'detached' });
    assert.deepEqual(await page.evaluate(() => globalThis.clientState()), before);
  }));

test('Si la cuenta se desconecta con una hoja abierta, lo escrito no vuelve', { timeout: 300_000 }, async () => {
  await walk({ fixture: 'client-relationships', wrapper: 'ClientRelationshipsFixture' }, async ({ page, url, button, field, dialog }) => {
    await page.goto(url);
    await page.getByRole('tab', { name: 'Clientes', exact: true }).click();
    await page.getByLabel('Buscar por nombre o teléfono', { exact: true }).fill('Alma Ficticia');
    await button('Agregar «Alma Ficticia»').click();
    await field('Teléfono').fill('55 5000 0049');
    await page.evaluate(() => globalThis.lockFixture('frase'));
    await dialog.waitFor({ state: 'detached' });
    await page.evaluate(() => { globalThis.disconnectFixture(); globalThis.lockFixture('lista'); });
    await button('Agregar clienta').waitFor();
    assert.equal(await dialog.count(), 0);
    assert.doesNotMatch(await page.evaluate(() => document.body.innerText + [...document.querySelectorAll('input')].map((input) => input.value).join(' ')), /Alma|5000 0049/);
    await button('Agregar clienta').click();
    assert.deepEqual([await field('Nombre').inputValue(), await field('Teléfono').inputValue()], ['', '']);
  });
  await walk({ fixture: 'settings-routes', wrapper: 'SettingsFixture', customize: ordersToDeliver }, async ({ page, url, button, field, dialog }) => {
    await page.clock.setFixedTime(new Date('2026-11-30T18:00:00Z'));
    await page.goto(url);
    await page.getByRole('tab', { name: 'Pedidos', exact: true }).click();
    await page.getByRole('button', { name: /^Ver pedido D1-0002, / }).click();
    await button('Anotar pago').click();
    await field('Importe del pago').fill('123');
    await button('Fecha y nota del pago').click();
    await field('Nota del pago').fill('Alma Ficticia');
    await page.evaluate(() => globalThis.lockFixture('frase'));
    await dialog.waitFor({ state: 'detached' });
    // The worst case: the same order is also in the data of the next account.
    await page.evaluate(() => { globalThis.changeScopeFixture(); globalThis.lockFixture('lista'); });
    await button('Anotar pago').waitFor();
    assert.equal(await dialog.count(), 0);
    await button('Anotar pago').click();
    await button('Fecha y nota del pago').click();
    assert.deepEqual([await field('Importe del pago').inputValue(), await field('Nota del pago').inputValue()], ['', '']);
  });
});

test('Pedido, ramo y venta: ninguna hoja, menú o confirmación queda sobre el bloqueo', { timeout: 300_000 }, () =>
  walk({ fixture: 'settings-routes', wrapper: 'SettingsFixture', customize: ordersToDeliver }, async ({ page, url, button, field, dialog, lock }) => {
    await page.clock.setFixedTime(new Date('2026-11-30T18:00:00Z'));
    await page.goto(url);
    await page.getByRole('tab', { name: 'Pedidos', exact: true }).click();
    await page.getByRole('button', { name: /^Ver pedido D1-0002, / }).click();

    await button('Anotar pago').click();
    await field('Importe del pago').fill('123');
    await page.getByRole('radio', { name: 'Tarjeta', exact: true }).click();
    await button('Fecha y nota del pago').click();
    await field('Nota del pago').fill('Nota ficticia del pago');
    await lock('pago', ['Forma de pago', 'Anotar pago', 'Pedido seleccionado'], async () => {
      // Leaving the field (the tap on «Tarjeta») wrote it in the one money format (amountOnBlur).
      assert.equal(await field('Importe del pago').inputValue(), '123.00');
      assert.equal(await page.getByRole('radio', { name: 'Tarjeta', exact: true }).getAttribute('aria-checked'), 'true');
      await button('Fecha y nota del pago').click();
      assert.equal(await field('Nota del pago').inputValue(), 'Nota ficticia del pago');
    });
    // Closing the sheet, unlike locking, forgets what was written.
    await button('Volver al pedido').click();
    await button('Anotar pago').click();
    assert.equal(await field('Importe del pago').inputValue(), '');
    await button('Volver al pedido').click();

    await button('Marcar entregado').click();
    await field('Hora').fill('11:15 a. m.');
    await lock('entrega', ['Entrega del ramo', 'Falta cobrar'], async () => {
      assert.match(await field('Hora').inputValue(), /^11:15/);
    });
    await button('Cobrar ahora').click();
    await field('Importe del pago').fill('77');
    await lock('cobro-en-la-entrega', ['Forma de pago', 'Volver a la entrega'], async () => {
      // The lock may take focus from the field; on blur the amount takes the one money format (#402, M13).
      assert.match(await field('Importe del pago').inputValue(), /^77(\.00)?$/);
    });
    await button('Volver a la entrega').click();
    assert.match(await field('Hora').inputValue(), /^11:15/);
    await button('Volver').click();

    await button('Cancelar pedido').click();
    await page.getByRole('radio', { name: 'Crédito', exact: true }).click();
    await lock('cancelacion', ['Confirmar cancelación', '¿Qué acordaste con el cliente?'], async () => {
      assert.equal(await page.getByRole('radio', { name: 'Crédito', exact: true }).getAttribute('aria-checked'), 'true');
    });
    await button('Conservar pedido').click();
    await button('Regresar a Pedidos').click();

    await page.getByRole('tab', { name: 'Catálogo', exact: true }).click();
    await page.getByRole('button', { name: /Ramo ficticio/ }).first().click();
    await button('Agregar una foto').click();
    await lock('menu-de-foto', ['Tomar foto', 'Elegir de tus fotos']);
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    await button('Ofrecer o borrar el ramo').click();
    await button('Borrar ramo').click();
    await lock('confirmacion', ['Sí, borrar', 'Ramo ficticio']);
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    assert.equal(await page.evaluate(() => globalThis.fixtureWrites ?? 0), 0);
  }));
