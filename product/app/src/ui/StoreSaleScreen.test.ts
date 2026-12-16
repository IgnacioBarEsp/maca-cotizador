// La venta en tienda (#416, F6) con las piezas reales del sistema: aquí se leen sus papeles y sus etiquetas.
import { createElement, Fragment, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { Payment } from '../order/payments';
import type { OrderRecord } from '../order/repository';
import type { SessionApi } from '../shell/useSession';
import { StoreSale } from './StoreSale';

vi.mock('react-native', async () => ({
  ...(await import('./system/testDoubles')).reactNativeDouble,
  AccessibilityInfo: { setAccessibilityFocus: vi.fn() },
  Linking: { openURL: vi.fn().mockResolvedValue(undefined) },
  findNodeHandle: () => null,
  StyleSheet: { create: (styles: object) => styles },
  Platform: { OS: 'web' },
  useWindowDimensions: () => ({ width: 360, height: 800, scale: 1, fontScale: 1 }),
  Image: () => null,
  Pressable: ({
    children, disabled, accessibilityRole, accessibilityLabel, 'aria-checked': ariaChecked,
  }: {
    children: ReactNode | ((state: { pressed: boolean }) => ReactNode);
    disabled?: boolean;
    accessibilityRole?: string;
    accessibilityLabel?: string;
    'aria-checked'?: boolean;
  }) => createElement('button', {
    disabled, role: accessibilityRole, 'aria-label': accessibilityLabel, 'aria-checked': ariaChecked,
  }, typeof children === 'function' ? children({ pressed: false }) : children),
  Text: ({ children }: { children: ReactNode }) => createElement('span', null, children),
  View: ({ children, style, testID, accessibilityRole, accessibilityLabel }: {
    children: ReactNode; style?: { borderTopWidth?: number; borderBottomWidth?: number };
    testID?: string; accessibilityRole?: string; accessibilityLabel?: string;
  }) => createElement('div', {
    'data-divider': style?.borderTopWidth || style?.borderBottomWidth || undefined,
    'data-testid': testID, role: accessibilityRole, 'aria-label': accessibilityLabel,
  }, children),
}));
vi.mock('@react-navigation/native', () => ({ useNavigation: () => ({ dispatch: vi.fn() }), usePreventRemove: () => undefined }));
vi.mock('react-native-reanimated', async () => (await import('./system/testDoubles')).reanimatedDouble);
vi.mock('react-native-svg', async () => (await import('./system/testDoubles')).svgDouble);
vi.mock('lucide-react-native', async () => {
  const d = await import('./system/testDoubles');
  return d.lucideDouble([...d.LUCIDE_NAMES, 'ChevronLeft']);
});
vi.mock('./system/BottomSheet', () => ({ SystemSheet: () => null }));
vi.mock('./useImage', () => ({ useImage: () => null, useImageSource: () => ({ uri: null, pending: false }) }));
vi.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));
vi.mock('./art', () => ({ Icon: () => null, bouquetFor: () => ({ kind: 'mix', seed: 1 }) }));
vi.mock('expo-crypto', () => ({}));
vi.mock('./CatalogScreen', () => ({ CatalogRamoCard: () => null, catalogColumns: () => 2 }));
vi.mock('./OrderKit', () => ({
  webWriteStyle: {},
  GoldDrawing: () => null, GoldRibbon: () => null, OrderEmpty: () => null,
  OrderDisclosure: ({ label, children }: { label: string; children: ReactNode }) =>
    createElement('section', { 'aria-label': label }, children),
  PaperSegments: () => null,
  PaperRow: ({ label, detail, selected }: { label: string; detail?: string; selected?: boolean }) =>
    createElement('button', { role: 'radio', 'aria-checked': Boolean(selected) }, [label, detail].filter(Boolean).join(' · ')),
  PaymentRing: () => null,
  TitleFilter: ({ label }: { label: string }) => createElement('h1', null, label),
  EditorialFolio: ({ value }: { value: string }) => createElement('strong', null, value),
  OrderWrite: ({ label, placeholder, value, emphasis }: { label: string; placeholder?: string; value: string; emphasis?: string }) =>
    createElement('input', { 'aria-label': label, placeholder, defaultValue: value, 'data-emphasis': emphasis }),
  ShopDateWrite: ({ label, value }: { label: string; value: string }) => createElement('input', { 'aria-label': label, defaultValue: value }),
}));
vi.mock('./kit', () => {
  const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  return {
    AmountPanel: ({ label, amount, children, stacked }: { label: string; amount: string; children?: ReactNode; stacked?: boolean }) =>
      createElement('section', { 'data-stacked': stacked }, createElement('h2', null, label), createElement('p', null, amount), children),
    Body: block, Eyebrow: block, Heading: block, Title: block, displayTitle: {},
    scalableSize: (size: number) => size,
    Notice: ({ tone, children }: { tone?: string; children?: ReactNode }) => createElement('aside', { 'data-tone': tone }, children),
    Row: block, StateText: block,
    ActionRows: block,
    ActionRow: ({ label, tone, disabled, onPress }: { label: string; tone?: string; disabled?: boolean; onPress?: () => void }) => {
      // R2 de Astra (C): a test may press what was drawn and see what it writes.
      (globalThis as { __presses?: Map<string, () => void> }).__presses?.set(label, onPress ?? (() => undefined));
      return createElement('button', { disabled, 'data-row': tone ?? 'ink' }, label);
    },
    ChevronRow: ({ label, note }: { label: string; note?: string }) => createElement('button', null, label, note ? createElement('small', null, note) : null),
    BackBar: () => null, BackCopy: () => null, ConfirmWindow: () => null, SearchBox: () => null, Toggle: () => null,
    TextAction: () => null,
    Tap: ({ children, accessibilityLabel }: { children?: ReactNode; accessibilityLabel?: string }) =>
      createElement('div', { 'aria-label': accessibilityLabel }, children),
    Screen: ({ children, footer }: { children?: ReactNode; footer?: ReactNode }) => createElement('div', null, children, footer),
    useBack: () => {},
    Photo: ({ uri, fallback }: { uri: string | null; fallback?: { kind: string } }) =>
      createElement('img', { 'data-uri': uri ?? '', 'data-fallback': fallback?.kind ?? '' }),
    RecipeRow: block, styles: {},
    Button: ({ label, disabled, accessibilityLabel, variant, onPress, reason }: { label: string; disabled?: boolean; accessibilityLabel?: string; variant?: string; onPress?: () => void; reason?: string }) => {
      (globalThis as { __presses?: Map<string, () => void> }).__presses?.set(label, onPress ?? (() => undefined));
      // P-53 (B3): el botón del sistema escribe la causa del apagado debajo.
      const button = createElement('button', { disabled, 'aria-label': accessibilityLabel, 'data-variant': variant }, label);
      return disabled && reason ? createElement(Fragment, null, button, createElement('div', null, reason)) : button;
    },
  };
});
vi.mock('./sheet', async (original) => {
  const real = await original<typeof import('./sheet')>();
  return {
    ...real,
    // R2 de Astra (C): with a log in place, every write of the sheet's state is recorded with its resulting value.
    useSheetState: <T,>(name: string, initial: T | (() => T)) => {
      // R3 (T): a test can start a sheet with a value already chosen, as one kept from before the view went stale.
      const preset = (globalThis as { __sheetPreset?: Record<string, unknown> }).__sheetPreset;
      const [value, set] = real.useSheetState<T>(name, preset && name in preset ? preset[name] as T : initial);
      const log = (globalThis as { __sheetSets?: Array<[string, unknown]> }).__sheetSets;
      return [value, log ? (next: T | ((current: T) => T)) => { log.push([name, typeof next === 'function' ? (next as (current: T) => T)(value) : next]); set(next); } : set] as const;
    },
  };
});

