import { applyD1Migrations, env, reset } from 'cloudflare:test';
import type { WorkflowStep } from 'cloudflare:workers';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { keyThumbprint, manifestKey, parseManifest } from '../src/backup-format';
import { backupWorkshop, restoreWorkshop } from '../src/workshop-backup';
import { clientFields, materialFields, newClient } from './helpers';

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
});
