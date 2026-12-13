import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { importCatalogFlexible } from '../../../shared/src/domain/catalog-import-flexible';
import { XLSX_MAX_UNCOMPRESSED_BYTES, XLSX_MESSAGES, checkXlsx, looksLikeXlsx, readXlsxText } from './xlsx';

// Fictitious supply lists only (D-031). The .xlsx files are built here, as Excel writes them at the minimum, so no
// binary fixture is versioned.

type Cell = string | number | boolean | { date: number } | null;

const column = (index: number) => String.fromCharCode(65 + index);
const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function cellXml(value: Cell, ref: string): string {
  if (value === null) return '';
  if (typeof value === 'number') return `<c r="${ref}"><v>${value}</v></c>`;
  if (typeof value === 'boolean') return `<c r="${ref}" t="b"><v>${value ? 1 : 0}</v></c>`;
  if (typeof value === 'object') return `<c r="${ref}" s="1"><v>${value.date}</v></c>`;
  return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escape(value)}</t></is></c>`;
}

function sheetXml(rows: Cell[][], padding = ''): string {
  const body = rows.map((row, r) => `<row r="${r + 1}">${row.map((value, c) => cellXml(value, `${column(c)}${r + 1}`)).join('')}</row>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${body}</sheetData>${padding}</worksheet>`;
}

function buildXlsx(sheets: Cell[][][], padding = ''): Uint8Array {
  const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const files: Record<string, Uint8Array> = {
    '[Content_Types].xml': strToU8(`<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`),
    '_rels/.rels': strToU8(`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
    'xl/workbook.xml': strToU8(`<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="${main}" xmlns:r="${rel}"><sheets>${sheets.map((_, i) => `<sheet name="Hoja${i + 1}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`),
    'xl/_rels/workbook.xml.rels': strToU8(`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${rel}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId99" Type="${rel}/styles" Target="styles.xml"/></Relationships>`),
    'xl/styles.xml': strToU8(`<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="${main}"><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14" applyNumberFormat="1"/></cellXfs></styleSheet>`),
  };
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
    expect(await readXlsxText(ole)).toEqual({ error: XLSX_MESSAGES.oldOrLocked });
  });

  it('un CSV con nombre .xlsx no se manda a la biblioteca', async () => {
    const csv = new TextEncoder().encode('nombre,tipo,unidad,precio_paquete\nRosa ficticia,flor,tallo,20\n');
    expect(looksLikeXlsx(csv)).toBe(false);
    expect(await readXlsxText(csv)).toEqual({ error: XLSX_MESSAGES.notExcel });
  });

  it('un archivo cortado a la mitad dice que puede estar dañado', async () => {
    const whole = buildXlsx([[['nombre', 'tipo', 'unidad', 'precio_paquete'], ['Rosa ficticia', 'flor', 'tallo', 20]]]);
    const cut = whole.slice(0, Math.floor(whole.length / 2));
    expect(await readXlsxText(cut)).toEqual({ error: XLSX_MESSAGES.damaged });
  });

  it('rechaza sin leer un archivo pequeño con XML inflado (el que congelaba la biblioteca)', async () => {
    const bomb = buildXlsx([[['nombre', 'tipo', 'unidad', 'precio_paquete']]], ' '.repeat(XLSX_MAX_UNCOMPRESSED_BYTES + 1));
    expect(bomb.length).toBeLessThan(64 * 1024);
    const started = performance.now();
    expect(await readXlsxText(bomb)).toEqual({ error: XLSX_MESSAGES.tooBig });
    expect(performance.now() - started).toBeLessThan(500);
  });

  it('una primera hoja vacía lo dice', async () => {
    expect(await readXlsxText(buildXlsx([[[]], [['nombre']]]))).toEqual({ error: XLSX_MESSAGES.empty });
  });
});
