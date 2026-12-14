import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { readSheet } from 'read-excel-file/universal-single-thread';
import { describe, expect, it, vi } from 'vitest';
import { importCatalogFlexible } from '../../../shared/src/domain/catalog-import-flexible';
import { XLSX_MAX_UNCOMPRESSED_BYTES, XLSX_MAX_ZIP_ENTRIES, XLSX_MESSAGES, checkXlsx, looksLikeXlsx, readXlsxText } from './xlsx';

vi.mock('read-excel-file/universal-single-thread', { spy: true });

// Fictitious supply lists only (D-031). The .xlsx files are built here, as Excel writes them at the minimum, so no
// binary fixture is versioned.

type Cell = string | number | boolean | { date: number } | { shared: number }
  | { formula: string; cached: number | null } | null;

const column = (index: number) => String.fromCharCode(65 + index);
const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function cellXml(value: Cell, ref: string): string {
  if (value === null) return '';
  if (typeof value === 'number') return `<c r="${ref}"><v>${value}</v></c>`;
  if (typeof value === 'boolean') return `<c r="${ref}" t="b"><v>${value ? 1 : 0}</v></c>`;
  if (typeof value === 'object') {
    if ('date' in value) return `<c r="${ref}" s="1"><v>${value.date}</v></c>`;
    if ('shared' in value) return `<c r="${ref}" t="s"><v>${value.shared}</v></c>`;
    return `<c r="${ref}"><f>${escape(value.formula)}</f><v>${value.cached ?? ''}</v></c>`;
  }
  return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escape(value)}</t></is></c>`;
}

function sheetXml(rows: Cell[][], padding = ''): string {
  const body = rows.map((row, r) => `<row r="${r + 1}">${row.map((value, c) => cellXml(value, `${column(c)}${r + 1}`)).join('')}</row>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${body}</sheetData>${padding}</worksheet>`;
}

function buildXlsx(sheets: Cell[][][], { padding = '', sharedStrings = [] }: { padding?: string; sharedStrings?: string[] } = {}): Uint8Array {
  const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const sharedOverride = sharedStrings.length
    ? '<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>'
    : '';
  const sharedRelationship = sharedStrings.length
    ? `<Relationship Id="rId100" Type="${rel}/sharedStrings" Target="sharedStrings.xml"/>`
    : '';
  const files: Record<string, Uint8Array> = {
    '[Content_Types].xml': strToU8(`<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sharedOverride}${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`),
    '_rels/.rels': strToU8(`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
    'xl/workbook.xml': strToU8(`<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="${main}" xmlns:r="${rel}"><sheets>${sheets.map((_, i) => `<sheet name="Hoja${i + 1}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`),
    'xl/_rels/workbook.xml.rels': strToU8(`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${rel}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId99" Type="${rel}/styles" Target="styles.xml"/>${sharedRelationship}</Relationships>`),
    'xl/styles.xml': strToU8(`<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="${main}"><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14" applyNumberFormat="1"/></cellXfs></styleSheet>`),
  };
  if (sharedStrings.length) {
    const items = sharedStrings.map((value) => `<si><t>${escape(value)}</t></si>`).join('');
    files['xl/sharedStrings.xml'] = strToU8(`<sst xmlns="${main}">${items}</sst>`);
  }
  sheets.forEach((rows, i) => { files[`xl/worksheets/sheet${i + 1}.xml`] = strToU8(sheetXml(rows, i === 0 ? padding : '')); });
  return zipSync(files, { level: 9 });
}

