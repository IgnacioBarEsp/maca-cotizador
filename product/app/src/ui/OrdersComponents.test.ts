import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Linking } from 'react-native';
import { describe, expect, it, vi } from 'vitest';
import type { Payment } from '../order/payments';
import type { OrderRecord } from '../order/repository';
import type { SessionApi } from '../shell/useSession';
import { OrderReceiptScreen } from './OrderReceiptScreen';
import { QuoteShareScreen } from './QuoteShareScreen';
import type { QuoteRecord } from '../quote/repository';
import { OrderOutcome } from './OrderOutcome';
import { OrderPayments, overpayment, PaymentReview, paymentGuard } from './OrderPayments';
import { OrderDetail, orderStep, paymentSavedLine, paymentSavedNotice } from './OrderDetail';
import { floristError } from '../shell/floristError';
import { REFRESH_FAILED } from '../shell/session-action';
import { TextAction } from './kit';
import { buildCleanDeliveryInput, isValidCalendarDate, OrderDepositFields, OrderWizard } from './OrderWizard';
import { StoreSale } from './StoreSale';
import { acceptedWithoutOrder, agendaAmount, AgendaResults, OrdersScreen } from './OrdersScreen';
import { QuoteHistoryScreen } from './QuoteLists';

vi.mock('react-native', () => ({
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
  View: ({ children, style }: { children: ReactNode; style?: { borderTopWidth?: number; borderBottomWidth?: number } }) =>
    createElement('div', { 'data-divider': style?.borderTopWidth || style?.borderBottomWidth || undefined }, children),
}));
vi.mock('./useImage', () => ({ useImage: () => null, useImageSource: () => ({ uri: null, pending: false }) }));
vi.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: { children: ReactNode }) => children }));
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
    TextAction: vi.fn(({ label, disabled }: Parameters<typeof TextAction>[0]) =>
      createElement('button', { disabled, 'data-row': 'text' }, label)),
    Tap: ({ children, accessibilityLabel }: { children?: ReactNode; accessibilityLabel?: string }) =>
      createElement('div', { 'aria-label': accessibilityLabel }, children),
    Screen: ({ children, footer }: { children?: ReactNode; footer?: ReactNode }) => createElement('div', null, children, footer),
    useBack: () => {},
    Photo: ({ uri, fallback }: { uri: string | null; fallback?: { kind: string } }) =>
      createElement('img', { 'data-uri': uri ?? '', 'data-fallback': fallback?.kind ?? '' }),
    RecipeRow: block, styles: {},
    Button: ({ label, disabled, accessibilityLabel, variant, onPress }: { label: string; disabled?: boolean; accessibilityLabel?: string; variant?: string; onPress?: () => void }) => {
      (globalThis as { __presses?: Map<string, () => void> }).__presses?.set(label, onPress ?? (() => undefined));
      return createElement('button', { disabled, 'aria-label': accessibilityLabel, 'data-variant': variant }, label);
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

describe('Pedido sin enviar y autoría (lote 1, veredicto de Fable)', () => {
  const detail = (session: object | null, overrides: Partial<OrderRecord> = {}) => renderToStaticMarkup(createElement(OrderDetail, {
    api: { ...api, phase: 'lista', session, orderData: { ...api.orderData, payments: [payment(400)] } } as unknown as SessionApi,
    order: { ...order, ...overrides }, onBack() {}, onAgenda() {}, recovered: false,
  }));

  it('sin cuenta no ofrece guardar en una cuenta que no existe', () => {
    const markup = detail({ dataScope: 'local', linkedCode: null, author: 'cuenta-ficticia' }, { pending: true });
    expect(markup).not.toContain('Por guardar en tu cuenta');
    expect(markup).not.toContain('Volver a intentar');
  });

  it('con cuenta, lo que falta enviar se dice y se puede reintentar', () => {
    const markup = detail({ dataScope: 'scope-1', linkedCode: 'D4', author: 'cuenta-ficticia' }, { pending: true });
    expect(markup).toContain('Por guardar en tu cuenta');
  });

  it('lo que anotó la propia usuaria dice «tú», y lo de otra cuenta «tu socia»', () => {
    expect(detail({ dataScope: 'scope-1', linkedCode: 'D4', author: 'cuenta-ficticia' })).toContain('Lo anotaste tú');
    expect(detail({ dataScope: 'scope-1', linkedCode: 'D4', author: 'otra-cuenta' })).toContain('Lo anotó tu socia');
  });
});

describe('segunda revisión de Astra (R2, #402)', () => {
  const staleApi = (message: string) => ({ ...api, phase: 'lista', message, viewStale: message === REFRESH_FAILED, setMessage() {}, quoteData: { ...api.quoteData, quotes: [] },
    orderData: { ...api.orderData!, payments: [payment(400)] } }) as unknown as SessionApi;

  it('Blocker 2: con la vista sin releer no muestra un saldo viejo ni ofrece acciones que dependen de él', () => {
    const stale = renderToStaticMarkup(createElement(OrderDetail, { api: staleApi(REFRESH_FAILED), order, onBack() {}, onAgenda() {}, recovered: false }));
    expect(stale).not.toContain('Falta cobrar');
    expect(stale).not.toContain('$6.00');
    expect(stale).toContain('El saldo se ve al volver a leer el pedido.');
    expect(stale).toMatch(/<button disabled=""[^>]*>Comprobante del pedido/);
    expect(stale).toMatch(/<button disabled=""[^>]*>Empezar a armar/);
    const fresh = renderToStaticMarkup(createElement(OrderDetail, { api: staleApi(''), order, onBack() {}, onAgenda() {}, recovered: false }));
    expect(fresh).toContain('Falta cobrar');
    expect(fresh).not.toMatch(/<button disabled=""[^>]*>Comprobante del pedido/);
  });

  it('A: el comprobante no se proyecta ni se comparte hasta una lectura buena', () => {
    const stale = renderToStaticMarkup(createElement(OrderReceiptScreen, { api: staleApi(REFRESH_FAILED), order, onBack() {} }));
    expect(stale).toContain(REFRESH_FAILED);
    expect(stale).not.toContain('Total');
    expect(stale).not.toContain('>Compartir</button>');
    expect(renderToStaticMarkup(createElement(OrderReceiptScreen, { api: staleApi(''), order, onBack() {} }))).toContain('Total');
  });

  it('Major 2 (R3): la agenda no reclama un saldo viejo mientras la vista no se relee', () => {
    expect(agendaAmount('confirmado', 48000n, true)).toEqual({ amount: 'Saldo por leer', paid: false });
    expect(agendaAmount('confirmado', 0n, true)).toEqual({ amount: 'Saldo por leer', paid: false });
    expect(agendaAmount('cancelado', 0n, true)).toEqual({ amount: 'Cancelado', paid: false });
    const away = { ...staleApi(''), viewStale: true } as unknown as SessionApi;
    const markup = renderToStaticMarkup(createElement(AgendaResults, { api: away, tab: 'hoy', query: '', now, onOpen() {} }));
    expect(markup).not.toMatch(/Falta \$|>Pagado</);
    expect(markup).toContain('Saldo por leer');
  });

  it('Major 2 (R3): un cancelado no muestra lo pagado viejo y ofrece volver a leer', () => {
    const cancelled = { ...order, state: 'cancelado', fields: { ...order.fields, cancelOutcome: 'reembolso' } } as OrderRecord;
    const away = { ...staleApi(''), viewStale: true } as unknown as SessionApi;
    const markup = renderToStaticMarkup(createElement(OrderDetail, { api: away, order: cancelled, onBack() {}, onAgenda() {}, recovered: false }));
    expect(markup).not.toContain('$4.00');
    expect(markup).toContain('Lo pagado se ve al volver a leer el pedido.');
    expect(markup).toContain('>Volver a leer el pedido</button>');
  });

  it('R y S (R3): textos de releer, Entrega ofrece releer y cada botón apagado dice su causa', () => {
    const away = { ...staleApi(''), viewStale: true } as unknown as SessionApi;
    const detail = renderToStaticMarkup(createElement(OrderDetail, { api: away, order, onBack() {}, onAgenda() {}, recovered: false }));
    expect(detail).not.toContain('volver a entrar');
    expect(detail).toContain('El saldo se ve al volver a leer el pedido.');
    expect(detail).toContain('Se activa al volver a leer el pedido.');
    expect(REFRESH_FAILED).not.toContain('Vuelve a entrar');
    const delivery = renderToStaticMarkup(createElement(OrderOutcome, { api: away, order, mode: 'delivery', busy: false, run() {}, onBack() {},
      amountDue: '$480.00', onCollect() {} }));
    expect(delivery).toContain('>Volver a leer el pedido</button>');
    expect(delivery).not.toContain('Entregar con saldo pendiente');
    expect(delivery).toContain('Se activa al volver a leer el pedido.');
  });

  it('T (R3): con un acuerdo ya elegido, «Confirmar cancelación» sigue apagado mientras la vista no se relee', () => {
    const g = globalThis as { __sheetPreset?: Record<string, unknown> };
    g.__sheetPreset = { 'cancel.outcome': 'reembolso' };
    try {
      const away = { ...staleApi(''), viewStale: true } as unknown as SessionApi;
      const fresh = { ...staleApi(''), viewStale: false } as unknown as SessionApi;
      const props = { order, mode: 'cancel' as const, busy: false, run() {}, onBack() {} };
      expect(renderToStaticMarkup(createElement(OrderOutcome, { ...props, api: fresh }))).not.toMatch(/<button disabled=""[^>]*>Confirmar cancelación/);
      const markup = renderToStaticMarkup(createElement(OrderOutcome, { ...props, api: away }));
      expect(markup).toMatch(/<button disabled=""[^>]*>Confirmar cancelación/);
      expect(markup).toContain('Se activa al volver a leer el pedido.');
    } finally {
      delete g.__sheetPreset;
    }
  });

  describe('R5 (AA): releer se ve ocupado, dice si falla y el aviso nunca se repite', () => {
    it('«Volver a leer» se ve ocupado mientras lee y dice si falló', async () => {
      const { rereadLook } = await import('./StaleViewNotice');
      expect(rereadLook('idle', 'Volver a leer el pedido', false)).toEqual({ label: 'Volver a leer el pedido', disabled: false, line: null });
      expect(rereadLook('reading', 'Volver a leer el pedido', false)).toEqual({ label: 'Leyendo…', disabled: true, line: null });
      expect(rereadLook('failed', 'Volver a leer', false)).toEqual({ label: 'Volver a leer', disabled: false, line: 'No se pudo volver a leer. Prueba otra vez.' });
    });

    it('con el aviso fijo, el mensaje de relectura no se repite en ningún panel', () => {
      const both = { ...staleApi(REFRESH_FAILED), viewStale: true, busy: false, reread: async () => true } as unknown as SessionApi;
      const detail = renderToStaticMarkup(createElement(OrderDetail, { api: both, order, onBack() {}, onAgenda() {}, recovered: false }));
      expect(detail.split(REFRESH_FAILED)).toHaveLength(2);
      for (const file of ['OrderDetail.tsx', 'OrderOutcome.tsx']) {
        const source = readFileSync(join(__dirname, file), 'utf8');
        expect(source, file).not.toMatch(/\{api\.message !== ''/);
      }
    });
  });

  describe('R4: aviso fijo de relectura, historial y causas', () => {
    const away = () => ({ ...staleApi(''), viewStale: true, busy: false, reread: async () => {} }) as unknown as SessionApi;
    const CAUSE = 'Se activa al volver a leer el pedido.';
    const caused = (markup: string, label: string) =>
      new RegExp(`<button disabled=""[^>]*>${label}</button>(?:</div>)*(?:<div>)*${CAUSE.replace(/\./g, '\\.')}`).test(markup);

    it('el aviso es un estado: aparece sin mensaje, con su botón, y dice el texto de Fable', () => {
      expect(REFRESH_FAILED).toBe('Tu cambio se guardó, pero esta pantalla puede mostrar datos anteriores.');
      expect(REFRESH_FAILED).not.toMatch(/\bLo guardé|\bpude\b/);
      const detail = renderToStaticMarkup(createElement(OrderDetail, { api: away(), order, onBack() {}, onAgenda() {}, recovered: false }));
      expect(detail).toContain(REFRESH_FAILED);
      expect(detail.match(/>Volver a leer el pedido<\/button>/g)).toHaveLength(1);
    });

    it('Y: la agenda con «Saldo por leer» lleva el mismo aviso fijo con «Volver a leer»', () => {
      const markup = renderToStaticMarkup(createElement(AgendaResults, { api: away(), tab: 'hoy', query: '', now, onOpen() {} }));
      expect(markup).toContain('Saldo por leer');
      expect(markup).toContain(REFRESH_FAILED);
      expect(markup).toContain('>Volver a leer</button>');
      const fresh = renderToStaticMarkup(createElement(AgendaResults, { api, tab: 'hoy', query: '', now, onOpen() {} }));
      expect(fresh).not.toContain(REFRESH_FAILED);
    });

    it('el historial deja su título y dice que los movimientos se ven al releer, sin cifras', () => {
      const detail = renderToStaticMarkup(createElement(OrderDetail, { api: away(), order, onBack() {}, onAgenda() {}, recovered: false }));
      expect(detail).toMatch(/Historial del pedido(?:<\/div>)*(?:<div>)*El historial se ve al volver a leer el pedido\./);
      expect(detail).not.toContain('Pago · $');
    });

    it('S: cada botón apagado por la relectura dice su causa justo debajo', () => {
      const detail = renderToStaticMarkup(createElement(OrderDetail, { api: away(), order, onBack() {}, onAgenda() {}, recovered: false }));
      expect(caused(detail, 'Anotar pago')).toBe(true);
      expect(caused(detail, 'Comprobante del pedido')).toBe(true);
      // El botón del pie (el paso siguiente) también.
      expect(caused(detail, 'Empezar a armar')).toBe(true);
      const paid = { ...staleApi(''), viewStale: true, busy: false, reread: async () => {},
        orderData: { ...api.orderData!, payments: [payment(Number(order.totalCents))] } } as unknown as SessionApi;
      const settled = renderToStaticMarkup(createElement(OrderDetail, { api: paid, order, onBack() {}, onAgenda() {}, recovered: false }));
      expect(caused(settled, 'Ver pagos')).toBe(true);
    });
  });

  it('A (R2 definitiva): el bloqueo sale del estado de lectura pendiente, no del texto del aviso', () => {
    // Fue a Ajustes y volvió: el aviso ya no está, pero la vista sigue sin releer.
    const away = { ...staleApi(''), viewStale: true } as unknown as SessionApi;
    const detail = renderToStaticMarkup(createElement(OrderDetail, { api: away, order, onBack() {}, onAgenda() {}, recovered: false }));
    expect(detail).not.toContain('Falta cobrar');
    expect(detail).toMatch(/<button disabled=""[^>]*>Comprobante del pedido/);
    expect(detail).toContain('>Volver a leer el pedido</button>');
    const receipt = renderToStaticMarkup(createElement(OrderReceiptScreen, { api: away, order, onBack() {} }));
    expect(receipt).not.toContain('Total');
    expect(receipt).not.toContain('>Compartir</button>');
  });

  it('Blocker 2 (R2 definitiva): Entrega y Cancelar no muestran dinero viejo ni ofrecen cobrar mientras la vista no se relee', () => {
    const away = { ...staleApi(''), viewStale: true } as unknown as SessionApi;
    const delivery = renderToStaticMarkup(createElement(OrderOutcome, { api: away, order, mode: 'delivery', busy: false, run() {}, onBack() {},
      amountDue: '$480.00', onCollect() {} }));
    expect(delivery).not.toContain('Falta cobrar');
    expect(delivery).not.toContain('$480.00');
    expect(delivery).not.toContain('Cobrar ahora');
    expect(delivery).toContain('El saldo se ve al volver a leer el pedido.');
    const cancel = renderToStaticMarkup(createElement(OrderOutcome, { api: away, order, mode: 'cancel', busy: false, run() {}, onBack() {},
      paidLabel: 'Pagado $40.00' }));
    expect(cancel).not.toContain('$40.00');
    expect(cancel).toMatch(/<button disabled=""[^>]*>Confirmar cancelación/);
  });

  it('E: el aviso del pago con su saldo se va cuando el pedido se cancela', () => {
    expect(paymentSavedNotice(22000, 'confirmado', 26000n, false)).toBe('Pago de $220.00 anotado · Saldo $260.00');
    expect(paymentSavedNotice(22000, 'cancelado', 26000n, false)).toBeNull();
    expect(paymentSavedNotice(null, 'confirmado', 26000n, false)).toBeNull();
  });

  it('Major 12: si el pedido se cancela con la hoja de pago abierta, deja de ofrecer cobrar', () => {
    const cancelled = { ...order, state: 'cancelado' as const };
    const open = renderToStaticMarkup(createElement(OrderPayments, { api, order: cancelled, payments: [payment(400)], advance: false,
      onBack() {}, onPaymentSaved() {}, onSavingChange() {} }));
    expect(open).not.toContain('Guardar pago');
    expect(open).not.toContain('Liquidar restante');
    expect(open).not.toContain('Importe del pago');
    expect(open).toContain('El pedido está cancelado. No se anota otro pago.');
    // Astra R2 (P): tampoco queda una deuda encima del aviso.
    expect(open).not.toContain('Falta $');
  });

  it('L: el rechazo por saldo cambiado conserva la indicación de revisar el importe', () => {
    expect(floristError(new Error('El saldo cambió. Revisa el importe antes de guardar.'))).toBe('El saldo cambió. Revisa el importe antes de guardar.');
  });

  it('C: tocar «Completar anticipo» escribe exactamente lo que falta, en centavos', () => {
    const presses = new Map<string, () => void>();
    const sets: Array<[string, unknown]> = [];
    Object.assign(globalThis, { __presses: presses, __sheetSets: sets });
    try {
      renderToStaticMarkup(createElement(OrderPayments, { api, order, payments: [payment(200)], advance: false, onBack() {}, onPaymentSaved() {}, onSavingChange() {} }));
      presses.get('Completar anticipo · $3.00')!();
      expect(sets).toContainEqual(['payment.draft', { amount: '3.00', balance: 800n }]);
    } finally {
      Object.assign(globalThis, { __presses: undefined, __sheetSets: undefined });
    }
  });

  it('Fable, lote 7: el pago se escribe en la base local en el mismo toque, antes de cerrar la hoja o animar', async () => {
    const presses = new Map<string, () => void>();
    const events: string[] = [];
    let finish: (value: boolean) => void = () => undefined;
    const change = vi.fn(() => { events.push('escritura'); return new Promise<boolean>((resolve) => { finish = resolve; }); });
    Object.assign(globalThis, { __presses: presses });
    try {
      renderToStaticMarkup(createElement(OrderPayments, { api: { ...api, change, message: '' } as unknown as SessionApi, order, payments: [payment(400)],
        advance: false, settleBalance: true, onBack() {}, onPaymentSaved() { events.push('cierre'); }, onSavingChange() {} }));
      presses.get('Guardar pago')!();
    } finally {
      Object.assign(globalThis, { __presses: undefined });
    }
    // Síncrono: al volver del toque la escritura ya empezó; nada se cerró ni sonó antes.
    expect(events).toEqual(['escritura']);
    finish(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(events).toEqual(['escritura', 'cierre']);
  });

  it('C: al cerrar una hoja, el aviso de la vista sin releer se queda (y cualquier otro se va)', () => {
    const presses = new Map<string, () => void>();
    Object.assign(globalThis, { __presses: presses });
    const updates: unknown[] = [];
    try {
      renderToStaticMarkup(createElement(OrderDetail, { api: { ...staleApi(''), setMessage: (next: unknown) => updates.push(next) } as unknown as SessionApi,
        order, onBack() {}, onAgenda() {}, recovered: false }));
      presses.get('Cancelar pedido')!();
    } finally {
      Object.assign(globalThis, { __presses: undefined });
    }
    const update = updates.at(-1) as (message: string) => string;
    expect(typeof update).toBe('function');
    expect(update(REFRESH_FAILED)).toBe(REFRESH_FAILED);
    expect(update('Otro aviso')).toBe('');
  });
});

describe('relectura fallida después de cobrar (lote 1, Blocker 2 de Astra)', () => {
  const detail = (message: string) => renderToStaticMarkup(createElement(OrderDetail, {
    api: { ...api, phase: 'lista', message, viewStale: message === REFRESH_FAILED, setMessage() {} } as unknown as SessionApi,
    order, onBack() {}, onAgenda() {}, recovered: false,
  }));

  it('con la vista sin releer no ofrece otro cobro y conserva el aviso', () => {
    const stale = detail(REFRESH_FAILED);
    expect(stale).toContain(REFRESH_FAILED);
    expect(stale).toMatch(/<button disabled="" data-variant="outline">Anotar pago/);
    expect(detail('')).toMatch(/<button data-variant="outline">Anotar pago/);
  });

  it('el aviso del pago no afirma un saldo que no se volvió a leer', () => {
    expect(paymentSavedLine(48000, 48000n, true)).toBe('Pago de $480.00 anotado. El saldo se ve al volver a leer el pedido.');
    expect(paymentSavedLine(48000, 0n, false)).toBe('Pago de $480.00 anotado · Saldo $0.00');
  });
});

describe('Contacto y costo en Datos del envío', () => {
  const detail = (overrides: Partial<OrderRecord> = {}) => renderToStaticMarkup(createElement(OrderDetail, {
    api: { ...api, phase: 'lista' }, order: { ...order, ...overrides }, onBack() {}, onAgenda() {}, recovered: false,
  }));

  it('muestra el teléfono mexicano y sus acciones junto al cargo de envío', () => {
    const markup = detail({ fields: { recipientPhone: '(55) 5000 0001' } });
    expect(markup).toMatch(/aria-label="Datos del envío".*Teléfono de quien recibe<.*>55\u00a05000\u00a00001<.*>Llamar<.*>Escribir<.*Costo de envío\u00a0·\u00a0\$2\.00/);
  });

  it('abre el marcador y WhatsApp con el número canónico de quien recibe', () => {
    const actions = vi.mocked(TextAction);
    const openURL = vi.mocked(Linking.openURL);
    actions.mockClear();
    openURL.mockClear();
    detail({ fields: { recipientPhone: '+521 (55) 5000-0001' } });
    const [call] = actions.mock.calls.find(([props]) => props.label === 'Llamar')!;
    const [write] = actions.mock.calls.find(([props]) => props.label === 'Escribir')!;
    expect(openURL).not.toHaveBeenCalled();
    call.onPress();
    write.onPress();
    expect(openURL.mock.calls).toEqual([['tel:+525550000001'], ['https://wa.me/525550000001']]);
  });

  it('conserva el costo si falta el teléfono y omite la fila cuando el teléfono está en blanco', () => {
    const cases: OrderRecord['fields'][] = [{}, { recipientPhone: '   ' }];
    for (const fields of cases) {
      const markup = detail({ fields });
      expect(markup).toContain('Costo de envío\u00a0·\u00a0$2.00');
      expect(markup).not.toMatch(/Teléfono de quien recibe|>Llamar<|>Escribir</);
    }
  });

  it('conserva un teléfono internacional sin inventar costo para un envío gratuito', () => {
    const markup = detail({ shippingCents: 0, totalCents: order.itemsCents, fields: { recipientPhone: '(+1) 415 555 0000' } });
    expect(markup).toMatch(/Teléfono de quien recibe<.*>\+14155550000</);
    expect(markup).toMatch(/>Llamar<.*>Escribir</);
    expect(markup).not.toContain('Costo de envío');
  });

  it('omite ambas filas si no hay teléfono ni costo', () => {
    const markup = detail({ shippingCents: 0, totalCents: order.itemsCents, fields: {} });
    expect(markup).toContain('aria-label="Datos del envío"');
    expect(markup).not.toMatch(/Teléfono de quien recibe|Costo de envío|>Llamar<|>Escribir</);
  });

  it('omite los datos de envío residuales si el pedido se recoge en tienda', () => {
    const markup = detail({ modality: 'recoleccion', fields: { recipientPhone: '+525550000001' } });
    expect(markup).toContain('aria-label="Datos de recolección"');
    expect(markup).not.toMatch(/5550000001|55.5000.0001|Teléfono de quien recibe|Costo de envío|>Llamar<|>Escribir</);
  });

  it('protege el teléfono residual de un pedido anonimizado y conserva el costo', () => {
    const markup = detail({ fields: { anonymizedAt: now.toISOString(), recipientPhone: '+525550000001' } });
    expect(markup).toContain('Costo de envío\u00a0·\u00a0$2.00');
    expect(markup).not.toMatch(/5550000001|55.5000.0001|Teléfono de quien recibe|>Llamar<|>Escribir</);
  });

  it.each(['555 000', 'marca 5550000001'])('deja el teléfono inválido %s como texto sin acciones', (recipientPhone) => {
    const markup = detail({ fields: { recipientPhone } });
    expect(markup).toContain('Teléfono de quien recibe<');
    expect(markup).toContain(`>${recipientPhone}<`);
    expect(markup).not.toMatch(/>Llamar<|>Escribir</);
  });

  it('P-12 A: el número va en su propia línea y no se parte con letra grande (#260)', () => {
    const markup = detail({ fields: { recipientPhone: '+52 33 1234 5678' } });
    const number = /<span>([^<]*1234[^<]*)<\/span>/.exec(markup)?.[1];
    expect(number).toBe('33\u00a01234\u00a05678');
    expect(markup).not.toMatch(/Teléfono de quien recibe[^<]*\d/);
  });

  it('las acciones dicen a quién llaman para el lector de pantalla (#260)', () => {
    const actions = vi.mocked(TextAction);
    actions.mockClear();
    detail({ fields: { recipientPhone: '5550000001' } });
    const labels = actions.mock.calls.map(([props]) => [props.label, props.accessibilityLabel]);
    expect(labels).toEqual(expect.arrayContaining([['Llamar', 'Llamar a quien recibe'], ['Escribir', 'Escribir a quien recibe']]));
  });

  it('conserva el texto largo completo en el mismo plegable', () => {
    const address = 'Avenida Ficticia, edificio de departamentos, entrada por la calle lateral y cerca de la glorieta';
    const markup = detail({ fields: { address, recipientPhone: '+123456789012345' } });
    expect(markup).toContain(address);
    expect(markup).toMatch(/Teléfono de quien recibe<.*>\+123456789012345</);
    expect(markup).toMatch(/>Llamar<.*>Escribir</);
  });
});

describe('Pedidos en el árbol renderizado', () => {
  it.each(['D4-0142', 'd4-0142-b'])('filtra los pedidos por %s y muestra zona y saldo en tinta sin domicilio completo', (query) => {
    const markup = renderToStaticMarkup(createElement(AgendaResults, { api, tab: 'hoy', query, now, onOpen() {} }));
    expect(markup).toContain('aria-label="Ver pedido D4-0142-B, Ramo ficticio de envío');
    expect(markup).toContain('Envío · Col. Ficticia');
    expect(markup).toContain('13:00');
    expect(markup).toContain('$6.00');
    expect(markup).not.toMatch(/CALLE_CENTINELA|D4-0199/);
  });

  it('trunca calle o número si una colonia no tiene coma separadora y evita confundir turno con hora acordada', () => {
    const uncommaOrder: OrderRecord = {
      ...order, id: 'sin-coma', folio: 'D4-0300', deliveryTime: null,
      fields: { address: 'Col. Ficticia Calle Oculta 99' },
    };
    const testApi = { ...api, orderData: { ...api.orderData!, orders: [uncommaOrder] } } as unknown as SessionApi;
    const markup = renderToStaticMarkup(createElement(AgendaResults, { api: testApi, tab: 'hoy', query: '', now, onOpen() {} }));
    expect(markup).toContain('Envío · Col. Ficticia');
    expect(markup).toContain('Sin hora');
    expect(markup).toContain('Turno 1');
    expect(markup).not.toMatch(/Calle Oculta|12:30/);
  });

  it('muestra la modalidad de recolección en su fila', () => {
    const markup = renderToStaticMarkup(createElement(AgendaResults, { api, tab: 'hoy', query: 'D4-0199', now, onOpen() {} }));
    expect(markup).toContain('Recoge en tienda');
  });

  it('muestra Próximos días y etiqueta el día real cuando una búsqueda global coincide fuera de Hoy o en cancelados', () => {
    const futureOrder: OrderRecord = { ...order, id: 'futuro', folio: 'D4-0250', deliveryDate: '2026-12-03', description: 'Ramo de diciembre', modality: 'recoleccion' };
    const cancelledOtherDay: OrderRecord = { ...order, id: 'canc-otro', folio: 'D4-0251', state: 'cancelado', deliveryDate: '2026-12-02', description: 'Ramo cancelado de otro día' };
    const futureApi = { ...api, orderData: { ...api.orderData!, orders: [order, futureOrder, cancelledOtherDay] } } as unknown as SessionApi;
    const upcoming = renderToStaticMarkup(createElement(AgendaResults, { api: futureApi, tab: 'proximos', query: '', now, onOpen() {} }));
    expect(upcoming).toContain('Ramo de diciembre');
    expect(upcoming).not.toContain('Ramo ficticio de envío');

    const globalHit = renderToStaticMarkup(createElement(AgendaResults, { api: futureApi, tab: 'hoy', query: 'diciembre', now, onOpen() {} }));
    expect(globalHit).toContain('Ramo de diciembre');
    expect(globalHit).toContain('3 de diciembre');

    const cancelHit = renderToStaticMarkup(createElement(AgendaResults, { api: futureApi, tab: 'hoy', query: 'D4-0251', now, onOpen() {} }));
    expect(cancelHit).toContain('Ramo cancelado de otro día');
    expect(cancelHit).toContain('Cancelado');
    expect(cancelHit).toContain('2 de diciembre');
  });

  it('muestra el título como filtro en Pedidos e historial sin segmentos ni Otros estados', () => {
    const agendaScreen = renderToStaticMarkup(createElement(OrdersScreen, { api, onSale() {}, onOpen() {}, onRecover() {}, onQuote() {}, onReserve() {} }));
    expect(agendaScreen).toContain('Hoy');
    expect(agendaScreen).toMatch(/<button>Resultados de (San Valentín|Día de las Madres)<\/button>/);
    expect(agendaScreen).not.toMatch(/<div data-divider="1"><button>Resultados de /);
    expect(agendaScreen).toContain('Venta en tienda');

    const quote = {
      id: 'q-1', clientId: 'c-1', modelId: null, title: 'Ramo Esperando', status: 'enviada',
      validUntil: '2099-12-31', finalPriceCents: 68000, createdAt: now.toISOString(), createdBy: 'cuenta-ficticia',
    } as unknown as QuoteRecord;
    const histApi = { ...api, quoteData: { ...api.quoteData!, quotes: [quote], clients: [{ id: 'c-1', name: 'Clienta Ficticia' }] } } as unknown as SessionApi;
    const historyScreen = renderToStaticMarkup(createElement(QuoteHistoryScreen, {
      api: histApi, active: true, onBack() {}, onOpen() {},
    }));
    expect(historyScreen).toContain('Por responder');
    expect(historyScreen).toContain('Ramo Esperando');
    expect(historyScreen).toContain('$680.00');
    expect(historyScreen).not.toContain('Otros estados');
  });

  it('nombra «Apartar un pedido» y cuenta las aceptadas sin pedido (P-37 A, #353)', () => {
    const accepted = (id: string) => ({
      id, clientId: 'c-1', modelId: null, title: 'Ramo Aceptado', status: 'aceptada',
      validUntil: '2099-12-31', finalPriceCents: 52000, createdAt: now.toISOString(), createdBy: 'cuenta-ficticia',
    }) as unknown as QuoteRecord;
    const render = (quotes: QuoteRecord[]) => renderToStaticMarkup(createElement(OrdersScreen, {
      api: { ...api, quoteData: { ...api.quoteData!, quotes } } as unknown as SessionApi,
      onSale() {}, onOpen() {}, onRecover() {}, onQuote() {}, onReserve() {},
    }));
    expect(render([])).toContain('Apartar un pedido');
    expect(render([])).not.toContain('sin pedido');
    expect(render([accepted('q-a')])).toContain('1 cotización aceptada sin pedido');
    expect(render([accepted('q-a'), accepted('q-b')])).toContain('2 cotizaciones aceptadas sin pedido');
  });

  it('no cuenta como «sin pedido» la aceptada que ya tiene su pedido (P-41, #353)', () => {
    const accepted = (id: string) => ({
      id, clientId: 'c-1', modelId: null, title: 'Ramo Aceptado', status: 'aceptada',
      validUntil: '2099-12-31', finalPriceCents: 52000, createdAt: now.toISOString(), createdBy: 'cuenta-ficticia',
    }) as unknown as QuoteRecord;
    const quotes = [accepted('q-a'), accepted('q-b'), accepted('q-c')];
    const withOrder = { ...api, quoteData: { ...api.quoteData!, quotes },
      orderData: { ...api.orderData!, orders: [...api.orderData!.orders, { ...order, id: 'pedido-de-q-b', quoteId: 'q-b' }] } };
    expect(acceptedWithoutOrder(withOrder as unknown as SessionApi)).toBe(2);
    const markup = renderToStaticMarkup(createElement(OrdersScreen, {
      api: withOrder as unknown as SessionApi, onSale() {}, onOpen() {}, onRecover() {}, onQuote() {}, onReserve() {},
    }));
    expect(markup).toContain('2 cotizaciones aceptadas sin pedido');
    expect(markup).not.toContain('3 cotizaciones aceptadas sin pedido');
  });

  it('cada fila de Hoy dice su etapa y «Falta $X» o «Pagado» (P-41, #349)', () => {
    const rows = (payments: Payment[], state: OrderRecord['state'] = 'confirmado') => renderToStaticMarkup(createElement(AgendaResults, {
      api: { ...api, orderData: { ...api.orderData!, orders: [{ ...order, state, deliveryDate: '2026-11-29' }], payments } } as unknown as SessionApi,
      tab: 'hoy', query: '', now, onOpen() {},
    }));
    const owing = rows([payment(400)]);
    expect(owing).toContain('>Falta $6.00<');
    expect(owing).toContain('Confirmado');
    expect(owing).not.toContain('Falta cobrar');
    const paid = rows([payment(1000)], 'en_produccion');
    expect(paid).toContain('>Pagado<');
    expect(paid).toContain('Armando');
    expect(paid).not.toContain('Liquidado');
    expect(rows([payment(400)], 'cancelado')).not.toContain('Confirmado');
  });

  it('el dorado de la agenda solo dice «Pagado», con saldo en cero (P-41, regla 5)', () => {
    for (const state of ['pendiente_anticipo', 'confirmado', 'en_produccion', 'listo', 'en_camino', 'entregado'] as const) {
      expect(agendaAmount(state, 600n)).toEqual({ amount: 'Falta $6.00', paid: false });
      expect(agendaAmount(state, 0n)).toEqual({ amount: 'Pagado', paid: true });
      expect(agendaAmount(state, -200n)).toEqual({ amount: 'Pagado de más $2.00', paid: false });
    }
    expect(agendaAmount('cancelado', 0n)).toEqual({ amount: 'Cancelado', paid: false });
    expect(agendaAmount('cancelado', 600n)).toEqual({ amount: 'Cancelado', paid: false });
  });

  it('la barra del pedido empieza en «Apartado» y llena «Armar» solo al armar (P-41, #349)', () => {
    expect([orderStep('pendiente_anticipo'), orderStep('confirmado'), orderStep('en_produccion'), orderStep('listo'),
      orderStep('en_camino'), orderStep('entregado')]).toEqual([-1, 0, 1, 2, 3, 4]);
    const markup = renderToStaticMarkup(createElement(OrderDetail, { api, order, onBack() {}, onAgenda() {}, recovered: false }));
    expect(markup).toMatch(/>Apartado<.*>Armar<.*>Listo<.*>Entregar</);
  });

  it.each([[400, 'Falta cobrar', false], [1000, 'Saldo', true], [1200, 'Pagado de más', true]] as const)
    ('muestra el saldo de un pedido con %s centavos y controla Liquidar restante', (amount, label, disabled) => {
      const detailApi = { ...api, orderData: { ...api.orderData!, payments: [payment(amount)] } };
      const detail = renderToStaticMarkup(createElement(OrderDetail, { api: detailApi, order, onBack() {}, onAgenda() {}, recovered: false }));
      expect(detail).toContain('>' + label + '<');
      expect(detail.includes('data-variant="outline">Anotar pago')).toBe(amount < 1000);
      expect(detail.includes('data-row="ink">Ver pagos')).toBe(amount >= 1000);
      if (amount < 1000) expect(detail.match(/\$6\.00/g)).toHaveLength(1);
      expect(detail).not.toContain('data-stacked');
      const markup = renderToStaticMarkup(createElement(OrderPayments, { api, order, payments: [payment(amount)], advance: false,
        onBack() {}, onPaymentSaved() {}, onSavingChange() {} }));
      // Lote 1: the shortcut carries its figure when something is still owed.
      expect(markup).toMatch(new RegExp(`<button${disabled ? ' disabled=""' : ''} data-variant="quiet">Liquidar restante${disabled ? '' : ' · \\$[\\d,.]+'}</button>`));
      if (!disabled) expect(markup).toMatch(/<div>Falta \$[\d,.]+<\/div>/);
      expect(markup).toMatch(/aria-label="Importe del pago"[^>]*placeholder="0\.00"[^>]*data-emphasis="amount"[^>]*value=""/);
    });

  it('presenta la hora y quién recoge antes del avance y deja el comprobante en el pie al entregar', () => {
    const pickup: OrderRecord = { ...order, modality: 'recoleccion', state: 'entregado',
      deliveryTime: '17:00', fields: { pickupByOther: true, recipientName: 'Lucía Romero' } };
    const markup = renderToStaticMarkup(createElement(OrderDetail, { api, order: pickup, onBack() {}, onAgenda() {}, recovered: false }));
    expect(markup).toMatch(/5:00\s+p\.\s+m\..*Recoge Lucía Romero.*>Armar<.*>Listo<.*>Entregar<.*>Falta cobrar<.*>\$6\.00</);
    expect(markup).toContain('>Ver comprobante</button>');
    expect(markup).not.toContain('>Cancelar pedido</button>');
  });

  it('pide una decisión explícita al entregar con saldo y conserva los campos obligatorios de envío', () => {
    const props = { api, order, mode: 'delivery' as const, busy: false, run() {}, onBack() {} };
    const debt = renderToStaticMarkup(createElement(OrderOutcome, { ...props, amountDue: '$6.00', onCollect() {} }));
    expect(debt).toContain('>Falta cobrar<');
    expect(debt).toContain('>$6.00<');
    expect(debt).toContain('Escribe quién recibió el ramo.');
    expect(debt).toContain('>Cobrar ahora</button>');
    expect(debt).toContain('>Volver</button>');
    expect(debt).toContain('<button disabled="" data-variant="quiet">Entregar con saldo pendiente</button>');
    expect(debt).not.toContain('>Confirmar entrega</button>');
    expect(debt).toContain('aria-label="Quién recibió el ramo"');
    expect(debt).toContain('aria-label="Relación con la persona destinataria"');

    const paid = renderToStaticMarkup(createElement(OrderOutcome, { ...props, order: { ...order, modality: 'recoleccion' } }));
    expect(paid).toContain('<button data-variant="outline">Confirmar entrega</button>');
    expect(paid).not.toMatch(/Cobrar ahora|Entregar con saldo pendiente|Quién recibió/);
  });

  it('propone el saldo exacto al cobrar desde la hoja de entrega', () => {
    const markup = renderToStaticMarkup(createElement(OrderPayments, { api, order, payments: [payment(400)], advance: false,
      settleBalance: true, onBack() {}, onPaymentSaved() {}, onSavingChange() {} }));
    expect(markup).toMatch(/aria-label="Importe del pago"[^>]*value="6\.00"/);
    expect(markup).toContain('>Guardar pago</button>');
    expect(markup).toContain('>Volver a la entrega</button>');
  });

  it('permite salir de una entrega pausada y conserva el nombre de quien recoge', () => {
    const pickup = { ...order, modality: 'recoleccion' as const, fields: { pickupByOther: true } };
    const markup = renderToStaticMarkup(createElement(OrderOutcome, { api: { ...api, ordersEnabled: false },
      order: pickup, mode: 'delivery', busy: false, pickupName: 'Lucía Ficticia', amountDue: '$6.00', onCollect() {}, run() {}, onBack() {} }));
    expect(markup).toMatch(/aria-label="Quién recibió el ramo"[^>]*value="Lucía Ficticia"/);
    expect(markup).toContain('<button data-variant="quiet">Volver</button>');
    expect(markup).toContain('<button disabled="" data-variant="outline">Cobrar ahora</button>');
  });

  it('sugiere la última forma de pago vigente y conserva el atajo de anticipo', () => {
    const payments: Payment[] = [
      { ...payment(400), id: 'vigente', method: 'transferencia' },
      { ...payment(200), id: 'anulado', method: 'tarjeta', createdAt: '2026-11-29T20:00:00Z' },
      { ...payment(-200), id: 'anulación', method: 'tarjeta', reverses: 'anulado', createdAt: '2026-11-29T21:00:00Z' },
    ];
    for (const advance of [false, true]) {
      const markup = renderToStaticMarkup(createElement(OrderPayments, { api, order, payments, advance,
        onBack() {}, onPaymentSaved() {}, onSavingChange() {} }));
      expect(markup).toContain('aria-checked="true">Transferencia</button>');
      // $10.00 al 50 % pide $5.00 de anticipo; ya hay $4.00 vigentes, así que el atajo completa $1.00 (lote 1, veredicto de Fable).
      expect(markup).toContain('>Completar anticipo · $1.00</button>');
    }
  });

  it('en un pedido cancelado el historial solo deja ver y anular, no anotar otro pago (lote 1, Major 12 de Astra)', () => {
    const history = (state: OrderRecord['state']) => renderToStaticMarkup(createElement(OrderPayments, { api, order: { ...order, state }, payments: [payment(400)],
      advance: false, historyFirst: true, onBack() {}, onPaymentSaved() {}, onSavingChange() {} }));
    expect(history('confirmado')).toContain('Anotar pago adicional');
    const cancelled = history('cancelado');
    expect(cancelled).not.toContain('Anotar pago adicional');
    expect(cancelled).toContain('Anular pago');
  });

  it('un importe escrito con un saldo que ya cambió se revisa antes de guardar, en cualquier vía (lote 1, Blocker 1 de Astra)', () => {
    // «Liquidar restante» llenó $480.00 con saldo $480.00; llega el pago de la socia y el saldo queda en $0.00.
    expect(paymentGuard({ amount: '480.00', balance: 48000n }, 0n, false)).toEqual({ stale: true, reviewedBalance: 48000n });
    // Tras «Ya revisé el importe», el excedente es deliberado y se coteja contra el saldo que vio.
    expect(paymentGuard({ amount: '480.00', balance: 0n }, 0n, false)).toEqual({ stale: false, reviewedBalance: 0n });
    // Desde Entrega, sin escribir nada, el importe es el saldo y se coteja con él.
    expect(paymentGuard(null, 48000n, true)).toEqual({ stale: false, reviewedBalance: 48000n });
    expect(paymentGuard(null, 48000n, false)).toEqual({ stale: false, reviewedBalance: undefined });
  });

  it('un importe mayor que lo que falta se confirma como saldo a favor antes de guardar (lote 1, R2 de Fable, punto 4)', () => {
    // Falta $5.00 y escribe $8.00: quedan $3.00 a favor de la clienta y el botón espera su confirmación.
    expect(overpayment(800, 500n, null)).toEqual({ excess: 300n, needsConfirm: true });
    expect(overpayment(800, 500n, { cents: 800, balance: 500n })).toEqual({ excess: 300n, needsConfirm: false });
    // Si cambia el importe después de confirmar, se vuelve a confirmar.
    expect(overpayment(900, 500n, { cents: 800, balance: 500n })).toEqual({ excess: 400n, needsConfirm: true });
    // Ya liquidado: todo el pago queda a favor.
    expect(overpayment(200, 0n, null)).toEqual({ excess: 200n, needsConfirm: true });
    // Astra R2 (O): con $1.00 ya a favor, otros $2.00 dejan $3.00 a favor en total, no $2.00.
    expect(overpayment(200, -100n, null)).toEqual({ excess: 300n, needsConfirm: true });
    // Astra R2 (N): si llega otro pago después de confirmar, el excedente nuevo se vuelve a confirmar.
    expect(overpayment(800, 300n, { cents: 800, balance: 500n })).toEqual({ excess: 500n, needsConfirm: true });
    expect(overpayment(500, 500n, null)).toEqual({ excess: 0n, needsConfirm: false });
    expect(overpayment(null, 500n, null)).toEqual({ excess: 0n, needsConfirm: false });
    const sheet = renderToStaticMarkup(createElement(OrderPayments, { api, order, payments: [], advance: false,
      onBack() {}, onPaymentSaved() {}, onSavingChange() {} }));
    expect(sheet).not.toContain('a favor de la clienta');
  });

  it('el atajo del anticipo descuenta lo pagado y se oculta cuando ya está cubierto (lote 1, veredicto de Fable)', () => {
    const sheet = (payments: Payment[]) => renderToStaticMarkup(createElement(OrderPayments, { api, order, payments, advance: false,
      onBack() {}, onPaymentSaved() {}, onSavingChange() {} }));
    expect(sheet([])).toContain('>Anticipo sugerido · $5.00</button>');
    expect(sheet([payment(200)])).toContain('>Completar anticipo · $3.00</button>');
    const covered = sheet([payment(500)]);
    expect(covered).not.toMatch(/Anticipo sugerido|Completar anticipo/);
    expect(covered).toContain('>Liquidar restante · $5.00</button>');
  });

  it('conserva título, importes y respaldo visual si el ramo del catálogo fue renombrado o retirado', () => {
    const missingModelOrder: OrderRecord = { ...order, modelId: 'modelo-retirado', description: 'Ramo guardado antes de editar catálogo' };
    const detailApi = { ...api, catalog: { models: [{ id: 'otro-modelo', name: 'Ramo actual distinto', photoKey: 'foto-nueva' }] } } as unknown as SessionApi;
    const detail = renderToStaticMarkup(createElement(OrderDetail, { api: detailApi, order: missingModelOrder, onBack() {}, onAgenda() {}, recovered: false }));
    expect(detail).toContain('Ramo guardado antes de editar catálogo');
    expect(detail).not.toContain('Ramo actual distinto');
    expect(detail).toContain('$6.00');
    expect(detail).toContain('$10.00');
    expect(detail).toMatch(/data-uri=""[^>]*data-fallback="mix"/);
  });

  it('escribe «Práctica» en la línea de clienta y folio, sin píldora (#204)', () => {
    const detail = renderToStaticMarkup(createElement(OrderDetail, { api, order: { ...order, practice: true }, onBack() {}, onAgenda() {}, recovered: false }));
    expect(detail).toMatch(new RegExp(order.folio + ' · Práctica<'));
    expect(detail.match(/Práctica/g)).toHaveLength(1);
  });

  it('confirma la cancelación en una fila roja y conserva el pedido en una fila azul (#201)', () => {
    const markup = renderToStaticMarkup(createElement(OrderOutcome, { api, order, mode: 'cancel', busy: false, run() {}, onBack() {} }));
    expect(markup).toContain('data-row="danger">Confirmar cancelación</button>');
    expect(markup).toContain('data-row="blue">Conservar pedido</button>');
    expect(markup).not.toContain('data-variant="danger"');
  });

  it('muestra tres movimientos recientes y permite abrir el historial completo', () => {
    const payments = Array.from({ length: 4 }, (_, index) => ({ ...payment((index + 1) * 100), id: String(index),
      createdAt: new Date(now.getTime() + (index + 1) * 60000).toISOString() }));
    const detailApi = { ...api, orderData: { ...api.orderData!, payments } };
    const detail = renderToStaticMarkup(createElement(OrderDetail, { api: detailApi, order, onBack() {}, onAgenda() {}, recovered: false }));
    expect(detail.match(/Pago · /g)).toHaveLength(3);
    expect(detail).toContain('Ver los 5 movimientos');
    expect(detail).not.toContain('Pedido guardado');
  });

  it('muestra la conversión y la venta en tienda en una sola pantalla sin pasos ni segmentos', () => {
    const quote = { id: 'cotizacion-ficticia', status: 'aceptada', clientId: 'cliente-ficticia', modelId: null,
      title: 'Rosas rojas', finalPriceCents: 1000, lines: [] };
    const wizardApi = {
      ...api,
      quoteData: { ...api.quoteData!, quotes: [quote], clients: [{ id: 'cliente-ficticia', name: 'Mariana' }] },
    } as unknown as SessionApi;
    const fromQuote = renderToStaticMarkup(createElement(OrderWizard, {
      api: wizardApi, source: { kind: 'quote', id: quote.id }, orderId: 'nuevo-pedido', onBack() {}, onSaved() {},
    }));
    expect(fromQuote).toContain('Apartar el pedido');
    expect(fromQuote).toContain('Rosas rojas · Mariana');
    expect(fromQuote).toContain('aria-label="Fecha de entrega · obligatoria" value=""');
    // Lote 1, punto 6: one filled exit, and the suggested deposit named with its figure.
    expect(fromQuote).toContain('<button disabled="">Confirmar pedido</button>');
    expect(fromQuote).toContain('<span>Sugerido $5.00</span>');
    expect(fromQuote).toContain('$10.00 total');
    expect(fromQuote).not.toMatch(/Continuar al|Guardar pedido|Convertir en pedido|¿Cuándo lo entregas/);
    expect(fromQuote).not.toContain('data-stacked');

    const counter = renderToStaticMarkup(createElement(StoreSale, {
      api: wizardApi,
      source: { kind: 'counter', id: 'venta-ficticia', draft: { title: 'Ramo de mostrador', modelId: null, clientId: null, finalPriceCents: 1000 } as never },
      orderId: 'nueva-venta', backLabel: 'Ramos', onBack() {}, onFinished() {},
    }));
    expect(counter).toContain('Ramo de mostrador');
    expect(counter).toContain('Pago recibido');
    expect(counter).toContain('Ya entregado');
    expect(counter).toContain('Forma de pago: Efectivo');
    expect(counter).toContain('data-variant="outline">Registrar venta pagada y entregada</button>');
    expect(counter).not.toContain('Fecha de entrega');
    expect(counter).not.toContain('Escribir dirección');
  });

  it('pone el anticipo sugerido fuera del importe recibido vacío y sin texto de ayuda', () => {
    const markup = renderToStaticMarkup(createElement(OrderDepositFields, {
      deposit: '', onDeposit() {}, total: 1000, advance: 500, method: 'efectivo', onMethod() {},
    }));
    expect(markup).toMatch(/aria-label="Importe recibido"[^>]*placeholder="0\.00"[^>]*data-emphasis="amount"[^>]*value=""/);
    expect(markup).toContain('de $10.00');
    expect(markup).not.toContain('Escribe lo que recibiste.');
    expect(markup).toContain('<button data-row="text">Usar anticipo de $5.00</button>');
  });

  it('valida fechas reales de calendario y sanea campos ocultos al preparar la conversión', () => {
    expect(isValidCalendarDate('2026-11-30')).toBe(true);
    expect(isValidCalendarDate('2026-02-31')).toBe(false);
    expect(isValidCalendarDate('2026-13-01')).toBe(false);

    const cleaned = buildCleanDeliveryInput({
      input: {
        modality: 'recoleccion', deliveryDate: '2026-11-30', shippingCents: 3500, shiftId: 't1',
        zoneId: 'z1', address: 'Domicilio descartado', addressRefs: 'Ref', recipientName: 'Lía',
        recipientPhone: '5550000000', cardMessage: 'Tarjeta apagada', pickupByOther: true, advanceReason: 'Motivo',
      },
      hasCard: false,
      shippingAmount: 3500,
      withoutAdvance: true,
      paid: 15000,
      method: 'transferencia',
      effectiveDate: '2026-11-30',
    });
    expect(cleaned).toMatchObject({
      modality: 'recoleccion',
      shippingCents: 0,
      shiftId: undefined,
      zoneId: undefined,
      address: undefined,
      addressRefs: undefined,
      recipientPhone: undefined,
      cardMessage: undefined,
      pickupByOther: true,
      advanceReason: 'Motivo',
      payment: undefined,
    });
  });

  it('renderiza tarjeta y comprobante con una acción de compartir y omite datos privados de origen', () => {
    const privateFields = { address: 'DOMICILIO_CENTINELA', recipientPhone: 'TELEFONO_CENTINELA',
      addressRefs: 'REFERENCIA_CENTINELA', cardMessage: 'TARJETA_CENTINELA', notes: 'NOTAS_CENTINELA', receiverName: 'RECEPTORA_CENTINELA' };
    const quote = { id: 'cotizacion-ficticia', status: 'borrador', clientId: 'cliente-ficticio', title: 'Ramo ficticio',
      finalPriceCents: 800, shareImage: false, sharePhotoKey: null, ...privateFields } as unknown as QuoteRecord;
    const privacyApi = { ...api, quoteData: { ...api.quoteData, quotes: [quote], validDays: 3, clients: [
      { id: 'cliente-ficticio', name: 'Cliente de prueba', phone: 'TELEFONO_CENTINELA', notes: 'NOTAS_CENTINELA' },
    ] } } as unknown as SessionApi;
    const receipt = renderToStaticMarkup(createElement(OrderReceiptScreen, { api: privacyApi,
      order: { ...order, fields: privateFields }, onBack() {} }));
    const card = renderToStaticMarkup(createElement(QuoteShareScreen, { api: privacyApi, quote, backLabel: 'Cotizar',
      onBack() {}, onUpdated() {}, onVersion() {}, onConvert() {}, onOrder() {} }));
    for (const [markup, action] of [[receipt, />Compartir<\/button>/g], [card, />Enviar<\/button>/g]] as const) {
      expect(markup.match(action)).toHaveLength(1);
      expect(markup).not.toContain('CENTINELA');
    }
    expect(receipt).toContain('D4-0142-B');
    expect(receipt).not.toContain('Folio del pedido');
    expect(receipt).not.toContain('Incluir la foto del ramo');
    expect(card).toContain('Ramo ficticio');
  });

  it('P-15 A′: la tarjeta del comprobante, que es también el PNG, suma Ramo y Envío antes del Total', () => {
    const api15 = { ...api, quoteData: { ...api.quoteData, quotes: [] } } as unknown as SessionApi;
    const markup = renderToStaticMarkup(createElement(OrderReceiptScreen, { api: api15, order, onBack() {} }));
    const card = markup.slice(markup.indexOf('Ramo ficticio de envío'));
    const ramo = card.search(/>Ramo<[^$]*>\$8\.00</);
    const envio = card.search(/>Envío<[^$]*>\$2\.00</);
    const total = card.indexOf('$10.00');
    expect(ramo).toBeGreaterThan(-1);
    expect(envio).toBeGreaterThan(ramo);
    expect(total).toBeGreaterThan(envio);
    expect(card).toContain('Saldo · $6.00');

    const pickup = renderToStaticMarkup(createElement(OrderReceiptScreen, {
      api: api15, order: { ...order, modality: 'recoleccion', itemsCents: 1000, shippingCents: 0 }, onBack() {},
    }));
    const free = renderToStaticMarkup(createElement(OrderReceiptScreen, {
      api: api15, order: { ...order, itemsCents: 1000, shippingCents: 0 }, onBack() {},
    }));
    for (const plain of [pickup, free]) {
      expect(plain).not.toMatch(/>Ramo</);
      expect(plain).not.toMatch(/>Envío</);
      expect(plain).toContain('$10.00');
    }
  });

  it('muestra «Pago ya anotado» con importe y fecha canónicos, y protege cuando el pedido aún no descarga (#178)', () => {
    const failedApi = {
      ...api,
      session: { dataScope: 'scope-1', linkedCode: 'D4' },
      failed: [{
        localSeq: 1,
        reason: 'id_in_use',
        op: {
          opId: 'op-pago-1', entity: 'payment', entityId: 'abono-ficticio', kind: 'append',
          deviceId: 'd2', protocolVersion: 3,
          fields: { orderId: 'otro-ficticio', amountCents: 1200, method: 'efectivo', effectiveDate: '2026-11-29', createdAt: now.toISOString(), createdBy: 'd2', reverses: null },
        },
        record: {
          id: 'abono-ficticio', entity: 'payment', revision: 1, seq: 5, lastOpId: 'op-a', updatedBy: 'd1', deleted: false,
          fields: { orderId: order.id, amountCents: 8800, method: 'transferencia', effectiveDate: '2026-11-27', createdAt: now.toISOString(), createdBy: 'd1', reverses: null },
        },
      }],
    } as unknown as SessionApi;
    const markup = renderToStaticMarkup(createElement(PaymentReview, {
      api: failedApi, orders: api.orderData!.orders, payments: api.orderData!.payments, onOpen() {},
    }));
    expect(markup).toContain('Pago ya anotado');
    expect(markup).toContain('$88.00');
    expect(markup).toContain('27 de noviembre');
    expect(markup).not.toContain('2026-11-27');
    expect(markup).not.toContain('$12.00');
    expect(markup).toContain('D4-0142-B · Ramo ficticio de envío');
    expect(markup).toContain('<button data-row="ink">Ver el pedido</button>');
    expect(markup).not.toContain('Anotar en el pedido elegido');
    expect(markup).not.toContain('Los pagos de esta lista no se sumaron');

    // Cuando el pedido original A aún no llega en el pull local, no ofrece «Ver el pedido» sino «Actualizar».
    const missingOrderMarkup = renderToStaticMarkup(createElement(PaymentReview, {
      api: failedApi, orders: api.orderData!.orders.filter((item) => item.id !== order.id), payments: api.orderData!.payments, onOpen() {},
    }));
    expect(missingOrderMarkup).toContain('Pago ya anotado');
    expect(missingOrderMarkup).not.toContain('>Ver el pedido</button>');
    expect(missingOrderMarkup).toContain('<button data-row="ink">Actualizar</button>');

    // Cuando payment_id_in_use aún no tiene el registro canónico del pago, nunca permite anotarlo en B.
    const unresolvedCollisionApi = {
      ...api,
      session: { dataScope: 'scope-1', linkedCode: 'D4' },
      failed: [{
        localSeq: 2,
        reason: 'payment_id_in_use',
        record: null,
        op: {
          opId: 'op-counter-1', entity: 'order', entityId: 'nuevo-fallido', kind: 'create',
          deviceId: 'd2', protocolVersion: 3, fields: { quoteId: 'q-1', state: 'confirmado' },
          initialPayment: { id: 'pago-remoto', fields: { amountCents: 4500, effectiveDate: '2026-11-28', orderId: 'nuevo-fallido' } },
        },
      }],
    } as unknown as SessionApi;
    const unresolvedMarkup = renderToStaticMarkup(createElement(PaymentReview, {
      api: unresolvedCollisionApi, orders: api.orderData!.orders, payments: [], onOpen() {},
    }));
    expect(unresolvedMarkup).toContain('Pago ya anotado');
    expect(unresolvedMarkup).toContain('<button data-row="ink">Actualizar</button>');
    expect(unresolvedMarkup).not.toContain('$45.00');
    expect(unresolvedMarkup).not.toContain('2026-11-28');
    expect(unresolvedMarkup).not.toContain('Revisar pago');
    expect(unresolvedMarkup).not.toContain('Anotar en el pedido elegido');
  });

  it('escribe la fecha de un pago pendiente como «27 de noviembre», sin la forma ISO (#249)', () => {
    const pendingApi = {
      ...api,
      failed: [{
        localSeq: 1, reason: 'unknown_order', record: null,
        op: {
          opId: 'op-pendiente', entity: 'payment', entityId: 'abono-pendiente', kind: 'append', deviceId: 'd2', protocolVersion: 3,
          fields: { orderId: 'otro-ficticio', amountCents: 1200, method: 'efectivo', effectiveDate: '2026-11-27', createdAt: now.toISOString(), createdBy: 'd2', reverses: null },
        },
      }],
    } as unknown as SessionApi;
    const markup = renderToStaticMarkup(createElement(PaymentReview, {
      api: pendingApi, orders: api.orderData!.orders, payments: [], onOpen() {},
    }));
    expect(markup).toContain('$12.00');
    expect(markup).toContain('Revisar pago');
    expect(markup).toContain('27 de noviembre');
    expect(markup).not.toContain('2026-11-27');
  });

  it('muestra casilla de foto desmarcada solo cuando hay permiso y clave válida (#173)', () => {
    const photoKey = 'a'.repeat(32);
    const withReference = { ...order, fields: { ...order.fields, imageKeys: JSON.stringify(['b'.repeat(32)]) } };
    const quote = { id: 'cotizacion-ficticia', status: 'aceptada', clientId: 'cliente-ficticio', title: 'Ramo ficticio',
      finalPriceCents: 800, shareImage: true, sharePhotoKey: photoKey } as unknown as QuoteRecord;
    const withConsent = {
      ...api,
      quoteData: { ...api.quoteData, quotes: [quote] },
    } as unknown as SessionApi;
    const markup = renderToStaticMarkup(createElement(OrderReceiptScreen, {
      api: withConsent,
      order: withReference,
      onBack() {},
    }));
    expect(markup).toContain('role="checkbox"');
    expect(markup).toContain('aria-checked="false"');
    expect(markup).toContain('Incluir la foto del ramo');
    expect(markup).toContain('>Compartir</button>');

    for (const unavailable of [{ ...quote, shareImage: false }, { ...quote, sharePhotoKey: null }]) {
      const hidden = renderToStaticMarkup(createElement(OrderReceiptScreen, {
        api: { ...withConsent, quoteData: { ...withConsent.quoteData!, quotes: [unavailable] } },
        order: withReference,
        onBack() {},
      }));
      expect(hidden).not.toContain('role="checkbox"');
    }
  });

  it('ignora onError tardío de foto anterior tras alternar rápido y no pisa una captura nueva tras recaptura obsoleta (#173)', async () => {
    vi.resetModules();
    const refs: {
      image: { onLoad?: () => void; onError?: () => void; src?: unknown } | null;
      checkbox: { onPress?: () => void; 'aria-checked'?: boolean } | null;
      footer: { label?: string; disabled?: boolean; onPress?: () => void } | null;
      layout: ((e: unknown) => void) | null;
      texts: string[];
    } = { image: null, checkbox: null, footer: null, layout: null, texts: [] };
    const captureResolvers: Array<(value: unknown) => void> = [];
    const releaseMock = vi.fn();
    let finishRecapture: ((value: unknown) => void) | null = null;
    const sharedTextMock = vi.fn(async () => 'shared');

    vi.doMock('react-native', async () => {
      const React = await import('react');
      return {
        StyleSheet: { create: (styles: object) => styles },
        Platform: { OS: 'web' },
        Image: (props: Record<string, unknown>) => {
          refs.image = {
            onLoad: props.onLoad as (() => void) | undefined,
            onError: props.onError as (() => void) | undefined,
            src: props.source,
          };
          return React.createElement('img');
        },
        Pressable: (props: { children: ReactNode | ((state: { pressed: boolean }) => ReactNode); onPress?: () => void; 'aria-checked'?: boolean }) => {
          refs.checkbox = { onPress: props.onPress, 'aria-checked': props['aria-checked'] };
          return React.createElement('button', { 'aria-checked': props['aria-checked'] },
            typeof props.children === 'function' ? props.children({ pressed: false }) : props.children);
        },
        Text: ({ children }: { children?: ReactNode }) => {
        refs.texts.push(typeof children === 'string' || typeof children === 'number' ? String(children) : '');
        return React.createElement('span', null, children);
      },
        View: ({ children, onLayout, ref }: { children?: ReactNode; onLayout?: (e: unknown) => void; ref?: { current: unknown } }) => {
          if (ref) ref.current = {};
          if (onLayout) refs.layout = onLayout;
          return React.createElement('div', null, children);
        },
      };
    });
    const photoKey = 'a'.repeat(32);
    const photoKeyB = 'b'.repeat(32);
    vi.doMock('./useImage', () => ({
      useImage: () => null,
      useImageSource: (_api: unknown, key: string | null) => ({ uri: key ? 'blob:' + key : null, pending: false }),
    }));
    vi.doMock('./OrderKit', () => ({
      webWriteStyle: {}, GoldDrawing: () => null, EditorialFolio: () => null,
    }));
    vi.doMock('./kit', () => {
      const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
      return {
        AmountPanel: ({ label, amount }: { label: string; amount: string }) => createElement('section', null, label, amount),
        Body: block, Eyebrow: block, Heading: block, Title: block, Notice: block, Row: block,
        BackBar: () => null, SearchBox: () => null, Tap: block, Toggle: () => null,
        Screen: ({ children, footer }: { children?: ReactNode; footer?: ReactNode }) => createElement('div', null, children, footer),
        useBack: () => {},
        Button: ({ label, disabled, onPress }: { label: string; disabled?: boolean; onPress?: () => void }) => {
          refs.footer = { label, disabled, onPress };
          return createElement('button', { disabled }, label);
        },
      };
    });
    vi.doMock('../platform/share', () => ({
      prepareQuoteImage: () => new Promise((resolve) => {
        captureResolvers.push(resolve);
      }),
      shareQuoteText: sharedTextMock,
    }));

    const makeNode = (nodeType: number, tagName = '') => {
      const node: Record<string, unknown> = {
        nodeType, tagName, childNodes: [] as Record<string, unknown>[], style: {}, namespaceURI: 'http://www.w3.org/1999/xhtml',
        ownerDocument: null as unknown,
        parentNode: null as unknown,
        appendChild(child: Record<string, unknown>) {
          child.parentNode = node;
          (node.childNodes as Record<string, unknown>[]).push(child);
          return child;
        },
        insertBefore(child: Record<string, unknown>, before: Record<string, unknown> | null) {
          child.parentNode = node;
          const list = node.childNodes as Record<string, unknown>[];
          const idx = before ? list.indexOf(before) : -1;
          if (idx >= 0) list.splice(idx, 0, child);
          else list.push(child);
          return child;
        },
        removeChild(child: Record<string, unknown>) {
          const list = node.childNodes as Record<string, unknown>[];
          const idx = list.indexOf(child);
          if (idx >= 0) list.splice(idx, 1);
          child.parentNode = null;
          return child;
        },
        addEventListener() {}, removeEventListener() {}, setAttribute() {}, removeAttribute() {},
      };
      return node;
    };
    const fakeDoc: Record<string, unknown> = {
      nodeType: 9,
      createElement: (tag: string) => { const el = makeNode(1, tag.toUpperCase()); el.ownerDocument = fakeDoc; return el; },
      createElementNS: (_ns: string, tag: string) => { const el = makeNode(1, tag.toUpperCase()); el.ownerDocument = fakeDoc; return el; },
      createTextNode: () => { const tn = makeNode(3); tn.ownerDocument = fakeDoc; return tn; },
      createComment: () => { const c = makeNode(8); c.ownerDocument = fakeDoc; return c; },
      addEventListener() {}, removeEventListener() {},
    };
    const container = makeNode(1, 'DIV');
    container.ownerDocument = fakeDoc;
    const prevAct = (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT;
    const prevDoc = (globalThis as { document?: unknown }).document;
    const prevWin = (globalThis as { window?: unknown }).window;
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    (globalThis as { document?: unknown }).document = fakeDoc;
    (globalThis as { window?: unknown }).window = { document: fakeDoc, HTMLIFrameElement: function FakeIframe() {} };

    try {
      const React = await import('react');
      const clientModule: string = 'react-dom/client';
      const { createRoot } = (await import(clientModule)) as {
        createRoot(target: unknown): { render(node: ReactNode): void; unmount(): void };
      };
      const { OrderReceiptScreen: LiveScreen } = await import('./OrderReceiptScreen');
      const quote = { id: 'cotizacion-ficticia', status: 'aceptada', clientId: 'cliente-ficticio', title: 'Ramo ficticio',
        finalPriceCents: 1000, shareImage: true, sharePhotoKey: photoKey } as unknown as QuoteRecord;
      const liveApi = { ...api, phase: 'lista', quoteData: { ...api.quoteData, quotes: [quote] } } as unknown as SessionApi;
      const root = createRoot(container);

      await React.act(async () => {
        root.render(React.createElement(LiveScreen, { api: liveApi, order, onBack() {} }));
      });
      await React.act(async () => {
        refs.layout?.({ nativeEvent: { layout: { width: 320, height: 420 } } });
      });
      expect(captureResolvers.length).toBeGreaterThanOrEqual(1);
      await React.act(async () => {
        captureResolvers.shift()?.({
          share: () => new Promise((resolve) => { finishRecapture = resolve; }),
          release: releaseMock,
        });
      });
      expect(refs.footer?.label).toBe('Compartir');
      expect(refs.footer?.disabled).toBe(false);

      // Race B1: iniciar share(), actualizar orden antes de terminar la recaptura, resolver captura nueva y luego fallar recaptura vieja.
      await React.act(async () => {
        refs.footer?.onPress?.();
      });
      await React.act(async () => {
        root.render(React.createElement(LiveScreen, {
          api: liveApi,
          order: { ...order, description: 'Ramo actualizado' },
          onBack() {},
        }));
      });
      expect(captureResolvers.length).toBe(1);
      await React.act(async () => {
        captureResolvers.shift()?.({ share: async () => 'shared', release: releaseMock });
      });
      expect(refs.footer?.label).toBe('Compartir');
      expect(refs.footer?.disabled).toBe(true);

      refs.texts = [];
      await React.act(async () => {
        finishRecapture?.({ problem: 'No pudimos preparar la imagen. Puedes compartir el texto.' });
      });
      expect(refs.footer?.label).toBe('Compartir');
      expect(refs.footer?.disabled).toBe(false);
      expect(refs.texts.some((text) => text.includes('No pudimos preparar la imagen'))).toBe(false);

      // Race B2: recaptura pendiente mientras llega un rerender con foto nueva aún cargando (ready=false -> retorno temprano del efecto).
      await React.act(async () => {
        refs.checkbox?.onPress?.();
      });
      await React.act(async () => {
        refs.image?.onLoad?.();
      });
      expect(captureResolvers.length).toBe(1);
      await React.act(async () => {
        finishRecapture = null;
        captureResolvers.shift()?.({
          share: () => new Promise((resolve) => { finishRecapture = resolve; }),
          release: releaseMock,
        });
      });
      await React.act(async () => {
        refs.footer?.onPress?.();
      });
      expect(finishRecapture).toBeTypeOf('function');
      await React.act(async () => {
        root.render(React.createElement(LiveScreen, {
          api: { ...liveApi, quoteData: { ...liveApi.quoteData, quotes: [{ ...quote, sharePhotoKey: photoKeyB }] } } as unknown as SessionApi,
          order,
          onBack() {},
        }));
      });
      expect(refs.footer?.label).toBe('Abriendo la foto…');
      refs.texts = [];
      await React.act(async () => {
        finishRecapture?.({ problem: 'No pudimos preparar la imagen. Puedes compartir el texto.' });
      });
      expect(refs.footer?.label).toBe('Abriendo la foto…');
      expect(refs.texts.some((text) => text.includes('No pudimos preparar la imagen'))).toBe(false);

      // Race A: completar carga de foto actual, luego en el mismo lote desmarcar+remarcar y disparar onError viejo -> sigue marcada y sin aviso de error.
      await React.act(async () => {
        refs.image?.onLoad?.();
      });
      expect(refs.checkbox?.['aria-checked']).toBe(true);
      const staleError = refs.image?.onError;
      expect(staleError).toBeTypeOf('function');

      refs.texts = [];
      await React.act(async () => {
        refs.checkbox?.onPress?.();
        refs.checkbox?.onPress?.();
        staleError?.();
      });
      expect(refs.checkbox?.['aria-checked']).toBe(true);
      expect(refs.texts.some((text) => text.includes('No pude abrir esa foto'))).toBe(false);

      await React.act(async () => {
        root.unmount();
      });
    } finally {
      (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = prevAct;
      if (prevDoc === undefined) delete (globalThis as { document?: unknown }).document;
      else (globalThis as { document?: unknown }).document = prevDoc;
      if (prevWin === undefined) delete (globalThis as { window?: unknown }).window;
      else (globalThis as { window?: unknown }).window = prevWin;
    }
  });

  it('muestra título de estado, botón primario y filas secundarias correctas en los 6 estados de cotización (#172)', () => {
    const future = '2099-12-31';
    const past = '2026-01-01';
    const baseQuote = {
      id: 'cot-estado', clientId: 'cli-1', title: 'Ramo Primaveral',
      finalPriceCents: 145000, costCents: 65432, shareDescription: 'Rosas y eucalipto',
      shareDepositPercent: 50, shareImage: false, sharePhotoKey: null,
      references: [{ label: 'Ref secreta', priceCents: 99999 }],
    } as unknown as QuoteRecord;
    const baseApi = {
      ...api,
      quoteData: { ...api.quoteData, validDays: 3, quotes: [], clients: [{ id: 'cli-1', name: 'Valeria Ficticia', phone: '5550001111', notes: 'NOTA_SECRETA' }] },
      orderData: { ...api.orderData, orders: [] },
    } as unknown as SessionApi;

    const renderQuote = (patch: Record<string, unknown>, extraApi?: Partial<SessionApi>) => {
      const q = { ...baseQuote, ...patch } as unknown as QuoteRecord;
      const scopedApi = { ...baseApi, ...extraApi, quoteData: { ...baseApi.quoteData, quotes: [q] } } as unknown as SessionApi;
      return renderToStaticMarkup(createElement(QuoteShareScreen, {
        api: scopedApi, quote: q, backLabel: 'Cotizar',
        onBack() {}, onUpdated() {}, onVersion() {}, onConvert() {}, onOrder() {},
      }));
    };

    const draftHtml = renderQuote({ status: 'borrador', validUntil: future });
    expect(draftHtml).toContain('Lista para enviar');
    expect(draftHtml).toContain('Para Valeria Ficticia');
    expect(draftHtml).toContain('Enviar</button>');
    expect(draftHtml).toContain('Ya la mandé');
    expect(draftHtml).not.toMatch(/Ya aceptó|No la mandé|Compartir/);
    expect(draftHtml).toContain('Guardar como ramo nuevo');
    expect(draftHtml).not.toMatch(/654\.32|999\.99|NOTA_SECRETA|5550001111/);

    const sentHtml = renderQuote({ status: 'enviada', validUntil: future });
    expect(sentHtml).toContain('Por responder');
    expect(sentHtml).toContain('Ya aceptó</button>');
    expect(sentHtml).toContain('Enviar otra vez');
    // P-37 (AG-370): opened later, «No la mandé» and «Cancelar cotización» wait in ⋮; «No le interesó» is the one way out in sight.
    expect(sentHtml).not.toContain('No la mandé');
    expect(sentHtml).not.toContain('Cancelar cotización');
    expect(sentHtml).toContain('No le interesó');
    const sentToday = renderQuote({ status: 'enviada', sentAt: new Date().toISOString(), validUntil: future });
    expect(sentToday.replace(/\u00a0/g, ' ')).toContain('Valeria Ficticia · desde hoy');
    // The app cannot know that the message went out, so it never says so.
    for (const html of [sentHtml, sentToday]) expect(html).not.toMatch(/enviada|enviad[ao]|mandaste|se envió/i);
    expect(sentHtml).toContain('Hacer otra versión');
    expect(sentHtml).toContain('Ya aceptó');
    expect(sentHtml).toContain('No le interesó');
    // «Cancelar cotización» waits in ⋮ (P-37, AG-370).

    const expiredHtml = renderQuote({ status: 'enviada', validUntil: past });
    expect(expiredHtml).toContain('Vencida');
    expect(expiredHtml).toContain('Hacer otra versión</button>');
    expect(expiredHtml).not.toContain('Enviar');
    expect(expiredHtml).toContain('Ya aceptó');
    expect(expiredHtml).not.toContain('No la mandé'); // in ⋮ (P-37)

    const acceptedConvertHtml = renderQuote({ status: 'aceptada', validUntil: future });
    expect(acceptedConvertHtml).toContain('Aceptada');
    expect(acceptedConvertHtml).toContain('Apartar el pedido</button>');
    expect(acceptedConvertHtml).not.toMatch(/Deshacer|No la mandé/);
    expect(acceptedConvertHtml).toContain('Hacer otra versión');

    const acceptedOrderHtml = renderQuote(
      { id: 'cotizacion-ficticia', status: 'aceptada', validUntil: future },
      { orderData: api.orderData },
    );
    expect(acceptedOrderHtml).toContain('Ver pedido D4-0142-B</button>');

    const rejectedHtml = renderQuote({ status: 'rechazada', validUntil: future });
    expect(rejectedHtml).toContain('Rechazada');
    expect(rejectedHtml).toContain('Hacer otra versión');
    expect(rejectedHtml).not.toContain('Enviar');

    const canceledHtml = renderQuote({ status: 'cancelada', validUntil: future });
    expect(canceledHtml).toContain('Cancelada');
    expect(canceledHtml).toContain('Hacer otra versión');
    expect(canceledHtml).not.toContain('Enviar');

    const blockedHtml = renderQuote(
      { id: 'cot-bloqueada', status: 'aceptada', validUntil: future },
      { failed: [{ opId: 'op-1', op: { entity: 'order', entityId: 'ord-1', kind: 'create', fields: { quoteId: 'cot-bloqueada' } } }] as unknown as SessionApi['failed'] },
    );
    expect(blockedHtml).toContain('data-tone="info"');
    expect(blockedHtml).not.toContain('data-tone="warn"');
  });
});
