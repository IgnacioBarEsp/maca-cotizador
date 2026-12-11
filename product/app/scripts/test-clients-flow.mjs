// P-05 (#250): walkthrough of F-10 «Clientas» in Edge. It counts the taps of the usual case (open a client and write her
// phone), the long one (plus a note, reaching somebody who already exists, quoting and coming back) and a new client,
// and checks that nothing is written before «Guardar clienta», the repeated phone, the equal name, the kept draft, the
// 48 px fields and the sheet with the keyboard open, at 360 × 800 and at 320 with the text at 200 %. Fictitious data only.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { brokenWords, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const captureDir = process.env.MACA_CLIENTS_FLOW_CAPTURE_DIR;
const { chromium } = await import(process.env.MACA_PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.MACA_PLAYWRIGHT_MODULE)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const photo = resolve(import.meta.dirname, '../../../docs/residencia/landing-archivo/assets/fotos/demo-rosas-pastel.webp');
// A phone keyboard takes about 300 px of a 800 px screen.
const KEYBOARD = 300;

test('F-10 Clientas (P-05) en Edge', { timeout: 300_000 }, async (suite) => {
  const folder = await mkdtemp(join(await realpath(tmpdir()), 'maca-clients-flow-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'client-relationships', wrapper: 'ClientRelationshipsFixture', photo }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(10000);
    const url = 'http://127.0.0.1:' + server.address().port;
    await page.route(/^https?:/, (route) => route.request().url().startsWith(url + '/') ? route.continue() : route.abort());
    const errors = [];
    const warnings = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
      if (message.type() === 'warning') warnings.push(message.text());
    });
    const button = (name) => page.getByRole('button', { name, exact: true }).filter({ visible: true });
    const field = (name) => page.getByRole('textbox', { name, exact: true });
    const text = (value) => page.getByText(value, { exact: true }).filter({ visible: true });
    const search = page.getByRole('searchbox', { name: 'Buscar por nombre o teléfono' })
      .or(page.getByRole('textbox', { name: 'Buscar por nombre o teléfono' }));
    const clientsTab = page.getByRole('tab', { name: 'Clientes', exact: true });
    const sheet = page.getByTestId('new-client-sheet');
    const lia = button('Lía Ficticia, 6 pedidos, Clienta de casa');
    const people = () => page.evaluate(() => globalThis.clientState());
    const counts = {};
    let taps = 0;
    const tap = async (control) => { taps += 1; await control.click(); };
    const write = async (control, value) => { taps += 1; await control.fill(value); };
    const focused = (name) => page.waitForFunction((label) => document.activeElement?.getAttribute('aria-label') === label, name);
    const target = async (control) => {
      const box = await control.boundingBox();
      assert.ok(box && box.width >= 48 && box.height >= 48, JSON.stringify(box));
    };
    const noSideScroll = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    const capture = async (name) => {
      if (!captureDir) return;
      await mkdir(captureDir, { recursive: true });
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await page.waitForTimeout(150);
      await page.screenshot({ path: join(captureDir, name + '.png'), animations: 'disabled' });
    };
    const enter = async () => {
      await page.goto(url);
      await clientsTab.waitFor();
      taps = 0;
      await tap(clientsTab);
      await lia.waitFor();
    };
    // Inside the part of the window the keyboard leaves free.
    const inReach = async (control, bottom) => {
      const box = await control.boundingBox();
      assert.ok(box && box.y >= 0 && box.y + box.height <= bottom + 1, JSON.stringify({ box, bottom }));
    };

    await suite.test('caso usual: abrir una ficha y ponerle el teléfono', async () => {
      await enter();
      assert.equal(await search.getAttribute('placeholder'), 'Nombre o teléfono');
      await capture('p05-inicio');
      await tap(button('Vera Ficticia, Nueva'));
      await tap(button('Editar teléfono'));
      await focused('Teléfono');
      await write(field('Teléfono'), '55 5000 0002');
      await capture('p05-ficha-telefono');
      counts.usual = taps;
      assert.equal(taps, 4);
    });

    await suite.test('caso largo: nota, llegar a quien ya existe, cotizar y volver, sin dejar una ficha repetida', async () => {
      // Continues the usual case; leaving the phone by tapping the note saves it.
      const before = (await people()).length;
      await tap(button('Agregar nota'));
      await focused('Nota');
      await write(field('Nota'), 'Le gustan los tonos durazno');
      await tap(button('Regresar a Clientes'));
      await tap(search);
      await write(search, 'lia');
      await lia.waitFor();
      await button('Agregar «lia»').waitFor();
      await capture('p05-buscar');
      await tap(lia);
      await button('Editar teléfono, 55 5000 0001').waitFor();
      await capture('p05-ficha');
      await tap(button('Cotizar'));
      await text('Desde un ramo').waitFor();
      await tap(button('Regresar a Clientes'));
      await tap(button('Regresar a Clientes'));
      await lia.waitFor();
      const after = await people();
      counts.long = taps;
      counts.repeated = after.length - before;
      const vera = after.find(({ name }) => name === 'Vera Ficticia');
      assert.deepEqual([vera.phone, vera.notes], ['+525550000002', 'Le gustan los tonos durazno']);
      assert.equal(taps, 13);
      assert.equal(counts.repeated, 0);
    });

    await suite.test('clienta nueva: nada se guarda hasta «Guardar clienta» y la ficha queda lista para cotizar', async () => {
      await enter();
      const before = await people();
      await tap(search);
      await write(search, 'Alma Ficticia');
      const add = button('Agregar «Alma Ficticia»');
      await target(add);
      await tap(add);
      await page.getByRole('dialog', { name: 'Clienta nueva' }).waitFor();
      await focused('Teléfono');
      assert.equal(await field('Nombre').inputValue(), 'Alma Ficticia');
      for (const control of [field('Nombre'), field('Teléfono'), button('Cancelar'), button('Guardar clienta')]) await target(control);
      await capture('p05-hoja');
      await write(field('Teléfono'), '55 5000 0049');
      assert.deepEqual(await people(), before);
      await tap(button('Guardar clienta'));
      await button('Editar nombre, Alma Ficticia').waitFor();
      await button('Editar teléfono, 55 5000 0049').waitFor();
      const after = await people();
      assert.equal(after.length, before.length + 1);
      await capture('p05-ficha-nueva');
      await tap(button('Cotizar'));
      await text('Desde un ramo').waitFor();
      counts.created = taps;
      assert.equal(taps, 7);
    });

    await suite.test('un teléfono repetido nombra a su dueña y lleva a su ficha sin crear otra', async () => {
      await enter();
      const before = await people();
      await button('Agregar clienta').click();
      await focused('Nombre');
      assert.equal(await button('Guardar clienta').isDisabled(), true);
      await capture('p05-hoja-vacia');
      await field('Nombre').fill('Lia');
      await field('Nombre').press('Enter');
      await focused('Teléfono');
      await field('Teléfono').fill('(555) 000-0001');
      await text('Ese teléfono es de').waitFor();
      await sheet.getByText('Lía Ficticia', { exact: true }).waitFor();
      await sheet.getByText('6 pedidos', { exact: true }).waitFor();
      assert.equal(await button('Guardar clienta').count(), 0);
      // Minimum personal data: the phone on screen is the one she typed, and the other file's note does not show.
      assert.doesNotMatch(await sheet.innerText(), /\+52|peonías/i);
      await capture('p05-repetido');
      await field('Teléfono').press('Enter');
      assert.deepEqual(await people(), before);
      await button('Usar esa ficha').click();
      await button('Editar nombre, Lía Ficticia').waitFor();
      assert.deepEqual(await people(), before);
    });

    await suite.test('un nombre igual avisa, abre su ficha o deja guardar', async () => {
      await enter();
      const before = await people();
      await button('Agregar clienta').click();
      await field('Nombre').fill('vera ficticia');
      await text('Ya está').waitFor();
      const same = button('Ya está Vera Ficticia, abrir su ficha');
      await target(same);
      assert.equal(await button('Guardar clienta').isEnabled(), true);
      await capture('p05-nombre-igual');
      await same.click();
      await button('Editar nombre, Vera Ficticia').waitFor();
      assert.deepEqual(await people(), before);
      await button('Regresar a Clientes').click();
      await button('Agregar clienta').click();
      assert.equal(await field('Nombre').inputValue(), 'vera ficticia');
      await button('Guardar clienta').click();
      await button('Editar nombre, vera ficticia').waitFor();
      assert.equal((await people()).length, before.length + 1);
    });

    await suite.test('cancelar o Escape no guarda y conserva lo escrito solo para esa búsqueda', async () => {
      await enter();
      const before = await people();
      await search.fill('Alma');
      await button('Agregar «Alma»').click();
      await field('Nombre').fill('Alma Ficticia');
      await field('Teléfono').fill('55 5000');
      await button('Guardar clienta').click();
      await text('Revisa el número o deja el campo vacío.').waitFor();
      await capture('p05-telefono-a-medias');
      await button('Cancelar').click();
      await sheet.waitFor({ state: 'detached' });
      assert.equal(await search.inputValue(), 'Alma');
      await button('Agregar «Alma»').click();
      assert.deepEqual([await field('Nombre').inputValue(), await field('Teléfono').inputValue()], ['Alma Ficticia', '55 5000']);
      await page.keyboard.press('Escape');
      await sheet.waitFor({ state: 'detached' });
      await search.fill('Berta');
      await button('Agregar «Berta»').click();
      assert.deepEqual([await field('Nombre').inputValue(), await field('Teléfono').inputValue()], ['Berta', '']);
      await button('Cancelar').click();
      assert.deepEqual(await people(), before);
    });

    await suite.test('el «+» del título no trae los datos de la persona anterior', async () => {
      await enter();
      await button('Agregar clienta').click();
      await field('Nombre').fill('Alma Ficticia');
      await field('Teléfono').fill('55 5000 0049');
      await button('Cancelar').click();
      await button('Agregar clienta').click();
      assert.deepEqual([await field('Nombre').inputValue(), await field('Teléfono').inputValue()], ['', '']);
      await button('Cancelar').click();
      // The icon ends where the rows end (mock B), inside its 48 px target.
      const icon = await button('Agregar clienta').locator('svg').boundingBox();
      const row = await lia.boundingBox();
      assert.ok(Math.abs(icon.x + icon.width - row.x - row.width) <= 2, JSON.stringify({ icon, row }));
      await target(button('Agregar clienta'));
      await capture('p05-mas-alineado');
    });

    await suite.test('un teléfono al que le faltan o le sobran dígitos no crea ninguna ficha', async () => {
      await enter();
      const before = await people();
      for (const partial of ['5000 0001', '55 5000 008', '55 5000 00012', '+52 55 5000 001']) {
        await search.fill(partial);
        assert.equal(await page.getByRole('button', { name: /^Agregar «/ }).count(), 0, partial);
        await button('Agregar clienta').click();
        await field('Nombre').fill('Lia Ficticia Dos');
        await field('Teléfono').fill(partial);
        await button('Guardar clienta').click();
        await text('Revisa el número o deja el campo vacío.').waitFor();
        await button('Cancelar').click();
      }
      assert.deepEqual(await people(), before);
      // Copied from WhatsApp, with its invisible direction marks.
      await search.fill('\u202A+52 55 5000 0001\u202C');
      await lia.waitFor();
      assert.equal(await page.getByRole('button', { name: /^Agregar «/ }).count(), 0);
      await search.fill('');
      await lia.click();
      await button('Editar teléfono, 55 5000 0001').click();
      await field('Teléfono').fill('55 5000 001');
      await field('Teléfono').press('Enter');
      await text('Revisa el número o deja el campo vacío.').waitFor();
      assert.deepEqual(await people(), before);
    });

    await suite.test('un «+» de más ofrece a quien ya tiene ese teléfono y deja guardar un número de otro país', async () => {
      await enter();
      const before = await people();
      await search.fill('+55 5000 0001');
      await lia.waitFor();
      await button('Agregar «+55 5000 0001»').click();
      const hers = button('Sin el «+», es el teléfono de Lía Ficticia, abrir su ficha');
      await hers.waitFor();
      await target(hers);
      await field('Nombre').fill('Alma Ficticia');
      assert.equal(await button('Guardar clienta').isEnabled(), true);
      await capture('p05-con-mas-de-sobra');
      await hers.click();
      await button('Editar nombre, Lía Ficticia').waitFor();
      assert.deepEqual(await people(), before);
      await button('Regresar a Clientes').click();
      await button('Agregar clienta').click();
      await field('Nombre').fill('Alma Ficticia');
      await field('Teléfono').fill('+55 5000 0001');
      await hers.waitFor();
      await button('Guardar clienta').click();
      await button('Editar nombre, Alma Ficticia').waitFor();
      assert.equal((await people()).length, before.length + 1);
    });

    await suite.test('un teléfono que nadie tiene también se agrega, ya en su campo', async () => {
      await enter();
      await search.fill('55 5000 0077');
      await button('Agregar «55 5000 0077»').click();
      await focused('Nombre');
      assert.equal(await field('Teléfono').inputValue(), '55 5000 0077');
      await button('Cancelar').click();
      await search.fill('55 5000 0001');
      await lia.waitFor();
      assert.equal(await page.getByRole('button', { name: /^Agregar «/ }).count(), 0);
    });

    await suite.test('si el guardado falla, la hoja sigue abierta con lo escrito', async () => {
      await enter();
      const before = await people();
      await search.fill('Alma Ficticia');
      await button('Agregar «Alma Ficticia»').click();
      await page.evaluate(() => globalThis.holdNextClientChange(false));
      await button('Guardar clienta').click();
      await button('Guardando…').waitFor();
      await page.keyboard.press('Escape');
      await page.evaluate(() => globalThis.releaseClientChange());
      await text('No se guardó la clienta.').waitFor();
      assert.equal(await field('Nombre').inputValue(), 'Alma Ficticia');
      assert.deepEqual(await people(), before);
    });

    await suite.test('cada campo de la ficha mide 48 px al escribir y su texto no se mueve', async () => {
      await enter();
      await lia.click();
      const top = (locator) => locator.evaluate((node) => {
        const range = document.createRange();
        range.selectNodeContents(node);
        return range.getBoundingClientRect().top;
      });
      const heights = {};
      for (const [label, control, value] of [['Nombre', 'Editar nombre, Lía Ficticia', 'Lía Ficticia'],
        ['Teléfono', 'Editar teléfono, 55 5000 0001', '55 5000 0001'], ['Nota', 'Editar nota, Prefiere peonías blancas', 'Prefiere peonías blancas']]) {
        const row = button(control);
        await row.waitFor();
        const reading = { text: await top(row.getByText(value, { exact: true })), row: await row.boundingBox() };
        await row.click();
        await focused(label);
        const box = await field(label).boundingBox();
        await target(field(label));
        heights[label] = box.height;
        const padding = await field(label).evaluate((node) => parseFloat(getComputedStyle(node).paddingTop));
        assert.ok(Math.abs(box.y + padding - reading.text) <= 2, `${label}: ${box.y + padding} frente a ${reading.text}`);
        assert.equal(box.height, reading.row.height, label);
        await capture('p05-ficha-editando-' + { Nombre: 'nombre', Teléfono: 'telefono', Nota: 'nota' }[label]);
        await field(label).press('Escape');
      }
      suite.diagnostic('alturas al escribir ' + JSON.stringify(heights));
      // A long note grows by lines and never hides what was written.
      await button('Editar nota, Prefiere peonías blancas').click();
      await field('Nota').fill('Nota ficticia larga para revisar que el campo crece con cada renglón que escribe la florista sin esconder nada');
      await page.waitForFunction(() => document.activeElement.scrollHeight <= document.activeElement.clientHeight + 1);
      await capture('p05-ficha-nota-larga');
    });

    await suite.test('teclado abierto a 360: el campo y el único botón quedan a la vista', async () => {
      await enter();
      await search.fill('Lia');
      await button('Agregar «Lia»').click();
      await focused('Teléfono');
      // Chrome and Edge on Android shrink the page with the keyboard (interactive-widget=resizes-content).
      await page.setViewportSize({ width: 360, height: 800 - KEYBOARD });
      await inReach(field('Teléfono'), 800 - KEYBOARD);
      await inReach(button('Guardar clienta'), 800 - KEYBOARD);
      await inReach(button('Cancelar'), 800 - KEYBOARD);
      await capture('p05-teclado-hoja');
      await field('Teléfono').fill('55 5000 0001');
      await inReach(button('Usar esa ficha'), 800 - KEYBOARD);
      await inReach(sheet.getByText('Lía Ficticia', { exact: true }), 800 - KEYBOARD);
      await inReach(field('Teléfono'), 800 - KEYBOARD);
      await capture('p05-teclado-repetido');
      await page.setViewportSize({ width: 360, height: 800 });
    });

    await suite.test('en Safari, donde el teclado solo tapa la página, la hoja sube con él', async () => {
      await enter();
      await button('Agregar clienta').click();
      await focused('Nombre');
      const open = (height) => page.evaluate((value) => {
        Object.defineProperty(window.visualViewport, 'height', { configurable: true, get: () => value });
        window.visualViewport.dispatchEvent(new Event('resize'));
      }, height);
      await open(800 - KEYBOARD);
      await page.waitForFunction((bottom) => document.querySelector('[data-testid="new-client-sheet"]').getBoundingClientRect().bottom <= bottom + 1, 800 - KEYBOARD);
      await inReach(button('Guardar clienta'), 800 - KEYBOARD);
      await inReach(field('Nombre'), 800 - KEYBOARD);
      await open(800);
      await page.waitForFunction(() => document.querySelector('[data-testid="new-client-sheet"]').getBoundingClientRect().bottom >= 799);
    });

    await suite.test('320 px con el texto al 200 %: nada se sale ni se parte, también con el teclado', async () => {
      await page.setViewportSize({ width: 320, height: 640 });
      await enter();
      await setTextSize(page, 200);
      await search.fill('Lia');
      await noSideScroll();
      assert.deepEqual(await brokenWords(page), []);
      await capture('p05-texto-200-buscar');
      await button('Agregar «Lia»').click();
      await focused('Teléfono');
      const inSheet = '[data-testid="new-client-sheet"]';
      assert.deepEqual(await brokenWords(page, inSheet), []);
      await capture('p05-texto-200-hoja');
      await field('Teléfono').fill('55 5000 0001');
      await text('Ese teléfono es de').waitFor();
      await noSideScroll();
      assert.deepEqual(await brokenWords(page, inSheet), []);
      for (const control of [field('Nombre'), field('Teléfono'), button('Cancelar'), button('Usar esa ficha')]) await target(control);
      await capture('p05-texto-200-repetido');
      await field('Teléfono').fill('+55 5000 0001');
      await text('Sin el «+», es el teléfono de').waitFor();
      await noSideScroll();
      assert.deepEqual(await brokenWords(page, inSheet), []);
      await capture('p05-texto-200-con-mas');
      await field('Teléfono').fill('55 5000 0001');
      await button('Usar esa ficha').waitFor();
      await page.setViewportSize({ width: 320, height: 640 - KEYBOARD });
      // The sheet shrinks and shows by itself what was just said about the phone, with its button.
      await page.waitForFunction((bottom) => {
        const said = [...document.querySelectorAll('[data-testid="new-client-sheet"] *')].find((node) => node.textContent === 'Lía Ficticia');
        const button = document.querySelector('[data-testid="new-client-sheet"] [aria-label="Usar esa ficha"]').getBoundingClientRect();
        const box = said?.getBoundingClientRect();
        return box && box.top > 0 && box.bottom <= button.top && button.bottom <= bottom + 1;
      }, 640 - KEYBOARD);
      assert.deepEqual(await brokenWords(page, inSheet), []);
      // Writing again brings the field back.
      await field('Teléfono').fill('55 5000 000');
      await page.setViewportSize({ width: 320, height: 639 - KEYBOARD });
      await inReach(field('Teléfono'), 639 - KEYBOARD);
      await inReach(button('Guardar clienta'), 639 - KEYBOARD);
      await field('Teléfono').fill('55 5000 0001');
      await button('Usar esa ficha').waitFor();
      await noSideScroll();
      await capture('p05-texto-200-teclado');
      await page.setViewportSize({ width: 320, height: 640 });
      await button('Usar esa ficha').click();
      const name = button('Editar nombre, Lía Ficticia');
      await name.waitFor();
      await noSideScroll();
      assert.deepEqual(await brokenWords(page), []);
      await capture('p05-texto-200-ficha');
      const reading = (await name.boundingBox()).height;
      await name.click();
      await target(field('Nombre'));
      assert.ok(Math.abs((await field('Nombre').boundingBox()).height - reading) <= 1);
      await field('Nombre').press('Escape');
      await button('Regresar a Clientes').click();
      await search.fill('');
      await button('Vera Ficticia, Nueva').waitFor();
      assert.deepEqual(await brokenWords(page), []);
      await noSideScroll();
      await capture('p05-texto-200-lista');
    });

    suite.diagnostic('toques ' + JSON.stringify(counts));
    if (captureDir) await writeFile(join(captureDir, 'toques.json'), JSON.stringify(counts, null, 2) + '\n');
    for (const warning of new Set(warnings)) suite.diagnostic('Aviso de Edge: ' + warning);
    assert.deepEqual([...new Set(warnings)], []);
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
    await rm(folder, { recursive: true, force: true });
  }
});
