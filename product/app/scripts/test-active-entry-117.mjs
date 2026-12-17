import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { serveRouteFixture } from './web-route-fixture.mjs';

const EMAIL = 'one@example.test';
const PASSWORD = 'leg117';
const ID_TOKEN = [
  Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url'),
  Buffer.from(JSON.stringify({ sub: 'test-person', email: EMAIL })).toString('base64url'),
  'synthetic-signature',
].join('.');
const json = value => ({ contentType: 'application/json', body: JSON.stringify(value) });

test('active entry 117', { timeout: 70000 }, async () => {
  const server = await serveRouteFixture(resolve(process.env.MACA_ENTRY_DIST));
  let guestServer;
  let browser;
  try {
    guestServer = process.env.MACA_ENTRY_GUEST_DIST ? await serveRouteFixture(resolve(process.env.MACA_ENTRY_GUEST_DIST)) : undefined;
    const origin = `http://127.0.0.1:${server.address().port}`;
    const guestOrigin = guestServer ? `http://127.0.0.1:${guestServer.address().port}` : undefined;
    const mod = await import(pathToFileURL(process.env.MACA_PLAYWRIGHT_MODULE).href);
    const chromium = mod.chromium ?? mod.default?.chromium ?? mod.default;
    browser = await chromium.launch({ channel: 'msedge', headless: true, timeout: 12000 });
    const context = await browser.newContext({ viewport: { width: 360, height: 800 }, serviceWorkers: 'block' });
    context.setDefaultTimeout(7000);
    context.setDefaultNavigationTimeout(7000);

    let signIns = 0, links = 0, pulls = 0, unexpected = 0, linked = false, resolvePull, rejectPull, firstPullTimer, firstPullDone = false;
    let usingGuest = Boolean(guestOrigin);
    const firstPull = new Promise((resolve, reject) => {
      rejectPull = reject;
      resolvePull = value => { firstPullDone = true; clearTimeout(firstPullTimer); resolve(value); };
    });
    firstPull.catch(() => {});
    const pageErrors = [];
    const cors = {
      'access-control-allow-origin': origin,
      'access-control-allow-methods': 'POST',
      'access-control-allow-headers': 'content-type',
    };
    const abortUnexpected = route => { unexpected += 1; return route.abort(); };

    await context.route('**/*', async route => {
      const req = route.request(), url = new URL(req.url()), method = req.method();
      if (url.origin === 'https://identitytoolkit.googleapis.com' && url.pathname === '/v1/accounts:signInWithPassword') {
        if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
        if (method === 'POST') {
          signIns += 1;
          return route.fulfill({ status: 200, headers: cors, ...json({ idToken: ID_TOKEN }) });
        }
        return abortUnexpected(route);
      }
      if (url.origin !== origin) return abortUnexpected(route);
      if (url.pathname.startsWith('/api/')) {
        if (method === 'POST' && url.pathname === '/api/v1/link') {
          links += 1;
          let body;
          try { body = req.postDataJSON(); } catch { return abortUnexpected(route); }
          if (body?.idToken !== ID_TOKEN || Object.hasOwn(body, 'password')) return abortUnexpected(route);
          if (links === 1) return route.fulfill({ status: 403, ...json({ error: 'not_allowed', account: 'pending' }) });
          if (links === 2) {
            linked = true;
            return route.fulfill({ status: 200, ...json({
              deviceId: 'sample-device', deviceCode: 'AA', uid: 'test-person', credential: 'sample-session',
              epoch: 'sample-epoch', folioHighWater: 0, protocolVersion: 1,
            }) });
          }
          return abortUnexpected(route);
        }
        if (method === 'GET' && (url.pathname === '/api/v1/pull' || url.pathname === '/api/v1/account')) {
          if (url.pathname === '/api/v1/pull') pulls += 1;
          if (!linked || req.headers().authorization !== 'Device sample-session') return abortUnexpected(route);
          if (url.pathname === '/api/v1/account') {
            return route.fulfill({ status: 200, ...json({ uid: 'test-person', name: 'Sample', role: 'colaboradora', permissions: [] }) });
          }
          await route.fulfill({ status: 200, ...json({ records: [], epoch: 'sample-epoch', nextCursor: 0, hasMore: false, folioHighWater: 0 }) });
          if (pulls === 1) resolvePull();
          return;
        }
        return abortUnexpected(route);
      }
      if (usingGuest) {
        const requestUrl = new URL(route.request().url());
        if (!guestOrigin || requestUrl.origin !== origin) return abortUnexpected(route);
        const response = await route.fetch({ url: `${guestOrigin}${requestUrl.pathname}${requestUrl.search}`, maxRedirects: 0 });
        return route.fulfill({ response });
      }
      return route.continue();
    });

    const page = await context.newPage();
    page.on('pageerror', () => pageErrors.push('pageerror'));
    await page.goto(`${origin}/`);
    if (guestOrigin) {
      await page.getByRole('button', { name: 'Seguir sin cuenta', exact: true }).filter({ visible: true }).click();
      await page.getByRole('tab', { name: 'Clientas' }).filter({ visible: true }).click();
      await page.getByRole('button', { name: 'Agregar clienta', exact: true }).filter({ visible: true }).click();
      await page.getByRole('textbox', { name: 'Nombre', exact: true }).filter({ visible: true }).fill('Prueba Apartada');
      await page.getByRole('button', { name: 'Guardar', exact: true }).filter({ visible: true }).click();
      await page.getByText('Prueba Apartada', { exact: true }).filter({ visible: true }).first().waitFor({ state: 'visible' });
      usingGuest = false;
      await page.reload();
      await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).filter({ visible: true }).waitFor({ state: 'visible' });
      assert.equal(await page.getByRole('tab').filter({ visible: true }).count(), 0);
      assert.equal(await page.getByRole('button', { name: 'Seguir sin cuenta', exact: true }).filter({ visible: true }).count(), 0);
    }
    if (!firstPullDone) firstPullTimer = setTimeout(() => rejectPull(new Error('first pull timed out')), 7000);
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).filter({ visible: true }).click();
    await page.getByLabel('Correo', { exact: true }).fill(EMAIL);
    await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    const pending = 'Tu cuenta todavía espera a que una administradora la apruebe.';
    const alert = page.getByRole('alert').filter({ hasText: pending });
    await alert.waitFor({ state: 'visible' });
    assert.ok((await alert.innerText()).includes(pending));
    assert.notEqual(await page.getByLabel('Contraseña', { exact: true }).getAttribute('aria-invalid'), 'true');
    assert.equal(await page.getByRole('tab').count(), 0);
    assert.equal(pulls, 0);

    await page.getByLabel('Correo', { exact: true }).fill(EMAIL);
    await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
    const button = await page.getByRole('button', { name: 'Entrar', exact: true }).elementHandle();
    assert.ok(button);
    const pullSeen = firstPull;
    await button.evaluate(element => { element.click(); element.click(); });
    await page.getByRole('tab').first().waitFor({ state: 'visible' });
    await pullSeen;

    await page.reload();
    await page.getByRole('tab').first().waitFor({ state: 'visible' });
    if (guestOrigin) {
      await page.getByRole('tab', { name: 'Clientas' }).filter({ visible: true }).click();
      assert.equal(await page.getByText('Prueba Apartada', { exact: true }).filter({ visible: true }).count(), 0);
      await page.getByRole('tab', { name: 'Hoy' }).filter({ visible: true }).click();
      await page.getByRole('button', { name: 'Ajustes', exact: true }).filter({ visible: true }).click();
      await page.getByRole('button', { name: /^Cuenta/ }).filter({ visible: true }).click();
      await page.getByText('Cerrar sesión', { exact: true }).filter({ visible: true }).click();
      const dialog = page.getByRole('dialog').filter({ visible: true });
      await dialog.getByRole('button', { name: 'Cerrar sesión', exact: true }).filter({ visible: true }).click();
      await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).filter({ visible: true }).waitFor({ state: 'visible' });
      assert.equal(await page.getByRole('tab').filter({ visible: true }).count(), 0);
      usingGuest = true;
      await page.reload();
      const guestButton = page.getByRole('button', { name: 'Seguir sin cuenta', exact: true }).filter({ visible: true });
      const tabs = page.getByRole('tab').filter({ visible: true });
      await guestButton.or(tabs.first()).waitFor({ state: 'visible' });
      if (await guestButton.isVisible()) await guestButton.click();
      await tabs.first().waitFor({ state: 'visible' });
      await page.getByRole('tab', { name: 'Clientas' }).filter({ visible: true }).click();
      await page.getByText('Prueba Apartada', { exact: true }).filter({ visible: true }).first().waitFor({ state: 'visible' });
    }
    assert.equal(signIns, 2);
    assert.equal(links, 2);
    assert.equal(unexpected, 0);
    assert.deepEqual(pageErrors, []);
  } finally {
    await browser?.close();
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    if (guestServer) await new Promise((resolve, reject) => guestServer.close(error => error ? reject(error) : resolve()));
  }
});
