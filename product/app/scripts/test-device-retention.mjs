// #222 in Edge, with the real session, the encrypted IndexedDB and a fictitious server in page.route: the retention
// reaches the phone, the account disconnects it, and «Olvidé mi clave» deletes this browser. Fictitious data only.
// The app has no sign-out button: these are the ways in which the data of an account leaves this device.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { brokenWords, scaleEveryText, setTextSize } from './large-text.mjs';
import { serveRouteFixture, skipWelcome } from './web-route-fixture.mjs';

const { chromium } = await import(process.env.MACA_PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.MACA_PLAYWRIGHT_MODULE)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const captureDir = process.env.MACA_RETENTION_CAPTURE_DIR;
const app = resolve(import.meta.dirname, '..');
const KEY = 'flores ficticias 222';
const AT = '2026-12-10T00:00:00.000Z';
const author = { createdBy: 'socia', createdAt: '2024-01-10T00:00:00.000Z' };

/** Enough of the protocol for one phone; each step of the walkthrough changes what it answers. */
function fictitiousServer() {
  const state = { seq: 1, revoked: false, offline: false, anonymized: false, pushed: [] };
  const record = (seq, fields) => ({ entity: 'client', id: 'clienta-222', revision: seq, lastOpId: null, updatedBy: 'D0', seq, deleted: false, fields });
  const current = () => state.anonymized ? record(9, { ...author, channel: 'whatsapp', anonymizedAt: AT })
    : record(2, { ...author, name: 'Alma Ficticia', phone: '+523510000222', channel: 'whatsapp', notes: 'Prefiere tulipanes' });
  return { state, answer(url, body) {
    if (url.pathname === '/api/v1/link') {
      state.revoked = false;
      return [200, { deviceId: '00000000-0000-4000-8000-000000000222', deviceCode: 'D7', uid: 'socia', credential: 'ficticia', epoch: 'e1', folioHighWater: 0, protocolVersion: 3 }];
    }
    if (state.revoked) return [401, { error: 'device_revoked' }];
    if (url.pathname === '/api/v1/account') return [200, { uid: 'socia', name: 'Rosa Ficticia', role: 'admin', permissions: ['catalogo', 'pedidos'], pending: 0 }];
    if (url.pathname === '/api/v1/push') {
      state.pushed.push(...body.ops);
      return [200, { results: body.ops.map(({ opId }) => ({ opId, status: 'invalid', reason: 'anonymized', record: current() })) }];
    }
    const cursor = Number(url.searchParams.get('cursor'));
    const records = [current()].filter(({ seq }) => seq > cursor);
    return [200, { records, nextCursor: Math.max(cursor, ...records.map(({ seq }) => seq)), hasMore: false, folioHighWater: 0, epoch: 'e1', capabilities: [] }];
  } };
}

/** Rows per store of the encrypted database, read from outside the app; null when the database does not exist. */
const stored = (page) => page.evaluate(async () => {
  if (!(await indexedDB.databases()).some(({ name }) => name === 'maca')) return null;
  const db = await new Promise((done, fail) => {
    const open = indexedDB.open('maca');
    open.onsuccess = () => done(open.result);
    open.onerror = () => fail(open.error);
  });
  const all = (name) => new Promise((done) => { const read = db.transaction(name).objectStore(name).getAll(); read.onsuccess = () => done(read.result); });
  const rows = Object.fromEntries(await Promise.all(['records', 'outbox', 'failed', 'conflicts', 'meta'].map(async (name) => [name, await all(name)])));
  db.close();
  return { records: rows.records.length, outbox: rows.outbox.length, failed: rows.failed.length, conflicts: rows.conflicts.length, meta: rows.meta.map(({ key }) => key).sort() };
});

