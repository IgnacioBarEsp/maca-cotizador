// La vara medida (#214, protocolo 08). El 9 de diciembre de 2026 el detalle del pedido pasó el contrato de diseño y
// la prueba en frío aunque es ruido. Esta señal mide, en 360 × 800 y sin desplazar, cinco cosas que comparten las
// 6 pantallas de la vara: estilos de letra, líneas divisorias, acciones, bloques de texto y títulos (el de la pantalla
// y los de sección). Una pantalla que pasa el umbral de la vara en 2 medidas o más sale FALLA (ruidosa). Es una
// señal, no una compuerta: se corrige o la acepta Ignacio, y una pantalla que pasa no es buena solo por eso.
// Sale con 0 en PASA o FALLA, con 2 si algo pedido quedó sin medir (SKIP) y con 1 si hubo un error.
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

// Solo enteros de verdad: null, '', false o '3' no se vuelven 0 ni 3 en silencio.
export function normalize(ruido) {
  if (!ruido || typeof ruido !== 'object') throw new Error('El paso no trae su medida de ruido');
  const out = {};
  if ('listaEstilos' in ruido) {
    if (!Array.isArray(ruido.listaEstilos) || ruido.listaEstilos.some((entry) => typeof entry !== 'string')) {
      throw new Error('Medida inválida: listaEstilos debe ser una lista de textos');
    }
    out.estilos = perceivedStyles(ruido.listaEstilos);
  }
  for (const key of MEDIDAS) {
    if (key === 'estilos' && 'estilos' in out) continue;
    const value = ruido[key];
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
      throw new Error(`Medida inválida: ${key}=${JSON.stringify(value)}`);
    }
    out[key] = value;
  }
  return Object.fromEntries(MEDIDAS.map((key) => [key, out[key]]));
}

export function thresholdOf(measures) {
  if (!measures.length) throw new Error('Sin medidas no hay umbral');
  return Object.fromEntries(MEDIDAS.map((key) => [key, Math.max(...measures.map((measure) => measure[key]))]));
}

export const UMBRAL = Object.freeze(thresholdOf(VARA.map((screen) => screen.ruido)));

// Una página sin textos ni acciones a la vista no es una pantalla limpia: lo más probable es que se midió la página
// o la alternativa equivocada. Da SKIP, que nunca es PASA.
export function verdict(measure, threshold = UMBRAL) {
  const sobre = MEDIDAS.filter((key) => measure[key] > threshold[key]);
  if (measure.textos === 0 && measure.acciones === 0) return { sobre, ruidosa: false, vacia: true, veredicto: 'SKIP' };
  const ruidosa = sobre.length >= MEDIDAS_PARA_FALLA;
  return { sobre, ruidosa, vacia: false, veredicto: ruidosa ? 'FALLA' : 'PASA' };
}

// El paso de la vara se reconoce aunque venga con carpeta delante o con barras de Windows.
export function varaScreenOf(file) {
  const name = String(file ?? '').replace(/\\/g, '/');
  return VARA.find((screen) => name === screen.paso || name.endsWith(`/${screen.paso}`)) ?? null;
}

