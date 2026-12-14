// P-06 (#253): walkthrough of F-01 «Cotizar desde un ramo» and F-05 «Enviar y dar seguimiento» in Edge. It counts the
// taps of each case, and checks that the state is written after the share sheet, «No la mandé», «Ya la mandé»,
// «Deshacer» over the answer, what is written when leaving or going to the background, and the screen at 360 × 800 and
// at 320 with the text at 200 %. navigator.share is replaced by a sheet the test closes; the data is fictitious.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { brokenWords, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const captureDir = process.env.MACA_QUOTE_FLOW_CAPTURE_DIR;
const { chromium } = await import(process.env.MACA_PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.MACA_PLAYWRIGHT_MODULE)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const photo = resolve(import.meta.dirname, '../../../docs/residencia/landing-archivo/assets/fotos/demo-rosas-pastel.webp');
const SETTLE_MS = 450; // STEP_SETTLE_MS of src/quote/actions.ts plus a margin.

test('F-01 y F-05 Cotizar y Enviar (P-06) en Edge', { timeout: 300_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-quote-flow-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'quote-editor', wrapper: 'QuoteEditorFixture', photo }));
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
    // The sheet stays open until the test chooses an app or closes it.
    await page.addInitScript(() => {
      globalThis.sheets = [];
      navigator.canShare = () => true;
      navigator.share = (data) => new Promise((choose, reject) => {
        globalThis.sheets.push({ files: data.files?.length ?? 0, text: data.text ?? '' });
        globalThis.closeSheet = (chosen) => chosen ? choose() : reject(new DOMException('cerrada', 'AbortError'));
      });
    });
    const url = 'http://127.0.0.1:' + server.address().port;
    const button = (name) => page.getByRole('button', { name, exact: true });
    const heading = (name) => page.getByRole('heading', { name, exact: true });
    const text = (name) => page.getByText(name, { exact: true }).filter({ visible: true });
    const counts = {};
    let taps = 0;
    const tap = async (control) => { taps += 1; await control.click(); };
    const settle = () => page.waitForTimeout(SETTLE_MS);
    const ready = (name) => page.waitForFunction((label) => {
      const control = document.querySelector('[aria-label="' + label + '"]');
      return Boolean(control && control.getAttribute('aria-disabled') !== 'true');
    }, name);
    const state = () => page.evaluate(() => globalThis.editorState());
    const last = async () => (await state()).quotes[0];
    const until = (status) => page.waitForFunction((wanted) => globalThis.editorQuotes[0]?.status === wanted, status);
    const sheet = async (chosen) => {
      await page.waitForFunction(() => typeof globalThis.closeSheet === 'function');
      await page.evaluate((value) => { globalThis.closeSheet(value); globalThis.closeSheet = undefined; }, chosen);
    };
    // P-37 (AG-370): «No la mandé» (as a row) and «Cancelar cotización» wait in ⋮ while the quote waits.
    const MENU = 'Cancelar la cotización o regresarla a borrador';
    const fromMenu = async (name) => { await button(MENU).click(); await button(name).click(); };
    const target = async (control) => {
      const box = await control.boundingBox();
      assert.ok(box && box.width >= 48 && box.height >= 48, JSON.stringify(box));
      return box;
    };
    // The app cannot know that the message went out, so no text and no spoken name says it did.
    const neverClaimsSent = async () => assert.doesNotMatch(await page.evaluate(() => [
      document.body.innerText, ...[...document.querySelectorAll('[aria-label]')].map((node) => node.getAttribute('aria-label')),
    ].join('\n')), /enviad[ao]|mandaste|se envió/i);
    const noSideScroll = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    const scrollTo = (bottom) => page.evaluate((down) => {
      for (const node of document.querySelectorAll('div')) if (node.scrollHeight > node.clientHeight + 1) node.scrollTop = down ? node.scrollHeight : 0;
    }, bottom);
    const capture = async (name) => {
      if (!captureDir) return;
      await mkdir(captureDir, { recursive: true });
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await page.waitForTimeout(400); // The house notice fades in.
      await page.screenshot({ path: join(captureDir, name + '.png'), animations: 'disabled' });
    };
    // Android enlarges every text. On the web only rem text follows the browser, so the rest is doubled here by hand.
    const enlargeAll = async () => {
      const sizes = () => page.evaluate(() => [...document.querySelectorAll('div,span,h1,h2,h3')]
        .filter((node) => [...node.childNodes].some((child) => child.nodeType === Node.TEXT_NODE))
        .map((node) => { const style = getComputedStyle(node); return [parseFloat(style.fontSize), parseFloat(style.lineHeight)]; }));
      await setTextSize(page, 100);
      const normal = await sizes();
      await setTextSize(page, 200);
      await page.evaluate((before) => {
        [...document.querySelectorAll('div,span,h1,h2,h3')]
          .filter((node) => [...node.childNodes].some((child) => child.nodeType === Node.TEXT_NODE))
          .forEach((node, index) => {
            const [size, line] = before[index] ?? [];
            if (!size || node.dataset.doubled || Math.abs(parseFloat(getComputedStyle(node).fontSize) - size) > 0.1) return;
            node.dataset.doubled = 'yes';
            node.style.fontSize = size * 2 + 'px';
            if (line) node.style.lineHeight = line * 2 + 'px';
          });
      }, normal);
    };
    const openEditor = async () => {
      await page.goto(url);
      taps = 0;
      // The measure of #219 starts at the tab, so the totals compare with the 10 and 3 · 11 taps of before.
      await tap(page.getByRole('tab', { name: 'Cotizar', exact: true }));
      await tap(page.getByRole('button', { name: /^Desde un ramo/ }));
      await tap(page.getByRole('button', { name: /Ramo de rosas de muestra/ }));
      await button('Ver la cotización para enviar').waitFor();
      // P-37 A (#353): the next step is a full-width outline inside the margins, not loose text at the right.
      const send = await target(button('Ver la cotización para enviar'));
      assert.ok(send.x >= 19 && send.width >= page.viewportSize().width - 42, JSON.stringify(send));
      await capture('00-editor-' + page.viewportSize().width);
    };
    /** Up to «Lista para enviar», with the shortcut that asks for the client on the way. */
    const openCard = async () => {
      await openEditor();
      taps = 0;
      await tap(button('Ver la cotización para enviar'));
      await tap(button('Lía Ficticia, Nueva'));
      await heading('Lista para enviar').waitFor();
      await ready('Enviar');
    };
    const sent = async () => {
      await openCard();
      await tap(button('Enviar'));
      await sheet(true);
      await heading('Por responder').waitFor();
      await ready('Enviar otra vez');
    };

    await suite.test('F-01: del ramo a la cotización aceptada', async () => {
      await openEditor();
      await tap(button('Para, Elige a la clienta'));
      const search = page.getByRole('searchbox').or(page.getByRole('textbox', { name: /clienta|nombre/i })).filter({ visible: true }).first();
      taps += 1;
      await search.fill('lía');
      await tap(page.getByRole('button', { name: /^Lía Ficticia/ }).first());
      await button('Para, Lía Ficticia').waitFor();
      await tap(button('Ver la cotización para enviar'));
      await heading('Lista para enviar').waitFor();
      await ready('Enviar');
      for (const name of ['Enviar', 'Ya la mandé', 'Guardar como ramo nuevo']) await target(button(name));
      assert.equal(await button('Ya aceptó').count(), 0);
      await noSideScroll();
      await capture('01-lista-para-enviar');
      await tap(button('Enviar'));
      // With the sheet open nothing is written yet.
      await page.waitForFunction(() => globalThis.sheets.length === 1);
      assert.equal((await last()).status, 'borrador');
      const [shared] = await page.evaluate(() => globalThis.sheets);
      assert.equal(shared.files, 1);
      assert.ok(shared.text.includes('Ramo de rosas de muestra'));
      await sheet(true);
      await heading('Por responder').waitFor();
      const quote = await last();
      assert.equal(quote.status, 'enviada');
      assert.ok(quote.sentAt && quote.validUntil);
      await text('Quedó por responder.').waitFor();
      await page.getByText(/Lía Ficticia · desde\u00a0hoy/).waitFor();
      await neverClaimsSent();
      assert.equal(await button('No la mandé').count(), 1);
      for (const name of ['Ya aceptó', 'No la mandé', 'No le interesó', 'Enviar otra vez', 'Hacer otra versión', MENU]) await target(button(name));
      await ready('Enviar otra vez');
      await noSideScroll();
      await scrollTo(false);
      await capture('02-por-responder');
      await settle();
      await tap(button('Ya aceptó'));
      await heading('Aceptada').waitFor();
      await text('Marcaste que ya aceptó.').waitFor();
      await target(button('Deshacer'));
      await button('Apartar el pedido').waitFor();
      counts.f01 = taps;
      await capture('03-aceptada');
    });

    await suite.test('F-05 usual: ver, elegir la clienta y enviar', async () => {
      await sent();
      counts.f05usual = taps;
    });

    await suite.test('F-05 largo: de la tarjeta a Cotizar, por responder y otra versión', async () => {
      await sent();
      // M-02: once it was sent, ‹ goes to Cotizar and not back to choosing a bouquet.
      await tap(button('Regresar a Cotizar'));
      await page.getByRole('button', { name: /^Ver cotizaciones\. 1 pendiente$/ }).waitFor();
      assert.equal(await heading('Desde un ramo').count(), 0);
      await capture('04-cotizar');
      await tap(page.getByRole('button', { name: /^Ver cotizaciones/ }));
      await tap(button('Filtrar cotizaciones: Pendientes'));
      await tap(page.getByRole('radio', { name: 'Por responder', exact: true }));
      await tap(page.getByRole('button', { name: /^Ramo de rosas de muestra, Lía Ficticia/ }));
      await heading('Por responder').waitFor();
      // Opened later, «No la mandé» waits in ⋮ (P-37, AG-370); «No le interesó» is the one way out in sight.
      await target(button('Ya aceptó'));
      await target(button(MENU));
      assert.equal(await button('No la mandé').count(), 0);
      await target(button('No le interesó'));
      await neverClaimsSent();
      await ready('Enviar otra vez');
      await scrollTo(false);
      await capture('05-por-responder-despues');
      await scrollTo(true);
      await capture('05-por-responder-despues-abajo');
      await tap(button('Hacer otra versión'));
      await button('Ver la cotización para enviar').waitFor();
      await tap(button('Regresar a Tus cotizaciones'));
      counts.f05largo = taps;
      const quotes = (await state()).quotes;
      assert.deepEqual(quotes.map((quote) => quote.status).sort(), ['borrador', 'enviada']);
    });

    await suite.test('S: contestó, de Cotizar a «Apartar el pedido» y de regreso a la tarjeta', async () => {
      await sent();
      await button('Regresar a Cotizar').click();
      taps = 0;
      // P-34: «Ver cotizaciones» opens «Pendientes», one tap more than the old summary row in Cotizar.
      await tap(page.getByRole('button', { name: /^Ver cotizaciones/ }));
      await tap(page.getByRole('button', { name: /^Ramo de rosas de muestra, Lía Ficticia/ }));
      await heading('Por responder').waitFor();
      await tap(button('Ya aceptó'));
      await settle();
      await tap(button('Apartar el pedido'));
      await heading('Apartar el pedido').waitFor();
      counts.seguimiento = taps;
      assert.equal((await last()).status, 'aceptada');
      await button('Regresar a Cotización').click();
      await heading('Aceptada').waitFor();
      assert.equal(await button('Deshacer').count(), 0);
    });

    await suite.test('al volver de «Apartar el pedido» sin salir de la cotización nueva, se ve la tarjeta y no un borrador', async () => {
      await sent();
      await settle();
      await button('Ya aceptó').click();
      await settle();
      await button('Apartar el pedido').click();
      await heading('Apartar el pedido').waitFor();
      await button('Regresar a Cotización').click();
      await heading('Aceptada').waitFor();
      assert.equal((await state()).quotes.length, 1);
      await button('Regresar a Cotizar').click();
      await page.getByRole('heading', { name: /^¿Qué cotizamos/ }).waitFor();
    });

    await suite.test('cerrar la hoja sin elegir una app la deja lista, sin escribir nada', async () => {
      await openCard();
      const writes = (await state()).writes.length;
      await button('Enviar').click();
      await sheet(false);
      await text('No se envió. Sigue lista.').waitFor();
      await heading('Lista para enviar').waitFor();
      assert.equal((await last()).status, 'borrador');
      assert.equal((await state()).writes.length, writes);
      await ready('Enviar');
      await capture('06-no-se-envio');
      // It can be sent again at once.
      await button('Enviar').click();
      await sheet(true);
      await heading('Por responder').waitFor();
    });

    await suite.test('«No la mandé» la regresa a borrador editable, sin reloj', async () => {
      await sent();
      await page.waitForTimeout(6500);
      await button('No la mandé').click();
      await heading('Lista para enviar').waitFor();
      await text('Quedó lista para enviar.').waitFor();
      const quote = await last();
      assert.deepEqual([quote.status, quote.sentAt, quote.validUntil, quote.sharePhotoKey], ['borrador', null, null, null]);
      await ready('Enviar');
      await capture('07-no-la-mande');
      await button('Regresar a Ajustar la cotización').click();
      await button('Ver la cotización para enviar').waitFor();
      await button('Ver la cotización para enviar').click();
      await heading('Lista para enviar').waitFor();
    });

    await suite.test('«No la mandé» sigue al volver a abrirla; corregida y enviada otra vez estrena fecha y vigencia', async () => {
      await page.clock.install({ time: new Date('2026-12-10T18:00:00Z') });
      await sent();
      const first = await last();
      assert.equal(first.validUntil, '2026-12-13');
      await button('Regresar a Cotizar').click();
      // Four days later it has expired; nobody answered, so it can still be corrected.
      await page.clock.setSystemTime(new Date('2026-12-14T18:00:00Z'));
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      await page.getByRole('button', { name: /^Ver cotizaciones/ }).click();
      await page.getByRole('button', { name: /^Ramo de rosas de muestra, Lía Ficticia/ }).click();
      await heading('Vencida').waitFor();
      await page.getByText(/Lía Ficticia · del 10 de diciembre/).or(page.getByText(/Lía Ficticia · del\s10\sde\sdiciembre/)).first().waitFor();
      await neverClaimsSent();
      await target(button(MENU));
      await scrollTo(false);
      await capture('13-vencida');
      await scrollTo(true);
      await capture('13-vencida-abajo');
      await fromMenu('No la mandé');
      await heading('Lista para enviar').waitFor();
      await button('Regresar a Ajustar la cotización').click();
      await button('Ver la cotización para enviar').waitFor();
      await button('Ver la cotización para enviar').click();
      await ready('Enviar');
      await button('Enviar').click();
      await sheet(true);
      await heading('Por responder').waitFor();
      const again = await last();
      assert.deepEqual([again.id, again.validUntil, again.sentAt.slice(0, 10)], [first.id, '2026-12-17', '2026-12-14']);
      assert.equal((await state()).quotes.length, 1);
      await page.clock.setSystemTime(new Date());
    });

    await suite.test('si la hoja regresa después de medianoche, vale la fecha del toque', async () => {
      await page.clock.setSystemTime(new Date('2026-12-11T05:59:00Z'));
      await openCard();
      await button('Enviar').click();
      await page.waitForFunction(() => globalThis.sheets.length === 1);
      await page.clock.setSystemTime(new Date('2026-12-11T06:03:00Z'));
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      await sheet(true);
      await heading('Por responder').waitFor();
      const quote = await last();
      assert.deepEqual([quote.sentAt.slice(0, 16), quote.validUntil], ['2026-12-11T05:59', '2026-12-13']);
      await page.clock.setSystemTime(new Date());
    });

    await suite.test('«Enviar otra vez» cancelado no quita «No la mandé»', async () => {
      await sent();
      await button('Enviar otra vez').click();
      await sheet(false);
      await text('No se envió otra vez.').waitFor();
      assert.equal((await last()).status, 'enviada');
      await button('No la mandé').waitFor();
    });

    await suite.test('«Ya la mandé» la anota sin abrir la hoja', async () => {
      await openCard();
      await button('Ya la mandé').click();
      await heading('Por responder').waitFor();
      assert.equal(await page.evaluate(() => globalThis.sheets.length), 0);
      await button(MENU).waitFor();
      assert.equal((await last()).status, 'enviada');
    });

    /** Taps twice, or more, on the same point of the glass, as a finger does: the second tap gets whatever is there. */
    const tapsInPlace = async (control, waits, x = 0.25) => {
      await control.scrollIntoViewIfNeeded();
      const box = await control.boundingBox();
      const point = [box.x + box.width * x, box.y + box.height / 2];
      await page.mouse.click(...point);
      for (const wait of waits) { await page.waitForTimeout(wait); await page.mouse.click(...point); }
      await page.waitForTimeout(300);
    };

    await suite.test('varios toques en «No la mandé» la dejan en borrador, también vencida y aunque sean lentos', async () => {
      for (const [expired, waits] of [[false, [120]], [false, [250]], [false, [700]], [true, [150]], [true, [700]], [true, [150, 500, 700]]]) {
        await page.clock.setSystemTime(new Date('2026-12-10T18:00:00Z'));
        await sent();
        await button('Regresar a Cotizar').click();
        if (expired) {
          await page.clock.setSystemTime(new Date('2026-12-14T18:00:00Z'));
          await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
        }
        await page.getByRole('button', { name: /^Ver cotizaciones/ }).click();
        await page.getByRole('button', { name: /^Ramo de rosas de muestra, Lía Ficticia/ }).click();
        await heading(expired ? 'Vencida' : 'Por responder').waitFor();
        await settle();
        await scrollTo(true);
        await button(MENU).click();
        await tapsInPlace(button('No la mandé'), waits);
        const quote = await last();
        assert.deepEqual([quote.status, quote.sentAt, quote.validUntil], ['borrador', null, null], JSON.stringify({ expired, waits }));
        await heading('Lista para enviar').waitFor();
      }
      // Right after sending, under the button.
      await sent();
      await settle();
      await tapsInPlace(button('No la mandé'), [150, 600]);
      assert.equal((await last()).status, 'borrador');
      assert.equal(await page.evaluate(() => globalThis.sheets.length), 1);
    });

    await suite.test('tras «No la mandé», volver a anotarla pide decirlo y la deja como estaba, también vencida', async () => {
      await page.clock.setSystemTime(new Date('2026-12-10T18:00:00Z'));
      await sent();
      const before = await last();
      await button('Regresar a Cotizar').click();
      await page.clock.setSystemTime(new Date('2026-12-14T18:00:00Z'));
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      await page.getByRole('button', { name: /^Ver cotizaciones/ }).click();
      await page.getByRole('button', { name: /^Ramo de rosas de muestra, Lía Ficticia/ }).click();
      await heading('Vencida').waitFor();
      await fromMenu('No la mandé');
      await heading('Lista para enviar').waitFor();
      await text('Quedó lista para enviar, con vigencia nueva.').waitFor();
      await settle();
      await button('Ya la mandé').click();
      await text('¿Sí la mandaste? Quedará como estaba.').waitFor();
      await button('Sí, la mandé').scrollIntoViewIfNeeded();
      for (const name of ['Sí, la mandé', 'No, volver']) await target(button(name));
      await noSideScroll();
      await capture('14-ya-la-mande-pregunta');
      await button('No, volver').click();
      assert.equal((await last()).status, 'borrador');
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Ya la mandé');
      await button('Ya la mandé').click();
      await button('Sí, la mandé').click();
      await heading('Vencida').waitFor();
      assert.deepEqual(await last(), before);
      await button(MENU).waitFor();
    });

    await suite.test('si los precios cambiaron, el botón tras «No la mandé» lleva a revisarlos y no a enviar', async () => {
      for (const expired of [true, false]) {
        await page.clock.setSystemTime(new Date('2026-12-10T18:00:00Z'));
        await sent();
        await button('Regresar a Cotizar').click();
        await page.evaluate(() => globalThis.raiseFlowerPrice());
        if (expired) await page.clock.setSystemTime(new Date('2026-12-14T18:00:00Z'));
        await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
        await page.getByRole('button', { name: /^Ver cotizaciones/ }).click();
        await page.getByRole('button', { name: /^Ramo de rosas de muestra, Lía Ficticia/ }).click();
        await heading(expired ? 'Vencida' : 'Por responder').waitFor();
        assert.equal(await text('Hay un precio para revisar en tu cotización.').count(), 0);
        await settle();
        await fromMenu('No la mandé');
        await heading('Por revisar').waitFor();
        await text('Hay un precio para revisar en tu cotización.').waitFor();
        assert.equal(await button('Enviar').count(), 0);
        await target(button('Ajustar la cotización'));
        await noSideScroll();
        await scrollTo(false);
        if (expired) await capture('15-por-revisar');
        await settle();
        await button('Ajustar la cotización').click();
        // The editor shows the same notice and its decision; sending with the old price is still hers to choose.
        await button('Usar los precios de hoy').waitFor();
        await text('Hay un precio para revisar en tu cotización.').waitFor();
        await button('Ver la cotización para enviar').click();
        await heading('Lista para enviar').waitFor();
        await ready('Enviar');
      }
    });

    await suite.test('un toque pasada la medianoche, con la tarjeta aún de ayer, queda con la fecha de la tarjeta', async () => {
      await page.clock.setSystemTime(new Date('2026-12-11T05:59:50Z'));
      await openCard();
      const validity = await page.getByText(/^Válida hasta el/).first().innerText();
      // Ten seconds later the date changed and the 30 s clock of the screen has not ticked yet.
      await page.clock.setSystemTime(new Date('2026-12-11T06:00:02Z'));
      await button('Enviar').click();
      await sheet(true);
      await heading('Por responder').waitFor();
      assert.equal((await last()).validUntil, '2026-12-13');
      assert.equal(await page.getByText(/^Válida hasta el/).first().innerText(), validity);
      await page.clock.setSystemTime(new Date());
    });

    await suite.test('un doble toque en «Ya la mandé» no la regresa a borrador', async () => {
      for (const [wait, x] of [[60, 0.25], [300, 0.9], [700, 0.9], [700, 0.25]]) {
        await openCard();
        await tapsInPlace(button('Ya la mandé'), [wait], x);
        assert.equal((await last()).status, 'enviada', JSON.stringify([wait, x]));
        await heading('Por responder').waitFor();
      }
      await page.clock.setSystemTime(new Date());
    });

    await suite.test('un doble toque no salta un paso y «Deshacer» no escribe', async () => {
      await sent();
      await settle();
      await button('Ya aceptó').dblclick();
      await heading('Aceptada').waitFor();
      await page.waitForTimeout(200);
      assert.equal(await heading('Apartar el pedido').count(), 0);
      assert.equal((await last()).status, 'enviada');
      await button('Deshacer').click();
      await heading('Por responder').waitFor();
      await button('No la mandé').waitFor();
      assert.equal((await last()).status, 'enviada');
      await button('No le interesó').click();
      await heading('Rechazada').waitFor();
      await text('Marcaste que no le interesó.').waitFor();
      await capture('08-rechazada');
      await button('Deshacer').click();
      await heading('Por responder').waitFor();
      assert.equal((await last()).status, 'enviada');
    });

    await suite.test('la respuesta se guarda al salir y al pasar a segundo plano', async () => {
      await sent();
      await button('No le interesó').click();
      await heading('Rechazada').waitFor();
      await button('Regresar a Cotizar').click();
      await until('rechazada');
      await sent();
      await settle();
      await button('Ya aceptó').click();
      await heading('Aceptada').waitFor();
      await page.evaluate(() => {
        Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await until('aceptada');
      await page.evaluate(() => {
        delete document.visibilityState;
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await button('Apartar el pedido').waitFor();
      assert.equal(await button('Deshacer').count(), 0);
    });

    await suite.test('si no se pudo guardar, lo dice y no finge: enviar, «No la mandé» y la respuesta', async () => {
      await openCard();
      await button('Enviar').click();
      await page.evaluate(() => globalThis.failNextQuoteEditorChange());
      await sheet(true);
      await ready('Enviar');
      await heading('Lista para enviar').waitFor();
      assert.equal(await text('Quedó por responder.').count(), 0);
      await button('Enviar').click();
      await sheet(true);
      await heading('Por responder').waitFor();
      await page.evaluate(() => globalThis.failNextQuoteEditorChange());
      await settle();
      await button('No la mandé').click();
      await ready('No la mandé');
      await heading('Por responder').waitFor();
      await settle();
      await button('Ya aceptó').click();
      await settle();
      await page.evaluate(() => globalThis.failNextQuoteEditorChange());
      await button('Apartar el pedido').click();
      await heading('Por responder').waitFor();
      assert.equal((await last()).status, 'enviada');
    });

    await suite.test('«Cancelar cotización» conserva su pregunta', async () => {
      await sent();
      await fromMenu('Cancelar cotización');
      await button('No, volver').click();
      await fromMenu('Cancelar cotización');
      await button('Sí, cancelar cotización').scrollIntoViewIfNeeded();
      await capture('09-cancelar');
      await button('Sí, cancelar cotización').click();
      await heading('Cancelada').waitFor();
    });

    await suite.test('320 px con el texto al 200 %: nada se sale ni se parte', async () => {
      await page.setViewportSize({ width: 320, height: 640 });
      // P-37 (AG-370): at 200 % the fixed foot of the editor never covers the last control of the form.
      await openEditor();
      await setTextSize(page, 200);
      await enlargeAll();
      await noSideScroll();
      await scrollTo(true);
      const lastControl = await button(/Agregar flor o insumo/).boundingBox();
      const foot = await button('Ver la cotización para enviar').boundingBox();
      assert.ok(lastControl && foot && lastControl.y + lastControl.height <= foot.y + 1, JSON.stringify({ lastControl, foot }));
      await capture('00-editor-200-abajo');
      await setTextSize(page, 100);
      await openCard();
      await setTextSize(page, 200);
      const check = async (name) => {
        await enlargeAll();
        await noSideScroll();
        assert.deepEqual(await brokenWords(page), []);
        await scrollTo(false);
        await capture(name);
        await scrollTo(true);
        await capture(name + '-abajo');
      };
      await check('10-texto-200-lista');
      for (const name of ['Enviar', 'Ya la mandé']) await target(button(name));
      await button('Enviar').click();
      await sheet(true);
      await heading('Por responder').waitFor();
      await ready('Enviar otra vez');
      await check('11-texto-200-por-responder');
      for (const name of ['Ya aceptó', MENU]) await target(button(name));
      await settle();
      await button('Ya aceptó').click();
      await heading('Aceptada').waitFor();
      await check('12-texto-200-aceptada');
      await target(button('Deshacer'));
      await setTextSize(page, 100);
      await page.setViewportSize({ width: 360, height: 800 });
    });

    suite.diagnostic('toques ' + JSON.stringify(counts));
    assert.deepEqual(counts, { f01: 9, f05usual: 3, f05largo: 10, seguimiento: 4 });
    if (captureDir) await writeFile(join(captureDir, 'toques.json'), JSON.stringify(counts, null, 2) + '\n');
    assert.deepEqual([...new Set(warnings)], []);
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
    await rm(folder, { recursive: true, force: true });
  }
});
