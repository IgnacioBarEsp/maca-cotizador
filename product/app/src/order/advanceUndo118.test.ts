import { describe, expect, it } from 'vitest';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import type { Fields } from '../../../shared/src/protocol/types';
import { UnlinkedTransport } from '../sync/http-transport';
import { readAgenda117 } from './agenda117';
import { applyOrder117 } from './actions117';
import { crearReciboAvance118, ADVANCE_CHANGED_118 } from './advanceReceipt118';
import { paymentFields } from './payments';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import type { AgendaItem117, OrdersProps117 } from './orderTypes117';

const NOW = '2026-12-21T18:00:00.000Z';
const TODAY = '2026-12-21';

function rec(entity: LocalRecord['entity'], id: string, fields: Fields, revision = 1): LocalRecord {
  return { entity, id, revision, seq: revision, deleted: false, lastOpId: null, updatedBy: null, fields };
}

function orderFields(patch: Fields = {}): Fields {
  return {
    origin: 'plataforma', originRef: 'P-1001', buyer: 'Rosa Ficticia', description: 'Ramo ficticio de muestra',
    folio: 'D1-0001', createdAt: NOW, createdBy: 'u1',
    lines: JSON.stringify([{ type: 'ajuste', label: 'Ramo ficticio de muestra', amountCents: 100000, applyFactor: false }]),
    itemsCents: 100000, shippingCents: 0, totalCents: 100000, modality: 'recoleccion', deliveryDate: TODAY,
    deliveryTime: '12:00', state: 'confirmado', stateHistory: '[]', ...patch,
  };
}

function paymentRecord(id: string, orderId: string, amountCents: number): LocalRecord {
  return rec('payment', id, paymentFields(
    { amountCents, method: 'efectivo', effectiveDate: '2026-12-20' },
    orderId, 'u1', NOW,
  ));
}

async function context(records: LocalRecord[]) {
  const store = new MemoryRecordStore();
  await store.applyPullPage([
    rec('setting', SETTING_ID, { ...SEED_SETTINGS }),
    ...records,
  ], {});
  let n = 0;
  const deps = {
    store,
    newId: () => `id-${++n}`,
    now: () => NOW,
    author: 'u1',
    engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, () => `id-${++n}`),
  };
  const props = {
    port: { deps, current: () => true },
    ctx: { data: { workshop: 'w', sessionKey: 's' } },
    photos: {} as OrdersProps117['photos'],
    current: () => true,
    mutate: async <T,>(work: (runDeps: typeof deps, live?: () => boolean) => Promise<T>) => await work(deps, () => true),
    home: () => undefined,
    canWrite: () => true,
    recorder: 'Ana Ficticia',
    receivers: ['Ana Ficticia'],
  } as unknown as OrdersProps117;
  const read = async (id = 'o1'): Promise<AgendaItem117> => {
    const row = (await readAgenda117(props)).find((entry) => entry.order.id === id);
    if (!row) throw new Error('fila ausente');
    return row;
  };
  return { store, deps, props, read };
}

async function paymentSnapshot(store: MemoryRecordStore): Promise<string> {
  const records = await store.listRecords();
  return JSON.stringify(records.filter((record) => record.entity === 'payment').map((record) => ({
    id: record.id, fields: record.fields, deleted: record.deleted,
  })).sort((a, b) => a.id.localeCompare(b.id)));
}

