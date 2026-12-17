import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pw = process.env.MACA_PLAYWRIGHT_MODULE;
assert.ok(pw, 'MACA_PLAYWRIGHT_MODULE is required');
const { chromium } = await import(pathToFileURL(pw).href);
const generator = fileURLToPath(new URL('./build-service-worker.mjs', import.meta.url));
const API = 'https://api.github.com/repos/IgnacioBarEsp/maca-cotizador/releases';
const PRIOR_CSP = "default-src 'self'; connect-src 'self'";
const UPDATED_CSP = `${PRIOR_CSP} ${API}`;
const INDEX = '<!doctype html><html><head><meta charset="utf-8"><title>release policy</title></head><body><main>offline release fixture</main><script src="/asset.js"></script></body></html>\n';
const ASSET = "document.documentElement.dataset.fixtureAsset='ready';\n";
const headersFile = (csp) => `/*\n  Content-Security-Policy: ${csp}\n`;

function makeBuild(root, name, csp) {
  const caseDir = join(root, name);
  const dist = join(caseDir, 'dist');
  mkdirSync(dist, { recursive: true });
  writeFileSync(join(dist, 'index.html'), INDEX);
  writeFileSync(join(dist, 'asset.js'), ASSET);
  writeFileSync(join(dist, '_headers'), headersFile(csp));
  writeFileSync(join(caseDir, '_headers'), headersFile(csp));
  execFileSync(process.execPath, [generator], { cwd: caseDir, timeout: 30_000 });
  assert.ok(existsSync(join(dist, 'sw.js')), 'generator must create dist/sw.js');
  return { dist, csp };
}

async function registerAndControl(page) {
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
    if (navigator.serviceWorker.controller) return;
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('controller timeout')), 20_000);
      navigator.serviceWorker.addEventListener('controllerchange', () => { clearTimeout(timer); resolve(); }, { once: true });
    });
    return reg.scope;
  });
}

async function updateAndWait(page) {
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) throw new Error('missing registration');
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('update timeout')), 25_000);
      navigator.serviceWorker.addEventListener('controllerchange', () => { clearTimeout(timer); resolve(); }, { once: true });
      reg.update().catch((err) => { clearTimeout(timer); reject(err); });
    });
  });
}
async function offlineSentinel(page, seed) {
  await page.evaluate(async (seed) => {
    const expected = { id: 'op1', status: 'pending' };
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open('offline-maca-lab', 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains('outbox')) req.result.createObjectStore('outbox');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    try {
      if (seed) {
        await new Promise((resolve, reject) => {
          const tx = db.transaction('outbox', 'readwrite');
          tx.objectStore('outbox').put(expected, 'op1');
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error);
        });
      }
      const value = await new Promise((resolve, reject) => {
        const tx = db.transaction('outbox', 'readonly');
        let result;
        const req = tx.objectStore('outbox').get('op1');
        req.onsuccess = () => { result = req.result; };
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
      if (!value || Object.keys(value).length !== 2 || value.id !== expected.id || value.status !== expected.status) throw new Error('offline outbox sentinel mismatch');
    } finally {
      db.close();
    }
  }, seed);
}
async function offlineCheck(page, context, expectedCsp) {
  await context.setOffline(true);
  try {
    const res = await page.reload({ waitUntil: 'load' });
    assert.ok(res, 'reload response');
    assert.equal(res.fromServiceWorker(), true, 'document must come from service worker');
    assert.equal(await res.headerValue('content-security-policy'), expectedCsp);
    const expectViolation = expectedCsp !== UPDATED_CSP;
    const check = await page.evaluate(async ({ api, expectViolation }) => {
      const violations = [];
      const onViolation = (event) => {
        if (event.effectiveDirective === 'connect-src' || event.violatedDirective === 'connect-src') violations.push(event.effectiveDirective || event.violatedDirective);
      };
      document.addEventListener('securitypolicyviolation', onViolation);
      let rejected = false;
      try {
        await fetch(api, { method: 'GET', credentials: 'omit', redirect: 'error' });
      } catch {
        rejected = true;
      }
      const deadline = Date.now() + 2000;
      while (violations.length === 0 && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
      document.removeEventListener('securitypolicyviolation', onViolation);
      return { rejected, violations: violations.length };
    }, { api: API, expectViolation });
    assert.equal(check.rejected, true, 'API fetch must reject on disconnected network');
    assert.equal(check.violations > 0, expectViolation, expectViolation ? 'expected connect-src CSP violation' : 'no connect-src CSP violation');
    assert.equal(await page.evaluate(() => localStorage.getItem('maca-release-sentinel')), 'kept');
    assert.equal(await page.evaluate(() => document.documentElement.dataset.fixtureAsset), 'ready');
    await offlineSentinel(page, false);
  } finally {
    await context.setOffline(false);
  }
}

test('Workbox updates document CSP offline and rolls back', { timeout: 120_000 }, async () => {
  const root = mkdtempSync(join(tmpdir(), 'maca-offline-release-policy-'));
  const prior = makeBuild(root, 'prior', PRIOR_CSP);
  const updated = makeBuild(root, 'updated', UPDATED_CSP);
  let active = prior;
  let server;
  let browser;
  try {
    server = createServer((req, res) => {
      const { pathname } = new URL(req.url, 'http://127.0.0.1');
      const file = pathname === '/' || pathname === '/index.html' ? 'index.html'
        : pathname === '/asset.js' ? 'asset.js' : pathname === '/sw.js' ? 'sw.js' : null;
      if (!file) { res.writeHead(404, { 'Cache-Control': 'no-store' }); res.end('not found'); return; }
      const headers = { 'Cache-Control': 'no-store', 'Content-Type': file === 'index.html' ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8' };
      if (file === 'index.html') headers['Content-Security-Policy'] = active.csp;
      res.writeHead(200, headers);
      res.end(readFileSync(join(active.dist, file)));
    });
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    const { port } = server.address();
    const origin = `http://127.0.0.1:${port}`;
    browser = await chromium.launch({ channel: 'msedge', headless: true, timeout: 30_000 });
    const context = await browser.newContext({ serviceWorkers: 'allow' });
    context.setDefaultTimeout(30_000);
    await context.route('https://api.github.com/**', (route) => route.abort());
    context.setDefaultNavigationTimeout(30_000);
    const page = await context.newPage();
    await page.goto(`${origin}/`, { waitUntil: 'load' });
    await page.evaluate(() => localStorage.setItem('maca-release-sentinel', 'kept'));
    await offlineSentinel(page, true);
    await registerAndControl(page);
    await offlineCheck(page, context, PRIOR_CSP);
    active = updated;
    await updateAndWait(page);
    await offlineCheck(page, context, UPDATED_CSP);
    active = prior;
    await updateAndWait(page);
    await offlineCheck(page, context, PRIOR_CSP);
  } finally {
    try { if (browser) await browser.close(); } finally {
      if (server?.listening) { server.closeAllConnections?.(); await new Promise((resolve) => server.close(() => resolve())); }
    }
  }
});
