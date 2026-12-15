import { describe, expect, it } from 'vitest';
import {
  agendaDateTime, agendaDayLabel, agendaLocation, agendaOrders, agendaTabMatcher, agendaWeek,
  balanceDueOrders, leadTimeWarning, nextDelivery, overdueOrders, shiftHours,
} from './agenda';
import type { OrderRecord } from './repository';

const now = new Date('2026-11-30T05:59:59Z');
const order = (folio: string, date: string, patch: Partial<OrderRecord> = {}) => ({
  id: folio, folio, description: 'Ramo Ópalo ficticio', clientId: 'client', state: 'confirmado', deliveryDate: date, ...patch,
}) as OrderRecord;
const clients = new Map([['client', 'Lía Ficticia']]);
const shifts = ['t1', 't2'];

describe('order agenda', () => {
  it('pone los atrasados abiertos antes de hoy y conserva la búsqueda de los ya resueltos', () => {
    const today = order('D1-0010', '2026-11-29');
    const late = order('D1-0008', '2026-11-28', { state: 'en_camino' });
    const pending = order('D1-0007', '2026-11-27', { state: 'pendiente_anticipo' });
    const done = order('D1-0006', '2026-11-26', { state: 'entregado' });
    const sale = order('D1-0005', '2026-11-26', { state: 'entregado', origin: 'mostrador' });
    const cancelled = order('D1-0004', '2026-11-26', { state: 'cancelado' });
    const all = [today, done, late, sale, pending, cancelled];
    expect(overdueOrders(all, now)).toEqual([late, pending]);
    expect(agendaOrders(all, 'hoy', now, '', clients, shifts)).toEqual({ total: 3, orders: [pending, late, today] });
    expect(agendaOrders(all, 'hoy', now, sale.folio, clients, shifts).orders).toEqual([sale]);
    expect(agendaOrders(all, 'cancelados', now, '', clients, shifts).orders).toEqual([cancelled]);
    expect(overdueOrders([today], new Date('2026-11-30T06:00:00Z'))).toEqual([today]);
  });

  it('Por cobrar incluye entregados con saldo y pagos anulados, sin cruzar pedidos ni contar créditos', () => {
    const due = order('parcial', '2026-11-20', { state: 'entregado', totalCents: 100 });
    const reversed = order('anulado', '2026-11-29', { totalCents: 100 });
    const unpaid = order('sin-pago', '2026-12-30', { totalCents: 100 });
    const all = [due, reversed, unpaid, order('pagado', '2026-11-29', { totalCents: 100 }),
      order('credito', '2026-11-29', { totalCents: 100 }), order('cancelado', '2026-11-29', { state: 'cancelado', totalCents: 100 })];
    expect(balanceDueOrders(all, [
      { orderId: 'parcial', amountCents: 99 }, { orderId: 'pagado', amountCents: 100 },
      { orderId: 'anulado', amountCents: 100 }, { orderId: 'anulado', amountCents: -100 },
      { orderId: 'credito', amountCents: 101 }, { orderId: 'otro', amountCents: 100 },
    ])).toEqual([due, reversed, unpaid]);
  });

  it('avisa antes de 48 h según la tienda, incluso entre años, sin avisar justo en el límite', () => {
    const instant = new Date('2026-12-31T17:30:00Z');
    const day = '2027-01-02';
    expect(leadTimeWarning(day, { start: '11:30' }, instant)).toBeNull();
    expect(leadTimeWarning(day, { start: '11:31' }, instant)).toBeNull();
    expect(leadTimeWarning(day, { start: '11:30' }, new Date(instant.getTime() + 1))).toContain('48 horas');
    expect(leadTimeWarning(day, null, instant)).toContain('48 horas');
    expect(leadTimeWarning('2027-01-03', undefined, instant)).toBeNull();
    expect(leadTimeWarning('', null, instant)).toBeNull();
    expect(leadTimeWarning('2026-11-31', null, instant)).toBeNull();
  });

  it('uses Monday–Sunday and separates today, tomorrow and upcoming days strictly while keeping dates on cancelled orders', () => {
    expect(agendaWeek(now)).toEqual({ start: '2026-11-23', end: '2026-11-29' });
    expect(agendaWeek(new Date('2026-11-30T06:00:00Z'))).toEqual({ start: '2026-11-30', end: '2026-12-06' });
    const today = order('D1-0000', '2026-11-29');
    const tomorrow = order('D1-0001', '2026-11-30');
    const upcoming = order('D1-0002', '2026-12-01');
    const upcomingCancelled = order('D1-0003', '2026-12-02', { state: 'cancelado' });
    expect(agendaOrders([today, tomorrow, upcoming], 'hoy', now, '', clients, shifts).orders).toEqual([today]);
    expect(agendaOrders([today, tomorrow, upcoming], 'manana', now, '', clients, shifts).orders).toEqual([tomorrow]);
    expect(agendaOrders([today, tomorrow, upcoming, upcomingCancelled], 'proximos', now, '', clients, shifts).orders).toEqual([upcoming]);
    const matchesUpcoming = agendaTabMatcher('proximos', now);
    expect(matchesUpcoming(tomorrow)).toBe(false);
    expect(matchesUpcoming(upcoming)).toBe(true);
    expect(agendaDayLabel(today, now)).toBe('Hoy');
    expect(agendaDayLabel(tomorrow, now)).toBe('Mañana');
    expect(agendaDayLabel(upcomingCancelled, now)).toMatch(/dic|2/);
    expect(agendaDateTime('2026-11-30T05:59:59Z')).not.toBe(agendaDateTime('2026-11-30T06:00:00Z'));
  });

  it('never leaks street names, numbers or interior details when Col. lacks a comma separator', () => {
    const bare = order('D1-01', '2026-11-29', { modality: 'envio', fields: { address: 'Col. Ficticia Calle Centinela 13' } });
    const hash = order('D1-02', '2026-11-29', { modality: 'envio', fields: { address: 'Col. Jardines #45 Int. 2' } });
    const zoned = order('D1-03', '2026-11-29', { modality: 'envio', fields: { address: 'Col. #45 Calle Oculta', zoneId: 'z1' } });
    const zones = [{ id: 'z1', name: 'Centro' }];
    expect(agendaLocation(bare, zones)).toBe('Envío · Col. Ficticia');
    expect(agendaLocation(hash, zones)).toBe('Envío · Col. Jardines');
    expect(agendaLocation(zoned, zones)).toBe('Envío · Centro');
    expect(agendaLocation(bare, zones)).not.toContain('Centinela');
    expect(agendaLocation(hash, zones)).not.toContain('45');
  });

  it('matches folio, suffix, customer and bouquet globally across days and cancelled orders', () => {
    const a = order('D1-0142-B', '2026-11-29', { shiftId: 't1', deliveryTime: '13:30' });
    const b = order('D1-0143', '2026-11-29', { shiftId: 't2', deliveryTime: '12:00' });
    const c = order('D1-0190', '2026-11-29', { state: 'cancelado' });
    const d = order('D1-0210', '2026-11-30', { shiftId: 't1', deliveryTime: '10:00' });
    const orders = [b, c, a, d];
    expect(agendaOrders(orders, 'hoy', now, 'LIA', clients, shifts)).toEqual({ total: 2, orders: [a, b, c, d] });
    expect(agendaOrders(orders, 'hoy', now, 'opalo', clients, shifts).orders).toEqual([a, b, c, d]);
    expect(agendaOrders(orders, 'hoy', now, 'd1-0142', clients, shifts).orders).toEqual([a]);
    expect(agendaOrders(orders, 'hoy', now, 'D1-0142-b', clients, shifts).orders).toEqual([a]);
    expect(agendaOrders(orders, 'hoy', now, '0210', clients, shifts).orders).toEqual([d]);
    expect(agendaOrders(orders, 'cancelados', now, '0190', clients, shifts)).toEqual({ total: 1, orders: [c] });
  });

  it('searches and prepares 500 matching orders globally under 50 ms', () => {
    const pool = Array.from({ length: 500 }, (_, i) => order(
      `D1-${String(i + 1).padStart(4, '0')}`,
      i % 3 === 0 ? '2026-11-29' : i % 3 === 1 ? '2026-11-30' : '2026-12-03',
      { description: 'Ramo Ópalo común', shiftId: 't1', deliveryTime: '12:00' },
    ));
    agendaOrders(pool, 'hoy', now, 'opalo', clients, shifts);
    const start = performance.now();
    const res = agendaOrders(pool, 'hoy', now, 'opalo', clients, shifts);
    const labels = new Map<string, string>();
    for (const item of res.orders) {
      if (!labels.has(item.deliveryDate)) labels.set(item.deliveryDate, agendaDayLabel(item, now));
    }
    const elapsedMs = performance.now() - start;
    expect(res.orders).toHaveLength(500);
    expect(labels.size).toBe(3);
    expect(elapsedMs).toBeLessThan(50);
  });
});

