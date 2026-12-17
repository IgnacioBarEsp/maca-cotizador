import test from 'node:test';
import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { mkdir, stat } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { serveRouteFixture } from './web-route-fixture.mjs';

const SYNTH_EMAIL = 'usuario@example.test';
const SYNTH_PASSWORD = 'Synthetic117';
const SYNTH_NAME = 'Persona Sintetica';
const CORS_PREFLIGHT_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
};
const JSON_HEADERS = {
  'content-type': 'application/json',
  'access-control-allow-origin': '*',
};
const PASSWORD_KEY_IN_RAW = /(?:password|passwd|contrasena|contraseña|clave)["']?\s*[:=]/i;

assert.equal(SYNTH_PASSWORD.length, 12);
assert.ok(process.env.MACA_ENTRY_DIST, 'MACA_ENTRY_DIST is required');
assert.ok(process.env.MACA_PLAYWRIGHT_MODULE, 'MACA_PLAYWRIGHT_MODULE is required');

const isDirectory = async (path) => {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
};

const closeServer = async (server) => {
  if (!server) return;
  await new Promise((done) => {
    let settled = false;
    const finish = () => {
      if (!settled) {
        settled = true;
        done();
      }
    };
    try {
      if (typeof server.close !== 'function') {
        finish();
        return;
      }
      server.close(() => finish());
      if (typeof server.closeAllConnections === 'function') {
        server.closeAllConnections();
      }
    } catch {
      finish();
    }
  });
};

const originOf = (server) => `http://127.0.0.1:${server.address().port}`;

const abortRoute = async (route) => {
  try {
    await route.abort('blockedbyclient');
  } catch {}
};

const hasPasswordMaterial = (value) => {
  if (typeof value === 'string') return value.includes(SYNTH_PASSWORD);
  if (Array.isArray(value)) return value.some(hasPasswordMaterial);
  if (value && typeof value === 'object') {
    return Object.entries(value).some(
      ([key, entry]) =>
        /password|passwd|contrasena|contraseña|clave/i.test(key) ||
        hasPasswordMaterial(entry),
    );
  }
  return false;
};

const entryDistPath = resolve(process.env.MACA_ENTRY_DIST);
assert.ok(await isDirectory(entryDistPath), 'MACA_ENTRY_DIST must be an existing directory');

const { chromium } = await import(pathToFileURL(process.env.MACA_PLAYWRIGHT_MODULE).href);

const button = (page, name) => page.getByRole('button', { name, exact: true });
const heading = (page, name) => page.getByRole('heading', { name, exact: true });
const field = (page, name) => page.getByLabel(name, { exact: true });

const assertRestrictedGate = async (page) => {
  await heading(page, 'Tu taller').waitFor({ state: 'visible' });
  await button(page, 'Iniciar sesión').waitFor({ state: 'visible' });

  const text = await page.locator('body').innerText();
  assert.ok(text.includes('Con tu cuenta puedes entrar desde otros dispositivos.'));
  assert.ok(!text.includes('Seguir sin cuenta'));
  assert.ok(!/simulaci[oó]n|simulation/i.test(text));
  assert.equal(await button(page, 'Seguir sin cuenta').count(), 0);
  assert.equal(await page.getByRole('tab').count(), 0);
  assert.equal(
    await page.getByRole('toolbar', { name: /simulaci[oó]n|simulation/i }).count(),
    0,
  );
};

const assertNoAppAccess = async (page) => {
  const text = await page.locator('body').innerText();
  assert.ok(!text.includes('Seguir sin cuenta'));
  assert.ok(!/simulaci[oó]n|simulation/i.test(text));
  assert.equal(await page.getByRole('tab').count(), 0);
  assert.equal(
    await page.getByRole('toolbar', { name: /simulaci[oó]n|simulation/i }).count(),
    0,
  );
};

const legacyMode = process.env.MACA_ENTRY_LEGACY === '1';
const guestMode = process.env.MACA_ENTRY_GUEST === '1';

test('connected entry 117', { timeout: 45_000 }, async () => {
  let entryServer;
  let restrictedServer;
  let browser;

  const connectedDir = process.env.MACA_CONNECTED_DIR
    ? resolve(process.env.MACA_CONNECTED_DIR)
    : null;
  if (connectedDir) {
    await mkdir(connectedDir, { recursive: true });
  }

  try {
    entryServer = await serveRouteFixture(resolve(process.env.MACA_ENTRY_DIST));
    const entryOrigin = originOf(entryServer);
    const baseOrigin = entryOrigin;
    let assetSourceOrigin = null;
    let swappedAssets = 0;
    let accountRequestChecked = false;
    let accountRequestSentPassword = false;

    const counts = {
      signIn: 0,
      signUp: 0,
      reset: 0,
      request: 0,
      preflight: 0,
      blocked: 0,
    };
    const violations = [];
    const pageErrors = [];
    const consoleProblems = [];
    let expected400ConsoleErrors = 0;

    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const context = await browser.newContext({
      viewport: { width: 360, height: 800 },
      serviceWorkers: 'block',
    });
    context.setDefaultTimeout(10_000);
    context.setDefaultNavigationTimeout(10_000);

    await context.route('**/*', async (route) => {
      try {
        const request = route.request();
        const method = request.method();
        const url = new URL(request.url());

        if (url.origin === 'https://identitytoolkit.googleapis.com') {
          const endpoint = url.pathname;
          const known =
            endpoint === '/v1/accounts:signInWithPassword' ||
            endpoint === '/v1/accounts:signUp' ||
            endpoint === '/v1/accounts:sendOobCode';

          if (!known) {
            counts.blocked += 1;
            violations.push('unexpected-auth-endpoint');
            await abortRoute(route);
            return;
          }

          if (method === 'OPTIONS') {
            counts.preflight += 1;
            await route.fulfill({
              status: 204,
              headers: CORS_PREFLIGHT_HEADERS,
            });
            return;
          }

          if (method !== 'POST') {
            counts.blocked += 1;
            violations.push('unexpected-auth-method');
            await abortRoute(route);
            return;
          }

          if (endpoint === '/v1/accounts:signInWithPassword') {
            counts.signIn += 1;
            await route.fulfill({
              status: 400,
              headers: JSON_HEADERS,
              body: JSON.stringify({
                error: { message: 'INVALID_LOGIN_CREDENTIALS' },
              }),
            });
            return;
          }

          if (endpoint === '/v1/accounts:signUp') {
            counts.signUp += 1;
            await route.fulfill({
              status: 200,
              headers: JSON_HEADERS,
              body: JSON.stringify({ idToken: 'synthetic-proof' }),
            });
            return;
          }

          counts.reset += 1;
          await route.fulfill({
            status: 200,
            headers: JSON_HEADERS,
            body: JSON.stringify({}),
          });
          return;
        }

        if (url.origin === baseOrigin) {
          if (url.pathname === '/api/v1/accounts/request') {
            if (method !== 'POST') {
              counts.blocked += 1;
              violations.push('unexpected-request-method');
              await abortRoute(route);
              return;
            }

            counts.request += 1;
            const raw = request.postData() ?? '';
            let payload = raw;
            try {
              payload = JSON.parse(raw);
            } catch {}
            const query = Object.fromEntries(url.searchParams.entries());

            accountRequestChecked = true;
            if (
              hasPasswordMaterial(payload) ||
              hasPasswordMaterial(query) ||
              raw.includes(SYNTH_PASSWORD) ||
              PASSWORD_KEY_IN_RAW.test(raw)
            ) {
              accountRequestSentPassword = true;
              violations.push('request-contained-password');
            }

            await route.fulfill({
              status: 200,
              headers: JSON_HEADERS,
              body: JSON.stringify({ status: 'pendiente' }),
            });
            return;
          }

          if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
            counts.blocked += 1;
            violations.push('unexpected-api-route');
            await abortRoute(route);
            return;
          }

          if (assetSourceOrigin) {
            const response = await route.fetch({
              url: `${assetSourceOrigin}${url.pathname}${url.search}`,
              maxRedirects: 0,
            });
            await route.fulfill({ response });
            swappedAssets += 1;
            return;
          }

          await route.continue();
          return;
        }

        counts.blocked += 1;
        violations.push('unexpected-external-route');
        await abortRoute(route);
      } catch {
        counts.blocked += 1;
        violations.push('route-handler-error');
        await abortRoute(route);
      }
    });

    const page = await context.newPage();

    page.on('pageerror', () => {
      pageErrors.push('pageerror');
    });

    page.on('console', (message) => {
      const type = message.type();
      if (type !== 'error' && type !== 'warning') return;

      const text = message.text();
      if (type === 'warning' && text === 'Service Worker registration blocked by Playwright') return;
      if (type === 'error' && text.includes('status of 400') && message.location().url.split('?')[0] === 'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword' && expected400ConsoleErrors < counts.signIn) {
        expected400ConsoleErrors += 1;
        return;
      }

      consoleProblems.push(type);
    });

    const visibleTextInputsEmpty = async () => {
      const inputs = page.locator('input:visible, textarea:visible');
      const count = await inputs.count();

      for (let i = 0; i < count; i += 1) {
        const input = inputs.nth(i);
        const type = (await input.getAttribute('type')) ?? 'text';
        if (
          ['checkbox', 'radio', 'hidden', 'submit', 'button', 'file'].includes(
            type,
          )
        ) {
          continue;
        }
        if ((await input.inputValue()) !== '') return false;
      }

      return true;
    };

    const shotEmpty = async (name) => {
      if (!connectedDir) return;
      if (!(await visibleTextInputsEmpty())) return;
      await page.screenshot({
        path: join(connectedDir, name),
        fullPage: true,
      });
    };

    const assertClean = () => {
      assert.equal(counts.blocked, 0);
      assert.ok(expected400ConsoleErrors <= counts.signIn);
      assert.deepEqual(violations, []);
      assert.deepEqual(pageErrors, []);
      assert.deepEqual(consoleProblems, []);
    };

    await page.goto(entryOrigin, { waitUntil: 'domcontentloaded' });

    if (legacyMode) {
      await page
        .getByText('Bienvenida a MACA', { exact: true })
        .first()
        .waitFor({ state: 'visible' });
      await page.waitForLoadState('networkidle');

      assert.equal(counts.signIn, 0);
      assert.equal(counts.signUp, 0);
      assert.equal(counts.reset, 0);
      assert.equal(counts.request, 0);
      assert.equal(counts.preflight, 0);
      assertClean();
      return;
    }

    if (guestMode) {
      await button(page, 'Seguir sin cuenta').click();
      await button(page, 'Seguir sin cuenta').waitFor({ state: 'hidden' });
      await page.getByRole('tab').first().waitFor({ state: 'visible' });
      assert.ok(!(await page.locator('body').innerText()).includes('Seguir sin cuenta'));

      if (process.env.MACA_RESTRICTED_DIST) {
        const restrictedDir = resolve(process.env.MACA_RESTRICTED_DIST);
        assert.ok(
          await isDirectory(restrictedDir),
          'MACA_RESTRICTED_DIST must be an existing directory',
        );

        restrictedServer = await serveRouteFixture(restrictedDir);
        assetSourceOrigin = originOf(restrictedServer);

        await page.reload({ waitUntil: 'domcontentloaded' });
        await assertRestrictedGate(page);
        await page.waitForLoadState('networkidle');
        assert.ok(swappedAssets > 0, 'restricted assets must be served via route.fetch');
      }

      assert.equal(counts.signIn, 0);
      assert.equal(counts.signUp, 0);
      assert.equal(counts.reset, 0);
      assert.equal(counts.request, 0);
      assert.equal(counts.preflight, 0);
      assertClean();
      return;
    }

    await assertRestrictedGate(page);
    await shotEmpty('welcome-empty.png');
    await button(page, 'Iniciar sesión').click();
    await field(page, 'Correo').waitFor({ state: 'visible' });
    await field(page, 'Contraseña').waitFor({ state: 'visible' });
    assert.equal(await field(page, 'Correo').count(), 1);
    assert.equal(await field(page, 'Contraseña').count(), 1);
    assert.equal(await field(page, 'Correo').getAttribute('autocomplete'), 'email');
    assert.equal(await field(page, 'Contraseña').getAttribute('autocomplete'), 'current-password');
    assert.ok(
      !(await page.locator('body').innerText()).includes('Ver el catálogo del taller'),
    );

    await shotEmpty('login-empty.png');

    await field(page, 'Correo').fill(SYNTH_EMAIL);
    await field(page, 'Contraseña').fill(SYNTH_PASSWORD);
    await button(page, 'Entrar').click();

    const invalidAlert = page
      .getByRole('alert')
      .filter({ hasText: 'Correo o contraseña incorrectos.' });
    await invalidAlert.waitFor({ state: 'visible' });
    assert.equal(await page.getByRole('alert').count(), 1);
    assert.equal(
      (await invalidAlert.innerText()).trim(),
      'Correo o contraseña incorrectos.',
    );
    assert.equal(counts.signIn, 1);
    assert.equal(counts.signUp, 0);
    assert.equal(counts.reset, 0);
    assert.equal(counts.request, 0);

    await assertNoAppAccess(page);
    assert.ok(await field(page, 'Correo').isVisible());
    assert.ok(await button(page, 'Entrar').isVisible());

    await button(page, 'Olvidé mi clave').click();
    await button(page, 'Enviar enlace').waitFor({ state: 'visible' });
    await field(page, 'Correo').waitFor({ state: 'visible' });
    assert.equal(await field(page, 'Contraseña').count(), 0);
    assert.equal(await field(page, 'Nombre').count(), 0);

    await shotEmpty('reset-empty.png');

    await field(page, 'Correo').fill(SYNTH_EMAIL);
    await button(page, 'Enviar enlace').click();

    const resetAlert = page
      .getByRole('status')
      .filter({ hasText: 'Si ese correo tiene cuenta' });
    await resetAlert.waitFor({ state: 'visible' });
    assert.ok((await resetAlert.innerText()).includes('Si ese correo tiene cuenta'));
    assert.equal(counts.reset, 1);

    await button(page, 'Volver').click();
    await button(page, 'Enviar enlace').waitFor({ state: 'hidden' });
    await button(page, 'Crear cuenta').waitFor({ state: 'visible' });
    await button(page, 'Crear cuenta').click();

    await field(page, 'Nombre').waitFor({ state: 'visible' });
    await field(page, 'Correo').waitFor({ state: 'visible' });
    await field(page, 'Contraseña').waitFor({ state: 'visible' });
    await field(page, 'Repite la contraseña').waitFor({ state: 'visible' });
    assert.equal(await field(page, 'Nombre').count(), 1);
    assert.equal(await field(page, 'Correo').count(), 1);
    assert.equal(await field(page, 'Contraseña').count(), 1);
    assert.equal(await field(page, 'Repite la contraseña').count(), 1);
    assert.equal(await field(page, 'Correo').getAttribute('autocomplete'), 'email');
    assert.equal(await field(page, 'Contraseña').getAttribute('autocomplete'), 'new-password');
    assert.equal(await field(page, 'Repite la contraseña').getAttribute('autocomplete'), 'new-password');

    await shotEmpty('signup-empty.png');

    const fourSupplementaryChars = '\u{1F600}'.repeat(4);
    await field(page, 'Nombre').fill(SYNTH_NAME);
    await field(page, 'Correo').fill(SYNTH_EMAIL);
    await field(page, 'Contraseña').fill(fourSupplementaryChars);
    await field(page, 'Repite la contraseña').fill(fourSupplementaryChars);
    await button(page, 'Crear cuenta y pedir acceso').click();
    await page.getByText('Usa al menos 8').waitFor({ state: 'visible' });

    await field(page, 'Contraseña').fill('12345678');
    await field(page, 'Repite la contraseña').fill('12345678');
    await button(page, 'Crear cuenta y pedir acceso').click();
    await page.getByText('Esa contraseña es muy común').waitFor({ state: 'visible' });
    assert.equal(counts.signUp, 0);
    assert.equal(counts.request, 0);

    const longSyntheticEmail = `${'a'.repeat(63)}@${'b'.repeat(24)}.example.test`;
    const longSyntheticPassword = `Sintetica-117-${'x'.repeat(60)}`;
    await field(page, 'Correo').fill(longSyntheticEmail);
    await field(page, 'Contraseña').fill(longSyntheticPassword);
    await field(page, 'Repite la contraseña').fill(longSyntheticPassword);
    assert.ok((await field(page, 'Correo').inputValue()) === longSyntheticEmail);
    assert.ok((await field(page, 'Contraseña').inputValue()) === longSyntheticPassword);
    assert.ok((await field(page, 'Repite la contraseña').inputValue()) === longSyntheticPassword);

    await field(page, 'Nombre').fill(SYNTH_NAME);
    await field(page, 'Correo').fill(SYNTH_EMAIL);
    await field(page, 'Contraseña').fill(SYNTH_PASSWORD);
    await field(page, 'Repite la contraseña').fill(SYNTH_PASSWORD);
    await button(page, 'Crear cuenta y pedir acceso').click();

    await heading(page, 'Solicitud guardada').waitFor({ state: 'visible' });
    assert.equal(counts.signUp, 1);
    assert.equal(counts.request, 1);
    assert.equal(counts.signIn, 1);
    assert.equal(counts.reset, 1);
    assert.equal(accountRequestChecked, true);
    assert.equal(accountRequestSentPassword, false);
    await assertNoAppAccess(page);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await assertRestrictedGate(page);
    await page.waitForLoadState('networkidle');

    assert.equal(counts.signIn, 1);
    assert.equal(counts.signUp, 1);
    assert.equal(counts.reset, 1);
    assert.equal(counts.request, 1);
    assertClean();
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
    await closeServer(entryServer);
    await closeServer(restrictedServer);
  }
});