describe('Major 1 · recibo del avance confirmado al deshacer en Agenda', () => {
  it('deshace el avance confirmado conservando historial y pagos intactos', async () => {
    const ctx = await context([
      rec('order', 'o1', orderFields()),
      paymentRecord('p1', 'o1', 40000),
    ]);
    const beforePayments = await paymentSnapshot(ctx.store);
    const before = await ctx.read();
    const advanced = await applyOrder117(ctx.props, before, { kind: 'prepare' });
    const receipt = crearReciboAvance118(before, 'prepare', advanced);
    expect(receipt).not.toBeNull();
    expect(advanced.order.state).toBe('en_produccion');

    const undone = await applyOrder117(ctx.props, advanced, {
      kind: 'correct', reason: 'Se deshizo el avance por gesto', receipt: receipt!,
    });
    expect(undone.order.state).toBe('confirmado');
    expect(undone.order.stateHistory.map((entry) => entry.to)).toEqual(['en_produccion', 'confirmado']);
    expect(undone.order.stateHistory.at(-1)?.reason).toBe('Se deshizo el avance por gesto');
    expect(await paymentSnapshot(ctx.store)).toBe(beforePayments);
  });

  it('rechaza un deshacer obsoleto tras un pago intermedio de otro contexto sin revertir ni tocar pagos', async () => {
    const ctxA = await context([rec('order', 'o1', orderFields())]);
    const before = await ctxA.read();
    const advanced = await applyOrder117(ctxA.props, before, { kind: 'prepare' });
    const receipt = crearReciboAvance118(before, 'prepare', advanced)!;
    expect(receipt).not.toBeNull();

    // Contexto B (otra cuenta/escritor) anota un pago: el estado sigue en_produccion; el saldo y pagos cambian.
    const beforeB = await ctxA.read();
    await applyOrder117(ctxA.props, beforeB, {
      kind: 'pay', cents: 10000, method: 'efectivo', at: NOW, receiver: 'Ana Ficticia',
    });
    const afterB = await ctxA.read();
    expect(afterB.order.state).toBe('en_produccion');
    const paymentsAfterB = await paymentSnapshot(ctxA.store);

    // Contexto A refrescó su fila (incluye el pago nuevo), pero su recibo sigue siendo del avance original.
    await expect(applyOrder117(ctxA.props, afterB, {
      kind: 'correct', reason: 'Se deshizo el avance por gesto', receipt,
    })).rejects.toThrow(ADVANCE_CHANGED_118);

    const final = await ctxA.read();
    expect(final.order.state).toBe('en_produccion');
    expect(final.order.stateHistory).toHaveLength(1);
    expect(await paymentSnapshot(ctxA.store)).toBe(paymentsAfterB);
  });

  it('rechaza si otro contexto avanzó el estado (listo) y no revierte ni duplica historial', async () => {
    const ctx = await context([rec('order', 'o1', orderFields())]);
    const before = await ctx.read();
    const advanced = await applyOrder117(ctx.props, before, { kind: 'prepare' });
    const receipt = crearReciboAvance118(before, 'prepare', advanced)!;
    const afterAdvance = await ctx.read();
    const ready = await applyOrder117(ctx.props, afterAdvance, { kind: 'ready' });
    expect(ready.order.state).toBe('listo');
    const historyBefore = JSON.stringify(ready.order.stateHistory);

    await expect(applyOrder117(ctx.props, ready, {
      kind: 'correct', reason: 'Se deshizo el avance por gesto', receipt,
    })).rejects.toThrow(ADVANCE_CHANGED_118);

    const final = await ctx.read();
    expect(final.order.state).toBe('listo');
    expect(JSON.stringify(final.order.stateHistory)).toBe(historyBefore);
  });

  it('no ofrece recibo si la lectura fue optimista o la transición no coincide', async () => {
    const ctx = await context([rec('order', 'o1', orderFields())]);
    const before = await ctx.read();
    const advanced = await applyOrder117(ctx.props, before, { kind: 'prepare' });
    expect(crearReciboAvance118(before, 'prepare', { ...advanced, reloading: true })).toBeNull();
    expect(crearReciboAvance118(before, 'ready', advanced)).toBeNull();
  });

  it('CAS atómico: el callback del motor vuelve a comprobar el recibo y rechaza una revisión ajena', async () => {
    const ctx = await context([rec('order', 'o1', orderFields())]);
    const before = await ctx.read();
    const advanced = await applyOrder117(ctx.props, before, { kind: 'prepare' });
    const receipt = crearReciboAvance118(before, 'prepare', advanced)!;
    const current = await ctx.deps.store.getRecord('order', 'o1');
    expect(current).not.toBeNull();
    let checked = false;
    const engine = {
      ...ctx.deps.engine,
      update: async (
        _entity: unknown,
        _id: unknown,
        _patch: unknown,
        checkCurrent?: (existing: typeof current, pending?: string | null) => void,
      ) => {
        checked = true;
        // Otro contexto cambió el registro justo antes del CAS atómico.
        checkCurrent?.({
          ...current!,
          fields: { ...current!.fields, description: 'Ramo cambiado por otra sesión' },
        }, null);
        throw new Error('no debe guardar');
      },
    };
    const { moveOrder } = await import('./state');
    await expect(moveOrder(
      { ...ctx.deps, engine: engine as unknown as typeof ctx.deps.engine },
      advanced.order,
      'confirmado',
      { reason: 'Se deshizo el avance por gesto', undoReceipt: receipt },
    )).rejects.toThrow(ADVANCE_CHANGED_118);
    expect(checked).toBe(true);
  });
});
