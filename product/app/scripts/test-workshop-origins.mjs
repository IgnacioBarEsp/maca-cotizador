// Run locally: MACA_WORKSHOP_ORIGINS=1 [MACA_PLAYWRIGHT_MODULE=<path>] [MACA_EDGE_BINARY=<path>] node --test app/scripts/test-workshop-origins.mjs
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

const ENABLED = process.env.MACA_WORKSHOP_ORIGINS === '1';
const RING = 'same-ring';
const DB_NAME = 'same-db';
const RECORD_ID = 'same-record';
const PHOTO_ID = 'same-photo';
const DEVICE_A = '11111111-2222-4333-8444-555555555555';
const DEVICE_B = '66666666-7777-4888-9999-000000000000';

const FIELDS_A = { folio: 'SYNTH-A-0001' };
const FIELDS_B = { folio: 'SYNTH-B-0002' };
const RECORD_A = { entity: 'order', id: RECORD_ID, deleted: false, fields: FIELDS_A };
const RECORD_B = { entity: 'order', id: RECORD_ID, deleted: false, fields: FIELDS_B };
const OP_A = { opId: 'same-op', deviceId: DEVICE_A, entity: 'order', entityId: RECORD_ID, kind: 'create', fields: FIELDS_A, protocolVersion: 1 };
const OP_B = { opId: 'same-op', deviceId: DEVICE_B, entity: 'order', entityId: RECORD_ID, kind: 'create', fields: FIELDS_B, protocolVersion: 1 };
const SESSION_A = 'synthetic-session-a';
const SESSION_B = 'synthetic-session-b';
const PHOTO_A = {
  type: 'image/jpeg',
  base64: '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD3+iiigD//2Q==',
};
const photoABytes = Buffer.from(PHOTO_A.base64, 'base64');
const photoBComment = Buffer.from('SYNTH-B', 'utf8');
const photoBSegment = Buffer.concat([Buffer.from([0xff, 0xfe, 0x00, photoBComment.length + 2]), photoBComment]);
const PHOTO_B = {
  type: 'image/jpeg',
  base64: Buffer.concat([photoABytes.subarray(0, 2), photoBSegment, photoABytes.subarray(2)]).toString('base64'),
};
const EMPTY_DATA = { session: null, records: [], pending: [], photo: null };

function savedState(fresh, session, record, op, photo) {
  return { fresh, session, records: [record], pending: [op], photo };
}

async function buildBundle() {
  const { build } = await import('vite');
  const appRoot = resolve(import.meta.dirname, '..');
  const entries = {
    store: resolve(appRoot, 'src/storage/indexeddb-store.ts'),
    crypto: resolve(appRoot, 'src/storage/web-crypto.ts'),
    images: resolve(appRoot, 'src/catalog/images.ts'),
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
      chunks.set(`/${item.fileName}`, item.code);
      if (item.isEntry && item.name in entries) entryFiles[item.name] = item.fileName;
    }
  }
  for (const key of Object.keys(entries)) assert.ok(entryFiles[key], `missing entry chunk: ${key}`);
  return { chunks, entryFiles };
}

function makeHtml(entryFiles) {
  const imports = ['store', 'crypto', 'images']
    .map((name) => `import * as ${name} from '/${entryFiles[name]}';`)
    .join('\n');
  return `<!doctype html>
<html>
<head><meta charset='utf-8'></head>
<body>
<script type='module'>
${imports}
window.__workshopModules = { store, crypto, images };
window.__workshopReady = true;
</script>
</body>
</html>`;
}

async function routeSynthetic(context, chunks, html) {
  const allowed = new Set(['https://a.invalid', 'https://b.invalid']);
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (!allowed.has(url.origin)) {
      await route.abort();
      return;
    }
    if (url.pathname === '/' || url.pathname === '/index.html') {
      await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html });
      return;
    }
    const code = chunks.get(url.pathname);
    if (code === undefined) {
      await route.abort();
      return;
    }
    await route.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: code });
  });
}

async function openPage(context, origin) {
  const page = await context.newPage();
  await page.goto(`${origin}/`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__workshopReady === true);
  return page;
}

