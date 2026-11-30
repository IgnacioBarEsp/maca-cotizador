import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { contractCases, runContractSuite } from '../../../shared/src/protocol/contract';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { initializePrices } from '../../../shared/src/domain/workshop-pricing';
import { PROTOCOL_VERSION } from '../../../shared/src/protocol/types';
import { IndexedDbRecordStore } from './indexeddb-store';

// Same contract as the memory adapter; fake-indexeddb implements the IndexedDB spec in Node.
describe('contrato de RecordStore: adaptador IndexedDB', () => {
  for (const contractCase of contractCases) {
    it(contractCase.name, async () => {
      const store = await IndexedDbRecordStore.open(`contrato-${crypto.randomUUID()}`, new IDBFactory());
      try {
        await contractCase.run(store);
      } finally {
        store.close();
      }
    });
  }

  it('la suite completa también corre con el ejecutor reutilizable de la pantalla de pruebas', async () => {
    const factory = new IDBFactory();
    const results = await runContractSuite(() => IndexedDbRecordStore.open(`suite-${crypto.randomUUID()}`, factory));
    expect(results.filter((result) => !result.ok)).toEqual([]);
    expect(results).toHaveLength(contractCases.length);
  });

  it('los datos sobreviven a cerrar y volver a abrir la base (recarga de la página)', async () => {
    const factory = new IDBFactory();
    const name = `recarga-${crypto.randomUUID()}`;
    const first = await IndexedDbRecordStore.open(name, factory);
    await first.saveLocalMutation(
      { entity: 'quote', id: 'q1', revision: 0, lastOpId: null, updatedBy: 'D1', seq: 0, deleted: false, fields: { totalCents: 100 } },
      { opId: 'op-1', deviceId: 'dev', entity: 'quote', entityId: 'q1', kind: 'create', fields: { totalCents: 100 }, protocolVersion: 1 },
    );
    first.close();
    const second = await IndexedDbRecordStore.open(name, factory);
    expect((await second.listPending()).map((entry) => entry.op.opId)).toEqual(['op-1']);
    expect((await second.getRecord('quote', 'q1'))?.fields.totalCents).toBe(100);
    second.close();
  });

  it('conserva juntos el modo, la lista y la revisión pendiente al reabrir', async () => {
    const factory = new IDBFactory();
    const name = 'precios-ficticios';
    const first = await IndexedDbRecordStore.open(name, factory);
    const patch = { pricingMode: 'independent', factors: JSON.stringify(initializePrices(JSON.parse(String(SEED_SETTINGS.factors)))) };
    await first.saveLocalMutation(
      { entity: 'setting', id: SETTING_ID, revision: 3, lastOpId: null, updatedBy: 'D1', seq: 0, deleted: false, fields: { ...SEED_SETTINGS, ...patch } },
      { opId: 'op-precios', deviceId: 'dev', entity: 'setting', entityId: SETTING_ID, kind: 'update', fields: patch, protocolVersion: PROTOCOL_VERSION, baseRevision: 3 },
    );
    first.close();
    const reopened = await IndexedDbRecordStore.open(name, factory);
    try {
      expect((await reopened.getRecord('setting', SETTING_ID))?.fields).toMatchObject(patch);
      expect((await reopened.listPending())[0]?.op).toMatchObject({ opId: 'op-precios', fields: patch, baseRevision: 3 });
    } finally {
      reopened.close();
    }
  });
});
