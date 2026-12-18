import { describe, expect, it } from 'vitest';
import { importCatalog } from '../src/domain/catalog-import';
import { headerWord, importCatalogFlexible, readSheetFlexible, sheetCellText, sheetRowsToText } from '../src/domain/catalog-import-flexible';
import fixture from './fixtures/catalogo-ficticio.csv?raw';

// Fictitious supply lists only (D-031): no MACA names, prices or suppliers.

describe('lectura flexible de una lista de insumos (prototipo nube/importar-flexible)', () => {
  it('con los encabezados de la app da exactamente lo mismo que importCatalog', () => {
    const { reading, result } = importCatalogFlexible(fixture, ['Tarjeta Ficticia']);
    expect(reading.fatal).toBeNull();
    expect(reading.columns.every((column) => column.how === 'exacto')).toBe(true);
    expect(result).toEqual(importCatalog(fixture, ['Tarjeta Ficticia']));
  });

  it('lee columnas en cualquier orden y con otras palabras', () => {
    const sheet = [
      'Precio\tMedida\tProducto\tPiezas por paquete\tCategoría',
      '$180.00\tTallos\tGerbera ficticia\t12\tFlores',
      '95\tpzas.\tBase ficticia\t1\tMaterial',
      '60\tmts\tListón ficticio\t\tinsumos',
    ].join('\n');
    const { reading, result } = importCatalogFlexible(sheet);
    expect(reading.columns.map((column) => [column.header, column.column, column.how])).toEqual([
      ['Precio', 'precio_paquete', 'sinonimo'],
      ['Medida', 'unidad', 'sinonimo'],
      ['Producto', 'nombre', 'sinonimo'],
      ['Piezas por paquete', 'unidades_por_paquete', 'sinonimo'],
      ['Categoría', 'tipo', 'sinonimo'],
    ]);
    expect(reading.rewrittenCells).toBe(6);
    expect(result.invalid).toEqual([]);
    expect(result.drafts).toEqual([
      expect.objectContaining({ line: 2, name: 'Gerbera ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 18000, unitsPerPackage: 12 }),
      expect.objectContaining({ line: 3, name: 'Base ficticia', kind: 'insumo', recipeUnit: 'pieza', packagePriceCents: 9500 }),
      expect.objectContaining({ line: 4, name: 'Listón ficticio', kind: 'insumo', recipeUnit: 'metro', unitsPerPackage: 1 }),
    ]);
  });

  it('salta los títulos de arriba y conserva el número de fila de la hoja', () => {
    const sheet = [
      'Lista de precios ficticia',
      'Actualizada el 1 de diciembre',
      '',
      'Nombre,Tipo,Unidad,Costo',
      'Clavel ficticio,flor,tallo,12',
      'Clavel sin precio,flor,tallo,',
      'Total,,,12',
    ].join('\r\n');
    const { reading, result } = importCatalogFlexible(sheet);
    expect(reading.headerLine).toBe(4);
    expect(reading.skippedLines).toEqual([1, 2]);
    expect(result.drafts.map((draft) => draft.line)).toEqual([5]);
    expect(result.invalid).toEqual([
      { line: 6, reason: 'falta el precio' },
      { line: 7, reason: expect.stringContaining('tipo «» no válido') },
    ]);
    expect(result.drafts.length + result.invalid.length).toBe(result.rows);
  });

  it('conserva la fila aunque una celda entre comillas ocupe varias líneas, también en columnas que no se usan', () => {
    const sheet = 'Proveedor;Nombre;Tipo;Unidad;Precio\n"Proveedor\nficticio";Rosa ficticia;flor;tallo;20\nOtro;Lirio ficticio;flor;tallo;35\n';
    const { reading, result } = importCatalogFlexible(sheet);
    expect(reading.columns[0]).toMatchObject({ header: 'Proveedor', column: null, how: 'ignorada', why: 'no sé qué dato es' });
    expect(result.drafts.map((draft) => [draft.line, draft.name])).toEqual([[2, 'Rosa ficticia'], [4, 'Lirio ficticio']]);
  });

  it('usa una sola columna por dato y dice cuál dejó fuera', () => {
    const sheet = 'Nombre\tTipo\tUnidad\tPrecio\tCosto paquete\tUnidades\nRosa ficticia\tflor\ttallo\t25\t250\t10\n';
    const { reading, result } = importCatalogFlexible(sheet);
    expect(reading.columns[3]).toMatchObject({ column: null, how: 'ignorada', why: 'ya usé «Costo paquete» para el precio del paquete' });
    expect(result.drafts[0]).toMatchObject({ packagePriceCents: 25000, unitsPerPackage: 10 });
  });

  it('avisa qué precio usó cuando dos encabezados pueden ser el precio del paquete', () => {
    const sheet = 'Nombre,Tipo,Unidad,Precio mayoreo,Precio\nRosa ficticia,flor,tallo,15,20\n';
    const { reading, result } = importCatalogFlexible(sheet);
    expect(reading.columns[3]).toMatchObject({ header: 'Precio mayoreo', column: null, why: 'ya usé «Precio» para el precio del paquete' });
    expect(reading.columns[4]).toMatchObject({ header: 'Precio', column: 'precio_paquete' });
    expect(result.drafts[0]?.packagePriceCents).toBe(2000);
  });

  it.each(['Precio unitario', 'Costo unitario'])('no usa «%s» como precio del paquete ni «Temporada» como precio de temporada', (unitPrice) => {
    const sheet = `Nombre,Tipo,Unidad,${unitPrice},Temporada\nRosa ficticia,flor,tallo,20,30\n`;
    const { reading, result } = importCatalogFlexible(sheet);
    expect(reading.columns.slice(3).map(({ how }) => how)).toEqual(['ignorada', 'ignorada']);
    expect(reading.missing).toEqual(['precio_paquete']);
    expect(result.drafts).toEqual([]);
  });

  it('no toma «Cantidad» ni «Existencias» como piezas por paquete', () => {
    const sheet = 'Nombre,Tipo,Unidad,Precio,Cantidad,Existencias\nRosa ficticia,flor,tallo,250,40,3\n';
    const { reading, result } = importCatalogFlexible(sheet);
    expect(reading.columns.slice(4).map((column) => column.how)).toEqual(['ignorada', 'ignorada']);
    expect(result.drafts[0]).toMatchObject({ unitsPerPackage: 1 });
  });

  it('pide la columna que falta y acepta un valor para toda la lista', () => {
    const sheet = 'Producto,Precio\nGirasol ficticio,40\nAstromelia ficticia,55\n';
    const missing = importCatalogFlexible(sheet);
    expect(missing.reading.missing).toEqual(['tipo', 'unidad']);
    expect(missing.result.fatal).toContain('No encontré la columna de tipo, unidad');
    expect(missing.result.drafts).toEqual([]);

    const chosen = importCatalogFlexible(sheet, [], { defaults: { tipo: 'flor', unidad: 'tallo' } });
    expect(chosen.reading.defaulted).toEqual({ tipo: 'flor', unidad: 'tallo' });
    expect(chosen.result.drafts.map((draft) => [draft.line, draft.kind, draft.recipeUnit])).toEqual([[2, 'flor', 'tallo'], [3, 'flor', 'tallo']]);
  });

  it('la persona puede corregir una columna o quitarla', () => {
    const sheet = 'Clave,Descripción,Tipo,Unidad,Precio,Notas\nA-1,Rosa ficticia,flor,tallo,20,de prueba\n';
    const guessed = readSheetFlexible(sheet);
    expect(guessed.columns[1]).toMatchObject({ column: 'nombre', how: 'sinonimo' });

    const { reading, result } = importCatalogFlexible(sheet, [], { overrides: { 0: 'nombre', 5: null } });
    expect(reading.columns[0]).toMatchObject({ column: 'nombre', how: 'persona' });
    expect(reading.columns[1]).toMatchObject({ column: null, why: 'ya usé «Clave» para nombre' });
    expect(reading.columns[5]).toMatchObject({ column: null, why: 'la quitaste' });
    expect(result.drafts[0]).toMatchObject({ name: 'A-1', notes: null });
  });

  it('deja tal cual un tipo o una unidad que no reconoce, para que la fila salga con su razón', () => {
    const sheet = 'Nombre,Tipo,Unidad,Precio\nCaja ficticia,insumo,saco,30\nMaceta ficticia,planta,pieza,90\n';
    const { reading, result } = importCatalogFlexible(sheet);
    expect(reading.rewrittenCells).toBe(0);
    expect(result.invalid).toEqual([
      { line: 2, reason: expect.stringContaining('unidad «saco» no válida') },
      { line: 3, reason: expect.stringContaining('tipo «planta» no válido') },
    ]);
  });

  it('acepta caja y cajas como la misma unidad válida', () => {
    const sheet = 'Nombre,Tipo,Unidad,Precio\nRosa roja,insumo,caja,30\nRosa blanca,insumo,cajas,35\n';
    const { result } = importCatalogFlexible(sheet);
    expect(result.invalid).toEqual([]);
    expect(result.drafts.map(d => d.recipeUnit)).toEqual(['caja', 'caja']);
  });
  it('explica cuando no hay encabezados reconocibles', () => {
    // «flor» alone reads as a name header; one datum is not enough to take a data row for the header.
    expect(readSheetFlexible('Rosa ficticia,flor,tallo,20\nLirio ficticio,flor,tallo,35\n').fatal).toContain('No encontré una fila de encabezados');
    expect(readSheetFlexible('  \n').fatal).toBe('El texto está vacío.');
  });

  it('normaliza los encabezados sin acentos, puntos ni espacios de más', () => {
    expect(headerWord('  U. M. ')).toBe('u_m');
    expect(headerWord('Precio ($) por paquete')).toBe('precio_por_paquete');
    expect(headerWord('Sinónimos')).toBe('sinonimos');
  });
});

describe('hoja de cálculo a texto (fase 2, .xlsx)', () => {
  it('escribe cada celda como la ve la persona', () => {
    expect(sheetCellText(12.299999999999999)).toBe('12.3');
    expect(sheetCellText(1200.5)).toBe('1200.5');
    expect(sheetCellText(0.125)).toBe('0.125');
    expect(sheetCellText(true)).toBe('sí');
    expect(sheetCellText(false)).toBe('no');
    expect(sheetCellText(new Date(Date.UTC(2026, 1, 14)))).toBe('14/02/2026');
    expect(sheetCellText(null)).toBe('');
    expect(sheetCellText(Number.NaN)).toBe('');
  });

  it('conserva las filas vacías para que la línea sea la fila de Excel y aplana saltos dentro de una celda', () => {
    const text = sheetRowsToText([
      ['Nombre', 'Tipo', 'Unidad', 'Precio'],
      [],
      ['Rosa\nficticia', 'flor', 'tallo', 20],
      ['Lirio "ficticio"', 'flor', 'tallo', 35, null, null],
    ]);
    expect(text).toBe('Nombre\tTipo\tUnidad\tPrecio\n\nRosa ficticia\tflor\ttallo\t20\n"Lirio ""ficticio"""\tflor\ttallo\t35\n');
    expect(importCatalogFlexible(text).result.drafts.map((draft) => [draft.line, draft.name])).toEqual([[3, 'Rosa ficticia'], [4, 'Lirio "ficticio"']]);
  });
});
