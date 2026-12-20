import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { serveRouteFixture } from './web-route-fixture.mjs';

/**
 * #609 · Prueba de navegador real (app compilada + API ficticia) para unir fichas.
 * El Worker/D1 se prueba aparte en product/server/test/material-merge-routes117.test.ts.
 * Reutiliza el seed sintético de test-workshop-bin-555.mjs y el servidor local de web-route-fixture.mjs.
 * Sólo se intercepta /api/* y se bloquea cualquier origen externo: no hay internet.
 */

const APP_ID = 'maca-w7-lab-520';
const SYNTHETIC_UID = 'synthetic-author';
const PREVIEW_PATH = '/api/v1/material-merges/preview';
const MERGE_PATH = '/api/v1/material-merges';
const PULL_PATH = '/api/v1/pull';
const UNDO_ROUTE = /^\/api\/v1\/material-merges\/([^/]+)\/undo$/;
const PREVIEW_TOKEN_PREFIX = 'mm117';
const WORKSHOP = 'taller-ensayo-609';
const EPOCH = 'epoca-609';
const BINNED_AT = '2026-12-20T10:00:00.000Z';
const HISTORIC_AT = '2026-10-01T10:00:00.000Z';

const TARGET_ID = 'mat-destino-609';
const SOURCE_ONE_ID = 'mat-origen-uno-609';
const SOURCE_TWO_ID = 'mat-origen-dos-609';
const MODEL_ID = 'modelo-ramo-609';
const TARGET_NAME = 'Rosa Destino 609';
const SOURCE_ONE_NAME = 'Rosa Origen Uno 609';
const SOURCE_TWO_NAME = 'Rosa Origen Dos 609';
const MODEL_NAME = 'Ramo histórico 609';

const ACCOUNTS = Object.freeze({
  admin: { uid: SYNTHETIC_UID, name: 'Taller de ensayo', role: 'admin', permissions: ['catalogo', 'pedidos'], pending: 0 },
  collaborator: { uid: SYNTHETIC_UID, name: 'Persona colaboradora de ensayo', role: 'colaboradora', permissions: ['pedidos'], pending: 0 },
});

// Compra histórica de la fixture: ninguna llamada de unión/deshacer debe modificarla.
const HISTORICAL_PURCHASE = Object.freeze({
  id: 'compra-historica-609',
  at: '2026-09-15T12:00:00.000Z',
  materialId: SOURCE_ONE_ID,
  presentationId: 'src1-hist',
  label: 'Compra histórica 609',
  quantity: 5,
  packagePriceCents: 150,
  totalCents: 150,
  note: 'Conservada sin cambios por la unión ficticia 609.',
});

function makeRecord(entity, id, fields) {
  return {
    entity, id, revision: 0, lastOpId: null, updatedBy: null, seq: 0, deleted: false,
    fields: { ...fields, createdBy: SYNTHETIC_UID, createdAt: '2026-01-01T00:00:00.000Z' },
  };
}

function materialFields(name, price, presentationId, label) {
  return {
    name,
    kind: 'flor',
    recipeUnit: 'tallo',
    packagePriceCents: price,
    unitsPerPackage: 10,
    applyFactor: true,
    active: true,
    synonyms: JSON.stringify([]),
    notes: 'fictional-609',
    presentations: JSON.stringify([
      { id: presentationId, label, unitsPerPackage: 10, packagePriceCents: price, active: true },
    ]),
  };
}

function syntheticRecords() {
  const setting = makeRecord('setting', 'global', {
    factors: JSON.stringify([
      { id: 'base', label: 'Base', multiplier: '2.6', isBase: true },
      { id: 'low', label: 'Low', multiplier: '1.75', isBase: false },
    ]),
    depositPercent: 20,
    leadTimeHours: 24,
    shifts: JSON.stringify([{ id: 'day', label: 'Day', start: '08:00', end: '18:00', weekdays: [1] }]),
    cancelWindowHours: 24,
    settleBeforeShipping: true,
    retentionClientMonths: 12,
    retentionRecipientDays: 30,
    retentionOpenQuoteDays: 90,
  });
  const target = makeRecord('material', TARGET_ID, materialFields(TARGET_NAME, 350, 'tgt-pack', 'Paquete destino'));
  const sourceOne = makeRecord('material', SOURCE_ONE_ID, materialFields(SOURCE_ONE_NAME, 280, 'src1-pack', 'Paquete origen uno'));
  const sourceTwo = makeRecord('material', SOURCE_TWO_ID, materialFields(SOURCE_TWO_NAME, 310, 'src2-pack', 'Paquete origen dos'));
  const model = makeRecord('model', MODEL_ID, {
    name: MODEL_NAME,
    active: true,
    recipe: JSON.stringify([
      { materialId: SOURCE_ONE_ID, presentationId: 'src1-pack', measure: 'unidad', qty: '2', alternatives: [] },
    ]),
    variants: JSON.stringify([{ id: 'grande', label: 'Grande', multiplier: '2' }]),
  });
  return [setting, target, sourceOne, sourceTwo, model];
}

async function buildStorageChunks() {
  const { build } = await import('vite');
  const appRoot = resolve(import.meta.dirname, '..');
  const entries = {
    store: resolve(appRoot, 'src/storage/indexeddb-store.ts'),
    crypto: resolve(appRoot, 'src/storage/web-crypto.ts'),
  };
  const result = await build({
    configFile: false,
    envFile: false,
    publicDir: false,
    root: appRoot,
    logLevel: 'silent',
    build: {
      write: false,
      minify: false,
      lib: { entry: entries, formats: ['es'] },
    },
  });
  const outputs = Array.isArray(result) ? result : [result];
  const chunks = new Map();
  const entryFiles = {};
  for (const output of outputs) {
    if (!output || typeof output !== 'object' || !Array.isArray(output.output)) continue;
    for (const item of output.output) {
      if (item.type !== 'chunk') continue;
      const name = String(item.fileName).replace(/\\/g, '/');
      chunks.set(`/${name}`, item.code);
      if (item.isEntry && item.name in entries) entryFiles[item.name] = name;
    }
  }
  for (const key of Object.keys(entries)) assert.ok(entryFiles[key], `missing entry chunk: ${key}`);
  return { chunks, entryFiles };
}

