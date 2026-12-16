// Lote 4 · P-50: las piezas del editor de cotización dibujadas con el sistema base, en Día y Noche y al 200 %. Datos
// ficticios: rosa a $100.00 el tallo (×2.6 = $1,040.00 por 4 tallos), como en datos.js del prototipo.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

const textScale = vi.hoisted(() => ({ value: 1 }));
vi.mock('react-native', async () => (await import('./system/testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./system/testDoubles')).reanimatedDouble);
vi.mock('react-native-svg', async () => (await import('./system/testDoubles')).svgDouble);
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }) }));
vi.mock('lucide-react-native', async () => {
  const d = await import('./system/testDoubles');
  return d.lucideDouble([...d.LUCIDE_NAMES, 'Eye', 'EyeOff', 'ChevronLeft']);
});
vi.mock('./kit', () => ({ useReducedMotion: () => false }));
vi.mock('./sheet', () => ({
  Modal: ({ visible, children }: { visible: boolean; children: ReactNode }) => visible ? createElement('section', { role: 'dialog' }, children) : null,
  KeyboardRoom: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('./textScale', () => ({
  LARGE_TEXT: 1.5, TITLE_MAX_SCALE: 1.3, ONE_LINE_MAX_SCALE: 1.2, useTextScale: () => textScale.value, cappedSize: (size: number) => size,
}));

import { recoverQuoteDraft } from '../quote/repository';
import { AddLineButton, BudgetLine, PriceSummary, RecipeLine, SeasonRow, TariffChips } from './quoteEditorParts';
import { tariffChips, type MaterialLine } from './quoteEditorView';
import { SystemProvider } from './system/SystemProvider';
import { readable } from './system/testDoubles';
import { contrast, palettes } from './system/tokens';

function draw(node: ReactElement, scheme: 'dia' | 'noche' = 'dia') {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion: false }, node)));
}

/** El estilo aplanado del primer control con ese nombre, leído del HTML ya legible. */
/** El texto que se lee, sin etiquetas: una frase con su importe anidado se lee entera. */
const plain = (markup: string) => markup.replace(/<[^>]+>/g, '');

function styleOf(markup: string, label: string): Record<string, unknown> {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`aria-label="${escaped}"[^>]*?data-style="(\\{.*?\\})"(?=[ >/])`).exec(markup);
  return match ? JSON.parse(match[1]!) as Record<string, unknown> : {};
}

afterEach(() => { textScale.value = 1; });

const FACTORS = [
  { id: 'base', label: '100 %', multiplier: '2.6', isBase: true },
  { id: 'f80', label: '80 %', multiplier: '1.8', isBase: false },
  { id: 'f75', label: '75 %', multiplier: '1.75', isBase: false },
];
const ROSA: MaterialLine = {
  type: 'material', materialId: 'rosa', name: 'Rosa roja', kind: 'flor', recipeUnit: 'tallo', measure: 'unidad', qty: '4',
  packagePriceCents: 10000, unitsPerPackage: 1, applyFactor: true, seasonApplied: false, note: null,
} as MaterialLine;

function draft(finalPriceCents: number | null = 104000, budgetCents: number | null = null) {
  const base = recoverQuoteDraft({ entry: 'modelo', modelId: null, variantId: null, clientId: null, title: 'Ramo Luna', lines: [ROSA], finalPriceCents }, FACTORS, 'independent');
  return { ...base, budgetCents };
}

describe('la hoja del precio (#416, paso 3)', () => {
  it('«Te cuesta $400.00 · tu ganancia: $640.00», sin color en la ganancia', () => {
    const markup = draw(createElement(PriceSummary, { draft: draft() }));
    expect(plain(markup)).toContain('Te cuesta $400.00 · tu ganancia: $640.00');
    // #416, 5.3: el verde es solo de lo pagado y lo entregado.
    expect(markup).not.toContain('#2F6B4F');
    expect(markup).toMatch(/"fontFamily":"PublicSans_600SemiBold"[^>]*"color":"#1F2933"\}">\$640\.00</);
    expect(markup).toMatch(/"fontFamily":"PublicSans_600SemiBold"[^>]*"color":"#1F2933"\}">\$400\.00</);
    expect(markup).toMatch(/data-testid="linea-ganancia"[^>]*"fontFamily":"PublicSans_400Regular"/);
  });

  it('una pérdida se dice «pierdes», en terracota y sin signo menos', () => {
    const markup = draw(createElement(PriceSummary, { draft: draft(36000) }));
    expect(plain(markup)).toContain('Te cuesta $400.00 · pierdes $40.00');
    expect(markup).toMatch(/"color":"#9B2C2C"\}">pierdes</);
    expect(markup).toMatch(/"color":"#1F2933"\}">\$40\.00</);
    expect(markup).not.toContain('-$');
  });

  it('el presupuesto de la clienta y cuánto se pasa', () => {
    const markup = draw(createElement(BudgetLine, { draft: draft(104000, 80000) }));
    expect(plain(markup)).toContain('Presupuesto $800.00 · te pasas $240.00');
    expect(markup).toMatch(/"color":"#9B2C2C"\}"> · te pasas </);
    expect(markup).toMatch(/"fontFamily":"PublicSans_600SemiBold"[^>]*"color":"#1F2933"\}">\$240\.00</);
  });
});

