import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, realpath, rm, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const captureDir = process.env.MACA_ORDER_CONVERSION_CAPTURE_DIR ?? process.env.MACA_ORDER_DETAIL_CAPTURE_DIR;
const temp = await realpath(tmpdir());
const folder = await mkdtemp(join(temp, 'maca-order-conversion-'));

async function customize(project) {
  // Synthetic 16 × 16 WebP, independent of the landing assets.
  await writeFile(join(project, 'public/fixture-bouquet.webp'),
    Buffer.from('UklGRhwAAABXRUJQVlA4TA8AAAAvD8ADAAcQ9Y/+ByKi/wEA', 'base64'));
  const fixturePath = join(project, 'scripts/fixtures/settings-routes.tsx');
  const fixture = await readFile(fixturePath, 'utf8');
  assert(fixture.includes("import { loadQuotes, openBouquetQuote, saveClient, saveDraft } from '../../src/quote/repository';"));
  assert(fixture.includes('        const result = await action(deps);'));
  assert(fixture.includes('  return { catalog, quoteData: await loadQuotes(store), orderData };'));

  let patched = fixture.replace(
    "now: () => '2026-11-30T00:00:00Z',",
    'now: () => new Date().toISOString(),',
  ).replace(
    "import { loadQuotes, openBouquetQuote, saveClient, saveDraft } from '../../src/quote/repository';",
    "import { loadQuotes, openBouquetQuote, saveClient, saveDraft, transitionQuote } from '../../src/quote/repository';",
  );
  patched = patched.replace(
    '  return { catalog, quoteData: await loadQuotes(store), orderData };',
    `  await store.setMeta({ ordersCapability: 'orders-v1' });
  const acceptedA = await saveDraft(deps, { ...draft, clientId, title: 'Rosas rojas de muestra' });
  await transitionQuote(deps, acceptedA.id, 'enviada');
  await transitionQuote(deps, acceptedA.id, 'aceptada');
  const acceptedB = await saveDraft(deps, { ...draft, clientId, title: 'Ramo ficticio para recoger' });
  await transitionQuote(deps, acceptedB.id, 'enviada');
  await transitionQuote(deps, acceptedB.id, 'aceptada');
  browser.readStoredOrders = async () => readOrders(await store.listRecords());
  return { catalog, quoteData: await loadQuotes(store), orderData };`,
  );
  patched = patched.replace(
    '        const result = await action(deps);',
    `        if (browser.delayFixtureWrite) {
          browser.delayFixtureWrite = false;
          await new Promise<void>((resolve) => { browser.releaseFixtureWrite = resolve; });
          setMessage('No pude guardar ese pedido.');
          return null;
        }
        const result = await action(deps);`,
  );
  const updatedOrdersPatched = patched.replace(
    /const quoteData = await loadQuotes\(store\);\r?\n\s+setData\(\(current\) => current && \{ \.\.\.current, catalog, quoteData \}\);/,
    'const quoteData = await loadQuotes(store);\n        const nextOrders = readOrders(await store.listRecords());\n        setData((current) => current && { ...current, catalog, quoteData, orderData: nextOrders });',
  );
  assert.notEqual(updatedOrdersPatched, patched);
  patched = updatedOrdersPatched;
  await writeFile(fixturePath, patched);
}

