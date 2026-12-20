import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createServer } from 'vite';
import { serveRouteFixture } from './web-route-fixture.mjs';

/**
 * #605 · Browser route test: Más → Pagos por revisar.
 *
 * One compact browser script, reusing the loopback route fixture. Each target (WebKit at 360 and Edge at PC)
 * opens fresh contexts: first the empty inbox, then a collaborator without «pedidos», and finally the real
 * fixture: one order + one payment marked pending (#550), including the real Tab/Enter/Escape/Volver journey
 * with exact row focus and the 200% effective font-size range + overflow/clipping check. Login, link, pull and
 * account come from the fictional fixture in test-active-entry-117.mjs; the order/payment fields follow
 * shared/src/domain/dictionary.ts and markPayment117's unresolved check ({ issue, by, at } with issue 'fecha_incorrecta').
 *
 * Env: MACA_PLAYWRIGHT_MODULE, MACA_ENTRY_DIST, optional MACA_CAPTURE_DIR, optional MACA_BROWSER=edge|webkit,
 * optional MACA_PROTOCOL_VERSION=4|5 (default 4).
 */

const EMAIL = 'one@example.test';
const PASSWORD = 'leg117';
const CREDENTIAL = 'sample-session';
const DEVICE_AUTH = `Device ${CREDENTIAL}`;
const LAB_API_ORIGIN = 'https://maca-lab.invalid';
const AUTH_ORIGIN = 'https://identitytoolkit.googleapis.com';
const ORDER_ID = 'order-605';
const PAYMENT_ID = 'payment-605';
const QUOTE_ID = 'quote-605';
const QUOTE_VERSION = 'v1';
const QUOTE_OPTION = 'b';
const QUOTE_CLIENT_ID = 'clienta-605';
const WORKSHOP_ID = 'lab-520';
const QUOTE_SESSION = 'local';
const QUOTE_CREATED_AT = '2026-11-11T00:00:00.000Z';
const QUOTE_SENT_AT = '2026-11-12T00:00:00.000Z';
const QUOTE_ANSWERED_AT = '2026-11-13T00:00:00.000Z';
const QUOTE_VALID_UNTIL = '2026-11-27';
const FOLIO = 'D1-0001';
const DESCRIPTION = 'Ramo de prueba 605';
const BOOKING_BUYER = 'Clienta de ensayo 605';
const ORDER_TOTAL_CENTS = 50000;
const PAYMENT_CENTS = 20000;
const QUOTE_LINES = [{
  type: 'material', measure: 'unidad', qty: '2', materialId: 'm1', name: 'Rosa', kind: 'flor',
  recipeUnit: 'pieza', packagePriceCents: 10000, unitsPerPackage: 1, applyFactor: true,
  seasonApplied: false, note: 'nota privada',
}];
const QUOTE_FACTORS = [{ id: 'base', label: 'Base', multiplier: '2.6', isBase: true }];
const PAYMENT_TEXT = /\$\s?200[.,]00/;
const VISIBLE = { visible: true };
const DEFAULT_PROTOCOL_VERSION = '4';
const SUPPORTED_PROTOCOL_VERSIONS = new Set(['4', '5']);

function expectedProtocolVersion() {
  const configured = (process.env.MACA_PROTOCOL_VERSION ?? '').trim();
  const version = configured === '' ? DEFAULT_PROTOCOL_VERSION : configured;
  assert.ok(SUPPORTED_PROTOCOL_VERSIONS.has(version),
    `MACA_PROTOCOL_VERSION must be 4 or 5: ${process.env.MACA_PROTOCOL_VERSION}`);
  return version;
}

const EXPECTED_PROTOCOL_VERSION = expectedProtocolVersion();

// Same published global settings seeded by test-active-entry-117.mjs.
const SEED_SETTINGS = {
  createdBy: 'sistema',
  createdAt: '2026-11-13T00:00:00Z',
  factors: JSON.stringify([
    { id: 'f100', label: '100 %', multiplier: '2.6', isBase: true },
    { id: 'f80', label: '80 %', multiplier: '1.8', isBase: false },
    { id: 'f75', label: '75 %', multiplier: '1.75', isBase: false },
  ]),
  depositPercent: 50,
  leadTimeHours: 48,
  shifts: JSON.stringify([
    { id: 't1', label: 'Turno 1', start: '11:30', end: '14:30', weekdays: [2, 3, 4, 5, 6] },
    { id: 't1-lunes', label: 'Turno 1 (lunes)', start: '12:30', end: '14:30', weekdays: [1] },
    { id: 't2', label: 'Turno 2', start: '15:00', end: '18:00', weekdays: [1, 2, 3, 4, 5, 6] },
  ]),
  noDeliveryWeekdays: JSON.stringify([0]),
  noDeliveryDates: JSON.stringify([]),
  specialDates: JSON.stringify([]),
  shiftChangeCutoff: '20:00',
  cancelWindowHours: 48,
  settleBeforeShipping: true,
  zones: JSON.stringify([]),
  retentionClientMonths: 24,
  retentionRecipientDays: 30,
  retentionOpenQuoteDays: 90,
};

const ORDERS_ACCOUNT = { uid: 'test-person', name: 'Taller de ensayo 605', role: 'admin', permissions: ['catalogo', 'pedidos'] };
const NO_ORDERS_ACCOUNT = { uid: 'test-person', name: 'Persona colaboradora de ensayo', role: 'colaboradora', permissions: [] };
const STAGES = [
  { key: 'empty', account: ORDERS_ACCOUNT, withOrder: false },
  { key: 'no-orders', account: NO_ORDERS_ACCOUNT, withOrder: true },
  { key: 'pending', account: ORDERS_ACCOUNT, withOrder: true },
];

