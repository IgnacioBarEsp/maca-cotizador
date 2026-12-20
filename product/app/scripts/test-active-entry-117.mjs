import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { serveRouteFixture } from './web-route-fixture.mjs';

const EMAIL = 'one@example.test';
const PASSWORD = 'leg117';
const LAB_API_ORIGIN = 'https://maca-lab.invalid';
const UPDATE_REQUIRED = 'Hay una versión nueva de MACA: actualiza la app para seguir guardando en tu cuenta.';
const MARKER_KEY = 'active117-update-marker';
const MARKER_VALUE = 'kept-local-marker-117';
const PRIVATE_DATE_KEY = 'active117-private-date';
const PRIVATE_DATE_VALUE = '1984-06-12';
const UPDATED_BUNDLE_MARKER = '__MACA_ENTRY_UPDATED_BUNDLE_117__';
const WEBKIT_VIEWPORT_COMPATIBILITY_WARNING =
  'Viewport argument key "interactive-widget" not recognized and ignored.';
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
const SEED_SETTING_RECORD = {
  entity: 'setting',
  id: 'global',
  revision: 1,
  lastOpId: null,
  updatedBy: 'sistema',
  seq: 1,
  deleted: false,
  fields: SEED_SETTINGS,
};
const sha256 = value => createHash('sha256').update(value).digest('hex');
const isScriptRequest = (request, url) =>
  request.resourceType() === 'script' || url.pathname.toLowerCase().endsWith('.js');
const ID_TOKEN = [
  Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url'),
  Buffer.from(JSON.stringify({ sub: 'test-person', email: EMAIL })).toString('base64url'),
  'synthetic-signature',
].join('.');
const json = value => ({ contentType: 'application/json', body: JSON.stringify(value) });
const isDirectory = async path => {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
};

const BROWSER_CHOICES = {
  edge: { engine: 'chromium', options: { channel: 'msedge' } },
  msedge: { engine: 'chromium', options: { channel: 'msedge' } },
  chromium: { engine: 'chromium', options: {} },
  webkit: { engine: 'webkit', options: {} },
  firefox: { engine: 'firefox', options: {} },
};

async function seedIndexedDbMarker(page, key, value) {
  return page.evaluate(async ({ key, value }) => {
    if (typeof indexedDB === 'undefined' || typeof indexedDB.databases !== 'function') {
      return { seeded: false, names: [], reason: 'indexeddb-databases-unavailable' };
    }
    const infos = await indexedDB.databases();
    const names = [];
    for (const info of infos) {
      if (!info?.name) continue;
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open(info.name);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(new Error(`indexeddb-open-blocked:${info.name}`));
      });
      try {
        if (!db.objectStoreNames.contains('meta')) continue;
        await new Promise((resolve, reject) => {
          const tx = db.transaction('meta', 'readwrite');
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error ?? new Error('indexeddb-marker-aborted'));
          tx.objectStore('meta').put({ key, value });
        });
        names.push(info.name);
      } finally {
        db.close();
      }
    }
    return { seeded: names.length > 0, names, reason: names.length > 0 ? '' : 'no-meta-store' };
  }, { key, value });
}

async function readIndexedDbMarker(page, key) {
  return page.evaluate(async (key) => {
    if (typeof indexedDB === 'undefined' || typeof indexedDB.databases !== 'function') return [];
    const infos = await indexedDB.databases();
    const rows = [];
    for (const info of infos) {
      if (!info?.name) continue;
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open(info.name);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(new Error(`indexeddb-open-blocked:${info.name}`));
      });
      try {
        if (!db.objectStoreNames.contains('meta')) continue;
        const row = await new Promise((resolve, reject) => {
          const tx = db.transaction('meta', 'readonly');
          const request = tx.objectStore('meta').get(key);
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
          tx.onabort = () => reject(tx.error ?? new Error('indexeddb-read-aborted'));
        });
        if (row !== undefined) rows.push({ name: info.name, value: row?.value });
      } finally {
        db.close();
      }
    }
    return rows;
  }, key);
}

async function assertUsefulReflow(page, label, control) {
  const metrics = await page.evaluate(() => {
    const root = document.documentElement;
    const body = document.body;
    return {
      width: window.innerWidth,
      height: window.innerHeight,
      scrollWidth: Math.max(root?.scrollWidth ?? 0, body?.scrollWidth ?? 0),
    };
  });
  assert.ok(metrics.width > 0 && metrics.height > 0, `${label}: viewport missing`);
  assert.ok(
    metrics.scrollWidth <= metrics.width + 1,
    `${label}: horizontal overflow ${metrics.scrollWidth} > ${metrics.width}`,
  );
  if (control) {
    const box = await control.boundingBox();
    assert.ok(box && box.width > 0 && box.height > 0, `${label}: control without a visible box`);
    assert.ok(
      box.x >= -1 && box.x + box.width <= metrics.width + 1,
      `${label}: control clipped horizontally (${box.x} + ${box.width} > ${metrics.width})`,
    );
  }
}

async function readUpdateButtonPresentation(updateButton) {
  return updateButton.evaluate(element => {
    const style = window.getComputedStyle(element);
    return {
      tag: element.tagName,
      type: element.getAttribute('type'),
      disabled: element.disabled,
      appearance: style.appearance,
      backgroundColor: style.backgroundColor,
      backgroundImage: style.backgroundImage,
      borderTopWidth: style.borderTopWidth,
      borderTopStyle: style.borderTopStyle,
      borderTopColor: style.borderTopColor,
      borderRadius: style.borderRadius,
      boxSizing: style.boxSizing,
      color: style.color,
      cursor: style.cursor,
      fontFamily: style.fontFamily,
      fontWeight: style.fontWeight,
      minHeight: style.minHeight,
      paddingTop: style.paddingTop,
      paddingRight: style.paddingRight,
      paddingBottom: style.paddingBottom,
      paddingLeft: style.paddingLeft,
    };
  });
}

