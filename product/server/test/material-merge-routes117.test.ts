import { applyD1Migrations, env, reset } from 'cloudflare:test';
import { beforeEach, describe, expect, it } from 'vitest';
import { formatStockKey541 } from '../../shared/src/domain/shelf117';
import { encodeStockAliases117 } from '../../shared/src/domain/stock-aliases117';
import type { Fields } from '../../shared/src/protocol/types';
import type { DeviceContext, Env } from '../src/env';
import {
  confirmMaterialMerge117,
  listMaterialMerges117,
  previewMaterialMerge117,
  undoMaterialMerge117,
} from '../src/material-merge-routes117';
import {
  applyMerge117,
  type MergePlan117,
  type MergeReceipt117,
} from '../src/material-merge-store117';
import { allow, deviceOf, materialFields, newClient, type TestClient } from './helpers';

let workshop: string;
let epoch: string;

const id = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;
const UTF8 = new TextEncoder();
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

async function adminClient(): Promise<TestClient> {
  const client = await newClient();
  await env.DB.prepare(
    `INSERT INTO accounts (uid, role, status, permissions) VALUES (?, 'admin', 'activa', '[]')
     ON CONFLICT(uid) DO UPDATE SET role = 'admin', status = 'activa', removed_at = NULL`,
  ).bind(client.link.uid).run();
  return client;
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

async function seedSettingWorld(): Promise<{ admin: TestClient; device: DeviceContext }> {
  const admin = await adminClient();
  const device = deviceOf(admin);
  await allow(admin.link.uid);
  const fields = initialSettingFields(admin.link.uid);
  await env.DB.prepare(
    `UPDATE records
     SET last_op_id = ?, updated_by = ?, fields = ?
     WHERE entity = 'setting' AND id = 'global'`,
  ).bind('seed-setting117', admin.link.deviceCode, JSON.stringify(fields)).run();
  return { admin, device };
}

async function seedMergeRouteWorld(): Promise<{
  admin: TestClient;
  device: DeviceContext;
  sourceId: string;
  targetId: string;
}> {
  const admin = await adminClient();
  const device = deviceOf(admin);
  await allow(admin.link.uid);
  const sourceId = id('mat');
  const targetId = id('mat');
  const modelId = id('mod');
  const sourcePresentation = {
    id: id('pre'),
    label: 'Actual',
    unitsPerPackage: 12,
    packagePriceCents: 2400,
    seasonPriceCents: 3000,
    base: true,
    active: true,
  };
  const targetPresentation = {
    id: id('pre'),
    label: 'Grande',
    recipeUnit: 'caja',
    unitsPerPackage: 6,
    packagePriceCents: 9000,
    size: 'Grande',
    active: true,
  };
  await admin.engine.create('material', sourceId, materialFields({
    name: 'Material ruta A',
    active: true,
    presentations: JSON.stringify([sourcePresentation]),
  }));
  await admin.engine.create('material', targetId, materialFields({
    name: 'Material ruta B',
    active: true,
    presentations: JSON.stringify([targetPresentation]),
  }));
  await admin.engine.create('model', modelId, {
    createdBy: admin.link.uid,
    createdAt: '2026-11-13T18:00:00Z',
    name: 'Ramo ruta',
    active: true,
    recipe: JSON.stringify([{
      materialId: targetId,
      measure: 'unidad',
      qty: '1',
      presentationId: targetPresentation.id,
      alternatives: [],
    }]),
  });
  expect((await admin.engine.sync()).state).toBe('synced');
  await env.DB.prepare(
    `UPDATE records
     SET last_op_id = ?, updated_by = ?, fields = ?
     WHERE entity = 'setting' AND id = 'global'`,
  ).bind('seed-setting117', admin.link.deviceCode, JSON.stringify(initialSettingFields(admin.link.uid))).run();
  return { admin, device, sourceId, targetId };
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

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', UTF8.encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function encodeBase64Url(value: string): string {
  let binary = '';
  for (const byte of UTF8.encode(value)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function previewTokenFor(payload: {
  workshop: string;
  sourceId: string;
  targetId: string;
  name: string | null;
  epoch: string;
  baseSeq: number;
  binnedAt: string;
}): Promise<{ token: string; digest: string }> {
  const canonical = JSON.stringify({
    v: 1,
    workshop: payload.workshop,
    sourceId: payload.sourceId,
    targetId: payload.targetId,
    name: payload.name,
    epoch: payload.epoch,
    baseSeq: payload.baseSeq,
    binnedAt: payload.binnedAt,
  });
  const digest = await sha256Hex(canonical);
  return { token: `mm117.${encodeBase64Url(canonical)}.${digest}`, digest };
}

function summarize(receipt: MergeReceipt117, canUndo = receipt.reversal === null) {
  return {
    opId: receipt.opId,
    workshop: receipt.workshop,
    epoch: receipt.epoch,
    baseSeq: receipt.baseSeq,
    at: receipt.at,
    changes: receipt.changes.map(({ entity, id: changeId, revision }) => ({
      entity,
      id: changeId,
      revision,
    })),
    reversal: receipt.reversal === null
      ? null
      : { opId: receipt.reversal.opId, at: receipt.reversal.at },
    canUndo,
  };
}

async function expectHttpError(
  promise: Promise<unknown>,
  code: string,
  reason: string,
): Promise<void> {
  try {
    await promise;
    throw new Error('Se esperaba un error HTTP.');
  } catch (error) {
    expect(error).toMatchObject({ code, extra: { reason } });
  }
}

describe('material-merge-routes117 sobre D1', () => {
  it('replay exacto de confirmación tras respuesta perdida; argumento distinto no muta y undo restaura alias', async () => {
    const { admin, device } = await seedSettingWorld();
    const rowS = await rowOf('setting', 'global');
    const settingFields = JSON.parse(rowS.fields) as Fields;
    const fromKey = formatStockKey541('mat-ruta-a', 'tallo', 'pre-1')!;
    const toKey = formatStockKey541('mat-ruta-b', 'tallo', 'pre-2')!;
    const aliases = encodeStockAliases117([[fromKey, toKey]])!;
    expect(aliases).not.toBeNull();
    const baseSeq = await maxSeq();
    const opId = id('merge');
    const { token, digest } = await previewTokenFor({
      workshop,
      sourceId: 'mat-ruta-a',
      targetId: 'mat-ruta-b',
      name: null,
      epoch,
      baseSeq,
      binnedAt: at,
    });
    const requestIdentity = await sha256Hex(`${opId}\u0000${digest}`);
    const plan: MergePlan117 = {
      opId,
      workshop,
      epoch,
      baseSeq,
      requestIdentity,
      changes: [{
        entity: 'setting',
        id: 'global',
        revision: rowS.revision,
        fields: { ...settingFields, stockAliases117: aliases },
      }],
    };
    const stored = await applyMerge117(env, device, plan);
    if (stored.status !== 'applied') throw new Error(`Se esperaba applied: ${JSON.stringify(stored)}`);
    const receipt = stored.receipt;
    const rowsAfterApply = await env.DB.prepare('SELECT * FROM records ORDER BY entity, id').all();
    const logsAfterApply = await env.DB.prepare('SELECT * FROM change_log ORDER BY seq').all();

    await expect(confirmMaterialMerge117(env, device, { previewToken: token, opId })).resolves.toEqual({
      status: 'duplicate',
      receipt: summarize(receipt),
    });
    expect((await env.DB.prepare('SELECT * FROM records ORDER BY entity, id').all()).results)
      .toEqual(rowsAfterApply.results);
    expect((await env.DB.prepare('SELECT * FROM change_log ORDER BY seq').all()).results)
      .toEqual(logsAfterApply.results);

    const other = await previewTokenFor({
      workshop,
      sourceId: 'mat-ruta-a',
      targetId: 'mat-ruta-c',
      name: null,
      epoch,
      baseSeq,
      binnedAt: '2026-12-18T10:00:01.000Z',
    });
    await expectHttpError(
      confirmMaterialMerge117(env, device, { previewToken: other.token, opId }),
      'epoch_changed',
      'op_id_mismatch',
    );
    await expectHttpError(
      confirmMaterialMerge117(env, device, { previewToken: token, opId: id('merge') }),
      'epoch_changed',
      'stale_preview',
    );
    expect((await env.DB.prepare('SELECT * FROM records ORDER BY entity, id').all()).results)
      .toEqual(rowsAfterApply.results);

    // Evidencia separada de material inexistente con baseSeq vigente: aquí sí debe ganar not_found.
    const missingMaterialToken = await previewTokenFor({
      workshop,
      sourceId: 'mat-ruta-a',
      targetId: 'mat-ruta-b',
      name: null,
      epoch,
      baseSeq: await maxSeq(),
      binnedAt: at,
    });
    await expectHttpError(
      confirmMaterialMerge117(env, device, { previewToken: missingMaterialToken.token, opId: id('merge') }),
      'not_found',
      'material_not_found',
    );
    expect((await env.DB.prepare('SELECT * FROM records ORDER BY entity, id').all()).results)
      .toEqual(rowsAfterApply.results);
    const heldEnv = { ...env, HOLD_MATERIAL_PRESENTATIONS117: 'true' } as Env;
    await expect(confirmMaterialMerge117(heldEnv, device, { previewToken: token, opId })).resolves.toEqual({
      status: 'duplicate',
      receipt: summarize(receipt),
    });
    await expectHttpError(
      confirmMaterialMerge117(heldEnv, device, { previewToken: token, opId: id('merge') }),
      'not_allowed',
      'writer_held',
    );
    expect((await env.DB.prepare('SELECT * FROM records ORDER BY entity, id').all()).results)
      .toEqual(rowsAfterApply.results);

    const appliedRow = JSON.parse((await rowOf('setting', 'global')).fields) as Fields;
    expect(appliedRow['stockAliases117']).toBe(aliases);
    await expectHttpError(
      undoMaterialMerge117(heldEnv, device, opId, { undoOpId: 'undo-hold-nuevo' }),
      'not_allowed',
      'writer_held',
    );
    expect((await env.DB.prepare('SELECT * FROM records ORDER BY entity, id').all()).results)
      .toEqual(rowsAfterApply.results);

    await expect(undoMaterialMerge117(env, device, opId, { undoOpId: 'undo-ruta-1' })).resolves.toMatchObject({
      status: 'applied',
      receipt: { opId, reversal: { opId: 'undo-ruta-1' } },
    });
    const restored = JSON.parse((await rowOf('setting', 'global')).fields) as Fields;
    expect(restored).toEqual(settingFields);
    expect(restored['stockAliases117']).toBeUndefined();

    await expect(undoMaterialMerge117(env, device, opId, { undoOpId: 'undo-ruta-1' })).resolves.toMatchObject({
      status: 'duplicate',
      receipt: { opId, reversal: { opId: 'undo-ruta-1' } },
    });
    await expect(undoMaterialMerge117(heldEnv, device, opId, { undoOpId: 'undo-ruta-1' })).resolves.toMatchObject({
      status: 'duplicate',
      receipt: { opId, reversal: { opId: 'undo-ruta-1' } },
    });
    await expectHttpError(
      undoMaterialMerge117(env, device, opId, { undoOpId: 'undo-ruta-2' }),
      'epoch_changed',
      'already_reverted',
    );
    const metaAliasRows = await env.DB.prepare("SELECT COUNT(*) AS n FROM meta WHERE key LIKE 'stockAliases117%'")
      .first<{ n: number }>();
    expect(metaAliasRows?.n).toBe(0);
  });

  it('lista sólo recibos del taller aunque cambie la época y conserva el recibo tras restaurar', async () => {
    const { admin, device } = await seedSettingWorld();
    expect(admin.link.uid.length).toBeGreaterThan(0);
    const rowS = await rowOf('setting', 'global');
    const settingFields = JSON.parse(rowS.fields) as Fields;
    const fromKey = formatStockKey541('mat-ruta-a', 'tallo', 'pre-1')!;
    const toKey = formatStockKey541('mat-ruta-b', 'tallo', 'pre-2')!;
    const aliases = encodeStockAliases117([[fromKey, toKey]])!;
    const plan: MergePlan117 = {
      opId: id('merge'),
      workshop,
      epoch,
      baseSeq: await maxSeq(),
      changes: [{
        entity: 'setting',
        id: 'global',
        revision: rowS.revision,
        fields: { ...settingFields, stockAliases117: aliases },
      }],
    };
    const stored = await applyMerge117(env, device, plan);
    if (stored.status !== 'applied') throw new Error('Se esperaba applied');
    expect(await listMaterialMerges117(env, device)).toEqual([summarize(stored.receipt)]);

    await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'epoch'").bind('otra-epoca').run();
    await env.DB.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('restored_at_seq', ?)")
      .bind(String(await maxSeq())).run();
    expect(await listMaterialMerges117(env, device)).toEqual([summarize(stored.receipt, true)]);
    expect(await rowOf('reserved', `merge117:header:${plan.opId}`)).toBeDefined();

    await expect(undoMaterialMerge117(env, device, plan.opId, { undoOpId: 'undo-epoca-restaurada' }))
      .resolves.toMatchObject({
        status: 'applied',
        receipt: { opId: plan.opId, canUndo: false, reversal: { opId: 'undo-epoca-restaurada' } },
      });
    await expect(listMaterialMerges117(env, device)).resolves.toMatchObject([
      { opId: plan.opId, canUndo: false, reversal: { opId: 'undo-epoca-restaurada' } },
    ]);
  });

  it('mantiene visible el recibo si cambios posteriores bloquean undo y oculta a otro taller o revocado', async () => {
    const { admin, device } = await seedSettingWorld();
    expect(admin.link.uid.length).toBeGreaterThan(0);
    const rowS = await rowOf('setting', 'global');
    const settingFields = JSON.parse(rowS.fields) as Fields;
    const aliases = encodeStockAliases117([[
      formatStockKey541('mat-ruta-a', 'tallo', 'pre-1')!,
      formatStockKey541('mat-ruta-b', 'tallo', 'pre-2')!,
    ]])!;
    const plan: MergePlan117 = {
      opId: id('merge'),
      workshop,
      epoch,
      baseSeq: await maxSeq(),
      changes: [{
        entity: 'setting',
        id: 'global',
        revision: rowS.revision,
        fields: { ...settingFields, stockAliases117: aliases },
      }],
    };
    const stored = await applyMerge117(env, device, plan);
    if (stored.status !== 'applied') throw new Error('Se esperaba applied');
    await env.DB.prepare(
      `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields)
       VALUES ('model', ?, 1, 'late', ?, (SELECT COALESCE(MAX(seq), 0) + 1 FROM records),
               (SELECT COALESCE(MAX(seq), 0) + 1 FROM records), NULL, '{}')`,
    ).bind(id('mod'), device.code).run();
    expect(await maxSeq()).toBeGreaterThan(stored.receipt.postSeq as number);
    expect(await listMaterialMerges117(env, device)).toEqual([summarize(stored.receipt, false)]);
    await expectHttpError(
      undoMaterialMerge117(env, device, plan.opId, { undoOpId: 'undo-tarde' }),
      'epoch_changed',
      'stale_preview',
    );
    expect(await listMaterialMerges117(env, device)).toEqual([summarize(stored.receipt, false)]);

    await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'workshop_id'").bind('otro-taller').run();
    expect(await listMaterialMerges117(env, device)).toEqual([]);
    await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'workshop_id'").bind(workshop).run();
    await env.DB.prepare('UPDATE devices SET revoked_at = ? WHERE id = ?').bind(at, device.id).run();
    expect(await listMaterialMerges117(env, device)).toEqual([]);
  });

  it('reintento exacto converge a duplicate si el primer commit gana antes de MAX(seq)', async () => {
    const { device, sourceId, targetId } = await seedMergeRouteWorld();
    const preview = await previewMaterialMerge117(env, device, { sourceId, targetId });
    const opId = id('merge');
    let firstResponse: Awaited<ReturnType<typeof confirmMaterialMerge117>> | undefined;
    const interleaved = envWithD1Interleave117(
      env,
      (query) => query.includes('AS max_seq FROM records') && query.includes("WHERE entity IN ('material'"),
      async () => {
        firstResponse = await confirmMaterialMerge117(env, device, {
          previewToken: preview.previewToken,
          opId,
        });
        expect(firstResponse.status).toBe('applied');
      },
    );

    const replay = await confirmMaterialMerge117(interleaved, device, {
      previewToken: preview.previewToken,
      opId,
    });
    expect(firstResponse).toBeDefined();
    expect(replay).toEqual({ status: 'duplicate', receipt: firstResponse?.receipt });
  });

  it('reintento exacto converge a duplicate si el primer commit gana antes del planner', async () => {
    const { device, sourceId, targetId } = await seedMergeRouteWorld();
    const preview = await previewMaterialMerge117(env, device, { sourceId, targetId });
    const opId = id('merge');
    let firstResponse: Awaited<ReturnType<typeof confirmMaterialMerge117>> | undefined;
    const interleaved = envWithD1Interleave117(
      env,
      (query) => query.includes('SELECT id, revision, fields FROM records')
        && query.includes("entity = 'material'"),
      async () => {
        firstResponse = await confirmMaterialMerge117(env, device, {
          previewToken: preview.previewToken,
          opId,
        });
        expect(firstResponse.status).toBe('applied');
      },
    );

    const replay = await confirmMaterialMerge117(interleaved, device, {
      previewToken: preview.previewToken,
      opId,
    });
    expect(firstResponse).toBeDefined();
    expect(replay).toEqual({ status: 'duplicate', receipt: firstResponse?.receipt });
  });
});
