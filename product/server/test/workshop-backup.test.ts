import { applyD1Migrations, env, reset } from 'cloudflare:test';
import type { WorkflowStep } from 'cloudflare:workers';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { formatStockKey541, encodeStock541, readStock541, type Stock541 } from '../../shared/src/domain/shelf117';
import {
 buildStockAliasIndex117,
 encodeStockAliases117,
 readStockAliases117,
} from '../../shared/src/domain/stock-aliases117';
import type { Fields } from '../../shared/src/protocol/types';
import {
 createQuoteMarks118,
 QUOTE_ARCHIVED_FIELD118,
 QUOTE_MARKS_ENTITY118,
} from '../../shared/src/domain/quote-marks118';
import {
 createOrderMarks118,
 ORDER_ARCHIVED_FIELD118,
 ORDER_MARKS_ENTITY118,
} from '../../shared/src/domain/order-marks118';
import { keyThumbprint, manifestKey, parseManifest } from '../src/backup-format';
import type { Env } from '../src/env';
import {
 applyMerge117,
 listMergeReceiptListings117,
 listMergeReceipts117,
 type MergePlan117,
} from '../src/material-merge-store117';
import { pull } from '../src/sync';
import { backupWorkshop, restoreWorkshop } from '../src/workshop-backup';
import { acceptedQuote, clientFields, deviceOf, materialFields, newClient, orderFields, paymentFields, quoteFields } from './helpers';

type MetaRow = { key: string; value: string | null };
type RecordRow = { entity: string; id: string; fields: string; deleted_at: string | number | null };

const step = {
 do: async (_name: string, callback: () => Promise<unknown>) => callback(),
} as unknown as WorkflowStep;

let workshop: string;
let projectId: string;
let privateKey: string;
let thumbprint: string;

const putMeta = async (db: D1Database, key: string, value: string): Promise<void> => {
 await db.prepare('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)').bind(key, value).run();
};

const metaRows = async (db: D1Database): Promise<MetaRow[]> =>
 (await db.prepare('SELECT key, value FROM meta ORDER BY key').all<MetaRow>()).results;

const recordRows = async (db: D1Database): Promise<RecordRow[]> =>
 (await db.prepare('SELECT entity, id, fields, deleted_at FROM records ORDER BY entity, id').all<RecordRow>()).results;

const snapshot = async (db: D1Database): Promise<{ meta: MetaRow[]; records: RecordRow[] }> => ({
 meta: await metaRows(db),
 records: await recordRows(db),
});

const metaMap = async (db: D1Database): Promise<Map<string, string | null>> =>
 new Map((await metaRows(db)).map((row) => [row.key, row.value]));

const resetDatabase = async (db: D1Database, owner: string, target: boolean): Promise<void> => {
 await putMeta(db, 'workshop_id', owner);
 await putMeta(db, 'firebase_project_id', projectId);
 await putMeta(db, 'backup_key_thumbprint', thumbprint);
 if (target) await putMeta(db, 'restore_ready', '1');
};

const kvKeys = async (kv: KVNamespace): Promise<string[]> =>
 (await kv.list()).keys.map(({ name }) => name).sort();

const readText = async (kv: KVNamespace, key: string): Promise<string> => {
 const value = await kv.get(key, 'text');
 if (value === null) throw new Error('Missing KV entry');
 return value;
};

const copyKv = async (source: KVNamespace, target: KVNamespace, skip: string): Promise<void> => {
 const { keys } = await source.list();
 for (const { name } of keys) {
  if (name === skip) continue;
  const value = await source.get(name, 'arrayBuffer');
  if (value !== null) await target.put(name, value);
 }
};

const seedRecords = async () => {
 const a = await newClient();
 const cid = 'cli-' + crypto.randomUUID();
 await a.engine.create('client', cid, clientFields(a));
 await a.engine.create('material', 'mat-' + crypto.randomUUID(), materialFields());
 await a.engine.sync();
 return { a, cid };
};

const chunkKeys = (text: string): string[] =>
 parseManifest(text).tables.flatMap((table) => table.chunks.map((chunk) => chunk.key));

const expectEpochChanged = (before: Map<string, string | null>, after: Map<string, string | null>): void => {
 const epochKeys = [...after.keys()].filter((key) => key.toLowerCase().includes('epoch'));
 expect(epochKeys.length).toBeGreaterThan(0);
 expect(epochKeys.some((key) => after.get(key) !== before.get(key))).toBe(true);
};

const tamperManifest = (text: string): string => {
 const tampered = JSON.stringify(JSON.parse(text) as unknown, (_key, value: unknown) =>
  typeof value === 'string' ? value + '.tampered' : value,
 );
 if (tampered === undefined) throw new Error('Could not tamper manifest');
 return tampered;
};