describe('P-50 · tarifas de un toque', () => {
  it('tres chips con el nombre que les da la florista y su precio; solo la elegida con palomita', () => {
    const value = draft();
    const markup = draw(createElement(TariffChips, { chips: tariffChips(value), onChoose: () => undefined }));
    expect(markup).toContain('role="radiogroup" aria-label="Precios de tu regla"');
    expect(markup).toMatch(/role="radio" aria-label="100 %, \$1,040\.00" aria-checked="true"/);
    expect(markup).toMatch(/role="radio" aria-label="80 %, \$720\.00" aria-checked="false"/);
    expect(markup).toMatch(/role="radio" aria-label="75 %, \$700\.00" aria-checked="false"/);
    expect(markup.match(/data-icon="Check"/g)).toHaveLength(1);
    expect(styleOf(markup, '100 %, $1,040.00')).toMatchObject({ minHeight: 52, backgroundColor: palettes.dia.pizarraSoft });
  });

  it('de tres en fondo; al 200 % en una columna', () => {
    const value = draft();
    const chips = () => createElement(TariffChips, { chips: tariffChips(value), onChoose: () => undefined });
    expect(draw(chips())).toContain('"flexDirection":"row","flexWrap":"wrap"');
    textScale.value = 2;
    expect(draw(chips())).toContain('"flexDirection":"column"');
  });
});

describe('P-50 · temporada y receta', () => {
  it('el interruptor de temporada dice si se aplica', () => {
    const off = draw(createElement(SeasonRow, { on: false, onChange: () => undefined }));
    expect(off).toMatch(/role="switch" aria-label="Precios de temporada"[^>]*aria-checked="false"/);
    expect(off).toContain('Hay insumos con precio en temporada');
    expect(draw(createElement(SeasonRow, { on: true, onChange: () => undefined }))).toContain('Aplicado en insumos con precio en temporada');
  });

  const line = (props: Record<string, unknown> = {}) => createElement(RecipeLine, {
    line: ROSA, text: '4', invalid: false, canRemove: true, disabled: false,
    onStep: () => undefined, onType: () => undefined, onChange: () => undefined, ...props,
  });

  it('cada renglón dice solo la cantidad: los costos viven en la hoja del precio', () => {
    const markup = draw(line());
    expect(markup).toContain('aria-label="Cambiar Rosa roja, 4 tallos"');
    expect(markup).not.toMatch(/\$\d/);
  });

  it('− y + de 48 alrededor de la cifra escrita; el − de la última línea se detiene en uno', () => {
    const markup = draw(line());
    expect(styleOf(markup, 'Quitar uno, Rosa roja')).toMatchObject({ width: 48, height: 48 });
    expect(markup).toContain('aria-label="Cantidad de Rosa roja, en tallos"');
    expect(markup).not.toMatch(/aria-label="Quitar uno, Rosa roja"[^>]*disabled/);
    const last = draw(line({ canRemove: false, line: { ...ROSA, qty: '1' }, text: '1' }));
    expect(last).toMatch(/aria-label="Quitar uno, Rosa roja" aria-disabled="true"/);
  });

  it('al 200 % el renglón se apila: el nombre arriba, el selector debajo', () => {
    textScale.value = 2;
    expect(draw(line())).toContain('"flexDirection":"column","alignItems":"flex-start"');
    // Edge al 200 %: react-native-web traduce `flex: 0` a «0 1 0%»; en la columna el nombre medía 48 y el selector se
    // montaba sobre el subtotal. El doble no lo ve, así que se revisa el estilo escrito: apilado, sin `flex`.
    expect(styleOf(draw(line()), 'Cambiar Rosa roja, 4 tallos')).toMatchObject({ alignSelf: 'stretch' });
    expect(readFileSync(join(__dirname, 'quoteEditorParts.tsx'), 'utf8')).not.toMatch(/lineInfoStacked: \{[^}]*\bflex\s*:/);
    textScale.value = 1;
    expect(styleOf(draw(line()), 'Cambiar Rosa roja, 4 tallos')).toMatchObject({ flex: 1 });
  });

  it('«+ Agregar flor o insumo» es un botón terciario del sistema; en el tope dice por qué ya no agrega (m2)', () => {
    const markup = draw(createElement(AddLineButton, { onPress: () => undefined, disabled: false }));
    expect(markup).toContain('aria-label="Agregar flor o insumo"');
    expect(Number(styleOf(markup, 'Agregar flor o insumo').minHeight)).toBeGreaterThanOrEqual(48);
    const full = draw(createElement(AddLineButton, { onPress: () => undefined, disabled: true, reason: 'La receta llegó a su tope de 40 renglones.' }));
    expect(full).toContain('La receta llegó a su tope de 40 renglones.');
    // Caso negativo: encendido no dice causa.
    expect(markup).not.toContain('tope');
  });

});

describe('P-50 · contraste en Noche', () => {
  it('ganancia, pérdida, pizarra de la barra y enlace leen sobre su fondo', () => {
    const c = palettes.noche;
    expect(contrast(c.salvia, c.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.terracota, c.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.pizarra, c.pizarraSoft)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.link, c.surface)).toBeGreaterThanOrEqual(4.5);
  });
});
