import { applyD1Migrations, env, reset } from 'cloudflare:test';
import { beforeEach, describe, expect, it } from 'vitest';
import { encodeStockAliases117 } from '../../shared/src/domain/stock-aliases117';
import { formatStockKey541 } from '../../shared/src/domain/shelf117';
import type { Fields } from '../../shared/src/protocol/types';
import type { DeviceContext, Env } from '../src/env';
import {
  applyMerge117,
  checkMergeReplay117,
  listMergeReceiptListings117,
  listMergeReceipts117,
  undoMerge117,
  type MergeChange117,
  type MergePlan117,
  type MergeReceipt117,
  type MergeResult117,
} from '../src/material-merge-store117';
import { pull } from '../src/sync';
import { allow, deviceOf, materialFields, newClient, type TestClient } from './helpers';

let workshop: string;
let epoch: string;

const id = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;
const at = '2026-12-18T10:00:00.000Z';

type StoredRow = {
  entity: string;
  id: string;
  revision: number;
  last_op_id: string | null;
  updated_by: string | null;
  seq: number;
  created_seq: number;
  deleted_at: string | null;
  fields: string;
};

beforeEach(async () => {
  await reset();
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
  workshop = id('ws');
  epoch = id('epoch');
  const meta: ReadonlyArray<readonly [string, string]> = [
    ['workshop_id', workshop],
    ['epoch', epoch],
    ['firebase_project_id', env.FIREBASE_PROJECT_ID],
  ];
  for (const [key, value] of meta) {
    await env.DB.prepare('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)').bind(key, value).run();
  }
});

async function maxSeq(): Promise<number> {
  const row = await env.DB.prepare(
    "SELECT COALESCE(MAX(seq), 0) AS n FROM records WHERE entity IN ('material', 'model', 'setting', 'quote', 'order')",
  ).first<{ n: number }>();
  return row?.n ?? 0;
}

async function rowOf(entity: string, entityId: string): Promise<StoredRow> {
  const row = await env.DB.prepare(
    `SELECT entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields
     FROM records WHERE entity = ? AND id = ?`,
  ).bind(entity, entityId).first<StoredRow>();
  if (!row) throw new Error(`Falta el registro ${entity}:${entityId}`);
  return row;
}

async function recordRows(): Promise<StoredRow[]> {
  const { results } = await env.DB.prepare(
    `SELECT entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields
     FROM records ORDER BY entity, id`,
  ).all<StoredRow>();
  return results;
}

async function changeLogCount(): Promise<number> {
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM change_log').first<{ n: number }>();
  return row?.n ?? 0;
}

async function adminClient(): Promise<TestClient> {
  const client = await newClient();
  await env.DB.prepare(
    `INSERT INTO accounts (uid, role, status, permissions) VALUES (?, 'admin', 'activa', '[]')
     ON CONFLICT(uid) DO UPDATE SET role = 'admin', status = 'activa', removed_at = NULL`,
  ).bind(client.link.uid).run();
  return client;
}

async function collaboratorDevice(): Promise<DeviceContext> {
  const uid = id('uid');
  await allow(uid);
  await env.DB.prepare(
    "INSERT INTO accounts (uid, role, status, permissions) VALUES (?, 'colaboradora', 'activa', '[\"catalogo\"]')",
  ).bind(uid).run();
  const client = await newClient(uid);
  return {
    id: client.link.deviceId,
    code: client.link.deviceCode,
    uid,
    role: 'colaboradora',
    permissions: ['catalogo'],
  };
}

function appliedReceipt(result: MergeResult117): MergeReceipt117 {
  if (result.status !== 'applied') {
    throw new Error(`Se esperaba applied y llegó ${JSON.stringify(result)}`);
  }
  return result.receipt;
}

function envWithD1Interleave117(
  base: Env,
  match: (query: string) => boolean,
  before: () => Promise<void>,
): Env {
  let fired = false;
  let gate: Promise<void> | null = null;
  const originals = new WeakMap<object, D1PreparedStatement>();
  const runGate = async (query: string): Promise<void> => {
    if (!fired && match(query)) {
      fired = true;
      gate = before();
    }
    if (gate) await gate;
  };
  const wrapStatement = (statement: D1PreparedStatement, query: string): D1PreparedStatement => {
    const wrapped = new Proxy(statement, {
      get(target, property) {
        const value = Reflect.get(target, property, target) as unknown;
        if (typeof value !== 'function') return value;
        if (property === 'bind') {
          return (...args: unknown[]) =>
            wrapStatement((value as (...a: unknown[]) => D1PreparedStatement).apply(target, args), query);
        }
        if (property === 'first' || property === 'all' || property === 'run' || property === 'raw') {
          return async (...args: unknown[]) => {
            await runGate(query);
            return (value as (...a: unknown[]) => unknown).apply(target, args);
          };
        }
        return (value as (...a: unknown[]) => unknown).bind(target);
      },
    });
    originals.set(wrapped, statement);
    return wrapped;
  };
  const db = new Proxy(base.DB, {
    get(target, property) {
      if (property === 'prepare') {
        return (query: string) => wrapStatement(target.prepare(query), query);
      }
      if (property === 'batch') {
        return async (statements: D1PreparedStatement[]) => {
          await runGate('#batch');
          return target.batch(statements.map((statement) => originals.get(statement) ?? statement));
        };
      }
      const value = Reflect.get(target, property, target) as unknown;
      return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(target) : value;
    },
  });
  return { ...base, DB: db } as Env;
}

function initialSettingFields(uid: string): Fields {
  return {
    createdBy: uid,
    createdAt: '2026-11-13T18:00:00Z',
    factors: JSON.stringify([{ id: 'f100', label: '100 %', multiplier: '2.6000', isBase: true }]),
    depositPercent: 50,
    leadTimeHours: 24,
    shifts: JSON.stringify([{ id: 'turno-1', label: 'Turno ficticio', start: '09:00', end: '18:00', weekdays: [1, 2, 3, 4, 5] }]),
    cancelWindowHours: 2,
    settleBeforeShipping: false,
    retentionClientMonths: 12,
    retentionRecipientDays: 30,
    retentionOpenQuoteDays: 30,
  };
}

