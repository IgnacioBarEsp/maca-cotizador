import assert from 'node:assert/strict';
import { test } from 'node:test';
import { auditOrdersDom } from './audit-orders-dom.mjs';

const box = (left, right, top = 0, bottom = 50) => ({ left, right, top, bottom, height: bottom - top });

function scan({ wordRects = [box(145, 253, 10, 23)], suffix = box(260, 320) } = {}) {
  const field = { getAttribute: () => 'Importe recibido', getBoundingClientRect: () => box(24, 250) };
  const row = { children: [field, { getBoundingClientRect: () => suffix }], querySelector: () => field, getBoundingClientRect: () => box(20, 340) };
  const label = { firstChild: { nodeType: 3, textContent: 'Liquidado' }, textContent: 'Liquidado' };
  const stack = { firstElementChild: label, getBoundingClientRect: () => box(130, 340) };
  return auditOrdersDom({
    documentElement: { clientWidth: 360 },
    querySelectorAll: (selector) => selector.includes('write-row') ? [row] : [stack],
    createRange: () => ({ setStart() {}, setEnd() {}, getClientRects: () => wordRects }),
  });
}

test('contiene el sufijo en su fila y permite acomodar una palabra completa', () => {
  assert.deepEqual(scan(), { viewport: 360, fields: 1, labels: 1, issues: [] });
});

test('falla si el sufijo sale de la fila aunque permanezca dentro del viewport', () => {
  assert.match(scan({ suffix: box(285, 351) }).issues[0].problem, /fuera de su fila/);
});

test('falla si una palabra ocupa dos rectángulos o cruza el borde del panel', () => {
  assert.match(scan({ wordRects: [box(145, 245, 10, 23), box(145, 158, 24, 38)] }).issues[0].problem, /palabra partida o recortada/);
  assert.match(scan({ wordRects: [box(200, 351, 10, 23)] }).issues[0].problem, /palabra partida o recortada/);
});
