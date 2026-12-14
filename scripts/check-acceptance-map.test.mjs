import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkMap, checkRepository, checkScenarios, parseTests, SCENARIOS_HEADING } from './check-acceptance-map.mjs';

const criteriaText = `# Criterios
## Catálogo
| ID | Criterio | Evidencia | Respaldo |
|---|---|---|---|
| CA-CAT-01 | Busca sin acentos. | Prueba | H1 |
| CA-CAT-02 | Exporta el catálogo. | Prueba | H2 |
`;

const files = {
  'product/shared/test/catalog.test.ts': "it('busca por sinónimo sin distinguir acentos', () => {});\nit(`reporta ${n} filas`, () => {});",
};

function map({ first = 'Automatizada', firstTests = '`product/shared/test/catalog.test.ts` “busca por sinónimo sin distinguir acentos” · “reporta ${n} filas”', firstGap = '—',
  second = '| CA-CAT-02 | Pendiente | — | La exportación (#9). |', summary = '| Catálogo | 2 | 1 | 0 | 0 | 1 | 0 |\n| Total | 2 | 1 | 0 | 0 | 1 | 0 |' } = {}) {
  return `# Mapa
## Resumen por módulo
| Módulo | Criterios | Automatizada | Parcial | Manual | Pendiente | Fuera de la suite |
|---|---|---|---|---|---|---|
${summary}

## Catálogo
| ID | Estado | Pruebas | Falta |
|---|---|---|---|
| CA-CAT-01 | ${first} | ${firstTests} | ${firstGap} |
${second}
`;
}

function run(mapText) {
  return checkMap({
    criteriaText,
    mapText,
    readFile: (relative) => files[relative],
    isFile: (relative) => Object.hasOwn(files, relative),
  }).errors;
}

test('un mapa completo, con títulos existentes y resumen correcto, pasa', () => {
  assert.deepEqual(run(map()), []);
});

test('falla si falta un criterio o si cita uno que no existe', () => {
  const errors = run(map({ second: '| CA-CAT-09 | Pendiente | — | Algo (#9). |' }));
  assert.ok(errors.some((message) => message.includes('CA-CAT-09: no existe')));
  assert.ok(errors.some((message) => message.includes('falta CA-CAT-02')));
});

test('falla si una prueba citada cambió de nombre o su archivo no existe', () => {
  const renamed = run(map({ firstTests: '`product/shared/test/catalog.test.ts` “busca por nombre”' }));
  assert.ok(renamed.some((message) => message.includes('ya no tiene la prueba “busca por nombre”')));
  const missing = run(map({ firstTests: '`product/shared/test/borrado.test.ts` “busca”' }));
  assert.ok(missing.some((message) => message.includes('no existe product/shared/test/borrado.test.ts')));
});

test('falla con un estado desconocido, sin pruebas en Automatizada o sin lo que falta en Pendiente', () => {
  assert.ok(run(map({ first: 'Cubierta' })).some((message) => message.includes('estado «Cubierta»')));
  assert.ok(run(map({ firstTests: '—' })).some((message) => message.includes('cita al menos una prueba')));
  assert.ok(run(map({ second: '| CA-CAT-02 | Pendiente | — | — |' })).some((message) => message.includes('dice qué falta')));
});

test('falla si el resumen no coincide con el mapa o le falta un módulo', () => {
  const wrong = run(map({ summary: '| Catálogo | 2 | 2 | 0 | 0 | 0 | 0 |\n| Total | 2 | 2 | 0 | 0 | 0 | 0 |' }));
  assert.ok(wrong.some((message) => message.includes('el resumen de «Catálogo» dice 2/2/0/0/0/0 y el mapa da 2/1/0/0/1/0')));
  const missing = run(map({ summary: '| Total | 2 | 1 | 0 | 0 | 1 | 0 |' }));
  assert.ok(missing.some((message) => message.includes('el resumen no tiene la fila «Catálogo»')));
});

test('rechaza rutas fuera del repositorio y títulos sin archivo', () => {
  assert.ok(run(map({ firstTests: '`../secreto.txt` “x”' })).some((message) => message.includes('sale del repositorio')));
  assert.deepEqual(parseTests('“suelto”').errors, ['título sin archivo: “suelto”']);
});

test('el mapa del repositorio cubre todos los criterios y sus pruebas existen', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const result = checkRepository(root);
  assert.deepEqual(result.errors, []);
  assert.equal(result.rows, result.criteria);
});

const catalogSpec = `### Requirement: Buscar
#### Scenario: Por sinónimo
#### Scenario: Sin coincidencias
`;
const scenarioMap = `**1 de 2 escenarios con cobertura** y 0 con cobertura parcial

${SCENARIOS_HEADING}

### [catalog](../../openspec/specs/catalog/spec.md)

| Requisito | Escenario | Evidencia |
|---|---|---|
| Buscar | Por sinónimo | Vitest \`product/shared/test/catalog.test.ts\` “busca por sinónimo sin distinguir acentos” |
| Buscar | Sin coincidencias | sin cobertura |
`;

function runScenarios(mapText, source = catalogSpec) {
  return checkScenarios({
    specs: { catalog: source },
    mapText,
    readFile: (relative) => files[relative],
    isFile: (relative) => Object.hasOwn(files, relative),
  });
}

test('cuenta las referencias válidas y conserva los escenarios sin cobertura en el total', () => {
  assert.deepEqual(runScenarios(scenarioMap), { errors: [], covered: 1, partial: 0, total: 2 });
});

test('rechaza escenarios faltantes, duplicados y renombrados', () => {
  const row = '| Buscar | Sin coincidencias | sin cobertura |';
  assert.match(runScenarios(scenarioMap.replace(row, '')).errors.join('\n'), /Faltan: Sin coincidencias/);
  assert.match(runScenarios(scenarioMap.replace(row, `${row}\n${row}`)).errors.join('\n'), /3 filas, 2 esperadas/);
  assert.match(runScenarios(scenarioMap, catalogSpec.replace('Por sinónimo', 'Por nombre')).errors.join('\n'), /Faltan: Por nombre/);
});

test('una evidencia Parcial se valida pero no cuenta como cobertura', () => {
  const partialMap = scenarioMap
    .replace('**1 de 2 escenarios con cobertura** y 0', '**0 de 2 escenarios con cobertura** y 1')
    .replace('| Vitest `product/shared', '| Parcial: Vitest `product/shared');
  assert.deepEqual(runScenarios(partialMap), { errors: [], covered: 0, partial: 1, total: 2 });
  assert.match(runScenarios(partialMap.replace('busca por sinónimo sin distinguir acentos', 'retirado')).errors.join('\n'), /referencia válida/);
});

test('rechaza evidencia rota y evita contarla como cobertura', () => {
  const result = runScenarios(scenarioMap.replace('busca por sinónimo sin distinguir acentos', 'título retirado'));
  assert.equal(result.covered, 0);
  assert.match(result.errors.join('\n'), /la evidencia no tiene una referencia válida/);
  assert.match(result.errors.join('\n'), /0 de 2 escenarios con cobertura/);
});

test('las referencias manuales nunca leen la carpeta privada', () => {
  const result = checkScenarios({
    specs: { catalog: catalogSpec },
    mapText: scenarioMap.replace(/Vitest [^\r\n]+”/, 'Manual `docs/residencia/private/registro.md` “resultado”'),
    readFile: () => assert.fail('Se intentó leer una referencia privada'),
    isFile: () => assert.fail('Se intentó comprobar una ruta privada'),
  });
  assert.equal(result.covered, 0);
  assert.match(result.errors.join('\n'), /la evidencia no tiene una referencia válida/);
});
