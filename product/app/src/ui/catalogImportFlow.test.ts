import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { SessionApi } from '../shell/useSession';
import { ImportScreen, importStep, IMPORT_STEPS, rowNamesFromSheet, sheetImportNotice, sourceLabelFor } from './ImportScreen';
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
    Body: block,
    ActionRows: block,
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
vi.mock('./OrderKit', () => ({ GoldRibbon: () => createElement('div', { 'data-ribbon': true }) }));

const source = (file: string) => readFileSync(join(__dirname, file), 'utf8');

describe('cargar desde Excel', () => {
  it('Catálogo ofrece alta directa y carga desde Excel al final, y Ajustes no repite la carga', () => {
    const catalog = source('CatalogScreen.tsx');
    expect(catalog).toContain("addLabel: 'Agregar un ramo'");
    expect(catalog).toContain("addLabel: 'Agregar flor o insumo'");
    expect(catalog).toContain('accessibilityLabel="Cargar desde Excel"');
    expect(catalog.match(/ListFooterComponent=\{renderTools\}/g)).toHaveLength(2);
    expect(catalog).toMatch(/openSheet\(\{ kind: 'importar' \}\)/);
    expect(source('AjustesScreen.tsx') + source('settingsRows.ts')).not.toMatch(/Excel|ImportScreen/);
  });

  it('pasa de archivo a revisión y solo permite continuar con un plan cargable', () => {
    expect(IMPORT_STEPS).toEqual(['Elegir archivo', 'Revisar el plan', 'Cargar']);
    expect(importStep(1, 'next', false)).toBe(2);
    expect(importStep(2, 'next', false)).toBe(2);
    expect(importStep(2, 'next', true)).toBe(3);
    expect(importStep(3, 'next', true)).toBe(3);
    expect(importStep(3, 'back', true)).toBe(2);
    expect(importStep(2, 'back', false)).toBe(1);
    expect(importStep(1, 'back', false)).toBeNull();
    expect(source('ImportScreen.tsx')).toContain('<GoldRibbon progress={step / IMPORT_STEPS.length} />');
  });

  it('Catálogo conserva y anuncia el resultado al salir de la carga', () => {
    const catalog = source('CatalogScreen.tsx');
    expect(catalog).toContain('<ImportScreen api={api} onDone={finish} />');
    expect(catalog).toMatch(/const finish = \(text: string\) => \{\s*setNotice\(text\);\s*setOpen\(null\);/);
    expect(catalog).toContain('accessibilityLiveRegion="polite">{notice}</Text>');
    expect(catalog.match(/ListHeaderComponent=\{noticeFor\('(ramos|insumos)'\)\}/g)).toHaveLength(2);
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
    const markup = renderToStaticMarkup(createElement(ImportScreen, { api, onDone() {} }));
    expect(markup).toContain('Elegir archivo CSV');
    expect(markup).toContain('Revisar el plan');
    expect(markup).toContain('disabled=""');
  });

  it('conserva el nombre del selector nativo y usa Lista de Excel solo como respaldo (#179)', () => {
    expect(nativeSheetFileName({ name: 'proveedores-marzo.csv', uri: 'content://doc/99' })).toBe('proveedores-marzo.csv');
    expect(nativeSheetFileName({ uri: 'content://com.android.providers/document/primary%3ADescargas%2Fprecios-abril.csv?foo=1' })).toBe('precios-abril.csv');
    expect(nativeSheetFileName({ uri: 'file:///tmp/precios%20%232.csv?v=1#frag' })).toBe('precios #2.csv');
    expect(nativeSheetFileName({ uri: 'content://com.android.providers.downloads.documents/document/99' })).toBe('Lista de Excel');
    expect(nativeSheetFileName({ uri: 'content://com.android.providers.downloads.documents/' })).toBe('Lista de Excel');
    expect(nativeSheetFileName({ name: ' ', uri: '' })).toBe('Lista de Excel');
    const screenSource = source('ImportScreen.tsx');
    expect(screenSource).toContain('pickerToken');
    expect(screenSource).toContain('footer={recoveryFooter}');
  });
});
