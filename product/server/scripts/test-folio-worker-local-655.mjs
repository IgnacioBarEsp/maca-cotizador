// #655 F26: reproducible Edge -> local Worker rehearsal with real D1/KV, fictional data only, no network.
// Run from product/server: node scripts/test-folio-worker-local-655.mjs
// MACA_PLAYWRIGHT_MODULE optional (path to Playwright index.mjs); otherwise resolves `playwright`.
// Never prints access codes, request bodies, headers or secrets.

import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

const serverDir = resolve(import.meta.dirname, '..');
const appDir = resolve(serverDir, '../app');
const { readD1Migrations } = await import(pathToFileURL(join(serverDir, 'node_modules/@cloudflare/vitest-pool-workers/dist/pool/index.mjs')).href);
const { buildRouteFixture, serveRouteFixture } = await import(pathToFileURL(join(appDir, 'scripts/web-route-fixture.mjs')).href);
const playwrightModule = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwrightModule ? pathToFileURL(resolve(playwrightModule)).href : 'playwright');
const { scaleEveryText, setTextSize, brokenWords } = await import(pathToFileURL(join(appDir, 'scripts/large-text.mjs')).href);

const CODE_ACTIVE = 'B2C3D4F5G6';
const CODE_PENDING = 'Z9Y8X7W6V5';
const LEGACY_RAW = 'LEGADO7FICTICIO';
const SHARE = 'a'.repeat(32);
const REFERENCE = 'b'.repeat(32);
const FOLIO_ACTIVE = 'D3-0142';
const FOLIO_PENDING = 'D3-0200';
const SENSITIVE = [
  'Calle ficticia 123', 'Portón ficticio', 'Destinataria ficticia', '5550001111', 'Dedicatoria ficticia',
  'Nota interna ficticia', '85000', '80000', '5000', '12:15', CODE_ACTIVE, CODE_PENDING, SHARE, REFERENCE, 'trackCode117',
];
const PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9pKx5VwAAAAASUVORK5CYII='), (c) => c.charCodeAt(0));

const work = await mkdtemp(join(tmpdir(), 'maca-folio-worker-'));
const appWork = join(work, 'app');
const stateWork = join(work, 'state');
await mkdir(stateWork, { recursive: true });

const fixture = `import { PublicTrack117 } from '../../src/ui/PublicTrack117.web';
export function FolioWorker118({ Gate }) {
  void Gate;
  return <PublicTrack117 />;
}
`;

