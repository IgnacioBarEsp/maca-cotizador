import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({ Platform: { OS: 'web' }, StyleSheet: { create: (styles: object) => styles } }));
vi.mock('expo', () => ({ requireNativeModule: () => ({}) }));
vi.mock('expo-crypto', () => ({}));
vi.mock('./kit', () => ({ scalableSize: (size: number) => size }));

const source = (file: string) => readFileSync(join(__dirname, file), 'utf8');

// #264: changing tabs while editing an insumo or loading from Excel lost the work without asking.
describe('cambiar de pestaña no pierde lo escrito (#264)', () => {
  it('Catálogo pasa la guarda de pestaña a la ficha del insumo y a la carga desde Excel, como a la del ramo', () => {
    const catalog = source('CatalogScreen.tsx');
    expect(catalog).toMatch(/<RamoScreen [^>]*onGuardChange=\{onGuardChange\}/);
    expect(catalog).toMatch(/<InsumoScreen [^>]*onGuardChange=\{onGuardChange\}/);
    expect(catalog).toMatch(/<ImportScreen [^>]*onGuardChange=\{onGuardChange\}/);
  });

  it('la ficha del insumo se registra como guarda, la suelta al cerrarse y, al descartar, sigue a la pestaña tocada', () => {
    const insumo = source('InsumoScreen.tsx');
    expect(insumo).toMatch(/onGuardChange\?: \(guard: null \| \(\(onLeave\?: \(\) => void\) => boolean\)\) => void/);
    expect(insumo).toContain('onGuardChange?.(requestTabLeave);');
    expect(insumo).toContain('return () => onGuardChange?.(null);');
    expect(insumo).toMatch(/const requestTabLeave = useCallback\([\s\S]*tabLeave\(guardRef\.current\.saving, guardRef\.current\.dirty\)/);
    // «Descartar cambios» closes the sheet and then goes where the florist touched; «Cancelar» forgets it (P-54: ConfirmSheet).
    expect(insumo).toMatch(/confirmLabel="Descartar cambios"[\s\S]*?onConfirm=\{\(\) => \{[\s\S]*?onDone\(''\);\s*target\?\.\(\);/);
    expect(insumo).toMatch(/onCancel=\{\(\) => \{ leaveTo\.current = null; setStep\('form'\); \}\}/);
  });

  it('la carga desde Excel se registra como guarda y pregunta con la ventana de la casa antes de perder el avance', () => {
    const screen = source('ImportScreen.tsx');
    expect(screen).toMatch(/onGuardChange\?: \(guard: null \| \(\(onLeave\?: \(\) => void\) => boolean\)\) => void/);
    expect(screen).toContain('onGuardChange?.(requestTabLeave);');
    expect(screen).toContain('return () => onGuardChange?.(null);');
    expect(screen).toMatch(/const requestTabLeave = useCallback\([\s\S]*tabLeave\(writing\.current, progressRef\.current\)/);
    expect(screen).toMatch(/<ConfirmWindow open=\{leaving\}/);
    expect(screen).toMatch(/label: 'Descartar la carga', danger: true, onPress: \(\) => \{[\s\S]*?onDone\(''\);\s*target\?\.\(\);/);
  });

  it('«‹ Catálogo» dentro de la carga desde Excel decide con importBack antes de salir', () => {
    const screen = source('ImportScreen.tsx');
    const back = screen.slice(screen.indexOf('const back = () => {'), screen.indexOf('useBack(back,'));
    expect(back).toMatch(/importBack\(\{ writing: writing\.current, leaving, progress: progressRef\.current \}\)/);
  });

  it('decide entre salir, quedarse quieta mientras guarda o preguntar', async () => {
    const { tabLeave } = await import('./tabLeave');
    expect(tabLeave(false, false)).toBe('salir');
    expect(tabLeave(false, true)).toBe('preguntar');
    expect(tabLeave(true, true)).toBe('quedarse');
    expect(tabLeave(true, false)).toBe('quedarse');
  });

  it('la carga desde Excel tiene avance solo cuando hay algo que cargar o una lista pegada en curso', async () => {
    const { importHasProgress } = await import('./ImportScreen');
    const base = { canLoad: false, failed: false, pasting: false, pasteText: '' };
    expect(importHasProgress(base)).toBe(false);
    // A read list, a pasted list or a reviewed catalog with rows ready to load.
    expect(importHasProgress({ ...base, canLoad: true })).toBe(true);
    // Writing the list by hand counts while the paste field is open, not blank.
    expect(importHasProgress({ ...base, pasting: true, pasteText: 'nombre,tipo\nRosa ficticia,flor' })).toBe(true);
    expect(importHasProgress({ ...base, pasting: true, pasteText: '   ' })).toBe(false);
    // Review M1: after a failed load «Volver a Catálogo» leaves without asking, so the tab and «‹ Catálogo» do too.
    expect(importHasProgress({ ...base, canLoad: true, failed: true })).toBe(false);
    // Review m1: «Corrige el archivo en Excel» or a rejected catalog has nothing to load.
    expect(importHasProgress({ ...base, canLoad: false })).toBe(false);
    // Review m2: text left behind after «Elegir archivo o pegar celdas» is not on screen any more.
    expect(importHasProgress({ ...base, pasting: false, pasteText: 'nombre,tipo\nRosa ficticia,flor' })).toBe(false);
  });

  it('«‹ Catálogo» en la carga: quieta mientras carga, cierra la ventana abierta, pregunta con avance y si no, sale', async () => {
    const { importBack } = await import('./ImportScreen');
    expect(importBack({ writing: true, leaving: false, progress: true })).toBe('quedarse');
    expect(importBack({ writing: false, leaving: true, progress: true })).toBe('cerrar');
    expect(importBack({ writing: false, leaving: false, progress: true })).toBe('preguntar');
    expect(importBack({ writing: false, leaving: false, progress: false })).toBe('salir');
  });

  it('al cerrar la ventana de la carga el foco vuelve a «‹ Catálogo», como en el ramo y el insumo (revisión M2)', () => {
    const screen = source('ImportScreen.tsx');
    expect(screen).toMatch(/onClose=\{\(\) => \{\s*setLeaving\(false\);\s*focusBack\(\);\s*\}\}/);
    expect(screen).toMatch(/const focusBack = \(\) => \{[\s\S]*?backControl\.current[\s\S]*?setAccessibilityFocus/);
  });

  it('Root sigue preguntando a la guarda de Catálogo antes de cambiar de pestaña, sin cambios propios', () => {
    const root = source('../shell/Root.tsx');
    expect(root).toMatch(/const canLeaveCurrentTab = \(next: Tab\) => tab !== 'catalogo' \|\| next === 'catalogo' \|\| !catalogGuard\.current\s*\|\| catalogGuard\.current\(\(\) => changeTab\(next\)\);/);
  });
});
