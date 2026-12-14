// Club Florece en la ficha de la clienta (#199, P-28 «A3 con cambios») en Edge a 360 × 800, al 100 y al 200 %.
// MACA_PLAYWRIGHT_MODULE may point to a local Playwright entry point; MACA_CLUB_CAPTURE_DIR saves the captures.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { brokenWords, scaleEveryText, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const captures = process.env.MACA_CLUB_CAPTURE_DIR;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');

test('Club Florece en Edge a 360 × 800', { timeout: 300_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-club-florece-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'club-florece', wrapper: 'ClubFloreceFixture' }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    const context = await browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
    await scaleEveryText(context);
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date('2026-12-14T18:00:00Z'));
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    const url = 'http://127.0.0.1:' + server.address().port;
    const button = (name) => page.getByRole('button', { name, exact: true });
    const card = page.getByTestId('club-florece');
    const cardText = () => card.innerText();
    async function open(name) {
      await page.getByRole('tab', { name: 'Clientes', exact: true }).click();
      await page.getByRole('button', { name: new RegExp('^' + name) }).first().click();
      await card.waitFor();
    }
    async function back() {
      await button('Regresar a Clientes').click();
    }
    async function capture(file) {
      await card.scrollIntoViewIfNeeded();
      await page.evaluate(() => document.fonts.ready.then(() => true));
      if (!captures) return;
      const dir = resolve(captures);
      await mkdir(dir, { recursive: true });
      await page.screenshot({ path: join(dir, 'club-florece-real-' + file + '.png'), animations: 'disabled' });
    }
    async function at200(file) {
      await setTextSize(page, 200);
      assert.deepEqual(await brokenWords(page, '[data-testid="club-florece"]'), []);
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(width <= 361, 'sin desborde horizontal: ' + width);
      await capture(file + '-200');
      await setTextSize(page, 100);
    }
    async function target(locator) {
      const box = await locator.boundingBox();
      assert.ok(box && box.width >= 48 && box.height >= 48, JSON.stringify(box));
    }
    await page.goto(url);

    await suite.test('3 de 8: la regla exacta, la fecha sin año y los motivos calculados', async () => {
      await open('Sofía Ficticia');
      const text = await cardText();
      assert.match(text, /3 de 8/);
      assert.match(text, /d'tallitos · hasta el 31 de diciembre/);
      assert.match(text, /Cuenta el pedido que ya llegó, pagado y con el mínimo del Club · faltan 5/);
      assert.doesNotMatch(text, /2026|Canjear|Deshacer|ver pedido|No cuenta/);
      assert.doesNotMatch(text, /\$|entregado|cancelado/);
      const body = await page.locator('body').innerText();
      for (const motive of ["sumó 1 d'tallito", 'aún no se entrega', 'falta terminar de pagar', 'pedido sin el mínimo del Club', 'fuera de las fechas del Club']) {
        assert.ok(body.includes(motive), motive);
      }
      await capture('ficha');
      await at200('ficha');
      await back();
    });

    await suite.test('8 de 8: un canje, «Deshacer» de 48 px y la tarjeta vuelve al deshacer', async () => {
      await open('Elena Ficticia');
      assert.match(await cardText(), /8 de 8 d'tallitos · jardín completo/);
      assert.match(await cardText(), /El canje se guarda solo en este teléfono/);
      assert.doesNotMatch(await cardText(), /sincroniz|servidor/i);
      const redeem = button("Canjear d'tallito sorpresa");
      assert.equal(await redeem.count(), 1);
      await capture('completo');
      await redeem.click();
      await page.getByText('Tarjeta 1 canjeada', { exact: true }).waitFor();
      assert.match(await cardText(), /Club Florece · tarjeta 2/);
      assert.match(await cardText(), /0 de 8/);
      assert.equal(await redeem.count(), 0);
      const undo = button('Deshacer canje de la tarjeta 1');
      await target(undo);
      const meta = JSON.parse(await page.evaluate(() => globalThis.clubMeta()));
      assert.equal(meta.length, 1);
      assert.equal(meta[0].id.endsWith('-1'), true);
      await capture('deshacer');
      await at200('deshacer');
      await undo.click();
      await redeem.waitFor();
      assert.match(await cardText(), /8 de 8/);
      const undone = JSON.parse(await page.evaluate(() => globalThis.clubMeta()));
      assert.ok(undone[0].undoneAt);
      await back();
    });

    await suite.test('debe 1: el regalo entregado no tiene «Deshacer»', async () => {
      await open('Inés Ficticia');
      const text = await cardText();
      assert.match(text, /0 de 8 d'tallitos · debe 1 d'tallito/);
      assert.match(text, /faltan 9 para otro regalo/);
      assert.equal(await page.getByRole('button', { name: /^Deshacer/ }).count(), 0);
      await capture('debe');
      await at200('debe');
    });

    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
    await rm(folder, { recursive: true, force: true });
  }
});