const pad = value => String(value).padStart(2, '0');
function localDay(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const normalize = value => String(value).replace(/\s+/g, ' ').trim();

function makeRecord(entity, id, fields, seq, updatedBy) {
  return { entity, id, revision: 1, lastOpId: null, updatedBy, seq, deleted: false, fields };
}

// The accepted fixture is generated with the real v1.17 helpers through Vite SSR (see prepareFixture117):
// pairedFields117 → confirmFields117 → answerFields117 → agreedOrder117, so sent117/draft117/answer117 and the
// booking are canonical and readSentFields117 / readAgenda117 accept them.
function buildAcceptedFixture117(modules, uid) {
  const {
    pairedFields117,
    confirmFields117,
    answerFields117,
    agreedOrder117,
    encodeBooking117,
  } = modules;
  const owner = { workshop: WORKSHOP_ID, proposal: QUOTE_ID, session: QUOTE_SESSION };
  const scope = { ...owner, option: QUOTE_OPTION, revision: 0 };
  const pair = {
    scope,
    parts: [{
      id: QUOTE_OPTION,
      model: null,
      size: null,
      recipe: {
        scope: { ...scope },
        rows: [{ id: 'row-b', line: QUOTE_LINES[0] }],
      },
      intent: { kind: 'fixed', cents: ORDER_TOTAL_CENTS, source: 'typed', reason: 'precio ficticio 605' },
      status: 'ready',
      description: DESCRIPTION,
      photoKey: null,
    }],
    budget: ORDER_TOTAL_CENTS * 2,
    factors: QUOTE_FACTORS,
  };
  const header = {
    createdBy: uid,
    createdAt: QUOTE_CREATED_AT,
    entry: 'presupuesto',
    useSeasonPrices: false,
  };
  const draft = pairedFields117(pair, scope, header, {
    names: [{ option: QUOTE_OPTION, name: DESCRIPTION }],
    job: '',
    channel: 'WhatsApp',
  });
  assert.ok(draft, 'pairedFields117 must build the accepted quote draft');
  const confirmation = {
    version: QUOTE_VERSION,
    percent: 50,
    terms: 'Términos ficticios 605',
    how: 'En el mensaje',
    folio: FOLIO,
    options: [{ option: QUOTE_OPTION, size: '', source: 'none', key: null }],
  };
  const confirmed = confirmFields117(draft, owner, confirmation, QUOTE_SENT_AT, QUOTE_VALID_UNTIL);
  assert.ok(confirmed, 'confirmFields117 must build a canonical confirmation accepted by readSentFields117');
  const answered = answerFields117(confirmed, owner, {
    version: QUOTE_VERSION,
    option: QUOTE_OPTION,
    kind: 'accepted',
    at: QUOTE_ANSWERED_AT,
  });
  assert.ok(answered, 'answerFields117 must mark the quote accepted');
  const quoteFields = { ...answered, clientId: QUOTE_CLIENT_ID };
  const agreed = agreedOrder117(quoteFields, owner);
  assert.ok(agreed, 'agreedOrder117 must read the accepted quote snapshot');
  assert.equal(agreed.folio, FOLIO, 'agreed fixture must keep the legal folio');
  assert.equal(agreed.snapshot.itemsCents, ORDER_TOTAL_CENTS, 'agreed snapshot must carry the accepted price');
  const booking117 = encodeBooking117({
    version: agreed.version,
    option: agreed.option,
    answeredAt: agreed.answeredAt,
    job: agreed.job,
    buyer: BOOKING_BUYER,
    channel: agreed.channel,
    zone: '',
    shift: '',
    driver: '',
    surprise: false,
    paidAt: null,
    reason: '',
  });
  assert.ok(booking117, 'encodeBooking117 must produce the canonical booking117');
  return { quoteFields, agreed, booking117 };
}

function orderFieldsFor(fixture, at, uid) {
  const snapshot = fixture.agreed.snapshot;
  return {
    ...snapshot,
    createdAt: at,
    createdBy: uid,
    quoteId: QUOTE_ID,
    folio: fixture.agreed.folio,
    origin: 'propio',
    shippingCents: 0,
    totalCents: snapshot.itemsCents + 0,
    modality: 'recoleccion',
    deliveryDate: localDay(0),
    deliveryTime: '12:00',
    state: 'confirmado',
    stateHistory: '[]',
    booking117: fixture.booking117,
    // Unresolved #550 mark written on the order exactly as markPayment117 does: { issue, by, at }.
    paymentChecks117: JSON.stringify({
      [PAYMENT_ID]: { issue: 'fecha_incorrecta', by: uid, at },
    }),
  };
}

function recordsFor(fixture, withOrder, at, uid) {
  const records = [makeRecord('setting', 'global', SEED_SETTINGS, 1, 'sistema')];
  if (!withOrder) return records;
  records.push(makeRecord('quote', QUOTE_ID, fixture.quoteFields, 2, uid));
  records.push(makeRecord('order', ORDER_ID, orderFieldsFor(fixture, at, uid), 3, uid));
  records.push(makeRecord('payment', PAYMENT_ID, {
    createdBy: uid,
    createdAt: at,
    orderId: ORDER_ID,
    amountCents: PAYMENT_CENTS,
    method: 'efectivo',
    effectiveDate: localDay(-1),
  }, 4, uid));
  return records;
}

async function preflightAgenda117(modules, records) {
  for (const record of records) {
    if (record.entity === 'quote' || record.entity === 'order' || record.entity === 'payment') {
      assert.equal(
        modules.validateRecord(record.entity, record.fields),
        null,
        `preflight: ${record.entity} fixture must pass the data dictionary`,
      );
    }
  }
  const props = {
    port: {
      current: () => true,
      deps: {
        store: {
          listRecords: async () => records,
          listFailed: async () => [],
          listConflicts: async () => [],
        },
      },
    },
    ctx: { data: { workshop: WORKSHOP_ID, sessionKey: QUOTE_SESSION } },
    current: () => true,
  };
  const rows = await modules.readAgenda117(props);
  assert.equal(rows.length, 1, 'preflight: readAgenda117 must read the order in scope lab-520');
  assert.equal(rows[0].order.id, ORDER_ID, 'preflight: unexpected order id from readAgenda117');
  assert.equal(rows[0].payments.length, 1, 'preflight: readAgenda117 must read exactly one payment');
  assert.equal(rows[0].payments[0].id, PAYMENT_ID, 'preflight: unexpected payment id from readAgenda117');
}

async function prepareFixture117() {
  const productRoot = resolve(import.meta.dirname, '../..');
  const vite = await createServer({
    configFile: false,
    envFile: false,
    root: productRoot,
    appType: 'custom',
    logLevel: 'silent',
    server: {
      middlewareMode: true,
      fs: { allow: [productRoot] },
    },
  });
  try {
    const [pairedQuote, sentFields, bookingDomain, bookingFields, dictionary, agenda] = await Promise.all([
      vite.ssrLoadModule('/shared/src/domain/paired-quote117.ts'),
      vite.ssrLoadModule('/shared/src/domain/sent-fields117.ts'),
      vite.ssrLoadModule('/shared/src/domain/booking117.ts'),
      vite.ssrLoadModule('/shared/src/domain/booking-fields117.ts'),
      vite.ssrLoadModule('/shared/src/domain/dictionary.ts'),
      vite.ssrLoadModule('/app/src/order/agenda117.ts'),
    ]);
    const modules = {
      pairedFields117: pairedQuote.pairedFields117,
      confirmFields117: sentFields.confirmFields117,
      answerFields117: sentFields.answerFields117,
      agreedOrder117: bookingDomain.agreedOrder117,
      encodeBooking117: bookingFields.encodeBooking117,
      validateRecord: dictionary.validateRecord,
      readAgenda117: agenda.readAgenda117,
    };
    const at = new Date().toISOString();
    const uid = ORDERS_ACCOUNT.uid;
    const fixture = buildAcceptedFixture117(modules, uid);
    const records = recordsFor(fixture, true, at, uid);
    await preflightAgenda117(modules, records);
    return { ...fixture, at, uid, records };
  } finally {
    await vite.close();
  }
}

function tokenFor(account) {
  return [
    Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url'),
    Buffer.from(JSON.stringify({ sub: account.uid, email: EMAIL })).toString('base64url'),
    'synthetic-signature',
  ].join('.');
}

const waitUntil = async (predicate, timeout = 5000) => {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (predicate()) return true;
    await new Promise(done => setTimeout(done, 25));
  }
  return false;
};