let server;
let browser;
let page;
const errors = [];
try {
  server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'settings-routes', wrapper: 'SettingsFixture', customize }));
  const url = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: edge, headless: true });
  page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(9000);
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route(/^https?:/, (route) => route.request().url().startsWith(`${url}/`) ? route.continue() : route.abort());
  const button = (name) => page.getByRole('button', { name, exact: true });
  const box = (name) => page.getByRole('textbox', { name, exact: true });
  const text = (name) => page.getByText(name, { exact: true }).filter({ visible: true });
  const capture = async (name) => {
    if (captureDir) await page.screenshot({ path: join(captureDir, name + '.png') });
  };
  if (captureDir) await mkdir(captureDir, { recursive: true });
  await page.clock.setFixedTime(new Date('2026-11-30T18:00:00Z'));
  await page.goto(url + '/?photo');

  await button('Ver todas las cotizaciones').waitFor();
  await button('Ver todas las cotizaciones').click();
  // #167: the list title is the filter; «Aceptadas» is a radio in its menu.
  await page.getByRole('button', { name: /^Filtrar cotizaciones: / }).click();
  await page.getByRole('radiogroup', { name: 'Estado de cotizaciones' }).getByRole('radio', { name: 'Aceptadas', exact: true }).click();
  const search = page.getByRole('searchbox', { name: 'Clienta o ramo' });
  await search.fill('Rosas rojas de muestra');
  await text('Rosas rojas de muestra').waitFor();
  // The accepted quote opens its card (#164/#172); «Convertir en pedido» lives there.
  await page.getByRole('button', { name: /Rosas rojas de muestra/ }).first().click();
  await button('Convertir en pedido').click();

  await page.getByRole('heading', { name: 'Apartar el pedido', exact: true }).waitFor();
  await text('Rosas rojas de muestra · Florista ficticia').waitFor();
  assert.equal(await page.getByText('Continuar', { exact: true }).count(), 0);
  assert.equal(await page.getByText('Escribe lo que recibiste.', { exact: true }).count(), 0);
  assert.equal(await page.getByRole('button', { name: /^Dirección:/ }).count(), 0);
  assert((await button('Confirmar pedido').boundingBox())?.height >= 48);
  await capture('conversion-reposo');

  await page.getByRole('button', { name: /^Fecha y hora:/ }).click();
  await box('Fecha de entrega').fill('2026-02-31');
  await text('Escribe la fecha como 8 de diciembre.').waitFor();
  assert(await button('Confirmar pedido').isDisabled());
  await box('Fecha de entrega').fill('30 de noviembre');
  await page.getByRole('heading', { name: 'Fecha y hora', exact: true }).click();

  const deliveryTrigger = page.getByRole('button', { name: /^Entrega:/ });
  await deliveryTrigger.focus();
  await page.keyboard.press('Enter');
  const homeDelivery = page.getByRole('radio', { name: 'A domicilio', exact: true });
  await homeDelivery.focus();
  await page.keyboard.press(' ');
  await page.getByRole('button', { name: /^Entrega: A domicilio/ }).waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Entrega: A domicilio');
  assert(await button('Confirmar pedido').isDisabled());
  await page.getByRole('button', { name: /^Turno:/ }).click();
  await page.getByRole('radio', { name: /Turno 2/ }).click();
  await page.getByRole('button', { name: /^Dirección:/ }).click();
  await box('Domicilio de entrega').fill('Domicilio ficticio 210');
  await box('Costo del envío').fill('35');
  await box('Teléfono de quien recibe').fill('0000000000');
  await page.getByRole('button', { name: /^Recibe:/ }).click();
  await box('Nombre de quien recibe').fill('Destinataria ficticia');
  await page.getByRole('button', { name: /^Tarjeta:/ }).click();
  await page.getByRole('switch', { name: 'Incluir tarjeta', exact: true }).click();
  await box('Mensaje de la tarjeta').fill('Felicidades ficticias');
  await box('Mensaje de la tarjeta').blur();
  await page.getByRole('heading', { name: 'Tarjeta', exact: true }).click();
  assert(await button('Confirmar pedido').isEnabled());
  await capture('conversion-envio');

  await page.getByRole('button', { name: /^Anticipo:/ }).click();
  assert.equal(await page.getByRole('button', { name: /^Fecha y hora:/ }).count(), 0);
  assert.equal(await page.getByRole('button', { name: /^Dirección:/ }).count(), 0);
  await page.getByRole('button', { name: /^Entrega:/ }).waitFor();
  await box('Importe recibido').fill('150');
  await box('Importe recibido').blur();
  await page.getByRole('radiogroup', { name: 'Forma de pago' }).waitFor();
  const transfer = page.getByRole('radio', { name: 'Transferencia', exact: true });
  await transfer.focus();
  await page.keyboard.press(' ');
  assert.equal(await transfer.getAttribute('aria-checked'), 'true');
  await transfer.blur();
  await capture('conversion-anticipo');

  await page.evaluate(() => { globalThis.delayFixtureWrite = true; });
  await button('Confirmar pedido').click();
  await page.waitForFunction(() => typeof globalThis.releaseFixtureWrite === 'function');
  await button('Regresar a Cotización aceptada').click();
  assert.equal(await page.evaluate(() => globalThis.backFixture()), true);
  assert(await button('Guardando…').isDisabled());
  assert.equal(await box('Importe recibido').isEditable(), false);
  assert.equal(await box('Importe recibido').inputValue(), '150');
  await page.evaluate(() => globalThis.releaseFixtureWrite());
  await text('No pude guardar ese pedido.').waitFor();
  assert.equal(await box('Importe recibido').inputValue(), '150');

  await button('Confirmar pedido').click();
  await text('Rosas rojas de muestra').waitFor();
  await text('Confirmado').waitFor();
  await button('Regresar a Pedidos').click();
  await page.getByRole('tab', { name: 'Cotizar', exact: true }).click();
  await button('Ver todas las cotizaciones').click();
  // #167: the list title is the filter; «Aceptadas» is a radio in its menu.
  await page.getByRole('button', { name: /^Filtrar cotizaciones: / }).click();
  await page.getByRole('radiogroup', { name: 'Estado de cotizaciones' }).getByRole('radio', { name: 'Aceptadas', exact: true }).click();
  const search2 = page.getByRole('searchbox', { name: 'Clienta o ramo' });
  await search2.fill('Ramo ficticio para recoger');
  await text('Ramo ficticio para recoger').waitFor();
  // The accepted quote opens its card (#164/#172); «Convertir en pedido» lives there.
  await page.getByRole('button', { name: /Ramo ficticio para recoger/ }).first().click();
  await button('Convertir en pedido').click();
  await page.getByRole('heading', { name: 'Apartar el pedido', exact: true }).waitFor();
  await text('Ramo ficticio para recoger · Florista ficticia').waitFor();
  await page.getByRole('button', { name: /^Entrega:/ }).click();
  await page.getByRole('radio', { name: 'A domicilio', exact: true }).click();
  await page.getByRole('button', { name: /^Dirección:/ }).click();
  await box('Domicilio de entrega').fill('Domicilio descartado');
  await box('Teléfono de quien recibe').fill('9999999999');
  await page.getByRole('button', { name: /^Entrega:/ }).click();
  await page.getByRole('radio', { name: 'Recoger en tienda', exact: true }).click();
  assert.equal(await page.getByRole('button', { name: /^Dirección:/ }).count(), 0);
  await page.getByRole('button', { name: /^Tarjeta:/ }).click();
  await page.getByRole('switch', { name: 'Incluir tarjeta', exact: true }).click();
  await box('Mensaje de la tarjeta').fill('Texto descartado');
  await page.getByRole('switch', { name: 'Incluir tarjeta', exact: true }).click();
  await page.getByRole('heading', { name: 'Tarjeta', exact: true }).click();
  await capture('conversion-recoleccion');
  await button('Confirmar pedido').click();
  await text('Ramo ficticio para recoger').waitFor();

  const stored = await page.evaluate(() => globalThis.readStoredOrders());
  const envioOrder = stored.orders.find((o) => o.description === 'Rosas rojas de muestra');
  const pickupOrder = stored.orders.find((o) => o.description === 'Ramo ficticio para recoger');
  assert.equal(envioOrder.modality, 'envio');
  assert.equal(envioOrder.shippingCents, 3500);
  assert.equal(envioOrder.fields.cardMessage, 'Felicidades ficticias');
  assert.equal(pickupOrder.modality, 'recoleccion');
  assert.equal(pickupOrder.shippingCents, 0);
  assert.equal(pickupOrder.fields.address, null);
  assert.equal(pickupOrder.fields.recipientPhone, null);
  assert.equal(pickupOrder.fields.cardMessage, null);
  assert.ok(stored.payments.some((p) => p.orderId === envioOrder.id && p.amountCents === 15000 && p.method === 'transferencia'));

  await button('Regresar a Pedidos').click();
  await button('Venta en tienda').click();
  await page.getByRole('button', { name: /Ramo ficticio/ }).first().click();
  await text('Venta: Ramo ficticio').waitFor();
  await button('Continuar sin anticipo').click();
  await box('¿Por qué confirmas sin anticipo?').fill('Pago contra entrega ficticio');
  await box('¿Por qué confirmas sin anticipo?').blur();
  await text('de $520.00').waitFor();
  assert((await button('Guardar venta').boundingBox())?.height >= 48);
  await capture('conversion-mostrador');

  // #204: leaving with changes opens the house window from the way back; «Seguir aquí» keeps the sale.
  const backToOrders = button('Regresar a Pedidos');
  const backToOrdersBox = await backToOrders.boundingBox();
  await backToOrders.click();
  const leaveSale = page.getByRole('dialog', { name: '¿Salir sin guardar este pedido?' });
  await leaveSale.waitFor();
  const leaveSaleBox = await leaveSale.boundingBox();
  assert(leaveSaleBox.y >= backToOrdersBox.y + backToOrdersBox.height - 1, 'la ventana abre bajo «‹ Pedidos»');
  for (const row of await leaveSale.getByRole('button').all()) assert((await row.boundingBox())?.height >= 48);
  await button('Descartar el pedido').waitFor();
  await page.waitForTimeout(300);
  await capture('conversion-salir');
  await page.keyboard.press('Escape');
  await leaveSale.waitFor({ state: 'detached' });
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Regresar a Pedidos');
  await backToOrders.click();
  await button('Seguir aquí').click();
  await leaveSale.waitFor({ state: 'detached' });
  await button('Guardar venta').waitFor();

  await page.setViewportSize({ width: 320, height: 560 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 320), true);
  await button('Quitar excepción').click();
  await page.getByRole('button', { name: /^Anticipo:/ }).click();
  await box('Importe recibido').waitFor();
  await button('Pagó todo').click();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 320), true);

  await button('Guardar venta').click();
  await text('Ramo ficticio').waitFor();
  const afterCounter = await page.evaluate(() => globalThis.readStoredOrders());
  assert.ok(afterCounter.orders.some((o) => o.origin === 'mostrador' && o.state === 'confirmado'));

  assert.deepEqual(errors, []);
  console.log('PASS Conversión en Edge: pantalla única, envío, plegado en anticipo, teclado, Atrás en guardado, saneamiento en recolección, mostrador y 320 px.');
} catch (error) {
  console.error('BODY:', await page?.locator('body').innerText().catch(() => ''));
  console.error('ERRORS:', errors);
  throw error;
} finally {
  try {
    await browser?.close();
    if (server) await new Promise((done) => server.close(done));
  } finally {
    const actual = await realpath(folder);
    assert.equal(dirname(actual), temp);
    assert.match(basename(actual), /^maca-order-conversion-/);
    await unlink(join(actual, 'product', 'app', 'node_modules')).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    await rm(actual, { recursive: true, force: true });
  }
}
