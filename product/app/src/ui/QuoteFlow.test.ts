import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { recoverQuoteDraft } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { QuoteFlow } from './QuoteFlow';

vi.mock('react-native', () => {
  const block = ({ children }: { children: ReactNode }) => createElement('div', null, children);
  return {
    StyleSheet: { create: (styles: object) => styles }, Text: block, View: block, AppState: {}, Platform: { OS: 'web' },
    TextInput: ({ value, accessibilityLabel }: { value: string; accessibilityLabel: string }) =>
      createElement('input', { value, readOnly: true, 'aria-label': accessibilityLabel }),
  };
});
vi.mock('./art', () => ({ Icon: () => null, bouquetFor: () => ({}) }));
vi.mock('./ClientsScreen', () => ({ ClientPicker: () => null }));
vi.mock('./QuoteShareScreen', () => ({ QuoteShareScreen: () => null }));
vi.mock('./useImage', () => ({ useImage: () => null }));
vi.mock('./kit', () => {
  const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  const empty = () => null;
  return {
    BackBar: empty, Button: empty, Notice: block, Photo: empty, RecipeAddRow: () => 'Agregar flor o insumo',
    RecipeRow: ({ name }: { name: string }) => createElement('div', null, name),
    Row: block, SearchBox: empty, Stepper: empty, Tap: block, Title: block, useBack: empty, styles: {}, editableLine: {}, editableInputLine: {},
    Screen: ({ children, footer }: { children: ReactNode; footer: ReactNode }) => createElement('div', null, children, footer),
  };
});

function renderEditor(count: number) {
  const lines = Array.from({ length: count }, (_, index) => ({
    type: 'material' as const, materialId: 'flor-' + index, name: 'Flor de muestra ' + (index + 1),
    kind: 'flor', recipeUnit: 'tallo', measure: 'unidad' as const, qty: '1', packagePriceCents: 1001,
    unitsPerPackage: 3, applyFactor: true, seasonApplied: false, note: null,
  }));
  const draft = recoverQuoteDraft({
    entry: 'modelo', modelId: null, variantId: null, clientId: null, title: 'Ramo de prueba',
    lines, finalPriceCents: 2000,
  }, [{ id: 'base', label: 'Al 100 %', multiplier: '2.6', isBase: true }], 'independent');
  const api = { phase: 'lista', catalog: null, quoteData: null, message: '', change: vi.fn() } as unknown as SessionApi;
  return renderToStaticMarkup(createElement(QuoteFlow, {
    api, initial: draft, backLabel: 'Cotizar', onBack() {}, onConvert() {}, onCounter() {}, onOrder() {},
  }));
}

describe('render del editor de cotización', () => {
  it('muestra cuatro flores completas y recorta a tres desde la quinta', () => {
    expect(renderEditor(4)).toContain('Flor de muestra 4');
    expect(renderEditor(4)).not.toContain('Ver las');
    const long = renderEditor(5);
    expect(long).toContain('Flor de muestra 3');
    expect(long).toContain('Ver las 5 flores e insumos');
    expect(long).not.toContain('Flor de muestra 4');
  });

  it('muestra precio, ganancia exacta, receta y acción en reposo', () => {
    const markup = renderEditor(3);
    expect(markup).toContain('Ajustar la cotización');
    expect(markup).toContain('value="20.00"');
    expect(markup).toContain('ganas <div>$9.99</div>');
    expect(markup).toContain('Agregar flor o insumo');
    expect(markup).toContain('Ver tarjeta');
    expect(markup).not.toMatch(/Descartar|Guardar como ramo nuevo/);
  });
});