describe('workshop backup', () => {
 beforeAll(async () => {
  const publicJwk = env.BACKUP_PUBLIC_JWK;
  const privateJwk = env.TEST_BACKUP_PRIVATE_JWK;
  const project = env.FIREBASE_PROJECT_ID;
  if (!publicJwk || !privateJwk || !project) throw new Error('Missing backup test bindings');
  privateKey = privateJwk;
  projectId = project;
  thumbprint = await keyThumbprint(publicJwk);
 });

 beforeEach(async () => {
  await reset();
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
  await applyD1Migrations(env.OTHER_DB, env.TEST_MIGRATIONS);
  workshop = 'ws-' + crypto.randomUUID();
  await resetDatabase(env.DB, workshop, false);
  await resetDatabase(env.OTHER_DB, workshop, true);
  await env.KV.put('workshop_id', workshop);
 });

 it('rejects invalid backup preconditions without copying data', async () => {
  await seedRecords();
  const source = await snapshot(env.DB);
  const daily = '2026-12-15';

  await putMeta(env.DB, 'firebase_project_id', 'wrong-project');
  await expect(backupWorkshop(env, step, daily, workshop)).rejects.toThrow();
  expect(await kvKeys(env.KV)).toEqual(['workshop_id']);
  await putMeta(env.DB, 'firebase_project_id', projectId);

  await env.KV.put('workshop_id', 'other-workshop');
  await expect(backupWorkshop(env, step, daily, workshop)).rejects.toThrow();
  expect(await kvKeys(env.KV)).toEqual(['workshop_id']);
  await env.KV.put('workshop_id', workshop);

  await putMeta(env.DB, 'backup_key_thumbprint', 'wrong-thumbprint');
  await expect(backupWorkshop(env, step, daily, workshop)).rejects.toThrow();
  expect(await kvKeys(env.KV)).toEqual(['workshop_id']);
  await putMeta(env.DB, 'backup_key_thumbprint', thumbprint);

  await expect(backupWorkshop(env, step, 'mensual-2026-12', workshop)).rejects.toThrow();
  await expect(backupWorkshop(env, step, '2026-02-31', workshop)).rejects.toThrow();
  await expect(backupWorkshop(env, step, '2026-12', workshop)).rejects.toThrow();
  expect(await kvKeys(env.KV)).toEqual(['workshop_id']);
  expect(await snapshot(env.DB)).toEqual(source);
 });

 it('creates a daily backup once and rejects repeating it on the same completed day', async () => {
  await seedRecords();
  const receipt = await backupWorkshop(env, step, '2026-12-15', workshop);
  expect(receipt).toMatchObject({ workshop, project: projectId, thumbprint, id: '2026-12-15' });
  expect(typeof receipt.manifestHash).toBe('string');
  expect(receipt.manifestHash.length).toBeGreaterThan(0);

  const key = manifestKey('2026-12-15');
  const manifestText = await readText(env.KV, key);
  expect(chunkKeys(manifestText).length).toBeGreaterThan(0);

  const keys = await kvKeys(env.KV);
  const source = await snapshot(env.DB);
  await expect(backupWorkshop(env, step, '2026-12-15', workshop)).rejects.toThrow();
  expect(await kvKeys(env.KV)).toEqual(keys);
  expect(await readText(env.KV, key)).toBe(manifestText);
  expect(await snapshot(env.DB)).toEqual(source);
 });

 it('rejects restore when global setting is cleared but restore_ready remains', async () => {
    await seedRecords();
    const receipt = await backupWorkshop(env, step, '2026-12-15', workshop);
    await env.OTHER_DB.prepare('UPDATE records SET fields = ? WHERE entity = ? AND id = ?').bind('{}', 'setting', 'global').run();
    if ((await metaMap(env.OTHER_DB)).get('restore_ready') !== '1') throw new Error('expected restore_ready');
    const before = await snapshot(env.OTHER_DB);
    let rejected = false;
    try { await restoreWorkshop(env.KV, env.OTHER_DB, receipt, privateKey); } catch { rejected = true; }
    if (!rejected) throw new Error('expected restore rejection');
    if (JSON.stringify(await snapshot(env.OTHER_DB)) !== JSON.stringify(before)) throw new Error('expected unchanged target');
  });

  it('rejects wrong KV and target workshop mismatch before modifying the target', async () => {
  await seedRecords();
  const receipt = await backupWorkshop(env, step, '2026-12-15', workshop);
  const freshTarget = await snapshot(env.OTHER_DB);

  await copyKv(env.KV, env.OTHER_KV, 'workshop_id');
  await env.OTHER_KV.put('workshop_id', 'other-workshop');
  await expect(restoreWorkshop(env.OTHER_KV, env.OTHER_DB, receipt, privateKey)).rejects.toThrow();
  expect(await snapshot(env.OTHER_DB)).toEqual(freshTarget);

  await putMeta(env.OTHER_DB, 'workshop_id', 'other-workshop');
  const mismatchedTarget = await snapshot(env.OTHER_DB);
  await expect(restoreWorkshop(env.KV, env.OTHER_DB, receipt, privateKey)).rejects.toThrow();
  expect(await snapshot(env.OTHER_DB)).toEqual(mismatchedTarget);
 });

 it('restores a backup, preserves source erasure, advances epoch, and rejects replay to a live target', async () => {
  const { a, cid } = await seedRecords();
  const receipt = await backupWorkshop(env, step, '2026-12-15', workshop);
  await a.engine.remove('client', cid);
  await a.engine.sync();

  const afterCut = await snapshot(env.DB);
  const erased = afterCut.records.find((row) => row.entity === 'client' && row.id === cid);
  expect(erased).toBeDefined();
  expect(erased?.deleted_at).toBeTruthy();
  expect(erased?.fields).toBe('{}');
  expect(afterCut.records.some((row) => row.entity === 'material' && row.deleted_at === null)).toBe(true);

  const sourceMeta = await metaMap(env.DB);
  const targetBeforeMeta = await metaMap(env.OTHER_DB);
  await restoreWorkshop(env.KV, env.OTHER_DB, receipt, privateKey);

  expect(await snapshot(env.DB)).toEqual(afterCut);
  const targetRows = await recordRows(env.OTHER_DB);
  const restoredClient = targetRows.find((row) => row.entity === 'client' && row.id === cid);
  expect(restoredClient).toBeDefined();
  expect(restoredClient?.deleted_at).toBeTruthy(); expect(restoredClient?.fields).toBe('{}');
  const restoredMaterial = targetRows.find((row) => row.entity === 'material');
  expect(restoredMaterial).toBeDefined();
  expect(restoredMaterial?.deleted_at).toBeNull();

  const targetAfterMeta = await metaMap(env.OTHER_DB);
  expectEpochChanged(sourceMeta, targetAfterMeta);
  expectEpochChanged(targetBeforeMeta, targetAfterMeta);
  expect(targetAfterMeta.has('restore_ready')).toBe(false);

  const live = await snapshot(env.OTHER_DB);
  await expect(restoreWorkshop(env.KV, env.OTHER_DB, receipt, privateKey)).rejects.toThrow();
  expect(await snapshot(env.OTHER_DB)).toEqual(live);
 });

 it('rejects missing manifest, missing chunk, and tampered manifest atomically, then restores after repair', async () => {
  await seedRecords();
  const receipt = await backupWorkshop(env, step, '2026-12-15', workshop);
  const key = manifestKey('2026-12-15');
  const manifestText = await readText(env.KV, key);
  const [chunkKey] = chunkKeys(manifestText);
  if (chunkKey === undefined) throw new Error('Backup manifest has no chunks');
  const chunkValue = await env.KV.get(chunkKey, 'arrayBuffer');
  if (chunkValue === null) throw new Error('Missing KV entry');
  const freshTarget = await snapshot(env.OTHER_DB);

  await env.KV.delete(key);
  await expect(restoreWorkshop(env.KV, env.OTHER_DB, receipt, privateKey)).rejects.toThrow();
  expect(await snapshot(env.OTHER_DB)).toEqual(freshTarget);
  await env.KV.put(key, manifestText);

  await env.KV.delete(chunkKey);
  await expect(restoreWorkshop(env.KV, env.OTHER_DB, receipt, privateKey)).rejects.toThrow();
  expect(await snapshot(env.OTHER_DB)).toEqual(freshTarget);

  const tampered = tamperManifest(manifestText);
  expect(tampered).not.toBe(manifestText);
  await env.KV.put(key, tampered);
  await expect(restoreWorkshop(env.KV, env.OTHER_DB, receipt, privateKey)).rejects.toThrow();
  expect(await snapshot(env.OTHER_DB)).toEqual(freshTarget);

  await env.KV.put(chunkKey, chunkValue);
  await env.KV.put(key, manifestText);
  await restoreWorkshop(env.KV, env.OTHER_DB, receipt, privateKey);
  const restored = await recordRows(env.OTHER_DB);
  expect(restored.some((row) => row.entity === 'client' && row.deleted_at === null)).toBe(true);
  expect(restored.some((row) => row.entity === 'material' && row.deleted_at === null)).toBe(true);
 });

 it('preserves material presentations, decorations, and recipe references through backup and restore', async () => {
  const { a } = await seedRecords();
  const legacyMaterial = (await recordRows(env.DB)).find((row) => row.entity === 'material');
  if (!legacyMaterial) throw new Error('Missing legacy material');
  expect(JSON.parse(legacyMaterial.fields)).not.toHaveProperty('presentations');

  const materialId = 'mat-' + crypto.randomUUID();
  const modelId = 'model-' + crypto.randomUUID();
  const actualId = 'pres-actual';
  const grandeId = 'pres-grande';
  const pendienteId = 'pres-pendiente';
  const icon = 'flor-icono';
  const color = 'rosa-ficticio';
  const presentations = [
   {
    id: actualId,
    label: 'Actual',
    unitsPerPackage: 12,
    packagePriceCents: 2400,
    seasonPriceCents: 3000,
    base: true,
    active: true,
   },
   {
    id: grandeId,
    label: 'Grande',
    recipeUnit: 'caja',
    unitsPerPackage: 6,
    packagePriceCents: 9000,
    size: 'Grande',
    active: true,
   },
   {
    id: pendienteId,
    label: 'Pendiente',
    unitsPerPackage: 1,
    packagePriceCents: null,
    active: true,
   },
  ];
  const recipe = [
   {
    materialId,
    measure: 'unidad',
    qty: '2',
    alternatives: [],
    presentationId: grandeId,
   },
  ];

  await a.engine.create('material', materialId, materialFields({
   name: 'Material con presentaciones',
   icon,
   color,
   packagePriceCents: 2400,
   unitsPerPackage: 12,
   seasonPriceCents: 3000,
   presentations: JSON.stringify(presentations),
  }));
  await a.engine.create('model', modelId, {
   createdBy: a.link.uid,
   createdAt: '2026-11-13T18:00:00Z',
   name: 'Modelo con presentación',
   recipe: JSON.stringify(recipe),
   active: true,
  });
  await a.engine.sync();

  const syncedRows = await recordRows(env.DB);
  const syncedMaterial = syncedRows.find((row) => row.entity === 'material' && row.id === materialId);
  const syncedModel = syncedRows.find((row) => row.entity === 'model' && row.id === modelId);
  expect(syncedMaterial).toBeDefined();
  expect(syncedModel).toBeDefined();
  if (!syncedMaterial || !syncedModel) throw new Error('Sync rejected material or model');
  expect(syncedMaterial.deleted_at).toBeNull();
  expect(syncedModel.deleted_at).toBeNull();
  const syncedFields = JSON.parse(syncedMaterial.fields) as { icon?: unknown; color?: unknown; presentations?: string };
  expect(syncedFields.icon).toBe(icon);
  expect(syncedFields.color).toBe(color);
  expect(JSON.parse(syncedFields.presentations ?? 'null')).toEqual(presentations);
  expect(JSON.parse(JSON.parse(syncedModel.fields).recipe as string)).toEqual(recipe);

  const receipt = await backupWorkshop(env, step, '2026-12-15', workshop);
  await restoreWorkshop(env.KV, env.OTHER_DB, receipt, privateKey);

  const restoredRows = await recordRows(env.OTHER_DB);
  const restoredMaterial = restoredRows.find((row) => row.entity === 'material' && row.id === materialId);
  const restoredModel = restoredRows.find((row) => row.entity === 'model' && row.id === modelId);
  expect(restoredMaterial).toBeDefined();
  expect(restoredModel).toBeDefined();
  if (!restoredMaterial || !restoredModel) throw new Error('Missing restored material or model');
  expect(restoredMaterial.deleted_at).toBeNull();
  expect(restoredModel.deleted_at).toBeNull();
  expect(restoredMaterial.fields).toBe(syncedMaterial.fields);
  expect(restoredModel.fields).toBe(syncedModel.fields);

  const restoredFields = JSON.parse(restoredMaterial.fields) as { icon?: unknown; color?: unknown; presentations?: string };
  expect(restoredFields.icon).toBe(icon);
  expect(restoredFields.color).toBe(color);
  const restoredPresentations = JSON.parse(restoredFields.presentations ?? 'null');
  expect(restoredPresentations).toEqual(presentations);
  expect(restoredPresentations).toEqual([
   expect.objectContaining({
    id: actualId,
    label: 'Actual',
    unitsPerPackage: 12,
    packagePriceCents: 2400,
    seasonPriceCents: 3000,
    base: true,
    active: true,
   }),
   expect.objectContaining({
    id: grandeId,
    label: 'Grande',
    recipeUnit: 'caja',
    unitsPerPackage: 6,
    packagePriceCents: 9000,
    size: 'Grande',
    active: true,
   }),
   expect.objectContaining({
    id: pendienteId,
    label: 'Pendiente',
    unitsPerPackage: 1,
    packagePriceCents: null,
    active: true,
   }),
  ]);

  const restoredRecipe = JSON.parse(JSON.parse(restoredModel.fields).recipe as string);
  expect(restoredRecipe).toEqual(recipe);
  expect(restoredRecipe[0].presentationId).toBe(grandeId);

  const restoredLegacy = restoredRows.find((row) => row.entity === 'material' && row.id === legacyMaterial.id);
  expect(restoredLegacy).toBeDefined();
  if (!restoredLegacy) throw new Error('Missing restored legacy material');
  expect(restoredLegacy).toEqual(legacyMaterial);
  expect(JSON.parse(restoredLegacy.fields)).not.toHaveProperty('presentations');
 });

 it('restores global shelf per presentation, canonical aliases, private receipt, catalog, and historical snapshot', async () => {
  const admin = await newClient();
  await env.DB.prepare(
   `INSERT INTO accounts (uid, role, status, permissions) VALUES (?, 'admin', 'activa', '[]')
    ON CONFLICT(uid) DO UPDATE SET role = 'admin', status = 'activa', removed_at = NULL`,
  ).bind(admin.link.uid).run();
  const device = deviceOf(admin);

  const materialId = 'mat-' + crypto.randomUUID();
  const modelId = 'model-' + crypto.randomUUID();
  const clientId = 'cli-' + crypto.randomUUID();
  const quoteId = 'quote-' + crypto.randomUUID();
  const actualPresId = 'pres-' + crypto.randomUUID();
  const grandePresId = 'pres-' + crypto.randomUUID();
  const legacyPresId = 'pres-anterior';
  const materialName = 'Material catálogo ficticio';
  const presentations = [
   {
    id: actualPresId,
    label: 'Actual',
    unitsPerPackage: 12,
    packagePriceCents: 2400,
    seasonPriceCents: 3000,
    base: true,
    active: true,
   },
   {
    id: grandePresId,
    label: 'Grande',
    recipeUnit: 'caja',
    unitsPerPackage: 6,
    packagePriceCents: 9000,
    size: 'Grande',
    active: true,
   },
  ];
  const recipe = [
   {
    materialId,
    measure: 'unidad',
    qty: '2',
    alternatives: [],
    presentationId: grandePresId,
   },
  ];

  await admin.engine.create('material', materialId, materialFields({
   name: materialName,
   presentations: JSON.stringify(presentations),
  }));
  await admin.engine.create('model', modelId, {
   createdBy: admin.link.uid,
   createdAt: '2026-11-13T18:00:00Z',
   name: 'Modelo catálogo ficticio',
   recipe: JSON.stringify(recipe),
   active: true,
  });
  await admin.engine.create('client', clientId, clientFields(admin));
  const quote = quoteFields(admin, 1250, { clientId, title: 'Presupuesto histórico ficticio' });
  await admin.engine.create('quote', quoteId, quote);
  expect((await admin.engine.sync()).state).toBe('synced');

  const sourceMetaBefore = await metaMap(env.DB);
  const sourceEpoch = sourceMetaBefore.get('epoch');
  if (typeof sourceEpoch !== 'string' || sourceEpoch === '') throw new Error('Missing source epoch');

  const settingRow = await env.DB.prepare(
   "SELECT revision, fields FROM records WHERE entity = 'setting' AND id = 'global'",
  ).first<{ revision: number; fields: string }>();
  if (!settingRow) throw new Error('Missing global setting');
  const settingFields = JSON.parse(settingRow.fields) as Fields;

  const canonicalKey = formatStockKey541(materialId, 'tallo', actualPresId);
  const grandeKey = formatStockKey541(materialId, 'caja', grandePresId);
  const legacyKey = formatStockKey541(materialId, 'tallo', legacyPresId);
  if (canonicalKey === null || grandeKey === null || legacyKey === null) {
   throw new Error('Could not build stock keys');
  }
  const aliases = encodeStockAliases117([[legacyKey, canonicalKey]]);
  if (aliases === null) throw new Error('Could not encode stock aliases');
  expect(readStockAliases117(aliases)).toEqual([[legacyKey, canonicalKey]]);
  expect(buildStockAliasIndex117(aliases).resolve(legacyKey)).toBe(canonicalKey);

  const stockAt = Date.parse('2026-12-18T10:00:00.000Z');
  const shelf: Stock541 = {
   v: 1,
   modes: [[stockAt, 'Al entregar']],
   counts: [
    [stockAt, canonicalKey, 7],
    [stockAt, grandeKey, 3],
   ],
   bought: ['0123456789abcdef'],
  };
  const shelfField = encodeStock541(shelf);
  expect(readStock541(shelfField)).toEqual(shelf);

  const maxSeqRow = await env.DB.prepare(
   "SELECT COALESCE(MAX(seq), 0) AS n FROM records WHERE entity IN ('material', 'model', 'setting', 'quote', 'order')",
  ).first<{ n: number }>();
  const baseSeq = maxSeqRow?.n ?? 0;
  const opId = 'merge-' + crypto.randomUUID();
  const plan: MergePlan117 = {
   opId,
   workshop,
   epoch: sourceEpoch,
   baseSeq,
   changes: [{
    entity: 'setting',
    id: 'global',
    revision: settingRow.revision,
    fields: { ...settingFields, shelf117: shelfField, stockAliases117: aliases },
   }],
  };
  const mergeResult = await applyMerge117(env, device, plan);
  if (mergeResult.status !== 'applied') throw new Error('Expected merge apply');
  const privateReceipt = mergeResult.receipt;
  expect(privateReceipt).toMatchObject({
   opId,
   workshop,
   epoch: sourceEpoch,
   baseSeq,
   deviceId: device.id,
   actor: device.code,
   reversal: null,
  });
  expect(privateReceipt.identity).toMatch(/^[0-9a-f]{64}$/);
  expect(privateReceipt.postSeq).not.toBeNull();
  expect(privateReceipt.changes).toHaveLength(1);
  expect(privateReceipt.changes[0]?.fields).toEqual(settingFields);
  expect(await listMergeReceipts117(env, device)).toEqual([privateReceipt]);

  const sourceSnapshot = await snapshot(env.DB);
  const backupReceipt = await backupWorkshop(env, step, '2026-12-15', workshop);
  expect(backupReceipt).toMatchObject({ workshop, project: projectId, thumbprint, id: '2026-12-15' });
  expect(await snapshot(env.DB)).toEqual(sourceSnapshot);
  await restoreWorkshop(env.KV, env.OTHER_DB, backupReceipt, privateKey);

  expect(await snapshot(env.DB)).toEqual(sourceSnapshot);
  expect(await recordRows(env.OTHER_DB)).toEqual(sourceSnapshot.records);
  const targetMetaAfter = await metaMap(env.OTHER_DB);
  expectEpochChanged(sourceMetaBefore, targetMetaAfter);
  expect(targetMetaAfter.has('restore_ready')).toBe(false);
  const newEpoch = targetMetaAfter.get('epoch');
  if (typeof newEpoch !== 'string') throw new Error('Missing restored epoch');
  expect(newEpoch).not.toBe(sourceEpoch);
  expect(newEpoch).toMatch(/^[0-9a-f]{32}$/);

  const restoredRows = await recordRows(env.OTHER_DB);
  const restoredSettingRow = restoredRows.find((row) => row.entity === 'setting' && row.id === 'global');
  if (!restoredSettingRow) throw new Error('Missing restored setting');
  const restoredSetting = JSON.parse(restoredSettingRow.fields) as Fields;
  expect(restoredSetting['shelf117']).toBe(shelfField);
  expect(restoredSetting['stockAliases117']).toBe(aliases);
  expect(readStock541(restoredSetting['shelf117'])).toEqual(shelf);
  const restoredAliases = readStockAliases117(restoredSetting['stockAliases117']);
  expect(restoredAliases).toEqual([[legacyKey, canonicalKey]]);
  expect(encodeStockAliases117(restoredAliases)).toBe(aliases);
  expect(buildStockAliasIndex117(restoredAliases).resolve(legacyKey)).toBe(canonicalKey);

  const catalogEntities = ['material', 'model', 'client', 'quote'];
  expect(restoredRows.filter((row) => catalogEntities.includes(row.entity))).toEqual(
   sourceSnapshot.records.filter((row) => catalogEntities.includes(row.entity)),
  );
  const restoredMaterial = restoredRows.find((row) => row.entity === 'material' && row.id === materialId);
  const restoredQuote = restoredRows.find((row) => row.entity === 'quote' && row.id === quoteId);
  if (!restoredMaterial || !restoredQuote) throw new Error('Missing restored catalog or snapshot');
  expect(JSON.parse(restoredMaterial.fields)).toMatchObject({
   name: materialName,
   presentations: JSON.stringify(presentations),
  });
  const restoredQuoteFields = JSON.parse(restoredQuote.fields) as Fields;
  expect(restoredQuoteFields['lines']).toBe(quote['lines']);
  expect(restoredQuoteFields['references']).toBe(quote['references']);
  expect(restoredQuoteFields['finalPriceCents']).toBe(1250);

  const headerId = `merge117:header:${opId}`;
  const beforeId = `merge117:before:${opId}:0`;
  const sourceHeader = await env.DB.prepare(
   'SELECT entity, id, fields, deleted_at FROM records WHERE entity = ? AND id = ?',
  ).bind('reserved', headerId).first<RecordRow>();
  const restoredHeader = await env.OTHER_DB.prepare(
   'SELECT entity, id, fields, deleted_at FROM records WHERE entity = ? AND id = ?',
  ).bind('reserved', headerId).first<RecordRow>();
  const sourceBefore = await env.DB.prepare(
   'SELECT entity, id, fields, deleted_at FROM records WHERE entity = ? AND id = ?',
  ).bind('reserved', beforeId).first<RecordRow>();
  const restoredBefore = await env.OTHER_DB.prepare(
   'SELECT entity, id, fields, deleted_at FROM records WHERE entity = ? AND id = ?',
  ).bind('reserved', beforeId).first<RecordRow>();
  if (!sourceHeader || !restoredHeader || !sourceBefore || !restoredBefore) {
   throw new Error('Missing private receipt rows');
  }
  expect(restoredHeader).toEqual(sourceHeader);
  expect(restoredBefore).toEqual(sourceBefore);
  expect(JSON.parse(restoredHeader.fields)).toMatchObject({
   kind: 'header',
   opId,
   workshop,
   epoch: sourceEpoch,
   baseSeq,
   deviceId: device.id,
   actor: device.code,
   count: 1,
   reversal: null,
  });
  expect(JSON.parse(restoredBefore.fields)).toMatchObject({
   kind: 'before',
   opId,
   epoch: sourceEpoch,
   entity: 'setting',
   id: 'global',
  });

  const restoredEnv = { ...env, DB: env.OTHER_DB } as unknown as Env;
  expect(await listMergeReceipts117(env, device)).toEqual([privateReceipt]);
  expect(await listMergeReceipts117(restoredEnv, device)).toEqual([privateReceipt]);
  const restoredListings = await listMergeReceiptListings117(restoredEnv, device);
  expect(restoredListings).toEqual([{ receipt: privateReceipt, canUndo: true }]);
  const restoredReceipt = restoredListings[0]?.receipt;
  if (!restoredReceipt) throw new Error('Missing restored merge receipt');
  expect(restoredReceipt.opId).toBe(opId);
  expect(restoredReceipt.changes).toEqual([
   expect.objectContaining({
    entity: 'setting',
    id: 'global',
    fields: settingFields,
   }),
  ]);
  const otherScopeEnv = {
   ...restoredEnv,
   isolatedWorkshop: { id: 'other-workshop' },
  } as unknown as Env;
  expect(await listMergeReceiptListings117(otherScopeEnv, device)).toEqual([]);

  const pulled = await pull(restoredEnv, device, 0, newEpoch);
  expect(pulled.epoch).toBe(newEpoch);
  expect(pulled.records.length).toBeGreaterThan(0);
  expect(pulled.records.some((record) =>
   String(record.entity) === 'reserved' || record.id.includes('merge117'),
  )).toBe(false);
  expect(pulled.records.every((record) =>
   ['setting', 'material', 'model', 'client', 'quote', 'order', 'payment'].includes(record.entity),
  )).toBe(true);

  const pulledSetting = pulled.records.find((record) => record.entity === 'setting' && record.id === 'global');
  if (!pulledSetting) throw new Error('Missing pulled setting');
  expect(pulledSetting.fields['shelf117']).toBe(shelfField);
  expect(pulledSetting.fields['stockAliases117']).toBe(aliases);
  const pulledMaterial = pulled.records.find((record) => record.entity === 'material' && record.id === materialId);
  const pulledModel = pulled.records.find((record) => record.entity === 'model' && record.id === modelId);
  const pulledQuote = pulled.records.find((record) => record.entity === 'quote' && record.id === quoteId);
  if (!pulledMaterial || !pulledModel || !pulledQuote) {
   throw new Error('Missing normal pulled data');
  }
  expect(pulledMaterial.fields['name']).toBe(materialName);
  expect(pulledMaterial.fields['presentations']).toBe(JSON.stringify(presentations));
  expect(pulledModel.fields['recipe']).toBe(JSON.stringify(recipe));
  expect(pulledQuote.fields['lines']).toBe(quote['lines']);
  expect(pulledQuote.fields['references']).toBe(quote['references']);
 });

 it('preserves a quote and its quoteMarks118 sidecar exactly through backup and restore', async () => {
  const { a } = await seedRecords();
  const quoteId = 'quote-' + crypto.randomUUID();
  const quote = quoteFields(a, 1250, { title: 'Cotización con marca ficticia' });
  const archivedAt = '2026-11-20T12:00:00Z';
  const marks = createQuoteMarks118(quoteId, a.link.uid, '2026-11-13T18:00:00Z', {
   [QUOTE_ARCHIVED_FIELD118]: archivedAt,
  });
  await a.engine.create('quote', quoteId, quote);
  await a.engine.create(QUOTE_MARKS_ENTITY118, quoteId, marks);
  expect((await a.engine.sync()).state).toBe('synced');

  const sourceRows = await recordRows(env.DB);
  const quoteBefore = sourceRows.find((row) => row.entity === 'quote' && row.id === quoteId);
  const markBefore = sourceRows.find((row) => row.entity === QUOTE_MARKS_ENTITY118 && row.id === quoteId);
  if (!quoteBefore || !markBefore) throw new Error('Missing quote or quoteMarks118 before backup');
  expect(quoteBefore.deleted_at).toBeNull();
  expect(markBefore.deleted_at).toBeNull();
  expect(JSON.parse(quoteBefore.fields)).toEqual(quote);
  expect(JSON.parse(markBefore.fields)).toEqual(marks);

  const receipt = await backupWorkshop(env, step, '2026-12-15', workshop);
  await restoreWorkshop(env.KV, env.OTHER_DB, receipt, privateKey);

  const restoredRows = await recordRows(env.OTHER_DB);
  const restoredQuote = restoredRows.find((row) => row.entity === 'quote' && row.id === quoteId);
  const restoredMark = restoredRows.find((row) => row.entity === QUOTE_MARKS_ENTITY118 && row.id === quoteId);
  expect(restoredQuote).toEqual(quoteBefore);
  expect(restoredMark).toEqual(markBefore);
  expect(JSON.parse(restoredMark!.fields)).toEqual(marks);
  expect(JSON.parse(restoredQuote!.fields)).toEqual(quote);
 });

 it('preserves a real order, archived orderMarks118, and fictitious payment exactly through backup and restore', async () => {
  const { a } = await seedRecords();
  const quoteId = 'quote-' + crypto.randomUUID();
  const accepted = await acceptedQuote(a, quoteId, 1250);
  const orderId = 'order-' + crypto.randomUUID();
  const order = orderFields(a, quoteId, accepted, {
   folio: `${a.link.deviceCode}-0001`,
  });
  await a.engine.createOrder(orderId, order);
  const paymentId = 'payment-' + crypto.randomUUID();
  const payment = paymentFields(a, orderId, 400, {
   method: 'efectivo', effectiveDate: '2026-11-13', note: 'Pago ficticio para respaldo',
  });
  await a.engine.appendPayment(paymentId, payment);
  expect((await a.engine.sync()).state).toBe('synced');

  // Mark the synced order as delivered so the archived sidecar passes the Worker state guard.
  const deliveredAt = '2026-11-20T12:00:00.000Z';
  await env.DB.prepare(
   "UPDATE records SET fields = json_set(fields, '$.state', 'entregado', '$.deliveredAt', ?) WHERE entity = 'order' AND id = ?",
  ).bind(deliveredAt, orderId).run();
  const archivedAt = '2026-11-20T13:00:00Z';
  const marks = createOrderMarks118(orderId, a.link.uid, '2026-11-20T13:00:00Z', {
   [ORDER_ARCHIVED_FIELD118]: archivedAt,
  });
  await a.engine.create(ORDER_MARKS_ENTITY118, orderId, marks);
  expect((await a.engine.sync()).state).toBe('synced');

  const sourceRows = await recordRows(env.DB);
  const orderBefore = sourceRows.find((row) => row.entity === 'order' && row.id === orderId);
  const markBefore = sourceRows.find((row) => row.entity === ORDER_MARKS_ENTITY118 && row.id === orderId);
  const paymentBefore = sourceRows.find((row) => row.entity === 'payment' && row.id === paymentId);
  if (!orderBefore || !markBefore || !paymentBefore) {
   throw new Error(`Missing before backup: order=${Boolean(orderBefore)} mark=${Boolean(markBefore)} payment=${Boolean(paymentBefore)} rows=${sourceRows.map((row) => `${row.entity}:${row.id}`).join(',')}`);
  }
  expect(orderBefore.deleted_at).toBeNull();
  expect(markBefore.deleted_at).toBeNull();
  expect(paymentBefore.deleted_at).toBeNull();
  expect(JSON.parse(orderBefore.fields)).toMatchObject({ state: 'entregado', deliveredAt, folio: order.folio });
  expect(JSON.parse(markBefore.fields)).toEqual(marks);
  expect(JSON.parse(paymentBefore.fields)).toEqual(payment);

  const receipt = await backupWorkshop(env, step, '2026-12-15', workshop);
  await restoreWorkshop(env.KV, env.OTHER_DB, receipt, privateKey);

  const restoredRows = await recordRows(env.OTHER_DB);
  const restoredOrder = restoredRows.find((row) => row.entity === 'order' && row.id === orderId);
  const restoredMark = restoredRows.find((row) => row.entity === ORDER_MARKS_ENTITY118 && row.id === orderId);
  const restoredPayment = restoredRows.find((row) => row.entity === 'payment' && row.id === paymentId);
  expect(restoredOrder).toEqual(orderBefore);
  expect(restoredMark).toEqual(markBefore);
  expect(restoredPayment).toEqual(paymentBefore);
  expect(JSON.parse(restoredMark!.fields)).toEqual(marks);
  expect(JSON.parse(restoredPayment!.fields)).toEqual(payment);
 });
});
