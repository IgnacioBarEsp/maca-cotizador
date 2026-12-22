// Prueba browser real (#657): Agenda de hoy de Inicio con un pedido creado por la UI sobre
// ConnectedQuote117 real + Worker local + D1 real + IDB real. Sin presembrar pedidos ni inyectar filas.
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
  serveWeb,
  startWorkerLab,
  waitBootSynced,
} from './gestos-journeys-harness.mjs';

function parseFields(raw) {
  if (raw && typeof raw === 'object') return raw;
  if (typeof raw !== 'string') return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

async function d1All(lab, sql, ...params) {
  const statement = lab.db.prepare(sql);
  const result = params.length ? await statement.bind(...params).all() : await statement.all();
  return Array.isArray(result?.results) ? result.results : [];
}

async function d1Record(lab, entity, id) {
  const rows = await d1All(lab, 'SELECT id, entity, revision, fields, deleted_at FROM records WHERE entity = ? AND id = ?', entity, id);
  const row = rows[0];
  assert.ok(row, `D1 no tiene ${entity}:${id}.`);
  assert.equal(row.deleted_at, null, `D1 marcó como borrado ${entity}:${id}.`);
  return { id: row.id, entity: row.entity, revision: Number(row.revision), fields: parseFields(row.fields) };
}

async function d1Records(lab, entity) {
  const rows = await d1All(lab, 'SELECT id, entity, revision, fields, deleted_at FROM records WHERE entity = ? AND deleted_at IS NULL ORDER BY seq', entity);
  return rows.map((row) => ({ id: row.id, entity: row.entity, revision: Number(row.revision), fields: parseFields(row.fields) }));
}

async function waitForD1(check, label, timeout = 30000) {
  const deadline = Date.now() + timeout;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      const value = await check();
      if (value) return value;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`D1 no reflejó ${label} a tiempo${lastError ? `: ${lastError.message}` : '.'}`);
}

function shopToday() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const get = (type) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

async function clickTestId(page, testId, timeout = 30000) {
  const locator = page.getByTestId(testId).first();
  await locator.waitFor({ state: 'visible', timeout });
  await locator.click();
}

async function waitSynced(page) {
  await page.waitForFunction(() => {
    const node = document.querySelector('[data-testid="gestos-boot-status"]');
    return node?.getAttribute('data-sync') === 'synced' && node?.getAttribute('data-pending') === '0';
  }, undefined, { timeout: 45000 });
}

async function swipe(page, locator, dx) {
  const box = await locator.boundingBox();
  assert.ok(box, 'fila visible con caja');
  const y = box.y + box.height / 2;
  const startX = dx < 0 ? box.x + box.width - 18 : box.x + 18;
  await page.mouse.move(startX, y);
  await page.mouse.down();
  await page.mouse.move(startX + dx, y, { steps: 8 });
  await page.mouse.up();
}

async function paymentSnapshot(lab, orderId) {
  const payments = (await d1Records(lab, 'payment')).filter((row) => row.fields.orderId === orderId);
  return JSON.stringify(payments.map((row) => ({ id: row.id, revision: row.revision, fields: row.fields })).sort((a, b) => a.id.localeCompare(b.id)));
}

