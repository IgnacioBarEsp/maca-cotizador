import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { serveRouteFixture } from './web-route-fixture.mjs';

/**
 * #555 · Product route test for Más → Papelera.
 *
 * Runs against the built web entry (MACA_ENTRY_DIST), seeds the same synthetic IndexedDB store as the
 * quote harness, and intercepts every API call. Only the loopback static server is contacted.
 *
 * The test covers:
 * - real Más → Papelera navigation with fictional archived supplies;
 * - reading, filters, accent-insensitive search and empty states;
 * - local duplicate refusal before writing, naming the active copy in the accessible alert;
 * - a restore queued as pending while /api/v1/push is stopped, with an accessible live status and
 *   the action really disabled while the outbox keeps the operation.
 *
 * Worker acceptance / duplicate_active rejection are left to the real server vitest suite
 * (product/server/test/bin555.test.ts); this script does not pretend to implement the Worker.
 */

const APP_ID = 'maca-w7-lab-520';
const SYNTHETIC_UID = 'synthetic-author';

const MATERIAL_IDS = Object.freeze({
  activeRosa: 's1',
  activeDuplicate: 's-dup',
  archivedRosa: 'bin-m-1',
  archivedEucalipto: 'bin-m-2',
  archivedAleli: 'bin-m-3',
});

const MATERIAL_NAMES = Object.freeze({
  activeRosa: 'Rosa',
  archivedRosa: 'Rosa Archivada',
  archivedEucalipto: 'Eucalipto de Ensayo',
  archivedAleli: 'Alelí de Ensayo',
});

const SYNTHETIC_ACCOUNTS = Object.freeze({
  admin: {
    uid: SYNTHETIC_UID,
    name: 'Taller de ensayo',
    role: 'admin',
    permissions: ['catalogo', 'pedidos'],
    pending: 0,
  },
  collaborator: {
    uid: SYNTHETIC_UID,
    name: 'Persona colaboradora de ensayo',
    role: 'colaboradora',
    permissions: ['pedidos'],
    pending: 0,
  },
});
const ACTIVE_ROLE = 'admin';

function makeRecord(entity, id, fields) {
  return {
    entity,
    id,
    revision: 0,
    lastOpId: null,
    updatedBy: null,
    seq: 0,
    deleted: false,
    fields: {
      ...fields,
      createdBy: SYNTHETIC_UID,
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  };
}

function materialFields(name, extra = {}) {
  return {
    name,
    kind: 'flor',
    recipeUnit: 'pieza',
    packagePriceCents: 300,
    unitsPerPackage: 1,
    applyFactor: true,
    active: true,
    synonyms: JSON.stringify([]),
    notes: 'fictional-555',
    presentations: JSON.stringify([
      {
        id: 'pack',
        label: 'Pack',
        unitsPerPackage: 2,
        packagePriceCents: 400,
        active: true,
      },
    ]),
    ...extra,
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
    shifts: JSON.stringify([
      { id: 'day', label: 'Day', start: '08:00', end: '18:00', weekdays: [1] },
    ]),
    cancelWindowHours: 24,
    settleBeforeShipping: true,
    retentionClientMonths: 12,
    retentionRecipientDays: 30,
    retentionOpenQuoteDays: 90,
  });

  const activeRosa = makeRecord('material', MATERIAL_IDS.activeRosa, materialFields(MATERIAL_NAMES.activeRosa));
  // An active supply with the same name as an archived one: recursive local check must refuse without writing.
  const activeDuplicate = makeRecord('material', MATERIAL_IDS.activeDuplicate, materialFields(MATERIAL_NAMES.archivedAleli, {
    packagePriceCents: 450,
  }));

  const model = makeRecord('model', 'b1', {
    name: 'Ramo',
    active: true,
    recipe: JSON.stringify([
      {
        materialId: MATERIAL_IDS.activeRosa,
        presentationId: 'pack',
        measure: 'unidad',
        qty: '2',
        alternatives: [],
      },
    ]),
    variants: JSON.stringify([
      { id: 'big', label: 'Grande', multiplier: '2' },
    ]),
  });

  const archived = [
    makeRecord('material', MATERIAL_IDS.archivedRosa, materialFields(MATERIAL_NAMES.archivedRosa, {
      binnedAt117: '2026-12-18T10:00:00.000Z',
    })),
    makeRecord('material', MATERIAL_IDS.archivedEucalipto, materialFields(MATERIAL_NAMES.archivedEucalipto, {
      packagePriceCents: 350,
      binnedAt117: '2026-12-17T10:00:00.000Z',
    })),
    makeRecord('material', MATERIAL_IDS.archivedAleli, materialFields(MATERIAL_NAMES.archivedAleli, {
      packagePriceCents: 450,
      binnedAt117: '2026-12-16T10:00:00.000Z',
    })),
  ];

  return [setting, activeRosa, activeDuplicate, model, ...archived];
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
      lib: {
        entry: entries,
        formats: ['es'],
      },
    },
  });

  const outputs = Array.isArray(result) ? result : [result];
  const chunks = new Map();
  const entryFiles = {};

  for (const output of outputs) {
    if (!output || typeof output !== 'object' || !('output' in output) || !Array.isArray(output.output)) continue;
    for (const item of output.output) {
      if (item.type !== 'chunk') continue;
      const name = String(item.fileName).replace(/\\/g, '/');
      chunks.set(`/${name}`, item.code);
      if (item.isEntry && item.name in entries) entryFiles[item.name] = name;
    }
  }

  for (const key of Object.keys(entries)) {
    assert.ok(entryFiles[key], `missing entry chunk: ${key}`);
  }

  return { chunks, entryFiles };
}

