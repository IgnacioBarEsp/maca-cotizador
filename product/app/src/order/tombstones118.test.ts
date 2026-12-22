import { describe, expect, it } from 'vitest';
import { retentionTombstoneSummary118 } from '../../../shared/src/domain/retention118';
import type { Transport } from '../../../shared/src/protocol/engine';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { Fields, RemoteRecord } from '../../../shared/src/protocol/types';
import { PROTOCOL_VERSION, type PullResponse, type PushRequest, type PushResponse } from '../../../shared/src/protocol/types';
import { readSales117 } from './salesRead117';
import { readOrders } from './repository';
import { readPayments, paymentFields } from './payments';
import { mergePaymentBookRows118, readPaymentBook118, readOrderTombstones118 } from './tombstones118';
import type { AgendaItem117, OrdersProps117 } from './orderTypes117';

const validLine = JSON.stringify([{ type: 'ajuste', label: 'Lazo', amountCents: 100, applyFactor: false }]);
const orderFields = (patch: Fields = {}): Fields => ({
  createdBy: 'uid-ficticio', createdAt: '2026-12-10T10:00:00.000Z', quoteId: 'q-ficticia',
  folio: 'D1-0200', origin: 'propio', description: 'Ramo ficticio', lines: validLine,
  itemsCents: 2000, shippingCents: 0, totalCents: 2000, state: 'confirmado',
  stateHistory: '[]', modality: 'recoleccion', deliveryDate: '2026-12-20',
  ...patch,
});

const payment = (orderId: string, amountCents: number, patch: Fields = {}): Fields => {
  const { reverses, ...rest } = patch;
  return {
    ...paymentFields({
      amountCents, method: 'efectivo', effectiveDate: '2026-12-10',
    }, orderId, 'uid-ficticio', '2026-12-10T10:00:00.000Z', typeof reverses === 'string' ? reverses : null),
    ...rest,
  };
};

function remote(entity: RemoteRecord['entity'], id: string, fields: Fields, seq: number, deleted = false): RemoteRecord {
  return {
    entity, id, revision: seq, lastOpId: null, updatedBy: 'prueba', seq, deleted, fields,
  };
}

class PullOnce implements Transport {
  constructor(private readonly records: RemoteRecord[]) {}
  async push(_request: PushRequest) {
    return { status: 200 as const, body: { epoch: 'epoca-ficticia', results: [], nextCursor: 0, folioHighWater: 0 } as PushResponse };
  }
  async pull(_cursor: number, epoch: string) {
    const body: PullResponse = {
      epoch: epoch || 'epoca-ficticia', records: this.records,
      nextCursor: Math.max(0, ...this.records.map((record) => record.seq)),
      hasMore: false, folioHighWater: 0, capabilities: [],
    };
    return { status: 200 as const, body };
  }
}

async function syncedAndReloaded(records: RemoteRecord[]): Promise<MemoryRecordStore> {
  const store = new MemoryRecordStore();
  const engine = new SyncEngine(store, new PullOnce(records), { deviceId: 'dev-ficticio', deviceCode: 'D1' }, () => 'op-ficticia');
  await engine.sync();
  // Same in-memory records after closing and reopening the app.
  const reloaded = new MemoryRecordStore();
  await reloaded.applyPullPage(await store.listRecords(), {});
  return reloaded;
}

function props(store: MemoryRecordStore): OrdersProps117 {
  return {
    port: { current: () => true, deps: { store } } as unknown as OrdersProps117['port'],
    ctx: { data: { workshop: 'taller-ficticio', sessionKey: 'sesion-ficticia' } } as unknown as OrdersProps117['ctx'],
    current: () => true,
  } as unknown as OrdersProps117;
}