function seedHtml(entryFiles) {
  const records = syntheticRecords();
  const storeUrl = `/${String(entryFiles.store).replace(/^\/+/, '')}`;
  const cryptoUrl = `/${String(entryFiles.crypto).replace(/^\/+/, '')}`;
  const safeRecords = JSON.stringify(records).replace(/</g, '\\u003c');
  const author = {
    uid: SYNTHETIC_UID,
    deviceId: 'test-device-609',
    deviceCode: 'D69',
    ordersCapability: 'orders-v1',
    credential: 'synthetic-only',
  };
  return `<!doctype html>
<html lang="es">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Semilla ficticia 609</title></head>
<body>
<p id="seed-status">Preparando semilla ficticia de la prueba 609…</p>
<script type="module">
const APP_ID = ${JSON.stringify(APP_ID)};
const SEED_RECORDS = ${safeRecords};
const SEED_AUTHOR = ${JSON.stringify(author)};
try {
  const marker = 'maca-preview-profile:' + APP_ID;
  let existing = false;
  try { existing = window.localStorage.getItem(marker) === '1'; } catch {}
  if (!existing) {
    const [{ IndexedDbRecordStore }, { openWithDeviceKey }] = await Promise.all([
      import(${JSON.stringify(storeUrl)}),
      import(${JSON.stringify(cryptoUrl)}),
    ]);
    const { codec } = await openWithDeviceKey(APP_ID);
    const store = await IndexedDbRecordStore.open(APP_ID, indexedDB, codec);
    try {
      await store.applyPullPage(SEED_RECORDS, SEED_AUTHOR);
    } finally {
      if (typeof store.close === 'function') await store.close();
    }
    try { window.localStorage.setItem(marker, '1'); } catch {}
  }
  window.location.replace('/');
} catch (error) {
  const node = document.createElement('pre');
  node.setAttribute('role', 'alert');
  node.textContent = 'No se pudo preparar la semilla ficticia: ' + (error && error.message ? error.message : String(error));
  document.body.appendChild(node);
  console.error(error);
}
</script>
</body>
</html>`;
}

const clone = (value) => JSON.parse(JSON.stringify(value));

function previewPresentation(id, label, units, price, unit, extra = {}) {
  const unitCostCents = price / units;
  return {
    id,
    label,
    unitsPerPackage: units,
    recipeUnit: unit,
    packagePriceCents: price,
    seasonPriceCents: null,
    active: true,
    ...extra,
    unitCost: {
      packagePriceCents: price,
      unitsPerPackage: units,
      unit,
      unitCostCents,
      unitCostExact: String(unitCostCents),
    },
  };
}

function previewMaterial(id, name, revision, price, presentations) {
  return {
    id,
    revision,
    name,
    kind: 'flor',
    active: true,
    applyFactor: true,
    recipeUnit: 'tallo',
    packagePriceCents: price,
    unitsPerPackage: 10,
    seasonPriceCents: null,
    seasonUntil117: null,
    costChecked117: '2026-12-19T10:00:00.000Z',
    presentations,
  };
}

function buildPreview(sourceId, state) {
  const isOne = sourceId === SOURCE_ONE_ID;
  const sourceName = isOne ? SOURCE_ONE_NAME : SOURCE_TWO_NAME;
  const sourcePrice = isOne ? 280 : 310;
  const sourcePresId = isOne ? 'src1-pack' : 'src2-pack';
  const sourceLabel = isOne ? 'Paquete origen uno' : 'Paquete origen dos';
  const sourcePresentations = [
    previewPresentation(sourcePresId, sourceLabel, 10, sourcePrice, 'tallo', { base: true }),
  ];
  if (isOne) {
    sourcePresentations.push(previewPresentation(
      HISTORICAL_PURCHASE.presentationId,
      HISTORICAL_PURCHASE.label,
      HISTORICAL_PURCHASE.quantity,
      HISTORICAL_PURCHASE.packagePriceCents,
      'tallo',
      { active: false, binnedAt117: HISTORIC_AT, previousActive117: false },
    ));
  }
  const sourceRevision = state.revisions[`material:${sourceId}`] ?? 2;
  const targetRevision = state.revisions[`material:${TARGET_ID}`] ?? 3;
  const source = previewMaterial(sourceId, sourceName, sourceRevision, sourcePrice, sourcePresentations);
  const target = previewMaterial(TARGET_ID, TARGET_NAME, targetRevision, 350, [
    previewPresentation('tgt-pack', 'Paquete destino', 10, 350, 'tallo', { base: true }),
  ]);
  return {
    source: { ...source, resulting: { active: false, binnedAt117: BINNED_AT } },
    target,
    originMap: [{
      from: { materialId: sourceId, recipeUnit: 'tallo', presentationId: sourcePresId },
      to: { materialId: TARGET_ID, recipeUnit: 'tallo', presentationId: 'tgt-pack' },
    }],
    rewrittenLines: [{
      modelId: MODEL_ID,
      before: { materialId: sourceId, measure: 'unidad', qty: '2', alternatives: [], presentationId: sourcePresId },
      after: { materialId: TARGET_ID, measure: 'unidad', qty: '2', alternatives: [], presentationId: 'tgt-pack' },
    }],
    touchedModels: [{
      id: MODEL_ID,
      name: MODEL_NAME,
      active: true,
      archived: false,
      rewrittenLines: 1,
      variantIds: ['grande'],
    }],
    touchedModelNames: [MODEL_NAME],
    balances: { before: [], after: [], movedCounts: [], changed: false, alreadyMigrated: false },
    snapshots: { quotes: 'unchanged', orders: 'unchanged', prices: 'unchanged', notes: [HISTORICAL_PURCHASE.note] },
  };
}

function createState() {
  return {
    role: 'admin',
    receipts: [],
    previews: [],
    requests: [],
    accountCalls: [],
    pullCalls: [],
    offlineApi: [],
    unexpected: [],
    undoMode: 'apply',
    tokenSeq: 0,
    clock: 0,
    maxSeq: 40,
    revisions: {
      [`material:${TARGET_ID}`]: 3,
      [`material:${SOURCE_ONE_ID}`]: 2,
      [`material:${SOURCE_TWO_ID}`]: 2,
      [`model:${MODEL_ID}`]: 0,
      'setting:global': 0,
    },
    historicalPurchase: clone(HISTORICAL_PURCHASE),
  };
}

function nextAt(state) {
  state.clock += 1;
  return new Date(Date.parse('2026-12-20T10:00:00.000Z') + state.clock * 60000).toISOString();
}

