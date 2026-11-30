import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { importStep, IMPORT_STEPS, sheetImportNotice } from './ImportScreen';

vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));
vi.mock('expo-crypto', () => ({}));
vi.mock('./kit', () => ({}));
vi.mock('./OrderKit', () => ({}));

const source = (file: string) => readFileSync(join(__dirname, file), 'utf8');

describe('cargar desde Excel', () => {
  it('el menú de Catálogo ofrece agregar o cargar y Ajustes no repite la carga', () => {
    const menu = source('CatalogMenu.tsx');
    const catalog = source('CatalogScreen.tsx');
    expect(menu).toContain('accessibilityLabel="Menú de Catálogo"');
    expect(menu).toContain('accessibilityLabel="Cargar desde Excel"');
    expect(menu).toContain('onAdd();');
    expect(catalog).toMatch(/onImport=\{\(\) => .*setOpen\(\{ kind: 'importar' \}\)/);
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
    expect(catalog).toContain('<Notice tone="ok">{notice}</Notice>');
    expect(sheetImportNotice(1, 0)).toBe('Se cargó 1 flor o insumo.');
    expect(sheetImportNotice(2, 1)).toBe('Se cargaron 2 flores e insumos. 1 fila quedó por corregir.');
  });
});
