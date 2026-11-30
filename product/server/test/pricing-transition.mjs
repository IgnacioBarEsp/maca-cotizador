// Run from product/server with node --test test/pricing-transition.mjs.
// Uses the two real engines and Workers, and changes the Worker over one persisted local D1.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { readD1Migrations } from '@cloudflare/vitest-pool-workers';
import { build } from 'esbuild';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { convertV4MiniflareOptions, Miniflare } from 'miniflare';

const previous = 'cb76c4b68c248a83d4bb84a6179d682533735b37';
const uid = 'pricing-transition-fixture';
const server = resolve(import.meta.dirname, '..');
const repo = resolve(server, '../..');
const { IDBFactory } = createRequire(join(repo, 'product/app/package.json'))('fake-indexeddb');

async function bundles(root, output, tag) {
  const source = join(root, 'product/shared/src');
  const worker = join(output, tag + '-worker.mjs');
  const app = join(output, tag + '-app.mjs');
  const options = { bundle: true, format: 'esm', nodePaths: [join(server, 'node_modules')], platform: 'neutral' };
  await build({ ...options, entryPoints: [join(root, 'product/server/src/index.ts')], outfile: worker });
  await build({ ...options, stdin: { resolveDir: source, contents: [
    "export * from './protocol/index';", "export * from './domain/seed';",
    "export * from './domain/order';", "export * from './domain/quote';",
    "export * from '../../app/src/storage/indexeddb-store';",
  ].join('\n') }, outfile: app });
  return { worker, app: await import(pathToFileURL(app).href) };
}

