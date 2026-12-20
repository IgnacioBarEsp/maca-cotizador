// #597 (P-122 A-R2 + S1-R2) · Recorrido de laboratorio en Edge a 360 × 800: del borrador a Apartar en un toque, «Volver»
// en Apartar regresa al borrador con el formulario intacto, una pestaña en Apartar también deshace, salir del borrador
// por «Volver» o por la barra guarda, lo que no se puede guardar pregunta antes de perderse, y el foco sigue al usuario. Datos sintéticos de
// Workspace117Fixture (?desk=1&review=1). MACA_PLAYWRIGHT_MODULE es obligatorio; MACA_FIXTURE_WEB reutiliza una
// fixture ya compilada y MACA_BOOK597_CAPTURE_DIR guarda las capturas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const SAVED = 'Borrador guardado en Mis cotizaciones';
const UNAVAILABLE = 'Esta función aún no está disponible.';

test('#597 apartar desde el borrador', { timeout: 420000 }, async () => {
  let server;
  let browser;
  const errors = [];
  const cap = process.env.MACA_BOOK597_CAPTURE_DIR || '';
  try {
    if (cap) await mkdir(cap, { recursive: true });
    const web = process.env.MACA_FIXTURE_WEB
      ? resolve(process.env.MACA_FIXTURE_WEB)
      : await buildRouteFixture(await mkdtemp(join(tmpdir(), 'book-597-')), { fixture: 'Workspace117Fixture', wrapper: 'Workspace117Fixture' });
    server = await serveRouteFixture(web);
    const origin = 'http://127.0.0.1:' + server.address().port;
    const url = (o) => origin + '/?' + new URLSearchParams(Object.entries(o).map(([k, v]) => [k, String(v)])).toString();
    const { chromium } = await import(pathToFileURL(process.env.MACA_PLAYWRIGHT_MODULE).href);
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 360, height: 800 }, deviceScaleFactor: 2 });
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console error ' + m.text().slice(0, 150)); });
    await page.route('**/*', async (route) => {
      const u = new URL(route.request().url());
      if (u.origin === origin) return u.pathname === '/favicon.ico' ? route.fulfill({ status: 204 }) : route.continue();
      if (['data:', 'blob:', 'about:'].includes(u.protocol)) return route.continue();
      errors.push('external ' + u.origin);
      return route.abort();
    });

    const T = (id) => page.getByTestId(id);
    const settle = async (ms = 160) => { await page.evaluate(async () => { await document.fonts.ready; }); await page.waitForTimeout(ms); };
    const shot = async (name) => { if (cap) await page.screenshot({ path: join(cap, name), animations: 'disabled' }); };
    const handoffs = async () => Number(await page.evaluate(() => document.body.dataset.n ?? '0'));
    const lastKind = async () => await page.evaluate(() => document.body.dataset.last ?? '');
    const text = async (id) => ((await T(id).textContent()) ?? '').trim();
    const gone = async (id) => T(id).waitFor({ state: 'detached' });
    const go = async (o) => { await page.goto(url({ desk: 1, offline: 1, review: 1, ...o }), { waitUntil: 'load' }); await T('home-start').waitFor(); await settle(); };
    const noUnavailable = async () => assert.equal(await page.getByText(UNAVAILABLE).count(), 0, 'sin aviso falso');
    const focused = async () => await page.evaluate(() => {
      const el = document.activeElement;
      return el === null ? '' : (el.getAttribute('data-testid') || el.tagName.toLowerCase() + ':' + (el.textContent || '').trim().slice(0, 40));
    });
    const addS1 = async () => {
      await T('editor-addLine').click(); await T('supply-dialog').waitFor();
      await T('supply-search').fill('Rosa'); await T('supply-row-s1').click(); await gone('supply-dialog');
    };
    const draft = async (name, job, two) => {
      await T('home-start').click(); await T('editor-body').waitFor();
      await T('editor-name').fill(name);
      if (await T('editor-job').count() === 0) await T('editor-job-toggle').click();
      await T('editor-job').fill(job);
      await addS1();
      if (two) {
        await T('editor-compare').click(); await T('second-dialog').waitFor();
        await T('second-row-b1').click(); await gone('second-dialog');
        await page.waitForFunction(() => document.querySelector('[data-testid="editor-option-1"]')?.getAttribute('aria-pressed') === 'true');
      }
      await settle();
    };

    // 1 · Una opción: el pie dice «Apartar pedido».
    await go({});
    await draft('Ramo azul', 'Aniversario', false);
    assert.equal(await text('editor-book'), 'Apartar pedido');

    // 2 · Dos opciones: el pie nombra la opción a la vista y un toque abre Apartar sin pasar por el anfitrión.
    await go({});
    await draft('Ramo azul', 'Aniversario', true);
    assert.equal(await text('editor-book'), 'Apartar opción 2');
    await T('editor-book').scrollIntoViewIfNeeded();
    await shot('despues-editor-dos.png');
    await T('editor-book').click();
    await T('book-page').waitFor();
    await settle(300);
    assert.equal(await handoffs(), 0, 'Apartar no pasa por el anfitrión');
    await noUnavailable();
    assert.equal(await text('book-option'), 'Opción 2 · Brisa · Normal', 'Apartar dice qué opción se aparta');
    assert.equal(await focused(), 'h1:Apartar el pedido', 'el foco llega a Apartar');
    await shot('despues-apartar.png');
    // Lo escrito en Apartar sobrevive a «Volver» y a apartar otra vez la misma opción.
    await page.getByLabel('Fecha', { exact: true }).fill('2026-12-24');

    // 3 · «Volver» en Apartar deshace la aceptación y el envío y reabre el mismo borrador.
    await T('book-back').click();
    await T('editor-body').waitFor();
    await settle(300);
    assert.equal(await T('book-page').count(), 0);
    assert.equal(await text('editor-book'), 'Apartar opción 2', 'vuelve a la opción que se apartaba');
    assert.equal(await focused(), 'editor-book', 'el foco vuelve a «Apartar opción 2»');
    await page.getByText('Borrador', { exact: true }).waitFor();
    await page.getByText('Aniversario').first().waitFor();
    await T('editor-option-0').click();
    assert.equal(await T('editor-name').inputValue(), 'Ramo azul');
    await T('editor-option-1').click();
    await shot('despues-volver-de-apartar.png');
    await T('editor-book').click();
    await T('book-page').waitFor();
    assert.equal(await page.getByLabel('Fecha', { exact: true }).inputValue(), '2026-12-24', 'el formulario de Apartar se conserva');
    // 3b · Una pestaña en Apartar también deshace: la cotización vuelve a Borradores y el anfitrión recibe la navegación.
    await T('tab-agenda').click();
    await page.waitForFunction(() => document.body.dataset.n === '1');
    assert.equal(await lastKind(), 'navigation');
    await T('home-start').waitFor();
    await page.getByRole('button', { name: 'Mis cotizaciones' }).click();
    await T('draft-filter-5').click();
    await page.getByText('No tienes apartados pendientes.').waitFor();
    await T('draft-filter-1').click();
    await page.locator('[data-testid^="draft-row-"], [data-testid="draft-resume"]').filter({ hasText: 'Aniversario' }).first().waitFor();
    // 3c · Abierto desde Mis cotizaciones, «Volver» del borrador regresa a la lista.
    await page.locator('[data-testid^="draft-row-"], [data-testid="draft-resume"]').filter({ hasText: 'Aniversario' }).first().click();
    await T('editor-body').waitFor();
    await settle();
    await T('editor-back').click();
    await T('draft-search').waitFor();
    await page.getByText(SAVED).waitFor();
    // Vuelve a la pestaña elegida («Borradores») con el foco en el título de la lista.
    const underline = async (id) => await T(id).evaluate((el) => getComputedStyle(el).borderBottomColor);
    assert.notEqual(await underline('draft-filter-1'), await underline('draft-filter-0'), 'la lista vuelve en Borradores');
    assert.notEqual(await underline('draft-filter-1'), 'rgba(0, 0, 0, 0)', 'Borradores lleva la línea de la pestaña activa');
    await page.waitForFunction(() => (document.activeElement?.textContent || '').includes('Mis cotiza'));
    await shot('despues-volver-a-la-lista.png');
    await T('draft-back').click(); await T('home-start').waitFor();
    await go({});
    await draft('Ramo azul', 'Aniversario', true);

    // 4 · «Volver» del borrador guarda y vuelve a Cotizar con el aviso; la cotización sigue en Borradores.
    await T('editor-back').click();
    await T('home-start').waitFor();
    await page.getByText(SAVED).waitFor();
    assert.equal(await handoffs(), 0, '«Volver» no pasa por el anfitrión');
    await noUnavailable();
    await shot('despues-volver-borrador.png');
    await page.getByRole('button', { name: 'Mis cotizaciones' }).click();
    await T('draft-search').waitFor();
    await page.locator('[data-testid^="draft-row-"], [data-testid="draft-resume"]').filter({ hasText: 'Aniversario' }).first().waitFor();
    await T('draft-filter-2').click();
    await page.waitForFunction(() => document.body.textContent.includes('No hay cotizaciones por responder.'));
    await T('draft-back').click(); await T('home-start').waitFor();

    // 5 · Una pestaña de la barra con el borrador abierto guarda y entrega la navegación ya guardada.
    await go({});
    await draft('Brisa', 'Fiesta', false);
    await T('tab-agenda').click();
    await page.waitForFunction(() => document.body.dataset.n === '1');
    assert.equal(await lastKind(), 'navigation');
    await T('home-start').waitFor();
    await page.getByRole('button', { name: 'Mis cotizaciones' }).click();
    await page.locator('[data-testid^="draft-row-"], [data-testid="draft-resume"]').filter({ hasText: 'Fiesta' }).first().waitFor();

    // 6 · Sin permiso de pedidos el pie solo ofrece «Revisar mensaje» (variante B para esa cuenta).
    await go({ noOrders: 1 });
    await draft('Ramo azul', 'Aniversario', false);
    assert.equal(await T('editor-book').count(), 0, 'sin permiso no hay «Apartar pedido»');
    await T('editor-preview').scrollIntoViewIfNeeded();
    await shot('despues-sin-permiso.png');

    // 6b · Lo escrito que no se puede guardar pregunta antes de perderse; «Seguir editando» se queda y conserva todo.
    await go({});
    await T('home-start').click(); await T('editor-body').waitFor();
    if (await T('editor-job').count() === 0) await T('editor-job-toggle').click();
    await T('editor-job').fill('Sin flores todavía');
    await settle();
    await T('editor-back').click();
    await T('leave-sheet').waitFor();
    assert.equal(await focused(), 'leave-stay', 'el foco empieza en «Seguir editando»');
    await shot('despues-no-se-pudo-guardar.png');
    await T('leave-stay').click();
    await gone('leave-sheet');
    assert.equal(await T('editor-job').inputValue(), 'Sin flores todavía');
    await T('editor-back').click();
    await T('leave-discard').click();
    await T('home-start').waitFor();
    assert.equal(await page.getByText(SAVED).count(), 0, 'salir sin guardar no dice que guardó');
    // Un borrador nuevo sin nada escrito sale sin preguntar.
    await T('home-start').click(); await T('editor-body').waitFor(); await settle();
    await T('editor-back').click();
    await T('home-start').waitFor();
    assert.equal(await T('leave-sheet').count(), 0);

    // 7 · Texto al 200 %: el pie sigue entero.
    await go({ scale: 2 });
    await draft('Ramo azul', 'Aniversario', true);
    await T('editor-book').scrollIntoViewIfNeeded();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    assert.equal(overflow, false, 'sin desborde horizontal al 200 %');
    await shot('despues-editor-dos-200.png');

    assert.deepEqual(errors, []);
  } finally {
    if (browser) await browser.close().catch(() => undefined);
    if (server) await new Promise((done) => server.close(() => done()));
  }
});
