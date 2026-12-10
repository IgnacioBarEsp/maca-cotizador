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
const allErrors = [];
const counts = {};
try {
  server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'settings-routes', wrapper: 'SettingsFixture', customize }));
  const url = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: edge, headless: true });
  if (captureDir) await mkdir(captureDir, { recursive: true });

  for (const [width, height] of [[360, 800], [320, 560]]) {
    const size = width + 'x' + height;
    const errors = [];
    page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(10000);
    const recordError = (message) => { errors.push(message); allErrors.push(size + ': ' + message); };
    page.on('pageerror', (error) => recordError(error.message));
    page.on('console', (message) => { if (message.type() === 'error') recordError(message.text()); });
    await page.route(/^https?:/, (route) => route.request().url().startsWith(url + '/') ? route.continue() : route.abort());
    await page.clock.setFixedTime(new Date('2026-11-30T18:00:00Z'));
    await page.goto(url);

    const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' });
    const box = (name) => page.getByRole('textbox', { name, exact: typeof name === 'string' });
    const radio = (name) => page.getByRole('radio', { name, exact: typeof name === 'string' });
    const heading = (name) => page.getByRole('heading', { name, exact: true });
    const text = (name) => page.getByText(name, { exact: true }).filter({ visible: true });
    const stored = () => page.evaluate(() => globalThis.readStoredOrders());
    const capture = async (name, focus) => {
      if (focus) await focus.scrollIntoViewIfNeeded();
      if (captureDir) await page.screenshot({ path: join(captureDir, size + '-' + name + '.png') });
    };
    const target = async (control) => {
      const rect = await control.boundingBox();
      assert.ok(rect && rect.height >= 48 && rect.x >= 20 && rect.x + rect.width <= width - 19,
        'Objetivo o margen insuficiente: ' + JSON.stringify(rect));
    };
    const assertNoOverflow = async () => {
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    };
    const scaleText = async () => {
      await page.evaluate(() => {
        const nodes = [...document.querySelectorAll('div, input, textarea')].filter((node) =>
          node.matches('input, textarea') || [...node.childNodes].some((child) => child.nodeType === Node.TEXT_NODE && child.textContent.trim()));
        const measurements = nodes.map((node) => {
          const { fontSize, lineHeight } = getComputedStyle(node);
          return { node, fontSize, lineHeight };
        });
        for (const { node, fontSize, lineHeight } of measurements) {
          node.dataset.originalTextStyle = node.style.cssText;
          node.style.fontSize = 2 * parseFloat(fontSize) + 'px';
          if (lineHeight !== 'normal') node.style.lineHeight = 2 * parseFloat(lineHeight) + 'px';
        }
      });
    };
    const restoreText = async () => {
      await page.evaluate(() => {
        for (const node of document.querySelectorAll('[data-original-text-style]')) {
          node.style.cssText = node.dataset.originalTextStyle;
          delete node.dataset.originalTextStyle;
        }
      });
    };
    const assertUnclipped = async (locator) => {
      assert(await locator.evaluate((node) => node.scrollHeight <= node.clientHeight + 1 && node.scrollWidth <= node.clientWidth + 1));
    };
    const openQuote = async (name) => {
      await button('Ver todas las cotizaciones').click();
      await button(/^Filtrar cotizaciones: /).click();
      await page.getByRole('radiogroup', { name: 'Estado de cotizaciones' }).getByRole('radio', { name: 'Aceptadas', exact: true }).click();
      await page.getByRole('searchbox', { name: 'Clienta o ramo' }).fill(name);
      await button(new RegExp(name)).first().click();
    };

    await openQuote('Ramo ficticio para recoger');
    let taps = 0;
    const tap = async (control) => { await control.click(); taps += 1; };
    const write = async (control, value) => { await control.fill(value); taps += 1; };
    const date = box(/^Fecha de entrega/);
    const confirm = button('Confirmar pedido');
    await tap(button('Convertir en pedido'));
    await heading('Apartar el pedido').waitFor();
    assert.equal(await date.inputValue(), '');
    await target(date);
    await target(confirm);
    assert(await confirm.isDisabled());
    assert.equal((await stored()).orders.length, 0);
    await capture('apartar-vacio');
    await date.fill('2025-12-18');
    await date.blur();
    await scaleText();
    assert.equal(await date.inputValue(), '18 de diciembre de 2025');
    await assertUnclipped(date);
    await assertUnclipped(button('Regresar a Cotización aceptada'));
    await capture('apartar-texto-200', date);
    await restoreText();
    await date.fill('2026-02-31');
    await date.blur();
    await text('Escribe la fecha como 8 de diciembre.').waitFor();
    assert(await confirm.isDisabled());
    await write(date, '30 de noviembre');
    await tap(button(/^Anticipo:/));
    await write(box('Importe recibido'), '150');
    await tap(radio('Efectivo'));
    assert.equal(await date.inputValue(), '30 de noviembre');
    assert(await confirm.isEnabled());
    await tap(confirm);
    await text('Pedido apartado.').waitFor();
    await heading('Confirmado').waitFor();
    counts[size] = { apartar: taps };
    assert.equal(taps, 6);
    await capture('apartar-detalle');

    await button('Regresar a Pedidos').click();
    await page.getByRole('tab', { name: 'Cotizar', exact: true }).click();
    await openQuote('Rosas rojas de muestra');
    taps = 0;
    await tap(button('Convertir en pedido'));
    await write(date, '30 de noviembre');
    await tap(button(/^Hora:/));
    await write(box('Hora acordada'), '15:30');
    const delivery = button(/^Entrega:/);
    await delivery.focus();
    await page.keyboard.press('Enter');
    taps += 1;
    await radio('A domicilio').focus();
    await page.keyboard.press(' ');
    taps += 1;
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Entrega: A domicilio');
    assert(await confirm.isDisabled());
    await tap(button(/^Turno:/));
    await tap(radio(/Turno 2/));
    await tap(button(/^Dirección:/));
    await write(box('Domicilio de entrega'), 'Domicilio ficticio 210');
    await write(box('Cómo llegar'), 'Referencia ficticia');
    await write(box('Costo del envío'), '35');
    await write(box('Teléfono de quien recibe'), '0000000000');
    await tap(button(/^Recibe:/));
    await write(box('Nombre de quien recibe'), 'Destinataria ficticia');
    await tap(button(/^Tarjeta:/));
    await tap(page.getByRole('switch', { name: 'Incluir tarjeta', exact: true }));
    await write(box('Mensaje de la tarjeta'), 'Felicidades ficticias');
    await tap(button(/^Anticipo:/));
    assert.equal(await button(/^Dirección:/).count(), 0);
    assert.equal(await date.inputValue(), '30 de noviembre');
    await write(box('Importe recibido'), '150');
    await tap(radio('Transferencia'));
    assert.equal(await radio('Transferencia').getAttribute('aria-checked'), 'true');
    await capture('apartar-anticipo', box('Importe recibido'));

    // Exercise failure and retry outside the count for the successful route.
    await page.evaluate(() => { globalThis.delayFixtureWrite = true; });
    await confirm.click();
    await page.waitForFunction(() => typeof globalThis.releaseFixtureWrite === 'function');
    await button('Regresar a Cotización aceptada').click();
    assert.equal(await page.evaluate(() => globalThis.backFixture()), true);
    assert(await button('Guardando…').isDisabled());
    assert.equal(await box('Importe recibido').isEditable(), false);
    await page.evaluate(() => globalThis.releaseFixtureWrite());
    await text('No pude guardar ese pedido.').waitFor();
    assert.equal(await box('Importe recibido').inputValue(), '150');
    await tap(confirm);
    await text('Pedido apartado.').waitFor();
    counts[size].apartarLargo = taps;
    assert.equal(taps, 22);
    const reserved = await stored();
    const shipping = reserved.orders.find(({ description }) => description === 'Rosas rojas de muestra');
    const pickup = reserved.orders.find(({ description }) => description === 'Ramo ficticio para recoger');
    assert.equal(shipping.deliveryDate, '2026-11-30');
    assert.equal(shipping.shippingCents, 3500);
    assert.equal(shipping.fields.cardMessage, 'Felicidades ficticias');
    assert.equal(pickup.modality, 'recoleccion');
    assert.equal(pickup.fields.address, null);
    assert.ok(reserved.payments.some((p) => p.orderId === shipping.id && p.amountCents === 15000 && p.method === 'transferencia'));

    await button('Regresar a Pedidos').click();
    const saleLabel = 'Registrar venta pagada y entregada';
    const saleButton = button(saleLabel);
    const openSale = async () => {
      await tap(button('Venta en tienda'));
      await tap(button(/Ramo ficticio/).first());
      await heading('Venta en tienda').waitFor();
    };
    taps = 0;
    await openSale();
    await text('Pago recibido').waitFor();
    await text('Todo').waitFor();
    await text('Ya entregado').waitFor();
    await button('Forma de pago: Efectivo').waitFor();
    await target(saleButton);
    await assertNoOverflow();
    await capture('venta');
    await scaleText();
    await target(saleButton);
    await assertUnclipped(saleButton);
    await assertNoOverflow();
    await capture('venta-texto-200', saleButton);
    await restoreText();
    await page.context().setOffline(true);
    await tap(saleButton);
    await text('Venta registrada. Pagada y entregada.').waitFor();
    await heading('Entregado').waitFor();
    await text('Liquidado').waitFor();
    counts[size].venta = taps;
    assert.equal(taps, 3);
    await capture('venta-detalle');
    const cashSale = (await stored()).orders.find(({ origin }) => origin === 'mostrador');
    assert.equal(cashSale.state, 'entregado');
    await page.context().setOffline(false);
    await button('Regresar a Pedidos').click();
    assert.equal(await button(new RegExp('Ver pedido ' + cashSale.folio)).count(), 0);
    const search = page.getByRole('searchbox', { name: 'Clienta o ramo' });
    await search.fill(cashSale.folio);
    await button(new RegExp('Ver pedido ' + cashSale.folio)).waitFor();
    await search.clear();

    taps = 0;
    await openSale();
    await tap(button('Forma de pago: Efectivo'));
    await tap(radio('Transferencia'));
    await tap(button('Agregar nombre o nota de pago'));
    await write(box('Nombre de quien recibe'), 'Lía ficticia');
    await write(box('Nota del pago'), 'Venta de prueba');
    const back = button('Regresar a Ramos');
    await back.click();
    const leave = page.getByRole('dialog', { name: '¿Salir sin guardar esta venta?' });
    await leave.waitFor();
    const backRect = await back.boundingBox();
    const leaveRect = await leave.boundingBox();
    assert(leaveRect.y >= backRect.y + backRect.height - 1);
    await leave.getByRole('button', { name: 'Descartar la venta' }).waitFor();
    for (const row of await leave.getByRole('button').all()) assert((await row.boundingBox())?.height >= 48);
    await page.waitForTimeout(250);
    await capture('venta-salir');
    await page.keyboard.press('Escape');
    await leave.waitFor({ state: 'detached' });
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Regresar a Ramos');
    assert.equal(await box('Nombre de quien recibe').inputValue(), 'Lía ficticia');
    await tap(saleButton);
    await text('Venta registrada. Pagada y entregada.').waitFor();
    counts[size].ventaLarga = taps;
    assert.equal(taps, 8);

    const sales = await stored();
    const transferSale = sales.orders.find(({ origin, id }) => origin === 'mostrador' && id !== cashSale.id);
    for (const [order, method] of [[cashSale, 'efectivo'], [transferSale, 'transferencia']]) {
      assert.equal(order.state, 'entregado');
      const payments = sales.payments.filter(({ orderId }) => orderId === order.id);
      assert.equal(payments.length, 1);
      assert.equal(payments[0].amountCents, order.totalCents);
      assert.equal(payments[0].method, method);
    }
    assert.equal(transferSale.fields.receiverName, 'Lía ficticia');

    await button('Volver a un estado anterior').click();
    await radio('Listo para recoger').click();
    const correction = button('Guardar cambio');
    assert(await correction.isDisabled());
    await box(/Motivo/).fill('Corrección de prueba');
    await correction.click();
    await heading('Listo para recoger').waitFor();
    await button('Ver pagos').click();
    await button('Historial de pagos').waitFor();
    if (!await button('Anular pago').isVisible()) await button('Historial de pagos').click();
    await button('Anular pago').click();
    await button('Confirmar anulación').click();
    await page.waitForFunction(async (id) => (await globalThis.readStoredOrders()).payments.some((p) => p.orderId === id && p.reverses), transferSale.id);
    const reversed = await stored();
    const corrected = reversed.orders.find(({ id }) => id === transferSale.id);
    assert.equal(corrected.state, 'listo');
    assert.equal(corrected.stateHistory.at(-1).reason, 'Corrección de prueba');
    assert.equal(reversed.payments.filter(({ orderId }) => orderId === transferSale.id).reduce((sum, p) => sum + p.amountCents, 0), 0);
    await assertNoOverflow();
    assert.deepEqual(errors, [], size + ': errores en Edge');
    await page.close();
  }
  console.log('PASS Edge sin errores de consola. Toques ' + JSON.stringify(counts));
} catch (error) {
  console.error('BODY:', await page?.locator('body').innerText().catch(() => ''));
  console.error('ERRORS:', allErrors);
  throw error;
} finally {
  try {
    await browser?.close();
    if (server) await new Promise((done) => server.close(done));
  } finally {
    const actual = await realpath(folder);
    assert.equal(dirname(actual), temp);
    assert.match(basename(actual), /^maca-order-conversion-/);
    const modules = resolve(actual, 'product', 'app', 'node_modules');
    assert.equal(dirname(dirname(dirname(modules))), actual);
    await unlink(modules).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    await rm(actual, { recursive: true, force: true });
  }
}
