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
import {
  AddLineButton, CounterBanner, EditorTopBar, IdentityCard, IdentityForm, MaterialList, PriceSummary, RecipeHeader, RecipeLine, SeasonRow, TariffChips,
} from './quoteEditorParts';
import { manualPriceNote, tariffChips, type MaterialLine } from './quoteEditorView';
import { SystemProvider } from './system/SystemProvider';
import { readable } from './system/testDoubles';
import { contrast, palettes, SHADOWS } from './system/tokens';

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

describe('P-50 · barra y mostrador', () => {
  const bar = (counter: boolean) => createElement(EditorTopBar, { backLabel: 'Cotizar', onBack: () => undefined, counter, onToggleCounter: () => undefined });

  it('«‹ Cotizar» y la cápsula «Mostrador» con nombre escrito, como interruptor', () => {
    const off = draw(bar(false));
    expect(off).toContain('aria-label="Regresar a Cotizar"');
    expect(off).toMatch(/role="switch"[^>]*aria-checked="false"/);
    expect(off).toContain('>Mostrador<');
    expect(off).toContain('data-icon="Eye"');
    const on = draw(bar(true));
    expect(on).toMatch(/role="switch"[^>]*aria-checked="true"/);
    expect(on).toContain('>Mostrador activo<');
    expect(on).toContain('data-icon="EyeOff"');
  });

  it('a 100 % la barra va en un renglón (el nombre de «‹» se encoge); al 200 % puede bajar la cápsula', () => {
    // Edge a 360: «Desde un ramo» y «Mostrador activo» bajaban la cápsula a otro renglón a 100 %.
    expect(draw(bar(true))).toMatch(/"flexWrap":"nowrap"/);
    textScale.value = 2;
    expect(draw(bar(true))).toMatch(/"flexWrap":"wrap"/);
  });

  it('la banda de mostrador deja «Mostrar» a la derecha a 100 % y lo baja solo al 200 %', () => {
    expect(draw(createElement(CounterBanner, { onShow: () => undefined }))).toMatch(/"flexWrap":"nowrap"/);
    textScale.value = 2;
    expect(draw(createElement(CounterBanner, { onShow: () => undefined }))).toMatch(/"flexWrap":"wrap"/);
  });

  it('la barra de mostrador dice qué se oculta y deja volver con «Mostrar» de 48', () => {
    const markup = draw(createElement(CounterBanner, { onShow: () => undefined }));
    expect(markup).toContain('Vista de mostrador · costo y ganancia ocultos');
    expect(styleOf(markup, 'Mostrar costo y ganancia').minHeight).toBe(48);
  });
});

