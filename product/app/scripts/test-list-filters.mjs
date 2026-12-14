import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, realpath, rm, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const captureDir = process.env.MACA_LIST_FILTERS_CAPTURE_DIR;
const photo = resolve(import.meta.dirname, '../../../docs/residencia/landing-archivo/assets/fotos/demo-rosas-pastel.webp');
const temp = await realpath(tmpdir());
const folder = await mkdtemp(join(temp, 'maca-list-filters-'));

async function customize(project) {
  const fixturePath = join(project, 'scripts/fixtures/settings-routes.tsx');
  const fixture = await readFile(fixturePath, 'utf8');
  assert(fixture.includes("import { loadQuotes, openBouquetQuote, saveClient, saveDraft } from '../../src/quote/repository';"));
  assert(fixture.includes("  const orderData = { ...readOrders([]), orders: [order('other-order', 'D1-0001', 'Otro pedido'), order('target-order', 'D1-0002', 'Pedido seleccionado')] };"));

  let patched = fixture.replace(
    "import { loadQuotes, openBouquetQuote, saveClient, saveDraft } from '../../src/quote/repository';",
    "import { editDraft, loadQuotes, openBouquetQuote, saveClient, saveDraft, transitionQuote } from '../../src/quote/repository';",
  ).replace(
    // The fixture writes «store, newId, now: …» on one line (#249): without the two spaces the clock does advance.
    "now: () => '2026-11-30T00:00:00Z',",
    "now: (() => { let tick = 0; return () => new Date(Date.parse('2026-11-30T17:00:00Z') + (tick++) * 60000).toISOString(); })(),",
  );
  assert(patched.includes('let tick = 0'), 'el reloj del recorrido avanza');
  patched = patched.replace(
    "  const orderData = { ...readOrders([]), orders: [order('other-order', 'D1-0001', 'Otro pedido'), order('target-order', 'D1-0002', 'Pedido seleccionado')] };",
    `  await store.setMeta({ ordersCapability: 'orders-v1' });
  const c2 = await saveClient(deps, null, { name: 'Sofía Cárdenas', channel: 'instagram', phone: '', notes: '' });
  if (c2.status !== 'saved') throw new Error('No se creó la segunda clienta.');
  const mariana = await saveClient(deps, null, { name: 'Mariana Ruiz', channel: 'whatsapp', phone: '', notes: '' });
  if (mariana.status !== 'saved') throw new Error('No se creó Mariana.');
  const qResp1 = await saveDraft(deps, editDraft(draft, { clientId: mariana.id, title: 'Rosas de terciopelo', finalPriceCents: 68000, finalReason: 'Ramo sencillo' }));
  await transitionQuote(deps, qResp1.id, 'enviada');
  const qResp2 = await saveDraft(deps, editDraft(draft, { clientId: c2.id, title: 'Ramo de margaritas', finalPriceCents: 52000 }));
  await transitionQuote(deps, qResp2.id, 'enviada');
  const qAccept = await saveDraft(deps, editDraft(draft, { clientId: mariana.id, title: 'Margaritas de boda', finalPriceCents: 136000 }));
  await transitionQuote(deps, qAccept.id, 'enviada');
  await transitionQuote(deps, qAccept.id, 'aceptada');
  const qReject = await saveDraft(deps, editDraft(draft, { clientId: c2.id, title: 'Centro rechazado', finalPriceCents: 84000 }));
  await transitionQuote(deps, qReject.id, 'enviada');
  await transitionQuote(deps, qReject.id, 'rechazada');
  const qCancel = await saveDraft(deps, editDraft(draft, { clientId: c2.id, title: 'Corona cancelada', finalPriceCents: 240000 }));
  await transitionQuote(deps, qCancel.id, 'enviada');
  await transitionQuote(deps, qCancel.id, 'cancelada');
  const qExp = await saveDraft(deps, editDraft(draft, { clientId: mariana.id, title: 'Tulipanes vencidos', finalPriceCents: 76000 }));
  await transitionQuote(deps, qExp.id, 'enviada');
  const rawExp = await store.getRecord('quote', qExp.id);
  if (rawExp) await store.applyPullPage([{ ...rawExp, revision: rawExp.revision + 1, seq: rawExp.seq + 1, fields: { ...rawExp.fields, validUntil: '2026-11-28' } }], {});

  const makeOrder = (id: string, folio: string, description: string, patch: Partial<OrderRecord> = {}): OrderRecord => ({
    ...order(id, folio, description),
    clientId: mariana.id,
    itemsCents: 68000,
    totalCents: 68000,
    ...patch,
  });
  const baseOrders = readOrders(await store.listRecords());
  const orderData = {
    ...baseOrders,
    orders: [
      makeOrder('hoy-1', 'D1-0142-B', 'Rosas de terciopelo', { deliveryDate: '2026-11-30', deliveryTime: '09:30', modality: 'envio', shiftId: 't1', fields: { address: 'CALLE_CENTINELA 18, Col. Jardines' } }),
      makeOrder('hoy-2', 'D1-0143', 'Centro de rosas', { clientId: c2.id, deliveryDate: '2026-11-30', deliveryTime: '14:00', modality: 'recoleccion', itemsCents: 52000, totalCents: 52000 }),
      makeOrder('manana-1', 'D1-0144', 'Tulipanes de Pascua', { deliveryDate: '2026-12-01', deliveryTime: '10:30', modality: 'envio', shiftId: 't1', fields: { address: 'Col. Centro' }, itemsCents: 76000, totalCents: 76000 }),
      makeOrder('prox-1', 'D1-0145', 'Peonías de diciembre', { clientId: c2.id, deliveryDate: '2026-12-03', deliveryTime: '16:00', modality: 'recoleccion', itemsCents: 94000, totalCents: 94000 }),
      makeOrder('canc-1', 'D1-0190', 'Ramo cancelado ficticio', { deliveryDate: '2026-11-30', deliveryTime: '12:00', state: 'cancelado', itemsCents: 60000, totalCents: 60000 }),
    ],
    payments: [
      { id: 'pay-1', orderId: 'hoy-1', amountCents: 34000, method: 'efectivo', effectiveDate: '2026-11-30', createdAt: deps.now(), createdBy: deps.author, note: null, reverses: null },
      { id: 'pay-2', orderId: 'hoy-2', amountCents: 52000, method: 'transferencia', effectiveDate: '2026-11-30', createdAt: deps.now(), createdBy: deps.author, note: null, reverses: null },
    ],
  };`,
  );
  assert.notEqual(patched, fixture);
  await writeFile(fixturePath, patched);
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

  // --- Quote history ---
  await page.getByRole('button', { name: /^Ver cotizaciones/ }).click();
  // P-34: with pending quotes the list opens on «Pendientes».
  await button('Filtrar cotizaciones: Pendientes').click();
  await page.getByRole('radiogroup', { name: 'Estado de cotizaciones' })
    .getByRole('radio', { name: 'Por responder', exact: true }).click();
  await page.getByRole('button', { name: 'Filtrar cotizaciones: Por responder' }).waitFor();
  await text('Rosas de terciopelo').waitFor();
  await text('Ramo de margaritas').waitFor();
  assert.equal(await page.getByText('Margaritas de boda', { exact: true }).count(), 0);
  assert.equal(await page.getByText('Otros estados', { exact: true }).count(), 0);
  const searchQuotes = page.getByRole('searchbox', { name: 'Clienta o ramo' });
  assert.equal(await searchQuotes.count(), 1);
  assert((await page.getByRole('button', { name: 'Filtrar cotizaciones: Por responder' }).boundingBox())?.height >= 48);
  await capture('historial-reposo');

  await page.getByRole('button', { name: 'Filtrar cotizaciones: Por responder' }).click();
  const quoteGroup = page.getByRole('radiogroup', { name: 'Estado de cotizaciones' });
  await quoteGroup.waitFor();
  for (const label of ['Pendientes', 'Todas las cotizaciones', 'Por responder', 'Aceptadas', 'Rechazadas', 'Vencidas', 'Canceladas', 'Borradores']) {
    const radio = quoteGroup.getByRole('radio', { name: label, exact: true });
    await radio.waitFor();
    assert((await radio.boundingBox())?.height >= 48);
  }
  await capture('historial-menu');

  await quoteGroup.getByRole('radio', { name: 'Todas las cotizaciones', exact: true }).click();
  await page.getByRole('button', { name: 'Filtrar cotizaciones: Todas las cotizaciones' }).waitFor();
  await text('Margaritas de boda').waitFor();
  await text('Tulipanes vencidos').waitFor();

  await page.getByRole('button', { name: 'Filtrar cotizaciones: Todas las cotizaciones' }).focus();
  await page.keyboard.press('Enter');
  const quoteGroup2 = page.getByRole('radiogroup', { name: 'Estado de cotizaciones' });
  await quoteGroup2.waitFor();
  await quoteGroup2.getByRole('radio', { name: 'Todas las cotizaciones', exact: true }).focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press(' ');
  await page.getByRole('button', { name: 'Filtrar cotizaciones: Por responder' }).waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Filtrar cotizaciones: Por responder');
  await searchQuotes.fill('margaritas');
  await text('Margaritas de boda').waitFor();
  await text('Ramo de margaritas').waitFor();
  await button(/Margaritas de boda, Mariana Ruiz .* Aceptada/).waitFor();
  await searchQuotes.fill('tulipanes');
  await text('Tulipanes vencidos').waitFor();
  await button(/Tulipanes vencidos, Mariana Ruiz .* Vencida/).waitFor();
  await searchQuotes.blur();
  await capture('historial-busqueda');

  await searchQuotes.fill('');
  await page.setViewportSize({ width: 320, height: 560 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 320), true);
  await page.setViewportSize({ width: 360, height: 800 });

  await button('Regresar a Cotizar').click();

  // --- Orders agenda ---
  await page.getByRole('tab', { name: 'Pedidos', exact: true }).click();
  await page.getByRole('button', { name: 'Filtrar pedidos: Hoy' }).waitFor();
  await text('Rosas de terciopelo').waitFor();
  await text('Centro de rosas').waitFor();
  assert.equal(await page.getByText('Tulipanes de Pascua', { exact: true }).count(), 0);
  assert.equal(await page.getByText('CALLE_CENTINELA').count(), 0);
  assert.equal(await page.getByText('Pedidos', { exact: true }).count(), 1); // Only BottomNav tab, zero header eyebrow!
  assert((await button('Venta en tienda').boundingBox())?.height >= 48);
  await capture('agenda-reposo');

  const today = button('Filtrar pedidos: Hoy');
  await today.click();
  await page.getByRole('radiogroup', { name: 'Vista de pedidos' }).waitFor();
  assert.equal(await page.evaluate(() => globalThis.backFixture()), true);
  await page.getByRole('radiogroup', { name: 'Vista de pedidos' }).waitFor({ state: 'hidden' });
  assert.equal(await today.count(), 1, 'Atrás debe cerrar el filtro y permanecer en Pedidos.');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Filtrar pedidos: Hoy');

  await page.getByRole('button', { name: 'Filtrar pedidos: Hoy' }).click();
  const agendaGroup = page.getByRole('radiogroup', { name: 'Vista de pedidos' });
  await agendaGroup.waitFor();
  for (const label of ['Hoy', 'Mañana', 'Próximos días', 'Cancelados']) {
    const radio = agendaGroup.getByRole('radio', { name: label, exact: true });
    await radio.waitFor();
    assert((await radio.boundingBox())?.height >= 48);
  }
  await capture('agenda-menu');

  await agendaGroup.getByRole('radio', { name: 'Próximos días', exact: true }).click();
  await page.getByRole('button', { name: 'Filtrar pedidos: Próximos días' }).waitFor();
  await text('Peonías de diciembre').waitFor();
  assert.equal(await page.getByText('Tulipanes de Pascua', { exact: true }).count(), 0);
  assert.equal(await page.getByText('Rosas de terciopelo', { exact: true }).count(), 0);

  await page.getByRole('button', { name: 'Filtrar pedidos: Próximos días' }).click();
  await page.getByRole('radiogroup', { name: 'Vista de pedidos' }).getByRole('radio', { name: 'Cancelados', exact: true }).click();
  await text('Ramo cancelado ficticio').waitFor();

  await page.getByRole('button', { name: 'Filtrar pedidos: Cancelados' }).click();
  await page.getByRole('radiogroup', { name: 'Vista de pedidos' }).getByRole('radio', { name: 'Hoy', exact: true }).click();
  const searchOrders = page.getByRole('searchbox', { name: 'Clienta o ramo' });
  await searchOrders.fill('diciembre');
  await text('Peonías de diciembre').waitFor();
  await searchOrders.fill('D1-0142');
  await text('Rosas de terciopelo').waitFor();
  await searchOrders.fill('Sofia');
  await text('Peonías de diciembre').waitFor();
  await searchOrders.blur();
  await capture('agenda-busqueda');

  await searchOrders.fill('');
  await page.setViewportSize({ width: 320, height: 560 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 320), true);

  assert.deepEqual(errors, []);
  console.log('PASS Filtros en Edge: título como filtro, 7 estados, Próximos días, búsqueda global sin acentos/por folio y 320 px.');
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
    assert.match(basename(actual), /^maca-list-filters-/);
    await unlink(join(actual, 'product', 'app', 'node_modules')).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    await rm(actual, { recursive: true, force: true });
  }
}
