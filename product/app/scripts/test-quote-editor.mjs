import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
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
const landingPhoto = resolve(root, 'landing/assets/fotos/demo-rosas-rojas.webp');
// The landing photo is not versioned in every checkout; a synthetic 16 × 16 WebP keeps the walkthrough independent of it.
const photo = await access(landingPhoto).then(() => landingPhoto, () => undefined);
const syntheticPhoto = Buffer.from('UklGRhwAAABXRUJQVlA4TA8AAAAvD8ADAAcQ9Y/+ByKi/wEA', 'base64');

test('Editor de cotización en Edge a 360 × 800', { timeout: 180_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-quote-editor-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, {
      fixture: 'quote-editor', wrapper: 'QuoteEditorFixture', photo,
      customize: async (project) => {
        if (!photo) await writeFile(join(project, 'public/fixture-bouquet.webp'), syntheticPhoto);
        if (!baseline) return;
        const previous = execFileSync('git', ['show', '5fb02cd:product/app/src/quote/repository.ts'], { cwd: root });
        await writeFile(join(project, 'src/quote/repository.ts'), previous);
      },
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
    const focused = async (control) => {
      const node = await control.elementHandle();
      try {
        await page.waitForFunction((target) => target === document.activeElement, node, { timeout: 3500 });
      } finally {
        await node.dispose();
      }
    };
    const searchFrame = async (control) => {
      const geometry = await control.evaluate((node) => ({
        outline: getComputedStyle(node).outlineStyle,
        border: getComputedStyle(node.parentElement).borderTopColor,
        background: getComputedStyle(node.parentElement).backgroundColor,
      }));
      assert.deepEqual(geometry, { outline: 'none', border: 'rgb(74, 109, 140)', background: 'rgb(255, 253, 249)' });
    };
    const capture = async (name) => {
      if (!captureDir) return;
      await mkdir(captureDir, { recursive: true });
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await page.screenshot({ path: join(captureDir, name + '.png'), animations: 'disabled' });
    };

    // #204, alternativa B: «Desde un ramo» usa la tarjeta de foto de Catálogo B, sin papel, borde ni sombra.
    await page.goto(url);
    await page.getByRole('button', { name: /^Desde un ramo/ }).click();
    const pickerCard = page.getByRole('button', { name: /Ramo de rosas de muestra/ });
    await pickerCard.waitFor();
    const paper = await pickerCard.evaluate((node) => [node, ...node.children].map((part) => {
      const style = getComputedStyle(part);
      return style.backgroundColor === 'rgba(0, 0, 0, 0)' && style.boxShadow === 'none' && style.borderTopWidth === '0px';
    }));
    assert.ok(paper.every(Boolean), JSON.stringify(paper));
    await target(pickerCard);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 360), true);
    await capture('desde-un-ramo');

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
      const priceBlock = page.getByTestId('quote-editor-price');
      assert.equal(await priceBlock.locator('svg').count(), 1);
      const amount = await priceBlock.locator('[aria-hidden="true"]').filter({ hasText: '$488.23' }).elementHandle();
      try {
        // React Native Web reports layout on a later frame, before React can apply the measured width.
        await page.waitForFunction((label) => {
          const underline = label.parentElement?.querySelector('[data-testid="quote-price-underline"]');
          const textWidth = label.getBoundingClientRect().width;
          return underline && textWidth > 0 && Math.abs(underline.getBoundingClientRect().width - textWidth) <= 3;
        }, amount);
      } finally {
        await amount.dispose();
      }
      for (const control of [price, button('Nombre del ramo en la tarjeta, Ramo de rosas de muestra'), button('Agregar uno de Rosas rojas'),
        button('Tamaño, Original'), button('Para, Sin asignar'), button('Ver tarjeta'), add]) {
        await target(control);
      }
      // P-03: the rule prices and the cost are in sight without opening anything; the recipe follows below.
      const rules = await page.getByRole('radiogroup', { name: 'Precios de tu regla' }).boundingBox();
      assert.ok(rules && rules.y >= 0 && rules.y + rules.height <= 752, JSON.stringify(rules));
      const more = button('Ver las 5 flores e insumos');
      await more.click();
      await quantity('Listón de satén').waitFor();
      await button('Ver menos').click();
      assert.equal(await page.getByRole('textbox', { name: /^Cantidad/ }).count(), 3);
      await button('Agregar uno de Rosas rojas').click();
      await cents('step');
      await button('Cambiar Rosas rojas').click();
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
      // P-03: «Quitar» vive en la fila y «Deshacer» ocupa el lugar de la línea, con el foco.
      await button('Quitar Papel de muestra').click();
      await cents('replace');
      const undo = button('Deshacer: volver a poner Papel de muestra');
      await focused(undo);
      await undo.click();
      await cents('add');
      await focused(button('Cambiar Papel de muestra'));
    });

    await suite.test('tamaño, temporada, precio y motivo con check', async () => {
      await enter();
      await button('Tamaño, Original').click();
      assert.equal(await option('Original').getAttribute('aria-checked'), 'true');
      assert.equal(await option('Original').locator('svg').count(), 1);
      await capture('edge-tamano');
      await option('Grande').click();
      await cents('size');
      const season = page.getByRole('switch', { name: 'Precios de temporada' });
      assert.equal(await season.getAttribute('aria-checked'), 'false');
      await season.click();
      assert.equal(await season.getAttribute('aria-checked'), 'true');
      await cents('season');
      await price.fill('480.15');
      await button('Ver tarjeta').click();
      await text('Elige un motivo para continuar.').waitFor();
      await option('Cliente recurrente').click();
      await cents('manual');
      await button('Motivo, Cliente recurrente').click();
      assert.equal(await option('Cliente recurrente').locator('svg').count(), 1);
      // P-03: the reason lives below the rule prices and above the season switch, so choosing a price never moves them.
      const lastReason = await option('Otro').boundingBox();
      const rules = await page.getByRole('radiogroup', { name: 'Precios de tu regla' }).boundingBox();
      const switchBox = await season.boundingBox();
      assert.ok(rules.y + rules.height <= lastReason.y && lastReason.y + lastReason.height <= switchBox.y, JSON.stringify({ rules, lastReason, switchBox }));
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
      await button('Ver tarjeta').click();
      await text('Para Vera Ficticia').waitFor();
      await page.getByRole('heading', { name: 'Lista para enviar' }).waitFor();
      await text('Rosas del patio').waitFor();
      await page.waitForFunction(() => !document.querySelector('[aria-label="Compartir"]')?.getAttribute('aria-disabled')?.includes('true'));
      await button('Guardar como ramo nuevo').scrollIntoViewIfNeeded();
      await capture('edge-vista-previa');
      await button('Guardar como ramo nuevo').click();
      const copy = page.getByRole('textbox', { name: 'Nombre del ramo nuevo' });
      await focused(copy);
      assert.equal(await copy.locator('..').locator('svg').count(), 1);
      assert.equal(await copy.evaluate((node) => getComputedStyle(node).outlineStyle), 'none');
      await capture('edge-guardar-ramo');
      await copy.fill('Ramo independiente');
      await button('Guardar').click();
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
      await button('Ver tarjeta').click();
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

    await suite.test('R-01 el guardado pendiente sobrevive al bloqueo del mismo ámbito', async () => {
      await enter();
      const addRose = button('Agregar uno de Rosas rojas');
      await addRose.click();
      await page.waitForFunction(async () => (await globalThis.editorState()).quotes[0]?.lines[0].qty === '13');
      await addRose.click();
      assert.equal(await quantity('Rosas rojas').inputValue(), '14');
      assert.equal((await page.evaluate(() => globalThis.editorState())).quotes[0].lines[0].qty, '13');
      await page.evaluate(() => globalThis.lockQuoteEditorFixture());
      await page.getByRole('heading', { name: 'MACA se bloqueó' }).waitFor();
      await button('Desbloquear').click();
      assert.equal(await quantity('Rosas rojas').inputValue(), '14');
      await page.waitForFunction(async () => (await globalThis.editorState()).quotes[0]?.lines[0].qty === '14');
      assert.equal((await page.evaluate(() => globalThis.editorState())).quotes.length, 1);
    });

    await suite.test('R-02 y D-02 la venta vive en Para y el regreso conserva el borrador', async () => {
      await enter();
      assert.equal(await button('Venta en tienda').count(), 0);
      await button('Agregar uno de Rosas rojas').click();
      await button('Para, Sin asignar').click();
      await clientSearch.fill('Vera Ficticia');
      const sale = button('Venta en tienda');
      const addClient = button('Agregar «Vera Ficticia»');
      assert.ok((await sale.boundingBox()).y > (await addClient.boundingBox()).y);
      await sale.scrollIntoViewIfNeeded();
      await capture('edge-clienta');
      await sale.click();
      const saleBack = button('Regresar a Cotización');
      await saleBack.waitFor();
      const before = await page.evaluate(() => globalThis.editorState());
      await saleBack.click();
      await title.waitFor();
      assert.equal(await quantity('Rosas rojas').inputValue(), '13');
      await button('Agregar uno de Rosas rojas').click();
      await page.waitForFunction((id) => {
        const quotes = globalThis.editorQuotes;
        return quotes.length === 1 && quotes[0].id === id && quotes[0].lines[0].qty === '14';
      }, before.quotes[0].id);
      const after = await page.evaluate(() => globalThis.editorState());
      assert.equal(after.writes.filter(({ kind }) => kind === 'create').length, 1);
      assert.deepEqual(after.quotes.map(({ id, lines }) => [id, lines[0].qty]), [[before.quotes[0].id, '14']]);
    });

    await suite.test('R-03 retoma el temporizador de escritura tras fallar Descartar', async () => {
      await enter();
      const plus = button('Agregar uno de Rosas rojas');
      await plus.click();
      await page.waitForFunction(() => globalThis.editorQuotes[0]?.lines[0]?.qty === '13');
      await plus.click();
      await page.evaluate(() => globalThis.failNextQuoteEditorChange());
      await button('Regresar a Desde un ramo').click();
      await button('Descartar').click();
      await text('No pude descartar este borrador.').waitFor();
      assert.equal((await page.evaluate(() => globalThis.editorState())).quotes[0].lines[0].qty, '13');
      await button('Seguir editando').click();
      await page.waitForFunction(() => globalThis.editorQuotes[0]?.lines[0]?.qty === '14');
      assert.equal((await page.evaluate(() => globalThis.editorState())).quotes[0].lines[0].qty, '14');
    });

    await suite.test('R-04 revela y enfoca una cantidad plegada desde Ver tarjeta y desde Regresar', async () => {
      await enter();
      const more = button('Ver las 5 flores e insumos');
      await more.click();
      const ribbon = quantity('Listón de satén');
      await ribbon.fill('0');
      const less = button('Ver menos');
      for (const trigger of [button('Ver tarjeta'), button('Regresar a Desde un ramo')]) {
        await less.click();
        assert.equal(await ribbon.count(), 0);
        await trigger.click();
        await focused(ribbon);
        assert.equal(await ribbon.inputValue(), '0');
        assert.equal(await button('Guardar borrador').count(), 0);
      }
      await ribbon.fill('2');
      await button('Regresar a Desde un ramo').click();
      await button('Guardar borrador').click();
      await page.getByRole('button', { name: /Ramo de rosas de muestra/ }).waitFor();
      assert.equal((await page.evaluate(() => globalThis.editorState())).quotes[0].lines[4].qty, '2');
    });

    await suite.test('R-05 y D-08 la confirmación bloquea el editor y mantiene las tres acciones en línea', async () => {
      await enter();
      await button('Agregar uno de Rosas rojas').click();
      const back = button('Regresar a Desde un ramo');
      await back.click();
      const keep = button('Seguir editando');
      await focused(keep);
      const editor = page.getByTestId('quote-editor');
      assert.notEqual(await editor.getAttribute('inert'), null);
      const discard = button('Descartar');
      const save = button('Guardar borrador');
      const actionBoxes = await Promise.all([discard, save, keep].map((action) => action.boundingBox()));
      assert.equal(new Set(actionBoxes.map(({ y }) => y)).size, 1);
      assert.equal(await discard.locator('div[dir="auto"]').evaluate((node) => getComputedStyle(node).color), 'rgb(155, 44, 44)');
      const disabledQuantity = page.locator('input[aria-label^="Cantidad de Rosas rojas"]');
      const disabledPrice = page.locator('input[aria-label^="Tu precio final"]');
      const disabledPlus = page.locator('[aria-label="Agregar uno de Rosas rojas"]');
      const disabledSize = page.locator('[aria-label="Tamaño, Original"]');
      for (const control of [disabledQuantity, disabledPrice, disabledPlus, disabledSize]) {
        assert.equal(await control.isEditable().catch(() => false), false);
        const box = await control.boundingBox();
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await page.keyboard.type('0');
      }
      assert.equal(await disabledQuantity.inputValue(), '13');
      assert.equal(await disabledPrice.inputValue(), '511.64');
      assert.equal(await page.getByRole('radiogroup', { name: 'Tamaño' }).count(), 0);
      await keep.click();
      await focused(back);
      assert.equal(await editor.getAttribute('inert'), null);
      await button('Agregar uno de Rosas rojas').click();
      assert.equal(await quantity('Rosas rojas').inputValue(), '14');
    });

    await suite.test('R-06 el teclado restaura el origen, cierra con Escape y recorre las opciones', async () => {
      await enter();
      const first = button('Cambiar Rosas rojas');
      await first.press('Enter');
      await focused(materials);
      await searchFrame(materials);
      await page.keyboard.press('Escape');
      await focused(first);
      await first.press('Enter');
      await materials.fill('blanca');
      await page.getByRole('button', { name: /^Rosa blanca/ }).press('Enter');
      await focused(button('Cambiar Rosa blanca'));
      await add.press('Enter');
      await focused(materials);
      await button('Cancelar').press('Enter');
      await focused(add);

      const size = button('Tamaño, Original');
      await size.press('Enter');
      await focused(option('Original'));
      assert.equal(await page.getByRole('radiogroup', { name: 'Tamaño' }).count(), 1);
      await page.keyboard.press('ArrowDown');
      await focused(option('Mediano'));
      await page.keyboard.press('ArrowRight');
      await focused(option('Grande'));
      await page.keyboard.press('Space');
      await focused(button('Tamaño, Grande'));

      await price.fill('480.15');
      await button('Ver tarjeta').click();
      assert.equal(await option('Sin motivo').count(), 0);
      await focused(option('Cliente recurrente'));
      await page.keyboard.press('ArrowUp');
      await focused(option('Otro'));
      await page.keyboard.press('Escape');
      await focused(button('Ver tarjeta'));
      await button('Motivo, Elegir').press('Enter');
      await option('Cliente recurrente').press('Enter');
      await focused(button('Motivo, Cliente recurrente'));

      const forClient = button('Para, Sin asignar');
      await forClient.press('Enter');
      await focused(clientSearch);
      await searchFrame(clientSearch);
      await page.keyboard.press('Escape');
      await focused(forClient);
      await forClient.press('Enter');
      await button('Lía Ficticia, Nueva').press('Enter');
      await focused(button('Para, Lía Ficticia'));
    });

    await suite.test('el precio de cada tamaño en la ficha del ramo es el mismo al elegirlo en el cotizador', async () => {
      await page.goto(url);
      await page.getByRole('tab', { name: 'Catálogo' }).click();
      await page.getByRole('button', { name: /^Ramo de rosas de muestra/ }).click();
      await page.getByRole('textbox', { name: 'Veces que cambia Grande' }).waitFor();
      await text('$976.47').waitFor();
      await button('Cotizar este ramo').click();
      await cents('initial');
      await button('Tamaño, Original').click();
      await option('Grande').click();
      await cents('size');
      await button('Tamaño, Grande').waitFor();
      assert.equal(await quantity('Rosas rojas').inputValue(), '24');
    });

    assert.deepEqual([...new Set(warnings)], []);
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
    await rm(folder, { recursive: true, force: true });
  }
});
