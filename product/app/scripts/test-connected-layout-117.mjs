import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { serveRouteFixture } from './web-route-fixture.mjs';
import { setTextSize, brokenWords } from './large-text.mjs';

const { chromium } = await import(pathToFileURL(process.env.MACA_PLAYWRIGHT_MODULE).href);
const ALLOWED_WARNING = 'Service Worker registration blocked by Playwright';
const SCENARIOS = [[320, 800, 200, 'light'], [320, 800, 200, 'dark'], [360, 800, 100, 'light'], [360, 800, 100, 'dark'], [1024, 800, 100, 'light'], [1024, 800, 100, 'dark']];
const shotDir = process.env.MACA_CONNECTED_LAYOUT ? resolve(process.env.MACA_CONNECTED_LAYOUT) : null;
if (shotDir) await mkdir(shotDir, { recursive: true });
const control = (p, text) => p.getByRole('button', { name: text, exact: true }).first();

test('connected layout', async () => {
  const server = await serveRouteFixture(resolve(process.env.MACA_ENTRY_DIST));
  const origin = `http://127.0.0.1:${server.address().port}`;
  let browser;
  try {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    for (const [width, height, scale, colorScheme] of SCENARIOS) {
      const context = await browser.newContext({ viewport: { width, height }, colorScheme, serviceWorkers: 'block' });
      let pageErrors = 0, consoleIssues = 0, unexpected = 0;
      try {
        await context.route('**/*', route => {
          const req = route.request();
          const u = new URL(req.url());
          const ok = u.origin === origin && !u.pathname.startsWith('/api/') && (req.method() === 'GET' || req.method() === 'HEAD');
          if (ok) route.continue();
          else { unexpected++; route.abort(); }
        });
        const page = await context.newPage();
        page.on('pageerror', () => pageErrors++);
        page.on('console', msg => {
          const type = msg.type(), text = msg.text();
          if ((type === 'error' || type === 'warning') && text !== ALLOWED_WARNING) consoleIssues++;
        });
        await page.goto(origin, { waitUntil: 'load' });
        if (width === 320) await setTextSize(page, 200);
        await page.getByRole('heading', { name: 'Tu taller', exact: true }).waitFor({ state: 'visible' });

        const checkState = async (state, form) => {
          await page.evaluate(() => document.fonts.ready);
          const welcomePhoto = page.locator('[data-testid="welcome-photo"]');
          if (process.env.MACA_ASSERT_ART === '1' && scale === 100 && (!form || width > 800)) {
            await welcomePhoto.waitFor({ state: 'visible' });
            const box = await welcomePhoto.boundingBox();
            assert.ok(box);
            const expectedWidth = width === 360 ? 100 : 222;
            const expectedHeight = width === 360 ? 125 : 277.5;
            assert.ok(Math.abs(box.width - expectedWidth) <= 1);
            assert.ok(Math.abs(box.height - expectedHeight) <= 1);
            const art = await page.evaluate(async () => {
              const photo = document.querySelector('[data-testid="welcome-photo"]');
              const photoImg = photo ? photo.querySelector('img') : null;
              const flowerImg = photo && photo.parentElement ? photo.parentElement.querySelector('img[src^="data:image/svg+xml"]') : null;
              const decode = (img) => img && img.decode ? img.decode().catch(() => {}) : Promise.resolve();
              await Promise.all([decode(photoImg), decode(flowerImg)]);
              return {
                photoWebp: !!photoImg && photoImg.src.startsWith('data:image/webp;base64,'),
                photoLoaded: !!photoImg && photoImg.naturalWidth > 0,
                flowerSvg: !!flowerImg && flowerImg.src.startsWith('data:image/svg+xml'),
                flowerLoaded: !!flowerImg && flowerImg.naturalWidth > 0,
              };
            });
            assert.equal(art.photoWebp, true);
            assert.equal(art.photoLoaded, true);
            assert.equal(art.flowerSvg, true);
            assert.equal(art.flowerLoaded, true);
          } else {
            assert.equal(await welcomePhoto.count(), 0);
            assert.equal(await page.locator('[data-testid="welcome-group"] img[src^="data:image/svg+xml;charset=utf-8,"]').count(), 0);
          }
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false);
          assert.deepEqual(await brokenWords(page), []);
          const dims = await page.locator('button, input:not([type="hidden"]), [role="button"]').evaluateAll(els => {
            const visible = els.filter(el => {
              const r = el.getBoundingClientRect(), s = getComputedStyle(el);
              return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden' && !el.hidden;
            });
            return { total: visible.length, small: visible.filter(el => el.getBoundingClientRect().height < 48).length };
          });
          assert.ok(dims.total > 0);
          assert.equal(dims.small, 0);
          if (form) {
            const px = await page.getByLabel('Correo', { exact: true }).evaluate(el => parseFloat(getComputedStyle(el).fontSize));
            assert.ok(px >= (scale === 200 ? 31 : 16));
          }
          if (shotDir) await page.screenshot({ path: join(shotDir, `${width}-${colorScheme}-${state}.png`), fullPage: true });
        };

        await checkState('welcome', false);
        await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
        await page.getByLabel('Correo', { exact: true }).waitFor({ state: 'visible' });
        await checkState('login', true);
        await control(page, 'Olvidé mi clave').click();
        const volver = control(page, 'Volver');
        await volver.waitFor({ state: 'visible' });
        await checkState('forgot', true);
        await volver.click();
        const iniciar = page.getByRole('button', { name: 'Iniciar sesión', exact: true });
        await iniciar.waitFor({ state: 'visible' });
        await page.locator(':focus').waitFor({ state: 'visible' });
        assert.equal(await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).evaluateAll(els => els.some(el => el === document.activeElement)), true);
        const crear = control(page, 'Crear cuenta');
        await crear.focus();
        await page.keyboard.press('Enter');
        await page.getByLabel('Repite la contraseña', { exact: true }).waitFor({ state: 'visible' });
        const hint = page.getByText('Al menos 8 caracteres').first();
        if (scale === 200) {
          await hint.waitFor({ state: 'visible' });
          assert.equal(await hint.isVisible(), true);
        }
        await checkState('signup', true);
      } finally {
        await context.close();
      }
      assert.equal(pageErrors, 0);
      assert.equal(consoleIssues, 0);
      assert.equal(unexpected, 0);
    }
  } finally {
    try { if (browser) await browser.close(); }
    finally { await new Promise((res, rej) => server.close(e => e ? rej(e) : res())); }
  }
});
