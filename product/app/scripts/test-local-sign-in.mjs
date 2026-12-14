// P-40 (#374) in Edge: a florist uses MACA without an account, saves a client, and then signs in. Before anything is
// erased the house window born from «Entrar con mi cuenta» names what goes; «Seguir sin cuenta» keeps it, and only
// «Borrar de este teléfono y entrar» links. A fictitious server answers in page.route; fictitious data only (D-031).
// Run: node --test scripts/test-local-sign-in.mjs. MACA_PLAYWRIGHT_MODULE, MACA_TAPS_WEB (an exported web folder built
// with EXPO_PUBLIC_FIREBASE_API_KEY=ficticia) and MACA_LOCAL_SIGN_IN_CAPTURES (folder for the 360 × 800 captures).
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
const captureDir = process.env.MACA_LOCAL_SIGN_IN_CAPTURES;
const app = resolve(import.meta.dirname, '..');
const author = { createdBy: 'socia', createdAt: '2024-01-10T00:00:00.000Z' };

test('P-40: entrar con cuenta no borra lo hecho sin cuenta sin preguntar', { timeout: 600000 }, async (t) => {
  const folder = await mkdtemp(join(await realpath(tmpdir()), 'maca-local-sign-in-'));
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
    if (url.pathname === '/api/v1/push') return route.fulfill({ json: { results: [] } });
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
  const toSignIn = async () => {
    await tab('Ajustes');
    await page.getByRole('button', { name: /^Cuenta/ }).filter({ visible: true }).click();
    await field('Correo de tu cuenta').fill('socia@ejemplo.test');
    await field('Contraseña').fill('ficticia');
  };
  const tryToEnter = async () => {
    await toSignIn();
    await button('Entrar con mi cuenta').click();
  };

  await page.goto(origin);
  await skipWelcome(page);
  await tab('Clientes');
  await button('Agregar clienta').click();
  await field('Nombre').fill('Rosa Sin Cuenta');
  await button('Guardar clienta').click();
  await page.getByText('Rosa Sin Cuenta').first().waitFor();

  await t.test('la ventana nombra lo que se borra y no vincula nada', async () => {
    await tryToEnter();
    const window = page.getByRole('dialog', { name: '¿Qué hago con lo hecho sin cuenta? En este teléfono: 1 clienta.' });
    await window.waitFor();
    await button('Seguir sin cuenta').waitFor();
    await button('Borrar de este teléfono y entrar').waitFor();
    assert.equal(calls.link, 0);
    // Ronda 2: what goes is a visible line (Gemini M-1), the help line names it without «cambio» (M-2).
    // P-43: «Llevarlo a mi cuenta» comes first; with only a client nothing stays out, so the line just names it.
    await button('Llevarlo a mi cuenta').waitFor();
    await window.getByText('Pasa a tu cuenta: 1 clienta.', { exact: false }).waitFor();
    await page.getByText('En este teléfono, sin cuenta: 1 clienta.').first().waitFor();
    // M-3: the window opens below the button, so the choice nearest the thumb keeps her work.
    const enter = await page.getByRole('button', { name: 'Entrar con mi cuenta' }).first().boundingBox();
    const stay = await button('Seguir sin cuenta').boundingBox();
    const erase = await button('Borrar de este teléfono y entrar').boundingBox();
    assert.ok(stay.y > enter.y && erase.y > stay.y, 'Seguir sin cuenta queda entre el botón y la opción que borra');
    await page.waitForTimeout(600);
    await capture('p40-real-ventana-360');
    // At 200 % the window opens again from the button, as it would for her with large text.
    await page.keyboard.press('Escape');
    await button('Seguir sin cuenta').waitFor({ state: 'detached' });
    await setTextSize(page, 200);
    await button('Entrar con mi cuenta').scrollIntoViewIfNeeded();
    await button('Entrar con mi cuenta').click();
    await button('Seguir sin cuenta').waitFor();
    await page.waitForTimeout(600);
    await capture('p40-real-ventana-360-200');
    // The copy raised over the veil sits exactly on the original button (1 px), not offset from it.
    const pair = await page.evaluate(() => [...document.querySelectorAll('[role=button]')]
      .filter((node) => node.textContent?.trim() === 'Entrar con mi cuenta')
      .map((node) => { const rect = node.getBoundingClientRect(); return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }; }));
    assert.equal(pair.length, 2, 'el botón y su copia elevada sobre el velo');
    for (const key of ['x', 'y', 'width', 'height']) assert.ok(Math.abs(pair[0][key] - pair[1][key]) <= 1, `la copia elevada coincide con el botón en ${key}: ${JSON.stringify(pair)}`);
    // The re-measure never takes the focus back: Tab to the second answer, wait past every re-measure, and it stays there.
    const focused = () => page.evaluate(() => document.activeElement?.textContent?.trim() ?? '');
    for (let tries = 0; tries < 5 && (await focused()) !== 'Borrar de este teléfono y entrar'; tries += 1) await page.keyboard.press('Tab');
    assert.equal(await focused(), 'Borrar de este teléfono y entrar', 'el foco llega a la segunda opción');
    await page.waitForTimeout(700);
    assert.equal(await focused(), 'Borrar de este teléfono y entrar', 'la remedición no mueve el foco');
    // A re-measure that really moves the control (the screen behind scrolls) must not take the focus either.
    const moved = await page.evaluate(() => {
      const node = [...document.querySelectorAll('[role=button]')].find((n) => n.textContent?.trim() === 'Entrar con mi cuenta');
      for (let up = node?.parentElement; up; up = up.parentElement) {
        if (up.scrollHeight > up.clientHeight + 8) {
          const before = node.getBoundingClientRect().y;
          up.scrollTop += up.scrollTop > 8 ? -6 : 6;
          return Math.abs(node.getBoundingClientRect().y - before);
        }
      }
      return 0;
    });
    assert.ok(moved >= 1, `la pantalla de atrás se movió (${moved})`);
    await page.waitForTimeout(400);
    assert.equal(await focused(), 'Borrar de este teléfono y entrar', 'remedir tras un desplazamiento no mueve el foco');
    // #381: on the web the house window learns the 200 % scale from 1 rem; it fits inside the screen or scrolls, so no
    // answer is cut at the bottom.
    await page.getByText('Pasa a tu cuenta: 1 clienta.', { exact: false }).first().waitFor();
    const dialog = await page.getByRole('dialog').filter({ visible: true }).last().boundingBox();
    assert.ok(dialog.y >= 0 && dialog.y + dialog.height <= 800, `la ventana cabe en la pantalla (${dialog.y} + ${dialog.height})`);
    const last = button('Borrar de este teléfono y entrar');
    await last.scrollIntoViewIfNeeded();
    const lastBox = await last.boundingBox();
    assert.ok(lastBox.y + lastBox.height <= 800, 'la opción que borra se alcanza dentro de la pantalla');
    await page.keyboard.press('Escape');
    await setTextSize(page, 100);
    await button('Entrar con mi cuenta').click();
    await window.waitFor();
  });

  await t.test('«Seguir sin cuenta» deja todo como estaba', async () => {
    await button('Seguir sin cuenta').click();
    await button('Borrar de este teléfono y entrar').waitFor({ state: 'detached' });
    assert.equal(calls.link, 0);
    await tab('Clientes');
    await page.getByText('Rosa Sin Cuenta').first().waitFor();
  });

  await t.test('#381: a 360 × 300 (teléfono acostado) con el botón pegado arriba, la ventana cabe y su última opción se alcanza', async () => {
    await page.setViewportSize({ width: 360, height: 300 });
    await setTextSize(page, 200);
    await toSignIn();
    const enter = button('Entrar con mi cuenta');
    await enter.evaluate((node) => node.scrollIntoView({ block: 'start' }));
    const anchor = await enter.evaluate((node) => node.getBoundingClientRect().top);
    assert.ok(anchor < 60, `el botón queda pegado arriba (${anchor})`);
    await enter.click();
    await button('Seguir sin cuenta').waitFor();
    await page.waitForTimeout(600);
    const box = await page.getByRole('dialog').filter({ visible: true }).last()
      .evaluate((node) => { const rect = node.getBoundingClientRect(); return { top: rect.top, bottom: rect.bottom }; });
    assert.ok(box.top >= 0 && box.bottom <= 300, `la ventana queda dentro de la pantalla (${box.top}–${box.bottom})`);
    const last = button('Borrar de este teléfono y entrar');
    await last.scrollIntoViewIfNeeded();
    const reach = await last.evaluate((node) => {
      const rect = node.getBoundingClientRect();
      const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      return { top: rect.top, bottom: rect.bottom, hit: node.contains(hit) };
    });
    assert.ok(reach.top >= 0 && reach.bottom <= 300 && reach.hit, `la opción que borra se alcanza con scroll (${reach.top}–${reach.bottom})`);
    await capture('p381-ventana-360x300-200');
    await page.keyboard.press('Escape');
    await button('Seguir sin cuenta').waitFor({ state: 'detached' });
    assert.equal(calls.link, 0);
    await setTextSize(page, 100);
    await page.setViewportSize({ width: 360, height: 800 });
    await tab('Clientes');
  });

  await t.test('«Borrar de este teléfono y entrar» entra y trae lo de la cuenta', async () => {
    await tryToEnter();
    await button('Borrar de este teléfono y entrar').click();
    await page.getByRole('button', { name: /^Guardado y avisos.*Todo guardado/s }).filter({ visible: true }).waitFor();
    assert.equal(calls.link, 1);
    await tab('Clientes');
    await page.getByText('Alma Ficticia').first().waitFor();
    assert.equal(await page.getByText('Rosa Sin Cuenta').count(), 0);
    await capture('p40-real-dentro-360');
  });

  assert.deepEqual(errors, []);
});
