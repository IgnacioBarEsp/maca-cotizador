import { PROTOCOL_VERSION, type Fields } from '../../shared/src/protocol/types';
import type { Env } from './env';
import { guardIsolatedWorkshop } from './index';
import { authenticate, currentEpoch } from './auth';
import { push } from './sync';
import { countingDb, QueryBudget } from './db-budget';
import { putImage } from './images';
import { planSeed } from './seed-plan';
import type { SeedRow } from './seed-plan';

export interface SeedResult {
  source: string;
  id: string;
  status: 'created' | 'repeat' | 'edited' | 'conflict' | 'pending';
}

interface SeedRecord {
  entity: 'material' | 'model';
  id: string;
  deleted: boolean;
  fields: Fields;
}

interface PreRead {
  fields: string;
  deleted_at: string | null;
}

interface PreInfo {
  fields: Fields | null;
  deleted: boolean;
  conflict: boolean;
}

type ExistingClass = 'conflict' | 'edited' | 'repeat';

function fail(): never {
  throw new Error('seed apply failed');
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFieldsObject(value: unknown): value is Fields {
  if (!isObject(value)) return false;
  for (const key of Object.keys(value)) {
    const v = value[key];
    if (
      v !== null &&
      typeof v !== 'string' &&
      typeof v !== 'number' &&
      typeof v !== 'boolean'
    ) {
      return false;
    }
  }
  return true;
}

function parseFieldsJson(raw: string): Fields | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    return isFieldsObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function parsePushRecord(
  value: unknown,
  entity: SeedRow['entity'],
  id: string,
): SeedRecord | undefined {
  if (!isObject(value)) return undefined;
  if (typeof value.id === 'string' && value.id !== id) return undefined;
  if (typeof value.entity === 'string' && value.entity !== entity) return undefined;
  const fields = value.fields;
  if (!isFieldsObject(fields)) return undefined;
  return {
    entity,
    id,
    deleted: value.deleted === true,
    fields,
  };
}

function firstPushResult(pushed: unknown): Record<string, unknown> | null {
  if (!isObject(pushed)) return null;
  const results = pushed.results;
  if (!Array.isArray(results)) return null;
  const first: unknown = results[0];
  return isObject(first) ? first : null;
}

function canonical(value: Fields[string] | undefined): string {
  if (value === null || value === undefined) return 'z';
  if (typeof value === 'string') return 's:' + value;
  if (typeof value === 'number') return 'n:' + String(value);
  return value ? 'b:1' : 'b:0';
}

function sameBusinessFields(existing: Fields, expected: Fields): boolean {
  const keys = new Set<string>([
    ...Object.keys(existing),
    ...Object.keys(expected),
  ]);
  for (const key of keys) {
    if (key === 'createdBy' || key === 'createdAt') continue;
    if (canonical(existing[key]) !== canonical(expected[key])) return false;
  }
  return true;
}

function classifyExisting(
  row: SeedRow,
  existingFields: Fields | null,
  deleted: boolean,
): ExistingClass {
  if (deleted || existingFields === null) return 'conflict';
  const digest = existingFields.seedDigest;
  if (typeof digest !== 'string' || digest !== row.digest) return 'conflict';
  return sameBusinessFields(existingFields, row.fields) ? 'repeat' : 'edited';
}

function parseList(value: unknown): unknown[] | null {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return null;
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function findOption(
  fields: Fields,
  field: string,
  id: string,
): Record<string, unknown> | null {
  const arr = parseList(fields[field]);
  if (!arr) return null;
  let found: Record<string, unknown> | null = null;
  for (const item of arr) {
    if (!isObject(item) || item.id !== id) continue;
    if (found !== null) return null;
    found = item;
  }
  if (found === null || found.active !== true) return null;
  return found;
}


function validateRecipeLine(
  line: unknown,
  materials: Map<string, SeedRecord>,
): boolean {
  if (!isObject(line)) return false;
  const materialId = line.materialId;
  if (typeof materialId !== 'string') return false;
  const measure = line.measure;
  if (measure !== 'unidad' && measure !== 'paquete') return false;
  if (typeof line.qty !== 'string') return false;

  const rec = materials.get(materialId);
  if (!rec || rec.deleted) return false;
  const fields = rec.fields;
  if (fields.active !== true) return false;

  const basePrice = fields.packagePriceCents;
  let priceOk = typeof basePrice === 'number' && Number.isFinite(basePrice);

  const presentationId = line.presentationId;
  if (presentationId !== undefined && presentationId !== null) {
    if (typeof presentationId !== 'string') return false;
    const option = findOption(fields, 'presentations', presentationId);
    if (!option) return false;
    if (
      option.colorId !== undefined &&
      option.colorId !== null &&
      option.colorId !== line.colorId
    ) {
      return false;
    }
    const optionPrice = option.packagePriceCents;
    if (typeof optionPrice !== 'number' || !Number.isFinite(optionPrice)) {
      return false;
    }
    priceOk = true;
  }

  const colorId = line.colorId;
  if (colorId !== undefined && colorId !== null) {
    if (typeof colorId !== 'string') return false;
    if (!findOption(fields, 'colors', colorId)) return false;
  }

  return priceOk;
}

function modelDependenciesOk(
  row: SeedRow,
  materials: Map<string, SeedRecord>,
): boolean {
  const raw = row.fields.recipe;
  if (typeof raw !== 'string') return false;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return false;
  }
  if (!Array.isArray(parsed)) return false;
  for (const line of parsed) {
    if (!validateRecipeLine(line, materials)) return false;
  }
  return true;
}

async function readPre(env: Env, row: SeedRow): Promise<PreInfo | null> {
  const raw = await env.DB
    .prepare('SELECT fields,deleted_at FROM records WHERE entity=? AND id=?')
    .bind(row.entity, row.id)
    .first<PreRead>();
  if (raw === null || raw === undefined) return null;
  const fields = parseFieldsJson(raw.fields);
  const deleted = raw.deleted_at !== null;
  const conflict =
    deleted || fields === null || fields.seedDigest !== row.digest;
  return { fields, deleted, conflict };
}

async function writePhoto(
  env: Env,
  photo: NonNullable<SeedRow['photo']>,
): Promise<void> {
  const body = new Uint8Array(photo.bytes);
  await putImage(
    env,
    photo.key,
    new Request('https://seed.invalid', {
      method: 'PUT',
      headers: { 'content-type': photo.type },
      body,
    }),
  );
}

async function recheckAccess(
  env: Env,
  request: Request,
  deviceId: string,
  deviceUid: string,
  epoch: string,
  workshop: string,
): Promise<void> {
  if (env.isolatedWorkshop?.id !== workshop) fail();
  await guardIsolatedWorkshop(env);
  const again = await authenticate(env, request);
  if (
    !again ||
    again.role !== 'admin' ||
    again.id !== deviceId ||
    again.uid !== deviceUid
  ) {
    fail();
  }
  const current = await currentEpoch(env);
  if (!current || current.epoch !== epoch) fail();
}

async function applySeedInner(
  env: Env,
  request: Request,
  raw: string,
  approval: string,
  epoch: string,
  offset: number = 0,
): Promise<SeedResult[]> {
  if (!epoch.trim() || !Number.isInteger(offset) || offset < 0) fail();
  const budget = new QueryBudget();
  env = { ...env, DB: countingDb(env.DB, budget) };
  const plan = await planSeed(raw);

  if (env.isolatedWorkshop?.id !== plan.workshop) fail();
  await guardIsolatedWorkshop(env);

  const device = await authenticate(env, request);
  if (
    !device ||
    device.role !== 'admin' ||
    typeof device.id !== 'string' ||
    typeof device.uid !== 'string'
  ) {
    fail();
  }

  if (approval !== plan.approval) fail();

  const current = await currentEpoch(env);
  if (!current || current.epoch !== epoch) fail();

  if (plan.issues.some((issue) => issue.reason !== 'repeat')) fail();

  const ordered: SeedRow[] = [
    ...plan.rows.filter((row) => row.entity === 'material'),
    ...plan.rows.filter((row) => row.entity === 'model'),
  ];

  const materials = new Map<string, SeedRecord>();
  const results: SeedResult[] = [];

  for (const row of ordered.slice(offset, offset + 2)) {
    await recheckAccess(
      env,
      request,
      device.id,
      device.uid,
      epoch,
      plan.workshop,
    );

    const photo = row.photo;

    const dependencies: { id: string; revision: number }[] = [];
    if (row.entity === 'model') {
      const recipe = JSON.parse(row.fields.recipe as string) as { materialId: string }[];
      const ids = [...new Set(recipe.map((line) => line.materialId))];
      const fetched = await env.DB.prepare(
        "SELECT id, revision, fields FROM records WHERE entity='material' AND deleted_at IS NULL AND id IN (SELECT value FROM json_each(?))",
      )
        .bind(JSON.stringify(ids))
        .all<{ id: string; revision: number; fields: string }>();
      materials.clear();
      for (const record of fetched.results) {
        const fields = parseFieldsJson(record.fields);
        if (!fields) continue;
        const planned = ordered.find(
          (candidate) => candidate.entity === 'material' && candidate.id === record.id,
        );
        if (!planned) continue;
        if (fields.seedDigest !== planned.digest) continue;
        materials.set(record.id, {
          id: record.id,
          entity: 'material',
          deleted: false,
          fields,
        });
        dependencies.push({ id: record.id, revision: record.revision });
      }
    }
    if (row.entity === 'model' && !modelDependenciesOk(row, materials)) {
      results.push({ source: row.source, id: row.id, status: 'pending' });
      continue;
    }

    let pre: PreInfo | null = null;
    if (photo) {
      pre = await readPre(env, row);
    }
    const skipPhoto = pre !== null && pre.conflict;

    const opFields: Fields = {
      ...row.fields,
      createdBy: device.uid,
      createdAt: new Date().toISOString(),
    };

    const pushed: unknown = await push(
      env,
      device,
      [
        {
          opId: crypto.randomUUID(),
          deviceId: device.id,
          entity: row.entity,
          entityId: row.id,
          kind: 'create',
          protocolVersion: PROTOCOL_VERSION,
          fields: opFields,
        },
      ],
      budget,
      Date.now(),
      { workshop: plan.workshop, epoch, dependencies },
    );

    const rawResult = firstPushResult(pushed);
    if (!rawResult) fail();

    const statusValue =
      typeof rawResult.status === 'string' ? rawResult.status : '';
    const parsedRecord = parsePushRecord(
      rawResult.record,
      row.entity,
      row.id,
    );

    let outcome: SeedResult;
    let recordForDeps: SeedRecord | undefined;
    let shouldWritePhoto = false;

    if (statusValue === 'applied') {
      if (skipPhoto) fail();
      const actual: SeedRecord = parsedRecord ?? {
        entity: row.entity,
        id: row.id,
        deleted: false,
        fields: opFields,
      };
      outcome = { source: row.source, id: row.id, status: 'created' };
      recordForDeps = actual;
      if (photo) shouldWritePhoto = true;
    } else if (statusValue === 'duplicate') {
      if (!parsedRecord && !pre) fail();
      const fields = parsedRecord?.fields ?? pre?.fields ?? null;
      const deleted = parsedRecord?.deleted ?? pre?.deleted ?? false;
      const cls = classifyExisting(row, fields, deleted);
      if (cls === 'conflict') {
        outcome = { source: row.source, id: row.id, status: 'conflict' };
        recordForDeps =
          parsedRecord ??
          (fields
            ? { entity: row.entity, id: row.id, deleted, fields }
            : undefined);
      } else {
        if (!fields) fail();
        outcome = { source: row.source, id: row.id, status: cls };
        recordForDeps =
          parsedRecord ?? { entity: row.entity, id: row.id, deleted, fields };
        if (photo && !skipPhoto && fields.photoKey === photo.key) {
          shouldWritePhoto = true;
        }
      }
    } else if (statusValue === 'gone') {
      outcome = { source: row.source, id: row.id, status: 'conflict' };
      recordForDeps = parsedRecord;
    } else if (statusValue === 'conflict') {
      outcome = { source: row.source, id: row.id, status: 'conflict' };
      recordForDeps = parsedRecord;
    } else if (statusValue === 'invalid') {
      const reason =
        typeof rawResult.reason === 'string' ? rawResult.reason : '';
      if (reason !== 'id_in_use') fail();

      if (!parsedRecord && !pre) fail();
      const fields = parsedRecord?.fields ?? pre?.fields ?? null;
      const deleted = parsedRecord?.deleted ?? pre?.deleted ?? false;
      const cls = classifyExisting(row, fields, deleted);
      if (cls === 'conflict') {
        outcome = { source: row.source, id: row.id, status: 'conflict' };
        recordForDeps =
          parsedRecord ??
          (fields
            ? { entity: row.entity, id: row.id, deleted, fields }
            : undefined);
      } else {
        if (!fields) fail();
        outcome = { source: row.source, id: row.id, status: cls };
        recordForDeps =
          parsedRecord ?? { entity: row.entity, id: row.id, deleted, fields };
        if (photo && !skipPhoto && fields.photoKey === photo.key) {
          shouldWritePhoto = true;
        }
      }
    } else {
      fail();
    }

    if (row.entity === 'material' && recordForDeps && outcome.status !== 'conflict') {
      materials.set(row.id, recordForDeps);
    }

    if (shouldWritePhoto && photo) {
      await writePhoto(env, photo);
    }

    results.push(outcome);
  }

  return results;
}

export async function applySeed(
  env: Env,
  request: Request,
  raw: string,
  approval: string,
  epoch: string,
  offset: number = 0,
): Promise<SeedResult[]> {
  try {
    return await applySeedInner(env, request, raw, approval, epoch, offset);
  } catch {
    throw new Error('seed apply failed');
  }
}
