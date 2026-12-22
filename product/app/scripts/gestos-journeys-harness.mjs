// Arnés local E3 (#657): Worker real + D1 real aislado + enlace sintético + Edge/Playwright + arranque IDB real.
// No contiene rutas privadas, claves reales ni scripts scratch copiados; todo dato es ficticio y local.
import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { basename, extname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { buildRouteFixture } from './web-route-fixture.mjs';

const app = resolve(import.meta.dirname, '..');
const server = resolve(app, '../server');

function serverModule(relativePath) {
  const file = join(server, 'node_modules', ...relativePath.split('/'));
  if (!existsSync(file)) {
    throw new Error(`Faltan dependencias de product/server: instala con npm ci en product/server (${relativePath}).`);
  }
  return import(pathToFileURL(file).href);
}

const defaultEdge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
export const EDGE_PATH = process.env.MACA_EDGE_BINARY ?? (existsSync(defaultEdge) ? defaultEdge : undefined);

export async function loadPlaywright() {
  const configured = process.env.MACA_PLAYWRIGHT_MODULE;
  if (configured) return await import(pathToFileURL(resolve(configured)).href);
  return await import('playwright');
}

export async function launchEdge(playwright) {
  const loaded = playwright ?? await loadPlaywright();
  const { chromium } = loaded;
  return await chromium.launch({ executablePath: EDGE_PATH, headless: true });
}

/**
 * Cierra Edge sin esperar el apagado lento de Edge en este entorno (minutos incluso en una página vacía).
 * Primero pide el cierre normal; si no termina en 500 ms, mata solo el árbol del proceso de ESTE navegador
 * usando el PID que reporta su propia sesión CDP. Nunca toca otros procesos de Edge.
 */
export async function closeBrowserFast(browser) {
  if (!browser) return;
  let pid = null;
  try {
    const session = await browser.newBrowserCDPSession();
    const info = await session.send('SystemInfo.getProcessInfo');
    const proc = Array.isArray(info?.processInfo) ? info.processInfo.find((entry) => entry?.type === 'browser') : null;
    pid = typeof proc?.id === 'number' ? proc.id : null;
    await session.detach?.().catch?.(() => undefined);
  } catch {
    pid = null;
  }
  let closed = false;
  const closing = browser.close().then(() => { closed = true; }).catch(() => { closed = true; });
  await Promise.race([closing, new Promise((resolve) => setTimeout(resolve, 500))]);
  if (!closed && pid !== null) {
    if (process.platform === 'win32') {
      try {
        execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
      } catch { /* ya salió */ }
    } else {
      try { process.kill(pid, 'SIGKILL'); } catch { /* ya salió */ }
    }
  }
  await Promise.race([closing, new Promise((resolve) => setTimeout(resolve, 3000))]);
}

export async function waitBootSynced(page, timeout = 45_000) {
  const status = page.getByTestId('gestos-boot-status');
  await status.waitFor({ state: 'attached', timeout });
  await page.waitForFunction(() => {
    const node = document.querySelector('[data-testid="gestos-boot-status"]');
    if (!node) return false;
    if ((node.getAttribute('data-error') ?? '') !== '') return true;
    return node.getAttribute('data-ready') === 'true'
      && node.getAttribute('data-sync') === 'synced'
      && node.getAttribute('data-pending') === '0';
  }, undefined, { timeout });
  const attrs = await status.evaluate((node) => Object.fromEntries(Array.from(node.attributes).map((attr) => [attr.name, attr.value])));
  if ((attrs['data-error'] ?? '') !== '') throw new Error(`Bootstrap falló: ${attrs['data-error']}`);
  if (attrs['data-ready'] !== 'true' || attrs['data-sync'] !== 'synced' || attrs['data-pending'] !== '0') {
    throw new Error(`Bootstrap incompleto: ${JSON.stringify(attrs)}`);
  }
  return attrs;
}

/**
 * Worker real local con D1 migrado y enlace de dispositivo sintético.
 * Cada llamada usa su propio Miniflare/D1 y su propio par de llaves; no toca red externa.
 */
export async function startWorkerLab(options = {}) {
  const project = options.projectId ?? 'maca-gestos-ficticio';
  const uid = options.uid ?? 'persona-gestos-ficticia';
  const workshop = options.workshop ?? 'taller-ficticio';
  const work = await mkdtemp(join(tmpdir(), 'maca-gestos-118-worker-'));
  const bundle = join(work, 'worker.mjs');
  const esbuild = await serverModule('esbuild/lib/main.js');
  const { Miniflare, convertV4MiniflareOptions } = await serverModule('miniflare/dist/src/index.js');
  const { readD1Migrations } = await serverModule('@cloudflare/vitest-pool-workers/dist/pool/index.mjs');
  const { exportJWK, generateKeyPair, SignJWT } = await serverModule('jose/dist/webapi/index.js');

  await esbuild.build({
    // Entrada real de QA/producción (src/isolated.ts): marca isolatedWorkshop con WORKSHOP_ID.
    // La entrada histórica src/index.ts no sirve para cotizaciones paired117 (bad_fields:draft117:datos).
    entryPoints: [join(server, 'src/isolated.ts')],
    bundle: true,
    platform: 'browser',
    format: 'esm',
    outfile: bundle,
    external: ['cloudflare:*', 'node:*'],
  });
  const kid = 'gestos-fixture';
  const keys = await generateKeyPair('RS256', { extractable: true });
  const publicJwk = { ...await exportJWK(keys.publicKey), kid, alg: 'RS256', use: 'sig' };
  const contents = await readFile(bundle, 'utf8');
  const mf = new Miniflare(convertV4MiniflareOptions({
    host: '127.0.0.1',
    modules: [{ type: 'ESModule', path: 'main.mjs', contents }],
    compatibilityDate: '2026-08-01',
    compatibilityFlags: [],
    d1Databases: ['DB'],
    kvNamespaces: ['KV'],
    workflows: { BACKUP_WORKFLOW: { name: 'respaldo-gestos-lab', className: 'BackupWorkflow' } },
    bindings: {
      DIAGNOSTICS: '1',
      FIREBASE_PROJECT_ID: project,
      PUBLIC_TRACK: '1',
      ORDER_EXTENSIONS117_ENABLED: 'true',
      WORKSHOP_ID: workshop,
      CLIENT_PROFILES_WRITES117: 'true',
    },
    outboundService(request) {
      if (request.url === 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com') {
        return new Response(JSON.stringify({ keys: [publicJwk] }), { headers: { 'content-type': 'application/json' } });
      }
      return new Response('Red deshabilitada en laboratorio local.', { status: 503 });
    },
  }));

  try {
    const db = await mf.getD1Database('DB');
    const kv = await mf.getKVNamespace('KV');
    const migrations = await readD1Migrations(join(server, 'migrations'));
    for (const migration of migrations) {
      await db.batch(migration.queries.map((query) => db.prepare(query)));
    }
    // La entrada aislada exige meta/KV coherentes con WORKSHOP_ID y FIREBASE_PROJECT_ID.
    await db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('workshop_id', ?)").bind(workshop).run();
    await db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('firebase_project_id', ?)").bind(project).run();
    await kv.put('workshop_id', workshop);
    const health = await mf.dispatchFetch('http://localhost/health');
    assert.equal(health.status, 200);
    await db.prepare('INSERT OR REPLACE INTO allowlist (uid) VALUES (?)').bind(uid).run();
    await db.prepare("INSERT OR REPLACE INTO accounts (uid, role, status) VALUES (?, 'admin', 'activa')").bind(uid).run();
    const now = Math.floor(Date.now() / 1000);
    const idToken = await new SignJWT({ auth_time: now, firebase: { sign_in_provider: 'password' } })
      .setProtectedHeader({ alg: 'RS256', kid })
      .setSubject(uid)
      .setIssuer(`https://securetoken.google.com/${project}`)
      .setAudience(project)
      .setIssuedAt(now)
      .setExpirationTime(now + 600)
      .sign(keys.privateKey);
    const linked = await mf.dispatchFetch('http://localhost/api/v1/link', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ idToken }),
    });
    assert.equal(linked.status, 200, 'Worker local no enlazó el dispositivo sintético.');
    const link = await linked.json();
    assert.ok(link.deviceId && link.deviceCode && link.credential && link.epoch);
    return {
      mf,
      db,
      link: { ...link, uid },
      project,
      uid,
      workshop,
      async dispose() {
        await mf.dispose();
        await rm(work, { recursive: true, force: true }).catch(() => undefined);
      },
    };
  } catch (error) {
    await mf.dispose();
    await rm(work, { recursive: true, force: true }).catch(() => undefined);
    throw error;
  }
}

