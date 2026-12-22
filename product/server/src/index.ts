import { PROTOCOL_VERSION, PUSH_BATCH_LIMIT, type Operation, type PushRequest, type PushResponse } from '../../shared/src/protocol/types';
import { ProfileSchemaUnavailableError, updateOwnProfile117 } from './account-profile117';
import { changeAccount, deleteOwnAccount, listAccounts, myAccount, requestAccess } from './accounts';
import { authenticate, currentEpoch, link, revoke } from './auth';
import { startDailyBackup } from './backup';
import { readClientGroup } from './club';
import {
  keepClientProfilesSeparateRoute117,
  joinClientProfilesRoute117,
  readClientProfiles117,
  splitClientProfilesRoute117,
  undoClientProfileOperationRoute117,
} from './client-profile-routes117';
import {
  CLIENT_PROFILES_JOIN_PATH117,
  CLIENT_PROFILES_KEEP_SEPARATE_PATH117,
  CLIENT_PROFILES_PATH117,
  CLIENT_PROFILES_SPLIT_PATH117,
  CLIENT_PROFILES_UNDO_PATH117,
  CLIENT_PROFILES_WRITES_PAUSED_REASON117,
} from '../../shared/src/domain/client-profiles-api117';
import { QueryBudget, countingDb } from './db-budget';
import { clientProfilesWrites117Enabled, type Env } from './env';
import { HttpError, PUSH_JSON_MAX_BYTES, errorResponse, json, readJson } from './http';
import { getImage, putImage } from './images';
import { answerPublicPage, clientAddress, openPublicPage } from './public-page';
import { ipKey } from './rate-limit';
import { pullBody, push } from './sync';
import { publicTrack } from './tracking';
import {
  confirmMaterialMerge117,
  listMaterialMerges117,
  previewMaterialMerge117,
  undoMaterialMerge117,
} from './material-merge-routes117';
import {
  MATERIAL_MERGE_PATH117,
  MATERIAL_MERGE_PREVIEW_PATH117,
} from '../../shared/src/domain/material-merge-api117';
import {
  RETENTION_ACTIONS_PATH118,
  RETENTION_PATH118,
  RETENTION_POLICY_PATH118,
} from '../../shared/src/domain/retention-api118';
import {
  closeRetentionAction118,
  createRetentionAction118,
  getRetentionProjection118,
  undoRetentionAction118,
  updateRetentionPolicy118,
} from './retention-workshop118';

const REVOKE_PATH = /^\/api\/v1\/devices\/([0-9a-f-]{36})\/revoke$/;
const MATERIAL_MERGE_UNDO_PATH = /^\/api\/v1\/material-merges\/([^/]+)\/undo$/;
const RETENTION_ACTION_UNDO_PATH = /^\/api\/v1\/retention\/actions\/([A-Za-z0-9_-]{1,64})\/undo$/;
const RETENTION_ACTION_CLOSE_PATH = /^\/api\/v1\/retention\/actions\/([A-Za-z0-9_-]{1,64})\/close$/;
const IMAGE_PATH = /^\/api\/v1\/images\/([^/]+)$/;
const ACCOUNT_PATH = /^\/api\/v1\/accounts\/([A-Za-z0-9_-]{1,128})$/;
const ISOLATED_WORKSHOP_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;
const ISOLATED_WORKSHOP_TIMEOUT_MS = 5000;

