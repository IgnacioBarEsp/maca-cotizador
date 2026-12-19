import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { contractCases, runContractSuite } from '../../../shared/src/protocol/contract';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { initializePrices } from '../../../shared/src/domain/workshop-pricing';
import { PROTOCOL_VERSION } from '../../../shared/src/protocol/types';
import { IndexedDbRecordStore } from './indexeddb-store';
import { guestContract117 } from './guest117.contract';

// Same contract as the memory adapter; fake-indexeddb implements the IndexedDB spec in Node.
describe('contrato de RecordStore: adaptador IndexedDB', () => {
  guestContract117(async () => IndexedDbRecordStore.open(crypto.randomUUID(), new IDBFactory()));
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

  it('#262: una base de la versión 1 sube a la 2 con sus datos, y una app vieja ya no puede abrirla', async () => {
    const factory = new IDBFactory();
    const name = `version-${crypto.randomUUID()}`;
    // The database as the app before #262 part B created it: five stores, version 1.
    await new Promise<void>((resolve, reject) => {
      const open = factory.open(name, 1);
      open.onupgradeneeded = () => {
        const db = open.result;
        db.createObjectStore('records', { keyPath: 'key' });
        const outbox = db.createObjectStore('outbox', { keyPath: 'localSeq', autoIncrement: true });
        outbox.createIndex('opId', 'opId', { unique: true });
        db.createObjectStore('failed', { keyPath: 'opId' });
        db.createObjectStore('conflicts', { keyPath: 'opId' });
        db.createObjectStore('meta', { keyPath: 'key' }).put({ key: 'deviceId', value: 'D-vieja' });
      };
      open.onsuccess = () => {
        open.result.close();
        resolve();
      };
      open.onerror = () => reject(open.error);
    });
    const store = await IndexedDbRecordStore.open(name, factory);
    expect(await store.getMeta('deviceId')).toBe('D-vieja');
    await store.setAside('apartado');
    store.close();
    // An older app opens with version 1: the browser refuses, so it cannot reach a sign-in that wipes.
    const old = factory.open(name, 1);
    const refused = await new Promise<string>((resolve) => {
      old.onsuccess = () => {
        old.result.close();
        resolve('abrió');
      };
      old.onerror = () => resolve(old.error?.name ?? 'error');
    });
    expect(refused).toBe('VersionError');
    const again = await IndexedDbRecordStore.open(name, factory);
    expect(await again.getAside()).toBe('apartado');
    again.close();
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

  it('un aviso quitado mientras se limpia un registro anonimizado no vuelve (#222)', async () => {
    let dismiss: (() => Promise<void>) | null = null;
    const codec = {
      open: async (value: unknown) => value,
      // Sealing is where the florist's tap can land: after the traces were read and before they are written back.
      seal: async (value: unknown) => {
        const tap = dismiss;
        dismiss = null;
        await tap?.();
        return value;
      },
    };
    const store = await IndexedDbRecordStore.open(`aviso-${crypto.randomUUID()}`, new IDBFactory(), codec);
    try {
      const op = { opId: 'op-1', deviceId: 'dev', entity: 'client' as const, entityId: 'c1', kind: 'update' as const, fields: { name: 'Ficticia' }, protocolVersion: PROTOCOL_VERSION };
      const record = { entity: 'client' as const, id: 'c1', revision: 1, lastOpId: null, updatedBy: 'D1', seq: 3, deleted: false, fields: { name: 'Ficticia' } };
      await store.saveLocalMutation(record, op);
      await store.applyPushResults({ removeOpIds: ['op-1'], records: [], conflicts: [{ opId: 'op-1', op, current: record }], failed: [] });
      const read = store.listFailed.bind(store);
      store.listFailed = async () => {
        dismiss = () => store.clearConflict('op-1');
        return read();
      };
      await store.applyPullPage([{ ...record, seq: 9, fields: { anonymizedAt: '2026-12-10T00:00:00.000Z' } }], { cursor: '9' });
      expect(dismiss).toBeNull();
      expect(await store.listConflicts()).toEqual([]);
    } finally {
      store.close();
    }
  });

  it('guarda y lee un conflicto con current null sin intentar abrir un registro', async () => {
    const store = await IndexedDbRecordStore.open(`conflicto-null-${crypto.randomUUID()}`, new IDBFactory());
    try {
      const op = { opId: 'op-null', deviceId: 'dev', entity: 'material' as const, entityId: 'm1', kind: 'update' as const, fields: { name: 'Ficticio' }, protocolVersion: PROTOCOL_VERSION };
      await store.applyPullPage([], { cursor: '1' }, [{ opId: 'op-null', op, current: null }]);
      expect(await store.listConflicts()).toEqual([{ opId: 'op-null', op, current: null }]);
    } finally {
      store.close();
    }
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
