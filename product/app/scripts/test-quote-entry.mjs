import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { brokenWords, setTextSize, textBox } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const captureDir = process.env.MACA_QUOTE_ENTRY_CAPTURE_DIR;
const photo = resolve(import.meta.dirname, '../../../docs/residencia/landing-archivo/assets/fotos/demo-rosas-pastel.webp');
const temp = await realpath(tmpdir());
const folder = await mkdtemp(join(temp, 'maca-quote-entry-'));

async function customize(project) {
  const fixturePath = join(project, 'scripts/fixtures/settings-routes.tsx');
  let fixture = await readFile(fixturePath, 'utf8');
  fixture = fixture.replace(
    `import { loadQuotes, openBouquetQuote, saveClient, saveDraft } from '../../src/quote/repository';`,
    `import { editDraft, loadQuotes, openBouquetQuote, saveClient, saveDraft } from '../../src/quote/repository';`,
  );
  fixture = fixture.replace(
    `  store, newId, now: () => '2026-11-30T00:00:00Z', author: 'florista-ficticia',`,
    `  store, newId, now: () => '2026-12-03T10:00:00Z', author: 'florista-ficticia',`,
  );
  fixture = fixture.replace(
    `  await saveModel(deps, null, {
    name: 'Ramo ficticio', description: '', variants: [], active: true, photoKey,
    recipe: [{ materialId: id, measure: 'unidad', qty: '2', alternatives: [] }],
  });`,
    `  if (!flags.has('empty-catalog')) {
    await saveModel(deps, null, {
      name: 'Ramo ficticio', description: '', variants: [], active: true, photoKey,
      recipe: [{ materialId: id, measure: 'unidad', qty: '2', alternatives: [] }],
    });
  }`,
  );
  fixture = fixture.replace(
    `  const draft = openBouquetQuote(catalog.models[0]!, catalog.materials, catalog.factors, null, false, catalog.pricing.mode);
  await saveDraft(deps, { ...draft, clientId, title: 'Cotización de prueba' });
  if (flags.has('promo')) {
    const promoQuote = (await loadQuotes(store)).quotes.find((quote) => quote.title === 'Cotización de prueba');
    if (promoQuote) await saveDraft(deps, { ...selectQuoteReference(draft, 'fiesta-promo'), id: promoQuote.id, clientId, title: 'Cotización de prueba' });
  }
  const orderQuote = await saveDraft(deps, { ...draft, title: 'Cotización de otro pedido' });`,
    `  let orderQuoteId = 'seed-quote';
  if (catalog.models[0]) {
    const draft = openBouquetQuote(catalog.models[0], catalog.materials, catalog.factors, null, false, catalog.pricing.mode);
    const q1 = await saveDraft(deps, flags.has('long-price') ? editDraft(draft, { clientId, title: 'Ramo de rosas rojas', finalPriceCents: 999999999999 }) : { ...draft, clientId, title: 'Ramo de rosas rojas' });
    const q1Rec = (await store.getRecord('quote', q1.id))!;
    await store.applyPullPage([{ ...q1Rec, revision: q1Rec.revision + 1, seq: q1Rec.seq + 1, fields: { ...q1Rec.fields, status: 'enviada', sentAt: '2026-12-03T10:00:00Z', validUntil: '2099-12-31', shareDepositPercent: 50, shareImage: false } }], {});
    const q2 = await saveDraft(deps, { ...draft, clientId, title: 'Girasoles de sol' });
    const q2Rec = (await store.getRecord('quote', q2.id))!;
    await store.applyPullPage([{ ...q2Rec, revision: q2Rec.revision + 1, seq: q2Rec.seq + 1, fields: { ...q2Rec.fields, status: 'enviada', sentAt: '2026-11-26T10:00:00Z', validUntil: '2026-01-01', shareDepositPercent: 50, shareImage: false } }], {});
    const q3 = await saveDraft(deps, { ...draft, clientId, title: 'Tulipanes de primavera' });
    const q3Rec = (await store.getRecord('quote', q3.id))!;
    await store.applyPullPage([{ ...q3Rec, revision: q3Rec.revision + 1, seq: q3Rec.seq + 1, fields: { ...q3Rec.fields, createdAt: '2026-12-01T10:00:00Z' } }], {});
    const q4 = await saveDraft(deps, { ...draft, clientId, title: 'Cuarta pendiente oculta' });
    const q4Rec = (await store.getRecord('quote', q4.id))!;
    await store.applyPullPage([{ ...q4Rec, revision: q4Rec.revision + 1, seq: q4Rec.seq + 1, fields: { ...q4Rec.fields, createdAt: '2026-11-24T10:00:00Z' } }], {});
    const q5 = await saveDraft(deps, { ...draft, clientId, title: 'Cotización ya aceptada' });
    const q5Rec = (await store.getRecord('quote', q5.id))!;
    await store.applyPullPage([{ ...q5Rec, revision: q5Rec.revision + 1, seq: q5Rec.seq + 1, fields: { ...q5Rec.fields, status: 'aceptada', sentAt: '2026-11-25T10:00:00Z', acceptedAt: '2026-11-25T11:00:00Z', validUntil: '2099-12-31', shareDepositPercent: 50, shareImage: false } }], {});
    orderQuoteId = q5.id;
  }`,
  );
  fixture = fixture.replace(
    `    id, folio, quoteId: orderQuote.id, clientId: null, modelId: null, origin: 'propio', description, itemsCents: 52000, shippingCents: 0,
    totalCents: 52000, state: 'confirmado', stateHistory: [], modality: 'recoleccion', deliveryDate: '2026-11-30', shiftId: null,
    deliveryTime: null, createdAt: deps.now(), createdBy: deps.author, pending: false, practice: false, lines: draft.lines,
    fields: {}, folioReview: false,`,
    `    id, folio, quoteId: orderQuoteId, clientId: null, modelId: null, origin: 'propio', description, itemsCents: 52000, shippingCents: 0,
    totalCents: 52000, state: 'confirmado', stateHistory: [], modality: 'recoleccion', deliveryDate: '2026-11-30', shiftId: null,
    deliveryTime: null, createdAt: deps.now(), createdBy: deps.author, pending: false, practice: false, lines: [],
    fields: {}, folioReview: false,`,
  );
  const apiStart = `  const api = {
    busy: false, report: null, web: null,
    ...data, phase, session: { ...session, dataScope }, message, setMessage, pending, ordersEnabled: true,`;
  assert(fixture.includes(apiStart), 'El fixture debe exponer la sesión y su taller para inyectar avisos.');
  fixture = fixture.replace(
    apiStart,
    `  const flags = new URL(location.href).searchParams;
  const activeSession = flags.has('needs-password') || flags.has('update-required')
    ? { ...session, linkedCode: 'TEST-12' }
    : flags.has('revoked')
      ? { ...session, linkedCode: null }
      : session;
  const report = flags.has('needs-password')
    ? { state: 'needs_password' }
    : flags.has('revoked')
      ? { state: 'revoked' }
      : flags.has('update-required')
        ? { state: 'update_required' }
        : null;
  const lockNote = flags.has('lock-note') ? 'No se pudo bloquear en este navegador.' : '';
  const wayParam = (flags.get('ways') || '').split(',').filter(Boolean);
  browser.__macaOpenedWays = [];
  browser.__macaWays = {
    ...(wayParam.includes('presupuesto') ? { presupuesto: () => { (browser.__macaOpenedWays as string[]).push('presupuesto'); } } : {}),
    ...(wayParam.includes('especial') ? { especial: () => { (browser.__macaOpenedWays as string[]).push('especial'); } } : {}),
  };
  const api = {
    busy: false, report: null, web: null,
    ...data, phase, session: { ...activeSession, dataScope }, report, lockNote, message, setMessage, pending, ordersEnabled: true,`,
  );
  await writeFile(fixturePath, fixture);

  const rootPath = join(project, 'src/shell/Root.tsx');
  let root = await readFile(rootPath, 'utf8');
  // Por presupuesto is live since #48 and Ramo especial since #49; this walkthrough measures the rows of each combination,
  // so the URL decides.
  const liveWays = 'availableWays={quoteWays}';
  assert(root.includes(liveWays), 'Root debe encender «Por presupuesto» y «Ramo especial» con availableWays.');
  root = root.replace(liveWays, '');
  root = root.replace(
    `{tab === 'cotizar' && <HomeScreen api={api}`,
    `{tab === 'cotizar' && <HomeScreen api={api} availableWays={(globalThis as { __macaWays?: Record<string, () => void> }).__macaWays}`,
  );
  await writeFile(rootPath, root);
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
  const capture = async (name) => {
    if (!captureDir) return;
    await mkdir(captureDir, { recursive: true });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.evaluate(() => (document.activeElement instanceof HTMLElement) && document.activeElement.blur());
    await page.screenshot({ path: join(captureDir, name + '.png'), animations: 'disabled' });
  };
  const waitLoadedPhotos = async () => {
    await page.waitForFunction(() => {
      const imgs = [...document.querySelectorAll('img')].filter((i) => i.offsetParent !== null);
      return imgs.length >= 3 && imgs.every((i) => i.complete && i.naturalWidth > 0);
    });
  };
  const imgSizesByLabel = async () => page.evaluate(() => {
    const out = {};
    for (const label of ['Desde un ramo', 'Por presupuesto', 'Ramo especial']) {
      const el = [...document.querySelectorAll('span,div')].find((n) => n.textContent === label);
      const row = el?.closest('[role=button]') || el?.parentElement;
      const img = row?.querySelector('img') || row?.parentElement?.querySelector('img');
      const rect = img?.getBoundingClientRect();
      const rowRect = (el?.closest('[role=button]') || el?.parentElement)?.getBoundingClientRect();
      out[label] = {
        imgW: Math.round(rect?.width ?? 0),
        imgH: Math.round(rect?.height ?? 0),
        rowH: Math.round(rowRect?.height ?? 0),
        interactive: Boolean(el?.closest('[role=button]')),
      };
    }
    return out;
  });

  // 1. Reposo en Cotizar A sin barra de marca (360x800 y 320x560).
  await page.goto(url + '/?photo');
  await text('¿Qué cotizamos hoy?').waitFor();
  assert.equal(await page.getByLabel(/MACA D'tallitos florales/).count(), 0, 'Cotizar no debe montar BrandBar');
  await waitLoadedPhotos();
  const sizesDefault = await imgSizesByLabel();
  assert.equal(sizesDefault['Desde un ramo'].imgW, 64);
  assert.equal(sizesDefault['Desde un ramo'].imgH, 64);
  assert.ok(sizesDefault['Desde un ramo'].rowH >= 84);
  assert.equal(sizesDefault['Desde un ramo'].interactive, true);
  assert.equal(sizesDefault['Por presupuesto'].imgW, 48);
  assert.equal(sizesDefault['Por presupuesto'].imgH, 48);
  assert.ok(sizesDefault['Por presupuesto'].rowH >= 48);
  assert.equal(sizesDefault['Por presupuesto'].interactive, false);
  assert.equal(sizesDefault['Ramo especial'].imgW, 48);
  assert.equal(sizesDefault['Ramo especial'].imgH, 48);
  assert.ok(sizesDefault['Ramo especial'].rowH >= 48);
  assert.equal(sizesDefault['Ramo especial'].interactive, false);

  await page.getByText('Por presupuesto', { exact: true }).click();
  assert.equal(await text('Por ahora puedes cotizar desde un ramo de tu catálogo.').count(), 0);
  await text('Pendientes').waitFor();
  await text('4').waitFor();
  await text('Ramo de rosas rojas').waitFor();
  await text('Girasoles de sol').waitFor();
  await text('Tulipanes de primavera').waitFor();
  assert.equal(await text('Cuarta pendiente oculta').count(), 0);
  const pendingRows = [];
  for (const [title, state] of [['Ramo de rosas rojas', 'Por responder'], ['Girasoles de sol', 'Vencida'], ['Tulipanes de primavera', 'Borrador']]) {
    const row = page.getByRole('button', { name: new RegExp('^' + title) });
    assert.ok((await row.innerText()).includes(state), `«${title}» debe decir «${state}»`);
    pendingRows.push((await row.boundingBox()).y);
  }
  assert.ok(pendingRows[0] < pendingRows[1] && pendingRows[1] < pendingRows[2], 'Pendientes va en orden: Por responder, Vencida, Borrador');
  const verTodas = page.getByRole('button', { name: 'Ver todas las cotizaciones' });
  await verTodas.waitFor();
  const verTodasBox = await verTodas.boundingBox();
  assert(verTodasBox && verTodasBox.height >= 48);
  for (const quoteRe of [/^Ramo de rosas rojas/, /^Girasoles de sol/, /^Tulipanes de primavera/]) {
    const qBox = await page.getByRole('button', { name: quoteRe }).boundingBox();
    assert(qBox && qBox.height >= 56, `Fila pendiente debe medir >= 56 px a 360 px`);
  }
  await capture('inicio-reposo');

  await page.setViewportSize({ width: 320, height: 560 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 320), true);
  const dateState320 = await text(' · Por responder · 3 de diciembre').boundingBox();
  const price320 = await page.getByText('$520.00', { exact: true }).first().boundingBox();
  assert(dateState320 && price320, 'Estado/fecha y precio deben tener geometría visible');
  assert(dateState320.width >= 100 && dateState320.x + dateState320.width <= 320, 'Estado y fecha deben permanecer completos dentro de 320 px');
  assert(
    dateState320.x + dateState320.width <= price320.x
      || dateState320.y >= price320.y + price320.height
      || price320.y >= dateState320.y + dateState320.height,
    'Estado/fecha y precio no deben solaparse a 320 px',
  );
  const ramoBox320 = await page.getByRole('button', { name: /^Desde un ramo/ }).boundingBox();
  assert(ramoBox320 && ramoBox320.height >= 84);
  for (const quoteRe of [/^Ramo de rosas rojas/, /^Girasoles de sol/, /^Tulipanes de primavera/]) {
    const qBox320 = await page.getByRole('button', { name: quoteRe }).boundingBox();
    assert(qBox320 && qBox320.height >= 56, `Fila pendiente debe medir >= 56 px a 320 px`);
  }
  await verTodas.scrollIntoViewIfNeeded();
  const verTodasBox320 = await verTodas.boundingBox();
  assert(verTodasBox320 && verTodasBox320.height >= 48);
  await page.evaluate(() => { for (const d of document.querySelectorAll('div')) if (d.scrollTop > 0) d.scrollTop = 0; });
  await capture('inicio-320');

  // Importe máximo admitido ($9,999,999,999.99) a 320 px no debe solapar ni recortar estado/fecha.
  await page.goto(url + '/?photo&long-price');
  await waitLoadedPhotos();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 320), true);
  const longMeta320 = await text(' · Por responder · 3 de diciembre').boundingBox();
  const longPrice320 = await page.getByText('$9,999,999,999.99', { exact: true }).first().boundingBox();
  assert(longMeta320 && longPrice320, 'Estado/fecha y precio largo deben ser visibles a 320 px');
  assert(longMeta320.width >= 100 && longMeta320.x + longMeta320.width <= 320, 'Estado y fecha completos con precio largo a 320 px');
  assert(
    longMeta320.x + longMeta320.width <= longPrice320.x
      || longMeta320.y >= longPrice320.y + longPrice320.height
      || longPrice320.y >= longMeta320.y + longMeta320.height,
    'Estado/fecha y precio largo no deben solaparse a 320 px',
  );
  await page.goto(url + '/?photo');
  await waitLoadedPhotos();
  await page.setViewportSize({ width: 360, height: 800 });

  // 2. Pendientes abre su cotización conservando estado y «Ver todas» abre el historial completo sin filtrar.
  await page.getByRole('button', { name: /Ramo de rosas rojas/ }).click();
  await page.getByRole('heading', { name: 'Por responder', exact: true }).waitFor();
  await button('Regresar a Cotizar').click();
  await verTodas.click();
  const allQuotes = button('Filtrar cotizaciones: Todas las cotizaciones');
  await allQuotes.waitFor();
  await text('Cotización ya aceptada').waitFor();
  await text('Cuarta pendiente oculta').waitFor();
  await allQuotes.click();
  await page.getByRole('radiogroup', { name: 'Estado de cotizaciones' })
    .getByRole('radio', { name: 'Por responder', exact: true }).click();
  await button('Filtrar cotizaciones: Por responder').waitFor();
  assert.equal(await text('Cotización ya aceptada').count(), 0);
  const historySearch = page.getByRole('searchbox', { name: 'Clienta o ramo' });
  await historySearch.fill('ya aceptada');
  await page.getByRole('button', { name: /^Cotización ya aceptada,/ }).click();
  await button('Ver pedido D1-0001').waitFor();
  await button('Regresar a Tus cotizaciones').click();
  await button('Filtrar cotizaciones: Por responder').waitFor();
  assert.equal(await historySearch.inputValue(), 'ya aceptada');
  await text('Cotización ya aceptada').waitFor();
  await button('Regresar a Cotizar').click();
  await verTodas.click();
  await allQuotes.waitFor();
  assert.equal(await historySearch.inputValue(), '');
  await text('Cotización ya aceptada').waitFor();
  await button('Regresar a Cotizar').click();
  await text('¿Qué cotizamos hoy?').waitFor();

  // 3. Pedidos y Catálogo abren directo en su contenido sin BrandBar.
  await tab('Pedidos').click();
  await button('Filtrar pedidos: Hoy').waitFor();
  assert.equal(await page.getByLabel(/MACA D'tallitos florales/).count(), 0, 'Pedidos no debe montar BrandBar');
  await capture('pedidos-sin-barra');

  await tab('Catálogo').click();
  await page.getByRole('tab', { name: 'Ramos' }).waitFor();
  assert.equal(await page.getByLabel(/MACA D'tallitos florales/).count(), 0, 'Catálogo no debe montar BrandBar');
  await capture('catalogo-sin-barra');

  // 4. Ajustes conserva alertas accionables de sesión (needs_password, revoked con linkedCode null, update_required) tras cambio de pestaña.
  for (const [flag, rowLabel] of [
    ['needs-password', 'Escribe otra vez tu contraseña'],
    ['revoked', 'Entra otra vez con tu cuenta'],
    ['update-required', 'Actualiza la app para seguir guardando'],
  ]) {
    // #174 (B-R2): no banner above the rows; the row «Guardado y avisos» says the state and opens its view (NUBE-174C).
    const row = button('Guardado y avisos. ' + rowLabel);
    await page.goto(url + '/?photo&' + flag);
    await tab('Ajustes').click();
    await row.waitFor();
    assert.equal(await page.getByText('Hay un aviso en «Cuenta».').count(), 0, 'sin banner de aviso');
    if (flag === 'needs-password') await capture('ajustes-aviso');
    await tab('Cotizar').click();
    await tab('Ajustes').click();
    await row.waitFor();
    await row.click();
    await page.getByRole('heading', { name: 'Guardado y avisos', exact: true }).waitFor();
    await button('Regresar a Ajustes').click();
  }

  // 5. Combinaciones de disponibilidad de Por presupuesto y Ramo especial a 360x800 y 320x560.
  for (const viewport of [{ width: 360, height: 800 }, { width: 320, height: 560 }]) {
    await page.setViewportSize(viewport);
    for (const [waysQuery, expected64] of [
      ['presupuesto', ['Desde un ramo', 'Por presupuesto']],
      ['especial', ['Desde un ramo', 'Ramo especial']],
      ['presupuesto,especial', ['Desde un ramo', 'Por presupuesto', 'Ramo especial']],
    ]) {
      await page.goto(url + '/?photo&ways=' + waysQuery);
      await waitLoadedPhotos();
      const sizes = await imgSizesByLabel();
      for (const label of ['Desde un ramo', 'Por presupuesto', 'Ramo especial']) {
        if (expected64.includes(label)) {
          assert.equal(sizes[label].imgW, 64, `${label} disponible debe usar foto de 64 px (${viewport.width}px)`);
          assert.equal(sizes[label].imgH, 64);
          assert.ok(sizes[label].rowH >= 84);
          assert.equal(sizes[label].interactive, true);
        } else {
          assert.equal(sizes[label].imgW, 48, `${label} en Muy pronto debe usar foto de 48 px (${viewport.width}px)`);
          assert.equal(sizes[label].imgH, 48);
          assert.ok(sizes[label].rowH >= 48);
          assert.equal(sizes[label].interactive, false);
        }
      }
      assert.equal(await page.evaluate((maxWidth) => document.documentElement.scrollWidth <= maxWidth, viewport.width), true);
    }
    await button('Por presupuesto').click();
    await button('Ramo especial').click();
    assert.deepEqual(await page.evaluate(() => globalThis.__macaOpenedWays), ['presupuesto', 'especial']);
  }
  await page.setViewportSize({ width: 360, height: 800 });

  // 6. Catálogo vacío y bloqueo de navegador siguen funcionando en Cotizar.
  await page.goto(url + '/?empty-catalog&lock-note');
  await text('No se pudo bloquear en este navegador.').waitFor();
  await text('Aún no hay ramos').waitFor();
  await page.getByRole('button', { name: 'Agregar mis ramos' }).click();
  await page.getByRole('tab', { name: 'Ramos' }).waitFor();
  // P-31 B: without an account the empty Ramos says where the workshop's catalog is.
  await text('Tu catálogo del taller está en tu cuenta').waitFor();

  // 7. Texto al 200 % (#190, alternativa A): cada forma pone la foto arriba y el título a todo el ancho, y las cinco
  // pestañas conservan icono y nombre en una línea, en 320x560 y 360x800, sin palabras partidas.
  const wayGeometry = () => page.evaluate(() => {
    const out = {};
    for (const label of ['Desde un ramo', 'Por presupuesto', 'Ramo especial']) {
      const el = [...document.querySelectorAll('div,span')].find((n) => n.textContent === label && [...n.childNodes].some((c) => c.nodeType === Node.TEXT_NODE) && n.getClientRects().length > 0);
      const row = el?.closest('[role=button]') || el?.parentElement;
      const img = row?.querySelector('img');
      if (!el || !row || !img) throw new Error('Falta la forma ' + label);
      const [title, photo, box] = [el, img, row].map((node) => node.getBoundingClientRect());
      out[label] = { title, photo, box, fontSize: parseFloat(getComputedStyle(el).fontSize), interactive: Boolean(el.closest('[role=button]')) };
    }
    return out;
  });
  const tabNames = ['Cotizar', 'Pedidos', 'Clientes', 'Catálogo', 'Ajustes'];
  for (const [query, opens] of [['', ['Desde un ramo']], ['&ways=presupuesto,especial', ['Desde un ramo', 'Por presupuesto', 'Ramo especial']]]) {
    await page.goto(url + '/?photo' + query);
    await waitLoadedPhotos();
    await setTextSize(page, 200);
    for (const viewport of [{ width: 320, height: 560 }, { width: 360, height: 800 }]) {
      await page.setViewportSize(viewport);
      await page.waitForFunction(() => {
        const el = [...document.querySelectorAll('div,span')].find((n) => n.textContent === 'Ramo especial' && [...n.childNodes].some((c) => c.nodeType === Node.TEXT_NODE) && n.getClientRects().length > 0);
        const img = (el?.closest('[role=button]') || el?.parentElement)?.querySelector('img');
        return Boolean(el && img && img.getBoundingClientRect().bottom <= el.getBoundingClientRect().top);
      });
      const ways = await wayGeometry();
      for (const [label, way] of Object.entries(ways)) {
        const open = opens.includes(label);
        assert.equal(way.interactive, open, label + ' abre solo si está disponible');
        assert.equal(Math.round(way.photo.width), open ? 64 : 48, label + ': conserva el tamaño de foto aprobado');
        assert.equal(way.fontSize, open ? 44 : 36, label + ': el título crece al 200 %');
        assert(way.photo.bottom <= way.title.top + 0.5, label + ': la foto va arriba del título');
        assert(Math.abs(way.title.left - way.photo.left) <= 1 && way.title.width >= way.box.width - 1, label + ': el título ocupa todo el ancho');
        assert(way.box.height >= (open ? 84 : 48), label + ': la forma conserva su objetivo');
      }
      for (const name of tabNames) {
        const tabBox = await tab(name).boundingBox();
        const label = await textBox(page, name);
        assert(tabBox && tabBox.height >= 48 && tabBox.width >= 48, name + ': la pestaña mide 48 px o más');
        assert(label && Math.abs(label.fontSize - 13.2) < 0.05, name + ': la etiqueta crece solo a 1.2×');
        assert(label.height <= label.fontSize * 1.6, name + ': la etiqueta queda en una línea');
        assert(label.x >= tabBox.x - 0.5 && label.x + label.width <= tabBox.x + tabBox.width + 0.5, name + ': la etiqueta cabe en su pestaña');
      }
      assert.deepEqual(await brokenWords(page), [], 'Ninguna palabra se parte al 200 % en ' + viewport.width + ' px');
      assert.equal(await page.evaluate((maxWidth) => document.documentElement.scrollWidth <= maxWidth, viewport.width), true);
      if (query === '') {
        await page.evaluate(() => { for (const d of document.querySelectorAll('div')) if (d.scrollTop > 0) d.scrollTop = 0; });
        await capture('inicio-200-' + viewport.width);
      }
    }
  }
  // Señal, no compuerta: al 130 % las formas siguen en fila (la A apila desde 150 %).
  await page.goto(url + '/?photo');
  await waitLoadedPhotos();
  await page.setViewportSize({ width: 320, height: 560 });
  await setTextSize(page, 130);
  const broken130 = await brokenWords(page);
  console.log(broken130.length ? 'WARN #190: al 130 % en 320 px se parten: ' + broken130.join(', ') : 'Al 130 % en 320 px ninguna palabra se parte.');
  await setTextSize(page, 100);
  await page.setViewportSize({ width: 360, height: 800 });

  assert.deepEqual(errors, []);
  console.log('PASS Inicio de Cotizar al 200 % en Edge (#190): formas apiladas y pestañas en una línea en 320x560 y 360x800.');
  console.log('PASS Inicio de Cotizar sin barra en Edge (#171): BrandBar retirado en Cotizar/Pedidos/Catálogo, 4 combinaciones 64/48 px verificadas, Pendientes y Ver todas sin filtros, alertas de Ajustes y catálogo vacío/bloqueo intactos.');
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
