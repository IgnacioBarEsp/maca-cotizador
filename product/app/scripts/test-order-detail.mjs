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
      recipientName: 'Destinataria ficticia', cardMessage: 'Mensaje ficticio' },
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
    .replace('        const result = await action(deps);', `
        if (browser.delayFixtureWrite) {
          browser.delayFixtureWrite = false;
          await new Promise<void>((resolve) => { browser.releaseFixtureWrite = resolve; });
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
  const errors = [];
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
  assert.equal(await box('Importe del pago').inputValue(), '25');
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
  assert.equal(await box('Importe del pago').inputValue(), '25');
  await button('Guardar pago').click();
  await text('Pago anotado.').waitFor();
  assert.deepEqual(await noticeLine('Pago anotado.'),
    { background: 'rgba(0, 0, 0, 0)', padding: '0px', radius: '0px', color: 'rgb(79, 94, 69)', weight: true, role: null });
  await text('Pago anotado.').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await capture('aviso-ok');
  await text('Falta cobrar $455.00').waitFor();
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
  const delivery = page.getByRole('dialog', { name: 'Entrega del ramo' });
  await delivery.getByText(/Domicilio ficticio 12/).waitFor();
  assert(await button('Entregar con saldo pendiente').isDisabled());
  await box('Quién recibió el ramo').fill('Persona ficticia');
  await box('Relación con la persona destinataria').fill('Amistad');
  await box('Relación con la persona destinataria').blur();
  assert(await button('Entregar con saldo pendiente').isEnabled());
  await button('Cobrar ahora').click();
  assert.equal(await box('Importe del pago').inputValue(), '455.00');
  await button('Volver al pedido').click();
  assert.equal(await box('Quién recibió el ramo').inputValue(), 'Persona ficticia');
  await button('Volver').click();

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
  await page.getByRole('radiogroup', { name: 'Estado anterior' }).getByRole('radio').first().click();
  await box('Motivo del cambio').fill('Cambio ficticio');
  assert(await button('Guardar cambio').isEnabled());
  await capture('correccion');
  await button('Volver al pedido').click();

  await button('Comprobante del pedido').click();
  await text('Comprobante del pedido').waitFor();
  await button('Regresar a Pedido').click();
  await button('Datos del envío').click();
  await button('Ver en agenda').click();
  await page.getByRole('tab', { name: 'Pedidos', exact: true, selected: true }).waitFor();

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
  await text('Falta cobrar $625.00').waitFor();
  const firstAction = await button('Empezar a armar').boundingBox();
  assert(firstAction && firstAction.height >= 48);
  await capture('01-por-armar');
  await button('Empezar a armar').click();
  await page.getByRole('heading', { name: 'Armando', exact: true }).waitFor();
  await button('Marcar listo para recoger').click();
  await page.getByRole('heading', { name: 'Listo para recoger', exact: true }).waitFor();
  assert.deepEqual(await button('Marcar entregado').boundingBox(), firstAction);
  await capture('02-listo-con-saldo');
  await button('Marcar entregado').click();
  await delivery.getByText('Falta cobrar $625.00', { exact: true }).waitFor();
  await capture('03-hoja-con-saldo');
  await button('Cobrar ahora').click();
  assert.equal(await box('Importe del pago').inputValue(), '625.00');
  await button('Guardar pago').click();
  await delivery.getByRole('button', { name: 'Confirmar entrega' }).waitFor();
  assert.equal(await text('Entregado').count(), 0);
  await box('Quién recibió el ramo').fill('Lucía Romero');
  await button('Confirmar entrega').click();
  await page.getByRole('heading', { name: 'Entregado', exact: true }).waitFor();
  assert.deepEqual(await button('Ver comprobante').boundingBox(), firstAction);
  await capture('04-entregado');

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
  await button('Entregar con saldo pendiente').click();
  await page.getByRole('heading', { name: 'Entregado', exact: true }).waitFor();
  await text('Falta cobrar $520.00').waitFor();

  assert.deepEqual(errors, []);
  console.log('PASS P-01 en Edge: pie fijo, entrega con y sin saldo, pago sin avance automático, historial, anulación, teclado, Atrás en guardado, anticipo, cancelación, corrección, comprobante, agenda y 320 px.');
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
