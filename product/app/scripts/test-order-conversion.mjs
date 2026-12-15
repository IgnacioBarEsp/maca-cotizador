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
  const acceptedC = await saveDraft(deps, { ...draft, clientId, title: 'Ramo ficticio que cambia a recoger' });
  await transitionQuote(deps, acceptedC.id, 'enviada');
  await transitionQuote(deps, acceptedC.id, 'aceptada');
  browser.readStoredOrders = async () => readOrders(await store.listRecords());
  // Interrupts the first local write that moves an order to the given state, as a crash between transitions would.
  const saveLocal = store.saveLocalMutation.bind(store);
  store.saveLocalMutation = async (...args: Parameters<typeof saveLocal>) => {
    if (browser.failStateWrite && args[1].fields.state === browser.failStateWrite) {
      browser.failStateWrite = null;
      throw new Error('Interrupción de prueba');
    }
    return saveLocal(...args);
  };
  return { catalog, quoteData: await loadQuotes(store), orderData };`,
  );
  // A fresh Gate is the restarted interface: new screen state and new IDs over the same stored records.
  patched = patched.replace(
    '  const [pending, setPending] = useState(0);',
    `  const [pending, setPending] = useState(0);
  const [generation, setGeneration] = useState(0);
  browser.remountFixture = () => setGeneration((value) => value + 1);`,
  ).replace('<Gate api={api} />', '<Gate key={generation} api={api} />');
  // After a failed write the screen reads the stored orders again, as the real session refresh does.
  patched = patched.replace(
    `        setMessage(String(error));
        return null;`,
    `        setMessage(String(error));
        const failedOrders = readOrders(await store.listRecords(), [], await store.getMeta('storeSalesOpen'));
        setData((current) => current && { ...current, orderData: failedOrders });
        return null;`,
  );
  assert(patched.includes('browser.remountFixture') && patched.includes('<Gate key={generation}') && patched.includes('failedOrders'));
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
    'const quoteData = await loadQuotes(store);\n        const nextOrders = readOrders(await store.listRecords(), [], await store.getMeta(\'storeSalesOpen\'));\n        setData((current) => current && { ...current, catalog, quoteData, orderData: nextOrders });',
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
        const nodes = [...document.querySelectorAll('div, h1, h2, h3, h4, h5, h6, input, textarea')].filter((node) =>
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
      await page.getByRole('button', { name: /^Ver cotizaciones/ }).click();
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
    await tap(button('Apartar el pedido'));
    await heading('Apartar el pedido').waitFor();
    assert.equal(await date.inputValue(), '');
    await target(date);
    await target(confirm);
    assert(await confirm.isDisabled());
    assert.equal((await stored()).orders.length, 0);
    await capture('apartar-vacio');
    await date.fill('2027-12-18');
    await date.blur();
    await scaleText();
    assert.equal(await date.inputValue(), '18 de diciembre de 2027');
    await assertUnclipped(date);
    await assertUnclipped(button('Regresar a Cotización'));
    // MI-2: the way back wraps inside the screen instead of running past its edge.
    const backLabelRect = await text('Cotización').first().boundingBox();
    assert.ok(backLabelRect && backLabelRect.x + backLabelRect.width <= width, 'Regreso cortado: ' + JSON.stringify(backLabelRect));
    await capture('apartar-texto-200', date);
    // The longest amount word keeps the 20 px side margin with the text at 200 %. With nothing paid the row names the
    // suggested deposit with its figure (lote 1, punto 6).
    const noAdvance = page.getByText(/^Sugerido \$[\d,]+\.\d{2}$/).filter({ visible: true });
    await noAdvance.scrollIntoViewIfNeeded();
    const noAdvanceRect = await noAdvance.boundingBox();
    assert.ok(noAdvanceRect && noAdvanceRect.x >= 20 && noAdvanceRect.x + noAdvanceRect.width <= width - 20,
      'Sugerido fuera del margen: ' + JSON.stringify(noAdvanceRect));
    await assertUnclipped(noAdvance);
    await restoreText();
    await date.fill('2026-02-31');
    await date.blur();
    await text('Escribe la fecha como 8 de diciembre.').waitFor();
    assert(await confirm.isDisabled());
    const pastNotice = text('Elige una fecha de entrega de hoy en adelante.');
    // Yesterday and a same-year date far behind are both refused; the text keeps its year after leaving the field twice.
    for (const [typed, shown] of [['29 de noviembre', '29 de noviembre'], ['2026-01-08', '8 de enero de 2026']]) {
      await date.fill(typed);
      for (let leave = 0; leave < 2; leave += 1) {
        await date.focus();
        await date.blur();
        assert.equal(await date.inputValue(), shown);
      }
      await pastNotice.waitFor();
      assert(await confirm.isDisabled());
    }
    // MI-1: a day and month more than a month behind is next year's, not a past date.
    await date.fill('15 de junio');
    await date.blur();
    assert.equal(await date.inputValue(), '15 de junio de 2027');
    assert.equal(await pastNotice.count(), 0);
    await write(date, '30 de noviembre');
    await date.blur();
    assert.equal(await pastNotice.count(), 0);
    await tap(button(/^Anticipo:/));
    await write(box('Importe recibido'), '150');
    await tap(radio('Efectivo'));
    assert.equal(await date.inputValue(), '30 de noviembre');
    assert(await confirm.isEnabled());
    // The screen stays open past midnight: confirming reads the shop's day again and refuses what became yesterday.
    await page.clock.setFixedTime(new Date('2026-12-01T06:30:00Z'));
    await confirm.click();
    await pastNotice.waitFor();
    assert(await confirm.isDisabled());
    assert.equal((await stored()).orders.length, 0);
    // A date without a year after the day changed: text, stored value and agenda agree after two exits.
    await date.fill('8 de enero');
    for (let leave = 0; leave < 2; leave += 1) {
      await date.focus();
      await date.blur();
      assert.equal(await date.inputValue(), '8 de enero de 2027');
    }
    assert(await confirm.isEnabled());
    await tap(confirm);
    await text('Pedido apartado.').waitFor();
    await heading('Confirmado').waitFor();
    counts[size] = { apartar: taps };
    assert.equal(taps, 6);
    await capture('apartar-detalle');
    const reservedPickup = (await stored()).orders.find(({ description }) => description === 'Ramo ficticio para recoger');
    assert.equal(reservedPickup.deliveryDate, '2027-01-08');
    await text(/8 de enero de 2027/).first().waitFor();
    await page.clock.setFixedTime(new Date('2026-11-30T18:00:00Z'));

    await button('Regresar a Pedidos').click();
    // P-37 A (#353): Pedidos names how an order is born and opens the accepted quotes without one, then comes back.
    const reserve = button(/^Apartar un pedido/);
    await reserve.scrollIntoViewIfNeeded();
    await target(reserve);
    await text(/^\d+ cotizaci(ón|ones) aceptadas? sin pedido$/).first().waitFor();
    await capture('pedidos-apartar-un-pedido', reserve);
    await scaleText();
    // The search box of Pedidos already grows past 360 at 200 % (before P-37; it goes with the single search style of #353, item 6),
    // so this checks the new row only.
    const row = await reserve.boundingBox();
    assert.ok(row && row.x >= 20 && row.x + row.width <= width - 19, 'La fila sale del margen al 200 %');
    await assertUnclipped(reserve);
    await capture('pedidos-apartar-texto-200', reserve);
    await restoreText();
    await reserve.click();
    await button(/^Filtrar cotizaciones: Aceptadas/).waitFor();
    assert.equal(await text('Ramo ficticio para recoger').count(), 0, 'La convertida no debe ofrecerse para apartar otra vez');
    await capture('aceptadas-desde-pedidos');
    await button('Regresar a Pedidos').click();
    await reserve.waitFor();
    await page.getByRole('tab', { name: 'Cotizar', exact: true }).click();
    await openQuote('Rosas rojas de muestra');
    taps = 0;
    await tap(button('Apartar el pedido'));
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
    await button('Regresar a Cotización').click();
    assert.equal(await page.evaluate(() => globalThis.backFixture()), true);
    assert(await button('Guardando…').isDisabled());
    assert.equal(await box('Importe recibido').isEditable(), false);
    await page.evaluate(() => globalThis.releaseFixtureWrite());
    await text('No pude guardar ese pedido.').waitFor();
    // Leaving the field wrote it in the one money format (amountOnBlur).
    assert.equal(await box('Importe recibido').inputValue(), '150.00');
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

    // Delivery started at home and changed to pickup: the home data entered before the change is not saved.
    await button('Regresar a Pedidos').click();
    await page.getByRole('tab', { name: 'Cotizar', exact: true }).click();
    await openQuote('Ramo ficticio que cambia a recoger');
    await button('Apartar el pedido').click();
    await date.fill('30 de noviembre');
    await button(/^Entrega:/).click();
    await radio('A domicilio').click();
    await button(/^Turno:/).click();
    await radio(/Turno 2/).click();
    await button(/^Dirección:/).click();
    await box('Domicilio de entrega').fill('Domicilio descartado');
    await box('Costo del envío').fill('35');
    await box('Teléfono de quien recibe').fill('9999999999');
    await button(/^Tarjeta:/).click();
    await page.getByRole('switch', { name: 'Incluir tarjeta', exact: true }).click();
    await box('Mensaje de la tarjeta').fill('Texto descartado');
    await button(/^Entrega:/).click();
    await radio('Recoger en tienda').click();
    assert.equal(await button(/^Dirección:/).count(), 0);
    assert.equal(await button(/^Turno:/).count(), 0);
    await button(/^Tarjeta:/).click();
    await page.getByRole('switch', { name: 'Incluir tarjeta', exact: true }).click();
    await capture('apartar-domicilio-a-recoger');
    await confirm.click();
    await text('Pedido apartado.').waitFor();
    const changed = (await stored()).orders.find(({ description }) => description === 'Ramo ficticio que cambia a recoger');
    assert.equal(changed.modality, 'recoleccion');
    assert.equal(changed.shippingCents, 0);
    assert.equal(changed.shiftId, null);
    assert.equal(changed.fields.address, null);
    assert.equal(changed.fields.recipientPhone, null);
    assert.equal(changed.fields.cardMessage, null);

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
    await text('Saldo').waitFor();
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
    // Arrows move focus and choice inside the radio group, as in the filter menus.
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Efectivo');
    await page.keyboard.press('ArrowDown');
    assert.equal(await radio('Transferencia').getAttribute('aria-checked'), 'true');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Transferencia');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    assert.equal(await radio('Tarjeta').getAttribute('aria-checked'), 'true');
    await page.keyboard.press('ArrowDown');
    assert.equal(await radio('Efectivo').getAttribute('aria-checked'), 'true');
    await tap(radio('Transferencia'));
    // Only one optional section stays open: opening the note closes the payment methods.
    await button('Forma de pago: Transferencia').click();
    await radio('Transferencia').waitFor();
    await tap(button('Agregar nombre o nota de pago'));
    assert.equal(await radio('Transferencia').count(), 0);
    assert.equal(await button('Forma de pago: Transferencia').getAttribute('aria-expanded'), 'false');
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

    // B1: a sale interrupted between transitions is offered again after the interface restarts, without its old IDs.
    const restart = async () => {
      await page.evaluate(() => globalThis.remountFixture());
      await page.getByRole('tab', { name: 'Pedidos', exact: true }).click();
      await button('Venta en tienda').waitFor();
    };
    const counterOrders = async () => (await stored()).orders.filter(({ origin }) => origin === 'mostrador');
    const interruptSale = async () => {
      await page.evaluate(() => { globalThis.failStateWrite = 'listo'; });
      await openSale();
      await saleButton.click();
      await text(/Interrupción de prueba/).waitFor();
      await button('Continuar la venta anterior').waitFor();
      const unfinished = (await counterOrders()).filter(({ state }) => state === 'en_produccion');
      assert.equal(unfinished.length, 1);
      return unfinished[0];
    };
    await restart();
    const before = (await counterOrders()).length;
    const firstCut = await interruptSale();
    await restart();
    await openSale();
    const resume = button('Continuar la venta anterior');
    await resume.waitFor();
    await text(firstCut.folio + ' · Armando').waitFor();
    assert.equal(await text('Ya entregado').count(), 0);
    assert.equal(await saleButton.count(), 0);
    await target(resume);
    await target(button('Venta nueva'));
    await assertNoOverflow();
    await capture('venta-continuar', resume);
    await resume.click();
    await text('Venta registrada. Pagada y entregada.').waitFor();
    await heading('Entregado').waitFor();
    let afterCut = await stored();
    assert.equal(afterCut.orders.filter(({ origin }) => origin === 'mostrador').length, before + 1);
    assert.equal(afterCut.orders.find(({ id }) => id === firstCut.id).state, 'entregado');
    assert.equal(afterCut.payments.filter(({ orderId }) => orderId === firstCut.id).length, 1);

    await button('Regresar a Pedidos').click();
    const secondCut = await interruptSale();
    await restart();
    await openSale();
    await button('Venta nueva').click();
    await saleButton.click();
    await text('Venta registrada. Pagada y entregada.').waitFor();
    afterCut = await stored();
    const counter = afterCut.orders.filter(({ origin }) => origin === 'mostrador');
    assert.equal(counter.length, before + 3);
    assert.equal(counter.find(({ id }) => id === secondCut.id).state, 'en_produccion');
    const fresh = counter.find(({ id }) => id !== secondCut.id && id !== firstCut.id && afterCut.payments.some((p) => p.orderId === id)
      && !reversed.orders.some((old) => old.id === id));
    assert.equal(fresh.state, 'entregado');
    for (const order of [firstCut, secondCut, fresh]) {
      assert.equal(afterCut.payments.filter(({ orderId }) => orderId === order.id).length, 1);
    }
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
