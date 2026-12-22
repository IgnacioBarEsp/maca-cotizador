// Port v1.18 F22–F24 en Edge (#654, P-134): Personas, Mi cuenta, Entrada, PIN y Ayuda, con datos ficticios.
// Cubre Día/Noche efectiva desde la preferencia guardada (no solo prefers-color-scheme), 360/390/1280, 200 %,
// estados negativos, retorno con foco, teclado/PIN, contraste y pendientes. No usa el HTML privado ni datos reales.
// Uso local: MACA_PLAYWRIGHT_MODULE=<ruta a playwright> node --test scripts/test-cuenta-118.mjs
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { brokenWords, scaleEveryText, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const captures = process.env.MACA_CUENTA118_CAPTURE_DIR;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');

const WIDTHS = [[360, 800], [390, 844], [1280, 800]];
const NIGHT_TOKENS = {
  bg: '#16232d', ink: '#f2e6d2', dim: '#cdc6b8', field: '#1c2c38', raised: '#263946',
  link: '#c8dfee', gold: '#efc17b', green: '#a9d8b7', red: '#ffb5a8', dangerInk: '#351c1c',
  rule: '#3b4f5c', edge: '#90a2aa',
};

function rgbOf(value) {
  const v = String(value ?? '').trim().toLowerCase();
  if (v.startsWith('#')) {
    const hex = v.length === 4 ? v.slice(1).split('').map((c) => c + c).join('') : v.slice(1);
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  }
  const m = v.match(/rgba?\(([^)]+)\)/);
  if (m) return m[1].split(',').slice(0, 3).map((n) => Number.parseFloat(n));
  throw new Error(`color no reconocido: ${value}`);
}
function contrast(a, b) {
  const lum = (rgb) => {
    const [r, g, bl] = rgb.map((n) => {
      const s = n / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [la, lb] = [lum(rgbOf(a)), lum(rgbOf(b))];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

test('Personas, Cuenta, Entrada, PIN y Ayuda v1.18 en Edge', { timeout: 300_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-cuenta-118-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, {
      fixture: 'cuenta118',
      wrapper: 'Cuenta118Fixture',
    }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    if (captures) await mkdir(captures, { recursive: true });
    const url = 'http://127.0.0.1:' + server.address().port;
    // Navegador en claro a propósito: la Noche efectiva debe venir de la preferencia guardada del taller.
    const context = await browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce', colorScheme: 'light' });
    await scaleEveryText(context);
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    const errors = [];
    const fixture = () => page.evaluate(() => globalThis.cuenta118Fixture());
    const shot = async (name) => {
      await page.evaluate(() => document.fonts.ready.then(() => true));
      if (captures) await page.screenshot({ path: join(captures, name + '.png'), animations: 'disabled' });
    };
    const waitTheme = async (night) => {
      await page.waitForFunction((want) => document.documentElement.classList.contains('night') === want, night);
    };
    const setAppearance = async (value) => {
      await page.goto(url + '/');
      await page.getByTestId('cuenta-origen').waitFor();
      await page.getByTestId(`cuenta-origen-appearance-${value}`).click();
      await waitTheme(value === 'night');
      const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('maca-device-preferences-v1') ?? '{}').appearance);
      assert.equal(stored, value, `preferencia guardada ${value}`);
      await page.reload();
      await page.getByTestId('cuenta-origen').waitFor();
      await waitTheme(value === 'night');
      return page.goto(url + '/');
    };
    const assertNight = async (label) => {
      await waitTheme(true);
      const state = await fixture();
      assert.equal(state.appearance, 'night', `${label}: preferencia guardada Noche`);
      assert.equal(state.night, true, `${label}: Noche efectiva`);
      assert.equal(state.systemDark, false, `${label}: no depende de prefers-color-scheme`);
      assert.equal(await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches), false, `${label}: navegador en claro`);
      const css = await page.evaluate((names) => {
        const style = getComputedStyle(document.documentElement);
        return Object.fromEntries(names.map((name) => [name, style.getPropertyValue('--k-' + name).trim()]));
      }, Object.keys(NIGHT_TOKENS));
      for (const [key, expected] of Object.entries(NIGHT_TOKENS)) {
        assert.equal(css[key], expected, `${label}: token Noche --k-${key}`);
      }
      for (const [fg, bg] of [
        ['ink', 'bg'], ['ink', 'raised'], ['ink', 'field'], ['dim', 'bg'], ['dim', 'raised'],
        ['link', 'bg'], ['link', 'raised'], ['gold', 'raised'], ['green', 'bg'], ['red', 'bg'], ['dangerInk', 'red'],
      ]) {
        const ratio = contrast(css[fg], css[bg]);
        assert.ok(ratio >= 4.5, `${label}: contraste ${fg}/${bg} = ${ratio.toFixed(2)}`);
      }
    };
    const fit = async (name, width, selector, { height = 800, limit = width + 1 } = {}) => {
      await page.setViewportSize({ width, height });
      await setTextSize(page, 200);
      assert.deepEqual(await brokenWords(page, selector), [], `${name}: palabra partida al 200 %`);
      const sw = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth));
      assert.ok(sw <= limit, `${name}: desborde ${sw} > ${limit}`);
      await setTextSize(page, 100);
    };
    const target = async (locator, name = 'control') => {
      const box = await locator.boundingBox();
      assert.ok(box && box.width >= 47.5 && box.height >= 47.5, `${name}: ${JSON.stringify(box)}`);
    };
    const assertWrapMargin = async (label, selector) => {
      const pads = await page.locator(`${selector} .wrap`).first().evaluate((node) => {
        const s = getComputedStyle(node);
        return [Number.parseFloat(s.paddingLeft), Number.parseFloat(s.paddingRight)];
      });
      assert.ok(pads[0] >= 20 && pads[1] >= 20, `${label}: margen horizontal ${pads.join('/')} px`);
    };
    const goto = async (query) => {
      await page.goto(url + '/' + query);
    };
    const go = async (origin) => {
      await page.locator(`[data-origin="${origin}"]`).click();
    };
    const back = async (testId) => {
      await page.getByTestId(testId).click();
      await page.getByTestId('cuenta-origen').waitFor();
    };

    await suite.test('Personas: tablero real, permisos, conflicto/red y Noche 360/390/1280 al 200 %', async () => {
      await setAppearance('day');
      await page.setViewportSize({ width: 360, height: 800 });
      await goto('?vista=personas&perfil=admin');
      await page.getByRole('heading', { name: 'Personas del taller' }).waitFor();
      assert.match(await page.getByTestId('people-summary').innerText(), /1 por aprobar · 2 con acceso · 0 sin acceso/);
      assert.match(await page.locator('.k-peopleGroup').filter({ hasText: 'Por aprobar' }).innerText(), /Dora Ficticia/);
      assert.match(await page.locator('.k-peopleGroup').filter({ hasText: 'Con acceso' }).innerText(), /Ana Ficticia[\s\S]*Tú/);
      await target(page.getByTestId('people-row-dora'));
      await assertWrapMargin('personas 360', '.buy117.people557.k118');
      const peopleHelp = await page.locator('.k-peopleHelp').evaluate((node) => {
        const s = getComputedStyle(node);
        return { minWidth: s.minWidth, borderTopWidth: s.borderTopWidth };
      });
      assert.equal(peopleHelp.minWidth, '0px', 'k-peopleHelp conserva min-width');
      assert.equal(peopleHelp.borderTopWidth, '1px', 'k-peopleHelp conserva el filete superior');
      await shot('personas-360');

      // La propia cuenta no ofrece acciones de administración.
      await page.getByTestId('people-row-ana').click();
      await page.getByText('Esta es tu cuenta. Cámbiala desde «Mi cuenta».').waitFor();
      assert.equal(await page.getByTestId('people-save').count(), 0);
      assert.equal(await page.getByTestId('people-remove').count(), 0);
      await page.locator('[data-testid="people-page"] .back').click();
      await page.getByTestId('people-summary').waitFor();

      await page.getByTestId('people-row-dora').click();
      await target(page.getByTestId('people-save'));
      assert.match(await page.getByTestId('people-save').innerText(), /Aprobar acceso/);
      await page.getByTestId('people-grant-pedidos').click();
      await page.getByTestId('people-save').click();
      await page.getByTestId('people-summary').waitFor();
      assert.equal(await page.getByTestId('people-row-dora').count(), 1);
      assert.match(await page.locator('.k-peopleGroup').filter({ hasText: 'Con acceso' }).innerText(), /Dora Ficticia[\s\S]*Gestionar pedidos y pagos/);
      assert.equal((await fixture()).people.find((entry) => entry.uid === 'dora').status, 'activa');

      await page.getByTestId('people-row-dora').click();
      await page.getByTestId('people-remove').click();
      await page.getByTestId('people-confirm').waitFor();
      await page.getByRole('button', { name: 'Cancelar' }).click();
      assert.equal((await fixture()).people.find((entry) => entry.uid === 'dora').status, 'activa');
      await page.getByTestId('people-remove').click();
      await page.getByTestId('people-confirm').click();
      await page.locator('.k-peopleGroup').filter({ hasText: 'Sin acceso' }).waitFor();
      assert.equal((await fixture()).people.find((entry) => entry.uid === 'dora').status, 'sin_acceso');
      await page.getByTestId('people-row-dora').click();
      assert.match(await page.getByTestId('people-save').innerText(), /Devolver acceso/);
      assert.equal(await page.getByTestId('people-grant-pedidos').isDisabled(), true);
      await page.getByTestId('people-save').click();
      await page.getByTestId('people-summary').waitFor();
      assert.equal((await fixture()).people.find((entry) => entry.uid === 'dora').status, 'activa');

      // Selva de estados: conflicto de solicitud ya decidida y error de red con reintento.
      await goto('?vista=personas&perfil=admin&peopleError=conflict');
      await page.getByTestId('people-summary').waitFor();
      await page.getByTestId('people-row-dora').click();
      await page.getByTestId('people-save').click();
      await page.getByTestId('people-notice').filter({ hasText: 'Se actualizó la lista' }).waitFor();
      await page.getByTestId('people-summary').filter({ hasText: '0 por aprobar · 3 con acceso' }).waitFor();
      assert.equal(await page.getByTestId('people-save').count(), 0, 'el conflicto cierra el detalle y recarga');
      assert.equal((await fixture()).people.find((entry) => entry.uid === 'dora').status, 'activa');

      await goto('?vista=personas&perfil=admin&peopleError=network');
      await page.getByTestId('people-summary').waitFor();
      await page.getByTestId('people-row-dora').click();
      await page.getByTestId('people-save').click();
      await page.getByRole('alert').filter({ hasText: 'Sin conexión' }).waitFor();
      assert.equal(await page.getByTestId('people-save').count(), 1, 'el error conserva el detalle para reintentar');
      await page.getByTestId('people-save').click();
      await page.getByTestId('people-summary').waitFor();
      assert.equal((await fixture()).people.find((entry) => entry.uid === 'dora').status, 'activa');

      await setAppearance('night');
      await page.setViewportSize({ width: 360, height: 800 });
      await goto('?vista=personas&perfil=admin');
      await page.getByTestId('people-summary').waitFor();
      for (const [width, height] of WIDTHS) {
        await page.setViewportSize({ width, height });
        await assertNight(`personas ${width}`);
        const rootColor = await page.locator('[data-testid="people-page"]').evaluate((node) => {
          const s = getComputedStyle(node);
          return { bg: s.backgroundColor, color: s.color };
        });
        assert.equal(rootColor.bg, 'rgb(22, 35, 45)', `personas ${width}: fondo Noche`);
        assert.equal(rootColor.color, 'rgb(242, 230, 210)', `personas ${width}: tinta Noche`);
        await fit(`personas noche ${width}`, width, '.buy117.people557.k118', { height });
        if (width === 1280) {
          const columns = await page.locator('.k-peopleGroups').evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(' ').length);
          assert.ok(columns >= 2, `tablero en columnas: ${columns}`);
        }
        await shot(`personas-noche-${width}`);
      }

      // Una colaboradora no ve Personas ni datos de otras personas.
      await page.setViewportSize({ width: 360, height: 800 });
      await goto('?vista=personas&perfil=colaboradora');
      await page.getByTestId('account-page').waitFor();
      assert.equal(await page.getByTestId('people-page').count(), 0, 'colaboradora no ve Personas');
      assert.equal(await page.getByText('Dora Ficticia').count(), 0, 'sin datos de otras personas');
      await shot('personas-negativa');
    });

    await suite.test('Mi cuenta: gafete, cierre, pendientes, borrador, invitada y Noche', async () => {
      await setAppearance('day');
      await page.setViewportSize({ width: 360, height: 800 });
      await goto('?vista=cuenta&perfil=colaboradora');
      await page.getByTestId('account-profile').waitFor();
      assert.match(await page.getByTestId('account-profile').innerText(), /Taller MACA · gafete/);
      assert.match(await page.getByTestId('account-profile').innerText(), /Berta Ficticia[\s\S]*Colaboradora[\s\S]*Mis permisos/);
      assert.match(await page.getByTestId('account-edit').innerText(), /Tu foto, tu nombre y unas líneas sobre ti/);
      assert.match(await page.getByTestId('account-signout').innerText(), /Tus cambios se quedan guardados/);
      assert.equal(await page.getByTestId('account-role').innerText(), 'Colaboradora');
      await target(page.getByTestId('account-edit'));
      await target(page.getByTestId('account-password'));
      await target(page.getByTestId('account-signout'));
      await assertWrapMargin('cuenta 360', '.buy117.account117.k118');
      await shot('cuenta-360');

      // Cierre con trabajo pendiente: cancelar no cambia nada; confirmar cierra.
      await page.getByTestId('account-signout').click();
      const logout = page.getByTestId('account-logout-sheet');
      await logout.waitFor();
      assert.match(await logout.innerText(), /2 cambios sin enviar quedan apartados en este teléfono/);
      await logout.getByRole('button', { name: 'Cancelar' }).click();
      await logout.waitFor({ state: 'detached' });
      assert.equal((await fixture()).lastAction, '');
      await page.getByTestId('account-signout').click();
      await page.getByTestId('account-logout-sheet').waitFor();
      await page.getByTestId('account-logout-sheet').getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
      await page.getByTestId('account-logout-sheet').waitFor({ state: 'detached' });
      await page.getByText('Sesión cerrada.').waitFor();
      assert.equal((await fixture()).lastAction, 'signout');
      assert.equal(await page.getByTestId('account-profile').count(), 1);

      // Borrador inválido no pierde lo escrito; al corregir guarda el perfil.
      await page.getByTestId('account-edit').click();
      await page.getByTestId('account-edit-sheet').waitFor();
      const nameInput = page.getByTestId('account-edit-sheet').locator('input[name="name"]');
      await nameInput.fill('');
      await page.getByTestId('account-profile-bio').fill('Florista ficticia con borrador válido.');
      await page.getByRole('button', { name: 'Guardar perfil' }).click();
      await page.locator('[data-testid="account-edit-sheet"] [role="alert"]').first().waitFor();
      assert.equal(await page.getByTestId('account-profile-bio').inputValue(), 'Florista ficticia con borrador válido.');
      assert.equal((await fixture()).lastAction, 'signout', 'el error no llamó al servicio');
      await nameInput.fill('Berta Ficticia');
      await page.getByRole('button', { name: 'Guardar perfil' }).click();
      await page.waitForFunction(() => globalThis.cuenta118Fixture().account.bio.includes('borrador válido'));
      await page.getByTestId('account-edit-sheet').waitFor({ state: 'detached' });
      assert.match(await page.getByTestId('account-profile').innerText(), /borrador válido/);

      await page.getByTestId('account-switch').click();
      await page.getByTestId('cuenta-origen').waitFor();
      assert.equal((await fixture()).lastAction, 'switch');
      assert.match(await page.getByTestId('cuenta-origen-action').innerText(), /switch/);
      assert.match(await page.getByTestId('cuenta-origen').innerText(), /2 cambios pendientes/);
      await target(page.locator('[data-origin="cuenta"]'));

      await go('cuenta');
      await page.getByTestId('account-profile').waitFor();
      await fit('cuenta día 360', 360, '.buy117.account117.k118');
      await back('account-back');
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-origin')), 'cuenta');

      // Invitada: gafete del taller con las dos entradas y sin acciones de cuenta.
      await goto('?vista=cuenta&invitada=1');
      await page.getByTestId('account-empty').waitFor();
      assert.match(await page.getByTestId('account-empty').innerText(), /Sin cuenta[\s\S]*Invitada/);
      assert.match(await page.getByTestId('account-empty').innerText(), /Lo que hagas aquí se queda en este teléfono\. Al iniciar sesión verás el taller compartido/);
      assert.match(await page.getByTestId('account-signin').getAttribute('class'), /\bbtn\b/);
      assert.match(await page.getByTestId('account-create').getAttribute('class'), /\blight\b/);
      assert.equal(await page.getByTestId('account-delete').count(), 0);
      await target(page.getByTestId('account-signin'));
      await target(page.getByTestId('account-create'));
      await shot('cuenta-invitada');

      await goto('?vista=cuenta&estado=offline');
      await page.getByTestId('account-offline').waitFor();
      assert.equal(await page.getByTestId('account-empty').count(), 0);
      await page.getByTestId('account-retry').waitFor();
      await back('account-back');

      // Noche efectiva en 360/390/1280 y 200 %, también dentro de la hoja de perfil.
      await setAppearance('night');
      for (const [width, height] of WIDTHS) {
        await page.setViewportSize({ width, height });
        await goto('?vista=cuenta&perfil=colaboradora');
        await page.getByTestId('account-profile').waitFor();
        await assertNight(`cuenta ${width}`);
        const colors = await page.evaluate(() => {
          const root = getComputedStyle(document.querySelector('[data-testid="account-page"]'));
          const name = getComputedStyle(document.querySelector('.k14-g-n'));
          return { bg: root.backgroundColor, ink: name.color };
        });
        assert.equal(colors.bg, 'rgb(22, 35, 45)', `cuenta ${width}: fondo Noche`);
        assert.equal(colors.ink, 'rgb(242, 230, 210)', `cuenta ${width}: nombre Noche`);
        await fit(`cuenta noche ${width}`, width, '.buy117.account117.k118', { height });
        if (width === 360) {
          await page.getByTestId('account-edit').click();
          await page.getByTestId('account-edit-sheet').waitFor();
          const sheet = page.getByTestId('account-edit-sheet');
          const sheetColor = await sheet.evaluate((node) => {
            const s = getComputedStyle(node);
            return { bg: s.backgroundColor, color: s.color };
          });
          assert.ok(sheetColor.bg === 'rgb(38, 57, 70)' || sheetColor.bg === 'rgb(28, 44, 56)', `hoja editable Noche: ${sheetColor.bg}`);
          assert.equal(sheetColor.color, 'rgb(242, 230, 210)');
          await page.keyboard.press('Escape');
          await sheet.waitFor({ state: 'detached' });
          assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'account-edit');
        }
        await shot(`cuenta-noche-${width}`);
      }
    });

    await suite.test('Entrada: bienvenida, caminos separados, recuperación y Noche', async () => {
      await setAppearance('day');
      await page.setViewportSize({ width: 360, height: 800 });
      await goto('?vista=entrada&invitada=1');
      await page.getByTestId('welcome-heading').waitFor();
      const tag = page.getByTestId('welcome-tag');
      assert.equal(await tag.innerText(), 'Taller floral');
      const tagStyle = await tag.evaluate((node) => {
        const s = getComputedStyle(node);
        return { size: Number.parseFloat(s.fontSize), transform: s.textTransform, spacing: s.letterSpacing };
      });
      assert.ok(tagStyle.size >= 13, `Taller floral mide ${tagStyle.size}px`);
      assert.equal(tagStyle.transform, 'none');
      assert.ok(tagStyle.spacing === 'normal' || tagStyle.spacing === '0px', `espaciado ${tagStyle.spacing}`);
      assert.equal(await page.getByText('Sin cuenta, todo queda en este teléfono.').count(), 1);
      assert.match(await page.getByTestId('welcome-note').innerText(), /Sin cuenta, todo queda en este teléfono\./);
      const loginButton = page.getByRole('button', { name: 'Iniciar sesión', exact: true });
      const createButton = page.getByRole('button', { name: 'Crear cuenta', exact: true });
      const guestButton = page.getByRole('button', { name: 'Seguir sin cuenta', exact: true });
      await target(loginButton, 'Iniciar sesión');
      await target(createButton, 'Crear cuenta');
      await target(guestButton, 'Seguir sin cuenta');
      const hierarchy = await page.evaluate(() => {
        const find = (label) => [...document.querySelectorAll('[role="button"],button')].find((node) => node.textContent?.trim() === label);
        const style = (node) => {
          const s = getComputedStyle(node);
          return { h: node.getBoundingClientRect().height, bg: s.backgroundImage, radius: s.borderRadius };
        };
        const foot = document.querySelector('[data-testid="welcome-foot"]');
        return {
          login: style(find('Iniciar sesión')),
          create: style(find('Crear cuenta')),
          footText: foot?.innerText ?? '',
          footHasGuest: Boolean(foot?.querySelector('[aria-label="Seguir sin cuenta"], [role="button"]')?.textContent?.includes('Seguir sin cuenta')),
        };
      });
      assert.ok(hierarchy.login.h >= 55, `Iniciar sesión mide ${hierarchy.login.h}`);
      assert.ok(hierarchy.login.bg.includes('gradient'), 'Iniciar sesión es la acción principal');
      assert.ok(hierarchy.create.bg === 'none', 'Crear cuenta es secundaria');
      assert.match(hierarchy.footText, /Sin cuenta, todo queda en este teléfono\./);
      assert.match(hierarchy.footText, /Android|APK/i);
      assert.equal(hierarchy.footHasGuest, true, 'Seguir sin cuenta vive al pie');
      await shot('entrada-360');

      await guestButton.click();
      assert.equal((await fixture()).lastAction, 'guest');
      assert.equal((await fixture()).entradaInvitada, true);

      await loginButton.click();
      await page.getByRole('heading', { name: 'Iniciar sesión', exact: true }).waitFor();
      await page.getByRole('textbox', { name: 'Correo', exact: true }).fill('ficticia@ejemplo.test');
      await page.getByLabel('Contraseña', { exact: true }).fill('clave-ficticia');
      await page.getByRole('button', { name: 'Entrar', exact: true }).click();
      await page.getByRole('alert').filter({ hasText: 'Revisa el correo y la contraseña.' }).waitFor();
      await page.getByRole('button', { name: 'Olvidé mi clave', exact: true }).click();
      await page.getByRole('heading', { name: 'Recuperar acceso', exact: true }).waitFor();
      await page.getByRole('textbox', { name: 'Correo', exact: true }).fill('ficticia@ejemplo.test');
      await page.getByRole('button', { name: 'Enviar enlace', exact: true }).click();
      await page.getByText('Enlace enviado a tu correo.').waitFor();
      assert.deepEqual((await fixture()).entryActions, ['login', 'forgot']);
      await page.getByRole('button', { name: 'Volver', exact: true }).click();
      await page.getByTestId('welcome-heading').waitFor();
      await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
      assert.equal(await page.getByRole('textbox', { name: 'Correo', exact: true }).inputValue(), '');
      assert.equal(await page.getByLabel('Contraseña', { exact: true }).inputValue(), '');
      await page.getByRole('button', { name: 'Volver', exact: true }).click();
      await page.getByTestId('welcome-heading').waitFor();

      await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
      await page.getByRole('textbox', { name: 'Nombre', exact: true }).fill('Dora Ficticia');
      await page.getByRole('textbox', { name: 'Correo', exact: true }).fill('dora@ejemplo.test');
      await page.getByLabel('Contraseña', { exact: true }).fill('clave-ficticia');
      await page.getByLabel('Repite la contraseña', { exact: true }).fill('clave-ficticia');
      await page.getByRole('button', { name: 'Crear cuenta y pedir acceso', exact: true }).click();
      await page.getByRole('heading', { name: 'Solicitud guardada', exact: true }).waitFor();
      assert.match(await page.getByText('Cuando te den acceso, inicia sesión.').innerText(), /Cuando te den acceso/);
      assert.equal((await fixture()).entryActions.includes('create'), true);
      await fit('entrada día 360', 360, '[data-testid="welcome-group"]');

      await goto('?vista=entrada&invitada=0');
      await page.getByTestId('welcome-heading').waitFor();
      assert.equal(await page.getByRole('button', { name: 'Seguir sin cuenta', exact: true }).count(), 0);
      assert.match(await page.getByTestId('welcome-note').innerText(), /El taller requiere iniciar sesión\./);

      await setAppearance('night');
      for (const [width, height] of WIDTHS) {
        await page.setViewportSize({ width, height });
        await goto('?vista=entrada&invitada=1');
        await page.getByTestId('welcome-heading').waitFor();
        await assertNight(`entrada ${width}`);
        const colors = await page.evaluate(() => {
          const heading = getComputedStyle(document.querySelector('[data-testid="welcome-heading"]'));
          const note = getComputedStyle(document.querySelector('[data-testid="welcome-note"]'));
          const tag = getComputedStyle(document.querySelector('[data-testid="welcome-tag"]'));
          const body = getComputedStyle(document.body);
          return { heading: heading.color, note: note.color, tag: tag.color, bgImage: body.backgroundImage, bgColor: body.backgroundColor };
        });
        assert.equal(colors.heading, 'rgb(242, 230, 210)', `entrada ${width}: título Noche`);
        assert.equal(colors.note, 'rgb(193, 207, 206)', `entrada ${width}: nota Noche`);
        assert.equal(colors.tag, 'rgb(201, 223, 236)', `entrada ${width}: Taller floral Noche`);
        assert.ok(
          colors.bgColor === 'rgb(22, 35, 45)' || /rgb\(36, 62, 78\)|rgb\(55, 46, 42\)|rgb\(22, 35, 45\)/.test(colors.bgImage),
          `entrada ${width}: fondo Noche (${colors.bgColor} / ${colors.bgImage})`,
        );
        assert.ok(contrast(colors.note, '#16232d') >= 4.5, 'nota Noche con contraste');
        assert.ok(contrast(colors.tag, '#16232d') >= 4.5, 'Taller floral Noche con contraste');
        await fit(`entrada noche ${width}`, width, '[data-testid="welcome-group"]', { height });
        if (width === 360) {
          await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
          await page.getByRole('heading', { name: 'Iniciar sesión', exact: true }).waitFor();
          const field = await page.getByRole('textbox', { name: 'Correo', exact: true }).evaluate((node) => {
            const s = getComputedStyle(node);
            return { color: s.color };
          });
          assert.equal(field.color, 'rgb(242, 230, 210)', 'campo de entrada Noche');
          await fit('entrada formulario noche 360', 360, '[data-testid="welcome-group"]');
        }
        await shot(`entrada-noche-${width}`);
      }
    });

    await suite.test('PIN: teclado, error, PIN olvidado, Noche y contraste', async () => {
      await setAppearance('night');
      await page.setViewportSize({ width: 360, height: 800 });
      await goto('?vista=pin&pinForgot=fail');
      await page.getByTestId('pin-lock').waitFor();
      await assertNight('pin');
      const lockColors = await page.evaluate(() => {
        const body = getComputedStyle(document.querySelector('.pin548-lockBody.k118'));
        const title = getComputedStyle(document.querySelector('.pin548-lockTitle'));
        const tag = document.querySelector('.pin548-tag');
        const ts = getComputedStyle(tag);
        return {
          bg: body.backgroundColor, color: body.color, title: title.color,
          tagSize: Number.parseFloat(ts.fontSize), tagTransform: ts.textTransform, tagSpacing: ts.letterSpacing,
        };
      });
      assert.equal(lockColors.bg, 'rgb(22, 35, 45)', 'fondo PIN Noche');
      assert.equal(lockColors.title, 'rgb(242, 230, 210)', 'título PIN Noche');
      assert.equal(await page.locator('.pin548-tag').innerText(), 'Taller floral');
      assert.ok(lockColors.tagSize >= 13, `Taller floral PIN mide ${lockColors.tagSize}px`);
      assert.equal(lockColors.tagTransform, 'none');
      assert.ok(lockColors.tagSpacing === 'normal' || lockColors.tagSpacing === '0px');
      await page.locator('.pin548-lockBody').getByText('Taller floral').waitFor();
      assert.match(await page.locator('.pin548-lockBody').innerText(), /Bienvenida[\s\S]*Ingresa tu PIN/);
      const key = page.getByTestId('pin-digit-1');
      await target(key, 'tecla PIN');
      assert.equal(await key.evaluate((node) => getComputedStyle(node).borderTopWidth), '0px', 'teclado sin cajas');
      const active = await page.evaluate(() => document.activeElement?.className ?? '');
      assert.match(active, /pin548-keypad|pin548-key/, 'foco inicial en el teclado');
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'pin-digit-1', 'Tab llega al primer dígito');
      await page.keyboard.press('Enter');
      assert.match(await page.locator('.pin548-sr').innerText(), /1 de 4 dígitos/);
      await page.keyboard.press('Backspace');
      assert.match(await page.locator('.pin548-sr').innerText(), /0 de 4 dígitos/);
      for (const digit of ['1', '2', '3', '4']) await page.keyboard.press(digit);
      await page.getByTestId('pin-error').filter({ hasText: 'El PIN no coincide' }).waitFor();
      await fit('pin noche 360', 360, '.pin548-lockBody');

      await page.getByTestId('pin-forgot').focus();
      await page.keyboard.press('Enter');
      await page.getByTestId('pin-forgot-dialog').waitFor();
      const forgotBg = await page.getByTestId('pin-forgot-dialog').evaluate((node) => getComputedStyle(node).backgroundColor);
      assert.ok(forgotBg === 'rgb(22, 35, 45)' || forgotBg === 'rgb(28, 44, 56)', `hoja PIN olvidado Noche: ${forgotBg}`);
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'pin-forgot-cancel');
      await page.keyboard.press('Escape');
      await page.getByTestId('pin-forgot-dialog').waitFor({ state: 'detached' });
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'pin-forgot');
      await page.getByTestId('pin-forgot').click();
      await page.getByTestId('pin-forgot-dialog').waitFor();
      await page.getByTestId('pin-forgot-confirm').click();
      await page.getByTestId('pin-forgot-error').filter({ hasText: 'No se pudo cerrar sesión. El PIN sigue activo.' }).waitFor();
      assert.equal(await page.getByTestId('pin-lock').count(), 1, 'si falla el cierre sigue bloqueado');
      assert.equal((await fixture()).lastAction, 'pin-forgot-error');
      await page.getByTestId('pin-forgot-confirm').click();
      await page.getByTestId('cuenta-origen').waitFor();
      assert.equal((await fixture()).lastAction, 'pin-forgot');

      for (const [width, height] of [[390, 844], [1280, 800]]) {
        await page.setViewportSize({ width, height });
        await goto('?vista=pin');
        await page.getByTestId('pin-lock').waitFor();
        await assertNight(`pin ${width}`);
        await fit(`pin noche ${width}`, width, '.pin548-lockBody', { height });
        await shot(`pin-noche-${width}`);
      }
    });

    await suite.test('Ayuda: diez temas, navegación v1.18, recorridos, diagnóstico y Noche', async () => {
      await setAppearance('day');
      await page.setViewportSize({ width: 360, height: 800 });
      await goto('?vista=ayuda');
      await page.getByTestId('help-page').waitFor();
      const topicButtons = page.locator('[data-testid^="help-topic-"]');
      assert.equal(await topicButtons.count(), 10);
      assert.match(await page.getByTestId('help-topics').innerText(), /Del ramo a la entrega[\s\S]*Trabajar sin internet/);
      await assertWrapMargin('ayuda 360', '.buy117.help562.k118');
      const topicIds = await topicButtons.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-testid')));

      for (const id of topicIds) {
        const button = page.getByTestId(id);
        await target(button);
        await button.focus();
        await page.keyboard.press('Enter');
        const dialog = page.locator('dialog.k-helpTopicDialog');
        await dialog.waitFor();
        const answer = page.getByTestId('help-topic-answer');
        const shortText = (await answer.innerText()).trim();
        const words = shortText.split(/\s+/).filter(Boolean).length;
        assert.ok(words > 0 && words <= 40, `${id}: respuesta breve de ${words} palabras`);
        if (id === 'help-topic-ramo-entrega') {
          await page.getByTestId('help-topic-full').waitFor();
          await fit('ayuda hoja 200 % 360', 360, '.k-helpTopicDialog');
        }
        const fullButton = page.getByTestId('help-topic-full');
        if (await fullButton.count()) {
          await fullButton.click();
          const fullText = (await answer.innerText()).trim();
          assert.notEqual(fullText, shortText, `${id}: la respuesta completa no es la breve`);
          assert.ok(fullText.length > shortText.length + 15, `${id}: la respuesta completa conserva el texto largo`);
          if (id === 'help-topic-donde-esta-cada-cosa') {
            assert.match(shortText, /En Más: Compras, Flores e insumos, Administrar ramos/);
            assert.doesNotMatch(shortText, /Ajustes: compras|En Ajustes/);
            assert.match(fullText, /En Más, el grupo «El taller» reúne Compras, Flores e insumos y Administrar ramos/);
            assert.match(fullText, /Tu tienda y tus ventas/);
            assert.doesNotMatch(fullText, /En Ajustes encontrarás Compras y las recetas/);
          }
          if (id === 'help-topic-mi-pagina') {
            assert.match(shortText, /Se edita desde Más/);
            assert.match(shortText, /la vista previa es local y no publica nada/);
            assert.match(fullText, /Se edita desde Más, en «Mi página»/);
            assert.match(fullText, /La vista previa es local, muestra el borrador dentro de Mi página y no publica cambios/);
            assert.doesNotMatch(fullText, /página pública|otra pestaña|desde Ajustes/);
          }
          if (id === 'help-topic-donde-esta-cada-cosa' || id === 'help-topic-alcance-de-la-demo') {
            assert.doesNotMatch(fullText, /abre la página pública|otra pestaña/);
          }
          if (id === 'help-topic-lectura-y-controles') {
            assert.match(shortText, /El texto grande está en Ajustes/);
            assert.match(fullText, /Ajustes, en «Cómo se ve»/);
            assert.doesNotMatch(fullText, /Preferencias/);
          }
        } else {
          assert.ok(shortText.length > 80, `${id}: sin respuesta completa el texto se conserva entero`);
        }
        await page.keyboard.press('Escape');
        await dialog.waitFor({ state: 'detached' });
        assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), id, `${id}: foco vuelve al tema`);
      }

      const beforeReplay = await fixture();
      await page.getByTestId('help-replay-tour').click();
      await page.getByTestId('help-replay-panel').waitFor();
      assert.match(await page.getByTestId('help-replay-panel').innerText(), /Paso 1 de 4[\s\S]*Recorrer el taller[\s\S]*Mis cotizaciones/);
      await page.keyboard.press('Escape');
      await page.getByTestId('help-page').waitFor();
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'help-replay-tour');
      await page.getByTestId('help-replay-price').click();
      await page.getByTestId('help-replay-panel').waitFor();
      await page.getByTestId('help-replay-next').click();
      assert.match(await page.getByTestId('help-replay-step').innerText(), /Paso 2 de 4/);
      await page.getByTestId('help-replay-back').click();
      await page.getByTestId('help-page').waitFor();
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'help-replay-price');
      const afterReplay = await fixture();
      assert.deepEqual(afterReplay.people, beforeReplay.people, 'los recorridos no cambian Personas');
      assert.deepEqual(afterReplay.account, beforeReplay.account, 'los recorridos no cambian la cuenta');
      assert.deepEqual(afterReplay.entryActions, beforeReplay.entryActions, 'los recorridos no cambian la entrada');

      // Diagnóstico: fallo con detalle técnico -> reintento; error de red -> reintento; carga y éxito.
      await page.evaluate(() => {
        const proto = IDBObjectStore.prototype;
        const original = proto.put;
        let failed = false;
        globalThis.__restorePut = () => { proto.put = original; };
        proto.put = function (...args) {
          if (!failed && this.name === 'records') {
            failed = true;
            throw new Error('fallo ficticio de guardado');
          }
          return original.apply(this, args);
        };
      });
      await page.getByTestId('help-save-check').click();
      await page.getByTestId('help-save-error').filter({ hasText: 'Algo no guarda bien.' }).waitFor({ timeout: 30000 });
      assert.match(await page.getByTestId('help-save-error').innerText(), /fallo ficticio de guardado/);
      await page.evaluate(() => globalThis.__restorePut());
      await page.getByTestId('help-save-check').click();
      await page.getByTestId('help-save-status').filter({ hasText: 'Todo guarda bien.' }).waitFor({ timeout: 30000 });
      await page.evaluate(() => {
        const original = indexedDB.open.bind(indexedDB);
        globalThis.__restoreOpen = () => { indexedDB.open = original; };
        indexedDB.open = () => { throw new Error('red ficticia'); };
      });
      await page.getByTestId('help-save-check').click();
      await page.getByTestId('help-save-problem').filter({ hasText: 'No pude hacer la revisión. Vuelve a intentarlo.' }).waitFor({ timeout: 30000 });
      await page.evaluate(() => globalThis.__restoreOpen());
      await page.evaluate(() => document.querySelector('[data-testid="help-save-check"]').click());
      await page.waitForFunction(() => {
        const button = document.querySelector('[data-testid="help-save-check"]');
        return Boolean(button && button.disabled && button.getAttribute('aria-busy') === 'true');
      });
      await page.getByTestId('help-save-status').filter({ hasText: 'Todo guarda bien.' }).waitFor({ timeout: 30000 });
      await target(page.getByTestId('help-save-check'));
      await fit('ayuda día 360', 360, '.buy117.help562.k118');
      await back('help-back');
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-origin')), 'ayuda');

      await goto('?vista=ayuda&invitada=1');
      await page.getByTestId('help-guest').waitFor();
      assert.match(await page.getByTestId('help-guest').innerText(), /Pruebas sin cuenta/);
      await page.getByTestId('help-guest').locator('summary').click();
      await target(page.getByTestId('help-erase-guest'));
      await page.getByTestId('help-erase-guest').click();
      await page.getByTestId('help-erase-confirm').waitFor();
      await page.getByTestId('help-erase-cancel').click();
      await page.getByTestId('help-erase-confirm').waitFor({ state: 'detached' });
      assert.equal((await fixture()).lastAction, '');

      await setAppearance('night');
      for (const [width, height] of WIDTHS) {
        await page.setViewportSize({ width, height });
        await goto('?vista=ayuda');
        await page.getByTestId('help-page').waitFor();
        await assertNight(`ayuda ${width}`);
        const colors = await page.evaluate(() => {
          const root = getComputedStyle(document.querySelector('[data-testid="help-page"]'));
          const topic = getComputedStyle(document.querySelector('.k-helpTopic'));
          return { bg: root.backgroundColor, color: root.color, topic: topic.color };
        });
        assert.equal(colors.bg, 'rgb(22, 35, 45)', `ayuda ${width}: fondo Noche`);
        assert.equal(colors.color, 'rgb(242, 230, 210)', `ayuda ${width}: tinta Noche`);
        assert.equal(colors.topic, 'rgb(242, 230, 210)', `ayuda ${width}: tema Noche`);
        await fit(`ayuda noche ${width}`, width, '.buy117.help562.k118', { height });
        await page.getByTestId('help-topic-ramo-entrega').click();
        const dialog = page.locator('dialog.k-helpTopicDialog');
        await dialog.waitFor();
        const dialogColors = await dialog.evaluate((node) => {
          const s = getComputedStyle(node);
          return { bg: s.backgroundColor, color: s.color };
        });
        assert.equal(dialogColors.bg, 'rgb(38, 57, 70)', `ayuda ${width}: hoja Noche`);
        assert.equal(dialogColors.color, 'rgb(242, 230, 210)', `ayuda ${width}: texto hoja Noche`);
        await page.getByTestId('help-topic-close').click();
        await dialog.waitFor({ state: 'detached' });
        await shot(`ayuda-noche-${width}`);
      }

      assert.deepEqual(errors, []);
    });
  } finally {
    await browser?.close();
    await new Promise((done) => (server ? server.close(done) : done()));
    await rm(folder, { recursive: true, force: true });
  }
});
