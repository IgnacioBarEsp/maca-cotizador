// Lote 4 · P-50 (#403): el editor de cotización sobre el sistema base, en Edge a 360 × 800. Recorre la receta (− y +, la
// cantidad escrita, «Cambiar» al tocar el renglón, «Agregar flor o insumo» y «Deshacer» en el aviso), el tamaño, la
// temporada, las tarifas en chips, el precio escrito con su motivo, la hoja «Nombre y clienta», la confirmación al
// regresar y el guardado. Los precios salen de la fixture quote-editor y se comparan con la evidencia E-022.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const root = resolve(import.meta.dirname, '../../..');
const captureDir = process.env.MACA_EDITOR_CAPTURE_DIR;
const baseline = process.env.MACA_EDITOR_BASELINE;
const { chromium } = await import(process.env.MACA_PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.MACA_PLAYWRIGHT_MODULE)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const photo = resolve(root, 'docs/residencia/landing-archivo/assets/fotos/demo-rosas-rojas.webp');

/** «$1,198.24», como `formatMoney` de la app. */
const money = (cents) => (cents < 0 ? '-$' : '$') + (Math.abs(cents) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const literal = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

test('Editor de cotización (P-50) en Edge a 360 × 800', { timeout: 300_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-quote-editor-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, {
      fixture: 'quote-editor', wrapper: 'QuoteEditorFixture', photo,
      customize: async (project) => {
        if (!baseline) return;
        const previous = execFileSync('git', ['show', '5fb02cd:product/app/src/quote/repository.ts'], { cwd: root });
        await writeFile(join(project, 'src/quote/repository.ts'), previous);
      },
    }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(9000);
    const errors = [];
    const warnings = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
      if (message.type() === 'warning') warnings.push(message.text());
    });
    const url = 'http://127.0.0.1:' + server.address().port;
    const button = (name) => page.getByRole('button', { name, exact: true });
    const text = (value) => page.getByText(value, { exact: true }).filter({ visible: true });
    const title = page.getByRole('heading', { name: 'Ajustar la cotización' });
    const price = page.getByRole('textbox', { name: /^Precio de la cotización, en pesos/ });
    const quantity = (name) => page.getByRole('textbox', { name: new RegExp('^Cantidad de ' + literal(name) + ', en ') });
    const quantities = page.getByRole('textbox', { name: /^Cantidad de / });
    const plus = (name) => button('Agregar uno, ' + name);
    const minus = (name) => button('Quitar uno, ' + name);
    const row = (name) => page.getByRole('button', { name: new RegExp('^Cambiar ' + literal(name) + ', ') });
    const materials = page.getByRole('search', { name: 'Buscar flor o insumo' });
    const clientSearch = page.getByRole('search', { name: 'Buscar o crear clienta' });
    const option = (name) => page.getByRole('radio', { name, exact: true });
    const rules = page.getByRole('radiogroup', { name: 'Precios de tu regla' });
    const rulePrices = rules.getByRole('radio');
    const season = page.getByRole('switch', { name: 'Precios de temporada' });
    const counterChip = page.getByRole('switch', { name: /^Mostrador/ });
    const identity = page.getByTestId('identidad');
    const identityFor = (name) => page.getByRole('button', { name: new RegExp(', Para: ' + literal(name) + '$') });
    const add = button('Agregar flor o insumo');
    const back = button('Regresar a Desde un ramo');
    const enter = async (flags = '') => {
      await page.goto(url + flags);
      await page.getByRole('button', { name: /^Desde un ramo/ }).click();
      await page.getByRole('button', { name: /Ramo de rosas de muestra/ }).click();
      await price.waitFor();
    };
    const target = async (control) => {
      const box = await control.boundingBox();
      assert.ok(box && box.width >= 48 && box.height >= 48, JSON.stringify(box));
    };
    const focused = async (control) => {
      const node = await control.elementHandle();
      try {
        await page.waitForFunction((target) => target === document.activeElement, node, { timeout: 3500 });
      } catch (error) {
        const active = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName);
        throw new Error('Sin foco en ' + control + '; lo tiene ' + active, { cause: error });
      } finally {
        await node.dispose();
      }
    };
    const capture = async (name) => {
      if (!captureDir) return;
      await mkdir(captureDir, { recursive: true });
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await page.screenshot({ path: join(captureDir, name + '.png'), animations: 'disabled' });
    };

    // #204, alternativa B: «Desde un ramo» usa la tarjeta de foto de Catálogo B, sin papel, borde ni sombra.
    await page.goto(url);
    await page.getByRole('button', { name: /^Desde un ramo/ }).click();
    const pickerCard = page.getByRole('button', { name: /Ramo de rosas de muestra/ });
    await pickerCard.waitFor();
    const paper = await pickerCard.evaluate((node) => [node, ...node.children].map((part) => {
      const style = getComputedStyle(part);
      return style.backgroundColor === 'rgba(0, 0, 0, 0)' && style.boxShadow === 'none' && style.borderTopWidth === '0px';
    }));
    assert.ok(paper.every(Boolean), JSON.stringify(paper));
    await target(pickerCard);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 360), true);
    await capture('desde-un-ramo');

    await enter();
    const prices = await page.evaluate(() => globalThis.editorPrices);
    if (baseline) {
      await writeFile(baseline, JSON.stringify(prices, null, 2) + '\n');
      suite.diagnostic(JSON.stringify(prices));
      assert.deepEqual(errors, []);
      return;
    }
    const expected = JSON.parse(await readFile(new URL('../../../docs/residencia/evidence/E-022/precios-5fb02cd.json', import.meta.url), 'utf8'));
    assert.deepEqual(prices, expected);
    /**
     * The editor says the money of a fixture state everywhere it shows it: the price field, «Te cuesta $X · ganas $Y»
     * under it, the footer with «Ganas $Y» (or «Pierdes»), «Receta · Te cuesta $X» and the three rule prices in their chips.
     */
    const cents = async (key) => {
      const { price: final, cost, refs } = expected[key];
      const gain = final - cost;
      const verb = gain < 0 ? 'pierdes' : 'ganas';
      await page.getByTestId('linea-ganancia').filter({ hasText: new RegExp('^' + literal(`Te cuesta ${money(cost)} · ${verb} ${money(Math.abs(gain))}`) + '$') }).waitFor();
      await page.getByTestId('pie-de-accion').getByLabel(`${money(final)} ${verb === 'ganas' ? 'Ganas' : 'Pierdes'} ${money(Math.abs(gain))}`, { exact: true }).waitFor();
      await text(`Te cuesta ${money(cost)}`).waitFor();
      assert.equal(Math.round(Number((await price.inputValue()).replace(/,/g, '')) * 100), final);
      const names = await rulePrices.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label')));
      assert.deepEqual(names.map((name) => name.split(', ').at(-1)), refs.map(money), JSON.stringify(names));
      for (const name of names) assert.match(name, /^Al \d+\s%, \$/);
    };

    await suite.test('receta, alta, reemplazo y cantidades en el lugar', async () => {
      await title.waitFor();
      await cents('initial');
      assert.equal(await quantities.count(), 5);
      await text('Receta').waitFor();
      await capture('edge-editor');
      for (const control of [price, identity, minus('Rosas rojas'), plus('Rosas rojas'), quantity('Rosas rojas'), row('Rosas rojas'),
        ...await rulePrices.all(), option('Original'), season, counterChip, add, button('Ver para enviar')]) {
        await target(control);
      }
      // The rule prices and the cost are in sight without scrolling, above the fixed footer.
      const box = await rules.boundingBox();
      const footer = await page.getByTestId('pie-de-accion').boundingBox();
      assert.ok(box && footer && box.y >= 0 && box.y + box.height <= footer.y, JSON.stringify({ box, footer }));
      await plus('Rosas rojas').click();
      assert.equal(await quantity('Rosas rojas').inputValue(), '13');
      await cents('step');
      await row('Rosas rojas').click();
      await page.getByRole('heading', { name: 'Cambiar Rosas rojas' }).waitFor();
      await materials.fill('blanca');
      await page.getByRole('button', { name: /^Rosa blanca, / }).click();
      assert.equal(await quantity('Rosa blanca').inputValue(), '13');
      await cents('replace');
      await add.click();
      await page.getByRole('heading', { name: 'Agregar flor o insumo' }).waitFor();
      await materials.fill('papel');
      await capture('edge-busqueda');
      await page.getByRole('button', { name: /^Papel de muestra, / }).click();
      assert.equal(await quantity('Papel de muestra').inputValue(), '1');
      await cents('add');
      // − from one step removes the line; the notice names it and «Deshacer» puts it back in its place, with the focus.
      await minus('Papel de muestra').click();
      await text('Quitaste Papel de muestra').waitFor();
      assert.equal(await quantity('Papel de muestra').count(), 0);
      await cents('replace');
      await focused(quantity('Listón de satén'));
      await button('Deshacer: Quitaste Papel de muestra').click();
      await cents('add');
      await focused(quantity('Papel de muestra'));
    });

    await suite.test('tamaño, temporada, precio y motivo', async () => {
      await enter();
      assert.equal(await option('Original').getAttribute('aria-checked'), 'true');
      await capture('edge-tamano');
      await option('Grande').click();
      assert.equal(await option('Grande').getAttribute('aria-checked'), 'true');
      await cents('size');
      assert.equal(await season.getAttribute('aria-checked'), 'false');
      await season.click();
      assert.equal(await season.getAttribute('aria-checked'), 'true');
      await cents('season');
      await price.fill('480.15');
      // A price written by hand checks no tariff and says the rule price at 100 %.
      assert.deepEqual(await rulePrices.evaluateAll((nodes) => nodes.filter((node) => node.getAttribute('aria-checked') === 'true').length), 0);
      await page.getByTestId('nota-precio-manual').filter({ hasText: new RegExp('^Precio ajustado a mano \\(regla al 100\\s%: ' + literal(money(expected.season.price)) + '\\)$') }).waitFor();
      // Below the lowest rule price the reason is required: no «Sin motivo», and «Ver para enviar» asks for it.
      await text('Motivo del precio').waitFor();
      assert.equal(await button('Sin motivo').count(), 0);
      await button('Ver para enviar').click();
      await text('Elige un motivo para continuar.').waitFor();
      await title.waitFor();
      await button('Cliente recurrente').click();
      assert.equal(await button('Cliente recurrente').getAttribute('aria-selected'), 'true');
      assert.equal(await text('Elige un motivo para continuar.').count(), 0);
      await cents('manual');
      // The reason lives below the rule prices and above the season switch, so choosing a price never moves them.
      const lastReason = await button('Otro').boundingBox();
      const rulesBox = await rules.boundingBox();
      const switchBox = await season.boundingBox();
      assert.ok(rulesBox.y + rulesBox.height <= lastReason.y && lastReason.y + lastReason.height <= switchBox.y, JSON.stringify({ rulesBox, lastReason, switchBox }));
      await capture('edge-motivo');
    });

    await suite.test('clienta nueva, nombre para la tarjeta y copia desde vista previa', async () => {
      await enter('?lines=4');
      assert.equal(await quantities.count(), 4);
      await identity.click();
      await page.getByRole('heading', { name: 'Nombre y clienta' }).waitFor();
      const name = page.getByRole('textbox', { name: 'Nombre del ramo en la tarjeta' });
      await name.fill('Rosas del patio');
      await name.press('Enter');
      await clientSearch.fill('5550000001');
      await page.getByRole('button', { name: /^Lía Ficticia, / }).waitFor();
      await clientSearch.fill('Vera Ficticia');
      const createClient = button('Crear «Vera Ficticia»');
      await createClient.scrollIntoViewIfNeeded();
      await capture('edge-clienta');
      await createClient.click();
      await button('Rosas del patio, Para: Vera Ficticia').waitFor();
      await button('Ver para enviar').click();
      // La tarjeta P-51 (#406): «Para: …» en el documento, «Compartir» en el pie y «Guardar como ramo nuevo» en «⋮».
      await page.getByRole('heading', { name: 'Lista para enviar' }).waitFor();
      await page.getByText(/^Para:\s*Vera Ficticia$/).filter({ visible: true }).first().waitFor();
      await text('Rosas del patio').first().waitFor();
      await page.waitForFunction(() => !document.querySelector('[aria-label="Compartir"]')?.getAttribute('aria-disabled')?.includes('true'));
      await capture('edge-vista-previa');
      await button('Acciones de la cotización').click();
      await button('Guardar como ramo nuevo').click();
      const copy = page.getByRole('textbox', { name: 'Nombre del ramo nuevo' });
      await focused(copy);
      // El campo del sistema (SystemField) no lleva ícono: el foco es su borde, no un lápiz como el campo de la casa.
      assert.equal(await copy.evaluate((node) => getComputedStyle(node).outlineStyle), 'none');
      await capture('edge-guardar-ramo');
      await copy.fill('Ramo independiente');
      await button('Guardar').click();
      await text('El ramo nuevo ya está en tu catálogo.').waitFor();
      const state = await page.evaluate(() => globalThis.editorState());
      assert.equal(state.models.length, 2);
      assert.equal(state.quotes.length, 1);
      assert.deepEqual(state.models.map(({ recipe }) => recipe.map(({ materialId, measure, qty }) => [materialId, measure, qty]))[0],
        state.models.map(({ recipe }) => recipe.map(({ materialId, measure, qty }) => [materialId, measure, qty]))[1]);
    });

    await suite.test('regreso sin cambios, clienta requerida y confirmación Descartar', async () => {
      await enter();
      assert.equal(await button('Descartar').count(), 0);
      // Without a client, «Ver para enviar» opens «Nombre y clienta» instead of the card.
      await button('Ver para enviar').click();
      await clientSearch.waitFor();
      await button('Cerrar').click();
      await clientSearch.waitFor({ state: 'detached' });
      await title.waitFor();
      await back.click();
      await page.getByRole('button', { name: /Ramo de rosas de muestra/ }).waitFor();
      assert.equal((await page.evaluate(() => globalThis.editorState())).writes.length, 0);
      await page.getByRole('button', { name: /Ramo de rosas de muestra/ }).click();
      await plus('Rosas rojas').click();
      await back.click();
      await page.getByRole('heading', { name: '¿Descartar este borrador?' }).waitFor();
      await capture('edge-regreso');
      await button('Seguir editando').click();
      await cents('step');
      await back.click();
      await button('Descartar').click();
      await page.getByRole('button', { name: /Ramo de rosas de muestra/ }).waitFor();
      const { quotes } = await page.evaluate(() => globalThis.editorState());
      assert.deepEqual(quotes.map(({ status }) => status), ['cancelada']);
    });

    await suite.test('R-01 el guardado pendiente sobrevive al bloqueo del mismo ámbito', async () => {
      await enter();
      const addRose = plus('Rosas rojas');
      await addRose.click();
      await page.waitForFunction(async () => (await globalThis.editorState()).quotes[0]?.lines[0].qty === '13');
      await addRose.click();
      assert.equal(await quantity('Rosas rojas').inputValue(), '14');
      assert.equal((await page.evaluate(() => globalThis.editorState())).quotes[0].lines[0].qty, '13');
      await page.evaluate(() => globalThis.lockQuoteEditorFixture());
      await page.getByRole('heading', { name: 'MACA se bloqueó' }).waitFor();
      await button('Desbloquear').click();
      assert.equal(await quantity('Rosas rojas').inputValue(), '14');
      await page.waitForFunction(async () => (await globalThis.editorState()).quotes[0]?.lines[0].qty === '14');
      assert.equal((await page.evaluate(() => globalThis.editorState())).quotes.length, 1);
    });

    await suite.test('R-02 y D-02 la venta vive en «Nombre y clienta» y el regreso conserva el borrador', async () => {
      await enter();
      assert.equal(await button('Venta en tienda').count(), 0);
      await plus('Rosas rojas').click();
      await identity.click();
      await clientSearch.fill('Vera Ficticia');
      const sale = button('Venta en tienda');
      const addClient = button('Crear «Vera Ficticia»');
      assert.ok((await sale.boundingBox()).y > (await addClient.boundingBox()).y);
      await sale.scrollIntoViewIfNeeded();
      await capture('edge-venta');
      await sale.click();
      const saleBack = button('Regresar a Cotización');
      await saleBack.waitFor();
      const before = await page.evaluate(() => globalThis.editorState());
      await saleBack.click();
      await title.waitFor();
      assert.equal(await quantity('Rosas rojas').inputValue(), '13');
      await plus('Rosas rojas').click();
      await page.waitForFunction((id) => {
        const quotes = globalThis.editorQuotes;
        return quotes.length === 1 && quotes[0].id === id && quotes[0].lines[0].qty === '14';
      }, before.quotes[0].id);
      const after = await page.evaluate(() => globalThis.editorState());
      assert.equal(after.writes.filter(({ kind }) => kind === 'create').length, 1);
      assert.deepEqual(after.quotes.map(({ id, lines }) => [id, lines[0].qty]), [[before.quotes[0].id, '14']]);
    });

    await suite.test('R-03 retoma el temporizador de escritura tras fallar Descartar', async () => {
      await enter();
      await plus('Rosas rojas').click();
      await page.waitForFunction(() => globalThis.editorQuotes[0]?.lines[0]?.qty === '13');
      await plus('Rosas rojas').click();
      await page.evaluate(() => globalThis.failNextQuoteEditorChange());
      await back.click();
      await button('Descartar').click();
      // The sheet says why it stayed open.
      await page.getByTestId('contenido-de-hoja').getByText('No pude descartar este borrador.', { exact: true }).waitFor();
      assert.equal((await page.evaluate(() => globalThis.editorState())).quotes[0].lines[0].qty, '13');
      await button('Seguir editando').click();
      await page.waitForFunction(() => globalThis.editorQuotes[0]?.lines[0]?.qty === '14');
      assert.equal((await page.evaluate(() => globalThis.editorState())).quotes[0].lines[0].qty, '14');
    });

    await suite.test('R-04 enfoca una cantidad que no se lee desde «Ver para enviar» y desde Regresar', async () => {
      await enter();
      const ribbon = quantity('Listón de satén');
      await ribbon.fill('0');
      assert.equal(await ribbon.getAttribute('aria-invalid'), 'true');
      for (const trigger of [button('Ver para enviar'), back]) {
        await price.focus();
        await trigger.click();
        await focused(ribbon);
        assert.equal(await ribbon.inputValue(), '0');
        await text('Escribe una cantidad mayor que cero (hasta 7 decimales) en cada línea.').waitFor();
        assert.equal(await button('Guardar borrador').count(), 0);
        await title.waitFor();
      }
      await ribbon.fill('2');
      await back.click();
      await button('Guardar borrador').click();
      await page.getByRole('button', { name: /Ramo de rosas de muestra/ }).waitFor();
      assert.equal((await page.evaluate(() => globalThis.editorState())).quotes[0].lines[4].qty, '2');
    });

    await suite.test('R-05 y D-08 la confirmación es modal: fuera de ella nada se edita y tocar fuera sigue editando', async () => {
      await enter();
      await plus('Rosas rojas').click();
      await back.click();
      await page.getByRole('heading', { name: '¿Descartar este borrador?' }).waitFor();
      assert.ok(await page.locator('[aria-modal="true"]').count() >= 1);
      const discard = button('Descartar');
      const save = button('Guardar borrador');
      const keep = button('Seguir editando');
      // Three actions, one under the other, all the sheet wide; «Descartar» in terracotta.
      const boxes = await Promise.all([save, discard, keep].map((action) => action.boundingBox()));
      assert.ok(boxes[0].y < boxes[1].y && boxes[1].y < boxes[2].y, JSON.stringify(boxes));
      for (const box of boxes) assert.ok(box.height >= 48 && box.width >= 280, JSON.stringify(box));
      assert.ok((await discard.evaluate((node) => [...node.querySelectorAll('*')].map((part) => getComputedStyle(part).color))).includes('rgb(155, 44, 44)'));
      await page.keyboard.type('0');
      assert.equal(await quantity('Rosas rojas').inputValue(), '13');
      assert.equal(await price.inputValue(), '511.64');
      // A tap on the price behind the sheet lands on the veil: it keeps editing, never edits the price.
      const behind = await price.boundingBox();
      await page.mouse.click(behind.x + behind.width / 2, behind.y + behind.height / 2);
      await page.getByRole('heading', { name: '¿Descartar este borrador?' }).waitFor({ state: 'detached' });
      await focused(back);
      assert.equal(await quantity('Rosas rojas').inputValue(), '13');
      await plus('Rosas rojas').click();
      assert.equal(await quantity('Rosas rojas').inputValue(), '14');
    });

    await suite.test('R-06 el teclado abre y cierra las hojas, vuelve al origen y elige', async () => {
      await enter();
      const first = row('Rosas rojas');
      await first.press('Enter');
      await materials.waitFor();
      await page.keyboard.press('Escape');
      await focused(first);
      await first.press('Enter');
      await materials.fill('blanca');
      await page.getByRole('button', { name: /^Rosa blanca, / }).press('Enter');
      await row('Rosa blanca').waitFor();
      // The next sheet opens once this one has left (where the focus lands after «Cambiar» is R-07).
      await page.getByRole('dialog').waitFor({ state: 'detached' });
      await add.press('Enter');
      await materials.waitFor();
      await button('Cerrar').press('Enter');
      await focused(add);

      await option('Grande').press('Enter');
      assert.equal(await option('Grande').getAttribute('aria-checked'), 'true');

      await price.fill('300.00');
      await button('Ver para enviar').press('Enter');
      await text('Elige un motivo para continuar.').waitFor();
      await button('Cliente recurrente').press('Enter');
      assert.equal(await button('Cliente recurrente').getAttribute('aria-selected'), 'true');

      await identity.press('Enter');
      await clientSearch.waitFor();
      await page.keyboard.press('Escape');
      await focused(identity);
      await identity.press('Enter');
      await page.getByRole('button', { name: /^Lía Ficticia, / }).press('Enter');
      await identityFor('Lía Ficticia').waitFor();
      await focused(identity);
    });

    await suite.test('Mostrador oculta costo, ganancia, tarifas y precios unitarios y enseña el anticipo', async () => {
      await enter();
      await counterChip.click();
      const active = page.getByRole('switch', { name: 'Mostrador activo' });
      await active.waitFor();
      assert.equal(await active.getAttribute('aria-checked'), 'true');
      await text('Vista de mostrador · costo y ganancia ocultos').waitFor();
      const { price: final } = expected.initial;
      const deposit = page.getByTestId('linea-anticipo');
      await deposit.filter({ hasText: /^Anticipo para apartar \(50\s%\): \$[\d,]+\.\d\d$/ }).waitFor();
      const half = Math.round(Number((await deposit.innerText()).split('$').at(-1).replace(/,/g, '')) * 100);
      assert.ok(Math.abs(half * 2 - final) <= 1, String(half));
      await page.getByTestId('pie-de-accion').getByLabel(`${money(final)} Anticipo ${money(half)}`, { exact: true }).waitFor();
      for (const hidden of [page.getByTestId('linea-ganancia'), rules, season, page.getByText(/^Te cuesta /), page.getByText(/ el tallo$/)]) {
        assert.equal(await hidden.count(), 0);
      }
      await button('Cambiar Rosas rojas, 12 tallos').waitFor();
      await capture('edge-mostrador');
      await button('Mostrar costo y ganancia').click();
      await page.getByRole('switch', { name: 'Mostrador', exact: true }).waitFor();
      await cents('initial');
    });

    // «Cambiar» and «Agregar» close their sheet with the focus on the line they changed or added (closeSheet in QuoteFlow).
    await suite.test('R-07 el foco queda en la línea cambiada o agregada al cerrar la hoja', async () => {
      await enter();
      await row('Rosas rojas').press('Enter');
      await materials.fill('blanca');
      await page.getByRole('button', { name: /^Rosa blanca, / }).press('Enter');
      await focused(row('Rosa blanca'));
      await add.press('Enter');
      await materials.fill('papel');
      await page.getByRole('button', { name: /^Papel de muestra, / }).press('Enter');
      await focused(quantity('Papel de muestra'));
    });

    await suite.test('el precio de cada tamaño en la ficha del ramo es el mismo al elegirlo en el cotizador', async () => {
      await page.goto(url);
      await page.getByRole('tab', { name: 'Catálogo' }).click();
      await page.getByRole('button', { name: /^Ramo de rosas de muestra/ }).click();
      await page.getByRole('textbox', { name: 'Veces que cambia Grande' }).waitFor();
      await text('$976.47').waitFor();
      await button('Cotizar a partir de este ramo').click();
      await cents('initial');
      await option('Grande').click();
      await cents('size');
      assert.equal(await option('Grande').getAttribute('aria-checked'), 'true');
      assert.equal(await quantity('Rosas rojas').inputValue(), '24');
    });

    assert.deepEqual([...new Set(warnings)], []);
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
    await rm(folder, { recursive: true, force: true });
  }
});
