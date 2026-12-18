// Flexible reading of a supply list (prototype, branch nube/importar-flexible). It runs before `importCatalog` and
// does not change it: it finds the header row even under title rows, maps headers written in other words
// («Producto», «Costo», «Categoría», «Medida») to the import columns in any order, normalizes common ways of writing a
// kind or a unit («Flores», «pzas», «Tallos») and writes the canonical text that `importCatalog` already validates
// row by row. Line numbers stay those of the original sheet, so «La fila 6 quedó fuera» still points at row 6.
// No model is used: a fixed table of synonyms, shown to the person to confirm before loading (see the report
// informe-ia-local-insumos.md). Only fictitious data in tests (D-031).

import { normalizeName } from './catalog';
import { IMPORT_COLUMNS, importCatalog, parseDelimited, type ImportResult } from './catalog-import';
import { MATERIAL_KINDS, RECIPE_UNITS } from './dictionary';

export type ImportColumn = (typeof IMPORT_COLUMNS)[number];

export const importColumnLabels: Record<ImportColumn, string> = {
  nombre: 'nombre',
  tipo: 'tipo',
  unidad: 'unidad',
  precio_paquete: 'precio del paquete',
  unidades_por_paquete: 'unidades por paquete',
  aplica_factor: 'usa precio al 100 %',
  sinonimos: 'sinónimos',
  precio_temporada: 'precio de temporada',
  nota: 'nota',
};

const REQUIRED: readonly ImportColumn[] = ['nombre', 'tipo', 'unidad', 'precio_paquete'];

/** Rows searched for the header, counting non-empty rows only. */
export const HEADER_SEARCH_ROWS = 10;

/**
 * Header words per column, best first. The first entry of every list is the import column itself, so a sheet with
 * the canonical headers reads exactly as before. «cantidad» and «existencias» are left out on purpose: they usually
 * mean stock, and reading them as units per package would change every price.
 */
const HEADER_WORDS: Record<ImportColumn, readonly string[]> = {
  nombre: ['nombre', 'producto', 'nombre_del_producto', 'nombre_del_insumo', 'insumo', 'flor', 'material', 'articulo', 'descripcion', 'concepto', 'productos', 'insumos', 'flores', 'materiales', 'item'],
  tipo: ['tipo', 'categoria', 'tipo_de_insumo', 'tipo_de_material', 'tipo_de_flor', 'clase', 'familia', 'grupo'],
  unidad: ['unidad', 'unidad_de_medida', 'unidad_receta', 'medida', 'um', 'u_m', 'se_usa_por', 'se_mide_por'],
  precio_paquete: ['precio_paquete', 'precio_por_paquete', 'costo_paquete', 'costo_por_paquete', 'precio_de_compra', 'costo_de_compra', 'precio', 'costo', 'importe', 'precio_mayoreo'],
  unidades_por_paquete: ['unidades_por_paquete', 'piezas_por_paquete', 'tallos_por_paquete', 'pzas_por_paquete', 'contenido_del_paquete', 'cantidad_por_paquete', 'contenido', 'piezas', 'tallos', 'unidades'],
  aplica_factor: ['aplica_factor', 'lleva_factor', 'factor', 'aplica_margen', 'lleva_margen', 'con_margen'],
  sinonimos: ['sinonimos', 'sinonimo', 'otros_nombres', 'alias', 'tambien_se_llama'],
  precio_temporada: ['precio_temporada', 'precio_de_temporada', 'precio_en_temporada', 'precio_temporada_alta'],
  nota: ['nota', 'notas', 'observaciones', 'observacion', 'comentarios', 'comentario'],
};