// The pull response can be observed before the sync snapshot reaches the UI: opening the inbox in that
// window renders a ready empty list from the local store. Wait for the rendered count itself, never a sleep.
async function waitForReviewCount(page, expected, timeout = 10000) {
  try {
    await page.waitForFunction(value => {
      const node = document.querySelector('[data-testid="review-count"]');
      return node !== null && (node.textContent ?? '').replace(/\s+/g, ' ').trim() === value;
    }, expected, { timeout });
  } catch (error) {
    const observed = await page.evaluate(() =>
      document.querySelector('[data-testid="review-count"]')?.textContent ?? '<not rendered>',
    ).catch(() => '<unavailable>');
    throw new Error(
      `review-count did not reach "${expected}" within ${timeout} ms; observed "${normalize(observed)}"`,
      { cause: error },
    );
  }
}

// Failure-only diagnostics: structural counts only, never folios, descriptions, amounts or credentials.
function pullSummary(pulls, accountCalls, accountLog, links, linkStatuses, signIns, pushRequests, unexpected) {
  return {
    signIns,
    links,
    linkStatuses: [...linkStatuses],
    accounts: {
      calls: accountCalls,
      statuses: [...accountLog.statuses],
      uidMatches: [...accountLog.uidMatches],
      roles: [...accountLog.roles],
      permissionCounts: [...accountLog.permissionCounts],
      protocols: [...accountLog.protocols],
    },
    pulls: {
      count: pulls.statuses.length,
      statuses: [...pulls.statuses],
      protocols: [...pulls.protocols],
      authMatches: pulls.auth.map(value => value === DEVICE_AUTH),
    },
    pushRequests: [...pushRequests],
    unexpected: [...unexpected],
  };
}

