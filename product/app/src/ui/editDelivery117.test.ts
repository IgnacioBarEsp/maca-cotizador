import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { OrdersProps117 } from '../order/orderTypes117';
import type { Conflict, FailedOp, LocalRecord, PendingOp } from '../../../shared/src/protocol/store';
import {
  EDIT_DELIVERY_PENDING_NOTICE_117,
  EDIT_DELIVERY_REJECTED_NOTICE_117,
  EDIT_DELIVERY_RECOVERY_CONFIRM_NOTICE_117,
  clearEditDeliveryDraft117,
  clearEditDeliveryPending117,
  discardEditDeliveryFailure117,
  editDeliveryAckState117,
  editDeliveryRecoveryPlan117,
  readEditDeliveryAck117,
  readEditDeliveryDraft117,
  readEditDeliveryPending117,
  readEditDeliveryRecovery117,
  writeEditDeliveryDraft117,
  writeEditDeliveryPending117,
  type EditDeliveryDraftScope117,
} from './editDelivery117';

const scope: EditDeliveryDraftScope117 = { workshop: 'taller-1', session: 'sesion-1', orderId: 'o1' };
const draft = {
  job: 'Aniversario', day: '2026-12-24', ship: true, pickup: '', shift: 'Matutino', dest: 'Ana',
  addr: 'Calle 1', zone: 'Centro', details: 'Portón azul', driver: 'Luis', surprise: true, card: 'Feliz día',
  reason: 'Cliente pidió excepción',
};

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    key: (index: number) => [...values.keys()][index] ?? null,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, String(value)); },
    removeItem: (key: string) => { values.delete(key); },
    clear: () => { values.clear(); },
  };
}

function order(day: string, revision = 1): LocalRecord {
  return {
    entity: 'order', id: 'o1', revision, lastOpId: 'op-1', updatedBy: 'u1', seq: 1, deleted: false,
    fields: {
      quoteId: 'q1', folio: 'D1-0001', state: 'confirmado', modality: 'envio',
      deliveryDate: day, address: 'Calle 1', recipientName: 'Ana', totalCents: 1000,
    },
  };
}

function pendingEntry(opId = 'op-1'): PendingOp {
  return {
    localSeq: 1,
    op: {
      opId, deviceId: 'dev-1', entity: 'order', entityId: 'o1', kind: 'update',
      fields: { deliveryDate: '2026-12-24' }, protocolVersion: 117,
    },
  } as PendingOp;
}

function conflictEntry(opId = 'op-1', current: unknown = order('2026-12-26', 2)): Conflict {
  return { opId, op: pendingEntry(opId).op, current } as unknown as Conflict;
}

function failedEntry(reason = 'invalid', record: unknown = order('2026-12-25', 2)): FailedOp {
  return { localSeq: 1, op: pendingEntry().op, reason, record } as unknown as FailedOp;
}

function failedFor(opId: string, entityId = 'o1', fields: Record<string, unknown> = { deliveryDate: '2026-12-24' }): FailedOp {
  return {
    localSeq: 1,
    op: { opId, deviceId: 'dev-1', entity: 'order', entityId, kind: 'update', fields, protocolVersion: 117 },
    reason: 'invalid',
    record: order('2026-12-25', 3),
  } as unknown as FailedOp;
}

type StoreState = {
  records: LocalRecord[];
  pending: PendingOp[];
  failed: FailedOp[];
  conflicts: Conflict[];
  deviceId?: string | null;
};

function propsFor(state: StoreState, liveRef: { live: boolean }): OrdersProps117 {
  const store = {
    listRecords: vi.fn(async () => state.records),
    listPending: vi.fn(async () => state.pending),
    listFailed: vi.fn(async () => state.failed),
    listConflicts: vi.fn(async () => state.conflicts),
    getMeta: vi.fn(async (key: string) => key === 'deviceId' ? (state.deviceId ?? 'dev-1') : null),
  };
  return {
    port: {
      deps: { store, engine: {}, author: 'u1', now: () => '2026-12-20T12:00:00.000Z' },
      current: () => liveRef.live,
    },
    ctx: { data: { workshop: scope.workshop, sessionKey: scope.session } },
    photos: {},
    current: () => liveRef.live,
    mutate: async () => null,
    home: () => {},
  } as unknown as OrdersProps117;
}

