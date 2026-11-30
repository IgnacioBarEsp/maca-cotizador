import { expect, it } from 'vitest';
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
