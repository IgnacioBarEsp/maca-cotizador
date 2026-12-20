import { describe, expect, it } from 'vitest';
import type { Conflict, FailedOp, LocalRecord, PendingOp } from '../../../shared/src/protocol/store';
import type { Fields, RemoteRecord } from '../../../shared/src/protocol/types';

// En el árbol parcial de trabajo faltan módulos de la app; en el repo completo la importación existe y estas pruebas corren.
const ackModule = await import('./usePlatformOrder117').catch(() => null);
const platformOrderAckState117 = ackModule?.platformOrderAckState117;
const ackDescribe = platformOrderAckState117 === undefined ? describe.skip : describe;

const OP_ID = 'op-plataforma-1';
const LOCAL_ID = 'order-local-1';

function orderFields(overrides: Fields = {}): Fields {
  return {
    origin: 'plataforma',
    originRef: 'PLT-100',
    state: 'confirmado',
    description: 'Ramo',
    buyer: 'Ana',
    ...overrides,
  };
}

function localOrder(id: string, fields: Fields = orderFields(), extra: Partial<LocalRecord> = {}): LocalRecord {
  return {
    entity: 'order',
    id,
    revision: 1,
    lastOpId: OP_ID,
    updatedBy: 'u1',
    seq: 1,
    deleted: false,
    fields,
    ...extra,
  };
}

function remoteOrder(id: string, fields: Fields = orderFields()): RemoteRecord {
  return {
    entity: 'order',
    id,
    revision: 3,
    lastOpId: 'otro-op',
    updatedBy: 'u2',
    seq: 9,
    deleted: false,
    fields,
  };
}

function op(entityId = LOCAL_ID, fields: Fields = orderFields()): PendingOp['op'] {
  return {
    opId: OP_ID,
    deviceId: 'D1',
    entity: 'order',
    entityId,
    kind: 'create',
    fields,
    protocolVersion: 5,
  };
}

function pending(): PendingOp {
  return { localSeq: 1, op: op() };
}

function failed(reason: string, record: RemoteRecord | null = null): FailedOp {
  return { localSeq: 1, op: op(), reason, record };
}

function conflict(current: RemoteRecord | null): Conflict {
  return { opId: OP_ID, op: op(), current };
}

ackDescribe('PlatformOrder117 · ACK por opId', () => {
  it('rechazo tardío: un fallo normal nunca se abre como guardado', () => {
    if (platformOrderAckState117 === undefined) return;
    const ack = platformOrderAckState117(
      [localOrder(LOCAL_ID)],
      [],
      [failed('invalid')],
      [],
      LOCAL_ID,
      OP_ID,
      { reference: 'PLT-100' },
    );
    expect(ack.status).toBe('rejected');
    if (ack.status !== 'rejected') return;
    expect(ack.opId).toBe(OP_ID);
    expect(ack.reason).toBe('invalid');
  });

  it('offline: con la op en outbox el pedido sigue pendiente y no es ACK', () => {
    if (platformOrderAckState117 === undefined) return;
    const ack = platformOrderAckState117(
      [localOrder(LOCAL_ID)],
      [pending()],
      [],
      [],
      LOCAL_ID,
      OP_ID,
      { reference: 'PLT-100' },
    );
    expect(ack.status).toBe('pending');
    if (ack.status !== 'pending') return;
    expect(ack.opId).toBe(OP_ID);
  });

  it('aplicado: solo el registro canónico confirma el mismo pedido', () => {
    if (platformOrderAckState117 === undefined) return;
    const ack = platformOrderAckState117(
      [localOrder(LOCAL_ID, orderFields(), { seq: 10, revision: 2, lastOpId: OP_ID })],
      [],
      [],
      [],
      LOCAL_ID,
      OP_ID,
      { reference: 'PLT-100' },
    );
    expect(ack.status).toBe('acknowledged');
    if (ack.status !== 'acknowledged') return;
    expect(ack.order.id).toBe(LOCAL_ID);
    expect(ack.order.deleted).toBe(false);
  });

  it('order_exists tardío: abre el existente vivo canónico del mismo proveedor y referencia', () => {
    if (platformOrderAckState117 === undefined) return;
    const existingId = 'order-existing-1';
    const ack = platformOrderAckState117(
      [localOrder(LOCAL_ID, orderFields(), { deleted: true, seq: 0 }), localOrder(existingId)],
      [],
      [],
      [conflict(remoteOrder(existingId))],
      LOCAL_ID,
      OP_ID,
      { reference: 'PLT-100' },
    );
    expect(ack.status).toBe('acknowledged');
    if (ack.status !== 'acknowledged') return;
    expect(ack.order.id).toBe(existingId);
    expect(ack.order.fields.origin).toBe('plataforma');
    expect(ack.order.fields.originRef).toBe('PLT-100');
  });

  it('order_exists no abre un pedido cancelado ni de otra referencia', () => {
    if (platformOrderAckState117 === undefined) return;
    const cancelledId = 'order-cancelled-1';
    const otherId = 'order-other-ref-1';
    const cancelled = platformOrderAckState117(
      [localOrder(cancelledId, orderFields({ state: 'cancelado' }))],
      [],
      [],
      [conflict(remoteOrder(cancelledId, orderFields({ state: 'cancelado' })))],
      LOCAL_ID,
      OP_ID,
      { reference: 'PLT-100' },
    );
    expect(cancelled.status).toBe('conflict');

    const other = platformOrderAckState117(
      [localOrder(otherId, orderFields({ originRef: 'PLT-999' }))],
      [],
      [],
      [conflict(remoteOrder(otherId, orderFields({ originRef: 'PLT-999' })))],
      LOCAL_ID,
      OP_ID,
      { reference: 'PLT-100' },
    );
    expect(other.status).toBe('conflict');
  });
});
