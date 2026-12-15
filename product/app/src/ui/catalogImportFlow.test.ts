import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { SessionApi } from '../shell/useSession';
import {
  draftPriceLine, ImportScreen, ListReview, materialsCount, needsExcelFix, planSheet, planSummary, rowNamesFromSheet, rowProblem, sheetImportNotice,
  sourceLabelFor,
} from './ImportScreen';
import { loadHeadline, newFirst, skippedLine, undoNotice } from './catalogLoad';
import { nativeSheetFileName } from '../platform/import-files.native';

vi.mock('react-native', () => ({
  Platform: { OS: 'web' },
  StyleSheet: { create: (styles: object) => styles },
  Text: ({ children }: { children?: ReactNode }) => createElement('span', null, children),
  View: ({ children }: { children?: ReactNode }) => createElement('div', null, children),
}));
vi.mock('expo', () => ({ requireNativeModule: () => ({}) }));
vi.mock('expo-crypto', () => ({}));
vi.mock('./kit', () => {
  const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  return {
    BackBar: ({ label }: { label: string }) => createElement('button', null, label),
    BackCopy: ({ label }: { label: string }) => createElement('span', null, label),
    ConfirmWindow: ({ open, label }: { open: boolean; label: string }) => open ? createElement('div', { role: 'dialog', 'aria-label': label }) : null,
    Body: block,
    ActionRows: block,
    TextAction: ({ label }: { label: string }) => createElement('button', { 'data-text-action': true }, label),
    scalableSize: (size: number) => size,
    ActionRow: ({ label, tone, disabled }: { label: string; tone?: string; disabled?: boolean }) =>
      createElement('button', { disabled, 'data-row': tone ?? 'ink' }, label),
    Button: ({ label, disabled }: { label: string; disabled?: boolean }) => createElement('button', { disabled }, label),
    Field: ({ label, value }: { label: string; value: string }) => createElement('textarea', { 'aria-label': label, defaultValue: value }),
    Heading: block,
    Notice: block,
    Screen: block,
    Title: block,
    useBack: () => {},
  };
});


const source = (file: string) => readFileSync(join(__dirname, file), 'utf8');

