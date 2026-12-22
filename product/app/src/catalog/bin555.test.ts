// Papelera del taller (#555). Datos ficticios: el repositorio es público (D-060).
import { describe, expect, it } from 'vitest';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { META, SyncEngine } from '../../../shared/src/protocol/engine';
import type { LocalRecord, PendingOp } from '../../../shared/src/protocol/store';
import { ORDERS_CAPABILITY, type Fields, type Operation, type OpResult, type RemoteRecord } from '../../../shared/src/protocol/types';
import { localDate } from '../../../shared/src/domain/quote';
import { UnlinkedTransport } from '../sync/http-transport';
import { saveClient } from '../quote/repository';
import { readQuotes } from '../quote/repository';
import { saveMaterial117 } from './materials117';
import { loadCatalog, type CatalogDeps, type MaterialInput } from './repository';
import { readOrders } from '../order/repository';
import {
  MERGED_MATERIAL_NOTICE555, bouquetsLosingPrice555, isMergedMaterialBinEntry555, isPresentationBinEntry555,
  moveToBin555, pendingStatus555, presentationBinName555, REACTIVATION_CHANGED_555, reactivateOrder555,
  reactivateState555, readBin555, restoreFromBin555, restorePresentationEntry555, restorePresentationFromBin555,
  restoreState555, stateWaitsFor555, viewBin555, withPendingEntries555,
} from './bin555';
import type { Model } from '../../../shared/src/domain/catalog';
import { paymentSummary, readPayments } from '../order/payments';

const NOW = '2026-11-29T05:00:00.000Z';

async function deps(store: MemoryRecordStore = new MemoryRecordStore()): Promise<CatalogDeps> {
  await store.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY });
  let n = 0;
  const newId = () => `id-${++n}`;
  return { store, engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId), author: 'uid-ficticio', now: () => NOW, newId };
}

async function linkedDeps(pushResults: (ops: Operation[]) => OpResult[]): Promise<CatalogDeps> {
  const store = new MemoryRecordStore();
  await store.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY, [META.epoch]: 'e1' });
  let n = 0;
  const newId = () => `id-${++n}`;
  const transport = {
    push: async (request: { ops: Operation[] }) => ({ status: 200 as const, body: { epoch: 'e1', results: pushResults(request.ops) } }),
    pull: async () => ({
      status: 200 as const,
      body: { epoch: 'e1', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0, capabilities: [ORDERS_CAPABILITY] },
    }),
  };
  return {
    store,
    engine: new SyncEngine(store, transport, { deviceId: 'linked-fixture', deviceCode: 'A1' }, newId),
    author: 'uid-ficticio', now: () => NOW, newId,
  };
}

const remoteOrder = (local: LocalRecord, patch: Fields, revision = local.revision + 1): OpResult['record'] => ({
  entity: 'order', id: local.id, revision, lastOpId: 'op-server', updatedBy: 'A1', seq: local.seq + 1, deleted: false,
  fields: { ...local.fields, ...patch },
});

const supply = (patch: Partial<MaterialInput> = {}): MaterialInput => ({ name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 25000, unitsPerPackage: 10, seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true, ...patch });

async function newSupply(d: CatalogDeps, name: string): Promise<string> {
  await saveMaterial117(d, () => true, null, supply({ name }));
  const found = (await loadCatalog(d.store)).materials.find((entry) => entry.name === name);
  if (!found) throw new Error('Insumo de prueba no encontrado');
  return found.id;
}

async function newClient(d: CatalogDeps, name: string, phone = ''): Promise<string> {
  const result = await saveClient(d, null, { name, phone, channel: phone === '' ? 'visita' : 'whatsapp', notes: '' });
  if (result.status !== 'saved') throw new Error('Cliente de prueba no guardado');
  return result.id;
}

const record = (entity: LocalRecord['entity'], id: string, fields: Fields): LocalRecord =>
  ({ entity, id, revision: 3, lastOpId: null, updatedBy: 'D9', seq: 3, deleted: false, fields });

function cancelledOrder(id: string, patch: Fields = {}): LocalRecord {
  const totalCents = typeof patch.totalCents === 'number' ? patch.totalCents : 500;
  const shippingCents = typeof patch.shippingCents === 'number' ? patch.shippingCents : 0;
  const itemsCents = typeof patch.itemsCents === 'number' ? patch.itemsCents : totalCents - shippingCents;
  const lines = JSON.stringify([{ type: 'ajuste', label: 'Envoltura ficticia', amountCents: itemsCents, applyFactor: false }]);
  return record('order', id, {
    createdBy: 'uid-ficticio', createdAt: '2026-11-20T18:00:00Z', quoteId: 'q-1', folio: 'D3-0007', origin: 'propio',
    description: 'Ramo ficticio', lines, itemsCents, shippingCents, totalCents, modality: 'recoleccion',
    deliveryDate: '2026-12-01', recipientName: 'Alma Ficticia',
    state: 'cancelado', cancelledAt: '2026-11-21T18:00:00Z', cancelOutcome: 'reembolso',
    stateHistory: JSON.stringify([
      { from: 'pendiente_anticipo', to: 'confirmado', at: '2026-11-20T18:10:00Z', by: 'uid-ficticio' },
      { from: 'confirmado', to: 'cancelado', at: '2026-11-21T18:00:00Z', by: 'uid-ficticio' },
    ]),
    ...patch,
  });
}