/** Ways people write a kind; anything else is left as written so `importCatalog` reports it. */
const KIND_WORDS: Record<string, string> = {
  flor: 'flor', flores: 'flor', floral: 'flor',
  surtido: 'surtido', surtidos: 'surtido',
  follaje: 'follaje', follajes: 'follaje', verde: 'follaje', verdes: 'follaje', eucalipto: 'follaje', eucaliptos: 'follaje',
  insumo: 'insumo', insumos: 'insumo', material: 'insumo', materiales: 'insumo', accesorio: 'insumo', accesorios: 'insumo',
  adicional: 'adicional', adicionales: 'adicional', extra: 'adicional', extras: 'adicional', complemento: 'adicional', complementos: 'adicional',
};

/** Ways people write a unit; «hoja» and «caja» are left out because they can mean more than one unit. */
const UNIT_WORDS: Record<string, string> = {
  tallo: 'tallo', tallos: 'tallo', tl: 'tallo',
  pieza: 'pieza', piezas: 'pieza', pza: 'pieza', pzas: 'pieza', pz: 'pieza', pzs: 'pieza',
  varita: 'varita', varitas: 'varita', vara: 'varita', varas: 'varita',
  manojo: 'manojo', manojos: 'manojo',
  pliego: 'pliego', pliegos: 'pliego',
  cuadro: 'cuadro', cuadros: 'cuadro', caja: 'caja', cajas: 'caja',
  metro: 'metro', metros: 'metro', m: 'metro', mt: 'metro', mts: 'metro',
  paquete: 'paquete', paquetes: 'paquete', paq: 'paquete', pqt: 'paquete', bonche: 'paquete', bonches: 'paquete',
};

/** A header as a key: no accents, lower case, punctuation and spaces as single underscores. */
export function headerWord(value: string): string {
  return normalizeName(value).replace(/[^a-z0-9ñ]+/g, '_').replace(/^_+|_+$/g, '');
}

const valueWord = (value: string) => normalizeName(value).replace(/[.]/g, '').trim();

/** How a column of the sheet was read. */
export interface ColumnReading {
  /** Position of the column in the sheet, from 0. */
  index: number;
  /** The header as written in the sheet. */
  header: string;
  /** The import column it fills, or null when it is not used. */
  column: ImportColumn | null;
  /** exacto: the import column's own name; sinonimo: another word for it; persona: chosen by the person; ignorada. */
  how: 'exacto' | 'sinonimo' | 'persona' | 'ignorada';
  /** Why an ignored column is not used, in words for the person. */
  why?: string;
}

export interface SheetReading {
  /** Line of the header row in the original text, or null when none was recognized. */
  headerLine: number | null;
  /** Non-empty lines above the header (titles, dates), which are not imported. */
  skippedLines: number[];
  columns: ColumnReading[];
  /** Required columns not found and without a value chosen for the whole list. */
  missing: ImportColumn[];
  /** Columns filled with one value for every row, chosen by the person. */
  defaulted: Partial<Record<ImportColumn, string>>;
  /** Kind and unit cells rewritten to the app's words («Flores» → flor). */
  rewrittenCells: number;
  /** Canonical text for `importCatalog`, empty when nothing could be read. */
  text: string;
  /** A problem with the whole sheet, in words for the person; then `text` is empty. */
  fatal: string | null;
}

export interface FlexibleOptions {
  /** The person's own choice for a sheet column, by position: an import column, or null to leave it out. */
  overrides?: Record<number, ImportColumn | null>;
  /** One value for every row when the sheet has no such column, such as { tipo: 'flor', unidad: 'tallo' }. */
  defaults?: Partial<Record<'tipo' | 'unidad', string>>;
}

function matchHeader(header: string): { column: ImportColumn; rank: number } | null {
  const word = headerWord(header);
  if (!word) return null;
  let best: { column: ImportColumn; rank: number } | null = null;
  for (const column of IMPORT_COLUMNS) {
    const rank = HEADER_WORDS[column].indexOf(word);
    if (rank >= 0 && (!best || rank < best.rank)) best = { column, rank };
  }
  return best;
}