describe('leer .xlsx para importar insumos (#261, fase 2)', () => {
  it('lee la primera hoja con títulos, columnas en otro orden, fila vacía, fecha y decimal flotante', async () => {
    const file = buildXlsx([
      [
        ['Lista ficticia de proveedores'],
        [],
        ['Costo', 'Producto', 'Categoría', 'Medida', 'Piezas por paquete', 'Observaciones'],
        [250, 'Rosa ficticia', 'Flores', 'Tallos', 10, { date: 46000 }],
        [12.299999999999999, 'Listón ficticio', 'Material', 'mts', null, 'rollo de prueba'],
        [],
        ['abc', 'Base ficticia', 'insumo', 'pza', 1, null],
      ],
      [['nombre', 'tipo', 'unidad', 'precio_paquete'], ['No se lee', 'flor', 'tallo', 1]],
    ]);
    const read = await readXlsxText(file);
    expect(read).toHaveProperty('text');
    const { reading, result } = importCatalogFlexible((read as { text: string }).text);
    expect(reading.headerLine).toBe(3);
    expect(reading.skippedLines).toEqual([1]);
    expect(result.drafts).toEqual([
      expect.objectContaining({ line: 4, name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 25000, unitsPerPackage: 10, notes: '09/12/2025' }),
      expect.objectContaining({ line: 5, name: 'Listón ficticio', kind: 'insumo', recipeUnit: 'metro', packagePriceCents: 1230 }),
    ]);
    // Row 7 of the sheet, as Excel numbers it, even with the empty row 6 in between.
    expect(result.invalid).toEqual([{ line: 7, reason: 'precio «abc» no válido' }]);
  });

  it('un archivo de Excel antiguo o con contraseña da un solo mensaje claro', async () => {
    const ole = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0, 0, 0]);
    expect(checkXlsx(ole)).toBe(XLSX_MESSAGES.oldOrLocked);
    expect(await readXlsxText(ole)).toEqual({ error: 'Ese Excel tiene contraseña o es antiguo. Guárdalo de nuevo sin contraseña.' });
  });

  it('lee encabezados y flores desde la tabla de cadenas compartidas', async () => {
    const sharedStrings = ['nombre', 'tipo', 'unidad', 'precio_paquete', 'Dalia & Áster ficticios', 'flor', 'tallo'];
    const file = buildXlsx([
      [[{ shared: 0 }, { shared: 1 }, { shared: 2 }, { shared: 3 }], [{ shared: 4 }, { shared: 5 }, { shared: 6 }, 20]],
    ], { sharedStrings });

    expect(await readXlsxText(file)).toEqual({
      text: 'nombre\ttipo\tunidad\tprecio_paquete\nDalia & Áster ficticios\tflor\ttallo\t20\n',
    });
  });

  it('importa el precio en caché de una fórmula sin recalcularla', async () => {
    const file = buildXlsx([[
      ['nombre', 'tipo', 'unidad', 'precio_paquete'],
      ['Camelia ficticia', 'flor', 'tallo', { formula: '10*3', cached: 25 }],
    ]]);

    expect(await readXlsxText(file)).toEqual({
      text: 'nombre\ttipo\tunidad\tprecio_paquete\nCamelia ficticia\tflor\ttallo\t25\n',
    });
  });

  it('reporta que falta el precio cuando openpyxl deja vacía la caché de la fórmula', async () => {
    const file = buildXlsx([[
      ['nombre', 'tipo', 'unidad', 'precio_paquete'],
      ['Dalia ficticia', 'flor', 'tallo', { formula: '10*3', cached: null }],
    ]]);

    const read = await readXlsxText(file);
    if ('error' in read) throw new Error(read.error);
    const { result } = importCatalogFlexible(read.text);
    expect(result.drafts).toEqual([]);
    expect(result.invalid).toEqual([{ line: 2, reason: 'falta el precio' }]);
  });

  it('identifica un libro binario .xlsb como formato no compatible', async () => {
    const file = zipSync({ 'xl/workbook.bin': new Uint8Array([0x83, 0x01, 0x00, 0x84, 0x01, 0x00]) });

    expect(await readXlsxText(file)).toEqual({ error: 'Ese Excel está guardado en otro formato. Guárdalo como «Libro de Excel» y elígelo otra vez.' });
  });

  it('un CSV con nombre .xlsx no se manda a la biblioteca', async () => {
    const csv = new TextEncoder().encode('nombre,tipo,unidad,precio_paquete\nRosa ficticia,flor,tallo,20\n');
    expect(looksLikeXlsx(csv)).toBe(false);
    expect(await readXlsxText(csv)).toEqual({ error: 'Ese archivo no se puede abrir como Excel. Elige un libro de Excel o un CSV.' });
  });

  it('un archivo cortado a la mitad dice que puede estar dañado', async () => {
    const whole = buildXlsx([[['nombre', 'tipo', 'unidad', 'precio_paquete'], ['Rosa ficticia', 'flor', 'tallo', 20]]]);
    const cut = whole.slice(0, Math.floor(whole.length / 2));
    expect(await readXlsxText(cut)).toEqual({ error: 'No pude abrir el archivo. Guárdalo de nuevo en Excel o pega tus celdas.' });
  });

  it('rechaza sin leer un archivo pequeño con XML inflado (el que congelaba la biblioteca)', async () => {
    const bomb = buildXlsx([[['nombre', 'tipo', 'unidad', 'precio_paquete']]], {
      padding: ' '.repeat(XLSX_MAX_UNCOMPRESSED_BYTES + 1),
    });
    expect(bomb.length).toBeLessThan(64 * 1024);
    vi.mocked(readSheet).mockClear();
    expect(await readXlsxText(bomb)).toEqual({ error: 'El archivo es demasiado grande. Divídelo en tandas.' });
    expect(readSheet).not.toHaveBeenCalled();
  });

  it('una primera hoja vacía lo dice', async () => {
    expect(await readXlsxText(buildXlsx([[[]], [['nombre']]]))).toEqual({ error: XLSX_MESSAGES.empty });
  });

  it.each([5000, 5001])('aplica el límite a una primera hoja con %i filas', async (count) => {
    const rows = Array.from({ length: count }, () => ['Rosa ficticia']);
    const result = await readXlsxText(buildXlsx([rows]));
    if (count === 5000) expect(result).toHaveProperty('text');
    else expect(result).toEqual({ error: 'El archivo tiene más de 5000 filas. Divídelo en tandas.' });
  });

  it('rechaza una celda en la última fila de Excel con una dimensión inflada', async () => {
    const files = unzipSync(buildXlsx([[['Nombre']]]));
    const path = 'xl/worksheets/sheet1.xml';
    files[path] = strToU8(strFromU8(files[path]!)
      .replace('<sheetData>', '<dimension ref="A1:A1048576"/><sheetData>')
      .replace('</sheetData>', '<row r="1048576"><c r="A1048576"><v>1</v></c></row></sheetData>'));
    const started = Date.now();
    const result = await readXlsxText(zipSync(files));
    expect(result).toEqual({ error: XLSX_MESSAGES.tooManyRows });
    expect(Date.now() - started).toBeLessThan(5000);
  }, 5000);

  it('limita las entradas del ZIP aunque su tamaño declarado sea mínimo', async () => {
    const files: Record<string, Uint8Array> = {};
    for (let index = 0; index < XLSX_MAX_ZIP_ENTRIES; index += 1) {
      files[`prueba-${index}.xml`] = new Uint8Array();
    }
    expect(checkXlsx(zipSync(files))).toBeNull();

    files['entrada-adicional.xml'] = new Uint8Array();
    vi.mocked(readSheet).mockClear();
    expect(await readXlsxText(zipSync(files))).toEqual({ error: XLSX_MESSAGES.tooBig });
    expect(readSheet).not.toHaveBeenCalled();
  });
});
