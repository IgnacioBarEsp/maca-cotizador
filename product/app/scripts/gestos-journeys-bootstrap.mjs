// Smoke del bootstrap E3 (#657): ConnectedQuote real montado + Worker real local + D1 real aislado + IDB cifrado real.
// No es un journey J1–J3 ni declara PASS de producto; prueba que el arnés montado arranca, crea material y ramo
// ficticios por la API real con ACK, los lee de IndexedDB y persiste tras recarga sin cotizaciones/pedidos/pagos.
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  buildBootstrapWeb,
  closeBrowserFast,
  launchEdge,
  loadPlaywright,
  openMountedEdge,
  readIdbRecordKeys,
  readIdbSummary,
  serveWeb,
  startWorkerLab,
} from './gestos-journeys-harness.mjs';

const BOOT_MATERIAL_ID = 'material-arranque-118';
const BOOT_SUPPLY_ID = 'insumo-arranque-118';
const BOOT_MODEL_ID = 'ramo-arranque-118';

test('Bootstrap E3: ConnectedQuote + Worker local + D1 real + IDB real, sin operaciones presembradas', { timeout: 300_000 }, async (t) => {
  const work = await mkdtemp(join(tmpdir(), 'maca-gestos-118-boot-'));
  const lab = await startWorkerLab();
  let server;
  let browser;
  try {
    const web = await buildBootstrapWeb(work);
    const mounted = await serveWeb(web);
    server = mounted.server;
    const playwright = await loadPlaywright();
    browser = await launchEdge(playwright);
    const edge = await openMountedEdge(lab, mounted.origin, { playwright, browser });
    const { page } = edge;
    const status = page.getByTestId('gestos-boot-status');
    await status.waitFor({ state: 'attached' });
    await page.waitForFunction(() => {
      const node = document.querySelector('[data-testid="gestos-boot-status"]');
      return node?.getAttribute('data-ready') === 'true' || Boolean(node?.getAttribute('data-error'));
    }, undefined, { timeout: 30_000 });
    const attrs = async () => Object.fromEntries(await status.evaluate((node) => Array.from(node.attributes).map((a) => [a.name, a.value])));
    const first = await attrs();
    assert.equal(first['data-error'], '', first['data-error']);
    assert.equal(first['data-seeded'], 'true');
    assert.equal(first['data-ready'], 'true');
    assert.equal(first['data-phase'], 'lista');
    assert.equal(first['data-ui'], 'connected-quote');
    assert.ok(first['data-linked'], 'la sesión debe venir del dispositivo sintético vinculado');
    assert.equal(first['data-idb'], 'maca');
    assert.equal(first['data-wrote'], 'true');
    assert.equal(first['data-boot-material'], BOOT_MATERIAL_ID);
    assert.equal(first['data-boot-supply'], BOOT_SUPPLY_ID);
    assert.equal(first['data-boot-model'], BOOT_MODEL_ID);
    assert.ok(first['data-boot-material-name']);
    assert.ok(first['data-boot-supply-name']);
    assert.ok(first['data-boot-model-name']);
    assert.ok(Number(first['data-materials']) >= 2, 'el catálogo montado debe leer el material y el insumo ficticios');
    assert.ok(Number(first['data-models']) >= 1, 'el catálogo montado debe leer el ramo ficticio');
    assert.equal(first['data-pending'], '0');
    assert.equal(first['data-orders'], '0');
    assert.equal(first['data-quotes'], '0');

    // Selectores reales del shell montado (ConnectedQuote117): cabecera, contenido y dock.
    await page.getByTestId('workshop-frame').waitFor({ state: 'visible' });
    await page.getByTestId('workshop-header').waitFor({ state: 'visible' });
    await page.getByTestId('workshop-content').waitFor({ state: 'visible' });
    const nav = page.getByTestId('workshop-nav');
    if (await nav.count()) await nav.first().waitFor({ state: 'visible' });
    if (await page.getByTestId('tab-home').count()) await page.getByTestId('tab-home').waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.querySelector('[data-testid="gestos-boot-status"]')?.getAttribute('data-sync') === 'synced', undefined, { timeout: 30_000 });

    const dbName = first['data-idb'];
    const d1Bootstrap = async () => ({
      rows: (await lab.db.prepare(
        "SELECT entity, id, revision, deleted_at FROM records WHERE id IN (?, ?, ?) ORDER BY entity, id",
      ).bind(BOOT_MATERIAL_ID, BOOT_SUPPLY_ID, BOOT_MODEL_ID).all()).results,
      ops: (await lab.db.prepare(
        "SELECT COUNT(*) AS n FROM applied_ops WHERE entity IN ('material', 'model')",
      ).first()).n,
      forbidden: (await lab.db.prepare(
        "SELECT COUNT(*) AS n FROM records WHERE entity IN ('quote', 'order', 'payment', 'redemption')",
      ).first()).n,
    });
    const beforeD1 = await d1Bootstrap();
    assert.equal(beforeD1.rows.length, 3, 'D1 debe tener material, insumo y ramo ficticios creados por la API real');
    assert.deepEqual(
      beforeD1.rows.map((row) => row.id).sort(),
      [BOOT_MATERIAL_ID, BOOT_SUPPLY_ID, BOOT_MODEL_ID].sort(),
    );
    for (const row of beforeD1.rows) {
      assert.ok(Number(row.revision) >= 1, `${row.id}: ACK de revisión`);
      assert.equal(row.deleted_at, null);
    }
    assert.ok(beforeD1.ops >= 3, 'aplicado por /api/v1/push con ACK');
    assert.equal(beforeD1.forbidden, 0, 'el bootstrap no presiembra cotizaciones, pedidos, pagos ni canjes');
    const beforeIdb = await readIdbSummary(page, dbName);
    assert.ok(beforeIdb.stores.includes('records'));
    assert.ok(beforeIdb.stores.includes('outbox'));
    assert.ok(beforeIdb.stores.includes('meta'));
    assert.ok(beforeIdb.counts.records >= 2);
    assert.equal(beforeIdb.counts.outbox, 0);
    const beforeKeys = await readIdbRecordKeys(page, dbName);
    assert.ok(beforeKeys.includes(`material:${BOOT_MATERIAL_ID}`));
    assert.ok(beforeKeys.includes(`material:${BOOT_SUPPLY_ID}`));
    assert.ok(beforeKeys.includes(`model:${BOOT_MODEL_ID}`));

    await t.test('recarga: lee material/ramo de IDB y no duplica escritura ni sesión', async () => {
      await page.reload();
      await page.waitForFunction(() => document.querySelector('[data-testid="gestos-boot-status"]')?.getAttribute('data-ready') === 'true', undefined, { timeout: 30_000 });
      await page.waitForFunction(() => document.querySelector('[data-testid="gestos-boot-status"]')?.getAttribute('data-sync') === 'synced', undefined, { timeout: 30_000 });
      const second = await attrs();
      assert.equal(second['data-error'], '');
      assert.equal(second['data-wrote'], 'false');
      assert.equal(second['data-ready'], 'true');
      assert.equal(second['data-ui'], 'connected-quote');
      assert.equal(second['data-boot-material'], BOOT_MATERIAL_ID);
      assert.equal(second['data-boot-supply'], BOOT_SUPPLY_ID);
      assert.equal(second['data-boot-model'], BOOT_MODEL_ID);
      assert.ok(Number(second['data-materials']) >= 2);
      assert.ok(Number(second['data-models']) >= 1);
      assert.equal(second['data-pending'], '0');
      assert.equal(second['data-orders'], '0');
      assert.equal(second['data-quotes'], '0');
      await page.getByTestId('workshop-frame').waitFor({ state: 'visible' });
      const afterD1 = await d1Bootstrap();
      assert.deepEqual(afterD1, beforeD1);
      const afterIdb = await readIdbSummary(page, dbName);
      assert.equal(afterIdb.counts.records, beforeIdb.counts.records);
      assert.equal(afterIdb.counts.outbox, 0);
      assert.deepEqual(await readIdbRecordKeys(page, dbName), beforeKeys);
      assert.deepEqual(edge.errors, []);
    });
  } finally {
    await closeBrowserFast(browser);
    server?.closeAllConnections?.();
    server?.close();
    await Promise.race([
      lab.dispose().catch(() => undefined),
      new Promise((resolve) => setTimeout(resolve, 15_000)),
    ]);
    await rm(work, { recursive: true, force: true }).catch(() => undefined);
  }
});
