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
    // «Descartar cambios» closes the sheet and then goes where the florist touched; «Seguir editando» forgets it.
    expect(insumo).toMatch(/label: 'Descartar cambios', danger: true, onPress: \(\) => \{[\s\S]*?onDone\(''\);\s*target\?\.\(\);/);
    expect(insumo).toMatch(/label: 'Seguir editando', onPress: \(\) => \{ leaveTo\.current = null; \}/);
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

  it('«‹ Catálogo» dentro de la carga desde Excel también pregunta si hay avance, y sale sin preguntar si no lo hay', () => {
    const screen = source('ImportScreen.tsx');
    const back = screen.slice(screen.indexOf('const back = () => {'), screen.indexOf('useBack(back,'));
    expect(back).toMatch(/if \(progressRef\.current\) \{\s*leaveTo\.current = null;\s*setLeaving\(true\);\s*return;\s*\}/);
    expect(back.indexOf('if (progressRef.current)')).toBeLessThan(back.indexOf("onDone('')"));
  });

  it('decide entre salir, quedarse quieta mientras guarda o preguntar', async () => {
    const { tabLeave } = await import('./tabLeave');
    expect(tabLeave(false, false)).toBe('salir');
    expect(tabLeave(false, true)).toBe('preguntar');
    expect(tabLeave(true, true)).toBe('quedarse');
    expect(tabLeave(true, false)).toBe('quedarse');
  });

  it('la carga desde Excel tiene avance cuando hay archivo leído, lista pegada o catálogo revisado', async () => {
    const { importHasProgress } = await import('./ImportScreen');
    expect(importHasProgress({ source: { kind: 'none' }, pasteText: '', packageReview: false })).toBe(false);
    expect(importHasProgress({ source: { kind: 'none' }, pasteText: '   ', packageReview: false })).toBe(false);
    expect(importHasProgress({ source: { kind: 'none' }, pasteText: 'nombre,tipo\nRosa ficticia,flor', packageReview: false })).toBe(true);
    expect(importHasProgress({ source: { kind: 'file', name: 'precios-ficticios.csv', text: 'x' }, pasteText: '', packageReview: false })).toBe(true);
    expect(importHasProgress({ source: { kind: 'paste', text: 'x' }, pasteText: '', packageReview: false })).toBe(true);
    expect(importHasProgress({ source: { kind: 'none' }, pasteText: '', packageReview: true })).toBe(true);
  });

  it('Root sigue preguntando a la guarda de Catálogo antes de cambiar de pestaña, sin cambios propios', () => {
    const root = source('../shell/Root.tsx');
    expect(root).toMatch(/const canLeaveCurrentTab = \(next: Tab\) => tab !== 'catalogo' \|\| next === 'catalogo' \|\| !catalogGuard\.current\s*\|\| catalogGuard\.current\(\(\) => changeTab\(next\)\);/);
  });
});
