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
const author_ = { createdBy: 'socia', createdAt: '2024-01-10T00:00:00.000Z' };
const DEVICE = '00000000-0000-4000-8000-000000000374';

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
  const seen = new Set();
  let refuse = true;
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
      // Like the Worker (sync.ts): a client, quote, order or payment is taken only from the account's own uid, and from
      // this device; refuse switches every answer to a refusal, to prove that a refused batch erases nothing.
      const results = ops.map((op) => {
        const author = op.entity === 'payment' || ['client', 'quote', 'order'].includes(op.entity) && op.kind === 'create' ? op.fields?.createdBy : 'socia';
        const problem = refuse ? 'sin_permiso' : op.deviceId !== DEVICE ? 'device_mismatch' : author !== 'socia' ? 'bad_fields:createdBy:autor' : null;
        if (problem) return { opId: op.opId, status: 'invalid', record: null, reason: problem };
        if (!seen.has(op.opId)) pushed.push(op);
        const status = seen.has(op.opId) ? 'duplicate' : 'applied';
        seen.add(op.opId);
        return { opId: op.opId, status, record: { entity: op.entity, id: op.entityId, revision: 1, lastOpId: op.opId, updatedBy: 'D7', seq: 3, deleted: false, fields: { ...author_, ...op.fields } } };
      });
      return route.fulfill({ json: { epoch: 'e1', results } });
    }
    const cursor = Number(url.searchParams.get('cursor'));
    const records = cursor >= 2 ? [] : [{ entity: 'client', id: 'clienta-374', revision: 2, lastOpId: null, updatedBy: 'D0', seq: 2, deleted: false,
      fields: { ...author_, name: 'Alma Ficticia', phone: '+523510000374', channel: 'whatsapp' } }];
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

  await t.test('la ventana: la pregunta arriba, «Seguir sin cuenta» junto al pulgar, tres opciones de 48 px también al 200 %', async () => {
    await tryToEnter();
    await page.getByRole('dialog', { name: '¿Qué hago con lo hecho sin cuenta? En este teléfono: 1 clienta.' }).waitFor();
    assert.equal(calls.link, 0);
    const boxes = [];
    for (const name of ['Seguir sin cuenta', 'Llevarlo a mi cuenta', 'Borrar de este teléfono y entrar']) boxes.push(await button(name).boundingBox());
    assert.ok(boxes[0].y < boxes[1].y && boxes[1].y < boxes[2].y, 'Seguir, Llevarlo, Borrar');
    for (const box of boxes) assert.ok(box.height >= 48, `objetivo de ${box.height} px`);
    await page.waitForTimeout(600);
    await capture('p43-real-ventana-360');
    await page.keyboard.press('Escape');
    await button('Seguir sin cuenta').waitFor({ state: 'detached' });
    await setTextSize(page, 200);
    await button('Entrar con mi cuenta').scrollIntoViewIfNeeded();
    await button('Entrar con mi cuenta').click();
    // #381 (P-42): the window fits inside the screen or scrolls; each choice is reached whole and measures 48 px.
    const dialog = await page.getByRole('dialog').filter({ visible: true }).last().boundingBox();
    assert.ok(dialog.y >= 0 && dialog.y + dialog.height <= 800, `la ventana cabe (${dialog.y} + ${dialog.height})`);
    await page.getByText('Pasa a tu cuenta: 1 clienta.', { exact: false }).first().waitFor();
    // Revisión 2 de #384: whichever way the window opens, «Seguir sin cuenta» is the choice next to the button.
    const enterBox = await page.getByRole('button', { name: 'Entrar con mi cuenta' }).first().boundingBox();
    const near = async (name) => { const box = await button(name).boundingBox(); return Math.abs(box.y + box.height / 2 - (enterBox.y + enterBox.height / 2)); };
    assert.ok(await near('Seguir sin cuenta') < await near('Borrar de este teléfono y entrar'), 'Seguir sin cuenta queda del lado del botón');
    for (const name of ['Seguir sin cuenta', 'Llevarlo a mi cuenta', 'Borrar de este teléfono y entrar']) {
      await button(name).scrollIntoViewIfNeeded();
      const box = await button(name).boundingBox();
      assert.ok(box.height >= 48 && box.y >= 0 && box.y + box.height <= 800, `${name} al 200 %: ${box.y} + ${box.height}`);
    }
    await page.waitForTimeout(600);
    await capture('p43-real-ventana-360-200');
    await page.keyboard.press('Escape');
    await setTextSize(page, 100);
  });

  await t.test('un lote rechazado no borra nada: la clienta sigue en el teléfono', async () => {
    await button('Entrar con mi cuenta').click();
    await button('Llevarlo a mi cuenta').click();
    await page.getByText('No pude llevar un cambio a tu cuenta. No se borró nada: sigue en este teléfono.').first().waitFor();
    assert.equal(pushed.length, 0);
    await tab('Clientes');
    await page.getByText('Rosa Sin Cuenta').first().waitFor();
    assert.equal(await page.getByText('Alma Ficticia').count(), 0);
    refuse = false;
  });

  await t.test('«Llevarlo a mi cuenta» entra y lleva la clienta una sola vez, como el teléfono nuevo', async () => {
    await tryToEnter();
    await button('Llevarlo a mi cuenta').click();
    await page.getByRole('button', { name: /^Guardado y avisos.*Todo guardado/s }).filter({ visible: true }).waitFor();
    // The refused try linked once too: the Worker gives the same device back to the same install.
    assert.equal(calls.link, 2);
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
