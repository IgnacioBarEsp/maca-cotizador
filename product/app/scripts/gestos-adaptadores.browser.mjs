// Prueba browser real de adaptadores E0 (#657): catálogo y filas de Cotizaciones sobre la app montada,
// Worker local, D1 real aislado e IDB real. No es J1–J3 ni declara PASS de producto.
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  buildBootstrapWeb,
  closeBrowserFast,
  launchEdge,
  loadPlaywright,
  openMountedEdge,
  serveWeb,
  startWorkerLab,
  waitBootSynced,
} from './gestos-journeys-harness.mjs';

test('Adaptadores E0 en filas reales: catálogo y cotizaciones con gestos, menú y host protegido', { timeout: 300_000 }, async (t) => {
  const work = await mkdtemp(join(tmpdir(), 'maca-gestos-118-adaptadores-'));
  const lab = await startWorkerLab();
  let server;
  let browser;
  try {
    const web = await buildBootstrapWeb(work);
    const mounted = await serveWeb(web);
    server = mounted.server;
    const playwright = await loadPlaywright();
    browser = await launchEdge(playwright);
    const edge = await openMountedEdge(lab, mounted.origin, { playwright, browser });
    const { page } = edge;
    await waitBootSynced(page, 45_000);
    await page.getByTestId('workshop-frame').waitFor({ state: 'visible', timeout: 30_000 });

    await t.test('host [data-gestos-host] vive dentro del shell protegido, no en body', async () => {
      const result = await page.evaluate(() => {
        const host = document.querySelector('[data-gestos-host]');
        const frame = document.querySelector('[data-testid="workshop-frame"]');
        return {
          count: document.querySelectorAll('[data-gestos-host]').length,
          inFrame: Boolean(host && frame && frame.contains(host)),
          inShell: Boolean(host?.parentElement && frame && host.parentElement.contains(frame)),
          inBodyDirect: Boolean(host && host.parentElement === document.body),
        };
      });
      assert.equal(result.count, 1);
      assert.equal(result.inShell, true);
      assert.equal(result.inBodyDirect, false);
    });

    await t.test('catálogo: clic derecho abre menú real y Cotizar este ramo abre el editor', async () => {
      await page.getByTestId('tab-more').click();
      await page.getByTestId('more-title').waitFor({ state: 'visible', timeout: 20_000 });
      await page.getByTestId('more-catalog').click();
      const card = page.locator('[data-gestos-catalogo]').first();
      await card.waitFor({ state: 'visible', timeout: 20_000 });
      await card.click({ button: 'right' });
      const menu = page.locator('.maca-g118-menu[role=menu]');
      await menu.waitFor({ state: 'visible', timeout: 10_000 });
      await menu.getByRole('menuitem', { name: 'Cotizar este ramo', exact: true }).waitFor();
      await menu.getByRole('menuitem', { name: /Favoritos$/ }).waitFor();
      await menu.getByRole('menuitem', { name: 'Cotizar este ramo', exact: true }).click();
      await page.getByTestId('editor-body').waitFor({ state: 'visible', timeout: 20_000 });
      await menu.waitFor({ state: 'detached', timeout: 10_000 });
    });

    let quoteId = '';
    await t.test('cotizaciones: guardar borrador y mostrar fila real', async () => {
      await page.getByTestId('editor-save').click();
      await page.getByTestId('draft-search').waitFor({ state: 'visible', timeout: 30_000 });
      await page.waitForFunction(() => document.querySelector('[data-testid="gestos-boot-status"]')?.getAttribute('data-sync') === 'synced', undefined, { timeout: 30_000 });
      quoteId = await page.evaluate(() => document.querySelector('[data-testid^="draft-row-"]')?.getAttribute('data-testid')?.slice('draft-row-'.length) ?? '');
      assert.ok(quoteId, 'Debe existir una fila real de cotización.');
      await page.waitForFunction((id) => document.querySelector(`[data-testid="draft-row-${id}"]`)?.getAttribute('aria-keyshortcuts') === 'Shift+F10', quoteId, { timeout: 5_000 });
    });

    await t.test('cotizaciones: deslizar izquierdo revela acciones sin ejecutar; Más abre el menú del renglón', async () => {
      const row = page.getByTestId(`draft-row-${quoteId}`);
      const box = await row.boundingBox();
      assert.ok(box);
      const y = box.y + box.height / 2;
      await page.mouse.move(box.x + box.width - 16, y);
      await page.mouse.down();
      await page.mouse.move(box.x + 30, y, { steps: 8 });
      await page.mouse.up();
      const tray = page.locator('.maca-g118-bandeja');
      await tray.waitFor({ state: 'visible', timeout: 10_000 });
      await tray.getByRole('button', { name: 'Compartir', exact: true }).waitFor();
      await tray.getByRole('button', { name: 'Archivar', exact: true }).waitFor();
      assert.equal(await page.getByTestId('editor-body').count(), 0, 'Deslizar izquierdo nunca ejecuta.');
      assert.equal(await page.getByTestId('draft-search').count(), 1);
      await tray.getByRole('button', { name: 'Más', exact: true }).click();
      const menu = page.locator('.maca-g118-menu[role=menu]');
      await menu.waitFor({ state: 'visible', timeout: 10_000 });
      for (const label of ['Abrir la cotización', 'Compartir por WhatsApp', 'Copiar el mensaje', 'Guardar como ramo nuevo', 'Archivar', 'Eliminar']) {
        await menu.getByRole('menuitem', { name: label, exact: true }).waitFor();
      }
      await page.keyboard.press('Escape');
      await menu.waitFor({ state: 'detached', timeout: 10_000 });
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), `draft-row-${quoteId}`);
    });

    await t.test('cotizaciones: deslizar derecho no ejecuta en Cotizaciones', async () => {
      const row = page.getByTestId(`draft-row-${quoteId}`);
      const box = await row.boundingBox();
      assert.ok(box);
      const y = box.y + box.height / 2;
      await page.mouse.move(box.x + 12, y);
      await page.mouse.down();
      await page.mouse.move(box.x + 250, y, { steps: 8 });
      await page.mouse.up();
      await page.waitForTimeout(350);
      assert.equal(await page.getByTestId('draft-search').count(), 1);
      assert.equal(await page.getByTestId('editor-body').count(), 0);
    });

    await t.test('cotizaciones: teclado abre menú y Abrir la cotización abre el editor existente', async () => {
      const row = page.getByTestId(`draft-row-${quoteId}`);
      await row.focus();
      await page.keyboard.press('Shift+F10');
      const menu = page.locator('.maca-g118-menu[role=menu]');
      await menu.waitFor({ state: 'visible', timeout: 10_000 });
      await menu.getByRole('menuitem', { name: 'Abrir la cotización', exact: true }).click();
      await page.getByTestId('editor-body').waitFor({ state: 'visible', timeout: 20_000 });
    });

    assert.deepEqual(edge.errors, []);
  } finally {
    await closeBrowserFast(browser);
    server?.closeAllConnections?.();
    server?.close();
    await Promise.race([
      lab.dispose().catch(() => undefined),
      new Promise((resolve) => setTimeout(resolve, 15_000)),
    ]);
    await rm(work, { recursive: true, force: true }).catch(() => undefined);
  }
});