async function writeState(page, session, record, op, photo) {
  return page.evaluate(async ({ ring, dbName, photoId, session, record, op, photo }) => {
    const { store: storeModule, crypto: cryptoModule, images: imageModule } = window.__workshopModules;
    const { codec, fresh } = await cryptoModule.openWithDeviceKey(ring);
    const store = await storeModule.IndexedDbRecordStore.open(dbName, indexedDB, codec);
    try {
      await store.saveLocalMutation(record, op, { session });
      await imageModule.keepImage(store, photoId, photo);
      return {
        fresh,
        session: await store.getMeta('session'),
        records: await store.listRecords(),
        pending: (await store.listPending()).map((entry) => entry.op),
        photo: await imageModule.readImage(store, photoId),
      };
    } finally {
      await store.close();
    }
  }, { ring: RING, dbName: DB_NAME, photoId: PHOTO_ID, session, record, op, photo });
}

async function readState(page) {
  return page.evaluate(async ({ ring, dbName, photoId }) => {
    const { store: storeModule, crypto: cryptoModule, images: imageModule } = window.__workshopModules;
    const { codec, fresh } = await cryptoModule.openWithDeviceKey(ring);
    const store = await storeModule.IndexedDbRecordStore.open(dbName, indexedDB, codec);
    try {
      return {
        fresh,
        session: (await store.getMeta('session')) ?? null,
        records: await store.listRecords(),
        pending: (await store.listPending()).map((entry) => entry.op),
        photo: await imageModule.readImage(store, photoId),
      };
    } finally {
      await store.close();
    }
  }, { ring: RING, dbName: DB_NAME, photoId: PHOTO_ID });
}

async function wipeStore(page) {
  return page.evaluate(async ({ ring, dbName }) => {
    const { store: storeModule, crypto: cryptoModule } = window.__workshopModules;
    const { codec } = await cryptoModule.openWithDeviceKey(ring);
    const store = await storeModule.IndexedDbRecordStore.open(dbName, indexedDB, codec);
    try {
      await store.wipe();
    } finally {
      await store.close();
    }
  }, { ring: RING, dbName: DB_NAME });
}

test('workshop origins isolate encrypted local data', {
  skip: ENABLED ? false : 'set MACA_WORKSHOP_ORIGINS=1 to run locally',
  timeout: 120_000,
}, async () => {
  const { chunks, entryFiles } = await buildBundle();
  const html = makeHtml(entryFiles);
  const playwrightModule = process.env.MACA_PLAYWRIGHT_MODULE;
  const playwright = await import(playwrightModule ? pathToFileURL(resolve(playwrightModule)).href : 'playwright');
  const chromium = playwright.chromium ?? playwright.default?.chromium;
  assert.ok(chromium, 'Playwright chromium is unavailable');

  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      executablePath: process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    });
    const context = await browser.newContext();
    try {
      await routeSynthetic(context, chunks, html);
      const pageA = await openPage(context, 'https://a.invalid');
      const pageB = await openPage(context, 'https://b.invalid');

      const aSaved = await writeState(pageA, SESSION_A, RECORD_A, OP_A, PHOTO_A);
      assert.deepEqual(aSaved, savedState(true, SESSION_A, RECORD_A, OP_A, PHOTO_A));

      const bEmpty = await readState(pageB);
      assert.deepEqual(bEmpty, { fresh: true, ...EMPTY_DATA });

      const bSaved = await writeState(pageB, SESSION_B, RECORD_B, OP_B, PHOTO_B);
      assert.deepEqual(bSaved, savedState(false, SESSION_B, RECORD_B, OP_B, PHOTO_B));

      await Promise.all([
        pageA.reload({ waitUntil: 'load' }),
        pageB.reload({ waitUntil: 'load' }),
      ]);
      await Promise.all([
        pageA.waitForFunction(() => window.__workshopReady === true),
        pageB.waitForFunction(() => window.__workshopReady === true),
      ]);

      assert.deepEqual(await readState(pageA), savedState(false, SESSION_A, RECORD_A, OP_A, PHOTO_A));
      assert.deepEqual(await readState(pageB), savedState(false, SESSION_B, RECORD_B, OP_B, PHOTO_B));

      await wipeStore(pageA);
      const aAfterWipe = await readState(pageA);
      assert.deepEqual({
        session: aAfterWipe.session,
        records: aAfterWipe.records,
        pending: aAfterWipe.pending,
        photo: aAfterWipe.photo,
      }, EMPTY_DATA);
      assert.deepEqual(await readState(pageB), savedState(false, SESSION_B, RECORD_B, OP_B, PHOTO_B));
    } finally {
      await context.close();
    }
  } finally {
    if (browser) await browser.close();
  }
});
