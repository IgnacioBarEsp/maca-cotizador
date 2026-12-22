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
const browserName = process.env.MACA_BROWSER === 'webkit' ? 'webkit' : 'edge';
const { chromium, webkit } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const out = resolve(process.env.MACA_V118_CAPTURE_DIR ?? join(tmpdir(), 'v118-pedidos-captures'));
await mkdir(out, { recursive: true });
const knownWebkitWarning = (text) => browserName === 'webkit' && text === 'Viewport argument key "interactive-widget" not recognized and ignored.';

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

const dialogInfo = async (page, testId) => page.evaluate((id) => {
  const dialog = document.querySelector(`[data-testid="${id}"]`);
  const active = document.activeElement;
  return {
    open: dialog instanceof HTMLDialogElement && dialog.open,
    modal: dialog instanceof HTMLDialogElement && dialog.matches(':modal'),
    inside: Boolean(dialog && active && dialog.contains(active)),
    activeTestId: active && active.getAttribute ? active.getAttribute('data-testid') : null,
    activeText: active && active.textContent ? active.textContent.trim() : '',
    activeId: active && active.id ? active.id : null,
  };
}, testId);

async function runKeyboardChecks(page) {
  // Apartar: teclado abre Cuándo, foco dentro, flecha + Enter elige día, Escape cierra y devuelve al disparador.
  await page.goto(`${url}/?screen=booking&night=0&still=1`, { waitUntil: 'load' });
  await page.locator(WAIT.booking).first().waitFor({ state: 'visible' });
  const whenRow = page.locator('[data-testid="book-row-when"]');
  await whenRow.focus();
  await page.keyboard.press('Enter');
  await page.locator('[data-testid="book-sheet-when"]').waitFor({ state: 'visible' });
  await page.waitForTimeout(60);
  const when = await dialogInfo(page, 'book-sheet-when');
  assert.ok(when.open && when.modal && when.inside, 'Cuándo debe abrir como modal nativo con foco dentro');
  const startDay = await page.evaluate(() => document.activeElement?.getAttribute('data-day') ?? null);
  assert.ok(startDay && await page.evaluate(() => document.activeElement?.getAttribute('aria-pressed')) === 'true', 'Cuándo debe enfocar el día elegido');
  await page.keyboard.press('ArrowRight');
  const nextDay = await page.evaluate(() => document.activeElement?.getAttribute('data-day') ?? null);
  assert.ok(nextDay && nextDay !== startDay, 'La flecha debe mover el foco a otro día');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(60);
  const picked = await page.evaluate(() => ({
    pressed: document.activeElement?.getAttribute('aria-pressed') ?? null,
    input: document.getElementById('b.day')?.value ?? null,
  }));
  assert.equal(picked.pressed, 'true', 'Enter debe elegir el día enfocado');
  assert.equal(picked.input, nextDay, 'El día elegido debe quedar en el borrador');
  await page.keyboard.press('Escape');
  await page.locator('[data-testid="book-sheet-when"]').waitFor({ state: 'detached' });
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'book-row-when', 'Escape debe devolver el foco al disparador');
  await page.keyboard.press('Enter');
  await page.locator('[data-testid="book-sheet-when"]').waitFor({ state: 'visible' });
  await page.waitForTimeout(60);
  assert.equal(await page.evaluate(() => document.getElementById('b.day')?.value ?? null), nextDay, 'Escape no debe borrar el borrador');
  await page.keyboard.press('Escape');
  await page.locator('[data-testid="book-sheet-when"]').waitFor({ state: 'detached' });

  // Apartar: Pago abre con foco lógico y Escape vuelve al disparador.
  const payRow = page.locator('[data-testid="book-row-pay"]');
  await payRow.focus();
  await page.keyboard.press('Enter');
  await page.locator('[data-testid="book-sheet-pay"]').waitFor({ state: 'visible' });
  await page.waitForTimeout(60);
  const pay = await dialogInfo(page, 'book-sheet-pay');
  assert.ok(pay.open && pay.modal && pay.inside && pay.activeId === 'b.amt', 'Pago debe enfocar el importe dentro del modal');
  await page.keyboard.press('Escape');
  await page.locator('[data-testid="book-sheet-pay"]').waitFor({ state: 'detached' });
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'book-row-pay', 'Escape en Pago debe devolver el foco al disparador');

  // F9: radiogroup tecleable y etiquetas correctas.
  await page.goto(`${url}/?screen=mis-pedidos&night=0&still=1`, { waitUntil: 'load' });
  await page.locator(WAIT['mis-pedidos']).first().waitFor({ state: 'visible' });
  const firstTab = page.locator('[data-testid="mis-pedidos-tab-entregados"]');
  await firstTab.focus();
  assert.equal(await firstTab.getAttribute('aria-checked'), 'true');
  assert.equal(await firstTab.getAttribute('aria-pressed'), null);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(60);
  const secondTab = page.locator('[data-testid="mis-pedidos-tab-archivados"]');
  assert.equal(await secondTab.getAttribute('aria-checked'), 'true');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'mis-pedidos-tab-archivados');

  // Mis pedidos: Reactivar abre modal, enfoca Conservar cancelado y Escape devuelve el foco.
  await page.goto(`${url}/?screen=mis-cancelados&night=0&still=1`, { waitUntil: 'load' });
  await page.locator(WAIT['mis-cancelados']).first().waitFor({ state: 'visible' });
  const reopen = page.locator('[data-testid="mis-pedidos-reopen"]').first();
  await reopen.focus();
  await page.keyboard.press('Enter');
  await page.locator('[data-testid="mis-pedidos-reopen-dialog"]').waitFor({ state: 'visible' });
  await page.waitForTimeout(60);
  const reopenInfo = await dialogInfo(page, 'mis-pedidos-reopen-dialog');
  assert.ok(reopenInfo.open && reopenInfo.modal && reopenInfo.inside && reopenInfo.activeText === 'Conservar cancelado', 'Reactivar debe enfocar la opción segura dentro del modal');
  await page.keyboard.press('Escape');
  await page.locator('[data-testid="mis-pedidos-reopen-dialog"]').waitFor({ state: 'detached' });
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'mis-pedidos-reopen');

  // Comanda: Ver cotización y Reabrir pedido abren modal con foco dentro y Escape devuelve el foco.
  await page.goto(`${url}/?screen=comanda&night=0&still=1`, { waitUntil: 'load' });
  await page.locator(WAIT.comanda).first().waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.activeElement?.getAttribute('data-testid') === 'order-summary');
  const viewQuote = page.locator('[data-testid="order-view-quote"]');
  await viewQuote.focus();
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'order-view-quote');
  await page.keyboard.press('Enter');
  await page.locator('[data-testid="order-quote-view"]').waitFor({ state: 'visible' });
  await page.waitForTimeout(60);
  const quoteInfo = await dialogInfo(page, 'order-quote-view');
  assert.ok(quoteInfo.open && quoteInfo.modal && quoteInfo.inside && quoteInfo.activeText === 'Cerrar', 'Ver cotización debe enfocar Cerrar dentro del modal');
  await page.keyboard.press('Escape');
  await page.locator('[data-testid="order-quote-view"]').waitFor({ state: 'detached' });
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'order-view-quote');

  await page.goto(`${url}/?screen=cancel&night=0&still=1`, { waitUntil: 'load' });
  await page.locator(WAIT.cancel).first().waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.activeElement?.getAttribute('data-testid') === 'order-summary');
  const reopenOrder = page.locator('[data-testid="order-reopen"]');
  if (await reopenOrder.count()) {
    await reopenOrder.focus();
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'order-reopen');
    await page.keyboard.press('Enter');
    await page.locator('[data-testid="order-reopen-dialog"]').waitFor({ state: 'visible' });
    await page.waitForTimeout(60);
    const orderReopenInfo = await dialogInfo(page, 'order-reopen-dialog');
    assert.ok(orderReopenInfo.open && orderReopenInfo.modal && orderReopenInfo.inside && orderReopenInfo.activeText === 'Conservar cancelado', 'Reabrir pedido debe enfocar la opción segura dentro del modal');
    await page.keyboard.press('Escape');
    await page.locator('[data-testid="order-reopen-dialog"]').waitFor({ state: 'detached' });
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'order-reopen');
  }
}