async function readIdbAndAgendaDiagnostic(page) {
  return page.evaluate(async () => {
    const result = {
      idb: { available: false, databases: [] },
      agendaHits: {
        urlPath: location.pathname,
        reviewPage: document.querySelectorAll('[data-testid="review-page"]').length,
        reviewCount: document.querySelector('[data-testid="review-count"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
        reviewRows: document.querySelectorAll('[data-testid="review-row"]').length,
        ordersShell: document.querySelectorAll('[data-testid="orders-shell"]').length,
        visibleTestIds: Array.from(document.querySelectorAll('[data-testid]'))
          .map(element => element.getAttribute('data-testid'))
          .filter(id => typeof id === 'string' && /agenda|review|order|pedido|more/i.test(id))
          .filter((id, index, list) => list.indexOf(id) === index)
          .slice(0, 40),
        records: { orders: 0, withBooking117: 0, withQuoteId: 0, withQuoteRecord: 0, withBookingAndQuoteRecord: 0, withPaymentChecks117: 0, quotes: 0, quotesWithDraft117: 0, quotesWithSent117: 0, quotesWithAnswer117: 0 },
      },
    };
    const orderQuoteRefs = [];
    const quoteIds = new Set();
    const shapeOf = value => {
      if (!value || typeof value !== 'object') return null;
      return value.entity ?? value.record?.entity ?? value.op?.entity ?? value.current?.entity ?? value.value?.entity ?? null;
    };
    const summarizeFields = (value, bucket) => {
      if (!value || typeof value !== 'object') return;
      if (bucket === 'order' && value.record === undefined && value.fields && typeof value.fields === 'object') {
        const fields = value.fields;
        const order = result.agendaHits.records;
        order.orders += 1;
        if (typeof fields.booking117 === 'string' && fields.booking117.length > 0) order.withBooking117 += 1;
        if (typeof fields.quoteId === 'string' && fields.quoteId.length > 0) order.withQuoteId += 1;
        if (typeof fields.paymentChecks117 === 'string' && fields.paymentChecks117.length > 0) order.withPaymentChecks117 += 1;
        if (typeof fields.quoteId === 'string') {
          orderQuoteRefs.push({ quoteId: fields.quoteId, booking: typeof fields.booking117 === 'string' && fields.booking117.length > 0 });
        }
      }
      if (bucket === 'quote' && value.record === undefined && value.fields && typeof value.fields === 'object') {
        const fields = value.fields;
        const quote = result.agendaHits.records;
        quote.quotes += 1;
        if (typeof value.id === 'string') quoteIds.add(value.id);
        if (typeof fields.draft117 === 'string' && fields.draft117.length > 0) quote.quotesWithDraft117 += 1;
        if (typeof fields.sent117 === 'string' && fields.sent117.length > 0) quote.quotesWithSent117 += 1;
        if (typeof fields.answer117 === 'string' && fields.answer117.length > 0) quote.quotesWithAnswer117 += 1;
      }
    };
    if (typeof indexedDB === 'undefined' || typeof indexedDB.databases !== 'function') return result;
    result.idb.available = true;
    const infos = await indexedDB.databases();
    for (const info of infos) {
      if (!info?.name) continue;
      const dbEntry = { name: info.name, stores: [] };
      result.idb.databases.push(dbEntry);
      let db;
      try {
        db = await new Promise((resolve, reject) => {
          const request = indexedDB.open(info.name);
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
          request.onblocked = () => reject(new Error('blocked'));
        });
      } catch (error) {
        dbEntry.error = error instanceof Error && error.message === 'blocked' ? 'blocked' : 'open-failed';
        continue;
      }
      try {
        for (const storeName of Array.from(db.objectStoreNames)) {
          const summary = { name: storeName, count: 0, entities: {} };
          dbEntry.stores.push(summary);
          try {
            await new Promise(resolve => {
              let settled = false;
              const done = () => { if (!settled) { settled = true; resolve(); } };
              try {
                const tx = db.transaction(storeName, 'readonly');
                const cursorRequest = tx.objectStore(storeName).openCursor();
                cursorRequest.onsuccess = () => {
                  const cursor = cursorRequest.result;
                  if (!cursor) { done(); return; }
                  summary.count += 1;
                  const entity = shapeOf(cursor.value);
                  if (typeof entity === 'string' && /^[a-z][a-z0-9_-]{0,39}$/.test(entity)) {
                    summary.entities[entity] = (summary.entities[entity] ?? 0) + 1;
                    summarizeFields(cursor.value, entity);
                  }
                  cursor.continue();
                };
                cursorRequest.onerror = done;
                tx.onerror = done;
                tx.onabort = done;
              } catch {
                done();
              }
            });
          } catch {
            summary.error = 'cursor-failed';
          }
        }
      } finally {
        try { db.close(); } catch { /* ignore */ }
      }
    }
    const records = result.agendaHits.records;
    records.withQuoteRecord = orderQuoteRefs.filter(order => quoteIds.has(order.quoteId)).length;
    records.withBookingAndQuoteRecord = orderQuoteRefs.filter(order => order.booking && quoteIds.has(order.quoteId)).length;
    return result;
  }).catch(() => ({ idb: { available: false, databases: [], evaluate: 'failed' }, agendaHits: null }));
}

async function collectFailureDiagnostics(page, state) {
  const browser = await readIdbAndAgendaDiagnostic(page);
  return {
    stage: state.stage.key,
    target: state.target.key,
    ...pullSummary(state.pulls, state.accountCalls, state.accountLog, state.links, state.linkStatuses, state.signIns, state.pushRequests, state.unexpected),
    ...browser,
  };
}

async function runStage({ browser, target, origin, stage, captureDir, fixture }) {
  const context = await browser.newContext({ ...target.context, serviceWorkers: 'block' });
  context.setDefaultTimeout(10000);
  context.setDefaultNavigationTimeout(15000);
  let page;
  const pageErrors = [];
  const consoleErrors = [];
  const pushRequests = [];
  const unexpected = [];
  const blockedOrigins = [];
  const requestLeaks = [];
  const pulls = { statuses: [], protocols: [], auth: [] };
  const linkStatuses = [];
  const accountLog = { statuses: [], uidMatches: [], roles: [], permissionCounts: [], protocols: [] };
  let signIns = 0;
  let links = 0;
  let accountCalls = 0;
  const idToken = tokenFor(stage.account);
  const idTokenUid = JSON.parse(Buffer.from(idToken.split('.')[1], 'base64url').toString('utf8')).sub;
  const records = recordsFor(fixture, stage.withOrder, fixture.at, stage.account.uid);
  const cors = {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'authorization, content-type, x-protocol-version',
    'access-control-max-age': '600',
    'cache-control': 'no-store',
  };
  const apiJson = (route, status, value) => route.fulfill({
    status,
    headers: { ...cors, 'content-type': 'application/json' },
    body: JSON.stringify(value),
  });
  const unexpectedRequest = (route, reason) => {
    unexpected.push(reason);
    return apiJson(route, 400, { error: 'unexpected_request_605', reason });
  };

  try {
    await context.route('**/*', async route => {
      const request = route.request();
      const url = new URL(request.url());
      const method = request.method();
      const raw = request.postData() ?? '';
      if (
        url.href.includes(FOLIO) || raw.includes(FOLIO) ||
        url.href.includes(DESCRIPTION) || raw.includes(DESCRIPTION)
      ) {
        requestLeaks.push(`${method}:${url.pathname}`);
      }
      if (url.origin === AUTH_ORIGIN && url.pathname === '/v1/accounts:signInWithPassword') {
        if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
        if (method === 'POST') {
          signIns += 1;
          return apiJson(route, 200, { idToken });
        }
        return unexpectedRequest(route, `auth-method:${method}`);
      }
      if (url.origin === LAB_API_ORIGIN && !url.pathname.startsWith('/api/')) {
        return unexpectedRequest(route, `lab-non-api:${url.pathname}`);
      }
      if (url.origin !== origin && url.origin !== LAB_API_ORIGIN) {
        blockedOrigins.push(url.origin);
        return route.abort('blockedbyclient');
      }
      if (!url.pathname.startsWith('/api/')) return route.continue();

      if (url.pathname === '/api/v1/push') {
        pushRequests.push(`${method}:${url.pathname}`);
        return apiJson(route, 503, { error: 'push_forbidden_605' });
      }
      if (method === 'OPTIONS') {
        const requested = (request.headers()['access-control-request-headers'] ?? '')
          .toLowerCase().split(',').map(value => value.trim()).filter(Boolean);
        const allowed = [...new Set(['authorization', 'content-type', 'x-protocol-version', ...requested])].join(', ');
        return route.fulfill({ status: 204, headers: { ...cors, 'access-control-allow-headers': allowed } });
      }
      if (method === 'POST' && url.pathname === '/api/v1/link') {
        let body;
        try { body = request.postDataJSON(); } catch { return unexpectedRequest(route, 'link-json'); }
        if (body?.idToken !== idToken || Object.hasOwn(body, 'password')) return unexpectedRequest(route, 'link-body');
        links += 1;
        linkStatuses.push(200);
        return apiJson(route, 200, {
          deviceId: 'sample-device', deviceCode: 'AA', uid: stage.account.uid, credential: CREDENTIAL,
          epoch: 'sample-epoch', folioHighWater: 0, protocolVersion: 1,
        });
      }
      if (method === 'GET' && (url.pathname === '/api/v1/pull' || url.pathname === '/api/v1/account')) {
        if (links < 1 || request.headers().authorization !== DEVICE_AUTH) {
          return unexpectedRequest(route, `device-credential:${url.pathname}`);
        }
        if (url.pathname === '/api/v1/account') {
          accountCalls += 1;
          accountLog.statuses.push(200);
          accountLog.uidMatches.push(stage.account.uid === idTokenUid);
          accountLog.roles.push(stage.account.role);
          accountLog.permissionCounts.push(stage.account.permissions.length);
          accountLog.protocols.push(request.headers()['x-protocol-version'] ?? '');
          return apiJson(route, 200, stage.account);
        }
        const protocol = request.headers()['x-protocol-version'] ?? '';
        pulls.protocols.push(protocol);
        pulls.auth.push(request.headers().authorization);
        if (protocol !== EXPECTED_PROTOCOL_VERSION) {
          pulls.statuses.push(426);
          return apiJson(route, 426, {
            error: 'protocol_unsupported',
            minProtocolVersion: Number(EXPECTED_PROTOCOL_VERSION),
          });
        }
        const rawCursor = url.searchParams.get('cursor');
        const cursor = rawCursor === null || rawCursor === '' ? 0 : Number(rawCursor);
        if (!Number.isInteger(cursor) || cursor < 0) return unexpectedRequest(route, `pull-cursor:${rawCursor}`);
        const pageRecords = records.filter(record => record.seq > cursor);
        pulls.statuses.push(200);
        return apiJson(route, 200, {
          records: pageRecords,
          epoch: 'sample-epoch',
          nextCursor: pageRecords.length > 0 ? pageRecords[pageRecords.length - 1].seq : cursor,
          hasMore: false,
          folioHighWater: 0,
          capabilities: ['orders-v1'],
        });
      }
      return unexpectedRequest(route, `api:${method}:${url.pathname}`);
    });

    page = await context.newPage();
    page.on('pageerror', error => pageErrors.push(String(error?.message ?? error)));
    page.on('console', message => {
      if (message.type() !== 'error') return;
      const text = message.text();
      if (target.key === 'webkit' && text === 'Viewport argument key "interactive-widget" not recognized and ignored.') return;
      if (/Service Worker registration blocked by Playwright/i.test(text)) return;
      consoleErrors.push(text);
    });

    try {
      try {
        await login(page, origin);
      } catch (error) {
        const summary = pullSummary(pulls, accountCalls, accountLog, links, linkStatuses, signIns, pushRequests, unexpected);
        throw new Error(`${stage.key}/${target.key}: login did not reach the workshop; ${error?.message ?? error}; diagnostic=${JSON.stringify(summary)}`);
      }
      await waitUntil(() => pulls.statuses.length > 0 && accountCalls > 0, 6000);
      const shotName = name => `${stage.key}-${name}`;

      if (stage.key === 'empty') {
        // First stage: real route with orders permission, but no pending payments.
        await openReviewFromMore(page);
        const review = page.getByTestId('review-page');
        await review.waitFor({ state: 'visible' });
        await page.getByRole('heading', { name: 'Pagos por revisar', exact: true }).waitFor({ state: 'visible' });
        assert.equal(normalize(await page.getByTestId('review-count').innerText()), '0 pendientes');
        await page.getByText('Todos los pagos están revisados.', { exact: true }).waitFor({ state: 'visible' });
        assert.equal(await page.getByTestId('review-row').count(), 0, 'empty inbox must not render payment rows');
        await assertNoHorizontalOverflow(page, `${target.key} empty inbox`);
        await shot(page, captureDir, target.key, shotName('01-empty-inbox'));
        const back = page.getByTestId('review-agenda');
        await back.waitFor({ state: 'visible' });
        assert.equal(normalize(await back.innerText()), 'Volver');
        await back.click();
        await review.waitFor({ state: 'hidden' });
        await reviewEntry(page).first().waitFor({ state: 'visible' });
        await shot(page, captureDir, target.key, shotName('02-empty-back-more'));
      } else if (stage.key === 'no-orders') {
        // Second context: collaborator without «pedidos», even with the same records pulled into her device.
        await assertNoLeak(page, `${target.key} home before More`);
        await openReviewFromMore(page);
        const permission = page.getByTestId('review-permission');
        await permission.waitFor({ state: 'visible' });
        assert.equal(await page.getByTestId('review-page').count(), 0, 'without pedidos the inbox must not mount');
        assert.equal(normalize(await permission.getByRole('heading').innerText()), 'Pagos por revisar');
        const alert = permission.getByRole('alert');
        await alert.waitFor({ state: 'visible' });
        const explanation = normalize(await alert.innerText());
        assert.ok(explanation.length > 10 && /permiso|pedido/i.test(explanation), `unexpected permission explanation: ${explanation}`);
        assert.equal(await permission.getByRole('button', { name: 'Reintentar', exact: true }).count(), 0, 'permission is not a load failure');
        await assertNoLeak(page, `${target.key} permission screen`);
        await assertNoHorizontalOverflow(page, `${target.key} permission`);
        await shot(page, captureDir, target.key, shotName('01-permission'));
        await permission.getByTestId('review-back').click();
        await permission.waitFor({ state: 'hidden' });
        await reviewEntry(page).first().waitFor({ state: 'visible' });
        await assertNoLeak(page, `${target.key} after permission back`);
        await page.waitForTimeout(300);
        assert.deepEqual(pushRequests, [], 'collaborator without pedidos must not push');
        await shot(page, captureDir, target.key, shotName('02-permission-back-more'));
      } else {
        // Final stage: one order + one pending payment (#550) opened from Más → Pagos por revisar.
        await openReviewFromMore(page);
        const review = page.getByTestId('review-page');
        await review.waitFor({ state: 'visible' });
        await page.getByRole('heading', { name: 'Pagos por revisar', exact: true }).waitFor({ state: 'visible' });
        await waitForReviewCount(page, '1 pendiente');
        assert.equal(normalize(await page.getByTestId('review-count').innerText()), '1 pendiente');
        const explain = 'Comprueba el movimiento en el banco o en caja. Hasta que decidas, el importe sigue en lo recibido.';
        await page.getByText(explain, { exact: true }).waitFor({ state: 'visible' });
        const rows = page.getByTestId('review-row');
        await rows.first().waitFor({ state: 'visible' });
        assert.equal(await rows.count(), 1, 'exactly one pending payment expected');
        const row = rows.filter({ hasText: FOLIO });
        assert.equal(await row.count(), 1, 'review row must show the order folio');
        const rowText = normalize(await row.innerText());
        assert.ok(rowText.includes(FOLIO), `row without folio: ${rowText}`);
        assert.match(rowText, PAYMENT_TEXT, `row without payment amount: ${rowText}`);
        await assertNoHorizontalOverflow(page, `${target.key} pending inbox`);
        await shot(page, captureDir, target.key, shotName('01-review-list'));
        await assertEffectiveTextAt200(page, `${target.key} pending inbox`, captureDir, target.key, shotName('07-review-zoom200'));

        // Real keyboard journey: Tab reaches the row, Enter opens the sheet, Escape closes it, and
        // Enter on «Abrir pedido» + Enter on detail «Volver» must return focus to the exact row.
        await tabToControl(page, row, `${target.key} pending review row`);
        await expectOpenedRowFocused(page, `${target.key} keyboard Tab`);
        await page.keyboard.press('Enter');
        const keyboardOpenOrder = page.getByRole('button', { name: 'Abrir pedido', exact: true }).filter(VISIBLE).first();
        await keyboardOpenOrder.waitFor({ state: 'visible' });
        await page.keyboard.press('Escape');
        await keyboardOpenOrder.waitFor({ state: 'hidden' });
        await row.waitFor({ state: 'visible' });
        await expectOpenedRowFocused(page, `${target.key} keyboard Escape`);
        await page.keyboard.press('Enter');
        await keyboardOpenOrder.waitFor({ state: 'visible' });
        await tabToControl(page, keyboardOpenOrder, `${target.key} Abrir pedido`);
        await page.keyboard.press('Enter');
        await review.waitFor({ state: 'hidden' });
        await detailMarker(page).waitFor({ state: 'visible' });
        const keyboardBack = detailBack(page);
        await keyboardBack.waitFor({ state: 'visible' });
        const keyboardBackText = normalize(`${await keyboardBack.innerText()} ${await keyboardBack.getAttribute('aria-label') ?? ''}`);
        assert.match(keyboardBackText, /Pagos por revisar/i, 'keyboard detail Volver must identify Pagos por revisar');
        await tabToControl(page, keyboardBack, `${target.key} detail Volver`);
        await page.keyboard.press('Enter');
        await review.waitFor({ state: 'visible' });
        await row.waitFor({ state: 'visible' });
        await expectOpenedRowFocused(page, `${target.key} keyboard Volver`);

        // Open the order row → payment issue sheet → «Abrir pedido» → order detail.
        await openOrderFromReview(page, row);
        await review.waitFor({ state: 'hidden' });
        await detailMarker(page).waitFor({ state: 'visible' });
        const detailBackButton = detailBack(page);
        await detailBackButton.waitFor({ state: 'visible' });
        const backText = normalize(`${await detailBackButton.innerText()} ${await detailBackButton.getAttribute('aria-label') ?? ''}`);
        assert.match(backText, /Pagos por revisar/i, 'detail opened from the inbox must offer Volver a Pagos por revisar');
        await assertNoHorizontalOverflow(page, `${target.key} order detail`);
        await shot(page, captureDir, target.key, shotName('02-order-detail'));

        // Volver from detail → inbox, with focus on the exact opened row.
        await detailBackButton.click();
        await review.waitFor({ state: 'visible' });
        await row.waitFor({ state: 'visible' });
        await expectOpenedRowFocused(page, `${target.key} pending`);
        await shot(page, captureDir, target.key, shotName('03-review-focus-row'));

        // From detail, open the payment issue sheet → «Ver pagos por revisar» → Volver:
        // the previous route (detail) is preserved.
        await openOrderFromReview(page, row);
        await review.waitFor({ state: 'hidden' });
        await detailMarker(page).waitFor({ state: 'visible' });
        await openReviewFromDetail(page);
        await review.waitFor({ state: 'visible' });
        await page.getByTestId('review-count').waitFor({ state: 'visible' });
        await shot(page, captureDir, target.key, shotName('04-review-from-detail'));
        await page.getByTestId('review-back').click();
        await review.waitFor({ state: 'hidden' });
        await detailMarker(page).waitFor({ state: 'visible' });
        assert.equal(await page.getByTestId('review-page').count(), 0, 'Volver from review opened in detail must return to detail');
        await shot(page, captureDir, target.key, shotName('05-detail-restored'));

        // Detail → inbox → Volver returns to the previous route (Más).
        await detailBack(page).click();
        await review.waitFor({ state: 'visible' });
        await page.getByTestId('review-back').click();
        await review.waitFor({ state: 'hidden' });
        await reviewEntry(page).first().waitFor({ state: 'visible' });
        await shot(page, captureDir, target.key, shotName('06-inbox-back-more'));
      }

      assert.ok(signIns >= 1, 'fictional sign-in must happen');
      assert.ok(links >= 1, 'device link must happen');
      assert.ok(accountCalls >= 1, 'account permissions must be read');
      assert.ok(pulls.protocols.length > 0
        && pulls.protocols.every(value => value === EXPECTED_PROTOCOL_VERSION),
      `pull must use protocol ${EXPECTED_PROTOCOL_VERSION}: ${JSON.stringify(pulls.protocols)}`);
      assert.ok(pulls.statuses.length > 0 && pulls.statuses.every(value => value === 200),
        `pull must succeed: ${JSON.stringify(pulls.statuses)}`);
      assert.equal(pulls.auth.length, pulls.protocols.length);
      assert.ok(pulls.auth.every(value => value === DEVICE_AUTH), 'pull must use the device credential');
      assert.deepEqual(pushRequests, [], `unexpected push: ${pushRequests.join(', ')}`);
      assert.deepEqual(requestLeaks, [], `order data leaked in requests: ${requestLeaks.join(', ')}`);
      assert.deepEqual(unexpected, [], `unexpected requests: ${unexpected.join(', ')}`);
      assert.deepEqual(blockedOrigins, [], `external origins blocked: ${blockedOrigins.join(', ')}`);
      assert.deepEqual(pageErrors, [], `page errors: ${pageErrors.join(' | ')}`);
      assert.deepEqual(consoleErrors, [], `console errors: ${consoleErrors.join(' | ')}`);
    } catch (error) {
      await shot(page, captureDir, target.key, `${stage.key}-failure`).catch(() => undefined);
      const diagnostic = page
        ? await collectFailureDiagnostics(page, {
            stage, target, pulls, accountCalls, accountLog, links, linkStatuses, signIns, pushRequests, unexpected,
          }).catch(() => ({ stage: stage.key, target: target.key, diagnostic: 'unavailable' }))
        : { stage: stage.key, target: target.key, diagnostic: 'page-unavailable' };
      throw new Error(`${error?.message ?? error}; diagnostic=${JSON.stringify(diagnostic)}`, { cause: error });
    }
  } finally {
    await context.close().catch(() => undefined);
  }
}

function reviewEntry(page) {
  return page.locator('button, a, [role="button"]').filter({ hasText: /pagos por revisar/i }).filter(VISIBLE);
}

async function openOrderFromReview(page, row) {
  await row.click();
  const openOrder = page.getByRole('button', { name: 'Abrir pedido', exact: true }).filter(VISIBLE).first();
  await openOrder.waitFor({ state: 'visible' });
  await openOrder.click();
}

async function openReviewFromDetail(page) {
  const resolveTarget = page.getByTestId('order-pay-review');
  const paymentDetails = resolveTarget.locator('xpath=ancestor::details[1]');
  await paymentDetails.waitFor({ state: 'visible' });
  const summary = paymentDetails.locator('summary').first();
  await summary.waitFor({ state: 'visible' });
  if (!(await paymentDetails.evaluate(details => details.open))) {
    await summary.click();
  }
  const resolve = resolveTarget.filter(VISIBLE).first();
  await resolve.waitFor({ state: 'visible' });
  const resolveText = normalize(await resolve.innerText());
  assert.match(resolveText, /Resolver\s*·\s*fecha/i,
    `order-pay-review must resolve the pending date issue: ${resolveText}`);
  await resolve.click();
  // v1.17: the order issue sheet carries the link to the inbox instead of the detail offering it directly.
  const reviewFromIssue = page.getByText('Ver pagos por revisar', { exact: true }).filter(VISIBLE).first();
  await reviewFromIssue.waitFor({ state: 'visible' });
  await reviewFromIssue.click();
}

function detailBack(page) {
  return page.locator('button.back').filter(VISIBLE).first();
}

function detailMarker(page) {
  return page.getByText(FOLIO, { exact: false }).filter(VISIBLE).first();
}

async function login(page, origin) {
  await page.goto(`${origin}/`, { waitUntil: 'domcontentloaded' });
  const signIn = page.getByRole('button', { name: 'Iniciar sesión', exact: true }).filter(VISIBLE).first();
  await signIn.waitFor({ state: 'visible' });
  await signIn.click();
  await page.getByLabel('Correo', { exact: true }).fill(EMAIL);
  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Entrar', exact: true }).filter(VISIBLE).first().click();
  await page.getByTestId('tab-home').filter(VISIBLE).first().waitFor({ state: 'visible' });
}

async function openReviewFromMore(page) {
  await page.getByTestId('tab-more').filter(VISIBLE).first().click();
  const entry = reviewEntry(page).first();
  await entry.waitFor({ state: 'visible' });
  await entry.click();
}

async function assertNoLeak(page, label) {
  const exposed = await page.evaluate(({ folio, description }) => {
    const text = document.body?.innerText ?? '';
    const html = document.documentElement?.innerHTML ?? '';
    const needles = [folio, description, '200.00', '$200'];
    return { text: needles.filter(value => text.includes(value)), html: needles.filter(value => html.includes(value)) };
  }, { folio: FOLIO, description: DESCRIPTION });
  assert.deepEqual(exposed.text, [], `${label}: order data exposed in visible text`);
  assert.deepEqual(exposed.html, [], `${label}: order data exposed in the DOM`);
  assert.equal(await page.getByTestId('review-row').count(), 0, `${label}: payment rows must not be rendered`);
  assert.equal(await page.getByTestId('review-page').count(), 0, `${label}: inbox must not be rendered`);
}

async function assertNoHorizontalOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    width: window.innerWidth,
    scrollWidth: Math.max(document.documentElement?.scrollWidth ?? 0, document.body?.scrollWidth ?? 0),
  }));
  assert.ok(metrics.width > 0, `${label}: viewport missing`);
  assert.ok(metrics.scrollWidth <= metrics.width + 1, `${label}: horizontal overflow ${metrics.scrollWidth} > ${metrics.width}`);
}