describe('Editar entrega #622: pending, ACK y rechazo con sesión', () => {
  const globals = globalThis as Record<string, unknown>;
  const previousStorage = globals.sessionStorage;

  beforeEach(() => {
    globals.sessionStorage = memoryStorage();
  });

  afterEach(() => {
    globals.sessionStorage = previousStorage;
  });

  it('queda pendiente por opId aunque el registro local ya tenga la proyección, sin borrar el borrador', async () => {
    writeEditDeliveryDraft117(scope, draft);
    writeEditDeliveryPending117(scope, 'op-1');
    const live = { live: true };
    const state: StoreState = {
      records: [order('2026-12-24', 2)],
      pending: [pendingEntry()],
      failed: [],
      conflicts: [],
    };

    const ack = await readEditDeliveryAck117(propsFor(state, live), 'o1', 'op-1');

    expect(ack).toMatchObject({ status: 'pending', opId: 'op-1' });
    expect(readEditDeliveryDraft117(scope)).toMatchObject(draft);
    expect(readEditDeliveryPending117(scope)).toBe('op-1');
    expect(EDIT_DELIVERY_PENDING_NOTICE_117).toContain('Guardando');
  });

  it('solo confirma con el ACK real: fuera del outbox y con el registro canónico', async () => {
    const live = { live: true };
    const state: StoreState = {
      records: [order('2026-12-24', 2)],
      pending: [],
      failed: [],
      conflicts: [],
    };

    const ack = await readEditDeliveryAck117(propsFor(state, live), 'o1', 'op-1');

    expect(ack).toMatchObject({ status: 'acknowledged', order: { id: 'o1', revision: 2 } });
    if (ack.status !== 'acknowledged') throw new Error('ACK esperado');
    expect(ack.order?.fields.deliveryDate).toBe('2026-12-24');
  });

  it('rechazo y conflicto devuelven el canónico para revisar y conservan el borrador', async () => {
    writeEditDeliveryDraft117(scope, draft);
    writeEditDeliveryPending117(scope, 'op-1');
    const live = { live: true };
    const rejectedState: StoreState = {
      records: [order('2026-12-24', 2)],
      pending: [],
      failed: [failedEntry('invalid', order('2026-12-25', 3))],
      conflicts: [],
    };

    const rejected = await readEditDeliveryAck117(propsFor(rejectedState, live), 'o1', 'op-1');

    expect(rejected).toMatchObject({
      status: 'rejected',
      reason: 'invalid',
      current: { id: 'o1', revision: 3, fields: { deliveryDate: '2026-12-25' } },
    });
    expect(readEditDeliveryDraft117(scope)).toMatchObject(draft);
    expect(EDIT_DELIVERY_REJECTED_NOTICE_117).toContain('Revisa la entrega vigente');
    clearEditDeliveryPending117(scope);
    expect(readEditDeliveryPending117(scope)).toBeNull();
    expect(readEditDeliveryDraft117(scope)).toMatchObject(draft);

    const conflictState: StoreState = {
      records: [order('2026-12-26', 4)],
      pending: [],
      failed: [],
      conflicts: [conflictEntry()],
    };
    const conflicted = await readEditDeliveryAck117(propsFor(conflictState, live), 'o1', 'op-1');
    expect(conflicted).toMatchObject({
      status: 'conflict',
      current: { id: 'o1', revision: 2, fields: { deliveryDate: '2026-12-26' } },
    });
    expect(readEditDeliveryDraft117(scope)).toMatchObject(draft);
  });

  it('una sesión cambiada no lee ni confirma el ACK de la sesión anterior', async () => {
    const live = { live: false };
    const state: StoreState = {
      records: [order('2026-12-24', 2)],
      pending: [pendingEntry()],
      failed: [],
      conflicts: [],
    };

    const stale = await readEditDeliveryAck117(propsFor(state, live), 'o1', 'op-1');
    expect(stale).toEqual({ status: 'stale' });

    live.live = true;
    const ack = await readEditDeliveryAck117(propsFor(state, live), 'o1', 'op-1');
    expect(ack).toMatchObject({ status: 'pending', opId: 'op-1' });
    expect(state.pending).toHaveLength(1);
  });

  it('en teléfono sin cuenta la escritura local es la verdad; al limpiar el borrador solo tras ACK/refusal', () => {
    const local = editDeliveryAckState117(
      [order('2026-12-24', 2)], [pendingEntry()], [], [], 'o1', 'op-1', { local: true },
    );
    expect(local).toMatchObject({ status: 'acknowledged' });
    clearEditDeliveryDraft117(scope);
    clearEditDeliveryPending117(scope);
    expect(readEditDeliveryDraft117(scope)).toBeNull();
    expect(readEditDeliveryDraft117({ ...scope, session: 'otra-sesion' })).toBeNull();
  });

  it('no descarta otros intentos, conflictos ni con permiso revocado; el borrador sigue intacto', async () => {
    writeEditDeliveryDraft117(scope, draft);
    const live = { live: true };
    const discardFailed = vi.fn(async () => {});
    const make = (state: StoreState, allowed = true): OrdersProps117 => {
      const props = propsFor(state, live);
      (props.port.deps as unknown as { engine: unknown }).engine = { discardFailed };
      (props as unknown as { canWrite: () => boolean }).canWrite = () => allowed;
      return props;
    };
    const base = { records: [order('2026-12-24', 2)], pending: [], conflicts: [] };
    const otherFailed: StoreState = { ...base, failed: [failedEntry(), failedFor('op-2')] };
    expect(editDeliveryRecoveryPlan117({ ...otherFailed, orderId: 'o1', opId: 'op-1' }))
      .toMatchObject({ status: 'blocked', reason: 'other' });
    expect(await discardEditDeliveryFailure117(make(otherFailed), scope, 'o1', 'op-1'))
      .toMatchObject({ status: 'blocked', reason: 'other' });
    expect(await discardEditDeliveryFailure117(make({ ...base, failed: [] }), scope, 'o1', 'op-1'))
      .toMatchObject({ status: 'blocked', reason: 'missing' });
    const nonEdit: StoreState = { ...base, failed: [failedFor('op-1', 'o1', { state: 'listo' })] };
    expect(await discardEditDeliveryFailure117(make(nonEdit), scope, 'o1', 'op-1'))
      .toMatchObject({ status: 'blocked', reason: 'not-edit' });
    const conflicted: StoreState = { ...base, failed: [failedEntry()], conflicts: [conflictEntry('op-2')] };
    expect(await discardEditDeliveryFailure117(make(conflicted), scope, 'o1', 'op-1'))
      .toMatchObject({ status: 'blocked', reason: 'other' });
    const recoverable: StoreState = { ...base, failed: [failedEntry()] };
    const revoked = make(recoverable, false);
    expect(await readEditDeliveryRecovery117(revoked, scope, 'o1', 'op-1', true))
      .toMatchObject({ status: 'blocked', reason: 'permission' });
    expect(await discardEditDeliveryFailure117(revoked, scope, 'o1', 'op-1', true))
      .toMatchObject({ status: 'blocked', reason: 'permission' });
    expect(discardFailed).not.toHaveBeenCalled();
    expect(readEditDeliveryDraft117(scope)).toMatchObject(draft);
  });

  it('confirma que es irreversible y conserva el borrador; solo abandona el rechazo exacto', async () => {
    writeEditDeliveryDraft117(scope, draft);
    const live = { live: true };
    const state: StoreState = {
      records: [order('2026-12-24', 2)],
      pending: [],
      failed: [failedEntry(), failedFor('op-other', 'o2')],
      conflicts: [],
    };
    const discardFailed = vi.fn(async (opId: string) => {
      state.failed = state.failed.filter((entry) => entry.op.opId !== opId);
    });
    const props = propsFor(state, live);
    (props.port.deps as unknown as { engine: unknown }).engine = { discardFailed };

    const result = await discardEditDeliveryFailure117(props, scope, 'o1', 'op-1');
    expect(result).toMatchObject({ status: 'recovered', opId: 'op-1', stillBlocked: false });
    expect(discardFailed).toHaveBeenCalledTimes(1);
    expect(discardFailed).toHaveBeenCalledWith('op-1', false);
    expect(state.failed.map((entry) => entry.op.opId)).toEqual(['op-other']);
    expect(readEditDeliveryDraft117(scope)).toMatchObject(draft);
    expect(EDIT_DELIVERY_RECOVERY_CONFIRM_NOTICE_117).toMatch(/irreversible/i);
    expect(EDIT_DELIVERY_RECOVERY_CONFIRM_NOTICE_117).toMatch(/borrador/i);
    expect(EDIT_DELIVERY_RECOVERY_CONFIRM_NOTICE_117).toMatch(/corregir/i);
    expect(EDIT_DELIVERY_RECOVERY_CONFIRM_NOTICE_117).toMatch(/guardar/i);
  });
});