const server = await serveRouteFixture(await buildRouteFixture(await mkdtemp(join(tmpdir(), 'orders-v118-')), {
  fixture: 'Orders118Fixture', wrapper: 'Orders118Fixture',
}));
const url = 'http://127.0.0.1:' + server.address().port;
const browser = browserName === 'webkit'
  ? await webkit.launch({ headless: true })
  : await chromium.launch({ executablePath: edge, headless: true });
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
      page.on('console', (message) => { if (message.type() === 'error' && !knownWebkitWarning(message.text())) errors.push(`${theme} ${width}: ${message.text()}`); });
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
  const keyboardContext = await browser.newContext({
    viewport: { width: 360, height: 800 },
    reducedMotion: 'reduce',
    deviceScaleFactor: 1,
  });
  await scaleEveryText(keyboardContext);
  const keyboardPage = await keyboardContext.newPage();
  keyboardPage.setDefaultTimeout(15000);
  keyboardPage.on('pageerror', (error) => errors.push(`keyboard: ${error.message}`));
  keyboardPage.on('console', (message) => { if (message.type() === 'error' && !knownWebkitWarning(message.text())) errors.push(`keyboard: ${message.text()}`); });
  await keyboardPage.route('**/*', (route) => {
    const target = new URL(route.request().url());
    if (target.origin === url) return route.continue();
    if (['data:', 'blob:', 'about:'].includes(target.protocol)) return route.continue();
    errors.push(`external ${target.origin}`);
    return route.abort();
  });
  await runKeyboardChecks(keyboardPage);
  await keyboardContext.close();
} finally {
  await browser.close();
  await new Promise((done) => server.close(done));
}
assert.deepEqual(errors, [], 'errores de consola o externos');
console.log(JSON.stringify({ captures: report.length, files: report, errors }, null, 2));
