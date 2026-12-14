import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { SeasonOrder, SeasonQuote } from '../../../shared/src/domain/season-report';
import type { SessionApi } from '../shell/useSession';
import { SeasonResultsScreen } from './SeasonResultsScreen';
import { defaultSeason, readOtherSeason, seasonDatesLine, seasonOrdersOf, seasonResultsView } from './seasonResults';

vi.mock('react-native', () => ({
  AccessibilityInfo: { setAccessibilityFocus: vi.fn() },
  findNodeHandle: () => null,
  StyleSheet: { create: (styles: object) => styles },
  Platform: { OS: 'web' },
  useWindowDimensions: () => ({ width: 360, height: 800, scale: 1, fontScale: 1 }),
  Pressable: ({ children, accessibilityRole, accessibilityLabel }: {
    children: ReactNode | ((state: { pressed: boolean }) => ReactNode); accessibilityRole?: string; accessibilityLabel?: string;
  }) => createElement('button', { role: accessibilityRole, 'aria-label': accessibilityLabel }, typeof children === 'function' ? children({ pressed: false }) : children),
  Text: ({ children }: { children: ReactNode }) => createElement('span', null, children),
  View: ({ children, accessibilityRole, accessibilityLabel }: { children: ReactNode; accessibilityRole?: string; accessibilityLabel?: string }) =>
    createElement('div', { role: accessibilityRole, 'aria-label': accessibilityLabel }, children),
  ScrollView: ({ children }: { children: ReactNode }) => createElement('div', null, children),
  TextInput: () => null,
  Modal: () => null,
}));
vi.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: { children: ReactNode }) => children }));
vi.mock('./art', () => ({ Icon: () => null, bouquetFor: () => ({ kind: 'mix', seed: 1 }) }));
vi.mock('expo-crypto', () => ({}));
vi.mock('./sheet', () => ({ Modal: () => null, KeyboardRoom: () => null }));
vi.mock('./NewClientSheet', () => ({ SheetField: () => null }));
vi.mock('./kit', () => {
  const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  return {
    Body: block, Heading: ({ children }: { children?: ReactNode }) => createElement('h2', null, children), Notice: block,
    displayTitle: {}, editableInputLine: {}, scalableSize: (size: number) => size,
    BackBar: ({ label }: { label: string }) => createElement('nav', null, '‹ ' + label),
    TextAction: ({ label }: { label: string }) => createElement('button', null, label),
    Tap: ({ children, accessibilityLabel }: { children?: ReactNode; accessibilityLabel?: string }) =>
      createElement('div', { 'aria-label': accessibilityLabel }, children),
    Screen: ({ children }: { children?: ReactNode }) => createElement('main', null, children),
    useBack: () => {},
    Button: ({ label }: { label: string }) => createElement('button', null, label),
  };
});

// Ficticio: 14 de diciembre de 2026; la última temporada que empezó es el Día de las Madres.
const today = new Date('2026-12-14T18:00:00Z');
const order = (deliveryDate: string, state: SeasonOrder['state'], totalCents: number, practice = false) => ({ deliveryDate, state, totalCents, practice });
const sent = (status: SeasonQuote['status'], sentAt = '2026-05-03T16:00:00Z'): SeasonQuote => ({ status, sentAt });

const mayOrders = [
  order('2026-05-02', 'pendiente_anticipo', 120000), order('2026-05-03', 'pendiente_anticipo', 200000),
  ...Array.from({ length: 6 }, () => order('2026-05-08', 'confirmado', 150000)),
  ...Array.from({ length: 4 }, () => order('2026-05-09', 'en_produccion', 200000)),
  ...Array.from({ length: 12 }, () => order('2026-05-10', 'entregado', 200000)),
  order('2026-05-09', 'cancelado', 90000), order('2026-05-09', 'entregado', 999900, true), order('2026-06-01', 'entregado', 50000),
];
const mayQuotes = [...Array.from({ length: 19 }, () => sent('aceptada')), ...Array.from({ length: 12 }, () => sent('rechazada')), sent('borrador')];

