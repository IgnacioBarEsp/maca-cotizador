// Rutas Worker #609 para previsualizar, confirmar, listar y deshacer uniones de fichas de
// material. La vista previa y la confirmación usan el plan puro #613 y los recintos atómicos
// #117; al exterior solo salen datos de vista previa y recibos resumidos del taller.

import { RECORD_MAX_BYTES, isRealInstant } from '../../shared/src/domain/dictionary';
import {
  encodeStockAliases117,
  readStockAliases117,
} from '../../shared/src/domain/stock-aliases117';
import type { Fields } from '../../shared/src/protocol/types';
import type {
  MaterialMergeBalancesPreview117,
  MaterialMergeErrorReason117,
  MaterialMergeListResponse117,
  MaterialMergePreviewResponse117,
  MaterialMergePreviewView117,
  MaterialMergeReceiptSummary117,
  MaterialMergeResultResponse117,
} from '../../shared/src/domain/material-merge-api117';
import { currentEpoch } from './auth';
import type { QueryBudget } from './db-budget';
import type { DeviceContext, Env } from './env';
import { HttpError } from './http';
import {
  applyMerge117,
  checkMergeReplay117,
  checkUndoReplay117,
  listMergeReceiptListings117,
  undoMerge117,
  type MergePlan117,
  type MergeReceipt117,
  type MergeReplayArgs117,
  type MergeResult117,
  type UndoReplayArgs117,
} from './material-merge-store117';
import {
  planMaterialMerge117,
  type FieldsRevisionRecord117,
  type MaterialMergeWorkerPlan117,
  type PlanMaterialMergeDiagnostic117,
  type PlannedRecordChange117,
} from './plan-material-merge117';

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const OP_ID_PATTERN = /^[A-Za-z0-9_.:-]{1,128}$/;
const MAX_NAME_LENGTH = 120;
const SETTING_ID = 'global';
const PREVIEW_TOKEN_PREFIX = 'mm117';
const MAX_PREVIEW_TOKEN_LENGTH = 4096;
const RELEVANT_SEQ_ENTITIES = "('material', 'model', 'setting', 'quote', 'order')";
const TOKEN_INVALID_MESSAGE = 'La vista previa no es válida o expiró; vuelve a previsualizar.';
const UTF8 = new TextEncoder();

type PlannedChangeWithPrevious117 = PlannedRecordChange117 & { previousFields?: Fields };

type MergeHttpCode =
  | 'bad_request'
  | 'not_allowed'
  | 'not_found'
  | 'epoch_changed'
  | 'payload_too_large'
  | 'server_error';

function mergeError(
  code: MergeHttpCode,
  message: string | undefined,
  extra: { reason?: MaterialMergeErrorReason117; diagnostics?: string[]; epoch?: string; restoredAtSeq?: number } = {},
): never {
  throw new HttpError(
    code,
    {
      ...(message === undefined ? {} : { message }),
      ...extra,
    } as never,
  );
}

