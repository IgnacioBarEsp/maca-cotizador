// La vara medida (#214, protocolo 08). El 9 de diciembre de 2026 el detalle del pedido pasó el contrato de diseño y
// la prueba en frío aunque es ruido. Esta señal mide, en 360 × 800 y sin desplazar, cinco cosas que comparten las
// 6 pantallas de la vara: estilos de letra, líneas divisorias, acciones, bloques de texto y títulos de sección. Una
// pantalla que pasa el umbral de la vara en 2 medidas o más sale FALLA (ruidosa). Es una señal, no una compuerta:
// se corrige o la acepta Ignacio, y una pantalla que pasa no es buena solo por eso.
//
// Uso: npm run design:noise -- <prototipo.html[?solo=A]|url> [...]   mide cada página en Edge sin interfaz
//      npm run design:noise -- --pasos <pasos.json> [--todo]          compara los pasos de un recorrido
//      [--ancho 360] [--alto 800] [--espera 1500] [--json]
// La medida dentro de la página está en noise-page.mjs; aquí solo está lo que no necesita navegador.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MEDIDAS = ['estilos', 'lineas', 'acciones', 'textos', 'titulos'];
const CORTAS = { estilos: 'esti', lineas: 'líne', acciones: 'acci', textos: 'text', titulos: 'títu' };

// Las 6 pantallas que Ignacio eligió de su S21, medidas en la ola 1 de #208 (exportación web de main, 360 × 800).
// «paso» es su nombre en el recorrido de esa ola. Recalibrar es una decisión que se anota en la evidencia.
export const VARA = Object.freeze([
  { pantalla: 'Ayuda', paso: 'F-15/03-ayuda.png', ruido: { estilos: 5, lineas: 0, acciones: 2, textos: 6, titulos: 1 } },
  { pantalla: 'Preferencias', paso: 'F-15/02-preferencias.png', ruido: { estilos: 3, lineas: 0, acciones: 5, textos: 10, titulos: 1 } },
  { pantalla: 'Calcular porcentaje', paso: 'F-12/03-calcular-porcentaje.png', ruido: { estilos: 4, lineas: 3, acciones: 3, textos: 10, titulos: 1 } },
  { pantalla: 'Precios y descuentos', paso: 'F-12/02-precios.png', ruido: { estilos: 5, lineas: 4, acciones: 2, textos: 21, titulos: 1 } },
  { pantalla: 'Clientes', paso: 'F-10/01-clientes.png', ruido: { estilos: 3, lineas: 1, acciones: 3, textos: 3, titulos: 1 } },
  { pantalla: 'Ficha de la clienta', paso: 'F-10/02-ficha.png', ruido: { estilos: 4, lineas: 0, acciones: 11, textos: 21, titulos: 1 } },
]);

export const MEDIDAS_PARA_FALLA = 2;

// El ojo no separa 16, 16.5 y 17 px: cada estilo es una familia y un peso en una de cuatro bandas de tamaño.
export function sizeBand(px) {
  if (px < 14.25) return 'pequeña';
  if (px < 17.5) return 'cuerpo';
  if (px < 24) return 'mediana';
  return 'grande';
}

// «PlusJakartaSans_600SemiBold 15px 400» → la cara (familia y peso) y el tamaño. La familia puede tener espacios.
export function parseStyle(entry) {
  const match = /^(.*\S)\s+(\d+(?:\.\d+)?)px\s+(\S+)$/.exec(String(entry).trim());
  return match ? { face: `${match[1]} ${match[3]}`, px: Number(match[2]) } : null;
}

// Un estilo que no se puede leer cuenta aparte: mejor de más que esconder ruido.
export function perceivedStyles(list) {
  return new Set(list.map((entry) => {
    const style = parseStyle(entry);
    return style ? `${style.face} ${sizeBand(style.px)}` : `? ${entry}`;
  })).size;
}

export function normalize(ruido) {
  if (!ruido || typeof ruido !== 'object') throw new Error('El paso no trae su medida de ruido');
  const out = {};
  for (const key of MEDIDAS) out[key] = Number(ruido[key]);
  if (Array.isArray(ruido.listaEstilos)) out.estilos = perceivedStyles(ruido.listaEstilos);
  for (const key of MEDIDAS) {
    if (!Number.isInteger(out[key]) || out[key] < 0) throw new Error(`Medida inválida: ${key}=${ruido[key]}`);
  }
  return out;
}

export function thresholdOf(measures) {
  if (!measures.length) throw new Error('Sin medidas no hay umbral');
  return Object.fromEntries(MEDIDAS.map((key) => [key, Math.max(...measures.map((measure) => measure[key]))]));
}

export const UMBRAL = Object.freeze(thresholdOf(VARA.map((screen) => screen.ruido)));

export function verdict(measure, threshold = UMBRAL) {
  const sobre = MEDIDAS.filter((key) => measure[key] > threshold[key]);
  const ruidosa = sobre.length >= MEDIDAS_PARA_FALLA;
  return { sobre, ruidosa, veredicto: ruidosa ? 'FALLA' : 'PASA' };
}

