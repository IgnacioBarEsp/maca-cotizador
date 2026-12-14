// Arnés de diseño para Claude Code y Codex (#150, #216). Se llama desde los hooks locales de
// .claude/settings.local.json y .codex/hooks.json:
//   prompt  (UserPromptSubmit): si el pedido habla de algo visible, recuerda el sistema de diseño (08).
//   edit    (PostToolUse Write|Edit): al tocar un prototipo o interfaz, recuerda qué pide 08 antes de mostrarlo.
// Desde #216 nada bloquea ni guarda estado: el modo stop se retiró y su entrada local ya no hace nada.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Sin «regla», «color», «fila» ni «ui» (#216): son palabras de cualquier pedido, no de diseño. Tampoco «tarjeta» ni
// «se ve», que llegan con el pago con tarjeta o con «se ve el error». Los bordes con \p{L} y la bandera u reconocen
// las letras con acento, que \b no ve (m3 de la revisión de #216).
export const DESIGN_WORDS = /(?<!\p{L})(diseñ\p{L}*|pantallas?|prototip\p{L}*|bot[oó]n(es)?|layout|interfaz|ux|maquet\p{L}*|tipograf\p{L}*|animaci\p{L}*|[ií]conos?|men[uú]s?|pesta[ñn]as?|deslizar|landing|visual\p{L}*|aline\p{L}*|cuadr[ií]cula|dorado|moño|listón|subrayad\p{L}*|l[aá]piz|hojas?|globos?|cinta|letras?|t[ií]tulos?)(?!\p{L})/iu;
export const PROTOTYPE = /(^|[\\/])prototipo-[^\\/]*\.html$/i;
export const UI_CODE = /(^|[\\/])(product[\\/]app[\\/]src[\\/](ui|shell)[\\/].+|landing[\\/][^\\/]+\.(html|css|js))$/i;

export const GATE = [
  'SISTEMA DE DISEÑO (docs/residencia/ux/08-protocolo-de-diseno.md): este pedido toca algo visible de la app.',
  '0) ¿Se arregla con un dato o un nombre? Si no, el modelo mental de las floristas, con su fuente.',
  '1) Las diez reglas son el punto de partida, no un techo: gana la mejor variante, con investigación y críticas externas; si rompe una regla, se anota cuál y por qué.',
  '2) Ronda 1 con 2 o 3 estructuras, capturas a 360 × 800 y las cuatro preguntas; se elige antes del código (por delegación o Ignacio) y queda en la galería 11 con su P-NN.',
  '3) Toda revisión adversarial de algo visible lleva sus dos mitades.',
].join('\n');

export function readStdin() {
  try { return JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch { return {}; }
}

// Los turnos automáticos (fin de una tarea de fondo, aviso de otra sesión o de la CI) no son pedidos de Ignacio:
// citan texto ajeno y disparaban el aviso sin que nadie pidiera diseño (auditoría del flujo, 14 dic).
export const AUTOMATED = /^\s*(\[SYSTEM NOTIFICATION|<task-notification>|<side-sessions-event>|<ci-monitor-event>)/;

export function onPrompt(input) {
  const prompt = String(input.prompt ?? '');
  if (AUTOMATED.test(prompt) || !DESIGN_WORDS.test(prompt)) return null;
  return { hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: GATE } };
}

export function onEdit(input, root) {
  const file = String(input.tool_input?.file_path ?? input.tool_response?.filePath ?? '');
  const rel = path.isAbsolute(file) ? path.relative(root, file) : file;
  const isPrototype = PROTOTYPE.test(rel);
  if (!isPrototype && !UI_CODE.test(rel)) return null;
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
