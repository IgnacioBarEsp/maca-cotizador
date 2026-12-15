// Editor de cotización (lote 4, P-50, variante A de Fable) dibujado entero con el sistema base: lo que la florista ve y
// lo que oye el lector. Datos ficticios: tres o más flores de muestra a $10.01 el paquete de 3.
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-native', async () => ({
  ...(await import('./system/testDoubles')).reactNativeDouble,
  AppState: { addEventListener: () => ({ remove() {} }) },
  findNodeHandle: () => null,
}));
vi.mock('react-native-reanimated', async () => (await import('./system/testDoubles')).reanimatedDouble);
vi.mock('./system/paperGrain', () => ({ PAPER_GRAIN: 1 }));
vi.mock('react-native-svg', async () => (await import('./system/testDoubles')).svgDouble);
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }) }));
vi.mock('lucide-react-native', async () => {
  const d = await import('./system/testDoubles');
  return d.lucideDouble([...d.LUCIDE_NAMES, 'Eye', 'EyeOff', 'ChevronLeft']);
});
vi.mock('./sheet', () => ({
  Modal: ({ visible, children }: { visible: boolean; children: ReactNode }) => visible ? createElement('section', { role: 'dialog' }, children) : null,
  KeyboardRoom: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('./textScale', () => ({
  LARGE_TEXT: 1.5, TITLE_MAX_SCALE: 1.3, ONE_LINE_MAX_SCALE: 1.2, useTextScale: () => 1, cappedSize: (size: number) => size,
}));
vi.mock('./art', () => ({ bouquetFor: () => ({}) }));
const shareProps = vi.hoisted(() => ({ last: null as null | { description?: string | null; onChangeDescription?: (text: string) => void } }));
vi.mock('./QuoteShareScreen', () => ({ QuoteShareScreen: (props: typeof shareProps.last) => { shareProps.last = props; return null; } }));
vi.mock('./useImage', () => ({ useImage: () => null, useImageSource: () => ({ uri: null, pending: false }) }));
vi.mock('./kit', () => ({ useReducedMotion: () => false, useBack: () => undefined, Photo: () => null }));
// Monta el editor ya en mostrador sin un atajo en la pantalla (revisión de QA del PR A, m3).
const counterView = vi.hoisted(() => ({ on: false }));
vi.mock('./counterView', () => ({ useCounterView: () => [counterView.on, () => undefined] }));

import { recoverQuoteDraft, type QuoteRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { QuoteFlow, scratchDraftChanged } from './QuoteFlow';
import { readable } from './system/testDoubles';

const FACTORS = [
  { id: 'base', label: '100 %', multiplier: '2.6', isBase: true },
  { id: 'f80', label: '80 %', multiplier: '1.8', isBase: false },
  { id: 'f75', label: '75 %', multiplier: '1.75', isBase: false },
];
const P = ' %';

function renderEditor(count: number, finalPriceCents: number | null = 2603, options: { materials?: object[]; clients?: object[]; clientId?: string } = {}) {
  const lines = Array.from({ length: count }, (_, index) => ({
    type: 'material' as const, materialId: 'flor-' + index, name: 'Flor de muestra ' + (index + 1),
    kind: 'flor', recipeUnit: 'tallo', measure: 'unidad' as const, qty: '1', packagePriceCents: 1001,
    unitsPerPackage: 3, applyFactor: true, seasonApplied: false, note: null,
  }));
  const draft = recoverQuoteDraft({
    entry: 'modelo', modelId: null, variantId: null, clientId: options.clientId ?? null, title: 'Ramo de prueba',
    lines, finalPriceCents,
  }, FACTORS, 'independent');
  const api = {
    phase: 'lista', message: '', change: vi.fn(), ordersEnabled: true,
    catalog: options.materials ? { materials: options.materials, models: [], factors: FACTORS, pricing: { mode: 'independent' } } : null,
    quoteData: { quotes: [], clients: options.clients ?? [], depositPercent: 50 },
  } as unknown as SessionApi;
  return readable(renderToStaticMarkup(createElement(QuoteFlow, {
    api, initial: draft, backLabel: 'Cotizar', onBack() {}, onConvert() {}, onCounter() {}, onOrder() {},
  })));
}

/** El texto que se lee, sin etiquetas: una frase con su importe anidado se lee entera (P-53). */
const plain = (markup: string) => markup.replace(/<[^>]+>/g, '');

describe('P-50 · editor de cotización', () => {
  afterEach(() => { counterView.on = false; });

  it('montado en mostrador no enseña costos ni tarifas: la receta dice cantidades y el pie el anticipo (M1)', () => {
    counterView.on = true;
    const markup = renderEditor(3);
    expect(markup).toContain('Mostrador activo');
    expect(markup).not.toMatch(/Te cuesta|ganas|el tallo|\$3\.3/);
    expect(markup).not.toContain('role="radio"');
    expect(markup).toContain('>1 tallo<');
    expect(markup).toContain('Anticipo para apartar (50' + P + '): ');
    // Caso negativo: fuera de mostrador sí se ven.
    counterView.on = false;
    expect(plain(renderEditor(3))).toContain('Te cuesta $10.01');
  });

  it('montado en mostrador con un precio rebajado pide el motivo ahí mismo, sin enseñar costos (M2)', () => {
    counterView.on = true;
    const low = renderEditor(3, 100);
    expect(low).toMatch(/aria-label="Cliente recurrente"/);
    expect(low).not.toMatch(/Te cuesta|role="radio" aria-label="Al /);
    // Caso negativo: al precio de la regla no hay nada que explicar y el selector no aparece.
    expect(renderEditor(3)).not.toContain('Cliente recurrente');
  });

  it('«Deshacer» del aviso devuelve la línea a su lugar (m3)', () => {
    const flow = readFileSync(join(__dirname, 'QuoteFlow.tsx'), 'utf8');
    expect(flow).toMatch(/onUndo: \(\) => undoRemoval\(removed\)/);
    expect(flow).toMatch(/const undoRemoval = [\s\S]*?restoreQuoteLine\(current\.lines, entry\)[\s\S]*?update\(/);
    expect(flow).toMatch(/<MaterialList [^>]*counter=\{counter\}/);
  });

  // Three lines of 1 tallo at $10.01 the package of 3 cost $10.01; al 100 % is ×2.6 = $26.03 (fictitious).
  it('título, identidad, precio héroe, «Te cuesta · ganas» y las tres tarifas con su porcentaje real', () => {
    const markup = renderEditor(3);
    expect(markup).toMatch(/role="header"[^>]*>Ajustar la cotización</);
    expect(markup).toContain('aria-label="Ramo de prueba, Para: elige a la clienta"');
    expect(markup).toContain('aria-label="Precio de la cotización, en pesos"');
    expect(markup).toContain('value="26.03"');
    expect(plain(markup)).toContain('Te cuesta $10.01 · ganas ');
    expect(markup).toMatch(new RegExp(`role="radio" aria-label="Al 100${P}, \\$26\\.03" aria-checked="true"`));
    expect(markup).toMatch(new RegExp(`role="radio" aria-label="Al 69${P}, \\$18\\.02" aria-checked="false"`));
    expect(markup).toMatch(new RegExp(`role="radio" aria-label="Al 67${P}, \\$17\\.52" aria-checked="false"`));
    expect(markup.match(/aria-checked="true"/g)).toHaveLength(1);
  });

  it('el pie: la cifra con «Ganas» y «Ver para enviar»; la vista de mostrador está a un toque', () => {
    const markup = renderEditor(3);
    expect(markup).toContain('aria-label="$26.03 Ganas $16.02"');
    expect(markup).toMatch(/<button[^>]*aria-label="Ver para enviar"/);
    expect(markup).toMatch(/role="switch"[^>]*aria-checked="false"[^>]*>.*?>Mostrador</);
    expect(markup).not.toMatch(/Descartar|Ver la cotización para enviar|Precios de tu regla · te cuesta/);
  });

  it('la clienta elegida se nombra en la identidad', () => {
    const clients = [{ id: 'c1', name: 'Ana Ficticia', phone: null, channel: 'whatsapp', notes: null, createdAt: '2026-12-01T00:00:00.000Z' }];
    expect(renderEditor(3, 2603, { clients, clientId: 'c1' })).toContain('aria-label="Ramo de prueba, Para: Ana Ficticia"');
  });

  it('la receta entera a la vista, con subtotal por renglón y «+ Agregar flor o insumo»', () => {
    const markup = renderEditor(6);
    for (const index of [1, 2, 3, 4, 5, 6]) expect(markup).toContain(`>Flor de muestra ${index}<`);
    expect(markup).not.toContain('Ver las');
    expect(plain(markup)).toContain('1 tallo · $3.34');
    expect(plain(markup)).toContain('Te cuesta $20.02');
    expect(markup).toContain('aria-label="Agregar flor o insumo"');
  });

  it('el − de cada flor la puede quitar con «Deshacer»; con una sola línea se detiene en uno', () => {
    const markup = renderEditor(3);
    for (const index of [1, 2, 3]) expect(markup).not.toMatch(new RegExp(`aria-label="Quitar uno, Flor de muestra ${index}" aria-disabled`));
    expect(renderEditor(1)).toMatch(/aria-label="Quitar uno, Flor de muestra 1" aria-disabled="true"/);
  });

  it('un precio escrito a mano no marca tarifa y dice el precio al 100 %', () => {
    const markup = renderEditor(3, 2200);
    expect(markup).not.toContain('aria-checked="true"');
    expect(plain(markup)).toContain(`Precio ajustado a mano (regla al 100${P}: $26.03)`);
  });

  it('«Precios de temporada» solo aparece si algún insumo tiene precio de temporada (V6)', () => {
    const plain = { id: 'flor-0', name: 'Flor de muestra 1', active: true, seasonPriceCents: null };
    expect(renderEditor(3, 2603, { materials: [plain] })).not.toContain('Precios de temporada');
    expect(renderEditor(3, 2603, { materials: [{ ...plain, seasonPriceCents: 1500 }] })).toMatch(/role="switch" aria-label="Precios de temporada"/);
  });
});

describe('tarjeta de un Ramo especial (#49)', () => {
  const record = (): QuoteRecord => {
    const draft = recoverQuoteDraft({
      entry: 'cero', modelId: null, variantId: null, clientId: 'clienta', title: 'Ramo especial', finalPriceCents: null,
      lines: [{ type: 'material', materialId: 'rosa', name: 'Rosa de muestra', kind: 'flor', recipeUnit: 'tallo', measure: 'unidad',
        qty: '12', packagePriceCents: 1000, unitsPerPackage: 1, applyFactor: true, seasonApplied: false, note: null }],
    }, FACTORS.slice(0, 1), 'independent');
    const { base: _base, ...values } = draft;
    return {
      ...values, id: 'cotizacion-especial', status: 'borrador', createdBy: 'uid', createdAt: '2026-12-11T10:00:00.000Z', sentAt: null,
      validUntil: null, shareDescription: null, shareDepositPercent: null, sharePhotoKey: null, acceptedAt: null, closedAt: null,
    };
  };
  const show = (quote: QuoteRecord) => {
    const api = { phase: 'lista', catalog: null, quoteData: { quotes: [quote] }, message: '', change: vi.fn() } as unknown as SessionApi;
    renderToStaticMarkup(createElement(QuoteFlow, { api, initial: quote, backLabel: 'Ramo especial', onBack() {}, onConvert() {}, onCounter() {}, onOrder() {} }));
    return shareProps.last!;
  };

  // Revisión nube #49, m3: la lista escrita vivía en el estado de QuoteFlow y se perdía al salir del editor y volver.
  it('la lista escrita a mano sigue ahí al volver a abrir el mismo borrador, y se rehace si cambia la receta', () => {
    const quote = record();
    expect(show(quote).description).toBe('Rosa de muestra, 12 tallos');
    show(quote).onChangeDescription!('Doce rosas de muestra');
    expect(show(quote).description).toBe('Doce rosas de muestra');
    const other = { ...quote, lines: quote.lines.map((line) => ({ ...line, qty: '6' })) };
    expect(show(other).description).toBe('Rosa de muestra, 6 tallos');
  });

  // Revisión nube #49, B1: al enviar, la lista que vio la clienta llega a lo que se guarda.
  it('al enviar, la pantalla de la tarjeta pasa la lista que mostró', () => {
    const source = readFileSync(join(__dirname, 'QuoteShareScreen.tsx'), 'utf8');
    expect(source).toMatch(/transitionQuote\(deps, current\.id, \w+, \{[^}]*description: sharedDescription/);
  });
});


describe('borrador especial reabierto', () => {
  it('detecta flores cambiadas frente a lo guardado y reconoce una receta igual', () => {
    const line = { type: 'material', materialId: 'rosa', qty: '2' };
    const saved = { id: 'borrador', entry: 'cero', lines: [line] };
    expect(scratchDraftChanged({ ...saved, lines: [{ ...line, qty: '3' }] } as never, saved as never)).toBe(true);
    expect(scratchDraftChanged({ ...saved, lines: [{ ...line }] } as never, saved as never)).toBe(false);
    expect(scratchDraftChanged({ ...saved, entry: 'modelo', lines: [] } as never, saved as never)).toBe(false);
  });
});

describe('foco al cerrar una hoja (QA R3 del #404, m1)', () => {
  it('el editor recuerda el destino solo con una hoja abierta y «Seguir editando» lo olvida', () => {
    const source = readFileSync(join(__dirname, 'QuoteFlow.tsx'), 'utf8');
    expect(source).toContain('focusAfterSheet.closing(target, sheetNow.current !== null);');
    expect(source).toMatch(/const keepEditing = \(\) => \{[\s\S]*?focusAfterSheet\.forget\(\);[\s\S]*?focus\('back'\);/);
    expect(source).toMatch(/onClosed=\{sheetClosed\}/);
  });
});
