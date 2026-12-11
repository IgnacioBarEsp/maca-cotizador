// Pérdidas al sincronizar, lado de la app (revisión 2026-12-11, rama nube/sync-perdidas).
// Estas pruebas describen lo que la florista debería poder ver y recuperar. M1, M2 y M3 se corrigieron en #262.
// Datos ficticios; ningún dato real de MACA.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { META, SyncEngine, type Transport } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { FailedOp } from '../../../shared/src/protocol/store';
import { PROTOCOL_VERSION, type Operation } from '../../../shared/src/protocol/types';
import { paymentReviews } from '../order/payments';
import { rejectedOrderCapture } from '../order/repository';
import { failedChangeNotice } from '../ui/deviceNotices';
import { dismissRecovered, readRecovered, recoveredSection } from './recovered';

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

describe('pérdidas al sincronizar en la app', () => {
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

  it('M3: tras restaurar el servidor, la pantalla de la cuenta muestra lo que se perdió y cómo quitarlo', async () => {
    // Un motor real cambia de época: lo que la cuenta confirmó después de la copia queda en META.recovered.
    const store = new MemoryRecordStore();
    const remote = (entity: Operation['entity'], id: string, seq: number, fields: Operation['fields']) =>
      ({ entity, id, revision: 1, lastOpId: null, updatedBy: 'D1', seq, deleted: false, fields });
    await store.applyPullPage([
      remote('order', 'o1', 5, orderFields),
      remote('payment', 'pay-1', 6, { ...anticipo.fields, amountCents: 35000 }),
      remote('client', 'c1', 2, { name: 'Clienta ficticia' }),
    ], { [META.epoch]: 'copia-1', [META.cursor]: '6' });
    let restored = false;
    const transport: Transport = {
      async push() { return { status: 200, body: { epoch: 'copia-2', results: [] } }; },
      async pull() {
        if (!restored) {
          restored = true;
          return { status: 409, body: { error: 'epoch_changed', epoch: 'copia-2', restoredAtSeq: 3 } };
        }
        return { status: 200, body: { epoch: 'copia-2', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0 } };
      },
    };
    await new SyncEngine(store, transport, { deviceId: 'dev-1', deviceCode: 'D1' }, () => crypto.randomUUID()).sync();

    // Lo que dibuja la pantalla «Tu cuenta y este teléfono», tal cual.
    const section = recoveredSection(await readRecovered(store));
    expect(section).toMatchObject({
      heading: 'Se perdió al restaurar tu cuenta',
      rows: [
        { label: 'Pedido D1-0007', action: 'Ya lo volví a capturar' },
        { label: 'Pago de $350.00', action: 'Ya lo volví a capturar' },
      ],
    });
    // Como cualquier aviso de esa pantalla, se quita con «Deshacer» hasta salir de ella (P-07).
    expect(section?.rows[0]).toMatchObject({ text: 'Quitaste el aviso de pedido D1-0007.', spoken: 'volver a poner el aviso de pedido D1-0007' });
    // La ficha que la copia sí tenía no aparece; nada personal sale en las etiquetas.
    expect(JSON.stringify(section)).not.toMatch(/Clienta ficticia|DOMICILIO_FICTICIO|DESTINATARIO_FICTICIO/);

    // Al tocar «Ya lo volví a capturar», esa fila se va y las demás quedan.
    await dismissRecovered(store, 'order', 'o1');
    expect(recoveredSection(await readRecovered(store))?.rows.map((row) => row.label)).toEqual(['Pago de $350.00']);
    await dismissRecovered(store, 'payment', 'pay-1');
    expect(recoveredSection(await readRecovered(store))).toBeNull();

    // La pantalla dibuja esa sección y la sesión la llena con lo que el motor guardó.
    const screen = readFileSync(join(__dirname, '../ui/DeviceScreen.tsx'), 'utf8');
    expect(screen).toContain('recoveredSection(api.recovered)');
    expect(screen).toContain('lost.rows.map((row) => undoLine(row.key) ??');
    expect(screen).toContain('write: () => api.dismissRecovered(row.entity, row.id)');
    expect(readFileSync(join(__dirname, '../shell/useSession.ts'), 'utf8')).toContain('readRecovered(store)');
    expect(readFileSync(join(__dirname, '../shell/useSession.ts'), 'utf8')).toContain('dismissRecovered(current.store, entity, id), { background: true, failure: NOTICE_FAILED }');
  });
});
