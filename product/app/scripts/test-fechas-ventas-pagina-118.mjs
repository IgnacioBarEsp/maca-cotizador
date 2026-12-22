// QA focalizada F19/F20/F21 (#653) en Edge: un solo export de Expo monta los componentes reales
// Dates117, Sales117 y MyPage117 sobre MemoryRecordStore + SyncEngine sin transporte (datos ficticios).
// Uso: MACA_PLAYWRIGHT_MODULE=<ruta a playwright/index.mjs> node --test scripts/test-fechas-ventas-pagina-118.mjs
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { brokenWords, scaleEveryText, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');

const WIDTHS = [[360, 800], [390, 844], [851, 900], [1024, 800], [1280, 800]];
const SCREENS = [
  { key: 'dates', root: 'dates-page', ready: 'dates-almanac' },
  { key: 'sales', root: 'sales-page', ready: 'sales-total' },
  { key: 'mypage', root: 'mypage-page', ready: 'mypage-preview' },
];

test('F19/F20/F21 fixture focalizada en Edge (#653)', { timeout: 600_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-f653-edge-'));
  let server;
  let browser;
  let context;
  let page;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, {
      fixture: 'fechasVentasPagina118',
      wrapper: 'FechasVentasPagina118Fixture',
    }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    context = await browser.newContext({
      viewport: { width: 360, height: 800 },
      reducedMotion: 'reduce',
      colorScheme: 'light',
    });
    await scaleEveryText(context);
    page = await context.newPage();
    page.setDefaultTimeout(15_000);
    const errors = [];
    const sandboxNotice = /Blocked script execution in 'about:srcdoc' because the document's frame is sandboxed and the 'allow-scripts' permission is not set\./;
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error' && !sandboxNotice.test(message.text())) errors.push(message.text());
    });
    const url = 'http://127.0.0.1:' + server.address().port;

    const goto = async (screen, query = '') => {
      await page.goto(`${url}/?screen=${screen}${query}`, { waitUntil: 'load' });
    };
    const ready = async (screen) => {
      const entry = SCREENS.find((item) => item.key === screen);
      await page.getByTestId(entry.root).waitFor();
      await page.getByTestId(entry.ready).waitFor();
    };
    const rootStyle = async (root) => page.getByTestId(root).evaluate((node) => {
      const style = getComputedStyle(node);
      return { background: style.backgroundColor, color: style.color };
    });
    const target = async (locator, label) => {
      const box = await locator.boundingBox();
      assert.ok(box && box.width >= 47.5 && box.height >= 47.5, `${label}: ${JSON.stringify(box)}`);
    };

    await suite.test('matriz 360/390/851/1024/1280, Día/Noche y 200 % sin desborde ni palabras partidas', async () => {
      for (const screen of SCREENS) {
        for (const [width, height] of WIDTHS) {
          for (const night of [false, true]) {
            await page.setViewportSize({ width, height });
            await goto(screen.key, `&night=${night ? 1 : 0}&still=1`);
            await ready(screen.key);
            assert.equal(await page.evaluate(() => document.documentElement.classList.contains('night')), night);
            const style = await rootStyle(screen.root);
            assert.equal(style.background, night ? 'rgb(22, 35, 45)' : screen.key === 'sales' ? 'rgb(251, 248, 241)' : 'rgb(251, 250, 246)', `${screen.key} ${width} ${night ? 'Noche' : 'Día'} fondo`);
            await setTextSize(page, 200);
            assert.deepEqual(await brokenWords(page, `[data-testid="${screen.root}"]`, { slides: true }), [], `${screen.key} ${width} ${night ? 'Noche' : 'Día'} 200 %: palabra partida`);
            const overflow = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth));
            assert.ok(overflow <= width + 1, `${screen.key} ${width} ${night ? 'Noche' : 'Día'} 200 %: desborde ${overflow}`);
            await setTextSize(page, 100);
          }
        }
      }
    });

    await suite.test('Fechas: almanaque, quitar/Deshacer, teclado, alta de promoción y fallos', async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await goto('dates', '&night=0&still=1');
      await ready('dates');
      const almanac = page.getByRole('region', { name: 'Almanaque de doce meses' });
      await almanac.waitFor();
      assert.equal(await almanac.locator('li.almanacMonth').count(), 12);
      assert.match(await almanac.innerText(), /Leyenda del almanaque|Fechas del taller de un vistazo/);
      assert.equal(await almanac.getByRole('list', { name: 'Leyenda del almanaque' }).locator('li').count(), 4);
      const december = almanac.locator('li.almanacMonth').nth(11);
      assert.match((await december.getAttribute('aria-label')) ?? '', /^diciembre: 1 sin envío, 1 fuertes, 1 promociones, 1 especiales$/);
      assert.equal(await page.getByText('San Valentín').count(), 0, 'la fecha fija retirada no debe aparecer');
      assert.match(await page.getByTestId('dates-closed').inputValue(), /^$/);
      await page.getByText('24 de diciembre de 2026').first().waitFor();
      await target(page.getByTestId('dates-remove-closed').first(), 'quitar día sin envío');
      // Teclado: el botón de quitar recibe Enter y luego Deshacer se activa con Enter.
      await page.getByTestId('dates-remove-closed').first().focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(250);
      const undoCount = await page.getByTestId('dates-undo').count();
      if (undoCount === 0) {
        const alerts = await page.locator('[role="alert"], .warn, .toast547').allInnerTexts().catch(() => []);
        assert.fail(`quitar día no mostró Deshacer; estado: ${JSON.stringify({ alerts, text: await page.getByTestId('dates-page').innerText() })}`);
      }
      await page.getByTestId('dates-undo').waitFor();
      assert.equal(await page.getByTestId('dates-remove-closed').count(), 0);
      await page.getByTestId('dates-undo').focus();
      await page.keyboard.press('Enter');
      await page.getByTestId('dates-remove-closed').waitFor();
      assert.equal(await page.getByTestId('dates-remove-closed').count(), 1);
      assert.equal(await page.getByTestId('dates-undo').count(), 0);

      // Alta de promoción con atajo y vista previa viva; se conserva hasta retirar.
      await page.getByTestId('dates-promos-name').fill('Promo ficticia 15');
      await page.getByRole('button', { name: 'Esta semana', exact: true }).last().click();
      await page.getByRole('button', { name: '15 %', exact: true }).click();
      assert.match(await page.locator('.livePreview118').last().innerText(), /Promo ficticia 15[\s\S]*15 %/);
      await page.getByTestId('dates-add-promos').click();
      await page.getByText('Promo ficticia 15').waitFor();
      // El menú contextual ofrece repetir al año siguiente y se cierra con teclado.
      const options = page.getByRole('button', { name: 'Opciones de Promo ficticia 15' });
      await target(options, 'opciones de promoción');
      await options.click();
      await page.getByRole('menu', { name: 'Acciones para Promo ficticia 15' }).waitFor();
      await page.keyboard.press('Escape');
      await page.getByRole('menu', { name: 'Acciones para Promo ficticia 15' }).waitFor({ state: 'detached' });
      assert.equal(await options.evaluate((node) => node === document.activeElement), true, 'Escape devuelve el foco al botón que abrió el menú');

      await goto('dates', '&night=0&still=1&readonly=1');
      await ready('dates');
      assert.equal(await page.getByTestId('dates-remove-closed').first().isDisabled(), true, 'solo lectura desactiva quitar');

      await goto('dates', '&night=0&still=1&fail=dates-load');
      await page.getByRole('alert').filter({ hasText: 'No se pudieron cargar las fechas.' }).waitFor();
      await page.getByRole('button', { name: 'Recargar' }).waitFor();

      await goto('dates', '&night=0&still=1&fail=dates-save');
      await ready('dates');
      await page.getByTestId('dates-remove-closed').first().click();
      await page.getByRole('alert').filter({ hasText: 'No se pudo guardar. Intenta de nuevo.' }).waitFor();
      assert.equal(await page.getByText('24 de diciembre de 2026').first().isVisible(), true, 'un fallo de guardado conserva la fecha');
    });

    await suite.test('Ventas: periodos 7/30/90, rango personalizado, gráfica/tablas accesibles y fallos', async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await goto('sales', '&night=0&still=1');
      await ready('sales');
      const total = page.getByTestId('sales-total');
      // El periodo inicial de la pantalla es 30 días.
      assert.equal(await page.getByTestId('sales-days-30').getAttribute('aria-pressed'), 'true');
      assert.match(await total.innerText(), /\$1,100/);
      assert.match(await page.getByRole('region', { name: 'Resumen de ventas' }).innerText(), /Total acordado[\s\S]*5 pedidos[\s\S]*Promedio · \$220[\s\S]*68\.2 % cobrado/i);
      assert.equal(await page.getByTestId('sales-banknotes').getAttribute('aria-label'), '68.2 % cobrado; 7 de 10 billetes');
      assert.match(await page.getByTestId('sales-paid').innerText(), /\$750/);
      assert.match(await page.getByTestId('sales-balance').innerText(), /\$350/);
      assert.equal(await page.getByTestId('sales-banknotes').locator('li').count(), 10);

      await page.getByTestId('sales-days-7').focus();
      await page.keyboard.press('Enter');
      await page.getByTestId('sales-days-7').and(page.locator('[aria-pressed="true"]')).waitFor();
      assert.match(await total.innerText(), /\$800/);
      assert.match(await page.getByTestId('sales-paid').innerText(), /\$450/);
      assert.match(await page.getByTestId('sales-balance').innerText(), /\$350/);
      assert.match(await page.getByRole('status').first().innerText(), /Ventas del periodo/);
      assert.match(await page.getByRole('img', { name: /Gráfica de cobrado y por cobrar por día/ }).getAttribute('aria-label'), /cobrado y por cobrar/);

      await page.getByTestId('sales-days-90').click();
      await page.getByTestId('sales-days-90').and(page.locator('[aria-pressed="true"]')).waitFor();
      assert.match(await total.innerText(), /\$1,300/);
      assert.match(await page.getByTestId('sales-paid').innerText(), /\$750/);
      assert.match(await page.getByTestId('sales-balance').innerText(), /\$550/);
      const ranking = page.getByTestId('sales-ranking');
      await ranking.locator('.rankLabel').filter({ hasText: 'Otros' }).waitFor();
      await ranking.getByText('Ver tabla de ramos más pedidos').click();
      await ranking.getByRole('table').waitFor();
      assert.match(await ranking.getByRole('table').innerText(), /Ramo Luna/);
      await page.getByTestId('sales-chart').getByText('Ver tabla de cobrado y por cobrar').click();
      await page.getByTestId('sales-chart').getByRole('table').waitFor();
      assert.match(await page.getByTestId('sales-chart').getByRole('table').innerText(), /Por cobrar/);

      await page.getByTestId('sales-from').fill('2026-12-31');
      await page.getByTestId('sales-to').fill('2026-12-01');
      await page.getByTestId('sales-invalid').waitFor();
      await page.getByTestId('sales-from').fill('2025-01-01');
      await page.getByTestId('sales-to').fill('2025-01-02');
      await page.getByTestId('sales-empty').waitFor();

      await page.getByTestId('sales-from').fill('2026-12-01');
      await page.getByTestId('sales-to').fill('2026-12-31');
      await page.getByTestId('sales-days-7').focus();
      await page.keyboard.press('Enter');
      await page.getByTestId('sales-days-7').and(page.locator('[aria-pressed="true"]')).waitFor();

      await page.setViewportSize({ width: 360, height: 800 });
      await setTextSize(page, 200);
      assert.deepEqual(await brokenWords(page, '[data-testid="sales-page"]', { slides: true }), [], 'Ventas con tablas abiertas al 200 %: palabra partida');
      const tableFit = await page.evaluate(() => ({
        overflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
        scrolls: [...document.querySelectorAll('.sales117 .tableScroll')].map((node) => node.scrollWidth > node.clientWidth),
      }));
      assert.ok(tableFit.overflow <= 361, `Ventas 360 al 200 %: desborde ${tableFit.overflow}`);
      assert.ok(tableFit.scrolls.some(Boolean), 'las tablas abiertas al 200 % se desplazan dentro de su región');
      await setTextSize(page, 100);
      await page.setViewportSize({ width: 390, height: 844 });

      await goto('sales', '&night=1&still=1&fail=sales-load');
      await page.getByTestId('sales-page').waitFor();
      await page.getByText('No se pudieron cargar las ventas.').waitFor();
      assert.equal(await page.getByRole('alert').filter({ hasText: 'No se pudieron cargar las ventas.' }).count(), 1);
    });

    await suite.test('Mi página: vista previa Ramos/Reseñas, destacada/borrar+Deshacer, precio y fallos', async () => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await goto('mypage', '&night=0&still=1');
      await ready('mypage');
      for (const [id, label] of [
        ['mypage-open-ramos', 'Ramos y precios'], ['mypage-open-vitrina', 'Vitrina 3D'],
        ['mypage-open-fotos', 'Fotos de Nosotras'], ['mypage-open-resenas', 'Reseñas'],
        ['mypage-open-redes', 'Blog y redes'],
      ]) {
        assert.match(await page.getByTestId(id).innerText(), new RegExp(label));
      }
      const frame = page.locator('iframe[title="Vista previa local de MACA"]');
      await frame.waitFor();
      assert.equal(await frame.getAttribute('sandbox'), 'allow-same-origin');
      assert.match(await frame.getAttribute('srcdoc'), /Ramo Luna ficticio[\s\S]*Cita ficticia visible de la reseña/);
      assert.doesNotMatch(await frame.getAttribute('srcdoc'), /Cita oculta que no debe salir/);
      await target(page.getByTestId('mypage-preview-toggle'), 'plegar vista previa');
      await page.getByTestId('mypage-preview-toggle').focus();
      assert.equal(await page.getByTestId('mypage-preview-toggle').getAttribute('aria-expanded'), 'true');
      await page.keyboard.press('Enter');
      await page.getByTestId('mypage-preview-toggle').and(page.locator('[aria-expanded="false"]')).waitFor();
      assert.equal(await page.locator('iframe[title="Vista previa local de MACA"]').count(), 0);
      await page.getByTestId('mypage-preview-toggle').focus();
      await page.keyboard.press('Enter');
      await page.locator('iframe[title="Vista previa local de MACA"]').waitFor();

      // Reseñas: la destacada y su mazo salen en la vista previa; la guardada no.
      await page.getByTestId('mypage-open-resenas').focus();
      await page.keyboard.press('Enter');
      await page.getByTestId('mypage-review-r1').waitFor();
      assert.match(await page.getByTestId('mypage-review-r1').innerText(), /Reseña destacada/);
      assert.match(await page.getByText('Guardadas · no se ven').innerText(), /Guardadas · no se ven/);
      assert.match(await page.getByTestId('mypage-review-r3').innerText(), /Guardada · no se ve/);
      let doc = await page.locator('iframe[title="Vista previa local de MACA"]').getAttribute('srcdoc');
      assert.match(doc, /data-preview-section="resenas"[\s\S]*Cita ficticia visible de la reseña/);
      assert.doesNotMatch(doc, /Cita oculta que no debe salir/);

      // Borrar reseña y Deshacer restauran también su metadato y la destacada.
      await page.getByTestId('mypage-review-r1').locator('button.item').click();
      await page.getByTestId('mypage-review-remove').click();
      await page.getByText('Reseña borrada.').waitFor();
      await page.getByTestId('mypage-undo').waitFor();
      assert.equal(await page.getByTestId('mypage-review-r1').count(), 0);
      await page.getByTestId('mypage-undo').click();
      await page.getByTestId('mypage-review-r1').waitFor();
      assert.match(await page.getByTestId('mypage-review-r1').innerText(), /Reseña destacada[\s\S]*Cita ficticia visible/);

      // Ramos: vista previa del ramo visible y alternar precio/estado.
      await page.getByRole('button', { name: 'Volver', exact: true }).click();
      await page.getByTestId('mypage-open-ramos').click();
      await page.getByTestId('mypage-ramo-r-luna').waitFor();
      doc = await page.locator('iframe[title="Vista previa local de MACA"]').getAttribute('srcdoc');
      assert.match(doc, /data-preview-section="ramos"[\s\S]*Ramo Luna ficticio/);
      assert.doesNotMatch(doc, /Ramo Sol ficticio/);
      await target(page.getByTestId('mypage-ramo-toggle-r-luna'), 'ocultar ramo');
      assert.equal(await page.getByTestId('mypage-price-card-all').getAttribute('aria-pressed'), 'true');

      await goto('mypage', '&night=0&still=1&readonly=1');
      await ready('mypage');
      assert.equal(await page.getByTestId('mypage-price-card-off').isDisabled(), true, 'solo lectura desactiva precios');
      await page.getByTestId('mypage-open-ramos').click();
      assert.equal(await page.getByTestId('mypage-ramo-toggle-r-luna').isDisabled(), true, 'solo lectura desactiva visibilidad');

      await goto('mypage', '&night=0&still=1&fail=mypage-load');
      await page.getByTestId('mypage-page').waitFor();
      await page.getByText('No se pudo abrir Mi página.').waitFor();
      await page.getByRole('button', { name: 'Reintentar' }).waitFor();

      await goto('mypage', '&night=0&still=1&fail=mypage-save');
      await ready('mypage');
      await page.getByTestId('mypage-open-ramos').click();
      await page.getByTestId('mypage-ramo-toggle-r-luna').click();
      await page.getByTestId('mypage-error').waitFor();
      assert.match(await page.getByTestId('mypage-error').innerText(), /Sin conexión ficticia al guardar Mi página/);
      assert.equal(await page.getByTestId('mypage-ramo-r-luna').isVisible(), true);
      await page.getByTestId('mypage-ramo-toggle-r-luna').click();
      await page.getByText('Oculto · Puedes volver a mostrarlo').waitFor();
    });

    assert.deepEqual(errors, [], `errores de consola/página: ${errors.join(' | ')}`);
  } finally {
    await page?.close().catch(() => undefined);
    await context?.close().catch(() => undefined);
    await browser?.close().catch(() => undefined);
    if (server) {
      server.closeAllConnections?.();
      await new Promise((done) => server.close(done));
    }
    await rm(folder, { recursive: true, force: true }).catch(() => undefined);
  }
});
