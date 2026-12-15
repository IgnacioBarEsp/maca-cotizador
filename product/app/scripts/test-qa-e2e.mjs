// End-to-end check of the deployed QA web app (#231), only what anyone sees without an account.
// It never signs in, creates a key or an account, or sends a form: it only reads pages and types into a field
// without submitting it.
//
//   MACA_QA_URL=<origen HTTPS de QA> node --test scripts/test-qa-e2e.mjs
//
// MACA_QA_URL is the same value as the repository secret EXPO_PUBLIC_API_URL (the QA origin, no path). Without it,
// every test is skipped. Optional: MACA_EDGE_BINARY (Edge or Chrome to drive; Playwright's own Chromium otherwise),
// MACA_PLAYWRIGHT_MODULE (Playwright entry point when it isn't in node_modules) and MACA_QA_CAPTURE_DIR (screenshots).
// Behind an HTTPS proxy, run Node with NODE_USE_ENV_PROXY=1 so fetch uses it.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { skipWelcome } from './web-route-fixture.mjs';

const raw = process.env.MACA_QA_URL?.trim() ?? '';
const skip = raw === '' ? 'SKIP: falta MACA_QA_URL (el origen HTTPS de QA, mismo valor que EXPO_PUBLIC_API_URL).' : false;
const origin = raw === '' ? '' : new URL(raw).origin;
const captures = process.env.MACA_QA_CAPTURE_DIR ? resolve(process.env.MACA_QA_CAPTURE_DIR) : null;
const defaultEdge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
// P-53 (F2): 400 para leer, 500 para etiquetas y acciones, 600 para el nombre de fila y el estado.
const FONTS = ['LibreCaslonText_400Regular', 'LibreFranklin_400Regular', 'LibreFranklin_500Medium', 'LibreFranklin_600SemiBold'];

async function get(path, init) {
  const response = await fetch(origin + path, { redirect: 'manual', ...init });
  return { response, text: await response.text() };
}

