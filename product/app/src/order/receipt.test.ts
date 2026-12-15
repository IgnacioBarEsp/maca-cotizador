import { describe, expect, it } from 'vitest';
import { projectReceipt, receiptBreakdownLines, receiptPhotoKey, receiptText } from './receipt';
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
    expect(Object.keys(original)).toEqual(['brand', 'folio', 'title', 'state', 'delivery', 'items', 'shipping', 'total', 'paid', 'balance', 'photoKey']);
    const updated = projectReceipt({ ...order, state: 'listo' }, [{
      id: 'pago', orderId: order.id, amountCents: 2000, method: 'efectivo', effectiveDate: '2026-11-29',
      createdAt: order.createdAt, createdBy: order.createdBy, note: 'PAGO_PRIVADO', reverses: null,
    }], 'Turno 1');
    expect(receiptText(original)).toContain('Confirmado');
    expect(receiptText(updated)).toContain('Listo, falta enviarlo');
    expect(receiptText(updated)).toContain('Pagado ✓');
    expect(receiptText(updated)).toMatch(/Envío · 29 de noviembre( de 2026)? · Turno 1 · 12:15/);
    for (const output of [receiptText(original), receiptText(updated), JSON.stringify(original), JSON.stringify(updated)]) {
      expect(output).not.toMatch(/_PRIVAD|90324/);
      expect(output).not.toContain(ref);
    }
  });

  it('offers the frozen catalog photo only with consent and keeps its key out of messages', () => {
    const catalog = 'b'.repeat(32);
    const quote = { id: 'quote', shareImage: true, sharePhotoKey: catalog };
    expect(receiptPhotoKey(order)).toBeNull();
    expect(receiptPhotoKey(order, { ...quote, id: 'other-quote' })).toBeNull();
    expect(receiptPhotoKey(order, { ...quote, shareImage: false })).toBeNull();
    expect(receiptPhotoKey(order, quote)).toBe(catalog);
    expect(projectReceipt(order, []).photoKey).toBeNull();
    const selected = projectReceipt(order, [], undefined, receiptPhotoKey(order, quote));
    expect(selected.photoKey).toBe(catalog);
    expect(receiptText(selected)).not.toContain(catalog);
  });

  it('excludes reference photos even with consent or a conflicting catalog key', () => {
    const quote = { id: 'quote', shareImage: true, sharePhotoKey: null };
    expect(receiptPhotoKey(order, quote)).toBeNull();
    expect(receiptPhotoKey(order, { ...quote, sharePhotoKey: ref })).toBeNull();
    expect(projectReceipt(order, [], undefined, ref).photoKey).toBeNull();
  });
});

