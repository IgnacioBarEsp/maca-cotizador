import { describe, expect, it, vi } from 'vitest';
import { clientContactLine, clientHistoryDate, readClientRelationships } from './clientRelationship';
import { clientReadGaps } from './unreadableClients';
import type { OrderRecord } from '../order/repository';
import type { QuoteRecord } from './repository';

const march = '2026-04-01T05:59:00Z';
const april = '2026-04-01T06:00:00Z';
const quote = (id: string, patch: Partial<QuoteRecord> = {}) => ({
  id, clientId: 'lia', createdAt: march, sentAt: april, title: 'Ramo ficticio', status: 'enviada', ...patch,
});
const order = (id: string, patch: Partial<OrderRecord> = {}) => ({
  id, quoteId: id, clientId: 'lia', createdAt: april, description: 'Ramo ficticio', state: 'entregado' as const,
  pending: false, practice: false, ...patch,
});
const quoteData = (...quotes: ReturnType<typeof quote>[]) => ({ quotes, ...clientReadGaps() });
const orderData = (...orders: ReturnType<typeof order>[]) => ({ orders, ...clientReadGaps() });

describe('cifras de relación e historial', () => {
  it.each([
    [0, 'Nueva', 'Nueva'], [1, 'Nueva', '1 pedido'], [2, 'Frecuente', '2 pedidos'],
    [5, 'Frecuente', '5 pedidos'], [6, 'Clienta de casa', '6 pedidos'],
  ])('con %i entregados declara %s', (count, level, listDatum) => {
    const orders = Array.from({ length: count }, (_, i) => order(String(i)));
    expect(readClientRelationships(null, orderData(...orders)).figures('lia')).toEqual({
      quoteCount: 0, orderCount: count, level, listDatum, warning: null, conversion: null,
    });
  });

  it('cuenta cinco de ocho por quoteId aunque el pedido sea pendiente o de otra ficha', () => {
    const quotes = [
      quote('a', { status: 'aceptada' }), quote('b', { status: 'rechazada' }), quote('c', { status: 'cancelada' }),
      quote('d'), quote('e'), quote('f', { status: 'aceptada' }), quote('g'), quote('h'),
      quote('counter', { status: 'aceptada', sentAt: null }), quote('draft', { status: 'borrador', sentAt: null }),
      quote('other', { clientId: 'otra' }),
    ];
    const orders = [
      order('a', { pending: true }), order('a-otro', { quoteId: 'a', state: 'confirmado' }),
      order('b', { state: 'confirmado', pending: true }), order('c'), order('d'), order('e', { clientId: 'otra' }),
      order('g', { state: 'cancelado' }), order('h', { practice: true }), order('counter'),
    ];
    expect(readClientRelationships(quoteData(...quotes), orderData(...orders)).figures('lia')).toEqual({
      quoteCount: 8, orderCount: 4, level: 'Frecuente', listDatum: '4 pedidos', conversion: { converted: 5, ratio: 0.625 }, warning: null,
    });
  });

  it('prefiere cotizaciones enviadas a Nueva y excluye borradores y ventas de mostrador', () => {
    const draft = quote('draft', { sentAt: null });
    const sent = quote('sent');
    const two = readClientRelationships(quoteData(draft, sent, quote('another')), null).figures('lia');
    expect(two).toMatchObject({ listDatum: '2 cotizaciones', level: 'Nueva', conversion: { converted: 0, ratio: 0 } });
    expect(readClientRelationships(quoteData(draft, sent), null).figures('lia').listDatum).toBe('1 cotización');
    expect(readClientRelationships(quoteData(draft), null).figures('lia').conversion).toBeNull();
  });

  it('conserva cifras legibles y señala los huecos con y sin una clienta identificable', () => {
    const known = { ...quoteData(quote('visible')), unreadableClientIds: new Set(['lia']) };
    expect(readClientRelationships(known, null).figures('lia')).toMatchObject({
      quoteCount: 1, warning: 'Cifras incompletas',
    });
    expect(readClientRelationships(known, null).figures('otra').warning).toBeNull();
    const partial = readClientRelationships(known, { ...orderData(), unreadableWithoutClient: true });
    expect(partial.unreadableWithoutClient).toBe(true);
    expect(partial.figures('lia').warning).toBe('Cifras incompletas');
    expect(partial.figures('otra')).toMatchObject({
      listDatum: null, warning: 'Algunas cifras pueden estar incompletas', conversion: null,
    });
  });

  it('ordena por alta e id, conserva cancelados y no repite conversiones ni incluye prácticas', () => {
    const quotes = [quote('a'), quote('b'), quote('c'), quote('d', { createdAt: april }), quote('outside', { clientId: 'otra' })];
    const orders = [order('for-a', { quoteId: 'a', state: 'cancelado' }), order('for-b', { quoteId: 'b', practice: true }),
      order('for-c', { quoteId: 'c', clientId: 'otra' })];
    const relationship = readClientRelationships(quoteData(...quotes), orderData(...orders));
    expect(relationship.history('lia').map(({ kind, id, title }) => [kind, id, title]))
      .toEqual([['quote', 'd', 'Ramo ficticio'], ['order', 'for-a', 'Ramo ficticio'], ['quote', 'b', 'Ramo ficticio'], ['quote', 'c', 'Ramo ficticio']]);
    expect(relationship.history('otra').some(({ id }) => id === 'for-c')).toBe(true);
    expect(relationship.figures('lia').conversion?.converted).toBe(1);
  });
});

describe('canal y fechas del taller', () => {
  it.each([
    ['whatsapp', 'Te contacta por WhatsApp'], ['instagram', 'Te contacta por Instagram'],
    ['facebook', 'Te contacta por Facebook'], ['visita', 'Te contacta por una visita'],
    ['plataforma', 'Te contacta por la plataforma'], ['otro', 'Sin canal específico'],
  ] as const)('formatea %s con el mes local aunque en UTC ya sea abril', (channel, label) => {
    expect(clientContactLine({ channel, createdAt: march })).toEqual({ channel: label, since: 'desde marzo' });
  });

  it('formatea el día del taller a ambos lados de medianoche', () => {
    // La fecha lleva el año cuando ya no es el actual: el reloj se queda en el año de los datos.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-18T18:00:00Z') });
    try {
      expect(clientHistoryDate(march)).toBe('31 de marzo');
      expect(clientHistoryDate(april)).toBe('1 de abril');
      expect(clientHistoryDate('invalid')).toBe('');
    } finally { vi.useRealTimers(); }
  });

  it.each(['2026-02-31T18:00:00Z', '2026-99-99T00:00:00Z', '2026-03-31T24:00:00Z', '2026-03-31T23:59:60Z'])(
    'usa solo el canal para %s', (createdAt) => {
      expect(clientContactLine({ channel: 'whatsapp', createdAt })).toEqual({ channel: 'Te contacta por WhatsApp', since: null });
    },
  );

  it('admite el día bisiesto y las fracciones de segundo, y cambia de mes en la zona del taller', () => {
    expect(clientContactLine({ channel: 'visita', createdAt: '2024-02-29T19:00:00.1Z' })).toEqual({ channel: 'Te contacta por una visita', since: 'desde febrero' });
    expect(clientContactLine({ channel: 'visita', createdAt: april }).since).toBe('desde abril');
  });
});
