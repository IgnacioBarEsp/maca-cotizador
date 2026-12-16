import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({ Platform: { OS: 'web' }, StyleSheet: { create: (styles: object) => styles } }));
vi.mock('expo', () => ({ requireNativeModule: () => ({}) }));
vi.mock('expo-crypto', () => ({}));
// Aquí solo se usan las decisiones de la carga, no su dibujo.
for (const piece of ['BottomSheet', 'Button', 'ListRow', 'Notice', 'SystemProvider', 'TextField', 'Toast', 'TopBar']) vi.doMock(`./system/${piece}`, () => ({}));
vi.mock('./back', () => ({}));

const source = (file: string) => readFileSync(join(__dirname, file), 'utf8');

// #264: changing tabs while editing an insumo or loading from Excel lost the work without asking.
describe('cambiar de pestaña no pierde lo escrito (#264)', () => {
  it('las fichas del ramo y del insumo son pantallas propias: cambiar de pestaña las deja como están y salir con cambios pregunta (#416)', () => {
    const nav = source('../nav/Navigator.tsx');
    expect(nav).toContain('<Stack.Screen name="Ramo" component={BouquetRoute} options={{ gestureEnabled: false }} />');
    expect(nav).toContain('<Stack.Screen name="Insumo" component={SupplyRoute} options={{ gestureEnabled: false }} />');
    expect(nav).toMatch(/usePreventRemove\(dirty && !finished, \(\{ data \}\) => setAction\(data\.action\)\)/);
    // Descartar sigue con la salida que se detuvo; guardar o borrar sale sin volver a preguntar.
    expect(nav).toContain('if (action) navigation.dispatch(action);');
  });

  it('salir de la carga desde Excel con avance pregunta con la ventana de la casa; descartar sale y avisa a Catálogo', () => {
    const screen = source('ImportScreen.tsx');
    expect(screen).toMatch(/<SystemSheet open=\{leaving\} title="¿Salir sin cargar la lista\?" onClose=\{stay\}/);
    expect(screen).toMatch(/destructive label="Descartar la carga" onPress=\{discard\}/);
    expect(screen).toMatch(/const discard = \(\) => \{[\s\S]*?request\.current \+= 1;[\s\S]*?onDone\(''\);/);
    // El botón de atrás del teléfono hace lo mismo que «‹ Catálogo».
    expect(screen).toContain("useBack(back, api.phase === 'lista');");
  });

  it('«‹ Catálogo» dentro de la carga desde Excel decide con importBack antes de salir', () => {
    const screen = source('ImportScreen.tsx');
    const back = screen.slice(screen.indexOf('const back = () => {'), screen.indexOf('useBack(back,'));
    expect(back).toMatch(/importBack\(\{ writing: writing\.current, leaving, progress: progressRef\.current \}\)/);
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
    expect(screen).toMatch(/const stay = \(\) => \{\s*setLeaving\(false\);\s*focusBack\(\);\s*\}/);
    expect(screen).toMatch(/const focusBack = \(\) => \{[\s\S]*?backControl\.current[\s\S]*?setAccessibilityFocus/);
  });

  it('cambiar de pestaña no desmonta Catálogo, así que lo escrito sigue ahí (#416)', () => {
    const nav = source('../nav/Navigator.tsx');
    expect(nav).toContain('<Tabs.Screen name="Catalogo" component={CatalogTab} />');
    expect(nav).not.toMatch(/unmountOnBlur|popToTopOnBlur/);
  });
});