function isPlainRecord117(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidId117(value: unknown): value is string {
  return typeof value === 'string' && ID_PATTERN.test(value);
}

function isValidOpId117(value: unknown): value is string {
  return typeof value === 'string' && OP_ID_PATTERN.test(value);
}

function isValidName117(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= MAX_NAME_LENGTH;
}

async function withLimitedErrors117<T>(action: () => Promise<T>): Promise<T> {
  try {
    return await action();
  } catch (error) {
    if (error instanceof HttpError) throw error;
    mergeError('server_error', undefined, { reason: 'server_error' });
  }
}

function requireAdmin117(device: DeviceContext): void {
  if (device.role !== 'admin') {
    mergeError('not_allowed', 'Solo una administradora puede unir materiales.', { reason: 'not_admin' });
  }
}

function envFlagTrue117(value: unknown): boolean {
  return value === true || value === 'true' || value === '1' || value === 1;
}

/** Hold de sólo lectura para escrituras de presentaciones; la bandera se toma del entorno. */
function presentationWriterHeld117(env: Env): boolean {
  const values = env as unknown as Record<string, unknown>;
  for (const [key, value] of Object.entries(values)) {
    const upper = key.toUpperCase();
    if (
      !upper.includes('HOLD')
      && !upper.includes('HELD')
      && !upper.includes('READONLY')
      && !upper.includes('READ_ONLY')
    ) continue;
    if (upper.includes('ACCOUNT_REMOVAL')) continue;
    if (
      upper.includes('PRESENT')
      || upper.includes('WRITE')
      || upper.includes('MERGE')
      || upper.includes('HELD')
      || upper.includes('READONLY')
      || upper.includes('READ_ONLY')
    ) {
      if (envFlagTrue117(value)) return true;
    }
  }
  return false;
}

function withBudget117(env: Env, budget: QueryBudget | undefined): Env {
  if (!budget) return env;
  const db = new Proxy(env.DB, {
    get(target, property) {
      if (property === 'prepare') {
        return (query: string) => {
          if (!budget.canSpend(1)) {
            throw new HttpError('rate_limited', { message: 'Demasiadas consultas D1 en esta solicitud.' });
          }
          return target.prepare(query);
        };
      }
      const value = Reflect.get(target, property, target) as unknown;
      return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(target) : value;
    },
  });
  return { ...env, DB: db };
}

function requireWritable117(env: Env): void {
  if (presentationWriterHeld117(env)) {
    mergeError('not_allowed', 'Las escrituras de presentaciones están en pausa.', { reason: 'writer_held' });
  }
}

async function readWorkshop117(env: Env): Promise<string> {
  const isolated = env.isolatedWorkshop?.id;
  if (typeof isolated === 'string' && isolated.length > 0) return isolated;
  if (env.isolatedWorkshop !== undefined) mergeError('server_error', undefined);
  const row = await env.DB.prepare("SELECT value FROM meta WHERE key = 'workshop_id'").first<{ value: unknown }>();
  const value = row?.value;
  if (typeof value !== 'string' || value.length === 0) mergeError('server_error', undefined);
  return value;
}

async function readEpoch117(env: Env): Promise<{ epoch: string; restoredAtSeq: number }> {
  const current = await currentEpoch(env);
  if (typeof current.epoch !== 'string' || current.epoch.length === 0) mergeError('server_error', undefined);
  return current;
}

async function readMaxSeq117(env: Env): Promise<number> {
  const row = await env.DB.prepare(
    `SELECT COALESCE(MAX(seq), 0) AS max_seq FROM records WHERE entity IN ${RELEVANT_SEQ_ENTITIES}`,
  ).first<{ max_seq: unknown }>();
  const value = typeof row?.max_seq === 'number' ? row.max_seq : Number(row?.max_seq ?? 0);
  if (!Number.isSafeInteger(value) || value < 0) mergeError('server_error', undefined);
  return value;
}

function parseStoredFields117(raw: unknown): Fields {
  if (typeof raw !== 'string') mergeError('server_error', undefined);
  let parsed: unknown = undefined;
  try {
    parsed = JSON.parse(raw);
  } catch {
    mergeError('server_error', undefined);
  }
  if (!isPlainRecord117(parsed)) mergeError('server_error', undefined);
  return parsed as Fields;
}

function parseStoredRevision117(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isSafeInteger(raw) || raw < 0) mergeError('server_error', undefined);
  return raw;
}

type StoredRecordRow = { id: unknown; revision: unknown; fields: unknown };

function storedRecord117(row: StoredRecordRow): FieldsRevisionRecord117 {
  const id = row.id;
  if (typeof id !== 'string' || !ID_PATTERN.test(id)) mergeError('server_error', undefined);
  return {
    id,
    revision: parseStoredRevision117(row.revision),
    fields: parseStoredFields117(row.fields),
  };
}

async function readMaterial117(
  env: Env,
  id: string,
  role: 'source' | 'target',
): Promise<FieldsRevisionRecord117> {
  const row = await env.DB.prepare(
    `SELECT id, revision, fields FROM records
     WHERE entity = 'material' AND id = ? AND deleted_at IS NULL`,
  ).bind(id).first<StoredRecordRow>();
  if (!row) {
    mergeError(
      'not_found',
      role === 'source' ? 'Material origen no encontrado.' : 'Material destino no encontrado.',
      { reason: 'material_not_found' },
    );
  }
  return storedRecord117(row);
}

async function readModels117(env: Env): Promise<FieldsRevisionRecord117[]> {
  const { results } = await env.DB.prepare(
    `SELECT id, revision, fields FROM records
     WHERE entity = 'model' AND deleted_at IS NULL
     ORDER BY id`,
  ).all<StoredRecordRow>();
  return results.map(storedRecord117);
}