async function seedMergeWorld(settingPatch: Fields = {}) {
  const admin = await adminClient();
  const device = deviceOf(admin);
  const presentationA = {
    id: id('pre'),
    label: 'Actual',
    unitsPerPackage: 12,
    packagePriceCents: 2400,
    seasonPriceCents: 3000,
    base: true,
    active: true,
  };
  const presentationB = {
    id: id('pre'),
    label: 'Grande',
    recipeUnit: 'caja',
    unitsPerPackage: 6,
    packagePriceCents: 9000,
    size: 'Grande',
    active: true,
  };
  const matA = id('mat');
  const matB = id('mat');
  const modelId = id('mod');

  await admin.engine.create('material', matA, materialFields({
    name: 'Material ficticio A',
    active: true,
    presentations: JSON.stringify([presentationA]),
  }));
  await admin.engine.create('material', matB, materialFields({
    name: 'Material ficticio B',
    active: true,
    presentations: JSON.stringify([presentationB]),
  }));
  await admin.engine.create('model', modelId, {
    createdBy: admin.link.uid,
    createdAt: '2026-11-13T18:00:00Z',
    name: 'Ramo ficticio',
    active: true,
    recipe: JSON.stringify([{
      materialId: matB,
      measure: 'unidad',
      qty: '1',
      presentationId: presentationB.id,
      alternatives: [],
    }]),
  });
  expect((await admin.engine.sync()).state).toBe('synced');

  const setting: Fields = { ...initialSettingFields(admin.link.uid), ...settingPatch };
  await env.DB.prepare(
    `UPDATE records
     SET last_op_id = ?, updated_by = ?, fields = ?
     WHERE entity = 'setting' AND id = 'global'`,
  ).bind('seed-setting117', admin.link.deviceCode, JSON.stringify(setting)).run();

  const rowA = await rowOf('material', matA);
  const rowB = await rowOf('material', matB);
  const rowM = await rowOf('model', modelId);
  const rowS = await rowOf('setting', 'global');
  const fieldsA = JSON.parse(rowA.fields) as Fields;
  const fieldsB = JSON.parse(rowB.fields) as Fields;
  const fieldsM = JSON.parse(rowM.fields) as Fields;
  const fieldsS = JSON.parse(rowS.fields) as Fields;

  const changes: MergeChange117[] = [
    {
      entity: 'material',
      id: matA,
      revision: rowA.revision,
      fields: {
        ...fieldsA,
        active: true,
        presentations: JSON.stringify([presentationA, presentationB]),
      },
    },
    {
      entity: 'material',
      id: matB,
      revision: rowB.revision,
      fields: {
        ...fieldsB,
        active: false,
        mergedInto117: matA,
        presentations: JSON.stringify([]),
      },
    },
    {
      entity: 'model',
      id: modelId,
      revision: rowM.revision,
      fields: {
        ...fieldsM,
        recipe: JSON.stringify([{
          materialId: matA,
          measure: 'unidad',
          qty: '2',
          presentationId: presentationA.id,
          alternatives: [],
        }]),
      },
    },
    {
      entity: 'setting',
      id: 'global',
      revision: rowS.revision,
      fields: { ...fieldsS, depositPercent: 40, shelf117: null },
    },
  ];
  const baseSeq = await maxSeq();
  const plan: MergePlan117 = { opId: id('merge'), workshop, epoch, baseSeq, changes };
  return {
    admin,
    device,
    matA,
    matB,
    modelId,
    presentationA,
    presentationB,
    rowA,
    rowB,
    rowM,
    rowS,
    plan,
    baseSeq,
  };
}