describe('P-15 A′: el comprobante suma Ramo y Envío cuando el envío tiene costo', () => {
  const shipped = { ...order, itemsCents: 80000, shippingCents: 15000, totalCents: 95000 };
  const deposit = [{
    id: 'anticipo', orderId: order.id, amountCents: 40000, method: 'efectivo' as const, effectiveDate: '2026-11-29',
    createdAt: order.createdAt, createdBy: order.createdBy, note: null, reverses: null,
  }];

  it('pone «Ramo», «Envío» y al final «Total» como suma, con el pagado y el saldo sobre el total', () => {
    const receipt = projectReceipt(shipped, deposit, 'Turno 1');
    expect(receipt.items).toBe('$800.00');
    expect(receipt.shipping).toBe('$150.00');
    expect(receipt.total).toBe('$950.00');
    const lines = receiptText(receipt).split('\n');
    const ramo = lines.indexOf('Ramo · $800.00');
    expect(ramo).toBeGreaterThan(lines.findIndex((line) => line.startsWith('Envío · 29 de noviembre')));
    expect(lines.slice(ramo, ramo + 5)).toEqual(['Ramo · $800.00', 'Envío · $150.00', 'Total · $950.00', 'Pagado · $400.00', 'Saldo · $550.00']);
    expect(receiptBreakdownLines(receipt)).toEqual(['Ramo · $800.00', 'Envío · $150.00']);
  });

  it('deja el comprobante como hoy en una recolección y en un envío sin costo', () => {
    const pickup = { ...order, modality: 'recoleccion' as const, itemsCents: 80000, shippingCents: 0, totalCents: 80000 };
    const freeShipping = { ...order, itemsCents: 80000, shippingCents: 0, totalCents: 80000 };
    for (const plain of [pickup, freeShipping]) {
      const receipt = projectReceipt(plain, deposit, 'Turno 1');
      expect(receipt.items).toBeNull();
      expect(receipt.shipping).toBeNull();
      expect(receiptBreakdownLines(receipt)).toEqual([]);
      const text = receiptText(receipt);
      expect(text).not.toMatch(/^Ramo · /m);
      expect(text).not.toMatch(/^Envío · \$/m);
      expect(text.split('\n').slice(-3)).toEqual(['Total · $800.00', 'Pagado · $400.00', 'Saldo · $400.00']);
    }
  });

  // Revisión #281: el costo de envío solo cuenta en un envío. Una recolección que cuadra con costo guardado
  // no muestra la suma; sin esta prueba, quitar la condición de modalidad no rompía nada.
  it('una recolección con costo de envío que cuadra no muestra «Ramo» ni «Envío · $…»', () => {
    const pickup = { ...shipped, modality: 'recoleccion' as const };
    const receipt = projectReceipt(pickup, deposit, 'Turno 1');
    expect(receipt.items).toBeNull();
    expect(receipt.shipping).toBeNull();
    expect(receiptBreakdownLines(receipt)).toEqual([]);
    const text = receiptText(receipt);
    expect(text).not.toMatch(/^Ramo · /m);
    expect(text).not.toMatch(/^Envío · \$/m);
    expect(text.split('\n').slice(-3)).toEqual(['Total · $950.00', 'Pagado · $400.00', 'Saldo · $550.00']);
  });

  it('no muestra una suma que no cuadre con el total guardado', () => {
    const broken = { ...order, itemsCents: 80000, shippingCents: 15000, totalCents: 99000 };
    const receipt = projectReceipt(broken, []);
    expect(receiptBreakdownLines(receipt)).toEqual([]);
    expect(receiptText(receipt)).toContain('Total · $990.00');
  });

  it('no suma con importes fuera del rango exacto de JavaScript (revisión de #281)', () => {
    const huge = { ...order, itemsCents: Number.MAX_SAFE_INTEGER, shippingCents: 2, totalCents: Number.MAX_SAFE_INTEGER + 1 };
    expect(receiptBreakdownLines(projectReceipt(huge, []))).toEqual([]);
  });

  it('el desglose no saca costos internos ni la receta', () => {
    const output = receiptText(projectReceipt(shipped, deposit, 'Turno 1'));
    expect(output).not.toMatch(/_PRIVAD|90324|903\.24/);
  });
});

describe('comprobante de un pedido cancelado (lote 1, Blocker 4 de Astra)', () => {
  const pago = { id: 'p1', orderId: order.id, amountCents: 400, method: 'efectivo' as const, effectiveDate: '2026-11-29', createdAt: '2026-11-29T05:00:00Z', createdBy: 'ficticia', note: null, reverses: null };
  const cancelled = { ...order, state: 'cancelado' as const, fields: { ...order.fields, cancelOutcome: 'reembolso' } };

  it('no cobra un saldo y dice el acuerdo, sin afirmar que ya se devolvió', () => {
    const receipt = projectReceipt(cancelled, [pago]);
    expect(receipt.balance).toBe('Cancelado · Acuerdo: Reembolso');
    const text = receiptText(receipt);
    expect(text).not.toMatch(/Saldo/);
    expect(text).not.toMatch(/devuel/i);
    expect(text).toContain('Pagado · $4.00');
  });

  it('con «Ninguno» y lo pagado, el dinero queda anotado como pagado y nada se debe ni se devuelve (R2 de Fable, punto 8)', () => {
    const receipt = projectReceipt({ ...cancelled, fields: { ...order.fields, cancelOutcome: 'ninguno' } }, [pago]);
    expect(receipt.paid).toBe('Pagado · $4.00');
    expect(receipt.balance).toBe('Cancelado · Acuerdo: Ninguno');
    expect(receiptText(receipt)).not.toMatch(/Saldo|a favor|devuel/i);
  });

  it('sin acuerdo anotado dice solo «Cancelado»', () => {
    expect(projectReceipt({ ...cancelled, fields: { ...order.fields } }, [pago]).balance).toBe('Cancelado');
  });
});
