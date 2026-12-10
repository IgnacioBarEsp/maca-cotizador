import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import * as hooks from './hooks.mjs';
import { GATE, onEdit, onPrompt } from './hooks.mjs';

const tmpRoot = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'design-gate-'));
  fs.mkdirSync(path.join(root, 'docs', 'diseno'), { recursive: true });
  fs.writeFileSync(path.join(root, 'docs', 'diseno', 'prototipo-x.html'), '<html></html>');
  return root;
};

test('recuerda el sistema de diseño en un pedido visible, aunque sea pequeño', () => {
  assert.match(onPrompt({ prompt: 'mueve el botón un poco a la izquierda' }).hookSpecificOutput.additionalContext, /08-protocolo-de-diseno/);
  assert.match(onPrompt({ prompt: 'ahora la pantalla de clientes' }).hookSpecificOutput.additionalContext, /cuatro preguntas/);
});

test('no interrumpe un pedido que no toca nada visible', () => {
  assert.equal(onPrompt({ prompt: 'corre las pruebas del servidor y haz commit' }), null);
});

test('un pedido sobre las reglas del repositorio no dispara el aviso (#216)', () => {
  assert.equal(onPrompt({ prompt: 'audita las reglas del repositorio y la regla de la fila de colores en la UI de la CI' }), null);
});

test('el aviso tiene 5 líneas o menos y ya no exige la prueba en frío (#216)', () => {
  assert.ok(GATE.split('\n').length <= 5);
  assert.doesNotMatch(GATE, /prueba en fr[ií]o|cold-open/);
});

test('registra prototipos e interfaz, e ignora lo demás', () => {
  const root = tmpRoot();
  assert.ok(onEdit({ session_id: 's', tool_input: { file_path: path.join(root, 'docs/diseno/prototipo-x.html') } }, root));
  assert.ok(onEdit({ session_id: 's', tool_input: { file_path: 'product/app/src/ui/SettingsScreen.tsx' } }, root));
  assert.equal(onEdit({ session_id: 's', tool_input: { file_path: 'product/server/src/sync.ts' } }, root), null);
  const state = JSON.parse(fs.readFileSync(path.join(root, '.claude', 'design-gate.json'), 'utf8'));
  assert.deepEqual(Object.keys(state.s).sort(), ['docs/diseno/prototipo-x.html', 'product/app/src/ui/SettingsScreen.tsx']);
});

test('el aviso de un prototipo pide las cuatro preguntas, no la prueba en frío (#216)', () => {
  const root = tmpRoot();
  const tip = onEdit({ session_id: 's', tool_input: { file_path: 'docs/diseno/prototipo-x.html' } }, root).hookSpecificOutput.additionalContext;
  assert.match(tip, /cuatro preguntas/);
  assert.doesNotMatch(tip, /prueba en fr[ií]o/);
});

test('ningún modo bloquea el turno: el modo stop se retiró (#216)', () => {
  assert.equal(hooks.onStop, undefined);
  assert.doesNotMatch(fs.readFileSync(new URL('./hooks.mjs', import.meta.url), 'utf8'), /decision:\s*'block'/);
});