function sha256Hex(value) {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

function encodeBase64Url(value) {
  return Buffer.from(value, 'utf8').toString('base64url');
}

function canonicalTokenPayload(payload) {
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

function createPreviewToken(payload) {
  const canonical = canonicalTokenPayload(payload);
  const digest = sha256Hex(canonical);
  return { token: `${PREVIEW_TOKEN_PREFIX}.${encodeBase64Url(canonical)}.${digest}`, digest };
}

function parsePreviewToken(token) {
  if (typeof token !== 'string' || token.length === 0 || token.length > 4096) return null;
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== PREVIEW_TOKEN_PREFIX) return null;
  const [, encoded, providedDigest] = parts;
  if (!/^[A-Za-z0-9_-]+$/.test(encoded) || !/^[0-9a-f]{64}$/.test(providedDigest)) return null;
  let decoded;
  let raw;
  try {
    decoded = Buffer.from(encoded, 'base64url').toString('utf8');
    raw = JSON.parse(decoded);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const idPattern = /^[A-Za-z0-9_-]{1,64}$/;
  if (
    raw.v !== 1
    || typeof raw.workshop !== 'string' || raw.workshop.length === 0 || raw.workshop.length > 200
    || !idPattern.test(String(raw.sourceId ?? '')) || !idPattern.test(String(raw.targetId ?? ''))
    || raw.sourceId === raw.targetId
    || (raw.name !== null && (typeof raw.name !== 'string' || raw.name.trim().length === 0 || raw.name.length > 120))
    || typeof raw.epoch !== 'string' || raw.epoch.length === 0 || raw.epoch.length > 200
    || !Number.isSafeInteger(raw.baseSeq) || raw.baseSeq < 0
    || typeof raw.binnedAt !== 'string' || Number.isNaN(Date.parse(raw.binnedAt))
  ) return null;
  const payload = {
    v: 1,
    workshop: raw.workshop,
    sourceId: raw.sourceId,
    targetId: raw.targetId,
    name: raw.name,
    epoch: raw.epoch,
    baseSeq: raw.baseSeq,
    binnedAt: raw.binnedAt,
  };
  const canonical = canonicalTokenPayload(payload);
  if (canonical !== decoded) return null;
  const digest = sha256Hex(canonical);
  if (digest !== providedDigest) return null;
  return { payload, digest };
}

function summarizeReceipt(state, receipt) {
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
    canUndo: receipt.reversal === null && receipt.postSeq === state.maxSeq,
  };
}

function applyMerge117(state, payload, opId, requestIdentity) {
  const changes = [
    ['material', TARGET_ID],
    ['material', payload.sourceId],
    ['model', MODEL_ID],
    ['setting', 'global'],
  ].map(([entity, id]) => {
    const key = `${entity}:${id}`;
    const revision = (Number.isSafeInteger(state.revisions[key]) ? state.revisions[key] : 0) + 1;
    state.revisions[key] = revision;
    return { entity, id, revision };
  });
  const postSeq = state.maxSeq + changes.length;
  state.maxSeq = postSeq;
  return {
    opId,
    workshop: WORKSHOP,
    epoch: EPOCH,
    baseSeq: payload.baseSeq,
    at: nextAt(state),
    changes,
    reversal: null,
    postSeq,
    requestIdentity,
  };
}

function applyUndo117(state, receipt, undoOpId) {
  const nextChanges = receipt.changes.map((change) => {
    const key = `${change.entity}:${change.id}`;
    const revision = (Number.isSafeInteger(state.revisions[key]) ? state.revisions[key] : change.revision) + 1;
    state.revisions[key] = revision;
    return revision;
  });
  state.maxSeq += nextChanges.length;
  receipt.reversal = { opId: undoOpId, at: nextAt(state) };
}

function createApiFixture(state, origin) {
  const cors = {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'authorization, content-type, x-protocol-version',
    'cache-control': 'no-store',
  };
  const json = (route, status, body) => route.fulfill({
    status,
    headers: { ...cors, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const empty = (route) => route.fulfill({ status: 204, headers: cors });
  const parseBody = (request) => {
    const raw = request.postData();
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return raw; }
  };

  return async (route, request, url) => {
    const method = request.method();
    if (url.pathname === '/api/v1/account') {
      if (method === 'OPTIONS') return empty(route);
      if (method === 'GET') {
        state.accountCalls.push(state.role);
        return json(route, 200, ACCOUNTS[state.role]);
      }
      state.unexpected.push(`account:${method}`);
      return route.abort('blockedbyclient');
    }
    if (!url.pathname.startsWith('/api/')) return route.continue();
    if (method === 'OPTIONS') return empty(route);

    if (url.pathname === PULL_PATH) {
      if (method !== 'GET') {
        state.unexpected.push(`pull:${method}`);
        return route.abort('blockedbyclient');
      }
      const rawCursor = url.searchParams.get('cursor');
      const cursor = rawCursor === null || rawCursor === '' ? 0 : Number(rawCursor);
      if (!Number.isInteger(cursor) || cursor < 0) {
        state.unexpected.push(`pull-cursor:${rawCursor}`);
        return json(route, 400, { error: 'invalid_request', reason: 'invalid_request', message: 'Cursor inválido.' });
      }
      state.pullCalls.push({
        role: state.role,
        method,
        path: url.pathname,
        requestProtocol: request.headers()['x-protocol-version'] ?? null,
        status: 200,
        protocolVersion: 4,
        epoch: EPOCH,
        capabilities: ['orders-v1', 'material-merge'],
      });
      return json(route, 200, {
        protocolVersion: 4,
        epoch: EPOCH,
        capabilities: ['orders-v1', 'material-merge'],
        ordersCapability: 'orders-v1',
        records: [],
        nextCursor: cursor,
        hasMore: false,
        folioHighWater: 0,
      });
    }

    const path = url.pathname.replace(/\/+$/, '') || '/';
    const body = parseBody(request);
    const isMergeArea = path === PREVIEW_PATH
      || path === MERGE_PATH
      || path.startsWith(`${MERGE_PATH}/`);
    if (isMergeArea) {
      state.requests.push({ role: state.role, method, path: url.pathname, body });
      if (state.role !== 'admin') {
        return json(route, 403, { error: 'not_allowed', reason: 'not_admin', message: 'Sólo administración puede unir fichas.' });
      }
      if (path === PREVIEW_PATH) {
        if (method !== 'POST') {
          return json(route, 405, { error: 'invalid_request', reason: 'invalid_request', message: 'Método no permitido.' });
        }
        if (!body || typeof body !== 'object' || Array.isArray(body) ||
          ![SOURCE_ONE_ID, SOURCE_TWO_ID].includes(body.sourceId) || body.targetId !== TARGET_ID ||
          (body.name !== undefined && (typeof body.name !== 'string' || body.name.trim().length === 0 || body.name.length > 120))) {
          return json(route, 400, { error: 'invalid_request', reason: 'invalid_request', message: 'Fichas de previsualización inválidas.' });
        }
        const payload = {
          v: 1,
          workshop: WORKSHOP,
          sourceId: body.sourceId,
          targetId: body.targetId,
          name: body.name ?? null,
          epoch: EPOCH,
          baseSeq: state.maxSeq,
          binnedAt: BINNED_AT,
        };
        const { token, digest } = createPreviewToken(payload);
        state.tokenSeq += 1;
        state.previews.push({
          token,
          digest,
          payload,
          sourceId: body.sourceId,
          targetId: body.targetId,
          name: body.name ?? null,
        });
        return json(route, 200, {
          previewToken: token,
          preview: buildPreview(body.sourceId, state),
        });
      }
      if (path === MERGE_PATH) {
        if (method === 'GET') {
          return json(route, 200, state.receipts.map((receipt) => summarizeReceipt(state, receipt)));
        }
        if (method !== 'POST') {
          return json(route, 405, { error: 'invalid_request', reason: 'invalid_request', message: 'Método no permitido.' });
        }
        if (!body || typeof body !== 'object' || Array.isArray(body) ||
          typeof body.previewToken !== 'string' ||
          typeof body.opId !== 'string' || !/^[A-Za-z0-9_.:-]{1,128}$/.test(body.opId)) {
          return json(route, 400, { error: 'invalid_request', reason: 'invalid_request', message: 'Confirmación inválida.' });
        }
        const parsed = parsePreviewToken(body.previewToken);
        if (!parsed) {
          return json(route, 400, { error: 'invalid_request', reason: 'invalid_preview_token', message: 'La vista previa no es válida o expiró; vuelve a previsualizar.' });
        }
        if (parsed.payload.workshop !== WORKSHOP) {
          return json(route, 400, { error: 'invalid_request', reason: 'invalid_preview_token', message: 'La vista previa no es válida o expiró; vuelve a previsualizar.' });
        }
        if (parsed.payload.epoch !== EPOCH) {
          return json(route, 409, { error: 'epoch_changed', reason: 'epoch_changed', message: 'El taller cambió de época; vuelve a previsualizar.', epoch: EPOCH, restoredAtSeq: state.maxSeq });
        }
        const requestIdentity = sha256Hex(`${body.opId}\u0000${parsed.digest}`);
        const existing = state.receipts.find((entry) => entry.opId === body.opId);
        if (existing) {
          if (existing.requestIdentity !== requestIdentity) {
            return json(route, 409, { error: 'epoch_changed', reason: 'op_id_mismatch', message: 'El identificador de operación ya fue usado con otro contenido.' });
          }
          return json(route, 200, { status: 'duplicate', receipt: summarizeReceipt(state, existing) });
        }
        if (parsed.payload.baseSeq !== state.maxSeq) {
          return json(route, 409, { error: 'epoch_changed', reason: 'stale_preview', message: 'La vista previa está desactualizada; vuelve a previsualizar.', epoch: EPOCH, restoredAtSeq: state.maxSeq });
        }
        const receipt = applyMerge117(state, parsed.payload, body.opId, requestIdentity);
        state.receipts.unshift(receipt);
        return json(route, 200, { status: 'applied', receipt: summarizeReceipt(state, receipt) });
      }
      const undoMatch = path.match(UNDO_ROUTE);
      if (undoMatch) {
        if (method !== 'POST') {
          return json(route, 405, { error: 'invalid_request', reason: 'invalid_request', message: 'Método no permitido.' });
        }
        let opId;
        try { opId = decodeURIComponent(undoMatch[1]); } catch { opId = ''; }
        if (!/^[A-Za-z0-9_.:-]{1,128}$/.test(opId)) {
          return json(route, 400, { error: 'invalid_request', reason: 'invalid_request', message: 'El identificador de la unión no es válido.' });
        }
        if (!body || typeof body !== 'object' || Array.isArray(body) ||
          typeof body.undoOpId !== 'string' || !/^[A-Za-z0-9_.:-]{1,128}$/.test(body.undoOpId)) {
          return json(route, 400, { error: 'invalid_request', reason: 'invalid_request', message: 'undoOpId no es válido.' });
        }
        const receipt = state.receipts.find((entry) => entry.opId === opId);
        if (!receipt) {
          return json(route, 404, { error: 'not_found', reason: 'receipt_not_found', message: 'No se encontró la unión indicada.' });
        }
        if (state.undoMode === 'conflict') {
          return json(route, 409, {
            error: 'conflict',
            reason: 'merge_conflict',
            message: 'La ficha cambió después de unir. El recibo permanece intacto.',
          });
        }
        let status = 'applied';
        if (receipt.reversal) {
          if (receipt.reversal.opId !== body.undoOpId) {
            return json(route, 409, { error: 'epoch_changed', reason: 'already_reverted', message: 'La unión ya fue revertida.' });
          }
          status = 'duplicate';
        } else {
          applyUndo117(state, receipt, body.undoOpId);
        }
        return json(route, 200, { status, receipt: summarizeReceipt(state, receipt) });
      }
      return json(route, 404, { error: 'not_found', reason: 'invalid_request', message: 'Ruta no encontrada.' });
    }

    state.offlineApi.push({ method, path: url.pathname });
    return route.abort('internetdisconnected');
  };
}

const V = { visible: true };
const testId = (page, id) => page.getByTestId(id).filter(V);
const normalizedText = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

async function waitUntil(check, label, timeout = 10000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (check()) return;
    await new Promise((resolveWait) => setTimeout(resolveWait, 25));
  }
  assert.fail(`tiempo agotado esperando: ${label}`);
}

async function assertFocusOn(page, testIdName) {
  await page.waitForFunction((wanted) => {
    const active = document.activeElement;
    return active instanceof HTMLElement && active.getAttribute('data-testid') === wanted;
  }, testIdName);
}

async function capture(page, captureDir, name) {
  if (!captureDir) return;
  await page.screenshot({
    path: join(captureDir, `merge-609-${name}.png`),
    fullPage: true,
    animations: 'disabled',
  });
}

async function openMoreFlores(page) {
  const tab = testId(page, 'tab-more');
  await tab.waitFor({ state: 'visible' });
  await tab.click();
  const moreScreen = page.locator(
    '[data-testid="more-bin"], [data-testid="more-stock"], [data-testid="more-materials"], ' +
    '[data-testid="more-flowers"], [data-testid="more-flores"], [data-testid="more-insumos"], ' +
    '[data-testid="more-catalogo"], [data-testid="more-materiales"]',
  ).filter(V).first();
  await moreScreen.waitFor({ state: 'visible' });
  const direct = page.locator(
    '[data-testid="more-stock"], [data-testid="more-materials"], [data-testid="more-flowers"], ' +
    '[data-testid="more-flores"], [data-testid="more-insumos"], [data-testid="more-catalogo"], ' +
    '[data-testid="more-materiales"]',
  ).filter(V).first();
  if (await direct.count() > 0) {
    await direct.click();
  } else {
    const asButton = page.getByRole('button', { name: /^Flores\b/i }).filter(V).first();
    if (await asButton.count() > 0) {
      await asButton.click();
    } else {
      const asLink = page.getByRole('link', { name: /^Flores\b/i }).filter(V).first();
      await asLink.waitFor({ state: 'visible' });
      await asLink.click();
    }
  }
  await page.getByRole('heading', { name: 'Flores e insumos', exact: true }).filter(V)
    .waitFor({ state: 'visible' });
}

async function openTargetForm(page) {
  await openMoreFlores(page);
  const row = page.locator(`[data-testid="stock-row"][data-material-id="${TARGET_ID}"]`).filter(V).first();
  await row.waitFor({ state: 'visible' });
  await row.click();
  const form = page.getByRole('dialog', { name: 'Flor o insumo' });
  await form.waitFor({ state: 'visible' });
  const name = form.getByTestId('stock-name').filter(V);
  await name.waitFor({ state: 'visible' });
  assert.equal(normalizedText(await name.innerText()), TARGET_NAME, 'la ficha abierta debe ser el destino exacto');
  return form;
}

async function openMergePicker(form) {
  const options = form.getByTestId('stock-options').filter(V);
  await options.waitFor({ state: 'visible' });
  await options.click();
  const menu = form.getByTestId('stock-options-menu');
  await menu.waitFor({ state: 'visible' });
  assert.equal(await menu.getAttribute('role'), 'menu');
  const open = menu.getByTestId('stock-merge-open');
  await open.waitFor({ state: 'visible' });
  assert.match(normalizedText(await open.innerText()), /^Unir con otra ficha/);
  await open.click();
  const dialog = form.page().getByRole('dialog', { name: 'Unir fichas' });
  await dialog.waitFor({ state: 'visible' });
  return { options, menu, dialog };
}

async function pickOriginAndPreview(page, dialog, sourceId, sourceName) {
  const targetCard = dialog.getByTestId('merge-target');
  await targetCard.waitFor({ state: 'visible' });
  assert.equal(normalizedText(await targetCard.locator('h3').innerText()), TARGET_NAME);
  const search = dialog.getByTestId('merge-search');
  await search.waitFor({ state: 'visible' });
  await search.fill(sourceName);
  const candidate = dialog.locator(`[data-testid="merge-candidate"][data-material-id="${sourceId}"]`);
  await candidate.waitFor({ state: 'visible' });
  assert.match(normalizedText(await candidate.innerText()), new RegExp(sourceName));
  await candidate.click();
  assert.equal(await candidate.getAttribute('aria-pressed'), 'true', 'el origen elegido debe quedar marcado');
  const preview = dialog.getByTestId('merge-preview');
  assert.equal(await preview.isDisabled(), false);
  await preview.click();
  const check = dialog.getByTestId('merge-confirm-check');
  await check.waitFor({ state: 'visible' });
  return check;
}

async function confirmPreview(dialog) {
  const check = dialog.getByTestId('merge-confirm-check');
  const confirm = dialog.getByTestId('merge-confirm');
  assert.equal(await check.isChecked(), false);
  assert.equal(await confirm.isDisabled(), true, 'Unir fichas debe esperar la confirmación');
  await check.check();
  assert.equal(await confirm.isDisabled(), false);
  await confirm.click();
  const receipt = dialog.getByTestId('merge-receipt');
  await receipt.waitFor({ state: 'visible' });
  return receipt;
}

function assertHistoricalIntact(state) {
  assert.deepEqual(state.historicalPurchase, HISTORICAL_PURCHASE, 'la compra histórica de la fixture no debe cambiar');
  assert.equal(JSON.stringify(state.historicalPurchase), JSON.stringify(HISTORICAL_PURCHASE));
}

function assertUndoRequest(request, opId) {
  assert.equal(request.method, 'POST');
  assert.equal(
    request.path,
    `${MERGE_PATH}/${encodeURIComponent(opId)}/undo`,
    `URL exacta de deshacer del Worker con el opId ${opId}: ${request.path}`,
  );
  assert.deepEqual(Object.keys(request.body ?? {}), ['undoOpId']);
  assert.equal(typeof request.body.undoOpId, 'string');
  assert.ok(request.body.undoOpId.length > 0);
  return request.body.undoOpId;
}

async function runAdminScenario({ page, form, state, captureDir, tag }) {
  const shot = (name) => capture(page, captureDir, `${tag}-${name}`);
  await shot('01-mas');
  const opened = await openMergePicker(form);
  let dialog = opened.dialog;
  await shot('02-elegir-origen');

  // Primera unión: origen uno -> destino. Previsualización, confirmación y recibo.
  const reqPreview1 = state.requests.length;
  await pickOriginAndPreview(page, dialog, SOURCE_ONE_ID, SOURCE_ONE_NAME);
  await waitUntil(() => state.requests.length === reqPreview1 + 1, 'POST preview origen uno');
  const preview1 = state.requests[reqPreview1];
  assert.equal(preview1.role, 'admin');
  assert.equal(preview1.method, 'POST');
  assert.equal(preview1.path, PREVIEW_PATH);
  assert.deepEqual(preview1.body, { sourceId: SOURCE_ONE_ID, targetId: TARGET_ID });

  const previewText = normalizedText(await dialog.innerText());
  assert.ok(previewText.includes(SOURCE_ONE_NAME));
  assert.ok(previewText.includes(TARGET_NAME));
  assert.ok(previewText.includes(HISTORICAL_PURCHASE.label), 'la presentación histórica debe verse en la previsualización');
  assert.ok(previewText.includes('Histórica · intacta'));
  assert.ok(previewText.includes(HISTORICAL_PURCHASE.note), 'la nota de compra histórica debe verse en la previsualización');
  assert.ok(previewText.includes(MODEL_NAME));
  assertHistoricalIntact(state);
  await shot('03-previsualizacion');

  const token1 = state.previews.at(-1).token;
  const reqConfirm1 = state.requests.length;
  let receipt = await confirmPreview(dialog);
  await waitUntil(() => state.requests.length === reqConfirm1 + 1, 'POST confirm origen uno');
  const confirm1 = state.requests[reqConfirm1];
  assert.equal(confirm1.role, 'admin');
  assert.equal(confirm1.method, 'POST');
  assert.equal(confirm1.path, MERGE_PATH);
  assert.deepEqual(Object.keys(confirm1.body).sort(), ['opId', 'previewToken']);
  assert.equal(confirm1.body.previewToken, token1, 'la confirmación debe usar el token exacto de la previsualización');
  assert.equal(typeof confirm1.body.opId, 'string');
  assert.ok(confirm1.body.opId.length > 0);
  const opId1 = confirm1.body.opId;
  assert.equal(state.receipts[0].opId, opId1);
  await assertFocusOn(page, 'merge-undo');
  const receiptText1 = normalizedText(await receipt.innerText());
  assert.ok(receiptText1.includes(`Operación ${opId1}`));
  assert.ok(receiptText1.includes(TARGET_ID), 'el recibo debe nombrar la ficha destino exacta');
  assert.ok(receiptText1.includes(SOURCE_ONE_ID), 'el recibo debe nombrar la ficha origen exacta');
  assert.ok(receiptText1.includes(MODEL_ID));
  assert.ok(receiptText1.includes(`Taller ${WORKSHOP}`));
  assert.ok(receiptText1.includes(`Época ${EPOCH}`));
  assert.ok(!receiptText1.includes('Deshecho el'));
  assertHistoricalIntact(state);
  await shot('04-recibo');

  // Deshacer correcto: URL con opId exacto, cuerpo undoOpId exacto y recibo con reversión.
  const reqUndo1 = state.requests.length;
  await receipt.getByTestId('merge-undo').click();
  await waitUntil(() => state.requests.length === reqUndo1 + 1, 'POST undo correcto');
  const undo1 = state.requests[reqUndo1];
  assert.equal(undo1.role, 'admin');
  const undoOpId1 = assertUndoRequest(undo1, opId1);
  const status1 = receipt.getByRole('status');
  await status1.waitFor({ state: 'visible' });
  assert.equal(normalizedText(await status1.innerText()), 'Sin cambios: unión deshecha. El recibo se conserva.');
  await page.waitForFunction((undoId) => {
    const node = document.querySelector('[data-testid="merge-receipt"]');
    const text = String(node?.textContent ?? '');
    return text.includes('Deshecho el') && text.includes(undoId);
  }, undoOpId1);
  assert.equal(await receipt.getByTestId('merge-undo').count(), 0, 'tras deshacer ya no se ofrece Deshacer');
  assert.equal(state.receipts[0].reversal.opId, undoOpId1);
  assertHistoricalIntact(state);
  await shot('05-deshecho');

  // Cerrar la hoja devuelve el foco al disparador ⋮ de la ficha destino.
  await dialog.getByTestId('merge-close').click();
  await dialog.waitFor({ state: 'hidden' });
  await assertFocusOn(page, 'stock-options');

  // Segunda unión: origen dos -> mismo destino, para probar el conflicto al deshacer.
  const reopened = await openMergePicker(form);
  dialog = reopened.dialog;
  const reqPreview2 = state.requests.length;
  await pickOriginAndPreview(page, dialog, SOURCE_TWO_ID, SOURCE_TWO_NAME);
  await waitUntil(() => state.requests.length === reqPreview2 + 1, 'POST preview origen dos');
  const preview2 = state.requests[reqPreview2];
  assert.equal(preview2.method, 'POST');
  assert.equal(preview2.path, PREVIEW_PATH);
  assert.deepEqual(preview2.body, { sourceId: SOURCE_TWO_ID, targetId: TARGET_ID });
  const previewText2 = normalizedText(await dialog.innerText());
  assert.ok(previewText2.includes(SOURCE_TWO_NAME));
  assert.ok(previewText2.includes(TARGET_NAME));
  assert.ok(previewText2.includes(HISTORICAL_PURCHASE.note));
  assertHistoricalIntact(state);

  const token2 = state.previews.at(-1).token;
  const reqConfirm2 = state.requests.length;
  receipt = await confirmPreview(dialog);
  await waitUntil(() => state.requests.length === reqConfirm2 + 1, 'POST confirm origen dos');
  const confirm2 = state.requests[reqConfirm2];
  assert.equal(confirm2.method, 'POST');
  assert.equal(confirm2.path, MERGE_PATH);
  assert.deepEqual(Object.keys(confirm2.body).sort(), ['opId', 'previewToken']);
  assert.equal(confirm2.body.previewToken, token2);
  assert.equal(typeof confirm2.body.opId, 'string');
  assert.ok(confirm2.body.opId.length > 0);
  const opId2 = confirm2.body.opId;
  assert.notEqual(opId2, opId1);
  assert.equal(state.receipts[0].opId, opId2);
  assert.equal(state.receipts[0].reversal, null);
  await assertFocusOn(page, 'merge-undo');
  const receiptText2 = normalizedText(await receipt.innerText());
  assert.ok(receiptText2.includes(`Operación ${opId2}`));
  assert.ok(receiptText2.includes(TARGET_ID));
  assert.ok(receiptText2.includes(SOURCE_TWO_ID));
  assert.ok(!receiptText2.includes('Deshecho el'));
  await shot('06-recibo-dos');

  // La API cambia a conflicto: el recibo no cambia, el foco pasa a Conservar y vuelve a Deshacer.
  state.undoMode = 'conflict';
  const reqUndo2 = state.requests.length;
  await receipt.getByTestId('merge-undo').click();
  const conflictDialog = page.getByRole('alertdialog');
  await conflictDialog.waitFor({ state: 'visible' });
  await waitUntil(() => state.requests.length === reqUndo2 + 1, 'POST undo con conflicto');
  const undo2 = state.requests[reqUndo2];
  const undoOpId2 = assertUndoRequest(undo2, opId2);
  assert.ok(!decodeURIComponent(undo2.path).includes(opId1), 'el segundo deshacer no debe usar el opId anterior');
  assert.match(normalizedText(await conflictDialog.innerText()), /No se puede deshacer/);
  assert.match(normalizedText(await conflictDialog.innerText()), /No se deshizo nada y el recibo queda intacto\./);
  await assertFocusOn(page, 'merge-conserve');
  assert.equal(state.receipts[0].opId, opId2);
  assert.equal(state.receipts[0].reversal, null, 'el conflicto no debe revertir el recibo en la fixture');
  const duringConflict = normalizedText(await receipt.innerText());
  assert.ok(duringConflict.includes(`Operación ${opId2}`));
  assert.ok(!duringConflict.includes('Deshecho el'));
  assertHistoricalIntact(state);
  await shot('07-conflicto');

  await conflictDialog.getByTestId('merge-conserve').click();
  await conflictDialog.waitFor({ state: 'hidden' });
  const status2 = receipt.getByRole('status');
  await status2.waitFor({ state: 'visible' });
  assert.equal(normalizedText(await status2.innerText()), 'Cambios posteriores conservados. El recibo no cambió.');
  await assertFocusOn(page, 'merge-undo');
  const afterConflict = normalizedText(await receipt.innerText());
  assert.ok(afterConflict.includes(`Operación ${opId2}`));
  assert.ok(afterConflict.includes('Cambios posteriores conservados. El recibo no cambió.'));
  assert.ok(!afterConflict.includes('Deshecho el'));
  assert.equal(state.receipts[0].reversal, null);
  assert.equal(undo2.body.undoOpId, undoOpId2);
  assertHistoricalIntact(state);
  await shot('08-conflicto-conservado');
  return { opId1, opId2, undoOpId1, undoOpId2, dialog };
}

async function runReloadScenario({ page, state, captureDir, tag, opId2 }) {
  const shot = (name) => capture(page, captureDir, `${tag}-${name}`);
  const listCount = () => state.requests.filter((entry) => entry.method === 'GET' && entry.path === MERGE_PATH).length;
  const listsBefore = listCount();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await testId(page, 'tab-more').waitFor({ state: 'visible' });
  const form = await openTargetForm(page);
  await waitUntil(() => listCount() > listsBefore, 'GET /api/v1/material-merges tras recargar');
  const listRequest = state.requests.filter((entry) => entry.method === 'GET' && entry.path === MERGE_PATH).at(-1);
  assert.equal(listRequest.role, 'admin');
  assert.equal(listRequest.body, null);
  await waitUntil(() => state.accountCalls.at(-1) === 'admin', 'cuenta admin tras recarga');
  assert.equal(state.accountCalls.at(-1), 'admin');

  const options = form.getByTestId('stock-options');
  await options.waitFor({ state: 'visible' });
  await options.click();
  const receiptItem = form.getByTestId('stock-merge-receipt');
  await receiptItem.waitFor({ state: 'visible' });
  assert.match(normalizedText(await receiptItem.innerText()), /^Ver recibo de unión/);
  await shot('10-menu-recibo');

  await receiptItem.click();
  const dialog = page.getByRole('dialog', { name: 'Unir fichas' });
  await dialog.waitFor({ state: 'visible' });
  const receipt = dialog.getByTestId('merge-receipt');
  await receipt.waitFor({ state: 'visible' });
  const text = normalizedText(await receipt.innerText());
  assert.ok(text.includes(`Operación ${opId2}`), 'tras recargar debe conservarse el recibo de la segunda unión');
  assert.ok(text.includes(TARGET_ID));
  assert.ok(text.includes(SOURCE_TWO_ID));
  assert.ok(!text.includes('Deshecho el'));
  assert.equal(state.receipts[0].opId, opId2);
  assert.equal(state.receipts[0].reversal, null);
  await assertFocusOn(page, 'merge-undo');
  assertHistoricalIntact(state);
  await shot('11-recibo-tras-recarga');

  await dialog.getByTestId('merge-close').click();
  await dialog.waitFor({ state: 'hidden' });
  await assertFocusOn(page, 'stock-options');
  await shot('12-foco-opciones');
  return form;
}

async function runCollaboratorScenario({ page, state, captureDir, tag, requestsBefore }) {
  const shot = (name) => capture(page, captureDir, `${tag}-${name}`);
  const form = await openTargetForm(page);
  assert.equal(state.accountCalls.at(-1), 'collaborator', 'la fixture debe autorizar como colaboradora');
  assert.equal(await form.getByTestId('stock-options').count(), 0, 'colaboradora no debe ver el menú ⋮');
  assert.equal(await form.getByTestId('stock-options-menu').count(), 0);
  assert.equal(await form.getByTestId('stock-merge-open').count(), 0);
  assert.equal(await form.getByTestId('stock-merge-receipt').count(), 0);
  assert.equal(await page.getByTestId('merge-receipt').count(), 0, 'colaboradora no debe ver el recibo');
  assert.equal(await page.getByRole('dialog', { name: 'Unir fichas' }).count(), 0);
  const bodyText = normalizedText(await page.locator('body').innerText());
  assert.ok(!bodyText.includes('Unir con otra ficha'));
  assert.ok(!bodyText.includes('Ver recibo de unión'));
  assert.ok(!bodyText.includes('Opciones de la ficha'));
  assert.equal(state.requests.length, requestsBefore, 'colaboradora no debe llamar a las rutas de unión');
  assertHistoricalIntact(state);
  await shot('13-colaboradora-sin-menu');
}

async function collectFailureDiagnostics({ page, state, error, pageErrors, consoleErrors }) {
  const ui = page ? await page.evaluate(() => {
    const shown = (element) => {
      if (!(element instanceof Element)) return false;
      const style = getComputedStyle(element);
      const box = element.getBoundingClientRect();
      return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0' && box.width > 0 && box.height > 0;
    };
    const clean = (element) => String(element.innerText ?? element.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 200);
    const headings = [];
    const seenHeadings = new Set();
    for (const node of document.querySelectorAll('h1,h2,h3,h4,h5,h6,[role="heading"],[aria-level],[data-testid="welcome-heading"]')) {
      if (!shown(node)) continue;
      const text = clean(node);
      const key = `${node.tagName}|${node.getAttribute('data-testid') ?? ''}|${text}`;
      if (seenHeadings.has(key)) continue;
      seenHeadings.add(key);
      headings.push({ tag: node.tagName.toLowerCase(), testId: node.getAttribute('data-testid') ?? '', text });
      if (headings.length >= 20) break;
    }
    const errors = [];
    const seenErrors = new Set();
    for (const node of document.querySelectorAll('[role="alert"],[role="alertdialog"],[data-testid$="-alert"],.msg.err')) {
      if (!shown(node)) continue;
      const text = clean(node);
      if (!text || seenErrors.has(text)) continue;
      seenErrors.add(text);
      errors.push(text);
      if (errors.length >= 20) break;
    }
    return { headings, errors };
  }).catch(() => ({ headings: [], errors: ['No se pudo leer la UI de la página.'] })) : { headings: [], errors: [] };
  return {
    error: String(error?.message ?? error ?? 'unknown'),
    ui,
    errors: {
      page: (pageErrors ?? []).slice(0, 10),
      console: (consoleErrors ?? []).slice(0, 10),
    },
    counts: {
      accountCalls: state.accountCalls.length,
      pullCalls: state.pullCalls.length,
    },
    fictionalScope: {
      appId: APP_ID,
      workshop: WORKSHOP,
      epoch: EPOCH,
    },
  };
}

async function openSeededContext({ browser, target, origin, state, chunks, entryFiles, holder }) {
  const context = await browser.newContext({
    ...target.context,
    serviceWorkers: 'block',
  });
  context.setDefaultTimeout(15000);
  context.setDefaultNavigationTimeout(20000);
  const api = createApiFixture(state, origin);
  const pageErrors = [];
  const consoleErrors = [];
  const blockedOrigins = [];
  const html = seedHtml(entryFiles);

  await context.route('**/*', async (route) => {
    const request = route.request();
    let url;
    try { url = new URL(request.url()); } catch {
      await route.abort('blockedbyclient');
      return;
    }
    if (url.origin !== origin) {
      blockedOrigins.push(url.origin);
      await route.abort('blockedbyclient');
      return;
    }
    if (url.pathname.startsWith('/api/')) {
      await api(route, request, url);
      return;
    }
    if (url.pathname === '/__seed' && request.isNavigationRequest()) {
      await route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        headers: { 'cache-control': 'no-store' },
        body: html,
      });
      return;
    }
    const chunk = chunks.get(url.pathname);
    if (chunk !== undefined) {
      await route.fulfill({
        status: 200,
        contentType: 'text/javascript; charset=utf-8',
        headers: { 'cache-control': 'no-store' },
        body: chunk,
      });
      return;
    }
    await route.continue();
  });

  const page = await context.newPage();
  if (holder) Object.assign(holder, { page, context, pageErrors, consoleErrors, blockedOrigins });
  page.on('pageerror', (error) => pageErrors.push(String(error?.message ?? error)));
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const text = message.text();
    const source = message.location().url;
    const fromApi = typeof source === 'string' && source.startsWith(`${origin}/api/`);
    const expectedApiFailure = fromApi && (
      /failed to load resource/i.test(text) ||
      /ERR_INTERNET_DISCONNECTED/i.test(text) ||
      /\b409\b|\bconflict\b/i.test(text)
    );
    if (expectedApiFailure) return;
    if (target.key === 'webkit' && text === 'Viewport argument key "interactive-widget" not recognized and ignored.') return;
    consoleErrors.push(text);
  });

  const accountBefore = state.accountCalls.length;
  await page.goto(`${origin}/__seed`, { waitUntil: 'domcontentloaded' });
  await page.waitForURL((url) => url.origin === origin && url.pathname === '/', { timeout: 20000 });
  await testId(page, 'home-start').waitFor({ state: 'visible' });
  await testId(page, 'tab-more').waitFor({ state: 'visible' });
  await waitUntil(() => state.accountCalls.length > accountBefore, 'GET /api/v1/account', 15000);
  return { context, page, pageErrors, consoleErrors, blockedOrigins };
}

