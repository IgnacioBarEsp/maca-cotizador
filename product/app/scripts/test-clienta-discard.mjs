// F-10 (#416): the real stack leaves the dirty Clientas form without writing.
// MACA_PLAYWRIGHT_MODULE may point to a local Playwright entry point.
import assert from 'node:assert/strict';
import { cp, mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { buildRouteFixture, serveRouteFixture, skipWelcome } from './web-route-fixture.mjs';

const playwright = await import(process.env.MACA_PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.MACA_PLAYWRIGHT_MODULE)).href : 'playwright');
const { chromium } = playwright.default ?? playwright;
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const app = resolve(import.meta.dirname, '..');

test('F-10 descarta y regresa a Clientas sin escribir', { timeout: 300_000 }, async () => {
  const folder = await mkdtemp(join(await realpath(tmpdir()), 'maca-clienta-descartar-'));
  let server;
  let browser;
  try {
    const web = await buildRouteFixture(folder, {
      fixture: 'client-relationships',
      wrapper: 'ClientRelationshipsFixture',
      photo: resolve(app, '../../docs/residencia/landing-archivo/assets/fotos/demo-rosas-pastel.webp'),
      customize: (project) => cp(join(app, 'babel.config.js'), join(project, 'babel.config.js')),
    });
    server = await serveRouteFixture(web);
    browser = await chromium.launch({ executablePath: edge, headless: true });
    const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(10_000);
    const url = 'http://127.0.0.1:' + server.address().port;
    await page.route(/^https?:/, (route) => route.request().url().startsWith(url + '/') ? route.continue() : route.abort());
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));

    const button = (name) => page.getByRole('button', { name, exact: true }).filter({ visible: true });
    const people = () => page.evaluate(() => globalThis.clientState());
    const sheet = page.getByText('¿Guardar los cambios?', { exact: true });
    const name = page.getByRole('textbox', { name: 'Nombre', exact: true });
    await page.goto(url);
    await skipWelcome(page);
    await page.getByRole('tab', { name: 'Clientas', exact: true }).click();
    const original = await people();

    await button('Agregar clienta').click();
    await button('Regresar a Clientas').click();
    await button('Agregar clienta').waitFor();
    assert.deepEqual(await people(), original);

    await button('Agregar clienta').click();
    await name.fill('Alma Ficticia');
    await button('Regresar a Clientas').click();
    await sheet.waitFor();
    await page.keyboard.press('Escape');
    await sheet.waitFor({ state: 'hidden' });
    assert.equal(await name.inputValue(), 'Alma Ficticia');
    assert.deepEqual(await people(), original);

    await button('Regresar a Clientas').click();
    await sheet.waitFor();
    await button('Descartar').click();
    await button('Agregar clienta').waitFor();
    await sheet.waitFor({ state: 'hidden' });
    await name.waitFor({ state: 'hidden' });
    assert.deepEqual(await people(), original);

    await button('Agregar clienta').click();
    assert.equal(await name.inputValue(), '');
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
    await rm(folder, { recursive: true, force: true });
  }
});