describe('cargar desde Excel', () => {
  it('Catálogo ofrece alta directa y carga desde Excel al final, y Ajustes no repite la carga', () => {
    const catalog = source('CatalogScreen.tsx');
    expect(catalog).toContain("addLabel: 'Agregar un ramo'");
    expect(catalog).toContain("addLabel: 'Agregar flor o insumo'");
    expect(catalog).toContain('accessibilityLabel="Cargar desde Excel"');
    // P-54: «Cargar desde Excel» y el interruptor viven al final de Insumos (y en su vacío); Ramos termina en «Archivados».
    expect(catalog.match(/ListFooterComponent=\{renderTools\}/g)).toHaveLength(1);
    expect(catalog).toContain("secondary={{ label: 'Cargar desde Excel', onPress: openImport }}");
    expect(catalog).toMatch(/openSheet\(\{ kind: 'importar', start: /);
    expect(source('AjustesScreen.tsx') + source('settingsRows.ts')).not.toMatch(/Excel|ImportScreen/);
  });

  it('P-04 A: el selector se abre desde Catálogo y la carga es una sola pantalla sin cinta, con una decisión', () => {
    const catalog = source('CatalogScreen.tsx');
    const screen = source('ImportScreen.tsx');
    expect(catalog).toMatch(/onPress=\{openImport\}/);
    expect(catalog).toMatch(/const openImport = \(\) => \{[\s\S]*pickSheetFile\(\)/);
    expect(catalog).toContain('<ImportScreen api={api} start={open.start} onDone={finish} onGuardChange={onGuardChange} />');
    expect(screen).not.toMatch(/GoldRibbon|IMPORT_STEPS|Continuar a la carga|Cargar ahora|Revisar el plan/);
    expect(screen.match(/<Button\b/g)).toHaveLength(3);
    expect(materialsCount(1)).toBe('1 flor o insumo');
    expect(materialsCount(11)).toBe('11 flores e insumos');
    expect(planSummary(11, 1)).toBe('listos para cargar · 1 fila por corregir');
    expect(planSummary(1, 0)).toBe('lista para cargar');
    expect(rowProblem(7, 'falta el precio')).toBe('Fila 7: falta el precio.');
  });

  it('lee el plan de un CSV ficticio: lo listo, lo que queda fuera con su nombre y cómo se lee cada precio', () => {
    const csv = 'nombre,tipo,unidad,precio_paquete,unidades_por_paquete\nRosa ficticia,flor,tallo,450,25\nGerbera ficticia,flor,tallo,,1\nListón ficticio,insumo,metro,8,1\n';
    const plan = planSheet({ kind: 'file', name: 'precios-ficticios.csv', text: csv }, [])!;
    expect(plan.sourceLabel).toBe('precios-ficticios.csv');
    expect(plan.result.drafts.map((draft) => draft.name)).toEqual(['Rosa ficticia', 'Listón ficticio']);
    expect(plan.result.invalid.map((problem) => [problem.line, plan.rowNames.get(problem.line)])).toEqual([[3, 'Gerbera ficticia']]);
    expect(draftPriceLine(plan.result.drafts[0]!)).toBe('$450.00 × 25 tallos');
    expect(draftPriceLine(plan.result.drafts[1]!)).toBe('$8.00 por metro');
    expect(needsExcelFix(plan.result)).toBe(false);
    expect(needsExcelFix(planSheet({ kind: 'paste', text: 'nombre,tipo,unidad,precio_paquete\nSin precio,flor,tallo,\n' }, [])!.result)).toBe(true);
    expect(planSheet({ kind: 'paste', text: '  ' }, [])).toBeNull();
  });

  it('la vista previa de Excel agrupa las columnas usadas y descartadas, una por línea', () => {
    const text = 'Producto\tCategoría\tMedida\tPrecio\tPrecio mayoreo\tProveedor\nRosa ficticia\tflor\ttallo\t20\t15\tTienda ficticia';
    const review = planSheet({ kind: 'file', name: 'precios.xlsx', format: 'xlsx', text }, [])!;
    expect(review.result.drafts).toHaveLength(1);
    const markup = renderToStaticMarkup(createElement(ListReview, { review }));
    expect(markup).toContain('<div><span>Usé:</span><div>Producto → nombre</div><div>Categoría → tipo</div><div>Medida → unidad</div><div>Precio → precio del paquete</div></div>');
    expect(markup).toContain('<div><span>Dejé fuera:</span><div>Precio mayoreo: ya usé «Precio» para el precio del paquete</div><div>Proveedor: no sé qué dato es</div></div>');

    const complete = 'Flor\tTipo\tUnidad\tPrecio\nRosa ficticia\tflor\ttallo\t20';
    const excel = planSheet({ kind: 'file', name: 'precios.xlsx', format: 'xlsx', text: complete }, [])!;
    const excelMarkup = renderToStaticMarkup(createElement(ListReview, { review: excel }));
    expect(excelMarkup).toContain('<div>Flor → nombre</div>');
    expect(excelMarkup).not.toContain('Dejé fuera:');

    const csv = planSheet({ kind: 'file', name: 'precios.csv', text: 'nombre,tipo,unidad,precio_paquete\nRosa ficticia,flor,tallo,20' }, [])!;
    expect(renderToStaticMarkup(createElement(ListReview, { review: csv }))).not.toMatch(/Usé:|Dejé fuera:/);
  });

  it('Catálogo deja lo nuevo primero y marcado, con «Deshacer» y «Agregar» hasta salir o la siguiente carga', () => {
    const catalog = source('CatalogScreen.tsx');
    expect(catalog).toMatch(/const finish = \(text: string, load\?: SheetLoad\) => \{/);
    expect(catalog).toContain("setTab('insumos');");
    expect(catalog).toContain('<Notice text={notice} />');
    expect(catalog).toContain("ListHeaderComponent={noticeFor('ramos')}");
    expect(catalog).toContain("ListHeaderComponent={loadFor('insumos')}");
    expect(catalog).toContain('const row = insumoRow(item, newSet.has(item.id));');
    expect(catalog).toContain("openInsumo(null, entry.name ?? '');");
    expect(catalog).toContain('undoImport(deps, lastLoad.created)');
    // A load stopped half way still marks what entered and says why (review Minor 1).
    expect(catalog).toContain("setNotice(load.stopped ?? '');");
    // A picker closed without any event frees «Cargar desde Excel» when the page gets focus back (review Minor 2).
    expect(catalog).toContain('pickerRelease.current = releaseOnReturn(() => { picking.current = false; });');
    // «Nuevo» is one word of state in ink, no box (P-54, §2.9): the row's `status`, drawn by ListRow.
    expect(catalog).toMatch(/<ListRow title=\{row\.title\} status=\{row\.status\}/);
    expect(newFirst([{ id: 'a' }, { id: 'b' }, { id: 'c' }], ['c', 'b']).map((item) => item.id)).toEqual(['c', 'b', 'a']);
    expect(newFirst([{ id: 'a' }], []).map((item) => item.id)).toEqual(['a']);
    // The file name never splits at its hyphen and stays with «de» (review Minor 4).
    expect(loadHeadline(11, 'precios-ficticios.csv')).toBe('Cargaste 11 de\u00a0precios-\u2060ficticios.csv');
    expect(loadHeadline(11, 'precios-ficticios.csv').replace(/[\u00a0\u2060]/g, (c) => (c === '\u00a0' ? ' ' : ''))).toBe('Cargaste 11 de precios-ficticios.csv');
    expect(loadHeadline(2, 'Lista pegada')).toBe('Cargaste 2 de tu lista pegada');
    expect(skippedLine({ line: 7, name: 'Gerbera ficticia', reason: 'Falta el precio.' })).toBe('Gerbera ficticia quedó fuera: falta el precio.');
    expect(skippedLine({ line: 9, name: null, reason: 'Falta el nombre.' })).toBe('La fila 9 quedó fuera: falta el nombre.');
    expect(undoNotice(11, [])).toBe('Quitaste 11 flores e insumos de esa carga.');
    expect(undoNotice(1, ['Gerbera ficticia'])).toBe('Quitaste 1 flor o insumo de esa carga. «Gerbera ficticia» se quedó: cambió desde la carga o ya está en un ramo.');
    expect(undoNotice(0, ['Rosa ficticia', 'Lirio ficticio', 'Gerbera ficticia'])).toBe('No se quitó nada de esa carga. «Rosa ficticia», «Lirio ficticio» y «Gerbera ficticia» se quedaron: cambiaron desde la carga o ya están en un ramo.');
    expect(sheetImportNotice(1, 0)).toBe('Se cargó 1 flor o insumo.');
    expect(sheetImportNotice(2, 1)).toBe('Se cargaron 2 flores e insumos. 1 fila quedó por corregir.');
  });

  it('identifica archivo o Lista pegada y extrae nombres por fila para la recuperación (#179)', () => {
    expect(sourceLabelFor({ kind: 'none' })).toBe('');
    expect(sourceLabelFor({ kind: 'file', name: 'precios-borrador.csv', text: '' })).toBe('precios-borrador.csv');
    expect(sourceLabelFor({ kind: 'paste', text: 'nombre,tipo' })).toBe('Lista pegada');
    const names = rowNamesFromSheet('nombre,tipo,unidad,precio_paquete\nGirasol grande,flor,tallo,abc\nListón satinado,insumo,metro,10\n,flor,tallo,10');
    expect(names.get(2)).toBe('Girasol grande');
    expect(names.get(3)).toBe('Listón satinado');
    expect(names.has(4)).toBe(false);

    const api = { phase: 'lista', catalog: { materials: [], models: [] }, message: '', setMessage() {}, change: vi.fn() } as unknown as SessionApi;
    const markup = renderToStaticMarkup(createElement(ImportScreen, { api, start: { kind: 'empty' }, onDone() {} }));
    // The button no longer says «CSV» because it also opens .xlsx; the line under the rows says which files it takes.
    expect(markup).toContain('>Elegir archivo<');
    expect(markup).not.toContain('Elegir archivo CSV');
    expect(markup).toContain('Pegar celdas');
    expect(markup).not.toContain('Cargar 0');
  });

  it('conserva el nombre del selector nativo y usa Lista de Excel solo como respaldo (#179)', () => {
    expect(nativeSheetFileName({ name: 'proveedores-marzo.csv', uri: 'content://doc/99' })).toBe('proveedores-marzo.csv');
    expect(nativeSheetFileName({ uri: 'content://com.android.providers/document/primary%3ADescargas%2Fprecios-abril.csv?foo=1' })).toBe('precios-abril.csv');
    expect(nativeSheetFileName({ uri: 'file:///tmp/precios%20%232.csv?v=1#frag' })).toBe('precios #2.csv');
    expect(nativeSheetFileName({ uri: 'content://com.android.providers.downloads.documents/document/99' })).toBe('Lista de Excel');
    expect(nativeSheetFileName({ uri: 'content://com.android.providers.downloads.documents/' })).toBe('Lista de Excel');
    expect(nativeSheetFileName({ name: ' ', uri: '' })).toBe('Lista de Excel');
    const screenSource = source('ImportScreen.tsx');
    expect(screenSource).toContain('request.current !== mine');
    expect(screenSource).toContain('label="Elegir archivo o pegar celdas" onPress={clear}');
  });
});
