// Pérdidas al sincronizar, lado de la app (revisión 2026-12-11, rama nube/sync-perdidas).
// Estas pruebas describen lo que la florista debería poder ver y recuperar. M1, M2 y M3 se corrigieron en #262;
// «Ya lo capturé» (P-19 B) llegó en nube/sync-perdidas-v2.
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
import { dismissRecovered, hideRecovered, readRecovered, recoveredMeta, recoveredSection, showHiddenRecovered } from './recovered';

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

  it('M3: tras restaurar el servidor, la pantalla de la cuenta muestra lo que se perdió, con qué recapturarlo y cómo borrar la copia', async () => {
    // Un motor real cambia de época: lo que la cuenta confirmó después de la copia queda en META.recovered.
    const store = new MemoryRecordStore();
    const remote = (entity: Operation['entity'], id: string, seq: number, fields: Operation['fields']) =>
      ({ entity, id, revision: 1, lastOpId: null, updatedBy: 'D1', seq, deleted: false, fields });
    await store.applyPullPage([
      remote('order', 'o1', 5, { ...orderFields, clientId: 'c1' }),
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
        // La copia restaurada sí tenía la ficha: vuelve con el siguiente pull.
        return { status: 200, body: { epoch: 'copia-2', records: [remote('client', 'c1', 2, { name: 'Clienta ficticia' })], nextCursor: 2, hasMore: false, folioHighWater: 0 } };
      },
    };
    await new SyncEngine(store, transport, { deviceId: 'dev-1', deviceCode: 'D1' }, () => crypto.randomUUID()).sync();

    // Lo que dibuja la pantalla «Tu cuenta y este teléfono», tal cual.
    const section = recoveredSection(await readRecovered(store, new Date('2026-12-11T18:00:00Z')));
    expect(section).toMatchObject({
      heading: 'Se perdió al restaurar tu cuenta',
      rows: [
        { label: 'Pedido D1-0007', action: 'Borrar pedido D1-0007', datum: 'Solo está en este teléfono.', tone: 'danger' },
        { label: 'Pago de $350.00', action: 'Borrar pago de $350.00', datum: 'Solo está en este teléfono.', tone: 'danger' },
      ],
    });
    // Revisión nube 262a (M1): cada fila trae con qué volver a capturarlo; la copia es la única que queda.
    expect(section?.rows[0]?.detail).toEqual([
      '«Ramo de prueba» para Clienta ficticia',
      'Estado: Confirmado',
      'Entrega el 12 de diciembre, 12:15\u00a0p.\u00a0m.',
      'Envío a DOMICILIO_FICTICIO; recibe DESTINATARIO_FICTICIO',
      'Receta: Envoltura ficticia $15.00',
      'Total $20.00, con envío de $5.00',
    ]);
    expect(section?.rows[1]?.detail).toEqual(['Del 11 de diciembre, en efectivo', 'Del pedido D1-0007 · Ramo de prueba']);
    // La acción borra la única copia, así que lo dice, y su «Deshacer» la conserva, como en P-07 (#256).
    expect(section?.rows[0]).toMatchObject({ text: 'Pedido D1-0007 se borra al salir de aquí.', spoken: 'conservar pedido D1-0007' });
    // Las etiquetas siguen sin datos personales: van en el detalle, solo en este teléfono.
    expect(JSON.stringify(section?.rows.map((row) => [row.label, row.action, row.text]))).not.toMatch(/Clienta ficticia|DOMICILIO_FICTICIO|DESTINATARIO_FICTICIO/);

    // Al borrar una copia, esa fila se va y las demás quedan.
    await dismissRecovered(store, 'order', 'o1');
    expect(recoveredSection(await readRecovered(store))?.rows.map((row) => row.label)).toEqual(['Pago de $350.00']);
    await dismissRecovered(store, 'payment', 'pay-1');
    expect(recoveredSection(await readRecovered(store))).toBeNull();

    // La pantalla dibuja esa sección y la sesión la llena con lo que el motor guardó.
    const screen = readFileSync(join(__dirname, '../ui/DeviceScreen.tsx'), 'utf8');
    expect(screen).toContain('recoveredSection(api.recovered, { signIn: needsLink, deciding: prompt !== null })');
    expect(screen).toContain('lost.rows.map((row) => undoLine(row.key) ??');
    // With the account of the tap: since D-056 each account has its own list (rerevisión 2 de 262b, m1).
    expect(screen).toContain('write: () => api.dismissRecovered(row.entity, row.id, dataScope)');
    expect(screen).toContain('row.detail.map(');
    expect(readFileSync(join(__dirname, '../shell/useSession.ts'), 'utf8')).toContain('readRecovered(store)');
    expect(readFileSync(join(__dirname, '../shell/useSession.ts'), 'utf8')).toContain('current.engine.withRecoveredList(() => dismissRecovered(current.store, entity, id)), { dataScope, background: true, failure: NOTICE_FAILED }');
  });

  it('«Ya lo capturé» (P-19 B) quita la fila sin borrar la copia, dice cuántas ocultó y las vuelve a mostrar', async () => {
    // Decidido al rehacer sync-perdidas sobre main: nada guardado tras una restauración se borra con un toque que no lo dice.
    const store = new MemoryRecordStore();
    const lost = [
      { entity: 'order', id: 'o1', deleted: false, fields: orderFields },
      { entity: 'client', id: 'c1', deleted: false, fields: { name: 'Clienta ficticia' } },
    ];
    await store.setMeta({ [META.recovered]: JSON.stringify(lost) });

    const before = recoveredSection(await readRecovered(store));
    expect(before?.hidden).toBeNull();
    // Solo en una fila cuya copia es la única, y con su propio «Deshacer», que dice que la copia sigue.
    expect(before?.rows[0]).toMatchObject({
      action: 'Borrar pedido D1-0007',
      hide: { label: 'Ya lo capturé', text: 'Pedido D1-0007 se quita de la lista al salir de aquí; su copia sigue en este teléfono.', spoken: 'dejar pedido D1-0007 en la lista' },
    });

    await hideRecovered(store, 'order', 'o1');
    await hideRecovered(store, 'order', 'no-existe');
    expect(await store.getMeta(META.recovered)).toBe(JSON.stringify(lost));
    expect(JSON.parse((await store.getMeta(META.recoveredHidden))!)).toEqual(['order:o1']);
    const after = recoveredSection(await readRecovered(store));
    expect(after?.rows.map((row) => row.label)).toEqual(['Ficha «Clienta ficticia»']);
    expect(after?.hidden).toEqual({ text: 'Marcaste 1 registro como ya capturado; su copia sigue guardada en este teléfono.', action: 'Volver a mostrarlo' });

    // Lo oculto viaja con la copia cuando el teléfono se borra al cambiar de cuenta (P-13).
    expect(await recoveredMeta(store)).toMatchObject({ [META.recoveredHidden]: JSON.stringify(['order:o1']) });

    // Con todo oculto la sección sigue ahí: nada queda fuera de su alcance.
    await hideRecovered(store, 'client', 'c1');
    const all = recoveredSection(await readRecovered(store));
    expect(all).toMatchObject({ rows: [], hidden: { action: 'Volver a mostrarlos' }, intro: 'Tu cuenta volvió a una copia anterior. Ya capturaste lo que quedó en este teléfono.' });

    await showHiddenRecovered(store);
    expect(recoveredSection(await readRecovered(store))?.rows).toHaveLength(2);

    // Borrar una copia oculta también olvida que estaba oculta.
    await hideRecovered(store, 'order', 'o1');
    await dismissRecovered(store, 'order', 'o1');
    expect(await store.getMeta(META.recoveredHidden)).toBeNull();

    // La pantalla dibuja la acción y la línea de lo oculto, con la cuenta del toque (D-056).
    const screen = readFileSync(join(__dirname, '../ui/DeviceScreen.tsx'), 'utf8');
    expect(screen).toContain('write: () => api.hideRecovered(row.entity, row.id, dataScope)');
    expect(screen).toContain('api.showHiddenRecovered(dataScope)');
  });
});