describe('P-50 · identidad y precio', () => {
  it('la tarjeta de identidad nombra el ramo y la clienta, o pide elegirla', () => {
    const chosen = draw(createElement(IdentityCard, { title: 'Ramo Luna', clientName: 'Ana Ficticia', photo: null, onPress: () => undefined }));
    expect(chosen).toContain('aria-label="Ramo Luna, Para: Ana Ficticia"');
    // Una fila del sistema con su miniatura, no una tarjeta propia (M3 de la revisión de QA del PR A).
    expect(chosen).toContain('"minHeight":56');
    expect(chosen).toContain('"borderBottomWidth":1');
    expect(chosen).not.toContain('"borderRadius":16');
    const missing = draw(createElement(IdentityCard, { title: 'Ramo Luna', clientName: null, photo: null, onPress: () => undefined }));
    expect(missing).toContain('Para: elige a la clienta');
  });

  it('P-53 (4B, QA #412 M1): la ficha va entre dos filetes en `rule`, sin divisor fino, y la foto con la sombra baja en Día', () => {
    const card = (scheme: 'dia' | 'noche') => draw(createElement(IdentityCard, { title: 'Ramo Luna', clientName: null, photo: 'foto', onPress: () => undefined }), scheme);
    for (const scheme of ['dia', 'noche'] as const) {
      const markup = card(scheme);
      expect(markup).toMatch(new RegExp(`data-testid="identidad-filetes" data-style="\\{"borderTopWidth":1,"borderBottomWidth":1,[^"]*"paddingVertical":4,"alignSelf":"stretch","borderColor":"${palettes[scheme].rule}"\\}"`));
      // Caso negativo: el divisor fino de la fila ya no se dibuja dentro de los filetes.
      expect(markup).toContain('"borderBottomWidth":0');
      expect(markup).not.toContain(`"borderBottomColor":"${palettes[scheme].line}"`);
    }
    expect(card('dia')).toMatch(new RegExp(`data-testid="fila-foto" data-style="\\{"flexShrink":0,"borderRadius":14,"boxShadow":"${SHADOWS.baja.replace(/[()]/g, '\\$&')}"\\}"`));
    expect(card('noche')).toMatch(/data-testid="fila-foto" data-style="\{"flexShrink":0,"borderRadius":14\}"/);
  });

  it('«Te cuesta $400.00 · ganas $640.00», la ganancia en salvia', () => {
    const markup = draw(createElement(PriceSummary, { draft: draft(), counter: false, depositPercent: 50 }));
    expect(plain(markup)).toContain('Te cuesta $400.00 · ganas $640.00');
    // P-53 (§2.10; QA #410 R2, M1): «ganas» en salvia; las cifras en Caslon y `figure`; la frase sigue en la sans.
    expect(markup).toMatch(/"color":"#2F6B4F"\}">ganas</);
    expect(markup).toMatch(/"fontFamily":"LibreCaslonText_400Regular"[^>]*"color":"#1C2630"\}">\$640\.00</);
    expect(markup).toMatch(/"fontFamily":"LibreCaslonText_400Regular"[^>]*"color":"#1C2630"\}">\$400\.00</);
    expect(markup).toMatch(/data-testid="linea-ganancia"[^>]*"fontFamily":"LibreFranklin_400Regular"/);
  });

  it('una pérdida se dice «pierdes», en terracota y sin signo menos', () => {
    const markup = draw(createElement(PriceSummary, { draft: draft(36000), counter: false, depositPercent: 50 }));
    expect(plain(markup)).toContain('Te cuesta $400.00 · pierdes $40.00');
    expect(markup).toMatch(/"color":"#9B2C2C"\}">pierdes</);
    expect(markup).toMatch(/"color":"#1C2630"\}">\$40\.00</);
    expect(markup).not.toContain('-$');
  });

  it('en mostrador no hay costo ni ganancia: el anticipo para apartar', () => {
    const markup = draw(createElement(PriceSummary, { draft: draft(), counter: true, depositPercent: 50 }));
    expect(markup).toContain('Anticipo para apartar (50 %): ');
    expect(markup).toContain('$520.00');
    expect(markup).not.toMatch(/Te cuesta|ganas/);
  });

  it('el presupuesto de la clienta y cuánto se pasa', () => {
    const markup = draw(createElement(PriceSummary, { draft: draft(104000, 80000), counter: false, depositPercent: 50 }));
    expect(plain(markup)).toContain('Presupuesto $800.00 · te pasas $240.00');
    expect(markup).toMatch(/"color":"#9B2C2C"\}"> · te pasas </);
    expect(markup).toMatch(/"fontFamily":"LibreCaslonText_400Regular"[^>]*"color":"#1C2630"\}">\$240\.00</);
  });
});