export const JOURNEY_EXPORT_ENV = Object.freeze({
  EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED: 'true',
});

export async function buildBootstrapWeb(workDir) {
  const previous = new Map();
  for (const [key, value] of Object.entries(JOURNEY_EXPORT_ENV)) {
    previous.set(key, process.env[key]);
    process.env[key] = value;
  }
  try {
    return await buildRouteFixture(workDir, { fixture: 'gestos-boot', wrapper: 'GestosBootFixture' });
  } finally {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

export async function serveWeb(web) {
  const fontRoot = join(app, 'node_modules/@expo-google-fonts');
  const fonts = (await readdir(fontRoot, { recursive: true })).filter((file) => file.endsWith('.ttf'));
  const contentType = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.ttf': 'font/ttf', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.css': 'text/css; charset=utf-8' };
  const server = createServer(async (request, response) => {
    const url = new URL(request.url, 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname);
    const file = resolve(web, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(web + sep)) { response.writeHead(404).end(); return; }
    const kind = extname(file);
    let body = await readFile(file).catch(() => null);
    if (!body && kind === '.ttf') {
      const name = basename(file).replace(/\.[a-f0-9]{32}\.ttf$/, '.ttf');
      const local = fonts.find((candidate) => basename(candidate) === name);
      if (local) body = await readFile(join(fontRoot, local));
    }
    // SPA fallback: /seguimiento (y rutas sin extensión) sirven index.html; assets inexistentes siguen 404.
    if (!body && kind === '') body = await readFile(join(web, 'index.html')).catch(() => null);
    if (!body) { response.writeHead(404).end(); return; }
    response.writeHead(200, { 'content-type': kind === '' ? 'text/html; charset=utf-8' : contentType[kind] ?? 'application/octet-stream' }).end(body);
  });
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
  return { server, origin: 'http://127.0.0.1:' + server.address().port };
}

/**
 * Enruta un contexto completo (cualquier pestaña hija, incluida la segunda pestaña/contexto del enlace público):
 * solo mismo origen exacto; `/api/v1/*` va al Worker local preservando bytes y cabeceras (fotos y privacidad).
 */
export async function routeJourneyContext(context, lab, origin, trace = null) {
  const allowedOrigin = new URL(origin).origin;
  await context.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== allowedOrigin) return route.abort();
    if (!url.pathname.startsWith('/api/v1/')) return route.continue();
    const downstream = await lab.mf.dispatchFetch(url.href, {
      method: request.method(),
      headers: request.headers(),
      body: request.postDataBuffer() ?? undefined,
    });
    const headers = Object.fromEntries(downstream.headers.entries());
    const body = Buffer.from(await downstream.arrayBuffer());
    if (Array.isArray(trace)) {
      let preview = '';
      if (downstream.status >= 400) preview = body.toString('utf8').slice(0, 500);
      trace.push({ method: request.method(), path: url.pathname, status: downstream.status, preview });
      if (trace.length > 80) trace.shift();
    }
    return route.fulfill({ status: downstream.status, headers, body });
  });
}

