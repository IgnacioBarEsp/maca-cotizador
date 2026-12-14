// Reading an Excel file (.xlsx) for the supply list import (#261, approved by Ignacio on 13 Dec 2026 together with
// read-excel-file). The first sheet becomes tab separated text that goes through the flexible reading and then
// `importCatalog`, so the domain, the row messages and «Deshacer» do not change. The guards before the library
// distinguish non-ZIP input, old or locked Excel files, binary workbooks, and oversized ZIPs.

import { unzipSync } from 'fflate';
import { readSheet } from 'read-excel-file/universal-single-thread';
import { sheetRowsToText, type SheetCell } from '../../../shared/src/domain/catalog-import-flexible';

/** One thousand real rows take about 0.2 MB of XML; above this the file is rejected before reading (guard 1). */
export const XLSX_MAX_UNCOMPRESSED_BYTES = 8 * 1024 * 1024;
export const XLSX_MAX_ZIP_ENTRIES = 256;
const XLSX_MAX_ROWS = 5000;

export const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
export const XLSB_MIME = 'application/vnd.ms-excel.sheet.binary.macroenabled.12';

export const XLSX_MESSAGES = {
  oldOrLocked: 'Ese Excel tiene contraseña o es antiguo. Guárdalo de nuevo sin contraseña.',
  notExcel: 'Ese archivo no se puede abrir como Excel. Elige un libro de Excel o un CSV.',
  unsupported: 'Ese Excel está guardado en otro formato. Guárdalo como «Libro de Excel» y elígelo otra vez.',
  damaged: 'No pude abrir el archivo. Guárdalo de nuevo en Excel o pega tus celdas.',
  tooBig: 'El archivo es demasiado grande. Divídelo en tandas.',
  tooManyRows: 'El archivo tiene más de 5000 filas. Divídelo en tandas.',
  empty: 'Pon la lista de insumos en la primera hoja del archivo.',
} as const;

const tooManyEntries = Symbol('too many ZIP entries');
const startsWith = (bytes: Uint8Array, prefix: readonly number[]) => prefix.every((value, index) => bytes[index] === value);

/** True when the bytes look like a .xlsx (a zip), whatever the file name says. */
export function looksLikeXlsx(bytes: Uint8Array): boolean {
  return startsWith(bytes, [0x50, 0x4b, 0x03, 0x04]);
}

/** The guards before the library: a message for the person, or null when the file can be read. */
export function checkXlsx(bytes: Uint8Array): string | null {
  if (startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0])) return XLSX_MESSAGES.oldOrLocked;
  if (!looksLikeXlsx(bytes)) return XLSX_MESSAGES.notExcel;
  let entryCount = 0;
  let total = 0;
  let hasBinaryWorkbook = false;
  try {
    // Inspect the ZIP directory without decompressing any entries.
    unzipSync(bytes, {
      filter: (entry) => {
        entryCount += 1;
        if (entryCount > XLSX_MAX_ZIP_ENTRIES) throw tooManyEntries;
        total += entry.originalSize;
        if (entry.name === 'xl/workbook.bin') hasBinaryWorkbook = true;
        return false;
      },
    });
  } catch (error) {
    if (error === tooManyEntries) return XLSX_MESSAGES.tooBig;
    return XLSX_MESSAGES.damaged;
  }
  if (hasBinaryWorkbook) return XLSX_MESSAGES.unsupported;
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
  if (rows.length > XLSX_MAX_ROWS) return { error: XLSX_MESSAGES.tooManyRows };
  if (!rows.some((row) => row.some((cell) => cell !== null && cell !== undefined && String(cell).trim() !== ''))) return { error: XLSX_MESSAGES.empty };
  return { text: sheetRowsToText(rows) };
}
