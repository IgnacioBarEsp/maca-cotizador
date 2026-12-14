import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('./homeDemoPhotos', () => ({ HOME_DEMO_PHOTOS: { ramo: 1, presupuesto: 2, especial: 3 } }));
const textScale = vi.hoisted(() => ({ value: 1 }));
vi.mock('./textScale', () => ({ LARGE_TEXT: 1.5, useTextScale: () => textScale.value }));
import type { QuoteRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { AjustesScreen } from './AjustesScreen';
import { HomeScreen } from './HomeScreen';

vi.mock('react-native', () => ({
  StyleSheet: { create: (styles: object) => styles, hairlineWidth: 1 },
  Platform: { OS: 'web' },
  Image: ({ style }: { style?: { width?: number; height?: number } }) =>
    createElement('img', { 'data-width': style?.width, 'data-height': style?.height }),
  Text: ({ children }: { children?: ReactNode }) => createElement('span', null, children),
  View: ({ children, style }: { children?: ReactNode; style?: unknown }) => createElement('div', { 'data-style': JSON.stringify(style ?? null) }, children),
}));
vi.mock('./art', () => ({ Icon: ({ name }: { name: string }) => createElement('i', { 'data-icon': name }) }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'fecha' }));
vi.mock('./SpecialDateSheet', () => ({ SpecialDateSheet: () => null }));
vi.mock('./UndoLine', () => ({ UndoLine: () => null, useControlFocus: () => ({ control: () => undefined, focus: () => {} }) }));
vi.mock('./OrderKit', () => ({ BowRule: () => createElement('hr') }));
vi.mock('./DeviceScreen', () => ({ DeviceScreen: () => null }));
vi.mock('./HelpScreen', () => ({ HelpScreen: () => null }));
vi.mock('./PreferencesScreen', () => ({ PreferencesScreen: () => null }));
vi.mock('./QuoteRulesScreen', () => ({ QuoteRulesScreen: () => null }));
vi.mock('./SettingsScreen', () => ({ SettingsScreen: () => null }));
vi.mock('./kit', () => {
  const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  return {
    Button: ({ label }: { label: string }) => createElement('button', { 'aria-label': label }, label),
    Heading: block,
    ActionRows: block,
    ActionRow: ({ label, tone, disabled }: { label: string; tone?: string; disabled?: boolean }) =>
      createElement('button', { disabled, 'data-row': tone ?? 'ink' }, label),
    Notice: ({ tone, children }: { tone?: string; children?: ReactNode }) => createElement('aside', { 'data-tone': tone }, children),
    Row: block,
    ChevronRow: ({ label }: { label: string }) => createElement('button', null, label),
    Field: ({ label }: { label: string }) => createElement('input', { 'aria-label': label }),
    Toggle: ({ label }: { label: string }) => createElement('button', { role: 'switch', 'aria-label': label }, label),
    Screen: block,
    scalableSize: (size: number) => size,
    Title: ({ children }: { children?: ReactNode }) => createElement('h1', null, children),
    Tap: ({ accessibilityLabel, children }: { accessibilityLabel?: string; children?: ReactNode }) =>
      createElement('button', { 'aria-label': accessibilityLabel }, children),
  };
});

function sampleQuote(id: string, status: QuoteRecord['status'], createdAt: string, validUntil: string | null = '2099-12-31'): QuoteRecord {
  return {
    id,
    entry: 'modelo',
    modelId: 'm1',
    variantId: null,
    clientId: 'c1',
    title: `Cotización ${id}`,
    lines: [],
    useSeasonPrices: false,
    costCents: 20000,
    references: [],
    finalPriceCents: 52000,
    manualPriceReferenceCents: null,
    effectiveFactor: null,
    finalReason: null,
    shareImage: false,
    status,
    createdBy: 'florista',
    createdAt,
    sentAt: status === 'enviada' ? createdAt : null,
    validUntil,
    shareDescription: null,
    shareDepositPercent: 50,
    sharePhotoKey: null,
    acceptedAt: null,
    rejectedAt: null,
    closedAt: null,
  } as unknown as QuoteRecord;
}