async function describeActiveElement(page) {
  return page.evaluate(() => {
    const active = document.activeElement;
    if (!active) return null;
    const style = window.getComputedStyle(active);
    const rect = active.getBoundingClientRect();
    return {
      tag: active.tagName,
      testId: active.getAttribute('data-testid'),
      text: (active.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 120),
      isBody: active === document.body,
      isDocumentElement: active === document.documentElement,
      connected: active.isConnected,
      visible:
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        style.visibility !== 'collapse' &&
        rect.width > 0 &&
        rect.height > 0,
    };
  });
}

async function observeUpdateRequiredFocus(page) {
  const focusReady = () => {
    const active = document.activeElement;
    if (!active || active === document.body || active === document.documentElement) return false;
    if (!active.isConnected) return false;
    const style = window.getComputedStyle(active);
    if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse') return false;
    const rect = active.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  };
  let focus = await describeActiveElement(page);
  if (!focus || !focus.connected || focus.isBody || focus.isDocumentElement || !focus.visible) {
    await page.waitForFunction(focusReady, null, { timeout: 1500, polling: 'raf' }).catch(() => {});
    focus = await describeActiveElement(page);
  }
  assert.ok(
    focus && focus.connected && !focus.isBody && !focus.isDocumentElement && focus.visible,
    `update-required: keyboard focus was not returned or scheduled to a visible control (${JSON.stringify(focus)})`,
  );
  return focus;
}

async function applyUpdateRequiredText200(page, updateButton, updateNotice) {
  const noticeHandle = await updateNotice.elementHandle();
  assert.ok(noticeHandle, 'update-required-200: update-required notice element is missing');
  const applied = await updateButton.evaluate((buttonEl, noticeEl) => {
    const collect = root => {
      const elements = [];
      const seen = new Set();
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const textNode = walker.currentNode;
        if (!textNode.nodeValue || textNode.nodeValue.trim().length === 0) continue;
        const element = textNode.parentElement;
        if (!element || seen.has(element)) continue;
        const style = window.getComputedStyle(element);
        if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse') continue;
        if (element.getClientRects().length === 0) continue;
        seen.add(element);
        elements.push(element);
      }
      return elements;
    };
    const entries = [];
    const seen = new Set();
    for (const [scope, root] of [['button', buttonEl], ['notice', noticeEl]]) {
      for (const element of collect(root)) {
        if (seen.has(element)) continue;
        seen.add(element);
        const style = window.getComputedStyle(element);
        const fontSize = Number.parseFloat(style.fontSize);
        const parsedLineHeight = Number.parseFloat(style.lineHeight);
        const lineHeight = Number.isFinite(parsedLineHeight) ? parsedLineHeight : fontSize * 1.2;
        entries.push({
          element,
          scope,
          tag: element.tagName.toLowerCase(),
          testId: element.getAttribute('data-testid'),
          text: (element.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 120),
          styleAttr: element.getAttribute('style'),
          fontSize,
          lineHeight,
        });
      }
    }
    for (const entry of entries) {
      entry.element.style.setProperty('font-size', `${entry.fontSize * 2}px`, 'important');
      entry.element.style.setProperty('line-height', `${entry.lineHeight * 2}px`, 'important');
    }
    return entries.map(entry => {
      const style = window.getComputedStyle(entry.element);
      return {
        scope: entry.scope,
        tag: entry.tag,
        testId: entry.testId,
        text: entry.text,
        styleAttr: entry.styleAttr,
        before: {
          fontSize: entry.fontSize,
          lineHeight: entry.lineHeight,
        },
        after: {
          fontSize: Number.parseFloat(style.fontSize),
          lineHeight: Number.parseFloat(style.lineHeight),
        },
      };
    });
  }, noticeHandle);

  const buttonNodes = applied.filter(node => node.scope === 'button');
  const noticeNodes = applied.filter(node => node.scope === 'notice');
  assert.ok(buttonNodes.length >= 1, 'update-required-200: Actualizar copy text node was not found');
  assert.ok(noticeNodes.length >= 1, 'update-required-200: update-required notice text node was not found');
  for (const node of applied) {
    assert.ok(
      Number.isFinite(node.before.fontSize) && node.before.fontSize > 0 &&
        Number.isFinite(node.before.lineHeight) && node.before.lineHeight > 0,
      `update-required-200: invalid computed text metrics for ${node.scope} <${node.tag}> ${JSON.stringify(node.before)}`,
    );
    assert.ok(
      Math.abs(node.after.fontSize - node.before.fontSize * 2) <= 0.5,
      `update-required-200: computed font-size did not double for ${node.scope} <${node.tag}> (${node.before.fontSize} -> ${node.after.fontSize})`,
    );
    assert.ok(
      Math.abs(node.after.lineHeight - node.before.lineHeight * 2) <= 0.5,
      `update-required-200: computed line-height did not double for ${node.scope} <${node.tag}> (${node.before.lineHeight} -> ${node.after.lineHeight})`,
    );
  }

  return {
    nodes: applied,
    async restore() {
      const restored = await updateButton.evaluate((buttonEl, { noticeEl, nodes }) => {
        const collect = root => {
          const elements = [];
          const seen = new Set();
          const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
          while (walker.nextNode()) {
            const textNode = walker.currentNode;
            if (!textNode.nodeValue || textNode.nodeValue.trim().length === 0) continue;
            const element = textNode.parentElement;
            if (!element || seen.has(element)) continue;
            const style = window.getComputedStyle(element);
            if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse') continue;
            if (element.getClientRects().length === 0) continue;
            seen.add(element);
            elements.push(element);
          }
          return elements;
        };
        const elements = [];
        const seen = new Set();
        for (const root of [buttonEl, noticeEl]) {
          for (const element of collect(root)) {
            if (seen.has(element)) continue;
            seen.add(element);
            elements.push(element);
          }
        }
        if (elements.length !== nodes.length) {
          throw new Error(`update-required-200: expected ${nodes.length} text nodes to restore, found ${elements.length}`);
        }
        elements.forEach((element, index) => {
          const styleAttr = nodes[index].styleAttr;
          if (styleAttr === null) element.removeAttribute('style');
          else element.setAttribute('style', styleAttr);
        });
        return elements.map((element, index) => {
          const style = window.getComputedStyle(element);
          return {
            scope: nodes[index].scope,
            tag: nodes[index].tag,
            styleAttr: element.getAttribute('style'),
            fontSize: Number.parseFloat(style.fontSize),
            lineHeight: Number.parseFloat(style.lineHeight),
          };
        });
      }, { noticeEl: noticeHandle, nodes: applied });
      for (let index = 0; index < applied.length; index += 1) {
        const before = applied[index];
        const after = restored[index];
        assert.equal(after.scope, before.scope);
        assert.equal(after.tag, before.tag);
        assert.equal(
          after.styleAttr,
          before.styleAttr,
          `update-required-200: inline style was not restored exactly on ${before.scope} <${before.tag}>`,
        );
        assert.ok(
          Math.abs(after.fontSize - before.before.fontSize) <= 0.5,
          `update-required-200: font-size was not restored on ${before.scope} <${before.tag}> (${before.before.fontSize} -> ${after.fontSize})`,
        );
        assert.ok(
          Math.abs(after.lineHeight - before.before.lineHeight) <= 0.5,
          `update-required-200: line-height was not restored on ${before.scope} <${before.tag}> (${before.before.lineHeight} -> ${after.lineHeight})`,
        );
      }
      return restored;
    },
  };
}

