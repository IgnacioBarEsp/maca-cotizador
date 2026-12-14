// Walkthrough of «Cuenta» with roles (P-21) and «Personas» (P-22): an administrator with a request waiting approves
// it, a helper sees what her account may change and no «Personas», and a phone with no account chooses between
// «Iniciar sesión» and «Crear cuenta». At 360 × 800, 390 × 844 and 1280 × 800, and at 360 with every text at 200 %.
// Fictitious data only (D-031, D-060). Written in the cloud, where this session had no browser: run it locally with
// node --test scripts/test-account-roles.mjs; MACA_ACCOUNT_ROLES_CAPTURE_DIR keeps the captures (galería P-21, P-22).
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { scaleEveryText, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const captureDir = process.env.MACA_ACCOUNT_ROLES_CAPTURE_DIR;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');

test('Cuenta con roles (P-21, P-22)', { timeout: 300_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-cuentas-roles-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'settings-routes', wrapper: 'SettingsFixture' }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    if (captureDir) await mkdir(captureDir, { recursive: true });
    const url = 'http://127.0.0.1:' + server.address().port;

    for (const [width, height, percent] of [[360, 800, 100], [390, 844, 100], [1280, 800, 100], [360, 800, 200]]) {
      const size = `${width} × ${height}, texto al ${percent} %`;
      const errors = [];
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
      await scaleEveryText(context);
      const page = await context.newPage();
      page.setDefaultTimeout(8000);
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
      await page.route('**/*', (route) => route.request().url().startsWith(url + '/') ? route.continue() : route.abort());

      const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' }).filter({ visible: true });
      const text = (name) => page.getByText(name, { exact: typeof name === 'string' }).filter({ visible: true }).first();
      const ajustes = async (query) => {
        await page.goto(url + '/' + query);
        await setTextSize(page, percent);
        await page.getByRole('tab', { name: 'Ajustes', exact: true }).click();
      };
      const account = async (query) => {
        await ajustes(query);
        await button(/^Cuenta/).click();
        await text('Cuenta').waitFor();
      };
      const fits = async (name) => {
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: desborde`);
        const small = await page.evaluate(() => [...document.querySelectorAll('[role=button],[role=switch],[role=tab],input')]
          .filter((node) => node.getClientRects().length && !node.closest('[aria-hidden=true]'))
          .map((node) => [node.getAttribute('aria-label') ?? node.textContent, node.getBoundingClientRect().height])
          .filter(([, tall]) => tall < 47.5));
        assert.deepEqual(small, [], `${name}: controles de menos de 48 px`);
      };
      // Ronda 3 (#292): nothing paints over «‹ Ajustes»; the topmost element across the header is the header's own.
      const headerClear = async (name, parent = 'Ajustes') => {
        const covered = await page.evaluate((label) => {
          const back = [...document.querySelectorAll(`[aria-label="Regresar a ${label}"]`)].find((node) => node.getClientRects().length);
          if (!back) return [`sin «‹ ${label}»`];
          const bar = back.parentElement.parentElement;
          const box = bar.getBoundingClientRect();
          const found = [];
          for (const x of [box.left + 8, box.left + box.width / 2, box.right - 8]) {
            for (const y of [box.top + 4, box.top + box.height / 2, box.bottom - 2]) {
              const top = document.elementFromPoint(x, y);
              if (top && !bar.contains(top) && !top.contains(bar)) found.push(`${Math.round(x)},${Math.round(y)}: ${top.textContent?.slice(0, 30)}`);
            }
          }
          return found;
        }, parent);
        assert.deepEqual(covered, [], `${name}: algo se dibuja encima de «‹ ${parent}»`);
      };
      const shot = async (name) => {
        if (captureDir) await page.screenshot({ path: join(captureDir, `${name}-${width}-${percent}.png`), fullPage: true });
      };
      const step = (name, run) => suite.test(`${name} (${size})`, run);

      await step('Ajustes: «Cuenta» avisa cuántas esperan y Preferencias dice lo que guarda', async () => {
        await ajustes('?cuenta=admin');
        await text('1 por aprobar').waitFor();
        await text('Vibración, avisos y fechas especiales').waitFor();
        assert.equal(await page.getByText('Tu cuenta y este teléfono', { exact: false }).count(), 0, 'el nombre viejo ya no está');
        await fits('ajustes');
        await shot('p21-ajustes');
      });

      // #174 (B-R2, P-25): «Cuenta» and «Guardado y avisos» are two rows; «Cambiar contraseña» is a full view with
      // «Mostrar» on each field, errors under their field and a plain confirmation. Fictitious data only (D-031).
      await step('#174: «Guardado y avisos» aparte y «Cambiar contraseña» en Cuenta', async () => {
        await ajustes('?cuenta=admin');
        await button(/^Guardado y avisos/).waitFor();
        // B-R2: the row says the time of the last read of the account, as the prototype («Todo guardado · 10:42»).
        // The fixture's last read is 16:42 UTC, 10:42 a. m. in the shop (with non-breaking spaces).
        await button(/^Guardado y avisos\. Todo guardado · 10:42\sa\.\sm\.$/).waitFor();
        await shot('174-ajustes');
        await button(/^Guardado y avisos/).click();
        await page.getByRole('heading', { name: 'Guardado y avisos', exact: true }).waitFor();
        assert.equal(await button('Cambiar contraseña').count(), 0, 'la contraseña no está en «Guardado y avisos»');
        await fits('guardado y avisos');
        await shot('174-guardado');
        await button('Regresar a Ajustes').click();
        await button(/^Cuenta/).click();
        await page.getByRole('heading', { name: 'Cuenta', exact: true }).waitFor();
        // Without EXPO_PUBLIC_PRIVACY_URL in the build the notice is not drawn (manual gate approved-privacy-notice).
        assert.equal(await page.getByRole('link', { name: /Aviso de privacidad/ }).count(), 0, 'sin dirección no hay aviso de privacidad');
        // B-R2: «Cambiar contraseña» stands apart from «Cambiar de cuenta» and «Cerrar sesión».
        const change = await button('Cambiar contraseña').boundingBox();
        const other = await button('Cambiar de cuenta').boundingBox();
        assert.ok(change && other && other.y - (change.y + change.height) >= 12, '«Cambiar contraseña» va aparte');
        await fits('cuenta 174');
        await shot('174-cuenta');

        await button('Cambiar contraseña').click();
        await page.getByRole('heading', { name: 'Cambiar contraseña', exact: true }).waitFor();
        // NUBE-174D: «‹ Cuenta» on top of the view and no fixed help under «Contraseña nueva» (its rule comes as its error).
        const back = await button('Regresar a Cuenta').boundingBox();
        const title = await page.getByRole('heading', { name: 'Cambiar contraseña', exact: true }).boundingBox();
        assert.ok(back && title && back.y < title.y, '«‹ Cuenta» va arriba del título');
        assert.equal(await text(/^Al menos \d+ letras o números/).count(), 0, 'sin ayuda fija bajo la contraseña nueva');
        await button('Cambiar contraseña').click();
        await text('Escribe tu contraseña actual.').waitFor();
        await text('Usa al menos 8 letras o números.').waitFor();
        await fits('contraseña con errores');
        await shot('174-contrasena-errores');
        // A field with an error adds it to its name («Contraseña actual. Escribe tu contraseña actual.», review m8), so
        // each field is found by the start of its name (NUBE-174C).
        const current = page.getByRole('textbox', { name: /^Contraseña actual(\.|$)/ });
        await current.fill('mala');
        await button('Mostrar (Contraseña actual)').click();
        // react-native-web gives a field without keyboardType no `type`; shown, it is a plain text box. Both halves are
        // required: the field stops being a password and the button says «Ocultar» (NUBE-174E).
        assert.ok(await current.getAttribute('type') !== 'password'
          && await button('Ocultar (Contraseña actual)').count() === 1,
        '«Mostrar» deja ver la contraseña actual y el botón dice «Ocultar»');
        await page.getByRole('textbox', { name: /^Contraseña nueva(\.|$)/ }).fill('nueva-ficticia');
        await page.getByRole('textbox', { name: /^Repite la contraseña nueva(\.|$)/ }).fill('nueva-ficticia');
        await button('Cambiar contraseña').click();
        await text('Tu contraseña actual no es correcta.').waitFor();
        await current.fill('vieja-ficticia');
        await button('Cambiar contraseña').click();
        await text('Contraseña cambiada.').waitFor();
        await fits('contraseña cambiada');
        await shot('174-contrasena-lista');
        await button('Volver a Cuenta').click();
        await button('Cambiar contraseña').waitFor();
        await button('Cambiar contraseña').click();
        await button('Regresar a Cuenta').click();
        await button('Cambiar contraseña').waitFor();
      });

      await step('P-22: la administradora aprueba a quien espera, sin poder quitarse a sí misma', async () => {
        await account('?cuenta=admin');
        await text('Ana Ficticia').waitFor();
        // P-35 (#355): «Cuenta» folds «Personas» into one row that opens its own screen.
        await text('1 persona espera tu aprobación').waitFor();
        assert.equal(await button('Quitar acceso').count(), 0, 'Cuenta ya no muestra a cada persona');
        await shot('p35-cuenta');
        await button(/^Personas del taller/).click();
        await page.getByRole('heading', { name: 'Personas del taller' }).waitFor();
        await text('Correo sin confirmar: revisa que sea de alguien que conoces.').waitFor();
        await fits('personas');
        await shot('p22-personas');
        await button('Aprobar a Dora Ficticia').click();
        await page.getByText('Dora Ficticia', { exact: true }).filter({ visible: true }).first().waitFor();
        assert.equal(await button('Aprobar a Dora Ficticia').count(), 0, 'ya no espera');
        await headerClear('personas tras aprobar', 'Cuenta');
        // Three members besides herself can be removed; she cannot.
        assert.equal(await button('Quitar acceso').count(), 0, 'las acciones viven bajo la persona tocada');
        await button(/^Dora Ficticia,/).click();
        assert.equal(await button('Quitar acceso').count(), 1, 'solo la persona tocada muestra «Quitar acceso»');
        await shot('p22-aprobada');
        // Permisos: la propia fila no ofrece «Quitar acceso»; en otra, pide confirmación antes de quitar.
        await button(/^Ana Ficticia/).click();
        assert.equal(await button('Quitar acceso').count(), 0, 'la propia fila no ofrece «Quitar acceso»');
        await button(/^Dora Ficticia,/).click();
        await button('Quitar acceso').click();
        await page.getByLabel(/^¿Quitar el acceso de Dora/).filter({ visible: true }).first().waitFor();
        await button('Conservar').waitFor();
        await page.getByText('Dora Ficticia', { exact: false }).filter({ visible: true }).first().waitFor();
        await button('Conservar').click();
        assert.ok(await button(/^Dora Ficticia,/).count() >= 1, 'sin confirmar, Dora sigue con acceso');
      });

      await step('P-21: la colaboradora ve lo que puede cambiar y no ve «Personas»', async () => {
        await account('?cuenta=colaboradora');
        await text('Berta Ficticia').waitFor();
        await text(/^Colaboradora: cotiza, registra clientas y cambia pedidos y pagos/).waitFor();
        // Orquestador M1 (#292): it also says what she cannot change.
        await text('Catálogo, precios y reglas los cambia una administradora.').waitFor();
        assert.equal(await page.getByText('Personas', { exact: true }).count(), 0, 'sin Personas');
        assert.equal(await button(/^Personas del taller/).count(), 0, 'la colaboradora no ve la fila «Personas del taller»');
        assert.equal(await button('Quitar acceso').count() + await button(/^Aprobar a /).count(), 0, 'la colaboradora no puede quitar ni aprobar');
        assert.ok(await button('Cerrar sesión').isVisible(), '«Cerrar sesión» a la vista');
        assert.ok(await button('Cambiar de cuenta').isVisible(), '«Cambiar de cuenta» a la vista');
        await fits('colaboradora');
        await shot('p21-colaboradora');
      });

      await step('P-21: sin cuenta, «Crear cuenta» pide nombre, correo y la contraseña dos veces', async () => {
        await account('');
        await page.getByRole('tab', { name: 'Iniciar sesión', exact: true }).waitFor();
        await page.getByRole('tab', { name: 'Crear cuenta', exact: true }).click();
        await page.getByRole('textbox', { name: 'Tu nombre', exact: true }).fill('Dora Ficticia');
        await page.getByRole('textbox', { name: 'Correo', exact: true }).fill('dora@ejemplo.test');
        // NUBE-232B (#232, E-079 M1): 8 o más y no una común; la regla sale bajo su campo al enviar, sin ayuda fija.
        assert.equal(await text(/^Al menos \d+ letras o números/).count(), 0, 'sin ayuda fija bajo la contraseña');
        const signUpPassword = page.getByLabel(/^Contraseña(\.|$)/).filter({ visible: true });
        const signUpRepeat = page.getByLabel(/^Repite la contraseña(\.|$)/).filter({ visible: true });
        await signUpPassword.fill('corta12');
        await signUpRepeat.fill('corta12');
        await button('Crear cuenta y pedir acceso').click();
        await text('Usa al menos 8 letras o números.').waitFor();
        await signUpPassword.fill('Password');
        assert.equal(await text('Usa al menos 8 letras o números.').count(), 0, 'escribir quita el error');
        await signUpRepeat.fill('Password');
        await button('Crear cuenta y pedir acceso').click();
        await text('Esa contraseña es muy común; elige otra.').waitFor();
        await shot('p21-crear-comun');
        await signUpPassword.fill('clave-ficticia');
        assert.ok(await button('Crear cuenta y pedir acceso').isDisabled(), 'sin repetir la contraseña no se envía');
        await signUpRepeat.fill('clave-ficticia');
        await fits('crear cuenta');
        await headerClear('crear cuenta');
        // Orquestador M2 (#292): one task on the screen, and at 360 × 800 its button shows without scrolling.
        assert.equal(await page.getByText('Este teléfono', { exact: true }).count(), 0, 'sin «Este teléfono» al crear cuenta');
        if (percent === 100) {
          await page.evaluate(() => document.querySelectorAll('*').forEach((node) => { if (node.scrollTop) node.scrollTop = 0; }));
          const box = await button('Crear cuenta y pedir acceso').boundingBox();
          assert.ok(box && box.y + box.height <= height, `«Crear cuenta y pedir acceso» se ve sin desplazar (${box?.y}+${box?.height} de ${height})`);
        }
        await shot('p21-crear');
        await button('Crear cuenta y pedir acceso').click();
        await text(/^Listo: tu solicitud llegó a las administradoras/).waitFor();
        // The note sits under the button that sent the request, not above the title.
        const sent = await button('Crear cuenta y pedir acceso').boundingBox();
        const note = await text(/^Listo: tu solicitud llegó a las administradoras/).boundingBox();
        assert.ok(sent && note && note.y > sent.y, '«Listo…» va debajo de «Crear cuenta y pedir acceso»');
        // Bring the switch into view first, as her finger would: what is measured is the switch itself, not the scroll.
        await page.getByRole('tab', { name: 'Iniciar sesión', exact: true }).scrollIntoViewIfNeeded();
        const title = await page.getByRole('heading', { name: 'Cuenta', exact: true }).boundingBox();
        await page.getByRole('tab', { name: 'Iniciar sesión', exact: true }).click();
        await page.getByRole('textbox', { name: 'Correo de tu cuenta', exact: true }).waitFor();
        assert.equal(await page.getByText('Este teléfono', { exact: true }).count(), 0, 'sin «Este teléfono» al iniciar sesión');
        const titleAfter = await page.getByRole('heading', { name: 'Cuenta', exact: true }).boundingBox();
        assert.equal(Math.round(titleAfter?.y ?? -1), Math.round(title?.y ?? -2), 'el título no salta al cambiar a «Iniciar sesión»');
        await shot('p21-entrar');
      });

      assert.deepEqual(errors, [], `${size}: errores en la consola`);
      await context.close();
    }
  } finally {
    await browser?.close();
    await new Promise((done) => server ? server.close(done) : done());
    await rm(folder, { recursive: true, force: true });
  }
});