/** Contexto nuevo (p. ej. anónimo para el folio público) ya enrutado al Worker local y mismo origen. */
export async function openJourneyContext(browser, lab, origin, options = {}) {
  const context = await browser.newContext({
    viewport: options.viewport ?? { width: 390, height: 800 },
    reducedMotion: options.reducedMotion ?? 'reduce',
    serviceWorkers: 'block',
    ...(options.contextOptions ?? {}),
  });
  await routeJourneyContext(context, lab, origin, options.trace ?? null);
  return context;
}

export async function openMountedEdge(lab, origin, options = {}) {
  const playwright = options.playwright ?? await loadPlaywright();
  const browser = options.browser ?? await launchEdge(playwright);
  const requests = [];
  const context = await openJourneyContext(browser, lab, origin, {
    viewport: options.viewport,
    reducedMotion: options.reducedMotion,
    contextOptions: options.contextOptions,
    trace: requests,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(options.timeout ?? 20_000);
  const errors = [];
  const consoleErrors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 500));
  });
  await page.addInitScript(({ device, labInfo }) => {
    globalThis.__MACA_GESTOS_BOOT__ = device;
    globalThis.__MACA_GESTOS_LAB__ = labInfo;
  }, { device: lab.link, labInfo: { workshop: lab.workshop, uid: lab.uid, project: lab.project } });
  if (options.route) await options.route(context, page);
  await page.goto(origin);
  return { browser, context, page, errors, consoleErrors, requests };
}

