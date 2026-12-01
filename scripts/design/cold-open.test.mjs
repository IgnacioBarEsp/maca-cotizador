import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { askJson, coldOpen, extractJson, firstGlance, glanceVerdict, NEWCOMER_PROMPT, parseArgs } from './cold-open.mjs';

const png = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cold-open-'));
  const file = path.join(dir, 'pantalla.png');
  fs.writeFileSync(file, Buffer.from('89504e470d0a1a0a', 'hex'));
  return file;
};

const fake = (seen, verdict) => {
  const calls = [];
  const send = async (_url, _model, messages) => {
    calls.push(messages);
    return calls.length === 1 ? `Claro: ${JSON.stringify(seen)}` : JSON.stringify(verdict);
  };
  return { send, calls };
};

test('lee la captura, el propósito, la acción y las opciones', () => {
  const a = parseArgs(['p.png', 'Calcular un precio', 'Agrega el precio', '--model', 'm', '--url', 'http://x:1/', '--context', 'La lista']);
  assert.deepEqual(a, { image: 'p.png', purpose: 'Calcular un precio', action: 'Agrega el precio', model: 'm', url: 'http://x:1', context: 'La lista', ask: '', order: [] });
  assert.equal(parseArgs(['p.png', 'x', '--ask', 'Calcular un porcentaje']).ask, 'Calcular un porcentaje');
});

test('extrae el JSON aunque el modelo agregue texto alrededor', () => {
  assert.deepEqual(extractJson('Respuesta: {"a": 1} listo'), { a: 1 });
  assert.throws(() => extractJson('sin json'), /no trae JSON/);
});

test('la florista nueva solo ve la imagen; el juez ve lo esperado', async () => {
  const { send, calls } = fake({ proposito: 'saber qué factor ponerle a un porcentaje', accion_principal: 'agrega el precio', dudas: [] }, { veredicto: 'PASA', motivo: 'coincide' });
  const r = await coldOpen({ image: png(), purpose: 'Calcular el factor de un porcentaje', action: 'Agregar el precio', model: 'm', url: 'u' }, send);
  assert.equal(r.veredicto, 'PASA');
  const first = JSON.stringify(calls[0]);
  assert.ok(first.includes('image_url'));
  assert.ok(!first.includes('Calcular el factor de un porcentaje'), 'la primera llamada no debe ver el propósito esperado');
  assert.ok(JSON.stringify(calls[1]).includes('Calcular el factor de un porcentaje'));
  assert.match(r.sha256, /^[0-9a-f]{64}$/);
});

test('cualquier veredicto distinto de PASA cuenta como FALLA', async () => {
  const { send } = fake({ proposito: 'no sé', accion_principal: '', dudas: ['para qué sirve'] }, { veredicto: 'quizá', motivo: 'ambiguo' });
  const r = await coldOpen({ image: png(), purpose: 'x', action: '', model: 'm', url: 'u' }, send);
  assert.equal(r.veredicto, 'FALLA');
});

test('lee el orden esperado del primer vistazo', () => {
  assert.deepEqual(parseArgs(['p.png', 'x', '--orden', 'el número grande | la regla | el botón']).order, ['el número grande', 'la regla', 'el botón']);
  assert.deepEqual(parseArgs(['p.png', 'x']).order, []);
});

test('el primer vistazo mira la captura desenfocada y el juez compara el orden', async () => {
  const blurred = png();
  const calls = [];
  const send = async (_u, _m, messages) => { calls.push(messages); return calls.length === 1 ? '{"orden":["número grande","línea dorada","botón oscuro"]}' : '{"zonas":[1,0,3],"motivo":"ok"}'; };
  const r = await firstGlance({ image: png(), order: ['número grande', 'regla', 'botón'], model: 'm', url: 'u' }, send, () => blurred);
  assert.equal(r.veredicto, 'PASA');
  assert.deepEqual(r.miro, ['número grande', 'línea dorada', 'botón oscuro']);
  assert.ok(!JSON.stringify(calls[0]).includes('regla'), 'la mirada no debe ver el orden esperado');
});

test('un primer vistazo sin zonas clasificadas cuenta como FALLA', async () => {
  const send = async (_u, _m, messages) => messages.length === 1 ? '{"orden":["la foto"]}' : '{"veredicto":"PASA"}';
  const r = await firstGlance({ image: png(), order: ['número', 'botón'], model: 'm', url: 'u' }, send, () => png());
  assert.equal(r.veredicto, 'FALLA', 'el veredicto lo calcula el código, no el modelo');
});

test('el título o la foto primero no hacen fallar; la acción antes que lo importante, sí (#154)', () => {
  assert.equal(glanceVerdict([0, 1, 3], 3).veredicto, 'PASA', 'el título primero, como en Ajustes');
  assert.equal(glanceVerdict([0, 0, 1], 3).veredicto, 'PASA', 'una acción tranquila, como el «+», puede quedar fuera');
  assert.equal(glanceVerdict([3, 1, 0], 3).veredicto, 'FALLA', 'el botón oscuro le gana a la respuesta (H1)');
  assert.equal(glanceVerdict([0, 0, 3], 3).veredicto, 'FALLA', 'lo importante no se ve');
  assert.equal(glanceVerdict(undefined, 3).veredicto, 'FALLA');
});

test('quien mira es una florista del taller, no una desconocida (#154)', () => {
  assert.match(NEWCOMER_PROMPT, /Excel/);
  assert.match(NEWCOMER_PROMPT, /nunca habías visto esta pantalla/);
  assert.doesNotMatch(NEWCOMER_PROMPT, /Nunca has visto esta aplicación/);
});

test('una respuesta sin JSON se reintenta una vez y después falla', async () => {
  let n = 0;
  assert.deepEqual(await askJson(async () => (++n === 1 ? 'pensando…' : '{"ok":true}'), 'u', 'm', []), { ok: true });
  assert.equal(n, 2);
  await assert.rejects(askJson(async () => 'nada', 'u', 'm', []), /no trae JSON/);
});