async function resolveLocalOrigin(handle) {
  return 'http://127.0.0.1:' + handle.address().port;
}

async function closeLocalHandle(handle) {
  if (!handle) return;
  await new Promise((resolveClose) => {
    handle.close(resolveClose);
    handle.closeAllConnections();
  });
}

function testId(page, id) {
  return page.getByTestId(id);
}

function normalizedText(value) {
  return String(value).replace(/\s+/g, ' ').trim();
}

async function nextPaint(page) {
  await page.evaluate(() => new Promise((resolvePaint) => {
    requestAnimationFrame(() => requestAnimationFrame(resolvePaint));
  }));
}

async function assertNoHorizontalOverflow(page, label) {
  const overflow = await page.evaluate(() => {
    const documentElement = document.documentElement;
    const body = document.body;
    return {
      scrollWidth: Math.max(
        documentElement ? documentElement.scrollWidth : 0,
        body ? body.scrollWidth : 0,
      ),
      innerWidth: window.innerWidth,
    };
  });
  assert.ok(overflow.scrollWidth <= overflow.innerWidth + 1, `horizontal overflow: ${label}`);
}

async function capture(page, captureDir, name, { zoom = false } = {}) {
  if (!captureDir) return;
  let previousFontSize;
  if (zoom) {
    previousFontSize = await page.evaluate(async () => {
      const previous = document.documentElement.style.fontSize;
      document.documentElement.style.fontSize = '200%';
      await document.fonts.ready;
      return previous;
    });
    await nextPaint(page);
  }
  try {
    await page.screenshot({
      path: join(captureDir, `workshop-bin-555-${name}.png`),
      fullPage: true,
      animations: 'disabled',
    });
    if (zoom) {
      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      assert.ok(metrics.scrollWidth <= metrics.innerWidth + 1, `horizontal overflow at 200%: ${name}`);
      const offenders = await page.evaluate(() => {
        const hidden = (element) => {
          const style = getComputedStyle(element);
          if (style.display === 'none' || style.visibility === 'hidden') return true;
          const rect = element.getBoundingClientRect();
          return rect.width === 0 && rect.height === 0;
        };
        const found = [];
        const controls = document.querySelectorAll(
          '[data-testid="bin-screen"] .binFilters button, ' +
          '[data-testid="bin-screen"] [data-testid="bin-search"], ' +
          '[data-testid="bin-screen"] [data-testid="bin-restore"]',
        );
        for (const element of controls) {
          if (hidden(element)) continue;
          const rect = element.getBoundingClientRect();
          if (
            rect.left < -1 ||
            rect.right > window.innerWidth + 1 ||
            rect.height < 48 ||
            rect.width < 48
          ) {
            found.push({
              testId: element.getAttribute('data-testid'),
              label: element.getAttribute('aria-label') || element.textContent?.trim() || '',
              width: rect.width,
              height: rect.height,
            });
          }
        }
        return found;
      });
      assert.deepEqual(offenders, [], `controls out of bounds or below 48px at 200%: ${name}`);
    }
  } finally {
    if (zoom) {
      await page.evaluate((value) => {
        document.documentElement.style.fontSize = value;
      }, previousFontSize);
    }
  }
}

