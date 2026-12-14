// P-30 «Máxima seguridad» in Edge, with the real session and the encrypted IndexedDB: a new browser opens straight
// away, turning the option on asks for a new key and brings back the key at start and the five-minute lock, and turning
// it off asks for the current key. The local data is the same at every step. Fictitious data only.
//   MACA_PLAYWRIGHT_MODULE=<playwright/index.mjs> MACA_MAX_SECURITY_CAPTURE_DIR=<folder> node --test scripts/test-max-security.mjs
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { serveRouteFixture, skipWelcome } from './web-route-fixture.mjs';

const { chromium } = await import(process.env.MACA_PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.MACA_PLAYWRIGHT_MODULE)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const captureDir = process.env.MACA_MAX_SECURITY_CAPTURE_DIR;
const app = resolve(import.meta.dirname, '..');
const KEY = 'girasoles ficticios 29';

/** What the encrypted database holds, read from outside the app: row counts and meta keys, never values. */
const stored = (page) => page.evaluate(async () => {
  if (!(await indexedDB.databases()).some(({ name }) => name === 'maca')) return null;
  const db = await new Promise((done, fail) => {
    const open = indexedDB.open('maca');
    open.onsuccess = () => done(open.result);
    open.onerror = () => fail(open.error);
  });
  const all = (name) => new Promise((done) => { const read = db.transaction(name).objectStore(name).getAll(); read.onsuccess = () => done(read.result); });
  const meta = await all('meta');
  const records = await all('records');
  db.close();
  return { records: records.length, meta: meta.map(({ key }) => key).sort() };
});
/** The entries of the keyring: «device» with the option off, «lock» with it on. */
const keyring = (page) => page.evaluate(async () => {
  const db = await new Promise((done, fail) => {
    const open = indexedDB.open('maca-llave');
    open.onsuccess = () => done(open.result);
    open.onerror = () => fail(open.error);
  });
  const ids = await new Promise((done) => { const read = db.transaction('keyring').objectStore('keyring').getAllKeys(); read.onsuccess = () => done(read.result); });
  db.close();
  return ids;
});

