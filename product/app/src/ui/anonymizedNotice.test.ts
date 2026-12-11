import { expect, it } from 'vitest';
import type { FailedOp } from '../../../shared/src/protocol/store';
import type { EntityName, Fields, OperationKind } from '../../../shared/src/protocol/types';
import { failedChangeNotice } from './deviceNotices';

const rejected = (entity: EntityName, fields: Fields, kind: OperationKind = 'update'): FailedOp => ({
  localSeq: 1, reason: 'anonymized', record: null,
  op: { opId: 'op', deviceId: 'equipo', entity, entityId: 'registro', kind, fields, protocolVersion: 1 },
});

// #222: the server cleared the record for good, so the notice neither names the person nor asks to save again.
it.each([['client', 'Ficha'], ['order', 'Pedido'], ['quote', 'Cotización']] as const)('el rechazo anonymized de %s no muestra el nombre ni pide volver a guardar', (entity, name) => {
  const text = failedChangeNotice(rejected(entity, { name: 'Alma Ficticia', title: 'Para Alma Ficticia' }));
  expect(text).toBe(`${name}. Se quedó lo que ya estaba guardado.`);
});

it('una captura nueva que no se guardó no dice que se quedó algo guardado', () => {
  expect(failedChangeNotice(rejected('order', {}, 'create'))).not.toContain('Se quedó');
});