async function tabToControl(page, control, label, maxTabs = 60) {
  const focused = () => control.evaluate(element => element === document.activeElement).catch(() => false);
  if (await focused()) return;
  for (let index = 0; index < maxTabs; index += 1) {
    await page.keyboard.press('Tab');
    if (await focused()) return;
  }
  const active = await page.evaluate(() => {
    const element = document.activeElement;
    return {
      tag: element?.tagName ?? null,
      testId: element?.getAttribute('data-testid') ?? null,
      text: (element?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 120),
    };
  });
  assert.fail(`${label}: Tab did not reach the control in ${maxTabs} presses; activeElement=${JSON.stringify(active)}`);
}

async function nextPaint(page) {
  await page.evaluate(() => new Promise(done => {
    requestAnimationFrame(() => requestAnimationFrame(done));
  }));
}

async function readReviewTextMetrics(page) {
  return page.evaluate(() => {
    const root = document.querySelector('[data-testid="review-page"]');
    if (!root) return { count: 0, min: 0, max: 0, overflow: [], clipped: [] };
    const skipped = new Set(['STYLE', 'SCRIPT', 'NOSCRIPT', 'TEMPLATE']);
    const describe = element => {
      const testId = element.getAttribute('data-testid');
      if (testId) return `[data-testid="${testId}"]`;
      const tag = element.tagName.toLowerCase();
      const cls = typeof element.className === 'string'
        ? element.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join('.')
        : '';
      return cls ? `${tag}.${cls}` : tag;
    };
    const visible = element => {
      if (skipped.has(element.tagName)) return false;
      const style = getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };
    const ownsText = element => Array.from(element.childNodes).some(node =>
      node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() !== '');
    const all = [root, ...root.querySelectorAll('*')].filter(element => element instanceof HTMLElement && visible(element));
    const sizes = all
      .filter(ownsText)
      .map(element => parseFloat(getComputedStyle(element).fontSize))
      .filter(value => Number.isFinite(value) && value > 0);
    const overflow = [];
    const clipped = [];
    const viewportWidth = window.innerWidth;
    for (const element of all) {
      if ((element.textContent ?? '').trim() === '') continue;
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      if (rect.left < -1 || rect.right > viewportWidth + 1) {
        clipped.push({
          element: describe(element),
          reason: 'viewport',
          left: Math.round(rect.left),
          right: Math.round(rect.right),
          viewportWidth,
        });
      }
      const clipsX = style.overflowX === 'hidden' || style.overflowX === 'clip';
      const clipsY = style.overflowY === 'hidden' || style.overflowY === 'clip';
      const overflowX = clipsX && element.scrollWidth > element.clientWidth + 1;
      const overflowY = clipsY && element.scrollHeight > element.clientHeight + 1;
      if (overflowX || overflowY) {
        overflow.push({
          element: describe(element),
          scrollWidth: element.scrollWidth,
          clientWidth: element.clientWidth,
          scrollHeight: element.scrollHeight,
          clientHeight: element.clientHeight,
        });
      }
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const clippedText = new Set();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if ((node.textContent ?? '').trim() === '') continue;
      const parent = node.parentElement;
      if (!parent || !visible(parent)) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const rects = Array.from(range.getClientRects()).filter(rect => rect.width > 0 && rect.height > 0);
      for (const rect of rects) {
        if (rect.left < -1 || rect.right > viewportWidth + 1) {
          clippedText.add(`${describe(parent)}:viewport-text`);
        }
        for (let ancestor = parent; ancestor && ancestor !== root.parentElement; ancestor = ancestor.parentElement) {
          if (!(ancestor instanceof HTMLElement) || !visible(ancestor)) break;
          const style = getComputedStyle(ancestor);
          const clipsX = style.overflowX === 'hidden' || style.overflowX === 'clip';
          const clipsY = style.overflowY === 'hidden' || style.overflowY === 'clip';
          if (!clipsX && !clipsY) continue;
          const box = ancestor.getBoundingClientRect();
          const outside = (clipsX && (rect.left < box.left - 2 || rect.right > box.right + 2))
            || (clipsY && (rect.top < box.top - 2 || rect.bottom > box.bottom + 2));
          if (outside) {
            clippedText.add(`${describe(ancestor)}:${describe(parent)}`);
            break;
          }
        }
      }
    }
    for (const item of clippedText) clipped.push({ element: item, reason: 'clipped-text' });
    return {
      count: sizes.length,
      min: sizes.length > 0 ? Math.min(...sizes) : 0,
      max: sizes.length > 0 ? Math.max(...sizes) : 0,
      overflow,
      clipped,
    };
  });
}

