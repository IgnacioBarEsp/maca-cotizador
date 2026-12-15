// P-03 (#241): walkthrough of F-02 «Ajustar la receta y fijar el precio» in Edge. It counts the taps of the usual and
// the long case, checks the rule prices in sight, «Quitar» on the line with «Deshacer» in its place, and the screen at
// 360 × 800 and at 320 with the text at 200 %. Fictitious data from the quote-editor fixture only.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { brokenWords, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const captureDir = process.env.MACA_PRICE_FLOW_CAPTURE_DIR;
const { chromium } = await import(process.env.MACA_PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.MACA_PLAYWRIGHT_MODULE)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';

test('F-02 Precio (P-03) en Edge', { timeout: 240_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-price-flow-'));
  let server;
  let browser;
  try {
    browser = await chromium.launch({ executablePath: edge, headless: true });
    // A soft generated gradient stands in for the bouquet photo, independent of the landing assets.
    const painter = await browser.newPage();
    const photo = Buffer.from(await painter.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 360;
      const paint = canvas.getContext('2d');
      const gradient = paint.createLinearGradient(0, 0, 640, 360);
      gradient.addColorStop(0, '#E8D8C8');
      gradient.addColorStop(0.55, '#D9B8A8');
      gradient.addColorStop(1, '#C9D3C0');
      paint.fillStyle = gradient;
      paint.fillRect(0, 0, 640, 360);
      return canvas.toDataURL('image/webp').split(',')[1];
    }), 'base64');
    await painter.close();
    server = await serveRouteFixture(await buildRouteFixture(folder, {
      fixture: 'quote-editor', wrapper: 'QuoteEditorFixture',
      customize: (project) => writeFile(join(project, 'public/fixture-bouquet.webp'), photo),
    }));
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
    const rules = page.getByRole('radiogroup', { name: 'Precios de tu regla' });
    const rulePrices = rules.getByRole('radio');
    const price = page.getByRole('textbox', { name: 'Tu precio final, lo que vas a cobrar' });
    const quantity = (name) => page.getByRole('textbox', { name: new RegExp('^Cantidad de ' + name + ' en ') });
    const season = page.getByRole('switch', { name: 'Precios de temporada' });
    const materials = page.getByRole('searchbox', { name: 'Buscar flor o insumo' }).or(page.getByRole('textbox', { name: 'Buscar flor o insumo' }));
    const counts = {};
    let taps = 0;
    const tap = async (control) => { taps += 1; await control.click(); };
    const write = async (control, value) => { taps += 1; await control.fill(value); };
    const target = async (control) => {
      const box = await control.boundingBox();
      assert.ok(box && box.width >= 48 && box.height >= 48, JSON.stringify(box));
    };
    const focused = async (control) => {
      const node = await control.elementHandle();
      try {
        await page.waitForFunction((element) => element === document.activeElement, node, { timeout: 3500 });
      } finally {
        await node.dispose();
      }
    };
    const noSideScroll = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    const capture = async (name) => {
      if (!captureDir) return;
      await mkdir(captureDir, { recursive: true });
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await page.screenshot({ path: join(captureDir, name + '.png'), animations: 'disabled' });
    };
    // The editor scrolls inside its own container, not the window.
    const toTop = () => page.getByTestId('quote-editor').evaluate((node) => {
      for (let element = node; element; element = element.parentElement) if (element.scrollHeight > element.clientHeight + 1) element.scrollTop = 0;
    });
    const amountOf = async (radio) => Number((await radio.getAttribute('aria-label')).split(', ').at(-1).replace(/[$,]/g, ''));
    const checkedNames = async () => {
      const names = [];
      for (const radio of await rulePrices.all()) if (await radio.getAttribute('aria-checked') === 'true') names.push(await radio.getAttribute('aria-label'));
      return names;
    };
    // Opens the bouquet and assigns the client beforehand: the cases measure adjusting the price, not choosing the client.
    const enter = async () => {
      await page.goto(url);
      await page.getByRole('button', { name: /^Desde un ramo/ }).click();
      await page.getByRole('button', { name: /Ramo de rosas de muestra/ }).click();
      await price.waitFor();
      await button('Para, Elige a la clienta').click();
      await button('Lía Ficticia, Nueva').click();
      await button('Para, Lía Ficticia').waitFor();
      await toTop();
      taps = 0;
    };

    await suite.test('los precios de la regla están a la vista con un check en el elegido', async () => {
      await enter();
      const box = await rules.boundingBox();
      assert.ok(box && box.y + box.height <= 752, JSON.stringify(box));
      assert.equal(await rulePrices.count(), 3);
      assert.equal((await checkedNames()).length, 1);
      assert.equal(await page.getByText(/^Precios de tu regla · te cuesta \$/).count(), 1);
      // Rule 2 of 08: no dividers between three prices.
      const borders = await rulePrices.evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).borderTopWidth));
      assert.deepEqual([...new Set(borders)], ['0px']);
      for (const control of [...await rulePrices.all(), season, button('Quitar Rosas rojas'), button('Cambiar Rosas rojas')]) await target(control);
      await noSideScroll();
      await capture('p03-inicio');
    });

    await suite.test('caso usual: +3 rosas, quitar Eucalipto, segundo precio y Ver la cotización para enviar', async () => {
      await enter();
      const plus = button('Agregar uno de Rosas rojas');
      for (let i = 0; i < 3; i += 1) await tap(plus);
      assert.equal(await quantity('Rosas rojas').inputValue(), '15');
      await tap(button('Quitar Eucalipto'));
      const undo = button('Deshacer: volver a poner Eucalipto');
      await focused(undo);
      // «Deshacer» takes the place of the line: right after Rosas rojas, before Ruscus.
      const order = await page.getByTestId('quote-editor').evaluate((node) => {
        const text = node.innerText;
        return [text.indexOf('Rosas rojas'), text.indexOf('Quitaste Eucalipto.'), text.indexOf('Ruscus')];
      });
      assert.ok(order[0] >= 0 && order[0] < order[1] && order[1] < order[2], JSON.stringify(order));
      await undo.scrollIntoViewIfNeeded();
      await capture('p03-quitado');
      await toTop();
      const second = rulePrices.nth(1);
      const secondPrice = await amountOf(second);
      const before = await rulePrices.evaluateAll((nodes) => nodes.map((node) => Math.round(node.getBoundingClientRect().y)));
      await tap(second);
      assert.equal(await second.getAttribute('aria-checked'), 'true');
      // Rule 10: choosing a price shows «Motivo» below the prices, never pushing them under the finger.
      await button('Motivo, Sin motivo').waitFor();
      assert.deepEqual(await rulePrices.evaluateAll((nodes) => nodes.map((node) => Math.round(node.getBoundingClientRect().y))), before);
      assert.equal(Number((await price.inputValue()).replace(/,/g, '')), secondPrice);
      await capture('p03-segundo-precio');
      await tap(button('Ver la cotización para enviar'));
      await page.getByRole('heading', { name: 'Lista para enviar' }).waitFor();
      counts.usual = taps;
      assert.ok(taps <= 7, String(taps));
    });

    await suite.test('caso largo: temporada, cambiar, agregar, precio escrito y motivo', async () => {
      await enter();
      const plus = button('Agregar uno de Rosas rojas');
      for (let i = 0; i < 3; i += 1) await tap(plus);
      await tap(button('Quitar Eucalipto'));
      await tap(season);
      assert.equal(await season.getAttribute('aria-checked'), 'true');
      await tap(button('Cambiar Ruscus'));
      await materials.waitFor();
      await capture('p03-cambiar');
      await tap(page.getByRole('button', { name: /^Salal/ }).first());
      await button('Cambiar Salal').first().waitFor();
      await tap(button('Agregar flor o insumo'));
      await write(materials, 'papel');
      await tap(page.getByRole('button', { name: /^Papel de muestra/ }));
      await toTop();
      const first = await amountOf(rulePrices.nth(0));
      const second = await amountOf(rulePrices.nth(1));
      const between = Math.round((first + second) / 2);
      await tap(price);
      await write(price, between.toFixed(2));
      assert.deepEqual(await checkedNames(), []);
      await page.getByText(/^Tu costo ×\d+\.\d\d · Entre /).waitFor();
      await tap(button('Motivo, Sin motivo'));
      await tap(page.getByRole('radio', { name: 'Cliente recurrente', exact: true }));
      await button('Motivo, Cliente recurrente').waitFor();
      await noSideScroll();
      await capture('p03-motivo');
      await tap(button('Ver la cotización para enviar'));
      await page.getByRole('heading', { name: 'Lista para enviar' }).waitFor();
      counts.long = taps;
      const state = await page.evaluate(() => globalThis.editorState());
      const quote = state.quotes.at(-1);
      assert.equal(quote.finalPriceCents, between * 100);
      assert.equal(quote.finalReason, 'Cliente recurrente');
      assert.equal(quote.useSeasonPrices, true);
    });

    await suite.test('un precio de la regla sigue a la receta; varios Deshacer y el foco (revisión P-03)', async () => {
      await enter();
      const plus = button('Agregar uno de Rosas rojas');
      const finalPrice = async () => Number((await price.inputValue()).replace(/,/g, ''));
      // M1: tocar el 100 % que ya tiene el ✓ y luego + sigue a la regla, sin sugerencia ni Motivo.
      const main = rulePrices.nth(0);
      await main.click();
      await plus.click();
      assert.equal(await main.getAttribute('aria-checked'), 'true');
      assert.equal(await finalPrice(), await amountOf(main));
      assert.equal(await page.getByRole('button', { name: /^Usar \$/ }).count(), 0);
      // Un precio más bajo de la regla también sigue a su regla.
      const second = rulePrices.nth(1);
      await second.click();
      const before = await amountOf(second);
      await plus.click();
      await page.waitForFunction(([node, old]) => node.getAttribute('aria-label') !== old, [await second.elementHandle(), await second.getAttribute('aria-label')]).catch(() => {});
      assert.ok(await amountOf(second) > before);
      assert.equal(await second.getAttribute('aria-checked'), 'true');
      assert.equal(await finalPrice(), await amountOf(second));
      assert.equal(await page.getByRole('button', { name: /^Usar \$/ }).count(), 0);
      // Minor 1: quitar dos líneas seguidas y deshacer en el mismo orden las deja como estaban.
      await button('Quitar Eucalipto').click();
      await button('Quitar Ruscus').click();
      await button('Deshacer: volver a poner Eucalipto').click();
      await button('Deshacer: volver a poner Ruscus').click();
      await button('Quitar Ruscus').waitFor();
      const order = await page.getByTestId('quote-editor').evaluate((node) => {
        const text = node.innerText;
        return [text.indexOf('Rosas rojas'), text.indexOf('Eucalipto'), text.indexOf('Ruscus')];
      });
      assert.ok(order[0] >= 0 && order[0] < order[1] && order[1] < order[2], JSON.stringify(order));
      // Minor 2: al vencer «Deshacer» con el foco, el foco pasa a la línea que quedó en su lugar.
      await button('Quitar Eucalipto').click();
      await focused(button('Deshacer: volver a poner Eucalipto'));
      await button('Deshacer: volver a poner Eucalipto').waitFor({ state: 'detached', timeout: 8000 });
      await focused(button('Cambiar Ruscus'));
    });

    await suite.test('320 px con el texto al 200 %: nada se sale ni se parte', async () => {
      await page.setViewportSize({ width: 320, height: 640 });
      await enter();
      await setTextSize(page, 200);
      await noSideScroll();
      assert.deepEqual(await brokenWords(page, '[data-testid="quote-editor"]'), []);
      for (const control of [rulePrices.first(), season, button('Quitar Rosas rojas')]) await target(control);
      await capture('p03-texto-200-inicio');
      await rules.scrollIntoViewIfNeeded();
      await capture('p03-texto-200-precios');
      await button('Quitar Rosas rojas').scrollIntoViewIfNeeded();
      await capture('p03-texto-200-receta');
      await button('Quitar Eucalipto').click();
      await button('Deshacer: volver a poner Eucalipto').scrollIntoViewIfNeeded();
      assert.deepEqual(await brokenWords(page, '[data-testid="quote-editor"]'), []);
      await noSideScroll();
      await capture('p03-texto-200-quitado');
      await setTextSize(page, 100);
      await page.setViewportSize({ width: 360, height: 800 });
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
