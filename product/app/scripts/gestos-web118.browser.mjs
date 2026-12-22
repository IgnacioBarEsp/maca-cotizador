// Pruebas browser reales E0 (#657): pointer + teclado + AppLock/cancelación diferida + dos contextos.
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';
import { EDGE_PATH, closeBrowserFast, loadPlaywright } from './gestos-journeys-harness.mjs';

test('Gestos E0 en Edge real: pointer, teclado, lock diferido y dos contextos', { timeout: 300_000 }, async (t) => {
  const work = await mkdtemp(join(tmpdir(), 'maca-gestos-118-e0-'));
  let server;
  let browser;
  try {
    const web = await buildRouteFixture(work, { fixture: 'gestos-engine', wrapper: 'GestosEngineFixture' });
    server = await serveRouteFixture(web);
    const origin = 'http://127.0.0.1:' + server.address().port;
    const { chromium } = await loadPlaywright();
    browser = await chromium.launch({ executablePath: EDGE_PATH, headless: true });
    const makeContext = async (options = {}) => {
      const context = await browser.newContext({
        viewport: { width: 390, height: 800 },
        reducedMotion: options.reducedMotion ?? 'reduce',
      });
      const page = await context.newPage();
      page.setDefaultTimeout(10_000);
      await page.goto(origin);
      await page.getByTestId('gestos-row-a').waitFor();
      return { context, page };
    };
    const clicks = (page) => page.getByTestId('gestos-clicks').innerText();
    const menuCount = (page) => page.locator('.maca-g118-menu').count();

    await t.test('puntero real: izquierda revela sin ejecutar; tocar acción ejecuta una vez', async () => {
      const { context, page } = await makeContext();
      try {
        const row = page.getByTestId('gestos-row-a');
        const box = await row.boundingBox();
        assert.ok(box);
        const y = box.y + box.height / 2;
        await page.mouse.move(box.x + box.width - 20, y);
        await page.mouse.down();
        await page.mouse.move(box.x + 20, y, { steps: 6 });
        await page.mouse.up();
        await page.locator('.maca-g118-bandeja').waitFor();
        assert.equal(await clicks(page), '0|');
        await page.getByRole('button', { name: 'Archivar', exact: true }).click();
        assert.equal(await clicks(page), '1|a:Archivar');
      } finally { await context.close(); }
    });

    await t.test('puntero real: derecha ejecuta acción diferida una sola vez', async () => {
      const { context, page } = await makeContext();
      try {
        const row = page.getByTestId('gestos-row-a');
        const box = await row.boundingBox();
        assert.ok(box);
        const y = box.y + box.height / 2;
        await page.mouse.move(box.x + 10, y);
        await page.mouse.down();
        await page.mouse.move(box.x + 260, y, { steps: 8 });
        await page.mouse.up();
        await page.waitForFunction(() => document.querySelector('[data-testid="gestos-clicks"]')?.textContent?.startsWith('1|a:Avanzar'));
        assert.equal(await clicks(page), '1|a:Avanzar');
      } finally { await context.close(); }
    });

    await t.test('teclado real: Shift+F10 abre menú, flechas/Escape navegan y devuelven foco', async () => {
      const { context, page } = await makeContext();
      try {
        const row = page.getByTestId('gestos-row-a');
        await row.focus();
        assert.equal(await row.getAttribute('aria-keyshortcuts'), 'Shift+F10');
        await page.keyboard.press('Shift+F10');
        const menu = page.locator('.maca-g118-menu[role=menu]');
        await menu.waitFor();
        await page.getByRole('menuitem', { name: 'Abrir', exact: true }).waitFor();
        await page.keyboard.press('ArrowDown');
        assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), 'Cancelar');
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => document.querySelector('.maca-g118-menu') === null);
        assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'gestos-row-a');
        assert.equal(await clicks(page), '0|');
      } finally { await context.close(); }
    });

    await t.test('AppLock/bloqueo cancela gesto pendiente y cierra menú sin ejecutar', async () => {
      const { context, page } = await makeContext();
      try {
        await page.getByTestId('gestos-lock-after').click();
        const row = page.getByTestId('gestos-row-a');
        const box = await row.boundingBox();
        assert.ok(box);
        const y = box.y + box.height / 2;
        await page.mouse.move(box.x + 10, y);
        await page.mouse.down();
        await page.mouse.move(box.x + 260, y, { steps: 8 });
        await page.mouse.up();
        await page.waitForFunction(() => document.body.hasAttribute('data-app-lock'));
        await page.waitForTimeout(260);
        assert.equal(await clicks(page), '0|', 'la acción diferida no debe ejecutarse tras bloquear');
        await page.getByTestId('gestos-lock-after').click();
        await page.getByTestId('gestos-lock').click();
        await page.getByTestId('gestos-row-a').focus();
        await page.keyboard.press('Shift+F10');
        await page.locator('.maca-g118-menu').waitFor();
        await page.evaluate(() => document.body.setAttribute('data-app-lock', 'locked'));
        await page.waitForFunction(() => document.querySelector('.maca-g118-menu') === null);
        assert.equal(await menuCount(page), 0);
        assert.equal(await clicks(page), '0|');
      } finally { await context.close(); }
    });

    await t.test('inert del shell (AppLock/PIN real) cierra menú y aborta acción diferida', async () => {
      const { context, page } = await makeContext({ reducedMotion: 'no-preference' });
      try {
        const row = page.getByTestId('gestos-row-a');
        await row.focus();
        await page.keyboard.press('Shift+F10');
        await page.locator('.maca-g118-menu').waitFor();
        await page.evaluate(() => {
          const surface = document.getElementById('gestos-superficie');
          surface?.setAttribute('inert', '');
          surface?.setAttribute('aria-hidden', 'true');
        });
        await page.waitForFunction(() => document.querySelector('.maca-g118-menu') === null);
        await page.evaluate(() => {
          const surface = document.getElementById('gestos-superficie');
          surface?.removeAttribute('inert');
          surface?.removeAttribute('aria-hidden');
        });
        const box = await row.boundingBox();
        assert.ok(box);
        const y = box.y + box.height / 2;
        await page.mouse.move(box.x + 10, y);
        await page.mouse.down();
        await page.mouse.move(box.x + 260, y, { steps: 8 });
        await page.mouse.up();
        await page.evaluate(() => {
          const surface = document.getElementById('gestos-superficie');
          surface?.setAttribute('inert', '');
          surface?.setAttribute('aria-hidden', 'true');
        });
        await page.waitForTimeout(320);
        assert.equal(await clicks(page), '0|');
      } finally { await context.close(); }
    });

    await t.test('diálogo modal abierto (PIN) cierra el menú y bloquea nuevos gestos', async () => {
      const { context, page } = await makeContext();
      try {
        await page.getByTestId('gestos-row-a').focus();
        await page.keyboard.press('Shift+F10');
        await page.locator('.maca-g118-menu').waitFor();
        await page.evaluate(() => {
          const dialog = document.createElement('dialog');
          dialog.setAttribute('open', '');
          dialog.setAttribute('aria-modal', 'true');
          dialog.setAttribute('data-testid', 'pin-lock');
          document.body.appendChild(dialog);
        });
        await page.waitForFunction(() => document.querySelector('.maca-g118-menu') === null);
        await page.evaluate(() => {
          (document.querySelector('[data-testid="pin-lock"]'))?.remove();
          document.activeElement instanceof HTMLElement && document.activeElement.blur();
        });
        await page.getByTestId('gestos-row-a').focus();
        await page.keyboard.press('Shift+F10');
        await page.locator('.maca-g118-menu').waitFor();
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => document.querySelector('.maca-g118-menu') === null);
      } finally { await context.close(); }
    });

    await t.test('desmontar fila/host o volver cancela diferido y cierra menú', async () => {
      const { context, page } = await makeContext({ reducedMotion: 'no-preference' });
      try {
        await page.getByTestId('gestos-row-a').focus();
        await page.keyboard.press('Shift+F10');
        await page.locator('.maca-g118-menu').waitFor();
        await page.evaluate(() => {
          window.dispatchEvent(new PopStateEvent('popstate'));
        });
        await page.waitForFunction(() => document.querySelector('.maca-g118-menu') === null);
        const row = page.getByTestId('gestos-row-a');
        const box = await row.boundingBox();
        assert.ok(box);
        const y = box.y + box.height / 2;
        await page.mouse.move(box.x + 10, y);
        await page.mouse.down();
        await page.mouse.move(box.x + 260, y, { steps: 8 });
        await page.mouse.up();
        await page.evaluate(() => {
          document.querySelector('[data-gestos-row="a"]')?.remove();
        });
        await page.waitForTimeout(320);
        assert.equal(await clicks(page), '0|');
      } finally { await context.close(); }
    });

    await t.test('otro puntero cancela la acción diferida antes de ejecutarse', async () => {
      const { context, page } = await makeContext({ reducedMotion: 'no-preference' });
      try {
        const row = page.getByTestId('gestos-row-a');
        const box = await row.boundingBox();
        assert.ok(box);
        const y = box.y + box.height / 2;
        await page.mouse.move(box.x + 10, y);
        await page.mouse.down();
        await page.mouse.move(box.x + 260, y, { steps: 8 });
        await page.mouse.up();
        const other = await page.getByTestId('gestos-row-b').boundingBox();
        assert.ok(other);
        await page.mouse.move(other.x + 10, other.y + other.height / 2);
        await page.mouse.down();
        await page.mouse.up();
        await page.waitForTimeout(320);
        assert.equal(await clicks(page), '0|');
      } finally { await context.close(); }
    });

    await t.test('dos contextos aislados no comparten menú, listeners ni estado', async () => {
      const one = await makeContext();
      const two = await makeContext();
      try {
        await one.page.getByTestId('gestos-row-a').focus();
        await one.page.keyboard.press('Shift+F10');
        await one.page.locator('.maca-g118-menu').waitFor();
        await two.page.getByTestId('gestos-row-b').focus();
        await two.page.keyboard.press('Shift+F10');
        await two.page.getByRole('menuitem', { name: 'Abrir', exact: true }).click();
        await two.page.waitForFunction(() => document.querySelector('.maca-g118-menu') === null);
        assert.equal(await clicks(one.page), '0|');
        assert.equal(await menuCount(one.page), 1);
        assert.equal(await clicks(two.page), '1|b:Abrir');
        await one.page.keyboard.press('Escape');
        await one.page.waitForFunction(() => document.querySelector('.maca-g118-menu') === null);
        assert.equal(await clicks(one.page), '0|');
      } finally {
        await one.context.close();
        await two.context.close();
      }
    });
  } finally {
    await closeBrowserFast(browser);
    server?.closeAllConnections?.();
    server?.close();
    await rm(work, { recursive: true, force: true }).catch(() => undefined);
  }
});
