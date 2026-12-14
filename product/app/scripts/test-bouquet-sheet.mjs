import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, realpath, rm, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const captureDir = process.env.MACA_BOUQUET_CAPTURE_DIR;
const photo = resolve(import.meta.dirname, '../../../docs/residencia/landing-archivo/assets/fotos/demo-rosas-pastel.webp');
const temp = await realpath(tmpdir());
const folder = await mkdtemp(join(temp, 'maca-bouquet-sheet-'));

async function customize(project) {
  const fixturePath = join(project, 'scripts/fixtures/settings-routes.tsx');
  const fixture = await readFile(fixturePath, 'utf8');
  const target = `  await saveModel(deps, null, {
    name: 'Ramo ficticio', description: '', variants: [], active: true, photoKey,
    recipe: [{ materialId: id, measure: 'unidad', qty: '2', alternatives: [] }],
  });`;
  assert(fixture.includes(target));

  const replacement = `  const euc = await saveMaterial(deps, null, {
    name: 'Eucalipto ficticio', kind: 'follaje', recipeUnit: 'manojo', packagePriceCents: 15000, unitsPerPackage: 5,
    seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true,
  });
  const pap = await saveMaterial(deps, null, {
    name: 'Papel coreano', kind: 'insumo', recipeUnit: 'pliego', packagePriceCents: 6000, unitsPerPackage: 1,
    seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true,
  });
  const gir = await saveMaterial(deps, null, {
    name: 'Girasol ficticio', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 20000, unitsPerPackage: 1,
    seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true,
  });
  const tul = await saveMaterial(deps, null, {
    name: 'Tulipán ficticio', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 25000, unitsPerPackage: 1,
    seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true,
  });
  await saveModel(deps, null, {
    name: 'Ramo ficticio', description: 'Ramo demo para editar en el lugar',
    variants: [{ id: 'v1', label: 'Grande', multiplier: '1.5' }],
    active: true, photoKey,
    recipe: [
      { materialId: id, measure: 'unidad', qty: '2', alternatives: [] },
      { materialId: euc.id, measure: 'paquete', qty: '0.5', alternatives: [] },
      { materialId: pap.id, measure: 'unidad', qty: '2', alternatives: [] },
      { materialId: gir.id, measure: 'unidad', qty: '1', alternatives: [] },
      { materialId: tul.id, measure: 'unidad', qty: '1', alternatives: [] },
    ],
  });`;
  await writeFile(fixturePath, fixture.replace(target, replacement));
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
  const button = (name) => page.getByRole('button', { name, exact: true });
  const text = (name) => page.getByText(name, { exact: true }).filter({ visible: true });
  // Scale 2 sets the text at 200 % like test-mobile-taps.mjs (P-33 captures: ficha-ramo-real-*).
  const capture = async (name, scale = 1) => {
    if (!captureDir) return;
    if (scale !== 1) {
      await page.evaluate((size) => { document.documentElement.style.fontSize = size; }, `${16 * scale}px`);
      await page.waitForTimeout(300);
    }
    await page.screenshot({ path: join(captureDir, name + '.png') });
    if (scale !== 1) await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
  };
  if (captureDir) await mkdir(captureDir, { recursive: true });
  await page.clock.setFixedTime(new Date('2026-11-30T18:00:00Z'));
  await page.goto(url + '/?photo');

  await page.getByRole('tab', { name: 'Catálogo', exact: true }).click();
  await page.getByRole('button', { name: /Ramo ficticio/ }).click();
  await text('Ver 2 más').waitFor();
  await text('$2,197.00').first().waitFor();
  assert.equal(await page.getByText('Girasol ficticio', { exact: true }).filter({ visible: true }).count(), 0);
  assert.equal(await page.getByText('Receta', { exact: true }).count(), 0);
  assert.equal(await page.getByText('Tamaños', { exact: true }).count(), 0);
  assert.equal(await page.getByText('Se cuenta en', { exact: true }).count(), 0);
  assert((await button('Cotizar a partir de este ramo').boundingBox())?.height >= 48);
  await text('Descripción que lee la clienta en la cotización').waitFor();
  assert.equal(await button('Otras opciones').count(), 0);
  await capture('ficha-ramo-real-100');
  await capture('ficha-ramo-real-200', 2);
  await page.mouse.wheel(0, 2000);
  await capture('ficha-ramo-real-100-pie');
  await capture('ficha-ramo-real-200-pie', 2);
  await page.mouse.wheel(0, -4000);

  await text('Ver 2 más').click();
  await text('Girasol ficticio').waitFor();
  await button('Agregar flor o insumo').click();
  const inlineSearch = page.getByRole('searchbox', { name: 'Buscar flor o insumo' });
  await inlineSearch.fill('girasol');
  const resultRow = page.getByRole('button', { name: /Girasol ficticio/ }).last();
  await resultRow.waitFor();
  const rowDecorations = await resultRow.evaluate((el) =>
    [el, ...el.querySelectorAll('*')].map((node) => getComputedStyle(node).textDecorationLine));
  assert.equal(rowDecorations.some((line) => line.includes('underline')), false);
  await inlineSearch.blur();
  await capture('ficha-buscar');
  await button('Cerrar búsqueda').click();
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Agregar flor o insumo');

  // Agrega un insumo desde búsqueda en línea y luego quítalo probando foco al regreso.
  await button('Agregar flor o insumo').click();
  await page.getByRole('searchbox', { name: 'Buscar flor o insumo' }).fill('rosa');
  await page.getByRole('button', { name: /Rosa ficticia/ }).last().click();
  assert.equal(await page.getByRole('button', { name: 'Editar o cambiar Rosa ficticia' }).count(), 2);
  await page.getByRole('button', { name: 'Editar o cambiar Rosa ficticia' }).last().click();
  await button('Quitar Rosa ficticia del ramo').click();
  assert.equal(await page.getByRole('button', { name: 'Editar o cambiar Rosa ficticia' }).count(), 1);
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Agregar flor o insumo');

  // Unidad física conservada (0.5 paquete = 2.5 manojo) e idempotencia al repetir toque.
  await button('Editar o cambiar Eucalipto ficticio').click();
  await page.getByRole('radiogroup', { name: 'Unidad de la línea' }).waitFor();
  await page.getByRole('radio', { name: 'Por manojo', exact: true }).click();
  assert.equal(await page.getByRole('textbox', { name: 'Cantidad de Eucalipto ficticio en manojo' }).inputValue(), '2.5');
  assert.equal(await text('$2,197.00').count() > 0, true);
  await page.getByRole('radio', { name: 'Por manojo', exact: true }).click();
  assert.equal(await page.getByRole('textbox', { name: 'Cantidad de Eucalipto ficticio en manojo' }).inputValue(), '2.5');
  await button('Editar o cambiar Eucalipto ficticio').click();

  const grandeMult = page.getByRole('textbox', { name: 'Veces que cambia Grande' });
  await grandeMult.fill('2');
  await grandeMult.blur();
  await button('Agregar otro tamaño').click();
  await capture('ficha-ramo-real-100-tamanos');
  await button('Otro nombre').click();
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Nombre del tamaño 2');
  await page.getByRole('textbox', { name: 'Nombre del tamaño 2' }).fill('Deluxe');
  const mult2 = page.getByRole('textbox', { name: 'Veces que cambia Deluxe' });
  await mult2.fill('2.5');
  await mult2.blur();
  assert((await button('Guardar ramo').boundingBox())?.height >= 48);
  await capture('ficha-tamanos');

  // Desborde de tamaño bloquea el guardado antes de escribir.
  const girasolQty = page.getByRole('textbox', { name: 'Cantidad de Girasol ficticio en tallo' });
  await girasolQty.fill('1000');
  await mult2.fill('999999999');
  await button('Guardar ramo').click();
  await text('El importe de «Deluxe» supera el límite permitido. Ajusta cuántas veces cambia.').waitFor();
  await girasolQty.fill('1');
  await mult2.fill('2.5');
  await mult2.blur();

  // Agregar y quitar tamaño extra.
  await button('Agregar otro tamaño').click();
  await button('Chico, por 0.75').click();
  assert.equal(await page.getByRole('textbox', { name: 'Veces que cambia Chico' }).inputValue(), '0.75');
  await button('Quitar tamaño Chico').click();
  assert.equal(await page.getByRole('textbox', { name: 'Nombre del tamaño 3' }).count(), 0);

  // #359 (P-38): el tamaño de la receta. «Grande» ya es otro tamaño y queda apagado; elegir una palabra la pone en
  // dorado y la fila de la receta la lleva en lugar de «Normal»; tocarla otra vez la quita.
  const recipeSize = page.getByRole('radiogroup', { name: 'Tamaño de la receta' });
  const sizeWord = (name, checked) => recipeSize.getByRole('radio', { name, exact: true, ...(checked === undefined ? {} : { checked }) });
  assert.equal(await recipeSize.getByRole('radio', { checked: true }).count(), 0);
  assert.equal(await sizeWord('Grande, ya es otro tamaño').getAttribute('aria-disabled'), 'true');
  await text('Normal').waitFor();
  await sizeWord('Chico').click();
  await sizeWord('Chico', true).waitFor();
  assert.equal(await text('Normal').count(), 0);
  assert((await sizeWord('Chico').boundingBox())?.height >= 48);
  await sizeWord('Chico').click();
  await sizeWord('Chico', false).waitFor();
  await text('Normal').waitFor();
  await sizeWord('Mediano').click();
  await sizeWord('Mediano', true).waitFor();
  await recipeSize.scrollIntoViewIfNeeded();
  await capture('tamano-receta-100');
  await capture('tamano-receta-200', 2);

  // P-33: ⋮ abre la ventana de la casa con «Dejar de ofrecerlo» y «Borrar ramo» en rojo; borrar pide «Sí, borrar», y
  // Escape o tocar fuera no borran (#201).
  const menuButton = button('Ofrecer o borrar el ramo');
  const deleteBox = await menuButton.boundingBox();
  assert(deleteBox.height >= 48 && deleteBox.width >= 48 && deleteBox.y < 80, '⋮ arriba a la derecha, de 48 px');
  const openDelete = async () => {
    await menuButton.click();
    await page.getByRole('dialog', { name: 'Ofrecer o borrar el ramo' }).waitFor();
    await button('Borrar ramo').click();
  };
  await menuButton.click();
  const menuWindow = page.getByRole('dialog', { name: 'Ofrecer o borrar el ramo' });
  await menuWindow.waitFor();
  await button('Dejar de ofrecerlo en Cotizar').waitFor();
  assert.equal(await text('Borrar ramo').evaluate((node) => getComputedStyle(node).color), 'rgb(155, 44, 44)');
  await page.waitForTimeout(300);
  await capture('ficha-ramo-real-100-menu');
  await button('Borrar ramo').click();
  const deleteWindow = page.getByRole('dialog', { name: '¿Borrar «Ramo ficticio»?' });
  await deleteWindow.waitFor();
  await button('Sí, borrar «Ramo ficticio»').waitFor();
  await button('Dejar de ofrecerlo').waitFor();
  const deleteWindowBox = await deleteWindow.boundingBox();
  assert(deleteWindowBox.y >= deleteBox.y + deleteBox.height - 1, 'la ventana abre bajo ⋮');
  for (const row of await deleteWindow.getByRole('button').all()) assert((await row.boundingBox())?.height >= 48);
  await page.waitForTimeout(300);
  await capture('ficha-borrar');
  await page.keyboard.press('Escape');
  await deleteWindow.waitFor({ state: 'detached' });
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Ofrecer o borrar el ramo');
  await openDelete();
  await deleteWindow.waitFor();
  await page.mouse.click(180, deleteWindowBox.y > 80 ? 12 : 788);
  await deleteWindow.waitFor({ state: 'detached' });
  assert.equal(await button('Guardar ramo').count(), 1);

  // Salir con cambios abre la ventana desde «‹ Catálogo»; Escape, tocar fuera y «Seguir editando» no descartan (#201).
  const backBox = await button('Regresar a Catálogo').boundingBox();
  await button('Regresar a Catálogo').click();
  const leaveWindow = page.getByRole('dialog', { name: '¿Salir sin guardar los cambios?' });
  await leaveWindow.waitFor();
  const leaveBox = await leaveWindow.boundingBox();
  assert(leaveBox.y >= backBox.y + backBox.height - 1, 'la ventana abre bajo «‹ Catálogo»');
  assert(Math.abs(leaveBox.x - backBox.x) <= 1, 'la ventana se alinea con «‹ Catálogo»');
  await button('Descartar cambios').waitFor();
  await page.waitForTimeout(300);
  await capture('ficha-salir');
  await page.keyboard.press('Escape');
  await leaveWindow.waitFor({ state: 'detached' });
  assert.equal(await button('Guardar ramo').count(), 1);
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Regresar a Catálogo');
  await page.getByRole('tab', { name: 'Pedidos', exact: true }).click();
  await leaveWindow.waitFor();
  await page.mouse.click(180, 700);
  await leaveWindow.waitFor({ state: 'detached' });
  assert.equal(await button('Guardar ramo').count(), 1);
  await page.getByRole('tab', { name: 'Pedidos', exact: true }).click();
  await leaveWindow.waitFor();
  await button('Seguir editando').click();
  await leaveWindow.waitFor({ state: 'detached' });

  // Renombrar en línea, guardar y comprobar persistencia.
  await button('Nombre del ramo, Ramo ficticio').click();
  const nameInput = page.getByRole('textbox', { name: 'Nombre del ramo' });
  await nameInput.fill('Ramo editado');
  await nameInput.press('Enter');
  await button('Guardar ramo').click();
  await text('Se guardó «Ramo editado».').waitFor();
  await page.getByRole('button', { name: /Ramo editado/ }).click();
  assert.equal(await page.getByRole('textbox', { name: 'Nombre del tamaño 2' }).inputValue(), 'Deluxe');
  await page.getByRole('radiogroup', { name: 'Tamaño de la receta' }).getByRole('radio', { name: 'Mediano', exact: true, checked: true }).waitFor();
  assert.equal(await page.getByRole('textbox', { name: 'Veces que cambia Grande' }).inputValue(), '2');
  assert.equal(await page.getByRole('textbox', { name: 'Cantidad de Eucalipto ficticio en manojo' }).inputValue(), '2.5');

  // «Descartar cambios» tras tocar otra pestaña lleva a esa pestaña y descarta solo el borrador.
  await page.getByRole('button', { name: /^Nombre del ramo/ }).click();
  const discardInput = page.getByRole('textbox', { name: 'Nombre del ramo' });
  await discardInput.fill('Ramo descartado');
  await discardInput.press('Enter');
  await page.getByRole('tab', { name: 'Pedidos', exact: true }).click();
  await leaveWindow.waitFor();
  await button('Descartar cambios').click();
  await page.getByRole('tab', { name: 'Pedidos', exact: true, selected: true }).waitFor();
  await page.getByRole('tab', { name: 'Catálogo', exact: true }).click();
  await page.getByRole('button', { name: /Ramo editado/ }).click();
  assert.equal(await page.getByText('Ramo descartado').count(), 0);

  await page.setViewportSize({ width: 320, height: 560 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 320), true);
  assert((await button('Cotizar a partir de este ramo').boundingBox())?.height >= 48);
  await openDelete();
  const smallWindow = page.getByRole('dialog', { name: '¿Borrar «Ramo editado»?' });
  await smallWindow.waitFor();
  const small = await smallWindow.boundingBox();
  assert(small.x >= 0 && small.y >= 0 && small.x + small.width <= 320 && small.y + small.height <= 560, 'la ventana cabe en 320 × 560');
  await page.waitForTimeout(300);
  await capture('ficha-borrar-320');
  await page.keyboard.press('Escape');
  await smallWindow.waitFor({ state: 'detached' });

  await button('Cotizar a partir de este ramo').click();
  await text('Ajustar la cotización').waitFor();

  assert.deepEqual(errors, []);
  console.log('PASS Ficha del ramo en Edge: receta en el lugar, búsqueda sin subrayar, conversión exacta de unidad, multiplicadores con tope, ventana de la casa al salir y al borrar, foco y 320 px.');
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
    assert.match(basename(actual), /^maca-bouquet-sheet-/);
    await unlink(join(actual, 'product', 'app', 'node_modules')).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    await rm(actual, { recursive: true, force: true });
  }
}
