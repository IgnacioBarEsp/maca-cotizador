import { describe, expect, it } from 'vitest';
import { assessBook117, startBook117, type Agreed117, type BookForm117, type Rules117 } from './bookingRules117';
import { encodeBooking117, readBooking117, type Booking117 } from '../../../shared/src/domain/booking-fields117';
import { anonymizeFields } from '../../../shared/src/domain/dictionary';
import { projectOrder } from './book117';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import type { Payment } from './payments';
import { localDate } from '../../../shared/src/domain/quote';

const now = '2026-01-01T10:00:00.000Z';
const day = '2026-01-10';
const past = '2025-12-31T10:00';
const future = '2026-01-02T10:00';

const a: Agreed117 = {
  snapshot: { itemsCents: 1560 },
  folio: null,
  version: 'v1',
  option: 'b',
  answeredAt: now,
  name: 'Prueba',
  size: '',
  job: '',
  channel: 'WhatsApp',
  percent: 50,
  photoKey: null,
};

const rules: Rules117 = {
  delivery: {
    shifts: [{ id: 's', label: 'Mañana', weekdays: [0, 1, 2, 3, 4, 5, 6], start: '10:00', end: '14:00' }],
    zones: [{ id: 'z', name: 'Centro', suggestedCents: 0 }],
    noDeliveryDates: [],
  },
  leadHours: 24,
};

const paid = (amt: string, at = past): Partial<BookForm117> => ({ amt, card: '4242', at });

const form = (overrides: Partial<BookForm117> = {}): BookForm117 => ({
  ...startBook117(a, rules, now),
  day,
  buyer: 'Prueba',
  ...overrides,
});

const shipping = (overrides: Partial<BookForm117> = {}): BookForm117 => form({
  ship: true,
  dest: 'Ana',
  addr: 'Calle 1',
  fee: '1.01',
  ...paid('16.61'),
  ...overrides,
});

describe('book117 pickup', () => {
  it('defaults pickup to 12:00', () => {
    expect(startBook117(a, rules, now).pickup).toBe('12:00');
  });

  it('accepts a valid paid pickup', () => {
    const result = assessBook117(form(paid('15.60')), a, rules, now);
    expect(result.error).toBe('');
    expect(result.total).toBe(1560);
    expect(result.fee).toBe(0);
    expect(result.amount).toBe(1560);
    expect(result.suggested).toBe(780);
    expect(result.paidAt).toBe(new Date(past).toISOString());
  });

  it('rejects payment larger than total', () => {
    expect(assessBook117(form(paid('15.61')), a, rules, now).error).not.toBe('');
  });

  it('rejects invalid decimal amounts', () => {
    expect(assessBook117(form(paid('7.805')), a, rules, now).error).not.toBe('');
  });

  it('rejects future payment timestamps', () => {
    expect(assessBook117(form(paid('15.60', future)), a, rules, now).error).not.toBe('');
  });

  it('requires a reason below suggested', () => {
    const under = paid('7.79');
    expect(assessBook117(form(under), a, rules, now).error).not.toBe('');
    expect(assessBook117(form({ ...under, reason: 'Autorizado' }), a, rules, now).error).toBe('');
  });

  it('rejects negative payment even with reason', () => {
    expect(assessBook117(form({ ...paid('-1.00'), reason: 'Ajuste' }), a, rules, now).error).not.toBe('');
  });
});

describe('book117 delivery', () => {
  it('computes shipping fee, total and suggested advance', () => {
    const result = assessBook117(shipping(), a, rules, now);
    expect(result.error).toBe('');
    expect(result.fee).toBe(101);
    expect(result.total).toBe(1661);
    expect(result.suggested).toBe(831);
    expect(result.amount).toBe(1661);
    expect(result.paidAt).toBe(new Date(past).toISOString());
  });

  it('rejects invalid delivery dates', () => {
    expect(assessBook117(shipping({ day: '2026-02-30' }), a, rules, now).error).not.toBe('');
  });

  it('requires a recipient when shipping', () => {
    expect(assessBook117(shipping({ dest: '' }), a, rules, now).error).not.toBe('');
  });

  it('requires a reason on no-service dates', () => {
    const blocked: Rules117 = {
      ...rules,
      delivery: { ...rules.delivery, noDeliveryDates: [day] },
    };
    expect(assessBook117(shipping(), a, blocked, now).error).not.toBe('');
    expect(assessBook117(shipping({ reason: 'Autorizado' }), a, blocked, now).error).toBe('');
  });

  it('requires a reason for an unknown shift', () => {
    expect(assessBook117(shipping({ shift: 'NoExiste' }), a, rules, now).error).not.toBe('');
    expect(assessBook117(shipping({ shift: 'NoExiste', reason: 'Autorizado' }), a, rules, now).error).toBe('');
  });
});

