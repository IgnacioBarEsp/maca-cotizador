import { describe, expect, it } from 'vitest';
import { agendaDateTime, agendaOrders, agendaWeek } from './agenda';
import type { OrderRecord } from './repository';

const now = new Date('2026-11-30T05:59:59Z');
const order = (folio: string, date: string, patch: Partial<OrderRecord> = {}) => ({
  id: folio, folio, description: 'Ramo Ópalo ficticio', clientId: 'client', state: 'confirmado', deliveryDate: date, ...patch,
}) as OrderRecord;
const clients = new Map([['client', 'Lía Ficticia']]);
const shifts = ['t1', 't2'];

describe('order agenda', () => {
  it('uses Monday–Sunday and keeps the local calendar independent of the host', () => {
    expect(agendaWeek(now)).toEqual({ start: '2026-11-23', end: '2026-11-29' });
    expect(agendaWeek(new Date('2026-11-30T06:00:00Z'))).toEqual({ start: '2026-11-30', end: '2026-12-06' });
    const monday = order('D1-0001', '2026-11-30');
    expect(agendaOrders([monday], 'hoy', now, '', clients, shifts).orders).toEqual([]);
    expect(agendaOrders([monday], 'manana', now, '', clients, shifts).orders).toEqual([monday]);
    expect(agendaDateTime('2026-11-30T05:59:59Z')).not.toBe(agendaDateTime('2026-11-30T06:00:00Z'));
  });

  it('matches folio, suffix, customer and bouquet in order, and excludes cancelled sales from active totals', () => {
    const a = order('D1-0142-B', '2026-11-29', { shiftId: 't1', deliveryTime: '13:30' });
    const b = order('D1-0143', '2026-11-29', { shiftId: 't2', deliveryTime: '12:00' });
    const c = order('D1-0190', '2026-11-29', { state: 'cancelado' });
    const orders = [b, c, a];
    expect(agendaOrders(orders, 'hoy', now, 'LIA', clients, shifts)).toEqual({ total: 2, orders: [a, b] });
    expect(agendaOrders(orders, 'hoy', now, 'opalo', clients, shifts).orders).toEqual([a, b]);
    expect(agendaOrders(orders, 'hoy', now, 'd1-0142', clients, shifts).orders).toEqual([a]);
    expect(agendaOrders(orders, 'hoy', now, 'D1-0142-b', clients, shifts).orders).toEqual([a]);
    expect(agendaOrders(orders, 'cancelados', now, '0190', clients, shifts)).toEqual({ total: 1, orders: [c] });
  });
});
