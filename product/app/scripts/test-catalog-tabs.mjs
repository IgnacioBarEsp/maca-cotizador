import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, realpath, rm, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { brokenWords, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const captureDir = process.env.MACA_CATALOG_CAPTURE_DIR;
const demoDir = resolve(import.meta.dirname, '../../../docs/residencia/landing-archivo/assets/fotos');
const demoFiles = [
  'demo-rosas-pastel.webp',
  'demo-girasoles.webp',
  'demo-tulipanes.webp',
  'demo-blanco-hortensia.webp',
  'demo-silvestres.webp',
  'demo-rosas-rojas.webp',
];
const temp = await realpath(tmpdir());
const folder = await mkdtemp(join(temp, 'maca-catalog-tabs-'));

async function customize(project) {
  for (const file of demoFiles) {
    await cp(join(demoDir, file), join(project, 'public', file));
  }
}

async function scrollList(page, panelTestId, top) {
  return page.evaluate(({ id, y }) => {
    const panel = document.querySelector(`[data-testid="${id}"]`);
    if (!panel) throw new Error(`Falta ${id}`);
    const scroller = [...panel.querySelectorAll('div')].find((el) => el.scrollHeight > el.clientHeight + 20);
    if (!scroller) throw new Error(`Sin contenedor desplazable en ${id}`);
    scroller.scrollTop = y;
    scroller.dispatchEvent(new Event('scroll', { bubbles: true }));
    return { scrollTop: scroller.scrollTop, scrollHeight: scroller.scrollHeight, clientHeight: scroller.clientHeight };
  }, { id: panelTestId, y: top });
}

async function readScrollTop(page, panelTestId) {
  return page.evaluate((id) => {
    const panel = document.querySelector(`[data-testid="${id}"]`);
    const scroller = panel ? [...panel.querySelectorAll('div')].find((el) => el.scrollHeight > el.clientHeight + 20) : null;
    return scroller ? scroller.scrollTop : -1;
  }, panelTestId);
}

async function waitForScroll(page, panelId, offset, width) {
  await page.waitForFunction(({ id, top, panelWidth }) => {
    const panel = document.querySelector(`[data-testid="${id}"]`);
    if (!panel || (panelWidth && panel.offsetWidth !== panelWidth)) return false;
    const list = [...panel.querySelectorAll('div')].find((el) => el.scrollHeight > el.clientHeight + 20);
    return Math.abs((list?.scrollTop ?? -1) - top) <= 4;
  }, { id: panelId, top: offset, panelWidth: width }, { timeout: 10000 });
}

async function swipe(page, panel, direction) {
  const box = await panel.boundingBox();
  assert(box && box.height > 0, 'El panel debe tener área para el gesto');
  const cdp = await page.context().newCDPSession(page);
  const y = Math.round(box.y + Math.min(box.height / 2, 100));
  const start = box.x + box.width * (direction === 'left' ? 0.88 : 0.12);
  const distance = box.width * (direction === 'left' ? -0.76 : 0.76);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: Math.round(start), y }] });
  try {
    for (let step = 1; step <= 12; step++) {
      const x = Math.round(start + distance * step / 12);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } finally {
    await cdp.detach();
  }
}

