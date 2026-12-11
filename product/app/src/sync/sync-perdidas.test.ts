// Pérdidas al sincronizar, lado de la app (revisión 2026-12-11, rama nube/sync-perdidas).
// Estas pruebas describen lo que la florista debería poder ver y recuperar; FALLAN en main hasta corregir cada caso.
// Datos ficticios; ningún dato real de MACA.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { FailedOp } from '../../../shared/src/protocol/store';
import { PROTOCOL_VERSION, type Operation } from '../../../shared/src/protocol/types';
import { paymentReviews } from '../order/payments';
import { rejectedOrderCapture } from '../order/repository';
import { failedChangeNotice } from '../ui/deviceNotices';

const orderFields = {
  quoteId: 'quote', folio: 'D1-0007', origin: 'propio', description: 'Ramo de prueba',
  // Una receta de al menos una línea, como la de cualquier pedido real: con '[]' el pedido ya no es válido y la prueba
  // fallaría por el dato y no por el hallazgo.
  lines: JSON.stringify([{ type: 'ajuste', label: 'Envoltura ficticia', amountCents: 1500, applyFactor: false }]), itemsCents: 1500, shippingCents: 500, totalCents: 2000, state: 'confirmado', stateHistory: '[]',
  modality: 'envio', shiftId: 't1', deliveryDate: '2026-12-12', deliveryTime: '12:15',
  address: 'DOMICILIO_FICTICIO', recipientName: 'DESTINATARIO_FICTICIO',
  createdBy: 'ficticia', createdAt: '2026-12-11T04:00:00Z',
};

function op(entity: Operation['entity'], entityId: string, kind: Operation['kind'], fields: Operation['fields'], extra: Partial<Operation> = {}): Operation {
  return { opId: `op-${entityId}`, deviceId: 'dev-1', entity, entityId, kind, fields, protocolVersion: PROTOCOL_VERSION, ...extra };
}
const failed = (operation: Operation, reason: string): FailedOp => ({ op: operation, record: null, reason, localSeq: 1 });
const anticipo = { id: 'pay-1', fields: { orderId: 'o1', amountCents: 500, method: 'efectivo', effectiveDate: '2026-12-11', createdBy: 'ficticia', createdAt: '2026-12-11T04:00:00Z' } };

describe('pérdidas al sincronizar en la app (deben fallar hasta corregir)', () => {
  it('B1: un pedido nuevo rechazado como invalid (quote_not_accepted) queda en «Pedidos por revisar»', () => {
    // order/repository.ts:121 solo reconoce reason === 'gone'; con quote_not_accepted la captura queda en la lista de
    // fallidos sin pantalla que la muestre y «Quitar aviso» la borra.
    const entry = failed(op('order', 'o1', 'create', orderFields, { initialPayment: anticipo }), 'quote_not_accepted');
    expect(rejectedOrderCapture(entry)).toMatchObject({ id: 'o1', folio: 'D1-0007' });
    // El anticipo espera en «Pagos por revisar» y dice de qué pedido es, sin poder descartar la captura desde ahí.
    expect(paymentReviews([entry])).toMatchObject([{ paymentId: 'pay-1', rejectedOrder: { folio: 'D1-0007' } }]);
  });

  it('B1: un pedido con la receta ilegible no se ofrece para recuperar, pero su anticipo sí queda por revisar', () => {
    const entry = failed(op('order', 'o1', 'create', { ...orderFields, lines: '[]' }, { initialPayment: anticipo }), 'bad_fields:lines');
    expect(rejectedOrderCapture(entry)).toBeNull();
    expect(paymentReviews([entry]).map((review) => review.paymentId)).toEqual(['pay-1']);
  });

  it('m1: el anticipo de un pedido nuevo rechazado como gone queda en «Pagos por revisar»', () => {
    // order/payments.ts:133 lo excluye y «Recuperar» (shell/Root.tsx) rehace el pedido sin anticipo.
    const entry = failed(op('order', 'o1', 'create', orderFields, { initialPayment: anticipo }), 'gone');
    expect(paymentReviews([entry]).map((review) => review.paymentId)).toEqual(['pay-1']);
  });

  it('M1: el aviso de un cambio de pedido rechazado dice de qué pedido se trata', () => {
    // ui/deviceNotices.ts:17 busca «name», que los pedidos no tienen: hoy el aviso dice solo «Pedido.».
    const entry = failed(op('order', 'o1', 'update', { state: 'entregado', receiverName: 'RECEPTOR_FICTICIO' }), 'advance_reason_required');
    entry.record = { entity: 'order', id: 'o1', revision: 2, lastOpId: null, updatedBy: 'D1', seq: 16, deleted: false, fields: orderFields };
    expect(failedChangeNotice(entry)).toContain('D1-0007');
  });

  it('M2: un pago rechazado como invalid queda en «Pagos por revisar»', () => {
    // order/payments.ts:147 solo revisa gone, unknown_order e id_in_use; el motor ya lo enterró (engine.ts:457-459).
    const payment = op('payment', 'pay-3', 'append', { ...anticipo.fields, orderId: 'o3', effectiveDate: '2026-12-12' });
    expect(paymentReviews([failed(payment, 'bad_fields:effectiveDate:futuro')]).map((review) => review.paymentId)).toEqual(['pay-3']);
  });

  it('M3: alguna pantalla muestra los registros «recuperados» tras restaurar el servidor', () => {
    // engine.ts:521-557 guarda en META.recovered lo que se pierde al cambiar de época, pero ningún archivo de la app lo lee.
    const root = join(__dirname, '..');
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.tsx?$/.test(name) && !name.includes('.test.')) files.push(path);
      }
    };
    walk(root);
    expect(files.filter((path) => readFileSync(path, 'utf8').includes('META.recovered'))).not.toEqual([]);
  });
});
