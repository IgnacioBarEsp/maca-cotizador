#!/usr/bin/env node
// Comprueba el mapa de cobertura (#62) contra los criterios de aceptación (#36) y contra las pruebas que
// cita: cada criterio aparece una sola vez con un estado válido, y cada archivo y título citado existe.
// Así, renombrar o borrar una prueba citada falla en el PR que lo hace, no meses después en la tesis.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const CRITERIA_PATH = 'docs/residencia/11-acceptance-criteria.md';
export const MAP_PATH = 'docs/residencia/12-acceptance-coverage.md';
export const STATES = ['Automatizada', 'Parcial', 'Manual', 'Pendiente', 'Fuera de la suite'];
export const SUMMARY_HEADING = 'Resumen por módulo';

const ID = /^CA-[A-Z]{3}-\d{2}$/;
const NOTHING = new Set(['', '—', '-']);
const NEEDS_TESTS = new Set(['Automatizada', 'Parcial']);
const NEEDS_GAP = new Set(['Parcial', 'Manual', 'Pendiente', 'Fuera de la suite']);

function cells(line) {
  const trimmed = line.trim();
  if (trimmed.length < 2 || !trimmed.startsWith('|') || !trimmed.endsWith('|')) return null;
  return trimmed.slice(1, -1).split('|').map((cell) => cell.trim());
}

export function parseCriteria(text) {
  const ids = [];
  for (const line of text.split(/\r?\n/)) {
    const row = cells(line);
    if (row && ID.test(row[0])) ids.push(row[0]);
  }
  return ids;
}

// Una celda de pruebas es una secuencia de `ruta` seguida de cero o más “título”.
export function parseTests(cell) {
  const files = [];
  const errors = [];
  for (const match of cell.matchAll(/`([^`]+)`|“([^”]*)”/g)) {
    if (match[1] !== undefined) files.push({ path: match[1], titles: [] });
    else if (files.length === 0) errors.push(`título sin archivo: “${match[2]}”`);
    else if (match[2].trim() === '') errors.push(`título vacío en ${files.at(-1).path}`);
    else files.at(-1).titles.push(match[2]);
  }
  return { files, errors };
}

export function parseMap(text) {
  const rows = [];
  const summary = [];
  let heading = null;
  text.split(/\r?\n/).forEach((line, index) => {
    const title = /^##\s+(.+?)\s*$/.exec(line);
    if (title) {
      heading = title[1];
      return;
    }
    const row = cells(line);
    if (!row || !heading) return;
    if (heading === SUMMARY_HEADING) {
      if (row.length === 7 && /^\d+$/.test(row[1])) {
        summary.push({ module: row[0], counts: row.slice(1).map(Number), line: index + 1 });
      }
      return;
    }
    if (ID.test(row[0])) {
      rows.push({ id: row[0], module: heading, state: row[1] ?? '', tests: row[2] ?? '', gap: row[3] ?? '', line: index + 1 });
    }
  });
  return { rows, summary };
}

function moduleCounts(rows) {
  const byModule = new Map();
  for (const row of rows) {
    if (!byModule.has(row.module)) byModule.set(row.module, [0, 0, 0, 0, 0, 0]);
    const counts = byModule.get(row.module);
    counts[0] += 1;
    const state = STATES.indexOf(row.state);
    if (state >= 0) counts[state + 1] += 1;
  }
  return byModule;
}

export function checkMap({ criteriaText, mapText, readFile, isFile }) {
  const errors = [];
  const criteria = parseCriteria(criteriaText);
  const { rows, summary } = parseMap(mapText);
  const seen = new Map();
  const cache = new Map();
  let cited = 0;

  for (const row of rows) {
    const where = `${MAP_PATH}:${row.line} ${row.id}`;
    if (seen.has(row.id)) errors.push(`${where}: repetido (también en la línea ${seen.get(row.id)}).`);
    seen.set(row.id, row.line);
    if (!criteria.includes(row.id)) errors.push(`${where}: no existe en ${CRITERIA_PATH}.`);
    if (!STATES.includes(row.state)) errors.push(`${where}: estado «${row.state}» fuera de la lista (${STATES.join(', ')}).`);

    const { files, errors: cellErrors } = parseTests(row.tests);
    for (const message of cellErrors) errors.push(`${where}: ${message}.`);
    if (NEEDS_TESTS.has(row.state) && files.length === 0) errors.push(`${where}: el estado ${row.state} cita al menos una prueba.`);
    if (NEEDS_GAP.has(row.state) && NOTHING.has(row.gap)) errors.push(`${where}: el estado ${row.state} dice qué falta.`);

    for (const file of files) {
      const normalized = path.posix.normalize(file.path);
      if (path.posix.isAbsolute(normalized) || normalized.startsWith('..')) {
        errors.push(`${where}: la ruta ${file.path} sale del repositorio.`);
        continue;
      }
      if (!cache.has(normalized)) cache.set(normalized, isFile(normalized) ? readFile(normalized) : null);
      const source = cache.get(normalized);
      if (source === null) {
        errors.push(`${where}: no existe ${file.path}.`);
        continue;
      }
      for (const title of file.titles) {
        cited += 1;
        if (!source.includes(title)) errors.push(`${where}: ${file.path} ya no tiene la prueba “${title}”.`);
      }
    }
  }

  for (const id of criteria) {
    if (!seen.has(id)) errors.push(`${MAP_PATH}: falta ${id}, que está en ${CRITERIA_PATH}.`);
  }

  const computed = moduleCounts(rows);
  const total = [0, 0, 0, 0, 0, 0];
  for (const counts of computed.values()) counts.forEach((value, index) => { total[index] += value; });
  computed.set('Total', total);
  const listed = new Set();
  for (const entry of summary) {
    listed.add(entry.module);
    const expected = computed.get(entry.module);
    if (!expected) errors.push(`${MAP_PATH}:${entry.line}: el resumen nombra «${entry.module}», que no es un módulo del mapa.`);
    else if (expected.join() !== entry.counts.join()) {
      errors.push(`${MAP_PATH}:${entry.line}: el resumen de «${entry.module}» dice ${entry.counts.join('/')} y el mapa da ${expected.join('/')}.`);
    }
  }
  for (const module of computed.keys()) {
    if (!listed.has(module)) errors.push(`${MAP_PATH}: el resumen no tiene la fila «${module}».`);
  }

  return { errors, criteria: criteria.length, rows: rows.length, cited, files: cache.size };
}

export function checkRepository(root) {
  const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');
  return checkMap({
    criteriaText: read(CRITERIA_PATH),
    mapText: read(MAP_PATH),
    readFile: read,
    isFile: (relative) => fs.existsSync(path.join(root, relative)) && fs.statSync(path.join(root, relative)).isFile(),
  });
}

const invoked = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const result = checkRepository(root);
  if (result.errors.length > 0) {
    console.error(`FAIL acceptance-map: ${result.errors.length} problema(s).`);
    for (const message of result.errors) console.error(`- ${message}`);
    process.exitCode = 1;
  } else {
    console.log(`PASS acceptance-map: ${result.rows} de ${result.criteria} criterios, ${result.cited} pruebas citadas en ${result.files} archivos.`);
  }
}
