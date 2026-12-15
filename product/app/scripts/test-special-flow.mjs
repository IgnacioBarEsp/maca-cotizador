// Edge walkthrough of «Ramo especial» (#49, P-09 A, F-03) at 360 × 800 and 320 × 640, and at both with every text at
// 200 %. The fixture (?especial&presupuesto) has Rosa ficticia ($100.00 el tallo), Lisianthus ficticio ($18.00 el tallo,
// $30.00 en temporada), Eucalipto ficticio ($12.00 la varita), Papel kraft ficticio ($16.00 el pliego), Cinta de satín
// ficticia ($20.00 el metro) and the bouquets of «Por presupuesto». It measures every delta-spec scenario:
// - Cotizar › «Ramo especial» (64 × 64 px row): aligned list, «Seguir» off, $0.00 and no draft created;
// - half a meter («.5» and «0.5» on Cinta) and unreadable amounts («1.23456789», letters → «revisa», aria-invalid; «», 0, «.» unmarked);
// - searching «lis» and + twice, two taps on the same spot of Rosa, Eucalipto and Papel, − to 0 and + back in place;
// - «Seguir», back and «Seguir» again unchanged and after changing flowers (keeping the written price);
// - «Ver la cotización para enviar» with paper in the recipe: no costs, no prices and no paper; changing the list and sending («Ya la mandé» & «Enviar»);
// - a flower held in two lines of the editor (2 + 3 → row shows 5; adding another keeps 2 + 3; + on roses makes 6 in one line);
// - Por presupuesto › «Armar uno desde cero»: «Quedan», «Justo en» and «Te pasas», and season prices in the reopened draft.
// Fictitious data only (D-031). Run it with node --test scripts/test-special-flow.mjs; MACA_SPECIAL_CAPTURE_DIR keeps captures.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { brokenWords, scaleEveryText, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const captureDir = process.env.MACA_SPECIAL_CAPTURE_DIR;
const photo = resolve(import.meta.dirname, '../../../docs/residencia/landing-archivo/assets/fotos/demo-rosas-pastel.webp');
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');