function defaultSettingFields117(uid: string, at: string): Fields {
  return {
    createdBy: uid,
    createdAt: at,
    factors: JSON.stringify([{ id: 'f100', label: '100 %', multiplier: '2.6000', isBase: true }]),
    depositPercent: 50,
    leadTimeHours: 24,
    shifts: JSON.stringify([{
      id: 'turno-1',
      label: 'Turno inicial',
      start: '09:00',
      end: '18:00',
      weekdays: [1, 2, 3, 4, 5],
    }]),
    cancelWindowHours: 2,
    settleBeforeShipping: false,
    retentionClientMonths: 12,
    retentionRecipientDays: 30,
    retentionOpenQuoteDays: 30,
  };
}

async function readSetting117(
  env: Env,
  device: DeviceContext,
  at: string,
): Promise<FieldsRevisionRecord117> {
  const row = await env.DB.prepare(
    `SELECT id, revision, fields FROM records
     WHERE entity = 'setting' AND deleted_at IS NULL
     ORDER BY CASE WHEN id = 'global' THEN 0 ELSE 1 END, id
     LIMIT 1`,
  ).first<StoredRecordRow>();
  if (!row) {
    return { id: SETTING_ID, revision: 0, fields: defaultSettingFields117(device.uid, at) };
  }
  return storedRecord117(row);
}

function settingAliasesMap117(setting: FieldsRevisionRecord117): Record<string, string> {
  const parsed = readStockAliases117(setting.fields['stockAliases117']);
  if (parsed === null) mergeError('server_error', undefined);
  const aliases: Record<string, string> = {};
  for (const [from, to] of parsed) aliases[from] = to;
  return aliases;
}

interface LoadedMergeBase117 {
  workshop: string;
  epoch: string;
  restoredAtSeq: number;
  baseSeq: number;
  source: FieldsRevisionRecord117;
  target: FieldsRevisionRecord117;
  models: FieldsRevisionRecord117[];
  setting: FieldsRevisionRecord117;
}

async function loadMergeBase117(
  env: Env,
  device: DeviceContext,
  sourceId: string,
  targetId: string,
  at: string,
): Promise<LoadedMergeBase117> {
  const workshop = await readWorkshop117(env);
  const { epoch, restoredAtSeq } = await readEpoch117(env);
  // baseSeq se lee antes de los registros: si otra escritura cruza en medio, la confirmación
  // verá un MAX(seq) distinto y rechazará la vista previa como obsoleta.
  const baseSeq = await readMaxSeq117(env);
  const [source, target, models, setting] = await Promise.all([
    readMaterial117(env, sourceId, 'source'),
    readMaterial117(env, targetId, 'target'),
    readModels117(env),
    readSetting117(env, device, at),
  ]);
  return { workshop, epoch, restoredAtSeq, baseSeq, source, target, models, setting };
}

function planFailure117(diagnostics: PlanMaterialMergeDiagnostic117[]): never {
  if (diagnostics.some((diagnostic) => diagnostic.code === 'internal_error')) {
    mergeError('server_error', undefined, { reason: 'server_error' });
  }
  const codes = [...new Set(diagnostics.map((diagnostic) => diagnostic.code))];
  mergeError('bad_request', 'La unión no es válida para los registros actuales.', {
    reason: 'plan_invalid',
    diagnostics: codes,
  });
}

function applyRequestedName117(
  plan: MaterialMergeWorkerPlan117,
  base: Pick<LoadedMergeBase117, 'target'>,
  name: string | null,
): void {
  if (name === null) return;
  const originalName = base.target.fields.name;
  if (originalName === name) return;
  plan.preview.target.name = name;
  let found = false;
  for (const change of plan.changes) {
    if (change.entity === 'material' && change.id === base.target.id) {
      change.fields = { ...change.fields, name };
      change.patch = { ...change.patch, name };
      found = true;
      break;
    }
  }
  if (!found) {
    plan.changes.push({
      entity: 'material',
      id: base.target.id,
      baseRevision: base.target.revision,
      fields: { ...base.target.fields, name },
      patch: { name },
    });
  }
  plan.changed = true;
}

function assertSettingRecordSize117(fields: Fields): void {
  const bytes = UTF8.encode(JSON.stringify(fields)).length;
  if (bytes > RECORD_MAX_BYTES) {
    planFailure117([{
      code: 'record_too_large',
      message: `El ajuste resultante ocupa ${bytes} bytes y supera el máximo de ${RECORD_MAX_BYTES} bytes.`,
      entity: 'setting',
      field: 'fields',
    }]);
  }
}

