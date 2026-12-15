// Lote 1 y lote 4 · P-52 (#407): «Apartar pedido» desde la tarjeta P-51 aceptada y la venta en tienda, en Edge a 360 × 800
// y 320 × 560. Recorre el caso usual (Mañana, anticipo sugerido, efectivo), el envío con turno, zona y domicilio, el
// domicilio que cambia a la tienda, «Sin anticipo» con motivo, la fecha escrita en la hoja «Otra fecha de entrega», la
// medianoche, el guardado que falla y se reintenta, y lee lo guardado con readStoredOrders. Datos ficticios (D-031).
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, realpath, rm, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { brokenWords, scaleEveryText, setTextSize } from './large-text.mjs';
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
  const acceptedD = await saveDraft(deps, { ...draft, clientId, title: 'Ramo ficticio de medianoche' });
  await transitionQuote(deps, acceptedD.id, 'enviada');
  await transitionQuote(deps, acceptedD.id, 'aceptada');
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
  // P-52 offers the shipping zones in chips; the seed has none, so one fictitious zone is added to the settings.
  const zonePatched = patched.replace(
    '  if (deliveryFlag) Object.assign(fields, DELIVERY_SEED',
    `  fields.zones = JSON.stringify([{ id: 'zona-ficticia', name: 'Zona ficticia', suggestedCents: 4500 }]);
  if (deliveryFlag) Object.assign(fields, DELIVERY_SEED`,
  );
  assert.notEqual(zonePatched, patched);
  patched = zonePatched;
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
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    await scaleEveryText(context);
    page = await context.newPage();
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
      // Names what runs past the screen, so a failure says where. The footer's own one-line measurements are invisible and
      // out of the accessibility tree (aria-hidden), so they do not count, as in capturar-apartar-pedido.mjs.
      const wide = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth ? [] : [...document.body.querySelectorAll('*')]
        .filter((node) => node.getClientRects().length && !node.closest('[aria-hidden="true"]')
          && node.getBoundingClientRect().right > innerWidth + 1)
        .map((node) => (node.getAttribute('aria-label') || node.textContent || node.tagName).trim().slice(0, 40) + ' → ' + Math.round(node.getBoundingClientRect().right))
        .slice(0, 8));
      assert.deepEqual(wide, [], size + ': algo sale de la pantalla');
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

    // P-52 (lote 4): the footer action changes its name with the money; off, it says why under itself.
    const reserveButton = page.getByRole('button', { name: /^Apartar( con \$[\d,]+\.\d{2}| sin anticipo)?$/ });
    const assertOff = async (reason) => {
      await text(reason).first().waitFor();
      assert(await reserveButton.isDisabled(), 'El botón debía estar apagado: ' + reason);
    };
    // The footer summary is read as one: «Faltará $260.00».
    const footerSays = (summary) => page.getByLabel(summary, { exact: true }).filter({ visible: true }).waitFor();
    const cents = (label) => Math.round(Number(label.replace(/[^\d.]/g, '')) * 100);
    const money = (value) => '$' + (value / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    // Every option shows without sliding: no radio group runs past its own width or the screen, and each option is 48 tall.
    const radiosFit = () => page.evaluate(() => [...document.querySelectorAll('[role="radiogroup"]')].flatMap((group) => {
      if (group.getClientRects().length === 0) return [];
      const name = group.getAttribute('aria-label');
      const found = [];
      if (group.scrollWidth > group.clientWidth + 1) found.push(name + ' se desliza');
      const own = group.getBoundingClientRect();
      if (own.left < -1 || own.right > innerWidth + 1) found.push(name + ' sale de la pantalla');
      for (const option of group.querySelectorAll('[role="radio"]')) {
        const rect = option.getBoundingClientRect();
        if (rect.left < -1 || rect.right > innerWidth + 1) found.push(name + ': «' + option.getAttribute('aria-label') + '» fuera');
        if (rect.height < 47.5) found.push(name + ': «' + option.getAttribute('aria-label') + '» mide ' + Math.round(rect.height));
      }
      return found;
    }));
    const checkLayout = async (name) => {
      assert.deepEqual(await radiosFit(), [], size + ' ' + name + ': opciones que no se ven sin deslizar');
      await assertNoOverflow();
      await setTextSize(page, 200);
      assert.deepEqual(await brokenWords(page, 'body', { slides: true }), [], size + ' ' + name + ': palabras partidas al 200 %');
      assert.deepEqual(await radiosFit(), [], size + ' ' + name + ': opciones que no se ven sin deslizar al 200 %');
      await assertNoOverflow();
      await capture(name + '-texto-200');
      await setTextSize(page, 100);
    };

    // Usual case (F-06): «Apartar pedido» on the accepted card, «Mañana», and «Apartar con $X» with the suggested deposit in cash.
    await openQuote('Ramo ficticio para recoger');
    let taps = 0;
    const tap = async (control) => { await control.click(); taps += 1; };
    const write = async (control, value) => { await control.fill(value); taps += 1; };
    await tap(button('Apartar pedido'));
    await heading('Apartar pedido').waitFor();
    await button('Regresar a Cotización').waitFor();
    assert.equal((await stored()).orders.length, 0);
    // Without a date nothing is chosen for her, and the button says why it is off.
    await assertOff('Elige la fecha de entrega para apartar el pedido.');
    await text('Falta elegir').first().waitFor();
    for (const label of ['Hoy 30 nov', 'Mañana 1 dic', 'Mié 2 dic']) assert.equal(await radio(label).getAttribute('aria-checked'), 'false');
    const suggestedChip = radio(/^Anticipo 50 % · \$/);
    assert.equal(await suggestedChip.getAttribute('aria-checked'), 'true');
    const suggested = (await suggestedChip.getAttribute('aria-label')).replace(/^Anticipo 50 % · /, '');
    const total = (await radio(/^Todo · \$/).getAttribute('aria-label')).replace(/^Todo · /, '');
    assert.equal(cents(suggested), Math.round(cents(total) / 2));
    for (const label of ['Otro importe', 'Sin anticipo']) await radio(label).waitFor();
    assert.equal(await radio('Efectivo').getAttribute('aria-checked'), 'true');
    await button('Apartar con ' + suggested).waitFor();
    await footerSays('Faltará ' + money(cents(total) - cents(suggested)));
    await target(radio('Hoy 30 nov'));
    await target(reserveButton);
    await capture('apartar-vacio');
    await checkLayout('apartar-vacio');

    // «Otra fecha…» opens a sheet that reads the written date; outside the count of the usual case.
    const dateBox = box(/^Fecha de entrega/);
    const takeDate = button('Listo');
    await radio('Otra fecha…').click();
    await text('Otra fecha de entrega').first().waitFor();
    assert(await takeDate.isDisabled());
    for (const [typed, error] of [['2026-02-31', 'Escribe la fecha como 8 de diciembre.'], ['29 de noviembre', 'Elige una fecha de entrega de hoy en adelante.']]) {
      await dateBox.fill(typed);
      await takeDate.click();
      await text(error).first().waitFor();
      await dateBox.waitFor();
    }
    // MI-1: a day and month more than a month behind is next year's, not a past date.
    await dateBox.fill('15 de junio');
    await takeDate.click();
    await dateBox.waitFor({ state: 'detached' });
    assert.equal(await radio('15 de junio de 2027').getAttribute('aria-checked'), 'true');
    await radio('15 de junio de 2027').click();
    assert.equal(await dateBox.inputValue(), '15 de junio de 2027');
    await dateBox.fill('20 de diciembre');
    await takeDate.click();
    await dateBox.waitFor({ state: 'detached' });
    assert.equal(await radio('20 de diciembre').getAttribute('aria-checked'), 'true');
    assert(await reserveButton.isEnabled());
    assert.equal((await stored()).orders.length, 0);
    await tap(radio('Mañana 1 dic'));
    assert.equal(await radio('Mañana 1 dic').getAttribute('aria-checked'), 'true');
    await radio('Otra fecha…').waitFor();
    await capture('apartar-usual');
    await tap(button('Apartar con ' + suggested));
    await text('Pedido apartado.').waitFor();
    await heading('Confirmado').waitFor();
    counts[size] = { apartar: taps };
    assert.equal(taps, 3);
    await capture('apartar-detalle');
    const afterUsual = await stored();
    const reservedPickup = afterUsual.orders.find(({ description }) => description === 'Ramo ficticio para recoger');
    assert.equal(afterUsual.orders.length, 1);
    assert.equal(reservedPickup.deliveryDate, '2026-12-01');
    assert.equal(reservedPickup.modality, 'recoleccion');
    assert.equal(reservedPickup.state, 'confirmado');
    assert.equal(reservedPickup.totalCents, cents(total));
    assert.equal(reservedPickup.fields.address, null);
    const usualPayments = afterUsual.payments.filter(({ orderId }) => orderId === reservedPickup.id);
    assert.equal(usualPayments.length, 1);
    assert.equal(usualPayments[0].amountCents, cents(suggested));
    assert.equal(usualPayments[0].method, 'efectivo');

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

    // Long case: home delivery with shift, zone, address and the rest of the optional data, another amount and transfer.
    await page.getByRole('tab', { name: 'Cotizar', exact: true }).click();
    await openQuote('Rosas rojas de muestra');
    taps = 0;
    await tap(button('Apartar pedido'));
    await heading('Apartar pedido').waitFor();
    await tap(radio('Mañana 1 dic'));
    await write(box('Hora acordada (opcional)'), '15:30');
    await tap(radio('A domicilio'));
    assert.equal(await radio('A domicilio').getAttribute('aria-checked'), 'true');
    await text('Turno de envío · obligatorio').waitFor();
    await assertOff('Elige el turno de envío.');
    const firstShift = radio(/^Turno 1, 11:30\sa\.\sm\.\s–\s2:30\sp\.\sm\.$/);
    await tap(firstShift);
    assert.equal(await firstShift.getAttribute('aria-checked'), 'true');
    await assertOff('Escribe el domicilio de entrega.');
    await tap(radio('Zona ficticia, $45.00'));
    assert.equal(await box('Costo del envío').inputValue(), '45.00');
    await write(box('Domicilio de entrega'), 'Domicilio ficticio 210');
    await write(box('Cómo llegar (opcional)'), 'Referencia ficticia');
    await write(box('Teléfono de quien recibe (opcional)'), '0000000000');
    await write(box('Quién recibe (opcional)'), 'Destinataria ficticia');
    await write(box('Tarjeta dedicatoria (opcional)'), 'Felicidades ficticias');
    await tap(radio('Otro importe'));
    await write(box('Importe del anticipo'), '150');
    await tap(radio('Transferencia'));
    assert.equal(await radio('Transferencia').getAttribute('aria-checked'), 'true');
    assert.equal(await radio('Efectivo').getAttribute('aria-checked'), 'false');
    // Leaving the field wrote it in the one money format (amountOnBlur).
    assert.equal(await box('Importe del anticipo').inputValue(), '150.00');
    const longTotal = cents((await radio(/^Todo · \$/).getAttribute('aria-label')).replace(/^Todo · /, ''));
    await footerSays('Faltará ' + money(longTotal - 15000));
    const longReserve = button('Apartar con $150.00');
    assert(await longReserve.isEnabled());
    await capture('apartar-envio', box('Importe del anticipo'));
    await checkLayout('apartar-envio');

    // Failure and retry, outside the count: while saving, the button and the way back do nothing, so no second order is born.
    await page.evaluate(() => { globalThis.delayFixtureWrite = true; });
    await longReserve.click();
    await page.waitForFunction(() => typeof globalThis.releaseFixtureWrite === 'function');
    assert(await button('Apartando…').isDisabled());
    await button('Regresar a Cotización').click();
    assert.equal(await page.evaluate(() => globalThis.backFixture()), true);
    await heading('Apartar pedido').waitFor();
    assert.equal(await text('¿Salir sin guardar este pedido?').count(), 0, 'Mientras guarda, regresar no hace nada');
    assert.equal(await box('Domicilio de entrega').isEditable(), false);
    await page.evaluate(() => globalThis.releaseFixtureWrite());
    await text('No pude guardar ese pedido.').waitFor();
    assert.equal(await box('Domicilio de entrega').inputValue(), 'Domicilio ficticio 210');
    await tap(longReserve);
    await text('Pedido apartado.').waitFor();
    counts[size].apartarLargo = taps;
    assert.equal(taps, 15);
    const reserved = await stored();
    const shippingOrders = reserved.orders.filter(({ description }) => description === 'Rosas rojas de muestra');
    assert.equal(shippingOrders.length, 1, 'El reintento no debe duplicar el pedido');
    const [shipping] = shippingOrders;
    assert.equal(shipping.deliveryDate, '2026-12-01');
    assert.equal(shipping.modality, 'envio');
    assert.equal(shipping.shiftId, 't1');
    assert.equal(shipping.deliveryTime, '15:30');
    assert.equal(shipping.shippingCents, 4500);
    assert.equal(shipping.totalCents, longTotal);
    assert.equal(shipping.state, 'confirmado');
    assert.equal(shipping.fields.zoneId, 'zona-ficticia');
    assert.equal(shipping.fields.address, 'Domicilio ficticio 210');
    assert.equal(shipping.fields.addressRefs, 'Referencia ficticia');
    assert.equal(shipping.fields.recipientPhone, '0000000000');
    assert.equal(shipping.fields.recipientName, 'Destinataria ficticia');
    assert.equal(shipping.fields.cardMessage, 'Felicidades ficticias');
    const shippingPayments = reserved.payments.filter(({ orderId }) => orderId === shipping.id);
    assert.equal(shippingPayments.length, 1);
    assert.equal(shippingPayments[0].amountCents, 15000);
    assert.equal(shippingPayments[0].method, 'transferencia');

    // Delivery started at home and changed to the shop: the home data entered before the change is not saved. Then
    // «Sin anticipo» asks for its reason before the button turns on.
    await button('Regresar a Pedidos').click();
    await page.getByRole('tab', { name: 'Cotizar', exact: true }).click();
    await openQuote('Ramo ficticio que cambia a recoger');
    await button('Apartar pedido').click();
    await heading('Apartar pedido').waitFor();
    await radio('Mañana 1 dic').click();
    await radio('A domicilio').click();
    await radio(/^Turno 2, /).click();
    await radio('Zona ficticia, $45.00').click();
    await box('Domicilio de entrega').fill('Domicilio descartado');
    await box('Teléfono de quien recibe (opcional)').fill('9999999999');
    await radio('En tienda').click();
    assert.equal(await box('Domicilio de entrega').count(), 0);
    assert.equal(await box('Costo del envío').count(), 0);
    assert.equal(await radio(/^Turno 2, /).count(), 0);
    await page.getByRole('switch', { name: 'Recoge otra persona', exact: true }).waitFor();
    await radio('Sin anticipo').click();
    await button('Apartar sin anticipo').waitFor();
    await assertOff('Escribe el motivo para apartar sin anticipo.');
    assert.equal(await radio('Efectivo').count(), 0, 'Sin anticipo no hay forma de pago');
    const pickupTotal = (await radio(/^Todo · \$/).getAttribute('aria-label')).replace(/^Todo · /, '');
    await footerSays('Faltará ' + pickupTotal);
    const reason = box(/^Motivo para apartar sin anticipo · obligatorio/);
    await reason.focus();
    await reason.blur();
    assert.equal(await reason.getAttribute('aria-invalid'), 'true');
    await reason.fill('Clienta frecuente ficticia');
    await text('Quedará apartado con saldo pendiente de ' + pickupTotal + ' y este motivo en el historial.').waitFor();
    assert(await button('Apartar sin anticipo').isEnabled());
    await capture('apartar-sin-anticipo', reason);
    await checkLayout('apartar-sin-anticipo');
    await button('Apartar sin anticipo').click();
    await text('Pedido apartado.').waitFor();
    const afterPickup = await stored();
    const changed = afterPickup.orders.find(({ description }) => description === 'Ramo ficticio que cambia a recoger');
    assert.equal(changed.modality, 'recoleccion');
    assert.equal(changed.shippingCents, 0);
    assert.equal(changed.shiftId, null);
    assert.equal(changed.fields.zoneId, null);
    assert.equal(changed.fields.address, null);
    assert.equal(changed.fields.recipientPhone, null);
    assert.equal(changed.state, 'confirmado');
    assert.equal(JSON.parse(changed.fields.ruleOverrides)[0].reason, 'Clienta frecuente ficticia');
    assert.equal(afterPickup.payments.filter(({ orderId }) => orderId === changed.id).length, 0);

    // The screen stays open past midnight: confirming reads the shop's day again and refuses what became yesterday.
    await button('Regresar a Pedidos').click();
    await page.getByRole('tab', { name: 'Cotizar', exact: true }).click();
    await openQuote('Ramo ficticio de medianoche');
    await button('Apartar pedido').click();
    await heading('Apartar pedido').waitFor();
    await radio('Hoy 30 nov').click();
    assert(await reserveButton.isEnabled());
    await page.clock.setFixedTime(new Date('2026-12-01T06:30:00Z'));
    await reserveButton.click();
    await assertOff('Elige una fecha de entrega de hoy en adelante.');
    await radio('Hoy 1 dic').waitFor();
    assert.equal(await radio('30 de noviembre').getAttribute('aria-checked'), 'true');
    assert.equal((await stored()).orders.filter(({ description }) => description === 'Ramo ficticio de medianoche').length, 0);
    await radio('Mañana 2 dic').click();
    await reserveButton.click();
    await text('Pedido apartado.').waitFor();
    const midnight = (await stored()).orders.find(({ description }) => description === 'Ramo ficticio de medianoche');
    assert.equal(midnight.deliveryDate, '2026-12-02');
    await page.clock.setFixedTime(new Date('2026-11-30T18:00:00Z'));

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
    await context.close();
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
