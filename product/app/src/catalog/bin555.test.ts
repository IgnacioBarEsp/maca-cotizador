// Papelera del taller (#555). Datos ficticios: el repositorio es público (D-060).
import { describe, expect, it } from 'vitest';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { META, SyncEngine } from '../../../shared/src/protocol/engine';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import { ORDERS_CAPABILITY, type Fields } from '../../../shared/src/protocol/types';
import { UnlinkedTransport } from '../sync/http-transport';
import { saveClient } from '../quote/repository';
import { readQuotes } from '../quote/repository';
import { saveMaterial117 } from './materials117';
import { loadCatalog, type CatalogDeps, type MaterialInput } from './repository';
import { moveToBin555, reactivateOrder555, readBin555, restoreFromBin555, viewBin555 } from './bin555';

const NOW = '2026-11-29T05:00:00.000Z';

async function deps(): Promise<CatalogDeps> {
  const store = new MemoryRecordStore();
  await store.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY });
  let n = 0;
  const newId = () => `id-${++n}`;
  return { store, engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId), author: 'uid-ficticio', now: () => NOW, newId };
}

const supply = (patch: Partial<MaterialInput> = {}): MaterialInput => ({ name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 25000, unitsPerPackage: 10, seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true, ...patch });

async function newSupply(d: CatalogDeps, name: string): Promise<string> {
  await saveMaterial117(d, () => true, null, supply({ name }));
  const found = (await loadCatalog(d.store)).materials.find((entry) => entry.name === name);
  if (!found) throw new Error('Insumo de prueba no encontrado');
  return found.id;
}

async function newClient(d: CatalogDeps, name: string, phone = ''): Promise<string> {
  const result = await saveClient(d, null, { name, phone, channel: 'whatsapp', notes: '' });
  if (result.status !== 'saved') throw new Error('Cliente de prueba no guardado');
  return result.id;
}

const record = (entity: LocalRecord['entity'], id: string, fields: Fields): LocalRecord =>
  ({ entity, id, revision: 3, lastOpId: null, updatedBy: 'D9', seq: 3, deleted: false, fields });

function cancelledOrder(id: string, patch: Fields = {}): LocalRecord {
  const lines = JSON.stringify([{ type: 'ajuste', label: 'Envoltura ficticia', amountCents: 500, applyFactor: false }]);
  return record('order', id, {
    createdBy: 'uid-ficticio', createdAt: '2026-11-20T18:00:00Z', quoteId: 'q-1', folio: 'D3-0007', origin: 'propio',
    description: 'Ramo ficticio', lines, itemsCents: 500, shippingCents: 0, totalCents: 500, modality: 'recoleccion',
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
    expect(await restoreFromBin555(d, () => true, 'material', id, moveOp)).toEqual({ status: 'restored' });
    // Deshacer names the move as its predecessor (m4).
    expect((await d.store.listPending()).at(-1)?.op).toMatchObject({ prevOpId: moveOp, fields: { binnedAt117: null } });
    expect((await loadCatalog(d.store)).materials.find((entry) => entry.id === id)).toMatchObject({ active: true });
    expect(readBin555(await d.store.listRecords())).toEqual([]);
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

  it('reactiva un pedido cancelado con crédito al estado que dejó, con un paso más en su historial', async () => {
    const d = await deps();
    await d.store.applyPullPage([cancelledOrder('o-1', { cancelOutcome: 'credito' })], {});
    const [entry] = readBin555(await d.store.listRecords());
    expect(entry).toMatchObject({ kind: 'order', returnsTo: 'confirmado', outcome: 'credito', advanceAgain: false, retired: false });
    expect(await reactivateOrder555(d, () => true, 'o-1')).toBe('confirmado');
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
    expect(await reactivateOrder555(d, () => true, 'o-1')).toBe('pendiente_anticipo');
    const order = await d.store.getRecord('order', 'o-1');
    expect(order?.fields.state).toBe('pendiente_anticipo');
    expect(validateRecord('order', order!.fields)).toBeNull();
  });

  it('un pedido con los datos de entrega retirados no se reactiva', async () => {
    const d = await deps();
    await d.store.applyPullPage([cancelledOrder('o-1', { anonymizedAt: NOW, recipientName: null })], {});
    expect(readBin555(await d.store.listRecords())).toMatchObject([{ retired: true, returnsTo: null }]);
    await expect(reactivateOrder555(d, () => true, 'o-1')).rejects.toThrow('Se retiraron los datos de entrega por privacidad.');
  });
});