async function seedStorage(page, entryFiles) {
  const records = syntheticRecords();
  const storeUrl = `/${String(entryFiles.store).replace(/^\/+/, '')}`;
  const cryptoUrl = `/${String(entryFiles.crypto).replace(/^\/+/, '')}`;

  await page.evaluate(async ({ appId, storeEntryUrl, cryptoEntryUrl, seedRecords }) => {
    const { IndexedDbRecordStore } = await import(storeEntryUrl);
    const { openWithDeviceKey } = await import(cryptoEntryUrl);
    const { codec } = await openWithDeviceKey(appId);
    const store = await IndexedDbRecordStore.open(appId, indexedDB, codec);

    try {
      await store.applyPullPage(seedRecords, {
        uid: 'synthetic-author',
        deviceId: 'test-device-555',
        deviceCode: 'D42',
        ordersCapability: 'orders-v1',
        credential: 'synthetic-only',
      });
    } finally {
      if (typeof store.close === 'function') {
        await store.close();
      }
    }
  }, {
    appId: APP_ID,
    storeEntryUrl: storeUrl,
    cryptoEntryUrl: cryptoUrl,
    seedRecords: records,
  });
}

async function readPendingCount(page, entryFiles) {
  const storeUrl = `/${String(entryFiles.store).replace(/^\/+/, '')}`;
  const cryptoUrl = `/${String(entryFiles.crypto).replace(/^\/+/, '')}`;
  return await page.evaluate(async ({ appId, storeEntryUrl, cryptoEntryUrl }) => {
    const { IndexedDbRecordStore } = await import(storeEntryUrl);
    const { openWithDeviceKey } = await import(cryptoEntryUrl);
    const { codec } = await openWithDeviceKey(appId);
    const store = await IndexedDbRecordStore.open(appId, indexedDB, codec);
    try {
      const pending = await store.listPending();
      return Array.isArray(pending) ? pending.length : 0;
    } finally {
      if (typeof store.close === 'function') {
        await store.close();
      }
    }
  }, {
    appId: APP_ID,
    storeEntryUrl: storeUrl,
    cryptoEntryUrl: cryptoUrl,
  });
}

async function waitForRowCount(page, count) {
  await page.waitForFunction((expected) => (
    document.querySelectorAll('[data-testid="bin-row"]').length === expected
  ), count);
}

async function waitForRowWithText(page, text) {
  await page.waitForFunction((name) => {
    const rows = Array.from(document.querySelectorAll('[data-testid="bin-row"]'));
    return rows.some((row) => (row.textContent ?? '').includes(name));
  }, text);
}

function binRow(page, name) {
  return testId(page, 'bin-row').filter({ hasText: name });
}

async function clickFilter(page, label) {
  const button = page.locator('[data-testid^="bin-filter-"]').filter({ hasText: label }).first();
  await button.waitFor({ state: 'visible' });
  await button.click();
  await page.waitForFunction((wanted) => {
    const normalize = (value) => String(value).replace(/\s+/g, ' ').trim();
    const buttons = Array.from(document.querySelectorAll('[data-testid^="bin-filter-"]'));
    const match = buttons.find((candidate) => normalize(candidate.textContent ?? '') === wanted);
    return match?.getAttribute('aria-pressed') === 'true';
  }, label);
}

