import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, realpath, rm, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const captureDir = process.env.MACA_PAYMENT_CAPTURE_DIR;
const photo = resolve(import.meta.dirname, '../../../docs/residencia/landing-archivo/assets/fotos/demo-rosas-pastel.webp');
const temp = await realpath(tmpdir());
const folder = await mkdtemp(join(temp, 'maca-payment-recovery-'));

async function customize(project) {
  const fixturePath = join(project, 'scripts/fixtures/settings-routes.tsx');
  let fixture = await readFile(fixturePath, 'utf8');

  fixture = fixture.replace(
    `const session = { store, images: transport, linkedCode: null };`,
    `const session = { dataScope: 'fixture-scope', store, engine: deps.engine, author: deps.author, images: transport, linkedCode: 'D1' };`,
  );

  fixture = fixture.replace(
    `  const order = (id: string, folio: string, description: string): OrderRecord => ({
    id, folio, quoteId: orderQuote.id, clientId: null, modelId: null, origin: 'propio', description, itemsCents: 52000, shippingCents: 0,
    totalCents: 52000, state: 'confirmado', stateHistory: [], modality: 'recoleccion', deliveryDate: '2026-11-30', shiftId: null,
    deliveryTime: null, createdAt: deps.now(), createdBy: deps.author, pending: false, practice: false, lines: draft.lines,
    fields: {}, folioReview: false,
  });
  const orderData = { ...readOrders([]), orders: [order('other-order', 'D1-0001', 'Otro pedido'), order('target-order', 'D1-0002', 'Pedido seleccionado')] };
  return { catalog, quoteData: await loadQuotes(store), orderData };`,
    `  await store.setMeta({ ordersCapability: 'orders-v1' });
  const makeOrder = (id: string, folio: string, description: string) => ({
    entity: 'order' as const, id, revision: 1, seq: 2, lastOpId: null, updatedBy: null, deleted: false,
    fields: {
      createdAt: deps.now(), createdBy: deps.author, quoteId: orderQuote.id, origin: 'propio', clientId: null, modelId: null,
      variantId: null, description, lines: JSON.stringify(draft.lines), itemsCents: 52000, shippingCents: 0, totalCents: 52000,
      modality: 'recoleccion', deliveryDate: '2026-11-30', shiftId: null, deliveryTime: null, zoneId: null, address: null,
      addressRefs: null, recipientName: null, recipientPhone: null, cardMessage: null, pickupByOther: false,
      state: 'confirmado', stateHistory: '[]', folio, folioReview: false,
    },
  });
  await store.applyPullPage([
    makeOrder('pedido-a', 'D1-0101', 'Ramo de girasoles con follaje fresco'),
    makeOrder('pedido-b', 'D1-0102', 'Ramo de tulipanes'),
  ], {});
  const recoveredOp = await deps.engine.appendPayment('pago-recuperado', {
    orderId: 'pedido-b', amountCents: 12000, method: 'transferencia', effectiveDate: '2026-11-30',
    createdAt: deps.now(), createdBy: deps.author, note: null, reverses: null,
  });
  const winningRecord = {
    id: 'pago-recuperado', entity: 'payment' as const, revision: 1, seq: 3, lastOpId: 'op-win', updatedBy: 'd2', deleted: false,
    fields: { orderId: 'pedido-a', amountCents: 35000, method: 'transferencia', effectiveDate: '2026-11-27', createdAt: deps.now(), createdBy: 'd2', note: null, reverses: null },
  };
  const pendingOp = await deps.engine.appendPayment('pago-pendiente', {
    orderId: 'pedido-old', amountCents: 20000, method: 'efectivo', effectiveDate: '2026-11-30',
    createdAt: deps.now(), createdBy: deps.author, note: null, reverses: null,
  });
  await store.applyPushResults({
    removeOpIds: [],
    records: [
      winningRecord,
      { id: 'pago-pendiente', entity: 'payment', revision: 0, seq: 0, lastOpId: null, updatedBy: null, deleted: true, fields: {} },
    ],
    failed: [
      { op: recoveredOp, record: winningRecord, reason: 'id_in_use', localSeq: 1 },
      { op: pendingOp, record: null, reason: 'unknown_order', localSeq: 2 },
    ],
    conflicts: [],
  });
  if (flags.has('rechazado')) {
    // P-06 (#253): the partner answered the quote otherwise before this paid order reached the account.
    const rejected = await deps.engine.createOrder('pedido-rechazado', {
      ...makeOrder('pedido-rechazado', 'D1-0103', 'Ramo de peonias').fields, quoteId: 'cotizacion-cambiada',
    }, undefined, { id: 'anticipo-rechazado', fields: {
      orderId: 'pedido-rechazado', amountCents: 26000, method: 'efectivo', effectiveDate: '2026-11-27',
      createdAt: deps.now(), createdBy: deps.author, note: null, reverses: null,
    } });
    const missing = (entity: 'order' | 'payment', id: string) => ({ id, entity, revision: 0, seq: 0, lastOpId: null, updatedBy: null, deleted: true, fields: {} });
    await store.applyPushResults({
      removeOpIds: [], conflicts: [], records: [missing('order', 'pedido-rechazado'), missing('payment', 'anticipo-rechazado')],
      failed: [{ op: rejected, record: null, reason: 'quote_not_accepted', localSeq: 3 }],
    });
  }
  const orderData = readOrders(await store.listRecords());
  return { catalog, quoteData: await loadQuotes(store), orderData, failed: await store.listFailed(), conflicts: await store.listConflicts() };`,
  );

  fixture = fixture.replace(
    `    failed: [], conflicts: [], remindersAvailable: true, reminderStatus: 'ready',
    requestUnlock: async () => setPhase('lista'), dismissConflict: async () => true,
    change: async (action: (deps: CatalogDeps) => Promise<unknown>) => {
      try {
        const result = await action(deps);
        const catalog = await loadCatalog(store);
        const quoteData = await loadQuotes(store);
        setData((current) => current && { ...current, catalog, quoteData });
        setPending(1);
        return result;
      } catch (error) {
        setMessage(String(error));
        return null;
      }
    },`,
    `    remindersAvailable: true, reminderStatus: 'ready',
    sync: async () => {},
    requestUnlock: async () => setPhase('lista'),
    dismissConflict: async (opId: string) => {
      await store.clearConflict(opId);
      const conflicts = await store.listConflicts();
      setData((current) => current && { ...current, conflicts });
      return true;
    },
    discardFailed: async (opId: string) => {
      await deps.engine.discardFailed(opId);
      const failed = await store.listFailed();
      const orderData = readOrders(await store.listRecords());
      setData((current) => current && { ...current, failed, orderData });
      return true;
    },
    change: async (action: (deps: CatalogDeps) => Promise<unknown>) => {
      try {
        setMessage('');
        const result = await action(deps);
        const catalog = await loadCatalog(store);
        const quoteData = await loadQuotes(store);
        const orderData = readOrders(await store.listRecords());
        const failed = await store.listFailed();
        const conflicts = await store.listConflicts();
        setData((current) => current && { ...current, catalog, quoteData, orderData, failed, conflicts });
        setPending(1);
        return result;
      } catch (error) {
        setMessage(error instanceof Error ? error.message : String(error));
        return null;
      }
    },`,
  );

  await writeFile(fixturePath, fixture);
}

