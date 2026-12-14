// P-43 (#374, ronda B de P-40) in Edge: a florist uses MACA without an account, saves a client, and takes it to her
// account with «Llevarlo a mi cuenta». The client goes to the server once, as the new device, and stays next to the
// account's own. A fictitious server answers in page.route; fictitious data only (D-031).
// Run: node --test scripts/test-carry-local.mjs. MACA_PLAYWRIGHT_MODULE, MACA_TAPS_WEB (an exported web folder built
// with EXPO_PUBLIC_FIREBASE_API_KEY=ficticia) and MACA_CARRY_LOCAL_CAPTURES (folder for the 360 × 800 captures).
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { scaleEveryText, setTextSize } from './large-text.mjs';
import { serveRouteFixture, skipWelcome } from './web-route-fixture.mjs';

const { chromium } = await import(process.env.MACA_PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.MACA_PLAYWRIGHT_MODULE)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const captureDir = process.env.MACA_CARRY_LOCAL_CAPTURES;
const app = resolve(import.meta.dirname, '..');
const author = { createdBy: 'socia', createdAt: '2024-01-10T00:00:00.000Z' };

test('P-43: llevar lo de este teléfono a mi cuenta', { timeout: 600000 }, async (t) => {
  const folder = await mkdtemp(join(await realpath(tmpdir()), 'maca-carry-local-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  let web = process.env.MACA_TAPS_WEB && resolve(process.env.MACA_TAPS_WEB);
  if (!web) {
    web = join(folder, 'web');
    await promisify(execFile)(process.execPath, [join(app, 'node_modules/expo/bin/cli'), 'export', '--platform', 'web', '--output-dir', web],
      { cwd: app, windowsHide: true, maxBuffer: 1 << 26, env: { ...process.env, EXPO_NO_TELEMETRY: '1', EXPO_PUBLIC_FIREBASE_API_KEY: 'ficticia' } });
  }
  const server = await serveRouteFixture(web);
  const browser = await chromium.launch({ executablePath: edge, headless: true });
  t.after(async () => { await browser.close(); server.close(); });
  const context = await browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await scaleEveryText(context);
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  const origin = 'http://127.0.0.1:' + server.address().port;
  const calls = { link: 0 };
  const pushed = [];
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route(/^https?:/, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.hostname === 'identitytoolkit.googleapis.com') return route.fulfill({ json: { idToken: 'ficticio' } });
    if (url.origin !== origin) return route.abort();
    if (!url.pathname.startsWith('/api/')) return route.continue();
    if (url.pathname === '/api/v1/link') {
      calls.link += 1;
      return route.fulfill({ json: { deviceId: '00000000-0000-4000-8000-000000000374', deviceCode: 'D7', uid: 'socia', credential: 'ficticia', epoch: 'e1', folioHighWater: 0, protocolVersion: 3 } });
    }
    if (url.pathname === '/api/v1/push') {
      const ops = request.postDataJSON().ops ?? [];
      pushed.push(...ops);
      // Every change is taken once; the server answers a repeated id as a duplicate (applied_ops).
      return route.fulfill({ json: { epoch: 'e1', results: ops.map((op) => ({ opId: op.opId, status: 'applied', record: { entity: op.entity, id: op.entityId, revision: 1, lastOpId: op.opId, updatedBy: 'D7', seq: 3, deleted: false, fields: { ...author, ...op.fields } } })) } });
    }
    const cursor = Number(url.searchParams.get('cursor'));
    const records = cursor >= 2 ? [] : [{ entity: 'client', id: 'clienta-374', revision: 2, lastOpId: null, updatedBy: 'D0', seq: 2, deleted: false,
      fields: { ...author, name: 'Alma Ficticia', phone: '+523510000374', channel: 'whatsapp' } }];
    return route.fulfill({ json: { records, nextCursor: Math.max(cursor, 2), hasMore: false, folioHighWater: 0, epoch: 'e1', capabilities: [] } });
  });
  const button = (name) => page.getByRole('button', { name, exact: true }).filter({ visible: true });
  const field = (name) => page.getByRole('textbox', { name, exact: true }).filter({ visible: true });
  const tab = (name) => page.getByRole('tab', { name }).filter({ visible: true }).click();
  const capture = async (name) => {
    if (!captureDir) return;
    await mkdir(captureDir, { recursive: true });
    await page.screenshot({ path: join(captureDir, name + '.png') });
  };
  const tryToEnter = async () => {
    await tab('Ajustes');
    await page.getByRole('button', { name: /^Cuenta/ }).filter({ visible: true }).click();
    await field('Correo de tu cuenta').fill('socia@ejemplo.test');
    await field('Contraseña').fill('ficticia');
    await button('Entrar con mi cuenta').click();
  };

  await page.goto(origin);
  await skipWelcome(page);
  await tab('Clientes');
  await button('Agregar clienta').click();
  await field('Nombre').fill('Rosa Sin Cuenta');
  await button('Guardar clienta').click();
  await page.getByText('Rosa Sin Cuenta').first().waitFor();

  await t.test('«Llevarlo a mi cuenta» entra y lleva la clienta una sola vez, como el teléfono nuevo', async () => {
    await tryToEnter();
    await button('Llevarlo a mi cuenta').waitFor();
    assert.equal(calls.link, 0);
    await page.waitForTimeout(600);
    await capture('p43-real-ventana-360');
    await button('Llevarlo a mi cuenta').click();
    await page.getByRole('button', { name: /^Guardado y avisos.*Todo guardado/s }).filter({ visible: true }).waitFor();
    assert.equal(calls.link, 1);
    const rosa = pushed.filter((op) => op.entity === 'client' && op.fields?.name === 'Rosa Sin Cuenta');
    assert.equal(rosa.length, 1, 'la clienta viaja una sola vez');
    assert.equal(rosa[0].deviceId, '00000000-0000-4000-8000-000000000374');
    assert.ok(pushed.every((op) => op.deviceId !== 'local'), 'nada viaja como el teléfono sin cuenta');
    await tab('Clientes');
    await page.getByText('Alma Ficticia').first().waitFor();
    await page.getByText('Rosa Sin Cuenta').first().waitFor();
    await capture('p43-real-dentro-360');
  });

  assert.deepEqual(errors, []);
});
