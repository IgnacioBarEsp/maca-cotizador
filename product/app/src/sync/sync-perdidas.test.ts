// Pérdidas al sincronizar, lado de la app (revisión 2026-12-11, rama nube/sync-perdidas).
// Describen lo que la florista debe poder ver y recuperar; en nube/sync-perdidas-arreglo pasan todas.
// Datos ficticios; ningún dato real de MACA.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { FailedOp } from '../../../shared/src/protocol/store';
import { PROTOCOL_VERSION, type Operation } from '../../../shared/src/protocol/types';
import { paymentReviews } from '../order/payments';
import { rejectedOrderCapture } from '../order/repository';
import { failedChangeNotice, readRecovered, recoveredNotice, visibleRecovered } from '../ui/deviceNotices';

const orderFields = {
  quoteId: 'quote', folio: 'D1-0007', origin: 'propio', description: 'Ramo de prueba',
  lines: '[{"type":"ajuste","label":"Ajuste ficticio","amountCents":1500,"applyFactor":false}]', itemsCents: 1500, shippingCents: 500, totalCents: 2000, state: 'confirmado', stateHistory: '[]',
  modality: 'envio', shiftId: 't1', deliveryDate: '2026-12-12', deliveryTime: '12:15',
  address: 'DOMICILIO_FICTICIO', recipientName: 'DESTINATARIO_FICTICIO',
  createdBy: 'ficticia', createdAt: '2026-12-11T04:00:00Z',
};

function op(entity: Operation['entity'], entityId: string, kind: Operation['kind'], fields: Operation['fields'], extra: Partial<Operation> = {}): Operation {
  return { opId: `op-${entityId}`, deviceId: 'dev-1', entity, entityId, kind, fields, protocolVersion: PROTOCOL_VERSION, ...extra };
}
const failed = (operation: Operation, reason: string): FailedOp => ({ op: operation, record: null, reason, localSeq: 1 });
const anticipo = { id: 'pay-1', fields: { orderId: 'o1', amountCents: 500, method: 'efectivo', effectiveDate: '2026-12-11', createdBy: 'ficticia', createdAt: '2026-12-11T04:00:00Z' } };

describe('pérdidas al sincronizar en la app', () => {
  it('B1: un pedido nuevo rechazado como invalid (quote_not_accepted) queda en «Pedidos por revisar»', () => {
    // order/repository.ts:121 solo reconoce reason === 'gone'; con quote_not_accepted la captura queda en la lista de
    // fallidos sin pantalla que la muestre y «Quitar aviso» la borra.
    const entry = failed(op('order', 'o1', 'create', orderFields, { initialPayment: anticipo }), 'quote_not_accepted');
    expect(rejectedOrderCapture(entry)).toMatchObject({ id: 'o1', folio: 'D1-0007' });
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

  it('M3: cada pedido y pago recuperado tiene una línea que la florista puede reconocer', () => {
    const recovered = readRecovered(JSON.stringify([
      { entity: 'order', id: 'o5', deleted: false, fields: orderFields },
      { entity: 'payment', id: 'pay-5', deleted: false, fields: { amountCents: 125050, effectiveDate: '2026-12-11' } },
      { entity: 'order', id: 'o6', deleted: true, fields: {} },
    ]));
    expect(recovered.map(recoveredNotice)).toEqual([
      'Pedido D1-0007, «Ramo de prueba», entrega 2026-12-12', 'Pago de $1,250.50 del 2026-12-11', null,
    ]);
    expect(readRecovered('no es json')).toEqual([]);
  });

  it('«Ya lo capturé»: la línea se va de la lista, pero el registro sigue en «recuperados»', () => {
    const raw = JSON.stringify([
      { entity: 'order', id: 'o5', deleted: false, fields: orderFields },
      { entity: 'payment', id: 'pay-5', deleted: false, fields: { amountCents: 125050, effectiveDate: '2026-12-11' } },
    ]);
    expect(visibleRecovered(raw, JSON.stringify(['order:o5'])).map(({ id }) => id)).toEqual(['pay-5']);
    expect(visibleRecovered(raw, 'no es json').map(({ id }) => id)).toEqual(['o5', 'pay-5']);
    expect(readRecovered(raw)).toHaveLength(2);
  });
});