async function assertEffectiveTextAt200(page, label, captureDir, targetKey, shotName) {
  await page.evaluate(async () => { await document.fonts.ready; });
  await nextPaint(page);
  const before = await readReviewTextMetrics(page);
  assert.ok(before.count > 0 && before.min > 0 && before.max >= before.min,
    `${label}: no effective text before 200%: ${JSON.stringify(before)}`);
  assert.deepEqual(before.overflow, [], `${label}: text overflow before 200%: ${JSON.stringify(before.overflow)}`);
  assert.deepEqual(before.clipped, [], `${label}: clipped text before 200%: ${JSON.stringify(before.clipped)}`);
  const previousFontSize = await page.evaluate(() => document.documentElement.style.fontSize);
  let after;
  try {
    await page.evaluate(async () => {
      document.documentElement.style.fontSize = '200%';
      await document.fonts.ready;
    });
    await nextPaint(page);
    after = await readReviewTextMetrics(page);
    assert.ok(after.count >= before.count && after.count > 0,
      `${label}: effective text disappeared at 200% (${before.count} → ${after.count})`);
    assert.ok(after.max >= after.min, `${label}: invalid font-size range at 200%: ${after.min}-${after.max}`);
    for (const edge of ['min', 'max']) {
      const ratio = after[edge] / before[edge];
      assert.ok(ratio >= 1.9 && ratio <= 2.1,
        `${label}: effective font-size ${edge} must scale to 200% (${before[edge]}px → ${after[edge]}px, x${ratio.toFixed(3)})`);
    }
    assert.deepEqual(after.overflow, [], `${label}: text overflow at 200%: ${JSON.stringify(after.overflow)}`);
    assert.deepEqual(after.clipped, [], `${label}: clipped text at 200%: ${JSON.stringify(after.clipped)}`);
    await assertNoHorizontalOverflow(page, `${label} at 200%`);
    await shot(page, captureDir, targetKey, shotName);
  } finally {
    await page.evaluate(previous => {
      if (previous) document.documentElement.style.fontSize = previous;
      else document.documentElement.style.removeProperty('font-size');
    }, previousFontSize);
    await nextPaint(page);
  }
  const restored = await readReviewTextMetrics(page);
  assert.ok(Math.abs(restored.min - before.min) <= 0.1 && Math.abs(restored.max - before.max) <= 0.1,
    `${label}: font-size scale must be restored after 200% (expected ${before.min}-${before.max}px, got ${restored.min}-${restored.max}px)`);
}

