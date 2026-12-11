// Edge walkthrough of «Ramo especial» (#49, P-09 A, F-03) at 360 × 800 and 320 × 640, and at both with every text at
// 200 %. The fixture (?especial&presupuesto) has Rosa ficticia ($100.00 el tallo), Lisianthus ficticio ($18.00 el tallo),
// Eucalipto ficticio ($12.00 la varita) and Papel kraft ficticio ($16.00 el pliego), and the bouquets of «Por
// presupuesto». It measures:
// - Cotizar › «Ramo especial»: the list, «Seguir» off and the sum at $0.00;
// - searching «lis» and + twice, then Rosa, Eucalipto and Papel: what is picked rises, in the order picked, and the
//   sum says $426.40 al 100 %; − on Papel takes it out ($384.80);
// - «Seguir»: the editor at $384.80, linked to the rule; ‹ Regresar a Ramo especial keeps what was picked;
// - «Ver tarjeta» with the client: the card lists Lisianthus, Rosa and Eucalipto with their amounts, no price and no
//   paper; «Cambiar la lista de flores» changes it before sending;
// - Por presupuesto $300 › «Armar uno desde cero»: «Quedan $300.00», «Quedan $8.80» with Rosa and Eucalipto, «Te pasas
//   $22.40» with a second Eucalipto, and the editor says «Presupuesto $300.00 · te pasas $22.40».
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

test('Ramo especial en Edge (#49, F-03)', { timeout: 400_000 }, async () => {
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
      const errors = [];
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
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
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: desborde (${size})`);
        const small = await page.evaluate(() => [...document.querySelectorAll('[role=button],input')]
          .filter((node) => node.getClientRects().length && !node.closest('[aria-hidden=true]'))
          .map((node) => ({ name: node.getAttribute('aria-label') ?? node.textContent, box: node.getBoundingClientRect() }))
          .filter(({ box }) => box.height < 47.5).map(({ name }) => name));
        assert.deepEqual(small, [], `${name}: controles de menos de 48 px (${size})`);
        assert.deepEqual(await brokenWords(page), [], `${name}: palabras partidas (${size})`);
      };
      const priceWhole = async (name) => {
        const price = page.getByLabel('Tu precio final, lo que vas a cobrar');
        assert.ok(await price.evaluate((input) => input.scrollWidth <= input.clientWidth + 1), `${name}: el precio final se corta (${size})`);
      };

      // 1. Cotizar › «Ramo especial»: every flower and supply at 0, «Seguir» off.
      await page.goto(url + '/?especial&presupuesto&photo');
      await setTextSize(page, percent);
      await tap(page.getByRole('tab', { name: 'Cotizar', exact: true }));
      await tap(button(/^Ramo especial/));
      await text('Ramo especial').waitFor();
      assert.equal(await footer(), '$0.00 al 100 % Seguir');
      assert.equal(await button(/^Seguir/).getAttribute('aria-disabled'), 'true', `Seguir apagado sin flores (${size})`);
      await fits('Ramo especial vacío');
      await capture('especial-vacio');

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
      for (let tapped = 0; tapped < 2; tapped += 1) await page.mouse.click(plusRose.x + plusRose.width / 2, plusRose.y + plusRose.height / 2);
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

      // 3. − on Papel takes it out of the sum and of the top of the list.
      await button('Quitar uno de Papel kraft ficticio').click();
      assert.equal(await footer(), '$384.80 al 100 % Seguir');

      // 4. «Seguir»: the editor at 100 %, and ‹ Regresar a Ramo especial keeps the picks.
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
      // Back with a written price and «Seguir» again reopens the same draft, with its price (Orquestador, Edge review).
      const finalPrice = page.getByLabel('Tu precio final, lo que vas a cobrar');
      await finalPrice.fill('400');
      await finalPrice.press('Tab');
      await button('Regresar a Ramo especial').click();
      await button('Guardar borrador').click();
      await text('Ramo especial').waitFor();
      await button(/^Seguir/).click();
      await text('Ajustar la cotización').waitFor();
      assert.equal(await finalPrice.inputValue(), '400.00', `«Seguir» reabre el mismo borrador (${size})`);

      // 5. «Ver tarjeta» asks «Para»; the card lists what the client sees, with no price and no paper.
      await tap(button('Ver tarjeta'));
      await tap(page.getByRole('button', { name: /Florista ficticia/ }).filter({ visible: true }).first());
      await text('Lista para enviar').waitFor();
      const list = 'Lisianthus ficticio, 2 tallos\nRosa ficticia, 1 tallo\nEucalipto ficticio, 1 varita';
      await page.getByText('Lisianthus ficticio, 2 tallos', { exact: false }).filter({ visible: true }).first().waitFor();
      const card = await page.getByText(/^Lisianthus ficticio, 2 tallos/).first().innerText();
      assert.equal(card.trim(), list, `lista de la tarjeta (${size})`);
      assert.doesNotMatch(card, /\$|Papel/, `la lista no lleva precios ni insumos (${size})`);
      console.log(`F-03 hasta la tarjeta: ${taps} toques (${size})`);
      await fits('Tarjeta de Ramo especial');
      await capture('especial-tarjeta');

      // 6. «Cambiar la lista de flores» changes it before sending.
      await button('Cambiar la lista de flores').click();
      await page.getByLabel('Lista de flores de la tarjeta').fill('Lisianthus y rosas ficticias');
      await button('Listo').click();
      await text('Lisianthus y rosas ficticias').waitFor();
      await button('Cambiar la lista de flores').waitFor();

      // 7. Por presupuesto $300 › «Armar uno desde cero»: the sum says how much is left, and the amount reaches the editor.
      await button('Regresar a Ajustar la cotización').click();
      await text('Ajustar la cotización').waitFor();
      await button('Regresar a Ramo especial').click();
      await button('Regresar a Cotizar').click();
      await button(/^Por presupuesto/).click();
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
      await button('Regresar a Ramo especial').click();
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
    }
  } finally {
    await browser?.close();
    server?.close();
    await rm(folder, { recursive: true, force: true });
  }
});
