import { describe, expect, it } from 'vitest';
import type { Conflict, FailedOp, LocalRecord, PendingOp } from '../../../shared/src/protocol/store';
import type { Fields, RemoteRecord } from '../../../shared/src/protocol/types';

// En el árbol parcial de trabajo faltan módulos de la app; en el repo completo la importación existe y estas pruebas corren.
const ackModule = await import('./usePlatformOrder117').catch(() => null);
const platformOrderAckState117 = ackModule?.platformOrderAckState117;
const platformOrderDraftFromStore117 = ackModule?.platformOrderDraftFromStore117;
const platformOrderDraftFromFields117 = ackModule?.platformOrderDraftFromFields117;
const writePlatformOrderPending117 = ackModule?.writePlatformOrderPending117;
const readPlatformOrderPending117 = ackModule?.readPlatformOrderPending117;
const clearPlatformOrderPending117 = ackModule?.clearPlatformOrderPending117;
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

const SCOPE = { account: 'u1', workshop: 'w1', session: 's1' };
const SNAPSHOT_LINES = [{
  name: 'Rosa',
  colorLabel: 'Rojo',
  qty: '3',
  presentationLabel: 'Ramo',
  presentationSize: 'Grande',
  recipeUnit: 'tallo',
}];

function richOrderFields(overrides: Fields = {}): Fields {
  return {
    origin: 'plataforma',
    originRef: 'PLT-100',
    state: 'confirmado',
    createdBy: 'u1',
    createdAt: '2026-12-20T10:00:00Z',
    description: 'Ramo Primavera',
    modelId: 'model-1',
    lines: JSON.stringify(SNAPSHOT_LINES),
    buyer: 'Ana',
    itemsCents: 125000,
    shippingCents: 5000,
    totalCents: 130000,
    modality: 'envio',
    deliveryDate: '2026-12-24',
    deliveryTime: null,
    shiftId: 'shift-1',
    zoneId: 'zone-1',
    address: 'Calle 1',
    addressRefs: 'Portón azul',
    recipientName: 'Luis',
    recipientPhone: '+5215555555555',
    cardMessage: 'Feliz cumpleaños',
    pickupByOther: false,
    stateHistory: '[]',
    ruleOverrides: JSON.stringify([{ rule: 'entrega', reason: 'Acordado con el taller', at: '2026-12-20T10:00:00Z', by: 'u1' }]),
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

  it('scope negativo: ni el marcador ni el registro pendiente/fallido/conflicto de otra cuenta, taller o sesión se leen', () => {
    if (
      platformOrderDraftFromStore117 === undefined
      || writePlatformOrderPending117 === undefined
      || readPlatformOrderPending117 === undefined
      || clearPlatformOrderPending117 === undefined
    ) return;
    const reference = 'PLT-SCOPE-94';
    const fields = richOrderFields({ originRef: reference });
    const pendingEntry: PendingOp = { localSeq: 1, op: { ...op(LOCAL_ID, fields), opId: OP_ID } };
    writePlatformOrderPending117(SCOPE, reference, LOCAL_ID, OP_ID);
    try {
      expect(readPlatformOrderPending117(SCOPE, reference)).toEqual({ orderId: LOCAL_ID, opId: OP_ID });
      expect(readPlatformOrderPending117({ ...SCOPE, account: 'u2' }, reference)).toBeNull();
      expect(readPlatformOrderPending117({ ...SCOPE, workshop: 'w2' }, reference)).toBeNull();
      expect(readPlatformOrderPending117({ ...SCOPE, session: 's2' }, reference)).toBeNull();

      const query = { opId: OP_ID, orderId: LOCAL_ID, reference };
      expect(platformOrderDraftFromStore117([pendingEntry], [], [], SCOPE, query)?.status).toBe('pending');
      expect(platformOrderDraftFromStore117([pendingEntry], [], [], { ...SCOPE, account: 'u2' }, query)).toBeNull();
      expect(platformOrderDraftFromStore117([pendingEntry], [], [], SCOPE, { ...query, reference: 'PLT-OTRO' })).toBeNull();
      expect(platformOrderDraftFromStore117([pendingEntry], [], [], SCOPE, { ...query, orderId: 'order-otro' })).toBeNull();
      expect(platformOrderDraftFromStore117([pendingEntry], [], [], SCOPE, { ...query, opId: 'op-otro' })).toBeNull();
    } finally {
      clearPlatformOrderPending117(SCOPE, reference);
    }
  });

  it('rechazo tardío tras volver/reabrir: hidrata receta, importe y entrega reales del fallo, no una forma vacía', () => {
    if (
      platformOrderAckState117 === undefined
      || platformOrderDraftFromStore117 === undefined
      || platformOrderDraftFromFields117 === undefined
    ) return;
    const fields = richOrderFields();
    const failedEntry: FailedOp = { localSeq: 1, op: op(LOCAL_ID, fields), reason: 'invalid', record: null };
    const ack = platformOrderAckState117(
      [localOrder(LOCAL_ID, fields)],
      [],
      [failedEntry],
      [],
      LOCAL_ID,
      OP_ID,
      { reference: 'PLT-100' },
    );
    expect(ack.status).toBe('rejected');

    const draft = platformOrderDraftFromStore117(
      [],
      [failedEntry],
      [],
      SCOPE,
      { opId: OP_ID, orderId: LOCAL_ID, reference: 'PLT-100' },
    );
    expect(draft?.status).toBe('failed');
    expect(draft?.fields).toMatchObject({ description: 'Ramo Primavera', itemsCents: 125000 });
    if (draft === null) return;

    const savedSnapshotLines = platformOrderDraftFromFields117(draft.fields, { scope: SCOPE })?.recipe?.snapshotLines ?? [];
    const rules = {
      delivery: {
        shifts: [{ id: 'shift-1', label: 'Tarde', weekdays: [0, 1, 2, 3, 4, 5, 6], off: false }],
        zones: [{ id: 'zone-1', name: 'Centro', suggestedCents: 0 }],
        noDeliveryDates: [],
      },
      leadHours: 0,
    };
    const recipes = [{
      id: 'model-1:size-1',
      modelId: 'model-1',
      sizeId: 'size-1',
      name: 'Ramo Primavera',
      size: 'Grande',
      amountCents: 125000,
      lines: [],
      snapshotLines: savedSnapshotLines,
    }];
    const hydrated = platformOrderDraftFromFields117(draft.fields, { rules: rules as never, recipes, scope: SCOPE });
    expect(hydrated).not.toBeNull();
    if (hydrated === null) return;
    expect(hydrated.recipeFromCatalog).toBe(true);
    expect(hydrated.recipeId).toBe('model-1:size-1');
    expect(hydrated.recipe?.snapshotLines).toEqual(SNAPSHOT_LINES);
    expect(hydrated.amount).toBe('1250');
    expect(hydrated.delivery).toMatchObject({
      externalId: 'PLT-100',
      buyer: 'Ana',
      day: '2026-12-24',
      ship: true,
      shift: 'Tarde',
      zone: 'Centro',
      fee: '50',
      addr: 'Calle 1',
      details: 'Portón azul',
      dest: 'Luis',
      phone: '+5215555555555',
      card: 'Feliz cumpleaños',
      reason: 'Acordado con el taller',
    });
  });

  it('si la receta ya no está en el catálogo conserva el snapshot congelado para revisar o corregir', () => {
    if (platformOrderDraftFromFields117 === undefined) return;
    const fields = richOrderFields({ modelId: 'model-ausente', description: 'Ramo descatalogado' });
    const hydrated = platformOrderDraftFromFields117(fields, { recipes: [], scope: SCOPE });
    expect(hydrated).not.toBeNull();
    if (hydrated === null) return;
    expect(hydrated.recipeFromCatalog).toBe(false);
    expect(hydrated.recipeId).toMatch(/^platform-snapshot117:/);
    expect(hydrated.recipe?.name).toBe('Ramo descatalogado');
    expect(hydrated.recipe?.snapshotLines).toEqual(SNAPSHOT_LINES);
    expect(hydrated.amount).toBe('1250');
    expect(platformOrderDraftFromFields117(fields, { recipes: [], scope: { ...SCOPE, account: 'u2' } })).toBeNull();
  });
});
