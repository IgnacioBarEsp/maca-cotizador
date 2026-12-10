import { describe, expect, it } from 'vitest';
import { projectReceipt, receiptPhotoKey, receiptText } from './receipt';
import { readOrder } from './repository';

const ref = 'a'.repeat(32);
const order = readOrder({
  entity: 'order', id: 'pedido-ficticio', seq: 1, revision: 1, deleted: false, lastOpId: null, updatedBy: null,
  fields: {
    quoteId: 'quote', folio: 'D1-0001', origin: 'propio', description: 'Ramo de prueba',
    lines: '[{"type":"ajuste","label":"RECETA_PRIVADA","amountCents":90324,"applyFactor":false}]',
    itemsCents: 1500, shippingCents: 500, totalCents: 2000, state: 'confirmado', stateHistory: '[]',
    modality: 'envio', shiftId: 't1', deliveryDate: '2026-11-29', deliveryTime: '12:15',
    address: 'DOMICILIO_PRIVADO', addressRefs: 'REFERENCIA_PRIVADA', receiverName: 'RECEPTOR_PRIVADO',
    recipientName: 'DESTINATARIO_PRIVADO', recipientPhone: 'TELEFONO_PRIVADO',
    cardMessage: 'TARJETA_PRIVADA', notes: 'PRODUCCION_PRIVADA', imageKeys: JSON.stringify([ref]),
    ruleOverrides: '[{"rule":"anticipo","reason":"MOTIVO_PRIVADO","by":"ficticia","at":"2026-11-29T04:00:00Z"}]',
    createdBy: 'ficticia', createdAt: '2026-11-29T04:00:00Z',
  },
})!;

describe('receipt projection', () => {
  it('shares only allowlisted fields and recomputes the new state on re-share', () => {
    const original = projectReceipt(order, [], 'Turno 1');
    expect(Object.keys(original)).toEqual(['brand', 'folio', 'title', 'state', 'delivery', 'total', 'paid', 'balance', 'photoKey']);
    const updated = projectReceipt({ ...order, state: 'listo' }, [{
      id: 'pago', orderId: order.id, amountCents: 2000, method: 'efectivo', effectiveDate: '2026-11-29',
      createdAt: order.createdAt, createdBy: order.createdBy, note: 'PAGO_PRIVADO', reverses: null,
    }], 'Turno 1');
    expect(receiptText(original)).toContain('Confirmado');
    expect(receiptText(updated)).toContain('Listo, falta enviarlo');
    expect(receiptText(updated)).toContain('Liquidado ✓');
    expect(receiptText(updated)).toMatch(/Envío · 29 de noviembre( de 2026)? · Turno 1 · 12:15/);
    for (const output of [receiptText(original), receiptText(updated), JSON.stringify(original), JSON.stringify(updated)]) {
      expect(output).not.toMatch(/_PRIVAD|90324/);
      expect(output).not.toContain(ref);
    }
  });

  it('makes the photo opt-in only with consent and never publishes its key in a message', () => {
    expect(receiptPhotoKey(order, false)).toBeNull();
    expect(receiptPhotoKey(order, true)).toBe(ref);
    expect(projectReceipt(order, []).photoKey).toBeNull();
    const selected = projectReceipt(order, [], undefined, receiptPhotoKey(order, true));
    expect(selected.photoKey).toBe(ref);
    expect(receiptText(selected)).not.toContain(ref);
  });
});
