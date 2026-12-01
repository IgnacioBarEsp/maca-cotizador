// MACA_PLAYWRIGHT_MODULE may point to a local Playwright entry point.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const captures = process.env.MACA_CLIENT_CAPTURE_DIR;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const photo = resolve(import.meta.dirname, '../../../landing/assets/fotos/demo-rosas-pastel.webp');

test('Clientes en Edge a 360 × 800', { timeout: 180_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-client-relationships-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, {
      fixture: 'client-relationships', wrapper: 'ClientRelationshipsFixture', photo,
    }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(10000);
    const errors = [];
    const warnings = new Set();
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
      if (message.type() === 'warning') warnings.add(message.text());
    });
    const url = 'http://127.0.0.1:' + server.address().port;
    const button = (name) => page.getByRole('button', { name, exact: true });
    const text = (value) => page.getByText(value, { exact: true }).filter({ visible: true });
    const lia = button('Lía Ficticia, 6 pedidos, Clienta de casa');
    const name = button('Editar nombre, Lía Ficticia');
    const note = button('Editar nota, Prefiere peonías blancas');
    const clientsTab = page.getByRole('tab', { name: 'Clientes', exact: true });
    const clientsBack = button('Regresar a Clientes');
    const profileBack = button('Regresar a Ficha');
    const newQuote = button('Nueva cotización');
    const quoteState = () => page.evaluate(() => globalThis.quoteState());
    const openClients = async (reading = '') => {
      await page.goto(url + reading);
      await clientsTab.click();
    };
    async function capture(file) {
      if (!captures) return;
      const dir = resolve(captures);
      await mkdir(dir, { recursive: true });
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await page.screenshot({ path: join(dir, file + '.png'), animations: 'disabled' });
    }
    async function target(locator) {
      const box = await locator.boundingBox();
      assert.ok(box && box.width >= 48 && box.height >= 48, JSON.stringify(box));
    }
    async function focus(label) {
      const field = page.getByRole('textbox', { name: label, exact: true });
      await field.waitFor();
      assert.equal(await field.evaluate((node) => document.activeElement === node), true);
      return field;
    }

    await suite.test('lista con búsqueda, relación, alta y objetivos de 48 px', async () => {
      await openClients();
      const search = page.getByRole('searchbox', { name: 'Buscar por nombre o teléfono' })
        .or(page.getByRole('textbox', { name: 'Buscar por nombre o teléfono' }));
      await lia.waitFor();
      await button('Ada Ficticia, 3 pedidos').waitFor();
      await button('Cora Ficticia, 1 pedido').waitFor();
      await button('Pía Ficticia, 2 cotizaciones').waitFor();
      await button('Nora Ficticia, 1 cotización').waitFor();
      await button('Vera Ficticia, Nueva').waitFor();
      await target(search);
      await target(lia);
      await target(button('Agregar clienta'));
      assert.ok(await lia.getByText('Lía Ficticia').evaluate((node) => getComputedStyle(node).fontFamily.includes('LibreCaslonText')));
      await capture('edge-lista');
      await search.fill('LIA');
      assert.equal(await button('Ada Ficticia, 3 pedidos').count(), 0);
      await lia.waitFor();
      await search.fill('(555) 000-0001');
      await lia.waitFor();
      await search.fill('');
      await button('Agregar clienta').click();
      await text('Nueva ficha').waitFor();
      await clientsBack.click();
      await lia.waitFor();
    });

    await suite.test('ficha 5 de 8, edición enfocada e historial con retorno', async () => {
      await lia.press('Enter');
      await name.waitFor();
      await text('Te escribe por WhatsApp · desde marzo').waitFor();
      await text('Clienta de casa').waitFor();
      await page.getByText(/5 de 8 cotizaciones se volvieron pedido/).waitFor();
      const ribbon = page.locator('[aria-hidden=true]').filter({ visible: true }).evaluateAll((nodes) =>
        nodes.find((node) => node.firstElementChild?.style.width === '62.5%')?.firstElementChild?.style.width);
      assert.equal(await ribbon, '62.5%');
      assert.equal(await button('Editar ficha').count(), 0);
      for (const locator of [clientsBack, name, note, button('Escribir'), button('Llamar'), newQuote]) await target(locator);
      assert.ok(await note.getByText('Prefiere peonías blancas').evaluate((node) => getComputedStyle(node).borderBottomColor === 'rgb(125, 138, 150)'));
      const order = button('Peonías de papel, 30 de noviembre, Pedido');
      const quote = button('Tulipanes de muestra, 2 de noviembre, Cotización');
      for (const row of [order, quote]) await target(row);
      assert.equal(await button('Peonías de papel, 30 de noviembre, Cotización').count(), 0);
      await capture('edge-ficha-5-de-8');
      await order.click();
      await text('D1-0001').waitFor();
      await clientsBack.click();
      await name.waitFor();
      await quote.click();
      await clientsBack.waitFor();
      await clientsBack.click();
      await name.waitFor();
      await name.press('Enter');
      const nameBox = await focus('Nombre');
      await capture('edge-editor-nombre');
      await nameBox.fill('Lía de prueba');
      await profileBack.click();
      await name.waitFor();
      await note.click();
      const noteBox = await focus('Nota (opcional)');
      await capture('edge-editor-nota');
      await noteBox.fill('Peonías los viernes');
      await button('Guardar ficha').click();
      await button('Editar nota, Peonías los viernes').waitFor();
      await name.waitFor();
    });

    await suite.test('cotización preasignada, cancelación y regreso sin escritura', async () => {
      const before = await quoteState();
      await newQuote.click();
      await text('Desde un ramo').waitFor();
      await clientsBack.click();
      await name.waitFor();
      assert.deepEqual(await quoteState(), before);
      await newQuote.click();
      await page.getByRole('button', { name: /Ramo de muestra/ }).click();
      await text('Cotización desde un ramo').waitFor();
      const assigned = page.getByRole('button', { name: /Lía Ficticia.*Cambiar cliente/ });
      await assigned.evaluate((row) => row.scrollIntoView({ block: 'end', inline: 'nearest' }));
      await capture('edge-cotizacion-preasignada');
      assert.equal(await page.getByText('¿Para quién es?', { exact: true }).count(), 0);
      await assigned.click();
      await text('¿Para quién es?').waitFor();
      await lia.waitFor();
      await button('Regresar a Cotización').click();
      await clientsBack.click();
      await name.waitFor();
      assert.deepEqual(await quoteState(), before);

      await newQuote.click();
      await page.getByRole('button', { name: /Ramo de muestra/ }).click();
      await page.getByRole('textbox', { name: 'Nombre del ramo en la tarjeta' }).fill('Ramo asignado de prueba');
      await clientsBack.click();
      await name.waitFor();
      const after = await quoteState();
      const draft = after.find(({ id }) => !before.some((previous) => previous.id === id));
      assert.equal(after.length, before.length + 1);
      assert.equal(draft?.status, 'borrador');
      assert.equal(draft?.clientId, await page.evaluate(() => globalThis.liaId));
    });

    await suite.test('sin teléfono y con lectura parcial solo aparecen cifras justificadas', async () => {
      for (const reading of ['', 'known', 'unknown']) {
        await openClients(reading ? '?read=' + reading : '');
        const warning = reading === 'known' ? 'Cifras incompletas' : 'Algunas cifras pueden estar incompletas';
        if (reading === 'unknown') await text(warning).waitFor();
        const row = reading === 'known' ? 'Vera Ficticia, Cifras incompletas'
          : reading === 'unknown' ? 'Vera Ficticia' : 'Vera Ficticia, Nueva';
        await button(row).click();
        assert.equal(await button('Escribir').isDisabled(), true);
        assert.equal(await button('Llamar').isDisabled(), true);
        await button('Agregar nota').waitFor();
        await text(reading ? warning : 'Todavía no hay cotizaciones enviadas').waitFor();
        if (reading) assert.equal(await text('Todavía no hay cotizaciones enviadas').count(), 0);
        assert.doesNotMatch(await page.locator('body').innerText(), /0 de 0|NaN/);
      }
    });

    await suite.test('conserva la validación, el teléfono, el canal y el aviso de ficha duplicada', async () => {
      await openClients();
      await button('Vera Ficticia, Nueva').click();
      await button('Editar nombre, Vera Ficticia').click();
      const nameBox = await focus('Nombre');
      const phone = page.getByRole('textbox', { name: 'Teléfono (opcional)', exact: true });
      await nameBox.fill('');
      await button('Guardar ficha').click();
      await text('Escribe el nombre.').waitFor();
      await page.getByRole('textbox', { name: 'Nombre. Escribe el nombre.' }).fill('Vera Ficticia');
      await phone.fill('(555) 000-0001');
      await button('Guardar ficha').click();
      await text('Ese teléfono ya está en la ficha de Lía Ficticia.').waitFor();
      await phone.fill('(555) 000-0002');
      await page.getByText('Instagram', { exact: true }).click();
      await button('Guardar ficha').click();
      await text('Te escribe por Instagram · desde marzo').waitFor();
      assert.equal(await button('Escribir').isEnabled(), true);
      await button('Editar nombre, Vera Ficticia').click();
      assert.equal(await phone.inputValue(), '+525550000002');
    });

    for (const warning of warnings) suite.diagnostic('Aviso de Edge: ' + warning);
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
    // mkdtemp owns this single child of the system's temporary directory.
    if (dirname(folder) === resolve(tmpdir())) await rm(folder, { recursive: true, force: true });
  }
});
