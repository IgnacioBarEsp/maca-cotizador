import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const root = resolve(import.meta.dirname, '../../..');
const captureDir = process.env.MACA_EDITOR_CAPTURE_DIR;
const baseline = process.env.MACA_EDITOR_BASELINE;
const { chromium } = await import(process.env.MACA_PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.MACA_PLAYWRIGHT_MODULE)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const photo = resolve(root, 'landing/assets/fotos/demo-rosas-rojas.webp');

test('Editor de cotización en Edge a 360 × 800', { timeout: 180_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-quote-editor-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, {
      fixture: 'quote-editor', wrapper: 'QuoteEditorFixture', photo,
      customize: baseline ? async (project) => {
        const previous = execFileSync('git', ['show', '5fb02cd:product/app/src/quote/repository.ts'], { cwd: root });
        await writeFile(join(project, 'src/quote/repository.ts'), previous);
      } : undefined,
    }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(9000);
    const errors = [];
    const warnings = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
      if (message.type() === 'warning') warnings.push(message.text());
    });
    const url = 'http://127.0.0.1:' + server.address().port;
    const button = (name) => page.getByRole('button', { name, exact: true });
    const text = (value) => page.getByText(value, { exact: true }).filter({ visible: true });
    const title = page.getByRole('heading', { name: 'Ajustar la cotización' });
    const price = page.getByRole('textbox', { name: 'Tu precio final, lo que vas a cobrar' });
    const quantity = (name) => page.getByRole('textbox', { name: new RegExp('^Cantidad de ' + name + ' en ') });
    const search = (name) => page.getByRole('searchbox', { name }).or(page.getByRole('textbox', { name }));
    const materials = search('Buscar flor o insumo');
    const clientSearch = search('Buscar por nombre o teléfono');
    const option = (name) => page.getByRole('radio', { name, exact: true });
    const add = button('Agregar flor o insumo');
    const enter = async (flags = '') => {
      await page.goto(url + flags);
      await page.getByRole('button', { name: /^Desde un ramo/ }).click();
      await page.getByRole('button', { name: /Ramo de rosas de muestra/ }).click();
      await price.waitFor();
    };
    const target = async (control) => {
      const box = await control.boundingBox();
      assert.ok(box && box.width >= 48 && box.height >= 48, JSON.stringify(box));
    };
    const capture = async (name) => {
      if (!captureDir) return;
      await mkdir(captureDir, { recursive: true });
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await page.screenshot({ path: join(captureDir, name + '.png'), animations: 'disabled' });
    };

    await enter();
    const prices = await page.evaluate(() => globalThis.editorPrices);
    if (baseline) {
      await writeFile(baseline, JSON.stringify(prices, null, 2) + '\n');
      suite.diagnostic(JSON.stringify(prices));
      assert.deepEqual(errors, []);
      return;
    }
    const expected = JSON.parse(await readFile(new URL('../../../docs/residencia/evidence/E-022/precios-5fb02cd.json', import.meta.url), 'utf8'));
    assert.deepEqual(prices, expected);
    const cents = async (key) => {
      const { price: final, cost } = expected[key];
      assert.equal(Math.round(Number(await price.inputValue()) * 100), final);
      const gain = final - cost;
      const money = (Math.abs(gain) / 100).toLocaleString('en-US', { minimumFractionDigits: 2 });
      await text((gain < 0 ? '-$' : '$') + money).waitFor();
    };

    await suite.test('receta larga, alta, reemplazo y cantidades en el lugar', async () => {
      await title.waitFor();
      await cents('initial');
      assert.equal(await page.getByRole('textbox', { name: /^Cantidad/ }).count(), 3);
      await capture('edge-editor');
      for (const control of [price, button('Nombre del ramo en la tarjeta, Ramo de rosas de muestra'), button('Agregar uno de Rosas rojas'),
        button('Tamaño, Original'), button('Para, Sin asignar'), button('Lista para enviar'), add]) {
        await target(control);
      }
      const box = await add.boundingBox();
      assert.ok(box && box.height >= 48 && box.y >= 0 && box.y + box.height <= 752, JSON.stringify(box));
      const more = button('Ver las 5 flores e insumos');
      await more.click();
      await quantity('Listón de satén').waitFor();
      await button('Ver menos').click();
      assert.equal(await page.getByRole('textbox', { name: /^Cantidad/ }).count(), 3);
      await button('Agregar uno de Rosas rojas').click();
      await cents('step');
      await button('Cambiar o quitar Rosas rojas').click();
      await materials.fill('blanca');
      await title.waitFor();
      await page.getByRole('button', { name: /^Rosa blanca/ }).click();
      assert.equal(await quantity('Rosa blanca').inputValue(), '13');
      await cents('replace');
      await add.click();
      await materials.fill('papel');
      await capture('edge-busqueda');
      await page.getByRole('button', { name: /^Papel de muestra/ }).click();
      await cents('add');
      await button('Ver las 6 flores e insumos').click();
      await button('Cambiar o quitar Papel de muestra').click();
      await button('Quitar Papel de muestra de esta cotización').click();
      await cents('replace');
      await button('Deshacer: volver a poner Papel de muestra').click();
      await cents('add');
    });

    await suite.test('tamaño, temporada, precio y motivo con check', async () => {
      await enter();
      await button('Tamaño, Original').click();
      assert.equal(await option('Original').getAttribute('aria-checked'), 'true');
      assert.equal(await option('Original').locator('svg').count(), 1);
      await capture('edge-tamano');
      await option('Grande').click();
      await cents('size');
      await button('Precios de temporada, No').click();
      await option('Precios de temporada').click();
      await cents('season');
      await price.fill('480.15');
      await button('Lista para enviar').click();
      await text('Elige un motivo para continuar.').waitFor();
      await option('Cliente recurrente').click();
      await cents('manual');
      await button('Motivo, Cliente recurrente').click();
      assert.equal(await option('Cliente recurrente').locator('svg').count(), 1);
      await capture('edge-motivo');
    });

    await suite.test('clienta nueva, nombre para la tarjeta y copia desde vista previa', async () => {
      await enter('?lines=4');
      assert.equal(await page.getByRole('textbox', { name: /^Cantidad/ }).count(), 4);
      assert.equal(await page.getByRole('button', { name: /^Ver las / }).count(), 0);
      await button('Nombre del ramo en la tarjeta, Ramo de rosas de muestra').click();
      const name = page.getByRole('textbox', { name: 'Nombre del ramo en la tarjeta' });
      await name.fill('Rosas del patio');
      await name.press('Enter');
      await button('Para, Sin asignar').click();
      await clientSearch.fill('5550000001');
      await button('Lía Ficticia, Nueva').waitFor();
      await clientSearch.fill('Vera Ficticia');
      const createClient = button('Agregar «Vera Ficticia»');
      await createClient.scrollIntoViewIfNeeded();
      await capture('edge-clienta');
      await createClient.click();
      await button('Para, Vera Ficticia').waitFor();
      await button('Lista para enviar').click();
      await text('Para Vera Ficticia').waitFor();
      await text('Rosas del patio').waitFor();
      await page.waitForFunction(() => !document.querySelector('[aria-label="Compartir"]')?.getAttribute('aria-disabled')?.includes('true'));
      await button('Guardar como ramo nuevo').scrollIntoViewIfNeeded();
      await capture('edge-vista-previa');
      await button('Guardar como ramo nuevo').click();
      const copy = page.getByRole('textbox', { name: 'Nombre del ramo nuevo' });
      await copy.fill('Ramo independiente');
      await button('Guardar ramo nuevo').click();
      await text('El ramo nuevo ya está en tu catálogo.').waitFor();
      const state = await page.evaluate(() => globalThis.editorState());
      assert.equal(state.models.length, 2);
      assert.equal(state.quotes.length, 1);
      assert.deepEqual(state.models.map(({ recipe }) => recipe.map(({ materialId, measure, qty }) => [materialId, measure, qty]))[0],
        state.models.map(({ recipe }) => recipe.map(({ materialId, measure, qty }) => [materialId, measure, qty]))[1]);
    });

    await suite.test('regreso sin cambios, clienta requerida y confirmación Descartar', async () => {
      await enter();
      const back = button('Regresar a Desde un ramo');
      assert.equal(await button('Descartar').count(), 0);
      await button('Lista para enviar').click();
      await clientSearch.waitFor();
      await title.waitFor();
      await button('Para, Sin asignar').click();
      await back.click();
      assert.equal((await page.evaluate(() => globalThis.editorState())).writes.length, 0);
      await page.getByRole('button', { name: /Ramo de rosas de muestra/ }).click();
      await button('Agregar uno de Rosas rojas').click();
      await back.click();
      await capture('edge-regreso');
      await button('Seguir editando').click();
      await cents('step');
      await back.click();
      await button('Descartar').click();
      await page.getByRole('button', { name: /Ramo de rosas de muestra/ }).waitFor();
      const { quotes } = await page.evaluate(() => globalThis.editorState());
      assert.deepEqual(quotes.map(({ status }) => status), ['cancelada']);
    });
    assert.deepEqual([...new Set(warnings)], []);
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
    await rm(folder, { recursive: true, force: true });
  }
});
