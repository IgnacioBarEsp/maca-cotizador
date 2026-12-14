// Edge walkthrough of P-07 (#256): special dates inside Ajustes, «Descartar cambios» of Precios and the notices of «Tu
// cuenta». It measures the taps of F-12, F-14 and F-16, checks every «Deshacer» in its place, what the lock, a closed app
// and another account do with it, and the screens at 360 × 800, and at 320 and 360 with
// every text at 200 %, also the ones in px: the phone scales them all.
// Run locally with node --test scripts/test-settings-undo.mjs; MACA_SETTINGS_UNDO_CAPTURE_DIR keeps the captures.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { brokenWords, scaleEveryText, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const captureDir = process.env.MACA_SETTINGS_UNDO_CAPTURE_DIR;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');

test('Ajustes con vuelta atrás en Edge (P-07)', { timeout: 600_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-ajustes-deshacer-'));
  const taps = {};
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'settings-routes', wrapper: 'SettingsFixture' }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    if (captureDir) await mkdir(captureDir, { recursive: true });
    const url = 'http://127.0.0.1:' + server.address().port;

    for (const [width, height, percent] of [[360, 800, 100], [320, 640, 200], [360, 800, 200]]) {
      const size = `${width} × ${height}, texto al ${percent} %`;
      const suffix = `${width}${width === 360 && percent === 200 ? '-texto-200' : ''}`;
      const errors = [];
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
      await scaleEveryText(context);
      const page = await context.newPage();
      page.setDefaultTimeout(8000);
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
      await page.route('**/*', (route) => route.request().url().startsWith(url + '/') ? route.continue() : route.abort());

      const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' }).filter({ visible: true });
      const toggle = (name) => page.getByRole('switch', { name, exact: true });
      const field = (name) => page.getByRole('textbox', { name, exact: typeof name === 'string' });
      const text = (name) => page.getByText(name, { exact: typeof name === 'string' }).filter({ visible: true }).first();
      const reminders = () => page.evaluate(() => globalThis.remindersFixture());
      const notices = () => page.evaluate(() => globalThis.noticesFixture());
      const lock = async () => {
        await page.evaluate(() => globalThis.lockFixture());
        await button('Desbloquear').waitFor();
      };
      const open = async (query = '', tab = 'Ajustes') => {
        await page.goto(url + '/' + query);
        await setTextSize(page, percent);
        await page.getByRole('tab', { name: tab, exact: true }).click();
      };
      const goTab = (name) => page.getByRole('tab', { name, exact: true }).click();
      // Since P-21 the special dates live in Ajustes › Preferencias, folded with the phone's other options (NUBE-174C).
      const preferences = async () => {
        await button(/^Preferencias/).click();
        await page.getByRole('heading', { name: 'Preferencias', exact: true }).waitFor();
      };
      const openDates = async (query = '') => {
        await open(query);
        await preferences();
      };
      // Folded, the list shows only the next dates that send a reminder (P-29 ronda 2); «Ver tus N fechas» shows every one.
      const showAll = async () => {
        const more = button(/^Ver tus \d+ fechas/);
        if (await more.count()) await more.click();
      };
      const focused = (control) => control.evaluate((node) => new Promise((done, fail) => {
        const limit = performance.now() + 2000;
        const check = () => node === document.activeElement ? done(true)
          : performance.now() > limit ? fail(new Error('El foco quedó en ' + document.activeElement?.getAttribute('aria-label'))) : requestAnimationFrame(check);
        check();
      }));
      // Every control at least 48 px tall, no broken word and nothing past the right edge.
      const sound = async (name) => {
        const small = await page.evaluate(() => [...document.querySelectorAll('[role=button],[role=switch],[role=tab],input')]
          .filter((node) => node.getClientRects().length && !node.closest('[aria-hidden=true]') && node.getAttribute('aria-hidden') !== 'true')
          .map((node) => [node.getAttribute('aria-label') ?? node.textContent, node.getBoundingClientRect().height])
          .filter(([, tall]) => tall < 47.5));
        assert.deepEqual(small, [], `${name}: controles de menos de 48 px`);
        assert.deepEqual(await brokenWords(page), [], `${name}: palabras partidas`);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: desborde`);
        // Whole figures also in the rulers, and nothing written past the margin of 20 px.
        for (const ruler of await page.getByRole('slider').filter({ visible: true }).all()) {
          await ruler.evaluate((node) => node.setAttribute('data-ruler', ''));
          const broken = await brokenWords(page, '[data-ruler]', { silent: true });
          assert.deepEqual(broken.filter((word) => word.includes('partida')), [], `${name}: cifras de la regla`);
        }
        const past = await page.evaluate(() => [...document.querySelectorAll('[dir=auto]')].filter((node) => !node.closest('[aria-hidden=true],[role=tab],[role=slider]')
          && node.textContent && node.getClientRects().length && node.getBoundingClientRect().right > innerWidth - 19).map((node) => node.textContent));
        assert.deepEqual(past, [], `${name}: texto sobre el margen`);
      };
      const shot = async (name, target) => {
        if (target) await target.scrollIntoViewIfNeeded();
        await sound(name);
        if (captureDir) await page.screenshot({ path: join(captureDir, `${name}-${suffix}.png`), animations: 'disabled' });
      };
      // A control that takes px sizes proves that every text grows, and not only the ones in rem.
      const grown = async (control) => {
        const size = await control.evaluate((node) => Math.max(...[node, ...node.querySelectorAll('*')].map((item) => item.childNodes[0]?.nodeType === 3 ? parseFloat(getComputedStyle(item).fontSize) : 0)));
        assert.equal(size, 15 * percent / 100, 'el texto en px crece como en el teléfono');
      };
      const step = (name, run) => suite.test(`${size}: ${name}`, async () => {
        try {
          await run();
          assert.deepEqual(errors, []);
        } catch (error) {
          if (captureDir) await page.screenshot({ path: join(captureDir, `fallo-${suffix}.png`) });
          throw error;
        }
      });

      await step('F-14: una fecha nueva en 4 toques, al final del tablero', async () => {
        await openDates();
        const general = toggle('Fechas especiales');
        await general.waitFor();
        await shot('preferencias');
        await text('Sin avisos').waitFor();
        assert.equal(await page.getByRole('switch', { name: /^Avisar de / }).count(), 0, 'con el general apagado no hay interruptores de fecha');
        const motion = await toggle('Reducir movimiento').boundingBox();
        assert.ok((await general.boundingBox()).y > motion.y, 'las fechas van después de las otras preferencias');
        // P-29 ronda 2: con el general apagado la lista y «Agregar fecha» no se dibujan, como en los ajustes del teléfono.
        assert.equal(await button('Agregar fecha especial').count(), 0, 'con el general apagado no hay «Agregar fecha»');
        assert.equal(await button(/^Navidad/).count(), 0, 'con el general apagado no hay fechas');
        await shot('fechas-sin-avisos', general);
        await general.click();
        await text(/^6 con aviso · próxima: /).waitFor(); // seis fechas de fábrica desde que el 8 de marzo ya no viene (P-29)

        let count = 0;
        const tap = async (action) => { count += 1; await action; };
        await tap(button('Agregar fecha especial').click());
        const sheet = page.getByRole('dialog', { name: 'Fecha nueva' });
        await focused(sheet.getByRole('textbox', { name: 'Nombre' }));
        await shot('hoja-nueva');
        await tap(field('Nombre').fill('Aniversario del taller'));
        await tap(field('Día').fill('15 de mayo'));
        await tap(button('Guardar fecha').click());
        await button('Aniversario del taller, 15 de mayo').waitFor();
        await focused(button('Aniversario del taller, 15 de mayo'));
        taps['F-14'] = count;
        assert.equal(count, 4);
        assert.ok((await reminders()).includes('Aniversario del taller'));
      });

      await step('el día mal escrito dice qué pasa y la hoja sobrevive al bloqueo', async () => {
        await button('Agregar fecha especial').click();
        await button('Guardar fecha').click();
        await text('Escribe un nombre para la fecha.').waitFor();
        await field('Nombre').fill('Feria ficticia');
        await field('Día').fill('31 de febrero');
        await button('Guardar fecha').click();
        await text('Febrero no tiene día 31.').waitFor();
        await shot('hoja-error');
        await lock();
        assert.equal(await page.getByRole('dialog').count(), 0, 'la hoja no se dibuja sobre el bloqueo');
        await button('Desbloquear').click();
        assert.equal(await field('Nombre').inputValue(), 'Feria ficticia');
        assert.equal(await field('Día').inputValue(), '31 de febrero');
        await button('Cancelar').click();
        await page.getByRole('dialog').waitFor({ state: 'detached' });
        assert.ok(!(await reminders()).includes('Feria ficticia'));
      });

      await step('cada fecha se apaga sin borrarse y el general recuerda su elección', async () => {
        const christmas = toggle('Avisar de Navidad, 25 de diciembre');
        await christmas.click();
        // Apagada sigue en su lugar con su día en gris y sin «sin aviso»: solo el interruptor dice que no avisa (P-29 ronda 2).
        await christmas.and(page.locator('[aria-checked=false]')).waitFor();
        await button('Navidad, 25 de diciembre').waitFor();
        assert.equal(await page.getByText(/sin aviso/).count(), 0);
        assert.ok(!(await reminders()).includes('Navidad'));
        assert.equal((await reminders()).length, 6); // 6 de fábrica + la propia - Navidad
        await shot('fecha-apagada', christmas);
        await toggle('Fechas especiales').click();
        await text('Sin avisos').waitFor();
        assert.equal(await christmas.count(), 0);
        assert.deepEqual(await reminders(), []);
        await toggle('Fechas especiales').click();
        assert.equal(await christmas.getAttribute('aria-checked'), 'false');
        await christmas.click();
        await page.waitForFunction(() => globalThis.remindersFixture().includes('Navidad'));
      });

      await step('una fecha de México se mueve y vuelve a su día; no ofrece quitarla', async () => {
        await button('Navidad, 25 de diciembre').click();
        assert.equal(await button('Quitar fecha').count(), 0);
        await field('Día').fill('24/12');
        await shot('hoja-mexico');
        await button('Guardar fecha').click();
        await button('Navidad, 24 de diciembre').click();
        await button('Volver al 25 de diciembre').click();
        assert.equal(await field('Día').inputValue(), '25 de diciembre');
        await button('Guardar fecha').click();
        await button('Navidad, 25 de diciembre').waitFor();
      });

      await step('una fecha propia se quita con «Deshacer» en su línea, también tras el bloqueo', async () => {
        const own = button('Aniversario del taller, 15 de mayo');
        const undo = button('Deshacer: volver a poner Aniversario del taller');
        await own.click();
        await button('Quitar fecha').click();
        await focused(undo);
        assert.ok(!(await reminders()).includes('Aniversario del taller'));
        await shot('fecha-quitada', undo);
        await lock();
        await button('Desbloquear').click();
        await undo.click();
        await focused(own);
        assert.ok((await reminders()).includes('Aniversario del taller'));
        await own.click();
        await button('Quitar fecha').click();
        await undo.waitFor();
        await goTab('Cotizar');
        await goTab('Ajustes');
        // Leaving the tab closes Preferencias (AjustesScreen unmounts), so the dates are one tap deeper and «Deshacer»
        // is gone when they come back.
        await preferences();
        await toggle('Fechas especiales').waitFor();
        assert.equal(await undo.count(), 0, 'al salir de Ajustes ya no hay «Deshacer»');
      });

      await step('lo guardado por la versión anterior se importa una vez y lo quitado vuelve apagado', async () => {
        await page.goto(url + '/?fechas-guardadas');
        await page.evaluate(() => localStorage.clear());
        await page.evaluate(() => localStorage.setItem('maca-special-dates-v1', JSON.stringify({ enabled: true, dates: [
          { id: 'dia-madres', name: 'Día de las Madres', month: 5, day: 9 },
          { id: 'propia', name: 'Boda ficticia', month: 12, day: 30, custom: true }] })));
        await openDates('?fechas-guardadas');
        await showAll();
        await text('2 con aviso · próxima: Boda ficticia').waitFor();
        assert.deepEqual((await reminders()).sort(), ['Boda ficticia', 'Día de las Madres']);
        assert.equal(await toggle('Avisar de Navidad, 25 de diciembre').getAttribute('aria-checked'), 'false');
        await shot('fechas-anteriores', toggle('Avisar de Navidad, 25 de diciembre'));
        await toggle('Avisar de Navidad, 25 de diciembre').click();
        await text(/^3 con aviso/).waitFor();
        await toggle('Avisar de Boda ficticia, 30 de diciembre').click();
        await text(/^2 con aviso/).waitFor();
        await openDates('?fechas-guardadas');
        await showAll();
        assert.equal(await toggle('Avisar de Navidad, 25 de diciembre').getAttribute('aria-checked'), 'true');
        assert.equal(await toggle('Avisar de Boda ficticia, 30 de diciembre').getAttribute('aria-checked'), 'false');
        const keys = await page.evaluate(() => ({
          old: JSON.parse(localStorage.getItem('maca-special-dates-v1')).dates.map(({ id }) => id),
          now: JSON.parse(localStorage.getItem('maca-special-dates-v2')),
        }));
        assert.deepEqual(keys.old, ['dia-madres', 'propia'], 'la clave vieja no se vuelve a escribir');
        assert.equal(keys.now.version, 2);
        assert.ok(keys.now.dates.some(({ id, off }) => id === 'propia' && off === true), 'la clave nueva guarda la apagada');
      });

      await step('una clave nueva dañada muestra lo rescatado y pide revisarlo', async () => {
        await page.goto(url + '/?fechas-guardadas');
        await page.evaluate(() => localStorage.clear());
        await page.evaluate(() => localStorage.setItem('maca-special-dates-v2', '{"version":2,"enabled":true,"dates":[{"id":"propia","name":"Boda ficticia","month":12,"day":30,"custom":true},{"id":"rota","na'));
        await openDates('?fechas-guardadas');
        const review = text('No pude leer todas tus fechas guardadas. Revísalas: lo que cambies se guarda de nuevo.');
        await review.waitFor();
        await showAll();
        await toggle('Avisar de Boda ficticia, 30 de diciembre').waitFor();
        await shot('fechas-revisar', review);
        assert.match(await page.evaluate(() => localStorage.getItem('maca-special-dates-v2')), /"na$/, 'abrir no la sobrescribe');
        await toggle('Avisar de Navidad, 25 de diciembre').click();
        await text(/^2 con aviso/).waitFor();
        assert.equal(await review.count(), 0, 'al guardar desaparece el aviso');
      });

      await step('con 30 fechas suyas dice por qué no cabe otra, y quitar una deja agregar', async () => {
        await page.goto(url + '/?fechas-guardadas');
        await page.evaluate(() => localStorage.clear());
        await page.evaluate(() => localStorage.setItem('maca-special-dates-v1', JSON.stringify({ enabled: true,
          dates: Array.from({ length: 30 }, (_, index) => ({ id: 'propia-' + index, name: 'Fecha ficticia ' + index, month: 12, day: 30, custom: true })) })));
        await openDates('?fechas-guardadas');
        const full = text('Ya tienes 30 fechas tuyas. Quita una para agregar otra.');
        await full.waitFor();
        assert.equal(await button('Agregar fecha especial').count(), 0);
        await shot('fechas-llenas', full);
        await button(/^Fecha ficticia 0, /).click();
        await button('Quitar fecha').click();
        await button('Agregar fecha especial').waitFor();
        await button('Deshacer: volver a poner Fecha ficticia 0').click();
        await full.waitFor();
      });

      await step('en la web el general no ofrece avisos que no existen', async () => {
        await openDates('?web');
        const general = toggle('Fechas especiales');
        await general.waitFor();
        assert.equal(await general.getAttribute('aria-disabled'), 'true');
        await text('Solo en la app del teléfono').waitFor();
      });

      await step('F-12: 3 toques hasta Calcular porcentaje; «Descartar cambios» y «Quitar» tienen «Deshacer» en su lugar', async () => {
        await open();
        await button(/^Precios y descuentos/).click();
        const price = button('Seleccionar Al 69 %');
        await price.click();
        await page.getByRole('slider').press('ArrowRight');
        await text('1.85').waitFor();
        await grown(button('Descartar cambios'));
        await shot('precios-cambio', button('Descartar cambios'));
        await button('Descartar cambios').click();
        const undo = button('Deshacer: recuperar los cambios de precios');
        await focused(undo);
        await text('Descartaste un cambio.').waitFor();
        assert.equal(await button('Guardar precios').count(), 0);
        await shot('precios-descartados', undo);
        assert.equal(await page.evaluate(() => globalThis.pricingPendingFixture()), 0);
        await lock();
        await button('Desbloquear').click();
        // An empty row is not a change yet: «Deshacer» stays until she writes something.
        await button('Agregar precio').click();
        await page.getByRole('textbox', { name: 'Nombre del precio' }).waitFor();
        await undo.click();
        await text('1.85').waitFor();
        await focused(button('Descartar cambios'));
        assert.equal(await page.getByRole('textbox', { name: 'Nombre del precio' }).count(), 0);
        await text('Agregar precio').waitFor();

        await button('Seleccionar Al 67 %').click();
        await button('Quitar Al 67 %').click();
        const back = button('Deshacer: volver a poner Al 67 %');
        await focused(back);
        await shot('precio-quitado', back);
        await back.click();
        await button('Seleccionar Al 67 %').waitFor();

        await button('Descartar cambios').click();
        await undo.waitFor();
        await button('Regresar a Ajustes').click();
        await button(/^Precios y descuentos/).click();
        assert.equal(await undo.count(), 0, 'al salir de Precios ya no hay «Deshacer»');
        await price.click();
        await page.getByRole('slider').press('ArrowRight');
        await button('Descartar cambios').click();
        await undo.waitFor();
        await goTab('Cotizar');
        await goTab('Ajustes');
        await price.waitFor();
        assert.equal(await undo.count(), 0, 'cambiar de pestaña también es salir');

        // The path of the registry: tab, Precios and «Calcular porcentaje». Changing a price and saving it is counted apart.
        await goTab('Cotizar');
        let count = 0;
        const tap = async (action) => { count += 1; await action; };
        await tap(goTab('Ajustes'));
        if (await button('Regresar a Ajustes').count()) await button('Regresar a Ajustes').click();
        await tap(button(/^Precios y descuentos/).click());
        await tap(button('Calcular porcentaje').click());
        taps['F-12'] = count;
        assert.equal(count, 3);
        await button('Regresar a Precios y descuentos').click();
        await button('Regresar a Ajustes').click();
        count = 0;
        await tap(button(/^Precios y descuentos/).click());
        await tap(price.click());
        await tap(page.getByRole('slider').press('ArrowRight'));
        await tap(button('Guardar precios').click());
        await text('Guardé tus precios en este teléfono.').waitFor();
        taps['F-12, cambiar un precio y guardarlo'] = count;
        assert.equal(count, 4);
      });

      await step('«Deshacer» de un precio sale en su lugar aunque el completo esté al final de la lista guardada', async () => {
        await open('?completo-al-final');
        await button(/^Precios y descuentos/).click();
        await button('Seleccionar Al 67 %').click();
        await button('Quitar Al 67 %').click();
        const line = await button('Deshacer: volver a poner Al 67 %').boundingBox();
        const before = await button('Seleccionar Al 69 %').boundingBox();
        assert(line.y > before.y, 'la línea va después de «Al 69 %», donde estaba el precio');
        await button('Deshacer: volver a poner Al 67 %').click();
        const order = [];
        for (const name of ['Al 100 %', 'Al 69 %', 'Al 67 %']) order.push((await button('Seleccionar ' + name).boundingBox()).y);
        assert.deepEqual([...order].sort((a, b) => a - b), order);
      });

      await step('ninguna cifra de Precios ni de Calcular porcentaje se parte, tampoco con miles', async () => {
        for (const query of ['', '?caro', '?promo']) {
          await open(query);
          await button(/^Precios y descuentos/).click();
          await button('Seleccionar Al 69 %').waitFor();
          await shot('precios' + query.replace('?', '-'));
          await button('Calcular porcentaje').click();
          await button('Regresar a Precios y descuentos').waitFor();
          await shot('porcentaje' + query.replace('?', '-'));
        }
        // The sizes between normal and large, where a row still keeps both columns.
        for (const middle of [115, 130, 145]) {
          await open('?caro');
          await button(/^Precios y descuentos/).click();
          await setTextSize(page, middle);
          await sound(`precios al ${middle} %`);
        }
      });

      let noticeTaps = 0;
      const account = async () => {
        await open('?avisos');
        noticeTaps = 1;
        await button(/^Guardado y avisos/).click();
        await button('Borrar Ramo Luna').waitFor();
      };

      await step('F-16: cada aviso dice lo que hace, con «Deshacer», y se escribe al salir', async () => {
        await account();
        await text('Solo está en este teléfono.').waitFor();
        await text('Se quedó lo que ya estaba guardado.').waitFor();
        await shot('avisos', button('Borrar Ramo Luna'));
        const before = await notices();
        noticeTaps += 1;
        await button('Borrar Ramo Luna').click();
        taps['F-16'] = noticeTaps;
        const keep = button('Deshacer: conservar Ramo Luna');
        await focused(keep);
        await text('Ramo Luna se borra al salir de aquí.').waitFor();
        await button('Quitar aviso').click();
        await text('Quitaste el aviso de Ramo Sol.').waitFor();
        await button('Entendido').click();
        await text('Quitaste el aviso de Florista ficticia.').waitFor();
        await shot('avisos-quitados', keep);
        assert.deepEqual(await notices(), before, 'nada se escribe mientras la pantalla sigue abierta');
        await keep.click();
        await focused(button('Borrar Ramo Luna'));

        await button('Borrar Ramo Luna').click();
        await lock();
        assert.deepEqual(await notices(), before, 'el bloqueo no borra nada');
        await button('Desbloquear').click();
        await keep.waitFor();
        await button('Regresar a Ajustes').click();
        await page.waitForFunction(async () => (await globalThis.noticesFixture()).failed.length === 0);
        const after = await notices();
        assert.equal(after.conflicts, 0);
        assert.ok(!after.models.includes('Ramo Luna') && after.models.includes('Ramo Sol'), 'solo se borra lo que dijo la etiqueta');
      });

      const refuse = button('Borrar Ramo Luna');
      const keepLuna = button('Deshacer: conservar Ramo Luna');
      const twice = async (query = '?avisos=doble') => {
        await open(query);
        await button(/^Guardado y avisos/).click();
        await refuse.waitFor();
        assert.equal(await refuse.count(), 1, 'un ramo rechazado dos veces es un solo aviso');
        return notices();
      };
      const hasLuna = async () => (await notices()).models.includes('Ramo Luna');

      await step('M1: con dos rechazos del mismo ramo, «Deshacer» lo conserva con sus dos avisos', async () => {
        const before = await twice();
        assert.equal(before.failed.length, 3);
        await shot('aviso-repetido', refuse);
        await refuse.click();
        await keepLuna.click();
        await focused(refuse);
        await button('Regresar a Ajustes').click();
        // #174 (B-R2): no banner; the row of Ajustes says it.
        await button('Guardado y avisos. 3 avisos por revisar').waitFor();
        await page.waitForTimeout(300);
        assert.deepEqual(await notices(), before);
      });
      await step('M1: al salir sin deshacer se borran el ramo y sus dos avisos', async () => {
        await twice();
        await refuse.click();
        await button('Regresar a Ajustes').click();
        await page.waitForFunction(async () => (await globalThis.noticesFixture()).failed.length === 1);
        assert.equal(await hasLuna(), false);
      });
      await step('M1: el bloqueo, otra cuenta o cerrar MACA no borran el ramo', async () => {
        const before = await twice('?avisos=doble&guardado');
        await refuse.click();
        await lock();
        assert.deepEqual(await notices(), before);
        await button('Desbloquear').click();
        await keepLuna.waitFor();
        // The records are in the browser's store: a reload is the app closed and opened again.
        assert.deepEqual(await twice('?avisos=doble&guardado'), before);
        await refuse.click();
        await keepLuna.waitFor();
        await page.evaluate(() => globalThis.changeScopeFixture());
        await page.waitForTimeout(300);
        assert.deepEqual(await notices(), before);
      });
      await step('M1: si el ramo se vuelve a guardar con «Deshacer» abierto, se pregunta de nuevo y salir no lo borra', async () => {
        for (const refused of [false, true]) {
          await twice();
          await refuse.click();
          await keepLuna.waitFor();
          await page.evaluate((again) => globalThis.saveAgainFixture(again), refused);
          await keepLuna.waitFor({ state: 'detached' });
          await (refused ? refuse : button('Quitar aviso').first()).waitFor();
          await button('Regresar a Ajustes').click();
          await page.waitForTimeout(300);
          assert.equal(await hasLuna(), true);
          assert.equal((await notices()).failed.length, refused ? 4 : 3);
        }
      });

      await step('cambiar de pestaña cuenta como salir', async () => {
        await account();
        await button('Quitar aviso').click();
        await goTab('Cotizar');
        await page.waitForFunction(async () => (await globalThis.noticesFixture()).failed.length === 1);
        assert.ok((await notices()).models.includes('Ramo Sol'));
      });

      for (const [name, away] of [
        ['cambiar de cuenta no borra nada', () => page.evaluate(() => globalThis.changeScopeFixture())],
        ['cambiar de cuenta con MACA bloqueada no borra nada', async () => { await lock(); await page.evaluate(() => globalThis.changeScopeFixture()); }],
      ]) {
        await step(name, async () => {
          await account();
          const before = await notices();
          await button('Borrar Ramo Luna').click();
          await button('Deshacer: conservar Ramo Luna').waitFor();
          await away();
          await page.waitForTimeout(300);
          assert.deepEqual(await notices(), before);
        });
      }
      await step('el bloqueo usa la misma crema bajo la barra del teléfono', async () => {
        await open();
        await lock();
        await shot('bloqueo');
      });
      await context.close();
    }
    console.log('toques medidos', JSON.stringify(taps));
    if (captureDir) await writeFile(join(captureDir, 'toques.json'), JSON.stringify(taps, null, 2) + '\n');
  } finally {
    await browser?.close();
    await new Promise((ready) => server ? server.close(ready) : ready());
    await rm(folder, { recursive: true, force: true });
  }
});
