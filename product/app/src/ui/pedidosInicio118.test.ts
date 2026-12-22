import { act, createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { OrderRecord } from '../order/repository';
import type { Payment } from '../order/payments';
import { localDate } from '../../../shared/src/domain/quote';
import { fakeScreen } from './mountedDom';

const mocks = vi.hoisted(() => ({ readAgenda: vi.fn() }));
vi.mock('../order/agenda117', async (original) => ({
  ...await original<object>(),
  readAgenda117: mocks.readAgenda,
}));

import {
  accionesPedidoInicioReal118,
  filaPedidoInicio118,
  filasPedidoHoy118,
  pedidosHoyInicio118,
  usePedidosInicio118,
} from './pedidosInicio118';

const TODAY = localDate(new Date());
const OTHER_DAY = (() => {
  const date = new Date(`${TODAY}T12:00:00`);
  date.setDate(date.getDate() + 1);
  return localDate(date);
})();
const NOW = '2026-12-21T18:00:00.000Z';

function payment(id: string, orderId: string, amountCents: number): Payment {
  return {
    id, orderId, amountCents, method: 'efectivo', effectiveDate: TODAY, createdAt: NOW, createdBy: 'u1',
    note: null, reverses: null,
  } as unknown as Payment;
}

function row(
  id: string,
  patch: Partial<OrderRecord> = {},
  extra: Partial<AgendaItem117> = {},
): AgendaItem117 {
  const payments = extra.payments ?? [];
  const order: OrderRecord = {
    id, quoteId: `q-${id}`, clientId: 'c1', modelId: null, origin: 'propio',
    description: 'Ramo ficticio', folio: `D1-${id}`, folioReview: false,
    itemsCents: 1000, shippingCents: 0, totalCents: 1000, state: 'confirmado',
    stateHistory: [], modality: 'recoleccion', deliveryDate: TODAY, shiftId: null,
    deliveryTime: '12:00', createdAt: NOW, createdBy: 'u1', pending: false, practice: false,
    lines: [], fields: {}, ...patch,
  };
  const paid = extra.paid ?? payments.reduce((sum, p) => sum + p.amountCents, 0);
  return {
    order,
    meta: { buyer: 'Clienta Ficticia', channel: 'WhatsApp', job: 'Encargo ficticio' } as AgendaItem117['meta'],
    payments,
    paid,
    balance: order.totalCents - paid,
    turn: order.deliveryTime ?? '',
    stage: 'Confirmado',
    photoKey: null,
    blocked: false,
    ...extra,
  };
}

describe('pedidosInicio118 â€” Agenda de hoy real desde readAgenda117', () => {
  it('solo incluye pedidos vigentes de hoy: excluye otro dÃ­a, cancelados, archivados y Papelera', () => {
    const rows = [
      row('o-today', { description: 'Ramo de hoy' }),
      row('o-tomorrow', { deliveryDate: OTHER_DAY }),
      row('o-cancelled', { state: 'cancelado' }),
      row('o-archived', { archivedAt118: NOW }),
      row('o-binned', { binnedAt117: NOW }),
      row('o-delivered', { state: 'entregado' }),
    ];
    expect(filasPedidoHoy118(rows, TODAY).map((entry) => entry.order.id)).toEqual(['o-today', 'o-delivered']);
    expect(pedidosHoyInicio118(rows, TODAY).map((entry) => entry.id)).toEqual(['o-today', 'o-delivered']);
  });

  it('mapea la fila real con datos de cliente, etapa, saldo y modalidad', () => {
    const visible = filaPedidoInicio118(row('o1', { description: 'Ramo Aurora', modality: 'envio' }, {
      payments: [payment('p1', 'o1', 400)],
      paid: 400,
      balance: 600,
      stage: 'En producciÃ³n',
    }));
    expect(visible).toMatchObject({
      id: 'o1',
      title: 'Ramo Aurora',
      detail: 'Clienta Ficticia',
      badge: 'En producciÃ³n',
      balance: '$6',
      delivery: true,
      orderId: 'o1',
      hasPayments: true,
    });
    const paid = filaPedidoInicio118(row('o2', { state: 'entregado' }, { paid: 1000, balance: 0 }));
    expect(paid.balance).toBe('Pagado');
  });

  it('ordena activos antes que entregados y luego por turno sin usar el orden global', () => {
    const rows = [
      row('o-entregado', { state: 'entregado', deliveryTime: '09:00' }, { turn: '09:00' }),
      row('o-tarde', { deliveryTime: '17:00' }, { turn: '17:00' }),
      row('o-temprano', { deliveryTime: '10:00' }, { turn: '10:00' }),
    ];
    expect(filasPedidoHoy118(rows, TODAY).map((entry) => entry.order.id)).toEqual(['o-temprano', 'o-tarde', 'o-entregado']);
  });
});

describe('accionesPedidoInicioReal118 â€” mismo menÃº/bandeja que Agenda, siempre por id exacto', () => {
  const options = (fila: AgendaItem117, over: Partial<Parameters<typeof accionesPedidoInicioReal118>[0]> = {}) => ({
    fila,
    vivo: vi.fn(() => true),
    puedeEscribir: vi.fn(() => true),
    abrir: vi.fn(),
    avanzar: vi.fn(),
    archivar: vi.fn(),
    copiarFolio: vi.fn(),
    extensiones: true,
    ...over,
  });

  it('confirmado con saldo: bandeja Cobrar/Entrega y menÃº canÃ³nico con el id de esta fila', () => {
    const fila = row('o-a', {}, { payments: [payment('p1', 'o-a', 400)], paid: 400, balance: 600 });
    const opts = options(fila);
    const acciones = accionesPedidoInicioReal118(opts);
    expect(acciones.izq!.map((entry) => entry.t)).toEqual(['Cobrar', 'Entrega']);
    expect(acciones.menu?.items.map((entry) => entry.t)).toEqual([
      'Empezar a preparar', 'Anotar pago', 'Cambiar la entrega', 'Ver la receta',
      'Ver el comprobante', 'Copiar folio', 'Cancelar pedido',
    ]);
    expect(acciones.menu?.t).toBe('Pedido D1-o-a');
    acciones.izq![0]!.run({} as HTMLElement);
    expect(opts.abrir).toHaveBeenLastCalledWith('o-a', 'pay');
    acciones.izq![1]!.run({} as HTMLElement);
    expect(opts.abrir).toHaveBeenLastCalledWith('o-a', 'editDelivery');
    acciones.menu!.items.find((entry) => entry.t === 'Cancelar pedido')!.run({} as HTMLElement);
    expect(opts.abrir).toHaveBeenLastCalledWith('o-a', 'cancel');
    acciones.menu!.items.find((entry) => entry.t === 'Ver el comprobante')!.run({} as HTMLElement);
    expect(opts.abrir).toHaveBeenLastCalledWith('o-a', 'receipt');
    acciones.menu!.items.find((entry) => entry.t === 'Ver la receta')!.run({} as HTMLElement);
    expect(opts.abrir).toHaveBeenLastCalledWith('o-a', 'open');
    acciones.menu!.items.find((entry) => entry.t === 'Copiar folio')!.run({} as HTMLElement);
    expect(opts.copiarFolio).toHaveBeenCalledWith('D1-o-a');
    expect(opts.abrir).toHaveBeenCalledTimes(5);
    expect(opts.abrir).not.toHaveBeenCalledWith('o-b', expect.anything());
  });

  it('preparar/listo ejecutan el avance directo; listo+envÃ­o con saldo abre cobro y nunca sale a ruta', () => {
    const confirmed = row('o-prep');
    const opts = options(confirmed);
    const prep = accionesPedidoInicioReal118(opts);
    prep.menu!.items.find((entry) => entry.t === 'Empezar a preparar')!.run({} as HTMLElement);
    expect(opts.avanzar).toHaveBeenCalledWith(confirmed, expect.objectContaining({ kind: 'apply', action: 'prepare' }));
    expect(opts.abrir).not.toHaveBeenCalled();

    const listoConSaldo = row('o-send', { state: 'listo', modality: 'envio' }, { balance: 600 });
    const opts2 = options(listoConSaldo);
    const menu2 = accionesPedidoInicioReal118(opts2);
    expect(menu2.menu?.items.some((entry) => entry.t === 'Salir a ruta')).toBe(false);
    menu2.menu!.items.find((entry) => entry.t === 'Cobrar')!.run({} as HTMLElement);
    expect(opts2.abrir).toHaveBeenCalledWith('o-send', 'settle');
    expect(opts2.avanzar).not.toHaveBeenCalled();

    const listoPagado = row('o-route', { state: 'listo', modality: 'envio' }, { paid: 1000, balance: 0 });
    const opts3 = options(listoPagado);
    const menu3 = accionesPedidoInicioReal118(opts3);
    menu3.menu!.items.find((entry) => entry.t === 'Salir a ruta')!.run({} as HTMLElement);
    expect(opts3.avanzar).toHaveBeenCalledWith(listoPagado, expect.objectContaining({ kind: 'apply', action: 'route' }));
    expect(opts3.abrir).not.toHaveBeenCalled();
  });

  it('entregado ofrece Archivar en bandeja y menÃº, sin Cancelar ni siguiente paso', () => {
    const fila = row('o-done', { state: 'entregado' }, { paid: 1000, balance: 0 });
    const opts = options(fila);
    const acciones = accionesPedidoInicioReal118(opts);
    expect(acciones.izq!.map((entry) => entry.t)).toEqual(['Archivar']);
    expect(acciones.menu?.items.map((entry) => entry.t)).toEqual(['Ver la receta', 'Copiar folio', 'Archivar']);
    acciones.izq![0]!.run({} as HTMLElement);
    expect(opts.archivar).toHaveBeenCalledWith(fila);
  });

  it('sin permiso de pedidos no ofrece escrituras, pero conserva lectura y copia', () => {
    const fila = row('o-read', {}, { payments: [payment('p1', 'o-read', 400)], paid: 400, balance: 600 });
    const opts = options(fila, { puedeEscribir: vi.fn(() => false) });
    const acciones = accionesPedidoInicioReal118(opts);
    expect(acciones.izq).toEqual([]);
    expect(acciones.menu?.items.map((entry) => entry.t)).toEqual(['Ver la receta', 'Ver el comprobante', 'Copiar folio']);
    acciones.menu!.items.find((entry) => entry.t === 'Ver la receta')!.run({} as HTMLElement);
    expect(opts.abrir).toHaveBeenCalledWith('o-read', 'open');
  });

  it('si la sesiÃ³n/AppLock deja de estar viva, el menÃº y sus acciones se apagan', () => {
    const fila = row('o-live');
    let live = true;
    let can = true;
    const opts = options(fila, { vivo: vi.fn(() => live), puedeEscribir: vi.fn(() => can) });
    const acciones = accionesPedidoInicioReal118(opts);
    const cobrar = acciones.izq![0]!;
    expect(cobrar.puede?.({} as HTMLElement)).toBe(true);
    can = false;
    expect(cobrar.puede?.({} as HTMLElement)).toBe(false);
    cobrar.run({} as HTMLElement);
    expect(opts.abrir).not.toHaveBeenCalled();
    can = true;
    live = false;
    expect(cobrar.puede?.({} as HTMLElement)).toBe(false);
    cobrar.run({} as HTMLElement);
    expect(opts.abrir).not.toHaveBeenCalled();
    expect(accionesPedidoInicioReal118(opts)).toEqual({ izq: [], menu: null });
  });

  it('sin extensiones de pedido no ofrece Entrega ni Cambiar la entrega', () => {
    const fila = row('o-ext');
    const opts = options(fila, { extensiones: false });
    const acciones = accionesPedidoInicioReal118(opts);
    expect(acciones.izq!.map((entry) => entry.t)).toEqual(['Cobrar']);
    expect(acciones.menu?.items.some((entry) => entry.t === 'Cambiar la entrega')).toBe(false);
  });
});

describe('usePedidosInicio118 â€” permiso, identidad/PIN y refresco por snapshot', () => {
  const screen = fakeScreen(() => {});
  let latest: ReturnType<typeof usePedidosInicio118> | null = null;
  let currentProps: OrdersProps117;

  function Harness({ orders }: { orders: OrdersProps117 }) {
    latest = usePedidosInicio118(orders);
    return null;
  }

  function makeProps(state: { current: boolean; portCurrent: boolean; canWrite: boolean; snapshot: string }): OrdersProps117 {
    return {
      port: {
        deps: {
          author: 'u1', now: () => NOW,
          store: { listRecords: async () => [] }, engine: {},
        },
        current: () => state.portCurrent,
      },
      ctx: { key: 'ctx-inicio', data: { workshop: 'taller-1', sessionKey: 'sesion-1' } },
      photos: {}, current: () => state.current, mutate: async () => null, home: () => undefined,
      canWrite: () => state.canWrite, snapshot: state.snapshot, recorder: 'Ana', receivers: ['Ana'],
    } as unknown as OrdersProps117;
  }

  const settle = async (): Promise<void> => {
    for (let round = 0; round < 8; round += 1) await act(async () => { await Promise.resolve(); });
    await screen.redraw();
    for (let round = 0; round < 6; round += 1) await act(async () => { await Promise.resolve(); });
  };

  beforeEach(() => {
    latest = null;
    mocks.readAgenda.mockReset();
  });

  it('llena la Agenda de hoy con readAgenda117 y se refresca cuando cambia el snapshot del SyncEngine', async () => {
    const state = { current: true, portCurrent: true, canWrite: true, snapshot: 's1' };
    currentProps = makeProps(state);
    mocks.readAgenda.mockResolvedValueOnce([row('o1', { state: 'confirmado' }), row('o-other', { deliveryDate: OTHER_DAY })]);
    await screen.mount(() => createElement(Harness, { orders: currentProps }));
    await settle();
    expect(latest?.feed.map((entry) => entry.id)).toEqual(['o1']);

    state.snapshot = 's2';
    currentProps = makeProps(state);
    mocks.readAgenda.mockResolvedValueOnce([row('o1', { state: 'en_produccion' }, { stage: 'En producciÃ³n' }), row('o-other', { deliveryDate: OTHER_DAY })]);
    await screen.redraw();
    await settle();
    expect(mocks.readAgenda).toHaveBeenCalledTimes(2);
    expect(latest?.feed.map((entry) => entry.id)).toEqual(['o1']);
    expect(latest?.feed[0]?.badge).toBe('En producciÃ³n');
  });

  it('bloqueo de app/sesiÃ³n o identidad distinta vacÃ­a la Agenda de hoy y las acciones', async () => {
    const state = { current: true, portCurrent: true, canWrite: true, snapshot: 's1' };
    currentProps = makeProps(state);
    mocks.readAgenda.mockResolvedValue([row('o1')]);
    await screen.mount(() => createElement(Harness, { orders: currentProps }));
    await settle();
    expect(latest?.feed).toHaveLength(1);
    expect(latest?.canWrite()).toBe(true);

    // PIN/AppLock o cambio de sesiÃ³n: el guard de lectura deja de estar vivo.
    state.current = false;
    currentProps = makeProps(state);
    await screen.redraw();
    await settle();
    expect(latest?.feed).toEqual([]);
    expect(latest?.rows).toEqual([]);
    expect(latest?.canWrite()).toBe(false);

    state.current = true;
    state.portCurrent = false;
    currentProps = makeProps(state);
    await screen.redraw();
    await settle();
    expect(latest?.feed).toEqual([]);
    expect(latest?.canWrite()).toBe(false);
  });

  it('sin permiso de pedidos conserva la lectura de Agenda pero cierra las escrituras', async () => {
    const state = { current: true, portCurrent: true, canWrite: false, snapshot: 's1' };
    currentProps = makeProps(state);
    mocks.readAgenda.mockResolvedValue([row('o1')]);
    await screen.mount(() => createElement(Harness, { orders: currentProps }));
    await settle();
    expect(latest?.feed.map((entry) => entry.id)).toEqual(['o1']);
    expect(latest?.canWrite()).toBe(false);
  });
});
