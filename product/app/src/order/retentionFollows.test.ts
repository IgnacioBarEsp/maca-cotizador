// Tercera revisión de #222 (nube, 12 dic 2026): una lápida no es un plazo vencido. Datos ficticios. Vienen de la
// revisión adversarial de los arreglos H1 y H2 (revision-nube-222-h1h2.md, A1 a A4).
import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { storedNumbers } from '../../../shared/src/domain/quote';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import { META, SyncEngine, type Transport } from '../../../shared/src/protocol/engine';
import { ORDERS_CAPABILITY, PROTOCOL_VERSION, type Operation, type OpResult, type RemoteRecord } from '../../../shared/src/protocol/types';
import type { CatalogDeps } from '../catalog/repository';
import type { QuoteDraft } from '../quote/repository';
import { IndexedDbRecordStore } from '../storage/indexeddb-store';
import { convertOrder, rejectedOrderCapture } from './repository';
import { failedChangeNotice } from '../ui/deviceNotices';

const now = '2026-11-29T05:59:00.000Z';
const AT = '2026-12-10T00:00:00.000Z';
const lines: QuoteDraft['lines'] = [{ type: 'ajuste', label: 'Envoltura ficticia', amountCents: 500, applyFactor: false }];
const numbers = storedNumbers(lines, [{ id: 'base', label: 'Base', multiplier: '2', isBase: true }], 500);
const img = 'a'.repeat(32);
const quoteFields = { title: 'Ramo ficticio', status: 'aceptada', entry: 'modelo', finalPriceCents: 500, lines: JSON.stringify(lines), imageKeys: JSON.stringify([img]), ...numbers };
const rec = (entity: RemoteRecord['entity'], id: string, seq: number, fields: Record<string, unknown>, deleted = false): RemoteRecord =>
  ({ entity, id, revision: seq, lastOpId: null, updatedBy: 'D9', seq, deleted, fields: fields as never });
const delivery = { modality: 'envio', deliveryDate: '2026-12-01', shippingCents: 0, shiftId: 'turno-1', address: 'Calle Ficticia 9', recipientName: 'Alma Ficticia', recipientPhone: '+523510000009', cardMessage: 'Feliz día' } as const;

async function phone(answer: (op: Operation) => OpResult | null) {
  let pages: RemoteRecord[][] = [];
  const transport: Transport = {
    async push(request) { return { status: 200, body: { epoch: 'e1', results: request.ops.map(answer).filter((r) => r !== null) as OpResult[] } }; },
    async pull(cursor) {
      const page = pages.shift() ?? [];
      return { status: 200, body: { epoch: 'e1', records: page, nextCursor: Math.max(cursor, ...page.map(({ seq }) => seq)), hasMore: pages.length > 0, folioHighWater: 0, capabilities: [ORDERS_CAPABILITY], protocolVersion: PROTOCOL_VERSION } as never };
    },
  };
  const store = await IndexedDbRecordStore.open('tercera-revision', new IDBFactory());
  await store.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY });
  const newId = () => crypto.randomUUID();
  const deps: CatalogDeps = { store, newId, now: () => now, author: 'uid-ficticio', engine: new SyncEngine(store, transport, { deviceId: 'dev', deviceCode: 'D3' }, newId) };
  return { store, deps, sync: async (...incoming: RemoteRecord[][]) => { pages = incoming; return deps.engine.sync(); } };
}

