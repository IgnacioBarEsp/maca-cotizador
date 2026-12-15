import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, realpath, rm, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const captureDir = process.env.MACA_ORDER_DETAIL_CAPTURE_DIR;
const temp = await realpath(tmpdir());
const folder = await mkdtemp(join(temp, 'maca-order-detail-'));

async function customize(project) {
  const notificationPath = join(project, 'src/platform/notifications.ts');
  const notifications = await readFile(notificationPath, 'utf8');
  assert(notifications.includes('  return () => {};'));
  await writeFile(notificationPath, notifications.replace('  return () => {};',
    "  (globalThis as typeof globalThis & Record<string, unknown>).openFixtureReminder = _onOpen;\n  return () => {};"));

  const fixturePath = join(project, 'scripts/fixtures/settings-routes.tsx');
  const fixture = await readFile(fixturePath, 'utf8');
  const from = fixture.indexOf('  const orderData = {');
  const end = fixture.indexOf('\n  return { catalog,', from);
  assert(from > 0 && end > from && fixture.includes('        const result = await action(deps);'));
  const orders = `  await store.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY });
  const orderA: OrderRecord = { ...order('target-order', 'D1-0002', 'Ramo ficticio de envío'),
    clientId, modelId: catalog.models[0]!.id, modality: 'envio', state: 'en_camino', shiftId: 'turno-ficticio',
    deliveryTime: '11:20', fields: { address: 'Domicilio ficticio 12', addressRefs: 'Referencia ficticia',
      recipientName: 'Destinataria ficticia', recipientPhone: '+525500000001', cardMessage: 'Mensaje ficticio' },
    itemsCents: 50000, shippingCents: 2000,
  };
  const orderB: OrderRecord = { ...order('deposit-order', 'D1-0003', 'Ramo pendiente de anticipo'), state: 'pendiente_anticipo' };
  const orderC: OrderRecord = { ...order('pickup-order', 'D1-0004', 'Primavera Rosa'), modelId: 'modelo-ausente',
    itemsCents: 125000, totalCents: 125000, deliveryTime: '17:00',
    fields: { pickupByOther: true, recipientName: 'Lucía Romero' },
  };
  const orderD: OrderRecord = { ...order('pickup-debt', 'D1-0005', 'Ramo con saldo'), state: 'listo' };
  const orders = [orderA, orderB, orderC, orderD];
  const payments = Array.from({ length: 5 }, (_, index) => ({
    id: 'pago-ficticio-' + index, orderId: index < 4 ? orderA.id : orderC.id, amountCents: index < 4 ? 1000 : 62500,
    method: index < 4 ? 'efectivo' : 'transferencia',
    effectiveDate: '2026-11-30', createdAt: '2026-11-30T12:00:0' + index + 'Z', createdBy: deps.author, note: null, reverses: null,
  }));
  await store.applyPullPage([
    ...orders.map(({ id, fields, lines, stateHistory, pending, practice, ...rest }, index) => ({
      entity: 'order' as const, id, revision: 1, seq: 30 + index, lastOpId: null, updatedBy: null, deleted: false,
      fields: { ...rest, ...fields, lines: JSON.stringify(lines), stateHistory: JSON.stringify(stateHistory) },
    })),
    ...payments.map(({ id, ...fields }, index) => ({
      entity: 'payment' as const, id, revision: 1, seq: 40 + index, lastOpId: null, updatedBy: null, deleted: false, fields,
    })),
  ], {});
  const orderData = readOrders(await store.listRecords());
  if (orderData.unreadable || orderData.orders.length !== 4 || orderData.payments.length !== 5) {
    throw new Error('La prueba necesita cuatro pedidos y cinco pagos ficticios legibles.');
  }`;
  const patched = fixture.slice(0, from) + orders + fixture.slice(end);
  await writeFile(fixturePath, patched.replace("now: () => '2026-11-30T00:00:00Z'", "now: () => '2026-11-30T18:05:00Z'")
    .replace("import { SyncEngine }", "import { META, SyncEngine }")
    .replace("import type { Fields }", "import { ORDERS_CAPABILITY, type Fields }")
    .replace('...current, catalog, quoteData', '...current, catalog, quoteData, orderData')
    .replace("  const [pending, setPending] = useState(0);", `  const [pending, setPending] = useState(0);
  const [ordersEnabled, setOrdersEnabled] = useState(true);
  browser.setOrdersFixture = async (enabled: boolean) => {
    await store.setMeta({ [META.ordersCapability]: enabled ? ORDERS_CAPABILITY : '' });
    setOrdersEnabled(enabled);
  };
  let paymentSequence = 49;
  browser.pullPaymentFixture = async (id: string, amountCents: number, reverses: string | null = null, orderId = 'pickup-order') => {
    await store.applyPullPage([{
      entity: 'payment', id, revision: 1, seq: ++paymentSequence, lastOpId: null, updatedBy: null, deleted: false,
      fields: { orderId, amountCents, method: 'tarjeta', effectiveDate: '2026-11-30',
        createdAt: reverses ? '2026-11-30T17:56:00Z' : '2026-11-30T17:55:00Z', createdBy: 'socia-ficticia', note: null, reverses },
    }], {});
    const orderData = readOrders(await store.listRecords());
    setData((current) => current && { ...current, orderData });
  };
  browser.savedPaymentsFixture = async (orderId: string) => {
    const { payments } = readOrders(await store.listRecords());
    return payments.filter((payment) => payment.orderId === orderId && payment.createdBy === deps.author)
      .map(({ amountCents, method }) => ({ amountCents, method }))
      .sort((left, right) => left.amountCents - right.amountCents);
  };`)
    .replace('pending, ordersEnabled: true,', 'pending, ordersEnabled,')
    .replace('        const result = await action(deps);', `
        if (browser.delayFixtureWrite) {
          browser.delayFixtureWrite = false;
          await new Promise<void>((resolve) => {
            browser.releaseFixtureWrite = () => { delete browser.releaseFixtureWrite; resolve(); };
          });
          setMessage('No pude anotar ese pago.');
          return null;
        }
        const result = await action(deps);
        const orderData = readOrders(await store.listRecords());`));
}

