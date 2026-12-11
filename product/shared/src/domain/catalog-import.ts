// Import of a supply list (CA-CAT-07, #43). The text comes from a CSV file or from cells copied out of a spreadsheet
// (tab separated). Every row ends up either as a material draft or in the report with its line number: no row is
// lost, invalid rows are listed with the reason and repeated names are imported and reported (a warning, as in the
// app). Only fictitious files are used in tests and versioned fixtures (D-031).

import { normalizeName } from './catalog';
import { MATERIAL_KINDS, RECIPE_UNITS, SHORT_TEXT_MAX, NOTE_MAX, validateRecord } from './dictionary';
import { parseMoney } from './money';
import type { Fields } from '../protocol/types';

/** Rows above this limit are reported, never silently dropped. */
export const IMPORT_MAX_ROWS = 1000;

export const IMPORT_COLUMNS = ['nombre', 'tipo', 'unidad', 'precio_paquete', 'unidades_por_paquete', 'aplica_factor', 'sinonimos', 'precio_temporada', 'nota'] as const;
const REQUIRED = ['nombre', 'tipo', 'unidad', 'precio_paquete'] as const;

export interface MaterialDraft {
  line: number;
  name: string;
  kind: string;
  recipeUnit: string;
  packagePriceCents: number;
  unitsPerPackage: number;
  seasonPriceCents: number | null;
  applyFactor: boolean;
  synonyms: string[];
  notes: string | null;
}

export interface ImportProblem {
  line: number;
  reason: string;
}

export interface ImportDuplicate {
  line: number;
  name: string;
  /** Line of the earlier row with the same name, or null when the name is already in the catalog. */
  firstLine: number | null;
}

export interface ImportResult {
  drafts: MaterialDraft[];
  invalid: ImportProblem[];
  duplicates: ImportDuplicate[];
  /** Data rows read (blank lines are not rows). */
  rows: number;
  /** A problem with the whole text, such as missing columns; then there are no drafts. */
  fatal: string | null;
}

/** Splits delimited text into rows of cells, with double-quoted cells and "" as an escaped quote. */
export function parseDelimited(text: string, delimiter: string): { line: number; cells: string[] }[] {
  const rows: { line: number; cells: string[] }[] = [];
  let cells: string[] = [];
  let cell = '';
  let quoted = false;
  let line = 1;
  let rowLine = 1;
  const source = text.replace(/^﻿/, '');
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index] as string;
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        if (char === '\n') line += 1;
        cell += char;
      }
      continue;
    }
    if (char === '"' && cell.trim() === '') {
      quoted = true;
      cell = '';
    } else if (char === delimiter) {
      cells.push(cell);
      cell = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[index + 1] === '\n') index += 1;
      cells.push(cell);
      rows.push({ line: rowLine, cells });
      cells = [];
      cell = '';
      line += 1;
      rowLine = line;
    } else {
      cell += char;
    }
  }
  if (cell !== '' || cells.length > 0) {
    cells.push(cell);
    rows.push({ line: rowLine, cells });
  }
  return rows.filter((row) => row.cells.some((value) => value.trim() !== ''));
}

function detectDelimiter(header: string): string {
  const counts = ['\t', ';', ','].map((delimiter) => ({ delimiter, count: header.split(delimiter).length - 1 }));
  counts.sort((a, b) => b.count - a.count);
  return counts[0] && counts[0].count > 0 ? counts[0].delimiter : ',';
}

const headerKey = (value: string) => normalizeName(value).replace(/[\s-]+/g, '_');

const YES = new Set(['si', 'sí', 's', 'true', '1', 'x', 'yes']);
const NO = new Set(['no', 'n', 'false', '0']);

