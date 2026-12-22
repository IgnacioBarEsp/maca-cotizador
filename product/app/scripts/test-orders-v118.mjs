// #648 · Evidencia local ficticia v1.18: Apartar, Agenda Corcho y comanda (con saldo y cancelada con crédito)
// a 360, 390 y 1280 px en día y noche, con movimiento reducido y comprobación al 200 %.
// Uso: node scripts/test-orders-v118.mjs
//   MACA_PLAYWRIGHT_MODULE  ruta al index.mjs de Playwright sin node_modules
//   MACA_V118_CAPTURE_DIR   carpeta de capturas (por omisión, temporal local)
import assert from 'node:assert/strict';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { scaleEveryText, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const out = resolve(process.env.MACA_V118_CAPTURE_DIR ?? join(tmpdir(), 'v118-pedidos-captures'));
await mkdir(out, { recursive: true });

const SCREENS = ['booking', 'agenda', 'comanda', 'cancel', 'mis-pedidos', 'mis-archivados', 'mis-cancelados', 'papelera'];
const WIDTHS = [360, 390, 1280];
const THEMES = ['dia', 'noche'];
const WAIT = {
  booking: '[data-testid="book-confirm"]',
  agenda: '[data-testid="agenda-page"]',
  comanda: '[data-testid="order-detail"]',
  cancel: '[data-testid="order-detail"]',
  'mis-pedidos': '[data-testid="mis-pedidos-screen"]',
  'mis-archivados': '[data-testid="mis-pedidos-screen"]',
  'mis-cancelados': '[data-testid="mis-pedidos-screen"]',
  papelera: '[data-testid="bin-screen"]',
};

const server = await serveRouteFixture(await buildRouteFixture(await mkdtemp(join(tmpdir(), 'orders-v118-')), {
  fixture: 'Orders118Fixture', wrapper: 'Orders118Fixture',
}));
const url = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ executablePath: edge, headless: true });
const errors = [];
const report = [];
try {
  for (const theme of THEMES) {
    for (const width of WIDTHS) {
      const context = await browser.newContext({
        viewport: { width, height: width === 1280 ? 900 : 800 },
        reducedMotion: 'reduce',
        deviceScaleFactor: 1,
      });
      await scaleEveryText(context);
      const page = await context.newPage();
      page.setDefaultTimeout(15000);
      page.on('pageerror', (error) => errors.push(`${theme} ${width}: ${error.message}`));
      page.on('console', (message) => { if (message.type() === 'error') errors.push(`${theme} ${width}: ${message.text()}`); });
      await page.route('**/*', (route) => {
        const target = new URL(route.request().url());
        if (target.origin === url) return route.continue();
        if (['data:', 'blob:', 'about:'].includes(target.protocol)) return route.continue();
        errors.push(`external ${target.origin}`);
        return route.abort();
      });
      for (const screen of SCREENS) {
        const query = new URLSearchParams({ screen, night: theme === 'noche' ? '1' : '0', still: '1' }).toString();
        await page.goto(`${url}/?${query}`, { waitUntil: 'load' });
        await page.locator(WAIT[screen]).first().waitFor({ state: 'visible' });
        await page.evaluate(async () => { await document.fonts.ready; });
        await page.waitForTimeout(180);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert.ok(overflow <= 1, `${theme} ${width} ${screen}: desborde horizontal ${overflow}`);
        const name = `${screen}-${width}-${theme}.png`;
        await page.screenshot({ path: join(out, name), animations: 'disabled' });
        report.push(name);
        if (screen === 'booking') {
          await page.locator('[data-testid="book-row-when"]').click();
          await page.locator('[data-testid="book-sheet-when"]').waitFor({ state: 'visible' });
          await page.waitForTimeout(80);
          const calName = `calendar-${width}-${theme}.png`;
          await page.screenshot({ path: join(out, calName), animations: 'disabled' });
          report.push(calName);
        }
      }
      // Al 200 % en 390 (día y noche) y en 360 (día): nada se sale de la pantalla.
      if (width === 390 || (width === 360 && theme === 'dia')) {
        await setTextSize(page, 200);
        for (const screen of SCREENS) {
          const query = new URLSearchParams({ screen, night: theme === 'noche' ? '1' : '0', still: '1' }).toString();
          await page.goto(`${url}/?${query}`, { waitUntil: 'load' });
          await page.locator(WAIT[screen]).first().waitFor({ state: 'visible' });
          await page.evaluate(async () => { await document.fonts.ready; });
          await page.waitForTimeout(120);
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
          assert.ok(overflow <= 1, `${theme} ${width} ${screen} 200%: desborde ${overflow}`);
          if (width === 390 && theme === 'dia') {
            const name = `${screen}-${width}-${theme}-200.png`;
            await page.screenshot({ path: join(out, name), animations: 'disabled' });
            report.push(name);
          }
        }
        await setTextSize(page, 100);
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
  await new Promise((done) => server.close(done));
}
assert.deepEqual(errors, [], 'errores de consola o externos');
console.log(JSON.stringify({ captures: report.length, files: report, errors }, null, 2));
