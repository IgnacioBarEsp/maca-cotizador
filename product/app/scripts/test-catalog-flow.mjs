// P-04 (#245): walkthrough of F-11 «Catálogo» and F-11b «Cotizar desde la ficha del ramo» in Edge. It counts the taps
// of the usual case (load a CSV and see what entered) and the long one (plus add by hand the row that stayed out and
// quote a bouquet from the catalog), checks «Nuevo», «Deshacer», «Agregar» and «Guardar y cotizar», and the screens at
// 360 × 800 and at 320 with the text at 200 %. Fictitious data only: the catalog-tabs fixture and a generated CSV.
import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { brokenWords, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

// The file name never splits at its hyphen (review Minor 4): «de», a no-break space and a WORD JOINER after the hyphen.
// At 320 px with the text at 200 % «precios-diciembre.csv» is wider than the whole line (~315 px of 272), so the browser
// must cut it; at 360 px it stays whole (asserted in the usual case). Only that word is excused, and only here.
const brokenExceptFileName = async (page, selector) => (await brokenWords(page, selector)).filter((word) => !word.startsWith('precios-'));
const HEADLINE = /^Cargaste 11 de\s?precios-\u2060?diciembre\.csv$/u;

const captureDir = process.env.MACA_CATALOG_FLOW_CAPTURE_DIR;
const { chromium } = await import(process.env.MACA_PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.MACA_PLAYWRIGHT_MODULE)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const demoDir = resolve(import.meta.dirname, '../../../docs/residencia/landing-archivo/assets/fotos');
const demoFiles = ['demo-rosas-pastel.webp', 'demo-girasoles.webp', 'demo-tulipanes.webp', 'demo-blanco-hortensia.webp', 'demo-silvestres.webp', 'demo-rosas-rojas.webp'];

// 12 fictitious rows; Gerbera has no price, so 11 load and 1 stays out.
const CSV = [
  'nombre,tipo,unidad,precio_paquete,unidades_por_paquete',
  'Rosa blanca,flor,tallo,475,25',
  'Clavel rojo,flor,tallo,160,20',
  'Gypsophila,flor,manojo,95,1',
  'Tulipán rosa,flor,tallo,380,10',
  'Ruscus,follaje,manojo,45,1',
  'Pitosporum,follaje,manojo,55,1',
  'Hortensia azul,flor,tallo,70,1',
  'Listón crudo,insumo,metro,8,1',
  'Lisianthus blanco,flor,tallo,240,10',
  'Alstroemeria,flor,tallo,180,10',
  'Papel kraft,insumo,pliego,6,1',
  'Gerbera,flor,tallo,,1',
].join('\n') + '\n';
const FILE = { name: 'precios-diciembre.csv', mimeType: 'text/csv', buffer: Buffer.from(CSV, 'utf8') };

test('F-11 Catálogo y F-11b (P-04) en Edge', { timeout: 300_000 }, async (suite) => {
  const folder = await mkdtemp(join(await realpath(tmpdir()), 'maca-catalog-flow-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, {
      fixture: 'catalog-tabs', wrapper: 'CatalogFixture',
      customize: async (project) => { for (const file of demoFiles) await cp(join(demoDir, file), join(project, 'public', file)); },
    }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(10000);
    const url = 'http://127.0.0.1:' + server.address().port;
    await page.route(/^https?:/, (route) => route.request().url().startsWith(url + '/') ? route.continue() : route.abort());
    const errors = [];
    const warnings = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
      if (message.type() === 'warning') warnings.push(message.text());
    });
    const tab = (name) => page.getByRole('tab', { name, exact: true });
    const button = (name) => page.getByRole('button', { name, exact: true }).filter({ visible: true });
    const text = (value) => page.getByText(value, { exact: true }).filter({ visible: true });
    const counts = {};
    let taps = 0;
    const tap = async (control) => { taps += 1; await control.click(); };
    const write = async (control, value) => { taps += 1; await control.fill(value); };
    const target = async (control) => {
      const box = await control.boundingBox();
      assert.ok(box && box.width >= 44 && box.height >= 44, JSON.stringify(box));
    };
    const noSideScroll = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    const capture = async (name) => {
      if (!captureDir) return;
      await mkdir(captureDir, { recursive: true });
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await page.waitForTimeout(150);
      await page.screenshot({ path: join(captureDir, name + '.png'), animations: 'disabled' });
    };
    const enter = async () => {
      await page.goto(url);
      await tab('Catálogo').click();
      await page.getByRole('heading', { name: 'Catálogo', exact: true }).waitFor();
      await text('Rosas pastel').waitFor();
      taps = 0;
    };
    // «Cargar desde Excel» opens the system picker inside the tap; choosing the file counts as one more tap. P-54: it lives
    // at the end of Insumos (prototype p6-insumos), so the florist first touches «Insumos».
    const load = async () => {
      await tap(tab('Insumos'));
      const excel = page.getByTestId('catalog-panel-insumos').getByRole('button', { name: 'Cargar desde Excel', exact: true });
      await excel.scrollIntoViewIfNeeded();
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'), tap(excel)]);
      taps += 1;
      await chooser.setFiles(FILE);
      await page.getByRole('heading', { name: '11 flores e insumos' }).waitFor();
    };

    await suite.test('caso usual: cargar el CSV en una pantalla y ver lo nuevo primero', async () => {
      await enter();
      await capture('p04-inicio');
      await load();
      // One screen, one decision: the plan, the row that stays out with its name and reason, and the only button.
      assert.equal(await page.getByRole('heading', { name: 'Cargar desde Excel' }).count(), 1);
      await text('precios-diciembre.csv').waitFor();
      await text('listos para cargar · 1 fila por corregir').waitFor();
      await text('Gerbera').waitFor();
      await text('Fila 13: falta el precio.').waitFor();
      await text('$475.00 × 25 tallos').waitFor();
      const loadButton = button('Cargar 11 flores e insumos');
      const box = await loadButton.boundingBox();
      assert.ok(box && box.y + box.height <= 800 && box.height >= 48, JSON.stringify(box));
      for (const control of [loadButton, button('Cambiar precios-diciembre.csv')]) await target(control);
      await noSideScroll();
      await capture('p04-carga');
      await tap(loadButton);
      await page.getByRole('tab', { name: 'Insumos', exact: true, selected: true }).waitFor();
      await text(HEADLINE).waitFor();
      await text('Gerbera quedó fuera: falta el precio.').waitFor();
      const cards = page.getByTestId('catalog-panel-insumos').getByRole('button', { name: /, Nuevo, / });
      assert.equal(await cards.count() >= 4, true);
      const first = await page.getByTestId('catalog-panel-insumos').getByRole('button', { name: /^Rosa blanca, Nuevo, \$19\.00 cada tallo, / }).boundingBox();
      const old = await page.getByTestId('catalog-panel-insumos').getByRole('button', { name: /^Eucalipto, / }).boundingBox().catch(() => null);
      assert.ok(first && (!old || old.y > first.y), 'Lo nuevo va primero');
      for (const control of [button('Deshacer la carga de precios-diciembre.csv'), button('Agregar Gerbera')]) await target(control);
      await noSideScroll();
      assert.deepEqual(await brokenWords(page, '[data-testid="catalog-panel-insumos"]'), [], 'El nombre del archivo no se parte a 360 px');
      await capture('p04-cargado');
      counts.usual = taps;
      assert.equal(taps, 4);
    });

    await suite.test('caso largo: agregar la fila que quedó fuera y cotizar un ramo desde su ficha', async () => {
      // Continues the usual case.
      await tap(button('Agregar Gerbera'));
      // P-54: the supply sheet opens with the name written and the focus on the package price.
      const price = page.getByRole('textbox', { name: 'Precio del paquete', exact: true });
      await price.waitFor();
      assert.equal(await page.getByRole('textbox', { name: 'Nombre del insumo', exact: true }).inputValue(), 'Gerbera');
      await page.waitForFunction(() => document.activeElement?.tagName === 'INPUT');
      assert.equal(await price.evaluate((node) => node === document.activeElement), true, 'el foco va al precio');
      await capture('p04-agregar');
      await write(price, '120');
      await tap(button('Guardar insumo'));
      await page.getByText(/^Se guardó/).first().waitFor();
      assert.equal(await text('Gerbera quedó fuera: falta el precio.').count(), 0);
      await text(HEADLINE).waitFor();
      await tap(tab('Ramos'));
      await tap(page.getByTestId('catalog-panel-ramos').getByRole('button', { name: /^Rosas pastel, / }));
      const quote = button('Cotizar a partir de este ramo');
      await quote.waitFor();
      assert.equal(await button('Guardar ramo').count(), 0, 'Sin cambios no hay pie');
      await page.getByText(/^te cuesta \$/).first().waitFor();
      await target(quote);
      await noSideScroll();
      await capture('p04-ficha');
      await tap(quote);
      await page.getByRole('textbox', { name: 'Precio de la cotización, en pesos' }).waitFor();
      counts.long = taps;
      assert.equal(taps, 10);
    });

    await suite.test('«Deshacer» quita lo que entró en esa carga y lo nuevo deja de marcarse', async () => {
      await enter();
      await load();
      await button('Cargar 11 flores e insumos').click();
      await text(HEADLINE).waitFor();
      await button('Deshacer la carga de precios-diciembre.csv').click();
      await text('Quitaste 11 flores e insumos de esa carga.').waitFor();
      assert.equal(await page.getByRole('button', { name: /, Nuevo, / }).count(), 0);
      assert.equal(await page.getByRole('button', { name: /^Rosa blanca, / }).count(), 0);
      await capture('p04-deshecho');
    });

    await suite.test('«Deshacer» conserva lo que la florista cambió después de cargar (revisión M1)', async () => {
      await enter();
      await load();
      await button('Cargar 11 flores e insumos').click();
      await text(HEADLINE).waitFor();
      await page.getByTestId('catalog-panel-insumos').getByRole('button', { name: /^Rosa blanca, Nuevo, / }).click();
      const price = page.getByRole('textbox', { name: 'Precio del paquete', exact: true });
      await price.waitFor();
      await price.fill('512');
      await button('Guardar cambios').click();
      await page.getByText(/^Se guardó/).first().waitFor();
      await button('Deshacer la carga de precios-diciembre.csv').click();
      await text('Quitaste 10 flores e insumos de esa carga. «Rosa blanca» se quedó: cambió desde la carga o ya está en un ramo.').waitFor();
      assert.equal(await page.getByRole('button', { name: /^Rosa blanca, \$20\.48 cada tallo, .*\$512\.00$/ }).count(), 1, 'Lo editado se queda con su precio');
      assert.equal(await page.getByRole('button', { name: /^Clavel rojo, / }).count(), 0);
      assert.equal(await page.getByRole('button', { name: /, Nuevo, / }).count(), 0);
    });

    await suite.test('un selector cerrado sin aviso no deja muerto «Cargar desde Excel» (revisión Minor 2)', async () => {
      await enter();
      await tab('Insumos').click();
      const excel = page.getByTestId('catalog-panel-insumos').getByRole('button', { name: 'Cargar desde Excel', exact: true });
      await excel.scrollIntoViewIfNeeded();
      // The chooser is caught and left alone: neither change nor cancel ever fires, as in a browser without `cancel`.
      await Promise.all([page.waitForEvent('filechooser'), excel.click()]);
      await page.evaluate(() => window.dispatchEvent(new Event('focus')));
      await page.waitForTimeout(1300);
      const [again] = await Promise.all([page.waitForEvent('filechooser', { timeout: 3000 }), excel.click()]);
      await again.setFiles(FILE);
      await page.getByRole('heading', { name: '11 flores e insumos' }).waitFor();
    });

    await suite.test('con cambios, «Guardar y cotizar» guarda el ramo y abre la cotización', async () => {
      await enter();
      await page.getByTestId('catalog-panel-ramos').getByRole('button', { name: /^Girasoles de campo, / }).click();
      await button('Cotizar a partir de este ramo').waitFor();
      await button('Agregar uno de Girasol').click();
      const saveAndQuote = button('Guardar y cotizar a partir de este ramo');
      await saveAndQuote.waitFor();
      await button('Guardar ramo').waitFor();
      await capture('p04-ficha-con-cambios');
      await saveAndQuote.click();
      await page.getByRole('textbox', { name: 'Precio de la cotización, en pesos' }).waitFor();
      // P-50 (lote 4): the system stepper says «Cantidad de Girasol, en tallos».
      assert.equal(await page.getByRole('textbox', { name: /^Cantidad de Girasol,? en / }).first().inputValue(), '11');
    });

    await suite.test('320 px con el texto al 200 %: nada se sale ni se parte', async () => {
      await page.setViewportSize({ width: 320, height: 640 });
      await enter();
      await setTextSize(page, 200);
      await load();
      await noSideScroll();
      assert.deepEqual(await brokenExceptFileName(page), []);
      await target(button('Cargar 11 flores e insumos'));
      await capture('p04-texto-200-carga');
      await button('Cargar 11 flores e insumos').click();
      await text(HEADLINE).waitFor();
      await noSideScroll();
      assert.deepEqual(await brokenExceptFileName(page, '[data-testid="catalog-panel-insumos"]'), []);
      await capture('p04-texto-200-cargado');
      await tab('Ramos').click();
      await page.getByTestId('catalog-panel-ramos').getByRole('button', { name: /^Rosas pastel, / }).click();
      await button('Cotizar a partir de este ramo').waitFor();
      await noSideScroll();
      assert.deepEqual(await brokenWords(page), []);
      await target(button('Cotizar a partir de este ramo'));
      await capture('p04-texto-200-ficha');
      await setTextSize(page, 100);
      await page.setViewportSize({ width: 360, height: 800 });
    });

    // #264: con avance en la carga o en un insumo, otra pestaña y «‹ Catálogo» preguntan antes de perderlo.
    await suite.test('#264: cambiar de pestaña no pierde una carga ni un insumo sin guardar', async () => {
      const leaveLoad = page.getByRole('dialog', { name: '¿Salir sin cargar la lista?', exact: true });
      const leaveSupply = page.getByText('¿Salir sin guardar los cambios?', { exact: true });
      const fits = async (dialog, names) => {
        await page.waitForTimeout(300);
        const { width, height } = page.viewportSize();
        const box = await dialog.boundingBox();
        assert.ok(box.x >= 0 && box.x + box.width <= width && box.y >= 0 && box.y + box.height <= height, JSON.stringify(box));
        for (const name of names) await target(button(name));
        await noSideScroll();
        assert.deepEqual(await brokenExceptFileName(page), []);
      };
      const focused = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
      const clientes = tab('Clientes');

      await enter();
      await load();
      await clientes.click();
      await leaveLoad.waitFor();
      await fits(leaveLoad, ['Descartar la carga', 'Seguir con la carga']);
      await capture('264-carga-360');
      await button('Seguir con la carga').click();
      await leaveLoad.waitFor({ state: 'detached' });
      await button('Cargar 11 flores e insumos').waitFor();
      assert.equal(await focused(), 'Clientes', 'el foco vuelve al control que abrió la ventana');
      await button('Regresar a Catálogo').click();
      await leaveLoad.waitFor();
      await page.keyboard.press('Escape');
      await leaveLoad.waitFor({ state: 'detached' });
      assert.equal(await focused(), 'Regresar a Catálogo');
      await page.setViewportSize({ width: 320, height: 640 });
      await setTextSize(page, 200);
      await clientes.click();
      await leaveLoad.waitFor();
      await fits(leaveLoad, ['Descartar la carga', 'Seguir con la carga']);
      await capture('264-carga-320-texto-200');
      await button('Descartar la carga').click();
      await leaveLoad.waitFor({ state: 'detached' });
      assert.equal(await clientes.getAttribute('aria-selected'), 'true');
      await setTextSize(page, 100);
      await page.setViewportSize({ width: 360, height: 800 });

      await enter();
      await tab('Insumos').click();
      // P-54: the supply is a sheet over Catálogo that covers the bottom tabs; the phone's «atrás» (Escape) is how it
      // leaves, and with changes it asks first. The tab guard stays registered (tabLeave.test.ts).
      await page.getByTestId('catalog-panel-insumos').getByRole('button', { name: /^Eucalipto, / }).click();
      await button('Más detalles').click();
      const profit = page.getByRole('switch', { name: 'Se cobra con ganancia', exact: true });
      const before = await profit.getAttribute('aria-checked');
      await profit.click();
      await page.keyboard.press('Escape');
      await leaveSupply.waitFor();
      await fits(leaveSupply, ['Descartar cambios', 'Cancelar']);
      await capture('264-insumo-360');
      await button('Cancelar').click();
      await leaveSupply.waitFor({ state: 'hidden' });
      assert.notEqual(await profit.getAttribute('aria-checked'), before);
      await profit.click();
      await page.keyboard.press('Escape');
      await page.getByRole('textbox', { name: 'Nombre del insumo', exact: true }).waitFor({ state: 'detached' });
      assert.equal(await leaveSupply.count(), 0, 'sin cambios no pregunta');
      await clientes.click();
      assert.equal(await clientes.getAttribute('aria-selected'), 'true');
    });

    suite.diagnostic('toques ' + JSON.stringify(counts));
    if (captureDir) await writeFile(join(captureDir, 'toques.json'), JSON.stringify(counts, null, 2) + '\n');
    assert.deepEqual([...new Set(warnings)], []);
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
    await rm(folder, { recursive: true, force: true });
  }
});
