import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, realpath, rm, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const captureDir = process.env.MACA_CATALOG_CAPTURE_DIR;
const demoDir = resolve(import.meta.dirname, '../../../landing/assets/fotos');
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

let server;
let browser;
try {
  server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'catalog-tabs', wrapper: 'CatalogFixture', customize }));
  const url = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: edge, headless: true });
  const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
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
  assert.equal(await ramosTab.getAttribute('aria-selected'), 'true');
  assert.equal(await insumosTab.getAttribute('aria-selected'), 'false');
  const ramosBox = await ramosTab.boundingBox();
  const insumosBox = await insumosTab.boundingBox();
  assert(ramosBox && ramosBox.height >= 48 && ramosBox.width >= 140);
  assert(insumosBox && insumosBox.height >= 48 && insumosBox.width >= 140);
  assert(insumosBox.x >= ramosBox.x + ramosBox.width - 2);
  assert((await button('Agregar un ramo').boundingBox())?.height >= 48);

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

  // Direct "+" on Insumos opens Nueva flor o insumo with photo controls
  await button('Agregar flor o insumo').click();
  await text('Nueva flor o insumo').waitFor();
  await button('Elegir de tus fotos').waitFor();
  await button('Regresar a Catálogo').click();
  assert.equal(await insumosTab.getAttribute('aria-selected'), 'true');

  // Direct "+" on Ramos opens new bouquet screen
  await ramosTab.click();
  await button('Agregar un ramo').click();
  await page.getByRole('textbox', { name: 'Nombre del ramo', exact: true }).waitFor();
  await button('Regresar a Catálogo').click();
  const exitWithoutSaving = button('Salir sin guardar');
  if (await exitWithoutSaving.count()) await exitWithoutSaving.click();
  assert.equal(await ramosTab.getAttribute('aria-selected'), 'true');

  // Search by synonym ("follaje" finds Eucalipto)
  const search = page.getByLabel('Buscar ramo, flor o insumo', { exact: true });
  await search.fill('follaje');
  await insumosTab.click();
  await text('Eucalipto').waitFor();
  await search.fill('');

  // Unavailable toggle reveals inactive supply ("Papel mate")
  await scrollList(page, 'catalog-panel-insumos', 9999);
  assert.equal(await text('Papel mate').count(), 0);
  const toggle = page.getByRole('switch', { name: 'Mostrar lo que no está disponible', exact: true }).filter({ visible: true }).first();
  await toggle.click();
  await text('Papel mate').waitFor();
  await toggle.click();

  // Excel import at the end of the grid
  await scrollList(page, 'catalog-panel-insumos', 9999);
  await page.getByRole('button', { name: 'Cargar desde Excel', exact: true }).filter({ visible: true }).first().click();
  await text('Cargar desde Excel').waitFor();
  await button('Regresar a Catálogo').click();

  // Open an existing supply card and return
  await scrollList(page, 'catalog-panel-insumos', 0);
  await page.getByRole('button', { name: /^Rosa pastel,/ }).first().click();
  await text('Rosa pastel').waitFor();
  await button('Regresar a Catálogo').click();

  // Responsive check at 320 x 560
  await page.setViewportSize({ width: 320, height: 560 });
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 320), true);
  await capture('catalogo-insumos-320');
  await ramosTab.click();
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 320), true);
  await capture('catalogo-ramos-320');

  assert.deepEqual(errors, []);
  console.log('PASS Catálogo B en Edge: 360×800 y 320×560, toque, teclado, scroll independiente, «+» de ambos lados, sinónimos, disponibilidad, fichas y Excel.');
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