test('Máxima seguridad: apagada por defecto, se activa y se quita sin perder datos', { timeout: 600000 }, async (t) => {
  const folder = await mkdtemp(join(await realpath(tmpdir()), 'maca-max-security-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  await promisify(execFile)(process.execPath, [join(app, 'node_modules/expo/bin/cli'), 'export', '--platform', 'web', '--output-dir', join(folder, 'web')],
    { cwd: app, windowsHide: true, maxBuffer: 1 << 26, env: { ...process.env, EXPO_NO_TELEMETRY: '1', EXPO_PUBLIC_FIREBASE_API_KEY: 'ficticia' } });
  const server = await serveRouteFixture(join(folder, 'web'));
  const browser = await chromium.launch({ executablePath: edge, headless: true });
  t.after(async () => { await browser.close(); server.close(); });
  const context = await browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await context.clock.install();
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  const origin = 'http://127.0.0.1:' + server.address().port;
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route(/^https?:/, (route) => (new URL(route.request().url()).origin === origin ? route.continue() : route.abort()));
  const button = (name) => page.getByRole('button', { name, exact: true }).filter({ visible: true });
  const field = (name) => page.getByRole('textbox', { name, exact: true }).filter({ visible: true });
  const toggle = () => page.getByRole('switch', { name: 'Máxima seguridad' }).filter({ visible: true });
  const home = () => page.getByRole('heading', { name: /Qué cotizamos hoy/ }).filter({ visible: true });
  const capture = async (name) => {
    if (!captureDir) return;
    await mkdir(captureDir, { recursive: true });
    await page.screenshot({ path: join(captureDir, 'maxima-seguridad-real-' + name + '.png') });
  };
  const openPreferences = async () => {
    await page.getByRole('tab', { name: 'Ajustes' }).filter({ visible: true }).click();
    await page.getByRole('button', { name: /^Preferencias/ }).filter({ visible: true }).click();
    await page.getByRole('heading', { name: 'Preferencias', exact: true }).waitFor();
  };

  let before;
  await t.test('un navegador nuevo abre directo, sin clave ni bloqueo', async () => {
    await page.goto(origin);
    await skipWelcome(page);
    await home().waitFor({ timeout: 60000 });
    assert.equal(await page.getByRole('textbox', { name: 'Tu clave secreta' }).count(), 0);
    await capture('1-abre-directo');
    before = await stored(page);
    assert.ok(before, 'la base cifrada existe desde el primer arranque');
    assert.deepEqual(await keyring(page), ['device']);
    await page.clock.fastForward('06:00');
    await page.waitForTimeout(300);
    assert.equal(await page.getByRole('heading', { name: 'MACA se bloqueó' }).count(), 0, 'apagada no bloquea');
  });

  await t.test('activarla pide una clave nueva dos veces y la clave corta no pasa', async () => {
    await openPreferences();
    assert.equal(await toggle().getAttribute('aria-checked'), 'false');
    await toggle().scrollIntoViewIfNeeded();
    await page.getByText('Quien abra MACA aquí ve todo lo que guardas', { exact: true }).waitFor();
    await capture('2-preferencias-apagada');
    await toggle().click();
    await page.getByTestId('max-security-sheet').waitFor();
    await field('Tu clave nueva').fill('abc');
    await page.getByText(/Tu clave debe tener al menos \d+ letras o números\./).first().waitFor();
    assert.equal(await button('Activar').isDisabled(), true);
    await field('Tu clave nueva').fill(KEY);
    await field('Escríbela otra vez').fill(KEY);
    await capture('3-activar');
    await button('Activar').click();
    await page.getByTestId('max-security-sheet').waitFor({ state: 'detached' });
    assert.equal(await toggle().getAttribute('aria-checked'), 'true');
    await capture('4-preferencias-activa');
    assert.deepEqual(await keyring(page), ['lock']);
    assert.deepEqual(await stored(page), before, 'activarla no cambia los datos');
  });

  await t.test('activa, bloquea tras 5 minutos sin uso y pide la clave al volver a abrir', async () => {
    await page.clock.fastForward('05:30');
    await page.getByRole('heading', { name: 'MACA se bloqueó' }).waitFor();
    await field('Tu clave secreta').fill(KEY);
    await button('Abrir').click();
    await page.getByRole('heading', { name: 'Preferencias', exact: true }).filter({ visible: true }).waitFor();
    await page.reload();
    await page.getByRole('heading', { name: 'Hola de nuevo' }).waitFor({ timeout: 60000 });
    await capture('5-pide-clave');
    await field('Tu clave secreta').fill('otra clave ficticia');
    await button('Abrir').click();
    await page.getByText('Esa clave no es la correcta.').waitFor();
    await field('Tu clave secreta').fill(KEY);
    await button('Abrir').click();
    await home().waitFor();
    assert.deepEqual(await stored(page), before, 'la clave abre los mismos datos');
  });

  await t.test('quitarla pide la clave actual; después abre directo con los mismos datos', async () => {
    await openPreferences();
    await toggle().click();
    await page.getByTestId('max-security-sheet').waitFor();
    const sheet = page.getByTestId('max-security-sheet');
    await sheet.getByRole('heading', { name: 'MACA abrirá sin clave', exact: true }).waitFor();
    await sheet.getByText('Quien abra MACA aquí ve todo lo que guardas.', { exact: true }).waitFor();
    await field('Tu clave actual').fill('otra clave ficticia');
    await button('Quitar la clave').click();
    await page.getByText('Esa clave no es la correcta.').waitFor();
    assert.deepEqual(await keyring(page), ['lock'], 'una clave equivocada no cambia nada');
    await field('Tu clave actual').fill(KEY);
    await capture('6-quitar-clave');
    await button('Quitar la clave').click();
    await page.getByTestId('max-security-sheet').waitFor({ state: 'detached' });
    assert.equal(await toggle().getAttribute('aria-checked'), 'false');
    assert.deepEqual(await keyring(page), ['device']);
    await page.reload();
    await home().waitFor({ timeout: 60000 });
    assert.deepEqual(await stored(page), before, 'quitarla no borra nada');
  });
  assert.deepEqual(errors, []);
});