// Compara cada paso con el umbral. Si el recorrido trae las 6 pantallas de la vara, distintas, se calcula la vara de
// hoy para avisar si ya no coincide con la versionada. Una pantalla repetida cuenta una vez.
export function compareSteps(steps, threshold = UMBRAL) {
  if (!Array.isArray(steps)) throw new Error('Se esperaba una lista de pasos');
  const seen = new Set();
  const rows = steps.filter((step) => step && step.ruido).map((step) => {
    const measure = normalize(step.ruido);
    const screen = varaScreenOf(step.file);
    const first = screen && !seen.has(screen.paso);
    if (screen) seen.add(screen.paso);
    return { file: String(step.file ?? '?'), vara: first ? screen.pantalla : null, repetida: Boolean(screen && !first),
      medida: measure, ...verdict(measure, threshold) };
  });
  const vara = rows.filter((row) => row.vara);
  const rest = rows.filter((row) => !row.vara && !row.repetida);
  const measuredVara = vara.length === VARA.length ? thresholdOf(vara.map((row) => row.medida)) : null;
  return {
    umbral: { ...threshold },
    vara,
    resto: rest,
    varaMedida: measuredVara,
    varaCambio: Boolean(measuredVara && MEDIDAS.some((key) => measuredVara[key] !== threshold[key])),
    ruidosas: rest.filter((row) => row.ruidosa).length,
    unaSobre: rest.filter((row) => row.veredicto === 'PASA' && row.sobre.length === 1).length,
    vacias: rest.filter((row) => row.vacia).length,
    repetidas: rows.filter((row) => row.repetida).length,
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
    if (todo || item.ruidosa || item.vacia) out.push(row(item.file, item.medida, result.umbral, item.veredicto));
  }
  out.push('');
  out.push(`${result.ruidosas} de ${result.resto.length} pantallas salen FALLA: pasan el umbral de la vara en ${MEDIDAS_PARA_FALLA} medidas o más.`);
  if (result.unaSobre) out.push(`${result.unaSobre} pantallas PASA con una medida sobre el umbral (marcada con !): míralas igual.`);
  if (result.vacias) out.push(`${result.vacias} pantallas no muestran textos ni acciones: SKIP. ¿Es la página o la alternativa (?solo=) correcta?`);
  if (result.repetidas) out.push(`${result.repetidas} pasos repiten una pantalla de la vara y no se cuentan.`);
  if (result.sinMedida) out.push(`${result.sinMedida} pasos no traen medida de ruido y no se cuentan.`);
  out.push('Es una señal, no una compuerta: una FALLA se corrige o la acepta Ignacio, y pasar no hace buena una pantalla (protocolo 08).');
  return out.join('\n');
}

export function parseArgs(argv) {
  const out = { pages: [], pasos: null, todo: false, json: false, width: 360, height: 800, settleMs: 1500 };
  const integer = (flag, value) => {
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < 1) throw new Error(`${flag} necesita un número entero positivo`);
    return parsed;
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--pasos') out.pasos = argv[++i] ?? null;
    else if (arg === '--todo') out.todo = true;
    else if (arg === '--json') out.json = true;
    else if (arg === '--ancho') out.width = integer(arg, argv[++i]);
    else if (arg === '--alto') out.height = integer(arg, argv[++i]);
    else if (arg === '--espera') out.settleMs = integer(arg, argv[++i]);
    else if (arg.startsWith('--')) throw new Error(`Opción desconocida: ${arg}`);
    else out.pages.push(arg);
  }
  return out;
}

const USAGE = 'Uso: npm run design:noise -- <prototipo.html[?solo=A]|url> [...] | --pasos <pasos.json> [--todo] '
  + '[--ancho 360] [--alto 800] [--espera 1500] [--json]';

// Código de salida: 0 con PASA o FALLA (es una señal), 2 si algo pedido quedó sin medir (SKIP) y 1 si hubo un error.
// Un SKIP de una parte no se esconde detrás del resultado de la otra.
export function exitCode(result, skipped) {
  if (skipped || result.vara.length + result.resto.length === 0 || result.vacias > 0) return 2;
  return 0;
}

export async function main(argv, { measure, log = console.log, warn = console.error } = {}) {
  const args = parseArgs(argv);
  if (!args.pages.length && !args.pasos) {
    warn(USAGE);
    return 2;
  }
  const steps = [];
  if (args.pasos) {
    const walk = JSON.parse(fs.readFileSync(args.pasos, 'utf8'));
    if (!Array.isArray(walk)) throw new Error(`${args.pasos} no es una lista de pasos`);
    steps.push(...walk);
  }
  let skipped = null;
  if (args.pages.length) {
    const measureUrls = measure ?? (await import('./noise-page.mjs')).measureUrls;
    const measured = await measureUrls(args.pages, { width: args.width, height: args.height, settleMs: args.settleMs });
    if (measured.skip) {
      skipped = measured.skip;
      warn(`SKIP vara: ${measured.skip}. Sin navegador no se midieron ${args.pages.length} páginas, y un SKIP no cuenta como PASA (protocolo 08).`);
    } else {
      steps.push(...measured.steps);
    }
  }
  const result = compareSteps(steps);
  if (result.vara.length + result.resto.length === 0) warn('SKIP vara: ninguna pantalla trae medida de ruido.');
  log(args.json ? JSON.stringify({ ...result, skip: skipped }, null, 2) : formatReport(result, { todo: args.todo || args.pages.length > 0 }));
  return exitCode(result, skipped);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  // process.exit() right after fetch crashes libuv on Windows; let the event loop end instead.
  main(process.argv.slice(2)).then((code) => { process.exitCode = code; }, (error) => {
    console.error(`ERROR vara: ${error.message}`);
    process.exitCode = 1;
  });
}
