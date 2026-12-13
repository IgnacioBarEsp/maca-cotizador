// Pruebas de los modos de «Gíralo en 3D» (L-05): node --test landing/qa-vitrina-modos.mjs
// No abre navegador: prueba la elección de ramo y sello de vitrina-modos.js y que ramos.json traiga una llave válida.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const modos = require(path.join(aqui, 'vitrina-modos.js'));

const RAMOS = [
  { id: 'lyla', vitrina: true }, { id: 'alexia' }, { id: 'yudith' }, { id: 'favorito' }, { id: 'dany' }
];
// 13 dic 2026, 12:00 en Zamora (UTC−6) = 18:00 UTC.
const MEDIODIA = new Date('2026-12-13T18:00:00Z');

test('sin llave: igual que hoy (el ramo con vitrina: true, sin flechas ni sello)', () => {
  for (const config of [undefined, null, {}, [], 'x']) {
    const r = modos.resolver(config, RAMOS, MEDIODIA);
    assert.deepEqual(r, { destacado: 'fijo', navegacion: 'solo', destacadoId: 'lyla', sello: '', origen: 'exhibicion' });
  }
});

test('la llave de fábrica de ramos.json no cambia la vitrina de hoy', async () => {
  const datos = JSON.parse(await readFile(path.join(aqui, 'ramos.json'), 'utf8'));
  const conVitrina = datos.ramos.filter(r => r.habilitado !== false);
  const r = modos.resolver(datos.vitrina3d, conVitrina, MEDIODIA);
  assert.equal(r.navegacion, 'solo');
  assert.equal(r.sello, '');
  assert.equal(r.destacadoId, (conVitrina.find(x => x.vitrina === true) || conVitrina[0]).id);
});

test('ramos.json: la llave vitrina3d usa valores conocidos e ids que existen', async () => {
  const datos = JSON.parse(await readFile(path.join(aqui, 'ramos.json'), 'utf8'));
  const v = datos.vitrina3d;
  assert.ok(v && typeof v === 'object', 'falta "vitrina3d"');
  assert.ok(['fijo', ...Object.keys(modos.PERIODOS)].includes(v.destacado), `destacado desconocido: ${v.destacado}`);
  assert.ok(modos.NAVEGACIONES.includes(v.navegacion), `navegacion desconocida: ${v.navegacion}`);
  assert.ok(v.sello === '' || v.sello in modos.SELLOS, `sello desconocido: ${v.sello}`);
  const ids = new Set(datos.ramos.filter(r => r.habilitado !== false).map(r => r.id));
  if (v.ramo) assert.ok(ids.has(v.ramo), `"ramo" no existe o está apagado: ${v.ramo}`);
  for (const id of v.rotacion || []) assert.ok(ids.has(id), `"rotacion" trae un ramo que no existe o está apagado: ${id}`);
});

test('fijo con ramo elegido y sello', () => {
  const r = modos.resolver({ ramo: 'yudith', sello: 'te-recomendamos' }, RAMOS, MEDIODIA);
  assert.equal(r.destacadoId, 'yudith');
  assert.equal(r.sello, 'Te recomendamos');
  assert.equal(r.origen, 'elegido');
});

test('un ramo elegido que no existe o está apagado cae en el de exhibición', () => {
  const r = modos.resolver({ ramo: 'no-existe', sello: 'favorito-de-la-casa' }, RAMOS, MEDIODIA);
  assert.equal(r.destacadoId, 'lyla');
  assert.equal(r.sello, 'El favorito de la casa');
});

test('sellos: solo los de la lista cerrada', () => {
  for (const sello of ['<b>hola</b>', 'Te recomendamos', 'TE-RECOMENDAMOS ']) {
    const r = modos.resolver({ sello }, RAMOS, MEDIODIA);
    assert.equal(r.sello, sello.trim().toLowerCase() === 'te-recomendamos' ? 'Te recomendamos' : '');
  }
});

test('ramo del día: cambia a medianoche de Zamora, no a la de UTC', () => {
  const config = { destacado: 'dia' };
  const antes = modos.resolver(config, RAMOS, new Date('2026-12-14T05:59:00Z')); // 13 dic 23:59 en Zamora
  const mismoDia = modos.resolver(config, RAMOS, new Date('2026-12-13T06:00:00Z')); // 13 dic 00:00 en Zamora
  const despues = modos.resolver(config, RAMOS, new Date('2026-12-14T06:00:00Z')); // 14 dic 00:00 en Zamora
  assert.equal(antes.destacadoId, mismoDia.destacadoId);
  assert.notEqual(antes.destacadoId, despues.destacadoId);
  assert.equal(antes.sello, 'Ramo del día');
  assert.equal(antes.origen, 'rotacion');
});