// Compara cada paso con el umbral. Las pantallas de la vara se reconocen por su paso; si el recorrido trae las 6,
// se calcula la vara de hoy para avisar si ya no coincide con la versionada.
export function compareSteps(steps, threshold = UMBRAL) {
  if (!Array.isArray(steps)) throw new Error('Se esperaba una lista de pasos');
  const rows = steps.filter((step) => step && step.ruido).map((step) => {
    const measure = normalize(step.ruido);
    const screen = VARA.find((candidate) => candidate.paso === step.file);
    return { file: String(step.file ?? '?'), vara: screen?.pantalla ?? null, medida: measure, ...verdict(measure, threshold) };
  });
  const vara = rows.filter((row) => row.vara);
  const rest = rows.filter((row) => !row.vara);
  const measuredVara = vara.length === VARA.length ? thresholdOf(vara.map((row) => row.medida)) : null;
  return {
    umbral: { ...threshold },
    vara,
    resto: rest,
    varaMedida: measuredVara,
    varaCambio: Boolean(measuredVara && MEDIDAS.some((key) => measuredVara[key] !== threshold[key])),
    ruidosas: rest.filter((row) => row.ruidosa).length,
    sinMedida: steps.length - rows.length,
  };
}

const cell = (value, over) => `${String(value).padStart(4)}${over ? '!' : ' '}`;

export function formatReport(result, { todo = false } = {}) {
  const width = Math.max(42, ...[...result.vara, ...result.resto].map((row) => row.file.length + 1));
  const row = (label, measure, threshold = null, mark = '') => `${mark.padEnd(6)}${label.padEnd(width)}${MEDIDAS
    .map((key) => cell(measure[key], threshold && measure[key] > threshold[key])).join('')}`;
  const out = [`${''.padEnd(6)}${'pantalla'.padEnd(width)}${MEDIDAS.map((key) => CORTAS[key].padStart(4) + ' ').join('')}`];
  out.push(row('umbral de la vara (versionado)', result.umbral));
  if (result.vara.length) {
    out.push('— la vara en este recorrido —');
    for (const item of result.vara) out.push(row(item.file, item.medida, result.umbral));
    if (result.varaMedida) out.push(row('vara medida hoy', result.varaMedida));
    else out.push(`AVISO: faltan pantallas de la vara (${result.vara.length} de ${VARA.length}); se usa el umbral versionado.`);
    if (result.varaCambio) {
      out.push('AVISO: la vara de hoy ya no coincide con el umbral versionado. Recalibrar es una decisión: anótala en la evidencia.');
    }
    out.push('— el resto —');
  }
  for (const item of result.resto) {
    if (todo || item.ruidosa) out.push(row(item.file, item.medida, result.umbral, item.veredicto));
  }
  out.push('');
  out.push(`${result.ruidosas} de ${result.resto.length} pantallas salen FALLA: pasan el umbral de la vara en ${MEDIDAS_PARA_FALLA} medidas o más.`);
  if (result.sinMedida) out.push(`${result.sinMedida} pasos no traen medida de ruido y no se cuentan.`);
  out.push('Es una señal, no una compuerta: una FALLA se corrige o la acepta Ignacio, y pasar no hace buena una pantalla (protocolo 08).');
  return out.join('\n');
}

export function parseArgs(argv) {
  const out = { pages: [], pasos: null, todo: false, json: false, width: 360, height: 800, settleMs: 1500 };
  const number = (flag, value) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed <= 0) throw new Error(`${flag} necesita un número positivo`);
    return parsed;
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--pasos') out.pasos = argv[++i] ?? null;
    else if (arg === '--todo') out.todo = true;
    else if (arg === '--json') out.json = true;
    else if (arg === '--ancho') out.width = number(arg, argv[++i]);
    else if (arg === '--alto') out.height = number(arg, argv[++i]);
    else if (arg === '--espera') out.settleMs = number(arg, argv[++i]);
    else if (arg.startsWith('--')) throw new Error(`Opción desconocida: ${arg}`);
    else out.pages.push(arg);
  }
  return out;
}

const USAGE = 'Uso: npm run design:noise -- <prototipo.html[?solo=A]|url> [...] | --pasos <pasos.json> [--todo] '
  + '[--ancho 360] [--alto 800] [--espera 1500] [--json]';

async function main(argv) {
  const args = parseArgs(argv);
  if (!args.pages.length && !args.pasos) {
    console.error(USAGE);
    return 2;
  }
  const steps = [];
  if (args.pasos) steps.push(...JSON.parse(fs.readFileSync(args.pasos, 'utf8')));
  if (args.pages.length) {
    const { measureUrls } = await import('./noise-page.mjs');
    const measured = await measureUrls(args.pages, { width: args.width, height: args.height, settleMs: args.settleMs });
    if (measured.skip) {
      console.log(`SKIP vara: ${measured.skip}. Sin navegador no hay medida, y un SKIP no cuenta como PASA (protocolo 08).`);
      if (!args.pasos) return 2;
    } else {
      steps.push(...measured.steps);
    }
  }
  const result = compareSteps(steps);
  console.log(args.json ? JSON.stringify(result, null, 2) : formatReport(result, { todo: args.todo || args.pages.length > 0 }));
  return 0;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  // process.exit() right after fetch crashes libuv on Windows; let the event loop end instead.
  main(process.argv.slice(2)).then((code) => { process.exitCode = code; }, (error) => {
    console.error(`ERROR vara: ${error.message}`);
    process.exitCode = 1;
  });
}
