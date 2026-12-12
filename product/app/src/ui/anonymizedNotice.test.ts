import { expect, it } from 'vitest';
import type { FailedOp } from '../../../shared/src/protocol/store';
import type { EntityName, Fields, OperationKind } from '../../../shared/src/protocol/types';
import { conflictNotice, failedChangeNotice, failedGroupNotice } from './deviceNotices';

const rejected = (entity: EntityName, fields: Fields, kind: OperationKind = 'update'): FailedOp => ({
  localSeq: 1, reason: 'anonymized', record: null,
  op: { opId: 'op', deviceId: 'equipo', entity, entityId: 'registro', kind, fields, protocolVersion: 1 },
});

// #222: the server cleared the record for good, so the notice neither names the person nor asks to save again.
it.each([['client', 'Ficha'], ['order', 'Pedido'], ['quote', 'Cotización']] as const)('el rechazo anonymized de %s no muestra el nombre ni pide volver a guardar', (entity, name) => {
  const text = failedChangeNotice(rejected(entity, { name: 'Alma Ficticia', title: 'Para Alma Ficticia' }));
  expect(text).toBe(`${name}. Pasó el plazo para guardar sus datos personales y se borraron. Este cambio ya no se puede guardar.`);
});

it('un pedido editado sin conexión y ya vencido dice lo mismo, aunque el servidor lo responda como conflicto', () => {
  const { op } = rejected('order', { notes: 'Sin espinas' });
  const current = { entity: 'order' as const, id: 'registro', revision: 2, lastOpId: null, updatedBy: 'retencion', seq: 9, deleted: false, fields: { anonymizedAt: '2026-12-10T00:00:00.000Z' } };
  expect(conflictNotice({ opId: 'op', op, current })).toBe('Pedido. Pasó el plazo para guardar sus datos personales y se borraron. Este cambio ya no se puede guardar.');
  expect(conflictNotice({ opId: 'op', op, current: { ...current, fields: {} } })).toContain('la versión que llegó primero');
});

it('una captura nueva que no se guardó no habla del plazo', () => {
  expect(failedChangeNotice(rejected('order', {}, 'create'))).not.toContain('Pasó el plazo');
});

it('en un grupo de cambios de la misma ficha, uno vencido dice que pasó el plazo y no pide volver a guardar (fusión de #222 con F-16)', () => {
  const first = rejected('client', { channel: 'whatsapp' });
  const second = { ...rejected('client', { notes: 'Llamar antes' }), localSeq: 2, op: { ...rejected('client', {}).op, opId: 'op-2', fields: { notes: 'Llamar antes' } } };
  const text = failedGroupNotice([first, second]);
  expect(text).toContain('Pasó el plazo para guardar sus datos personales y se borraron. Este cambio ya no se puede guardar.');
  expect(text).not.toContain('vuelve a guardar');
});
