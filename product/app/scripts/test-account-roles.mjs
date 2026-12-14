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
      const headerClear = async (name) => {
        const covered = await page.evaluate(() => {
          const back = [...document.querySelectorAll('[aria-label="Regresar a Ajustes"]')].find((node) => node.getClientRects().length);
          if (!back) return ['sin «‹ Ajustes»'];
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
        });
        assert.deepEqual(covered, [], `${name}: algo se dibuja encima de «‹ Ajustes»`);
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

      await step('P-22: la administradora aprueba a quien espera, sin poder quitarse a sí misma', async () => {
        await account('?cuenta=admin');
        await text('Ana Ficticia').waitFor();
        await text('Personas').waitFor();
        await text('1 persona espera tu aprobación').waitFor();
        await text('Correo sin confirmar: revisa que sea de alguien que conoces.').waitFor();
        await fits('personas');
        await shot('p22-personas');
        await button('Aprobar a Dora Ficticia').click();
        await page.getByText('Dora Ficticia', { exact: true }).filter({ visible: true }).first().waitFor();
        assert.equal(await button('Aprobar a Dora Ficticia').count(), 0, 'ya no espera');
        await headerClear('personas tras aprobar');
        // Three members besides herself can be removed; she cannot.
        assert.equal(await button('Quitar acceso').count(), 3, 'cada persona menos ella tiene «Quitar acceso»');
        await shot('p22-aprobada');
      });

      await step('P-21: la colaboradora ve lo que puede cambiar y no ve «Personas»', async () => {
        await account('?cuenta=colaboradora');
        await text('Berta Ficticia').waitFor();
        await text(/^Colaboradora: cotiza, registra clientas y cambia pedidos y pagos/).waitFor();
        // Orquestador M1 (#292): it also says what she cannot change.
        await text('Catálogo, precios y reglas los cambia una administradora.').waitFor();
        assert.equal(await page.getByText('Personas', { exact: true }).count(), 0, 'sin Personas');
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
        await page.getByLabel('Contraseña', { exact: true }).filter({ visible: true }).fill('clave-ficticia');
        assert.ok(await button('Crear cuenta y pedir acceso').isDisabled(), 'sin repetir la contraseña no se envía');
        await page.getByLabel('Repite la contraseña', { exact: true }).filter({ visible: true }).fill('clave-ficticia');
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