describe('material-merge-store117 sobre D1', () => {
  it('aplica atómicamente dos materiales, el ramo y el stock, y devuelve recibo privado', async () => {
    const world = await seedMergeWorld();
    const beforeRows = [world.rowA, world.rowB, world.rowM, world.rowS];
    const logsBefore = await changeLogCount();
    const plan = world.plan;

    const receipt = appliedReceipt(await applyMerge117(env, world.device, plan));
    expect(receipt).toMatchObject({
      opId: plan.opId,
      workshop,
      epoch,
      baseSeq: world.baseSeq,
      deviceId: world.admin.link.deviceId,
      actor: world.admin.link.deviceCode,
      reversal: null,
      at: expect.any(String),
    });
    expect(receipt.identity).toMatch(/^[0-9a-f]{64}$/);

    const beforeFor = (entity: string, entityId: string): StoredRow => {
      const row = beforeRows.find((item) => item.entity === entity && item.id === entityId);
      if (!row) throw new Error(`Falta la fila previa ${entity}:${entityId}`);
      return row;
    };
    expect(receipt.changes).toEqual(plan.changes.map((change) => {
      const before = beforeFor(change.entity, change.id);
      return {
        entity: change.entity,
        id: change.id,
        revision: before.revision,
        fields: JSON.parse(before.fields),
        lastOpId: before.last_op_id,
        updatedBy: before.updated_by,
        seq: before.seq,
      };
    }));

    const headerRow = await rowOf('reserved', `merge117:header:${plan.opId}`);
    const header = JSON.parse(headerRow.fields) as { kind: string; at: string; count: number };
    expect(header).toMatchObject({
      kind: 'header',
      opId: plan.opId,
      workshop,
      epoch,
      baseSeq: world.baseSeq,
      deviceId: world.admin.link.deviceId,
      actor: world.admin.link.deviceCode,
      count: 4,
      reversal: null,
    });
    expect(header.at).toBe(receipt.at);

    const { results: beforeRowsStored } = await env.DB.prepare(
      `SELECT id FROM records
       WHERE entity = 'reserved' AND json_extract(fields, '$.kind') = 'before'
         AND json_extract(fields, '$.opId') = ?
       ORDER BY rowid`,
    ).bind(plan.opId).all<{ id: string }>();
    expect(beforeRowsStored.map(({ id: rowId }) => rowId)).toEqual(
      plan.changes.map((_, index) => `merge117:before:${plan.opId}:${index}`),
    );

    const { results: logRows } = await env.DB.prepare(
      "SELECT seq, entity, entity_id FROM change_log WHERE actor = ? AND at = ? AND kind = 'update' ORDER BY seq",
    ).bind(world.admin.link.deviceCode, header.at).all<{ seq: number; entity: string; entity_id: string }>();
    expect(logRows).toHaveLength(4);
    expect(await changeLogCount()).toBe(logsBefore + 4);

    for (const change of plan.changes) {
      const before = beforeFor(change.entity, change.id);
      const after = await rowOf(change.entity, change.id);
      expect(after).toMatchObject({
        revision: before.revision + 1,
        last_op_id: plan.opId,
        updated_by: world.admin.link.deviceCode,
        deleted_at: null,
      });
      expect(JSON.parse(after.fields)).toEqual(change.fields);
      const log = logRows.find((item) => item.entity === change.entity && item.entity_id === change.id);
      expect(log).toBeDefined();
      expect(after.seq).toBe(log?.seq);
    }
    const appliedSource = JSON.parse((await rowOf('material', world.matB)).fields) as Fields;
    expect(appliedSource['active']).toBe(false);
    expect(appliedSource['mergedInto117']).toBe(world.matA);
    const appliedTarget = JSON.parse((await rowOf('material', world.matA)).fields) as Fields;
    expect(Object.hasOwn(appliedTarget, 'mergedInto117')).toBe(false);

    expect(await listMergeReceipts117(env, world.device)).toEqual([receipt]);
  });

  it('no expone el recibo reservado en pull', async () => {
    const world = await seedMergeWorld();
    const receipt = appliedReceipt(await applyMerge117(env, world.device, world.plan));

    const pulled = await pull(env, world.device, 0, epoch);
    expect(pulled.epoch).toBe(epoch);
    expect(pulled.records.length).toBeGreaterThan(0);
    expect(pulled.records.some((record) =>
      String(record.entity) === 'reserved' || record.id.includes('merge117'),
    )).toBe(false);
    expect(pulled.records.every((record) =>
      ['setting', 'material', 'model', 'client', 'quote', 'order', 'payment'].includes(record.entity),
    )).toBe(true);
    expect(pulled.records.some((record) =>
      record.entity === 'material' && record.id === world.matA && record.revision === world.rowA.revision + 1,
    )).toBe(true);
    expect(await rowOf('reserved', `merge117:header:${world.plan.opId}`)).toBeDefined();
    expect(await listMergeReceipts117(env, world.device)).toEqual([receipt]);
  });

  it('responde duplicate al reintento exacto y conflict si cambia el plan o el opId', async () => {
    const world = await seedMergeWorld();
    const receipt = appliedReceipt(await applyMerge117(env, world.device, world.plan));
    const afterApply = await recordRows();
    const logsAfterApply = await changeLogCount();

    expect(await applyMerge117(env, world.device, world.plan)).toEqual({
      status: 'duplicate',
      receipt,
    });
    expect(await recordRows()).toEqual(afterApply);
    expect(await changeLogCount()).toBe(logsAfterApply);

    const changedPayload: MergePlan117 = {
      ...world.plan,
      changes: world.plan.changes.map((change, index) =>
        index === 0 ? { ...change, fields: { ...change.fields, name: 'Material ficticio A cambiado' } } : change,
      ),
    };
    expect(await applyMerge117(env, world.device, changedPayload)).toEqual({
      status: 'conflict',
      reason: 'op_id_mismatch',
    });

    const changedOpId: MergePlan117 = { ...world.plan, opId: id('merge') };
    expect(await applyMerge117(env, world.device, changedOpId)).toEqual({
      status: 'conflict',
      reason: 'stale_revision',
    });

    expect(await recordRows()).toEqual(afterApply);
    expect(await changeLogCount()).toBe(logsAfterApply);
    expect(await listMergeReceipts117(env, world.device)).toEqual([receipt]);
  });

  it('rechaza taller o epoch distintos y una sesión aislada de otro taller sin escribir', async () => {
    const world = await seedMergeWorld();
    const before = await recordRows();
    const logsBefore = await changeLogCount();

    expect(await applyMerge117(env, world.device, { ...world.plan, workshop: 'otro-taller' })).toEqual({
      status: 'conflict',
      reason: 'workshop_mismatch',
    });
    expect(await applyMerge117(env, world.device, { ...world.plan, epoch: 'otro-epoch' })).toEqual({
      status: 'conflict',
      reason: 'epoch_changed',
    });
    const isolatedEnv = { ...env, isolatedWorkshop: { id: 'taller-aislado' } } as unknown as Env;
    expect(await applyMerge117(isolatedEnv, world.device, world.plan)).toEqual({
      status: 'conflict',
      reason: 'workshop_mismatch',
    });

    await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'workshop_id'").bind('otro-taller').run();
    expect(await applyMerge117(env, world.device, world.plan)).toEqual({
      status: 'conflict',
      reason: 'workshop_mismatch',
    });
    await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'workshop_id'").bind(workshop).run();

    await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'epoch'").bind('otro-epoch').run();
    expect(await applyMerge117(env, world.device, world.plan)).toEqual({
      status: 'conflict',
      reason: 'epoch_changed',
    });
    await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'epoch'").bind(epoch).run();

    expect(await recordRows()).toEqual(before);
    expect(await changeLogCount()).toBe(logsBefore);
    expect(await listMergeReceipts117(env, world.device)).toEqual([]);
  });

  it('sólo un admin activo puede aplicar, revertir y listar recibos', async () => {
    const world = await seedMergeWorld();
    const helper = await collaboratorDevice();
    const beforeApply = await recordRows();

    expect(await applyMerge117(env, helper, world.plan)).toEqual({
      status: 'conflict',
      reason: 'admin_inactive',
    });
    expect(await listMergeReceipts117(env, helper)).toEqual([]);
    expect(await recordRows()).toEqual(beforeApply);

    const receipt = appliedReceipt(await applyMerge117(env, world.device, world.plan));
    const merged = await recordRows();

    const variants: ReadonlyArray<{ name: string; breakAdmin: () => Promise<void>; restoreAdmin: () => Promise<void> }> = [
      {
        name: 'dispositivo revocado',
        breakAdmin: async () => {
          await env.DB.prepare('UPDATE devices SET revoked_at = ? WHERE id = ?').bind(at, world.device.id).run();
        },
        restoreAdmin: async () => {
          await env.DB.prepare('UPDATE devices SET revoked_at = NULL WHERE id = ?').bind(world.device.id).run();
        },
      },
      {
        name: 'cuenta inactiva',
        breakAdmin: async () => {
          await env.DB.prepare("UPDATE accounts SET status = 'pendiente' WHERE uid = ?").bind(world.device.uid).run();
        },
        restoreAdmin: async () => {
          await env.DB.prepare("UPDATE accounts SET status = 'activa' WHERE uid = ?").bind(world.device.uid).run();
        },
      },
      {
        name: 'cuenta eliminada',
        breakAdmin: async () => {
          await env.DB.prepare('UPDATE accounts SET removed_at = ? WHERE uid = ?').bind(at, world.device.uid).run();
        },
        restoreAdmin: async () => {
          await env.DB.prepare('UPDATE accounts SET removed_at = NULL WHERE uid = ?').bind(world.device.uid).run();
        },
      },
      {
        name: 'cuenta no admin',
        breakAdmin: async () => {
          await env.DB.prepare("UPDATE accounts SET role = 'colaboradora' WHERE uid = ?").bind(world.device.uid).run();
        },
        restoreAdmin: async () => {
          await env.DB.prepare("UPDATE accounts SET role = 'admin' WHERE uid = ?").bind(world.device.uid).run();
        },
      },
      {
        name: 'cuenta fuera de allowlist',
        breakAdmin: async () => {
          await env.DB.prepare('DELETE FROM allowlist WHERE uid = ?').bind(world.device.uid).run();
        },
        restoreAdmin: async () => {
          await allow(world.device.uid);
        },
      },
    ];

    for (const variant of variants) {
      await variant.breakAdmin();
      expect(await undoMerge117(env, world.device, {
        opId: world.plan.opId,
        workshop,
        epoch,
        baseSeq: await maxSeq(),
      }), variant.name).toEqual({ status: 'conflict', reason: 'admin_inactive' });
      expect(await listMergeReceipts117(env, world.device), variant.name).toEqual([]);
      expect(await recordRows(), variant.name).toEqual(merged);
      await variant.restoreAdmin();
    }

    expect(await listMergeReceipts117(env, world.device)).toEqual([receipt]);
    const undone = appliedReceipt(await undoMerge117(env, world.device, {
      opId: world.plan.opId,
      workshop,
      epoch,
      baseSeq: await maxSeq(),
    }));
    expect(undone.reversal).toMatchObject({
      opId: `undo117:${world.plan.opId}`,
      actor: world.device.code,
    });
    expect(await listMergeReceipts117(env, world.device)).toEqual([undone]);
  });

  it('lista sólo recibos del taller autorizado aunque cambie la época y conserva el recibo persistente', async () => {
    const world = await seedMergeWorld();
    const receipt = appliedReceipt(await applyMerge117(env, world.device, world.plan));
    const helper = await collaboratorDevice();

    expect(await listMergeReceipts117(env, world.device)).toEqual([receipt]);
    expect(await listMergeReceiptListings117(env, world.device)).toEqual([{ receipt, canUndo: true }]);
    expect(await listMergeReceipts117(env, helper)).toEqual([]);

    await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'workshop_id'").bind('otro-taller').run();
    expect(await listMergeReceipts117(env, world.device)).toEqual([]);
    await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'workshop_id'").bind(workshop).run();

    await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'epoch'").bind('otro-epoch').run();
    expect(await listMergeReceipts117(env, world.device)).toEqual([receipt]);
    expect(await listMergeReceiptListings117(env, world.device)).toEqual([{ receipt, canUndo: true }]);
    expect(await listMergeReceipts117(env, helper)).toEqual([]);

    await env.DB.prepare('UPDATE devices SET revoked_at = ? WHERE id = ?').bind(at, world.device.id).run();
    expect(await listMergeReceipts117(env, world.device)).toEqual([]);
  });

  it('conserva y permite deshacer en época restaurada si el estado es exacto', async () => {
    const world = await seedMergeWorld();
    const receipt = appliedReceipt(await applyMerge117(env, world.device, world.plan));
    await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'epoch'").bind('epoch-restaurada').run();
    await env.DB.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('restored_at_seq', ?)")
      .bind(String(await maxSeq())).run();

    expect(await listMergeReceipts117(env, world.device)).toEqual([receipt]);
    expect(await listMergeReceiptListings117(env, world.device)).toEqual([{ receipt, canUndo: true }]);
    const undone = appliedReceipt(await undoMerge117(env, world.device, {
      opId: world.plan.opId,
      workshop,
      epoch: 'epoch-restaurada',
      baseSeq: await maxSeq(),
    }));
    expect(undone.reversal).toMatchObject({ opId: `undo117:${world.plan.opId}`, actor: world.device.code });
    expect(await listMergeReceiptListings117(env, world.device)).toEqual([{ receipt: undone, canUndo: false }]);
  });

  it('sigue visible aunque cambios posteriores bloqueen el deshacer', async () => {
    const world = await seedMergeWorld();
    const receipt = appliedReceipt(await applyMerge117(env, world.device, world.plan));
    await env.DB.prepare(
      `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields)
       VALUES ('model', ?, 1, 'late', ?, (SELECT COALESCE(MAX(seq), 0) + 1 FROM records),
               (SELECT COALESCE(MAX(seq), 0) + 1 FROM records), NULL, '{}')`,
    ).bind(id('mod'), world.device.code).run();
    expect(await maxSeq()).toBeGreaterThan(receipt.postSeq as number);
    expect(await listMergeReceiptListings117(env, world.device)).toEqual([{ receipt, canUndo: false }]);
    expect(await undoMerge117(env, world.device, {
      opId: world.plan.opId,
      workshop,
      epoch,
      baseSeq: await maxSeq(),
      undoOpId: id('undo'),
    })).toEqual({ status: 'conflict', reason: 'stale_post_seq' });
    expect(await listMergeReceipts117(env, world.device)).toEqual([receipt]);
    expect(await listMergeReceiptListings117(env, world.device)).toEqual([{ receipt, canUndo: false }]);
  });

  it('agrupa snapshots por opId y época originales sin mezclar ni exponer recibos incompletos', async () => {
    const world = await seedMergeWorld();
    const receipt = appliedReceipt(await applyMerge117(env, world.device, world.plan));
    const stored = await env.DB.prepare(
      `SELECT fields FROM records
       WHERE entity = 'reserved' AND json_extract(fields, '$.kind') = 'before'
         AND json_extract(fields, '$.opId') = ?
       ORDER BY rowid LIMIT 1`,
    ).bind(world.plan.opId).first<{ fields: string }>();
    const baseBefore = JSON.parse(stored?.fields ?? '{}') as Record<string, unknown>;
    const insertForged = async (suffix: string, patch: Record<string, unknown>) => {
      await env.DB.prepare(
        `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields)
         VALUES ('reserved', ?, 1, ?, ?, (SELECT COALESCE(MAX(seq), 0) FROM records),
                 (SELECT COALESCE(MAX(seq), 0) FROM records), NULL, ?)`,
      ).bind(
        `merge117:before:${world.plan.opId}:${suffix}`,
        world.plan.opId,
        world.device.code,
        JSON.stringify({ ...baseBefore, ...patch }),
      ).run();
    };
    await insertForged('ajena', { epoch: 'epoca-ajena', id: 'material-ajeno' });
    await insertForged('otro-taller', { workshop: 'otro-taller', id: 'material-ajeno' });
    expect(await listMergeReceipts117(env, world.device)).toEqual([receipt]);

    await env.DB.prepare('DELETE FROM records WHERE entity = ? AND id = ?')
      .bind('reserved', `merge117:before:${world.plan.opId}:3`).run();
    expect(await listMergeReceipts117(env, world.device)).toEqual([]);
    expect(await rowOf('reserved', `merge117:header:${world.plan.opId}`)).toBeDefined();
  });

  it('una revisión obsoleta o baseSeq vieja deja cero filas y cero asientos', async () => {
    const world = await seedMergeWorld();
    const before = await recordRows();
    const logsBefore = await changeLogCount();

    const staleRevision: MergePlan117 = {
      ...world.plan,
      changes: world.plan.changes.map((change, index) =>
        index === 0 ? { ...change, revision: change.revision - 1 } : change,
      ),
    };
    expect(await applyMerge117(env, world.device, staleRevision)).toEqual({
      status: 'conflict',
      reason: 'stale_revision',
    });
    expect(await recordRows()).toEqual(before);
    expect(await changeLogCount()).toBe(logsBefore);
    expect(await listMergeReceipts117(env, world.device)).toEqual([]);

    const staleBaseSeq: MergePlan117 = {
      ...world.plan,
      opId: id('merge'),
      baseSeq: world.plan.baseSeq - 1,
    };
    expect(await applyMerge117(env, world.device, staleBaseSeq)).toEqual({
      status: 'conflict',
      reason: 'stale_base_seq',
    });
    expect(await recordRows()).toEqual(before);
    expect(await changeLogCount()).toBe(logsBefore);
    expect(await listMergeReceipts117(env, world.device)).toEqual([]);
  });

  it('revierte exactamente, conserva el recibo y responde duplicate o already_reverted al repetir', async () => {
    const world = await seedMergeWorld();
    const receipt = appliedReceipt(await applyMerge117(env, world.device, world.plan));
    const logsBeforeUndo = await changeLogCount();
    const undoBaseSeq = await maxSeq();
    const undoOpId = `undo117:${world.plan.opId}`;

    const undoReceipt = appliedReceipt(await undoMerge117(env, world.device, {
      opId: world.plan.opId,
      workshop,
      epoch,
      baseSeq: undoBaseSeq,
    }));
    expect(undoReceipt).toEqual({
      ...receipt,
      reversal: {
        opId: undoOpId,
        actor: world.device.code,
        at: expect.any(String),
        baseSeq: undoBaseSeq,
      },
    });
    expect(undoReceipt.changes).toEqual(receipt.changes);
    expect(await changeLogCount()).toBe(logsBeforeUndo + 4);

    const beforeRows = [world.rowA, world.rowB, world.rowM, world.rowS];
    for (const change of world.plan.changes) {
      const before = beforeRows.find((row) => row.entity === change.entity && row.id === change.id);
      if (!before) throw new Error(`Falta la fila previa ${change.entity}:${change.id}`);
      const row = await rowOf(change.entity, change.id);
      expect(row).toMatchObject({
        revision: before.revision + 2,
        last_op_id: undoOpId,
        updated_by: world.device.code,
        deleted_at: null,
      });
      expect(JSON.parse(row.fields)).toEqual(JSON.parse(before.fields));
    }
    const restoredSource = JSON.parse((await rowOf('material', world.matB)).fields) as Fields;
    expect(restoredSource).toEqual(JSON.parse(world.rowB.fields));
    expect(Object.hasOwn(restoredSource, 'mergedInto117')).toBe(false);
    expect(restoredSource['active']).toBe(true);

    const headerRow = await rowOf('reserved', `merge117:header:${world.plan.opId}`);
    const header = JSON.parse(headerRow.fields) as { reversal: unknown };
    expect(headerRow.revision).toBe(2);
    expect(header.reversal).toEqual(undoReceipt.reversal);
    expect(await listMergeReceipts117(env, world.device)).toEqual([undoReceipt]);

    const afterUndo = await recordRows();
    const logsAfterUndo = await changeLogCount();
    expect(await undoMerge117(env, world.device, {
      opId: world.plan.opId,
      workshop,
      epoch,
      baseSeq: await maxSeq(),
    })).toEqual({ status: 'duplicate', receipt: undoReceipt });
    expect(await recordRows()).toEqual(afterUndo);
    expect(await changeLogCount()).toBe(logsAfterUndo);

    expect(await undoMerge117(env, world.device, {
      opId: world.plan.opId,
      workshop,
      epoch,
      baseSeq: await maxSeq(),
      undoOpId: id('undo'),
    })).toEqual({ status: 'conflict', reason: 'already_reverted' });
    expect(await recordRows()).toEqual(afterUndo);
    expect(await changeLogCount()).toBe(logsAfterUndo);
  });

  it('la reversión exige taller, epoch, admin activo y un recibo existente', async () => {
    const world = await seedMergeWorld();
    const receipt = appliedReceipt(await applyMerge117(env, world.device, world.plan));
    const afterApply = await recordRows();
    const logsAfterApply = await changeLogCount();
    const helper = await collaboratorDevice();
    const baseArgs = {
      opId: world.plan.opId,
      workshop,
      epoch,
      baseSeq: await maxSeq(),
    };

    expect(await undoMerge117(env, helper, baseArgs)).toEqual({
      status: 'conflict',
      reason: 'admin_inactive',
    });
    expect(await undoMerge117(env, world.device, { ...baseArgs, workshop: 'otro-taller' })).toEqual({
      status: 'conflict',
      reason: 'workshop_mismatch',
    });
    expect(await undoMerge117(env, world.device, { ...baseArgs, epoch: 'otro-epoch' })).toEqual({
      status: 'conflict',
      reason: 'epoch_changed',
    });
    expect(await undoMerge117(env, world.device, { ...baseArgs, opId: id('merge') })).toEqual({
      status: 'conflict',
      reason: 'unknown_receipt',
    });
    const isolatedEnv = { ...env, isolatedWorkshop: { id: 'taller-aislado' } } as unknown as Env;
    expect(await undoMerge117(isolatedEnv, world.device, baseArgs)).toEqual({
      status: 'conflict',
      reason: 'workshop_mismatch',
    });

    expect(await recordRows()).toEqual(afterApply);
    expect(await changeLogCount()).toBe(logsAfterApply);
    expect(await listMergeReceipts117(env, world.device)).toEqual([receipt]);
  });

  it('no revierte ni sobrescribe si hubo un cambio posterior en una fila', async () => {
    const world = await seedMergeWorld();
    const receipt = appliedReceipt(await applyMerge117(env, world.device, world.plan));

    await world.admin.engine.update('material', world.matA, { name: 'Material ficticio con cambio posterior' });
    expect((await world.admin.engine.sync()).state).toBe('synced');
    const changedRow = await rowOf('material', world.matA);
    expect(changedRow.revision).toBe(world.rowA.revision + 2);
    expect(JSON.parse(changedRow.fields)).toMatchObject({
      name: 'Material ficticio con cambio posterior',
      presentations: JSON.stringify([world.presentationA, world.presentationB]),
    });

    const beforeUndo = await recordRows();
    const logsBeforeUndo = await changeLogCount();
    expect(await undoMerge117(env, world.device, {
      opId: world.plan.opId,
      workshop,
      epoch,
      baseSeq: await maxSeq(),
      undoOpId: id('undo'),
    })).toEqual({ status: 'conflict', reason: 'stale_revision' });

    expect(await recordRows()).toEqual(beforeUndo);
    expect(await changeLogCount()).toBe(logsBeforeUndo);
    const header = JSON.parse((await rowOf('reserved', `merge117:header:${world.plan.opId}`)).fields) as { reversal: unknown };
    expect(header.reversal).toBeNull();
    expect(await listMergeReceipts117(env, world.device)).toEqual([receipt]);
  });

  it('una transacción fallida de apply o undo no deja recibo ni asiento parcial', async () => {
    const world = await seedMergeWorld();
    const before = await recordRows();
    const logsBefore = await changeLogCount();
    const applyTrigger = `fail_merge_${crypto.randomUUID().replaceAll('-', '')}`;
    await env.DB.prepare(
      `CREATE TRIGGER ${applyTrigger} BEFORE UPDATE ON records
       WHEN OLD.entity = 'material' AND OLD.id = '${world.matA}'
       BEGIN SELECT RAISE(ABORT, 'fallo_merge117'); END`,
    ).run();

    expect(await applyMerge117(env, world.device, world.plan)).toEqual({
      status: 'conflict',
      reason: 'stale_revision',
    });
    expect(await recordRows()).toEqual(before);
    expect(await changeLogCount()).toBe(logsBefore);
    expect(await listMergeReceipts117(env, world.device)).toEqual([]);
    expect(Object.hasOwn(JSON.parse((await rowOf('material', world.matB)).fields) as Fields, 'mergedInto117')).toBe(false);
    await env.DB.prepare(`DROP TRIGGER ${applyTrigger}`).run();

    const receipt = appliedReceipt(await applyMerge117(env, world.device, world.plan));
    const merged = await recordRows();
    expect((JSON.parse((await rowOf('material', world.matB)).fields) as Fields)['mergedInto117']).toBe(world.matA);
    const logsAfterMerge = await changeLogCount();
    const undoTrigger = `fail_undo_${crypto.randomUUID().replaceAll('-', '')}`;
    await env.DB.prepare(
      `CREATE TRIGGER ${undoTrigger} BEFORE UPDATE ON records
       WHEN OLD.entity = 'material' AND OLD.id = '${world.matA}'
       BEGIN SELECT RAISE(ABORT, 'fallo_undo117'); END`,
    ).run();
    const undoArgs = {
      opId: world.plan.opId,
      workshop,
      epoch,
      baseSeq: await maxSeq(),
    };

    expect(await undoMerge117(env, world.device, undoArgs)).toEqual({
      status: 'conflict',
      reason: 'stale_revision',
    });
    expect(await recordRows()).toEqual(merged);
    expect(await changeLogCount()).toBe(logsAfterMerge);
    expect(await listMergeReceipts117(env, world.device)).toEqual([receipt]);
    expect((JSON.parse((await rowOf('material', world.matB)).fields) as Fields)['mergedInto117']).toBe(world.matA);
    await env.DB.prepare(`DROP TRIGGER ${undoTrigger}`).run();

    const undone = appliedReceipt(await undoMerge117(env, world.device, undoArgs));
    expect(undone.reversal).toMatchObject({
      opId: `undo117:${world.plan.opId}`,
      actor: world.device.code,
    });
    const rolledBackSource = JSON.parse((await rowOf('material', world.matB)).fields) as Fields;
    expect(rolledBackSource).toEqual(JSON.parse(world.rowB.fields));
    expect(Object.hasOwn(rolledBackSource, 'mergedInto117')).toBe(false);
  });

  it('aplica y revierte más de diez ramos en un solo plan set-based', async () => {
    const admin = await adminClient();
    const device = deviceOf(admin);
    const modelIds = Array.from({ length: 12 }, () => id('mod'));

    for (let start = 0; start < modelIds.length; start += 6) {
      for (let index = start; index < Math.min(start + 6, modelIds.length); index += 1) {
        await admin.engine.create('model', modelIds[index]!, {
          createdBy: admin.link.uid,
          createdAt: '2026-11-13T18:00:00Z',
          name: `Ramo ficticio ${index + 1}`,
          active: true,
          recipe: JSON.stringify([{
            materialId: 'mat-ficticio',
            measure: 'unidad',
            qty: '1',
            alternatives: [],
          }]),
        });
      }
      expect((await admin.engine.sync()).state).toBe('synced');
    }

    const preRows = await Promise.all(modelIds.map((modelId) => rowOf('model', modelId)));
    const changes: MergeChange117[] = modelIds.map((modelId, index) => {
      const pre = preRows[index]!;
      const fields = JSON.parse(pre.fields) as Fields;
      return {
        entity: 'model',
        id: modelId,
        revision: pre.revision,
        fields: { ...fields, name: `Ramo fusionado ${index + 1}` },
      };
    });
    const plan: MergePlan117 = {
      opId: id('merge'),
      workshop,
      epoch,
      baseSeq: await maxSeq(),
      changes,
    };
    const logsBefore = await changeLogCount();
    const receipt = appliedReceipt(await applyMerge117(env, device, plan));
    expect(receipt.changes).toHaveLength(12);
    expect(await changeLogCount()).toBe(logsBefore + 12);

    const header = JSON.parse((await rowOf('reserved', `merge117:header:${plan.opId}`)).fields) as { at: string; count: number };
    expect(header.count).toBe(12);
    const logged = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM change_log WHERE actor = ? AND at = ? AND kind = 'update'",
    ).bind(admin.link.deviceCode, header.at).first<{ n: number }>();
    expect(logged?.n).toBe(12);

    for (const [index, change] of plan.changes.entries()) {
      const row = await rowOf('model', change.id);
      expect(row).toMatchObject({ revision: 2, last_op_id: plan.opId, updated_by: admin.link.deviceCode });
      expect(JSON.parse(row.fields).name).toBe(`Ramo fusionado ${index + 1}`);
    }

    const undoReceipt = appliedReceipt(await undoMerge117(env, device, {
      opId: plan.opId,
      workshop,
      epoch,
      baseSeq: await maxSeq(),
    }));
    expect(undoReceipt.changes).toHaveLength(12);
    expect(undoReceipt.reversal).toMatchObject({ opId: `undo117:${plan.opId}` });
    for (const [index, modelId] of modelIds.entries()) {
      const row = await rowOf('model', modelId);
      expect(row.revision).toBe(3);
      expect(row.last_op_id).toBe(`undo117:${plan.opId}`);
      expect(JSON.parse(row.fields).name).toBe(`Ramo ficticio ${index + 1}`);
    }
    expect(await listMergeReceipts117(env, device)).toEqual([undoReceipt]);
  });

  it('aplica y deshace alias de Compras en setting.stockAliases117 sin escrituras meta paralelas', async () => {
    const world = await seedMergeWorld();
    const pairFrom = formatStockKey541(world.matA, 'tallo', world.presentationA.id)!;
    const pairTo = formatStockKey541(world.matB, 'tallo', world.presentationB.id)!;
    const oldFrom = formatStockKey541(world.matA, 'tallo', 'previa')!;
    const oldTo = formatStockKey541(world.matB, 'tallo', 'previa')!;
    const previousAliases = encodeStockAliases117([[oldFrom, oldTo]])!;
    const next = encodeStockAliases117([[pairFrom, pairTo]])!;
    const settingFields = JSON.parse(world.rowS.fields) as Fields;
    await env.DB.prepare('UPDATE records SET fields = ? WHERE entity = ? AND id = ?')
      .bind(JSON.stringify({ ...settingFields, stockAliases117: previousAliases }), 'setting', 'global').run();
    const plan: MergePlan117 = {
      ...world.plan,
      requestIdentity: 'req-alias-apply-undo',
      changes: world.plan.changes.map((change) =>
        change.entity === 'setting' && change.id === 'global'
          ? { ...change, fields: { ...change.fields, stockAliases117: next } }
          : change,
      ),
    };
    const metaBefore = await env.DB.prepare('SELECT COUNT(*) AS n FROM meta').first<{ n: number }>();
    const receipt = appliedReceipt(await applyMerge117(env, world.device, plan));
    expect(receipt.postSeq).not.toBeNull();
    const appliedRow = JSON.parse((await rowOf('setting', 'global')).fields) as Fields;
    expect(appliedRow['stockAliases117']).toBe(next);
    expect(appliedRow['depositPercent']).toBe(40);
    const metaAfterApply = await env.DB.prepare('SELECT COUNT(*) AS n FROM meta').first<{ n: number }>();
    expect(metaAfterApply?.n).toBe(metaBefore?.n ?? 0);
    const metaAliasRows = await env.DB.prepare("SELECT COUNT(*) AS n FROM meta WHERE key LIKE 'stockAliases117%'")
      .first<{ n: number }>();
    expect(metaAliasRows?.n).toBe(0);

    const undone = appliedReceipt(await undoMerge117(env, world.device, {
      opId: plan.opId,
      workshop,
      epoch,
      baseSeq: await maxSeq(),
    }));
    expect(undone.reversal?.opId).toBe(`undo117:${plan.opId}`);
    const restoredRow = JSON.parse((await rowOf('setting', 'global')).fields) as Fields;
    expect(restoredRow['stockAliases117']).toBe(previousAliases);
    expect(restoredRow['depositPercent']).toBe(50);
    expect(restoredRow['shelf117']).toBeUndefined();
    expect(restoredRow).toEqual({ ...settingFields, stockAliases117: previousAliases });
    expect((await rowOf('reserved', `merge117:header:${plan.opId}`)).revision).toBe(2);
    const metaAfterUndo = await env.DB.prepare('SELECT COUNT(*) AS n FROM meta').first<{ n: number }>();
    expect(metaAfterUndo?.n).toBe(metaBefore?.n ?? 0);
    expect(undone.changes.find((change) => change.entity === 'setting')?.fields.stockAliases117).toBe(previousAliases);
  });

  it('guarda alias en setting aunque no haya cambio de saldo y los restaura al deshacer', async () => {
    const world = await seedMergeWorld();
    const fromKey = formatStockKey541(world.matA, 'tallo', world.presentationA.id)!;
    const toKey = formatStockKey541(world.matB, 'tallo', world.presentationB.id)!;
    const aliases = encodeStockAliases117([[fromKey, toKey]])!;
    const settingFields = JSON.parse(world.rowS.fields) as Fields;
    const plan: MergePlan117 = {
      opId: id('merge'),
      workshop,
      epoch,
      baseSeq: await maxSeq(),
      changes: [{
        entity: 'setting',
        id: 'global',
        revision: world.rowS.revision,
        fields: { ...settingFields, stockAliases117: aliases },
      }],
    };
    const receipt = appliedReceipt(await applyMerge117(env, world.device, plan));
    expect(receipt.baseSeq).toBe(plan.baseSeq);
    expect(receipt.postSeq).not.toBeNull();
    const applied = JSON.parse((await rowOf('setting', 'global')).fields) as Fields;
    expect(applied['stockAliases117']).toBe(aliases);
    expect(applied['shelf117']).toBeUndefined();
    expect(applied['depositPercent']).toBe(50);

    const undone = appliedReceipt(await undoMerge117(env, world.device, {
      opId: plan.opId,
      workshop,
      epoch,
      baseSeq: await maxSeq(),
    }));
    const restored = JSON.parse((await rowOf('setting', 'global')).fields) as Fields;
    expect(restored['stockAliases117']).toBeUndefined();
    expect(restored['shelf117']).toBeUndefined();
  });

  it('rechaza replay de alias con dispositivo revocado y conserva el recibo al restaurar época', async () => {
    const world = await seedMergeWorld();
    const fromKey = formatStockKey541(world.matA, 'tallo', world.presentationA.id)!;
    const toKey = formatStockKey541(world.matB, 'tallo', world.presentationB.id)!;
    const aliases = encodeStockAliases117([[fromKey, toKey]])!;
    const plan: MergePlan117 = {
      ...world.plan,
      requestIdentity: 'req-alias-epoch',
      changes: world.plan.changes.map((change) =>
        change.entity === 'setting' && change.id === 'global'
          ? { ...change, fields: { ...change.fields, stockAliases117: aliases } }
          : change,
      ),
    };
    const receipt = appliedReceipt(await applyMerge117(env, world.device, plan));
    expect(receipt.postSeq).not.toBeNull();
    expect(await applyMerge117(env, world.device, plan)).toEqual({ status: 'duplicate', receipt });
    expect(await listMergeReceipts117(env, world.device)).toEqual([receipt]);

    await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'epoch'").bind('epoch-restaurada').run();
    await env.DB.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('restored_at_seq', ?)")
      .bind(String(await maxSeq())).run();
    expect(await listMergeReceipts117(env, world.device)).toEqual([receipt]);
    expect(await listMergeReceiptListings117(env, world.device)).toEqual([{ receipt, canUndo: true }]);
    const preservedHeader = await rowOf('reserved', `merge117:header:${plan.opId}`);
    expect(JSON.parse(preservedHeader.fields)).toMatchObject({
      opId: plan.opId,
      epoch,
      identity: receipt.identity,
      requestIdentity: 'req-alias-epoch',
    });
    expect(await applyMerge117(env, world.device, plan)).toEqual({ status: 'conflict', reason: 'epoch_changed' });
    await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'epoch'").bind(epoch).run();
    expect(await listMergeReceipts117(env, world.device)).toEqual([receipt]);
    expect(await listMergeReceiptListings117(env, world.device)).toEqual([{ receipt, canUndo: true }]);

    await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'workshop_id'").bind('otro-taller').run();
    expect(await listMergeReceipts117(env, world.device)).toEqual([]);
    expect(await listMergeReceiptListings117(env, world.device)).toEqual([]);
    await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'workshop_id'").bind(workshop).run();

    await env.DB.prepare('UPDATE devices SET revoked_at = ? WHERE id = ?').bind(at, world.device.id).run();
    const afterApply = await recordRows();
    expect(await applyMerge117(env, world.device, plan)).toEqual({ status: 'conflict', reason: 'admin_inactive' });
    expect(await recordRows()).toEqual(afterApply);
    expect(await checkMergeReplay117(env, world.device, {
      opId: plan.opId,
      workshop,
      epoch,
      requestIdentity: 'req-alias-epoch',
    })).toEqual({ status: 'conflict', reason: 'admin_inactive' });
  });

  it('valida identidad de petición: mismo opId y payload duplica, argumento distinto no muta', async () => {
    const world = await seedMergeWorld();
    const fromKey = formatStockKey541(world.matA, 'tallo', world.presentationA.id)!;
    const toKey = formatStockKey541(world.matB, 'tallo', world.presentationB.id)!;
    const aliases = encodeStockAliases117([[fromKey, toKey]])!;
    const plan: MergePlan117 = {
      ...world.plan,
      requestIdentity: 'req-exacta',
      changes: world.plan.changes.map((change) =>
        change.entity === 'setting' && change.id === 'global'
          ? { ...change, fields: { ...change.fields, stockAliases117: aliases } }
          : change,
      ),
    };
    const receipt = appliedReceipt(await applyMerge117(env, world.device, plan));
    const after = await recordRows();

    expect(await checkMergeReplay117(env, world.device, {
      opId: plan.opId,
      workshop,
      epoch,
      requestIdentity: 'req-exacta',
    })).toEqual({ status: 'duplicate', receipt });
    expect(await applyMerge117(env, world.device, plan)).toEqual({ status: 'duplicate', receipt });

    const changedPayload: MergePlan117 = {
      ...plan,
      changes: plan.changes.map((change, index) =>
        index === 0 ? { ...change, fields: { ...change.fields, name: 'Nombre distinto' } } : change,
      ),
    };
    expect(await applyMerge117(env, world.device, changedPayload)).toEqual({ status: 'conflict', reason: 'op_id_mismatch' });
    expect(await applyMerge117(env, world.device, { ...plan, opId: id('merge') })).toEqual({
      status: 'conflict',
      reason: 'stale_revision',
    });
    expect(await recordRows()).toEqual(after);
    expect(await listMergeReceipts117(env, world.device)).toEqual([receipt]);
  });

  it('reintento exacto converge a duplicate si el primer commit gana antes de aplicar filas', async () => {
    const world = await seedMergeWorld();
    const plan: MergePlan117 = { ...world.plan, requestIdentity: 'req-interleave-filas' };
    let firstReceipt: MergeReceipt117 | undefined;
    const interleaved = envWithD1Interleave117(
      env,
      (query) => query.includes('LEFT JOIN records AS r'),
      async () => {
        const first = await applyMerge117(env, world.device, plan);
        expect(first.status).toBe('applied');
        firstReceipt = appliedReceipt(first);
      },
    );

    const replay = await applyMerge117(interleaved, world.device, plan);
    expect(firstReceipt).toBeDefined();
    expect(replay).toEqual({ status: 'duplicate', receipt: firstReceipt });
  });

  it('reintento exacto converge a duplicate si el primer commit gana antes del batch', async () => {
    const world = await seedMergeWorld();
    const plan: MergePlan117 = { ...world.plan, requestIdentity: 'req-interleave-batch' };
    let firstReceipt: MergeReceipt117 | undefined;
    const interleaved = envWithD1Interleave117(
      env,
      (query) => query === '#batch',
      async () => {
        const first = await applyMerge117(env, world.device, plan);
        expect(first.status).toBe('applied');
        firstReceipt = appliedReceipt(first);
      },
    );

    const replay = await applyMerge117(interleaved, world.device, plan);
    expect(firstReceipt).toBeDefined();
    expect(replay).toEqual({ status: 'duplicate', receipt: firstReceipt });
  });
});
