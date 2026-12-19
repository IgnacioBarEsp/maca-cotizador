import { expect, it } from 'vitest';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import type { Operation, RemoteRecord } from '../../../shared/src/protocol/types';
import { conflictNotice, conflictNoticeAction, failedChangeNotice, failedGroupNotice, failedGroups, failedNoticeAction } from './deviceNotices';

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

it('avisa que otra persona corrigió el pago primero cuando el reemplazo perdedor queda sin registro', () => {
  const replacement: Operation = {
    ...op, entity: 'payment', entityId: 'reemplazo-perdedor', kind: 'append',
    fields: { orderId: 'pedido-ficticio', amountCents: 500, method: 'efectivo', effectiveDate: '2026-11-12', replaces: 'pago-original' },
  };
  expect(conflictNotice({ opId: replacement.opId, op: replacement, current: null }))
    .toBe('Otra persona corrigió este pago primero. Revisa la fecha.');
});

it('un aviso de precios usa el nombre Precios', () => {
  expect(failedChangeNotice({ localSeq: 3, op: { ...op, entity: 'setting', entityId: 'global' }, record: null, reason: 'bad_fields:factors:lista' }))
    .toMatch(/^Precios\b/);
});

it.each([
  [{ quoteValidDays: 10 }, 'quoteValidDays', 'Reglas de cotización'],
  [{ depositPercent: 30 }, 'depositPercent', 'Reglas de cotización'],
  [{ quoteValidDays: 10, depositPercent: 30 }, 'quoteValidDays', 'Reglas de cotización'],
  [{ factors: '[]' }, 'factors', 'Precios'],
  [{ factors: '[]', depositPercent: 30 }, 'depositPercent', 'Precios'],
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
  const sale = {
    ...order,
    fields: { ...fields, origin: 'mostrador', clientId: 'clienta-ficticia' },
    counterQuote: { fields: { entry: 'mostrador', clientId: 'clienta-ficticia' }, baseRevision: 0 },
  };
  expect(notice('bad_fields:clientId:borrada', sale)).toBe(
    'Pedido «Ramo ficticio». La clienta de este pedido ya no está en Clientes. Un pedido guardado no se puede cambiar: hazlo de nuevo con otra clienta. El pedido y su pago siguen en este teléfono.',
  );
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

it('la acción de un aviso dice lo que borra de verdad (#256)', () => {
  const failed = { localSeq: 1, op: { ...op, entity: 'model' as const, fields: { name: 'Ramo Luna' } }, record: null, reason: 'bad_fields:name:texto' };
  expect(failedNoticeAction([failed], { name: 'Ramo Luna' })).toEqual({
    label: 'Borrar Ramo Luna', datum: 'Solo está en este teléfono.', text: 'Ramo Luna se borra al salir de aquí.', spoken: 'conservar Ramo Luna',
  });
  expect(failedNoticeAction([{ ...failed, op: { ...failed.op, entity: 'client', fields: {} } }], {})).toMatchObject({ label: 'Borrar esta clienta', text: 'Esta clienta se borra al salir de aquí.' });
  expect(failedNoticeAction([{ ...failed, op }], { title: 'Ramo de prueba' }).label).toBe('Borrar la cotización Ramo de prueba');
  const kept = failedNoticeAction([{ ...failed, op: { ...op, fields: { notes: 'x' } }, record }], undefined);
  expect(kept).toMatchObject({ label: 'Quitar aviso', datum: 'Se quedó lo que ya estaba guardado.', text: 'Quitaste el aviso de Ramo de prueba.' });
  expect(conflictNoticeAction({ opId: 'op', op, current: record }).text).toBe('Quitaste el aviso de Ramo de prueba.');
});

it('dos rechazos de la misma ficha son un solo aviso; los de otra, de Pedidos y de otra pantalla van aparte (#256, M1)', () => {
  const luna = (opId: string, entityId = 'luna', fields = {}) => ({ localSeq: 1, op: { ...op, opId, entityId, entity: 'model' as const, fields }, record: null, reason: 'unknown_record' });
  const create = { ...luna('alta', 'luna', { name: 'Ramo Luna' }), reason: 'bad_fields:name:texto' };
  const edit = luna('edicion', 'luna', { description: 'x' });
  const setting = (opId: string, fields: Operation['fields']) => ({ ...luna(opId), op: { ...op, opId, entity: 'setting' as const, entityId: 'global', fields } });
  const capture = { ...luna('pedido', 'pedido', { description: 'x' }), op: { ...op, opId: 'pedido', entity: 'payment' as const, entityId: 'pago', kind: 'append' as const, fields: { orderId: 'x' } } , reason: 'unknown_order' };
  const all = [create, luna('otro', 'sol'), edit, capture, setting('precios', { factors: '[]' }), setting('reglas', { quoteValidDays: 10 })];
  expect(failedGroups(all).map(({ entries }) => entries.map((entry) => entry.op.opId)))
    .toEqual([['alta', 'edicion'], ['otro'], ['pedido'], ['precios'], ['reglas']]);
  expect(failedGroupNotice([create, edit])).toBe(failedChangeNotice(create));
  expect(failedNoticeAction([create, edit], { name: 'Ramo Luna' }).label).toBe('Borrar Ramo Luna');
  expect(failedNoticeAction([create, edit], undefined).text).toBe('Quitaste el aviso de Ramo Luna.');
});

it('un ajuste nunca se borra: su aviso solo se quita, aunque no haya llegado a la cuenta (#256, r2-5)', () => {
  const entry = { localSeq: 1, op: { ...op, entity: 'setting' as const, entityId: 'global', fields: { factors: '[]' } }, record: null, reason: 'bad_fields:factors:lista' };
  const action = failedNoticeAction([entry], { factors: '[]' });
  expect(action.label).toBe('Quitar aviso');
  expect(action.text).toMatch(/^Quitaste el aviso de /);
});

// Revisión nube #262a (m2): el «Deshacer» de un aviso de pedido dice qué pedido es, en minúscula a media frase.
const orderRecord: RemoteRecord = {
  entity: 'order', id: 'o1', revision: 2, seq: 16, lastOpId: null, updatedBy: 'D1', deleted: false,
  fields: { folio: 'D1-0007', description: 'Ramo ficticio', deliveryDate: '2026-12-12', totalCents: 2000, state: 'confirmado' },
};
const orderOp: Operation = { ...op, entity: 'order', entityId: 'o1', kind: 'update', fields: { state: 'entregado' } };

it('#262 (m2): el «Deshacer» del aviso de un cambio de pedido rechazado dice qué pedido es', () => {
  const entry = { localSeq: 1, op: orderOp, record: orderRecord, reason: 'advance_reason_required' };
  expect(failedChangeNotice(entry)).toContain('D1-0007');
  expect(failedNoticeAction([entry], undefined)).toMatchObject({
    text: 'Quitaste el aviso de pedido D1-0007.', spoken: 'volver a poner el aviso de pedido D1-0007',
  });
});

it('#262 (m2): el «Deshacer» de un conflicto de pedido dice qué pedido es', () => {
  expect(conflictNoticeAction({ opId: 'op', op: orderOp, current: orderRecord })).toEqual({
    text: 'Quitaste el aviso de pedido D1-0007.', spoken: 'volver a poner el aviso de pedido D1-0007',
  });
});

it('#262 (m3): una anulación rechazada no se anuncia como un pago que «no se sumó»', () => {
  const now = new Date('2026-12-10T18:00:00Z');
  const reversal: Operation = { ...op, entity: 'payment', entityId: 'rev-1', kind: 'append', fields: {
    orderId: 'o1', amountCents: -35000, method: 'efectivo', effectiveDate: '2026-12-08', reverses: 'pay-1',
  } };
  const refused = (reason: string) => failedChangeNotice({ localSeq: 1, op: reversal, record: null, reason }, now);
  expect(refused('reversal_mismatch')).toBe(
    'Anulación de $350.00, del 8 de diciembre, en efectivo. No se aplicó: el pago original sigue contando. Revísala en Pedidos.');
  expect(refused('id_in_use')).toBe('Anulación de $350.00, del 8 de diciembre, en efectivo. Esta anulación ya quedó anotada. Revísala en Pedidos.');
});

it('re-revisión nube 262a (N3): solo dice que «el pago original sigue contando» cuando la cuenta lo tiene', () => {
  const now = new Date('2026-12-10T18:00:00Z');
  const reversal: Operation = { ...op, entity: 'payment', entityId: 'rev-1', kind: 'append', fields: {
    orderId: 'o1', amountCents: -35000, method: 'efectivo', effectiveDate: '2026-12-08', reverses: 'pay-1',
  } };
  const refused = (reason: string) => failedChangeNotice({ localSeq: 1, op: reversal, record: null, reason }, now);
  const subject = 'Anulación de $350.00, del 8 de diciembre, en efectivo.';
  // Pago y anulación sin internet, y el pago rechazado: la cuenta no tiene el pago que anulaba.
  expect(refused('unknown_payment')).toBe(`${subject} No se aplicó: tu cuenta no tiene el pago que anulaba. Revísala en Pedidos.`);
  expect(refused('gone')).toBe(`${subject} No se aplicó: tu cuenta no tiene ese pedido. Revísala en Pedidos.`);
  expect(refused('unknown_order')).toBe(`${subject} No se aplicó: tu cuenta no tiene ese pedido. Revísala en Pedidos.`);
  // Un rechazo que no dice qué pasó con el pago original no afirma nada de él.
  expect(refused('bad_fields:method:valor')).toBe(`${subject} No se aplicó. Revísala en Pedidos.`);
  for (const reason of ['unknown_payment', 'gone', 'unknown_order', 'bad_fields:method:valor']) expect(refused(reason)).not.toMatch(/sigue contando/);
});

it('un rechazo de algo que solo está en este teléfono dice lo que sí funciona: borrarlo y crearlo otra vez (lote 1, veredicto de Fable)', () => {
  const luna = { localSeq: 1, op: { ...op, entity: 'model' as const, entityId: 'luna', kind: 'create' as const, fields: { name: 'Ramo Luna' } }, record: null, reason: 'bad_fields:name:texto' };
  expect(failedChangeNotice(luna)).toBe('Ramo «Ramo Luna». No se guardó en tu cuenta. Bórralo aquí y vuelve a crearlo con otro nombre.');
  expect(failedChangeNotice({ ...luna, reason: 'bad_fields:priceCents:monto' })).toMatch(/No se guardó en tu cuenta\. Bórralo aquí y vuelve a crearlo\.$/);
  // Lo que ya está en la cuenta no se borra: su aviso conserva la causa.
  expect(failedChangeNotice({ ...luna, op: { ...luna.op, kind: 'update' as const }, record: { ...record, entity: 'model', id: 'luna', fields: { name: 'Ramo Luna' } } }))
    .toBe('Ramo «Ramo Luna». Revisa el nombre.');
});