export async function readIdbSummary(page, dbName) {
  return await page.evaluate((name) => new Promise((resolve, reject) => {
    const req = indexedDB.open(name);
    req.onerror = () => reject(req.error ?? new Error('No se pudo abrir IDB'));
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction(db.objectStoreNames, 'readonly');
      const out = { version: db.version, stores: Array.from(db.objectStoreNames), counts: {} };
      let pending = out.stores.length;
      for (const store of out.stores) {
        const countReq = tx.objectStore(store).count();
        countReq.onsuccess = () => {
          out.counts[store] = countReq.result;
          if (--pending === 0) { db.close(); resolve(out); }
        };
        countReq.onerror = () => { db.close(); reject(countReq.error); };
      }
      if (out.stores.length === 0) { db.close(); resolve(out); }
    };
  }), dbName);
}

export async function readIdbFailed(page, dbName) {
  return await page.evaluate((name) => new Promise((resolve, reject) => {
    const req = indexedDB.open(name);
    req.onerror = () => reject(req.error ?? new Error('No se pudo abrir IDB'));
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction('failed', 'readonly');
      const all = tx.objectStore('failed').getAll();
      all.onsuccess = () => {
        db.close();
        resolve(all.result.map((entry) => ({ opId: entry.opId, reason: entry.reason })));
      };
      all.onerror = () => { db.close(); reject(all.error); };
    };
  }), dbName);
}

export async function readIdbRecordKeys(page, dbName) {
  return await page.evaluate((name) => new Promise((resolve, reject) => {
    const req = indexedDB.open(name);
    req.onerror = () => reject(req.error ?? new Error('No se pudo abrir IDB'));
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction('records', 'readonly');
      const keys = tx.objectStore('records').getAllKeys();
      keys.onsuccess = () => { db.close(); resolve(keys.result.map(String)); };
      keys.onerror = () => { db.close(); reject(keys.error); };
    };
  }), dbName);
}

export async function exportBootstrapWeb(folder) {
  const web = join(folder, 'web');
  await promisify(execFile)(process.execPath, [join(app, 'node_modules/expo/bin/cli'), 'export', '--platform', 'web', '--output-dir', web], {
    cwd: app,
    windowsHide: true,
    env: { ...process.env, EXPO_NO_TELEMETRY: '1' },
  });
  return web;
}
