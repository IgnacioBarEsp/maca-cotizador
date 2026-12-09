import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  compareSteps, formatReport, MEDIDAS, normalize, parseArgs, parseStyle, perceivedStyles, sizeBand, thresholdOf,
  UMBRAL, VARA, verdict,
} from './noise.mjs';
import { findEdge, measureNoise, measureUrls, toUrl } from './noise-page.mjs';

const ORDER_DETAIL = { estilos: 6, lineas: 8, acciones: 8, textos: 19, titulos: 3 };
const varaSteps = () => VARA.map((screen) => ({ file: screen.paso, ruido: { ...screen.ruido } }));

test('el umbral es la mayor de cada medida en las 6 pantallas de la vara (#214)', () => {
  assert.equal(VARA.length, 6);
  assert.deepEqual(VARA.map((screen) => screen.pantalla),
    ['Ayuda', 'Preferencias', 'Calcular porcentaje', 'Precios y descuentos', 'Clientes', 'Ficha de la clienta']);
  assert.deepEqual({ ...UMBRAL }, { estilos: 5, lineas: 4, acciones: 11, textos: 21, titulos: 1 });
});

test('el detalle del pedido sale FALLA y la ficha de la clienta PASA', () => {
  assert.deepEqual(verdict(ORDER_DETAIL), { sobre: ['estilos', 'lineas', 'titulos'], ruidosa: true, veredicto: 'FALLA' });
  const file = VARA.find((screen) => screen.pantalla === 'Ficha de la clienta').ruido;
  assert.deepEqual(verdict(file), { sobre: [], ruidosa: false, veredicto: 'PASA' });
  for (const screen of VARA) assert.equal(verdict(screen.ruido).veredicto, 'PASA', screen.pantalla);
});

test('una sola medida sobre el umbral no basta para FALLA; dos sí', () => {
  assert.equal(verdict({ estilos: 5, lineas: 9, acciones: 11, textos: 21, titulos: 1 }).veredicto, 'PASA');
  assert.equal(verdict({ estilos: 5, lineas: 5, acciones: 12, textos: 21, titulos: 1 }).veredicto, 'FALLA');
  assert.equal(verdict({ estilos: 5, lineas: 4, acciones: 11, textos: 21, titulos: 1 }).veredicto, 'PASA', 'igual al umbral no pasa');
});

test('los estilos se cuentan como los ve el ojo: cara y peso en cuatro bandas', () => {
  assert.deepEqual([14.24, 14.25, 17.49, 17.5, 23.9, 24].map(sizeBand), ['pequeña', 'cuerpo', 'cuerpo', 'mediana', 'mediana', 'grande']);
  assert.deepEqual(parseStyle('Source Serif 4 16.5px 600'), { face: 'Source Serif 4 600', px: 16.5 });
  assert.equal(parseStyle('sin tamaño'), null);
  assert.equal(perceivedStyles(['A 16px 400', 'A 16.5px 400', 'A 17px 400']), 1, '16, 16.5 y 17 px son un estilo');
  assert.equal(perceivedStyles(['A 16px 400', 'A 16px 700']), 2, 'otro peso es otro estilo');
  assert.equal(perceivedStyles(['A 16px 400', 'B 16px 400', 'A 13px 400', 'A 28px 400']), 4);
  assert.equal(perceivedStyles(['A 16px 400', 'roto']), 2, 'un estilo ilegible cuenta aparte');
});

test('la lista de estilos manda sobre el conteo crudo, y una medida inválida se rechaza', () => {
  const raw = { estilos: 7, lineas: 8, acciones: 8, textos: 19, titulos: 3,
    listaEstilos: ['PlusJakartaSans_600SemiBold 15px 400', 'LibreCaslonText_400Regular 28px 400', 'PlusJakartaSans_400Regular 13px 400',
      'LibreCaslonText_400Regular 18px 400', 'PlusJakartaSans_700Bold 14px 400', 'LibreCaslonText_400Regular 32px 400',
      'PlusJakartaSans_400Regular 15px 400'] };
  assert.deepEqual(normalize(raw), ORDER_DETAIL);
  assert.throws(() => normalize({ estilos: 1, lineas: 'x', acciones: 0, textos: 0, titulos: 0 }), /Medida inválida: lineas/);
  assert.throws(() => normalize(null), /no trae su medida/);
  assert.throws(() => thresholdOf([]), /Sin medidas/);
});

