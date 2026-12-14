// Fotos de referencia (#92, P-26 A2) en Edge, con fotos ficticias dibujadas en un canvas (nunca fotos reales).
// Agregar hasta 3 con «3 de 3», la nota de 80 caracteres como texto alternativo, el visor con el foco en su título,
// «Quitar» con «Deshacer», el pedido de solo lectura, 48 px y el texto al 200 % sin cortes.
// Run locally with node --test scripts/test-reference-photos.mjs. Captures: MACA_REFERENCE_PHOTOS_CAPTURE_DIR.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { brokenWords, scaleEveryText, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const captureDir = process.env.MACA_REFERENCE_PHOTOS_CAPTURE_DIR;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');

async function checkLayout(page, where) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${where}: desborde horizontal`);
  const small = await page.evaluate(() => [...document.querySelectorAll('[role=button],button,input')]
    .filter((node) => node.getClientRects().length > 0)
    .map((node) => ({ name: node.getAttribute('aria-label') ?? node.textContent, box: node.getBoundingClientRect() }))
    .filter(({ box }) => box.height < 47.5 || box.width < 47.5)
    .map(({ name, box }) => `${name} ${Math.round(box.width)}×${Math.round(box.height)}`));
  assert.deepEqual(small, [], `${where}: objetivos menores de 48 px`);
  const clipped = await page.evaluate(() => [...document.querySelectorAll('div')]
    .filter((node) => node.getClientRects().length > 0 && [...node.childNodes].some((child) => child.nodeType === Node.TEXT_NODE && child.textContent.trim())
      && node.scrollWidth > node.clientWidth + 1)
    .map((node) => node.textContent));
  assert.deepEqual(clipped, [], `${where}: textos cortados`);
  assert.deepEqual(await brokenWords(page, 'body', { silent: true }), [], `${where}: palabras partidas`);
}

test('Fotos de referencia en Edge (#92)', { timeout: 240_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-fotos-ref-edge-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'reference-photos', wrapper: 'ReferencePhotosFixture' }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    if (captureDir) await mkdir(captureDir, { recursive: true });
    const url = 'http://127.0.0.1:' + server.address().port;
    for (const percent of [100, 200]) {
      await suite.test(`360 × 800, texto al ${percent} %`, async () => {
        const context = await browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
        await scaleEveryText(context);
        const page = await context.newPage();
        page.setDefaultTimeout(8000);
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
        await page.route('**/*', (route) => route.request().url().startsWith(url + '/') ? route.continue() : route.abort());
        const shot = async (name) => { if (captureDir) await page.screenshot({ path: join(captureDir, `imagen-92-real-${name}-${percent}.png`), fullPage: true }); };
        const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' }).filter({ visible: true });
        const text = (name) => page.getByText(name, { exact: true }).filter({ visible: true }).first();
        try {
          // Error al guardar: no cuenta para el límite y se puede reintentar.
          await page.goto(url + '/?falla');
          await setTextSize(page, percent);
          await text('0 de 3').waitFor();
          await text('Pasan al pedido · No salen en lo que compartes').waitFor();
          await checkLayout(page, 'vacía');
          await shot('vacia');
          await button('+ Agregar foto').click();
          await text('No se pudo guardar la foto.').waitFor();
          await text('0 de 3').waitFor();
          await button('Reintentar').click();
          await text('1 de 3').waitFor();

          // Agregar hasta 3: lleno dice qué hacer y ya no ofrece agregar.
          await button('+ Agregar foto').click();
          await text('2 de 3').waitFor();
          await button('+ Agregar foto').click();
          await text('3 de 3 · Quita una para agregar').waitFor();
          assert.equal(await button('+ Agregar foto').count(), 0);

          // La nota: cuenta como el dominio, pasada de 80 no se guarda y es el texto alternativo.
          const note = page.getByRole('textbox', { name: 'Nota (opcional) de la foto 1' });
          await note.fill('así, pero en rojo');
          await text('17 de 80').waitFor();
          await button(/^Foto 1 de 3\. así, pero en rojo$/).waitFor();
          const second = page.getByRole('textbox', { name: 'Nota (opcional) de la foto 2' });
          await second.fill('🌹'.repeat(81));
          await page.getByText(/La nota admite hasta 80 caracteres · 81 de 80/).waitFor();
          assert.equal(await second.getAttribute('aria-invalid'), 'true');
          assert.equal(await page.evaluate(() => globalThis.photosFixture[1].note ?? null), null);
          await second.fill('🌹'.repeat(80));
          await text('80 de 80').waitFor();
          assert.equal(await page.evaluate(() => [...globalThis.photosFixture[1].note].length), 80);
          await second.fill('');
          await checkLayout(page, 'llena');
          await shot('cotizacion');

          // Visor a pantalla completa con el foco en su título.
          await button(/^Foto 1 de 3\./).click();
          const title = page.getByRole('heading', { name: 'Foto 1 de 3', exact: true });
          await title.waitFor();
          await page.waitForFunction(() => document.activeElement?.textContent === 'Foto 1 de 3');
          await button('Acercar').click();
          await button('Alejar').waitFor();
          await checkLayout(page, 'visor');
          await shot('visor');
          await button('Siguiente ›').click();
          await page.waitForFunction(() => document.activeElement?.textContent === 'Foto 2 de 3');
          await button('Regresar a Fotos de referencia').click();
          await title.waitFor({ state: 'hidden' });

          // «Quitar» con «Deshacer» hasta salir: vuelve a su lugar con su nota.
          const before = await page.evaluate(() => JSON.stringify(globalThis.photosFixture));
          await button('Quitar foto 1').click();
          await text('Foto quitada').waitFor();
          await text('2 de 3').waitFor();
          await button('+ Agregar foto').waitFor();
          await checkLayout(page, 'quitada');
          await shot('quitada');
          await button('Deshacer: volver a poner la foto 1').click();
          await text('3 de 3 · Quita una para agregar').waitFor();
          assert.equal(await page.evaluate(() => JSON.stringify(globalThis.photosFixture)), before);

          // Pedido: solo lectura, de qué cotización vienen, la primera a todo el ancho.
          await page.goto(url + '/?pedido');
          await setTextSize(page, percent);
          await page.getByText(/^Vienen de la cotización C\u2060-\u20600012 · No salen en lo que compartes$/).filter({ visible: true }).waitFor();
          assert.equal(await page.getByRole('textbox').count(), 0);
          assert.equal(await button(/^Quitar/).count(), 0);
          const [first, next] = await Promise.all([button(/^Foto 1 de 3\./).boundingBox(), button(/^Foto 2 de 3\./).boundingBox()]);
          // Al 200 % la cuadrícula baja a 1 columna y todas van a todo el ancho.
          assert.ok(percent === 200 ? first.width === next.width : first.width > next.width * 1.5, 'la primera foto del pedido va a todo el ancho');
          await checkLayout(page, 'pedido');
          await shot('pedido');
          assert.deepEqual(errors, []);
        } catch (error) {
          if (captureDir) await page.screenshot({ path: join(captureDir, `fallo-imagen-92-${percent}.png`), fullPage: true });
          throw error;
        } finally {
          await context.close();
        }
      });
    }
  } finally {
    await browser?.close();
    await new Promise((ready) => server ? server.close(ready) : ready());
    await rm(folder, { recursive: true, force: true });
  }
});
