import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { brokenWords, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const captureDir = process.env.MACA_PREVIEW_CAPTURE_DIR;
const photo = resolve(import.meta.dirname, '../../../docs/residencia/landing-archivo/assets/fotos/demo-rosas-pastel.webp');
const temp = await realpath(tmpdir());
const folder = await mkdtemp(join(temp, 'maca-quote-preview-'));

async function customize(project) {
  const fixturePath = join(project, 'scripts/fixtures/settings-routes.tsx');
  let fixture = await readFile(fixturePath, 'utf8');
  fixture = fixture.replace(
    `  store, newId, now: () => '2026-11-30T00:00:00Z', author: 'florista-ficticia',`,
    `  store, newId, now: () => new Date().toISOString(), author: 'florista-ficticia',`,
  );
  fixture = fixture.replace(
    `  await saveModel(deps, null, {
    name: 'Ramo ficticio', description: '', variants: [], active: true, photoKey,
    recipe: [{ materialId: id, measure: 'unidad', qty: '2', alternatives: [] }],
  });`,
    `  const description = flags.has('longdesc')
    ? 'Arreglo artesanal con rosas frescas de temporada, eucalipto aromático y envoltura de lino natural listo para entregar.'
    : '';
  await saveModel(deps, null, {
    name: 'Ramo ficticio', description, variants: [], active: true, photoKey,
    recipe: [{ materialId: id, measure: 'unidad', qty: '2', alternatives: [] }],
  });`,
  );
  fixture = fixture.replace(
    `  await saveDraft(deps, { ...draft, clientId, title: 'Cotización de prueba' });`,
    `  await saveDraft(deps, { ...draft, clientId, title: 'Cotización de prueba', shareDescription: description });
  const linkDraft = await saveDraft(deps, { ...draft, clientId, title: 'Cotización con pedido' });`,
  );
  fixture = fixture.replace(
    `  const order = (id: string, folio: string, description: string): OrderRecord => ({`,
    `  const order = (id: string, folio: string, description: string, quoteId = orderQuote.id): OrderRecord => ({`,
  );
  fixture = fixture.replace(
    `    id, folio, quoteId: orderQuote.id, clientId: null, modelId: null, origin: 'propio', description, itemsCents: 52000, shippingCents: 0,`,
    `    id, folio, quoteId, clientId: null, modelId: null, origin: 'propio', description, itemsCents: 52000, shippingCents: 0,`,
  );
  fixture = fixture.replace(
    `  const orderData = { ...readOrders([]), orders: [order('other-order', 'D1-0001', 'Otro pedido'), order('target-order', 'D1-0002', 'Pedido seleccionado')] };`,
    `  const orderData = { ...readOrders([]), orders: [order('other-order', 'D1-0001', 'Otro pedido'), order('target-order', 'D1-0002', 'Pedido seleccionado', linkDraft.id)] };`,
  );
  fixture = fixture.replace(
    `  browser.lockFixture = () => setPhase('bloqueada');`,
    `  browser.lockFixture = () => setPhase('bloqueada');
  browser.pullQuotePatch = async (quoteId: string, patch: Record<string, unknown>) => {
    const existing = await store.getRecord('quote', quoteId);
    if (!existing) throw new Error('Cotización no encontrada: ' + quoteId);
    const nowIso = deps.now();
    const fields = {
      ...existing.fields,
      ...(existing.fields.shareDescription ? { shareDescription: existing.fields.shareDescription } : {}),
      shareDepositPercent: existing.fields.shareDepositPercent ?? 50,
      shareImage: existing.fields.shareImage ?? false,
      ...(existing.fields.sharePhotoKey ? { sharePhotoKey: existing.fields.sharePhotoKey } : new URL(location.href).searchParams.has('photo') ? { sharePhotoKey: '0123456789abcdef0123456789abcdef' } : {}),
      ...(patch.status === 'enviada' && !existing.fields.sentAt ? { sentAt: nowIso } : {}),
      ...(patch.status === 'aceptada' && !existing.fields.sentAt ? { sentAt: nowIso, acceptedAt: nowIso } : {}),
      ...patch,
    };
    await store.applyPullPage([{ ...existing, revision: existing.revision + 1, seq: existing.seq + 1, fields }], {});
    const quoteData = await loadQuotes(store);
    setData((current) => current && { ...current, quoteData });
  };
  browser.listPreviewQuotes = async () => (await loadQuotes(store)).quotes;`,
  );
  await writeFile(fixturePath, fixture);

  const sharePath = join(project, 'src/platform/share.ts');
  let share = await readFile(sharePath, 'utf8');
  share = share.replace(
    `export async function prepareQuoteImage(target: View, options?: { name: string }): Promise<PreparedQuoteImage | ShareProblem> {
  try {`,
    `export async function prepareQuoteImage(target: View, options?: { name: string }): Promise<PreparedQuoteImage | ShareProblem> {
  try {
    if ((typeof location !== 'undefined' && new URLSearchParams(location.search).has('failcapture')) || (globalThis as { __macaFailCapture?: boolean }).__macaFailCapture) throw new Error('capture disabled');`,
  );
  await writeFile(sharePath, share);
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
  page.setDefaultTimeout(9000);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.route(/^https?:/, (route) => route.request().url().startsWith(`${url}/`) ? route.continue() : route.abort());

  const tab = (name) => page.getByRole('tab', { name, exact: true });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const text = (name) => page.getByText(name, { exact: true }).filter({ visible: true });
  const title = (name) => page.getByRole('heading', { name, exact: true }).filter({ visible: true });
  const capture = async (name) => {
    if (!captureDir) return;
    await mkdir(captureDir, { recursive: true });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.screenshot({ path: join(captureDir, name + '.png'), animations: 'disabled' });
  };
  const focused = async (control) => {
    const node = await control.elementHandle();
    try {
      await page.waitForFunction((target) => target === document.activeElement, node, { timeout: 3500 });
    } finally {
      await node.dispose();
    }
  };

  // 1. Borrador con foto en 360x800 (variante A aprobada) y 320x560.
  await page.goto(url + '/?photo');
  await tab('Clientes').click();
  await page.getByRole('button', { name: /Florista ficticia/ }).click();
  await page.getByRole('button', { name: /Cotización de prueba/ }).click();
  await button('Ver la cotización para enviar').click();
  await text('Lista para enviar').waitFor();
  await text('Para Florista ficticia').waitFor();
  await page.getByLabel('Foto del ramo del catálogo').waitFor();
  await button('Enviar').waitFor();
  await page.waitForFunction(() => {
    const el = [...document.querySelectorAll('[role=button]')].find((b) => b.textContent === 'Enviar' || b.textContent === 'Enviar otra vez');
    return Boolean(el && el.getAttribute('aria-disabled') !== 'true' && !el.disabled);
  });
  const shareBox = await button('Enviar').boundingBox();
  const cardBox = await page.getByText('Anticipo para reservar: $260.00', { exact: true }).boundingBox();
  assert(shareBox && shareBox.height >= 48, 'Botón Enviar debe medir al menos 48 px');
  assert(cardBox && shareBox.y >= cardBox.y + cardBox.height, 'Enviar debe ir debajo de la tarjeta');
  await capture('vista-previa-borrador');

  await page.setViewportSize({ width: 320, height: 560 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 320), true);
  await page.waitForFunction(() => {
    const el = [...document.querySelectorAll('[role=button]')].find((b) => b.textContent === 'Enviar' || b.textContent === 'Enviar otra vez');
    return Boolean(el && el.getAttribute('aria-disabled') !== 'true' && !el.disabled);
  });
  await button('Enviar').scrollIntoViewIfNeeded();
  const shareBox320 = await button('Enviar').boundingBox();
  assert(shareBox320 && shareBox320.height >= 48 && shareBox320.width > 120);
  assert(shareBox320.y + shareBox320.height <= 560, 'Enviar debe ser alcanzable dentro de 320x560');
  await capture('vista-previa-320');
  await page.setViewportSize({ width: 360, height: 800 });
  await page.evaluate(() => {
    for (const d of document.querySelectorAll('div')) if (d.scrollTop > 0) d.scrollTop = 0;
  });

  // 2. Guardar como ramo nuevo en línea: Escape desde input y desde botón Cancelar devuelve foco al detonador.
  await button('Guardar como ramo nuevo').click();
  await page.getByRole('textbox', { name: 'Nombre del ramo nuevo' }).waitFor();
  await page.keyboard.press('Escape');
  await focused(button('Guardar como ramo nuevo'));

  await button('Guardar como ramo nuevo').click();
  await button('Cancelar').focus();
  await page.keyboard.press('Escape');
  await focused(button('Guardar como ramo nuevo'));

  // 3. Cambio concurrente cierra el panel abierto en línea y devuelve foco al BackBar (nunca body).
  await button('Guardar como ramo nuevo').click();
  await page.getByRole('textbox', { name: 'Nombre del ramo nuevo' }).waitFor();
  const quotes = await page.evaluate(() => globalThis.listPreviewQuotes());
  const draftQuote = quotes.find((q) => q.title === 'Cotización de prueba');
  assert(draftQuote, 'Debe existir la cotización de prueba');
  await page.evaluate((id) => globalThis.pullQuotePatch(id, { status: 'enviada', validUntil: '2099-12-31' }), draftQuote.id);
  await title('Por responder').waitFor();
  assert.equal(await page.getByRole('textbox', { name: 'Nombre del ramo nuevo' }).count(), 0);
  await focused(page.getByRole('button', { name: /^Regresar a / }));
  await page.waitForFunction(() => {
    const el = [...document.querySelectorAll('[role=button]')].find((b) => b.textContent === 'Enviar' || b.textContent === 'Enviar otra vez');
    return Boolean(el && el.getAttribute('aria-disabled') !== 'true' && !el.disabled);
  });
  await page.evaluate(() => {
    for (const d of document.querySelectorAll('div')) if (d.scrollTop > 0) d.scrollTop = 0;
  });
  await capture('vista-previa-enviada');

  // 4. Cancelar conserva su confirmación en el lugar y «No, volver» regresa foco. La respuesta no pregunta: ofrece
  // «Deshacer», que regresa a la espera sin escribir nada (#253).
  // P-37 (AG-370): «Cancelar cotización» waits in ⋮, and «No, volver» gives the focus back to ⋮.
  await button('Cancelar la cotización o regresarla a borrador').click();
  await button('Cancelar cotización').click();
  await button('No, volver').click();
  await focused(button('Cancelar la cotización o regresarla a borrador'));
  await page.waitForTimeout(450);
  await button('Ya aceptó').click();
  await title('Aceptada').waitFor();
  await button('Deshacer').click();
  await title('Por responder').waitFor();
  await focused(page.getByRole('button', { name: /^Regresar a / }));
  assert.equal((await page.evaluate(() => globalThis.listPreviewQuotes())).find((q) => q.id === draftQuote.id).status, 'enviada');

  // La socia cambió la cotización mientras la respuesta esperaba: vale el cambio de ella y se avisa.
  await button('No le interesó').click();
  await title('Rechazada').waitFor();
  await page.evaluate((id) => globalThis.pullQuotePatch(id, { status: 'cancelada', closedAt: '2026-12-03T12:00:00Z' }), draftQuote.id);
  await title('Cancelada').waitFor();
  await text('Tu socia cambió esta cotización. Revísala.').waitFor();

  // 5. Estado vencida: aceptar sin confirmación -> aceptada -> Apartar el pedido -> rechazada/cancelada.
  await page.evaluate((id) => globalThis.pullQuotePatch(id, { status: 'enviada', validUntil: '2026-01-01' }), draftQuote.id);
  await title('Vencida').waitFor();
  await button('Hacer otra versión').waitFor();
  assert.equal(await button('Enviar otra vez').count(), 0);
  await button('No le interesó').waitFor();
  await button('Ya aceptó').click();
  await title('Aceptada').waitFor();
  await button('Apartar el pedido').waitFor();
  await button('Deshacer').click();
  await title('Vencida').waitFor();

  // Cierre concurrente del panel de confirmación también devuelve foco al BackBar.
  await page.evaluate((id) => globalThis.pullQuotePatch(id, { status: 'enviada', validUntil: '2099-12-31' }), draftQuote.id);
  await title('Por responder').waitFor();
  await button('Cancelar la cotización o regresarla a borrador').click();
  await button('Cancelar cotización').click();
  await button('No, volver').waitFor();
  await page.evaluate((id) => globalThis.pullQuotePatch(id, { status: 'rechazada', closedAt: '2026-12-03T12:00:00Z' }), draftQuote.id);
  await title('Rechazada').waitFor();
  assert.equal(await button('No, volver').count(), 0);
  await focused(page.getByRole('button', { name: /^Regresar a / }));
  await button('Hacer otra versión').waitFor();
  assert.equal(await button('Enviar otra vez').count(), 0);

  await page.evaluate((id) => globalThis.pullQuotePatch(id, { status: 'cancelada', closedAt: '2026-12-03T12:00:00Z' }), draftQuote.id);
  await title('Cancelada').waitFor();
  await button('Hacer otra versión').waitFor();
  assert.equal(await button('Enviar otra vez').count(), 0);

  // 6. Regresar a lista del cliente y abrir «Cotización con pedido» ya aceptada -> Ver pedido D1-0002.
  await page.getByRole('button', { name: /^Regresar a / }).click();
  const linkedQuote = (await page.evaluate(() => globalThis.listPreviewQuotes())).find((q) => q.title === 'Cotización con pedido');
  await page.evaluate((id) => globalThis.pullQuotePatch(id, { status: 'aceptada', validUntil: '2099-12-31' }), linkedQuote.id);
  await page.getByRole('button', { name: /Cotización con pedido/ }).click();
  await title('Aceptada').waitFor();
  await button('Ver pedido D1-0002').waitFor();

  // 7. Fallo de captura PNG con foto y descripción larga mantiene exactamente la posición vertical de Enviar -> Enviar texto.
  await page.goto(url + '/?photo&longdesc&failcapture');
  await tab('Clientes').click();
  await page.getByRole('button', { name: /Florista ficticia/ }).click();
  await page.getByRole('button', { name: /Cotización de prueba/ }).click();
  await button('Ver la cotización para enviar').click();
  await text('No pude preparar la imagen.').waitFor();
  const textShareBtn = button('Enviar texto');
  await textShareBtn.waitFor();
  assert.equal(await textShareBtn.isDisabled(), false);
  const textShareBox = await textShareBtn.boundingBox();
  const errBox = await text('No pude preparar la imagen.').boundingBox();
  assert(textShareBox && textShareBox.height >= 48);
  assert(errBox && errBox.y >= textShareBox.y + textShareBox.height, 'El aviso de imagen debe quedar debajo de Enviar texto sin mover el botón');

  // Comparar que la posición vertical con captura normal (+ descripción larga) coincide exactamente con la del fallo PNG.
  await page.goto(url + '/?photo&longdesc');
  await tab('Clientes').click();
  await page.getByRole('button', { name: /Florista ficticia/ }).click();
  await page.getByRole('button', { name: /Cotización de prueba/ }).click();
  await button('Ver la cotización para enviar').click();
  await button('Enviar').waitFor();
  const normalLongBox = await button('Enviar').boundingBox();
  assert(normalLongBox && Math.abs(normalLongBox.y - textShareBox.y) <= 1, 'Enviar texto debe conservar el mismo sitio vertical que Enviar');

  // 8. Marcar con «Ya la mandé» desde borrador pasa a «Por responder» con «No la mandé».
  await button('Ya la mandé').click();
  await title('Por responder').waitFor();
  await text('Quedó por responder.').waitFor();
  await button('Cancelar la cotización o regresarla a borrador').waitFor();

  // 9. Texto al 200 % (#190, alternativa A): el total apila «Total», el precio y la vigencia; el precio crece hasta 1.2× y
  // queda en una línea dentro del dorado, también con un total de cinco cifras, en 320x560 y 360x800, sin palabras partidas.
  const totalGeometry = () => page.evaluate(() => {
    const own = (node, wanted) => [...node.childNodes].some((child) => child.nodeType === Node.TEXT_NODE && wanted(child.textContent));
    const label = [...document.querySelectorAll('div')].find((node) => own(node, (text) => text === 'Total') && node.getClientRects().length > 0);
    const total = label?.parentElement?.parentElement;
    const price = total && [...total.querySelectorAll('div')].find((node) => own(node, (text) => /^\$[\d,]+\.\d{2}$/.test(text)));
    const validity = total && [...total.querySelectorAll('div')].find((node) => own(node, (text) => text.startsWith('Válida hasta el ')));
    if (!label || !total || !price || !validity) throw new Error('Falta una pieza del total');
    const [labelBox, totalBox, priceBox, validityBox] = [label, total, price, validity].map((node) => node.getBoundingClientRect());
    return { label: labelBox, total: totalBox, price: priceBox, validity: validityBox, priceFont: parseFloat(getComputedStyle(price).fontSize) };
  });
  // Pone otro monto en el precio ya dibujado, mide si cabe en una línea dentro del dorado y deja el monto original.
  const priceFits = (amount) => page.evaluate((amount) => {
    const own = (node, wanted) => [...node.childNodes].some((child) => child.nodeType === Node.TEXT_NODE && wanted(child.textContent));
    const label = [...document.querySelectorAll('div')].find((node) => own(node, (text) => text === 'Total') && node.getClientRects().length > 0);
    const total = label.parentElement.parentElement;
    const price = [...total.querySelectorAll('div')].find((node) => own(node, (text) => /^\$[\d,]+\.\d{2}$/.test(text)));
    const textNode = [...price.childNodes].find((child) => child.nodeType === Node.TEXT_NODE);
    const original = textNode.textContent;
    textNode.textContent = amount;
    const box = price.getBoundingClientRect();
    const fits = box.right <= total.getBoundingClientRect().right + 0.5 && box.height <= parseFloat(getComputedStyle(price).fontSize) * 1.6;
    textNode.textContent = original;
    return { fits, width: Math.round(box.width) };
  }, amount);
  const openCard = async () => {
    await page.goto(url + '/?photo');
    await tab('Clientes').click();
    await page.getByRole('button', { name: /Florista ficticia/ }).click();
    await page.getByRole('button', { name: /Cotización de prueba/ }).click();
    await button('Ver la cotización para enviar').click();
    await page.getByLabel('Foto del ramo del catálogo').waitFor();
  };
  await openCard();
  const normalTotal = await totalGeometry();
  assert(normalTotal.validity.top < normalTotal.price.top && normalTotal.priceFont === 32,
    'Con el texto normal la vigencia sigue bajo «Total», antes del precio, y el precio mide 32 px');
  await setTextSize(page, 200);
  for (const viewport of [{ width: 320, height: 560 }, { width: 360, height: 800 }]) {
    await page.setViewportSize(viewport);
    await page.waitForFunction(() => {
      const nodes = [...document.querySelectorAll('div')];
      const label = nodes.find((node) => node.textContent === 'Total' && node.getClientRects().length > 0);
      const validity = nodes.find((node) => node.textContent.startsWith('Válida hasta el ') && node.childNodes.length === 1);
      return Boolean(label && validity && validity.getBoundingClientRect().top > label.getBoundingClientRect().bottom + 30);
    });
    const big = await totalGeometry();
    assert.equal(big.priceFont, 38.4, 'El precio crece solo hasta 1.2×');
    assert(big.label.bottom <= big.price.top + 0.5 && big.price.bottom <= big.validity.top + 0.5, '«Total», precio y vigencia van uno debajo de otro');
    assert(big.price.height >= big.priceFont && big.price.height <= big.priceFont * 1.6, 'El precio queda en una línea, con su interlineado topado');
    assert(big.price.right <= big.total.right + 0.5 && big.validity.right <= big.total.right + 0.5, 'El total no se sale del dorado');
    assert.deepEqual(await brokenWords(page), [], 'Ninguna palabra se parte al 200 % en ' + viewport.width + ' px');
    assert.equal(await page.evaluate((maxWidth) => document.documentElement.scrollWidth <= maxWidth, viewport.width), true);
    const fiveDigits = await priceFits('$99,999.99');
    assert(fiveDigits.fits, 'Un total de cinco cifras cabe en una línea dentro del dorado en ' + viewport.width + ' px (' + fiveDigits.width + ' px)');
    const sixDigits = await priceFits('$125,000.00');
    console.log((sixDigits.fits ? 'PASS' : 'WARN') + ' Señal: «$125,000.00» al 200 % en ' + viewport.width + ' px mide ' + sixDigits.width + ' px'
      + (sixDigits.fits ? ' y cabe en el dorado.' : ' y no cabe en el dorado.'));
    await page.getByText('Anticipo para reservar: $260.00', { exact: true }).scrollIntoViewIfNeeded();
    await capture('vista-previa-200-' + viewport.width);
  }
  await setTextSize(page, 100);
  await page.setViewportSize({ width: 360, height: 800 });

  assert.deepEqual(errors, []);
  console.log('PASS Vista previa al 200 % en Edge (#190): total apilado y precio en una línea en 320x560 y 360x800.');
  console.log('PASS Vista previa de cotización en Edge (#172): 360x800 y 320x560 sin desborde, posición idéntica en Enviar texto, Escape/No-volver/cierre concurrente con retorno de foco y los 6 estados verificados.');
} catch (error) {
  console.error('BODY:', await page?.locator('body').innerText().catch(() => ''));
  console.error('ERRORS:', errors);
  throw error;
} finally {
  try {
    await browser?.close();
    await server?.close();
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}