/**
 * El ajuste global lleva los alias en `stockAliases117` con el serializador exacto de
 * stock-aliases117. Se integran en el mismo y único cambio de `setting`, aunque no cambie
 * el saldo (`shelf117`).
 */
function attachStockAliases117(
  plan: MaterialMergeWorkerPlan117,
  setting: FieldsRevisionRecord117,
): void {
  const encoded = encodeStockAliases117(plan.aliases);
  if (encoded === null) mergeError('server_error', undefined);
  const previousRaw = setting.fields['stockAliases117'];
  if (previousRaw !== undefined && previousRaw !== null && typeof previousRaw !== 'string') {
    mergeError('server_error', undefined);
  }
  const previousCanonical = previousRaw === undefined || previousRaw === null ? '[]' : previousRaw;
  const settingChanges = plan.changes.filter(
    (change): change is PlannedChangeWithPrevious117 => change.entity === 'setting' && change.id === setting.id,
  );
  if (settingChanges.length > 1) mergeError('server_error', undefined);
  const existingChange = settingChanges[0];
  if (existingChange) {
    if (existingChange.fields['stockAliases117'] !== encoded) {
      existingChange.fields = { ...existingChange.fields, stockAliases117: encoded };
      existingChange.patch = { ...existingChange.patch, stockAliases117: encoded };
      plan.changed = true;
    }
    if (setting.revision === 0) existingChange.previousFields = { ...setting.fields };
    assertSettingRecordSize117(existingChange.fields);
    return;
  }
  if (previousCanonical === encoded) return;
  const fields: Fields = { ...setting.fields, stockAliases117: encoded };
  assertSettingRecordSize117(fields);
  const change: PlannedChangeWithPrevious117 = {
    entity: 'setting',
    id: setting.id,
    baseRevision: setting.revision,
    fields,
    patch: { stockAliases117: encoded },
    ...(setting.revision === 0 ? { previousFields: { ...setting.fields } } : {}),
  };
  plan.changes.push(change);
  plan.changed = true;
}

function computeMergePlan117(
  base: LoadedMergeBase117,
  name: string | null,
  binnedAt117: string,
): MaterialMergeWorkerPlan117 {
  const result = planMaterialMerge117({
    source: base.source,
    target: base.target,
    models: base.models,
    setting: base.setting,
    binnedAt117,
    existingAliases: settingAliasesMap117(base.setting),
  });
  if (!result.ok) return planFailure117(result.diagnostics);
  applyRequestedName117(result.plan, base, name);
  attachStockAliases117(result.plan, base.setting);
  return result.plan;
}

function sanitizeBalances117(balances: MaterialMergeWorkerPlan117['preview']['balances']): MaterialMergeBalancesPreview117 {
  return {
    before: balances.before,
    after: balances.after,
    movedCounts: balances.movedCounts.map((move) => ({ ...move })),
    changed: balances.changed,
    alreadyMigrated: balances.alreadyMigrated,
  };
}

function publicPreview117(preview: MaterialMergeWorkerPlan117['preview']): MaterialMergePreviewView117 {
  return {
    source: preview.source,
    target: preview.target,
    originMap: preview.originMap,
    rewrittenLines: preview.rewrittenLines,
    touchedModels: preview.touchedModels,
    touchedModelNames: preview.touchedModelNames,
    balances: sanitizeBalances117(preview.balances),
    snapshots: preview.snapshots,
  };
}

interface PreviewTokenPayload117 {
  v: 1;
  workshop: string;
  sourceId: string;
  targetId: string;
  name: string | null;
  epoch: string;
  baseSeq: number;
  binnedAt: string;
}

function canonicalTokenPayload117(payload: PreviewTokenPayload117): string {
  return JSON.stringify({
    v: 1,
    workshop: payload.workshop,
    sourceId: payload.sourceId,
    targetId: payload.targetId,
    name: payload.name,
    epoch: payload.epoch,
    baseSeq: payload.baseSeq,
    binnedAt: payload.binnedAt,
  });
}