let mf;
let server;
let browser;
try {
  const workerPath = join(work, 'worker.mjs');
  await build({
    entryPoints: [join(serverDir, 'src/index.ts')],
    bundle: true,
    platform: 'browser',
    format: 'esm',
    outfile: workerPath,
    external: ['cloudflare:*', 'node:*'],
  });
  const web = await buildRouteFixture(appWork, {
    fixture: 'folio-worker-118',
    wrapper: 'FolioWorker118',
    customize: async (project) => {
      await writeFile(join(project, 'scripts/fixtures/folio-worker-118.tsx'), fixture, 'utf8');
    },
  });

  mf = new Miniflare(convertV4MiniflareOptions({
    host: '127.0.0.1',
    modules: [{ type: 'ESModule', path: 'main.mjs', contents: await readFile(workerPath, 'utf8') }],
    compatibilityDate: '2026-08-01',
    compatibilityFlags: [],
    d1Databases: { DB: 'maca-folio-local-655' },
    kvNamespaces: ['KV'],
    resourcePersistencePath: stateWork,
    workflows: { BACKUP_WORKFLOW: { name: 'respaldo-lab', className: 'BackupWorkflow' } },
    bindings: { DIAGNOSTICS: '1', PUBLIC_TRACK: '1', FIREBASE_PROJECT_ID: 'maca-folio-ficticio' },
    outboundService: () => new Response('Red deshabilitada en laboratorio local.', { status: 503 }),
  }));

  const db = await mf.getD1Database('DB');
  const kv = await mf.getKVNamespace('KV');
  for (const migration of await readD1Migrations(join(serverDir, 'migrations'))) {
    await db.batch(migration.queries.map((query) => db.prepare(query)));
  }
  const put = async (entity, id, fields) => {
    const seq = Number((await db.prepare('SELECT COALESCE(MAX(seq), 0) + 1 AS n FROM records').first()).n);
    await db.batch([
      db.prepare("INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES (?, ?, 'create', 'sistema', ?)").bind(entity, id, '2026-12-11T18:00:00.000Z'),
      db.prepare(
        'INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields) VALUES (?, ?, 1, NULL, ?, ?, ?, NULL, ?)',
      ).bind(entity, id, 'sistema', seq, seq, JSON.stringify(fields)),
    ]);
  };
  const order = (folio, code, state, photoKey = SHARE) => ({
    createdBy: 'uid-ficticio-local', createdAt: '2026-12-10T18:00:00.000Z', folio, origin: 'propio',
    description: 'Ramo ficticio de girasoles', lines: '[]', itemsCents: 80_000, shippingCents: 5_000, totalCents: 85_000,
    modality: 'envio', deliveryDate: '2026-12-20', shiftId: 't1', deliveryTime: '12:15', state, stateHistory: '[]',
    address: 'Calle ficticia 123', addressRefs: 'Portón ficticio', recipientName: 'Destinataria ficticia', recipientPhone: '5550001111',
    cardMessage: 'Dedicatoria ficticia', notes: 'Nota interna ficticia', clientId: 'cliente-ficticio', quoteId: 'cotizacion-ficticia',
    imageKeys: JSON.stringify([REFERENCE]), track117: JSON.stringify({ on: true, photoKey }), trackCode117: code,
    trackSince117: '2026-12-11T18:00:00.000Z',
  });
  await put('quote', 'cotizacion-ficticia', { shareImage: true, sharePhotoKey: SHARE });
  await put('order', 'pedido-ficticio-activo', order(FOLIO_ACTIVE, CODE_ACTIVE, 'en_produccion'));
  await put('order', 'pedido-ficticio-pendiente', order(FOLIO_PENDING, CODE_PENDING, 'pendiente_anticipo'));
  await kv.put(`img:${SHARE}`, PNG, { metadata: { type: 'image/png' } });

  server = await serveRouteFixture(web);
  const origin = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ channel: 'msedge', headless: true });

  const wire = async (context) => {
    const api = [];
    await context.route('**/*', async (route) => {
      const request = route.request();
      if (!request.url().startsWith(origin)) return route.abort();
      const url = new URL(request.url());
      if (!url.pathname.startsWith('/api/v1/')) return route.continue();
      api.push({ path: url.pathname, method: request.method(), url: request.url(), headers: request.headers(), body: request.postDataBuffer() });
      const headers = {};
      for (const [key, value] of Object.entries(request.headers())) {
        if (!['host', 'content-length', 'connection'].includes(key.toLowerCase())) headers[key] = value;
      }
      const downstream = await mf.dispatchFetch('http://localhost' + url.pathname + url.search, {
        method: request.method(),
        headers,
        body: request.postDataBuffer() ?? undefined,
      });
      const responseHeaders = {};
      downstream.headers.forEach((value, key) => { responseHeaders[key] = value; });
      return route.fulfill({ status: downstream.status, headers: responseHeaders, body: Buffer.from(await downstream.arrayBuffer()) });
    });
    return api;
  };

  // Main browser flow: real Edge, real POSTs through the local Worker and D1/KV, fictional data only.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    await scaleEveryText(context);
    const api = await wire(context);
    const page = await context.newPage();
    page.setDefaultTimeout(25000);
    const consoleLines = [];
    const errors = [];
    page.on('console', (message) => consoleLines.push(message.text()));
    page.on('pageerror', (error) => errors.push(error.message));

    await page.goto(origin, { waitUntil: 'load' });
    await page.evaluate((legacy) => sessionStorage.setItem('maca-track-access-v117', legacy), LEGACY_RAW);
    await page.goto(`${origin}/?screen=public#acceso=${CODE_ACTIVE}&folio=${FOLIO_ACTIVE.toLowerCase()}`, { waitUntil: 'load' });
    await page.getByTestId('track-card').waitFor();
    assert.equal(await page.getByTestId('track-stage').textContent(), 'En preparación');
    await page.waitForFunction(() => document.querySelector('[data-testid="track-card"] img')?.naturalWidth > 0);
    assert.match(await page.getByTestId('track-card').ariaSnapshot(), /img "Foto de tu ramo/);
    assert.equal(await page.evaluate(() => location.hash), `#folio=${FOLIO_ACTIVE}`);
    const first = await page.evaluate(() => ({
      url: location.href,
      bodyText: document.body.innerText,
      v118: sessionStorage.getItem('maca-track-access-v118'),
      v117: sessionStorage.getItem('maca-track-access-v117'),
      cookie: document.cookie,
    }));
    assert.equal(first.url.includes(CODE_ACTIVE), false);
    assert.equal(first.bodyText.includes(CODE_ACTIVE), false);
    for (const value of SENSITIVE) assert.equal(first.bodyText.includes(value), false);
    assert.equal(first.v117, LEGACY_RAW);
    assert.deepEqual(JSON.parse(first.v118), { [FOLIO_ACTIVE]: CODE_ACTIVE });
    assert.equal(first.cookie.includes(CODE_ACTIVE), false);
    assert.equal(api.some((call) => call.url.includes(CODE_ACTIVE) || call.url.includes('acceso')), false);
    const firstBody = JSON.parse(String(api.find((call) => call.path.endsWith('/public/track'))?.body));
    assert.deepEqual(firstBody, { folio: FOLIO_ACTIVE.toLowerCase(), code: CODE_ACTIVE });
    assert.ok(api.some((call) => call.path.endsWith('/public/track/photo')));
    for (const call of api) {
      assert.equal((call.headers.referer ?? '').includes(CODE_ACTIVE), false);
      assert.equal(call.url.includes(CODE_ACTIVE), false);
    }
    assert.equal(consoleLines.some((line) => line.includes(CODE_ACTIVE) || line.includes(CODE_PENDING)), false);

    // Reload with the sanitized fragment recovers only the per-folio v1.18 binding; legacy v1.17 stays raw.
    const beforeReload = api.length;
    await page.reload({ waitUntil: 'load' });
    await page.getByTestId('track-card').waitFor();
    await page.waitForFunction(() => document.querySelector('[data-testid="track-card"] img')?.naturalWidth > 0);
    assert.ok(api.length > beforeReload);
    const reloadBody = JSON.parse(String(api.slice(beforeReload).find((call) => call.path.endsWith('/public/track'))?.body));
    assert.equal(reloadBody.code, CODE_ACTIVE);
    const afterReload = await page.evaluate(() => ({
      v117: sessionStorage.getItem('maca-track-access-v117'),
      v118: sessionStorage.getItem('maca-track-access-v118'),
      hash: location.hash,
    }));
    assert.equal(afterReload.v117, LEGACY_RAW);
    assert.deepEqual(JSON.parse(afterReload.v118), { [FOLIO_ACTIVE]: CODE_ACTIVE });
    assert.equal(afterReload.hash, `#folio=${FOLIO_ACTIVE}`);

    // Same tab: simulate the old v1.17 bundle storing its raw code on rollback; v1.18 keeps its own map.
    await page.evaluate((legacy) => sessionStorage.setItem('maca-track-access-v117', legacy), CODE_ACTIVE);
    await page.reload({ waitUntil: 'load' });
    await page.getByTestId('track-card').waitFor();
    assert.equal(await page.evaluate(() => sessionStorage.getItem('maca-track-access-v117')), CODE_ACTIVE);
    assert.deepEqual(JSON.parse(await page.evaluate(() => sessionStorage.getItem('maca-track-access-v118'))), { [FOLIO_ACTIVE]: CODE_ACTIVE });

    // Second folio: own code, pending stage, never photo; no cross-folio code reuse in form or history.
    const beforePending = api.length;
    await page.goto(`${origin}/?screen=public#acceso=${CODE_PENDING}&folio=${FOLIO_PENDING.toLowerCase()}`, { waitUntil: 'load' });
    await page.getByTestId('track-card').waitFor();
    assert.equal(await page.getByTestId('track-stage').textContent(), 'Aceptada · Falta apartar');
    assert.equal(await page.locator('[data-testid="track-card"] img').count(), 0);
    assert.equal(await page.getByTestId('track-fallback').count(), 1);
    const pendingCalls = api.slice(beforePending);
    assert.equal(pendingCalls.some((call) => call.path.endsWith('/public/track/photo')), false);
    assert.equal(JSON.parse(String(pendingCalls.find((call) => call.path.endsWith('/public/track'))?.body)).code, CODE_PENDING);
    assert.deepEqual(JSON.parse(await page.evaluate(() => sessionStorage.getItem('maca-track-access-v118'))), {
      [FOLIO_ACTIVE]: CODE_ACTIVE, [FOLIO_PENDING]: CODE_PENDING,
    });
    await page.getByTestId('track-again').click();
    await page.getByTestId('track-folio').fill(FOLIO_ACTIVE);
    const beforeReturn = api.length;
    await page.getByTestId('track-submit').click();
    await page.getByTestId('track-card').waitFor();
    await page.waitForFunction(() => document.querySelector('[data-testid="track-card"] img')?.naturalWidth > 0);
    assert.equal(JSON.parse(String(api.slice(beforeReturn).find((call) => call.path.endsWith('/public/track'))?.body)).code, CODE_ACTIVE);
    await page.getByTestId('track-again').click();
    await page.getByTestId('track-folio').fill('D3-0999');
    const beforeMissing = api.length;
    await page.getByTestId('track-submit').click();
    await page.getByTestId('track-message').waitFor();
    assert.match(await page.getByTestId('track-message').textContent(), /No pudimos consultar este folio/);
    const missingBody = JSON.parse(String(api.slice(beforeMissing).find((call) => call.path.endsWith('/public/track'))?.body));
    assert.equal(missingBody.code, '');
    assert.notEqual(missingBody.code, CODE_PENDING);
    assert.equal(consoleLines.some((line) => line.includes(CODE_ACTIVE) || line.includes(CODE_PENDING)), false);
    assert.deepEqual(errors, []);
    await context.close();
  }

  // Legacy #acceso without folio binds once; failed first submit retries with the same binding.
  {
    const context = await browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    const api = await wire(context);
    const page = await context.newPage();
    page.setDefaultTimeout(25000);
    await page.goto(`${origin}/?screen=public#acceso=${CODE_ACTIVE}`, { waitUntil: 'load' });
    await page.getByTestId('track-folio').waitFor();
    assert.equal(await page.evaluate(() => location.hash), '');
    assert.equal(await page.evaluate(() => sessionStorage.getItem('maca-track-access-v118')), null);
    await page.getByTestId('track-folio').fill(FOLIO_ACTIVE);
    let failOnce = true;
    let failedBody = '';
    await context.route('**/api/v1/public/track', async (route) => {
      if (failOnce) {
        failOnce = false;
        failedBody = route.request().postData() ?? '';
        return route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"unavailable"}' });
      }
      return route.fallback();
    });
    await page.getByTestId('track-submit').click();
    await page.getByTestId('track-message').waitFor();
    assert.match(await page.getByTestId('track-message').textContent(), /No pudimos conectar|No pudimos consultar/);
    assert.equal(await page.evaluate(() => location.hash), `#folio=${FOLIO_ACTIVE}`);
    await page.getByTestId('track-submit').click();
    await page.getByTestId('track-card').waitFor();
    await page.waitForFunction(() => document.querySelector('[data-testid="track-card"] img')?.naturalWidth > 0);
    const attempts = api.filter((call) => call.path.endsWith('/public/track'));
    assert.ok(attempts.length >= 1);
    assert.equal(JSON.parse(failedBody).code, CODE_ACTIVE);
    for (const call of attempts.slice(-1)) assert.equal(JSON.parse(String(call.body)).code, CODE_ACTIVE);
    assert.equal(await page.evaluate(() => sessionStorage.getItem('maca-track-access-v117')), null);
    await context.close();
  }

  // Contract/no-exposure checks through the real Worker response headers and uniform 404.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    await wire(context);
    const page = await context.newPage();
    await page.goto(`${origin}/?screen=public#acceso=${CODE_ACTIVE}&folio=${FOLIO_ACTIVE}`, { waitUntil: 'load' });
    await page.getByTestId('track-card').waitFor();
    const probe = await page.evaluate(async ({ active, pending, codeActive, codePending }) => {
      const call = async (path, body) => {
        const response = await fetch(path, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
          cache: 'no-store',
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
        });
        return {
          status: response.status,
          headers: Object.fromEntries(response.headers.entries()),
          body: await response.text(),
        };
      };
      return {
        ok: await call('/api/v1/public/track', { folio: active, code: codeActive }),
        photo: await call('/api/v1/public/track/photo', { folio: active, code: codeActive }),
        pending: await call('/api/v1/public/track', { folio: pending, code: codePending }),
        pendingPhoto: await call('/api/v1/public/track/photo', { folio: pending, code: codePending }),
        wrong: await call('/api/v1/public/track', { folio: active, code: 'B2C3D4F5G7' }),
        unknown: await call('/api/v1/public/track', { folio: 'D3-9999', code: codeActive }),
        missing: await call('/api/v1/public/track', { folio: active }),
        missingCode: await call('/api/v1/public/track', { folio: active, code: '' }),
      };
    }, { active: FOLIO_ACTIVE, pending: FOLIO_PENDING, codeActive: CODE_ACTIVE, codePending: CODE_PENDING });
    assert.equal(probe.ok.status, 200);
    assert.equal(probe.ok.headers['cache-control'], 'no-store');
    assert.equal(probe.ok.headers['referrer-policy'], 'no-referrer');
    assert.equal(probe.ok.headers['x-content-type-options'], 'nosniff');
    assert.match(probe.ok.headers['x-robots-tag'], /noindex/);
    const payload = JSON.parse(probe.ok.body);
    assert.deepEqual(Object.keys(payload).sort(), ['brand', 'date', 'description', 'folio', 'modality', 'photo', 'shift', 'stage', 'steps']);
    assert.equal(payload.photo, true);
    for (const value of SENSITIVE) assert.equal(probe.ok.body.includes(value), false);
    assert.equal(JSON.parse(probe.pending.body).stage, 'Aceptada · Falta apartar');
    assert.equal(JSON.parse(probe.pending.body).photo, false);
    assert.equal(probe.photo.status, 200);
    assert.equal(probe.photo.headers['content-type'], 'image/png');
    assert.equal(probe.photo.headers['cache-control'], 'no-store');
    for (const closed of [probe.pendingPhoto, probe.wrong, probe.unknown, probe.missing, probe.missingCode]) {
      assert.equal(closed.status, 404);
      assert.equal(closed.body, '{"error":"not_found"}');
      assert.equal(closed.headers['cache-control'], 'no-store');
    }
    await context.close();
  }

  // Isolated 390/1280 200% reflow sanity through the same real Worker fixture.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    await scaleEveryText(context);
    await wire(context);
    const page = await context.newPage();
    await page.goto(`${origin}/?screen=public#acceso=${CODE_ACTIVE}&folio=${FOLIO_ACTIVE}`, { waitUntil: 'load' });
    await page.getByTestId('track-card').waitFor();
    await setTextSize(page, 200);
    await page.evaluate(() => { for (const sr of document.querySelectorAll('.sr')) sr.style.display = 'none'; });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0);
    assert.deepEqual(await brokenWords(page, '[data-testid="public-track"]'), []);
    await context.close();
  }

  console.log('PASS Edge -> Worker local D1/KV: Día/Noche fixture, código por folio, POST real, foto ficticia, reintento, 404 uniforme y sin exposición.');
} finally {
  const bounded = (work) => Promise.race([Promise.resolve(work).catch(() => undefined), new Promise((done) => setTimeout(done, 5000))]);
  if (browser) await bounded(browser.close());
  if (server) {
    server.closeAllConnections?.();
    server.close();
  }
  if (mf) await bounded(mf.dispose());
}
process.exit(0);
