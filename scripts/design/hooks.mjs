// Arnés de diseño para Claude Code (#150, protocolo 08). Se llama desde los hooks de
// .claude/settings.local.json:
//   prompt  (UserPromptSubmit): si el pedido habla de algo visible, recuerda el protocolo.
//   edit    (PostToolUse Write|Edit): registra los prototipos y archivos de interfaz tocados.
//   stop    (Stop): no deja cerrar el turno si un prototipo tocado no tiene prueba en frío
//           más nueva que su último cambio.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const DESIGN_WORDS = /\b(diseñ\w*|pantalla\w*|prototip\w*|bot[oó]n\w*|layout|interfaz|ui|ux|maquet\w*|tipograf\w*|color\w*|animaci\w*|icono\w*|men[uú]|pesta[ñn]a\w*|fila\w*|regla|deslizar|tarjeta\w*|landing|se ve|visual\w*|alinea\w*|cuadr[ií]cula|dorado|moño|listón)\b/i;
export const PROTOTYPE = /(^|[\\/])prototipo-[^\\/]*\.html$/i;
export const UI_CODE = /(^|[\\/])(product[\\/]app[\\/]src[\\/](ui|shell)[\\/].+|landing[\\/][^\\/]+\.(html|css|js))$/i;

export const GATE = [
  'ARNÉS DE DISEÑO (protocolo docs/residencia/ux/08-protocolo-de-diseno.md): este pedido toca algo visible.',
  'Aunque sea pequeño o llegue a mitad del chat, antes de programar o de mostrarlo:',
  '0) ¿se arregla corrigiendo un dato o un nombre? Luego el modelo mental de las floristas, con su fuente;',
  '1) una tarea por pantalla, 12 elementos como máximo, 0 líneas de ayuda; el título dice para qué sirve;',
'   la vara mide el ruido: `npm run design:noise -- <prototipo.html?solo=…|url>`; pasar su umbral en 2 medidas o más es FALLA (se corrige o la acepta Ignacio);',
  '2) prueba en frío y del primer vistazo, como señales y no compuertas: captura a 360 × 800 y `npm run design:cold-open -- <captura> "<propósito>" "<acción>" --orden "<lo importante>|<el control>|<la acción>"`;',
  '   la ve una florista del taller; en el primer vistazo la acción no va antes que lo importante; registra el veredicto real;',
  '   tamaños: los de la pantalla aprobada más parecida, sin inventar;',
  '3) patrones de la casa y un solo dorado con un gesto que ya existe, sin adornos nuevos;',
  '4) alternativas solo en la primera ronda (una es lo más simple de la casa) con una crítica externa; después, solo lo que pidió Ignacio; él elige antes del código;',
  '5) tabla de autoauditoría. Lo aprendido: docs/residencia/ux/09-aprendizajes-121.md. Toda revisión adversarial de algo visible lleva sus dos mitades.',
].join('\n');

export function readStdin() {
  try { return JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch { return {}; }
}

export function statePath(root) { return path.join(root, '.claude', 'design-gate.json'); }

export function loadState(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; }
}

export function onPrompt(input) {
  const prompt = String(input.prompt ?? '');
  if (!DESIGN_WORDS.test(prompt)) return null;
  return { hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: GATE } };
}

export function onEdit(input, root, now = Date.now()) {
  const file = String(input.tool_input?.file_path ?? input.tool_response?.filePath ?? '');
  const rel = path.isAbsolute(file) ? path.relative(root, file) : file;
  const isPrototype = PROTOTYPE.test(rel);
  if (!isPrototype && !UI_CODE.test(rel)) return null;
  const sf = statePath(root);
  const state = loadState(sf);
  const session = String(input.session_id ?? 'sin-sesion');
  state[session] ??= {};
  state[session][rel.split(path.sep).join('/')] = now;
  fs.mkdirSync(path.dirname(sf), { recursive: true });
  fs.writeFileSync(sf, `${JSON.stringify(state, null, 2)}\n`);
  const tip = isPrototype
    ? 'Tocaste un prototipo: antes de mostrarlo, captura a 360 × 800, corre la prueba en frío y la vara (`npm run design:noise`) y llena la tabla del paso 5 (protocolo 08).'
    : 'Tocaste interfaz del producto: debe venir de un diseño aprobado por Ignacio; la evidencia del change lleva la prueba en frío y la vara (protocolo 08).';
  return { hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: tip } };
}

function newestColdOpen(dir, depth = 2) {
  let newest = 0;
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return 0; }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isFile() && e.name.endsWith('.frio.json')) newest = Math.max(newest, fs.statSync(p).mtimeMs);
    else if (e.isDirectory() && depth > 0) newest = Math.max(newest, newestColdOpen(p, depth - 1));
  }
  return newest;
}

export function onStop(input, root) {
  if (input.stop_hook_active) return null; // ya se bloqueó una vez en este turno: no hacer un ciclo
  const state = loadState(statePath(root));
  const edits = state[String(input.session_id ?? 'sin-sesion')] ?? {};
  const missing = Object.entries(edits)
    .filter(([rel]) => PROTOTYPE.test(rel))
    .filter(([rel, at]) => newestColdOpen(path.dirname(path.join(root, rel))) < at)
    .map(([rel]) => rel);
  if (missing.length === 0) return null;
  return {
    decision: 'block',
    reason: `Arnés de diseño: ${missing.join(', ')} cambió después de su última prueba en frío. ` +
      'Captura la pantalla a 360 × 800 y corre `npm run design:cold-open -- <captura> "<propósito>" "<acción>"` ' +
      '(el registro .frio.json va junto a las capturas, en la carpeta del prototipo). Es una señal: si falla, ' +
      'corrige lo que de verdad confunde o muéstraselo a Ignacio con el veredicto real (protocolo 08, #154).',
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const input = readStdin();
  const mode = process.argv[2];
  const out = mode === 'prompt' ? onPrompt(input) : mode === 'edit' ? onEdit(input, root) : mode === 'stop' ? onStop(input, root) : null;
  if (out) process.stdout.write(JSON.stringify(out));
}