test('un recorrido con la vara reconoce sus 6 pantallas y cuenta las ruidosas del resto', () => {
  const steps = [...varaSteps(), { file: 'F-08/02-detalle-reposo.png', ruido: ORDER_DETAIL },
    { file: 'F-10/03-editar-telefono.png', ruido: { estilos: 4, lineas: 1, acciones: 11, textos: 20, titulos: 1 } },
    { file: 'sin-medida.png' }];
  const result = compareSteps(steps);
  assert.equal(result.vara.length, 6);
  assert.deepEqual(result.varaMedida, { ...UMBRAL });
  assert.equal(result.varaCambio, false);
  assert.equal(result.resto.length, 2);
  assert.equal(result.ruidosas, 1);
  assert.equal(result.sinMedida, 1);
  const report = formatReport(result);
  assert.match(report, /FALLA F-08\/02-detalle-reposo\.png/);
  assert.doesNotMatch(report, /F-10\/03-editar-telefono/, 'sin --todo solo se listan las FALLA del resto');
  assert.match(formatReport(result, { todo: true }), /PASA {2}F-10\/03-editar-telefono/);
  assert.match(report, /1 de 2 pantallas salen FALLA/);
});

test('avisa cuando la vara de hoy ya no coincide con el umbral versionado', () => {
  const steps = varaSteps();
  steps.find((step) => step.file === 'F-10/01-clientes.png').ruido.lineas = 6;
  const result = compareSteps(steps);
  assert.equal(result.varaCambio, true);
  assert.equal(result.varaMedida.lineas, 6);
  assert.equal(result.umbral.lineas, 4, 'el umbral no se recalibra solo');
  assert.match(formatReport(result), /ya no coincide con el umbral versionado/);
  const partial = compareSteps(varaSteps().slice(0, 3));
  assert.equal(partial.varaMedida, null);
  assert.match(formatReport(partial), /faltan pantallas de la vara \(3 de 6\)/);
});

test('lee las páginas, el recorrido y las opciones', () => {
  assert.deepEqual(parseArgs(['p.html?solo=A', '--ancho', '320', '--alto', '560', '--espera', '200', '--json']),
    { pages: ['p.html?solo=A'], pasos: null, todo: false, json: true, width: 320, height: 560, settleMs: 200 });
  assert.equal(parseArgs(['--pasos', 'pasos.json', '--todo']).pasos, 'pasos.json');
  assert.throws(() => parseArgs(['--ancho', 'cero']), /número positivo/);
  assert.throws(() => parseArgs(['--rapido']), /Opción desconocida/);
});

test('una ruta local se abre como file:// y conserva ?solo=', () => {
  assert.equal(toUrl('http://127.0.0.1:8090/x?solo=A'), 'http://127.0.0.1:8090/x?solo=A');
  const local = toUrl(path.join(os.tmpdir(), 'prototipo-x.html?solo=B'));
  assert.match(local, /^file:\/\/.*prototipo-x\.html\?solo=B$/);
  assert.match(toUrl('C:\\proto\\prototipo-y.html'), /^file:\/\/\/C:\/proto\/prototipo-y\.html$/i);
});

test('la medida de la página no depende de nada de fuera de su cuerpo', () => {
  const rebuilt = new Function(`return (${measureNoise.toString()});`)();
  assert.equal(typeof rebuilt, 'function');
  assert.deepEqual(MEDIDAS, ['estilos', 'lineas', 'acciones', 'textos', 'titulos']);
});

test('sin Edge la medida directa es SKIP, nunca PASA', async () => {
  assert.deepEqual(await measureUrls(['x.html'], { edge: null }), { skip: 'No encontré Edge (EDGE_PATH)' });
});

const PAGE = `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
body { margin: 0; font: 16px Georgia; }
h1 { font-size: 28px; font-weight: 400; margin: 0; }
p { margin: 0; }
.row { border-bottom: 1px solid #ccc; padding: 12px 0; }
</style></head><body>
<h1>Ramos</h1>
<div class="row"><p>Rosas</p><p style="font-size: 13px">12 tallos</p></div>
<div class="row"><p>Tulipanes</p><p style="font-size: 16.5px">8 tallos</p></div>
<button style="font: 16px Georgia">Agregar</button>
<a href="#todo">Ver todo</a>
<p style="position: absolute; top: 900px">Fuera de la pantalla</p>
<div role="tablist" style="position: fixed; left: 0; right: 0; bottom: 0; height: 56px; border-top: 1px solid #000">
<span role="tab">Cotizar</span></div>
</body></html>`;

test('mide una página en Edge a 360 × 800, sin lo que queda abajo ni la barra de pestañas', { skip: !findEdge() && 'sin Edge', timeout: 90_000 }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ruido-prueba-'));
  const file = path.join(dir, 'prototipo-prueba.html');
  fs.writeFileSync(file, PAGE);
  const measured = await measureUrls([file], { settleMs: 100 });
  const [step] = measured.steps;
  assert.equal(step.file, file);
  assert.deepEqual({ ...step.ruido, listaEstilos: [...step.ruido.listaEstilos].sort() }, {
    estilos: 4, lineas: 2, acciones: 2, textos: 7, titulos: 1,
    listaEstilos: ['Georgia 13px 400', 'Georgia 16.5px 400', 'Georgia 16px 400', 'Georgia 28px 400'],
  });
  assert.deepEqual(normalize(step.ruido), { estilos: 3, lineas: 2, acciones: 2, textos: 7, titulos: 1 });
});
