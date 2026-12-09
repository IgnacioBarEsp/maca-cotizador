import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import {
  compareSteps, exitCode, formatReport, main, MEDIDAS, normalize, parseArgs, parseStyle, perceivedStyles, sizeBand,
  thresholdOf, UMBRAL, VARA, varaScreenOf, verdict,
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
  assert.deepEqual(verdict(ORDER_DETAIL), { sobre: ['estilos', 'lineas', 'titulos'], ruidosa: true, vacia: false, veredicto: 'FALLA' });
  const file = VARA.find((screen) => screen.pantalla === 'Ficha de la clienta').ruido;
  assert.deepEqual(verdict(file), { sobre: [], ruidosa: false, vacia: false, veredicto: 'PASA' });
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
  assert.throws(() => parseArgs(['--ancho', 'cero']), /número entero positivo/);
  assert.throws(() => parseArgs(['--ancho', '360.5']), /número entero positivo/);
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

test('una medida que no es un entero no se vuelve 0 en silencio', () => {
  for (const bad of [null, '', false, true, '3', 2.5, -1]) {
    assert.throws(() => normalize({ ...ORDER_DETAIL, lineas: bad }), /Medida inválida: lineas/, JSON.stringify(bad));
  }
  assert.throws(() => normalize({ ...ORDER_DETAIL, listaEstilos: 'A 16px 400' }), /listaEstilos debe ser una lista de textos/);
  assert.throws(() => normalize({ ...ORDER_DETAIL, listaEstilos: [16] }), /listaEstilos debe ser una lista de textos/);
  const { estilos, ...withoutRaw } = ORDER_DETAIL;
  assert.equal(estilos, 6);
  assert.equal(normalize({ ...withoutRaw, listaEstilos: ['A 16px 400'] }).estilos, 1, 'con la lista no hace falta el conteo crudo');
});

test('la vara se reconoce con carpeta delante o barras de Windows, y una repetida no completa la vara', () => {
  assert.equal(varaScreenOf('capturas/F-10/02-ficha.png').pantalla, 'Ficha de la clienta');
  assert.equal(varaScreenOf('C:\\capturas\\F-10\\02-ficha.png').pantalla, 'Ficha de la clienta');
  assert.equal(varaScreenOf('F-10/02-ficha.png.bak'), null);
  assert.equal(varaScreenOf('X-F-10/02-ficha.png'), null, 'el prefijo tiene que ser una carpeta');
  const prefixed = compareSteps(varaSteps().map((step) => ({ ...step, file: `ola1\\${step.file.replace('/', '\\')}` })));
  assert.equal(prefixed.vara.length, 6);
  assert.deepEqual(prefixed.varaMedida, { ...UMBRAL });
  const repeated = compareSteps(Array.from({ length: 6 }, () => ({ file: 'F-10/02-ficha.png', ruido: VARA[5].ruido })));
  assert.equal(repeated.vara.length, 1);
  assert.equal(repeated.varaMedida, null);
  assert.equal(repeated.repetidas, 5);
  assert.equal(repeated.resto.length, 0);
});

test('una página sin textos ni acciones es SKIP, no una pantalla limpia', () => {
  const blank = { estilos: 0, lineas: 0, acciones: 0, textos: 0, titulos: 0 };
  assert.equal(verdict(blank).veredicto, 'SKIP');
  const result = compareSteps([{ file: 'about:blank', ruido: blank }]);
  assert.equal(result.vacias, 1);
  assert.equal(exitCode(result, null), 2);
  assert.match(formatReport(result), /no muestran textos ni acciones: SKIP/);
});

test('el comando: PASA o FALLA salen 0; sin medir, SKIP sale 2 aunque haya pasos', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ruido-cli-'));
  const walk = path.join(dir, 'pasos.json');
  fs.writeFileSync(walk, JSON.stringify([{ file: 'F-08/02-detalle-reposo.png', ruido: ORDER_DETAIL },
    { file: 'F-10/03-editar-telefono.png', ruido: { estilos: 4, lineas: 5, acciones: 11, textos: 20, titulos: 1 } }]));
  const run = async (argv, measure) => {
    const out = [];
    const err = [];
    const code = await main(argv, { measure, log: (line) => out.push(line), warn: (line) => err.push(line) });
    return { code, out: out.join('\n'), err: err.join('\n') };
  };
  const plain = await run(['--pasos', walk]);
  assert.equal(plain.code, 0);
  assert.match(plain.out, /1 de 2 pantallas salen FALLA/);
  assert.match(plain.out, /1 pantallas PASA con una medida sobre el umbral/);
  const noEdge = async () => ({ skip: 'No encontré Edge (EDGE_PATH)' });
  const mixed = await run(['--pasos', walk, 'prototipo.html', '--json'], noEdge);
  assert.equal(mixed.code, 2, 'las páginas pedidas no se esconden detrás de los pasos');
  assert.match(mixed.err, /SKIP vara: No encontré Edge/);
  assert.equal(JSON.parse(mixed.out).skip, 'No encontré Edge (EDGE_PATH)', 'el JSON queda limpio y dice el SKIP');
  assert.equal((await run([], noEdge)).code, 2);
  fs.writeFileSync(walk, '[]');
  const empty = await run(['--pasos', walk]);
  assert.equal(empty.code, 2);
  assert.match(empty.err, /ninguna pantalla trae medida/);
  fs.writeFileSync(walk, '{}');
  await assert.rejects(run(['--pasos', walk]), /no es una lista de pasos/);
});

test('el proceso del comando sale 1 con un archivo que no existe o una opción desconocida', () => {
  const script = path.join(import.meta.dirname, 'noise.mjs');
  const missing = spawnSync(process.execPath, [script, '--pasos', path.join(os.tmpdir(), 'no-existe-ruido.json')], { encoding: 'utf8' });
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /ERROR vara: ENOENT/);
  const unknown = spawnSync(process.execPath, [script, '--rapido'], { encoding: 'utf8' });
  assert.equal(unknown.status, 1);
  assert.match(unknown.stderr, /Opción desconocida: --rapido/);
  const usage = spawnSync(process.execPath, [script], { encoding: 'utf8' });
  assert.equal(usage.status, 2);
});

test('si Edge se cierra antes de abrir DevTools, el error llega enseguida', async () => {
  const started = Date.now();
  await assert.rejects(measureUrls(['x.html'], { edge: process.execPath, timeoutMs: 30_000 }), /Edge se cerró antes de abrir DevTools/);
  assert.ok(Date.now() - started < 15_000, 'no espera el límite completo');
});

test('una navegación que falla da su error y no deja temporizadores que rechacen después', { skip: !findEdge() && 'sin Edge', timeout: 90_000 }, async () => {
  const missing = path.join(os.tmpdir(), 'no-existe-ruido', 'prototipo.html');
  await assert.rejects(measureUrls([missing], { settleMs: 50, timeoutMs: 3000 }), /No pude abrir .*ERR_FILE_NOT_FOUND/);
  const stray = [];
  const onRejection = (reason) => stray.push(reason);
  process.on('unhandledRejection', onRejection);
  await new Promise((resolve) => setTimeout(resolve, 3600));
  process.off('unhandledRejection', onRejection);
  assert.deepEqual(stray, []);
});