async function runTarget({ browser, target, origin, chunks, entryFiles, captureDir }) {
  const state = createState();
  const adminHolder = {};
  const collaboratorHolder = {};
  let adminRun;
  let collaboratorRun;
  try {
    adminRun = await openSeededContext({ browser, target, origin, state, chunks, entryFiles, holder: adminHolder });
    const { context, page, pageErrors, consoleErrors, blockedOrigins } = adminRun;
    const form = await openTargetForm(page);
    await waitUntil(
      () => state.requests.some((entry) => entry.role === 'admin' && entry.method === 'GET' && entry.path === MERGE_PATH),
      'GET inicial de recibos de unión',
    );
    const adminResult = await runAdminScenario({ page, form, state, captureDir, tag: target.key });
    await adminResult.dialog.getByTestId('merge-close').click();
    await adminResult.dialog.waitFor({ state: 'hidden' });
    await assertFocusOn(page, 'stock-options');
    await capture(page, captureDir, `${target.key}-09-foco-opciones`);

    await runReloadScenario({ page, state, captureDir, tag: target.key, opId2: adminResult.opId2 });
    assert.equal(pageErrors.length, 0, `page errors (admin ${target.key}): ${pageErrors.join(' | ')}`);
    assert.equal(consoleErrors.length, 0, `console errors (admin ${target.key}): ${consoleErrors.join(' | ')}`);
    assert.deepEqual(blockedOrigins, [], `orígenes externos bloqueados (admin ${target.key})`);
    assert.deepEqual(state.unexpected, [], `API inesperada (admin ${target.key})`);
    assert.ok(
      state.pullCalls.every((entry) => entry.status === 200 && entry.protocolVersion === 4
        && entry.epoch === EPOCH && entry.capabilities.includes('orders-v1')),
      'la ruta pull de la fixture debe responder 200 con protocolo 4, epoch y capabilities',
    );
    assertHistoricalIntact(state);
    await context.close();
    adminRun = null;

    state.role = 'collaborator';
    const requestsBefore = state.requests.length;
    // Contexto fresco: storageState() no incluye IndexedDB y el marker de localStorage evitaría sembrar la base.
    collaboratorRun = await openSeededContext({
      browser,
      target,
      origin,
      state,
      chunks,
      entryFiles,
      holder: collaboratorHolder,
    });
    await runCollaboratorScenario({
      page: collaboratorRun.page,
      state,
      captureDir,
      tag: target.key,
      requestsBefore,
    });
    assert.equal(collaboratorRun.pageErrors.length, 0, `page errors (colaboradora ${target.key}): ${collaboratorRun.pageErrors.join(' | ')}`);
    assert.equal(collaboratorRun.consoleErrors.length, 0, `console errors (colaboradora ${target.key}): ${collaboratorRun.consoleErrors.join(' | ')}`);
    assert.deepEqual(collaboratorRun.blockedOrigins, [], `orígenes externos bloqueados (colaboradora ${target.key})`);
    assert.deepEqual(state.unexpected, [], `API inesperada (colaboradora ${target.key})`);
    assert.ok(state.requests.every((entry) => entry.role === 'admin'), 'sólo la admin debe llamar a las rutas de unión');
    assert.ok(state.accountCalls.includes('admin') && state.accountCalls.at(-1) === 'collaborator');
    assertHistoricalIntact(state);
    await collaboratorRun.context.close();
    collaboratorRun = null;
  } catch (error) {
    const current = collaboratorRun ?? adminRun ?? (collaboratorHolder.page ? collaboratorHolder : adminHolder);
    const page = current?.page ?? collaboratorHolder.page ?? adminHolder.page;
    const pageErrors = current?.pageErrors ?? collaboratorHolder.pageErrors ?? adminHolder.pageErrors;
    const consoleErrors = current?.consoleErrors ?? collaboratorHolder.consoleErrors ?? adminHolder.consoleErrors;
    if (page && captureDir) {
      try { await capture(page, captureDir, `${target.key}-failure`); } catch { /* conservar el error original */ }
    }
    const diagnostic = await collectFailureDiagnostics({ page, state, error, pageErrors, consoleErrors });
    if (captureDir) {
      try {
        await writeFile(
          join(captureDir, `merge-609-${target.key}-failure.json`),
          JSON.stringify(diagnostic, null, 2),
          'utf8',
        );
      } catch { /* conservar el error original */ }
    }
    const detail = `diagnostico=${JSON.stringify(diagnostic)}`;
    if (error instanceof Error) {
      error.message = `${error.message} | ${detail}`;
      throw error;
    }
    throw new Error(`${String(error)} | ${detail}`);
  } finally {
    if (collaboratorRun?.context) await collaboratorRun.context.close().catch(() => undefined);
    if (adminRun?.context) await adminRun.context.close().catch(() => undefined);
    if (collaboratorHolder.context && collaboratorHolder.context !== collaboratorRun?.context) {
      await collaboratorHolder.context.close().catch(() => undefined);
    }
    if (adminHolder.context && adminHolder.context !== adminRun?.context) {
      await adminHolder.context.close().catch(() => undefined);
    }
  }
}