test('la rotación recorre todos los ramos, uno por periodo, en orden', () => {
  const vistos = [];
  for (let i = 0; i < RAMOS.length; i++) {
    const dia = new Date(Date.UTC(2026, 11, 13 + i, 18));
    vistos.push(modos.resolver({ destacado: 'dia' }, RAMOS, dia).destacadoId);
  }
  assert.equal(new Set(vistos).size, RAMOS.length);
  const i0 = RAMOS.findIndex(r => r.id === vistos[0]);
  assert.deepEqual(vistos, RAMOS.map((_, k) => RAMOS[(i0 + k) % RAMOS.length].id));
});

test('semana: de lunes a domingo es el mismo ramo', () => {
  const config = { destacado: 'semana' };
  const lunes = modos.resolver(config, RAMOS, new Date('2026-12-14T18:00:00Z')).destacadoId;
  const domingo = modos.resolver(config, RAMOS, new Date('2026-12-20T18:00:00Z')).destacadoId;
  const sigLunes = modos.resolver(config, RAMOS, new Date('2026-12-21T18:00:00Z')).destacadoId;
  assert.equal(lunes, domingo);
  assert.notEqual(lunes, sigLunes);
  assert.equal(modos.resolver(config, RAMOS, MEDIODIA).sello, 'Ramo de la semana');
});

test('mes y año: mismo ramo dentro del periodo y sello propio', () => {
  const mes = (iso) => modos.resolver({ destacado: 'mes' }, RAMOS, new Date(iso));
  assert.equal(mes('2026-12-01T18:00:00Z').destacadoId, mes('2026-12-31T18:00:00Z').destacadoId);
  assert.notEqual(mes('2026-12-31T18:00:00Z').destacadoId, mes('2027-01-01T18:00:00Z').destacadoId);
  assert.equal(mes('2026-12-01T18:00:00Z').sello, 'Ramo del mes');
  const anio = (iso) => modos.resolver({ destacado: 'año' }, RAMOS, new Date(iso));
  assert.equal(anio('2026-01-01T18:00:00Z').destacadoId, anio('2026-12-31T18:00:00Z').destacadoId);
  assert.equal(anio('2026-06-01T18:00:00Z').sello, 'Ramo del año');
});

test('periodo con lista de rotación: solo esos ramos, sin repetidos ni apagados', () => {
  const config = { destacado: 'dia', rotacion: ['dany', 'no-existe', 'yudith', 'dany'] };
  const ids = new Set();
  for (let i = 0; i < 6; i++) ids.add(modos.resolver(config, RAMOS, new Date(Date.UTC(2026, 11, 13 + i, 18))).destacadoId);
  assert.deepEqual([...ids].sort(), ['dany', 'yudith']);
});

test('periodo con ramo elegido por MACA: ese ramo, con el sello del periodo o el suyo', () => {
  assert.deepEqual(
    modos.resolver({ destacado: 'semana', ramo: 'favorito' }, RAMOS, MEDIODIA),
    { destacado: 'semana', navegacion: 'solo', destacadoId: 'favorito', sello: 'Ramo de la semana', origen: 'elegido' }
  );
  assert.equal(modos.resolver({ destacado: 'mes', ramo: 'favorito', sello: 'los-clientes-lo-aman' }, RAMOS, MEDIODIA).sello, 'Los clientes lo aman');
});

test('navegación: flechas y lista; lo desconocido vuelve a «solo»', () => {
  assert.equal(modos.resolver({ navegacion: 'flechas' }, RAMOS, MEDIODIA).navegacion, 'flechas');
  assert.equal(modos.resolver({ navegacion: 'lista' }, RAMOS, MEDIODIA).navegacion, 'lista');
  assert.equal(modos.resolver({ navegacion: 'carrusel' }, RAMOS, MEDIODIA).navegacion, 'solo');
});

test('vista previa por la dirección: cambia modo y navegación, nunca el sello', () => {
  const previa = modos.leerVistaPrevia('?vista-destacado=dia&vista-navegacion=flechas&sello=los-clientes-lo-aman');
  assert.deepEqual(previa, { destacado: 'dia', navegacion: 'flechas' });
  const r = modos.resolver({ sello: '' }, RAMOS, MEDIODIA, previa);
  assert.equal(r.navegacion, 'flechas');
  assert.equal(r.sello, 'Ramo del día');
  assert.deepEqual(modos.leerVistaPrevia(''), {});
});

test('sin ramos con 3D no truena', () => {
  const r = modos.resolver({ destacado: 'dia', sello: 'te-recomendamos' }, [], MEDIODIA);
  assert.equal(r.destacadoId, '');
  assert.equal(r.sello, '');
});