async function expectOpenedRowFocused(page, label) {
  try {
    await page.waitForFunction(({ folio, orderId, paymentId }) => {
      const active = document.activeElement;
      return !!active
        && active.getAttribute('data-testid') === 'review-row'
        && active.getAttribute('data-review-order') === orderId
        && active.getAttribute('data-review-payment') === paymentId
        && (active.textContent ?? '').includes(folio);
    }, { folio: FOLIO, orderId: ORDER_ID, paymentId: PAYMENT_ID });
  } catch {
    const active = await page.evaluate(() => {
      const element = document.activeElement;
      return {
        tag: element?.tagName ?? null,
        testId: element?.getAttribute('data-testid') ?? null,
        orderId: element?.getAttribute('data-review-order') ?? null,
        paymentId: element?.getAttribute('data-review-payment') ?? null,
        text: (element?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 120),
      };
    });
    assert.fail(`${label}: focus must return to the exact opened review row (${ORDER_ID}/${PAYMENT_ID}, ${FOLIO}); activeElement=${JSON.stringify(active)}`);
  }
}

async function shot(page, captureDir, targetKey, name) {
  if (!captureDir) return;
  await page.screenshot({
    path: join(captureDir, `review-605-${targetKey}-${name}.png`),
    fullPage: true,
    animations: 'disabled',
  });
}

