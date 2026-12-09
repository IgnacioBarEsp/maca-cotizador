import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { onEdit, onPrompt, onStop } from './hooks.mjs';

const tmpRoot = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'design-gate-'));
  fs.mkdirSync(path.join(root, 'docs', 'diseno', 'capturas'), { recursive: true });
  fs.writeFileSync(path.join(root, 'docs', 'diseno', 'prototipo-x.html'), '<html></html>');
  return root;
};

test('recuerda el protocolo en un pedido de diseño, aunque sea pequeño', () => {
  assert.match(onPrompt({ prompt: 'mueve el botón un poco a la izquierda' }).hookSpecificOutput.additionalContext, /protocolo/);
  assert.match(onPrompt({ prompt: 'ahora la pantalla de clientes' }).hookSpecificOutput.additionalContext, /prueba en frío/);
  assert.match(onPrompt({ prompt: 'ahora la pantalla de clientes' }).hookSpecificOutput.additionalContext, /design:noise/);
});

test('no interrumpe un pedido que no toca nada visible', () => {
  assert.equal(onPrompt({ prompt: 'corre las pruebas del servidor y haz commit' }), null);
});

test('registra prototipos e interfaz, e ignora lo demás', () => {
  const root = tmpRoot();
  const prototype = onEdit({ session_id: 's', tool_input: { file_path: path.join(root, 'docs/diseno/prototipo-x.html') } }, root);
  assert.match(prototype.hookSpecificOutput.additionalContext, /la vara \(`npm run design:noise`\)/);
  const ui = onEdit({ session_id: 's', tool_input: { file_path: 'product/app/src/ui/SettingsScreen.tsx' } }, root);
  assert.match(ui.hookSpecificOutput.additionalContext, /prueba en frío y la vara/);
  assert.equal(onEdit({ session_id: 's', tool_input: { file_path: 'product/server/src/sync.ts' } }, root), null);
  const state = JSON.parse(fs.readFileSync(path.join(root, '.claude', 'design-gate.json'), 'utf8'));
  assert.deepEqual(Object.keys(state.s).sort(), ['docs/diseno/prototipo-x.html', 'product/app/src/ui/SettingsScreen.tsx']);
});

test('bloquea cerrar si el prototipo cambió después de su última prueba en frío', () => {
  const root = tmpRoot();
  onEdit({ session_id: 's', tool_input: { file_path: 'docs/diseno/prototipo-x.html' } }, root, Date.now() + 60_000);
  const out = onStop({ session_id: 's' }, root);
  assert.equal(out.decision, 'block');
  assert.match(out.reason, /prototipo-x\.html/);
});

test('deja cerrar si hay una prueba en frío más nueva que el cambio', () => {
  const root = tmpRoot();
  onEdit({ session_id: 's', tool_input: { file_path: 'docs/diseno/prototipo-x.html' } }, root, Date.now() - 60_000);
  fs.writeFileSync(path.join(root, 'docs', 'diseno', 'capturas', 'pantalla.png.frio.json'), '{}');
  assert.equal(onStop({ session_id: 's' }, root), null);
});

test('no entra en ciclo: si ya bloqueó en este turno, deja cerrar', () => {
  const root = tmpRoot();
  onEdit({ session_id: 's', tool_input: { file_path: 'docs/diseno/prototipo-x.html' } }, root, Date.now() + 60_000);
  assert.equal(onStop({ session_id: 's', stop_hook_active: true }, root), null);
});

test('otra sesión no hereda los cambios ajenos', () => {
  const root = tmpRoot();
  onEdit({ session_id: 'a', tool_input: { file_path: 'docs/diseno/prototipo-x.html' } }, root, Date.now() + 60_000);
  assert.equal(onStop({ session_id: 'b' }, root), null);
});