test('D4/D8: corte y reversión con los dos binarios y capturas persistidas', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-pricing-transition-'));
  let runtime;
  try {
    const archive = join(folder, 'previous.tar');
    await writeFile(archive, execFileSync('git', ['archive', previous, 'product/shared', 'product/server', 'product/app/src/storage'], { cwd: repo }));
    execFileSync('tar', ['-xf', archive, '-C', folder]);
    const old = await bundles(folder, folder, 'v2');
    const current = await bundles(repo, folder, 'v3');

    const { publicKey, privateKey } = await generateKeyPair('RS256', { extractable: true });
    const kid = 'pricing-test-key';
    const jwk = { ...await exportJWK(publicKey), kid, alg: 'RS256' };
    const project = 'maca-producto-ficticio';
    const options = async (entry) => convertV4MiniflareOptions({
      name: 'pricing-test', script: await readFile(entry, 'utf8'), modules: true, compatibilityDate: '2026-08-01',
      d1Databases: { DB: 'test-d1' }, kvNamespaces: { KV: 'test-kv' },
      resourcePersistencePath: join(folder, 'persisted'),
      bindings: { FIREBASE_PROJECT_ID: project },
      outboundService: async (request) => request.url.startsWith('https://www.googleapis.com/')
        ? Response.json({ keys: [jwk] }) : new Response(null, { status: 503 }),
    });
    runtime = new Miniflare(await options(old.worker));
    let db = await runtime.getD1Database('DB');
    for (const migration of await readD1Migrations(join(folder, 'product/server/migrations'))) {
      await db.batch(migration.queries.map((query) => db.prepare(query)));
    }
    await db.prepare('INSERT INTO allowlist (uid) VALUES (?)').bind(uid).run();
    const now = Math.floor(Date.now() / 1000);
    const token = await new SignJWT({ auth_time: now, firebase: { sign_in_provider: 'password' } })
      .setProtectedHeader({ alg: 'RS256', kid }).setSubject(uid).setAudience(project)
      .setIssuer('https://securetoken.google.com/' + project).setIssuedAt(now).setExpirationTime(now + 600).sign(privateKey);
    const dispatch = (path, init) => runtime.dispatchFetch('https://pricing.test/api/v1/' + path, init);
    const response = await dispatch('link', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken: token }) });
    assert.equal(response.status, 200);
    const link = await response.json();
    const identity = { deviceId: link.deviceId, deviceCode: link.deviceCode };

    let dropAck = false;
    const observed = [];
    const transport = (api, wireVersion) => {
      const call = async (path, body) => {
        const res = await dispatch(path, {
          method: body ? 'POST' : 'GET',
          headers: { authorization: 'Device ' + link.credential, 'x-protocol-version': String(wireVersion), 'content-type': 'application/json' },
          body: body && JSON.stringify(body),
        });
        observed.push({ path, status: res.status, version: body?.protocolVersion ?? wireVersion });
        const payload = await res.json();
        if (dropAck && body && res.ok) {
          dropAck = false;
          throw new api.NetworkError();
        }
        return { status: res.status, body: payload };
      };
      return { push: (body) => call('push', body), pull: (cursor, epoch) => call('pull?cursor=' + cursor + '&epoch=' + epoch) };
    };

    const factory = new IDBFactory();
    const legacyStore = await old.app.IndexedDbRecordStore.open('persisted-captures', factory);
    let store = legacyStore;
    await store.setMeta({ epoch: link.epoch });
    const legacy = new old.app.SyncEngine(store, transport(old.app, 1), identity, () => crypto.randomUUID());
    assert.equal((await legacy.sync()).state, 'synced');
    const stamp = { createdBy: uid, createdAt: '2026-11-13T18:00:00Z' };
    const lines = [{ type: 'material', materialId: 'fixture', name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo',
      measure: 'unidad', qty: '1', packagePriceCents: 20000, unitsPerPackage: 1, seasonApplied: false, applyFactor: true }];
    const factors = JSON.parse(old.app.SEED_SETTINGS.factors);
    const numbers = old.app.storedNumbers(lines, factors, 52000);
    const quote = { ...stamp, entry: 'modelo', title: 'Ramo ficticio', clientId: 'cliente-ficticio',
      lines: JSON.stringify(lines), useSeasonPrices: false, costCents: numbers.costCents, references: JSON.stringify(numbers.references),
      finalPriceCents: 52000, effectiveFactor: numbers.effectiveFactor, status: 'borrador', shareImage: false };
    await legacy.create('quote', 'quote-fixture', quote);
    const sent = { status: 'enviada', sentAt: stamp.createdAt, validUntil: '2026-11-16' };
    const accepted = { status: 'aceptada', acceptedAt: stamp.createdAt };
    await legacy.update('quote', 'quote-fixture', sent);
    await legacy.update('quote', 'quote-fixture', accepted);
    assert.equal((await legacy.sync()).pushed, 3);

    const priceThatLostAck = await legacy.update('setting', 'global', { factors: old.app.SEED_SETTINGS.factors });
    dropAck = true;
    assert.equal((await legacy.sync()).state, 'offline');
    const pendingPrice = await legacy.update('setting', 'global', {
      factors: JSON.stringify(factors.map((factor) => factor.id === 'f80' ? { ...factor, multiplier: '1.65' } : factor)),
    });
    const order = await legacy.createOrder('order-fixture', {
      ...old.app.orderQuoteSnapshot({ ...quote, ...sent, ...accepted }), ...stamp, quoteId: 'quote-fixture',
      origin: 'propio', shippingCents: 0, totalCents: 52000, deliveryDate: '2026-11-29',
      modality: 'recoleccion', state: 'pendiente_anticipo', stateHistory: '[]',
    });
    const payment = await legacy.appendPayment('payment-fixture', { ...stamp, orderId: order.entityId,
      amountCents: 20000, method: 'efectivo', effectiveDate: '2026-11-13' });
    const outbox = async () => (await store.listPending()).map(({ op }) => op.opId);
    const expected = [priceThatLostAck.opId, pendingPrice.opId, order.opId, payment.opId];
    assert.deepEqual(await outbox(), expected);
    assert.ok(await db.prepare('SELECT op_id FROM applied_ops WHERE op_id = ?').bind(priceThatLostAck.opId).first());
    const readerStore = new old.app.MemoryRecordStore();
    await readerStore.setMeta({ epoch: link.epoch });
    const reader = new old.app.SyncEngine(readerStore, transport(old.app, 1), identity, () => crypto.randomUUID());
    assert.equal((await reader.sync()).state, 'synced');
    const priorCursor = Number(await readerStore.getMeta('cursor'));

    legacyStore.close();
    store = await current.app.IndexedDbRecordStore.open('persisted-captures', factory);
    const reopenedLegacy = await old.app.IndexedDbRecordStore.open('persisted-captures', factory);
    const oldAfterRestart = new old.app.SyncEngine(reopenedLegacy, transport(old.app, 1), identity, () => crypto.randomUUID());
    const updated = new current.app.SyncEngine(store, transport(current.app, 3), identity, () => crypto.randomUUID());
    assert.equal((await updated.sync()).state, 'update_required');
    assert.deepEqual(await outbox(), expected);
    await runtime.setOptions(await options(current.worker));
    db = await runtime.getD1Database('DB');
    const oldFiles = await readdir(join(folder, 'product/server/migrations'));
    for (const migration of await readD1Migrations(join(server, 'migrations'))) {
      if (!oldFiles.includes(migration.name)) await db.batch(migration.queries.map((query) => db.prepare(query)));
    }
    assert.equal((await oldAfterRestart.sync()).state, 'update_required');
    reopenedLegacy.close();
    assert.ok(observed.some((request) => request.path === 'push' && request.status === 426 && request.version === 2));
    assert.equal((await reader.sync()).state, 'update_required');
    assert.deepEqual(await outbox(), expected);
    const upgrade = await updated.sync();
    assert.deepEqual([upgrade.state, upgrade.pushed, upgrade.conflicts, upgrade.pending], ['synced', 1, 1, 2]);
    assert.deepEqual(await outbox(), [order.opId, payment.opId]);
    const orders = await updated.sync();
    assert.deepEqual([orders.state, orders.pushed, orders.pending], ['synced', 2, 0]);
    assert.equal((await store.listConflicts())[0]?.opId, pendingPrice.opId);
    assert.equal((await store.getRecord('payment', payment.entityId))?.fields.orderId, order.entityId);
    assert.equal((await store.getRecord('order', order.entityId))?.fields.quoteId, 'quote-fixture');

    // Restore a projected pair as a new revision so devices with an existing cursor receive it.
    const canonical = (await store.getRecord('setting', 'global')).fields;
    const full = { ...canonical, pricingMode: 'independent', factors: JSON.stringify(factors.map((factor) => ({
      ...factor, percent: factor.id.slice(1), isPromo: false,
    }))) };
    await updated.update('setting', 'global', { pricingMode: full.pricingMode, factors: full.factors });
    assert.equal((await updated.sync()).pushed, 1);
    const projection = { ...full, factors: JSON.stringify(factors) };
    delete projection.pricingMode;
    async function publish(fields) {
      await db.batch([
        db.prepare("INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES ('setting', 'global', 'update', 'restore-fixture', ?)").bind(stamp.createdAt),
        db.prepare("UPDATE records SET fields = ?, seq = (SELECT MAX(seq) FROM change_log), revision = revision + 1 WHERE entity = 'setting' AND id = 'global'").bind(JSON.stringify(fields)),
      ]);
    }
    const pendingV3 = await updated.update('setting', 'global', {
      pricingMode: 'independent', factors: JSON.stringify(JSON.parse(full.factors).map((row) =>
        row.id === 'f80' ? { ...row, multiplier: '1.55' } : row)),
    });
    await publish(projection);
    await runtime.setOptions(await options(old.worker));
    db = await runtime.getD1Database('DB');
    assert.equal((await reader.sync()).state, 'synced');
    assert.ok(Number(await readerStore.getMeta('cursor')) > priorCursor);
    assert.deepEqual((await readerStore.getRecord('setting', 'global')).fields, projection);
    assert.equal((await readerStore.getRecord('order', order.entityId))?.fields.quoteId, 'quote-fixture');
    assert.equal((await updated.sync()).state, 'update_required');
    assert.deepEqual(await outbox(), [pendingV3.opId]);
    const oldEdit = await reader.update('setting', 'global', { factors: JSON.stringify(factors.map((row) =>
      row.id === 'f80' ? { ...row, multiplier: '1.85' } : row)) });
    assert.equal((await reader.sync()).pushed, 1);
    assert.ok(await db.prepare('SELECT op_id FROM applied_ops WHERE op_id = ?').bind(oldEdit.opId).first());
    const legacyRows = JSON.parse((await readerStore.getRecord('setting', 'global')).fields.factors);
    const reconciled = { ...full, factors: JSON.stringify(JSON.parse(full.factors).map((row) => ({
      ...row, multiplier: legacyRows.find(({ id }) => id === row.id).multiplier,
    }))) };
    await publish(reconciled);
    await runtime.setOptions(await options(current.worker));
    const returned = await updated.sync();
    assert.equal(returned.state, 'synced');
    assert.equal(returned.conflicts, 1);
    assert.deepEqual((await store.getRecord('setting', 'global')).fields, reconciled);
    assert.deepEqual((await store.listConflicts()).map(({ opId }) => opId).sort(), [pendingPrice.opId, pendingV3.opId].sort());
    assert.deepEqual(await outbox(), []);
    store.close();
  } finally {
    await runtime?.dispose();
    await rm(folder, { recursive: true, force: true });
  }
});