function headerScore(cells: string[]): number {
  const found = new Set(cells.map((cell) => matchHeader(cell)?.column).filter(Boolean));
  // Two different data at least, one of them the name or the price: a data row such as «Rosa,flor,tallo,20» names
  // only one («flor» reads as a name header) and is not taken for the header.
  if (found.size < 2 || (!found.has('nombre') && !found.has('precio_paquete'))) return 0;
  return found.size;
}

function quoteCell(value: string): string {
  return /[\t"\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

function readColumns(header: string[], overrides: Record<number, ImportColumn | null>): ColumnReading[] {
  const readings: ColumnReading[] = header.map((cell, index) => {
    if (Object.prototype.hasOwnProperty.call(overrides, index)) {
      const column = overrides[index] ?? null;
      return column ? { index, header: cell, column, how: 'persona' } : { index, header: cell, column: null, how: 'ignorada', why: 'la quitaste' };
    }
    const match = matchHeader(cell);
    if (!match) return { index, header: cell, column: null, how: 'ignorada', why: cell.trim() === '' ? 'no tiene encabezado' : 'no sé qué dato es' };
    return { index, header: cell, column: match.column, how: match.rank === 0 ? 'exacto' : 'sinonimo' };
  });
  // One sheet column per import column: the person's choice first, then the best word, then the leftmost.
  const rankOf = (reading: ColumnReading) => (reading.how === 'persona' ? -1 : HEADER_WORDS[reading.column as ImportColumn].indexOf(headerWord(reading.header)));
  for (const column of IMPORT_COLUMNS) {
    const candidates = readings.filter((reading) => reading.column === column);
    if (candidates.length < 2) continue;
    const [kept] = [...candidates].sort((a, b) => rankOf(a) - rankOf(b) || a.index - b.index);
    for (const reading of candidates) {
      if (reading === kept) continue;
      reading.column = null;
      reading.how = 'ignorada';
      reading.why = `ya usé «${kept!.header.trim()}» para ${column === 'precio_paquete' ? 'el ' : ''}${importColumnLabels[column]}`;
    }
  }
  return readings;
}

/** Finds the header and the columns of a pasted or exported sheet, and writes it in the import's own format. */
export function readSheetFlexible(text: string, options: FlexibleOptions = {}): SheetReading {
  const empty: SheetReading = { headerLine: null, skippedLines: [], columns: [], missing: [], defaulted: {}, rewrittenCells: 0, text: '', fatal: null };
  if (text.replace(/^﻿/, '').trim() === '') return { ...empty, fatal: 'El texto está vacío.' };

  // The delimiter whose rows give the best header wins; ties go to tab, then semicolon, then comma.
  let best: { rows: ReturnType<typeof parseDelimited>; headerAt: number; score: number } | null = null;
  for (const delimiter of ['\t', ';', ',']) {
    const rows = parseDelimited(text, delimiter);
    rows.slice(0, HEADER_SEARCH_ROWS).forEach((row, position) => {
      const score = headerScore(row.cells);
      if (score > 0 && (!best || score > best.score)) best = { rows, headerAt: position, score };
    });
  }
  const found = best as { rows: ReturnType<typeof parseDelimited>; headerAt: number; score: number } | null;
  if (!found) {
    return { ...empty, fatal: `No encontré una fila de encabezados en las primeras ${HEADER_SEARCH_ROWS} filas. Pon arriba de cada columna qué dato es, por ejemplo nombre, tipo, unidad y precio.` };
  }

  const header = found.rows[found.headerAt]!;
  const columns = readColumns(header.cells, options.overrides ?? {});
  const used = new Map<ImportColumn, number>();
  for (const reading of columns) if (reading.column) used.set(reading.column, reading.index);

  const defaulted: Partial<Record<ImportColumn, string>> = {};
  for (const column of ['tipo', 'unidad'] as const) {
    const value = options.defaults?.[column];
    if (!used.has(column) && value !== undefined && value.trim() !== '') defaulted[column] = value.trim();
  }
  const missing = REQUIRED.filter((column) => !used.has(column) && defaulted[column] === undefined);
  const reading: SheetReading = {
    ...empty,
    headerLine: header.line,
    skippedLines: found.rows.slice(0, found.headerAt).map((row) => row.line),
    columns,
    missing,
    defaulted,
  };
  if (missing.length > 0) {
    reading.fatal = `No encontré la columna de ${missing.map((column) => column.replace(/_/g, ' ')).join(', ')}. Dime cuál columna es o elige un valor para toda la lista.`;
    return reading;
  }

  const output = IMPORT_COLUMNS.filter((column) => used.has(column) || defaulted[column] !== undefined);
  const lines: string[] = [];
  let currentLine = 1;
  const emit = (row: string, line: number) => {
    while (currentLine < line) {
      lines.push('');
      currentLine += 1;
    }
    lines.push(row);
    currentLine += 1 + (row.match(/\n/g)?.length ?? 0);
  };
  emit(output.join('\t'), header.line);
  for (const row of found.rows.slice(found.headerAt + 1)) {
    const cells = output.map((column) => {
      if (defaulted[column] !== undefined) return defaulted[column]!;
      const value = row.cells[used.get(column)!] ?? '';
      const words = column === 'tipo' ? KIND_WORDS : column === 'unidad' ? UNIT_WORDS : null;
      if (!words) return value;
      const rewritten = words[valueWord(value)];
      if (rewritten && rewritten !== normalizeName(value)) reading.rewrittenCells += 1;
      return rewritten ?? value;
    });
    emit(cells.map(quoteCell).join('\t'), row.line);
  }
  reading.text = `${lines.join('\n')}\n`;
  return reading;
}

/** `importCatalog` over a flexible reading: the same drafts, problems and duplicates, with the original line numbers. */
export function importCatalogFlexible(text: string, existingNames: string[] = [], options: FlexibleOptions = {}): { reading: SheetReading; result: ImportResult } {
  const reading = readSheetFlexible(text, options);
  if (reading.fatal) return { reading, result: { drafts: [], invalid: [], duplicates: [], rows: 0, fatal: reading.fatal } };
  return { reading, result: importCatalog(reading.text, existingNames) };
}

/** The app's own words for kinds and units, for the person's choice when a column is missing. */
export const FLEXIBLE_CHOICES = { tipo: MATERIAL_KINDS, unidad: RECIPE_UNITS } as const;

/** A cell as a spreadsheet reader returns it (read-excel-file: text, number, boolean, date or empty). */
export type SheetCell = string | number | boolean | Date | null | undefined;

const two = (value: number) => String(value).padStart(2, '0');

/** A cell as the text the person sees, so `parseMoney` and the other checks read it as if it were typed. */
export function sheetCellText(value: SheetCell): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return '';
    return `${two(value.getUTCDate())}/${two(value.getUTCMonth() + 1)}/${value.getUTCFullYear()}`;
  }
  if (typeof value === 'boolean') return value ? 'sí' : 'no';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return '';
    // 12.299999999999999 is how a spreadsheet stores 12.30; anything that is not that close stays as it is and
    // the row check decides (informe-261, guard 3).
    const rounded = Math.round(value * 100) / 100;
    return Math.abs(rounded - value) < 1e-9 ? String(rounded) : String(value);
  }
  return value;
}

/**
 * Rows of the first sheet of a spreadsheet as tab separated text. Empty rows stay as empty lines, so line N of the
 * text is row N of the sheet and the import's «fila N» matches what the person sees in Excel. A line break inside a
 * cell becomes a space for the same reason.
 */
export function sheetRowsToText(rows: readonly (readonly SheetCell[])[]): string {
  return `${rows.map((row) => row.map((cell) => quoteCell(sheetCellText(cell).replace(/\s*[\r\n]+\s*/g, ' '))).join('\t').replace(/\t+$/, '')).join('\n')}\n`;
}
