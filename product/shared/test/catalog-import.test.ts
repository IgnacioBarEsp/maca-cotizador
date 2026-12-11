import { describe, expect, it } from 'vitest';
import { IMPORT_MAX_ROWS, draftFields, importCatalog, parseDelimited } from '../src/domain/catalog-import';
import { parseMoney } from '../src/domain/money';
import fixture from './fixtures/catalogo-ficticio.csv?raw';

// Fictitious supply list only (D-031): no MACA names, prices or suppliers.

describe('importación del catálogo (CA-CAT-07)', () => {
  it('produce un material por fila válida y reporta la inválida y el duplicado con su línea', () => {
    const result = importCatalog(fixture);
    expect(result.fatal).toBeNull();
    expect(result.rows).toBe(7);
    expect(result.drafts.map((draft) => draft.line)).toEqual([2, 3, 4, 7, 8]);
    expect(result.invalid).toEqual([
      { line: 5, reason: expect.stringContaining('tipo «planta» no válido') },
      { line: 6, reason: expect.stringContaining('precio «abc» no válido') },
    ]);
    expect(result.duplicates).toEqual([{ line: 7, name: 'ROSA FICTICIA', firstLine: 2 }]);
    // No row is lost: every data row is a draft or an invalid entry.
    expect(result.drafts.length + result.invalid.length).toBe(result.rows);
  });

  it('una fila sin precio dice «falta el precio» (P-04, #245)', () => {
    const result = importCatalog('nombre,tipo,unidad,precio_paquete\nGerbera ficticia,flor,tallo,\nClavel ficticio,flor,tallo,  \n');
    expect(result.invalid).toEqual([{ line: 2, reason: 'falta el precio' }, { line: 3, reason: 'falta el precio' }]);
  });

  it('normaliza tipo, precio, sinónimos, factor y celdas entre comillas', () => {
    const [rose, foliage, card, , paper] = importCatalog(fixture).drafts;
    expect(rose).toMatchObject({ name: 'Rosa ficticia', packagePriceCents: 25000, unitsPerPackage: 10, seasonPriceCents: 32000, applyFactor: true, synonyms: ['rosa roja', 'rosa'] });
    expect(foliage).toMatchObject({ kind: 'follaje', packagePriceCents: 120050, notes: 'Nota con coma, y "comillas"' });
    expect(card).toMatchObject({ kind: 'adicional', applyFactor: false });
    expect(paper).toMatchObject({ unitsPerPackage: 1, applyFactor: false, notes: null });
    expect(draftFields(paper!)).not.toHaveProperty('seasonPriceCents');
  });

  it('acepta celdas copiadas de una hoja de cálculo (tabuladores) con encabezados con acentos', () => {
    const pasted = 'Nombre\tTipo\tUnidad\tPrecio paquete\tUnidades por paquete\tSinónimos\r\nGerbera ficticia\tflor\ttallo\t180\t12\tgerbera\r\n';
    const result = importCatalog(pasted);
    expect(result.fatal).toBeNull();
    expect(result.drafts).toEqual([expect.objectContaining({ line: 2, name: 'Gerbera ficticia', packagePriceCents: 18000, unitsPerPackage: 12, synonyms: ['gerbera'] })]);
  });

  it('reporta como duplicado un nombre que ya está en el catálogo', () => {
    const result = importCatalog(fixture, ['Tarjeta Ficticia']);
    expect(result.duplicates).toContainEqual({ line: 4, name: 'Tarjeta ficticia', firstLine: null });
    expect(result.drafts).toHaveLength(5);
  });

  it('rechaza un texto sin las columnas obligatorias sin producir materiales', () => {
    const result = importCatalog('nombre,precio\nRosa ficticia,10\n');
    expect(result.fatal).toContain('Faltan columnas: tipo, unidad, precio_paquete');
    expect(result.drafts).toEqual([]);
    expect(importCatalog('   \n').fatal).toBe('El texto está vacío.');
  });

  it(`reporta las filas que pasan de ${IMPORT_MAX_ROWS} en lugar de perderlas`, () => {
    const lines = Array.from({ length: IMPORT_MAX_ROWS + 2 }, (_, index) => `Material ficticio ${index},insumo,pieza,1`);
    const result = importCatalog(['nombre,tipo,unidad,precio_paquete', ...lines].join('\n'));
    expect(result.drafts).toHaveLength(IMPORT_MAX_ROWS);
    expect(result.invalid.map((problem) => problem.line)).toEqual([IMPORT_MAX_ROWS + 2, IMPORT_MAX_ROWS + 3]);
  });

  it('conserva el número de línea con saltos dentro de comillas y BOM', () => {
    const rows = parseDelimited('﻿a,b\n"x\ny",z\n\nw,v', ',');
    expect(rows).toEqual([
      { line: 1, cells: ['a', 'b'] },
      { line: 2, cells: ['x\ny', 'z'] },
      { line: 5, cells: ['w', 'v'] },
    ]);
  });

  it('convierte pesos a centavos sin punto flotante', () => {
    expect(parseMoney('0.29')).toBe(29);
    expect(parseMoney('$1,250.5')).toBe(125050);
    expect(parseMoney('1.234')).toBeNull();
  });

  it('acepta la coma solo como separador de miles o como decimal final, nunca adivina', () => {
    expect(parseMoney('12,50')).toBe(1250);
    expect(parseMoney('1,5')).toBe(150);
    expect(parseMoney('1,250')).toBe(125000);
    expect(parseMoney('1,234,567.89')).toBe(123456789);
    for (const bad of ['1,2,3', '1.250,50', '1,2345', '12,3456.7', '1,25,0', '12345678', '10,000,000']) expect(parseMoney(bad), bad).toBeNull();
  });

  it('separa los sinónimos también por comas dentro de una celda entre comillas', () => {
    const [draft] = importCatalog('nombre,tipo,unidad,precio_paquete,sinonimos\nRosa ficticia,flor,tallo,10,"rosa roja, rosa|roja"\n').drafts;
    expect(draft?.synonyms).toEqual(['rosa roja', 'rosa', 'roja']);
  });

  it('una fila con coma decimal y punto y coma se importa con el precio correcto', () => {
    const result = importCatalog('nombre;tipo;unidad;precio_paquete\nRosa ficticia;flor;tallo;12,50\nListón ficticio;insumo;metro;1,2,3\n');
    expect(result.drafts).toEqual([expect.objectContaining({ line: 2, packagePriceCents: 1250 })]);
    expect(result.invalid).toEqual([{ line: 3, reason: expect.stringContaining('precio') }]);
  });
});
