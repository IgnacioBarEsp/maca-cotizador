import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { BudgetOption } from '../../../shared/src/domain/budget';
import type { SessionApi } from '../shell/useSession';
import { BudgetScreen, budgetOptionDetail, budgetOptionFigure, budgetOptionName, budgetOverTop } from './BudgetScreen';

const textScale = vi.hoisted(() => ({ value: 1 }));
const choices = vi.hoisted(() => ({ fits: [] as unknown[], closest: [] as unknown[] }));
const styleOf = (style: unknown) => JSON.stringify(style ?? null);

vi.mock('react-native', () => ({
  Platform: { OS: 'web' },
  StyleSheet: { create: (styles: object) => styles, hairlineWidth: 1 },
  Text: ({ children, style, maxFontSizeMultiplier }: { children?: ReactNode; style?: unknown; maxFontSizeMultiplier?: number }) =>
    createElement('span', { 'data-style': styleOf(style), 'data-max': maxFontSizeMultiplier }, children),
  TextInput: ({ value, accessibilityLabel }: { value?: string; accessibilityLabel?: string }) =>
    createElement('input', { 'aria-label': accessibilityLabel, value, readOnly: true }),
  View: ({ children, style, testID }: { children?: ReactNode; style?: unknown; testID?: string }) =>
    createElement('div', { 'data-style': styleOf(style), 'data-testid': testID }, children),
}));
vi.mock('expo-crypto', () => ({}));
vi.mock('./art', () => ({ bouquetFor: () => ({ kind: 'blush', seed: 1 }), Icon: () => null }));
vi.mock('./useImage', () => ({ useImageSource: () => ({ uri: null, pending: false }) }));
vi.mock('./textScale', () => ({
  LARGE_TEXT: 1.5,
  ONE_LINE_MAX_SCALE: 1.2,
  cappedSize: (size: number, most: number) => `min(${size / 16}rem, ${size * most}px)`,
  useTextScale: () => textScale.value,
}));
vi.mock('./kit', () => {
  const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  return {
    BackBar: ({ label }: { label: string }) => createElement('button', null, label),
    Body: ({ children }: { children?: ReactNode }) => createElement('p', null, children),
    Empty: block,
    Notice: block,
    Photo: () => createElement('img'),
    Screen: block,
    Title: ({ children }: { children?: ReactNode }) => createElement('h1', null, children),
    Tap: ({ accessibilityLabel, children, style }: { accessibilityLabel?: string; children?: ReactNode; style?: unknown }) =>
      createElement('button', { 'aria-label': accessibilityLabel, 'data-style': styleOf(style) }, children),
    useBack: () => {},
  };
});
vi.mock('../quote/repository', () => ({ budgetChoices: () => choices }));

const sol: BudgetOption = {
  modelId: 'sol', variantId: null, variantLabel: null, fullCents: 104000, floorCents: 72000, chargeCents: 90000,
  costCents: 40000, gainCents: 50000, overCents: 0, lastChargedCents: null,
};

describe('renglón de «Por presupuesto» (#48)', () => {
  it('la cifra grande es lo que se cobra y abajo va el 100 % como «normal»', () => {
    expect(budgetOptionFigure(sol, true)).toBe(90000);
    expect(budgetOptionDetail(sol, true)).toBe('normal $1,040.00 · ganas $500.00');
    expect(budgetOptionDetail({ ...sol, lastChargedCents: 95000 }, true)).toBe('normal $1,040.00 · ganas $500.00 · último $950.00');
  });

  it('si se cobra el 100 % el renglón queda igual que antes', () => {
    const luna = { ...sol, fullCents: 78000, chargeCents: 78000, gainCents: 48000, lastChargedCents: 75000 };
    expect(budgetOptionFigure(luna, true)).toBe(78000);
    expect(budgetOptionDetail(luna, true)).toBe('ganas $480.00 · último $750.00');
  });

  it('un ramo que no entra muestra su 100 % y «desde» su precio más bajo', () => {
    expect(budgetOptionFigure(sol, false)).toBe(104000);
    expect(budgetOptionDetail(sol, false)).toBe('desde $720.00');
    expect(budgetOptionName('Ramo Luna', { variantLabel: 'Grande' })).toBe('Ramo Luna · Grande');
  });
});

const api = {
  phase: 'lista',
  message: '',
  catalog: { models: [{ id: 'jardin', name: 'Ramo Jardín', active: true, variants: [], photoKey: null, recipe: [] }] },
  quoteData: { quotes: [] },
} as unknown as SessionApi;

