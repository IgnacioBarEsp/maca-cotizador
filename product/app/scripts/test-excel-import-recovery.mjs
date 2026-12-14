import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, realpath, rm, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const captureDir = process.env.MACA_EXCEL_CAPTURE_DIR;
const photo = resolve(import.meta.dirname, '../../../docs/residencia/landing-archivo/assets/fotos/demo-rosas-pastel.webp');
const temp = await realpath(tmpdir());
const folder = await mkdtemp(join(temp, 'maca-excel-recovery-'));

async function customize(project) {
  const fixturePath = join(project, 'scripts/fixtures/settings-routes.tsx');
  let fixture = await readFile(fixturePath, 'utf8');
  const changeSignature = '    change: async (action: (deps: CatalogDeps) => Promise<unknown>) => {';
  assert(fixture.includes(changeSignature));
  fixture = fixture.replace(changeSignature, changeSignature + '\n      browser.__macaImportWrites = Number(browser.__macaImportWrites ?? 0) + 1;');
  fixture = fixture.replace(
    `        setPending(1);
        return result;
      } catch (error) {
        setMessage(String(error));
        return null;
      }`,
    `        setPending(1);
        return result ?? true;
      } catch (error) {
        setMessage(String(error));
        return null;
      }`,
  );
  await writeFile(fixturePath, fixture);
}