test('Ramo especial en Edge (#49, F-03)', { timeout: 400_000 }, async (t) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-especial-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'settings-routes', wrapper: 'SettingsFixture', photo }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    if (captureDir) await mkdir(captureDir, { recursive: true });
    const url = 'http://127.0.0.1:' + server.address().port;

    for (const [width, height, percent] of [[360, 800, 100], [320, 640, 100], [360, 800, 200], [320, 640, 200]]) {
      const size = `${width} × ${height}, texto al ${percent} %`;
      await t.test(size, async () => {
        const errors = [];
        const layoutFindings = [];
        const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
        await context.addInitScript(() => {
          Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
          Object.defineProperty(navigator, 'share', { value: async (data) => { globalThis.__lastShared = { text: data.text, files: data.files?.map((f) => f.name) ?? [] }; }, configurable: true });
        });
        await scaleEveryText(context);
        const page = await context.newPage();
        page.setDefaultTimeout(8000);
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
        await page.route('**/*', (route) => route.request().url().startsWith(url + '/') ? route.continue() : route.abort());

        let taps = 0;
        const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' }).filter({ visible: true }).first();
        const text = (name) => page.getByText(name, { exact: typeof name === 'string' }).filter({ visible: true }).first();
        const tap = async (locator) => { taps += 1; await locator.click(); };
        const search = () => page.getByLabel('Busca una flor o insumo', { exact: true });
        const boxOf = (name) => page.locator(`input[aria-label^="Cantidad de ${name} en "]`).first();
        const quotes = () => page.evaluate(() => globalThis.quotesFixture());
        const footer = async () => (await page.getByTestId('special-footer').innerText()).replace(/\s+/g, ' ').trim();
        // The flowers in the order the screen lists them, read from their quantity boxes.
        const listed = () => page.evaluate(() => [...document.querySelectorAll('input[aria-label^="Cantidad de "]')]
          .filter((node) => node.getClientRects().length)
          .map((node) => [node.getAttribute('aria-label').replace(/^Cantidad de (.+) en .+$/, '$1'), node.value]));
        const capture = async (name) => {
          if (!captureDir) return;
          await page.evaluate(() => document.fonts.ready.then(() => true));
          await page.screenshot({ path: join(captureDir, `${name}-${width}-${percent}.png`), animations: 'disabled' });
        };
        const fits = async (name) => {
          if (!await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)) {
            layoutFindings.push(`${name}: desborde (${size})`);
          }
          const small = await page.evaluate(() => [...document.querySelectorAll('[role=button],input')]
            .filter((node) => node.getClientRects().length && !node.closest('[aria-hidden=true]'))
            .map((node) => ({ name: node.getAttribute('aria-label') ?? node.textContent, box: node.getBoundingClientRect() }))
            .filter(({ box }) => box.height < 47.5).map(({ name }) => name));
          if (small.length > 0) layoutFindings.push(`${name}: controles de menos de 48 px: ${small.join(', ')} (${size})`);
          const broken = await brokenWords(page);
          if (broken.length > 0) layoutFindings.push(`${name}: palabras partidas/desborde: ${broken.join(', ')} (${size})`);
        };
      const priceWhole = async (name) => {
        const price = page.getByLabel('Tu precio final, lo que vas a cobrar');
        assert.ok(await price.evaluate((input) => input.scrollWidth <= input.clientWidth + 1), `${name}: el precio final se corta (${size})`);
      };

      // 1. Cotizar › «Ramo especial» (64 × 64 px photo row): every flower and supply at 0, «Seguir» off, no draft created.
      await page.goto(url + '/?especial&presupuesto&photo');
      await setTextSize(page, percent);
      await tap(page.getByRole('tab', { name: 'Cotizar', exact: true }));
      const wayPhotos = await page.evaluate(() => ['Desde un ramo', 'Ramo especial'].map((label) => {
        const row = [...document.querySelectorAll('[role=button]')].find((node) => (node.getAttribute('aria-label') ?? '').startsWith(label));
        const img = row?.querySelector('img');
        const box = img?.getBoundingClientRect();
        return box ? [Math.round(box.width), Math.round(box.height)] : null;
      }));
      assert.deepEqual(wayPhotos, [[64, 64], [64, 64]], `fila de 64 × 64 px en Cotizar (${size})`);
      const initialQuoteCount = (await quotes()).length;
      await tap(button(/^Ramo especial/));
      await text('Ramo especial').waitFor();
      assert.equal(await footer(), '$0.00 al 100 % Seguir');
      assert.equal(await button(/^Seguir/).getAttribute('aria-disabled'), 'true', `Seguir apagado sin flores (${size})`);
      assert.equal((await quotes()).length, initialQuoteCount, `sin borrador cuando no se elige nada (${size})`);
      const aligned = await page.evaluate(() => {
        const title = [...document.querySelectorAll('[role=heading]')].find((node) => node.getClientRects().length)?.getBoundingClientRect();
        const searchBox = document.querySelector('input[aria-label="Busca una flor o insumo"]')?.parentElement?.getBoundingClientRect();
        const firstRow = document.querySelector('[role=list]')?.firstElementChild?.getBoundingClientRect();
        return Boolean(title && searchBox && firstRow
          && Math.abs(firstRow.left - title.left) <= 2 && Math.abs(searchBox.left - title.left) <= 2);
      });
      assert.ok(aligned, `filas alineadas con el título y el buscador (${size})`);
      await fits('Ramo especial vacío');
      await capture('especial-vacio');

      // 1b. Half a meter («.5» and «0.5» on Cinta de satín, $20.00 el metro → $26.00 al 100 %) and unreadable amounts («revisa»).
      const ribbonBox = boxOf('Cinta de satín ficticia');
      await ribbonBox.scrollIntoViewIfNeeded();
      await ribbonBox.fill('.5');
      assert.equal(await ribbonBox.inputValue(), '.5', `«.5» conserva lo escrito (${size})`);
      assert.equal(await ribbonBox.getAttribute('aria-invalid'), 'false');
      assert.equal(await footer(), '$26.00 al 100 % Seguir', `medio metro con «.5» (${size})`);
      const plusRibbonBefore = await button('Agregar uno de Cinta de satín ficticia').boundingBox();
      await ribbonBox.fill('');
      await ribbonBox.pressSequentially('0.5');
      const halfValue = await ribbonBox.inputValue();
      assert.ok(halfValue === '0.5' || halfValue === '½', `«0.5» no termina en 5: quedó «${halfValue}» (${size})`);
      assert.equal(await ribbonBox.getAttribute('aria-invalid'), 'false');
      assert.equal(await footer(), '$26.00 al 100 % Seguir', `medio metro con «0.5» (${size})`);
      const plusRibbonAfter = await button('Agregar uno de Cinta de satín ficticia').boundingBox();
      console.log(`Q-a Cinta «0.5» → «${halfValue}», Δx(+) = ${Math.round((plusRibbonAfter.x - plusRibbonBefore.x) * 10) / 10}px (${size})`);
      await fits('Medio metro en Cinta');
      // Lote 1, punto 8 (revisión #402): an entry with letters is rejected as a whole, so «abc» never gets in and the
      // previous half meter stays, without a mark.
      await ribbonBox.fill('abc');
      assert.equal(await ribbonBox.inputValue(), halfValue, `«abc» no entra y queda lo anterior (${size})`);
      assert.equal(await ribbonBox.getAttribute('aria-invalid'), 'false', `«abc» no deja marca (${size})`);
      assert.equal(await footer(), '$26.00 al 100 % Seguir', `«abc» no suma (${size})`);
      for (const bad of ['1.23456789']) {
        await ribbonBox.fill(bad);
        assert.equal(await ribbonBox.getAttribute('aria-invalid'), 'true', `marca «${bad}» (${size})`);
        assert.match(await ribbonBox.getAttribute('aria-label'), /no se entiende\. Escribe un número/, `lector de pantalla en «${bad}» (${size})`);
        await text('revisa').waitFor();
        assert.equal(await footer(), '$0.00 al 100 % Seguir', `«${bad}» no suma (${size})`);
        assert.equal(await button(/^Seguir/).getAttribute('aria-disabled'), 'true');
        await fits(`Cantidad que no cuenta (${bad})`);
      }
      for (const partial of ['', '.', '0']) {
        await ribbonBox.fill(partial);
        assert.equal(await ribbonBox.getAttribute('aria-invalid'), 'false', `no marca «${partial}» (${size})`);
        assert.equal(await page.getByText('revisa', { exact: true }).count(), 0, `sin «revisa» en «${partial}» (${size})`);
        assert.equal(await footer(), '$0.00 al 100 % Seguir');
      }

      // 2. «lis» finds Lisianthus; + twice. Then Rosa, Eucalipto and Papel with the search cleared.
      taps += 1;
      await search().fill('lis');
      assert.deepEqual((await listed()).map(([name]) => name), ['Lisianthus ficticio'], `buscar «lis» (${size})`);
      await tap(button('Agregar uno de Lisianthus ficticio'));
      await tap(button('Agregar uno de Lisianthus ficticio'));
      taps += 1;
      await search().fill('');
      // Clearing the search lifts Lisianthus. From then on no row moves under the finger (Orquestador, Edge review):
      // two taps on the same spot add 2 to the same flower.
      assert.deepEqual((await listed())[0], ['Lisianthus ficticio', '2'], `lo elegido sube al cambiar la búsqueda (${size})`);
      const still = (await listed()).map(([name]) => name);
      await button('Agregar uno de Rosa ficticia').scrollIntoViewIfNeeded();
      const plusRose = await button('Agregar uno de Rosa ficticia').boundingBox();
      await page.mouse.click(plusRose.x + plusRose.width / 2, plusRose.y + plusRose.height / 2);
      const plusRoseOne = await button('Agregar uno de Rosa ficticia').boundingBox();
      await page.mouse.click(plusRose.x + plusRose.width / 2, plusRose.y + plusRose.height / 2);
      console.log(`Q1 Rosa 0→1 Δx(+) = ${Math.round((plusRoseOne.x - plusRose.x) * 10) / 10}px (${size})`);
      assert.deepEqual((await listed()).find(([name]) => name === 'Rosa ficticia'), ['Rosa ficticia', '2'], `dos toques en el mismo punto, +2 a la misma flor (${size})`);
      await button('Quitar uno de Rosa ficticia').click();
      for (const name of ['Rosa ficticia', 'Eucalipto ficticio', 'Papel kraft ficticio'].slice(1)) await tap(button(`Agregar uno de ${name}`));
      taps += 1;
      assert.deepEqual((await listed()).map(([name]) => name), still, `ninguna fila cambia de lugar mientras se elige (${size})`);
      const picked = new Map(await listed());
      assert.deepEqual(['Lisianthus ficticio', 'Rosa ficticia', 'Eucalipto ficticio', 'Papel kraft ficticio'].map((name) => picked.get(name)), ['2', '1', '1', '1']);
      if (percent === 200) {
        // At 200 % − amount + goes under the name and its price, and no name or unit is cut.
        const stacked = await page.evaluate(() => [...document.querySelectorAll('input[aria-label^="Cantidad de "]')]
          .filter((node) => node.getClientRects().length)
          .every((node) => node.getBoundingClientRect().left < innerWidth / 2));
        assert.ok(stacked, `al 200 % el − cantidad + va debajo del nombre (${size})`);
        const cut = await page.evaluate(() => [...document.querySelectorAll('[role=list] div[dir="auto"]')]
          .filter((node) => node.getClientRects().length && (node.scrollWidth > node.clientWidth + 1 || node.scrollHeight > node.clientHeight + 1))
          .map((node) => node.textContent));
        assert.deepEqual(cut, [], `al 200 % ningún nombre ni unidad se corta (${size})`);
      }
      // (2 × $18 + $100 + $12 + $16) × 2.6
      assert.equal(await footer(), '$426.40 al 100 % Seguir');
      await fits('Ramo especial con flores');
      await capture('especial-elegidas');

      // 3. − on Papel takes it out of the sum; − on Rosa at 1 leaves it at 0 and + brings it back in its 2nd place.
      await button('Quitar uno de Papel kraft ficticio').click();
      assert.equal(await footer(), '$384.80 al 100 % Seguir');
      await button('Quitar uno de Rosa ficticia').click();
      assert.equal(await footer(), '$124.80 al 100 % Seguir');
      await button('Agregar uno de Rosa ficticia').click();
      assert.equal(await footer(), '$384.80 al 100 % Seguir');

      // 4. «Seguir»: the editor at 100 %, and ‹ Regresar a Ramo especial keeps the picks in their order.
      await tap(button(/^Seguir/));
      await text('Ajustar la cotización').waitFor();
      assert.equal(await page.getByLabel('Tu precio final, lo que vas a cobrar').inputValue(), '384.80');
      await priceWhole('Editor de Ramo especial');
      await fits('Editor de Ramo especial');
      await capture('especial-editor');
      await button('Regresar a Ramo especial').click();
      await text('Ramo especial').waitFor();
      assert.deepEqual((await listed()).slice(0, 3), [['Lisianthus ficticio', '2'], ['Rosa ficticia', '1'], ['Eucalipto ficticio', '1']]);
      await tap(button(/^Seguir/));
      taps -= 1;
      await text('Ajustar la cotización').waitFor();
      // Back with a written price and «Seguir» again reopens the same draft, unchanged or with changed flowers keeping the price.
      const finalPrice = page.getByLabel('Tu precio final, lo que vas a cobrar');
      await finalPrice.fill('400');
      await finalPrice.press('Tab');
      await button('Regresar a Ramo especial').click();
      await button('Guardar borrador').click();
      await text('Ramo especial').waitFor();
      const scratchDraftsBefore = (await quotes()).filter((quote) => quote.entry === 'cero').length;
      assert.equal(scratchDraftsBefore, 1);
      await button(/^Seguir/).click();
      await text('Ajustar la cotización').waitFor();
      assert.equal(await finalPrice.inputValue(), '400.00', `«Seguir» sin cambiar flores reabre el mismo borrador (${size})`);
      await button('Regresar a Ramo especial').click();
      await text('Ramo especial').waitFor();
      await button('Agregar uno de Papel kraft ficticio').click();
      assert.equal(await footer(), '$426.40 al 100 % Seguir');
      await button(/^Seguir/).click();
      await text('Ajustar la cotización').waitFor();
      assert.equal(await finalPrice.inputValue(), '400.00', `«Seguir» tras cambiar flores conserva el precio escrito (${size})`);
      assert.equal(await page.locator('input[aria-label^="Cantidad de Papel kraft ficticio en "]').count(), 1, `la receta nueva incluye el papel (${size})`);
      assert.equal((await quotes()).filter((quote) => quote.entry === 'cero').length, 1, `sigue siendo el mismo borrador (${size})`);

      // 5. «Ver la cotización para enviar» with flowers, foliage AND paper in the recipe: the card lists no price, no cost and no paper.
      await tap(button('Ver la cotización para enviar'));
      await tap(page.getByRole('button', { name: /Florista ficticia/ }).filter({ visible: true }).first());
      await text('Lista para enviar').waitFor();
      const list = 'Lisianthus ficticio, 2 tallos\nRosa ficticia, 1 tallo\nEucalipto ficticio, 1 varita';
      await page.getByText('Lisianthus ficticio, 2 tallos', { exact: false }).filter({ visible: true }).first().waitFor();
      const card = await page.getByText(/^Lisianthus ficticio, 2 tallos/).first().innerText();
      assert.equal(card.trim(), list, `lista de la tarjeta (${size})`);
      assert.doesNotMatch(card, /\$|Papel/, `la lista no lleva precios ni insumos aunque haya papel (${size})`);
      console.log(`F-03 hasta la tarjeta: ${taps} toques (${size})`);
      await fits('Tarjeta de Ramo especial');
      await capture('especial-tarjeta');

      // 6. «Cambiar la lista de flores» changes it before sending, and «Ya la mandé» leaves it waiting with that stored list.
      await button('Cambiar la lista de flores').click();
      await page.getByLabel('Lista de flores de la tarjeta').fill('Lisianthus y rosas ficticias');
      await button('Listo').click();
      await text('Lisianthus y rosas ficticias').waitFor();
      await button('Cambiar la lista de flores').waitFor();
      await button('Ya la mandé').click();
      await text('Por responder').waitFor();
      await fits('Ramo especial enviado con lista escrita');
      const sentWritten = (await quotes()).find((quote) => quote.entry === 'cero');
      assert.equal(sentWritten?.status, 'enviada', `cotización esperando respuesta tras Ya la mandé (${size})`);
      assert.equal(sentWritten?.shareDescription, 'Lisianthus y rosas ficticias', `guarda la lista escrita (${size})`);
      await button('Regresar a Cotizar').click();
      await text(/Qué cotizamos\s+hoy/).waitFor();

      // 6b. A flower held in two lines of the editor (2 + 3 → row shows 5; adding another keeps 2 + 3; + makes 6 in one line),
      // and «Enviar» stores the generated list.
      await button(/^Ramo especial/).click();
      await text('Ramo especial').waitFor();
      await button('Agregar uno de Rosa ficticia').click();
      await button('Agregar uno de Rosa ficticia').click();
      await button(/^Seguir/).click();
      await text('Ajustar la cotización').waitFor();
      await button('Agregar flor o insumo').click();
      await page.getByRole('button', { name: /Rosa ficticia.*\$100\.00/ }).filter({ visible: true }).first().click();
      const secondRosePlus = page.getByRole('button', { name: 'Agregar uno de Rosa ficticia', exact: true }).nth(1);
      await secondRosePlus.click();
      await secondRosePlus.click();
      const editorRoseInputs = () => page.evaluate(() => [...document.querySelectorAll('input[aria-label^="Cantidad de Rosa ficticia en "]')].map((node) => node.value));
      assert.deepEqual(await editorRoseInputs(), ['2', '3'], `2 y 3 rosas en dos líneas del editor (${size})`);
      await button('Regresar a Ramo especial').click();
      await button('Guardar borrador').click();
      await text('Ramo especial').waitFor();
      assert.equal(await boxOf('Rosa ficticia').inputValue(), '5', `la fila suma 5 rosas (${size})`);
      await fits('Rosa en dos líneas sumadas');
      await button('Agregar uno de Eucalipto ficticio').click();
      await button(/^Seguir/).click();
      await text('Ajustar la cotización').waitFor();
      assert.deepEqual(await editorRoseInputs(), ['2', '3'], `agregar otra flor conserva 2 y 3 rosas (${size})`);
      await button('Regresar a Ramo especial').click();
      await text('Ramo especial').waitFor();
      await button('Agregar uno de Rosa ficticia').click();
      assert.equal(await boxOf('Rosa ficticia').inputValue(), '6');
      assert.equal(await footer(), '$1,591.20 al 100 % Seguir', `el pie suma una rosa más (${size})`);
      await button(/^Seguir/).click();
      await text('Ajustar la cotización').waitFor();
      assert.deepEqual(await editorRoseInputs(), ['6'], `+ deja 6 rosas en una sola línea (${size})`);
      await button('Ver la cotización para enviar').click();
      await page.getByRole('button', { name: /Florista ficticia/ }).filter({ visible: true }).first().click();
      await text('Lista para enviar').waitFor();
      const generatedTwoLine = 'Rosa ficticia, 6 tallos\nEucalipto ficticio, 1 varita';
      await page.getByText('Rosa ficticia, 6 tallos', { exact: false }).filter({ visible: true }).first().waitFor();
      // Wait for image preparation so «Enviar» is enabled, then send with the generated list.
      await page.waitForFunction(() => {
        const sendBtn = [...document.querySelectorAll('[role=button]')].find((node) => /^Enviar(?: texto)?$/.test(node.getAttribute('aria-label') ?? node.textContent ?? ''));
        return sendBtn && sendBtn.getAttribute('aria-disabled') !== 'true';
      });
      await button(/^Enviar(?: texto)?$/).click();
      await text('Por responder').waitFor();
      const sharedPayload = await page.evaluate(() => globalThis.__lastShared);
      assert.match(sharedPayload?.text ?? '', /Rosa ficticia, 6 tallos\nEucalipto ficticio, 1 varita/, `Enviar comparte el texto con la lista generada (${size})`);
      const sentGenerated = (await quotes()).find((quote) => quote.entry === 'cero' && quote.shareDescription === generatedTwoLine);
      assert.equal(sentGenerated?.status, 'enviada', `Enviar deja la cotización esperando respuesta con la lista generada (${size})`);
      await fits('Ramo especial enviado con lista generada');
      await button('Regresar a Cotizar').click();
      await text(/Qué cotizamos\s+hoy/).waitFor();

      // 7. Por presupuesto › «Armar uno desde cero»: «Justo en», «Quedan» and «Te pasas», and season prices in the draft.
      await button(/^Por presupuesto/).click();
      await page.getByLabel('Cuánto tiene la clienta', { exact: true }).fill('260');
      await text('Ningún ramo entra en $260.00. Los más cercanos:').waitFor();
      await button('Armar uno desde cero').click();
      await text('Ramo especial').waitFor();
      await button('Agregar uno de Rosa ficticia').click();
      assert.equal(await footer(), '$260.00 al 100 % Justo en $260.00 Seguir', `Justo en $260.00 (${size})`);
      await fits('Justo en presupuesto');
      await button('Regresar a Por presupuesto').click();
      await page.getByLabel('Cuánto tiene la clienta', { exact: true }).fill('300');
      await text('Ningún ramo entra en $300.00. Los más cercanos:').waitFor();
      await button('Armar uno desde cero').click();
      await text('Ramo especial').waitFor();
      assert.equal(await footer(), '$0.00 al 100 % Quedan $300.00 Seguir');
      await button('Agregar uno de Rosa ficticia').click();
      await button('Agregar uno de Eucalipto ficticio').click();
      // ($100 + $12) × 2.6 = $291.20 → quedan $8.80; one more Eucalipto: $322.40 → te pasas $22.40.
      assert.equal(await footer(), '$291.20 al 100 % Quedan $8.80 Seguir');
      await button('Agregar uno de Eucalipto ficticio').click();
      assert.equal(await footer(), '$322.40 al 100 % Te pasas $22.40 Seguir');
      await fits('Ramo especial con presupuesto');
      await capture('especial-presupuesto');
      await button(/^Seguir/).click();
      await text('Ajustar la cotización').waitFor();
      assert.equal((await page.getByTestId('quote-budget').textContent()).replace(/\u00a0/g, ' ').trim(), 'Presupuesto $300.00 · te pasas $22.40');
      await priceWhole('Editor con presupuesto');
      await fits('Editor de Ramo especial con presupuesto');
      // Season prices in the draft: Lisianthus costs $18 normal ($234 for 5) and $30 in season ($390 for 5).
      await button('Regresar a Ramo especial').click();
      await text('Ramo especial').waitFor();
      await button('Quitar uno de Rosa ficticia').click();
      await button('Quitar uno de Eucalipto ficticio').click();
      await button('Quitar uno de Eucalipto ficticio').click();
      for (let count = 0; count < 5; count += 1) await button('Agregar uno de Lisianthus ficticio').click();
      assert.equal(await footer(), '$234.00 al 100 % Quedan $66.00 Seguir');
      await button(/^Seguir/).click();
      await text('Ajustar la cotización').waitFor();
      await page.getByRole('switch', { name: 'Precios de temporada', exact: true }).click();
      assert.equal(await finalPrice.inputValue(), '390.00');
      assert.equal((await page.getByTestId('quote-budget').textContent()).replace(/\u00a0/g, ' ').trim(), 'Presupuesto $300.00 · te pasas $90.00');
      await button('Regresar a Ramo especial').click();
      await button('Guardar borrador').click();
      await text('Ramo especial').waitFor();
      assert.equal(await footer(), '$390.00 al 100 % Te pasas $90.00 Seguir', `el pie y Te pasas usan precios de temporada (${size})`);
      await fits('Ramo especial con temporada');
      await button('Quitar uno de Lisianthus ficticio').click();
      await button('Quitar uno de Lisianthus ficticio').click();
      assert.equal(await footer(), '$234.00 al 100 % Quedan $66.00 Seguir', `Quedan también usa precios de temporada (${size})`);
      await button('Regresar a Por presupuesto').click();
      assert.equal(await page.getByLabel('Cuánto tiene la clienta', { exact: true }).inputValue(), '300');

      // 8. In «Por presupuesto» the same bouquet reopens its draft; another bouquet opens a new one.
      await button(/^Ramo ficticio,/).click();
      await text('Ajustar la cotización').waitFor();
      await finalPrice.fill('500');
      await finalPrice.press('Tab');
      await button('Regresar a Por presupuesto').click();
      await button('Guardar borrador').click();
      await button(/^Ramo ficticio,/).click();
      await text('Ajustar la cotización').waitFor();
      assert.equal(await finalPrice.inputValue(), '500.00', `el mismo ramo reabre su borrador (${size})`);
      await button('Regresar a Por presupuesto').click();
      await button(/^Ramo Luna,/).click();
      await text('Ajustar la cotización').waitFor();
      assert.notEqual(await finalPrice.inputValue(), '500.00', `otro ramo abre uno nuevo (${size})`);
      await button('Regresar a Por presupuesto').click();

      assert.deepEqual(errors, [], `errores de consola (${size})`);
      await context.close();
      assert.deepEqual(layoutFindings, [], `hallazgos visuales (${size})`);
      });
    }
  } finally {
    await browser?.close();
    server?.close();
    await rm(folder, { recursive: true, force: true });
  }
});