// The fonts and the app bundle, read from the published index: the same files the service worker must precache.
async function shell() {
  const { text: html } = await get('/');
  const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((match) => match[1]);
  assert.ok(scripts.length > 0, 'index.html no carga ningún script');
  const bundles = await Promise.all(scripts.map(async (src) => (await get(new URL(src, origin + '/').pathname)).text));
  const fonts = [...new Set(bundles.join('\n').match(/\/assets\/[^"'\s]+\.(?:ttf|woff2)/g) ?? [])];
  return { html, scripts, fonts };
}

test('QA responde sin cuenta: página, salud, API cerrada y cabeceras (#231)', { skip, timeout: 60_000 }, async (t) => {
  // HTTP only for a local run (wrangler dev); QA itself is HTTPS.
  if (!skip && !/^(127\.0\.0\.1|localhost)$/.test(new URL(raw).hostname)) assert.equal(new URL(raw).protocol, 'https:', 'MACA_QA_URL debe ser HTTPS');

  await t.test('la página principal es la app', async () => {
    const { response, text } = await get('/');
    assert.equal(response.status, 200);
    assert.match(text, /id="root"/);
    assert.match(response.headers.get('content-type') ?? '', /text\/html/);
  });

  await t.test('/health responde ok sin guardar caché', async () => {
    const { response, text } = await get('/health');
    assert.equal(response.status, 200);
    assert.equal(text, 'ok');
    assert.match(response.headers.get('cache-control') ?? '', /no-store/);
  });

  await t.test('una ruta de la app abre la misma página (SPA)', async () => {
    const { response, text } = await get('/pedidos/no-existe');
    assert.equal(response.status, 200);
    assert.match(text, /id="root"/);
  });

  await t.test('la API no responde sin credencial y no revela su estado', async () => {
    const { response, text } = await get('/api/v1/pull?epoch=x&cursor=0', { headers: { 'x-protocol-version': '1' } });
    assert.equal(response.status, 401);
    assert.doesNotMatch(text, /epoch|restoredAtSeq|uid/i);
  });

  await t.test('cabeceras de seguridad de _headers', async () => {
    const { response } = await get('/');
    const policy = response.headers.get('content-security-policy') ?? '';
    assert.match(policy, /default-src 'self'/, 'falta la CSP de public/_headers');
    assert.match(policy, /frame-ancestors 'none'/);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  });

  await t.test('manifiesto e ícono para instalarla', async () => {
    const { response, text } = await get('/manifest.json');
    assert.equal(response.status, 200);
    const manifest = JSON.parse(text);
    assert.equal(manifest.start_url, '/');
    assert.equal(manifest.display, 'standalone');
    for (const icon of manifest.icons) assert.equal((await get(icon.src)).response.status, 200, icon.src);
  });

  await t.test('las fuentes se sirven desde QA y el service worker las guarda para abrir sin conexión', async () => {
    const { fonts, scripts } = await shell();
    for (const family of FONTS) assert.ok(fonts.some((font) => font.includes(family)), `el paquete no trae ${family}`);
    const { response, text: worker } = await get('/sw.js');
    assert.equal(response.status, 200);
    assert.match(response.headers.get('cache-control') ?? '', /no-cache/);
    for (const font of fonts) {
      assert.equal((await get(font, { method: 'HEAD' })).response.status, 200, font);
      assert.ok(worker.includes(font.slice(1)), `el service worker no guarda ${font}`);
    }
    for (const script of scripts) assert.ok(worker.includes(new URL(script, origin + '/').pathname.slice(1)), `el service worker no guarda ${script}`);
  });
});

// A family counts only when the page declared it and its face finished loading (check() alone is true for unknown fonts).
function missingFonts(page) {
  return page.evaluate(async (families) => {
    await document.fonts.ready;
    const loaded = new Set([...document.fonts].filter((face) => face.status === 'loaded').map((face) => face.family.replace(/["']/g, '')));
    return families.filter((family) => !loaded.has(family));
  }, FONTS);
}

async function launch() {
  const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
  const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
  const executablePath = process.env.MACA_EDGE_BINARY ?? (existsSync(defaultEdge) ? defaultEdge : undefined);
  return chromium.launch({ executablePath, headless: true });
}

test('QA en el navegador a 360 × 800, sin cuenta (#231)', { skip, timeout: 180_000 }, async (t) => {
  let browser;
  try {
    browser = await launch();
  } catch (error) {
    t.skip('SKIP: no hay navegador para Playwright (' + String(error.message).split('\n')[0] + ')');
    return;
  }
  if (captures) await mkdir(captures, { recursive: true });
  const shot = async (page, name) => { if (captures) await page.screenshot({ path: join(captures, `qa-231-${name}.png`), animations: 'disabled' }); };
  try {
    const context = await browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce', serviceWorkers: 'allow' });
    const page = await context.newPage();
    const errors = [];
    const foreign = [];
    page.on('pageerror', (error) => errors.push('pageerror: ' + error.message));
    page.on('console', (message) => { if (message.type() === 'error') errors.push('console: ' + message.text()); });
    // Before signing in, the app talks to nobody but QA.
    context.on('request', (request) => { const url = new URL(request.url()); if (/^https?:$/.test(url.protocol) && url.origin !== origin) foreign.push(url.origin); });
    const failedAssets = [];
    context.on('response', (response) => { if (new URL(response.url()).origin === origin && response.status() >= 400) failedAssets.push(response.status() + ' ' + new URL(response.url()).pathname); });

    // P-30: «Máxima seguridad» is off by default, so a new browser opens straight into the app.
    await t.test('abre directo, sin clave', async () => {
      await page.goto(origin + '/');
      await skipWelcome(page);
      await page.getByRole('heading', { name: /Qué cotizamos hoy/ }).first().waitFor({ timeout: 30_000 });
      assert.equal(await page.getByLabel('Tu clave secreta').count(), 0);
      // react-native-web draws the logo twice: the accessible div (role="img") and an inner <img> with the same alt.
      // Only the div carries the explicit role and label, so this points at one element.
      const logo = page.locator('[role="img"][aria-label="MACA D\'tallitos florales"]').filter({ visible: true });
      await logo.first().waitFor();
      assert.equal(await logo.count(), 1, 'el logotipo debe aparecer una vez para los lectores de pantalla');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'hay desplazamiento horizontal a 360 px');
      await shot(page, 'abre-directo');
    });

    await t.test('«Máxima seguridad» avisa de una clave corta sin enviar nada', async () => {
      await page.getByRole('tab', { name: 'Ajustes' }).first().click();
      await page.getByRole('button', { name: /^Preferencias/ }).first().click();
      await page.getByRole('switch', { name: 'Máxima seguridad' }).first().click();
      const secret = page.getByLabel('Tu clave nueva');
      await secret.fill('abc');
      await page.getByText(/Tu clave debe tener al menos \d+ letras o números\./).first().waitFor();
      assert.equal(await page.getByRole('button', { name: 'Activar' }).isDisabled(), true);
      await shot(page, 'clave-corta');
      await page.getByRole('button', { name: 'Cancelar' }).first().click();
    });

    await t.test('usa las fuentes de la marca', async () => {
      assert.deepEqual(await missingFonts(page), [], 'fuentes que no cargaron');
      const heading = await page.getByRole('heading', { name: 'Preferencias' }).first().evaluate((node) => getComputedStyle(node).fontFamily);
      assert.match(heading, /LibreCaslonText_400Regular/);
    });

    await t.test('una segunda pestaña avisa que MACA ya está abierta', async () => {
      const second = await context.newPage();
      await second.goto(origin + '/');
      await skipWelcome(second);
      await second.getByRole('heading', { name: 'MACA ya está abierta en otra pestaña' }).waitFor({ timeout: 30_000 });
      await shot(second, 'otra-pestana');
      await second.close();
    });

    await t.test('sin errores de consola, peticiones fallidas ni otros sitios', () => {
      assert.deepEqual(errors, []);
      assert.deepEqual(failedAssets, []);
      assert.deepEqual([...new Set(foreign)], []);
    });

    await t.test('sin conexión vuelve a abrir con sus fuentes', async () => {
      await page.evaluate(async () => { await navigator.serviceWorker.ready; });
      // The first visit installs the worker; a reload puts the page under its control.
      if (!(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)))) await page.reload();
      await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 30_000 });
      errors.length = 0;
      await context.setOffline(true);
      try {
        await page.reload();
        await page.getByRole('heading', { name: /Qué cotizamos hoy/ }).first().waitFor({ timeout: 30_000 });
        assert.deepEqual(await missingFonts(page), [], 'fuentes que no cargaron sin conexión');
        await shot(page, 'sin-conexion');
        assert.deepEqual(errors.filter((error) => error.startsWith('pageerror')), []);
      } finally {
        await context.setOffline(false);
      }
    });
  } finally {
    await browser.close();
  }
});