async function assertEmptyText(page, expected) {
  const empty = testId(page, 'bin-empty');
  await empty.waitFor({ state: 'visible' });
  assert.equal(normalizedText(await empty.innerText()), expected);
}

async function waitForApiCall(apiLog, pathname, timeoutMs = 5000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (apiLog.some((entry) => entry.path === pathname)) return true;
    await new Promise((resolveWait) => setTimeout(resolveWait, 25));
  }
  return false;
}

function selectTargets(playwright) {
  const targets = {
    webkit: {
      key: 'webkit',
      launch: () => playwright.webkit.launch({ headless: true }),
      context: {
        viewport: { width: 360, height: 800 },
        isMobile: true,
        hasTouch: true,
      },
    },
    edge: {
      key: 'edge',
      launch: () => playwright.chromium.launch({ headless: true, channel: 'msedge' }),
      context: {
        viewport: { width: 1366, height: 850 },
        isMobile: false,
        hasTouch: false,
      },
    },
  };

  const selected = process.env.MACA_BROWSER ? process.env.MACA_BROWSER.toLowerCase() : '';
  if (!selected) return [targets.webkit, targets.edge];
  if (selected === 'webkit') return [targets.webkit];
  if (selected === 'edge' || selected === 'msedge') return [targets.edge];
  throw new Error('Unsupported MACA_BROWSER');
}

