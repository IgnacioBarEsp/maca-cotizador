// F-02 «Ajustar la receta y fijar el precio» en Edge sobre el editor P-50 (lote 4, #403). Cuenta los toques del caso
// usual y del largo, revisa las tarifas de la regla en chips a la vista, «−» que desde un paso quita la línea con
// «Deshacer» en el aviso, el precio escrito a mano con su motivo, y la pantalla a 360 × 800 y a 320 con el texto al
// 200 %. Datos ficticios de la fixture quote-editor.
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
/**
 * Toques medidos en este recorrido con P-50. Quitar Eucalipto (3 varitas) cuesta tres «−», porque «−» desde un paso
 * quita la línea; con P-03 era un solo «Quitar» (6 · 15). Si cambian, se corrige F-02 en src/flows/registry.ts.
 */
const TAPS = { usual: 8, long: 16 };

test('F-02 Precio (P-50) en Edge', { timeout: 300_000 }, async (suite) => {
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
    const price = page.getByRole('textbox', { name: /^Precio de la cotización, en pesos/ });
    const quantity = (name) => page.getByRole('textbox', { name: new RegExp('^Cantidad de ' + name + ', en ') });
    const plus = (name) => button('Agregar uno, ' + name);
    const minus = (name) => button('Quitar uno, ' + name);
    const row = (name) => page.getByRole('button', { name: new RegExp('^Cambiar ' + name + ', ') });
    const season = page.getByRole('switch', { name: 'Precios de temporada' });
    const materials = page.getByRole('search', { name: 'Buscar flor o insumo' });
    const footer = page.getByTestId('pie-de-accion');
    const ready = page.getByRole('heading', { name: 'Lista para enviar' });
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
      } catch (error) {
        const active = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName);
        throw new Error('Sin foco en ' + control + '; lo tiene ' + active, { cause: error });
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
    const finalPrice = async () => Number((await price.inputValue()).replace(/,/g, ''));
    const checkedNames = async () => rulePrices.evaluateAll((nodes) => nodes
      .filter((node) => node.getAttribute('aria-checked') === 'true').map((node) => node.getAttribute('aria-label')));
    /** «−» until the line leaves: from one step it removes it and the notice offers «Deshacer». */
    const removeLine = async (name, counted = true) => {
      const steps = Number(await quantity(name).inputValue());
      for (let i = 0; i < steps; i += 1) await (counted ? tap(minus(name)) : minus(name).click());
      await button('Deshacer: Quitaste ' + name).waitFor();
      assert.equal(await quantity(name).count(), 0);
    };
    // Opens the bouquet and assigns the client beforehand: the cases measure adjusting the price, not choosing the client.
    const enter = async () => {
      await page.goto(url);
      await page.getByRole('button', { name: /^Desde un ramo/ }).click();
      await page.getByRole('button', { name: /Ramo de rosas de muestra/ }).click();
      await price.waitFor();
      await page.getByTestId('identidad').click();
      await page.getByRole('button', { name: /^Lía Ficticia, / }).click();
      await page.getByRole('button', { name: /, Para: Lía Ficticia$/ }).waitFor();
      await page.getByRole('dialog').waitFor({ state: 'detached' });
      await toTop();
      taps = 0;
    };

    await suite.test('las tarifas de la regla están a la vista con el elegido marcado', async () => {
      await enter();
      const box = await rules.boundingBox();
      const bar = await footer.boundingBox();
      assert.ok(box && bar && box.y >= 0 && box.y + box.height <= bar.y, JSON.stringify({ box, bar }));
      assert.equal(await rulePrices.count(), 3);
      const names = await rulePrices.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label')));
      for (const name of names) assert.match(name, /^Al \d+\s%, \$[\d,]+\.\d\d$/);
      assert.match(names[0], /^Al 100\s%, /);
      assert.deepEqual(await checkedNames(), [names[0]]);
      assert.equal(await finalPrice(), await amountOf(rulePrices.first()));
      await page.getByTestId('linea-ganancia').filter({ hasText: /^Te cuesta \$[\d,]+\.\d\d · ganas \$[\d,]+\.\d\d$/ }).waitFor();
      await page.getByText(/^Te cuesta \$[\d,]+\.\d\d$/).waitFor();
      for (const control of [...await rulePrices.all(), season, minus('Rosas rojas'), plus('Rosas rojas'), quantity('Rosas rojas'), row('Rosas rojas')]) await target(control);
      await noSideScroll();
      await capture('p50-inicio');
    });

    await suite.test('caso usual: +3 rosas, quitar Eucalipto, segundo precio y «Ver para enviar»', async () => {
      await enter();
      for (let i = 0; i < 3; i += 1) await tap(plus('Rosas rojas'));
      assert.equal(await quantity('Rosas rojas').inputValue(), '15');
      await removeLine('Eucalipto');
      // The focus stays in the recipe, on the line that took its place; the notice floats above the footer.
      await focused(quantity('Ruscus'));
      const notice = await button('Deshacer: Quitaste Eucalipto').boundingBox();
      const bar = await footer.boundingBox();
      assert.ok(notice.y + notice.height <= bar.y, JSON.stringify({ notice, bar }));
      await capture('p50-quitado');
      await toTop();
      const second = rulePrices.nth(1);
      const secondPrice = await amountOf(second);
      const before = await rulePrices.evaluateAll((nodes) => nodes.map((node) => Math.round(node.getBoundingClientRect().y)));
      await tap(second);
      assert.equal(await second.getAttribute('aria-checked'), 'true');
      // Rule 10: choosing a price shows «Motivo del precio» below the prices, never pushing them under the finger.
      await page.getByText('Motivo del precio', { exact: true }).waitFor();
      assert.equal(await button('Sin motivo').getAttribute('aria-selected'), 'true');
      assert.deepEqual(await rulePrices.evaluateAll((nodes) => nodes.map((node) => Math.round(node.getBoundingClientRect().y))), before);
      assert.equal(await finalPrice(), secondPrice);
      await capture('p50-segundo-precio');
      await tap(button('Ver para enviar'));
      await ready.waitFor();
      counts.usual = taps;
      assert.ok(taps <= TAPS.usual, String(taps));
    });

    await suite.test('caso largo: temporada, cambiar, agregar, precio escrito y motivo', async () => {
      await enter();
      for (let i = 0; i < 3; i += 1) await tap(plus('Rosas rojas'));
      await removeLine('Eucalipto');
      await tap(season);
      assert.equal(await season.getAttribute('aria-checked'), 'true');
      await tap(row('Ruscus'));
      await materials.waitFor();
      await capture('p50-cambiar');
      await tap(page.getByRole('button', { name: /^Salal, / }));
      await page.getByRole('dialog').waitFor({ state: 'detached' });
      assert.equal(await row('Ruscus').count(), 0);
      assert.equal(await row('Salal').count(), 2);
      await tap(button('Agregar flor o insumo'));
      await write(materials, 'papel');
      await tap(page.getByRole('button', { name: /^Papel de muestra, / }));
      await page.getByRole('dialog').waitFor({ state: 'detached' });
      await toTop();
      const first = await amountOf(rulePrices.nth(0));
      const second = await amountOf(rulePrices.nth(1));
      const between = Math.round((first + second) / 2);
      await tap(price);
      await write(price, between.toFixed(2));
      assert.deepEqual(await checkedNames(), []);
      await page.getByTestId('nota-precio-manual').filter({ hasText: new RegExp('^Precio ajustado a mano \\(regla al 100\\s%: \\$' + first.toLocaleString('en-US', { minimumFractionDigits: 2 }).replace(/\./g, '\\.') + '\\)$') }).waitFor();
      await tap(button('Cliente recurrente'));
      assert.equal(await button('Cliente recurrente').getAttribute('aria-selected'), 'true');
      await noSideScroll();
      await capture('p50-motivo');
      await tap(button('Ver para enviar'));
      await ready.waitFor();
      counts.long = taps;
      assert.ok(taps <= TAPS.long, String(taps));
      const state = await page.evaluate(() => globalThis.editorState());
      const quote = state.quotes.at(-1);
      assert.equal(quote.finalPriceCents, between * 100);
      assert.equal(quote.finalReason, 'Cliente recurrente');
      assert.equal(quote.useSeasonPrices, true);
    });

    await suite.test('una tarifa elegida sigue a la receta; «Deshacer» devuelve la línea a su lugar (revisión P-03)', async () => {
      await enter();
      const main = rulePrices.nth(0);
      // M1: tocar el 100 % que ya está elegido y luego + sigue a la regla, sin sugerencia ni motivo.
      await main.click();
      await plus('Rosas rojas').click();
      assert.equal(await main.getAttribute('aria-checked'), 'true');
      assert.equal(await finalPrice(), await amountOf(main));
      assert.equal(await page.getByRole('button', { name: /^Usar \$/ }).count(), 0);
      assert.equal(await page.getByText('Motivo del precio', { exact: true }).count(), 0);
      // Una tarifa más baja también sigue a su regla.
      const second = rulePrices.nth(1);
      await second.click();
      const before = await second.getAttribute('aria-label');
      await plus('Rosas rojas').click();
      await rules.getByRole('radio', { name: before, exact: true }).waitFor({ state: 'detached' });
      assert.ok(await amountOf(second) > Number(before.split(', ').at(-1).replace(/[$,]/g, '')));
      assert.equal(await second.getAttribute('aria-checked'), 'true');
      assert.equal(await finalPrice(), await amountOf(second));
      assert.equal(await page.getByRole('button', { name: /^Usar \$/ }).count(), 0);
      // «Deshacer» puts the line back in its place, between Eucalipto and Salal, with the focus on its quantity.
      await removeLine('Ruscus', false);
      await button('Deshacer: Quitaste Ruscus').click();
      await focused(quantity('Ruscus'));
      const order = await page.getByTestId('quote-editor').evaluate((node) => {
        const text = node.innerText;
        return [text.indexOf('Rosas rojas'), text.indexOf('Eucalipto'), text.indexOf('Ruscus'), text.indexOf('Salal')];
      });
      assert.ok(order[0] >= 0 && order[0] < order[1] && order[1] < order[2] && order[2] < order[3], JSON.stringify(order));
      assert.equal(await second.getAttribute('aria-checked'), 'true');
      assert.equal(await finalPrice(), await amountOf(second));
      // The notice leaves by itself after 5 s; the focus stays on the line that took the place of the removed one.
      await removeLine('Eucalipto', false);
      await focused(quantity('Ruscus'));
      await button('Deshacer: Quitaste Eucalipto').waitFor({ state: 'detached', timeout: 8000 });
      assert.equal(await quantity('Eucalipto').count(), 0);
      await focused(quantity('Ruscus'));
    });

    await suite.test('320 px con el texto al 200 %: nada se sale ni se parte', async () => {
      await page.setViewportSize({ width: 320, height: 640 });
      await enter();
      await setTextSize(page, 200);
      await noSideScroll();
      assert.deepEqual(await brokenWords(page, '[data-testid="quote-editor"]'), []);
      for (const control of [rulePrices.first(), season, minus('Rosas rojas'), plus('Rosas rojas')]) await target(control);
      await capture('p50-texto-200-inicio');
      await rules.scrollIntoViewIfNeeded();
      await capture('p50-texto-200-precios');
      await row('Rosas rojas').scrollIntoViewIfNeeded();
      await capture('p50-texto-200-receta');
      await removeLine('Eucalipto', false);
      assert.deepEqual(await brokenWords(page, '[data-testid="quote-editor"]'), []);
      await noSideScroll();
      await capture('p50-texto-200-quitado');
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