function screen(amount: string): string {
  return renderToStaticMarkup(createElement(BudgetScreen, { api, amount, onChangeAmount() {}, onBack() {}, onPick() {} })).replace(/&quot;/g, '"');
}

/** The data-style of the element that opens with `open` and holds `text`. */
function styleAround(markup: string, open: string, text: string): string {
  const at = markup.indexOf(text);
  const start = markup.lastIndexOf(open, at);
  return markup.slice(start, markup.indexOf('>', start)).replace(/&quot;/g, '"');
}

// Un ramo de cinco cifras: $10,400.00 al 100 %, que se cobra completo con $12,500.00. Datos ficticios.
const jardin: BudgetOption = {
  modelId: 'jardin', variantId: null, variantLabel: null, fullCents: 1040000, floorCents: 700000, chargeCents: 1040000,
  costCents: 400000, gainCents: 640000, overCents: 0, lastChargedCents: null,
};

describe('fila de «Por presupuesto» con texto grande (revisión nube #48, m2)', () => {
  it('desde 150 % apila la foto arriba y el nombre y la cifra usan todo el ancho', () => {
    choices.fits = [jardin];
    textScale.value = 2;
    const stacked = screen('12500');
    expect(styleAround(stacked, '<button', 'Ramo Jardín,')).toContain('"flexDirection":"column"');
    textScale.value = 1;
    const beside = screen('12500');
    expect(styleAround(beside, '<button', 'Ramo Jardín,')).not.toContain('"flexDirection":"column"');
  });

  it('la cifra no se parte y crece con tope: 1.5× apilada y 1.2× junto a la foto, así cabe hasta $9,999,999.99 a 320 dp', () => {
    choices.fits = [jardin];
    textScale.value = 2;
    const stacked = screen('12500');
    expect(stacked).toContain('$10,400.00');
    expect(styleAround(stacked, '<span', '>$10,400.00<')).toContain('data-max="1.5"');
    expect(styleAround(stacked, '<span', '>$10,400.00<')).toContain('min(1.375rem, 33px)');
    textScale.value = 1.3;
    const beside = screen('12500');
    expect(styleAround(beside, '<span', '>$10,400.00<')).toContain('data-max="1.2"');
    expect(styleAround(beside, '<span', '>$10,400.00<')).toContain('min(1.375rem, 26.4px)');
    textScale.value = 1;
  });
});

describe('monto que no se entiende (revisión nube #48, m5)', () => {
  it('«1.250» y ocho cifras dicen que el monto no se entiende y el subrayado se pone rojo', () => {
    choices.fits = [];
    for (const amount of ['1.250', '12,50,0']) {
      const markup = screen(amount);
      expect(markup).toContain('No entiendo ese monto. Escríbelo así: 1250 o 1,250.50.');
      expect(markup).not.toContain('Escribe cuánto tiene la clienta');
      expect(markup).toContain('"borderBottomColor":"#9B2C2C"');
    }
  });

  it('un monto de ocho cifras o más dice el tope, $9,999,999.99, y no que no se entiende (re-revisión 4, nit 4)', () => {
    choices.fits = [];
    for (const amount of ['12345678', '12,345,678', '10000000.50', '$ 99999999']) {
      const markup = screen(amount);
      expect(markup).toContain('Ese monto pasa del tope. El más alto es $9,999,999.99.');
      expect(markup).not.toContain('No entiendo ese monto');
      expect(markup).not.toContain('Escribe cuánto tiene la clienta');
      expect(markup).toContain('"borderBottomColor":"#9B2C2C"');
    }
    const top = screen('9999999.99');
    expect(top).not.toContain('Ese monto pasa del tope');
    expect(top).not.toContain('No entiendo ese monto');
  });

  it('budgetOverTop: solo un monto bien escrito de más de siete cifras enteras', () => {
    for (const text of ['12345678', '12,345,678', '10000000.5', '$99,999,999.99', '12345678,50', '12345678.']) expect(budgetOverTop(text), text).toBe(true);
    for (const text of ['9999999.99', '9,999,999', '1.250', '12,50,0', '1,2345,678', '0012345', '00012345', '0009999999.99', '0001234,50', 'abc', '', '123456789.123']) {
      expect(budgetOverTop(text)).toBe(false);
    }
  });

  it('el campo vacío o en cero conserva la ayuda y el subrayado de lo editable', () => {
    choices.fits = [];
    for (const amount of ['', '0']) {
      const markup = screen(amount);
      expect(markup).toContain('Escribe cuánto tiene la clienta');
      expect(markup).not.toContain('No entiendo ese monto');
      expect(markup).not.toContain('"borderBottomColor":"#9B2C2C"');
    }
  });
});
