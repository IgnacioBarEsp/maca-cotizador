import { describe, expect, it } from 'vitest';
import { anonymizeFields, PERSONAL_FIELDS, validateRecord, writesPersonalField } from '../src/domain/dictionary';

const audit = { createdAt: '2026-11-29T19:00:00Z', createdBy: 'staff-test' };
const at = '2027-01-15T09:00:00.000Z';
const event = { deliveredAt: '2026-12-01T18:00:00Z', deliveryCapturedAt: '2026-12-01T18:05:00Z', deliveryCapturedBy: 'staff-test', receiverName: 'Persona ficticia', receiverRelation: 'Hermana' };
const delivered = {
  ...audit, quoteId: 'quote-test', folio: 'D3-0120', origin: 'propio', description: 'Ramo de prueba',
  lines: '[{"type":"ajuste","label":"Envolver","applyFactor":false,"amountCents":100}]',
  state: 'entregado', stateHistory: '[]', modality: 'envio', deliveryDate: '2026-12-01', shiftId: 'uno',
  itemsCents: 100, shippingCents: 25, totalCents: 125,
  address: 'Calle ficticia 1', addressRefs: 'Portón verde', recipientName: 'Destinataria ficticia', recipientPhone: '+523510000000',
  cardMessage: 'Feliz día', imageKeys: JSON.stringify(['a'.repeat(32)]), notes: 'Sin espinas',
  ...event, deliveryHistory: JSON.stringify([event]),
};
const client = { ...audit, name: 'Clienta ficticia', phone: '+523510000001', channel: 'whatsapp', notes: 'Le gustan los tulipanes' };

describe('retention of personal fields (D-019, D-029)', () => {
  it('clears the recipient and the receiver, also in the delivery history, and the order stays valid', () => {
    expect(validateRecord('order', delivered)).toBeNull();
    const anonymized = anonymizeFields('order', delivered, at);
    for (const key of PERSONAL_FIELDS.order ?? []) expect(anonymized).not.toHaveProperty(key);
    expect(JSON.parse(String(anonymized.deliveryHistory))).toEqual([{ ...event, receiverName: null, receiverRelation: null }]);
    expect(anonymized).toMatchObject({ folio: 'D3-0120', totalCents: 125, state: 'entregado', notes: 'Sin espinas', anonymizedAt: at });
    expect(validateRecord('order', anonymized)).toBeNull();
    expect(JSON.stringify(anonymized)).not.toMatch(/ficticia|Portón|Feliz|Hermana|\+5235/);
  });

  it('keeps a client valid without her name once anonymized, and only then', () => {
    const anonymized = anonymizeFields('client', client, at);
    expect(anonymized).toEqual({ ...audit, channel: 'whatsapp', anonymizedAt: at });
    expect(validateRecord('client', anonymized)).toBeNull();
    expect(validateRecord('client', { ...audit, channel: 'whatsapp' })).toBe('bad_fields:name:obligatorio');
  });

  it('keeps the first instant and changes nothing more on a second pass', () => {
    const once = anonymizeFields('order', delivered, at);
    expect(anonymizeFields('order', once, '2027-02-01T09:00:00.000Z')).toEqual(once);
    expect(anonymizeFields('payment', { ...audit, note: 'Nota' }, at)).toEqual({ ...audit, note: 'Nota' });
  });

  it('tells which patches write a personal field', () => {
    expect(writesPersonalField('order', { cardMessage: 'Otra vez' })).toBe(true);
    expect(writesPersonalField('order', { cardMessage: null, notes: 'Producción' })).toBe(false);
    expect(writesPersonalField('client', { channel: 'visita' })).toBe(false);
    expect(writesPersonalField('client', { name: 'Otra' })).toBe(true);
  });
});