let server;
let browser;
try {
  server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'settings-routes', wrapper: 'SettingsFixture', customize }));
  const url = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: edge, headless: true });
  const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route(/^https?:/, (route) => route.request().url().startsWith(`${url}/`) ? route.continue() : route.abort());
  const button = (name) => page.getByRole('button', { name, exact: true });
  const radio = (name) => page.getByRole('radio', { name, exact: true });
  const box = (name) => page.getByRole('textbox', { name, exact: true });
  const text = (name) => page.getByText(name, { exact: true }).filter({ visible: true });
  const heading = (name) => page.getByRole('heading', { name, exact: true });
  const singleDialog = async (name) => {
    const dialog = page.getByRole('dialog', { name, exact: true });
    await dialog.waitFor();
    assert.equal(await page.getByRole('dialog').count(), 1);
    await page.waitForFunction((name) =>
      document.activeElement?.getAttribute('role') === 'heading' && document.activeElement.textContent === name, name);
    return dialog;
  };
  const reopen = (folio) => page.getByRole('button', { name: new RegExp('^Ver pedido ' + folio + ', ') }).click();
  const capture = async (name) => {
    if (captureDir) await page.screenshot({ path: join(captureDir, name + '.png') });
  };
  if (captureDir) await mkdir(captureDir, { recursive: true });
  await page.clock.setFixedTime(new Date('2026-11-30T18:00:00Z'));
  await page.goto(url);
  await page.waitForFunction(() => typeof globalThis.openFixtureReminder === 'function');
  await page.evaluate(() => globalThis.openFixtureReminder(['target-order']));

  await text('Ramo ficticio de envío').waitFor();
  await text('Florista ficticia · D1-0002').waitFor();
  await text('$480.00').waitFor();
  await button('Ver los 5 movimientos').waitFor();
  assert((await button('Marcar entregado').boundingBox())?.height >= 48);
  assert((await button('Anotar pago').boundingBox())?.height >= 48);
  await capture('reposo');
  // #204, alternativa A: la receta del pedido abre en renglones sobre el crema, sin tarjeta.
  const recipe = button('Receta del ramo');
  await recipe.scrollIntoViewIfNeeded();
  await recipe.click();
  assert.equal(await recipe.getAttribute('aria-expanded'), 'true');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 360), true);
  await recipe.evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  // #204, ronda del pie (C): filas de la casa a la izquierda, en tinta, y «Cancelar pedido» en rojo; la primera fila cierra la receta.
  const footRow = async (name) => {
    const label = text(name);
    return label.evaluate((node) => {
      let row = node;
      while (row && getComputedStyle(row).borderTopWidth !== '1px') row = row.parentElement;
      return { line: row ? '1px' : '0px', color: getComputedStyle(node).color, left: Math.round(node.getBoundingClientRect().left) };
    });
  };
  assert.deepEqual(await footRow('Comprobante del pedido'), { line: '1px', color: 'rgb(46, 74, 99)', left: 20 });
  assert.deepEqual(await footRow('Cancelar pedido'), { line: '1px', color: 'rgb(155, 44, 44)', left: 20 });
  await capture('receta');
  await recipe.click();

  // #260, P-12 A: teléfono de quien recibe con sus acciones debajo y el costo del envío en su propia línea.
  const delivered = button('Datos del envío');
  await delivered.click();
  const phone = page.getByText(/^55\s0000\s0001$/).filter({ visible: true });
  const call = button('Llamar a quien recibe');
  const write = button('Escribir a quien recibe');
  const cost = page.getByText(/^Costo de envío/).filter({ visible: true });
  const contactFits = async (width) => {
    await phone.waitFor();
    const [number, left, right, price] = await Promise.all([phone, call, write, cost].map((item) => item.boundingBox()));
    const lines = (item) => item.evaluate((node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size;
    });
    assert.equal(await lines(phone), 1, 'el número no se parte a ' + width + ' px');
    for (const box of [number, left, right, price]) assert(box.x >= 20 && box.x + box.width <= width - 20 + 1, JSON.stringify({ width, box }));
    for (const box of [left, right]) assert(box.height >= 48 && box.y >= number.y + number.height - 1 && box.y - number.y - number.height <= 16);
    assert.match(await cost.innerText(), /\$20\.00/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  };
  await contactFits(360);
  await delivered.evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await capture('p12-360');
  await page.evaluate(() => { globalThis.openedLinks = []; globalThis.open = (url) => { globalThis.openedLinks.push(String(url)); return null; }; });
  await write.click();
  await page.waitForFunction(() => globalThis.openedLinks.length === 1);
  assert.deepEqual(await page.evaluate(() => globalThis.openedLinks), ['https://wa.me/525500000001']);
  await page.setViewportSize({ width: 320, height: 640 });
  await contactFits(320);
  // Se duplica el texto calculado sin cambiar la pantalla ni las zonas de toque.
  await page.evaluate(() => {
    const nodes = [...document.querySelectorAll('div, input, textarea')].filter((node) =>
      node.matches('input, textarea') || [...node.childNodes].some((child) => child.nodeType === Node.TEXT_NODE && child.textContent.trim()));
    for (const [node, size, line] of nodes.map((node) => [node, getComputedStyle(node).fontSize, getComputedStyle(node).lineHeight])) {
      node.dataset.contactTextStyle = node.style.cssText;
      node.style.fontSize = 2 * parseFloat(size) + 'px';
      if (line !== 'normal') node.style.lineHeight = 2 * parseFloat(line) + 'px';
    }
  });
  await contactFits(320);
  await delivered.evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await capture('p12-320-texto-200');
  await page.evaluate(() => {
    for (const node of document.querySelectorAll('[data-contact-text-style]')) {
      node.style.cssText = node.dataset.contactTextStyle;
      delete node.dataset.contactTextStyle;
    }
  });
  await page.setViewportSize({ width: 360, height: 800 });
  await delivered.click();
  assert.equal(await text('Pedido guardado').count(), 1);
  await button('Ver los 5 movimientos').click();
  await text('Pedido guardado').waitFor();
  await button('Ver menos').click();

  await button('Anotar pago').click();
  await page.getByRole('heading', { name: 'Anotar pago', exact: true }).scrollIntoViewIfNeeded();
  await box('Importe del pago').fill('25');
  await page.getByRole('radiogroup', { name: 'Forma de pago' }).waitFor();
  const transfer = page.getByRole('radio', { name: 'Transferencia', exact: true });
  await transfer.focus();
  await page.keyboard.press(' ');
  assert.equal(await transfer.getAttribute('aria-checked'), 'true');
  await page.getByRole('radio', { name: 'Efectivo', exact: true }).click();
  await capture('pago');
  await page.evaluate(() => { globalThis.delayFixtureWrite = true; });
  await button('Guardar pago').click();
  await page.waitForFunction(() => typeof globalThis.releaseFixtureWrite === 'function');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => globalThis.backFixture()), true);
  assert(await button('Guardar pago').isDisabled());
  assert.equal(await box('Importe del pago').isEditable(), false);
  assert.equal(await box('Importe del pago').inputValue(), '25.00');
  await page.evaluate(() => globalThis.releaseFixtureWrite());
  await text('No pude anotar ese pago.').waitFor();
  // #204, alternativa A: cada aviso es una línea seminegrita sin fondo; el error se sigue anunciando como alerta.
  const noticeLine = (label) => text(label).evaluate((node) => {
    const box = getComputedStyle(node.parentElement);
    const line = getComputedStyle(node);
    return { background: box.backgroundColor, padding: box.paddingTop, radius: box.borderTopLeftRadius, color: line.color,
      weight: line.fontFamily.includes('SemiBold') || Number(line.fontWeight) >= 600, role: node.parentElement.getAttribute('role') };
  });
  assert.deepEqual(await noticeLine('No pude anotar ese pago.'),
    { background: 'rgba(0, 0, 0, 0)', padding: '0px', radius: '0px', color: 'rgb(155, 44, 44)', weight: true, role: 'alert' });
  // #204, revisión M1: sin recuadro, el error va pegado a «Guardar pago», no junto a los datos de la entrega.
  const saveBox = await button('Guardar pago').boundingBox();
  const errorBox = await text('No pude anotar ese pago.').boundingBox();
  assert(errorBox.y >= saveBox.y + saveBox.height && errorBox.y - (saveBox.y + saveBox.height) <= 16, 'el error queda bajo «Guardar pago»');
  await text('No pude anotar ese pago.').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await capture('aviso-error');
  assert.equal(await box('Importe del pago').inputValue(), '25.00');
  await button('Guardar pago').click();
  await text(/^Pago de \$[\d,]+\.\d{2} anotado · /).waitFor();
  assert.deepEqual(await noticeLine(/^Pago de \$[\d,]+\.\d{2} anotado · /),
    { background: 'rgba(0, 0, 0, 0)', padding: '0px', radius: '0px', color: 'rgb(79, 94, 69)', weight: true, role: null });
  await text(/^Pago de \$[\d,]+\.\d{2} anotado · /).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await capture('aviso-ok');
  await text('$455.00').waitFor();
  assert.equal(await box('Importe del pago').count(), 0);
  await button('Anotar pago').click();
  await button('Historial de pagos').click();
  await page.getByRole('button', { name: 'Anular pago', exact: true }).first().click();
  await text('Se agrega una anulación y se conserva el pago original en el historial.').waitFor();
  await button('Conservar pago').click();
  await button('Volver al pedido').click();

  await button('Datos del envío').click();
  await text('Referencia ficticia').waitFor();
  await text('Recibe Destinataria ficticia').waitFor();
  await text('Tarjeta · Mensaje ficticio').waitFor();
  await button('Datos del envío').click();
  await button('Marcar entregado').click();
  const delivery = await singleDialog('Entrega del ramo');
  await delivery.getByText(/Domicilio ficticio 12/).waitFor();
  assert(await button('Entregar con saldo pendiente').isDisabled());
  assert.match(await box('Hora').inputValue(), /^12:00\s+p\.\s+m\.$/);
  await delivery.getByText('Escribe quién recibió el ramo.', { exact: true }).waitFor();
  const deliveryStatus = delivery.getByRole('status');
  assert.equal(await deliveryStatus.getAttribute('aria-live'), 'polite');
  assert.equal(await box('Quién recibió el ramo').getAttribute('aria-describedby'), 'order-delivery-requirement');
  await box('Quién recibió el ramo').fill('Persona ficticia');
  await delivery.getByText('Escribe la relación de quien recibió el ramo.', { exact: true }).waitFor();
  assert.match(await deliveryStatus.ariaSnapshot(), /Escribe la relación de quien recibió el ramo\./);
  await box('Relación con la persona destinataria').fill('Amistad');
  await box('Relación con la persona destinataria').blur();
  assert(await button('Entregar con saldo pendiente').isEnabled());
  await button('Cobrar ahora').click();
  await singleDialog('Anotar pago');
  assert.equal(await box('Quién recibió el ramo').count(), 0);
  assert.equal(await box('Importe del pago').inputValue(), '455.00');
  await button('Volver a la entrega').click();
  await singleDialog('Entrega del ramo');
  assert.equal(await box('Quién recibió el ramo').inputValue(), 'Persona ficticia');
  await page.evaluate(() => globalThis.setOrdersFixture(false));
  await delivery.getByText(/Pedidos está en pausa/).waitFor();
  assert(await button('Cobrar ahora').isDisabled());
  assert(await button('Entregar con saldo pendiente').isDisabled());
  assert(await button('Volver').isEnabled());
  await button('Volver').click();
  await delivery.waitFor({ state: 'hidden' });
  await page.evaluate(() => globalThis.setOrdersFixture(true));

  assert((await button('Cancelar pedido').boundingBox())?.height >= 48);
  await button('Cancelar pedido').click();
  assert(await button('Confirmar cancelación').isDisabled());
  assert((await button('Confirmar cancelación').boundingBox())?.height >= 48);
  await page.getByRole('radio', { name: 'Crédito', exact: true }).click();
  assert(await button('Confirmar cancelación').isEnabled());
  await button('Conservar pedido').scrollIntoViewIfNeeded();
  await capture('cancelacion');
  await button('Conservar pedido').click();

  await button('Volver a un estado anterior').click();
  assert(await button('Guardar cambio').isDisabled());
  await page.getByRole('radio', { name: 'Listo, falta enviarlo', exact: true }).click();
  await box('Motivo del cambio').fill('Corrección ficticia');
  assert(await button('Guardar cambio').isEnabled());
  await capture('correccion');
  await button('Guardar cambio').click();
  await heading('Listo, falta enviarlo').waitFor();
  await button('Regresar a Pedidos').click();
  await reopen('D1-0002');
  await heading('Listo, falta enviarlo').waitFor();
  await text('Corrección ficticia').waitFor();

  await button('Comprobante del pedido').click();
  await text('Comprobante del pedido').waitFor();
  await button('Regresar a Pedido').click();
  await button('Datos del envío').click();
  await button('Ver en agenda').click();
  await page.getByRole('tab', { name: 'Pedidos', exact: true, selected: true }).waitFor();

  await reopen('D1-0002');
  await button('Cancelar pedido').click();
  await singleDialog('Cancelar pedido');
  await page.getByRole('radio', { name: 'Crédito', exact: true }).click();
  await button('Añadir nota del acuerdo').click();
  await box('Nota del acuerdo').fill('Cancelación ficticia');
  await button('Confirmar cancelación').click();
  await heading('Cancelado').waitFor();
  await button('Regresar a Pedidos').click();
  await page.getByRole('button', { name: /^Filtrar pedidos:/ }).click();
  await page.getByRole('radio', { name: 'Cancelados', exact: true }).click();
  await reopen('D1-0002');
  await heading('Cancelado').waitFor();
  await text('Cancelación ficticia').first().waitFor();
  await text('Corrección ficticia').waitFor();
  assert.equal(await button('Cancelar pedido').count(), 0);
  await button('Regresar a Pedidos').click();
  await page.getByRole('button', { name: /^Filtrar pedidos:/ }).click();
  await page.getByRole('radio', { name: 'Hoy', exact: true }).click();

  await page.getByRole('button', { name: /^Ver pedido D1-0003, / }).click();
  await button('Anotar anticipo').click();
  await box('Importe del pago').fill('20');
  assert(await button('Guardar anticipo').isEnabled());
  await button('Volver al pedido').click();
  await button('Continuar sin anticipo').click();
  assert(await button('Confirmar pedido').isDisabled());
  await box('¿Por qué confirmas sin anticipo?').fill('Motivo ficticio');
  assert(await button('Confirmar pedido').isEnabled());
  await button('Volver al pedido').click();
  await button('Regresar a Pedidos').click();
  await page.getByRole('button', { name: /^Ver pedido D1-0004, / }).click();
  await text('Primavera Rosa').waitFor();
  await page.getByText(/Hoy · 5:00\s+p\.\s+m\./).waitFor();
  await text('Recoge Lucía Romero').waitFor();
  await text('$625.00').waitFor();
  assert.equal(await text('$625.00').count(), 1);
  // P-41: a confirmed order fills «Apartado»; «Armar» waits until the bouquet is being made.
  await page.getByRole('img', { name: /^Apartado: paso actual\. Armar: pendiente/ }).waitFor();
  const firstAction = await button('Empezar a armar').boundingBox();
  assert(firstAction && firstAction.height >= 48);
  await capture('01-por-armar');
  await button('Empezar a armar').click();
  await page.getByRole('heading', { name: 'Armando', exact: true }).waitFor();
  await button('Marcar listo para recoger').click();
  await page.getByRole('heading', { name: 'Listo para recoger', exact: true }).waitFor();
  await page.getByRole('img', { name: /Listo: paso actual/ }).waitFor();
  assert.deepEqual(await button('Marcar entregado').boundingBox(), firstAction);
  await capture('02-listo-con-saldo');
  await button('Marcar entregado').click();
  await singleDialog('Entrega del ramo');
  await delivery.getByText('$625.00', { exact: true }).waitFor();
  assert.equal(await box('Quién recibió el ramo').inputValue(), 'Lucía Romero');
  await capture('03-hoja-con-saldo');
  await button('Cobrar ahora').click();
  await singleDialog('Anotar pago');
  assert.equal(await box('Importe del pago').inputValue(), '625.00');
  assert.equal(await radio('Transferencia').getAttribute('aria-checked'), 'true');
  await page.evaluate(() => globalThis.pullPaymentFixture('abono-de-socia', 12500));
  await page.waitForFunction(() => document.querySelector('[aria-label="Importe del pago"]').value === '500.00');
  assert.equal(await radio('Transferencia').getAttribute('aria-checked'), 'true');
  await box('Importe del pago').fill('650.00');
  await page.evaluate(() => globalThis.pullPaymentFixture('anulacion-de-socia', -12500, 'abono-de-socia'));
  await text('El saldo cambió a $625.00. Revisa el importe antes de guardar.').waitFor();
  assert.equal(await box('Importe del pago').inputValue(), '650.00');
  assert(await button('Guardar pago').isDisabled());
  assert.equal(await radio('Transferencia').getAttribute('aria-checked'), 'true');
  await button('Ya revisé el importe').click();
  // R2 de Fable, punto 4: $650.00 con $625.00 por cobrar deja $25.00 a favor, y eso se confirma antes de guardar.
  await text('Es más de lo que falta: quedan $25.00 a favor de la clienta.').waitFor();
  assert(await button('Guardar pago').isDisabled());
  await button('Sí, anotar de más').click();
  assert(await button('Guardar pago').isEnabled());
  await page.evaluate(() => globalThis.pullPaymentFixture('sobrepago-de-socia', 70000));
  await text('Pagado de más: $75.00. Revisa el importe antes de guardar.').waitFor();
  assert.equal(await box('Importe del pago').inputValue(), '650.00');
  assert(await button('Liquidar restante').isDisabled());
  assert(await button('Guardar pago').isDisabled());
  await button('Ya revisé el importe').click();
  await text('Pagado de más: $75.00.').waitFor();
  // Astra R2 (N, O): con el pago nuevo de la socia el excedente cambió; se confirma otra vez y dice el total a favor.
  await text('Ya está liquidado: quedan $725.00 a favor de la clienta.').waitFor();
  assert(await button('Guardar pago').isDisabled());
  await button('Sí, anotar de más').click();
  assert(await button('Guardar pago').isEnabled());
  await page.evaluate(() => globalThis.pullPaymentFixture('anulacion-del-sobrepago', -70000, 'sobrepago-de-socia'));
  await text('El saldo cambió a $625.00. Revisa el importe antes de guardar.').waitFor();
  await button('Liquidar restante · $625.00').click();
  await button('Guardar pago').click();
  await singleDialog('Entrega del ramo');
  await delivery.getByRole('button', { name: 'Confirmar entrega' }).waitFor();
  assert.equal(await text('Entregado').count(), 0);
  assert.equal(await box('Quién recibió el ramo').inputValue(), 'Lucía Romero');
  await button('Confirmar entrega').click();
  await page.getByRole('heading', { name: 'Entregado', exact: true }).waitFor();
  assert.deepEqual(await button('Ver comprobante').boundingBox(), firstAction);
  assert.equal(await button('Anotar pago').count(), 0);
  await text('Saldo').waitFor();
  await text('$0.00').waitFor();
  await capture('04-entregado');
  await button('Ver pagos').click();
  await singleDialog('Ver pagos');
  assert.equal(await box('Importe del pago').count(), 0);
  assert.equal(await button('Historial de pagos').getAttribute('aria-expanded'), 'true');
  await button('Anotar pago adicional').click();
  assert.equal(await box('Importe del pago').inputValue(), '');
  assert.equal(await radio('Transferencia').getAttribute('aria-checked'), 'true');
  await box('Importe del pago').fill('25.00');
  // R2 de Fable, punto 4: en un pedido liquidado todo el pago queda a favor y se confirma antes de guardar.
  await text('Ya está liquidado: quedan $25.00 a favor de la clienta.').waitFor();
  assert(await button('Guardar pago').isDisabled());
  await button('Sí, anotar de más').click();
  await button('Guardar pago').click();
  await text('Pagado de más').waitFor();
  await text('$25.00').waitFor();

  await button('Regresar a Pedidos').click();
  await page.getByRole('button', { name: /^Ver pedido D1-0005, / }).click();

  await page.setViewportSize({ width: 320, height: 560 });
  await button('Anotar pago').click();
  await box('Importe del pago').waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 320), true);
  await button('Volver al pedido').click();
  await button('Marcar entregado').click();
  await box('Fecha de entrega').waitFor();
  assert.equal(await box('Quién recibió el ramo').count(), 0);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 320), true);
  assert.equal(Math.round((await box('Fecha de entrega').boundingBox()).x) >= 20, true);
  await box('Hora').fill('');
  await delivery.getByText('Escribe la hora de entrega, por ejemplo 5:00 p. m.', { exact: true }).waitFor();
  assert(await button('Entregar con saldo pendiente').isDisabled());
  await box('Hora').fill('11:59 a. m.');
  await box('Hora').blur();
  await button('Entregar con saldo pendiente').scrollIntoViewIfNeeded();
  const confirmSmall = await button('Entregar con saldo pendiente').boundingBox();
  assert(confirmSmall && confirmSmall.x >= 20 && confirmSmall.x + confirmSmall.width <= 300 && confirmSmall.height >= 48);
  await capture('05-hoja-320x560');
  // Double the computed text sizes while leaving the viewport and touch geometry in CSS pixels.
  await delivery.evaluate((dialog) => {
    const text = [...dialog.querySelectorAll('div, input, textarea')].filter((node) =>
      node.matches('input, textarea') || [...node.childNodes].some((child) => child.nodeType === Node.TEXT_NODE && child.textContent.trim()));
    for (const node of text) {
      const { fontSize, lineHeight } = getComputedStyle(node);
      node.dataset.fixtureTextStyle = node.style.cssText;
      node.style.fontSize = 2 * parseFloat(fontSize) + 'px';
      if (lineHeight !== 'normal') node.style.lineHeight = 2 * parseFloat(lineHeight) + 'px';
    }
  });
  await button('Volver').scrollIntoViewIfNeeded();
  const enlarged = await button('Entregar con saldo pendiente').boundingBox();
  assert(enlarged.height >= confirmSmall.height && enlarged.x >= 20 && enlarged.x + enlarged.width <= 300);
  assert(await delivery.evaluate((dialog) => [...dialog.querySelectorAll('[role="button"], [role="heading"]')]
    .every((node) => node.scrollWidth <= node.clientWidth + 1)));
  const deliveryDate = box('Fecha de entrega');
  await deliveryDate.fill('2025-12-18');
  const dateFits = () => deliveryDate.evaluate((field) => field.scrollHeight <= field.clientHeight + 1
    && field.scrollWidth <= field.clientWidth + 1);
  assert(await dateFits(), 'la fecha larga cabe al editar con texto al 200 %');
  await deliveryDate.press('Enter');
  await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') !== 'Fecha de entrega');
  assert.equal(await deliveryDate.inputValue(), '18 de diciembre de 2025');
  assert(await dateFits(), 'la fecha larga cabe en reposo con texto al 200 %');
  await deliveryDate.focus();
  assert(await dateFits(), 'la fecha larga conserva todas sus líneas al recuperar el foco');
  await deliveryDate.blur();
  await capture('06-hoja-320x560-texto-200');
  await deliveryDate.fill('2026-11-30');
  await deliveryDate.blur();
  await delivery.evaluate((dialog) => {
    for (const node of dialog.querySelectorAll('[data-fixture-text-style]')) {
      node.style.cssText = node.dataset.fixtureTextStyle;
      delete node.dataset.fixtureTextStyle;
    }
  });
  await page.evaluate(() => { globalThis.delayFixtureWrite = true; });
  await button('Entregar con saldo pendiente').click();
  await page.waitForFunction(() => typeof globalThis.releaseFixtureWrite === 'function');
  assert(await button('Volver').isDisabled());
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => globalThis.backFixture()), true);
  assert(await delivery.isVisible());
  await page.evaluate(() => globalThis.releaseFixtureWrite());
  await text('No pude anotar ese pago.').waitFor();
  await button('Entregar con saldo pendiente').click();
  await page.getByRole('heading', { name: 'Entregado', exact: true }).waitFor();
  await text('$520.00').waitFor();

  await button('Anotar pago').click();
  await singleDialog('Anotar pago');
  assert.equal(await radio('Efectivo').getAttribute('aria-checked'), 'true');
  await box('Importe del pago').fill('10');
  await page.evaluate(() => globalThis.pullPaymentFixture('abono-ordinario-de-socia', 2000, null, 'pickup-debt'));
  await button('Historial de pagos').click();
  await text('Tarjeta · $20.00').waitFor();
  // Leaving the field wrote it in the one money format (amountOnBlur).
  assert.equal(await box('Importe del pago').inputValue(), '10.00');
  assert.equal(await radio('Efectivo').getAttribute('aria-checked'), 'true');
  // The typed amount remembers the balance she saw: a payment that arrives meanwhile asks for a review first.
  await text('El saldo cambió a $500.00. Revisa el importe antes de guardar.').waitFor();
  assert(await button('Guardar pago').isDisabled());
  await button('Ya revisé el importe').click();
  assert.equal(await box('Importe del pago').inputValue(), '10.00');
  await button('Guardar pago').click();
  await text('$490.00').waitFor();
  assert.deepEqual(await page.evaluate(() => globalThis.savedPaymentsFixture('pickup-debt')), [
    { amountCents: 1000, method: 'efectivo' },
  ]);

  await button('Anotar pago').click();
  await singleDialog('Anotar pago');
  await radio('Depósito').click();
  await box('Importe del pago').fill('15');
  await page.evaluate(() => globalThis.pullPaymentFixture('segundo-abono-ordinario', 3000, null, 'pickup-debt'));
  await button('Historial de pagos').click();
  await text('Tarjeta · $30.00').waitFor();
  // Leaving the field wrote it in the one money format (amountOnBlur).
  assert.equal(await box('Importe del pago').inputValue(), '15.00');
  assert.equal(await radio('Depósito').getAttribute('aria-checked'), 'true');
  // The typed amount remembers the balance she saw: a payment that arrives meanwhile asks for a review first.
  await text('El saldo cambió a $460.00. Revisa el importe antes de guardar.').waitFor();
  assert(await button('Guardar pago').isDisabled());
  await button('Ya revisé el importe').click();
  assert.equal(await box('Importe del pago').inputValue(), '15.00');
  await button('Guardar pago').click();
  await text('$445.00').waitFor();
  assert.deepEqual(await page.evaluate(() => globalThis.savedPaymentsFixture('pickup-debt')), [
    { amountCents: 1000, method: 'efectivo' },
    { amountCents: 1500, method: 'deposito' },
  ]);

  assert.deepEqual(errors, []);
  console.log('PASS P-01 en Edge: 4 pedidos ficticios, importe y método guardados tras sync, revisión de sobrepago, pausa, Atrás durante guardado, corrección y cancelación persistentes, comprobante, agenda y hojas a 360 × 800 y 320 × 560.');
} finally {
  try {
    await browser?.close();
    if (server) await new Promise((done) => server.close(done));
  } finally {
    const actual = await realpath(folder);
    assert.equal(dirname(actual), temp);
    assert.match(basename(actual), /^maca-order-detail-/);
    await unlink(join(actual, 'product', 'app', 'node_modules')).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    await rm(actual, { recursive: true, force: true });
  }
}
