// Prueba en frío (#150, protocolo 08): un modelo de visión local que nunca vio el diseño mira solo la
// captura y dice para qué sirve la pantalla y qué hace su acción principal. Un segundo paso compara esa
// respuesta con el propósito esperado. Sin servidor local el resultado es SKIP, nunca PASS.
//
// Uso: npm run design:cold-open -- <captura.png> "<propósito esperado>" ["<acción principal esperada>"]
//      [--model google/gemma-4-12b-qat] [--url http://127.0.0.1:1234] [--context "<pantalla anterior>"]
//      [--ask "<texto de un control>"]: además pregunta qué cree que pasa al tocar ese control
//      [--orden "<lo importante>|<el control>|<la acción>"]: prueba del primer vistazo. Desenfoca la
//      captura (como entrecerrar los ojos) y pide las 3 zonas que atrapan primero la mirada. Un juez
//      clasifica cada zona y el código decide: FALLA si la acción se ve antes que lo importante o si lo
//      importante no aparece. El título o la foto primero, o una acción tranquila fuera de las tres, PASA
//      (aprendizajes de #121, #154). Necesita Edge (EDGE_PATH).
// Las pruebas son señales, no compuertas: el modelo cambia de respuesta entre corridas (protocolo 08).
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Quien mira es una florista del taller, no una desconocida: así no se agrega texto para dudas que ella no
// tiene (aprendizajes de #121).
export const SHOP_CONTEXT = [
  'Eres florista en un taller pequeño de México y usas esta aplicación para cotizar ramos.',
  'Conoces tu oficio y tu hoja de Excel: cada precio es tu costo multiplicado por un factor (por ejemplo × 2.6),',
  'y nombras tus precios por porcentaje («Al 100 %»). Conoces las pestañas de la app: Cotizar, Pedidos,',
  'Clientes, Catálogo y Ajustes. Pero nunca habías visto esta pantalla y nadie te la explicó.',
].join('\n');

export const NEWCOMER_PROMPT = [
  SHOP_CONTEXT,
  'Solo ves esta pantalla del teléfono. Responde en español y solo con JSON, sin texto alrededor:',
  '{"proposito": "en una frase, para qué sirve esta pantalla",',
  ' "accion_principal": "qué crees que pasa si tocas la acción o el botón principal",',
  ' "dudas": ["cada cosa que no entiendes aun conociendo tu taller; vacío si todo se entiende"]}',
].join('\n');

export const JUDGE_PROMPT = [
  'Comparas lo que entendió una persona nueva con lo que la pantalla debía comunicar.',
  'PASA solo si su propósito coincide en lo esencial con el esperado y, si hay acción esperada, también la acción.',
  'Las dudas sobre detalles menores, o las que una florista resuelve con su oficio, no hacen fallar;',
  'una duda sobre para qué sirve la pantalla, sí.',
  'Responde solo con JSON: {"veredicto": "PASA" | "FALLA", "motivo": "una frase"}',
].join('\n');

export const GLANCE_PROMPT = [
  'Esta captura de un teléfono está desenfocada a propósito: no intentes leer el texto.',
  'Como si la vieras medio segundo, di qué 3 zonas atrapan primero tu mirada, en orden,',
  'describiendo cada una por su forma, tamaño, color y posición (por ejemplo «el número grande al centro»).',
  'Responde solo con JSON: {"orden": ["primera", "segunda", "tercera"]}',
].join('\n');

export const GLANCE_JUDGE_PROMPT = [
  'Una persona miró una pantalla desenfocada y describió las zonas que vio, en orden ("miro").',
  'El diseño enumera sus elementos ("esperado"), numerados desde 1. Para cada zona de "miro", di el número',
  'del elemento esperado que describe, o 0 si no corresponde a ninguno (por ejemplo, el título o una foto).',
  'Responde solo con JSON, con un número por zona: {"zonas": [n, n, n], "motivo": "una frase"}',
].join('\n');

