import { describe, expect, it } from 'vitest';
import {
  BOOKING_CHANNELS_118,
  bookingChannelForClientChannel118,
  clientChannelFromBooking118,
  clientChannelLabel118,
  clientPhoneRequired118,
  monthDays118,
  newClientError118,
  parseHour118,
  shiftMonth118,
} from './booking118';
import { assessBook117, startBook117, type Agreed117, type BookForm117, type Rules117 } from './bookingRules117';

const now = '2026-01-01T10:00:00.000Z';
const day = '2026-01-10';
const past = '2025-12-31T10:00';
const a: Agreed117 = {
  snapshot: { itemsCents: 1560, clientId: 'clienta-vieja' }, folio: null, version: 'v1', option: 'b',
  answeredAt: now, name: 'Prueba', size: '', job: '', channel: 'WhatsApp', percent: 50, photoKey: null,
};
const rules: Rules117 = {
  delivery: {
    shifts: [{ id: 's', label: 'Mañana', weekdays: [0, 1, 2, 3, 4, 5, 6], start: '10:00', end: '14:00' }],
    zones: [{ id: 'z', name: 'Centro', suggestedCents: 4500 }],
    noDeliveryDates: [],
  },
  leadHours: 24,
};
const form = (overrides: Partial<BookForm117> = {}): BookForm117 => ({
  ...startBook117(a, rules, now),
  day,
  buyer: 'Prueba',
  ...overrides,
});

describe('booking118 canales y teléfono (#645/#648)', () => {
  it('expone seis canales visibles y mapea a un canal compatible con booking117', () => {
    expect(BOOKING_CHANNELS_118.map((entry) => entry.label)).toEqual([
      'WhatsApp', 'Instagram', 'Facebook', 'Mostrador', 'Teléfono', 'Otro',
    ]);
    expect(BOOKING_CHANNELS_118.map((entry) => entry.booking)).toEqual([
      'WhatsApp', 'Instagram', 'Mostrador', 'Mostrador', 'Teléfono', 'Mostrador',
    ]);
    expect(bookingChannelForClientChannel118('facebook')).toBe('Mostrador');
    expect(bookingChannelForClientChannel118('visita')).toBe('Mostrador');
    expect(bookingChannelForClientChannel118('telefono')).toBe('Teléfono');
    expect(clientChannelFromBooking118('WhatsApp')).toBe('whatsapp');
    expect(clientChannelFromBooking118('Teléfono')).toBe('telefono');
    expect(clientChannelLabel118('facebook')).toBe('Facebook');
  });

  it('pide teléfono solo en WhatsApp o Teléfono y lo acepta opcional en los demás', () => {
    expect(clientPhoneRequired118('whatsapp')).toBe(true);
    expect(clientPhoneRequired118('telefono')).toBe(true);
    for (const channel of ['instagram', 'facebook', 'visita', 'otro']) {
      expect(clientPhoneRequired118(channel)).toBe(false);
      expect(newClientError118({ name: 'Rosa Ficticia', phone: '', channel })).toBe('');
    }
    expect(newClientError118({ name: 'Rosa Ficticia', phone: '', channel: 'whatsapp' })).toContain('teléfono');
    expect(newClientError118({ name: 'Rosa Ficticia', phone: '555', channel: 'telefono' })).toContain('teléfono');
    expect(newClientError118({ name: '', phone: '5550000000', channel: 'otro' })).toBe('Escribe el nombre.');
    expect(newClientError118({ name: 'Rosa Ficticia', phone: '5550000001', channel: 'telefono' })).toBe('');
  });
});

describe('booking118 hora 24 h y calendario', () => {
  it('acepta formatos equivalentes de 7:00 a 21:00 y rechaza fuera de rango', () => {
    for (const raw of ['16:00', '16', '1600', '9:30', '930', '4 pm', 'medio día']) {
      expect(parseHour118(raw).ok, raw).toBe(true);
    }
    expect(parseHour118('16:00')).toMatchObject({ ok: true, value: '16:00', minutes: 960 });
    expect(parseHour118('9:30')).toMatchObject({ ok: true, value: '09:30', minutes: 570 });
    expect(parseHour118('')).toMatchObject({ ok: true, value: null, minutes: null });
    expect(parseHour118('6:59')).toMatchObject({ ok: false });
    expect(parseHour118('21:01')).toMatchObject({ ok: false });
    expect(parseHour118('25:00')).toMatchObject({ ok: false });
  });

  it('genera meses y días del calendario kraft', () => {
    expect(shiftMonth118('2026-01', -1)).toBe('2025-12');
    expect(shiftMonth118('2025-12', 1)).toBe('2026-01');
    expect(monthDays118('2024-02')).toHaveLength(29);
    expect(monthDays118('2026-02')).toHaveLength(28);
    expect(monthDays118('2026-01')[0]).toEqual({ key: '2026-01-01', day: 1 });
  });
});

describe('booking118 Apartar v1.18', () => {
  it('acepta hora opcional, envío sin hora y suma costo de zona al total', () => {
    const pickup = assessBook117(form({ hour: '', amt: '15.60', at: past }), a, rules, now);
    expect(pickup.error).toBe('');
    expect(pickup.pickupTime).toBeNull();
    expect(pickup.total).toBe(1560);

    const shipping = assessBook117(form({
      ship: true, hour: '', shift: '', zone: 'Centro', fee: '45.00',
      addr: 'Calle Ficticia 1', dest: 'Ana Ficticia', phone: '5550000001',
      amt: '30.30', at: past,
    }), a, rules, now);
    expect(shipping.error).toBe('');
    expect(shipping.fee).toBe(4500);
    expect(shipping.total).toBe(6060);
    expect(shipping.suggested).toBe(3030);
    expect(shipping.shiftLabel).toBe('');
  });

  it('avisa junto al dato la hora fuera de rango y el teléfono inválido', () => {
    const hour = assessBook117(form({ hour: '22:00', amt: '15.60', at: past }), a, rules, now);
    expect(hour.errorField).toBe('hour');
    expect(hour.error).toContain('7:00 a 21:00');
    const phone = assessBook117(form({
      ship: true, hour: '16:00', zone: 'Centro', fee: '45.00',
      addr: 'Calle Ficticia 1', dest: 'Ana Ficticia', phone: '123',
      amt: '20.10', at: past,
    }), a, rules, now);
    expect(phone.errorField).toBe('phone');
    expect(phone.error).toContain('10 dígitos');
  });

  it('precarga el clientId de la cotización y conserva el canal exacto elegido', () => {
    const started = startBook117(a, rules, now);
    expect(started.clientId).toBe('clienta-vieja');
    expect(started.clientChannel).toBe('whatsapp');
    const fb = form({ clientId: 'clienta-nueva', clientChannel: 'facebook', channel: 'Mostrador', hour: '16:00', amt: '15.60', at: past });
    expect(assessBook117(fb, a, rules, now).error).toBe('');
  });
});
