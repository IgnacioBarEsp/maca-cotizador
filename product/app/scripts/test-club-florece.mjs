// Club Florece v1.18 en Edge a 360 x 800, al 100 y al 200 % (#645).
// Monta el shell web actual con MemoryRecordStore y un puerto de Club en memoria (sesión local) en un navegador:
// NO es la prueba Worker de extremo a extremo; el camino real de sincronización vive en product/server y en #645.
// MACA_PLAYWRIGHT_MODULE may point to a local Playwright entry point; MACA_CLUB_CAPTURE_DIR saves optional captures.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { brokenWords, scaleEveryText, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

process.env.EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED = 'true';

const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const captures = process.env.MACA_CLUB_CAPTURE_DIR;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');

test('Club Florece v1.18 montado en Edge a 360 x 800 (sin Worker)', { timeout: 300_000 }, async (suite) => {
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
    const card = page.getByTestId('client-club');
    const rulesButton = page.getByTestId('club-rules-open');
    const rulesDialog = page.getByTestId('club-rules-dialog');
    const search = page.getByTestId('client-search');
    const cardText = () => card.innerText();
    const redemptions = () => page.evaluate(() => globalThis.clubRedemptions());
    const clubOrders = () => page.evaluate(() => globalThis.clubOrders());

    async function fresh() {
      await page.goto(url);
      await page.getByTestId('tab-clients').click();
      await search.waitFor();
    }
    async function open(name) {
      await search.fill(name);
      await page.getByRole('button', { name: new RegExp('^' + name) }).first().click();
      await card.waitFor();
    }
    async function capture(file) {
      await page.evaluate(() => document.fonts.ready.then(() => true));
      if (!captures) return;
      const dir = resolve(captures);
      await mkdir(dir, { recursive: true });
      await page.screenshot({ path: join(dir, 'club-florece-real-' + file + '.png'), animations: 'disabled' });
    }
    async function at200(file) {
      await setTextSize(page, 200);
      assert.deepEqual(await brokenWords(page, '[data-testid="client-club"]'), []);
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
    await page.getByTestId('tab-clients').click();

    await suite.test('3 de 8: puntos, regla exacta, ? con ventana y solo pedidos que sumaron', async () => {
      await search.waitFor();
      await open('Sofía Ficticia');
      assert.match(await cardText(), /3 de 8/);
      assert.match(await cardText(), /Faltan 5 sellos para el regalo\./);
      assert.equal(await page.getByTestId('club-dots').getAttribute('aria-label'), '3 sellos de 8');
      assert.equal(await rulesButton.getAttribute('aria-label'), 'Cómo suma un sello en Club Florece');
      await target(rulesButton);
      await rulesButton.click();
      assert.equal(await rulesDialog.evaluate((node) => node.open), true);
      const rules = await rulesDialog.innerText();
      assert.match(rules, /El pedido se entregó y está liquidado\./);
      assert.match(rules, /Lleva \$500 o más en ramos y detalles\./);
      assert.match(rules, /El envío, las cortesías y el regalo no suman\./);
      assert.match(rules, /Cuentan las entregas del 1 mar 2026 al 31 dic 2026\. Con 8 sellos, su arreglo sorpresa\./);
      await capture('reglas');
      await page.getByTestId('club-rules-close').click();
      assert.equal(await rulesDialog.evaluate((node) => node.open), false);
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'club-rules-open');
      assert.equal(await page.getByTestId('club-reward').count(), 0);
      const details = page.getByTestId('club-details');
      await details.locator('summary').click();
      await page.getByTestId('club-stamp-row').first().waitFor();
      assert.equal(await page.getByTestId('club-stamp-row').count(), 3);
      assert.match(await details.innerText(), /3 pedidos sumaron sello/);
      assert.match(await details.innerText(), /Sumó un sello/);
      assert.equal(await details.innerText().then((value) => /Ramo Sol|Ramo Bruma|Detalle Brisa|Ramo Nube/.test(value)), false);
      await capture('ficha');
      await at200('ficha');
    });

    await suite.test('8 de 8: canje con entrega y dedicatoria, nuevo jardín y deshacer antes de entregar', async () => {
      await fresh();
      await open('Elena Ficticia');
      assert.match(await cardText(), /Regalo listo/);
      assert.equal(await page.getByTestId('club-dots').getAttribute('aria-label'), '8 sellos de 8');
      assert.match(await cardText(), /¡Jardín completo! Puedes ofrecerle un arreglo sorpresa\./);
      const redeem = page.getByTestId('club-reward');
      await target(redeem);
      await capture('completo');
      await redeem.click();
      const reward = page.getByTestId('club-reward-screen');
      await reward.waitFor();
      assert.match(await reward.innerText(), /Arreglo sorpresa/);
      assert.match(await reward.innerText(), /Canje · 8 sellos/);
      const day = await page.getByTestId('club-gift-day').inputValue();
      assert.match(day, /^\d{4}-\d{2}-\d{2}$/);
      await page.getByTestId('club-gift-card').fill('Para ti, con cariño');
      await capture('canje');
      await setTextSize(page, 200);
      assert.deepEqual(await brokenWords(page, '[data-testid="club-reward-screen"]'), []);
      await setTextSize(page, 100);
      await page.getByTestId('club-reward-confirm').click();
      await card.waitFor();
      await page.getByTestId('club-status').filter({ hasText: /Canje guardado/ }).waitFor();
      assert.match(await cardText(), /0 de 8/);
      assert.match(await cardText(), /Regalo · tarjeta 1/);
      assert.match(await cardText(), /Por recoger ·/);
      const afterRedeem = await redemptions();
      assert.equal(afterRedeem.length, 1);
      assert.equal(afterRedeem[0].id, `cf-${afterRedeem[0].clientId}-1`);
      assert.equal(afterRedeem[0].undoneAt, null);
      const gift = (await clubOrders()).find((entry) => entry.id === afterRedeem[0].giftOrderId);
      assert.ok(gift, 'pedido de regalo guardado en la misma escritura');
      assert.equal(gift.fields.deliveryDate, day);
      assert.equal(gift.fields.cardMessage, 'Para ti, con cariño');
      const undo = page.getByTestId('club-undo');
      await target(undo);
      await capture('deshacer');
      await at200('deshacer');
      await undo.click();
      const undoDialog = page.getByRole('dialog', { name: '¿Deshacer el canje?' });
      await undoDialog.waitFor();
      assert.equal(await page.getByTestId('club-gift').count(), 1);
      await page.getByTestId('club-undo-yes').click();
      await page.getByTestId('club-status').filter({ hasText: /Canje deshecho/ }).waitFor();
      await page.waitForFunction(() => document.querySelector('[data-testid="club-dots"]')?.getAttribute('aria-label') === '8 sellos de 8');
      assert.match(await cardText(), /Regalo listo/);
      assert.equal(await page.getByTestId('club-gift').count(), 0);
      const afterUndo = await redemptions();
      assert.equal(afterUndo.length, 1);
      assert.ok(afterUndo[0].undoneAt, 'el canje queda deshecho y no se borra');
    });

    await suite.test('regalo entregado: no ofrece canje ni deshacer y refluye a 200 %', async () => {
      await fresh();
      await open('Inés Ficticia');
      const text = await cardText();
      assert.match(text, /0 de 8/);
      assert.equal(await page.getByTestId('club-reward').count(), 0);
      assert.equal(await page.getByTestId('club-undo').count(), 0);
      assert.equal(await page.getByTestId('club-gift').count(), 0);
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
