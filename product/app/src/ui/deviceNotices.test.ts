import { expect, it } from 'vitest';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import type { Operation, RemoteRecord } from '../../../shared/src/protocol/types';
import { conflictNotice, failedChangeNotice } from './deviceNotices';

const op: Operation = {
  opId: 'op', deviceId: 'equipo', entity: 'quote', entityId: 'cotizacion', kind: 'update',
  fields: {}, protocolVersion: 1,
};
const record: RemoteRecord = {
  entity: 'quote', id: 'cotizacion', revision: 2, seq: 2, lastOpId: null, updatedBy: null, deleted: false,
  fields: { title: 'Ramo de prueba' },
};

it('explica un rechazo por cálculo con el título y una acción, sin el nombre del campo', () => {
  expect(failedChangeNotice({ localSeq: 1, op, record, reason: 'bad_fields:costCents:calculo' })).toBe(
    'Cotización «Ramo de prueba». Vuelve a abrir la cotización y revisa la receta y el precio final antes de guardar.',
  );
  expect(failedChangeNotice({ localSeq: 2, op: { ...op, entity: 'client', fields: { name: 'Ficha de prueba' } }, record: null, reason: 'bad_fields:phone:telefono' })).toBe(
    'Ficha «Ficha de prueba». Revisa el número de teléfono en la ficha y guarda otra vez.',
  );
});

it('identifica la versión guardada en un conflicto sin atribuirla a una cuenta', () => {
  expect(conflictNotice({ opId: op.opId, op, current: record })).toBe(
    'Cotización «Ramo de prueba». Se guardó la versión que llegó primero. Ábrela para revisar qué quedó.',
  );
});

it('un aviso de precios usa el nombre Precios y descuentos', () => {
  expect(failedChangeNotice({ localSeq: 3, op: { ...op, entity: 'setting', entityId: 'global' }, record: null, reason: 'bad_fields:factors:lista' }))
    .toMatch(/^Precios y descuentos\b/);
});

it.each([
  [{ quoteValidDays: 10 }, 'quoteValidDays', 'Reglas de tus cotizaciones'],
  [{ depositPercent: 30 }, 'depositPercent', 'Reglas de tus cotizaciones'],
  [{ quoteValidDays: 10, depositPercent: 30 }, 'quoteValidDays', 'Reglas de tus cotizaciones'],
  [{ factors: '[]' }, 'factors', 'Precios y descuentos'],
  [{ factors: '[]', depositPercent: 30 }, 'depositPercent', 'Precios y descuentos'],
] as const)('señala la pantalla de recuperación para %j en rechazos y conflictos', (fields, field, title) => {
  const settingOp = { ...op, entity: 'setting' as const, entityId: 'global', fields };
  const current = { ...record, entity: 'setting' as const, id: 'global', fields: { factors: '[]', quoteValidDays: 10, depositPercent: 30 } };
  expect(failedChangeNotice({ localSeq: 3, op: settingOp, record: current, reason: 'bad_fields:' + field + ':entero' })).toContain(title + '.');
  expect(conflictNotice({ opId: settingOp.opId, op: settingOp, current })).toContain(title + '.');
});

it('un pedido que la cuenta no tomó dice por qué, que sigue aquí y si trae un pago', async () => {
  const fields = {
    createdAt: '2026-11-28T18:00:00Z', createdBy: 'uid-ficticio', quoteId: 'cotizacion-ficticia', origin: 'propio', description: 'Ramo ficticio',
    lines: JSON.stringify([{ type: 'ajuste', label: 'Mano de obra', amountCents: 500, applyFactor: false }]), itemsCents: 500, shippingCents: 0, totalCents: 500,
    modality: 'recoleccion', deliveryDate: '2026-11-30', state: 'confirmado', stateHistory: '[]', folio: 'D3-0001', folioReview: false,
  };
  const order: Operation = { ...op, entity: 'order', entityId: 'pedido-1', kind: 'create', fields, initialPayment: { id: 'pago-1', fields: { amountCents: 400 } } };
  expect(validateRecord('order', fields)).toBeNull();
  const notice = (reason: string, entry = order) => failedChangeNotice({ localSeq: 1, op: entry, record: null, reason });
  expect(notice('quote_not_accepted')).toBe('Pedido «Ramo ficticio». Tu socia cambió la cotización de este pedido antes de que llegara a tu cuenta. El pedido y su pago siguen en este teléfono.');
  expect(notice('gone', { ...order, initialPayment: undefined })).toBe('Pedido «Ramo ficticio». Se borró la cotización de este pedido. El pedido sigue en este teléfono.');
  expect(notice('bad_folio')).toContain('Este pedido no se pudo guardar en tu cuenta. El pedido y su pago siguen');
});

it('dirige los rechazos de pago a Pedidos sin pedir volver a guardar', () => {
  const payOp: Operation = { ...op, entity: 'payment', entityId: 'pago-1', kind: 'append', fields: { orderId: 'pedido-1' } };
  const collision = failedChangeNotice({ localSeq: 1, op: payOp, record: null, reason: 'id_in_use' });
  const gone = failedChangeNotice({ localSeq: 2, op: payOp, record: null, reason: 'unknown_order' });
  const initialCollision = failedChangeNotice({
    localSeq: 3,
    op: { ...op, entity: 'order', kind: 'create', initialPayment: { id: 'pago-2', fields: { amountCents: 400 } } },
    record: null,
    reason: 'payment_id_in_use',
  });
  const missingPayment = failedChangeNotice({
    localSeq: 4,
    op: { ...op, entity: 'order', kind: 'create', initialPayment: { id: 'pago-3', fields: { amountCents: 400 } } },
    record: null,
    reason: 'missing_order_payment',
  });
  expect(collision).toContain('Revísalo en Pedidos');
  expect(initialCollision).toContain('Revísalo en Pedidos');
  expect(gone).toContain('Revísalo en Pedidos');
  expect(missingPayment).toContain('Revísalo en Pedidos');
  expect(collision + gone + initialCollision + missingPayment).not.toContain('volver a guardar');
});

it('#262: un pago rechazado dice qué se intentó guardar: importe, fecha y forma de pago', () => {
  const now = new Date('2026-12-10T18:00:00Z');
  const payment = { amountCents: 35000, effectiveDate: '2026-12-08', method: 'efectivo', orderId: 'pedido-ficticio' };
  const refused = (fields: typeof payment, reason: string) =>
    failedChangeNotice({ localSeq: 9, op: { ...op, entity: 'payment', entityId: 'pago', kind: 'create', fields }, record: null, reason }, now);
  expect(refused(payment, 'unknown_order')).toBe('Pago de $350.00, del 8 de diciembre, en efectivo. Este pago no se sumó. Revísalo en Pedidos.');
  expect(refused({ ...payment, effectiveDate: '2026-12-24', method: 'transferencia' }, 'bad_fields:effectiveDate:futuro'))
    .toBe('Pago de $350.00, del 24 de diciembre, en transferencia. Tu cuenta no acepta pagos con fecha futura. Corrige la fecha en Pedidos.');
  expect(refused(payment, 'id_in_use')).toBe('Pago de $350.00, del 8 de diciembre, en efectivo. Este pago ya quedó anotado. Revísalo en Pedidos.');
});