async function sha256Hex117(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', UTF8.encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function encodeBase64Url117(value: string): string {
  let binary = '';
  for (const byte of UTF8.encode(value)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64Url117(value: string): string | null {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) return null;
  try {
    const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return null;
  }
}

function sameText117(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

async function createPreviewToken117(
  payload: PreviewTokenPayload117,
): Promise<{ token: string; digest: string }> {
  const canonical = canonicalTokenPayload117(payload);
  const digest = await sha256Hex117(canonical);
  return {
    token: `${PREVIEW_TOKEN_PREFIX}.${encodeBase64Url117(canonical)}.${digest}`,
    digest,
  };
}

function invalidPreviewToken117(): never {
  mergeError('bad_request', TOKEN_INVALID_MESSAGE, { reason: 'invalid_preview_token' });
}

async function parsePreviewToken117(token: unknown): Promise<{ payload: PreviewTokenPayload117; digest: string }> {
  if (typeof token !== 'string' || token.length === 0 || token.length > MAX_PREVIEW_TOKEN_LENGTH) {
    invalidPreviewToken117();
  }
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== PREVIEW_TOKEN_PREFIX) invalidPreviewToken117();
  const encoded = parts[1];
  const providedDigest = parts[2];
  if (encoded === undefined || providedDigest === undefined) invalidPreviewToken117();
  const decoded = decodeBase64Url117(encoded);
  if (decoded === null) invalidPreviewToken117();
  let raw: unknown = undefined;
  try {
    raw = JSON.parse(decoded) as unknown;
  } catch {
    invalidPreviewToken117();
  }
  if (!isPlainRecord117(raw)) invalidPreviewToken117();
  const version = raw.v;
  const workshop = raw.workshop;
  const sourceId = raw.sourceId;
  const targetId = raw.targetId;
  const name = raw.name;
  const epoch = raw.epoch;
  const baseSeq = raw.baseSeq;
  const binnedAt = raw.binnedAt;
  if (
    version !== 1
    || typeof workshop !== 'string'
    || workshop.length === 0
    || workshop.length > 200
    || !isValidId117(sourceId)
    || !isValidId117(targetId)
    || sourceId === targetId
    || (name !== null && !isValidName117(name))
    || typeof epoch !== 'string'
    || epoch.length === 0
    || epoch.length > 200
    || typeof baseSeq !== 'number'
    || !Number.isSafeInteger(baseSeq)
    || baseSeq < 0
    || !isRealInstant(binnedAt)
  ) {
    invalidPreviewToken117();
  }
  const payload: PreviewTokenPayload117 = {
    v: 1,
    workshop: workshop as string,
    sourceId: sourceId as string,
    targetId: targetId as string,
    name: typeof name === 'string' ? name : null,
    epoch: epoch as string,
    baseSeq: baseSeq as number,
    binnedAt: binnedAt as string,
  };
  const canonical = canonicalTokenPayload117(payload);
  if (canonical !== decoded) invalidPreviewToken117();
  const digest = await sha256Hex117(canonical);
  if (providedDigest.length !== 64 || !sameText117(digest, providedDigest)) invalidPreviewToken117();
  return { payload, digest };
}

interface PreviewInput117 {
  sourceId: string;
  targetId: string;
  name: string | null;
}

function parsePreviewInput117(body: unknown): PreviewInput117 {
  if (!isPlainRecord117(body)) {
    mergeError('bad_request', 'Solicitud de vista previa inválida.', { reason: 'invalid_request' });
  }
  const sourceId = body.sourceId;
  const targetId = body.targetId;
  if (!isValidId117(sourceId) || !isValidId117(targetId) || sourceId === targetId) {
    mergeError('bad_request', 'Se requieren sourceId y targetId válidos y distintos.', { reason: 'invalid_request' });
  }
  let name: string | null = null;
  const rawName = body.name;
  if (Object.hasOwn(body, 'name') && rawName !== undefined) {
    if (!isValidName117(rawName)) {
      mergeError('bad_request', 'El nombre debe ser texto no vacío de hasta 120 caracteres.', { reason: 'invalid_name' });
    }
    name = rawName;
  }
  return { sourceId, targetId, name };
}

function summarizeReceipt117(receipt: MergeReceipt117, canUndo: boolean): MaterialMergeReceiptSummary117 {
  return {
    opId: receipt.opId,
    workshop: receipt.workshop,
    epoch: receipt.epoch,
    baseSeq: receipt.baseSeq,
    at: receipt.at,
    changes: receipt.changes.map(({ entity, id, revision }) => ({ entity, id, revision })),
    reversal: receipt.reversal === null
      ? null
      : { opId: receipt.reversal.opId, at: receipt.reversal.at },
    canUndo,
  };
}

async function canUndoReceipt117(env: Env, receipt: MergeReceipt117): Promise<boolean> {
  if (receipt.reversal !== null) return false;
  if (typeof receipt.postSeq !== 'number' || !Number.isSafeInteger(receipt.postSeq) || receipt.postSeq < 0) {
    return false;
  }
  return receipt.postSeq === await readMaxSeq117(env);
}

async function failMergeResult117(
  env: Env,
  result: { status: 'conflict' | 'invalid'; reason: string },
): Promise<never> {
  if (result.status === 'invalid') {
    if (result.reason === 'payload_too_large') {
      mergeError('payload_too_large', 'La unión supera el tamaño permitido.', { reason: 'payload_too_large' });
    }
    mergeError('bad_request', 'La unión no es válida.', { reason: 'merge_invalid' });
  }
  const stale = result.reason === 'stale_base_seq'
    || result.reason === 'stale_revision'
    || result.reason === 'stale_post_seq'
    || result.reason === 'unknown_record'
    || result.reason === 'gone';
  if (result.reason === 'admin_inactive') {
    mergeError('not_allowed', 'Solo una administradora activa puede unir materiales.', { reason: 'not_admin' });
  }
  if (result.reason === 'unverifiable_epoch') {
    let epoch: string | undefined;
    let restoredAtSeq: number | undefined;
    try {
      const current = await currentEpoch(env);
      epoch = current.epoch;
      restoredAtSeq = current.restoredAtSeq;
    } catch {
      // El error de conflicto sigue siendo limitado aunque la lectura de apoyo falle.
    }
    mergeError('epoch_changed', 'El taller cambió de época; vuelve a previsualizar.', {
      reason: 'epoch_changed',
      ...(epoch === undefined ? {} : { epoch }),
      ...(restoredAtSeq === undefined ? {} : { restoredAtSeq }),
    });
  }
  if (result.reason === 'payload_too_large') {
    mergeError('payload_too_large', 'La unión supera el tamaño permitido.', { reason: 'payload_too_large' });
  }
  if (result.reason === 'workshop_mismatch') {
    mergeError('not_allowed', 'El taller de la operación no coincide.', { reason: 'merge_conflict' });
  }
  if (result.reason === 'unknown_receipt') {
    mergeError('not_found', 'No se encontró la unión indicada.', { reason: 'receipt_not_found' });
  }
  if (result.reason === 'op_id_mismatch') {
    mergeError('epoch_changed', 'El identificador de operación ya fue usado con otro contenido.', {
      reason: 'op_id_mismatch',
    });
  }
  if (result.reason === 'already_reverted') {
    mergeError('epoch_changed', 'La unión ya fue revertida.', { reason: 'already_reverted' });
  }
  if (result.reason === 'epoch_changed' || stale) {
    let epoch: string | undefined;
    let restoredAtSeq: number | undefined;
    try {
      const current = await currentEpoch(env);
      epoch = current.epoch;
      restoredAtSeq = current.restoredAtSeq;
    } catch {
      // El error de conflicto sigue siendo limitado aunque la lectura de apoyo falle.
    }
    mergeError(
      'epoch_changed',
      stale
        ? 'La vista previa está desactualizada; vuelve a previsualizar.'
        : 'El taller cambió de época; vuelve a previsualizar.',
      {
        reason: stale ? 'stale_preview' : 'epoch_changed',
        ...(epoch === undefined ? {} : { epoch }),
        ...(restoredAtSeq === undefined ? {} : { restoredAtSeq }),
      },
    );
  }
  mergeError('bad_request', 'No se pudo completar la unión.', { reason: 'merge_conflict' });
}

async function requestIdentity117(opId: string, tokenDigest: string): Promise<string> {
  return sha256Hex117(`${opId}\u0000${tokenDigest}`);
}

async function replayConfirmResponse117(
  env: Env,
  device: DeviceContext,
  args: MergeReplayArgs117,
): Promise<MaterialMergeResultResponse117 | null> {
  const replay = await checkMergeReplay117(env, device, args);
  if (replay === null) return null;
  if (replay.status === 'conflict' || replay.status === 'invalid') {
    return failMergeResult117(env, replay);
  }
  if (replay.status === 'duplicate' || replay.status === 'applied') {
    return {
      status: 'duplicate',
      receipt: summarizeReceipt117(replay.receipt, await canUndoReceipt117(env, replay.receipt)),
    };
  }
  return failMergeResult117(env, replay);
}

async function replayUndoResponse117(
  env: Env,
  device: DeviceContext,
  args: UndoReplayArgs117,
): Promise<MaterialMergeResultResponse117 | null> {
  const replay = await checkUndoReplay117(env, device, args);
  if (replay === null) return null;
  if (replay.status === 'conflict' || replay.status === 'invalid') {
    return failMergeResult117(env, replay);
  }
  if (replay.status === 'duplicate' || replay.status === 'applied') {
    return {
      status: 'duplicate',
      receipt: summarizeReceipt117(replay.receipt, await canUndoReceipt117(env, replay.receipt)),
    };
  }
  return failMergeResult117(env, replay);
}

export async function previewMaterialMerge117(
  env: Env,
  device: DeviceContext,
  body: unknown,
  budget?: QueryBudget,
): Promise<MaterialMergePreviewResponse117> {
  return withLimitedErrors117(async () => {
    const scopedEnv = withBudget117(env, budget);
    requireAdmin117(device);
    const input = parsePreviewInput117(body);
    const binnedAt117 = new Date().toISOString();
    const base = await loadMergeBase117(scopedEnv, device, input.sourceId, input.targetId, binnedAt117);
    const plan = computeMergePlan117(base, input.name, binnedAt117);
    const token = await createPreviewToken117({
      v: 1,
      workshop: base.workshop,
      sourceId: input.sourceId,
      targetId: input.targetId,
      name: input.name,
      epoch: base.epoch,
      baseSeq: base.baseSeq,
      binnedAt: binnedAt117,
    });
    return {
      previewToken: token.token,
      preview: publicPreview117(plan.preview),
    };
  });
}

interface ConfirmInput117 {
  previewToken: string;
  opId: string;
}

function parseConfirmInput117(body: unknown): ConfirmInput117 {
  if (!isPlainRecord117(body)) {
    mergeError('bad_request', 'Solicitud de unión inválida.', { reason: 'invalid_request' });
  }
  const previewToken = body.previewToken;
  const opId = body.opId;
  if (typeof previewToken !== 'string') invalidPreviewToken117();
  if (!isValidOpId117(opId)) {
    mergeError('bad_request', 'El identificador de operación no es válido.', { reason: 'invalid_request' });
  }
  return { previewToken, opId };
}

export async function confirmMaterialMerge117(
  env: Env,
  device: DeviceContext,
  body: unknown,
  budget?: QueryBudget,
): Promise<MaterialMergeResultResponse117> {
  return withLimitedErrors117(async () => {
    const scopedEnv = withBudget117(env, budget);
    requireAdmin117(device);
    const input = parseConfirmInput117(body);
    const parsedToken = await parsePreviewToken117(input.previewToken);
    const payload = parsedToken.payload;
    const workshop = await readWorkshop117(scopedEnv);
    if (payload.workshop !== workshop) {
      mergeError('bad_request', TOKEN_INVALID_MESSAGE, { reason: 'invalid_preview_token' });
    }
    const { epoch, restoredAtSeq } = await readEpoch117(scopedEnv);
    if (payload.epoch !== epoch) {
      mergeError('epoch_changed', 'El taller cambió de época; vuelve a previsualizar.', {
        reason: 'epoch_changed',
        epoch,
        restoredAtSeq,
      });
    }

    // Replay exacto: identidad de petición persistida con el recibo, validada después de
    // auth/taller/dispositivo vigente y antes de comprobar stale (baseSeq/revisiones).
    const requestIdentity = await requestIdentity117(input.opId, parsedToken.digest);
    const replayArgs: MergeReplayArgs117 = {
      opId: input.opId,
      workshop,
      epoch,
      requestIdentity,
    };
    const replay = await replayConfirmResponse117(scopedEnv, device, replayArgs);
    if (replay !== null) return replay;
    requireWritable117(scopedEnv);

    const baseSeq = await readMaxSeq117(scopedEnv);
    if (payload.baseSeq !== baseSeq) {
      const raced = await replayConfirmResponse117(scopedEnv, device, replayArgs);
      if (raced !== null) return raced;
      mergeError('epoch_changed', 'La vista previa está desactualizada; vuelve a previsualizar.', {
        reason: 'stale_preview',
        epoch,
        restoredAtSeq,
      });
    }
    const [source, target, models, setting] = await Promise.all([
      readMaterial117(scopedEnv, payload.sourceId, 'source'),
      readMaterial117(scopedEnv, payload.targetId, 'target'),
      readModels117(scopedEnv),
      readSetting117(scopedEnv, device, payload.binnedAt),
    ]);
    const base: LoadedMergeBase117 = {
      workshop,
      epoch,
      restoredAtSeq,
      baseSeq,
      source,
      target,
      models,
      setting,
    };
    let plan: MaterialMergeWorkerPlan117;
    try {
      plan = computeMergePlan117(base, payload.name, payload.binnedAt);
    } catch (error) {
      const raced = await replayConfirmResponse117(scopedEnv, device, replayArgs);
      if (raced !== null) return raced;
      throw error;
    }
    if (plan.changes.length === 0) {
      const raced = await replayConfirmResponse117(scopedEnv, device, replayArgs);
      if (raced !== null) return raced;
      mergeError('bad_request', 'La unión no produce cambios.', { reason: 'no_changes' });
    }
    const mergePlan: MergePlan117 = {
      opId: input.opId,
      workshop,
      epoch,
      baseSeq,
      requestIdentity,
      changes: plan.changes.map((change) => {
        const extended = change as PlannedChangeWithPrevious117;
        return {
          entity: extended.entity,
          id: extended.id,
          revision: extended.baseRevision,
          fields: extended.fields,
          ...(extended.previousFields === undefined ? {} : { previousFields: extended.previousFields }),
        };
      }),
    };
    const result: MergeResult117 = await applyMerge117(scopedEnv, device, mergePlan);
    if (result.status === 'conflict' || result.status === 'invalid') {
      const raced = await replayConfirmResponse117(scopedEnv, device, replayArgs);
      if (raced !== null) return raced;
      return failMergeResult117(scopedEnv, result);
    }
    return {
      status: result.status,
      receipt: summarizeReceipt117(result.receipt, await canUndoReceipt117(scopedEnv, result.receipt)),
    };
  });
}

export async function listMaterialMerges117(
  env: Env,
  device: DeviceContext,
  budget?: QueryBudget,
): Promise<MaterialMergeListResponse117> {
  return withLimitedErrors117(async () => {
    const scopedEnv = withBudget117(env, budget);
    requireAdmin117(device);
    const listings = await listMergeReceiptListings117(scopedEnv, device);
    return listings.map(({ receipt, canUndo }) => summarizeReceipt117(receipt, canUndo));
  });
}

interface UndoInput117 {
  undoOpId: string;
}

function parseUndoInput117(body: unknown): UndoInput117 {
  if (!isPlainRecord117(body)) {
    mergeError('bad_request', 'Solicitud de reversión inválida.', { reason: 'invalid_request' });
  }
  const undoOpId = body.undoOpId;
  if (!isValidOpId117(undoOpId)) {
    mergeError('bad_request', 'undoOpId no es válido.', { reason: 'invalid_request' });
  }
  return { undoOpId };
}

export async function undoMaterialMerge117(
  env: Env,
  device: DeviceContext,
  opId: string,
  body: unknown,
  budget?: QueryBudget,
): Promise<MaterialMergeResultResponse117> {
  return withLimitedErrors117(async () => {
    const scopedEnv = withBudget117(env, budget);
    requireAdmin117(device);
    if (!isValidOpId117(opId)) {
      mergeError('bad_request', 'El identificador de la unión no es válido.', { reason: 'invalid_request' });
    }
    const input = parseUndoInput117(body);
    const workshop = await readWorkshop117(scopedEnv);
    const { epoch } = await readEpoch117(scopedEnv);
    const replayArgs: UndoReplayArgs117 = {
      opId,
      workshop,
      epoch,
      undoOpId: input.undoOpId,
    };
    const replay = await replayUndoResponse117(scopedEnv, device, replayArgs);
    if (replay !== null) return replay;
    requireWritable117(scopedEnv);
    const baseSeq = await readMaxSeq117(scopedEnv);
    const result: MergeResult117 = await undoMerge117(scopedEnv, device, {
      opId,
      workshop,
      epoch,
      baseSeq,
      undoOpId: input.undoOpId,
    });
    if (result.status === 'conflict' || result.status === 'invalid') {
      const raced = await replayUndoResponse117(scopedEnv, device, replayArgs);
      if (raced !== null) return raced;
      return failMergeResult117(scopedEnv, result);
    }
    return {
      status: result.status,
      receipt: summarizeReceipt117(result.receipt, await canUndoReceipt117(scopedEnv, result.receipt)),
    };
  });
}

export const handleMaterialMergePreview117 = previewMaterialMerge117;
export const handleMaterialMergeConfirm117 = confirmMaterialMerge117;
export const handleMaterialMergeList117 = listMaterialMerges117;
export const handleMaterialMergeUndo117 = undoMaterialMerge117;