let server;
let browser;
try {
  server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'catalog-tabs', wrapper: 'CatalogFixture', customize }));
  const url = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: edge, headless: true });
  const page = await browser.newPage({ viewport: { width: 360, height: 800 }, hasTouch: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route(/^https?:/, (route) => route.request().url().startsWith(`${url}/`) ? route.continue() : route.abort());

  const tab = (name) => page.getByRole('tab', { name, exact: true });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const text = (name) => page.getByText(name, { exact: true }).filter({ visible: true });
  const capture = async (name) => {
    if (captureDir) await page.screenshot({ path: join(captureDir, name + '.png') });
  };
  if (captureDir) await mkdir(captureDir, { recursive: true });

  await page.goto(url);
  await tab('Catálogo').click();

  await page.getByRole('heading', { name: 'Catálogo', exact: true }).waitFor();
  const ramosTab = tab('Ramos');
  const insumosTab = tab('Insumos');
  const ramosPanel = page.getByTestId('catalog-panel-ramos');
  const insumosPanel = page.getByTestId('catalog-panel-insumos');
  const search = page.getByLabel('Buscar ramo, flor o insumo', { exact: true });
  const dotWidth = (index) => page.getByTestId('catalog-dots').locator(':scope > div').nth(index).evaluate((dot) => dot.offsetWidth);
  assert.equal(await page.getByText('Guardado solo aquí', { exact: false }).filter({ visible: true }).count(), 0);
  assert.equal(await ramosTab.getAttribute('aria-selected'), 'true');
  assert.equal(await insumosTab.getAttribute('aria-selected'), 'false');
  const ramosBox = await ramosTab.boundingBox();
  const insumosBox = await insumosTab.boundingBox();
  assert(ramosBox && ramosBox.height >= 48 && ramosBox.width >= 140);
  assert(insumosBox && insumosBox.height >= 48 && insumosBox.width >= 140);
  assert(insumosBox.x >= ramosBox.x + ramosBox.width - 2);
  assert((await button('Agregar un ramo').boundingBox())?.height >= 48);
  assert((await search.boundingBox())?.height >= 48, 'El buscador mide menos de 48 px');

  await text('Rosas pastel').waitFor();
  await text('Girasoles de campo').waitFor();
  await page.waitForTimeout(250);
  await capture('catalogo-ramos-360');

  // Scroll Ramos to a distinct position and verify bottom utilities are reachable
  const ramosMetrics = await scrollList(page, 'catalog-panel-ramos', 260);
  assert(ramosMetrics.scrollTop >= 200, `Ramos scrollTop esperado >= 200, fue ${ramosMetrics.scrollTop}`);

  // Switch to Insumos by tap
  await insumosTab.click();
  assert.equal(await insumosTab.getAttribute('aria-selected'), 'true');
  assert.equal(await ramosTab.getAttribute('aria-selected'), 'false');
  await button('Agregar flor o insumo').waitFor();
  await text('Rosa pastel').waitFor();
  await text('Eucalipto').waitFor();
  await page.waitForTimeout(250);
  await capture('catalogo-insumos-360');

  // Scroll Insumos to bottom so Excel and availability switch are visible
  const insumosMetrics = await scrollList(page, 'catalog-panel-insumos', 9999);
  assert(insumosMetrics.scrollTop >= 200, `Insumos scrollTop esperado >= 200, fue ${insumosMetrics.scrollTop}`);
  await page.waitForTimeout(200);
  await capture('catalogo-insumos-pie-360');

  // Switch back to Ramos via keyboard ArrowLeft and verify preserved scroll position
  await insumosTab.focus();
  await page.keyboard.press('ArrowLeft');
  assert.equal(await ramosTab.getAttribute('aria-selected'), 'true');
  const ramosAfterBack = await readScrollTop(page, 'catalog-panel-ramos');
  assert(Math.abs(ramosAfterBack - ramosMetrics.scrollTop) <= 4, `Ramos perdió scroll: antes=${ramosMetrics.scrollTop}, después=${ramosAfterBack}`);

  // Switch back to Insumos via keyboard ArrowRight and verify preserved scroll position
  await ramosTab.focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await insumosTab.getAttribute('aria-selected'), 'true');
  const insumosAfterBack = await readScrollTop(page, 'catalog-panel-insumos');
  assert(Math.abs(insumosAfterBack - insumosMetrics.scrollTop) <= 4, `Insumos perdió scroll: antes=${insumosMetrics.scrollTop}, después=${insumosAfterBack}`);

  // Real touch input drives the browser scroll, snap, selected tab, dots and direct add.
  await swipe(page, insumosPanel, 'right');
  await page.waitForFunction(() => document.querySelector('[role="tab"][aria-label="Ramos"]')?.getAttribute('aria-selected') === 'true');
  await button('Agregar un ramo').waitFor();
  assert(await dotWidth(0) > await dotWidth(1));
  await swipe(page, ramosPanel, 'left');
  await page.waitForFunction(() => document.querySelector('[role="tab"][aria-label="Insumos"]')?.getAttribute('aria-selected') === 'true');
  await button('Agregar flor o insumo').waitFor();
  assert(await dotWidth(1) > await dotWidth(0));

  for (const [active, inactive, panelId] of [
    [ramosTab, insumosPanel, 'catalog-panel-ramos'],
    [insumosTab, ramosPanel, 'catalog-panel-insumos'],
  ]) {
    await active.click();
    assert.equal(await inactive.getAttribute('inert'), '');
    await scrollList(page, panelId, 0);
    await search.focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.locator(':focus').evaluate((node) => node.closest('[data-testid]')?.dataset.testid), panelId);
    await page.keyboard.press('Shift+Tab');
    assert.equal(await search.evaluate((node) => node === document.activeElement), true);
  }

  // Direct "+" opens a clean supply sheet in place (round 3, fin-A8): the name and price to write, Por pieza, Tallos,
  // Flor and profit on. Its photo is the button, with a camera in the corner (#120, photo round 2, alternative A).
  await button('Agregar flor o insumo').click();
  await page.getByRole('textbox', { name: 'Nombre', exact: true }).waitFor();
  for (const name of ['Compra, Por pieza', 'Unidad en la receta, Tallos', 'Tipo, Flor', 'Precio de temporada, Opcional', 'Más detalles']) {
    const box = await button(name).boundingBox();
    assert(box && box.height >= 48, `«${name}» mide menos de 48 px`);
  }
  assert.equal(await button('Guardar insumo').count(), 1);
  if (captureDir) await page.screenshot({ path: join(captureDir, 'insumo-alta-360.png') });
  assert.equal(await button('Elegir de tus fotos').count(), 0);
  const photo = button('Agregar una foto');
  const photoBox = await photo.boundingBox();
  assert(photoBox && photoBox.height >= 172, 'la foto que se toca mide menos de 172 px');
  // Tapping the photo veils the screen and the house window grows from the camera, anchored just under it.
  await photo.click();
  await button('Elegir de tus fotos').waitFor();
  await page.waitForTimeout(300);
  for (const name of ['Tomar foto', 'Elegir de tus fotos']) {
    const box = await button(name).boundingBox();
    assert(box && box.height >= 48, `«${name}» mide menos de 48 px`);
  }
  assert.equal(await button('Quitar la foto').count(), 0);
  const take = await button('Tomar foto').boundingBox();
  const photoBottom = photoBox.y + photoBox.height;
  const cameraRight = photoBox.x + photoBox.width - 10;
  assert(Math.abs(take.y - photoBottom) <= 8, `la ventana no sale debajo de la cámara (${take.y} frente a ${photoBottom})`);
  assert(Math.abs(take.x + take.width - (cameraRight - 16)) <= 4, 'la ventana no se alinea con la cámara');
  if (captureDir) await page.screenshot({ path: join(captureDir, 'insumo-foto-opciones-360.png') });
  // Tapping outside closes it and gives the focus back to the photo.
  await page.mouse.click(20, 760);
  await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Agregar una foto');
  assert.equal(await button('Elegir de tus fotos').count(), 0);
  // «Compra» opens its two options under the row; «Por paquete» adds «Cuántos trae» with 10 and keeps Tallos (fin-A9).
  await button('Compra, Por pieza').click();
  await page.getByRole('radio', { name: 'Por paquete', exact: true }).click();
  await button('Cuántos trae, 10').waitFor();
  await button('Unidad en la receta, Tallos').waitFor();
  if (captureDir) await page.screenshot({ path: join(captureDir, 'insumo-alta-paquete-360.png') });
  // Leaving with changes asks first, and discarding goes back to Insumos (fin-A7).
  await button('Regresar a Catálogo').click();
  await page.getByRole('dialog', { name: '¿Salir sin guardar los cambios?' }).waitFor();
  await button('Descartar cambios').click();
  await page.getByRole('heading', { name: 'Catálogo', exact: true }).waitFor();
  // Past the pager's 100 ms settle: the hidden pager's reset to offset 0 must not have switched to Ramos.
  await page.waitForTimeout(250);
  assert.equal(await insumosTab.getAttribute('aria-selected'), 'true');

  // Direct "+" on Ramos opens new bouquet screen
  await ramosTab.click();
  await button('Agregar un ramo').click();
  await page.getByRole('textbox', { name: 'Nombre del ramo', exact: true }).waitFor();
  // #168: on a new bouquet the first Back closes the open name field, the next one leaves (asking first if dirty).
  const exitWithoutSaving = button('Descartar cambios');
  for (let attempt = 0; attempt < 3 && !(await ramosTab.isVisible()); attempt += 1) {
    if (await exitWithoutSaving.isVisible()) await exitWithoutSaving.click();
    else await button('Regresar a Catálogo').click();
    await page.waitForTimeout(200);
  }
  await ramosTab.waitFor();
  assert.equal(await ramosTab.getAttribute('aria-selected'), 'true');

  // Search by synonym ("follaje" finds Eucalipto)
  await search.fill('follaje');
  await insumosTab.click();
  await text('Eucalipto').waitFor();
  await search.fill('');

  // #204: the supply sheet confirms deleting and leaving with the house window of the bouquet sheet.
  await page.getByRole('button', { name: /^Eucalipto,/ }).first().click();
  await button('Más detalles').click();
  const deleteSupply = button('Borrar');
  await deleteSupply.waitFor();
  const deleteSupplyBox = await deleteSupply.boundingBox();
  await deleteSupply.click();
  const deleteSupplyWindow = page.getByRole('dialog', { name: '¿Borrar «Eucalipto»?' });
  await deleteSupplyWindow.waitFor();
  await button('Sí, borrar «Eucalipto»').waitFor();
  await button('Dejar de ofrecer').waitFor();
  const deleteSupplyWindowBox = await deleteSupplyWindow.boundingBox();
  assert(deleteSupplyWindowBox.y + deleteSupplyWindowBox.height <= deleteSupplyBox.y + 1, 'la ventana abre arriba de «Borrar»');
  for (const row of await deleteSupplyWindow.getByRole('button').all()) assert((await row.boundingBox())?.height >= 48);
  await page.waitForTimeout(300);
  await capture('insumo-borrar-360');
  await page.keyboard.press('Escape');
  await deleteSupplyWindow.waitFor({ state: 'detached' });
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Borrar');
  await deleteSupply.click();
  await deleteSupplyWindow.waitFor();
  await page.mouse.click(180, deleteSupplyWindowBox.y > 80 ? 12 : 788);
  await deleteSupplyWindow.waitFor({ state: 'detached' });
  await text('Eucalipto').waitFor();
  const profit = page.getByRole('switch', { name: 'Se cobra con ganancia', exact: true });
  await profit.click();
  // D1 (#204, revisión m10): con cambios sin guardar, «Dejar de ofrecer» solo apaga el interruptor y no se pierde nada.
  const profitEdited = await profit.getAttribute('aria-checked');
  await deleteSupply.click();
  await deleteSupplyWindow.waitFor();
  await button('Dejar de ofrecer').click();
  await deleteSupplyWindow.waitFor({ state: 'detached' });
  assert.equal(await page.getByRole('switch', { name: 'Disponible para ramos nuevos', exact: true }).getAttribute('aria-checked'), 'false');
  assert.equal(await profit.getAttribute('aria-checked'), profitEdited);
  await text('Eucalipto').waitFor();
  const backToCatalog = button('Regresar a Catálogo');
  const backToCatalogBox = await backToCatalog.boundingBox();
  await backToCatalog.click();
  const leaveSupplyWindow = page.getByRole('dialog', { name: '¿Salir sin guardar los cambios?' });
  await leaveSupplyWindow.waitFor();
  const leaveSupplyBox = await leaveSupplyWindow.boundingBox();
  assert(leaveSupplyBox.y >= backToCatalogBox.y + backToCatalogBox.height - 1, 'la ventana abre bajo «‹ Catálogo»');
  assert(Math.abs(leaveSupplyBox.x - backToCatalogBox.x) <= 1, 'la ventana se alinea con «‹ Catálogo»');
  await page.waitForTimeout(300);
  await capture('insumo-salir-360');
  await page.keyboard.press('Escape');
  await leaveSupplyWindow.waitFor({ state: 'detached' });
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Regresar a Catálogo');
  await backToCatalog.click();
  await button('Seguir editando').click();
  await leaveSupplyWindow.waitFor({ state: 'detached' });
  await backToCatalog.click();
  await button('Descartar cambios').click();
  await page.getByRole('heading', { name: 'Catálogo', exact: true }).waitFor();

  // Unavailable toggle reveals inactive supply ("Papel mate")
  await scrollList(page, 'catalog-panel-insumos', 9999);
  assert.equal(await text('Papel mate').count(), 0);
  const toggle = page.getByRole('switch', { name: 'Mostrar lo que no está disponible', exact: true }).filter({ visible: true }).first();
  assert((await toggle.boundingBox())?.height >= 48, 'El interruptor de disponibilidad mide menos de 48 px');
  await toggle.click();
  await text('Papel mate').waitFor();
  await toggle.click();

  // Excel import at the end of the grid
  await scrollList(page, 'catalog-panel-insumos', 9999);
  const excel = page.getByRole('button', { name: 'Cargar desde Excel', exact: true }).filter({ visible: true }).first();
  assert((await excel.boundingBox())?.height >= 48, '«Cargar desde Excel» mide menos de 48 px');
  await excel.click();
  await text('Cargar desde Excel').waitFor();
  await button('Regresar a Catálogo').click();

  // Return from a supply file at a nonzero offset, on the same tab. Zero is a real price.
  const pellon = button('Pellón, $0.00');
  await scrollList(page, 'catalog-panel-insumos', 400);
  await pellon.scrollIntoViewIfNeeded();
  const beforeFile = await readScrollTop(page, 'catalog-panel-insumos');
  assert(beforeFile >= 200, `La ficha debe abrirse desde una posición desplazada: ${beforeFile}`);
  await pellon.click();
  await text('Pellón').waitFor();
  await button('Regresar a Catálogo').click();
  assert.equal(await insumosTab.getAttribute('aria-selected'), 'true');
  await waitForScroll(page, 'catalog-panel-insumos', beforeFile);

  // A bouquet with a photo uses the same camera and window, now with «Quitar la foto», and Escape closes it.
  await ramosTab.click();
  await scrollList(page, 'catalog-panel-ramos', 0);
  await page.getByRole('button', { name: /^Rosas pastel/ }).first().click();
  await button('Cambiar la foto').click();
  await button('Quitar la foto').waitFor();
  await page.waitForTimeout(300);
  for (const name of ['Tomar foto', 'Elegir de tus fotos', 'Quitar la foto']) {
    const box = await button(name).boundingBox();
    assert(box && box.height >= 48, `«${name}» del ramo mide menos de 48 px`);
  }
  if (captureDir) await page.screenshot({ path: join(captureDir, 'ramo-foto-opciones-360.png') });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Cambiar la foto');
  assert.equal(await button('Quitar la foto').count(), 0);
  await button('Regresar a Catálogo').click();
  await insumosTab.click();

  // Both sides keep their scroll offset after changing from two to three columns and back.
  await ramosTab.click();
  const ramosBeforeResize = (await scrollList(page, 'catalog-panel-ramos', 102)).scrollTop;
  await insumosTab.click();
  const insumosBeforeResize = (await scrollList(page, 'catalog-panel-insumos', 123)).scrollTop;
  for (const width of [620, 360]) {
    await page.setViewportSize({ width, height: 800 });
    await waitForScroll(page, 'catalog-panel-insumos', insumosBeforeResize, width);
    assert.equal(await insumosTab.getAttribute('aria-selected'), 'true');
    await ramosTab.click();
    await waitForScroll(page, 'catalog-panel-ramos', ramosBeforeResize, width);
    await insumosTab.click();
  }

  // Responsive check at 320 x 560
  await scrollList(page, 'catalog-panel-insumos', 0);
  await page.setViewportSize({ width: 320, height: 560 });
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 320), true);
  await capture('catalogo-insumos-320');
  await ramosTab.click();
  await scrollList(page, 'catalog-panel-ramos', 0);
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 320), true);
  await capture('catalogo-ramos-320');

  // Resize text only, as with a 200% browser font preference, at both mobile viewport sizes.
  await setTextSize(page, 200);
  for (const viewport of [{ width: 320, height: 560 }, { width: 360, height: 800 }]) {
    await page.setViewportSize(viewport);
    for (const [label, id, addName, card] of [
      ['Ramos', 'ramos', 'Agregar un ramo', 'Rosas pastel'],
      ['Insumos', 'insumos', 'Agregar flor o insumo', 'Rosa pastel'],
    ]) {
      await tab(label).click();
      const title = page.getByRole('heading', { name: 'Catálogo', exact: true });
      const titleBox = await title.boundingBox();
      const addBox = await button(addName).boundingBox();
      const labelBox = await tab(label).getByText(label, { exact: true }).boundingBox();
      const barBox = await page.getByTestId(`catalog-tab-bar-${id}`).boundingBox();
      const panel = page.getByTestId(`catalog-panel-${id}`);
      await page.waitForFunction(({ id, name, width }) => {
        const panel = document.querySelector(`[data-testid="catalog-panel-${id}"]`);
        const card = [...panel.querySelectorAll('[role="button"]')].find((node) => node.getAttribute('aria-label')?.startsWith(name));
        return card?.getBoundingClientRect().width >= width - 42;
      }, { id, name: card, width: viewport.width });
      if (captureDir && id === 'ramos') {
        await scrollList(page, 'catalog-panel-ramos', 0);
        await page.waitForTimeout(200);
        await page.screenshot({ path: join(captureDir, `catalogo-200-${viewport.width}.png`) });
      }
      // The title grows at most to 1.3× (36.4 px), so it stays on one line beside «+» even at 320 px (#190, #256).
      assert.equal(await title.evaluate((node) => getComputedStyle(node).fontSize), '36.4px');
      assert(titleBox.height <= 50, `«Catálogo» debe quedar en una línea: ${titleBox.height}px`);
      assert.deepEqual(await brokenWords(page, '[role="heading"]'), []);
      assert.equal(await tab(label).getByText(label, { exact: true }).evaluate((node) => getComputedStyle(node).fontSize), '28px');
      assert.equal(await search.evaluate((node) => getComputedStyle(node).fontSize), '30px');
      assert(titleBox.x + titleBox.width <= addBox.x && addBox.x + addBox.width <= viewport.width && addBox.width >= 48);
      assert(labelBox.y + labelBox.height <= barBox.y, `El subrayado pisa ${label}`);
      const gridShare = (await panel.boundingBox()).height / viewport.height;
      console.log(`Cuadrícula de ${label} en ${viewport.width}×${viewport.height} al 200 %: ${Math.round(gridShare * 100)} %.`);
      assert(gridShare >= 0.45, `La cuadrícula de ${label} perdió su área útil en ${viewport.width}×${viewport.height}`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await scrollList(page, `catalog-panel-${id}`, 9999);
      await button('Cargar desde Excel').click();
      await button('Regresar a Catálogo').click();
    }
  }

  assert.deepEqual(errors, []);
  console.log('PASS Catálogo B en Edge: gesto táctil, foco, vuelta de ficha, cambio de columnas, altas, búsqueda, Excel y texto al 200 % en 360×800 y 320×560.');
} finally {
  try {
    await browser?.close();
    if (server) await new Promise((done) => server.close(done));
  } finally {
    const actual = await realpath(folder);
    assert.equal(dirname(actual), temp);
    assert.match(basename(actual), /^maca-catalog-tabs-/);
    await unlink(join(actual, 'product', 'app', 'node_modules')).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    await rm(actual, { recursive: true, force: true });
  }
}
