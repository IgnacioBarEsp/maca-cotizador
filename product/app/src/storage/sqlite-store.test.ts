import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { describe, expect, it, vi } from 'vitest';
import { contractCases } from '../../../shared/src/protocol/contract';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { initializePrices } from '../../../shared/src/domain/workshop-pricing';
import { PROTOCOL_VERSION } from '../../../shared/src/protocol/types';
import { guestContract117 } from './guest117.contract';

// The adapter imports native Expo modules; this Node run only needs their shapes.
vi.mock('expo-crypto', () => ({ getRandomBytes: (size: number) => crypto.getRandomValues(new Uint8Array(size)) }));
vi.mock('expo-secure-store', () => ({ WHEN_UNLOCKED_THIS_DEVICE_ONLY: 0 }));
vi.mock('expo-sqlite', () => ({}));

const { SCHEMA, SqliteRecordStore } = await import('./sqlite-store');

/**
 * The subset of the expo-sqlite async API the adapter uses, over node:sqlite. It checks the SQL and the
 * transactions of the adapter in CI; SQLCipher itself and the single keyed connection are only
 * verified on the device (E-009).
 */
function expoLike(db: DatabaseSync) {
  return {
    execAsync: async (sql: string) => {
      db.exec(sql);
    },
    getFirstAsync: async (sql: string, ...params: SQLInputValue[]) => db.prepare(sql).get(...params) ?? null,
    getAllAsync: async (sql: string, ...params: SQLInputValue[]) => db.prepare(sql).all(...params),
    runAsync: async (sql: string, ...params: SQLInputValue[]) => {
      const result = db.prepare(sql).run(...params);
      return { lastInsertRowId: Number(result.lastInsertRowid), changes: Number(result.changes) };
    },
    closeAsync: async () => db.close(),
  };
}

function openStore() {
  const db = new DatabaseSync(':memory:');
  db.exec(SCHEMA);
  return new SqliteRecordStore(expoLike(db) as never);
}

describe('contrato de RecordStore: adaptador SQLite (lógica SQL en Node, sin SQLCipher)', () => {
  guestContract117(async () => openStore());
  for (const contractCase of contractCases) {
    it(contractCase.name, async () => {
      await contractCase.run(openStore());
    });
  }

  it('#262: el borrado de una app vieja no alcanza lo apartado', async () => {
    const db = new DatabaseSync(':memory:');
    db.exec(SCHEMA);
    const store = new SqliteRecordStore(expoLike(db) as never);
    await store.setMeta({ deviceId: 'D-nueva' });
    await store.setAside('apartado');
    // The wipe of the app before #262 part B, as it ran on a sign-in with another account.
    for (const table of ['records', 'outbox', 'failed', 'conflicts', 'meta']) db.exec(`DELETE FROM ${table}`);
    expect(await store.getMeta('deviceId')).toBeNull();
    expect(await store.getAside()).toBe('apartado');
  });

  it('una escritura que falla a la mitad deja la base como estaba (ROLLBACK)', async () => {
    const store = openStore();
    await store.setMeta({ cursor: '1' });
    await expect(
      store.applyPushResults({
        removeOpIds: [],
        records: [{ entity: 'material', id: 'm1', revision: 1, lastOpId: null, updatedBy: 'D1', seq: 3, deleted: false, fields: { name: 'Parcial' } }],
        conflicts: [],
        failed: [{ localSeq: 1, op: { opId: 'op-x', deviceId: 'dev', entity: 'material', entityId: 'm1', kind: 'update', fields: {}, protocolVersion: 1 }, reason: 'invalid', record: null }],
      }),
    ).rejects.toThrow('missing_pending_write');
    expect(await store.getRecord('material', 'm1')).toBeNull();
    expect(await store.getMeta('cursor')).toBe('1');
  });

  it('una limpieza de retención interrumpida no deja nada a medias y se termina al reintentar (#222)', async () => {
    const db = new DatabaseSync(':memory:');
    try {
      db.exec(SCHEMA);
      const expo = expoLike(db);
      const op = { opId: 'op-1', deviceId: 'dev', entity: 'client' as const, entityId: 'c1', kind: 'update' as const, fields: { name: 'Ficticia' }, protocolVersion: PROTOCOL_VERSION };
      const record = { entity: 'client' as const, id: 'c1', revision: 1, lastOpId: null, updatedBy: 'D1', seq: 3, deleted: false, fields: { name: 'Ficticia' } };
      const clean = { ...record, seq: 9, fields: { anonymizedAt: '2026-12-10T00:00:00.000Z' } };
      let cut = false;
      const store = new SqliteRecordStore({ ...expo, runAsync: async (sql: string, ...params: SQLInputValue[]) => {
        // The phone dies after the record and the rejected op were cleaned and before the image goes.
        if (cut && sql.startsWith('DELETE FROM meta')) throw new Error('corte');
        return expo.runAsync(sql, ...params);
      } } as never);
      await store.saveLocalMutation(record, op, { 'img:a': 'imagen', cursor: '3' });
      await store.applyPushResults({ removeOpIds: [], records: [], conflicts: [], failed: [{ localSeq: 1, op, reason: 'bad_fields:name', record: null }] });

      cut = true;
      await expect(store.applyPullPage([clean], { 'img:a': null, cursor: '9' })).rejects.toThrow('corte');
      expect((await store.getRecord('client', 'c1'))?.fields.name).toBe('Ficticia');
      expect((await store.listFailed())[0]).toMatchObject({ reason: 'bad_fields:name', op: { fields: { name: 'Ficticia' } } });
      expect(await store.getMeta('img:a')).toBe('imagen');
      expect(await store.getMeta('cursor')).toBe('3');

      cut = false;
      await store.applyPullPage([clean], { 'img:a': null, cursor: '9' });
      expect(JSON.stringify(['records', 'failed', 'meta'].map((table) => db.prepare('SELECT * FROM ' + table).all()))).not.toMatch(/Ficticia|imagen/);
    } finally {
      db.close();
    }
  });

  it('recarga el par de precios y su captura pendiente desde la misma base SQLite', async () => {
    const db = new DatabaseSync(':memory:');
    try {
      db.exec(SCHEMA);
      const first = new SqliteRecordStore(expoLike(db) as never);
      const patch = { pricingMode: 'independent', factors: JSON.stringify(initializePrices(JSON.parse(String(SEED_SETTINGS.factors)))) };
      await first.saveLocalMutation(
        { entity: 'setting', id: SETTING_ID, revision: 2, lastOpId: null, updatedBy: 'D1', seq: 0, deleted: false, fields: { ...SEED_SETTINGS, ...patch } },
        { opId: 'op-precios', deviceId: 'dev', entity: 'setting', entityId: SETTING_ID, kind: 'update', fields: patch, protocolVersion: PROTOCOL_VERSION, baseRevision: 2 },
      );
      const reopened = new SqliteRecordStore(expoLike(db) as never);
      expect((await reopened.getRecord('setting', SETTING_ID))?.fields).toMatchObject(patch);
      expect((await reopened.listPending())[0]?.op).toMatchObject({ opId: 'op-precios', fields: patch, baseRevision: 2 });
    } finally {
      db.close();
    }
  });
});
