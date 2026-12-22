// Edge walkthrough of Ajustes, Reglas and Avisos v1.18 (#651, P-134) with synthetic data.
// Run locally from product/app with:
//   MACA_PLAYWRIGHT_MODULE=<path to playwright/index.mjs> node --test scripts/test-pages-118.mjs
// Covers 360, 390 and 1280 px, Día/Noche, 100 %/200 %, key interactions and the read-only cleanup state.
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { brokenWords, scaleEveryText, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';

const PAGES = [
  { page: 'settings', root: 'settings-page' },
  { page: 'rules', root: 'rules-page' },
  { page: 'notices', root: 'notices-page' },
];
const PREFERENCES_KEY = 'maca-device-preferences-v1';

test('Ajustes, Reglas y Avisos v1.18 en Edge sintético (#651, P-134)', { timeout: 420000 }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'pages-118-'));
  let server, browser, origin;
  const errors = [];
  try {
    const web = await buildRouteFixture(dir, { fixture: 'WorkshopPages118Fixture', wrapper: 'WorkshopPages118Fixture' });
    server = await serveRouteFixture(web);
    origin = 'http://127.0.0.1:' + server.address().port;
    browser = await chromium.launch({ executablePath: edge, headless: true });

    const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 360, height: 800 } });
    await scaleEveryText(context);
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    page.on('pageerror', (error) => errors.push(String(error)));
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') errors.push(`console ${message.type()} ${message.text()}`);
    });
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.origin === origin) {
        if (url.pathname === '/favicon.ico') return route.fulfill({ status: 204 });
        return route.continue();
      }
      return route.abort('blockedbyclient');
    });

    const open = async ({ page: name, root }, { width, height, night, size, extra = '' }) => {
      await page.setViewportSize({ width, height });
      await page.goto(`${origin}/?page=${name}&night=${night ? 1 : 0}&still=1${extra}`, { waitUntil: 'domcontentloaded' });
      await page.getByTestId(root).waitFor({ state: 'visible', timeout: 10000 });
      await page.evaluate(async () => { await document.fonts.ready; });
      if (size === 200) await setTextSize(page, 200);
      await page.waitForTimeout(300);
      await page.waitForFunction((dark) => document.documentElement.classList.contains('night') === dark, night, { timeout: 5000 });
    };

    // Layout sweep: 360, 390 and 1280; Día/Noche; 100 %/200 %.
    for (const entry of (process.env.MACA_PAGES_QUICK ? [] : PAGES)) {
      for (const width of [360, 390, 1280]) {
        const height = width < 851 ? 800 : 900;
        for (const night of [false, true]) {
          for (const size of [100, 200]) {
            const label = `${entry.page} ${width}x${height} ${night ? 'Noche' : 'Día'} ${size}%`;
            await open(entry, { width, height, night, size });
            const overflow = await page.evaluate((id) => {
              const root = document.querySelector(`[data-testid="${id}"]`);
              const offenders = root ? [...root.querySelectorAll('*')].flatMap((el) => {
                const rect = el.getBoundingClientRect();
                if (rect.width <= 0 || rect.height <= 0) return [];
                if (rect.right <= innerWidth + 1 && rect.left >= -1) return [];
                return [`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)}:${Math.round(rect.left)}-${Math.round(rect.right)}`];
              }).slice(0, 10) : [];
              return {
                docHtml: document.documentElement.scrollWidth,
                docBody: document.body.scrollWidth,
                docClient: document.documentElement.clientWidth,
                pageScroll: root?.scrollWidth ?? 0,
                pageClient: root?.clientWidth ?? 0,
                offenders,
              };
            }, entry.root);
            assert.ok(overflow.docHtml <= overflow.docClient + 1 && overflow.docBody <= overflow.docClient + 1, `${label}: horizontal document overflow ${JSON.stringify(overflow)}`);
            assert.ok(overflow.pageScroll <= overflow.pageClient + 1, `${label}: horizontal page overflow ${JSON.stringify(overflow)}`);
            const broken = await brokenWords(page, `[data-testid="${entry.root}"]`, { silent: true, slides: entry.page === 'settings' });
            assert.deepEqual(broken, [], `${label}: broken words ${JSON.stringify(broken)}`);

            if (entry.page === 'settings' && width === 360 && size === 200) {
              const styleNames = ['Corcho', 'Pizarra', 'Kraft', 'Libreta', 'Casillas', 'Foto'];
              for (const name of styleNames) {
                const box = await page.getByRole('radio', { name: new RegExp(`^${name}\\.`) }).boundingBox();
                assert.ok(box && box.height >= 47.9 && box.width > 0, `${label}: style ${name} target ${JSON.stringify(box)}`);
              }

            }
          }
        }
      }
    }

    // Ajustes interactions at 360, Día, 100 %.
    {
      await open(PAGES[0], { width: 360, height: 800, night: false, size: 100 });
      await page.getByTestId('agenda-style-foto').click();
      await page.waitForFunction(() => document.documentElement.getAttribute('data-agenda-style') === 'foto');
      const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), PREFERENCES_KEY);
      assert.equal(stored.agendaStyle, 'foto');
      assert.equal(stored.tarjeta, 'F');
      assert.equal(stored.agtel, 'A');
      await page.getByTestId('post-it-change-encima').click();
      await page.waitForFunction(() => document.documentElement.getAttribute('data-postit-change') === 'encima');
      await page.getByTestId('theme-night').click();
      await page.waitForFunction(() => document.documentElement.classList.contains('night'));
      assert.equal((await page.getByTestId('settings-page').getAttribute('data-theme')), 'night');
      assert.equal(await page.getByTestId('pizarra-gis-note').count(), 0);
      await page.getByTestId('agenda-style-pizarra').click();
      await page.getByTestId('pizarra-gis-note').waitFor({ state: 'visible' });
      await page.waitForFunction(() => document.documentElement.getAttribute('data-postit-mechanism') === 'gis');

      const cleanup = page.getByTestId('cleanup-status');
      await cleanup.waitFor({ state: 'visible' });
      assert.match(await cleanup.innerText(), /apagada/i);
      assert.equal(await page.getByRole('button', { name: /vaciar|borrar todo/i }).count(), 0);
      await page.getByTestId('cleanup-enable').click();
      await page.getByTestId('cleanup-enable-confirm').waitFor({ state: 'visible' });
      assert.equal(await page.getByTestId('cleanup-enable-confirm').isEnabled(), true);
      await page.getByTestId('cleanup-cancel').click();
      await page.waitForFunction(() => document.querySelector('[data-testid="cleanup-enable-confirm"]') === null);
      await page.getByTestId('cleanup-enable').click();
      await page.getByTestId('cleanup-enable-confirm').click();
      await page.waitForFunction(() => /activa/i.test(document.querySelector('[data-testid="cleanup-status"]')?.textContent ?? ''));
      await page.getByTestId('cleanup-disable').click();
      await page.getByTestId('cleanup-disable-confirm').waitFor({ state: 'visible' });
      await page.getByTestId('cleanup-disable-confirm').click();
      await page.waitForFunction(() => /apagada/i.test(document.querySelector('[data-testid="cleanup-status"]')?.textContent ?? ''));

      await page.getByTestId('pref-preview-delivery').click();
      await page.getByTestId('preview-entrega').waitFor({ state: 'visible' });
      await page.getByTestId('preview-deliver-button').click();
      await page.waitForFunction(() => document.querySelector('[data-testid="preview-delivery-tag"]')?.textContent?.includes('Entregado'));
      const audioBefore = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').audio, PREFERENCES_KEY);
      assert.equal(audioBefore, false, 'la vista previa no enciende Sonidos');
      await page.getByTestId('preview-close').click();
      await page.waitForFunction(() => document.querySelector('[data-testid="preview-entrega"]') === null);
      await page.waitForFunction(() => document.activeElement?.getAttribute('data-testid') === 'pref-preview-delivery');
    }

    // Reglas interactions at 360, Día, 100 % and read-only guard.
    {
      await open(PAGES[1], { width: 360, height: 800, night: false, size: 100 });
      const advance = page.getByTestId('rules-advance');
      const before = Number(await advance.inputValue());
      await page.getByTestId('rules-advance-plus').click();
      assert.equal(Number(await advance.inputValue()), before + 5);
      await page.getByText(`De un ramo de $1,000 te dejan $${Math.round(1000 * (before + 5) / 100)} al apartar.`).waitFor({ state: 'visible' });
      await page.getByTestId('rules-save').click();
      await page.getByTestId('rules-saved').filter({ hasText: 'Reglas guardadas' }).waitFor({ state: 'visible' });
      const saved = JSON.parse(await page.evaluate(() => document.body.dataset.rulesSaved ?? '{}'));
      assert.equal(saved.patch.depositPercent, before + 5);
      const rulesText = await page.locator('[data-testid="rules-page"]').innerText();
      for (const text of ['Para apartar', 'Entregas', 'Precios de referencia', 'Datos de entrega']) {
        assert.ok(rulesText.includes(text), `Reglas: falta ${text}`);
      }

      await open(PAGES[1], { width: 360, height: 800, night: false, size: 100, extra: '&readonly=1' });
      assert.match(await page.locator('[data-testid="rules-page"]').innerText(), /Solo lectura/);
      assert.equal(await page.getByTestId('rules-advance').isDisabled(), true);
      assert.equal(await page.getByTestId('rules-advance-plus').isDisabled(), true);
      assert.equal(await page.getByTestId('rules-save').isDisabled(), true);
    }

    // Papelera manual at 360, Día, 100 %: pending hides reversibly, Undo restores, Vaciar requires VACIAR.
    {
      await page.setViewportSize({ width: 360, height: 800 });
      await page.goto(`${origin}/?page=bin&night=0&still=1`, { waitUntil: 'domcontentloaded' });
      await page.getByTestId('bin-screen').waitFor({ state: 'visible', timeout: 10000 });
      await page.getByTestId('bin-list').waitFor({ state: 'visible', timeout: 10000 });
      assert.equal(await page.getByTestId('bin-row').count(), 2);
      await page.getByTestId('bin-manual-select-client-cli-ficticia').check();
      await page.getByTestId('bin-manual-delete-selected').click();
      await page.getByTestId('bin-manual-confirm-yes').waitFor({ state: 'visible' });
      await page.getByTestId('bin-manual-confirm-yes').click();
      await page.getByTestId('bin-manual-pending').waitFor({ state: 'visible' });
      assert.equal(await page.getByTestId('bin-row').count(), 1);
      await page.getByTestId('bin-manual-undo').click();
      await page.waitForFunction(() => document.querySelectorAll('[data-testid="bin-row"]').length === 2);
      assert.equal(await page.getByTestId('bin-manual-pending').count(), 0);
      await page.getByTestId('bin-manual-empty').click();
      assert.equal(await page.getByTestId('bin-manual-confirm-yes').isDisabled(), true);
      await page.getByTestId('bin-manual-vaciar-input').fill('VACIAR');
      await page.getByTestId('bin-manual-confirm-yes').click();
      await page.getByTestId('bin-manual-pending').waitFor({ state: 'visible' });
      await page.getByTestId('bin-manual-undo').click();
      await page.waitForFunction(() => document.querySelectorAll('[data-testid="bin-row"]').length === 2);
      const binOverflow = await page.evaluate(() => ({
        html: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }));
      assert.ok(binOverflow.html <= binOverflow.client + 1, `bin horizontal overflow ${JSON.stringify(binOverflow)}`);
    }

    // Avisos interactions at 360, Día, 100 %.
    {
      await open(PAGES[2], { width: 360, height: 800, night: false, size: 100 });
      assert.equal((await page.getByTestId('notices-page').getByTestId('notice-open').count()), 6);
      await page.getByTestId('notices-filter-pedidos').click();
      await page.waitForFunction(() => document.querySelectorAll('[data-testid="notices-page"] [data-testid="notice-open"]').length === 2);
      assert.equal(await page.locator('[data-notice-group="cobros"]').count(), 0);
      await page.getByTestId('notices-filter-all').click();
      await page.waitForFunction(() => document.querySelectorAll('[data-testid="notices-page"] [data-testid="notice-open"]').length === 6);
      await page.getByRole('button', { name: 'Descartar Rosa Medina' }).click();
      await page.getByTestId('notices-undo-bar').waitFor({ state: 'visible' });
      assert.equal(await page.getByTestId('notices-page').getByTestId('notice-open').count(), 5);
      await page.getByTestId('notices-undo').click();
      await page.waitForFunction(() => document.querySelectorAll('[data-testid="notices-page"] [data-testid="notice-open"]').length === 6);
      await page.getByTestId('notices-page').getByTestId('notice-open').first().click();
      await page.waitForFunction(() => Boolean(document.body.dataset.noticeOpened));
      assert.equal(await page.evaluate(() => document.body.dataset.noticeOpened), 'o1');
      await page.getByTestId('notices-filter-fechas').click();
      await page.waitForFunction(() => document.querySelectorAll('[data-testid="notices-page"] [data-testid="notice-open"]').length === 1);
      await page.getByTestId('notices-filter-all').click();
    }

    await context.close();
    assert.deepEqual(errors, [], `unexpected browser errors:\n${errors.join('\n')}`);
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) await new Promise((done) => { try { server.close(() => done()); server.closeAllConnections?.(); } catch { done(); } });
    await rm(dir, { recursive: true, force: true });
  }
});