const baseApi = {
  specialDates: { enabled: false, dates: [] },
  specialDateReminderStatus: 'off',
  phase: 'lista',
  lockNote: '',
  failed: [],
  conflicts: [],
  remindersAvailable: false,
  reminderStatus: 'ready',
  preferences: { vibration: true, reminders: true, motion: 'sistema' },
  catalog: {
    models: [{ id: 'm1', name: 'Ramo de prueba', active: true, variants: [], recipe: [] }],
    materials: [],
    factors: [],
    pricing: { mode: 'independent' },
  },
  quoteData: {
    clients: [{ id: 'c1', name: 'Sofía Mendoza' }],
    quotes: [
      sampleQuote('q1', 'enviada', '2026-12-03T10:00:00Z', '2099-12-31'),
      sampleQuote('q2', 'enviada', '2026-12-02T10:00:00Z', '2026-11-01'),
      sampleQuote('q3', 'borrador', '2026-12-01T10:00:00Z', null),
      sampleQuote('q4', 'borrador', '2026-11-30T10:00:00Z', null),
      sampleQuote('q5', 'aceptada', '2026-11-29T10:00:00Z', '2099-12-31'),
    ],
  },
  setMessage: () => {},
} as unknown as SessionApi;

describe('Inicio de Cotizar A sin barra (#171)', () => {
  it('muestra Desde un ramo en 64 px, futuras en 48 px con Muy pronto, conteo total en Pendientes y Ver todas', () => {
    const markup = renderToStaticMarkup(createElement(HomeScreen, {
      api: baseApi,
      onCatalog() {},
      onBouquets() {},
      onOpenQuote() {},
      onHistory() {},
    }));
    expect(markup).toContain('¿Qué cotizamos hoy?');
    expect(markup).toContain('<img data-width="64" data-height="64"');
    expect(markup.match(/data-width="48" data-height="48"/g)).toHaveLength(2);
    expect(markup).toContain('Por presupuesto');
    expect(markup).toContain('Ramo especial');
    expect(markup).toContain('Muy pronto');
    expect(markup).toContain('Pendientes</div><span>4</span>');
    expect(markup).toContain('Cotización q1');
    expect(markup).toContain('Cotización q2');
    expect(markup).toContain('Cotización q3');
    expect(markup).not.toContain('Cotización q4');
    expect(markup).not.toContain('Cotización q5');
    expect(markup).toContain('aria-label="Cotización q1. Sofía Mendoza, Por responder, 3 de diciembre, $520.00"');
    expect(markup).toContain('aria-label="Ver todas las cotizaciones"');
    expect(markup).toContain('Ver todas');
    expect(markup).not.toContain('Tus cotizaciones');
  });

  it('crece a 64 px independientemente cuando Por presupuesto o Ramo especial se habilitan', () => {
    const budgetOnly = renderToStaticMarkup(createElement(HomeScreen, {
      api: baseApi,
      onCatalog() {},
      onBouquets() {},
      onOpenQuote() {},
      onHistory() {},
      availableWays: { presupuesto() {} },
    }));
    expect(budgetOnly.match(/data-width="64" data-height="64"/g)).toHaveLength(2);
    expect(budgetOnly.match(/data-width="48" data-height="48"/g)).toHaveLength(1);
    expect(budgetOnly).toContain('aria-label="Por presupuesto"');

    const both = renderToStaticMarkup(createElement(HomeScreen, {
      api: baseApi,
      onCatalog() {},
      onBouquets() {},
      onOpenQuote() {},
      onHistory() {},
      availableWays: { presupuesto() {}, especial() {} },
    }));
    expect(both.match(/data-width="64" data-height="64"/g)).toHaveLength(3);
    expect(both).not.toContain('Muy pronto');
  });

  it('con el texto al 150 % o más pone la foto arriba y el título a todo el ancho en cada forma (#190)', () => {
    const render = (scale: number) => {
      textScale.value = scale;
      try {
        return renderToStaticMarkup(createElement(HomeScreen, {
          api: baseApi, onCatalog() {}, onBouquets() {}, onOpenQuote() {}, onHistory() {},
        }));
      } finally {
        textScale.value = 1;
      }
    };
    const column = /flexDirection&quot;:&quot;column/g;
    // The way that opens keeps its chevron beside the photo, above the title, so the title gets the whole width.
    const photoAndChevron = /<div data-style="[^"]*space-between[^"]*"><img data-width="64" data-height="64"\/><i data-icon="chevron"><\/i><\/div>/;
    for (const scale of [1, 1.3]) {
      const markup = render(scale);
      expect(markup.match(column)).toBeNull();
      expect(markup).not.toMatch(photoAndChevron);
    }
    for (const scale of [1.5, 2]) {
      const markup = render(scale);
      expect(markup.match(column)).toHaveLength(2);
      expect(markup).toMatch(photoAndChevron);
      expect(markup.indexOf('data-width="48"')).toBeLessThan(markup.indexOf('Por presupuesto'));
      expect(markup).toContain('Muy pronto');
    }
  });

  it('conserva catálogo vacío y aviso de bloqueo de navegador en Cotizar', () => {
    const emptyApi = {
      ...baseApi,
      lockNote: 'No se pudo bloquear en este navegador.',
      catalog: { ...baseApi.catalog, models: [] },
      quoteData: { clients: [], quotes: [] },
    } as unknown as SessionApi;
    const markup = renderToStaticMarkup(createElement(HomeScreen, {
      api: emptyApi,
      onCatalog() {},
      onBouquets() {},
      onOpenQuote() {},
      onHistory() {},
    }));
    expect(markup).toContain('No se pudo bloquear en este navegador.');
    expect(markup).toContain('Aún no hay ramos');
    expect(markup).toContain('Agregar mis ramos');
    expect(markup).not.toContain('Pendientes');
    expect(markup).toContain('Ver todas');
  });

  it('ordena correctamente marcas de tiempo con y sin milisegundos del mismo estado (#171)', () => {
    const msApi = {
      ...baseApi,
      quoteData: {
        ...baseApi.quoteData,
        quotes: [
          sampleQuote('sin-ms-antigua', 'borrador', '2026-12-03T10:00:00Z', null),
          sampleQuote('sin-ms-media', 'borrador', '2026-12-03T10:00:00.500Z', null),
          sampleQuote('con-ms-reciente', 'borrador', '2026-12-03T10:00:00.900Z', null),
          sampleQuote('mas-vieja', 'borrador', '2026-12-02T10:00:00Z', null),
        ],
      },
    } as unknown as SessionApi;
    const markup = renderToStaticMarkup(createElement(HomeScreen, {
      api: msApi,
      onCatalog() {},
      onBouquets() {},
      onOpenQuote() {},
      onHistory() {},
    }));
    const first = markup.indexOf('Cotización con-ms-reciente');
    const second = markup.indexOf('Cotización sin-ms-media');
    const third = markup.indexOf('Cotización sin-ms-antigua');
    expect(first).toBeGreaterThan(-1);
    expect(second).toBeGreaterThan(first);
    expect(third).toBeGreaterThan(second);
    expect(markup).not.toContain('Cotización mas-vieja');
  });

  it('conserva las alertas accionables de cuenta en Ajustes al retirar BrandBar, ahora en la fila «Guardado y avisos» (#174)', () => {
    const needsPassword = renderToStaticMarkup(createElement(AjustesScreen, {
      api: {
        ...baseApi, session: { linkedCode: 'ficticio' }, report: { state: 'needs_password' }, pending: 0, failed: [], conflicts: [],
        lastPull: { get: () => null, subscribe: () => () => undefined },
      } as unknown as SessionApi,
      onOpenQuote() {},
    }));
    expect(needsPassword).toContain('Guardado y avisos');
    expect(needsPassword).toContain('Escribe otra vez tu contraseña');
    expect(needsPassword).not.toContain('Hay un aviso en «Cuenta».');
  });
});
