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
vi.mock('./useImage', () => ({ useImage: () => null, useImageSource: () => ({ uri: null, pending: false }) }));
vi.mock('./kit', () => {
  const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  const empty = () => null;
  return {
    BackBar: empty, Button: empty, Notice: block, Photo: empty, RecipeAddRow: () => 'Agregar flor o insumo',
    RecipeRow: ({ name, remove }: { name: string; remove?: { label: string; accessibilityLabel: string } }) =>
      createElement('div', null, name, remove ? createElement('button', { 'aria-label': remove.accessibilityLabel }, remove.label) : null),
    Row: block, SearchBox: empty, Stepper: empty,
    Tap: ({ children, accessibilityRole, accessibilityLabel, checked }: { children?: ReactNode; accessibilityRole?: string; accessibilityLabel?: string; checked?: boolean }) =>
      createElement('div', { role: accessibilityRole, 'aria-label': accessibilityLabel, 'aria-checked': accessibilityRole === 'radio' ? String(Boolean(checked)) : undefined }, children), TextAction: empty, Title: block, Toggle: ({ label }: { label: string }) => createElement('div', null, label),
    useBack: empty, styles: {}, editableLine: {}, editableInputLine: {},
    Screen: ({ children, footer }: { children: ReactNode; footer: ReactNode }) => createElement('div', null, children, footer),
  };
});

const FACTORS = [
  { id: 'base', label: 'Al 100 %', multiplier: '2.6', isBase: true },
  { id: 'mayoreo', label: 'Mayoreo', multiplier: '1.8', isBase: false },
  { id: 'evento', label: 'Evento', multiplier: '1.75', isBase: false },
];

function renderEditor(count: number, finalPriceCents: number | null = 2000, factors = FACTORS.slice(0, 1)) {
  const lines = Array.from({ length: count }, (_, index) => ({
    type: 'material' as const, materialId: 'flor-' + index, name: 'Flor de muestra ' + (index + 1),
    kind: 'flor', recipeUnit: 'tallo', measure: 'unidad' as const, qty: '1', packagePriceCents: 1001,
    unitsPerPackage: 3, applyFactor: true, seasonApplied: false, note: null,
  }));
  const draft = recoverQuoteDraft({
    entry: 'modelo', modelId: null, variantId: null, clientId: null, title: 'Ramo de prueba',
    lines, finalPriceCents,
  }, factors, 'independent');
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

  it('P-03: los precios de la regla y el costo están a la vista, con un check solo en el elegido', () => {
    // Three lines of 1 tallo at $10.01 the package of 3 cost $10.01; Al 100 % is ×2.6 = $26.03 (fictitious).
    const markup = renderEditor(3, 2603, FACTORS);
    expect(markup).toContain('Precios de tu regla · te cuesta $10.01');
    expect(markup).toContain('aria-label="al 100 %, $26.03" aria-checked="true"');
    expect(markup).toContain('aria-label="Mayoreo, $18.02" aria-checked="false"');
    expect(markup).toContain('aria-label="Evento, $17.52" aria-checked="false"');
    expect(markup.match(/aria-checked="true"/g)).toHaveLength(1);
    expect(markup).toContain('Precios de temporada');
    expect(markup).not.toMatch(/Precio de lista|Tu costo ×/);
  });

  it('P-03: un precio escrito a mano no marca ningún precio de la regla y dice dónde queda', () => {
    const markup = renderEditor(3, 2200, FACTORS);
    expect(markup).not.toContain('aria-checked="true"');
    expect(markup).toContain('Tu costo ×2.20 · Entre Mayoreo y al 100 %');
  });

  it('P-03: un borrador antiguo con promoción marca la promoción que mostrará la tarjeta', () => {
    const promo = { id: 'promo', label: 'Promoción de prueba', multiplier: '1.5', isBase: false, isPromo: true };
    const fresh = recoverQuoteDraft({
      entry: 'modelo', modelId: null, variantId: null, clientId: null, title: 'Ramo de prueba', finalPriceCents: null,
      lines: [{ type: 'material', materialId: 'flor', name: 'Flor de muestra', kind: 'flor', recipeUnit: 'tallo', measure: 'unidad',
        qty: '1', packagePriceCents: 1000, unitsPerPackage: 1, applyFactor: true, seasonApplied: false, note: null }],
    }, [...FACTORS, promo], 'independent');
    const promoPrice = fresh.references.find((reference) => reference.isPromo)!.priceCents;
    // Older drafts stored no choice: no `selected` on any reference.
    const legacy = { ...fresh, finalPriceCents: promoPrice, manualPriceReferenceCents: fresh.references[0]!.priceCents,
      references: fresh.references.map(({ selected, ...reference }) => reference) };
    const api = { phase: 'lista', catalog: null, quoteData: null, message: '', change: vi.fn() } as unknown as SessionApi;
    const markup = renderToStaticMarkup(createElement(QuoteFlow, {
      api, initial: legacy, backLabel: 'Cotizar', onBack() {}, onConvert() {}, onCounter() {}, onOrder() {},
    }));
    expect(markup).toMatch(/aria-label="[^"]*Promoción de prueba[^"]*" aria-checked="true"/);
    expect(markup.match(/aria-checked="true"/g)).toHaveLength(1);
    expect(markup).not.toContain('Tu costo ×');
  });

  it('P-03: «Quitar» vive en cada línea, salvo cuando queda una sola', () => {
    const markup = renderEditor(3);
    for (const index of [1, 2, 3]) expect(markup).toContain(`aria-label="Quitar Flor de muestra ${index}">Quitar</button>`);
    expect(renderEditor(1)).not.toContain('>Quitar</button>');
  });
});
