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

test('avisa al tocar prototipos e interfaz, ignora lo demás y no guarda estado (#216, m4)', () => {
  const root = tmpRoot();
  assert.ok(onEdit({ session_id: 's', tool_input: { file_path: path.join(root, 'docs/diseno/prototipo-x.html') } }, root));
  assert.ok(onEdit({ session_id: 's', tool_input: { file_path: 'product/app/src/ui/SettingsScreen.tsx' } }, root));
  assert.equal(onEdit({ session_id: 's', tool_input: { file_path: 'product/server/src/sync.ts' } }, root), null);
  assert.equal(fs.existsSync(path.join(root, '.claude', 'design-gate.json')), false);
});

test('reconoce palabras con acento y el vocabulario de 08 (#216, m3)', () => {
  for (const prompt of ['cambia el ícono de pedidos', 'el menú de catálogo', 'el subrayado del nombre', 'quita el lápiz', 'la hoja de pago', 'el título de ajustes']) {
    assert.ok(onPrompt({ prompt }), prompt);
  }
});

test('no se dispara con el pago con tarjeta ni con «se ve el error» (#216, m3)', () => {
  assert.equal(onPrompt({ prompt: 'registra el pago con tarjeta en el servidor' }), null);
  assert.equal(onPrompt({ prompt: 'en la CI se ve el error de sincronización' }), null);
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

test('un turno automático no dispara el aviso aunque cite palabras de diseño (auditoría del flujo)', () => {
  assert.equal(onPrompt({ prompt: '[SYSTEM NOTIFICATION - NOT USER INPUT]\n<task-notification>la pantalla y el botón</task-notification>' }), null);
  assert.equal(onPrompt({ prompt: '<task-notification>rediseño de la pantalla</task-notification>' }), null);
  assert.ok(onPrompt({ prompt: 'rediseña la pantalla que citó la tarea de fondo' }));
});
