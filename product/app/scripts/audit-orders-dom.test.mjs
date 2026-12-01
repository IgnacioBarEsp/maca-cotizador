import assert from 'node:assert/strict';
import { test } from 'node:test';
import { auditOrdersDom } from './audit-orders-dom.mjs';

const box = (left, right, top = 0, bottom = 50) => ({ left, right, top, bottom, height: bottom - top });

function scan({ wordRects = [box(145, 253, 10, 23)], suffix = box(260, 320),
  hiddenStack = false, focused = false, outlineColor, scrollTop = 0,
  scrollLeft = 0, blurred = false, tagName = 'TEXTAREA', selectionStart = 0, backgroundColor = 'rgb(255, 255, 255)' } = {}) {
  const visible = { closest: () => null, getClientRects: () => [box(20, 340)] };
  const field = { getAttribute: () => 'Importe recibido', getBoundingClientRect: () => box(24, 250), tagName, scrollTop, scrollLeft, selectionStart };
  const row = { ...visible, children: [field, { getBoundingClientRect: () => suffix }],
    contains: (node) => node === field, querySelector: () => field, getBoundingClientRect: () => box(20, 340) };
  const label = { firstChild: { nodeType: 3, textContent: 'Liquidado' }, textContent: 'Liquidado' };
  const stack = { ...visible, closest: () => hiddenStack ? {} : null, firstElementChild: label, getBoundingClientRect: () => box(130, 340) };
  return auditOrdersDom({
    documentElement: { clientWidth: 360 },
    querySelectorAll: (selector) => selector.includes('write-row') ? [row] : [stack],
    createRange: () => ({ setStart() {}, setEnd() {}, getClientRects: () => wordRects }),
    activeElement: focused ? field : null,
    elementFromPoint: () => field,
    defaultView: { getComputedStyle: (node) => node === field
      ? { outlineStyle: outlineColor ? 'auto' : 'none', outlineWidth: '0px', outlineColor }
      : { visibility: 'visible', borderTopColor: 'rgb(117, 91, 0)', borderTopWidth: '2px', backgroundColor } },
  }, { blurredField: blurred ? 'Importe recibido' : undefined });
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

test('omite las etiquetas de la agenda oculta al abrir una hoja', () => {
  assert.deepEqual(scan({ hiddenStack: true, wordRects: [] }), { viewport: 360, fields: 1, labels: 0, issues: [] });
});

test('comprueba el foco visible y registra contornos superpuestos o con contraste insuficiente', () => {
  assert.deepEqual(scan({ focused: true }).issues, []);
  const { issues } = scan({ focused: true, outlineColor: 'rgb(0, 0, 0)' });
  assert.match(issues[0].problem, /contorno/);
  assert.match(scan({ focused: true, backgroundColor: 'rgb(117, 91, 0)' }).issues[0].problem, /foco dorado/);
});

test('relee el inicio al salir de un campo largo sin aceptar scroll ni caret residuales', () => {
  assert.deepEqual(scan({ blurred: true, tagName: 'INPUT' }).issues, []);
  assert.match(scan({ blurred: true, scrollTop: 24 }).issues[0].problem, /al salir/);
  assert.match(scan({ blurred: true, tagName: 'INPUT', scrollLeft: 70, selectionStart: 39 }).issues[0].problem, /al salir/);
});