const now = new Date('2026-11-29T19:00:00Z');
const order: OrderRecord = {
  id: 'orden-ficticia', quoteId: 'cotizacion-ficticia', folio: 'D4-0142-B', folioReview: true, state: 'confirmado', origin: 'propio',
  modelId: null, clientId: null, description: 'Ramo ficticio de envío', lines: [], stateHistory: [], itemsCents: 800, shippingCents: 200,
  totalCents: 1000, modality: 'envio', deliveryDate: '2026-11-29', deliveryTime: '13:00', shiftId: 't1', pending: false, practice: false,
  createdAt: now.toISOString(), createdBy: 'cuenta-ficticia', fields: { address: 'CALLE_CENTINELA 13, Col. Ficticia, Zamora' },
};
const payment = (amountCents: number): Payment => ({
  id: 'abono-ficticio', orderId: order.id, amountCents, method: 'efectivo', effectiveDate: '2026-11-29', createdAt: now.toISOString(),
  createdBy: 'cuenta-ficticia', note: null, reverses: null,
});
const api = {
  ordersEnabled: true, failed: [], conflicts: [], quoteData: { depositPercent: 50, clients: [] },
  orderData: { orders: [order, { ...order, id: 'otro-ficticio', folio: 'D4-0199', description: 'Otro ramo ficticio', modality: 'recoleccion' }],
    zones: [], shifts: [{ id: 't1', label: 'Turno 1', start: '12:30', end: '14:30', weekdays: [0] }], payments: [payment(400)] },
} as unknown as SessionApi;

describe('Venta en tienda', () => {
  it('muestra la venta en tienda en una sola pantalla sin pasos ni segmentos', () => {
    const wizardApi = { ...api, message: '', quoteData: { ...api.quoteData!, clients: [] } } as unknown as SessionApi;
    const render = (finalPriceCents: number | null) => renderToStaticMarkup(createElement(StoreSale, {
      api: wizardApi,
      source: { kind: 'counter', id: 'venta-ficticia', draft: { title: 'Ramo de mostrador', modelId: null, clientId: null, finalPriceCents } as never },
      orderId: 'nueva-venta', backLabel: 'Ramos', onBack() {}, onFinished() {},
    }));
    const counter = render(1000);
    expect(counter).toContain('Ramo de mostrador');
    expect(counter).toContain('Pago recibido completo');
    expect(counter).toContain('Ya entregado');
    expect(counter).toContain('role="radiogroup" aria-label="Forma de pago"');
    expect(counter).toContain('role="radio" aria-label="Efectivo" aria-checked="true"');
    expect(counter).toContain('role="radio" aria-label="Tarjeta" aria-checked="false"');
    expect(counter).toContain('aria-label="Nombre de quien recibe (opcional)"');
    expect(counter).toContain('aria-label="Nota del pago (opcional)"');
    expect(counter.slice(counter.indexOf('data-testid="pie-de-accion"'))).toContain('<button role="button" aria-label="Registrar venta"');
    expect(counter).not.toContain('Fecha de entrega');
    expect(counter).not.toContain('Escribir dirección');

    const noPrice = render(null);
    expect(noPrice).toContain('<button disabled="" role="button" aria-label="Registrar venta"');
    expect(noPrice).toContain('Revisa el precio de la venta.');
  });
});