async function runTarget({ playwright, target, origin, chunks, entryFiles, captureDir }) {
  let browser;
  let context;
  let page;
  const pageErrors = [];
  const consoleErrors = [];
  const apiLog = [];
  const pushRequests = [];
  const blockedOrigins = [];

  const track = (currentPage) => {
    currentPage.on('pageerror', (error) => {
      pageErrors.push(String(error?.message ?? error));
    });
    currentPage.on('console', (message) => {
      if (message.type() !== 'error') return;
      const text = message.text();
      const source = message.location().url;
      const fromApi = typeof source === 'string' && source.startsWith(`${origin}/api/`);
      const expectedOffline = fromApi && (
        /failed to load resource/i.test(text) ||
        /ERR_INTERNET_DISCONNECTED/i.test(text) ||
        /\boffline\b|not connected to the internet/i.test(text)
      );
      if (expectedOffline) return;
      if (
        target.key === 'webkit' &&
        text === 'Viewport argument key "interactive-widget" not recognized and ignored.'
      ) {
        return;
      }
      consoleErrors.push(text);
    });
  };

  try {
    browser = await target.launch();
    context = await browser.newContext({
      ...target.context,
      serviceWorkers: 'block',
    });
    context.setDefaultTimeout(10000);

    await context.route('**/*', async (route) => {
      const request = route.request();
      let url;
      try {
        url = new URL(request.url());
      } catch {
        await route.abort('blockedbyclient');
        return;
      }

      // Only the local loopback fixture may answer. Every other origin is blocked before any network.
      if (url.origin !== origin) {
        blockedOrigins.push(url.origin);
        await route.abort('blockedbyclient');
        return;
      }

      if (url.pathname.startsWith('/api/')) {
        apiLog.push({ method: request.method(), path: url.pathname });

        if (url.pathname === '/api/v1/account') {
          const headers = {
            'access-control-allow-origin': origin,
            'access-control-allow-methods': 'GET, OPTIONS',
            'access-control-allow-headers': 'authorization, content-type',
            'cache-control': 'no-store',
          };
          if (request.method() === 'OPTIONS') {
            await route.fulfill({ status: 204, headers });
            return;
          }
          if (request.method() === 'GET') {
            await route.fulfill({
              status: 200,
              headers,
              contentType: 'application/json',
              body: JSON.stringify(SYNTHETIC_ACCOUNTS[ACTIVE_ROLE]),
            });
            return;
          }
        }

        if (url.pathname === '/api/v1/push') {
          pushRequests.push({ method: request.method(), body: request.postData() ?? '' });
        }

        // Pull, push and every other API stay intercepted and stopped: the local outbox remains pending.
        await route.abort('internetdisconnected');
        return;
      }

      if (url.pathname === '/__seed' && request.isNavigationRequest()) {
        await route.fulfill({
          status: 200,
          contentType: 'text/html; charset=utf-8',
          headers: { 'cache-control': 'no-store' },
          body: '<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>',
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

    page = await context.newPage();
    track(page);

    await page.goto(`${origin}/__seed`, { waitUntil: 'domcontentloaded' });
    await seedStorage(page, entryFiles);

    await page.goto(`${origin}/`, { waitUntil: 'domcontentloaded' });
    await testId(page, 'home-start').waitFor({ state: 'visible' });

    // Real route: Más → Papelera.
    await testId(page, 'tab-more').click();
    await testId(page, 'more-bin').waitFor({ state: 'visible' });
    await capture(page, captureDir, `${target.key}-more`);
    await testId(page, 'more-bin').click();
    await testId(page, 'bin-screen').waitFor({ state: 'visible' });
    await testId(page, 'bin-screen').getByRole('heading', { name: 'Papelera', exact: true }).waitFor({ state: 'visible' });

    await waitForRowCount(page, 3);
    await waitForRowWithText(page, MATERIAL_NAMES.archivedRosa);
    await waitForRowWithText(page, MATERIAL_NAMES.archivedEucalipto);
    await waitForRowWithText(page, MATERIAL_NAMES.archivedAleli);
    const initialKinds = await testId(page, 'bin-row').evaluateAll((rows) => rows.map((row) => row.getAttribute('data-kind')));
    assert.deepEqual(initialKinds, ['material', 'material', 'material'], 'archived supplies should be read as material rows');
    assert.equal(await testId(page, 'bin-empty').count(), 0, 'bin should not show an empty state with archived supplies');
    await assertNoHorizontalOverflow(page, `${target.key} bin list`);
    await capture(page, captureDir, `${target.key}-bin-list`);
    await capture(page, captureDir, `${target.key}-bin-list-zoom200`, { zoom: true });

    // Filters: Insumos lists all three; filters without records show their specific empty text.
    await clickFilter(page, 'Insumos');
    await waitForRowCount(page, 3);
    await capture(page, captureDir, `${target.key}-bin-filter-insumos`);

    await clickFilter(page, 'Clientes');
    await waitForRowCount(page, 0);
    await assertEmptyText(page, 'No hay clientes en la papelera.');
    await capture(page, captureDir, `${target.key}-bin-empty-clientes`);

    await clickFilter(page, 'Ramos');
    await waitForRowCount(page, 0);
    await assertEmptyText(page, 'No hay ramos en la papelera.');

    await clickFilter(page, 'Pedidos');
    await waitForRowCount(page, 0);
    await assertEmptyText(page, 'No hay pedidos cancelados.');
    await capture(page, captureDir, `${target.key}-bin-empty-pedidos`);

    await clickFilter(page, 'Todo');
    await waitForRowCount(page, 3);

    // Search: lowercase, accent-insensitive and empty results.
    const search = testId(page, 'bin-search');
    await search.waitFor({ state: 'visible' });

    await search.fill('eucalipto');
    await waitForRowCount(page, 1);
    await waitForRowWithText(page, MATERIAL_NAMES.archivedEucalipto);
    await capture(page, captureDir, `${target.key}-bin-search`);

    await search.fill('aleli');
    await waitForRowCount(page, 1);
    await waitForRowWithText(page, MATERIAL_NAMES.archivedAleli);
    await capture(page, captureDir, `${target.key}-bin-search-accent`);

    await search.fill('sin-coincidencia-555');
    await waitForRowCount(page, 0);
    await assertEmptyText(page, 'Sin resultados para esa búsqueda.');
    await capture(page, captureDir, `${target.key}-bin-search-empty`);

    await search.fill('');
    await waitForRowCount(page, 3);

    // Local duplicate: an active supply with the same name refuses before queueing or writing.
    const duplicateRow = binRow(page, MATERIAL_NAMES.archivedAleli);
    await duplicateRow.waitFor({ state: 'visible' });
    assert.equal(await duplicateRow.count(), 1, 'duplicate archived supply should have one row');
    const pushesBeforeDuplicate = pushRequests.length;
    const pendingBeforeDuplicate = await readPendingCount(page, entryFiles);
    await duplicateRow.getByTestId('bin-restore').click();
    const duplicateText =
      `Ya hay otra ficha igual: ${MATERIAL_NAMES.archivedAleli}. La copia sigue en la papelera.`;
    const alert = testId(page, 'bin-alert');
    await alert.waitFor({ state: 'visible' });
    assert.equal(
      normalizedText(await alert.innerText()),
      duplicateText,
      'local duplicate refusal text should name the active copy',
    );
    const alertRegion = testId(page, 'bin-screen').getByRole('alert');
    assert.equal(await alertRegion.count(), 1, 'duplicate refusal should use the accessible alert region');
    assert.equal(
      normalizedText(await alertRegion.innerText()),
      duplicateText,
      'accessible alert should expose the duplicate refusal text with the name',
    );
    await page.waitForFunction((expected) => {
      const region = document.querySelector('[data-testid="bin-screen"] [role="alert"]');
      return !!region &&
        document.activeElement === region &&
        String(region.textContent ?? '').replace(/\s+/g, ' ').trim() === expected;
    }, duplicateText);
    await waitForRowWithText(page, MATERIAL_NAMES.archivedAleli);
    assert.equal(pushRequests.length, pushesBeforeDuplicate, 'local duplicate check should not write or push');
    assert.equal(
      await readPendingCount(page, entryFiles),
      pendingBeforeDuplicate,
      'local duplicate check should not add an outbox operation',
    );
    await capture(page, captureDir, `${target.key}-bin-duplicate`);

    // Pending restore: push is intercepted/stopped, so the outbox op stays pending and the row is disabled.
    const pendingRow = binRow(page, MATERIAL_NAMES.archivedEucalipto);
    await pendingRow.waitFor({ state: 'visible' });
    assert.equal(await pendingRow.count(), 1, 'supply to recover should have one row');
    await pendingRow.getByTestId('bin-restore').click();

    const pendingText =
      `Recuperación pendiente: ${MATERIAL_NAMES.archivedEucalipto}. Te avisaremos cuando quede guardada.`;
    const status = testId(page, 'bin-status');
    await status.waitFor({ state: 'visible' });
    assert.equal(
      normalizedText(await status.innerText()),
      pendingText,
      'pending restore status text',
    );
    const statusRegion = testId(page, 'bin-screen').getByRole('status');
    assert.equal(await statusRegion.count(), 1, 'pending restore should use one accessible status region');
    assert.equal(
      await statusRegion.getAttribute('aria-live'),
      'polite',
      'pending status region should be a polite live region',
    );
    assert.equal(
      await statusRegion.getAttribute('aria-busy'),
      null,
      'pending status region should announce without aria-busy',
    );
    assert.equal(
      normalizedText(await statusRegion.innerText()),
      pendingText,
      'accessible status region should expose the pending notice',
    );
    assert.doesNotMatch(
      normalizedText(await statusRegion.innerText()),
      /\bRecuperado\b/i,
      'pending restore must not be announced as recovered',
    );

    const pendingButton = binRow(page, MATERIAL_NAMES.archivedEucalipto).getByTestId('bin-restore');
    await page.waitForFunction((name) => {
      const row = Array.from(document.querySelectorAll('[data-testid="bin-row"]'))
        .find((candidate) => (candidate.textContent ?? '').includes(name));
      const button = row?.querySelector('[data-testid="bin-restore"]');
      return !!button &&
        button.disabled &&
        button.getAttribute('aria-busy') === 'true' &&
        button.getAttribute('aria-label') === `Recuperando ${name}`;
    }, MATERIAL_NAMES.archivedEucalipto);
    assert.equal(await pendingButton.isDisabled(), true, 'pending restore button should be really disabled');
    assert.equal(await pendingButton.getAttribute('aria-busy'), 'true', 'pending restore button should be busy');
    assert.equal(
      await pendingButton.getAttribute('aria-label'),
      `Recuperando ${MATERIAL_NAMES.archivedEucalipto}`,
      'pending restore button should keep its accessible label',
    );
    assert.match(normalizedText(await pendingButton.innerText()), /^Recuperando/);

    assert.ok(
      await waitForApiCall(apiLog, '/api/v1/push'),
      'pending restore should have attempted the intercepted /api/v1/push',
    );
    const pendingCount = await readPendingCount(page, entryFiles);
    assert.ok(pendingCount >= 1, 'expected at least one pending outbox operation');
    await waitForRowWithText(page, MATERIAL_NAMES.archivedEucalipto);
    assert.equal(await testId(page, 'bin-alert').count(), 0, 'pending restore should not show an error alert');
    assert.equal(
      normalizedText(await testId(page, 'bin-screen').locator('[role="alert"]').innerText()),
      '',
      'pending restore should not put text in the alert region',
    );
    await assertNoHorizontalOverflow(page, `${target.key} bin pending`);
    await capture(page, captureDir, `${target.key}-bin-pending`);
    await capture(page, captureDir, `${target.key}-bin-pending-zoom200`, { zoom: true });

    // After restoring the 200% font size the pending state must still be there, with no false success.
    await status.waitFor({ state: 'visible' });
    assert.equal(
      normalizedText(await status.innerText()),
      pendingText,
      'pending restore should still be pending after the zoom capture',
    );
    assert.equal(
      await pendingButton.isDisabled(),
      true,
      'pending restore button should remain disabled after the zoom capture',
    );
    assert.ok(
      (await readPendingCount(page, entryFiles)) >= 1,
      'pending outbox operation should remain queued after the zoom capture',
    );
    assert.equal(
      await testId(page, 'bin-alert').count(),
      0,
      'pending restore should not turn into an error or success alert',
    );

    assert.equal(pageErrors.length, 0, `page errors occurred: ${pageErrors.join(' | ')}`);
    assert.equal(consoleErrors.length, 0, `unexpected console errors: ${consoleErrors.join(' | ')}`);
    // Any non-loopback request was aborted before leaving the browser; record this for diagnostics only.
    if (blockedOrigins.length > 0) {
      assert.fail(`external requests were attempted and blocked: ${blockedOrigins.join(', ')}`);
    }
  } catch (error) {
    if (page && captureDir) {
      try {
        await capture(page, captureDir, `${target.key}-failure`);
      } catch {
        // Keep the original failure.
      }
    }
    throw error;
  } finally {
    if (context) await context.close().catch(() => undefined);
    if (browser) await browser.close().catch(() => undefined);
  }
}

async function main() {
  const playwrightModulePath = process.env.MACA_PLAYWRIGHT_MODULE;
  const entryDist = process.env.MACA_ENTRY_DIST;

  assert.ok(playwrightModulePath, 'MACA_PLAYWRIGHT_MODULE is required');
  assert.ok(entryDist, 'MACA_ENTRY_DIST is required');

  const playwrightImport = playwrightModulePath.startsWith('file:')
    ? playwrightModulePath
    : pathToFileURL(resolve(playwrightModulePath)).href;

  const playwrightModule = await import(playwrightImport);
  const playwright = playwrightModule.chromium
    ? playwrightModule
    : playwrightModule.default;

  assert.ok(playwright && playwright.webkit && playwright.chromium, 'Playwright browsers are unavailable');

  const targets = selectTargets(playwright);
  const { chunks, entryFiles } = await buildStorageChunks();

  const captureDir = process.env.MACA_CAPTURE_DIR
    ? resolve(process.env.MACA_CAPTURE_DIR)
    : null;

  if (captureDir) {
    await mkdir(captureDir, { recursive: true });
  }

  let serverHandle;
  try {
    serverHandle = await serveRouteFixture(resolve(entryDist));
    const origin = await resolveLocalOrigin(serverHandle);

    for (const target of targets) {
      await runTarget({
        playwright,
        target,
        origin,
        chunks,
        entryFiles,
        captureDir,
      });
    }
  } finally {
    await closeLocalHandle(serverHandle);
  }
}

await main();