describe('#222 tercera revisión: solo un registro vencido se lleva la captura', () => {
  it('A1 (F-16): la cotización se BORRÓ (no venció): la captura del pedido rechazado conserva destinataria, dirección y foto', async () => {
    const p = await phone((op) => op.entity === 'order' ? { opId: op.opId, status: 'gone', record: null } : null);
    await p.store.applyPullPage([rec('quote', 'q1', 1, quoteFields)], {});
    await p.store.setMeta({ [`img:${img}`]: 'image/webp;a' });
    await convertOrder(p.deps, 'p1', { kind: 'quote', id: 'q1' }, delivery);
    // Push: gone. Pull: llega la lápida de q1 (la socia la borró).
    await p.sync([rec('quote', 'q1', 5, {}, true)]);
    const [failed] = await p.store.listFailed();
    expect(failed?.reason).toBe('gone');
    expect(failed?.op.fields.recipientName).toBe('Alma Ficticia');
    expect(failed?.op.fields.address).toBe('Calle Ficticia 9');
    expect(rejectedOrderCapture(failed!)).not.toBeNull();
    expect(await p.store.getMeta(`img:${img}`)).not.toBeNull();
  });

  it('A2 (H1): el pedido ganador se BORRÓ (no venció): la venta perdedora conserva sus datos y su foto', async () => {
    const p = await phone((op) => op.entity === 'order'
      ? { opId: op.opId, status: 'conflict', reason: 'order_exists', record: rec('order', 'ganador', 2, {}, true) } : null);
    await p.store.applyPullPage([rec('quote', 'q1', 1, quoteFields)], {});
    await p.store.setMeta({ [`img:${img}`]: 'image/webp;a' });
    await convertOrder(p.deps, 'p2', { kind: 'quote', id: 'q1' }, delivery);
    // El pull trae la lápida del ganador (la otra socia lo borró).
    await p.sync([rec('order', 'ganador', 3, {}, true)]);
    const [conflict] = await p.store.listConflicts();
    expect(conflict?.op.fields.recipientName).toBe('Alma Ficticia');
    expect(await p.store.getMeta(`img:${img}`)).not.toBeNull();
  });

  it('A3 (H2): tras vencer la cotización, ¿sigue en «Pedidos por revisar» la captura envío?', async () => {
    const p = await phone((op) => op.entity === 'order' ? { opId: op.opId, status: 'invalid', reason: 'bad_fields:deliveryDate', record: null } : null);
    await p.store.applyPullPage([rec('quote', 'q1', 1, quoteFields)], {});
    await convertOrder(p.deps, 'p1', { kind: 'quote', id: 'q1' }, delivery);
    await p.sync([]);
    expect(rejectedOrderCapture((await p.store.listFailed())[0]!)).not.toBeNull();
    await p.sync([rec('quote', 'q1', 9, { ...quoteFields, imageKeys: undefined, anonymizedAt: AT })]);
    const [failed] = await p.store.listFailed();
    expect(failed?.op.fields.recipientName).toBeUndefined();
    // Sigue en «Pedidos por revisar», sin dirección ni destinataria, y el aviso no pide volver a guardarla.
    const capture = rejectedOrderCapture(failed!);
    expect(capture).not.toBeNull();
    expect(capture?.fields.address).toBeUndefined();
    expect(failedChangeNotice(failed!)).not.toMatch(/vuelve a guardar/i);
  });

  it('A4: borrar en el teléfono la cotización de un pedido rechazado (quote_not_accepted) no borra la foto que la captura aún lista', async () => {
    const p = await phone((op) => op.entity === 'order' ? { opId: op.opId, status: 'invalid', reason: 'quote_not_accepted', record: null } : null);
    await p.store.applyPullPage([rec('quote', 'q1', 1, quoteFields)], {});
    await p.store.setMeta({ [`img:${img}`]: 'image/webp;a' });
    await convertOrder(p.deps, 'p1', { kind: 'quote', id: 'q1' }, delivery);
    await p.sync([]);
    const [failed] = await p.store.listFailed();
    expect(rejectedOrderCapture(failed!)).not.toBeNull();
    await p.deps.engine.remove('quote', 'q1');
    const [after] = await p.store.listFailed();
    expect(after?.op.fields.imageKeys).toContain(img);
    expect(await p.store.getMeta(`img:${img}`)).not.toBeNull();
  });
});