function selectTargets(playwright) {
  const targets = {
    webkit: {
      key: 'webkit',
      launch: () => playwright.webkit.launch({ headless: true }),
      context: { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true },
    },
    edge: {
      key: 'edge',
      launch: () => playwright.chromium.launch({ headless: true, channel: 'msedge' }),
      context: { viewport: { width: 1366, height: 850 }, isMobile: false, hasTouch: false },
    },
  };
  const selected = (process.env.MACA_BROWSER ?? '').trim().toLowerCase();
  if (!selected) return [targets.webkit, targets.edge];
  if (selected === 'webkit') return [targets.webkit];
  if (selected === 'edge' || selected === 'msedge') return [targets.edge];
  throw new Error(`Unsupported MACA_BROWSER: ${process.env.MACA_BROWSER}`);
}

async function runTarget({ target, origin, captureDir, fixture }) {
  const browser = await target.launch();
  try {
    for (const stage of STAGES) await runStage({ browser, target, origin, stage, captureDir, fixture });
  } finally {
    await browser.close().catch(() => undefined);
  }
}

async function main() {
  const playwrightModulePath = process.env.MACA_PLAYWRIGHT_MODULE;
  const entryDist = process.env.MACA_ENTRY_DIST;
  assert.ok(playwrightModulePath, 'MACA_PLAYWRIGHT_MODULE is required');
  assert.ok(entryDist, 'MACA_ENTRY_DIST is required');
  const fixture = await prepareFixture117();
  const importUrl = playwrightModulePath.startsWith('file:')
    ? playwrightModulePath
    : pathToFileURL(resolve(playwrightModulePath)).href;
  const loaded = await import(importUrl);
  const playwright = loaded.chromium ? loaded : loaded.default;
  assert.ok(playwright?.webkit && playwright?.chromium, 'Playwright browsers are unavailable');
  const targets = selectTargets(playwright);
  const captureDir = process.env.MACA_CAPTURE_DIR ? resolve(process.env.MACA_CAPTURE_DIR) : null;
  if (captureDir) await mkdir(captureDir, { recursive: true });
  let server;
  try {
    server = await serveRouteFixture(resolve(entryDist));
    const origin = `http://127.0.0.1:${server.address().port}`;
    for (const target of targets) await runTarget({ target, origin, captureDir, fixture });
  } finally {
    if (server) {
      await new Promise(done => {
        server.close(done);
        server.closeAllConnections?.();
      });
    }
  }
}

await main();