describe('papelera (#555)', () => {
  it('mover saca el insumo de las listas activas y Deshacer lo devuelve', async () => {
    const d = await deps();
    const id = await newSupply(d, 'Rosa ficticia');
    const moveOp = await moveToBin555(d, () => true, 'material', id);
    const moved = (await loadCatalog(d.store)).materials.find((entry) => entry.id === id);
    expect(moved).toMatchObject({ active: false, binnedAt117: NOW });
    expect(readBin555(await d.store.listRecords())).toMatchObject([{ kind: 'material', id, name: 'Rosa ficticia' }]);
    expect((await d.store.listPending()).at(-1)?.op).toMatchObject({ opId: moveOp, fields: { binnedAt117: NOW } });
    expect(await restoreFromBin555(d, () => true, 'material', id, moveOp)).toMatchObject({ status: 'pending' });
    // Deshacer names the move as its predecessor (m4).
    expect((await d.store.listPending()).at(-1)?.op).toMatchObject({ prevOpId: moveOp, fields: { binnedAt117: null } });
    expect((await loadCatalog(d.store)).materials.find((entry) => entry.id === id)).toMatchObject({ active: true });
    expect(readBin555(await d.store.listRecords())).toEqual([]);
  });

  it('recuperar queda pendiente hasta el acuse y confirma con el registro canónico activo', async () => {
    const d = await deps();
    const id = await newSupply(d, 'Rosa ficticia');
    await moveToBin555(d, () => true, 'material', id);
    const result = await restoreFromBin555(d, () => true, 'material', id);
    expect(result).toMatchObject({ status: 'pending' });
    if (result.status !== 'pending') throw new Error('La recuperación debía quedar pendiente');
    const pending = (await d.store.listPending()).find((entry) => entry.op.opId === result.opId)!;
    expect(pending.op).toMatchObject({ opId: result.opId, entity: 'material', entityId: id, fields: { binnedAt117: null } });
    const track = { opId: result.opId, kind: 'material' as const, id };
    const records = await d.store.listRecords();
    expect(restoreState555(records, await d.store.listPending(), await d.store.listFailed(), await d.store.listConflicts(), track))
      .toEqual({ status: 'pending', opId: result.opId });
    // Sin cuenta no hay servidor que acuse: el estado local ya es la verdad.
    expect(restoreState555(records, await d.store.listPending(), await d.store.listFailed(), await d.store.listConflicts(), { ...track, local: true }))
      .toEqual({ status: 'restored' });
    const active = records.find((entry) => entry.entity === 'material' && entry.id === id)!;
    const otherOpIds = (await d.store.listPending())
      .filter((entry) => entry.op.opId !== result.opId)
      .map((entry) => entry.op.opId);
    expect(otherOpIds.length).toBeGreaterThan(0);
    await d.store.applyPushResults({
      removeOpIds: [result.opId],
      records: [{ ...active, revision: active.revision + 1, seq: active.seq + 1 }],
      conflicts: [],
      failed: [],
    });
    const remainingOpIds = (await d.store.listPending()).map((entry) => entry.op.opId);
    expect(remainingOpIds).not.toContain(result.opId);
    expect(remainingOpIds).toEqual(otherOpIds);
    expect(restoreState555(await d.store.listRecords(), await d.store.listPending(), await d.store.listFailed(), await d.store.listConflicts(), track))
      .toEqual({ status: 'restored' });
  });

  it('si el servidor rechaza duplicate_active después de encolar, la copia sigue en la papelera y se informa el duplicado', async () => {
    const d = await deps();
    const binned = await newClient(d, 'Clienta Ficticia', '3510000001');
    await moveToBin555(d, () => true, 'client', binned);
    const result = await restoreFromBin555(d, () => true, 'client', binned);
    if (result.status !== 'pending') throw new Error('La recuperación debía quedar pendiente');
    const pending = (await d.store.listPending()).find((entry) => entry.op.opId === result.opId)!;
    const local = (await d.store.listRecords()).find((entry) => entry.entity === 'client' && entry.id === binned)!;
    const canonical = { ...local, revision: local.revision + 1, fields: { ...local.fields, binnedAt117: NOW } };
    await d.store.applyPullPage([
      record('client', 'c-copy', { createdBy: 'u', createdAt: NOW, name: 'Copia Ficticia', phone: '3510000001', channel: 'whatsapp' }),
    ], {});
    await d.store.applyPushResults({
      removeOpIds: [],
      records: [canonical],
      conflicts: [],
      failed: [{ localSeq: pending.localSeq, op: pending.op, reason: 'duplicate_active', record: canonical }],
    });
    const track = { opId: result.opId, kind: 'client' as const, id: binned };
    const records = await d.store.listRecords();
    expect(readBin555(records)).toMatchObject([{ kind: 'client', id: binned, name: 'Clienta Ficticia' }]);
    expect(restoreState555(records, await d.store.listPending(), await d.store.listFailed(), await d.store.listConflicts(), track))
      .toEqual({ status: 'duplicate', name: 'Copia Ficticia' });
    expect(restoreState555([], [], [], [{ opId: result.opId, op: pending.op, current: canonical }], track))
      .toEqual({ status: 'rejected', reason: 'conflict' });
    expect(restoreState555([], [], [{ localSeq: 1, op: pending.op, reason: 'forbidden', record: null }], [], track))
      .toEqual({ status: 'rejected', reason: 'forbidden' });
    expect(restoreState555([canonical], [], [], [], track)).toEqual({ status: 'rejected', reason: 'discarded' });
  });

  it('no escribe nada con la sesión cambiada', async () => {
    const d = await deps();
    const id = await newSupply(d, 'Rosa ficticia');
    await expect(moveToBin555(d, () => false, 'material', id)).rejects.toThrow('La sesión cambió');
    expect(readBin555(await d.store.listRecords())).toEqual([]);
  });

  it('no recupera una clienta con el mismo teléfono que otra activa', async () => {
    const d = await deps();
    const binned = await newClient(d, 'Clienta Ficticia', '3510000001');
    await moveToBin555(d, () => true, 'client', binned);
    await newClient(d, 'Copia Ficticia', '3510000001');
    expect(await restoreFromBin555(d, () => true, 'client', binned)).toEqual({ status: 'duplicate', name: 'Copia Ficticia' });
    expect(readBin555(await d.store.listRecords())).toHaveLength(1);
  });

  it('una clienta en la papelera sigue legible para sus pedidos y cotizaciones', async () => {
    const d = await deps();
    const id = await newClient(d, 'Clienta Ficticia');
    await moveToBin555(d, () => true, 'client', id);
    const book = readQuotes(await d.store.listRecords());
    expect(book.clients.find((client) => client.id === id)).toMatchObject({ name: 'Clienta Ficticia', binnedAt117: NOW });
  });

  it('busca por nombre o folio sin acentos ni mayúsculas y da cada vacío', async () => {
    const entries = readBin555([
      cancelledOrder('o-1'),
      record('client', 'c-1', { createdBy: 'u', createdAt: NOW, name: 'Inés Ficticia', channel: 'whatsapp', binnedAt117: NOW }),
    ]);
    expect(viewBin555([], 'all', '')).toEqual({ rows: [], empty: 'bin' });
    expect(viewBin555(entries, 'model', '').empty).toBe('kind');
    expect(viewBin555(entries, 'all', 'ines').rows.map((entry) => entry.id)).toEqual(['c-1']);
    expect(viewBin555(entries, 'all', 'd3-0007').rows.map((entry) => entry.id)).toEqual(['o-1']);
    expect(viewBin555(entries, 'order', 'ALMA').rows.map((entry) => entry.id)).toEqual(['o-1']);
    expect(viewBin555(entries, 'all', 'nadie').empty).toBe('search');
  });

  it('conserva la entrada pública pendiente sin duplicar la fila que el puerto todavía devuelve', () => {
    const entries = readBin555([
      cancelledOrder('o-1'),
      record('client', 'c-1', { createdBy: 'u', createdAt: NOW, name: 'Inés Ficticia', channel: 'whatsapp', binnedAt117: NOW }),
    ]);
    const client = entries.find((entry) => entry.id === 'c-1')!;
    const order = entries.find((entry) => entry.id === 'o-1')!;
    const track = { action: 'restore' as const, track: { opId: 'op-1', kind: 'client' as const, id: 'c-1' }, name: 'Inés Ficticia', entry: client };
    expect(withPendingEntries555(entries, [track])).toEqual(entries);
    expect(withPendingEntries555([order], [track])).toEqual([order, client]);
    expect(withPendingEntries555([], [], [{ action: 'reactivate', entry: order }])).toEqual([order]);
  });

  it('reactiva un pedido cancelado con crédito al estado que dejó, con un paso más en su historial', async () => {
    const d = await deps();
    await d.store.applyPullPage([cancelledOrder('o-1', { cancelOutcome: 'credito' })], {});
    const [entry] = readBin555(await d.store.listRecords());
    if (!entry) throw new Error('La papelera de prueba no devolvió la entrada del pedido a reactivar con crédito.');
    expect(entry).toMatchObject({ kind: 'order', returnsTo: 'confirmado', outcome: 'credito', advanceAgain: false, retired: false });
    const result = await reactivateOrder555(d, () => true, 'o-1');
    expect(result).toMatchObject({ status: 'pending', returnsTo: 'confirmado' });
    if (result.status !== 'pending') throw new Error('La reactivación debía quedar pendiente de acuse');
    const pendingOp = (await d.store.listPending()).at(-1)?.op;
    expect(pendingOp).toMatchObject({ opId: result.opId, entity: 'order', kind: 'update', baseRevision: 3, prevOpId: null });
    expect(pendingOp?.reactivateRefund117).toBeUndefined();
    const order = await d.store.getRecord('order', 'o-1');
    expect(order?.fields.state).toBe('confirmado');
    expect(JSON.parse(String(order?.fields.stateHistory)).at(-1)).toEqual({ from: 'cancelado', to: 'confirmado', at: NOW, by: 'uid-ficticio' });
    expect(validateRecord('order', order!.fields)).toBeNull();
    expect(readBin555(await d.store.listRecords())).toEqual([]);
  });

  it('con reembolso vuelve a «Falta anticipo» para cobrar el anticipo otra vez (M2)', async () => {
    const d = await deps();
    await d.store.applyPullPage([cancelledOrder('o-1')], {});
    expect(readBin555(await d.store.listRecords())).toMatchObject([{ returnsTo: 'pendiente_anticipo', outcome: 'reembolso', advanceAgain: true }]);
    const result = await reactivateOrder555(d, () => true, 'o-1');
    expect(result).toMatchObject({ status: 'pending', returnsTo: 'pendiente_anticipo' });
    const pending = await d.store.listPending();
    expect(pending).toHaveLength(1);
    expect(pending[0]?.op.reactivateRefund117).toEqual({
      confirmedCents: 0,
      reversals: [],
      effectiveDate: localDate(new Date(NOW)),
    });
    const order = await d.store.getRecord('order', 'o-1');
    expect(order?.fields.state).toBe('pendiente_anticipo');
    expect(validateRecord('order', order!.fields)).toBeNull();
  });

  it('confirma Agenda solo con el acuse canónico de la operación de reactivación', async () => {
    const d = await deps();
    await d.store.applyPullPage([cancelledOrder('o-1', { cancelOutcome: 'credito' })], {});
    const result = await reactivateOrder555(d, () => true, 'o-1');
    if (result.status !== 'pending') throw new Error('La reactivación debía quedar pendiente de acuse');
    const track = { opId: result.opId, kind: 'order' as const, id: 'o-1', returnsTo: result.returnsTo };
    const pending = await d.store.listPending();
    const records = await d.store.listRecords();
    const failed = await d.store.listFailed();
    const conflicts = await d.store.listConflicts();
    // Aunque la escritura local ya cambió el estado del pedido, sin acuse sigue pendiente.
    expect(reactivateState555(records, pending, failed, conflicts, track)).toEqual({ status: 'pending', opId: result.opId });
    expect(reactivateState555(records, pending, failed, conflicts, { ...track, local: true })).toEqual({ status: 'reactivated' });
    const order = records.find((entry) => entry.entity === 'order' && entry.id === 'o-1')!;
    expect(reactivateState555(records, [], failed, conflicts, track)).toEqual({ status: 'reactivated' });
    expect(reactivateState555(records, [], [{ localSeq: 1, op: { ...pending.at(-1)!.op }, reason: 'refund_reversal_required', record: null }], [], track))
      .toEqual({ status: 'rejected', reason: 'refund_reversal_required' });
    expect(reactivateState555(records, [], [], [{ opId: result.opId, op: pending.at(-1)!.op, current: order }], track))
      .toEqual({ status: 'rejected', reason: 'conflict' });
    expect(reactivateState555([{ ...order, fields: { ...order.fields, state: 'cancelado' } }], [], [], [], track))
      .toEqual({ status: 'rejected', reason: 'discarded' });
    expect(reactivateState555([], [], [], [], track)).toEqual({ status: 'rejected', reason: 'gone' });
  });

  it('con reembolso encola una sola operación atómica con el snapshot confirmado y aplica sus reversas solo con el acuse (M2)', async () => {
    const base = cancelledOrder('o-1', { totalCents: 50000 });
    const payment = (id: string, amountCents: number, patch: Fields = {}) => record('payment', id, {
      orderId: 'o-1', amountCents, method: 'efectivo', effectiveDate: '2026-11-20', createdAt: '2026-11-20T18:00:00Z', createdBy: 'uid-ficticio', ...patch,
    });
    const originals = [payment('p-1', 30000), payment('p-2', 10000)];
    let pushed: Operation[] = [];
    const d = await linkedDeps((ops) => {
      pushed = [...pushed, ...ops];
      return ops.map((op): OpResult => {
        if (op.entity !== 'order') return { opId: op.opId, status: 'applied', record: null };
        const payload = op.reactivateRefund117;
        if (!payload) throw new Error('La reactivación atómica debía llevar su snapshot de reembolso.');
        const related: RemoteRecord[] = payload.reversals.map((reversal, index) => {
          const original = originals.find((entry) => entry.id === reversal.paymentId);
          if (!original) throw new Error('Pago original de prueba no encontrado.');
          const method = original.fields.method;
          if (typeof method !== 'string') throw new Error('Pago original de prueba sin método.');
          return {
            entity: 'payment', id: reversal.reversalId, revision: 1, lastOpId: op.opId, updatedBy: 'A1',
            seq: base.seq + 2 + index, deleted: false,
            fields: {
              orderId: 'o-1', amountCents: -Number(original.fields.amountCents), method,
              effectiveDate: payload.effectiveDate, reverses: reversal.paymentId, note: 'Reembolso al cancelar',
              createdAt: NOW, createdBy: 'uid-ficticio',
            },
          };
        });
        return { opId: op.opId, status: 'applied', record: remoteOrder(base, op.fields), related };
      });
    });
    await d.store.applyPullPage([
      base,
      ...originals,
      payment('p-2r', -10000, { reverses: 'p-2' }),
    ], { [META.epoch]: 'e1' });
    const [entry] = readBin555(await d.store.listRecords());
    if (!entry) throw new Error('La papelera de prueba no devolvió la entrada del pedido con reembolso.');
    expect(entry).toMatchObject({
      outcome: 'reembolso', refundCents: 30000, refundReceipts: [{ id: 'p-1', amountCents: 30000 }], revision: 3, state: 'cancelado',
    });
    const result = await reactivateOrder555(d, () => true, entry);
    expect(result).toMatchObject({ status: 'pending', returnsTo: 'pendiente_anticipo' });
    if (result.status !== 'pending') throw new Error('La reactivación debía quedar pendiente de acuse');
    const pending = await d.store.listPending();
    expect(pending).toHaveLength(1);
    const op = pending[0]?.op;
    if (!op) throw new Error('La reactivación pendiente no tenía operación.');
    expect(op).toMatchObject({
      opId: result.opId, entity: 'order', entityId: 'o-1', kind: 'update',
      baseRevision: 3, prevOpId: null,
    });
    expect(op.fields).toEqual({
      state: 'pendiente_anticipo',
      stateHistory: JSON.stringify([
        { from: 'pendiente_anticipo', to: 'confirmado', at: '2026-11-20T18:10:00Z', by: 'uid-ficticio' },
        { from: 'confirmado', to: 'cancelado', at: '2026-11-21T18:00:00Z', by: 'uid-ficticio' },
        { from: 'cancelado', to: 'pendiente_anticipo', at: NOW, by: 'uid-ficticio' },
      ]),
    });
    expect(op.reactivateRefund117).toEqual({
      confirmedCents: 30000,
      reversals: [{ paymentId: 'p-1', reversalId: 'id-1' }],
      effectiveDate: localDate(new Date(NOW)),
    });
    expect(Object.keys(op.reactivateRefund117 ?? {}).sort()).toEqual(['confirmedCents', 'effectiveDate', 'reversals']);
    expect(await d.store.getRecord('order', 'o-1')).toMatchObject({
      revision: 3,
      fields: { state: 'cancelado', cancelOutcome: 'reembolso' },
    });
    // Antes del acuse no hay ningún asiento de reversa local.
    expect(await d.store.getRecord('payment', 'id-1')).toBeNull();
    expect(readPayments(await d.store.listRecords()).filter((item) => item.reverses === 'p-1')).toEqual([]);
    expect(pushed).toEqual([]);

    await expect(d.engine.sync()).resolves.toMatchObject({ state: 'synced', pushed: 1, conflicts: 0, failed: 0 });
    expect(pushed).toHaveLength(1);
    expect(pushed[0]).toMatchObject({
      opId: result.opId,
      baseRevision: 3,
      prevOpId: null,
      reactivateRefund117: {
        confirmedCents: 30000,
        reversals: [{ paymentId: 'p-1', reversalId: 'id-1' }],
        effectiveDate: localDate(new Date(NOW)),
      },
    });
    expect(await d.store.listPending()).toEqual([]);
    const after = await d.store.getRecord('order', 'o-1');
    expect(after?.fields.state).toBe('pendiente_anticipo');
    expect(after?.revision).toBe(4);
    expect(await d.store.getRecord('payment', 'id-1')).toMatchObject({
      entity: 'payment', id: 'id-1', revision: 1, lastOpId: result.opId, deleted: false,
      fields: {
        orderId: 'o-1', amountCents: -30000, method: 'efectivo', effectiveDate: localDate(new Date(NOW)),
        reverses: 'p-1', note: 'Reembolso al cancelar', createdAt: NOW, createdBy: 'uid-ficticio',
      },
    });
    const payments = readPayments(await d.store.listRecords()).filter((item) => item.orderId === 'o-1');
    expect(payments.filter((item) => item.reverses === 'p-2')).toHaveLength(1);
    expect(paymentSummary(50000, payments).paid).toBe(0n);
    expect(readBin555(await d.store.listRecords())).toEqual([]);
  });

  it('si el servidor rechaza la reactivación con reembolso no deja ninguna reversa local', async () => {
    const base = cancelledOrder('o-1', { totalCents: 50000 });
    const original = record('payment', 'p-1', {
      orderId: 'o-1', amountCents: 30000, method: 'efectivo', effectiveDate: '2026-11-20', createdAt: '2026-11-20T18:00:00Z', createdBy: 'uid-ficticio',
    });
    const d = await linkedDeps((ops) => ops.map((op): OpResult => (
      op.entity === 'order'
        ? { opId: op.opId, status: 'invalid', reason: 'forbidden', record: remoteOrder(base, {}, base.revision) }
        : { opId: op.opId, status: 'applied', record: null }
    )));
    await d.store.applyPullPage([base, original], { [META.epoch]: 'e1' });
    const [entry] = readBin555(await d.store.listRecords());
    if (!entry) throw new Error('La papelera de prueba no devolvió la entrada del pedido rechazado.');
    const result = await reactivateOrder555(d, () => true, entry);
    expect(result).toMatchObject({ status: 'pending', returnsTo: 'pendiente_anticipo' });
    if (result.status !== 'pending') throw new Error('La reactivación debía quedar pendiente de acuse');
    const pending = await d.store.listPending();
    expect(pending).toHaveLength(1);
    const op = pending[0]?.op;
    if (!op) throw new Error('La reactivación pendiente no tenía operación.');
    expect(op).toMatchObject({ baseRevision: 3, prevOpId: null });
    expect(op.reactivateRefund117).toEqual({
      confirmedCents: 30000,
      reversals: [{ paymentId: 'p-1', reversalId: 'id-1' }],
      effectiveDate: localDate(new Date(NOW)),
    });
    expect(await d.store.getRecord('payment', 'id-1')).toBeNull();

    await expect(d.engine.sync()).resolves.toMatchObject({ state: 'synced', failed: 1, pushed: 0 });
    expect(await d.store.listPending()).toEqual([]);
    expect(await d.store.getRecord('payment', 'id-1')).toBeNull();
    expect(readPayments(await d.store.listRecords()).filter((item) => item.reverses === 'p-1')).toEqual([]);
    expect(await d.store.getRecord('order', 'o-1')).toMatchObject({
      revision: 3,
      fields: { state: 'cancelado', cancelOutcome: 'reembolso' },
    });
    expect(readBin555(await d.store.listRecords())).toMatchObject([{ id: 'o-1', returnsTo: 'pendiente_anticipo' }]);
    const failed = await d.store.listFailed();
    expect(failed).toHaveLength(1);
    expect(reactivateState555(
      await d.store.listRecords(), await d.store.listPending(), failed, await d.store.listConflicts(),
      { opId: result.opId, kind: 'order', id: 'o-1', returnsTo: result.returnsTo },
    )).toEqual({ status: 'rejected', reason: 'forbidden' });
  });

  it('con crédito conserva el camino anterior: una orden sin payload de reembolso y ninguna reversa', async () => {
    const d = await deps();
    await d.store.applyPullPage([cancelledOrder('o-1', { cancelOutcome: 'credito' }), record('payment', 'p-1', {
      orderId: 'o-1', amountCents: 300, method: 'efectivo', effectiveDate: '2026-11-20', createdAt: '2026-11-20T18:00:00Z', createdBy: 'uid-ficticio',
    })], {});
    expect(readBin555(await d.store.listRecords())).toMatchObject([{ refundCents: 0 }]);
    await reactivateOrder555(d, () => true, 'o-1');
    const pending = await d.store.listPending();
    expect(pending.map((entry) => entry.op.entity)).toEqual(['order']);
    expect(pending[0]?.op.reactivateRefund117).toBeUndefined();
    expect(readPayments(await d.store.listRecords()).filter((entry) => entry.reverses != null)).toEqual([]);
  });

  it('cuenta solo los ramos que usan el insumo como propio, no como alternativa (m4, vuelta 3)', () => {
    const line = (materialId: string, alternatives: string[] = []) => ({ materialId, measure: 'unidad' as const, qty: '1', alternatives });
    const model = (name: string, patch: Partial<Model>): Model => ({ id: name, name, recipe: [], variants: [], active: true, ...patch });
    const models = [
      model('Luna', { recipe: [line('rosa')] }),
      model('Sol', { recipe: [line('tulipan', ['rosa'])] }),
      model('Mar', { variants: [{ id: 'v', label: 'Grande', multiplier: '1.5', recipe117: [line('rosa')] }] }),
      model('Brisa', { recipe: [line('rosa')], active: false }),
    ];
    expect(bouquetsLosingPrice555(models, 'rosa')).toEqual(['Luna', 'Mar']);
  });

  it('un pedido con los datos de entrega retirados no se reactiva', async () => {
    const d = await deps();
    await d.store.applyPullPage([cancelledOrder('o-1', { anonymizedAt: NOW, recipientName: null })], {});
    expect(readBin555(await d.store.listRecords())).toMatchObject([{ retired: true, returnsTo: null }]);
    await expect(reactivateOrder555(d, () => true, 'o-1')).rejects.toThrow('Se retiraron los datos de entrega por privacidad.');
  });

  it('Agenda sigue cancelada antes del acuse, se reactiva con el acuse y sigue cancelada si rechazan', async () => {
    const base = cancelledOrder('o-1', { cancelOutcome: 'credito' });
    const d = await linkedDeps((ops) => ops.map((op) => {
      if (op.entity !== 'order') return { opId: op.opId, status: 'applied' as const, record: null };
      return { opId: op.opId, status: 'applied' as const, record: remoteOrder(base, op.fields) };
    }));
    await d.store.applyPullPage([base], { [META.epoch]: 'e1' });
    const [entry] = readBin555(await d.store.listRecords());
    if (!entry) throw new Error('La papelera de prueba no devolvió la entrada del pedido a reactivar.');
    const result = await reactivateOrder555(d, () => true, entry);
    if (result.status !== 'pending') throw new Error('La reactivación debía quedar pendiente de acuse');
    const before = await d.store.getRecord('order', 'o-1');
    expect(before?.fields.state).toBe('cancelado');
    expect(JSON.parse(String(before?.fields.stateHistory))).toHaveLength(2);
    expect(readOrders(await d.store.listRecords(), await d.store.listPending()).orders[0]).toMatchObject({ state: 'cancelado', pending: true });
    expect(readBin555(await d.store.listRecords())).toHaveLength(1);

    await d.engine.sync();
    const after = await d.store.getRecord('order', 'o-1');
    expect(after?.fields.state).toBe('confirmado');
    expect(JSON.parse(String(after?.fields.stateHistory)).at(-1)).toEqual({ from: 'cancelado', to: 'confirmado', at: NOW, by: 'uid-ficticio' });
    expect(readOrders(await d.store.listRecords(), await d.store.listPending()).orders[0]).toMatchObject({ state: 'confirmado', pending: false });
    expect(readBin555(await d.store.listRecords())).toEqual([]);

    const second = await linkedDeps((ops) => ops.map((op) => (
      op.entity !== 'order'
        ? { opId: op.opId, status: 'applied' as const, record: null }
        : { opId: op.opId, status: 'invalid' as const, reason: 'forbidden', record: remoteOrder(base, {}, base.revision) }
    )));
    await second.store.applyPullPage([base], { [META.epoch]: 'e1' });
    const [entry2] = readBin555(await second.store.listRecords());
    if (!entry2) throw new Error('La papelera de prueba no devolvió la entrada del pedido rechazado por Agenda.');
    const pending2 = await reactivateOrder555(second, () => true, entry2);
    if (pending2.status !== 'pending') throw new Error('La reactivación debía quedar pendiente de acuse');
    await second.engine.sync();
    const rejected = await second.store.getRecord('order', 'o-1');
    expect(rejected?.fields.state).toBe('cancelado');
    expect(JSON.parse(String(rejected?.fields.stateHistory))).toHaveLength(2);
    expect(readOrders(await second.store.listRecords(), await second.store.listPending()).orders[0]).toMatchObject({ state: 'cancelado' });
    expect(readBin555(await second.store.listRecords())).toMatchObject([{ id: 'o-1', returnsTo: 'confirmado' }]);
    expect(reactivateState555(
      await second.store.listRecords(), await second.store.listPending(), await second.store.listFailed(), await second.store.listConflicts(),
      { opId: pending2.opId, kind: 'order', id: 'o-1', returnsTo: pending2.returnsTo },
    )).toEqual({ status: 'rejected', reason: 'forbidden' });
  });

  it('si entra un pago nuevo entre la hoja y confirmar, rechaza sin encolar reversas y muestra el monto nuevo', async () => {
    const d = await linkedDeps(() => []);
    const payment = (id: string, amountCents: number, seq: number) => ({
      ...record('payment', id, {
        orderId: 'o-1', amountCents, method: 'efectivo', effectiveDate: '2026-11-20', createdAt: '2026-11-20T18:00:00Z', createdBy: 'uid-ficticio',
      }),
      seq,
    });
    await d.store.applyPullPage([
      cancelledOrder('o-1', { totalCents: 50000 }),
      payment('p-1', 30000, 4),
    ], {});
    const [shown] = readBin555(await d.store.listRecords());
    if (!shown) throw new Error('La papelera de prueba no devolvió la entrada inicial del pedido con pagos.');
    expect(shown).toMatchObject({
      refundCents: 30000, refundReceipts: [{ id: 'p-1', amountCents: 30000 }], revision: 3, state: 'cancelado',
    });
    await d.store.applyPullPage([payment('p-2', 10000, 5)], {});
    await expect(reactivateOrder555(d, () => true, shown)).rejects.toMatchObject({
      name: 'ReactivationChanged555',
      message: REACTIVATION_CHANGED_555,
      entry: { refundCents: 40000, refundReceipts: [{ id: 'p-1', amountCents: 30000 }, { id: 'p-2', amountCents: 10000 }] },
    });
    expect(await d.store.listPending()).toEqual([]);
    expect(readPayments(await d.store.listRecords()).filter((entry) => entry.reverses != null || entry.replaces != null)).toEqual([]);
    const [fresh] = readBin555(await d.store.listRecords());
    if (!fresh) throw new Error('La papelera de prueba no devolvió la entrada actualizada del pedido con pagos.');
    expect(fresh.refundCents).toBe(40000);
    const result = await reactivateOrder555(d, () => true, fresh);
    expect(result).toMatchObject({ status: 'pending', returnsTo: 'pendiente_anticipo' });
    const pending = await d.store.listPending();
    expect(pending.map((entry) => `${entry.op.entity}:${entry.op.kind}`)).toEqual(['order:update']);
    const op = pending[0]?.op;
    if (!op) throw new Error('La reactivación pendiente no tenía operación.');
    expect(op).toMatchObject({ baseRevision: 3, prevOpId: null });
    expect(op.reactivateRefund117).toEqual({
      confirmedCents: 40000,
      reversals: [
        { paymentId: 'p-1', reversalId: 'id-1' },
        { paymentId: 'p-2', reversalId: 'id-2' },
      ],
      effectiveDate: localDate(new Date(NOW)),
    });
    // Ninguna reversa se escribe localmente antes del acuse.
    expect(await d.store.getRecord('payment', 'id-1')).toBeNull();
    expect(await d.store.getRecord('payment', 'id-2')).toBeNull();
    expect(readPayments(await d.store.listRecords()).filter((entry) => entry.reverses != null)).toEqual([]);
  });

  it('si cambia la revisión o el estado del pedido antes de confirmar, rechaza sin encolar nada', async () => {
    const d = await deps();
    await d.store.applyPullPage([cancelledOrder('o-1', { totalCents: 50000 })], {});
    const [shown] = readBin555(await d.store.listRecords());
    if (!shown) throw new Error('La papelera de prueba no devolvió la entrada del pedido antes de cambiar su revisión.');
    await d.store.applyPullPage([{ ...cancelledOrder('o-1', { totalCents: 50000 }), revision: 4 }], {});
    await expect(reactivateOrder555(d, () => true, shown)).rejects.toMatchObject({ name: 'ReactivationChanged555' });
    expect(await d.store.listPending()).toEqual([]);
    expect(await d.store.getRecord('payment', 'id-1')).toBeNull();
    expect(readPayments(await d.store.listRecords()).filter((entry) => entry.reverses != null)).toEqual([]);
    expect((await d.store.getRecord('order', 'o-1'))?.fields.state).toBe('cancelado');
  });

  it('invitado L0 con varios abonos reactiva y escribe sus reversas en una sola transacción local', async () => {
    const d = await deps();
    const base = cancelledOrder('o-1', { totalCents: 50000 });
    expect(validateRecord('order', base.fields)).toBeNull();
    const payment = (id: string, amountCents: number, method: string, patch: Fields = {}) => record('payment', id, {
      orderId: 'o-1', amountCents, method, effectiveDate: '2026-11-20', createdAt: '2026-11-20T18:00:00Z', createdBy: 'uid-ficticio', ...patch,
    });
    await d.store.applyPullPage([
      base,
      payment('p-1', 30000, 'efectivo'),
      payment('p-2', 10000, 'transferencia'),
      payment('p-3', 5000, 'tarjeta'),
      payment('p-3r', -5000, 'tarjeta', { reverses: 'p-3' }),
    ], {});
    const [entry] = readBin555(await d.store.listRecords());
    if (!entry) throw new Error('La papelera de prueba no devolvió la entrada del pedido con abonos.');
    expect(entry).toMatchObject({
      outcome: 'reembolso', refundCents: 40000, refundReceipts: [{ id: 'p-1', amountCents: 30000 }, { id: 'p-2', amountCents: 10000 }],
    });
    const result = await reactivateOrder555(d, () => true, entry);
    expect(result).toMatchObject({ status: 'pending', returnsTo: 'pendiente_anticipo' });
    if (result.status !== 'pending') throw new Error('La reactivación del invitado debía quedar pendiente.');

    const records = await d.store.listRecords();
    const order = records.find((item) => item.entity === 'order' && item.id === 'o-1');
    expect(order).toMatchObject({ revision: 3, seq: 3, fields: { state: 'pendiente_anticipo', cancelOutcome: 'reembolso' } });
    expect(validateRecord('order', order!.fields)).toBeNull();
    expect(JSON.parse(String(order?.fields.stateHistory)).at(-1)).toEqual({ from: 'cancelado', to: 'pendiente_anticipo', at: NOW, by: 'uid-ficticio' });
    expect(readBin555(records)).toEqual([]);

    const reversals = records.filter((item) => item.entity === 'payment' && item.fields.orderId === 'o-1'
      && typeof item.fields.reverses === 'string' && item.id.startsWith('id-'));
    expect(reversals).toHaveLength(2);
    const byOrigin = new Map(reversals.map((item) => [String(item.fields.reverses), item]));
    expect(byOrigin.get('p-1')).toMatchObject({
      id: 'id-1', revision: 0, lastOpId: null, updatedBy: 'L0', seq: 0, deleted: false,
      fields: {
        orderId: 'o-1', amountCents: -30000, method: 'efectivo', effectiveDate: localDate(new Date(NOW)),
        reverses: 'p-1', note: 'Reembolso al cancelar', createdAt: NOW, createdBy: 'uid-ficticio',
      },
    });
    expect(byOrigin.get('p-2')).toMatchObject({
      id: 'id-2', revision: 0, lastOpId: null, updatedBy: 'L0', seq: 0, deleted: false,
      fields: {
        orderId: 'o-1', amountCents: -10000, method: 'transferencia', effectiveDate: localDate(new Date(NOW)),
        reverses: 'p-2', note: 'Reembolso al cancelar', createdAt: NOW, createdBy: 'uid-ficticio',
      },
    });
    for (const item of reversals) {
      const original = records.find((entryRecord) => entryRecord.entity === 'payment' && entryRecord.id === item.fields.reverses)!;
      expect(validateRecord('payment', item.fields)).toBeNull();
      expect(item.fields.amountCents).toBe(-Number(original.fields.amountCents));
      expect(item.fields.method).toBe(original.fields.method);
    }
    expect(reversals.reduce((sum, item) => sum + Number(item.fields.amountCents), 0)).toBe(-40000);
    const payments = readPayments(records).filter((item) => item.orderId === 'o-1');
    expect(paymentSummary(50000, payments).paid).toBe(0n);

    const pending = await d.store.listPending();
    expect(pending.map(({ localSeq, op }) => `${localSeq}:${op.entity}:${op.kind}:${op.entityId}`)).toEqual([
      '1:payment:append:id-1',
      '2:payment:append:id-2',
      '3:order:update:o-1',
    ]);
    const orderOp = pending.at(-1)!.op;
    expect(orderOp).toMatchObject({ opId: result.opId, baseRevision: 3, prevOpId: null });
    expect(orderOp.reactivateRefund117).toEqual({
      confirmedCents: 40000,
      reversals: [{ paymentId: 'p-1', reversalId: 'id-1' }, { paymentId: 'p-2', reversalId: 'id-2' }],
      effectiveDate: localDate(new Date(NOW)),
    });
    expect(pending.slice(0, 2).map(({ op }) => op.fields)).toMatchObject([
      { orderId: 'o-1', amountCents: -30000, method: 'efectivo', reverses: 'p-1' },
      { orderId: 'o-1', amountCents: -10000, method: 'transferencia', reverses: 'p-2' },
    ]);
    expect(reactivateState555(records, pending, [], [], { opId: result.opId, kind: 'order', id: 'o-1', returnsTo: result.returnsTo, local: true }))
      .toEqual({ status: 'reactivated' });
  });

  it('invitado L0: si la transacción local se corta no deja pedido reactivado, reversas ni operaciones', async () => {
    const store = new MemoryRecordStore();
    const d = await deps(store);
    const base = cancelledOrder('o-1', { totalCents: 50000 });
    const original = record('payment', 'p-1', {
      orderId: 'o-1', amountCents: 30000, method: 'efectivo', effectiveDate: '2026-11-20', createdAt: '2026-11-20T18:00:00Z', createdBy: 'uid-ficticio',
    });
    await store.applyPullPage([base, original], {});
    const save = store.saveBatch117!.bind(store);
    let checks = 0;
    store.saveBatch117 = async (entries, meta, check) => {
      checks = 0;
      await save(entries, meta, () => {
        checks += 1;
        check();
        if (checks === 2) throw new Error('corte local');
      });
    };
    await expect(reactivateOrder555(d, () => true, 'o-1')).rejects.toThrow('corte local');
    expect(await store.listPending()).toEqual([]);
    expect(await store.getRecord('order', 'o-1')).toMatchObject({
      fields: { state: 'cancelado', cancelOutcome: 'reembolso' },
    });
    expect(JSON.parse(String((await store.getRecord('order', 'o-1'))?.fields.stateHistory))).toHaveLength(2);
    expect(await store.getRecord('payment', 'id-1')).toBeNull();
    expect(readPayments(await store.listRecords()).filter((item) => item.reverses === 'p-1')).toEqual([]);
    expect(readBin555(await store.listRecords())).toMatchObject([
      { id: 'o-1', outcome: 'reembolso', refundCents: 30000, refundReceipts: [{ id: 'p-1', amountCents: 30000 }] },
    ]);
  });

  it('al copiar el trabajo del invitado a una cuenta no vuelve a aplicar las reversas', async () => {
    const d = await deps();
    const base = cancelledOrder('o-1', { totalCents: 50000 });
    const payment = (id: string, amountCents: number, method: string) => record('payment', id, {
      orderId: 'o-1', amountCents, method, effectiveDate: '2026-11-20', createdAt: '2026-11-20T18:00:00Z', createdBy: 'uid-ficticio',
    });
    const originals = [payment('p-1', 30000, 'efectivo'), payment('p-2', 10000, 'transferencia')];
    await d.store.applyPullPage([base, ...originals], {});
    const [entry] = readBin555(await d.store.listRecords());
    if (!entry) throw new Error('La papelera de prueba no devolvió la entrada del pedido copiado.');
    const result = await reactivateOrder555(d, () => true, entry);
    if (result.status !== 'pending') throw new Error('La reactivación del invitado debía quedar pendiente.');

    const pushed: Operation[] = [];
    const transport = {
      push: async (request: { ops: Operation[] }) => {
        pushed.push(...request.ops);
        return {
          status: 200 as const,
          body: {
            epoch: '',
            results: request.ops.map((op): OpResult => {
              if (op.entity !== 'order') return { opId: op.opId, status: 'applied', record: null };
              const payload = op.reactivateRefund117;
              if (!payload) throw new Error('La operación copiada debía conservar el snapshot de reembolso.');
              const related: RemoteRecord[] = payload.reversals.map((reversal, index) => {
                const original = originals.find((item) => item.id === reversal.paymentId);
                if (!original) throw new Error('Pago original de prueba no encontrado.');
                const method = original.fields.method;
                if (typeof method !== 'string') throw new Error('Pago original de prueba sin método.');
                return {
                  entity: 'payment', id: reversal.reversalId, revision: 1, lastOpId: op.opId, updatedBy: 'A1',
                  seq: base.seq + 2 + index, deleted: false,
                  fields: {
                    orderId: 'o-1', amountCents: -Number(original.fields.amountCents), method,
                    effectiveDate: payload.effectiveDate, reverses: reversal.paymentId, note: 'Reembolso al cancelar',
                    createdAt: NOW, createdBy: 'uid-ficticio',
                  },
                };
              });
              return { opId: op.opId, status: 'applied', record: remoteOrder(base, op.fields), related };
            }),
          },
        };
      },
      pull: async () => ({
        status: 200 as const,
        body: { epoch: '', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0, capabilities: [ORDERS_CAPABILITY] },
      }),
    };
    const copied = new SyncEngine(d.store, transport, { deviceId: 'linked-copy', deviceCode: 'A1' }, (() => {
      let n = 100;
      return () => `copy-${++n}`;
    })());
    await expect(copied.sync()).resolves.toMatchObject({ state: 'synced', pushed: 1, conflicts: 0, failed: 0 });
    expect(pushed).toHaveLength(1);
    expect(pushed[0]).toMatchObject({
      entity: 'order', entityId: 'o-1',
      reactivateRefund117: { confirmedCents: 40000, reversals: [{ paymentId: 'p-1', reversalId: 'id-1' }, { paymentId: 'p-2', reversalId: 'id-2' }] },
    });
    expect(await d.store.listPending()).toEqual([]);
    const records = await d.store.listRecords();
    const reversals = readPayments(records).filter((item) => item.orderId === 'o-1' && item.reverses != null);
    expect(reversals).toHaveLength(2);
    expect(reversals.map((item) => item.reverses).sort()).toEqual(['p-1', 'p-2']);
    expect(reversals.reduce((sum, item) => sum + item.amountCents, 0)).toBe(-40000);
    expect(paymentSummary(50000, readPayments(records).filter((item) => item.orderId === 'o-1')).paid).toBe(0n);
    expect(await d.store.getRecord('order', 'o-1')).toMatchObject({
      revision: 4, fields: { state: 'pendiente_anticipo' },
    });
  });

  it('#609 lista dos presentaciones retiradas del mismo insumo, una fila por id duplicado y nunca la ficha principal', async () => {
    const d = await deps();
    const id = await newSupply(d, 'Rosa ficticia');
    const saved = (await d.store.getRecord('material', id))!;
    const presentations = [
      { id: 'p-grande', name: 'Grande', active: false, previousActive117: true, binnedAt117: '2026-11-28T10:00:00.000Z', packagePriceCents: 30000, unitsPerPackage: 12 },
      { id: 'p-x10', name: 'Paquete x10', active: false, previousActive117: true, binnedAt117: NOW, packagePriceCents: 22000, unitsPerPackage: 10 },
      { id: 'p-x10', name: 'Paquete x10 duplicado', active: false, previousActive117: true, binnedAt117: NOW, packagePriceCents: 999, unitsPerPackage: 10 },
    ];
    await d.store.applyPullPage([{
      ...saved, revision: saved.revision + 1, seq: saved.seq + 1,
      fields: { ...saved.fields, presentations: JSON.stringify(presentations) },
    }], {});
    const records = await d.store.listRecords();
    const entries = readBin555(records);
    expect(entries).toHaveLength(2);
    expect(entries.map((entry) => `${entry.materialId}:${entry.presentationId}`).sort()).toEqual([`${id}:p-grande`, `${id}:p-x10`]);
    expect(entries.every((entry) => entry.kind === 'material' && entry.materialId === id && entry.name === 'Rosa ficticia')).toBe(true);
    expect(entries.every((entry) => isPresentationBinEntry555(entry))).toBe(true);
    const x10 = entries.find((entry) => entry.presentationId === 'p-x10')!;
    const grande = entries.find((entry) => entry.presentationId === 'p-grande')!;
    expect(x10).toMatchObject({
      id: `${id}:p-x10`, presentationName: 'Paquete x10', packagePriceCents: 22000, unitsPerPackage: 10,
      state: 'retirada', fingerprint: JSON.stringify(presentations),
    });
    expect(presentationBinName555(x10)).toBe('Rosa ficticia · Paquete x10');
    expect(viewBin555(entries, 'material', 'paquete').rows.map((entry) => entry.presentationId)).toEqual(['p-x10']);
    expect(viewBin555(entries, 'material', 'grande').rows.map((entry) => entry.presentationId)).toEqual(['p-grande']);
    expect(viewBin555(entries, 'material', 'rosa').rows).toHaveLength(2);
    expect(viewBin555(entries, 'client', '').empty).toBe('kind');

    // Ni la fila cargada ni el snapshot pendiente duplican la presentación retirada.
    const track = {
      action: 'restore' as const,
      track: {
        opId: 'op-p', kind: 'material' as const, id, materialId: id, presentationId: 'p-x10', fingerprint: x10.fingerprint,
      },
      name: presentationBinName555(x10),
      entry: x10,
    };
    expect(withPendingEntries555(entries, [track])).toEqual(entries);
    expect(withPendingEntries555([...entries, x10], [track])).toEqual(entries);
    expect(withPendingEntries555([grande], [track])).toEqual([grande, x10]);
    expect(pendingStatus555([track])).toBe('Recuperación pendiente: Rosa ficticia · Paquete x10. Te avisaremos cuando quede guardada.');
    const trackGrande = {
      ...track,
      track: { ...track.track, presentationId: 'p-grande', fingerprint: grande.fingerprint },
      name: presentationBinName555(grande),
      entry: grande,
    };
    expect(pendingStatus555([track, trackGrande])).toBe(
      'Recuperación pendiente: Rosa ficticia · Paquete x10. Te avisaremos cuando quede guardada. '
      + 'Recuperación pendiente: Rosa ficticia · Grande. Te avisaremos cuando quede guardada.',
    );
    const reserved = { scope: 's', tracks: [], status: '', alert: '' };
    expect(stateWaitsFor555(reserved, 'restore', x10)).toBe(false);
    const withTrack = { ...reserved, tracks: [{ ...track }] };
    expect(stateWaitsFor555(withTrack, 'restore', x10)).toBe(true);
    expect(stateWaitsFor555(withTrack, 'restore', grande)).toBe(false);
    const withAttempt = { ...reserved, attempts: [{ attemptId: 'a1', action: 'restore' as const, entry: x10 }] };
    expect(stateWaitsFor555(withAttempt, 'restore', x10)).toBe(true);
    expect(stateWaitsFor555(withAttempt, 'restore', grande)).toBe(false);
    expect(pendingStatus555([withTrack.tracks[0]!])).toContain('Rosa ficticia · Paquete x10');

    expect(await restorePresentationEntry555(d, () => true, x10)).toMatchObject({ status: 'pending' });
    const material = await d.store.getRecord('material', id);
    const storedAfter = JSON.parse(String(material?.fields.presentations)) as {
      id: string; active?: boolean; binnedAt117?: string; previousActive117?: boolean;
    }[];
    expect(storedAfter.filter((item) => item.id === 'p-x10')).toHaveLength(1);
    expect(storedAfter.find((item) => item.id === 'p-x10')).toMatchObject({ active: true });
    expect(storedAfter.find((item) => item.id === 'p-x10')?.binnedAt117).toBeUndefined();
    expect(storedAfter.find((item) => item.id === 'p-x10')?.previousActive117).toBeUndefined();
    expect(storedAfter.find((item) => item.id === 'p-grande')).toMatchObject({
      active: false, binnedAt117: '2026-11-28T10:00:00.000Z',
    });
    expect(readBin555(await d.store.listRecords())).toMatchObject([{ materialId: id, presentationId: 'p-grande' }]);
  });

  it('#609 reconcilia dos presentaciones del mismo insumo por su id y no confunde el acuse de una con la otra', async () => {
    const id = 'm-1';
    const material = record('material', id, {
      name: 'Rosa ficticia', active: true,
      presentations: JSON.stringify([
        { id: 'p-a', name: 'Grande', active: true, packagePriceCents: 30000, unitsPerPackage: 12 },
        { id: 'p-b', name: 'Chica', active: false, previousActive117: true, binnedAt117: NOW, packagePriceCents: 15000, unitsPerPackage: 6 },
      ]),
    });
    const pendingOp = (opId: string, localSeq: number): PendingOp => ({
      localSeq,
      op: { opId, entity: 'material', entityId: id, kind: 'update', baseRevision: 3, fields: {} } as unknown as Operation,
    });
    const trackA = { opId: 'op-a', kind: 'material' as const, id, materialId: id, presentationId: 'p-a', fingerprint: '["a"]' };
    const trackB = { opId: 'op-b', kind: 'material' as const, id: `${id}:p-b`, presentationId: 'p-b', fingerprint: '["b"]' };
    const pending = [pendingOp('op-a', 1), pendingOp('op-b', 2)];
    expect(restoreState555([material], pending, [], [], trackA)).toEqual({ status: 'pending', opId: 'op-a' });
    expect(restoreState555([material], pending, [], [], { ...trackA, local: true })).toEqual({ status: 'restored' });
    expect(restoreState555([material], pending, [], [], { ...trackB, local: true })).toEqual({ status: 'pending', opId: 'op-b' });
    expect(restoreState555([material], pending, [], [], trackB)).toEqual({ status: 'pending', opId: 'op-b' });
    expect(restoreState555([material], [], [], [], trackA)).toEqual({ status: 'restored' });
    expect(restoreState555([material], [], [], [], trackB)).toEqual({ status: 'rejected', reason: 'discarded' });
    const bothRestored = {
      ...material,
      fields: {
        ...material.fields,
        presentations: JSON.stringify([
          { id: 'p-a', name: 'Grande', active: true },
          { id: 'p-b', name: 'Chica', active: true },
        ]),
      },
    };
    expect(restoreState555([bothRestored], [], [], [], trackB)).toEqual({ status: 'restored' });
    expect(restoreState555([{ ...bothRestored, fields: { ...bothRestored.fields, presentations: 'no-json' } }], [], [], [], trackB))
      .toEqual({ status: 'rejected', reason: 'discarded' });
    expect(restoreState555([], [], [], [], trackB)).toEqual({ status: 'rejected', reason: 'gone' });
  });

  it('#609 una segunda restauración de la misma presentación ya activa es idempotente y no encola otra operación', async () => {
    const d = await deps();
    const id = await newSupply(d, 'Rosa ficticia');
    const saved = (await d.store.getRecord('material', id))!;
    const presentations = [
      { id: 'p-x10', name: 'Paquete x10', active: false, previousActive117: true, binnedAt117: NOW, packagePriceCents: 22000, unitsPerPackage: 10 },
    ];
    await d.store.applyPullPage([{
      ...saved, revision: saved.revision + 1, seq: saved.seq + 1,
      fields: { ...saved.fields, presentations: JSON.stringify(presentations) },
    }], {});
    const [entry] = readBin555(await d.store.listRecords());
    if (!entry) throw new Error('La papelera no devolvió la presentación a restaurar.');
    const first = await restorePresentationEntry555(d, () => true, entry);
    expect(first).toMatchObject({ status: 'pending' });
    const pendingAfterFirst = await d.store.listPending();
    const second = await restorePresentationEntry555(d, () => true, entry);
    expect(second).toEqual({ status: 'restored' });
    expect(await d.store.listPending()).toHaveLength(pendingAfterFirst.length);
    expect(readBin555(await d.store.listRecords())).toEqual([]);
  });

  it('#609 la presentación retirada se confirma con el acuse real del servidor y el mismo track que arma Papelera', async () => {
    const source = await deps();
    const id = await newSupply(source, 'Rosa ficticia');
    const saved = (await source.store.getRecord('material', id))!;
    const presentations = [
      { id: 'p-grande', name: 'Grande', active: true, packagePriceCents: 30000, unitsPerPackage: 12 },
      { id: 'p-x10', name: 'Paquete x10', active: false, previousActive117: true, binnedAt117: NOW, packagePriceCents: 22000, unitsPerPackage: 10 },
    ];
    const base: LocalRecord = {
      ...saved, revision: saved.revision + 1, seq: saved.seq + 1,
      fields: { ...saved.fields, presentations: JSON.stringify(presentations) },
    };
    let pushed: Operation[] = [];
    const d = await linkedDeps((ops) => {
      pushed = [...pushed, ...ops];
      return ops.map((op): OpResult => {
        if (op.entity !== 'material') return { opId: op.opId, status: 'applied', record: null };
        return {
          opId: op.opId, status: 'applied',
          record: {
            entity: 'material', id, revision: base.revision + 1, lastOpId: op.opId, updatedBy: 'A1',
            seq: base.seq + 1, deleted: false, fields: { ...base.fields, ...op.fields },
          },
        };
      });
    });
    await d.store.applyPullPage([base], { [META.epoch]: 'e1' });
    const [entry] = readBin555(await d.store.listRecords());
    if (!entry) throw new Error('La papelera de prueba no devolvió la presentación con acuse real.');
    const result = await restorePresentationEntry555(d, () => true, entry);
    expect(result).toMatchObject({ status: 'pending' });
    if (result.status !== 'pending') throw new Error('La restauración de la presentación debía quedar pendiente de acuse');
    const track = {
      opId: result.opId, kind: 'material' as const, id: entry.materialId as string,
      materialId: entry.materialId, presentationId: entry.presentationId, fingerprint: entry.fingerprint,
    };
    const op = (await d.store.listPending()).find((item) => item.op.opId === result.opId)?.op;
    expect(op).toMatchObject({ entity: 'material', entityId: id, kind: 'update', fields: { presentations: expect.any(String) } });
    expect(op?.fields.binnedAt117).toBeUndefined();
    // Aunque el motor local ya muestre el cambio, sin acuse la operación sigue pendiente.
    expect(restoreState555(
      await d.store.listRecords(), await d.store.listPending(), await d.store.listFailed(), await d.store.listConflicts(), track,
    )).toEqual({ status: 'pending', opId: result.opId });

    await expect(d.engine.sync()).resolves.toMatchObject({ state: 'synced', pushed: 1, conflicts: 0, failed: 0 });
    expect(pushed).toHaveLength(1);
    expect(pushed[0]).toMatchObject({ entity: 'material', entityId: id, fields: { presentations: expect.any(String) } });
    expect(pushed[0]?.fields.binnedAt117).toBeUndefined();
    expect(await d.store.listPending()).toEqual([]);
    const records = await d.store.listRecords();
    expect(restoreState555(
      records, await d.store.listPending(), await d.store.listFailed(), await d.store.listConflicts(), track,
    )).toEqual({ status: 'restored' });
    expect(readBin555(records)).toEqual([]);
    const material = await d.store.getRecord('material', id);
    const stored = JSON.parse(String(material?.fields.presentations)) as { id: string; active?: boolean; binnedAt117?: string }[];
    expect(stored.find((item) => item.id === 'p-x10')).toMatchObject({ active: true });
    expect(stored.find((item) => item.id === 'p-x10')?.binnedAt117).toBeUndefined();
    expect(stored.find((item) => item.id === 'p-grande')).toMatchObject({ active: true });
  });

  it('#609 el origen unido se lista con el marcador, no se recupera genérico y sí el retiro ordinario y una presentación', async () => {
    const d = await deps();
    const merged = record('material', 'm-src', {
      name: 'Rosa origen', active: false, binnedAt117: NOW, mergedInto117: 'm-dest',
    });
    const ordinary = record('material', 'm-ordinary', {
      name: 'Rosa ordinaria', active: false, binnedAt117: NOW,
    });
    const withPresentation = record('material', 'm-presentations', {
      name: 'Rosa con presentación', active: true,
      presentations: JSON.stringify([
        { id: 'p-retired', name: 'Grande', active: false, previousActive117: true, binnedAt117: NOW, packagePriceCents: 30000, unitsPerPackage: 12 },
      ]),
    });
    await d.store.applyPullPage([merged, ordinary, withPresentation], {});
    const entries = readBin555(await d.store.listRecords());
    const mergedEntry = entries.find((entry) => entry.id === 'm-src');
    const ordinaryEntry = entries.find((entry) => entry.id === 'm-ordinary');
    const presentationEntry = entries.find((entry) => entry.materialId === 'm-presentations' && entry.presentationId === 'p-retired');
    if (!mergedEntry || !ordinaryEntry || !presentationEntry) throw new Error('La papelera no listó los tres casos de prueba.');
    expect(mergedEntry).toMatchObject({ kind: 'material', name: 'Rosa origen', mergedInto117: 'm-dest' });
    expect(isMergedMaterialBinEntry555(mergedEntry)).toBe(true);
    expect(ordinaryEntry.mergedInto117).toBeUndefined();
    expect(isMergedMaterialBinEntry555(ordinaryEntry)).toBe(false);
    expect(isPresentationBinEntry555(presentationEntry)).toBe(true);

    await expect(restoreFromBin555(d, () => true, 'material', 'm-src')).rejects.toThrow(MERGED_MATERIAL_NOTICE555);
    expect(await d.store.listPending()).toEqual([]);
    expect((await d.store.getRecord('material', 'm-src'))?.fields).toMatchObject({
      active: false, binnedAt117: NOW, mergedInto117: 'm-dest',
    });

    expect(await restoreFromBin555(d, () => true, 'material', 'm-ordinary')).toMatchObject({ status: 'pending' });
    expect((await d.store.listPending()).at(-1)?.op).toMatchObject({
      entity: 'material', entityId: 'm-ordinary', fields: { binnedAt117: null },
    });

    expect(await restorePresentationEntry555(d, () => true, presentationEntry)).toMatchObject({ status: 'pending' });
    const stored = JSON.parse(String((await d.store.getRecord('material', 'm-presentations'))?.fields.presentations)) as {
      id: string; active?: boolean; binnedAt117?: string;
    }[];
    expect(stored.find((item) => item.id === 'p-retired')).toMatchObject({ active: true });
    expect(stored.find((item) => item.id === 'p-retired')?.binnedAt117).toBeUndefined();
  });

});