describe('#651 tombstones after sync/reload in Ventas and Pagos por revisar', () => {
  it('Ventas reads sanitized tombstone totals and balances net of reversals after Engine sync and reload', async () => {
    const live = remote('order', 'o-vivo', orderFields({
      folio: 'D1-0200', deliveryDate: '2026-12-20', totalCents: 2000, itemsCents: 2000,
      paymentChecks117: JSON.stringify({ 'p-vivo': { issue: 'duplicado', by: 'uid-ficticio', at: '2026-12-10T10:00:00.000Z' } }),
    }), 2);
    const p1 = remote('payment', 'p-vivo', payment('o-vivo', 500, { createdAt: '2026-12-10T10:00:00.000Z' }), 3);
    const p1rev = remote('payment', 'r-vivo', payment('o-vivo', -200, {
      createdAt: '2026-12-10T11:00:00.000Z', reverses: 'p-vivo',
    }), 4);
    const rawTombstoneFields = orderFields({
      folio: 'D1-0100', deliveryDate: '2026-12-21', itemsCents: 1000, shippingCents: 50, totalCents: 1050,
      recipientName: 'Destinataria Ficticia', recipientPhone: '+525550000020', address: 'Calle Privada Ficticia 1',
      notes: 'Nota privada', cardMessage: 'Mensaje privado',
      lines: JSON.stringify([{ type: 'material', name: 'Flor ficticia' }]),
      stateHistory: JSON.stringify([{ from: 'pendiente_anticipo', to: 'confirmado', reason: 'Motivo privado' }]),
      deliveryHistory: JSON.stringify([{ receiverName: 'Receptora Ficticia' }]),
      ruleOverrides: JSON.stringify([{ rule: 'anticipo', reason: 'Acuerdo privado' }]),
    });
    const purged = remote('order', 'o-purgado', retentionTombstoneSummary118('order', rawTombstoneFields), 5, true);
    const store = await syncedAndReloaded([live, p1, p1rev, purged]);

    const rows = await readSales117({
      port: props(store).port, ctx: props(store).ctx, current: () => true,
    });
    expect(rows).toHaveLength(2);
    expect(rows.find((row) => row.day === '2026-12-20')).toMatchObject({ total: 2000, items: 2000, paid: 300, balance: 1700 });
    const tombstoneSale = rows.find((row) => row.day === '2026-12-21');
    expect(tombstoneSale).toMatchObject({ total: 1050, items: 1000, paid: 0, balance: 1050 });
    expect(tombstoneSale?.label).toContain('D1-0100');
    expect(JSON.stringify(rows)).not.toMatch(/Ficticia|Privada|525550000020|Mensaje privado|Nota privada|Motivo privado/);
  });

  it('payment book and review merge use readOrderTombstones118, dedupe by id and keep balance with reversals', () => {
    const liveRecord: RemoteRecord = remote('order', 'o-vivo', orderFields({ folio: 'D1-0200' }), 2);
    const liveTombstoneDuplicate: RemoteRecord = remote('order', 'o-vivo', retentionTombstoneSummary118('order', orderFields({
      folio: 'D1-9999', totalCents: 9999, itemsCents: 9999,
    })), 3, true);
    const tombstone: RemoteRecord = remote('order', 'o-purgado', retentionTombstoneSummary118('order', orderFields({
      folio: 'D1-0100', deliveryDate: '2026-12-21', itemsCents: 1000, shippingCents: 50, totalCents: 1050,
      paymentChecks117: JSON.stringify({
        'p-tomb': { issue: 'rechazado', by: 'uid-ficticio', at: '2026-12-10T10:00:00.000Z' },
        resuelto: { issue: 'duplicado', by: 'uid-ficticio', at: '2026-12-10T10:00:00.000Z', result: 'verificado' },
      }),
    })), 4, true);
    const pLive = remote('payment', 'p-vivo', payment('o-vivo', 500), 5);
    const rLive = remote('payment', 'r-vivo', payment('o-vivo', -200, { reverses: 'p-vivo', createdAt: '2026-12-10T11:00:00.000Z' }), 6);
    const pTomb = remote('payment', 'p-tomb', payment('o-purgado', 600), 7);
    const rTomb = remote('payment', 'r-tomb', payment('o-purgado', -200, { reverses: 'p-tomb', createdAt: '2026-12-10T11:00:00.000Z' }), 8);
    const fromRemote = (record: RemoteRecord) => ({
      entity: record.entity, id: record.id, revision: record.revision, lastOpId: record.lastOpId,
      updatedBy: record.updatedBy, seq: record.seq, deleted: record.deleted, fields: { ...record.fields },
    });
    const records = [liveRecord, liveTombstoneDuplicate, tombstone, pLive, rLive, pTomb, rTomb].map(fromRemote);

    const tombstones = readOrderTombstones118(records);
    expect(tombstones.map((entry) => entry.id)).toEqual(['o-vivo', 'o-purgado']);
    expect(tombstones.find((entry) => entry.id === 'o-purgado')?.paymentChecks117).toContain('p-tomb');
    expect(tombstones.find((entry) => entry.id === 'o-purgado')?.paymentChecks117).not.toContain('resuelto');

    const book = readPaymentBook118(records);
    expect(book).toHaveLength(2);
    expect(book.find((row) => row.orderId === 'o-vivo')).toMatchObject({
      folio: 'D1-0200', totalCents: 2000, paidCents: 300, balanceCents: 1700, deleted: false,
    });
    expect(book.find((row) => row.orderId === 'o-purgado')).toMatchObject({
      folio: 'D1-0100', totalCents: 1050, paidCents: 400, balanceCents: 650, deleted: true,
    });

    const live = readOrders(records).orders;
    const payments = readPayments(records);
    const liveRow: AgendaItem117 = {
      order: live.find((order) => order.id === 'o-vivo')!,
      meta: { buyer: 'Clienta Ficticia' } as AgendaItem117['meta'],
      payments, paid: 0, balance: 0, turn: '', stage: '', photoKey: null, blocked: false,
    };
    const merged = mergePaymentBookRows118([liveRow, { ...liveRow, order: { ...liveRow.order, id: 'o-vivo' } }], records);
    expect(merged.map((row) => row.order.id).sort()).toEqual(['o-purgado', 'o-vivo']);
    expect(merged.find((row) => row.order.id === 'o-vivo')).toMatchObject({ paid: 300, balance: 1700 });
    expect(merged.find((row) => row.order.id === 'o-purgado')).toMatchObject({
      order: { folio: 'D1-0100', totalCents: 1050 },
      paid: 400, balance: 650,
      payments: expect.arrayContaining([expect.objectContaining({ id: 'p-tomb' }), expect.objectContaining({ id: 'r-tomb' })]),
    });
    expect(merged.find((row) => row.order.id === 'o-purgado')?.order.fields.paymentChecks117).toContain('p-tomb');
    expect(PROTOCOL_VERSION).toBeGreaterThan(0);
  });
});