// El veredicto lo calcula el código, no el modelo. Lo importante es el 1.º esperado y la acción, el último.
export function glanceVerdict(zones, expectedCount) {
  const seen = (Array.isArray(zones) ? zones : []).map(Number);
  const important = seen.indexOf(1);
  const action = expectedCount > 1 ? seen.indexOf(expectedCount) : -1;
  if (action !== -1 && (important === -1 || action < important)) {
    return { veredicto: 'FALLA', motivo: 'La acción se ve antes que lo importante.' };
  }
  return { veredicto: 'PASA', motivo: action === -1 ? 'La acción no aparece entre las primeras zonas.' : 'Lo importante se ve antes que la acción.' };
}

export function parseArgs(argv) {
  const out = { positional: [], model: 'google/gemma-4-12b-qat', url: 'http://127.0.0.1:1234', context: '', ask: '', order: '' };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--model') out.model = argv[++i];
    else if (a === '--url') out.url = argv[++i];
    else if (a === '--context') out.context = argv[++i];
    else if (a === '--ask') out.ask = argv[++i];
    else if (a === '--orden') out.order = argv[++i];
    else out.positional.push(a);
  }
  const [image, purpose, action = ''] = out.positional;
  const order = out.order ? out.order.split('|').map((s) => s.trim()).filter(Boolean) : [];
  return { image, purpose, action, model: out.model, url: out.url.replace(/\/$/, ''), context: out.context, ask: out.ask, order };
}

export function pngSize(bytes) {
  if (bytes.length < 24 || bytes.readUInt32BE(12) !== 0x49484452) throw new Error('La captura no es un PNG válido');
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

const EDGE_CANDIDATES = [
  process.env.EDGE_PATH,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/microsoft-edge',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
].filter(Boolean);

// Desenfoca la captura con Edge sin interfaz: 6 px, el valor habitual de la prueba de entrecerrar los ojos.
export function blurImage(image, radius = 6) {
  const edge = EDGE_CANDIDATES.find((p) => fs.existsSync(p));
  if (!edge) throw new Error('No encontré Edge para desenfocar la captura (EDGE_PATH)');
  const bytes = fs.readFileSync(image);
  const { width, height } = pngSize(bytes);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vistazo-'));
  fs.copyFileSync(image, path.join(dir, 'captura.png'));
  fs.writeFileSync(path.join(dir, 'vistazo.html'),
    `<!doctype html><body style="margin:0;overflow:hidden;background:#fff"><img src="captura.png" style="display:block;width:${width}px;height:${height}px;filter:blur(${radius}px)"></body>`);
  const out = path.join(dir, 'desenfocada.png');
  const run = spawnSync(edge, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--window-size=${width},${height}`,
    '--virtual-time-budget=1500', `--user-data-dir=${path.join(dir, 'perfil')}`, `--screenshot=${out}`,
    pathToFileURL(path.join(dir, 'vistazo.html')).href], { encoding: 'utf8', windowsHide: true, timeout: 60_000 });
  if (!fs.existsSync(out)) throw new Error(`Edge no produjo la captura desenfocada: ${(run.stderr || '').trim().slice(0, 160)}`);
  return out;
}

export function extractJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('La respuesta no trae JSON');
  return JSON.parse(text.slice(start, end + 1));
}

async function chat(url, model, messages) {
  const res = await fetch(`${url}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    // El modelo razona antes de responder: con 3000 tokens a veces no llegaba al JSON (SKIP).
    body: JSON.stringify({ model, messages, temperature: 0, max_tokens: 8000 }),
  });
  if (!res.ok) throw new Error(`El servidor respondió ${res.status}`);
  const body = await res.json();
  return body.choices?.[0]?.message?.content ?? '';
}

// Una respuesta sin JSON se reintenta una vez antes de rendirse (SKIP).
export async function askJson(send, url, model, messages) {
  try { return extractJson(await send(url, model, messages)); } catch { return extractJson(await send(url, model, messages)); }
}