describe('booking117 metadata', () => {
  const booking: Booking117 = {
    version: 'v1',
    option: 'b',
    answeredAt: now,
    job: '',
    buyer: 'Prueba',
    channel: 'WhatsApp',
    zone: 'z',
    shift: 's',
    driver: '',
    surprise: false,
    paidAt: null,
    reason: '',
  };
  const canonical = '{"version":"v1","option":"b","answeredAt":"2026-01-01T10:00:00.000Z","job":"","buyer":"Prueba","channel":"WhatsApp","zone":"z","shift":"s","driver":"","surprise":false,"paidAt":null,"reason":""}';

  it('encodes canonical keys in exact order and parses them', () => {
    expect(encodeBooking117(booking)).toBe(canonical);
    expect(readBooking117(canonical)).toEqual(booking);
  });

  it('rejects non-canonical extras, ordering and controls', () => {
    expect(readBooking117(`${canonical.slice(0, -1)},"extra":1}`)).toBeNull();
    const reordered = '{"option":"b","version":"v1","answeredAt":"2026-01-01T10:00:00.000Z","job":"","buyer":"Prueba","channel":"WhatsApp","zone":"z","shift":"s","driver":"","surprise":false,"paidAt":null,"reason":""}';
    expect(readBooking117(reordered)).toBeNull();
    expect(readBooking117(canonical.replace('Prueba', 'Prue\\u0000ba'))).toBeNull();
    expect(encodeBooking117({ ...booking, buyer: 'Prue\u0000ba' })).toBeNull();
    expect(encodeBooking117({ ...booking, version: ' ' })).toBeNull();
    expect(readBooking117(null)).toBeNull();
    expect(readBooking117(undefined)).toBeNull();
  });

  it('clears booking117 when order fields are anonymized', () => {
    const cleared = anonymizeFields('order', { booking117: canonical, keep: 'x' }, now);
    expect(cleared).not.toHaveProperty('booking117');
    expect(cleared.keep).toBe('x');
  });
});

it('keeps later payment paid when reversal targets original', () => {
  const b117 = encodeBooking117({
    version: 'v1', option: 'b', answeredAt: now, job: '', buyer: 'Prueba', channel: 'WhatsApp',
    zone: 'z', shift: 's', driver: '', surprise: false, paidAt: now, reason: '',
  })!;
    const record: LocalRecord = {
      entity: 'order',
      id: 'synthetic-order',
      revision: 1,
      lastOpId: null,
      updatedBy: 'D1',
      seq: 1,
      deleted: false,
      fields: {
        folio: 'F-1', description: 'Prueba', totalCents: 1560, deliveryDate: day,
        modality: 'envio', shiftId: 's', createdAt: now,
        createdBy: 'synthetic', booking117: b117,
      },
    };
    const original: Payment = {
      id: 'original', orderId: record.id, amountCents: 1000, method: 'tarjeta',
      effectiveDate: localDate(new Date(now)), createdAt: now, createdBy: 'synthetic',
      note: null, reverses: null,
    };
  const laterAt = '2026-01-02T10:00:00.000Z';
    const later: Payment = {
      id: 'later', orderId: record.id, amountCents: 560, method: 'tarjeta',
      effectiveDate: localDate(new Date(laterAt)), createdAt: laterAt, createdBy: 'synthetic',
      note: null, reverses: null,
    };
  const before = projectOrder(record, [original, later]);
  expect(before.payment?.id).toBe('original');
  expect(before.paid).toBe(1560);
  expect(before.balance).toBe(0);
    const reversal: Payment = {
      id: 'reversal', orderId: record.id, amountCents: -1000, method: 'tarjeta',
      effectiveDate: localDate(new Date(now)), createdAt: now, createdBy: 'synthetic',
      note: null, reverses: original.id,
    };
  const after = projectOrder(record, [original, later, reversal]);
  expect(after.payment).toBeNull();
  expect(after.paid).toBe(560);
  expect(after.balance).toBe(1000);
});