describe('next delivery for an empty day (#353)', () => {
  it('names the next day with deliveries and how many, skipping cancelled and delivered orders', () => {
    // «now» is 29 Nov in Mexico City.
    const a = order('D1-0010', '2026-12-02');
    const b = order('D1-0011', '2026-12-02');
    const later = order('D1-0012', '2026-12-05');
    const cancelled = order('D1-0013', '2026-12-01', { state: 'cancelado' });
    const delivered = order('D1-0014', '2026-12-01', { state: 'entregado' });
    const next = nextDelivery([later, cancelled, a, delivered, b], 'hoy', now);
    expect(next).toMatchObject({ date: '2026-12-02', count: 2, tab: 'proximos' });
    expect(nextDelivery([order('D1-0015', '2026-11-30')], 'hoy', now)).toMatchObject({ count: 1, tab: 'manana', label: 'Mañana' });
    expect(nextDelivery([order('D1-0015', '2026-11-30')], 'manana', now)).toBeNull();
    expect(nextDelivery([], 'hoy', now)).toBeNull();
  });
});

describe('shiftHours (Fable, lote 4)', () => {
  it('dice las horas del turno con a. m. y p. m., en las dos mitades del día', () => {
    expect(shiftHours('11:30', '14:30').replace(/ /g, ' ')).toBe('11:30 a. m. – 2:30 p. m.');
    expect(shiftHours('15:00', '18:00').replace(/ /g, ' ')).toBe('3:00 p. m. – 6:00 p. m.');
  });
});