describe('Resultados de la temporada (P-27 C2, #66)', () => {
  it('elige la última temporada que empezó', () => {
    expect(defaultSeason(new Date('2026-02-10T18:00:00Z'))).toEqual({ kind: 'san-valentin' });
    expect(defaultSeason(new Date('2026-04-30T18:00:00Z'))).toEqual({ kind: 'san-valentin' });
    expect(defaultSeason(today)).toEqual({ kind: 'dia-de-las-madres' });
    expect(defaultSeason(new Date('2027-01-10T18:00:00Z'))).toEqual({ kind: 'dia-de-las-madres' });
  });

  it('normal: cifra grande, por apartar aparte, filas por estado y porcentaje desde 10 enviadas', () => {
    const view = seasonResultsView(mayOrders, mayQuotes, { kind: 'dia-de-las-madres' }, today);
    expect(view.name).toBe('Día de las Madres');
    expect(view.dates).toBe('Entregas del 1 al 10 de mayo');
    expect(view.empty).toBe(false);
    expect(view.sold).toBe('$41,000.00 · 22 pedidos');
    expect(view.toReserve).toBe('$3,200.00 por apartar');
    expect(view.rows.map(({ label, count }) => `${label} ${count}`)).toEqual(['Por apartar 2', 'Apartados 6', 'Armando 4', 'Entregados 12', 'Cancelados 1']);
    expect(view.rows[1]!.accessibilityLabel).toBe('Apartados, 6 pedidos, ver');
    expect(view.quotes.text).toBe('19 de 31 enviadas · 61 %');
  });

  it('menos de 10 enviadas: solo la fracción, sin porcentaje', () => {
    const view = seasonResultsView([order('2026-02-14', 'entregado', 99000)], [sent('aceptada', '2026-02-10T16:00:00Z'), sent('enviada', '2026-02-11T16:00:00Z'), sent('rechazada', '2026-02-12T16:00:00Z')],
      { kind: 'san-valentin' }, today);
    expect(view.sold).toBe('$990.00 · 1 pedido');
    expect(view.toReserve).toBeNull();
    expect(view.quotes.text).toBe('1 de 3 enviadas');
    expect(view.quotes.text).not.toContain('%');
  });

  it('9 enviadas solo dan la fracción; 10 ya dan el porcentaje', () => {
    const quotes = (count: number) => Array.from({ length: count }, (_, i) => sent(i < 5 ? 'aceptada' : 'rechazada'));
    expect(seasonResultsView(mayOrders, quotes(9), { kind: 'dia-de-las-madres' }, today).quotes.text).toBe('5 de 9 enviadas');
    expect(seasonResultsView(mayOrders, quotes(10), { kind: 'dia-de-las-madres' }, today).quotes.text).toBe('5 de 10 enviadas · 50 %');
  });

  it('vacío: sin filas y con la frase de cotizaciones neutra', () => {
    const view = seasonResultsView(mayOrders, [], { kind: 'otra', start: '2026-08-01', end: '2026-08-31' }, today);
    expect(view.empty).toBe(true);
    expect(view.rows).toEqual([]);
    expect(view.dates).toBe('Entregas del 1 al 31 de agosto');
    expect(view.quotes.text).toBe('Ninguna cotización enviada en estas fechas.');
  });

  it('«Otra» lee dos días escritos y rechaza un rango al revés', () => {
    expect(readOtherSeason('20 de febrero', '3/3', today)).toEqual({ kind: 'otra', start: '2026-02-20', end: '2026-03-03' });
    expect(readOtherSeason('20 de diciembre', '6 de enero', new Date('2027-01-10T18:00:00Z')))
      .toEqual({ kind: 'otra', start: '2026-12-20', end: '2027-01-06' });
    expect(readOtherSeason('20 de diciembre', '31 de diciembre', today)).toEqual({ kind: 'otra', start: '2025-12-20', end: '2025-12-31' });
    expect(readOtherSeason('febrero', '3 de marzo', today)).toMatchObject({ at: 'from' });
    expect(seasonDatesLine('2026-02-20', '2026-03-03')).toBe('Entregas del 20 de febrero al 3 de marzo');
  });

  it('una fila lista solo sus pedidos de la temporada, sin los de práctica', () => {
    const list = seasonOrdersOf(mayOrders, { kind: 'dia-de-las-madres' }, today, 'entregados');
    expect(list).toHaveLength(12);
    expect(list.every((item) => !item.practice && item.deliveryDate <= '2026-05-10')).toBe(true);
  });

  it('la pantalla dibuja las tres preguntas, sin cronómetro ni tiempos (D-052)', () => {
    const records = mayOrders.map((item, index) => ({ ...item, id: 'p' + index, folio: 'D1-' + index, description: 'Ramo ficticio' }));
    const api = { phase: 'lista', orderData: { orders: records }, quoteData: { quotes: mayQuotes } } as unknown as SessionApi;
    const html = renderToStaticMarkup(createElement(SeasonResultsScreen, { api, today, onDone() {}, onOpen() {}, onQuote() {} }));
    for (const text of ['Resultados', '¿Cuánto vendí?', '¿Cómo van los pedidos?', '¿Cuántas cotizaciones se aceptaron?',
      '$41,000.00', '22 pedidos', 'aria-label="$41,000.00 · 22 pedidos"', '$3,200.00 por apartar', '19 de 31 enviadas · 61 %', 'Los pedidos cuentan por su fecha de entrega.']) {
      expect(html).toContain(text);
    }
    expect(html).toContain('aria-label="Temporada: Día de las Madres. Entregas del 1 al 10 de mayo. Cambiar"');
    expect(html).toMatch(/role="header" aria-label="Resultados"/);
    expect(html.match(/Los pedidos cuentan por su fecha de entrega/g)).toHaveLength(1);
    expect(html).not.toMatch(/minuto|segundo|cronómetro|tiempo de cotizar|\d+ ?min\b/i);
  });

  it('la pantalla vacía ofrece «Cotizar un ramo»', () => {
    const api = { phase: 'lista', orderData: { orders: [] }, quoteData: { quotes: [] } } as unknown as SessionApi;
    const html = renderToStaticMarkup(createElement(SeasonResultsScreen, { api, today, onDone() {}, onOpen() {}, onQuote() {} }));
    expect(html).toContain('Sin pedidos en Día de las Madres');
    expect(html).toContain('Cotizar un ramo');
    expect(html.match(/>Entregas del 1 al 10 de mayo</g)).toHaveLength(1);
    expect(html).not.toContain('¿Cuánto vendí?');
  });
});