export async function firstGlance({ image, order, model, url }, send = chat, blur = blurImage) {
  const blurred = blur(image);
  const dataUrl = `data:image/png;base64,${fs.readFileSync(blurred).toString('base64')}`;
  const seen = await askJson(send, url, model, [
    { role: 'user', content: [{ type: 'text', text: GLANCE_PROMPT }, { type: 'image_url', image_url: { url: dataUrl } }] },
  ]);
  const miro = seen.orden ?? [];
  const judged = await askJson(send, url, model, [
    { role: 'system', content: GLANCE_JUDGE_PROMPT },
    { role: 'user', content: JSON.stringify({ esperado: order.map((e, i) => `${i + 1}. ${e}`), miro }) },
  ]);
  if (!Array.isArray(miro) || miro.length === 0 || !Array.isArray(judged.zonas) || judged.zonas.length !== miro.length) {
    throw new Error('La prueba del primer vistazo no trae una clasificación por zona observada');
  }
  return { esperado: order, miro, zonas: judged.zonas, ...glanceVerdict(judged.zonas, order.length) };
}

export async function coldOpen({ image, purpose, action, model, url, context, ask = '' }, send = chat) {
  const bytes = fs.readFileSync(image);
  const dataUrl = `data:image/${path.extname(image).slice(1) || 'png'};base64,${bytes.toString('base64')}`;
  let intro = context ? `${NEWCOMER_PROMPT}\nLlegaste aquí desde otra pantalla: ${context}` : NEWCOMER_PROMPT;
  if (ask) intro += `\nAgrega al JSON la clave "al_tocar": qué crees que pasa si tocas «${ask}».`;
  const expectedKey = ask ? `al_tocar «${ask}»` : 'accion_principal';
  const seen = await askJson(send, url, model, [
    { role: 'user', content: [{ type: 'text', text: intro }, { type: 'image_url', image_url: { url: dataUrl } }] },
  ]);
  const judged = await askJson(send, url, model, [
    { role: 'system', content: JUDGE_PROMPT },
    { role: 'user', content: JSON.stringify({ esperado: { proposito: purpose, [expectedKey]: action || null }, entendio: seen }) },
  ]);
  const verdict = judged.veredicto === 'PASA' ? 'PASA' : 'FALLA';
  return {
    captura: path.basename(image),
    sha256: createHash('sha256').update(bytes).digest('hex'),
    modelo: model,
    fecha: new Date().toISOString(),
    esperado: { proposito: purpose, accion_principal: action || null },
    contexto: context || null,
    pregunta: ask || null,
    entendio: seen,
    veredicto: verdict,
    motivo: judged.motivo ?? '',
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const args = parseArgs(process.argv.slice(2));
  if (!args.image || !args.purpose || !fs.existsSync(args.image)) {
    console.error('Uso: npm run design:cold-open -- <captura.png> "<propósito esperado>" ["<acción principal>"]');
    process.exit(2);
  }
  try {
    const result = await coldOpen(args);
    if (args.order.length) {
      result.primer_vistazo = await firstGlance(args);
    }
    const out = `${args.image}.frio.json`;
    fs.writeFileSync(out, `${JSON.stringify(result, null, 2)}\n`);
    console.log(`${result.veredicto} prueba en frío: ${result.captura}`);
    if (result.primer_vistazo) {
      const g = result.primer_vistazo;
      console.log(`  Primer vistazo (${g.veredicto}): ${g.miro.join(' → ')}`);
      console.log(`  Se buscaba:   ${g.esperado.join(' → ')}`);
    }
    console.log(`  Entendió: ${result.entendio.proposito}`);
    console.log(`  Acción:   ${result.entendio.accion_principal}`);
    if (result.entendio.al_tocar) console.log(`  Al tocar «${args.ask}»: ${result.entendio.al_tocar}`);
    if (result.entendio.dudas?.length) console.log(`  Dudas:    ${result.entendio.dudas.join(' | ')}`);
    console.log(`  Motivo:   ${result.motivo}`);
    console.log(`  Registro: ${out}`);
    // process.exit() right after fetch crashes libuv on Windows; let the event loop end instead.
    process.exitCode = result.veredicto === 'PASA' && (!result.primer_vistazo || result.primer_vistazo.veredicto === 'PASA') ? 0 : 1;
  } catch (error) {
    console.error(`SKIP prueba en frío: ${error.message}. Un SKIP no cuenta como PASA (protocolo 08).`);
    process.exitCode = 2;
  }
}