let server;
let browser;
let page;
const errors = [];
try {
  server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'settings-routes', wrapper: 'SettingsFixture', photo, customize }));
  const url = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: edge, headless: true });
  page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route(/^https?:/, (route) => route.request().url().startsWith(`${url}/`) ? route.continue() : route.abort());
  const button = (name) => page.getByRole('button', { name, exact: true });
  const text = (name) => page.getByText(name, { exact: true }).filter({ visible: true });
  const capture = async (name) => {
    if (captureDir) await page.screenshot({ path: join(captureDir, name + '.png') });
  };
  if (captureDir) await mkdir(captureDir, { recursive: true });
  await page.clock.setFixedTime(new Date('2026-11-30T18:00:00Z'));
  await page.goto(url + '/?photo');

  await page.getByRole('tab', { name: 'Pedidos', exact: true }).click();
  await text('Pagos por revisar').waitFor();
  // #204, alternativa A: las secciones van sobre el crema, sin el papel, el borde ni la sombra de la tarjeta.
  const plainSection = async (label) => assert.deepEqual(await text(label).evaluate((node) => {
    const style = getComputedStyle(node.parentElement);
    return { background: style.backgroundColor, shadow: style.boxShadow, border: style.borderTopWidth, radius: style.borderTopLeftRadius };
  }), { background: 'rgba(0, 0, 0, 0)', shadow: 'none', border: '0px', radius: '0px' });
  await plainSection('Pagos por revisar');
  await text('Pago ya anotado').waitFor();
  await text('$350.00').waitFor();
  await text('27 de noviembre').waitFor();
  await text('Quedó en D1-0101 · Ramo de girasoles con follaje fresco.').waitFor();
  assert.equal(await page.getByText('$120.00').count(), 0);
  const verPedidoBtn = button('Ver el pedido');
  await verPedidoBtn.waitFor();
  assert((await verPedidoBtn.boundingBox())?.height >= 48);
  assert((await button('Entendido').first().boundingBox())?.height >= 48);
  await capture('pago-ya-anotado');

  // El pago pendiente lleva la misma forma de fecha que el recuperado; ninguna fecha ISO queda a la vista (#249) y dice la forma de pago (#262).
  await text('$200.00').waitFor();
  await text('30 de noviembre · Efectivo').waitFor();
  assert.doesNotMatch(await page.locator('body').innerText(), /\d{4}-\d{2}-\d{2}/);

  // Revisar el segundo pago (genuinamente pendiente) y verificar selector PaperRow >= 48 px y reinicio de confirmación.
  const revisarBtn = button('Revisar pago');
  assert((await revisarBtn.boundingBox())?.height >= 48);
  await revisarBtn.click();
  const radioB = page.getByRole('radio', { name: 'D1-0102, Ramo de tulipanes' });
  const radioA = page.getByRole('radio', { name: 'D1-0101, Ramo de girasoles con follaje fresco' });
  assert((await radioB.boundingBox())?.height >= 48);
  assert((await radioA.boundingBox())?.height >= 48);
  await radioB.click();
  const confirmToggle = page.getByRole('switch', { name: 'Ya revisé que este pago sigue sin anotarse' });
  assert((await confirmToggle.boundingBox())?.height >= 48);
  await confirmToggle.click();
  assert.equal(await confirmToggle.getAttribute('aria-checked'), 'true');
  await radioA.click();
  assert.equal(await confirmToggle.getAttribute('aria-checked'), 'false');
  assert((await button('Anotar en el pedido elegido').boundingBox())?.height >= 48);
  assert((await button('Ya lo revisé por separado').boundingBox())?.height >= 48);
  await capture('pago-pendiente');

  // Revisa 320 px con nombre largo sin desborde ni salto de fecha ni recorte de controles.
  await page.setViewportSize({ width: 320, height: 560 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 320), true);
  await text('Pagos por revisar').evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await text('Pagos por revisar').waitFor();
  await text('Pago ya anotado').waitFor();
  assert((await button('Ver el pedido').boundingBox())?.height >= 48);
  assert((await button('Entendido').first().boundingBox())?.height >= 48);
  const dateRects = await text('27 de noviembre').evaluate((el) => {
    const r = document.createRange();
    r.selectNodeContents(el);
    return r.getClientRects().length;
  });
  assert.equal(dateRects, 1);
  await capture('pago-ya-anotado-320');
  await confirmToggle.scrollIntoViewIfNeeded();
  await button('Ya lo revisé por separado').scrollIntoViewIfNeeded();

  // «Ver el pedido» navega al pedido real A (D1-0101 · Ramo de girasoles con follaje fresco) y limpia esa revisión.
  await button('Ver el pedido').click();
  await text('Ramo de girasoles con follaje fresco').first().waitFor();
  await text('D1-0101').first().waitFor();
  await button('Anotar pago').click();
  await text('Pagado $350.00 de $520.00').waitFor();
  await text('$170.00').first().waitFor();

  // #204, alternativa A: en «Guardado y avisos» (#174), «Cambios que no se pudieron guardar» va sobre el crema.
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(url + '/?photo');
  await page.getByRole('tab', { name: 'Ajustes', exact: true }).click();
  await page.getByRole('button', { name: /^Guardado y avisos/ }).click();
  await text('Cambios que no se pudieron guardar').waitFor();
  await plainSection('Cambios que no se pudieron guardar');
  await text('Cambios que no se pudieron guardar').evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 360), true);
  await capture('cuenta-cambios-fallidos');

  // P-06 (#253): un pedido pagado cuya cotización cambió la socia sigue aquí completo, con su pago, y se recupera.
  await page.goto(url + '/?photo&rechazado');
  await page.getByRole('tab', { name: 'Ajustes', exact: true }).click();
  await page.getByRole('button', { name: /^Guardado y avisos/ }).click();
  await text('Pedido «Ramo de peonias». Tu socia cambió la cotización de este pedido antes de que llegara a tu cuenta. El pedido y su pago siguen en este teléfono.').waitFor();
  await text('Revisa esta captura en Pedidos.').waitFor();
  await capture('cuenta-pedido-rechazado');
  await page.goto(url + '/?photo&rechazado');
  await page.getByRole('tab', { name: 'Pedidos', exact: true }).click();
  await text('Pedidos por revisar').waitFor();
  await text('Es el anticipo de D1-0001 · Ramo de peonias. Recupera ese pedido y anótalo en el nuevo.').waitFor();
  await page.getByRole('button', { name: /D1-0001 · Ramo de peonias/ }).click();
  await text('Tu socia cambió la cotización de este pedido antes de que llegara a tu cuenta. La captura quedó en este teléfono.').waitFor();
  await text('30 de noviembre · Efectivo').first().waitFor();
  assert.doesNotMatch(await page.locator('body').innerText(), /\d{4}-\d{2}-\d{2}/);
  await text('Anticipo por revisar · $260.00').waitFor();
  assert((await button('Recuperar en una cotización').boundingBox())?.height >= 48);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 360), true);
  await capture('pedido-rechazado');
  await button('Recuperar en una cotización').click();
  await button('Ver la cotización para enviar').waitFor();
  await button('Nombre del ramo en la tarjeta, Ramo de peonias').waitFor();

  // Anotar el anticipo en otro pedido no se lleva la captura, y descartarla con el anticipo pendiente lo dice.
  await page.goto(url + '/?photo&rechazado');
  await page.getByRole('tab', { name: 'Pedidos', exact: true }).click();
  await page.getByRole('button', { name: /D1-0001 · Ramo de peonias/ }).click();
  await button('Descartar captura').click();
  await text('¿Descartar este pedido y su anticipo de $260.00?').waitFor();
  await button('Conservar').click();
  // «Revisar pago» del otro pago pendiente queda primero; el del anticipo, al final.
  await button('Revisar pago').last().click();
  await button('Cerrar').waitFor();
  assert.equal(await button('Ya lo revisé por separado').count(), 0);
  await page.getByRole('radio', { name: 'D1-0102, Ramo de tulipanes' }).click();
  await page.getByRole('switch', { name: 'Ya revisé que este pago sigue sin anotarse' }).click();
  await page.setViewportSize({ width: 320, height: 640 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 320), true);
  await page.setViewportSize({ width: 360, height: 800 });
  await text('Es el anticipo de D1-0001 · Ramo de peonias. Recupera ese pedido y anótalo en el nuevo.').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await capture('anticipo-de-pedido-rechazado');
  await button('Anotar en el pedido elegido').click();
  await text('Anticipo ya anotado · $260.00').waitFor();
  await button('Recuperar en una cotización').waitFor();
  assert.equal(await page.getByText(/^Es el anticipo de/).count(), 0);

  assert.deepEqual(errors, []);
  console.log('PASS Recuperación de pagos en Edge: id_in_use muestra «Pago ya anotado» con importe/fecha canónicos y pedido real A, PaperRow cambia sin conservar confirmación, todos los objetivos >= 48 px, 320 px sin desborde ni salto de fecha.');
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
    assert.match(basename(actual), /^maca-payment-recovery-/);
    await unlink(join(actual, 'product', 'app', 'node_modules')).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    await rm(actual, { recursive: true, force: true });
  }
}
