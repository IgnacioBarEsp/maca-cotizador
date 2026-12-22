// Clientes v1.18 montados en Edge a 360 × 800 y escritorio (#645).
// Fixture montado en navegador con MemoryRecordStore y un puerto ClientProfiles EN MEMORIA (no es la prueba
// Worker de extremo a extremo; el camino real de sincronización vive en product/server y en la evidencia de #645).
// Datos y fotos ficticias generadas geométricamente; nunca fotos reales.
// MACA_PLAYWRIGHT_MODULE may point to a local Playwright entry point; MACA_CLIENT_CAPTURE_DIR saves optional captures.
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
const captures = process.env.MACA_CLIENT_CAPTURE_DIR;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

test('Clientes v1.18 montados en Edge a 360 x 800 (MemoryRecordStore + ClientProfiles en memoria, sin Worker e2e)', { timeout: 300_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-client-relationships-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, {
      fixture: 'client-relationships', wrapper: 'ClientRelationshipsFixture',
    }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    const context = await browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
    await scaleEveryText(context);
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date('2026-12-17T18:00:00Z'));
    page.setDefaultTimeout(15000);
    const errors = [];
    const warnings = new Set();
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
      if (message.type() === 'warning') warnings.add(message.text());
    });
    await page.addInitScript(() => {
      globalThis.externalShares = [];
      window.open = () => { globalThis.externalShares.push('window.open'); return null; };
      Object.defineProperty(navigator, 'share', { configurable: true, value: async () => globalThis.externalShares.push('navigator.share') });
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => globalThis.externalShares.push('clipboard') } });
    });
    const url = 'http://127.0.0.1:' + server.address().port;
    const search = page.getByTestId('client-search');
    const clientsTab = page.getByTestId('tab-clients');
    const clientState = () => page.evaluate(() => globalThis.clientState());
    const quoteState = () => page.evaluate(() => globalThis.quoteState());
    const projection = () => page.evaluate(() => globalThis.profileProjection());
    const externalShares = () => page.evaluate(() => globalThis.externalShares);

    async function fresh(query = '') {
      await page.goto(url + query);
      await clientsTab.click();
      await search.waitFor();
    }
    async function open(name) {
      await search.fill(name);
      await page.getByRole('button', { name: new RegExp('^' + escape(name)) }).first().click();
      await page.getByTestId('client-profile').waitFor();
    }
    async function backToList() {
      await page.getByTestId('client-back').click();
      await search.waitFor();
    }
    async function capture(file) {
      await page.evaluate(() => document.fonts.ready.then(() => true));
      if (!captures) return;
      const dir = resolve(captures);
      await mkdir(dir, { recursive: true });
      await page.screenshot({ path: join(dir, file + '.png'), animations: 'disabled' });
    }
    async function target(locator) {
      const box = await locator.boundingBox();
      assert.ok(box && box.width >= 48 && box.height >= 48, JSON.stringify(box));
    }
    async function assert200(selector, limit) {
      await setTextSize(page, 200);
      assert.deepEqual(await brokenWords(page, selector), []);
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(width <= limit, 'sin desborde horizontal: ' + width);
      await setTextSize(page, 100);
    }

    await suite.test('directorio v1.18: grupos, entrega más cercana, Resta, buscador con icono y foco', async () => {
      await fresh();
      await page.getByTestId('client-row').first().waitFor();
      const directory = page.getByTestId('client-directory');
      assert.match(await directory.innerText(), /Directorio/);
      assert.match(await directory.innerText(), /Con pedido en curso/i);
      assert.match(await directory.innerText(), /Las demás/i);
      assert.equal(await page.locator('.k2-searchIcon').count(), 1);
      const rowNames = await page.getByTestId('client-row').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label')));
      assert.match(rowNames[0], /^Cora Ficticia, entrega .*resta \$936\.00/);
      assert.match(rowNames[1], /^Ada Ficticia, entrega .*resta \$536\.00/);
      await target(search);
      await target(page.getByTestId('client-new'));
      await target(page.getByTestId('client-row').first());
      const theme = await page.locator('.people117.k118').evaluate((el) => getComputedStyle(el).getPropertyValue('--k-bg').trim());
      assert.ok(theme.length > 0);
      const colors = await directory.evaluate((el) => ({
        folder: getComputedStyle(el).backgroundColor,
        row: getComputedStyle(el.querySelector('[data-testid="client-row"]')).backgroundColor,
        tab: getComputedStyle(el.querySelector('.k2-folderTab')).color,
      }));
      assert.equal(colors.folder, 'rgb(239, 223, 184)');
      assert.equal(colors.row, 'rgb(255, 253, 247)');
      assert.match(colors.tab, /rgb\(107, 79, 34\)/);
      await capture('clientes-lista-360');

      await search.fill('Nadie Ficticia');
      await page.getByText('Ninguna clienta con «Nadie Ficticia».').waitFor();
      const clear = page.getByTestId('client-search-clear');
      await target(clear);
      await clear.click();
      assert.equal(await search.inputValue(), '');
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'client-search');
      await search.fill('(555) 000-0001');
      await page.getByRole('button', { name: /^Lía Ficticia/ }).waitFor();
      await capture('clientes-busqueda-360');
      assert.deepEqual(await externalShares(), []);
    });

    await suite.test('ficha: hechos, nota interna, Cotizar para…, foto sintética con deshacer y privacidad', async () => {
      await fresh();
      const listText = await page.getByTestId('client-directory').innerText();
      assert.equal(listText.includes('Prefiere peonías blancas'), false, 'la nota interna no aparece en la lista');
      await open('Lía Ficticia');
      const profile = page.getByTestId('client-profile');
      const src = await page.getByTestId('client-portrait').locator('img').getAttribute('src').catch(() => null);
      assert.ok(src?.startsWith('data:image/jpeg;base64,'), JSON.stringify({ src: src?.slice(0, 60), portrait: (await clientState()).find(({ name }) => name === 'Lía Ficticia') }));
      assert.match(await profile.innerText(), /Nota interna/i);
      assert.match(await profile.innerText(), /Prefiere peonías blancas/);
      assert.match(await profile.innerText(), /6 pedidos · .* pagados · desde/);
      assert.match(await profile.innerText(), /Pedidos · 6/);
      assert.match(await profile.innerText(), /Cotizaciones · 8/);
      const start = page.getByTestId('client-start');
      assert.equal(await start.innerText(), 'Cotizar para Lía');
      assert.match(await start.evaluate((node) => getComputedStyle(node).fontFamily), /Caslon|LibreCaslon|Georgia|serif/i);
      await target(start);
      await target(page.getByTestId('client-contact'));
      await target(page.getByTestId('client-edit'));
      await target(page.getByTestId('client-back'));
      await capture('clientes-ficha-360');

      // Foto sintética: quitar, guardar y deshacer antes de que la ficha cambie en otra sesión.
      await page.getByTestId('client-edit').click();
      await page.getByTestId('client-photo-remove').waitFor();
      await page.getByTestId('client-photo-remove').click();
      await page.getByTestId('client-save').click();
      await page.getByTestId('client-photo-undo-notice').waitFor();
      const undoPhoto = page.getByTestId('client-photo-undo');
      await target(undoPhoto);
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'client-photo-undo');
      await capture('clientes-foto-deshacer-360');
      await undoPhoto.click();
      await page.getByTestId('client-photo-restored').waitFor();
      assert.equal(await page.getByTestId('client-portrait').locator('img').count(), 1);
      assert.equal((await clientState()).find(({ name }) => name === 'Lía Ficticia').portrait117?.startsWith('data:image/jpeg;base64,'), true);
      assert.deepEqual(await externalShares(), []);

      // Cotizar para Lía conserva la clienta preseleccionada y el ramo de muestra sintético.
      await start.click();
      const picker = page.getByRole('dialog', { name: 'Cotizar para Lía Ficticia' });
      await picker.waitFor();
      const model = page.getByTestId('client-model').first();
      await model.waitFor();
      assert.match(await model.innerText(), /Ramo de muestra/);
      await target(model);
      await target(page.getByTestId('client-blank'));
      await model.click();
      await page.getByTestId('editor-footer').or(page.getByText('Ajustar la cotización', { exact: true })).first().waitFor();
      const quotedBody = await page.locator('body').innerText();
      assert.match(quotedBody, /Lía Ficticia/);
      assert.deepEqual(await externalShares(), []);
      await capture('clientes-cotizar-360');
    });

    await suite.test('alta condicional, duplicado que ofrece la ficha existente y canal legacy preservado', async () => {
      await fresh();
      const before = (await clientState()).length;
      await page.getByTestId('client-new').click();
      await page.getByTestId('client-name').fill('Alta Ficticia');
      await page.getByTestId('client-channel').selectOption('whatsapp');
      await page.getByTestId('client-save').click();
      await page.getByText('El teléfono es obligatorio para WhatsApp y Teléfono.').waitFor();
      assert.equal((await clientState()).length, before);
      await page.getByTestId('client-channel').selectOption('telefono');
      await page.getByTestId('client-save').click();
      await page.getByText('El teléfono es obligatorio para WhatsApp y Teléfono.').waitFor();
      assert.equal((await clientState()).length, before);
      await page.getByTestId('client-channel').selectOption('instagram');
      await page.getByTestId('client-save').click();
      await page.getByRole('heading', { name: 'Alta Ficticia' }).waitFor();
      const created = (await clientState()).find(({ name }) => name === 'Alta Ficticia');
      assert.ok(created);
      assert.equal(created.channel, 'instagram');
      assert.equal(created.phone, null);
      assert.equal((await clientState()).length, before + 1);

      await backToList();
      await page.getByTestId('client-new').click();
      await page.getByTestId('client-name').fill('Duplicada Nueva');
      await page.getByTestId('client-channel').selectOption('whatsapp');
      await page.getByTestId('client-phone').fill('55 5000 0001');
      const existing = page.getByRole('button', { name: /^Usar ficha de Lía Ficticia/ });
      await existing.waitFor();
      assert.equal(await page.getByTestId('client-save').isDisabled(), true);
      await target(existing);
      await existing.click();
      await page.getByRole('heading', { name: 'Lía Ficticia' }).waitFor();
      assert.equal((await clientState()).length, before + 1);
      assert.equal((await clientState()).some(({ name }) => name === 'Duplicada Nueva'), false);

      await backToList();
      await open('Plataforma Ficticia');
      assert.match(await page.getByTestId('client-profile').innerText(), /Plataforma/);
      await page.getByTestId('client-edit').click();
      assert.equal(await page.getByTestId('client-channel').inputValue(), 'plataforma');
      assert.equal(await page.getByTestId('client-channel').locator('option[value="plataforma"]').innerText(), 'Plataforma');
      await page.getByTestId('client-notes').fill('Ficha heredada editada');
      await page.getByTestId('client-save').click();
      await page.getByRole('heading', { name: 'Plataforma Ficticia' }).waitFor();
      const legacy = (await clientState()).find(({ name }) => name === 'Plataforma Ficticia');
      assert.equal(legacy.channel, 'plataforma');
      assert.equal(legacy.phone, null);
      assert.equal(legacy.notes, 'Ficha heredada editada');
      assert.deepEqual(await externalShares(), []);
    });

    await suite.test('reunificación reversible: reintento, mantener separadas, reunir, deshacer y separar', async () => {
      await fresh();
      assert.equal((await projection()).groups.length, 0);
      const summary = page.getByTestId('client-duplicate-summary');
      await summary.waitFor();
      assert.match(await summary.innerText(), /2 fichas con el mismo teléfono/);
      await summary.click();
      await page.getByRole('heading', { name: 'Comparar fichas' }).waitFor();
      assert.match(await page.locator('body').innerText(), /Duplicada Uno Ficticia/);
      assert.match(await page.locator('body').innerText(), /Duplicada Dos Ficticia/);
      await capture('clientes-comparar-360');

      // Falla de red y reintento exacto antes de confirmar.
      await page.evaluate(() => globalThis.failNextProfileOp());
      await page.getByRole('button', { name: 'Mantener separadas', exact: true }).click();
      const retry = page.getByTestId('client-profiles-retry');
      await retry.waitFor();
      await retry.getByRole('button', { name: 'Reintentar', exact: true }).click();
      const undoNotice = page.getByTestId('client-profiles-undo');
      await undoNotice.waitFor();
      await page.waitForFunction(() => document.activeElement?.textContent?.trim() === 'Deshacer');
      assert.equal((await projection()).groups.length, 0);
      assert.equal((await projection()).separations.filter((entry) => entry.active).length, 1);
      await capture('clientes-reunificacion-undo-360');
      await undoNotice.getByRole('button', { name: 'Deshacer', exact: true }).click();
      await page.getByTestId('client-profiles-undo').waitFor({ state: 'detached' });
      await page.getByTestId('client-duplicate-summary').waitFor();

      // Reunir conserva ambas fichas originales y muestra una sola en el directorio.
      const totalBefore = (await clientState()).length;
      await page.getByTestId('client-duplicate-summary').click();
      await page.getByRole('heading', { name: 'Comparar fichas' }).waitFor();
      await page.getByRole('button', { name: 'Reunir fichas', exact: true }).click();
      await page.getByTestId('client-profiles-undo').waitFor();
      await page.waitForFunction(() => document.activeElement?.textContent?.trim() === 'Deshacer');
      const joined = await projection();
      assert.equal(joined.groups.filter((group) => group.active).length, 1);
      assert.equal(joined.groups.find((group) => group.active).memberIds.length, 2);
      assert.equal((await clientState()).length, totalBefore);
      await page.getByRole('heading', { name: 'Duplicada Uno Ficticia' }).waitFor();
      await page.getByTestId('client-back').click();
      await search.waitFor();
      assert.equal(await page.getByRole('button', { name: /^Duplicada (Uno|Dos) Ficticia/ }).count(), 1);
      assert.deepEqual(await externalShares(), []);

      // Separar desde la ficha y deshacer la separación.
      await page.getByRole('button', { name: /^Duplicada Uno Ficticia/ }).click();
      await page.getByTestId('client-profile').waitFor();
      const history = page.locator('.maca-reunify117 details.r-history');
      await history.locator('summary').click();
      const splitOpener = history.getByRole('button', { name: 'Separar fichas', exact: true });
      await splitOpener.waitFor();
      await splitOpener.click();
      const splitDialog = page.getByRole('dialog', { name: 'Separar fichas' });
      await splitDialog.waitFor();
      await capture('clientes-separar-360');
      await splitDialog.getByRole('button', { name: 'Separar fichas', exact: true }).click();
      await page.getByTestId('client-profiles-undo').waitFor();
      const splitProjection = await projection();
      assert.equal(splitProjection.groups.filter((group) => group.active).length, 0);
      assert.equal(splitProjection.groups.some((group) => group.active === false && group.separationReason === 'manual'), true);
      await page.getByTestId('client-profiles-undo').getByRole('button', { name: 'Deshacer', exact: true }).click();
      await page.waitForFunction(async () => {
        const current = await globalThis.profileProjection();
        return current.groups.filter((group) => group.active).length === 1;
      });
      assert.equal((await clientState()).length, totalBefore);
      assert.deepEqual(await externalShares(), []);
    });

    await suite.test('200 % en 360 y 390, y escritorio dividido desde 1100 preservando scroll y selección', async () => {
      await fresh('?many');
      await page.getByTestId('client-row').first().waitFor();
      await setTextSize(page, 200);
      assert.deepEqual(await brokenWords(page, '.people117.k118'), []);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 361);
      await setTextSize(page, 100);
      await open('Lía Ficticia');
      await atProfile200(360);
      await page.setViewportSize({ width: 390, height: 800 });
      await page.getByTestId('client-row').first().waitFor();
      await open('Lía Ficticia');
      await atProfile200(390);
      await setTextSize(page, 100);

      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(url + '?many');
      await clientsTab.click();
      await search.waitFor();
      await page.locator('.k12-split').waitFor();
      await page.getByTestId('client-row').first().waitFor();
      const split = page.locator('.k12-split');
      assert.equal(await split.isVisible(), true);
      assert.match(await page.locator('.k12-ficha').innerText(), /Elige una clienta/);
      const first = page.getByTestId('client-row').first();
      const firstName = await first.getAttribute('aria-label');
      await first.click();
      await page.getByTestId('client-profile').waitFor();
      await page.waitForFunction(() => document.querySelector('[data-testid="client-row"][aria-current="true"]') !== null);
      const listColumn = page.locator('.k12-lista');
      await listColumn.evaluate((node) => { node.scrollTop = 220; node.dispatchEvent(new Event('scroll')); });
      await page.waitForFunction(() => document.querySelector('.k2-top')?.classList.contains('k2-stuck'));
      const savedScroll = await listColumn.evaluate((node) => node.scrollTop);
      assert.ok(savedScroll > 0);
      const other = page.getByTestId('client-row').nth(5);
      const otherName = (await other.getAttribute('aria-label')).split(',')[0];
      await other.click();
      await page.getByRole('heading', { name: otherName }).waitFor();
      assert.equal(await page.locator('.k12-lista [aria-current="true"]').getAttribute('data-testid'), 'client-row');
      assert.equal(await page.getByTestId('client-row').nth(5).getAttribute('aria-current'), 'true');
      assert.equal(await listColumn.evaluate((node) => node.scrollTop), savedScroll);
      assert.notEqual(otherName, firstName.split(',')[0]);

      await page.setViewportSize({ width: 900, height: 800 });
      await page.waitForFunction(() => document.querySelector('.k12-split') === null);
      assert.equal(await page.getByTestId('client-profile').isVisible(), true);
      assert.equal(await page.getByRole('heading', { name: otherName }).isVisible(), true);
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.locator('.k12-split').waitFor();
      await page.getByTestId('client-profile').waitFor();
      assert.equal(await page.locator('.k12-lista').evaluate((node) => node.scrollTop), savedScroll);
      assert.equal(await page.locator('.k12-lista [aria-current="true"]').count(), 1);
      await capture('clientes-escritorio-1280');

      async function atProfile200(limit) {
        await page.getByTestId('client-profile').waitFor();
        await setTextSize(page, 200);
        assert.deepEqual(await brokenWords(page, '[data-testid="client-profile"]'), []);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= limit + 1);
        await page.getByTestId('client-back').click();
        await search.waitFor();
      }
    });

    for (const warning of warnings) suite.diagnostic('Aviso de Edge: ' + warning);
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
    await rm(folder, { recursive: true, force: true });
  }
});