function selectTargets(playwright) {
  const targets = {
    edge: {
      key: 'edge',
      launch: () => playwright.chromium.launch({ headless: true, channel: 'msedge' }),
      context: { viewport: { width: 360, height: 800 }, isMobile: false, hasTouch: false },
    },
    webkit: {
      key: 'webkit',
      launch: () => playwright.webkit.launch({ headless: true }),
      context: { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true },
    },
  };
  const selected = (process.env.MACA_BROWSER ?? '').trim().toLowerCase();
  if (!selected) return [targets.edge, targets.webkit];
  if (selected === 'edge' || selected === 'msedge') return [targets.edge];
  if (selected === 'webkit') return [targets.webkit];
  throw new Error(`MACA_BROWSER no soportado: ${selected}`);
}

async function closeLocalHandle(handle) {
  if (!handle) return;
  await new Promise((resolveClose) => {
    handle.close(resolveClose);
    handle.closeAllConnections();
  });
}

async function main() {
  const playwrightModulePath = process.env.MACA_PLAYWRIGHT_MODULE;
  const entryDist = process.env.MACA_ENTRY_DIST;
  assert.ok(playwrightModulePath, 'MACA_PLAYWRIGHT_MODULE es obligatorio');
  assert.ok(entryDist, 'MACA_ENTRY_DIST es obligatorio');
  const playwrightImport = playwrightModulePath.startsWith('file:')
    ? playwrightModulePath
    : pathToFileURL(resolve(playwrightModulePath)).href;
  const playwrightModule = await import(playwrightImport);
  const playwright = playwrightModule.chromium ? playwrightModule : playwrightModule.default;
  assert.ok(playwright && playwright.webkit && playwright.chromium, 'Playwright Edge/WebKit no disponible');

  const targets = selectTargets(playwright);
  const { chunks, entryFiles } = await buildStorageChunks();
  const captureDir = process.env.MACA_CAPTURE_DIR ? resolve(process.env.MACA_CAPTURE_DIR) : null;
  if (captureDir) await mkdir(captureDir, { recursive: true });

  let serverHandle;
  try {
    serverHandle = await serveRouteFixture(resolve(entryDist));
    const origin = `http://127.0.0.1:${serverHandle.address().port}`;
    for (const target of targets) {
      const browser = await target.launch();
      try {
        await runTarget({ browser, target, origin, chunks, entryFiles, captureDir });
      } finally {
        await browser.close().catch(() => undefined);
      }
    }
  } finally {
    await closeLocalHandle(serverHandle);
  }
}

await main();
