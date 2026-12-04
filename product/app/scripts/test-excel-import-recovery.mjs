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
const photo = resolve(import.meta.dirname, '../../../landing/assets/fotos/demo-rosas-pastel.webp');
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
            if (scripted.mode === 'cancel') return;
            const dispatchFile = (item) => {
              const fakeFile = {
                name: item.name,
                size: item.size,
                text: () => item.text(),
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
  if (captureDir) await mkdir(captureDir, { recursive: true });
  await page.goto(url + '/?photo');

  await page.getByRole('tab', { name: 'Catálogo', exact: true }).click();
  await button('Menú de Catálogo').click();
  await button('Cargar desde Excel').click();
  await text('Cargar desde Excel').waitFor();

  // 1. Cargar un CSV válido y luego cancelar el selector conserva el archivo previo.
  await page.evaluate(() => {
    window.__macaNextFile = {
      name: 'base-ficticia.csv',
      size: 120,
      text: async () => 'nombre,tipo,unidad,precio_paquete\nClavel blanco,flor,tallo,120',
    };
  });
  await button('Elegir archivo CSV').click();
  await text('Archivo elegido: base-ficticia.csv').waitFor();
  assert.equal(await button('Revisar el plan').isDisabled(), false);

  await page.evaluate(() => { window.__macaNextFile = { mode: 'cancel' }; });
  await button('Elegir archivo CSV').click();
  await text('Archivo elegido: base-ficticia.csv').waitFor();
  assert.equal(await button('Revisar el plan').isDisabled(), false);

  // 2. Reemplazo > 2 MB limpia el archivo anterior e impide continuar con la lista previa.
  await page.evaluate(() => {
    window.__macaNextFile = {
      name: 'gigante.csv',
      size: 2 * 1024 * 1024 + 50,
      text: async () => 'nombre,tipo,unidad,precio_paquete\nNo debe leerse,flor,tallo,10',
    };
  });
  await button('Elegir archivo CSV').click();
  await text('El archivo pasa de 2 MB. Divídelo en tandas.').waitFor();
  assert.equal(await page.getByText('Archivo elegido: base-ficticia.csv').count(), 0);
  assert.equal(await page.getByRole('textbox', { name: 'Tu lista' }).inputValue(), '');
  assert.equal(await button('Revisar el plan').isDisabled(), true);

  // 3. Cargar otro válido, luego fallo de lectura limpia la fuente previa.
  await page.evaluate(() => {
    window.__macaNextFile = {
      name: 'valido-temporal.csv',
      size: 120,
      text: async () => 'nombre,tipo,unidad,precio_paquete\nGerbera prueba,flor,tallo,80',
    };
  });
  await button('Elegir archivo CSV').click();
  await text('Archivo elegido: valido-temporal.csv').waitFor();
  await page.evaluate(() => {
    window.__macaNextFile = {
      name: 'roto.csv',
      size: 120,
      text: async () => { throw new Error('IO error'); },
    };
  });
  await button('Elegir archivo CSV').click();
  await text('No pude leer el archivo. Elígelo otra vez o pega tus celdas.').waitFor();
  assert.equal(await page.getByText('Archivo elegido: valido-temporal.csv').count(), 0);
  assert.equal(await button('Revisar el plan').isDisabled(), true);

  // 3b. Tamaño desconocido (size === null) también limpia la fuente previa y muestra aviso.
  await page.evaluate(() => {
    window.__macaNextFile = {
      name: 'previo-ok.csv',
      size: 120,
      text: async () => 'nombre,tipo,unidad,precio_paquete\nAstromelia base,flor,tallo,70',
    };
  });
  await button('Elegir archivo CSV').click();
  await text('Archivo elegido: previo-ok.csv').waitFor();
  await page.evaluate(() => {
    window.__macaNextFile = {
      name: 'sin-tamano.csv',
      size: null,
      text: async () => 'nombre,tipo,unidad,precio_paquete\nNo debe leerse,flor,tallo,10',
    };
  });
  await button('Elegir archivo CSV').click();
  await text('No pude comprobar cuánto pesa el archivo. Prueba con otro o pega tus celdas.').waitFor();
  assert.equal(await page.getByText('Archivo elegido: previo-ok.csv').count(), 0);
  assert.equal(await button('Revisar el plan').isDisabled(), true);

  // 3c. Selector abierto con onchange tardío queda descartado al abrir un segundo selector; regreso del Paso 2 + cancelación conserva source/review.
  await page.evaluate(() => {
    window.__macaNextFile = {
      mode: 'deferred',
      hook: '__fireFirstPicker',
      file: {
        name: 'selector-viejo.csv',
        size: 120,
        text: async () => 'nombre,tipo,unidad,precio_paquete\nViejo selector,flor,tallo,45',
      },
    };
  });
  await button('Elegir archivo CSV').click();
  await page.evaluate(() => {
    window.__macaNextFile = {
      name: 'selector-vigente.csv',
      size: 120,
      text: async () => 'nombre,tipo,unidad,precio_paquete\nClavel vigente,flor,tallo,90',
    };
  });
  await button('Elegir archivo CSV').click();
  await text('Archivo elegido: selector-vigente.csv').waitFor();
  await page.evaluate(() => window.__fireFirstPicker());
  await page.waitForTimeout(60);
  await text('Archivo elegido: selector-vigente.csv').waitFor();
  assert.equal(await page.getByText('Archivo elegido: selector-viejo.csv').count(), 0);

  await button('Revisar el plan').click();
  await text('selector-vigente.csv').waitFor();
  await button('Regresar a Elegir archivo').click();
  await page.evaluate(() => { window.__macaNextFile = { mode: 'cancel' }; });
  await button('Elegir archivo CSV').click();
  await text('Archivo elegido: selector-vigente.csv').waitFor();
  await button('Revisar el plan').click();
  await text('Se leyeron 1 filas: 1 listas para cargar y 0 por corregir.').waitFor();
  await button('Regresar a Elegir archivo').click();

  // 4. Lectura demorada: bloquea «Revisar el plan» mientras lee; regresar durante lectura y pegar celdas descartan lecturas tardías.
  await page.evaluate(() => {
    let release;
    window.__resolveSlowNav = (v) => release(v);
    window.__macaNextFile = {
      name: 'lento-regreso.csv',
      size: 120,
      text: () => new Promise((r) => { release = r; }),
    };
  });
  await button('Elegir archivo CSV').click();
  await text('Leyendo el archivo…').waitFor();
  await button('Regresar a Catálogo').click();
  await button('Menú de Catálogo').waitFor();
  await page.evaluate(() => window.__resolveSlowNav('nombre,tipo,unidad,precio_paquete\nFantasma regreso,flor,tallo,99'));
  await page.waitForTimeout(50);
  await button('Menú de Catálogo').click();
  await button('Cargar desde Excel').click();
  await text('Cargar desde Excel').waitFor();
  assert.equal(await page.getByText('Archivo elegido: lento-regreso.csv').count(), 0);

  await page.evaluate(() => {
    let release;
    window.__resolveSlow = (v) => release(v);
    window.__macaNextFile = {
      name: 'lento.csv',
      size: 120,
      text: () => new Promise((r) => { release = r; }),
    };
  });
  await button('Elegir archivo CSV').click();
  await text('Leyendo el archivo…').waitFor();
  assert.equal(await button('Revisar el plan').isDisabled(), true);

  const invalidPasted = 'nombre,tipo,unidad,precio_paquete,unidades_por_paquete\nRosa tardía,flor,tallo,mal,1';
  await page.getByRole('textbox', { name: 'Tu lista' }).fill(invalidPasted);
  await page.evaluate(() => window.__resolveSlow('nombre,tipo,unidad,precio_paquete\nTardio fantasma,flor,tallo,99'));
  await page.waitForTimeout(60);
  assert.equal(await page.getByText('Archivo elegido: lento.csv').count(), 0);
  assert.equal(await page.getByRole('textbox', { name: 'Tu lista' }).inputValue(), invalidPasted);

  // Pegado con 0 filas válidas muestra «Corrige el archivo en Excel» con identidad «Lista pegada».
  await button('Revisar el plan').click();
  await text('Corrige el archivo en Excel').waitFor();
  await text('Lista pegada').waitFor();
  await text('0 de 1 fila lista para cargar').waitFor();
  assert.equal(await button('Continuar a la carga').count(), 0);
  await button('Elegir archivo o pegar celdas').click();

  // 5. Archivo legible con 0 filas válidas (precios-borrador.csv) -> pantalla aprobada en 360x800 y 320x560.
  await page.evaluate(() => {
    window.__macaNextFile = {
      name: 'precios-borrador.csv',
      size: 240,
      text: async () => [
        'nombre,tipo,unidad,precio_paquete,unidades_por_paquete',
        'Girasol grande,flor,tallo,abc,12',
        'Listón satinado,insumo,pieza,90,0',
        ',flor,tallo,50,1',
      ].join('\n'),
    };
  });
  await button('Elegir archivo CSV').click();
  await text('Archivo elegido: precios-borrador.csv').waitFor();
  await button('Revisar el plan').click();
  await text('Corrige el archivo en Excel').waitFor();
  await text('precios-borrador.csv').waitFor();
  await text('0 de 3 filas listas para cargar').waitFor();
  await text('Fila 2 · Girasol grande').waitFor();
  await text('Fila 3 · Listón satinado').waitFor();
  await text('Fila 4').waitFor();
  assert.equal(await button('Continuar a la carga').count(), 0);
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
  await text('Elegir archivo').waitFor();
  await page.setViewportSize({ width: 360, height: 800 });

  // 5b. Fallo al leer paquete JSON limpia la lista CSV anterior (no deja lista vieja confirmable).
  await page.evaluate(() => {
    window.__macaNextFile = {
      name: 'previo-csv.csv',
      size: 120,
      text: async () => 'nombre,tipo,unidad,precio_paquete\nTulipán previo,flor,tallo,110',
    };
  });
  await button('Elegir archivo CSV').click();
  await text('Archivo elegido: previo-csv.csv').waitFor();
  await page.evaluate(() => {
    window.__macaNextFile = {
      name: 'paquete-roto.json',
      size: 200,
      text: async () => { throw new Error('JSON read fail'); },
    };
  });
  await button('Elegir archivo del catálogo completo').click();
  await text('No pude leer el archivo. Elígelo otra vez.').waitFor();
  assert.equal(await page.getByText('Archivo elegido: previo-csv.csv').count(), 0);
  assert.equal(await page.getByRole('textbox', { name: 'Tu lista' }).inputValue(), '');
  assert.equal(await button('Revisar el plan').isDisabled(), true);

  // 6. Lista mixta (1 válida + 1 por corregir) conserva su flujo e importa la válida.
  assert.equal(await page.evaluate(() => window.__macaImportWrites), 0, 'Las lecturas canceladas, rechazadas o tardías no deben llamar al escritor del catálogo.');
  await page.getByRole('textbox', { name: 'Tu lista' }).fill([
    'nombre,tipo,unidad,precio_paquete',
    'Follaje mixto ficticio,follaje,tallo,145',
    'Sin precio,flor,tallo,xyz',
  ].join('\n'));
  await button('Revisar el plan').click();
  await text('Lista pegada').waitFor();
  await text('Se leyeron 2 filas: 1 listas para cargar y 1 por corregir.').waitFor();
  await button('Continuar a la carga').click();
  await button('Cargar ahora').click();
  await text('Se cargó 1 flor o insumo. 1 fila quedó por corregir.').waitFor();
  assert.equal(await page.evaluate(() => window.__macaImportWrites), 1, 'La lista mixta solo se escribe al confirmar.');

  // 7. Flujo del paquete JSON completo sigue funcionando en web.
  await button('Menú de Catálogo').click();
  await button('Cargar desde Excel').click();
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
  assert.equal(await page.evaluate(() => window.__macaImportWrites), 1, 'La vista previa JSON permanece de solo lectura.');

  assert.deepEqual(errors, []);
  console.log('PASS Carga desde Excel en Edge (#179): cancelación conserva fuente, >2MB/ilegible limpian previa, lectura tardía descartada, «Corrige el archivo en Excel» aprobado en 360x800 y 320x560, lista mixta y paquete JSON intactos.');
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
