// Arnés de diseño para Claude Code y Codex (#150, #216). Se llama desde los hooks locales de
// .claude/settings.local.json y .codex/hooks.json:
//   prompt  (UserPromptSubmit): si el pedido habla de algo visible, recuerda el sistema de diseño (08).
//   edit    (PostToolUse Write|Edit): registra los prototipos y archivos de interfaz tocados.
// Desde #216 nada bloquea: el modo stop se retiró y su entrada local ya no hace nada.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Sin «regla», «color», «fila» ni «ui» (#216): son palabras de cualquier pedido, no de diseño.
export const DESIGN_WORDS = /\b(diseñ\w*|pantalla\w*|prototip\w*|bot[oó]n\w*|layout|interfaz|ux|maquet\w*|tipograf\w*|animaci\w*|icono\w*|men[uú]|pesta[ñn]a\w*|deslizar|tarjeta\w*|landing|se ve|visual\w*|alinea\w*|cuadr[ií]cula|dorado|moño|listón)\b/i;
export const PROTOTYPE = /(^|[\\/])prototipo-[^\\/]*\.html$/i;
export const UI_CODE = /(^|[\\/])(product[\\/]app[\\/]src[\\/](ui|shell)[\\/].+|landing[\\/][^\\/]+\.(html|css|js))$/i;

export const GATE = [
  'SISTEMA DE DISEÑO (docs/residencia/ux/08-protocolo-de-diseno.md): este pedido toca algo visible de la app.',
  '0) ¿Se arregla con un dato o un nombre? Si no, el modelo mental de las floristas, con su fuente.',
  '1) Diez reglas y patrones con alcance: un patrón solo donde su tabla dice «Sí».',
  '2) Ronda 1 con 2 o 3 estructuras, capturas a 360 × 800 y las cuatro preguntas; Ignacio elige antes del código.',
  '3) Toda revisión adversarial de algo visible lleva sus dos mitades.',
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
    ? 'Tocaste un prototipo: antes de mostrarlo, captúralo a 360 × 800 y responde las cuatro preguntas del sistema de diseño (08).'
    : 'Tocaste interfaz del producto: debe venir de un diseño que eligió Ignacio; la evidencia del change lleva la fila «Revisión visual» (08).';
  return { hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: tip } };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const input = readStdin();
  const mode = process.argv[2];
  const out = mode === 'prompt' ? onPrompt(input) : mode === 'edit' ? onEdit(input, root) : null;
  if (out) process.stdout.write(JSON.stringify(out));
}
