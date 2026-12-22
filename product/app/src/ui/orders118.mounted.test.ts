import { act, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { OrderRecord } from '../order/repository';
import type { useOrders117 } from './useOrders117';

const mocks = vi.hoisted(() => ({
  reopen: vi.fn(),
  booking: null as Record<string, any> | null,
}));

vi.mock('../order/actions117', async (original) => ({
  ...await original<object>(),
  reopenOrder117: mocks.reopen,
}));
vi.mock('../quote/repository', async (original) => {
  const real = await original<object>();
  return {
    ...real,
    readQuotes: () => ({
      quotes: [{
        id: 'q1', title: 'Ramo ficticio de la cotización', status: 'aceptada', finalPriceCents: 100000,
        lines: [{ type: 'ajuste', label: 'Ramo ficticio', amountCents: 100000, applyFactor: false }],
      }],
      unreadable: 0, unreadableClientIds: new Set(), unreadableWithoutClient: false, clients: [], validDays: 3, depositPercent: 50,
    }),
  };
});
vi.mock('./useBooking117', () => ({ useBooking117: () => mocks.booking }));

import { Agenda117 } from './Agenda117.web';
import { Booking117 } from './Booking117.web';
import { OrderDetail117 } from './OrderDetail117.web';
import { allByTag, byTestId, byText, change, click, propsOf, settle, webScreen } from '../test/webDom';

const screen = webScreen();
const now = '2026-12-21T18:00:00.000Z';

function order(state: OrderRecord['state'], fields: OrderRecord['fields'] = {}, patch: Partial<OrderRecord> = {}): OrderRecord {
  const normalized: OrderRecord['fields'] = {
    state,
    stateHistory: JSON.stringify(patch.stateHistory ?? []),
    ...(state === 'cancelado' ? { cancelledAt: now } : {}),
    ...fields,
  };
  return {
    id: 'o1', quoteId: 'q1', clientId: 'c1', modelId: null, origin: 'propio', description: 'Ramo ficticio', folio: 'D1-0001',
    folioReview: false, itemsCents: 1000, shippingCents: 0, totalCents: 1000, state, stateHistory: [],
    modality: 'recoleccion', deliveryDate: '2026-12-21', shiftId: null, deliveryTime: '12:00',
    createdAt: '2026-12-18T18:00:00Z', createdBy: 'u1', pending: false, practice: false, lines: [], fields: normalized, ...patch,
  };
}

function item(state: OrderRecord['state'] = 'confirmado', fields: OrderRecord['fields'] = {}, patch: Partial<OrderRecord> = {}): AgendaItem117 {
  const o = order(state, fields, patch);
  return {
    order: o,
    meta: { buyer: 'Rosa Ficticia', channel: 'WhatsApp' } as AgendaItem117['meta'],
    payments: state === 'cancelado'
      ? [{ id: 'p1', orderId: 'o1', amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10', createdAt: now, createdBy: 'u1', note: null, reverses: null, replaces: null }]
      : [],
    paid: state === 'cancelado' ? 400 : 0,
    balance: state === 'cancelado' ? 600 : 1000,
    turn: '12:00', stage: state, photoKey: null, blocked: false,
  };
}

function makeH() {
  return {
    rows: [], selected: null, busy: false, error: '', notice: '', conflictId: '',
    open: vi.fn(), back: vi.fn(), refresh: vi.fn(), dismissNotice: vi.fn(async () => true),
    run: vi.fn(async () => true), runOn: vi.fn(async () => true), lastError: () => '',
    writeDeferred: vi.fn(async () => true),
  } as unknown as ReturnType<typeof useOrders117>;
}

function makeProps(overrides: Partial<OrdersProps117> = {}): OrdersProps117 {
  return {
    port: {
      deps: {
        author: 'u1', now: () => now,
        store: {
          getRecord: async () => ({ deleted: false, fields: { name: 'Ramo ficticio' } }),
          listRecords: async () => [],
        },
      },
    },
    ctx: {}, photos: {} as OrdersProps117['photos'], current: () => true, mutate: vi.fn(async () => null), home: vi.fn(),
    recorder: 'Ana Ficticia', receivers: ['Ana Ficticia'], ...overrides,
  } as unknown as OrdersProps117;
}

// La agenda usa el día de hoy: sin fijarlo, los pedidos del 21 dejan de verse al día siguiente.
afterEach(() => { vi.useRealTimers(); });
beforeEach(() => {
  vi.setSystemTime(now);
  mocks.reopen.mockReset();
  mocks.reopen.mockResolvedValue({ status: 'pending', opId: 'op-reopen', orderId: 'o1', returnsTo: 'confirmado' });
});

describe('Comanda v1.18', () => {
  it('muestra folio copiable, abre «Ver cotización» en solo lectura y no ofrece editar ni cobrar dentro', async () => {
    const h = makeH();
    await screen.mount(() => createElement(OrderDetail117, { props: makeProps(), h, item: item() }));
    expect(byText(screen.container, 'Copiar folio D1-0001', 'button')).toBeTruthy();
    await click(byTestId(screen.container, 'order-view-quote')!);
    await settle(10);
    const dialog = byTestId(screen.container, 'order-quote-view')!;
    expect(dialog).toBeTruthy();
    expect(dialog.textContent).toContain('Cotización de origen');
    expect(dialog.textContent).toContain('Solo lectura');
    expect(dialog.textContent).toContain('Ramo ficticio de la cotización');
    expect(allByTag(dialog, 'button').map((button) => button.textContent?.trim())).toEqual(['Cerrar']);
    expect(screen.container.querySelector('.cmd118-tag')?.textContent).toContain('Apartado');
    expect(screen.container.querySelector('.cmd118-bills')?.childNodes.length).toBe(10);
    expect(screen.container.querySelector('.cmd118-date')?.textContent).toContain('21');
  });

  it('con saldo la acción principal es cobrar y entregar con saldo es explícita, con receptor y sin cobro automático', async () => {
    const h = makeH();
    const ready = item('listo', {}, { deliveryTime: '12:00' });
    await screen.mount(() => createElement(OrderDetail117, { props: makeProps(), h, item: ready }));
    const pay = byTestId(screen.container, 'order-pay')!;
    expect(pay.textContent).toContain('Cobrar');
    expect(byTestId(screen.container, 'order-deliver-balance')?.textContent).toContain('Entregar con saldo pendiente');
    await click(byTestId(screen.container, 'order-deliver-balance')!);
    const dialog = allByTag(screen.container, 'dialog').find((entry) => entry.open)!;
    expect(dialog.textContent).toContain('saldo');
    expect(byTestId(screen.container, 'delivery-balance-warning')).toBeTruthy();
    const other = byTestId(screen.container, 'delivery-other')!;
    await act(async () => { await propsOf(other)!.onChange({ currentTarget: { checked: true }, target: { checked: true } }); });
    await settle(3);
    await click(byTestId(screen.container, 'delivery-confirm')!);
    expect(h.run).not.toHaveBeenCalled();
    expect(byTestId(screen.container, 'delivery-name')).toBeTruthy();
    expect(screen.document.activeElement?.getAttribute('data-testid')).toBe('delivery-name');
    await change(byTestId(screen.container, 'delivery-name')!, 'Persona Ficticia');
    await click(byTestId(screen.container, 'delivery-confirm')!);
    await settle(5);
    expect(h.run).toHaveBeenCalledWith(expect.objectContaining({
      kind: 'deliver', name: 'Persona Ficticia', pickupByOther: true,
    }));
    expect(h.run).not.toHaveBeenCalledWith(expect.objectContaining({ kind: 'pay' }));
  });

  it('cancelado con crédito muestra saldo a favor y reabrir solo aparece a administración con confirmación que nombra el crédito', async () => {
    const h = makeH();
    const cancelled = item('cancelado', { cancelOutcome: 'credito', cancelNote: 'Acuerdo ficticio', cancelledAt: now }, {
      stateHistory: [{ from: 'confirmado', to: 'cancelado', at: now, by: 'u1' }],
    });
    await screen.mount(() => createElement(OrderDetail117, { props: makeProps({ isAdmin: false }), h, item: cancelled }));
    expect(byTestId(screen.container, 'order-cancel-credit')?.textContent).toContain('Saldo a favor');
    expect(byTestId(screen.container, 'order-reopen')).toBeNull();
    expect(screen.container.textContent).toContain('Solo una administradora puede reabrir un pedido cancelado.');
    await screen.unmount();

    await screen.mount(() => createElement(OrderDetail117, { props: makeProps({ isAdmin: true }), h, item: cancelled }));
    await click(byTestId(screen.container, 'order-reopen')!);
    const dialog = byTestId(screen.container, 'order-reopen-dialog')!;
    expect(dialog.textContent).toContain('crédito a favor');
    await click(byTestId(screen.container, 'order-reopen-confirm')!);
    await settle(5);
    expect(mocks.reopen).toHaveBeenCalledWith(expect.anything(), cancelled);
    expect(byTestId(screen.container, 'order-reopen-notice')?.textContent).toContain('Reactivación pendiente');
  });

  it('un cancelado con reembolso nombra el monto devuelto y un pedido con datos retirados no se reabre', async () => {
    const h = makeH();
    const refund = item('cancelado', { cancelOutcome: 'reembolso', cancelledAt: now }, {
      stateHistory: [{ from: 'confirmado', to: 'cancelado', at: now, by: 'u1' }],
    });
    await screen.mount(() => createElement(OrderDetail117, { props: makeProps({ isAdmin: true }), h, item: refund }));
    await click(byTestId(screen.container, 'order-reopen')!);
    expect(byTestId(screen.container, 'order-reopen-dialog')?.textContent).toContain('$4');
    await screen.unmount();

    const retired = item('cancelado', { cancelOutcome: 'credito', anonymizedAt: now }, {
      stateHistory: [{ from: 'confirmado', to: 'cancelado', at: now, by: 'u1' }],
    });
    await screen.mount(() => createElement(OrderDetail117, { props: makeProps({ isAdmin: true }), h, item: retired }));
    expect(byTestId(screen.container, 'order-reopen')).toBeNull();
    expect(byTestId(screen.container, 'order-reopen-blocked')?.textContent).toContain('privacidad');
  });
});

describe('Agenda v1.18 Corcho', () => {
  it('muestra los seis estados por palabra y leyenda, con menú y calendario accesibles', () => {
    const rows = [
      item('confirmado'), item('en_produccion'), item('listo'), item('en_camino'), item('entregado'), item('cancelado'),
    ].map((entry, index) => ({
      ...entry,
      order: { ...entry.order, id: `o${index}`, folio: `D1-000${index}`, deliveryDate: '2026-12-21' },
      meta: { buyer: `Clienta ${index}`, channel: 'WhatsApp' } as AgendaItem117['meta'],
    }));
    const h = { ...makeH(), rows, busy: false, error: '', refresh: vi.fn(), open: vi.fn(), dismissNotice: vi.fn(async () => true) };
    const html = renderToStaticMarkup(createElement(Agenda117, {
      props: makeProps(), h: h as unknown as ReturnType<typeof useOrders117>, today: '2026-12-21',
    }));
    expect(html).toContain('data-testid="agenda-page"');
    expect(html).toContain('ag118-daygroup');
    expect(html).toContain('ag118-tape');
    expect(html).toContain('ag118-row');
    expect(html).toContain('Leyenda de estados');
    for (const word of ['Apartado', 'Armando', 'Listo', 'En camino', 'Entregado', 'Cancelado']) expect(html).toContain(word);
    expect(html).toContain('data-testid="ag-menu"');
    expect(html).toContain('data-testid="ag-calendar-toggle"');
    expect(html).toContain('aria-label="Calendario de entregas"');
    expect(html).toContain('aria-controls="agCalendar"');
    expect(html).toContain('data-testid="ag-search"');
  });
});

describe('Apartar v1.18 montado', () => {
  it('ofrece seis canales, calendario kraft y alta explícita de clienta con teléfono opcional en Facebook', async () => {
    const edit = vi.fn();
    const createClientForBooking = vi.fn(async () => ({ status: 'saved' as const, id: 'clienta-nueva' }));
    const b = {
      job: '', buyer: '', channel: 'WhatsApp', clientChannel: 'whatsapp', clientId: 'clienta-vieja', phone: '',
      day: '2026-12-22', ship: false, pickup: '12:00', shift: '', dest: '', addr: '', zone: '',
      details: '', driver: '', surprise: false, fee: '0', card: '', amt: '500.00', method: 'transferencia',
      at: '2026-12-21T10:00', reason: '',
    };
    const calc = {
      error: '', errorField: null, warnings: [], total: 100000, fee: 0, amount: 50000, suggested: 50000,
      paidAt: now, shiftId: null, shiftLabel: null, pickupTime: '12:00', zoneId: null,
    };
    mocks.booking = {
      a: {
        snapshot: { itemsCents: 100000, clientId: 'clienta-vieja' }, folio: null, version: 'v1', option: 'b',
        answeredAt: now, name: 'Ramo ficticio', size: 'Normal', job: '', channel: 'WhatsApp', percent: 50, photoKey: null,
      },
      r: {
        delivery: {
          shifts: [{ id: 's', label: 'Mañana', weekdays: [1, 2, 3, 4, 5, 6, 0], start: '10:00', end: '14:00' }],
          zones: [{ id: 'z', name: 'Centro', suggestedCents: 4500 }], noDeliveryDates: [],
        },
        leadHours: 24, detailIdeas: [],
      },
      b, calc, edit, save: vi.fn(), duplicate: null, clearDuplicate: vi.fn(),
      createClientForBooking, saved: null, reverse: vi.fn(), photo: null,
      clients: [{ id: 'clienta-vieja', name: 'Vieja Ficticia', phone: '5550000000', channel: 'whatsapp', notes: null, createdAt: now }],
      orderDays: { '2026-12-22': 2 }, orderHours: {}, error: '', busy: false,
    };
    const props = {
      ...makeProps(),
      port: { deps: { author: 'u1', now: () => now, store: {} } },
      ctx: { key: 'ctx', data: { workshop: 'taller', sessionKey: 's', bouquets: [], supplies: new Map(), photos: new Map() } },
      proposal: 'q1', base: {}, photos: {} as Parameters<typeof Booking117>[0]['photos'], night: false, big: false,
      current: () => true, reserve: vi.fn(async () => null), write: vi.fn(async () => null), close: vi.fn(), back: vi.fn(),
    } as unknown as Parameters<typeof Booking117>[0];
    await screen.mount(() => createElement(Booking117, props));
    const channel = screen.container.querySelector('[id="b.channel"]')!;
    expect(channel.options.map((option: any) => option.textContent)).toEqual(['WhatsApp', 'Instagram', 'Facebook', 'Mostrador', 'Teléfono', 'Otro']);
    expect(byTestId(screen.container, 'book-row-when')).toBeTruthy();
    expect(byTestId(screen.container, 'book-row-delivery')).toBeTruthy();
    expect(byTestId(screen.container, 'book-row-card')).toBeTruthy();
    expect(byTestId(screen.container, 'book-row-pay')).toBeTruthy();
    expect(byTestId(screen.container, 'book-foot')?.textContent).toContain('Precio');
    expect(byTestId(screen.container, 'book-sheet-when')).toBeNull();
    const whenRow = byTestId(screen.container, 'book-row-when')!;
    whenRow.focus();
    await click(whenRow);
    expect(screen.container.querySelectorAll('.b118-cal-day').length).toBeGreaterThanOrEqual(28);
    expect(screen.container.querySelectorAll('.b118-cal-grid')[1]?.childNodes.length).toBe(42);
    const whenDialog = byTestId(screen.container, 'book-sheet-when')!;
    expect(whenDialog.open).toBe(true);
    const days = allByTag(whenDialog, 'button').filter((button) => button.getAttribute('data-day') && !button.disabled);
    const selectedDay = days.find((button) => button.getAttribute('aria-pressed') === 'true') ?? days[0]!;
    expect(screen.document.activeElement).toBe(selectedDay);
    const calGrid = whenDialog.querySelectorAll('.b118-cal-grid')[1]!;
    await act(async () => {
      await propsOf(calGrid)!.onKeyDown({ key: 'ArrowRight', currentTarget: calGrid, preventDefault() {}, stopPropagation() {} });
    });
    expect(screen.document.activeElement).not.toBe(selectedDay);
    await act(async () => {
      await propsOf(whenDialog)!.onCancel({ preventDefault() {}, stopPropagation() {} });
    });
    await settle(4);
    expect(byTestId(screen.container, 'book-sheet-when')).toBeNull();
    expect(screen.document.activeElement).toBe(whenRow);

    const clientTrigger = byTestId(screen.container, 'book-client-open')!;
    clientTrigger.focus();
    await click(clientTrigger);
    const clientDialog = byTestId(screen.container, 'book-client-dialog')!;
    expect(clientDialog.textContent).toContain('Clienta');
    expect(clientDialog.open).toBe(true);
    // Immediate calendar -> clienta: an old deferred focusBack must not steal focus from the live sheet.
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
    expect((screen.document.activeElement as any)?.id).toBe('b118-client-search');
    await act(async () => {
      await propsOf(clientDialog)!.onCancel({ preventDefault() {}, stopPropagation() {} });
    });
    await settle(4);
    expect(byTestId(screen.container, 'book-client-dialog')).toBeNull();
    expect(screen.document.activeElement).toBe(clientTrigger);
    await click(clientTrigger);
    expect(byTestId(screen.container, 'book-client-dialog')?.textContent).toContain('Clienta');
    await click(byText(byTestId(screen.container, 'book-client-dialog')!, 'Nueva', 'button')!);
    await click(byText(byTestId(screen.container, 'book-client-dialog')!, 'Facebook', 'button')!);
    expect(byTestId(screen.container, 'book-client-dialog')?.textContent).toContain('Teléfono (opcional)');
    await change(screen.container.querySelector('[id="b118-new-name"]')!, 'Nueva Ficticia');
    await click(byTestId(screen.container, 'book-new-client-save')!);
    await settle(5);
    expect(createClientForBooking).toHaveBeenCalledWith({ name: 'Nueva Ficticia', phone: '', channel: 'facebook' });
    expect(edit).toHaveBeenCalledWith(expect.objectContaining({
      buyer: 'Nueva Ficticia', clientId: 'clienta-nueva', clientChannel: 'facebook', channel: 'Mostrador',
    }));
  });
});