export async function guardIsolatedWorkshop(env: Env): Promise<void> {
  const marker = env.isolatedWorkshop;
  if (marker === undefined) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const id = marker.id;
    if (typeof id !== 'string' || !ISOLATED_WORKSHOP_ID_PATTERN.test(id)) throw new HttpError('server_error');
    const reads = Promise.all([
      env.DB.prepare('SELECT key, value FROM meta WHERE key IN (\'workshop_id\', \'firebase_project_id\')').all<{ key: unknown; value: unknown }>(),
      env.KV.get('workshop_id'),
    ]);
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('timeout')), ISOLATED_WORKSHOP_TIMEOUT_MS);
    });
    const [rowsResult, kvValue] = await Promise.race([reads, timeout]);
    const rows = rowsResult.results;
    const workshopRow = rows.find((row) => row.key === 'workshop_id');
    const firebaseRow = rows.find((row) => row.key === 'firebase_project_id');
    const firebaseProjectId = env.FIREBASE_PROJECT_ID;
    if (
      workshopRow?.value !== id ||
      kvValue !== id ||
      typeof firebaseProjectId !== 'string' ||
      firebaseProjectId.length === 0 ||
      firebaseProjectId.trim() !== firebaseProjectId ||
      firebaseRow?.value !== firebaseProjectId
    ) throw new HttpError('server_error');
  } catch {
    throw new HttpError('server_error');
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

export { BackupWorkflow } from './backup';

export default {
  async scheduled(controller, env): Promise<void> {
    await startDailyBackup(env, controller.scheduledTime);
  },

  async fetch(request: Request, rawEnv: Env): Promise<Response> {
    const url = new URL(request.url);
    // /health stays outside the rate limit: it reads nothing, so a 429 would save no work, and the deploy check needs it.
    if (request.method === 'GET' && url.pathname === '/health') {
      return new Response('ok', { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
    }
    // Every D1 statement of this request is counted, authentication included.
    const budget = new QueryBudget();
    // Diagnostics: lets the checks see the D1 statements and retried batches per request (no content). Only with
    // DIAGNOSTICS=1, so production answers do not reveal what each request costs (X-02 m7).
    const diagnostics = (retries = 0): Record<string, string> =>
      rawEnv.DIAGNOSTICS === '1' ? { 'x-d1-statements': String(budget.used), 'x-batch-retries': String(retries) } : {};
    try {
      if (!url.pathname.startsWith('/api/v1/')) return new Response('No encontrado', { status: 404 });

      // Before any D1 read: bounds the D1 reads, CPU and token checks one address can cause (X-02 m3, partial). It does
      // not protect the daily request quota: a request answered with 429 already invoked this Worker and counts.
      // On Mi página's public paths the landing's Pages function may forward the visitor's address (#565, M1).
      const address = clientAddress(request, rawEnv, url.pathname);
      await limit(rawEnv, ipKey(address));
      if (rawEnv.DB === undefined) throw new HttpError('server_error');
      if (rawEnv.isolatedWorkshop !== undefined && rawEnv.KV === undefined) throw new HttpError('server_error');
      const env: Env = { ...rawEnv, DB: countingDb(rawEnv.DB, budget) };
      // Mi página (#565): read-only public data, without a device; 404 unless PUBLIC_PAGE_WORKSHOP is set. Its own
      // limit goes before the isolated-workshop reads, which it then needs like every other route.
      const publicWorkshop = await openPublicPage(request, env, url, address);
      await guardIsolatedWorkshop(env);
      if (publicWorkshop !== null) return await answerPublicPage(env, url, publicWorkshop);

      // Seguimiento (#560): sin dispositivo, solo con folio y código; 404 salvo PUBLIC_TRACK=1.
      const trackResponse = await publicTrack(request, env, url);
      if (trackResponse) return trackResponse;

      if (request.method === 'POST' && url.pathname === '/api/v1/link') {
        return json(await link(env, await readJson(request)));
      }
      // Both carry a fresh Firebase token instead of a device: who asks to join has no device yet, and deleting an
      // account asks for the password again (P-21).
      if (request.method === 'POST' && url.pathname === '/api/v1/accounts/request') {
        return json(await requestAccess(env, await readJson(request)));
      }
      if (request.method === 'POST' && url.pathname === '/api/v1/account/delete') {
        return json(await deleteOwnAccount(env, await readJson(request)));
      }

      // Authentication comes first, so an unauthenticated caller learns nothing about epochs or versions.
      const device = await authenticate(env, request);
      await limit(rawEnv, `uid:${device.uid}`);

      if (request.method === 'GET' && url.pathname === CLIENT_PROFILES_PATH117) {
        const projection = await readClientProfiles117(env);
        return json({ ...projection, writable: clientProfilesWrites117Enabled(env) }, 200, diagnostics());
      }
      if (
        request.method === 'POST'
        && (url.pathname === CLIENT_PROFILES_JOIN_PATH117
          || url.pathname === CLIENT_PROFILES_KEEP_SEPARATE_PATH117
          || url.pathname === CLIENT_PROFILES_SPLIT_PATH117
          || url.pathname === CLIENT_PROFILES_UNDO_PATH117)
        && !clientProfilesWrites117Enabled(env)
      ) {
        throw new HttpError('not_allowed', { reason: CLIENT_PROFILES_WRITES_PAUSED_REASON117 } as never);
      }
      if (request.method === 'POST' && url.pathname === CLIENT_PROFILES_JOIN_PATH117) {
        return json(await joinClientProfilesRoute117(env, device, await readJson<unknown>(request)), 200, diagnostics());
      }
      if (request.method === 'POST' && url.pathname === CLIENT_PROFILES_KEEP_SEPARATE_PATH117) {
        return json(await keepClientProfilesSeparateRoute117(env, device, await readJson<unknown>(request)), 200, diagnostics());
      }
      if (request.method === 'POST' && url.pathname === CLIENT_PROFILES_SPLIT_PATH117) {
        return json(await splitClientProfilesRoute117(env, device, await readJson<unknown>(request)), 200, diagnostics());
      }
      if (request.method === 'POST' && url.pathname === CLIENT_PROFILES_UNDO_PATH117) {
        return json(await undoClientProfileOperationRoute117(env, device, await readJson<unknown>(request)), 200, diagnostics());
      }

      if (request.method === 'POST' && url.pathname === MATERIAL_MERGE_PREVIEW_PATH117) {        const body = await readJson<Record<string, unknown>>(request);
        return json(await previewMaterialMerge117(env, device, body, budget), 200, diagnostics());
      }
      if (request.method === 'POST' && url.pathname === MATERIAL_MERGE_PATH117) {
        const body = await readJson<Record<string, unknown>>(request);
        return json(await confirmMaterialMerge117(env, device, body, budget), 200, diagnostics());
      }
      if (request.method === 'GET' && url.pathname === MATERIAL_MERGE_PATH117) {
        return json(await listMaterialMerges117(env, device, budget), 200, diagnostics());
      }
      const materialMergeUndoMatch = MATERIAL_MERGE_UNDO_PATH.exec(url.pathname);
      if (request.method === 'POST' && materialMergeUndoMatch?.[1]) {
        const body = await readJson<Record<string, unknown>>(request);
        return json(await undoMaterialMerge117(env, device, materialMergeUndoMatch[1], body, budget), 200, diagnostics());
      }

      // #651: limpieza del taller. Lectura para cuentas activas; cambios solo administración (revalidado en el módulo).
      if (request.method === 'GET' && url.pathname === RETENTION_PATH118) {
        return json(await getRetentionProjection118(env, device), 200, diagnostics());
      }
      if (request.method === 'POST' && url.pathname === RETENTION_POLICY_PATH118) {
        return json(await updateRetentionPolicy118(env, device, await readJson<unknown>(request)), 200, diagnostics());
      }
      if (request.method === 'POST' && url.pathname === RETENTION_ACTIONS_PATH118) {
        return json(await createRetentionAction118(env, device, await readJson<unknown>(request)), 200, diagnostics());
      }
      const retentionUndoMatch = RETENTION_ACTION_UNDO_PATH.exec(url.pathname);
      if (request.method === 'POST' && retentionUndoMatch?.[1]) {
        return json(await undoRetentionAction118(env, device, retentionUndoMatch[1], await readJson<unknown>(request)), 200, diagnostics());
      }
      const retentionCloseMatch = RETENTION_ACTION_CLOSE_PATH.exec(url.pathname);
      if (request.method === 'POST' && retentionCloseMatch?.[1]) {
        return json(await closeRetentionAction118(env, device, retentionCloseMatch[1], await readJson<unknown>(request)), 200, diagnostics());
      }

      if (request.method === 'POST' && url.pathname === '/api/v1/push') {
        const body = await readJson<PushRequest>(request, PUSH_JSON_MAX_BYTES);
        requireProtocol(body.protocolVersion);
        const { epoch, restoredAtSeq } = await currentEpoch(env);
        if (body.epoch !== epoch) throw new HttpError('epoch_changed', { epoch, restoredAtSeq });
        if (!Array.isArray(body.ops) || body.ops.length === 0 || body.ops.length > PUSH_BATCH_LIMIT || !body.ops.every(hasOpId)) {
          throw new HttpError('bad_request', { message: `Se esperan de 1 a ${PUSH_BATCH_LIMIT} operaciones con opId.` });
        }
        // Global epoch guard above covers legacy, replays and native ops; the sale/reversal batch keeps its own guard for races.
        const outcome = await push(env, device, body.ops, budget, Date.now(), undefined, epoch);
        const response: PushResponse = { epoch, results: outcome.results };
        return json(response, 200, diagnostics(outcome.retries));
      }

      if (request.method === 'GET' && url.pathname === '/api/v1/pull') {
        requireProtocol(Number(request.headers.get('x-protocol-version')));
        const { epoch, restoredAtSeq } = await currentEpoch(env);
        if (url.searchParams.get('epoch') !== epoch) throw new HttpError('epoch_changed', { epoch, restoredAtSeq });
        const cursor = Number(url.searchParams.get('cursor') ?? '0');
        if (!Number.isInteger(cursor) || cursor < 0) throw new HttpError('bad_request', { message: 'Cursor inválido.' });
        const pricingReceipts = url.searchParams.getAll('pricingReceipt');
        if (pricingReceipts.length > PUSH_BATCH_LIMIT || pricingReceipts.some((id) => !hasOpId({ opId: id }))) {
          throw new HttpError('bad_request', { message: 'Recibos de precios inválidos.' });
        }
        const body = await pullBody(env, device, cursor, epoch, pricingReceipts);
        return new Response(body, {
          status: 200,
          headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...diagnostics() },
        });
      }

      // #566 M1(b): the app has no alias records of its own; the Club read gives it the group of merged client cards.
      if (request.method === 'GET' && url.pathname === '/api/v1/club/group') {
        const clientId = url.searchParams.get('clientId') ?? '';
        if (!/^[A-Za-z0-9_-]{1,64}$/.test(clientId)) throw new HttpError('bad_request', { message: 'Ficha inválida.' });
        return json({ clientIds: await readClientGroup(env.DB, clientId) });
      }

      if (request.method === 'GET' && url.pathname === '/api/v1/account') return json(await myAccount(env, device));
      if (request.method === 'POST' && url.pathname === '/api/v1/account/profile') {
        try {
          return json(await updateOwnProfile117(env, device, await readJson<unknown>(request)));
        } catch (error) {
          if (error instanceof ProfileSchemaUnavailableError) return json({ error: error.code, ...error.extra }, error.status);
          throw error;
        }
      }
      if (request.method === 'GET' && url.pathname === '/api/v1/accounts') return json(await listAccounts(env, device));
      const accountMatch = ACCOUNT_PATH.exec(url.pathname);
      if (request.method === 'POST' && accountMatch?.[1]) {
        return json(await changeAccount(env, device, accountMatch[1], await readJson<unknown>(request)));
      }

      const imageMatch = IMAGE_PATH.exec(url.pathname);
      if (imageMatch?.[1] && request.method === 'PUT') return json(await putImage(env, imageMatch[1], request), 201);
      if (imageMatch?.[1] && request.method === 'GET') return await getImage(env, imageMatch[1]);

      const revokeMatch = REVOKE_PATH.exec(url.pathname);
      if (request.method === 'POST' && revokeMatch?.[1]) {
        const body = await readJson<{ idToken?: unknown }>(request);
        await revoke(env, revokeMatch[1], body.idToken);
        return json({ revoked: revokeMatch[1] });
      }

      return new Response('No encontrado', { status: 404 });
    } catch (error) {
      if (error instanceof HttpError) return errorResponse(error.code, error.extra);
      // Never log request content: it may hold personal data.
      console.error('server_error', error instanceof Error ? error.name : 'unknown');
      return errorResponse('server_error');
    }
  },
} satisfies ExportedHandler<Env>;

/** One token per request from the Workers Rate Limiting binding; 429 rate_limited when the key ran out. */
async function limit(env: Env, key: string): Promise<void> {
  let success = env.DIAGNOSTICS === '1';
  try {
    if (env.RATE_LIMITER) ({ success } = await env.RATE_LIMITER.limit({ key }));
  } catch {
    // Production fails closed (429 below); only DIAGNOSTICS=1 in local runs and tests lets a missing or failing limiter pass.
  }
  if (!success) throw new HttpError('rate_limited', { message: 'Demasiadas solicitudes; se reintenta en un minuto.' });
}

function requireProtocol(version: unknown): void {
  if (version !== PROTOCOL_VERSION) throw new HttpError('protocol_unsupported', { minProtocolVersion: PROTOCOL_VERSION });
}

function hasOpId(op: Pick<Operation, 'opId'>): boolean {
  return typeof op === 'object' && op !== null && typeof op.opId === 'string' && op.opId.length > 0 && op.opId.length <= 64;
}