let server;
let browser;
let page;
const errors = [];
try {
  server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'settings-routes', wrapper: 'SettingsFixture', photo, customize }));
  const url = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: edge, headless: true });
  page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route(/^https?:/, (route) => route.request().url().startsWith(`${url}/`) ? route.continue() : route.abort());

  // Instrumentación controlada para simular archivos cancelados, demorados, > 2 MB, tamaño null, ilegibles y lectura tardía en web.
  await page.addInitScript(() => {
    const nativeCreateElement = document.createElement.bind(document);
    window.__macaNextFile = null;
    window.__macaImportWrites = 0;
    document.createElement = function (tagName, options) {
      const el = nativeCreateElement(tagName, options);
      if (String(tagName).toLowerCase() === 'input') {
        const nativeClick = el.click.bind(el);
        el.click = function () {
          const scripted = window.__macaNextFile;
          if (scripted !== undefined && scripted !== null) {
            window.__macaNextFile = null;
            if (scripted.mode === 'cancel') { queueMicrotask(() => { el.oncancel?.(new Event('cancel')); }); return; }
            const dispatchFile = (item) => {
              const fakeFile = {
                name: item.name,
                size: item.size,
                text: () => item.text(),
                arrayBuffer: async () => new TextEncoder().encode(await item.text()).buffer,
              };
              Object.defineProperty(el, 'files', { value: [fakeFile], configurable: true });
              queueMicrotask(() => { el.onchange?.(new Event('change')); });
            };
            if (scripted.mode === 'deferred') {
              window[scripted.hook] = () => dispatchFile(scripted.file);
              return;
            }
            dispatchFile(scripted);
            return;
          }
          return nativeClick();
        };
      }
      return el;
    };
  });

  const button = (name) => page.getByRole('button', { name, exact: true });
  const text = (name) => page.getByText(name, { exact: true }).filter({ visible: true });
  const capture = async (name) => {
    if (captureDir) await page.screenshot({ path: join(captureDir, name + '.png') });
  };
  const setFile = (name, size, body) => page.evaluate(([n, z, b]) => {
    window.__macaNextFile = { name: n, size: z, text: async () => b };
  }, [name, size, body]);
  const loadButton = (label) => button(label);
  // P-04 (#245): «Cargar desde Excel» opens the picker itself; a cancelled picker opens the same screen empty.
  const openEmpty = async () => {
    await page.evaluate(() => { window.__macaNextFile = { mode: 'cancel' }; });
    await button('Cargar desde Excel').click();
    await text('Cargar desde Excel').waitFor();
    await button('Elegir archivo CSV').waitFor();
  };
  if (captureDir) await mkdir(captureDir, { recursive: true });
  await page.goto(url + '/?photo');

  await page.getByRole('tab', { name: 'Catálogo', exact: true }).click();

  // 1. El archivo elegido llega con su plan; «Cambiar» y cancelar el selector conserva el plan.
  await setFile('base-ficticia.csv', 120, 'nombre,tipo,unidad,precio_paquete\nClavel blanco,flor,tallo,120');
  await button('Cargar desde Excel').click();
  await text('base-ficticia.csv').waitFor();
  assert.equal(await loadButton('Cargar 1 flor o insumo').isDisabled(), false);
  await page.evaluate(() => { window.__macaNextFile = { mode: 'cancel' }; });
  await button('Cambiar base-ficticia.csv').click();
  await page.waitForTimeout(60);
  await text('base-ficticia.csv').waitFor();
  assert.equal(await loadButton('Cargar 1 flor o insumo').isDisabled(), false);

  // 2. Reemplazo > 2 MB limpia el plan anterior e impide cargar la lista previa.
  await setFile('gigante.csv', 2 * 1024 * 1024 + 50, 'nombre,tipo,unidad,precio_paquete\nNo debe leerse,flor,tallo,10');
  await button('Cambiar base-ficticia.csv').click();
  await text('El archivo pasa de 2 MB. Divídelo en tandas.').waitFor();
  assert.equal(await page.getByText('base-ficticia.csv').count(), 0);
  assert.equal(await loadButton('Cargar 1 flor o insumo').count(), 0);

  // 3. Otro válido y luego un fallo de lectura limpia la fuente previa.
  await setFile('valido-temporal.csv', 120, 'nombre,tipo,unidad,precio_paquete\nGerbera prueba,flor,tallo,80');
  await button('Elegir archivo CSV').click();
  await text('valido-temporal.csv').waitFor();
  await page.evaluate(() => { window.__macaNextFile = { name: 'roto.csv', size: 120, text: async () => { throw new Error('IO error'); } }; });
  await button('Cambiar valido-temporal.csv').click();
  await text('No pude leer el archivo. Elígelo otra vez o pega tus celdas.').waitFor();
  assert.equal(await page.getByText('valido-temporal.csv').count(), 0);
  assert.equal(await loadButton('Cargar 1 flor o insumo').count(), 0);

  // 3b. Tamaño desconocido (size === null) también limpia la fuente previa y avisa.
  await setFile('previo-ok.csv', 120, 'nombre,tipo,unidad,precio_paquete\nAstromelia base,flor,tallo,70');
  await button('Elegir archivo CSV').click();
  await text('previo-ok.csv').waitFor();
  await setFile('sin-tamano.csv', null, 'nombre,tipo,unidad,precio_paquete\nNo debe leerse,flor,tallo,10');
  await button('Cambiar previo-ok.csv').click();
  await text('No pude comprobar cuánto pesa el archivo. Prueba con otro o pega tus celdas.').waitFor();
  assert.equal(await page.getByText('previo-ok.csv').count(), 0);
  assert.equal(await loadButton('Cargar 1 flor o insumo').count(), 0);

  // 3c. Un selector viejo que responde tarde se descarta al abrir otro.
  await page.evaluate(() => {
    window.__macaNextFile = {
      mode: 'deferred', hook: '__fireFirstPicker',
      file: { name: 'selector-viejo.csv', size: 120, text: async () => 'nombre,tipo,unidad,precio_paquete\nViejo selector,flor,tallo,45' },
    };
  });
  await button('Elegir archivo CSV').click();
  await setFile('selector-vigente.csv', 120, 'nombre,tipo,unidad,precio_paquete\nClavel vigente,flor,tallo,90');
  await button('Elegir archivo CSV').click();
  await text('selector-vigente.csv').waitFor();
  await page.evaluate(() => window.__fireFirstPicker());
  await page.waitForTimeout(60);
  await text('selector-vigente.csv').waitFor();
  assert.equal(await page.getByText('selector-viejo.csv').count(), 0);
  await text('Clavel vigente').waitFor();

  // 4. Lectura demorada: regresar a Catálogo y pegar celdas descartan la lectura tardía.
  await page.evaluate(() => {
    let release;
    window.__resolveSlowNav = (v) => release(v);
    window.__macaNextFile = { name: 'lento-regreso.csv', size: 120, text: () => new Promise((r) => { release = r; }) };
  });
  await button('Cambiar selector-vigente.csv').click();
  await text('Leyendo el archivo…').waitFor();
  await button('Regresar a Catálogo').click();
  await button('Cargar desde Excel').waitFor();
  await page.evaluate(() => window.__resolveSlowNav('nombre,tipo,unidad,precio_paquete\nFantasma regreso,flor,tallo,99'));
  await page.waitForTimeout(50);
  await openEmpty();
  assert.equal(await page.getByText('lento-regreso.csv').count(), 0);

  await page.evaluate(() => {
    let release;
    window.__resolveSlow = (v) => release(v);
    window.__macaNextFile = { name: 'lento.csv', size: 120, text: () => new Promise((r) => { release = r; }) };
  });
  await button('Elegir archivo CSV').click();
  await text('Leyendo el archivo…').waitFor();
  await button('Pegar celdas').click();
  const invalidPasted = 'nombre,tipo,unidad,precio_paquete,unidades_por_paquete\nRosa tardía,flor,tallo,mal,1';
  await page.getByRole('textbox', { name: 'Tu lista' }).fill(invalidPasted);
  await page.evaluate(() => window.__resolveSlow('nombre,tipo,unidad,precio_paquete\nTardio fantasma,flor,tallo,99'));
  await page.waitForTimeout(60);
  assert.equal(await page.getByText('lento.csv').count(), 0);
  assert.equal(await page.getByRole('textbox', { name: 'Tu lista' }).inputValue(), invalidPasted);

  // Lo pegado con 0 filas válidas muestra «Corrige el archivo en Excel» con «Lista pegada».
  await button('Revisar la lista').click();
  await text('Corrige el archivo en Excel').waitFor();
  await text('Lista pegada').waitFor();
  await text('0 de 1 fila lista para cargar').waitFor();
  assert.equal(await page.getByRole('button', { name: /^Cargar \d/ }).count(), 0);
  await button('Elegir archivo o pegar celdas').click();

  // 5. Archivo legible con 0 filas válidas -> pantalla aprobada a 360 × 800 y 320 × 560, sin paso intermedio.
  await setFile('precios-borrador.csv', 240, [
    'nombre,tipo,unidad,precio_paquete,unidades_por_paquete',
    'Girasol grande,flor,tallo,abc,12',
    'Listón satinado,insumo,pieza,90,0',
    ',flor,tallo,50,1',
  ].join('\n'));
  await button('Elegir archivo CSV').click();
  await text('Corrige el archivo en Excel').waitFor();
  await text('precios-borrador.csv').waitFor();
  await text('0 de 3 filas listas para cargar').waitFor();
  await text('Fila 2 · Girasol grande').waitFor();
  await text('Fila 3 · Listón satinado').waitFor();
  await text('Fila 4').waitFor();
  assert.equal(await page.getByRole('button', { name: /^Cargar \d/ }).count(), 0);
  const recoverBtn = button('Elegir archivo o pegar celdas');
  assert((await recoverBtn.boundingBox())?.height >= 48);
  await capture('excel-corrige-archivo');

  await page.setViewportSize({ width: 320, height: 560 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 320), true);
  const recoverBox320 = await recoverBtn.boundingBox();
  const navBox320 = await page.getByRole('tab', { name: 'Catálogo', exact: true }).boundingBox();
  assert(recoverBox320 && recoverBox320.height >= 48, 'Botón de recuperación debe medir al menos 48 px a 320x560');
  assert(navBox320 && recoverBox320.y + recoverBox320.height <= navBox320.y + 1, 'Botón de recuperación en footer no debe quedar cortado por la barra inferior a 320x560');
  await capture('excel-corrige-archivo-320');

  await recoverBtn.click();
  await button('Elegir archivo CSV').waitFor();
  await page.setViewportSize({ width: 360, height: 800 });

  // 5b. Fallo al leer el paquete JSON no deja una lista vieja confirmable.
  await page.evaluate(() => { window.__macaNextFile = { name: 'paquete-roto.json', size: 200, text: async () => { throw new Error('JSON read fail'); } }; });
  await button('Elegir archivo del catálogo completo').click();
  await text('No pude leer el archivo. Elígelo otra vez.').waitFor();
  assert.equal(await page.getByRole('button', { name: /^Cargar \d/ }).count(), 0);

  // 6. Lista mixta (1 válida + 1 por corregir) pegada: se revisa y solo se escribe al cargar.
  assert.equal(await page.evaluate(() => window.__macaImportWrites), 0, 'Las lecturas canceladas, rechazadas o tardías no deben llamar al escritor del catálogo.');
  await button('Pegar celdas').click();
  await page.getByRole('textbox', { name: 'Tu lista' }).fill([
    'nombre,tipo,unidad,precio_paquete',
    'Follaje mixto ficticio,follaje,tallo,145',
    'Sin precio,flor,tallo,xyz',
  ].join('\n'));
  await button('Revisar la lista').click();
  await text('Lista pegada').waitFor();
  await text('listos para cargar · 1 fila por corregir').or(text('lista para cargar · 1 fila por corregir')).first().waitFor();
  assert.equal(await page.evaluate(() => window.__macaImportWrites), 0, 'Revisar no escribe.');
  await button('Cargar 1 flor o insumo').click();
  await text('Cargaste 1 de tu lista pegada').waitFor();
  await text('Sin precio quedó fuera: precio «xyz» no válido.').waitFor();
  assert.equal(await page.evaluate(() => window.__macaImportWrites), 1, 'La lista mixta solo se escribe al confirmar.');

  // 7. El paquete JSON completo sigue funcionando en web, desde la pantalla vacía.
  await openEmpty();
  await page.evaluate(() => {
    window.__macaNextFile = {
      name: 'catalogo-ficticio.json',
      size: 256,
      text: async () => JSON.stringify({
        formato: 'maca-catalogo',
        version: 1,
        materiales: [{
          nombre: 'Hortensia paquete prueba', tipo: 'flor', unidad: 'tallo',
          precioPaqueteCentavos: 25000, unidadesPorPaquete: 5, aplicaFactor: true,
        }],
        ramos: [],
      }),
    };
  });
  await button('Elegir archivo del catálogo completo').click();
  await text('«catalogo-ficticio.json» trae 1 flores e insumos y 0 ramos (0 con foto).').waitFor();
  await button('Cargar 1 flor o insumo y 0 ramos').waitFor();
  assert.equal(await page.evaluate(() => window.__macaImportWrites), 1, 'La vista previa JSON permanece de solo lectura.');

  assert.deepEqual(errors, []);
  console.log('PASS Carga desde Excel en Edge (#179, P-04 #245): selector directo, cancelación conserva el plan, >2MB/ilegible limpian previa, lectura tardía descartada, «Corrige el archivo en Excel» en 360x800 y 320x560, lista mixta pegada y paquete JSON intactos.');
} catch (error) {
  console.error('BODY:', await page?.locator('body').innerText().catch(() => ''));
  console.error('ERRORS:', errors);
  throw error;
} finally {
  try {
    await browser?.close();
    if (server) await new Promise((done) => server.close(done));
  } finally {
    const actual = await realpath(folder);
    assert.equal(dirname(actual), temp);
    assert.match(basename(actual), /^maca-excel-recovery-/);
    await unlink(join(actual, 'product', 'app', 'node_modules')).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    await rm(actual, { recursive: true, force: true });
  }
}