function parseRow(get: (column: string) => string): { draft: Omit<MaterialDraft, 'line'> } | { reason: string } {
  const name = get('nombre').replace(/\s+/g, ' ').trim();
  if (!name) return { reason: 'falta el nombre' };
  if (name.length > SHORT_TEXT_MAX) return { reason: `el nombre pasa de ${SHORT_TEXT_MAX} caracteres` };
  const kind = normalizeName(get('tipo'));
  if (!(MATERIAL_KINDS as readonly string[]).includes(kind)) return { reason: `tipo «${get('tipo')}» no válido; usa ${MATERIAL_KINDS.join(', ')}` };
  const unit = normalizeName(get('unidad'));
  if (!(RECIPE_UNITS as readonly string[]).includes(unit)) return { reason: `unidad «${get('unidad')}» no válida; usa ${RECIPE_UNITS.join(', ')}` };
  const price = parseMoney(get('precio_paquete'));
  if (price === null) return { reason: get('precio_paquete').trim() === '' ? 'falta el precio' : `precio «${get('precio_paquete')}» no válido` };
  const unitsText = get('unidades_por_paquete').trim();
  const units = unitsText === '' ? 1 : /^\d{1,6}$/.test(unitsText) ? Number(unitsText) : NaN;
  if (!Number.isInteger(units) || units < 1 || units > 100_000) return { reason: `unidades por paquete «${unitsText}» no válidas` };
  const seasonText = get('precio_temporada').trim();
  const season = seasonText === '' ? null : parseMoney(seasonText);
  if (seasonText !== '' && season === null) return { reason: `precio de temporada «${seasonText}» no válido` };
  const factorText = normalizeName(get('aplica_factor'));
  let applyFactor = kind !== 'adicional';
  if (factorText !== '') {
    if (YES.has(factorText)) applyFactor = true;
    else if (NO.has(factorText)) applyFactor = false;
    else return { reason: `aplica_factor «${get('aplica_factor')}» no válido; usa sí o no` };
  }
  // Commas separate synonyms too, as in the app form, so no stored synonym contains one (review N3).
  const synonyms = [...new Set(get('sinonimos').split(/[|;,]/).map((entry) => entry.trim()).filter(Boolean))];
  if (synonyms.length > 20 || synonyms.some((entry) => entry.length > SHORT_TEXT_MAX)) return { reason: 'hay más de 20 sinónimos o uno muy largo' };
  const notes = get('nota').trim() || null;
  if (notes && notes.length > NOTE_MAX) return { reason: `la nota pasa de ${NOTE_MAX} caracteres` };
  return { draft: { name, kind, recipeUnit: unit, packagePriceCents: price, unitsPerPackage: units, seasonPriceCents: season, applyFactor, synonyms, notes } };
}

/** Record fields of a draft, ready for `create` once the author and the creation instant are added. */
export function draftFields(draft: MaterialDraft): Fields {
  const fields: Fields = {
    name: draft.name,
    kind: draft.kind,
    recipeUnit: draft.recipeUnit,
    packagePriceCents: draft.packagePriceCents,
    unitsPerPackage: draft.unitsPerPackage,
    applyFactor: draft.applyFactor,
    synonyms: JSON.stringify(draft.synonyms),
    active: true,
  };
  if (draft.seasonPriceCents !== null) fields.seasonPriceCents = draft.seasonPriceCents;
  if (draft.notes) fields.notes = draft.notes;
  return fields;
}

/**
 * Reads a supply list. `existingNames` are the names already in the catalog, so a re-import reports them as
 * duplicates instead of creating copies unnoticed.
 */
export function importCatalog(text: string, existingNames: string[] = []): ImportResult {
  const empty: ImportResult = { drafts: [], invalid: [], duplicates: [], rows: 0, fatal: null };
  const firstLine = text.replace(/^﻿/, '').split(/\r?\n/).find((line) => line.trim() !== '') ?? '';
  if (!firstLine) return { ...empty, fatal: 'El texto está vacío.' };
  const rows = parseDelimited(text, detectDelimiter(firstLine));
  const [header, ...data] = rows;
  if (!header) return { ...empty, fatal: 'El texto está vacío.' };
  const columns = header.cells.map(headerKey);
  const missing = REQUIRED.filter((column) => !columns.includes(column));
  if (missing.length > 0) return { ...empty, fatal: `Faltan columnas: ${missing.join(', ')}. La primera fila debe tener los encabezados ${IMPORT_COLUMNS.join(', ')}.` };

  const result: ImportResult = { ...empty, rows: data.length };
  const seen = new Map<string, number>();
  const existing = new Set(existingNames.map(normalizeName));
  for (const [index, row] of data.entries()) {
    if (index >= IMPORT_MAX_ROWS) {
      result.invalid.push({ line: row.line, reason: `pasa del máximo de ${IMPORT_MAX_ROWS} filas por importación; impórtala en otra tanda` });
      continue;
    }
    const get = (column: string) => {
      const position = columns.indexOf(column);
      return position < 0 ? '' : (row.cells[position] ?? '');
    };
    const parsed = parseRow(get);
    if ('reason' in parsed) {
      result.invalid.push({ line: row.line, reason: parsed.reason });
      continue;
    }
    const draft: MaterialDraft = { line: row.line, ...parsed.draft };
    // The same rules as the Worker: a draft that passes here is accepted by the server.
    const problem = validateRecord('material', { createdBy: 'importacion', createdAt: '2026-01-01T00:00:00Z', ...draftFields(draft) });
    if (problem) {
      result.invalid.push({ line: row.line, reason: `no cumple el diccionario (${problem})` });
      continue;
    }
    const key = normalizeName(draft.name);
    const earlier = seen.get(key);
    if (earlier !== undefined) result.duplicates.push({ line: row.line, name: draft.name, firstLine: earlier });
    else if (existing.has(key)) result.duplicates.push({ line: row.line, name: draft.name, firstLine: null });
    if (earlier === undefined) seen.set(key, row.line);
    result.drafts.push(draft);
  }
  return result;
}
