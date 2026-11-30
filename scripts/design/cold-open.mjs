// Prueba en frío (#150, protocolo 08): un modelo de visión local que nunca vio el diseño mira solo la
// captura y dice para qué sirve la pantalla y qué hace su acción principal. Un segundo paso compara esa
// respuesta con el propósito esperado. Sin servidor local el resultado es SKIP, nunca PASS.
//
// Uso: npm run design:cold-open -- <captura.png> "<propósito esperado>" ["<acción principal esperada>"]
//      [--model google/gemma-4-12b-qat] [--url http://127.0.0.1:1234] [--context "<pantalla anterior>"]
//      [--ask "<texto de un control>"]: además pregunta qué cree que pasa al tocar ese control
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const NEWCOMER_PROMPT = [
  'Eres florista en un taller pequeño de México. Nunca has visto esta aplicación ni te explicaron nada.',
  'Solo ves esta pantalla del teléfono. Responde en español y solo con JSON, sin texto alrededor:',
  '{"proposito": "en una frase, para qué sirve esta pantalla",',
  ' "accion_principal": "qué crees que pasa si tocas la acción o el botón principal",',
  ' "dudas": ["cada cosa que no entiendes; vacío si todo se entiende"]}',
].join('\n');

export const JUDGE_PROMPT = [
  'Comparas lo que entendió una persona nueva con lo que la pantalla debía comunicar.',
  'PASA solo si su propósito coincide en lo esencial con el esperado y, si hay acción esperada, también la acción.',
  'Las dudas sobre detalles menores no hacen fallar; una duda sobre para qué sirve la pantalla, sí.',
  'Responde solo con JSON: {"veredicto": "PASA" | "FALLA", "motivo": "una frase"}',
].join('\n');

export function parseArgs(argv) {
  const out = { positional: [], model: 'google/gemma-4-12b-qat', url: 'http://127.0.0.1:1234', context: '', ask: '' };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--model') out.model = argv[++i];
    else if (a === '--url') out.url = argv[++i];
    else if (a === '--context') out.context = argv[++i];
    else if (a === '--ask') out.ask = argv[++i];
    else out.positional.push(a);
  }
  const [image, purpose, action = ''] = out.positional;
  return { image, purpose, action, model: out.model, url: out.url.replace(/\/$/, ''), context: out.context, ask: out.ask };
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
    body: JSON.stringify({ model, messages, temperature: 0, max_tokens: 3000 }),
  });
  if (!res.ok) throw new Error(`El servidor respondió ${res.status}`);
  const body = await res.json();
  return body.choices?.[0]?.message?.content ?? '';
}

export async function coldOpen({ image, purpose, action, model, url, context, ask = '' }, send = chat) {
  const bytes = fs.readFileSync(image);
  const dataUrl = `data:image/${path.extname(image).slice(1) || 'png'};base64,${bytes.toString('base64')}`;
  let intro = context ? `${NEWCOMER_PROMPT}\nLlegaste aquí desde otra pantalla: ${context}` : NEWCOMER_PROMPT;
  if (ask) intro += `\nAgrega al JSON la clave "al_tocar": qué crees que pasa si tocas «${ask}».`;
  const expectedKey = ask ? `al_tocar «${ask}»` : 'accion_principal';
  const seen = extractJson(await send(url, model, [
    { role: 'user', content: [{ type: 'text', text: intro }, { type: 'image_url', image_url: { url: dataUrl } }] },
  ]));
  const judged = extractJson(await send(url, model, [
    { role: 'system', content: JUDGE_PROMPT },
    { role: 'user', content: JSON.stringify({ esperado: { proposito: purpose, [expectedKey]: action || null }, entendio: seen }) },
  ]));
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
    const out = `${args.image}.frio.json`;
    fs.writeFileSync(out, `${JSON.stringify(result, null, 2)}\n`);
    console.log(`${result.veredicto} prueba en frío: ${result.captura}`);
    console.log(`  Entendió: ${result.entendio.proposito}`);
    console.log(`  Acción:   ${result.entendio.accion_principal}`);
    if (result.entendio.al_tocar) console.log(`  Al tocar «${args.ask}»: ${result.entendio.al_tocar}`);
    if (result.entendio.dudas?.length) console.log(`  Dudas:    ${result.entendio.dudas.join(' | ')}`);
    console.log(`  Motivo:   ${result.motivo}`);
    console.log(`  Registro: ${out}`);
    // process.exit() right after fetch crashes libuv on Windows; let the event loop end instead.
    process.exitCode = result.veredicto === 'PASA' ? 0 : 1;
  } catch (error) {
    console.error(`SKIP prueba en frío: ${error.message}. Un SKIP no cuenta como PASA (protocolo 08).`);
    process.exitCode = 2;
  }
}
