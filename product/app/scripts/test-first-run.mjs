// #137 (P-32): the first use in Edge, on the web export, with a fresh browser and no account.
// Welcome → «Entrar con mi cuenta» opens the form in place (band folded, «Mostrar», «Olvidé mi contraseña») →
// «Cancelar» → «Usar sin cuenta, solo en este teléfono» → Cotizar with the one tip → «Entendido» → reload: no welcome →
// Ajustes › Ayuda › «Volver a ver» › «Bienvenida» → «Volver a la app». Nothing is sent: no account is touched.
// Run: node --test scripts/test-first-run.mjs. MACA_PLAYWRIGHT_MODULE (Playwright without node_modules), MACA_TAPS_WEB
// (an exported web folder) and MACA_FIRST_RUN_CAPTURES (folder for the 360 and 1280 px captures of the gallery).
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { test } from 'node:test';
import { brokenWords, scaleEveryText, setTextSize } from './large-text.mjs';
import { serveRouteFixture } from './web-route-fixture.mjs';

const app = resolve(import.meta.dirname, '..');
const defaultEdge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const edge = process.env.MACA_EDGE_BINARY ?? (existsSync(defaultEdge) ? defaultEdge : undefined);
const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');

async function exportWeb(folder) {
  if (process.env.MACA_TAPS_WEB) return resolve(process.env.MACA_TAPS_WEB);
  const web = join(folder, 'web');
  await promisify(execFile)(process.execPath, [join(app, 'node_modules/expo/bin/cli'), 'export', '--platform', 'web', '--output-dir', web],
    { cwd: app, windowsHide: true, env: { ...process.env, EXPO_NO_TELEMETRY: '1' } });
  return web;
}

test('Primer uso: bienvenida, entrar en su lugar, aviso y volver a verla', { timeout: 300_000 }, async () => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-first-run-'));
  const captures = process.env.MACA_FIRST_RUN_CAPTURES;
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await exportWeb(folder));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    const url = 'http://127.0.0.1:' + server.address().port;
    const shot = async (page, file) => { if (captures) { await page.waitForTimeout(900); await page.screenshot({ path: join(resolve(captures), file) }); } };

    // A wide window first: the welcome is a centered column, not a stretched phone.
    const wide = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const desk = await wide.newPage();
    await desk.goto(url);
    await desk.getByText('Bienvenida a MACA').waitFor({ timeout: 20_000 });
    await shot(desk, 'ronda2-real-1280-bienvenida.png');
    await desk.getByRole('button', { name: 'Entrar con mi cuenta' }).click();
    await shot(desk, 'ronda2-real-1280-entrar.png');
    await wide.close();

    const context = await browser.newContext({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await scaleEveryText(context);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const button = (name) => page.getByRole('button', { name, exact: true });
    await page.goto(url);
    await page.getByText('Bienvenida a MACA').waitFor({ timeout: 20_000 });
    assert.equal(await page.getByRole('tab', { name: 'Cotizar', exact: true }).count(), 0, 'la bienvenida va antes de las pestañas');
    await shot(page, 'ronda2-real-360-bienvenida.png');
    // Every control of the welcome is at least 48 px tall, and at 200 % nothing breaks a word or leaves the screen.
    const tall = async (names) => {
      for (const name of names) {
        const box = await button(name).boundingBox();
        assert.ok(box && box.height >= 48, `${name}: ${box?.height} px`);
      }
    };
    const fits = async () => {
      await setTextSize(page, 200);
      assert.deepEqual(await brokenWords(page), []);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'nada se sale de lado al 200 %');
      await setTextSize(page, 100);
    };
    await tall(['Entrar con mi cuenta', 'Usar sin cuenta, solo en este teléfono']);
    await fits();

    await button('Entrar con mi cuenta').tap();
    await page.getByLabel('Correo de tu cuenta').fill('rosa@ejemplo.mx');
    await page.getByLabel('Contraseña', { exact: true }).fill('ficticia-123');
    assert.ok(await button('Mostrar (Contraseña)').isVisible(), '«Mostrar» junto a la contraseña');
    await button('Olvidé mi contraseña').tap();
    await button('Enviarme el enlace').waitFor();
    await shot(page, 'ronda2-real-360-entrar.png');
    await tall(['Entrar', 'Mostrar (Contraseña)', 'Enviarme el enlace', 'Cancelar']);
    await fits();
    await button('Cancelar').tap();

    await button('Usar sin cuenta, solo en este teléfono').tap();
    await page.getByRole('tab', { name: 'Cotizar', exact: true }).and(page.locator('[aria-selected=true]')).waitFor({ timeout: 5000 });
    await page.getByText(/^Empieza /).waitFor();
    await shot(page, 'ronda2-real-360-aviso.png');
    await button('Entendido').tap();
    await page.getByText(/^Empieza /).waitFor({ state: 'detached' });

    await page.reload();
    await page.getByRole('tab', { name: 'Cotizar', exact: true }).waitFor({ timeout: 20_000 });
    assert.equal(await page.getByText('Bienvenida a MACA').count(), 0, 'la bienvenida sale una sola vez');
    assert.equal(await page.getByText(/^Empieza /).count(), 0, 'el aviso no vuelve tras «Entendido»');

    await page.getByRole('tab', { name: 'Ajustes', exact: true }).tap();
    await page.getByText('Ayuda', { exact: true }).first().tap();
    await page.getByRole('heading', { name: 'Volver a ver', exact: true }).waitFor();
    await button('Bienvenida').tap();
    await button('Volver a la app').waitFor();
    await button('Volver a la app').tap();
    await page.getByText(/^Empieza /).waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
    await rm(folder, { recursive: true, force: true }).catch(() => undefined);
  }
});