test('active entry 117', { timeout: 90000 }, async () => {
  assert.ok(process.env.MACA_ENTRY_UPDATED_DIST, 'MACA_ENTRY_UPDATED_DIST is required');
  const updatedDistPath = resolve(process.env.MACA_ENTRY_UPDATED_DIST);
  assert.ok(await isDirectory(updatedDistPath), 'MACA_ENTRY_UPDATED_DIST must be an existing directory');
  const server = await serveRouteFixture(resolve(process.env.MACA_ENTRY_DIST));
  let guestServer;
  let updatedServer;
  let browser;
  let firstPullTimer;
  let recoveryPullTimer;
  try {
    guestServer = process.env.MACA_ENTRY_GUEST_DIST ? await serveRouteFixture(resolve(process.env.MACA_ENTRY_GUEST_DIST)) : undefined;
    updatedServer = await serveRouteFixture(updatedDistPath);
    const origin = `http://127.0.0.1:${server.address().port}`;
    const guestOrigin = guestServer ? `http://127.0.0.1:${guestServer.address().port}` : undefined;
    const updatedOrigin = `http://127.0.0.1:${updatedServer.address().port}`;
    const requestedBrowser = (process.env.MACA_BROWSER ?? 'edge').trim().toLowerCase() || 'edge';
    const browserChoice = BROWSER_CHOICES[requestedBrowser];
    assert.ok(browserChoice, `MACA_BROWSER must be edge or webkit (got ${process.env.MACA_BROWSER})`);
    const mod = await import(pathToFileURL(process.env.MACA_PLAYWRIGHT_MODULE).href);
    const browserType = mod[browserChoice.engine]
      ?? mod.default?.[browserChoice.engine]
      ?? (browserChoice.engine === 'chromium' && typeof mod.default?.launch === 'function' ? mod.default : undefined);
    assert.ok(browserType && typeof browserType.launch === 'function', `Playwright browser ${browserChoice.engine} is unavailable`);
    browser = await browserType.launch({ ...browserChoice.options, headless: true, timeout: 15000 });
    const context = await browser.newContext({ viewport: { width: 360, height: 800 }, serviceWorkers: 'block' });
    context.setDefaultTimeout(10000);
    context.setDefaultNavigationTimeout(15000);

    const captureRoot = process.env.MACA_ACTIVE_DIR ?? process.env.MACA_CONNECTED_DIR ?? process.env.MACA_CAPTURE_DIR;
    const captureDir = captureRoot ? resolve(captureRoot) : null;
    if (captureDir) await mkdir(captureDir, { recursive: true });
    const browserTag = requestedBrowser.replace(/[^a-z0-9_-]+/g, '-');

    let signIns = 0, links = 0, pulls = 0, preflights = 0, unexpected = 0, linked = false;
    let assetSourceOrigin = guestOrigin;
    let labOriginUsed = false;
    let retryArmed = false;
    let upgradedAfterReload = false;
    let resolvePull, rejectPull, firstPullDone = false;
    let resolveRecoveryPull, rejectRecoveryPull, recoveryDone = false;
    const pullStatuses = [];
    const pullCredentials = [];
    const pullProtocolVersions = [];
    const preflightRequestedHeaders = [];
    const preflightAllowedHeaders = [];
    const unexpectedReasons = [];
    const privacyLeaks = [];
    const originalScriptHashes = new Set();
    const originalScriptHashPromises = [];
    const updatedRequests = [];
    const updatedScriptHashes = new Set();
    let updatedDocuments = 0;
    let updatedScripts = 0;
    const firstPull = new Promise((resolve, reject) => {
      rejectPull = reject;
      resolvePull = value => {
        if (firstPullDone) return;
        firstPullDone = true;
        clearTimeout(firstPullTimer);
        resolve(value);
      };
    });
    firstPull.catch(() => {});
    const recoveryPull = new Promise((resolve, reject) => {
      rejectRecoveryPull = reject;
      resolveRecoveryPull = value => {
        if (recoveryDone) return;
        recoveryDone = true;
        clearTimeout(recoveryPullTimer);
        resolve(value);
      };
    });
    recoveryPull.catch(() => {});
    const pageErrors = [];
    const consoleErrors = [];
    const expectedHttpErrors = [];
    const navigationUrls = [];
    const pushAttemptsBeforeUpdate = [];
    const authCors = {
      'access-control-allow-origin': origin,
      'access-control-allow-methods': 'POST, OPTIONS',
      'access-control-allow-headers': 'authorization, content-type, x-protocol-version',
    };
    const apiJson = (status, value) => ({
      status,
      headers: {
        'content-type': 'application/json',
        'access-control-allow-origin': origin,
      },
      body: JSON.stringify(value),
    });
    const abortUnexpected = (route, reason = 'unexpected') => {
      unexpected += 1;
      unexpectedReasons.push(reason);
      return route.abort();
    };

    await context.route('**/*', async route => {
      const req = route.request(), url = new URL(req.url()), method = req.method();
      const rawPostData = req.postData() ?? '';
      if (
        url.href.includes(PRIVATE_DATE_VALUE) ||
        rawPostData.includes(PRIVATE_DATE_VALUE) ||
        url.href.includes(MARKER_VALUE) ||
        rawPostData.includes(MARKER_VALUE)
      ) {
        privacyLeaks.push(`request:${method}:${url.pathname}`);
      }
      if (url.origin === 'https://identitytoolkit.googleapis.com' && url.pathname === '/v1/accounts:signInWithPassword') {
        if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: authCors });
        if (method === 'POST') {
          signIns += 1;
          return route.fulfill({ status: 200, headers: authCors, ...json({ idToken: ID_TOKEN }) });
        }
        return abortUnexpected(route, 'auth-method');
      }
      if (url.origin === LAB_API_ORIGIN) labOriginUsed = true;
      if (url.origin !== origin && url.origin !== LAB_API_ORIGIN) {
        return abortUnexpected(route, `external-origin:${url.origin}`);
      }
      if (retryArmed && url.origin === origin && req.isNavigationRequest()) upgradedAfterReload = true;
      if (url.origin === LAB_API_ORIGIN || url.pathname.startsWith('/api/')) {
        if (!url.pathname.startsWith('/api/')) return abortUnexpected(route, 'lab-non-api-url');
        if (url.pathname === '/api/v1/push') {
          if (!retryArmed) pushAttemptsBeforeUpdate.push(`${method}:${url.pathname}`);
          return abortUnexpected(route, `push-forbidden:${method}`);
        }
        const knownApi = url.pathname === '/api/v1/link' || url.pathname === '/api/v1/pull' || url.pathname === '/api/v1/account';
        if (!knownApi) return abortUnexpected(route, `unknown-api-path:${url.pathname}`);
        if (method === 'OPTIONS') {
          const requestedMethod = (req.headers()['access-control-request-method'] ?? '').toUpperCase();
          if (requestedMethod && requestedMethod !== 'GET' && requestedMethod !== 'POST') {
            return abortUnexpected(route, `preflight-method:${requestedMethod}`);
          }
          preflights += 1;
          const requested = (req.headers()['access-control-request-headers'] ?? '')
            .toLowerCase()
            .split(',')
            .map(header => header.trim())
            .filter(Boolean);
          preflightRequestedHeaders.push(...requested);
          const allowed = Array.from(new Set(['authorization', 'content-type', 'x-protocol-version', ...requested])).join(', ');
          preflightAllowedHeaders.push(allowed);
          return route.fulfill({
            status: 204,
            headers: {
              'access-control-allow-origin': origin,
              'access-control-allow-methods': 'GET, POST, OPTIONS',
              'access-control-allow-headers': allowed,
              'access-control-max-age': '600',
            },
          });
        }
        if (method === 'POST' && url.pathname === '/api/v1/link') {
          links += 1;
          let body;
          try { body = req.postDataJSON(); } catch { return abortUnexpected(route, 'bad-link-json'); }
          if (body?.idToken !== ID_TOKEN || Object.hasOwn(body, 'password')) return abortUnexpected(route, 'bad-link-body');
          if (links === 1) return route.fulfill(apiJson(403, { error: 'not_allowed', account: 'pending' }));
          if (links === 2) {
            linked = true;
            return route.fulfill(apiJson(200, {
              deviceId: 'sample-device', deviceCode: 'AA', uid: 'test-person', credential: 'sample-session',
              epoch: 'sample-epoch', folioHighWater: 0, protocolVersion: 1,
            }));
          }
          return abortUnexpected(route, 'extra-link');
        }
        if (method === 'GET' && (url.pathname === '/api/v1/pull' || url.pathname === '/api/v1/account')) {
          const headers = req.headers();
          if (!linked || headers.authorization !== 'Device sample-session') return abortUnexpected(route, 'bad-device-credential');
          if (url.pathname === '/api/v1/account') {
            return route.fulfill(apiJson(200, { uid: 'test-person', name: 'Sample', role: 'colaboradora', permissions: [] }));
          }
          const protocolHeader = headers['x-protocol-version'] ?? '';
          if (!/^\d+$/.test(protocolHeader)) return abortUnexpected(route, 'missing-protocol-header');
          pulls += 1;
          pullCredentials.push(headers.authorization);
          pullProtocolVersions.push(protocolHeader);
          if (protocolHeader === '4') {
            pullStatuses.push(426);
            await route.fulfill(apiJson(426, { error: 'protocol_unsupported', minProtocolVersion: 5 }));
            if (pulls === 1) resolvePull();
            return;
          }
          if (protocolHeader === '5') {
            const cursorParam = url.searchParams.get('cursor');
            const cursor = cursorParam === null || cursorParam === '' ? 0 : Number(cursorParam);
            if (!Number.isInteger(cursor) || cursor < 0) {
              return abortUnexpected(route, `bad-pull-cursor:${cursorParam}`);
            }
            const initialCursor = cursor === 0;
            pullStatuses.push(200);
            await route.fulfill(apiJson(200, {
              records: initialCursor ? [SEED_SETTING_RECORD] : [],
              epoch: 'sample-epoch',
              nextCursor: initialCursor ? SEED_SETTING_RECORD.seq : cursor,
              hasMore: false,
              folioHighWater: 0,
            }));
            if (!recoveryDone) resolveRecoveryPull();
            return;
          }
          return abortUnexpected(route, `unsupported-protocol-version:${protocolHeader}`);
        }
        return abortUnexpected(route, `unexpected-api-request:${method} ${url.pathname}`);
      }
      if (assetSourceOrigin) {
        const response = await route.fetch({
          url: `${assetSourceOrigin}${url.pathname}${url.search}`,
          maxRedirects: 0,
        });
        if (assetSourceOrigin === updatedOrigin) {
          updatedRequests.push(`${url.pathname}${url.search}`);
          const headers = response.headers();
          const contentType = (headers['content-type'] ?? '').toLowerCase();
          if (contentType.includes('text/html')) updatedDocuments += 1;
          if (isScriptRequest(req, url)) {
            const source = await response.body();
            updatedScripts += 1;
            updatedScriptHashes.add(sha256(source));
            const headersWithoutLength = { ...headers };
            delete headersWithoutLength['content-length'];
            delete headersWithoutLength['content-encoding'];
            const marked = Buffer.concat([
              source,
              Buffer.from(`\n;globalThis[${JSON.stringify(UPDATED_BUNDLE_MARKER)}]=true;\n`, 'utf8'),
            ]);
            return route.fulfill({
              status: response.status(),
              headers: headersWithoutLength,
              body: marked,
            });
          }
        }
        return route.fulfill({ response });
      }
      return route.continue();
    });

    const page = await context.newPage();
    page.on('response', response => {
      const request = response.request();
      let url;
      try { url = new URL(response.url()); } catch { return; }
      if (url.origin !== origin || assetSourceOrigin) return;
      if (!isScriptRequest(request, url)) return;
      originalScriptHashPromises.push(
        response.body()
          .then(body => { originalScriptHashes.add(sha256(body)); })
          .catch(() => {}),
      );
    });
    page.on('pageerror', () => pageErrors.push('pageerror'));
    page.on('framenavigated', frame => {
      if (frame !== page.mainFrame()) return;
      navigationUrls.push(frame.url());
      if (retryArmed) upgradedAfterReload = true;
    });
    page.on('console', message => {
      const text = message.text();
      if (text.includes(PRIVATE_DATE_VALUE) || text.includes(MARKER_VALUE)) {
        privacyLeaks.push(`console:${message.type()}`);
      }
      if (message.type() !== 'error') return;
      if (
        browserChoice.engine === 'webkit' &&
        text === WEBKIT_VIEWPORT_COMPATIBILITY_WARNING
      ) {
        console.warn(`Compatibility warning (${browserChoice.engine}): ${text}`);
        return;
      }
      if (/Service Worker registration blocked by Playwright/i.test(text)) return;
      let path = '';
      try {
        const located = message.location().url;
        path = located ? new URL(located).pathname : '';
      } catch {}
      const status = /\bstatus of (\d{3})\b/i.exec(text)?.[1];
      if ((status === '403' && (path === '/api/v1/link' || path === '')) || (status === '426' && (path === '/api/v1/pull' || path === ''))) {
        expectedHttpErrors.push(`${status}:${path}`);
        return;
      }
      consoleErrors.push(text);
    });
    const capture = async name => {
      if (!captureDir) return;
      await page.screenshot({ path: join(captureDir, `active-117-${browserTag}-${name}.png`), fullPage: true });
    };
    const assertPrivateDateHidden = async label => {
      const exposed = await page.evaluate(({ value, marker }) => {
        const html = document.documentElement?.innerHTML ?? '';
        const body = document.body?.innerText ?? '';
        return html.includes(value) || body.includes(value) || html.includes(marker) || body.includes(marker);
      }, { value: PRIVATE_DATE_VALUE, marker: MARKER_VALUE });
      assert.equal(exposed, false, `${label}: private local date exposed in the document`);
      assert.deepEqual(privacyLeaks, [], `${label}: private local date leaked outside IndexedDB`);
    };
    const visibleWorkshopTabHome = () => page.getByTestId('tab-home').filter({ visible: true }).first();
    const waitForWorkshopTabHome = async label => {
      const tabHome = visibleWorkshopTabHome();
      try {
        await tabHome.waitFor({ state: 'visible' });
        return tabHome;
      } catch (error) {
        const diagnostic = await page.evaluate(({ privateDate, marker }) => {
          const redact = value => value
            .replaceAll(privateDate, '[redacted]')
            .replaceAll(marker, '[redacted]');
          const bodyText = redact((document.body?.innerText ?? '').replace(/\s+/g, ' ').trim()).slice(0, 500);
          const testIds = Array.from(document.querySelectorAll('[data-testid]'))
            .map(element => element.getAttribute('data-testid'))
            .filter(id => typeof id === 'string' && id.length > 0 && !id.includes(privateDate) && !id.includes(marker));
          return { bodyText, testIds };
        }, { privateDate: PRIVATE_DATE_VALUE, marker: MARKER_VALUE }).catch(evaluateError => ({ error: String(evaluateError) }));
        let screenshotPath = '';
        let reportPath = '';
        if (captureDir) {
          screenshotPath = join(captureDir, `active-117-${browserTag}-${label}-missing-tab-home.png`);
          reportPath = join(captureDir, `active-117-${browserTag}-${label}-missing-tab-home-diagnostic.json`);
          await page.screenshot({ path: screenshotPath, fullPage: true }).catch(() => { screenshotPath = ''; });
          await writeFile(reportPath, JSON.stringify(diagnostic, null, 2), 'utf8').catch(() => { reportPath = ''; });
        }
        const summary = JSON.stringify({
          bodyText: typeof diagnostic.bodyText === 'string' ? diagnostic.bodyText.slice(0, 500) : undefined,
          testIds: Array.isArray(diagnostic.testIds) ? diagnostic.testIds.slice(0, 100) : [],
          evaluateError: diagnostic.error,
        });
        assert.fail(
          `tab-home was not visible after ${label}; original=${error?.message ?? error}` +
          `${screenshotPath ? `; screenshot=${screenshotPath}` : ''}` +
          `${reportPath ? `; report=${reportPath}` : ''}; diagnostic=${summary}`,
        );
      }
    };
    await page.goto(`${origin}/`);
    if (guestOrigin) {
      await page.getByRole('button', { name: 'Seguir sin cuenta', exact: true }).filter({ visible: true }).click();
      await page.getByRole('tab', { name: 'Clientas' }).filter({ visible: true }).click();
      await page.getByRole('button', { name: 'Agregar clienta', exact: true }).filter({ visible: true }).click();
      await page.getByRole('textbox', { name: 'Nombre', exact: true }).filter({ visible: true }).fill('Prueba Apartada');
      await page.getByRole('button', { name: 'Guardar', exact: true }).filter({ visible: true }).click();
      await page.getByText('Prueba Apartada', { exact: true }).filter({ visible: true }).first().waitFor({ state: 'visible' });
      assetSourceOrigin = null;
      await page.reload();
      await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).filter({ visible: true }).waitFor({ state: 'visible' });
      assert.equal(await page.getByRole('tab').filter({ visible: true }).count(), 0);
      assert.equal(await page.getByRole('button', { name: 'Seguir sin cuenta', exact: true }).filter({ visible: true }).count(), 0);
    }
    if (!firstPullDone) firstPullTimer = setTimeout(() => rejectPull(new Error('first pull timed out')), 10000);
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).filter({ visible: true }).click();
    await page.getByLabel('Correo', { exact: true }).fill(EMAIL);
    await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    const pending = 'Tu cuenta todavía espera a que una administradora la apruebe.';
    const alert = page.getByRole('alert').filter({ hasText: pending });
    await alert.waitFor({ state: 'visible' });
    assert.ok((await alert.innerText()).includes(pending));
    assert.notEqual(await page.getByLabel('Contraseña', { exact: true }).getAttribute('aria-invalid'), 'true');
    assert.equal(await page.getByRole('tab').count(), 0);
    assert.equal(pulls, 0);
    assert.equal(signIns, 1);
    assert.equal(links, 1);

    await page.getByLabel('Correo', { exact: true }).fill(EMAIL);
    await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
    const button = await page.getByRole('button', { name: 'Entrar', exact: true }).elementHandle();
    assert.ok(button);
    const pullSeen = firstPull;
    await button.evaluate(element => { element.click(); element.click(); });
    await pullSeen;

    const updateButton = page.getByRole('button', { name: 'Actualizar', exact: true }).filter({ visible: true });
    await updateButton.waitFor({ state: 'visible' });
    await page.getByTestId('welcome-heading').filter({ hasText: 'Tu taller' }).filter({ visible: true }).waitFor({ state: 'visible' });
    await page.getByTestId('welcome-note').filter({ hasText: UPDATE_REQUIRED }).filter({ visible: true }).waitFor({ state: 'visible' });
    await page.getByText(UPDATE_REQUIRED, { exact: true }).filter({ visible: true }).first().waitFor({ state: 'visible' });
    assert.ok((await page.locator('body').innerText()).includes(UPDATE_REQUIRED));
    assert.equal(await updateButton.count(), 1);
    assert.ok(await updateButton.isEnabled());
    assert.equal(await page.locator('input:visible, textarea:visible, select:visible').count(), 0);
    assert.equal(await page.getByLabel('Correo', { exact: true }).filter({ visible: true }).count(), 0);
    assert.equal(await page.getByLabel('Contraseña', { exact: true }).filter({ visible: true }).count(), 0);
    assert.equal(await page.getByRole('button', { name: 'Entrar', exact: true }).filter({ visible: true }).count(), 0);
    assert.equal(await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).filter({ visible: true }).count(), 0);
    assert.equal(await page.getByRole('button', { name: 'Crear cuenta', exact: true }).filter({ visible: true }).count(), 0);
    assert.equal(await page.getByRole('button', { name: 'Olvidé mi clave', exact: true }).filter({ visible: true }).count(), 0);
    assert.equal(await page.getByRole('button', { name: 'Seguir sin cuenta', exact: true }).filter({ visible: true }).count(), 0);
    assert.equal(await page.getByRole('tab').filter({ visible: true }).count(), 0);
    assert.ok(pulls >= 1);
    assert.ok(pullStatuses.length >= 1 && pullStatuses.every(status => status === 426));
    assert.ok(
      pullProtocolVersions.length === pulls && pullProtocolVersions.every(version => version === '4'),
      'only the v4 transport may receive 426 before updating',
    );
    await assertPrivateDateHidden('update-required');

    const markerSeed = await seedIndexedDbMarker(page, MARKER_KEY, MARKER_VALUE);
    assert.equal(markerSeed.seeded, true, `local IndexedDB marker was not seeded: ${JSON.stringify(markerSeed)}`);
    const privateDateSeed = await seedIndexedDbMarker(page, PRIVATE_DATE_KEY, PRIVATE_DATE_VALUE);
    assert.equal(privateDateSeed.seeded, true, `private date was not seeded: ${JSON.stringify(privateDateSeed)}`);
    const markerBeforeUpdate = await readIndexedDbMarker(page, MARKER_KEY);
    assert.ok(markerBeforeUpdate.length > 0);
    assert.ok(markerBeforeUpdate.every(row => row.value === MARKER_VALUE));
    const privateDateBeforeUpdate = await readIndexedDbMarker(page, PRIVATE_DATE_KEY);
    assert.ok(privateDateBeforeUpdate.length > 0);
    assert.ok(privateDateBeforeUpdate.every(row => row.value === PRIVATE_DATE_VALUE));
    await assertPrivateDateHidden('seeded-update-required');

    await assertUsefulReflow(page, 'update-required', updateButton);
    await capture('01-update-required');

    const updateNoticeFor200 = page.getByText(UPDATE_REQUIRED, { exact: true }).filter({ visible: true }).first();
    const buttonPresentationBefore200 = await readUpdateButtonPresentation(updateButton);
    assert.equal(buttonPresentationBefore200.tag, 'BUTTON', 'update-required: Actualizar must remain a native button');
    assert.equal(buttonPresentationBefore200.disabled, false, 'update-required: Actualizar must be enabled');
    const focusBeforeText200 = await observeUpdateRequiredFocus(page);
    const runtimeBeforeText200 = { pageErrors: pageErrors.length, consoleErrors: consoleErrors.length };
    const text200 = await applyUpdateRequiredText200(page, updateButton, updateNoticeFor200);
    try {
      const text200Viewport = await page.evaluate(() => ({
        width: window.innerWidth,
        height: window.innerHeight,
        scrollWidth: Math.max(document.documentElement?.scrollWidth ?? 0, document.body?.scrollWidth ?? 0),
      }));
      assert.equal(text200Viewport.width, 360, 'update-required-200: viewport width must stay 360');
      assert.equal(text200Viewport.height, 800, 'update-required-200: viewport height must stay 800');
      assert.ok(
        text200Viewport.scrollWidth <= text200Viewport.width + 1,
        `update-required-200: horizontal overflow ${text200Viewport.scrollWidth} > ${text200Viewport.width}`,
      );
      await assertUsefulReflow(page, 'update-required-200', updateButton);
      const notice200Box = await updateNoticeFor200.boundingBox();
      assert.ok(
        notice200Box &&
          notice200Box.x >= -1 &&
          notice200Box.x + notice200Box.width <= text200Viewport.width + 1,
        `update-required-200: notice clipped horizontally (${JSON.stringify(notice200Box)})`,
      );
      const update200Box = await updateButton.boundingBox();
      assert.ok(
        update200Box && update200Box.height >= 56,
        `update-required-200: Actualizar measured height ${update200Box?.height ?? 'missing'} is below 56`,
      );
      assert.deepEqual(
        await readUpdateButtonPresentation(updateButton),
        buttonPresentationBefore200,
        'update-required-200: non-typography native button CSS changed while text was scaled',
      );
      await capture('01-update-required-200');
    } finally {
      await text200.restore();
    }
    const focusAfterText200 = await describeActiveElement(page);
    assert.deepEqual(
      focusAfterText200,
      focusBeforeText200,
      'update-required-200: keyboard focus shifted after restoring styles',
    );
    assert.deepEqual(
      await readUpdateButtonPresentation(updateButton),
      buttonPresentationBefore200,
      'update-required-200: native button CSS was not preserved after restoring styles',
    );
    assert.equal(pageErrors.length, runtimeBeforeText200.pageErrors, 'update-required-200: new page runtime error');
    assert.equal(consoleErrors.length, runtimeBeforeText200.consoleErrors, 'update-required-200: new console runtime error');

    const navsBeforeUpdate = navigationUrls.length;
    const pullsBeforeWait = pulls;
    await page.waitForTimeout(300);
    assert.equal(navigationUrls.length, navsBeforeUpdate, 'Actualizar must be the action that reloads, not the 426 response');
    assert.equal(await updateButton.count(), 1);
    assert.ok(pulls >= pullsBeforeWait, 'waiting for Actualizar must not discard observed pulls');
    assert.ok(
      pullStatuses.slice(pullsBeforeWait).every(status => status === 426),
      'extra v4 revocation pulls while waiting must answer 426',
    );
    assert.ok(
      pullProtocolVersions.slice(pullsBeforeWait).every(version => version === '4'),
      'extra revocation pulls while waiting must stay on v4',
    );
    assert.ok(pullStatuses.every(status => status === 426), 'pull must keep answering 426 until Actualizar reloads');
    assert.ok(pullProtocolVersions.every(version => version === '4'));
    assert.equal(updatedRequests.length, 0, 'updated fixture must not be used before Actualizar');
    assert.equal(
      await page.evaluate(name => globalThis[name] === true, UPDATED_BUNDLE_MARKER),
      false,
      'updated bundle marker must not exist before Actualizar',
    );
    await Promise.all(originalScriptHashPromises);
    assert.ok(originalScriptHashes.size > 0, 'original JS bundle must be observed before Actualizar');
    const signInsBeforeUpdate = signIns, linksBeforeUpdate = links;
    assert.equal(signInsBeforeUpdate, 2);
    assert.equal(linksBeforeUpdate, 2);
    assert.deepEqual(pushAttemptsBeforeUpdate, [], 'push is forbidden before Actualizar');
    assert.equal(navigationUrls.length, navsBeforeUpdate, 'navigation is forbidden before Actualizar');

    retryArmed = true;
    assetSourceOrigin = updatedOrigin;
    if (!recoveryDone) recoveryPullTimer = setTimeout(() => rejectRecoveryPull(new Error('recovery pull timed out')), 10000);
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
      updateButton.click(),
    ]);
    assert.equal(upgradedAfterReload, true, 'Actualizar must reload the document');
    assert.ok(navigationUrls.length > navsBeforeUpdate);
    assert.equal(navigationUrls.at(-1), `${origin}/`);
    await recoveryPull;
    const workshopTabHome = await waitForWorkshopTabHome('after-update');
    assert.equal(pullStatuses.at(-1), 200);
    assert.equal(pullProtocolVersions.at(-1), '5');
    assert.ok(updatedDocuments > 0, 'updated document must be served through route.fetch');
    assert.ok(updatedScripts > 0, 'updated JS must be served through route.fetch');
    assert.ok(
      updatedRequests.some(path => path === '/' || path.split('?')[0].endsWith('/index.html')),
      'updated document request must stay under the tab origin',
    );
    assert.ok(
      updatedRequests.some(path => path.split('?')[0].toLowerCase().endsWith('.js')),
      'updated script request must stay under the tab origin',
    );
    assert.ok(updatedScriptHashes.size > 0);
    assert.ok(
      [...updatedScriptHashes].some(hash => !originalScriptHashes.has(hash)),
      'Actualizar must load a genuinely different JS bundle',
    );
    assert.equal(
      await page.evaluate(name => globalThis[name] === true, UPDATED_BUNDLE_MARKER),
      true,
      'updated bundle marker was not executed',
    );
    assert.equal(await page.getByRole('button', { name: 'Actualizar', exact: true }).filter({ visible: true }).count(), 0);
    assert.equal(signIns, signInsBeforeUpdate);
    assert.equal(links, linksBeforeUpdate);
    assert.equal(signIns, 2);
    assert.equal(links, 2);
    assert.ok(pullCredentials.length >= 2 && pullCredentials.every(value => value === 'Device sample-session'));
    const markerAfterUpdate = await readIndexedDbMarker(page, MARKER_KEY);
    assert.ok(markerAfterUpdate.length > 0 && markerAfterUpdate.every(row => row.value === MARKER_VALUE));
    assert.deepEqual(
      markerAfterUpdate.map(row => row.name).sort(),
      markerBeforeUpdate.map(row => row.name).sort(),
    );
    const privateDateAfterUpdate = await readIndexedDbMarker(page, PRIVATE_DATE_KEY);
    assert.ok(privateDateAfterUpdate.length > 0 && privateDateAfterUpdate.every(row => row.value === PRIVATE_DATE_VALUE));
    assert.deepEqual(
      privateDateAfterUpdate.map(row => row.name).sort(),
      privateDateBeforeUpdate.map(row => row.name).sort(),
    );
    await assertPrivateDateHidden('after-update');
    await assertUsefulReflow(page, 'workshop', workshopTabHome);
    await capture('02-workshop-after-update');

    await page.reload();
    await waitForWorkshopTabHome('after-reload');
    assert.equal(
      await page.evaluate(name => globalThis[name] === true, UPDATED_BUNDLE_MARKER),
      true,
      'updated bundle marker must survive a reload after Actualizar',
    );
    const markerAfterReload = await readIndexedDbMarker(page, MARKER_KEY);
    assert.ok(
      markerAfterReload.length > 0 && markerAfterReload.every(row => row.value === MARKER_VALUE),
      'local IndexedDB marker must survive a reload after Actualizar',
    );
    const privateDateAfterReload = await readIndexedDbMarker(page, PRIVATE_DATE_KEY);
    assert.ok(
      privateDateAfterReload.length > 0 && privateDateAfterReload.every(row => row.value === PRIVATE_DATE_VALUE),
      'private date must stay in IndexedDB after Actualizar',
    );
    if (guestOrigin) {
      await page.getByRole('tab', { name: 'Clientas' }).filter({ visible: true }).click();
      assert.equal(await page.getByText('Prueba Apartada', { exact: true }).filter({ visible: true }).count(), 0);
      await page.getByRole('tab', { name: 'Hoy' }).filter({ visible: true }).click();
      await page.getByRole('button', { name: 'Ajustes', exact: true }).filter({ visible: true }).click();
      await page.getByRole('button', { name: /^Cuenta/ }).filter({ visible: true }).click();
      await page.getByText('Cerrar sesión', { exact: true }).filter({ visible: true }).click();
      const dialog = page.getByRole('dialog').filter({ visible: true });
      await dialog.getByRole('button', { name: 'Cerrar sesión', exact: true }).filter({ visible: true }).click();
      await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).filter({ visible: true }).waitFor({ state: 'visible' });
      assert.equal(await page.getByRole('tab').filter({ visible: true }).count(), 0);
      assetSourceOrigin = guestOrigin;
      await page.reload();
      const guestButton = page.getByRole('button', { name: 'Seguir sin cuenta', exact: true }).filter({ visible: true });
      const tabs = page.getByRole('tab').filter({ visible: true });
      await guestButton.or(tabs.first()).waitFor({ state: 'visible' });
      if (await guestButton.isVisible()) await guestButton.click();
      await tabs.first().waitFor({ state: 'visible' });
      await page.getByRole('tab', { name: 'Clientas' }).filter({ visible: true }).click();
      await page.getByText('Prueba Apartada', { exact: true }).filter({ visible: true }).first().waitFor({ state: 'visible' });
    }
    assert.equal(signIns, 2);
    assert.equal(links, 2);
    assert.ok(pulls >= 2);
    assert.equal(pulls, pullStatuses.length);
    assert.equal(pulls, pullCredentials.length);
    assert.equal(pulls, pullProtocolVersions.length);
    assert.ok(pullCredentials.every(value => value === 'Device sample-session'));
    assert.ok(pullProtocolVersions.every(value => value === '4' || value === '5'));
    for (let index = 0; index < pulls; index += 1) {
      assert.equal(
        pullStatuses[index],
        pullProtocolVersions[index] === '4' ? 426 : 200,
        `pull ${index + 1} status must match its transport protocol`,
      );
    }
    assert.equal(pullProtocolVersions[0], '4', 'first pull must use the v4 transport');
    const firstOkPull = pullStatuses.indexOf(200);
    assert.ok(firstOkPull > 0);
    assert.ok(pullProtocolVersions.slice(0, firstOkPull).every(version => version === '4'));
    assert.ok(pullStatuses.slice(0, firstOkPull).every(status => status === 426));
    assert.ok(pullProtocolVersions.slice(firstOkPull).every(version => version === '5'));
    assert.ok(pullStatuses.slice(firstOkPull).every(status => status === 200));
    await assertPrivateDateHidden('final-workshop');
    if (labOriginUsed) {
      assert.ok(preflights > 0, 'expected a CORS preflight for the isolated lab API');
      assert.ok(preflightRequestedHeaders.includes('authorization'), 'preflight must request Authorization');
      assert.ok(preflightRequestedHeaders.includes('x-protocol-version'), 'preflight must request x-protocol-version');
      assert.equal(preflightAllowedHeaders.length, preflights);
      assert.ok(preflightAllowedHeaders.every(value => value.includes('authorization') && value.includes('x-protocol-version')));
    }
    assert.equal(unexpected, 0, `unexpected requests: ${unexpectedReasons.join(', ')}`);
    assert.deepEqual(pageErrors, []);
    assert.deepEqual(consoleErrors, []);
  } finally {
    clearTimeout(firstPullTimer);
    clearTimeout(recoveryPullTimer);
    await browser?.close();
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    if (guestServer) await new Promise((resolve, reject) => guestServer.close(error => error ? reject(error) : resolve()));
    if (updatedServer) await new Promise((resolve, reject) => updatedServer.close(error => error ? reject(error) : resolve()));
  }
});