test('los datos personales salen de este dispositivo', { timeout: 600000 }, async (t) => {
  const folder = await mkdtemp(join(await realpath(tmpdir()), 'maca-retention-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  await promisify(execFile)(process.execPath, [join(app, 'node_modules/expo/bin/cli'), 'export', '--clear', '--platform', 'web', '--output-dir', join(folder, 'web')],
    { cwd: app, windowsHide: true, maxBuffer: 1 << 26, env: { ...process.env, TEMP: folder, TMP: folder, EXPO_NO_TELEMETRY: '1', EXPO_PUBLIC_FIREBASE_API_KEY: 'ficticia' } });
  const server = await serveRouteFixture(join(folder, 'web'));
  const browser = await chromium.launch({ executablePath: edge, headless: true });
  t.after(async () => { await browser.close(); server.close(); });
  const context = await browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await scaleEveryText(context);
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  const origin = 'http://127.0.0.1:' + server.address().port;
  const api = fictitiousServer();
  const errors = [];
  page.on('pageerror', (error) => {
    errors.push(error.message);
  });
  await page.route(/^https?:/, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.hostname === 'identitytoolkit.googleapis.com') return route.fulfill({ json: { idToken: 'ficticio' } });
    if (url.origin !== origin) return route.abort();
    if (!url.pathname.startsWith('/api/')) return route.continue();
    if (api.state.offline) return route.abort();
    const [status, json] = api.answer(url, request.method() === 'POST' ? request.postDataJSON() : null);
    return route.fulfill({ status, json });
  });
  const button = (name) => page.getByRole('button', { name, exact: true }).filter({ visible: true });
  const field = (name) => page.getByRole('textbox', { name, exact: true }).filter({ visible: true });
  const tab = (name) => page.getByRole('tab', { name }).filter({ visible: true }).click();
  const text = () => page.evaluate(() => document.body.innerText);
  const capture = async (name) => {
    if (!captureDir) return;
    await mkdir(captureDir, { recursive: true });
    await page.screenshot({ path: join(captureDir, name + '.png') });
  };
  const openAccount = async () => {
    await page.getByRole('button', { name: /^Cuenta/ }).filter({ visible: true }).click();
  };
  const openSaving = async () => {
    await page.getByRole('button', { name: /^Guardado/ }).filter({ visible: true }).click();
    await page.getByRole('heading', { name: 'Guardado', exact: true }).waitFor();
  };
  const backToTabs = async () => {
    await button('Regresar a Ajustes').click();
    await button('Regresar a Hoy').click();
  };
  const link = async () => {
    await openAccount();
    await field('Correo de tu cuenta').fill('socia@ejemplo.test');
    await field('Contraseña').fill('ficticia');
    await button('Entrar con mi cuenta').click();
    // Entering opens the retained Cuenta; the saving row is «Guardado».
    await page.getByRole('button', { name: /^Guardado, Al día/ }).filter({ visible: true }).waitFor();
  };

  // P-30: a new browser opens straight away; this walkthrough turns «Máxima seguridad» on to cover the key and forgetting it.
  await page.goto(origin);
  await skipWelcome(page);
  await button('Ajustes').click();
  await page.getByRole('button', { name: /^Avisos/ }).filter({ visible: true }).click();
  await page.getByRole('switch', { name: 'Máxima seguridad' }).filter({ visible: true }).click();
  await field('Tu clave nueva').fill(KEY);
  await field('Escríbela otra vez').fill(KEY);
  await button('Activar').click();
  await button('Activar').waitFor({ state: 'detached' });
  await button('Regresar a Ajustes').click();
  await link();
  await backToTabs();
  await tab('Clientas');
  await page.getByText('Alma Ficticia').first().waitFor();

  await t.test('una edición sin enviar sobrevive, y al rechazarla la retención no deja el dato ni pide guardar otra vez', async () => {
    api.state.offline = true;
    await page.getByText('Alma Ficticia').first().click();
    await button('Editar los datos de Alma Ficticia').click();
    await field('Nombre').fill('Alma Ficticia Corregida');
    await button('Guardar').click();
    await page.getByRole('heading', { name: 'Alma Ficticia Corregida', exact: true }).waitFor();
    assert.equal((await stored(page)).outbox, 1, 'la edición sin enviar sigue en la cola');

    api.state.anonymized = true;
    api.state.offline = false;
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await page.waitForFunction(() => !document.body.innerText.includes('Alma Ficticia'));
    assert.equal(api.state.pushed[0].fields.name, 'Alma Ficticia Corregida');
    const rows = await stored(page);
    assert.deepEqual([rows.outbox, rows.failed, rows.conflicts], [0, 1, 0]);
    await page.reload();
    await field('Tu clave secreta').fill(KEY);
    await button('Abrir').click();
    await button('Ajustes').click();
    await openAccount();
    await openSaving();
    await page.getByText('Ficha. Pasó el plazo para guardar sus datos personales y se borraron. Este cambio ya no se puede guardar.').waitFor();
    assert.doesNotMatch(await text(), /Alma|Ficticia|vuelve a guardar/);
    await page.getByText('Ficha. Pasó el plazo para guardar sus datos personales y se borraron. Este cambio ya no se puede guardar.').scrollIntoViewIfNeeded();
    await capture('aviso-anonymized');
    // P-10 at its hardest size: 320 × 640 with text at 200 %, no word split across lines.
    await page.setViewportSize({ width: 320, height: 640 });
    await setTextSize(page, 200);
    const notice = 'Ficha. Pasó el plazo para guardar sus datos personales y se borraron. Este cambio ya no se puede guardar.';
    await page.getByText(notice).scrollIntoViewIfNeeded();
    assert.deepEqual((await brokenWords(page)).filter((word) => notice.includes(word.split(' ')[0])), []);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 320), true);
    await capture('aviso-anonymized-320-200');
    await setTextSize(page, 100);
    await page.setViewportSize({ width: 360, height: 800 });
    // P-07: «Quitar aviso» leaves «Deshacer» while the screen is open; the notice goes when she leaves it.
    await button('Quitar aviso').click();
    await page.getByText(/^Quitaste el aviso/).waitFor();
    assert.equal((await stored(page)).failed, 1, 'nada se borra mientras la pantalla sigue abierta');
    await button('Regresar a Cuenta').click();
    await openSaving();
    await page.getByText('Cambios que no se pudieron guardar').waitFor({ state: 'detached' });
    assert.equal((await stored(page)).failed, 0);
  });

  await t.test('al desconectar el teléfono no queda nada de la cuenta, tampoco tras recargar', async () => {
    api.state.revoked = true;
    await button('Guardar todo ahora').click();
    await page.getByText('Este teléfono se desconectó de tu cuenta y se borró lo guardado en él.', { exact: true }).filter({ visible: true }).first().waitFor();
    const expected = { records: 0, outbox: 0, failed: 0, conflicts: 0, meta: ['syncState'] };
    for (let i = 0; i < 50; i += 1) {
      try {
        assert.deepEqual(await stored(page), expected);
        break;
      } catch {
        await page.waitForTimeout(100);
      }
    }
    await capture('telefono-desconectado');
    assert.deepEqual(await stored(page), expected);
    await page.reload();
    await field('Tu clave secreta').fill(KEY);
    await button('Abrir').click();
    // The disconnect wiped the account, so after the key this browser is new again: the P-32 welcome comes first.
    await button('Usar sin cuenta, solo en este teléfono').click();
    await tab('Clientas');
    assert.doesNotMatch(await text(), /Alma|Ficticia/);
    // Opening the wiped browser again is a first run: it only adds the P-32 welcome and the first-tip flags, no account data.
    assert.deepEqual(await stored(page), { ...expected, meta: ['firstTip', 'syncState', 'welcomeSeen'] });
  });

  await t.test('«Olvidé mi clave» avisa, «Cancelar» no borra y al confirmar se va la base', async () => {
    api.state.anonymized = false;
    await tab('Hoy');
    await button('Ajustes').click();
    await link();
    // The pull after linking runs on its own: wait for the client, as after the first link.
    await backToTabs();
    await tab('Clientas');
    await page.getByText('Alma Ficticia').first().waitFor();
    assert.ok((await stored(page)).meta.includes('credential'));
    await page.reload();
    await button('Olvidé mi clave').click();
    await page.getByText(/incluidos los cambios que aún no se enviaron/).waitFor();
    await capture('olvide-mi-clave');
    await button('Cancelar').click();
    assert.ok((await stored(page)).records > 0);
    await button('Olvidé mi clave').click();
    await button('Borrar lo de este navegador').click();
    await page.getByText(/^Se borró lo de este navegador/).waitFor();
    assert.equal(await stored(page), null);
    assert.deepEqual(await page.evaluate(async () => [(await indexedDB.databases()).length, sessionStorage.length]), [0, 0]);
  });
  assert.deepEqual(errors, []);
});
