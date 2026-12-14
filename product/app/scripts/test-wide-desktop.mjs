// P-42 (#348) in Edge: from 1024 px the five tabs leave the bottom bar and become a rail in the left margin of the 720 px
// column (P-36); at 360 px nothing changes. Fictitious data only (D-031).
// Run: node --test scripts/test-wide-desktop.mjs. MACA_PLAYWRIGHT_MODULE, MACA_TAPS_WEB (an exported web folder) and
// MACA_WIDE_CAPTURES (folder for the 1280 × 800 and 360 × 800 captures).
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { serveRouteFixture, skipWelcome } from './web-route-fixture.mjs';

const { chromium } = await import(process.env.MACA_PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.MACA_PLAYWRIGHT_MODULE)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const captureDir = process.env.MACA_WIDE_CAPTURES;
const app = resolve(import.meta.dirname, '..');

test('P-42: pestañas en riel a lo ancho, barra abajo en el teléfono', { timeout: 600000 }, async (t) => {
  const folder = await mkdtemp(join(await realpath(tmpdir()), 'maca-wide-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  let web = process.env.MACA_TAPS_WEB && resolve(process.env.MACA_TAPS_WEB);
  if (!web) {
    web = join(folder, 'web');
    await promisify(execFile)(process.execPath, [join(app, 'node_modules/expo/bin/cli'), 'export', '--platform', 'web', '--output-dir', web],
      { cwd: app, windowsHide: true, maxBuffer: 1 << 26, env: { ...process.env, EXPO_NO_TELEMETRY: '1', EXPO_PUBLIC_FIREBASE_API_KEY: 'ficticia' } });
  }
  const server = await serveRouteFixture(web);
  const browser = await chromium.launch({ executablePath: edge, headless: true });
  t.after(async () => { await browser.close(); server.close(); });
  const origin = 'http://127.0.0.1:' + server.address().port;

  const open = async (width, height = 800) => {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route(/^https?:/, (route) => (new URL(route.request().url()).origin === origin ? route.continue() : route.abort()));
    await page.goto(origin);
    await skipWelcome(page);
    await page.getByRole('tab', { name: 'Cotizar' }).filter({ visible: true }).waitFor();
    return { page, errors, context };
  };
  const capture = async (page, name) => {
    if (!captureDir) return;
    await mkdir(captureDir, { recursive: true });
    await page.screenshot({ path: join(captureDir, name + '.png') });
  };
  const tabs = async (page) => Promise.all((await page.getByRole('tab').filter({ visible: true }).all()).map((tab) => tab.boundingBox()));
  const column = (page) => page.getByRole('tab', { name: 'Cotizar' }).filter({ visible: true }).evaluate((tab) => {
    let node = tab.closest('[role="tablist"]').parentElement;
    const box = node.getBoundingClientRect();
    return { left: box.left, width: box.width };
  });

  for (const width of [1024, 1100, 1280, 1440]) {
    await t.test(`${width} px: riel de 168 px a la izquierda de la columna de 720 px, sin tocarla`, async () => {
      const { page, errors, context } = await open(width);
      const boxes = await tabs(page);
      assert.equal(boxes.length, 5);
      const { left, width: columnWidth } = await column(page);
      assert.equal(Math.round(columnWidth), 720, 'la columna sigue en 720 px');
      // Ronda 2 (Gemini, Blocker): three tracks; 208 px on the left at least, centered from 1160 px.
      assert.ok(Math.abs(left - Math.max(208, (width - 720) / 2)) <= 1, `la columna empieza en su pista (${left})`);
      assert.ok(width - left - 720 >= 24, 'queda pista a la derecha');
      for (const box of boxes) {
        assert.ok(box.x >= 16 && box.x + box.width <= left - 24 + 1, `cada pestaña deja 16 px afuera y 24 px de calle (${box.x}–${box.x + box.width})`);
        assert.ok(Math.abs(box.width - 168) <= 1, 'riel de 168 px, la fila entera se toca');
        assert.ok(box.height >= 48, 'objetivo táctil de 48');
      }
      for (let index = 1; index < boxes.length; index += 1) assert.ok(boxes[index].y > boxes[index - 1].y, 'una pestaña bajo la otra');
      await page.getByRole('tab', { name: 'Pedidos' }).filter({ visible: true }).click();
      assert.equal(await page.getByRole('tab', { name: 'Pedidos' }).filter({ visible: true }).getAttribute('aria-selected'), 'true');
      // The keyboard reaches the rail and each tab shows an ink focus ring.
      let ring = null;
      // The rail comes first in the DOM, so the first Tab presses reach it before the screen (Gemini, Question).
      for (let step = 0; step < 3 && !ring; step += 1) {
        await page.keyboard.press('Tab');
        ring = await page.evaluate(() => {
          const active = document.activeElement;
          if (!active?.closest('[data-maca-rail]') || active.getAttribute('role') !== 'tab') return null;
          const style = getComputedStyle(active);
          return { style: style.outlineStyle, width: style.outlineWidth, color: style.outlineColor };
        });
      }
      assert.deepEqual(ring, { style: 'solid', width: '2px', color: 'rgb(46, 74, 99)' }, 'anillo de foco de tinta en el riel');
      if (width === 1280 || width === 1024) {
        await page.locator('body').click({ position: { x: width - 5, y: 790 } });
        await capture(page, `p42-real-pedidos-${width}`);
        await page.getByRole('tab', { name: 'Cotizar' }).filter({ visible: true }).click();
        await capture(page, `p42-real-cotizar-${width}`);
      }
      assert.deepEqual(errors, []);
      await context.close();
    });
  }

  for (const width of [360, 768]) {
    await t.test(`${width} px: la barra sigue abajo, igual que antes`, async () => {
      const { page, errors, context } = await open(width);
      const boxes = await tabs(page);
      assert.equal(boxes.length, 5);
      for (const box of boxes) assert.ok(box.y + box.height > 800 - 80, 'la barra vive al pie');
      for (let index = 1; index < boxes.length; index += 1) assert.ok(Math.abs(boxes[index].y - boxes[0].y) < 1, 'en una sola fila');
      if (width === 360) await capture(page, 'p42-real-cotizar-360');
      assert.deepEqual(errors, []);
      await context.close();
    });
  }
});
