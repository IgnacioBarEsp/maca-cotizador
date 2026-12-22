// Prueba browser real (#657): filas sintéticas de Inicio (pedidos/cotizaciones) y catálogo desde Cotizar.
// Usa el motor único y el host protegido; no toca dominio, Worker, D1 ni datos reales.
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';
import { closeBrowserFast, launchEdge, loadPlaywright } from './gestos-journeys-harness.mjs';

async function waitFor(page, fn, arg, timeout = 8_000) {
  const end = Date.now() + timeout;
  let last;
  while (Date.now() < end) {
    last = await page.evaluate(fn, arg);
    if (last) return last;
    await page.waitForTimeout(40);
  }
  throw new Error(`espera agotada: ${JSON.stringify(last)}`);
}

test('Gestos #657 · Inicio (cotizaciones/pedidos) y catálogo desde Cotizar en Edge real', { timeout: 300_000 }, async (t) => {
  const work = await mkdtemp(join(tmpdir(), 'maca-gestos-118-inicio-'));
  let server;
  let browser;
  const errors = [];
  try {
    const web = await buildRouteFixture(work, { fixture: 'gestos-inicio', wrapper: 'GestosInicioFixture' });
    server = await serveRouteFixture(web);
    const origin = `http://127.0.0.1:${server.address().port}`;
    const playwright = await loadPlaywright();
    browser = await launchEdge(playwright);
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10_000);
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin === origin) return route.continue();
      return route.abort();
    });

    const logs = () => page.evaluate(() => JSON.parse(document.body.dataset.gestosInicioLog || '[]'));
    const clearLogs = () => page.evaluate(() => {
      document.body.dataset.gestosInicioLog = '[]';
      globalThis.__MACA_GESTOS_INICIO_LOG__ = [];
    });
    const row = (kind, id) => page.locator(`[data-gestos-inicio-fila="${kind}"][data-gestos-inicio-id="${id}"]`);
    const menu = () => page.locator('.maca-g118-menu[role=menu]');
    const swipe = async (locator, dx) => {
      const box = await locator.boundingBox();
      assert.ok(box, 'fila visible con caja');
      const y = box.y + box.height / 2;
      const startX = dx < 0 ? box.x + box.width - 18 : box.x + 18;
      await page.mouse.move(startX, y);
      await page.mouse.down();
      await page.mouse.move(startX + dx, y, { steps: 8 });
      await page.mouse.up();
    };
    const longPress = async (locator) => {
      const box = await locator.boundingBox();
      assert.ok(box);
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(560);
      await page.mouse.up();
    };

    await page.goto(origin);
    await page.getByTestId('home-body').waitFor({ state: 'visible', timeout: 30_000 });
    await page.evaluate(async () => { await document.fonts.ready; });
    await waitFor(page, () => {
      const rows = Array.from(document.querySelectorAll('[data-gestos-inicio-fila]'));
      return rows.length >= 5 && rows.every((el) => el.getAttribute('aria-keyshortcuts') === 'Shift+F10');
    });
    await t.test('host único y solo filas autorizadas marcadas con Shift+F10', async () => {
      const state = await page.evaluate(() => ({
        hosts: document.querySelectorAll('[data-gestos-host]').length,
        quoteRows: document.querySelectorAll('[data-gestos-inicio-fila="quote"]').length,
        orderRows: document.querySelectorAll('[data-gestos-inicio-fila="order"]').length,
        shortcuts: ['q1', 'q2', 'o1', 'o2'].map((id) => {
          const el = document.querySelector(`[data-gestos-inicio-id="${id}"]`);
          return el?.getAttribute('aria-keyshortcuts') ?? null;
        }),
      }));
      assert.equal(state.hosts, 1);
      assert.ok(state.quoteRows >= 3, `filas de cotización reales: ${state.quoteRows}`);
      assert.ok(state.orderRows >= 2, `filas de pedido reales: ${state.orderRows}`);
      assert.deepEqual(state.shortcuts, ['Shift+F10', 'Shift+F10', 'Shift+F10', 'Shift+F10']);
      for (const id of ['q1', 'q2', 'o1', 'o2']) {
        const box = await page.locator(`[data-gestos-inicio-id="${id}"]`).boundingBox();
        assert.ok(box && box.height >= 47.5, `${id} conserva objetivo de 48 px`);
      }
    });

    await t.test('cotización q1: clic derecho abre menú canónico y cada acción usa su id', async () => {
      await clearLogs();
      await row('quote', 'q1').click({ button: 'right' });
      await menu().waitFor({ state: 'visible' });
      assert.equal(await menu().locator('h2').textContent(), 'Ramo ficticio uno');
      for (const label of ['Abrir la cotización', 'Compartir por WhatsApp', 'Copiar el mensaje', 'Guardar como ramo nuevo', 'Archivar', 'Eliminar']) {
        await menu().getByRole('menuitem', { name: label, exact: true }).waitFor();
      }
      await menu().getByRole('menuitem', { name: 'Abrir la cotización', exact: true }).click();
      await waitFor(page, () => JSON.parse(document.body.dataset.gestosInicioLog || '[]').some((e) => e.tipo === 'abrir-cotizacion' && e.id === 'q1'));
      const list = await logs();
      assert.equal(list.filter((e) => e.tipo === 'abrir-cotizacion').length, 1);
      assert.ok(!list.some((e) => e.id === 'q2'), 'no salta a otra entidad');
    });

    await t.test('cotización q1: teclado abre/cierra con foco y Escape; bandeja Compartir no ejecuta al soltar', async () => {
      await clearLogs();
      await row('quote', 'q1').focus();
      await page.keyboard.press('Shift+F10');
      await menu().waitFor({ state: 'visible' });
      await page.keyboard.press('Escape');
      await menu().waitFor({ state: 'detached' });
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-gestos-inicio-id')), 'q1');
      assert.deepEqual(await logs(), []);

      await swipe(row('quote', 'q1'), -170);
      const tray = page.locator('.maca-g118-bandeja');
      await tray.waitFor({ state: 'visible' });
      await tray.getByRole('button', { name: 'Compartir', exact: true }).waitFor();
      await tray.getByRole('button', { name: 'Más', exact: true }).waitFor();
      assert.deepEqual(await logs(), [], 'deslizar a la izquierda solo revela');
      await tray.getByRole('button', { name: 'Compartir', exact: true }).click();
      await waitFor(page, () => JSON.parse(document.body.dataset.gestosInicioLog || '[]').some((e) => e.tipo === 'preview' && e.id === 'q1'), undefined, 12_000);
    });

    await t.test('cotización q1: mantener 500 ms abre menú; derecha no ejecuta en Inicio', async () => {
      await clearLogs();
      await longPress(row('quote', 'q1'));
      await menu().waitFor({ state: 'visible' });
      await menu().getByRole('menuitem', { name: 'Copiar el mensaje', exact: true }).waitFor();
      await page.keyboard.press('Escape');
      await menu().waitFor({ state: 'detached' });
      await swipe(row('quote', 'q1'), 220);
      await page.waitForTimeout(320);
      assert.deepEqual(await logs(), []);
      assert.equal(await page.getByTestId('home-body').count(), 1);
    });

    await t.test('cotización convertida q2: solo Ver comprobante/Ver pedido/Archivar sin compartir ni eliminar', async () => {
      await clearLogs();
      await row('quote', 'q2').click({ button: 'right' });
      await menu().waitFor({ state: 'visible' });
      assert.equal(await menu().locator('p').textContent(), 'Ya es pedido');
      const labels = await menu().getByRole('menuitem').allTextContents();
      assert.deepEqual(labels.map((s) => s.trim()), ['Ver el comprobante', 'Ver el pedido', 'Archivar']);
      await menu().getByRole('menuitem', { name: 'Ver el comprobante', exact: true }).click();
      await waitFor(page, () => JSON.parse(document.body.dataset.gestosInicioLog || '[]').some((e) => e.tipo === 'abrir-pedido' && e.id === 'o9' && e.extra === true));
      assert.ok(!(await logs()).some((e) => e.id === 'q1'));
    });

    await t.test('Eliminar pide confirmación y ofrece Deshacer con la misma fila', async () => {
      await clearLogs();
      await row('quote', 'q1').click({ button: 'right' });
      await menu().waitFor({ state: 'visible' });
      await menu().getByRole('menuitem', { name: 'Eliminar', exact: true }).click();
      await page.getByTestId('home-bin-sheet').waitFor({ state: 'visible' });
      assert.ok((await page.getByTestId('home-bin-sheet').textContent()).includes('Ramo ficticio uno'));
      assert.deepEqual(await logs(), [], 'confirmar antes de escribir');
      await page.getByTestId('home-bin-keep').click();
      await page.getByTestId('home-bin-sheet').waitFor({ state: 'detached' });
      assert.deepEqual(await logs(), []);

      await row('quote', 'q1').click({ button: 'right' });
      await menu().waitFor({ state: 'visible' });
      await menu().getByRole('menuitem', { name: 'Eliminar', exact: true }).click();
      await page.getByTestId('home-bin-confirm').click();
      await page.getByTestId('home-bin-notice').waitFor({ state: 'visible' });
      const moved = await logs();
      assert.deepEqual(moved.filter((e) => e.tipo === 'mover-papelera'), [{ tipo: 'mover-papelera', id: 'q1' }]);
      const undoBox = await page.getByTestId('home-bin-undo').boundingBox();
      assert.ok(undoBox && undoBox.height >= 47.5, 'Deshacer mide 48 px');
      await page.getByTestId('home-bin-undo').click();
      await waitFor(page, () => JSON.parse(document.body.dataset.gestosInicioLog || '[]').some((e) => e.tipo === 'deshacer-papelera' && e.id === 'q1' && e.extra === 'op-q1'));
      await page.getByTestId('home-bin-notice').waitFor({ state: 'detached' });
    });

    await t.test('pedidos de Inicio: menú y bandeja con acciones autorizadas de su dueño; derecha inerte', async () => {
      await clearLogs();
      await page.getByTestId('home-agenda').waitFor({ state: 'visible' });
      await row('order', 'o1').click({ button: 'right' });
      await menu().waitFor({ state: 'visible' });
      assert.equal(await menu().locator('h2').textContent(), 'Pedido ficticio uno');
      const labels = (await menu().getByRole('menuitem').allTextContents()).map((s) => s.trim());
      assert.deepEqual(labels, ['Siguiente paso', 'Copiar folio', 'Cancelar pedido']);
      await menu().getByRole('menuitem', { name: 'Siguiente paso', exact: true }).click();
      await waitFor(page, () => JSON.parse(document.body.dataset.gestosInicioLog || '[]').some((e) => e.tipo === 'avanzar' && e.id === 'o1'));

      await clearLogs();
      await swipe(row('order', 'o1'), -230);
      const tray = page.locator('.maca-g118-bandeja');
      await tray.waitFor({ state: 'visible' });
      await tray.getByRole('button', { name: 'Cobrar', exact: true }).waitFor();
      await tray.getByRole('button', { name: 'Entrega', exact: true }).waitFor();
      await tray.getByRole('button', { name: 'Más', exact: true }).waitFor();
      assert.deepEqual(await logs(), []);
      await tray.getByRole('button', { name: 'Cobrar', exact: true }).click();
      await waitFor(page, () => JSON.parse(document.body.dataset.gestosInicioLog || '[]').some((e) => e.tipo === 'cobrar' && e.id === 'o1'));

      await clearLogs();
      await swipe(row('order', 'o2'), 240);
      await page.waitForTimeout(320);
      assert.deepEqual(await logs(), []);
    });

    await t.test('catálogo desde Cotizar: móvil con hoja 48 px, menú Cotizar/Favoritos por tarjeta exacta', async () => {
      await page.setViewportSize({ width: 390, height: 800 });
      await page.goto(`${origin}/?vista=catalogo`);
      await page.getByTestId('catalog-title').waitFor({ state: 'visible', timeout: 20_000 });
      const card = page.getByTestId('home-card-0');
      await card.waitFor({ state: 'visible' });
      await page.evaluate(async () => { await document.fonts.ready; });
      await waitFor(page, () => document.querySelector('[data-testid="home-card-0"]')?.getAttribute('aria-keyshortcuts') === 'Shift+F10');
      assert.equal(await card.getAttribute('aria-keyshortcuts'), 'Shift+F10');
      const key = await card.getAttribute('data-gestos-cotizar-ramo');
      assert.ok(key);
      const [firstId, firstSize] = JSON.parse(key);
      await card.click({ button: 'right' });
      const catalogoMenu = page.locator('.maca-g118-menu[role=menu]');
      await catalogoMenu.waitFor({ state: 'visible' });
      assert.ok((await catalogoMenu.getAttribute('class')).includes('hoja'), 'teléfono usa hoja inferior');
      const labels = (await catalogoMenu.getByRole('menuitem').allTextContents()).map((s) => s.trim());
      assert.deepEqual(labels, ['Cotizar este ramo', 'Añadir a Favoritos']);
      for (const item of await catalogoMenu.getByRole('menuitem').all()) {
        const box = await item.boundingBox();
        assert.ok(box && box.height >= 47.5, 'acción de menú >= 48 px');
      }
      await clearLogs();
      await catalogoMenu.getByRole('menuitem', { name: 'Cotizar este ramo', exact: true }).click();
      await waitFor(page, () => JSON.parse(document.body.dataset.gestosInicioLog || '[]').some((e) => e.tipo === 'home'));
      const first = (await logs())[0];
      assert.equal(first.tipo, 'home');
      assert.equal(first.extra.kind, 'bouquet');
      assert.equal(first.extra.id, firstId);
      assert.equal(first.extra.sizeId, firstSize);

      await clearLogs();
      const secondCard = page.getByTestId('home-card-1');
      await secondCard.waitFor({ state: 'visible' });
      const key2 = await secondCard.getAttribute('data-gestos-cotizar-ramo');
      const [secondId] = JSON.parse(key2);
      await secondCard.focus();
      await page.keyboard.press('Shift+F10');
      await catalogoMenu.waitFor({ state: 'visible' });
      await page.keyboard.press('Escape');
      await catalogoMenu.waitFor({ state: 'detached' });
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'home-card-1');

      await secondCard.click({ button: 'right' });
      await catalogoMenu.waitFor({ state: 'visible' });
      await catalogoMenu.getByRole('menuitem', { name: /Favoritos$/ }).click();
      await waitFor(page, () => JSON.parse(document.body.dataset.gestosInicioLog || '[]').some((e) => e.tipo === 'home' && e.extra.kind === 'favorite'));
      const fav = (await logs()).find((e) => e.extra?.kind === 'favorite');
      assert.equal(fav.extra.id, secondId);
      assert.notEqual(secondId, firstId, 'cada tarjeta usa su ramo');
      await page.waitForTimeout(150);
    });

    await t.test('catálogo desde Cotizar: mantener abre el mismo menú sin hoja de opciones y sin bandeja', async () => {
      await clearLogs();
      const card = page.getByTestId('home-card-0');
      await longPress(card);
      const catalogoMenu = page.locator('.maca-g118-menu[role=menu]');
      await catalogoMenu.waitFor({ state: 'visible' });
      assert.deepEqual((await catalogoMenu.getByRole('menuitem').allTextContents()).map((s) => s.trim()), ['Cotizar este ramo', 'Añadir a Favoritos']);
      await page.keyboard.press('Escape');
      await catalogoMenu.waitFor({ state: 'detached' });
      assert.ok(!(await logs()).some((e) => e.tipo === 'home' && e.extra?.kind === 'options'), 'sin listener duplicado de opciones');
      await swipe(card, -150);
      await page.waitForTimeout(250);
      assert.equal(await page.locator('.maca-g118-bandeja').count(), 0, 'catálogo no revela bandeja');
      const state = await page.evaluate(() => ({
        cards: document.querySelectorAll('[data-gestos-cotizar-ramo]').length,
        shortcuts: Array.from(document.querySelectorAll('[data-gestos-cotizar-ramo]')).map((el) => el.getAttribute('aria-keyshortcuts')),
      }));
      assert.ok(state.cards >= 2);
      assert.ok(state.shortcuts.every((value) => value === 'Shift+F10'));
    });

    assert.deepEqual(errors, []);
  } finally {
    await closeBrowserFast(browser);
    server?.closeAllConnections?.();
    server?.close();
    await rm(work, { recursive: true, force: true }).catch(() => undefined);
  }
});
