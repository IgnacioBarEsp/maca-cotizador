// Reading an Excel file (.xlsx) for the supply list import (#261, approved by Ignacio on 13 Dec 2026 together with
// read-excel-file). The first sheet becomes tab separated text that goes through the flexible reading and then
// `importCatalog`, so the domain, the row messages and «Deshacer» do not change. Three guards run before the library
// (informe-261-excel.md): a file that is not a zip, an old .xls or a password-protected file (both start with the
// same OLE bytes), and a zip whose declared uncompressed size is too big, which would freeze the library.
// Not connected to ImportScreen yet: that goes with the «Así entendí tus columnas» screen and the design gate.

import { unzipSync } from 'fflate';
import { readSheet } from 'read-excel-file/universal-single-thread';
import { sheetRowsToText, type SheetCell } from '../../../shared/src/domain/catalog-import-flexible';

/** One thousand real rows take about 0.2 MB of XML; above this the file is rejected before reading (guard 1). */
export const XLSX_MAX_UNCOMPRESSED_BYTES = 8 * 1024 * 1024;

export const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export const XLSX_MESSAGES = {
  oldOrLocked: 'Este archivo tiene contraseña o es de un Excel antiguo. Ábrelo en Excel y guárdalo sin contraseña como .xlsx, o copia las celdas y pégalas aquí.',
  notExcel: 'Este archivo no es de Excel (.xlsx). Elige un .xlsx o un .csv, o copia las celdas y pégalas aquí.',
  damaged: 'No pude abrir el archivo de Excel; puede estar dañado. Ábrelo en Excel y guárdalo otra vez, o copia las celdas y pégalas aquí.',
  tooBig: 'Este archivo de Excel es demasiado grande para cargarlo de una vez. Deja solo la lista de insumos en la primera hoja, o copia las celdas y pégalas aquí.',
  empty: 'La primera hoja del archivo está vacía. Pon la lista de insumos en la primera hoja.',
} as const;

const startsWith = (bytes: Uint8Array, prefix: readonly number[]) => prefix.every((value, index) => bytes[index] === value);

/** True when the bytes look like a .xlsx (a zip), whatever the file name says. */
export function looksLikeXlsx(bytes: Uint8Array): boolean {
  return startsWith(bytes, [0x50, 0x4b, 0x03, 0x04]);
}

/** The guards before the library: a message for the person, or null when the file can be read. */
export function checkXlsx(bytes: Uint8Array): string | null {
  if (startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0])) return XLSX_MESSAGES.oldOrLocked;
  if (!looksLikeXlsx(bytes)) return XLSX_MESSAGES.notExcel;
  let total = 0;
  try {
    // Reads only the zip directory: nothing is decompressed (about 0.1 ms).
    unzipSync(bytes, { filter: (entry) => { total += entry.originalSize; return false; } });
  } catch {
    return XLSX_MESSAGES.damaged;
  }
  return total > XLSX_MAX_UNCOMPRESSED_BYTES ? XLSX_MESSAGES.tooBig : null;
}

/** The first sheet of a .xlsx as text for the import, or a message for the person. */
export async function readXlsxText(bytes: Uint8Array): Promise<{ text: string } | { error: string }> {
  const problem = checkXlsx(bytes);
  if (problem) return { error: problem };
  let rows: SheetCell[][];
  try {
    rows = (await readSheet(bytes)) as SheetCell[][];
  } catch (error) {
    const code = (error as { code?: string } | null)?.code;
    if (code === 'XLS_FILE_NOT_SUPPORTED') return { error: XLSX_MESSAGES.oldOrLocked };
    if (code === 'NO_DATA') return { error: XLSX_MESSAGES.empty };
    if (code === 'FILE_NOT_SUPPORTED' || code === 'INPUT_TYPE_NOT_SUPPORTED') return { error: XLSX_MESSAGES.notExcel };
    return { error: XLSX_MESSAGES.damaged };
  }
  if (!rows.some((row) => row.some((cell) => cell !== null && cell !== undefined && String(cell).trim() !== ''))) return { error: XLSX_MESSAGES.empty };
  return { text: sheetRowsToText(rows) };
}
