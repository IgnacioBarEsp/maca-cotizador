// Prueba browser real de adaptadores de filas #657: Clientes, ficha e insumos y Administrar ramos
// sobre la app montada, Worker local, D1 real aislado e IDB real. Datos ficticios.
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

const BOOT_MATERIAL_ID = 'material-arranque-118';
const BOOT_MATERIAL_NAME = 'Rosa de arranque ficticia 118';
const CLIENT_NAME = 'Clienta Ficticia Gestos 118';

test('Adaptadores de filas reales: Clientes, Insumos y Ramos admin', { timeout: 300_000 }, async (t) => {
  const work = await mkdtemp(join(tmpdir(), 'maca-gestos-118-filas-'));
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

    await t.test('Insumos: menú, bandeja, formulario existente y hoja de papelera', async () => {
      await page.getByTestId('tab-more').click();
      await page.getByTestId('more-title').waitFor({ state: 'visible', timeout: 20_000 });
      await page.getByTestId('more-stock').click();
      const row = page.locator(`[data-testid="stock-row"][data-material-id="${BOOT_MATERIAL_ID}"]`).first();
      await row.waitFor({ state: 'visible', timeout: 20_000 });

      await row.click({ button: 'right' });
      const menu = page.locator('.maca-g118-menu[role=menu]');
      await menu.waitFor({ state: 'visible', timeout: 10_000 });
      for (const label of ['Editar insumo', 'Ramos que lo usan', 'Ver compras', 'Mover a la papelera']) {
        await menu.getByRole('menuitem', { name: label, exact: true }).waitFor();
      }
      await menu.getByRole('menuitem', { name: 'Ramos que lo usan', exact: true }).click();
      const usedIn = page.getByTestId('used-in-sheet');
      await usedIn.waitFor({ state: 'visible', timeout: 10_000 });
      assert.ok((await usedIn.innerText()).includes('Ramo de arranque ficticio 118'));
      assert.ok((await usedIn.innerText()).includes(BOOT_MATERIAL_NAME));
      assert.doesNotMatch(await usedIn.innerText(), /\$|costo|precio/i);
      await page.getByTestId('used-in-close').click();
      await usedIn.waitFor({ state: 'detached', timeout: 10_000 });
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'stock-row');

      await row.click({ button: 'right' });
      await menu.waitFor({ state: 'visible', timeout: 10_000 });
      await page.keyboard.press('Escape');
      await menu.waitFor({ state: 'detached', timeout: 10_000 });
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'stock-row');

      const box = await row.boundingBox();
      assert.ok(box);
      const y = box.y + box.height / 2;
      await page.mouse.move(box.x + box.width - 16, y);
      await page.mouse.down();
      await page.mouse.move(box.x + 30, y, { steps: 8 });
      await page.mouse.up();
      const tray = page.locator('.maca-g118-bandeja');
      await tray.waitFor({ state: 'visible', timeout: 10_000 });
      await tray.getByRole('button', { name: 'Editar insumo', exact: true }).waitFor();
      await tray.getByRole('button', { name: 'Más', exact: true }).waitFor();
      assert.equal(await page.getByTestId('stock-name').count(), 0, 'Deslizar solo revela, no edita.');
      await tray.getByRole('button', { name: 'Editar insumo', exact: true }).click();
      await page.getByTestId('stock-name').waitFor({ state: 'visible', timeout: 10_000 });
      assert.ok((await page.getByTestId('stock-name').innerText()).includes(BOOT_MATERIAL_NAME));
      await page.getByTestId('stock-used-in').click();
      await usedIn.waitFor({ state: 'visible', timeout: 10_000 });
      assert.ok((await usedIn.innerText()).includes('Ramo de arranque ficticio 118'));
      await page.getByTestId('used-in-close').click();
      await usedIn.waitFor({ state: 'detached', timeout: 10_000 });
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'stock-used-in');
      await page.getByTestId('stock-dismiss').click();
      await page.getByTestId('stock-name').waitFor({ state: 'detached', timeout: 10_000 });

      await page.setViewportSize({ width: 1280, height: 800 });
      await row.waitFor({ state: 'visible', timeout: 10_000 });
      const wideBox = await row.boundingBox();
      assert.ok(wideBox);
      const wideY = wideBox.y + wideBox.height / 2;
      await page.mouse.move(wideBox.x + wideBox.width - 16, wideY);
      await page.mouse.down();
      await page.mouse.move(wideBox.x + 30, wideY, { steps: 8 });
      await page.mouse.up();
      const wideTray = page.locator('.maca-g118-bandeja');
      await wideTray.waitFor({ state: 'visible', timeout: 10_000 });
      await wideTray.getByRole('button', { name: 'Usado en', exact: true }).waitFor();
      await wideTray.getByRole('button', { name: 'Usado en', exact: true }).click();
      await usedIn.waitFor({ state: 'visible', timeout: 10_000 });
      assert.ok((await usedIn.innerText()).includes('Ramo de arranque ficticio 118'));
      await page.getByTestId('used-in-close').click();
      await usedIn.waitFor({ state: 'detached', timeout: 10_000 });
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'stock-row');
      await page.setViewportSize({ width: 390, height: 800 });
      await row.waitFor({ state: 'visible', timeout: 10_000 });

      await row.click({ button: 'right' });
      await menu.waitFor({ state: 'visible', timeout: 10_000 });
      await menu.getByRole('menuitem', { name: 'Mover a la papelera', exact: true }).click();
      const sheet = page.getByTestId('bin-move-sheet');
      await sheet.waitFor({ state: 'visible', timeout: 10_000 });
      assert.ok((await sheet.innerText()).includes(BOOT_MATERIAL_NAME));
      await page.getByTestId('bin-keep').click();
      await sheet.waitFor({ state: 'detached', timeout: 10_000 });
    });

    await t.test('Clientes: menú del renglón, teclado, editar y cotizar por control visible', async () => {
      await page.getByTestId('tab-clients').click();
      await page.getByTestId('client-new').waitFor({ state: 'visible', timeout: 20_000 });
      await page.getByTestId('client-new').click();
      await page.getByTestId('client-name').waitFor({ state: 'visible', timeout: 15_000 });
      await page.getByTestId('client-name').fill(CLIENT_NAME);
      await page.getByTestId('client-channel').selectOption('instagram');
      await page.getByTestId('client-save').click();
      const profile = page.getByTestId('client-profile');
      await profile.waitFor({ state: 'visible', timeout: 30_000 });
      assert.ok((await profile.innerText()).includes(CLIENT_NAME));
      await page.getByTestId('client-back').click();
      const row = page.getByTestId('client-row').filter({ hasText: CLIENT_NAME }).first();
      await row.waitFor({ state: 'visible', timeout: 20_000 });
      assert.ok(await row.getAttribute('data-client-id'), 'La fila debe identificar a su clienta.');

      await row.click({ button: 'right' });
      const menu = page.locator('.maca-g118-menu[role=menu]');
      await menu.waitFor({ state: 'visible', timeout: 10_000 });
      for (const label of ['Cotizar', 'Editar ficha', 'Contactar', 'Ver historial', 'Mover a la papelera']) {
        await menu.getByRole('menuitem', { name: label, exact: true }).waitFor();
      }
      await page.keyboard.press('Escape');
      await menu.waitFor({ state: 'detached', timeout: 10_000 });
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'client-row');

      await page.keyboard.press('Shift+F10');
      await menu.waitFor({ state: 'visible', timeout: 10_000 });
      await menu.getByRole('menuitem', { name: 'Editar ficha', exact: true }).click();
      const nameInput = page.getByTestId('client-name');
      await nameInput.waitFor({ state: 'visible', timeout: 10_000 });
      assert.equal(await nameInput.inputValue(), CLIENT_NAME);
      await page.getByTestId('client-form-close').click();
      const leave = page.getByTestId('client-leave-discard');
      if (await leave.isVisible().catch(() => false)) await leave.click();
      await page.waitForFunction(() => Boolean(document.querySelector('[data-testid="client-row"],[data-testid="client-profile"]')), undefined, { timeout: 15_000 });
      if (await page.getByTestId('client-profile').isVisible().catch(() => false)) {
        await page.getByTestId('client-back').click();
      }
      await row.waitFor({ state: 'visible', timeout: 15_000 });

      await row.click({ button: 'right' });
      await menu.waitFor({ state: 'visible', timeout: 10_000 });
      await menu.getByRole('menuitem', { name: 'Cotizar', exact: true }).click();
      await profile.waitFor({ state: 'visible', timeout: 15_000 });
      await page.waitForFunction(() => Boolean(document.querySelector('[data-testid="client-profile"] dialog[open]')), undefined, { timeout: 10_000 });
      await page.keyboard.press('Escape');
      await profile.locator('dialog[open]').waitFor({ state: 'detached', timeout: 10_000 }).catch(() => undefined);
      await page.getByTestId('client-back').click();
      await row.waitFor({ state: 'visible', timeout: 15_000 });

      await row.click({ button: 'right' });
      await menu.waitFor({ state: 'visible', timeout: 10_000 });
      await menu.getByRole('menuitem', { name: 'Contactar', exact: true }).click();
      await profile.waitFor({ state: 'visible', timeout: 15_000 });
      await page.waitForFunction(() => Boolean(document.querySelector('[data-testid="client-profile"] dialog[open]')), undefined, { timeout: 10_000 });
      await page.keyboard.press('Escape');
      await profile.locator('dialog[open]').waitFor({ state: 'detached', timeout: 10_000 }).catch(() => undefined);
      await page.getByTestId('client-back').click();
      await row.waitFor({ state: 'visible', timeout: 15_000 });
    });

    await t.test('Administrar ramos: menú de modelo con acciones existentes', async () => {
      await page.getByTestId('tab-more').click();
      await page.getByTestId('more-title').waitFor({ state: 'visible', timeout: 20_000 });
      await page.getByTestId('more-catalog').click();
      const card = page.locator('[data-gestos-catalogo]').first();
      await card.waitFor({ state: 'visible', timeout: 20_000 });
      await card.click({ button: 'right' });
      const menu = page.locator('.maca-g118-menu[role=menu]');
      await menu.waitFor({ state: 'visible', timeout: 10_000 });
      for (const label of ['Cotizar este ramo', 'Editar ramo', 'Ver receta', 'Añadir a Favoritos']) {
        await menu.getByRole('menuitem', { name: label, exact: true }).waitFor();
      }
      await menu.getByRole('menuitem', { name: 'Ver receta', exact: true }).click();
      await page.getByTestId('bouquet-back').waitFor({ state: 'visible', timeout: 15_000 });
      await page.getByTestId('bouquet-back').click();
      await card.waitFor({ state: 'visible', timeout: 15_000 });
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