test('Inicio · Agenda de hoy real desde ConnectedQuote + Worker/D1: pedido creado por UI, gestos, intents y Deshacer CAS', { timeout: 300_000 }, async (t) => {
  const work = await mkdtemp(join(tmpdir(), 'maca-gestos-118-inicio-pedidos-'));
  const lab = await startWorkerLab();
  let server;
  let browser;
  try {
    const web = await buildBootstrapWeb(work);
    const mounted = await serveWeb(web);
    server = mounted.server;
    const playwright = await loadPlaywright();
    browser = await launchEdge(playwright);
    const edge = await openMountedEdge(lab, mounted.origin, { playwright, browser, timeout: 30_000, viewport: { width: 1280, height: 900 } });
    const { page } = edge;
    await waitBootSynced(page, 45_000);
    await page.getByTestId('workshop-frame').waitFor({ state: 'visible', timeout: 30_000 });
    await page.getByTestId('home-body').waitFor({ state: 'visible', timeout: 30_000 });

    const orderRow = (id) => page.locator(`[data-gestos-inicio-fila="order"][data-gestos-inicio-id="${id}"]`);
    const menu = () => page.locator('.maca-g118-menu[role=menu]');
    let orderId = '';
    let folio = '';
    let today = '';

    await t.test('bootstrap sin pedidos: Inicio no inventa filas en Agenda de hoy', async () => {
      const before = await d1Records(lab, 'order');
      assert.equal(before.length, 0, 'El bootstrap no debe presembrar pedidos.');
      assert.equal(await page.locator('[data-gestos-inicio-fila="order"]').count(), 0, 'Inicio no muestra filas inyectadas.');
      const agenda = page.getByTestId('home-agenda');
      await agenda.waitFor({ state: 'visible', timeout: 20_000 });
      assert.match(await agenda.innerText(), /Todo listo por hoy/);
    });

    await t.test('crear cotización, aceptar y apartar para hoy por la UI real (Worker/D1)', async () => {
      await clickTestId(page, 'home-catalog-mode');
      await page.getByTestId('catalog-title').waitFor({ state: 'visible', timeout: 20_000 });
      await page.getByTestId('home-card-0').first().click();
      await page.getByTestId('editor-body').waitFor({ state: 'visible', timeout: 20_000 });
      await page.getByTestId('editor-total').waitFor({ state: 'visible', timeout: 15_000 });

      await clickTestId(page, 'editor-preview');
      const review = page.getByTestId('review-dialog');
      await review.waitFor({ state: 'visible', timeout: 30_000 });
      await page.getByTestId('review-ready').waitFor({ state: 'visible', timeout: 30_000 });
      await clickTestId(page, 'review-confirm');
      await page.getByTestId('review-undo').waitFor({ state: 'visible', timeout: 20_000 });
      await clickTestId(page, 'review-close');
      await review.waitFor({ state: 'detached', timeout: 20_000 });
      await page.getByTestId('draft-search').waitFor({ state: 'visible', timeout: 30_000 });
      await waitSynced(page);

      const quote = await waitForD1(async () => {
        const rows = await d1Records(lab, 'quote');
        return rows.length === 1 ? rows[0] : null;
      }, 'cotización enviada');
      const sentRow = page.getByTestId(`draft-row-${quote.id}`);
      await sentRow.waitFor({ state: 'visible', timeout: 20_000 });
      await sentRow.click();
      await page.getByTestId('answer-page').waitFor({ state: 'visible', timeout: 20_000 });
      await clickTestId(page, 'answer-accept');
      await page.getByTestId('book-page').waitFor({ state: 'visible', timeout: 25_000 });
      await page.getByTestId('book-confirm').waitFor({ state: 'visible', timeout: 20_000 });

      await clickTestId(page, 'book-client-open');
      const clientDialog = page.getByTestId('book-client-dialog');
      await clientDialog.waitFor({ state: 'visible', timeout: 15_000 });
      await clientDialog.getByRole('button', { name: 'Nueva', exact: true }).click();
      await page.locator('#b118-new-name').fill('Clienta Ficticia Inicio 118');
      const phone = page.locator('#b118-new-phone');
      if (await phone.count() > 0) await phone.fill('5500000118');
      await clickTestId(page, 'book-new-client-save');
      await clientDialog.waitFor({ state: 'detached', timeout: 20_000 });

      today = shopToday();
      await clickTestId(page, 'book-row-when');
      const whenSheet = page.getByTestId('book-sheet-when');
      await whenSheet.waitFor({ state: 'visible', timeout: 15_000 });
      await page.locator('[id="b.day"]').fill(today);
      await page.waitForFunction((day) => document.querySelector('[id="b.day"]')?.value === day, today, { timeout: 10_000 });
      await clickTestId(page, 'book-when-done');
      await whenSheet.waitFor({ state: 'detached', timeout: 15_000 });

      await clickTestId(page, 'book-row-pay');
      const paySheet = page.getByTestId('book-sheet-pay');
      await paySheet.waitFor({ state: 'visible', timeout: 15_000 });
      await paySheet.getByRole('group', { name: 'Pago inicial' }).getByRole('button', { name: /^Anticipo/i }).first().click();
      await page.waitForFunction(() => {
        const input = document.querySelector('[id="b.amt"]');
        return input && Number(String(input.value).replace(',', '.')) > 0;
      }, undefined, { timeout: 10_000 });
      await page.locator('[id="b.method"]').selectOption('efectivo');
      const reasonField = paySheet.locator('[id="b.reason"]');
      if (await reasonField.isVisible().catch(() => false)) {
        await reasonField.fill('Pedido de hoy para prueba ficticia de Inicio.');
      }
      await clickTestId(page, 'book-pay-done');
      await paySheet.waitFor({ state: 'detached', timeout: 15_000 });

      await clickTestId(page, 'book-confirm');
      await page.getByTestId('order-detail').waitFor({ state: 'visible', timeout: 30_000 });
      await waitSynced(page);

      const order = await waitForD1(async () => {
        const rows = await d1Records(lab, 'order');
        return rows.length === 1 ? rows[0] : null;
      }, 'pedido apartado');
      orderId = order.id;
      folio = String(order.fields.folio ?? '');
      assert.equal(order.fields.deliveryDate, today, 'El pedido debe ser de hoy (fecha del taller).');
      assert.equal(order.fields.state, 'confirmado', 'Con anticipo debe nacer confirmado.');
      assert.ok(folio.length > 0, 'El pedido debe tener folio canónico.');
      assert.ok((await d1Records(lab, 'payment')).some((row) => row.fields.orderId === orderId), 'El anticipo debe existir en D1.');
    });
    // Fail-fast: sin pedido real creado por la UI no tiene sentido encadenar 8 esperas de Inicio.
    if (!orderId) throw new Error('Apartar no creó el pedido de hoy; se aborta el suite antes de las pruebas de Inicio.');

    await t.test('Inicio lee la Agenda de hoy real: fila exacta con el id del pedido y sin inyectar', async () => {
      await clickTestId(page, 'tab-home');
      await page.getByTestId('home-body').waitFor({ state: 'visible', timeout: 20_000 });
      const row = orderRow(orderId);
      await row.waitFor({ state: 'visible', timeout: 25_000 });
      await page.waitForFunction((id) => document.querySelector(`[data-gestos-inicio-id="${id}"]`)?.getAttribute('aria-keyshortcuts') === 'Shift+F10', orderId, { timeout: 10_000 });
      assert.equal(await page.locator('[data-gestos-inicio-fila="order"]').count(), 1, 'Solo debe aparecer el pedido real de hoy.');
      const text = await page.getByTestId('home-agenda').innerText();
      assert.ok(text.includes('Clienta Ficticia Inicio 118'), `La fila debe mostrar la clienta real: ${text.replace(/\s+/g, ' ')}`);
      assert.ok(text.includes('Confirmado'), 'La fila debe mostrar la etapa real.');
      assert.ok(/\$6[.,]24/.test(text), 'La fila debe mostrar el saldo real del pedido.');
      assert.ok(await page.getByTestId('home-quotes-all').isVisible(), 'Inicio conserva sus accesos existentes.');
    });

    await t.test('deslizar a la derecha en Inicio NO avanza ni abre el pedido', async () => {
      const before = await d1Record(lab, 'order', orderId);
      await swipe(page, orderRow(orderId), 240);
      await page.waitForTimeout(400);
      assert.equal(await page.getByTestId('order-detail').count(), 0, 'Inicio no abre detalle con deslizamiento derecho.');
      const after = await d1Record(lab, 'order', orderId);
      assert.equal(after.fields.state, 'confirmado', 'El deslizamiento derecho no cambia el estado.');
      assert.deepEqual(parseFields(after.fields.stateHistory), parseFields(before.fields.stateHistory), 'No agrega historial.');
    });

    await t.test('menú real: Anotar pago abre la hoja exacta sin ejecutar ni cancelar', async () => {
      await orderRow(orderId).click({ button: 'right' });
      await menu().waitFor({ state: 'visible', timeout: 10_000 });
      assert.equal(await menu().locator('h2').textContent(), `Pedido ${folio}`);
      for (const label of ['Empezar a preparar', 'Anotar pago', 'Cambiar la entrega', 'Ver la receta', 'Ver el comprobante', 'Copiar folio', 'Cancelar pedido']) {
        await menu().getByRole('menuitem', { name: label, exact: true }).waitFor();
      }
      await menu().getByRole('menuitem', { name: 'Anotar pago', exact: true }).click();
      const detail = page.getByTestId('order-detail');
      await detail.waitFor({ state: 'visible', timeout: 20_000 });
      assert.ok((await detail.innerText()).includes(folio), 'El detalle debe ser el del pedido exacto.');
      await page.getByTestId('order-amount').waitFor({ state: 'visible', timeout: 10_000 });
      const openDialog = page.locator('dialog.pay117[open]');
      await openDialog.waitFor({ state: 'visible', timeout: 10_000 });
      assert.match(await openDialog.innerText(), /Anotar pago/);
      assert.equal((await d1Record(lab, 'order', orderId)).fields.state, 'confirmado', 'Abrir la hoja no escribe.');
      await openDialog.getByRole('button', { name: 'Cerrar', exact: true }).click();
      await openDialog.waitFor({ state: 'detached', timeout: 10_000 });
      await clickTestId(page, 'tab-home');
      await page.getByTestId('home-body').waitFor({ state: 'visible', timeout: 20_000 });
      await orderRow(orderId).waitFor({ state: 'visible', timeout: 20_000 });
    });

    await t.test('intents declarativos: Cancelar pedido abre la confirmación existente y no cancela solo', async () => {
      await orderRow(orderId).click({ button: 'right' });
      await menu().waitFor({ state: 'visible', timeout: 10_000 });
      await menu().getByRole('menuitem', { name: 'Cancelar pedido', exact: true }).click();
      await page.getByTestId('order-detail').waitFor({ state: 'visible', timeout: 20_000 });
      const openDialog = page.locator('dialog.pay117[open]');
      await openDialog.waitFor({ state: 'visible', timeout: 10_000 });
      assert.match(await openDialog.innerText(), /Cancelar pedido/);
      assert.equal((await d1Record(lab, 'order', orderId)).fields.state, 'confirmado', 'Cancelar pedido no se ejecuta en silencio.');
      await openDialog.getByRole('button', { name: 'Cerrar', exact: true }).click();
      await openDialog.waitFor({ state: 'detached', timeout: 10_000 });
      await clickTestId(page, 'tab-home');
      await page.getByTestId('home-body').waitFor({ state: 'visible', timeout: 20_000 });
      await orderRow(orderId).waitFor({ state: 'visible', timeout: 20_000 });
    });

    await t.test('intents declarativos: Ver el comprobante abre el comprobante del pedido exacto', async () => {
      await orderRow(orderId).click({ button: 'right' });
      await menu().waitFor({ state: 'visible', timeout: 10_000 });
      await menu().getByRole('menuitem', { name: 'Ver el comprobante', exact: true }).click();
      await page.getByTestId('order-detail').waitFor({ state: 'visible', timeout: 20_000 });
      await page.getByTestId('order-paper').waitFor({ state: 'visible', timeout: 15_000 });
      assert.ok((await page.getByTestId('order-paper').innerText()).includes(folio), 'El comprobante debe ser el del pedido exacto.');
      await clickTestId(page, 'receipt-close');
      await page.getByTestId('order-paper').waitFor({ state: 'detached', timeout: 10_000 });
      await clickTestId(page, 'tab-home');
      await page.getByTestId('home-body').waitFor({ state: 'visible', timeout: 20_000 });
      await orderRow(orderId).waitFor({ state: 'visible', timeout: 20_000 });
    });

    await t.test('bandeja izquierda revela Cobrar/Entrega/Más sin ejecutar y Más abre el mismo menú', async () => {
      await swipe(page, orderRow(orderId), -230);
      const tray = page.locator('.maca-g118-bandeja');
      await tray.waitFor({ state: 'visible', timeout: 10_000 });
      await tray.getByRole('button', { name: 'Cobrar', exact: true }).waitFor();
      await tray.getByRole('button', { name: 'Entrega', exact: true }).waitFor();
      await tray.getByRole('button', { name: 'Más', exact: true }).waitFor();
      assert.equal(await page.getByTestId('order-detail').count(), 0, 'Deslizar solo revela.');
      await tray.getByRole('button', { name: 'Más', exact: true }).click();
      await menu().waitFor({ state: 'visible', timeout: 10_000 });
      await page.keyboard.press('Escape');
      await menu().waitFor({ state: 'detached', timeout: 10_000 });
    });

    await t.test('clic derecho: preparar directo y Deshacer con recibo CAS conservando pagos', async () => {
      const beforePayments = await paymentSnapshot(lab, orderId);
      await orderRow(orderId).click({ button: 'right' });
      await menu().waitFor({ state: 'visible', timeout: 10_000 });
      await menu().getByRole('menuitem', { name: 'Empezar a preparar', exact: true }).click();

      const advanced = await waitForD1(async () => {
        const row = await d1Record(lab, 'order', orderId);
        return row.fields.state === 'en_produccion' ? row : null;
      }, 'pedido en producción');
      const entries = JSON.parse(String(advanced.fields.stateHistory));
      assert.ok(Array.isArray(entries) && entries.length === 1 && entries[0].from === 'confirmado' && entries[0].to === 'en_produccion', 'El avance queda en historial.');
      const notice = page.getByTestId('home-order-notice');
      await notice.waitFor({ state: 'visible', timeout: 15_000 });
      assert.match(await notice.innerText(), /Empezar a preparar/);
      await page.getByTestId('home-order-undo').waitFor({ state: 'visible', timeout: 10_000 });
      assert.equal(await paymentSnapshot(lab, orderId), beforePayments, 'Avanzar no toca pagos.');

      await clickTestId(page, 'home-order-undo');
      let undone = null;
      const deadline = Date.now() + 8_000;
      while (Date.now() < deadline) {
        const row = await d1Record(lab, 'order', orderId);
        if (row.fields.state === 'confirmado') { undone = row; break; }
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      if (!undone) {
        const exactNotice = await page.getByTestId('home-order-notice').innerText().catch(() => 'sin aviso');
        const current = await d1Record(lab, 'order', orderId);
        throw new Error(`Deshacer no regresó el pedido a confirmado en D1 (estado=${current.fields.state}, revisión=${current.revision}). Aviso exacto: ${exactNotice}`);
      }
      const undoneHistory = JSON.parse(String(undone.fields.stateHistory));
      assert.equal(undoneHistory.length, 2, 'Deshacer agrega una entrada de historial, no borra.');
      assert.equal(undoneHistory[1].from, 'en_produccion');
      assert.equal(undoneHistory[1].to, 'confirmado');
      assert.equal(undoneHistory[1].reason, 'Se deshizo el avance por gesto');
      assert.equal(await paymentSnapshot(lab, orderId), beforePayments, 'Deshacer no toca pagos.');
      await page.getByTestId('home-order-undo').waitFor({ state: 'detached', timeout: 15_000 });
      await page.waitForFunction(() => (document.querySelector('[data-testid="home-order-notice"]')?.textContent ?? '').includes('Avance deshecho'));
    });

    assert.deepEqual(edge.errors, []);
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