describe('P-50 · tarifas de un toque', () => {
  it('tres chips con su porcentaje real y su precio; solo la elegida con palomita', () => {
    const value = draft();
    const markup = draw(createElement(TariffChips, { chips: tariffChips(value), note: manualPriceNote(value), onChoose: () => undefined }));
    expect(markup).toContain('role="radiogroup" aria-label="Precios de tu regla"');
    expect(markup).toMatch(/role="radio" aria-label="Al 100 %, \$1,040\.00" aria-checked="true"/);
    expect(markup).toMatch(/role="radio" aria-label="Al 69 %, \$720\.00" aria-checked="false"/);
    expect(markup).toMatch(/role="radio" aria-label="Al 67 %, \$700\.00" aria-checked="false"/);
    expect(markup.match(/data-icon="Check"/g)).toHaveLength(1);
    expect(styleOf(markup, 'Al 100 %, $1,040.00')).toMatchObject({ minHeight: 52, backgroundColor: palettes.dia.pizarraSoft });
    expect(markup).not.toContain('nota-precio-manual');
  });

  it('un precio escrito a mano no marca ninguna y dice el precio al 100 %', () => {
    const value = draft(98000);
    const markup = draw(createElement(TariffChips, { chips: tariffChips(value), note: manualPriceNote(value), onChoose: () => undefined }));
    expect(markup).not.toContain('aria-checked="true"');
    expect(plain(markup)).toContain('Precio ajustado a mano (regla al 100 %: $1,040.00)');
    expect(markup).toMatch(/"fontFamily":"LibreCaslonText_400Regular"[^>]*>\$1,040\.00<\/span>\)/);
    // La nota es una frase: sigue en la sans, solo su importe pasa a Caslon (QA #410 R2, M1).
    expect(markup).toMatch(/data-testid="nota-precio-manual"[^>]*"fontFamily":"LibreFranklin_400Regular"/);
  });

  it('de tres en fondo; al 200 % en una columna', () => {
    const value = draft();
    const chips = () => createElement(TariffChips, { chips: tariffChips(value), note: null, onChoose: () => undefined });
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

  it('«Receta» con lo que cuesta, que se oculta en mostrador', () => {
    const header = draw(createElement(RecipeHeader, { cost: '$400.00', counter: false }));
    expect(plain(header)).toContain('Te cuesta $400.00');
    // §2.10: «Te cuesta» en meta; su importe en Caslon y `figure`.
    expect(header).toMatch(/"fontFamily":"LibreCaslonText_400Regular"[^>]*"color":"#1C2630"\}">\$400\.00</);
    expect(draw(createElement(RecipeHeader, { cost: '$400.00', counter: true }))).not.toContain('Te cuesta');
  });

  const line = (props: Record<string, unknown> = {}) => createElement(RecipeLine, {
    line: ROSA, counter: false, text: '4', invalid: false, canRemove: true, disabled: false, cents: null,
    onStep: () => undefined, onType: () => undefined, onChange: () => undefined, ...props,
  });

  it('cada renglón dice el precio de la unidad y su subtotal; en mostrador solo la cantidad', () => {
    const markup = draw(line());
    expect(markup).toContain('>Rosa roja<');
    expect(plain(markup)).toContain('$100.00 el tallo');
    expect(plain(markup)).toContain('4 tallos · $400.00');
    // §2.10: los importes del renglón en Caslon y `figure`; «el tallo» y «4 tallos» siguen en meta, en la sans.
    expect(markup).toMatch(/"fontFamily":"LibreCaslonText_400Regular"[^>]*"color":"#1C2630"\}">\$100\.00<\/span> el tallo</);
    expect(markup).toMatch(/>4 tallos · <span[^>]*"fontFamily":"LibreCaslonText_400Regular"[^>]*>\$400\.00</);
    expect(markup).toContain('aria-label="Cambiar Rosa roja, $100.00 el tallo, 4 tallos · $400.00"');
    const counter = draw(line({ counter: true }));
    expect(counter).toContain('>4 tallos<');
    expect(counter).not.toMatch(/\$100\.00|\$400\.00/);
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
    expect(styleOf(draw(line()), 'Cambiar Rosa roja, $100.00 el tallo, 4 tallos · $400.00')).toMatchObject({ alignSelf: 'stretch' });
    expect(readFileSync(join(__dirname, 'quoteEditorParts.tsx'), 'utf8')).not.toMatch(/lineInfoStacked: \{[^}]*\bflex\s*:/);
    textScale.value = 1;
    expect(styleOf(draw(line()), 'Cambiar Rosa roja, $100.00 el tallo, 4 tallos · $400.00')).toMatchObject({ flex: 1 });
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

  it('la lista de insumos dice lo que cuesta cada unidad, salvo en mostrador (M1)', () => {
    const rosa = { id: 'rosa', name: 'Rosa roja', active: true, kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 10000, unitsPerPackage: 1, seasonPriceCents: null };
    const list = (counter: boolean) => draw(createElement(MaterialList, { materials: [rosa] as never, query: '', onQuery: () => undefined, useSeasonPrices: false, counter, inRecipe: new Set<string>(), onPick: () => undefined }));
    expect(list(false)).toContain('$100.00 el tallo');
    expect(list(true)).toContain('>Rosa roja<');
    expect(list(true)).not.toMatch(/\$\d/);
  });
});

describe('P-50 · hoja de nombre y clienta', () => {
  const clients = [
    { id: 'c1', name: 'Ana Ficticia', phone: '5550000001', channel: 'whatsapp' as const, notes: null, createdAt: '2026-12-01T00:00:00.000Z' },
    { id: 'c2', name: 'Bea Prueba', phone: null, channel: 'whatsapp' as const, notes: null, createdAt: '2026-12-01T00:00:00.000Z' },
  ];
  const form = (query: string) => createElement(IdentityForm, {
    title: 'Ramo Luna', titleError: null, onTitle: () => undefined, clients, clientId: 'c1', query, onQuery: () => undefined,
    onPick: () => undefined, onCreate: () => undefined, creating: false, createError: null, counterSale: { onPress: () => undefined, disabled: false },
  });

  it('el nombre de la tarjeta, la búsqueda, la clienta elegida y «Venta en tienda»', () => {
    const markup = draw(form(''));
    expect(markup).toContain('Nombre del ramo en la tarjeta');
    expect(markup).toContain('aria-label="Ana Ficticia, 5550000001, Elegida"');
    expect(markup).toContain('aria-label="Bea Prueba"');
    expect(markup).toContain('>Venta en tienda<');
    expect(markup).not.toContain('Crear «');
  });

  it('un nombre nuevo se crea desde la búsqueda', () => {
    const markup = draw(form('Carla Nueva'));
    expect(markup).toContain('aria-label="Crear «Carla Nueva»"');
    expect(markup).not.toContain('Bea Prueba');
  });
});

describe('P-50 · contraste en Noche', () => {
  it('ganancia, pérdida, pizarra de la barra y enlace leen sobre su fondo', () => {
    const c = palettes.noche;
    expect(contrast(c.salvia, c.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.terracota, c.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.pizarra, c.pizarraSoft)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.link, c.surface)).toBeGreaterThanOrEqual(4.5);
    const markup = draw(createElement(PriceSummary, { draft: draft(), counter: false, depositPercent: 50 }), 'noche');
    expect(markup).toContain(`"color":"${c.salvia}"`);
  });
});
