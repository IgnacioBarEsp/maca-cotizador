// #656 Evidencia local ficticia v1.18: Agenda de pared F7, barra/estilos #651 y acciones #648.
// Uso: node scripts/test-agenda-pared-v118.mjs
//   MACA_PLAYWRIGHT_MODULE  ruta al index.mjs de Playwright sin node_modules
//   MACA_V118_CAPTURE_DIR   carpeta local de capturas (por omisión temporal; nunca se versiona)
import assert from 'node:assert/strict';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { scaleEveryText, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED = 'true';
process.env.EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED = 'true';
const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const out = resolve(process.env.MACA_V118_CAPTURE_DIR ?? join(tmpdir(), 'v118-pared-captures'));
await mkdir(out, { recursive: true });

const WIDTHS = [360, 390, 850, 851, 1024, 1099, 1100, 1179, 1180, 1280];
const THEMES = ['dia', 'noche'];
const STYLES = ['corcho', 'pizarra', 'kraft', 'libreta', 'casillas', 'foto'];
const CHANGES = ['arranca', 'colorea', 'encima'];

const server = await serveRouteFixture(await buildRouteFixture(await mkdtemp(join(tmpdir(), 'pared-v118-')), {
  fixture: 'Orders118Fixture', wrapper: 'Orders118Fixture',
}));
const url = 'http://127.0.0.1:' + server.address().port;
const clientServer = await serveRouteFixture(await buildRouteFixture(await mkdtemp(join(tmpdir(), 'pared-clientes-v118-')), {
  fixture: 'client-relationships', wrapper: 'ClientRelationshipsFixture',
}));
const clientUrl = 'http://127.0.0.1:' + clientServer.address().port;
const browser = await chromium.launch({ executablePath: edge, headless: true });
const errors = [];
const report = [];

function watch(page, label, origin = url) {
  page.on('pageerror', (error) => errors.push(`${label}: ${error.message}`));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(`${label}: ${message.text()}`); });
  return page.route('**/*', (route) => {
    const target = new URL(route.request().url());
    if (target.origin === origin) return route.continue();
    if (['data:', 'blob:', 'about:'].includes(target.protocol)) return route.continue();
    errors.push(`external ${target.origin}`);
    return route.abort();
  });
}

async function overflow(page) {
  return await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
}

async function frameState(page) {
  return await page.evaluate(() => {
    const header = document.querySelector('[data-testid="workshop-header"]');
    const corner = document.querySelector('[data-testid="workshop-mobile-corner"]');
    const navs = [...document.querySelectorAll('[data-testid="workshop-nav"]')];
    const nav = navs[0];
    const box = nav ? nav.getBoundingClientRect() : null;
    return {
      header: header ? 1 : 0,
      corner: corner ? 1 : 0,
      navs: navs.length,
      navInHeader: header && nav ? header.contains(nav) : false,
      navY: box ? Math.round(box.y) : -1,
    };
  });
}

async function assertFrame(page, width, label) {
  const frame = await frameState(page);
  assert.equal(frame.navs, 1, `${label}: una sola barra de navegación (${JSON.stringify(frame)})`);
  if (width >= 851) {
    assert.equal(frame.header, 1, `${label}: barra superior única de escritorio`);
    assert.equal(frame.corner, 0, `${label}: sin esquina móvil en escritorio`);
    assert.equal(frame.navInHeader, true, `${label}: navegación dentro de la barra superior`);
  } else {
    assert.equal(frame.header, 0, `${label}: marco móvil sin barra de escritorio`);
    assert.equal(frame.corner, 1, `${label}: esquina móvil`);
    assert.ok(frame.navY > 600, `${label}: navegación al pie en teléfono (${frame.navY})`);
  }
}

async function openLive(page, params = '') {
  await page.goto(`${url}/?screen=pared-live${params}`, { waitUntil: 'load' });
  await page.locator('[data-testid="agenda-page"]').first().waitFor({ state: 'visible' });
  await page.waitForFunction(() => globalThis.__pared118?.pinReady === true);
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(180);
}

async function openStaticAgenda(page, query) {
  await page.goto(`${url}/?screen=agenda&${query}`, { waitUntil: 'load' });
  await page.locator('[data-testid="agenda-page"]').first().waitFor({ state: 'visible' });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(120);
}

async function snapshot(page) {
  return await page.evaluate(async () => await window.__pared118.snapshot());
}

function paymentsOf(snap) {
  return JSON.stringify(snap.payments ?? []);
}

function orderOf(snap, id) {
  return (snap.orders ?? []).find((entry) => entry.id === id) ?? null;
}

try {
  // 1. Matriz de anchos, Día/Noche, 100/200 %, y estados vacío/tema.
  for (const theme of THEMES) {
    for (const width of WIDTHS) {
      const context = await browser.newContext({
        viewport: { width, height: width >= 1180 ? 900 : 800 },
        reducedMotion: 'reduce',
        deviceScaleFactor: 1,
      });
      await scaleEveryText(context);
      const page = await context.newPage();
      watch(page, `${theme} ${width}`);
      await openLive(page, `&night=${theme === 'noche' ? '1' : '0'}&still=1`);
      await assertFrame(page, width, `pared ${theme} ${width}`);
      const wall = page.locator('[data-testid="wall-board"]');
      const wallCount = await wall.count();
      if (width >= 1180) {
        assert.equal(wallCount, 1, `${width}: la pared debe existir desde 1180`);
        assert.ok(await page.locator('[data-testid="wall-card"]').count() >= 3, `${width}: faltan post-its`);
      } else {
        assert.equal(wallCount, 0, `${width}: debajo de 1180 debe quedar la lista de #648`);
        assert.ok(await page.locator('.ag118-row').count() >= 1, `${width}: falta lista ancha/teléfono`);
      }
      const over = await overflow(page);
      assert.ok(over <= 1, `${theme} ${width}: desborde horizontal ${over}`);
      const name = `pared-${width}-${theme}.png`;
      await page.screenshot({ path: join(out, name), animations: 'disabled' });
      report.push(name);

      if (width === 390 || width === 1280) {
        await setTextSize(page, 200);
        await openLive(page, `&night=${theme === 'noche' ? '1' : '0'}&still=1`);
        await assertFrame(page, width, `pared ${theme} ${width} 200%`);
        const over200 = await overflow(page);
        assert.ok(over200 <= 1, `${theme} ${width} 200%: desborde ${over200}`);
        const name200 = `pared-${width}-${theme}-200.png`;
        await page.screenshot({ path: join(out, name200), animations: 'disabled' });
        report.push(name200);
        await setTextSize(page, 100);
      }
      await context.close();
    }
  }

  // 2. Seis estilos + tres cambios de post-it en Día/Noche y con movimiento reducido.
  for (const style of STYLES) {
    for (const theme of THEMES) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
      await scaleEveryText(context);
      const page = await context.newPage();
      watch(page, `style ${style} ${theme}`);
      const change = CHANGES[(STYLES.indexOf(style) + (theme === 'noche' ? 1 : 0)) % CHANGES.length];
      await openStaticAgenda(page, new URLSearchParams({
        night: theme === 'noche' ? '1' : '0', still: '1', style, change,
      }).toString());
      const attrs = await page.evaluate(() => ({
        style: document.documentElement.getAttribute('data-agenda-style'),
        change: document.documentElement.getAttribute('data-postit-change'),
        mechanism: document.documentElement.getAttribute('data-postit-mechanism'),
        phone: document.documentElement.getAttribute('data-agenda-phone-style'),
        big: document.documentElement.getAttribute('data-agenda-big-photo'),
      }));
      assert.equal(attrs.style, style);
      assert.equal(attrs.change, change);
      assert.equal(attrs.mechanism, style === 'pizarra' ? 'gis' : change);
      assert.equal(attrs.phone, style === 'casillas' || style === 'foto' ? 'libreta' : style);
      assert.equal(attrs.big, style === 'foto' ? 'true' : 'false');
      const over = await overflow(page);
      assert.ok(over <= 1, `style ${style} ${theme}: desborde ${over}`);
      const cardStyles = await page.evaluate(() => {
        const card = document.querySelector('.pw118-card');
        if (!card) return null;
        const computed = getComputedStyle(card);
        return { rotate: computed.rotate, animation: computed.animationName, transition: computed.transitionDuration };
      });
      assert.ok(cardStyles !== null, `${style}: falta post-it`);
      assert.ok(cardStyles.rotate === 'none' || cardStyles.rotate === '0deg', `${style} reducido: rotación ${cardStyles.rotate}`);
      assert.ok(cardStyles.animation === 'none', `${style} reducido: animación ${cardStyles.animation}`);
      assert.equal(cardStyles.transition, '0s');
      const name = `pared-estilo-${style}-${theme}.png`;
      await page.screenshot({ path: join(out, name), animations: 'disabled' });
      report.push(name);
      await context.close();
    }
  }

  // 3. Evidencia viva: ayuda/menú/hoja, cambio de entrega + Deshacer, dos sesiones, gestos y pagos centinela.
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'no-preference' });
  await scaleEveryText(context);
  const page = await context.newPage();
  watch(page, 'live 1280');
  await openLive(page, '&night=0&still=0');
  const initial = await snapshot(page);
  const sentinel = paymentsOf(initial);
  assert.ok(Object.keys(initial.payments).length >= 3);

  // Ayuda flotante: abre, no empuja el tablero y Escape devuelve foco.
  const boardBoxBefore = await page.locator('[data-testid="wall-board"]').boundingBox();
  await page.locator('[data-testid="wall-help"]').click();
  await page.locator('#pared-nota').waitFor({ state: 'visible' });
  const boardBoxAfter = await page.locator('[data-testid="wall-board"]').boundingBox();
  assert.ok(Math.abs(boardBoxAfter.y - boardBoxBefore.y) <= 1, 'la ayuda no debe empujar el tablero');
  await page.keyboard.press('Escape');
  await page.locator('#pared-nota').waitFor({ state: 'hidden' });
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'wall-help');

  // Menú de tarjeta: Escape cierra y devuelve foco.
  const menuButton = page.locator('[data-wall-card-id="pared-1"] [data-testid="wall-card-menu"]');
  await menuButton.click();
  await page.locator('[role="menu"]').waitFor({ state: 'visible' });
  await page.keyboard.press('Escape');
  await page.locator('[role="menu"]').waitFor({ state: 'hidden' });
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'wall-card-menu');

  // Cambiar entrega por hoja (teclado/menú): PIN real cierra la hoja, desbloquear la reabre, ACK local,
  // Deshacer con nueva entrada y pagos intactos.
  await menuButton.click();
  await page.locator('[data-testid="wall-action-change"]').click();
  const sheetDialog = page.locator('dialog[data-testid="wall-change-sheet"][open]');
  await sheetDialog.waitFor({ state: 'visible' });
  assert.ok(await sheetDialog.evaluate((el) => el.matches(':modal')), 'la hoja debe ser un modal nativo');
  const beforeLock = await snapshot(page);
  await page.evaluate(() => window.__pared118.lock());
  const pinLock = page.locator('dialog[data-testid="pin-lock"]');
  await pinLock.waitFor({ state: 'visible' });
  assert.equal(await page.evaluate(() => {
    const sheet = document.querySelector('[data-testid="wall-change-sheet"]');
    const open = [...document.querySelectorAll('dialog[open]')].map((dialog) => dialog.getAttribute('data-testid'));
    const surface = document.querySelector('[data-testid="pared-live-shell"]');
    return JSON.stringify({
      sheetOpen: sheet ? sheet.open : null,
      sheetModal: sheet ? sheet.matches(':modal') : null,
      sheetDisplay: sheet ? getComputedStyle(sheet).display : null,
      open,
      inert: surface ? surface.hasAttribute('inert') : null,
      hidden: surface ? surface.getAttribute('aria-hidden') : null,
    });
  }), JSON.stringify({
    sheetOpen: false, sheetModal: false, sheetDisplay: 'none', open: ['pin-lock'], inert: true, hidden: 'true',
  }), 'el PIN debe cerrar la hoja y dejar solo su diálogo sobre el taller inerte');
  assert.equal(paymentsOf(await snapshot(page)), paymentsOf(beforeLock), 'bloquear no escribe');
  await page.locator('[data-testid="pin-digit-1"]').click();
  await page.locator('[data-testid="pin-digit-2"]').click();
  await page.locator('[data-testid="pin-digit-3"]').click();
  await page.locator('[data-testid="pin-digit-4"]').click();
  await pinLock.waitFor({ state: 'detached' });
  await sheetDialog.waitFor({ state: 'visible' });
  assert.ok(await sheetDialog.evaluate((el) => el.matches(':modal')), 'al desbloquear la hoja vuelve como modal');
  assert.equal(await page.evaluate(() => document.querySelector('[data-testid="pared-live-shell"]')?.hasAttribute('inert')), false);
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'wall-change-title');
  const tooSoon = page.locator('[data-testid="wall-sheet-day"][data-day="2026-12-22"]');
  assert.ok(await tooSoon.isDisabled(), 'la anticipación de 2 días debe bloquear el día 22');
  await page.locator('[data-testid="wall-sheet-day"][data-day="2026-12-23"]').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="wall-notice"]')?.textContent?.includes('movida al'));
  const moved = await snapshot(page);
  assert.equal(orderOf(moved, 'pared-1').deliveryDate, '2026-12-23');
  assert.equal(paymentsOf(moved), sentinel, 'mover entrega no toca pagos');
  const traceAfterMove = String(orderOf(moved, 'pared-1').ruleOverrides ?? '[]');
  assert.ok(traceAfterMove.length > 0);
  await page.locator('[data-testid="wall-undo"]').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="wall-notice"]')?.textContent?.includes('restaurada al'));
  const undone = await snapshot(page);
  assert.equal(orderOf(undone, 'pared-1').deliveryDate, '2026-12-21');
  assert.equal(paymentsOf(undone), sentinel, 'deshacer entrega no toca pagos');
  assert.ok(String(orderOf(undone, 'pared-1').ruleOverrides ?? '').length > traceAfterMove.length);

  // Dos sesiones: otra sesión mueve la fecha con su propio escritor; Deshacer se rechaza visible y no escribe.
  await menuButton.click();
  await page.locator('[data-testid="wall-action-change"]').click();
  await page.locator('dialog[data-testid="wall-change-sheet"][open]').waitFor({ state: 'visible' });
  await page.locator('[data-testid="wall-sheet-day"][data-day="2026-12-23"]').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="wall-notice"]')?.textContent?.includes('movida al'));
  const beforeRemote = await snapshot(page);
  const beforeRemoteOrder = orderOf(beforeRemote, 'pared-1');
  const remoteWritten = await page.evaluate(
    async () => await window.__pared118.remoteChangeDelivery('pared-1', '2026-12-25'),
  );
  const remoteOrder = orderOf(remoteWritten, 'pared-1');
  assert.equal(remoteOrder.deliveryDate, '2026-12-25');
  assert.ok(String(remoteOrder.ruleOverrides ?? '').includes('otra-sesion'), 'la otra sesión escribe por el mismo escritor');
  assert.notEqual(remoteOrder.lastOpId, beforeRemoteOrder.lastOpId, 'el acuse de la otra sesión cambia lastOpId');
  const traceAfterRemoteWrite = String(remoteOrder.ruleOverrides ?? '[]');
  await page.locator('[data-testid="wall-undo"]').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="wall-notice"]')?.textContent?.includes('No se deshizo'));
  const afterRemote = await snapshot(page);
  assert.equal(orderOf(afterRemote, 'pared-1').deliveryDate, '2026-12-25');
  assert.equal(String(orderOf(afterRemote, 'pared-1').ruleOverrides ?? '[]'), traceAfterRemoteWrite);
  assert.equal(orderOf(afterRemote, 'pared-1').lastOpId, remoteOrder.lastOpId);
  assert.equal(paymentsOf(afterRemote), sentinel);

  // Abrir pedido con teclado y volver: foco a la tarjeta.
  const openPared1 = page.locator('[data-wall-card-id="pared-1"] [data-testid="wall-card-open"]');
  await openPared1.focus();
  await page.keyboard.press('Enter');
  await page.locator('[data-testid="order-detail"]').waitFor({ state: 'visible' });
  await page.locator('[data-testid="order-agenda"]').click();
  await page.locator('[data-testid="wall-board"]').waitFor({ state: 'visible' });
  await page.waitForTimeout(120);
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-wall-open-id')), 'pared-1');

  // Arrastrar y cancelar con Escape: el fantasma es aria-hidden y no escribe.
  await page.locator('[data-testid="wall-board"]').evaluate((el) => { el.scrollLeft = 0; });
  const lateCard = page.locator('[data-wall-card-id="pared-late"] [data-testid="wall-card-open"]');
  await lateCard.scrollIntoViewIfNeeded();
  const lateBox = await lateCard.boundingBox();
  await page.mouse.move(lateBox.x + lateBox.width / 2, lateBox.y + lateBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(lateBox.x + lateBox.width / 2 + 40, lateBox.y + lateBox.height / 2 + 6, { steps: 6 });
  const ghost = page.locator('.pw118-ghost');
  await ghost.waitFor({ state: 'visible' });
  assert.equal(await ghost.getAttribute('aria-hidden'), 'true');
  await page.keyboard.press('Escape');
  await ghost.waitFor({ state: 'detached' });
  assert.ok((await page.locator('[data-testid="wall-live"]').textContent() ?? '').includes('Movimiento cancelado'));
  await page.mouse.up();
  const afterCancelDrag = await snapshot(page);
  assert.equal(orderOf(afterCancelDrag, 'pared-late').deliveryDate, '2026-12-20');
  assert.equal(paymentsOf(afterCancelDrag), sentinel);

  // Perder el puntero (lostpointercapture) durante el arrastre: cancela sin escribir ni abrir.
  const lateBox2 = await lateCard.boundingBox();
  await page.mouse.move(lateBox2.x + lateBox2.width / 2, lateBox2.y + lateBox2.height / 2);
  await page.mouse.down();
  await page.mouse.move(lateBox2.x + lateBox2.width / 2 + 40, lateBox2.y + lateBox2.height / 2 + 6, { steps: 6 });
  await page.locator('.pw118-ghost').waitFor({ state: 'visible' });
  await page.evaluate(() => {
    const card = document.querySelector('[data-wall-card-id="pared-late"]');
    card?.dispatchEvent(new PointerEvent('lostpointercapture', { bubbles: true, pointerId: 1 }));
  });
  await page.locator('.pw118-ghost').waitFor({ state: 'detached' });
  await page.mouse.up();
  const afterLostPointer = await snapshot(page);
  assert.equal(orderOf(afterLostPointer, 'pared-late').deliveryDate, '2026-12-20');
  assert.equal(paymentsOf(afterLostPointer), sentinel);

  // Arrastrar a un día fuera de regla: rechazo visible, tarjeta vuelve y no escribe.
  const day22 = page.locator('[data-wall-day="2026-12-22"]');
  const day22Box = await day22.boundingBox();
  await page.mouse.move(lateBox.x + lateBox.width / 2, lateBox.y + lateBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(day22Box.x + day22Box.width / 2, day22Box.y + day22Box.height / 2, { steps: 12 });
  await page.mouse.up();
  await page.waitForFunction(() => document.querySelector('[data-testid="wall-notice"]')?.textContent?.includes('anticipación'));
  const afterInvalidDrop = await snapshot(page);
  assert.equal(orderOf(afterInvalidDrop, 'pared-late').deliveryDate, '2026-12-20');
  assert.equal(paymentsOf(afterInvalidDrop), sentinel);

  // Arrastrar desde Atrasados a un día válido y deshacer a la fecha original pasada (corrección acotada).
  const day23 = page.locator('[data-wall-day="2026-12-23"]');
  const day23Box = await day23.boundingBox();
  await page.mouse.move(lateBox.x + lateBox.width / 2, lateBox.y + lateBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(day23Box.x + day23Box.width / 2, day23Box.y + day23Box.height / 2, { steps: 14 });
  await page.mouse.up();
  await page.waitForFunction(() => document.querySelector('[data-testid="wall-notice"]')?.textContent?.includes('movida al'));
  const lateMoved = await snapshot(page);
  assert.equal(orderOf(lateMoved, 'pared-late').deliveryDate, '2026-12-23');
  assert.equal(paymentsOf(lateMoved), sentinel);
  await page.locator('[data-testid="wall-undo"]').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="wall-notice"]')?.textContent?.includes('restaurada al'));
  const lateUndone = await snapshot(page);
  assert.equal(orderOf(lateUndone, 'pared-late').deliveryDate, '2026-12-20');
  assert.equal(paymentsOf(lateUndone), sentinel);

  // Archivar entregado + Deshacer (por menú visible) sin tocar pagos.
  const doneMenu = page.locator('[data-wall-card-id="pared-done"] [data-testid="wall-card-menu"]');
  await doneMenu.click();
  await page.locator('[data-testid="wall-action-archive"]').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="wall-notice"]')?.textContent?.includes('archivado'));
  const archived = await snapshot(page);
  assert.ok(archived.marks.some((entry) => entry.id === 'pared-done' && entry.fields.archivedAt118));
  assert.equal(paymentsOf(archived), sentinel);
  await page.locator('[data-testid="wall-undo"]').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="wall-notice"]')?.textContent?.includes('de vuelta en la Agenda'));
  const unarchived = await snapshot(page);
  assert.ok(!unarchived.marks.some((entry) => entry.id === 'pared-done' && entry.fields.archivedAt118));
  assert.equal(paymentsOf(unarchived), sentinel);

  // Cesto/menú Cancelar abre el flujo existente sin cancelar ni mandar a Papelera.
  await page.locator('[data-wall-card-id="pared-1"] [data-testid="wall-card-menu"]').click();
  await page.locator('[data-testid="wall-action-cancel"]').click();
  await page.locator('[data-testid="order-detail"]').waitFor({ state: 'visible' });
  const cancelDialog = page.locator('dialog.pay117[open]');
  await cancelDialog.waitFor({ state: 'visible' });
  assert.ok((await cancelDialog.textContent() ?? '').includes('Cancelar pedido'));
  const cancelOpened = await snapshot(page);
  assert.equal(orderOf(cancelOpened, 'pared-1').state, 'confirmado');
  assert.equal(paymentsOf(cancelOpened), sentinel);
  assert.ok(!cancelOpened.marks.some((entry) => entry.id === 'pared-1' && entry.fields.binnedAt117));
  await cancelDialog.getByRole('button', { name: 'Cerrar' }).click();
  await cancelDialog.waitFor({ state: 'detached' });
  await page.locator('[data-testid="order-agenda"]').click();
  await page.locator('[data-testid="wall-board"]').waitFor({ state: 'visible' });

  // Avanzar pagado usa applyOrder117 (preparar) sin tocar pagos; con saldo abre cobro existente.
  const paidMenu = page.locator('[data-wall-card-id="pared-paid"] [data-testid="wall-card-menu"]');
  await paidMenu.click();
  await page.locator('[data-testid="wall-action-advance"]').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="wall-notice"]')?.textContent?.includes('Armando'));
  const advanced = await snapshot(page);
  assert.equal(orderOf(advanced, 'pared-paid').state, 'en_produccion');
  assert.equal(paymentsOf(advanced), sentinel);
  await page.locator('[data-wall-card-id="pared-1"] [data-testid="wall-card-menu"]').click();
  await page.locator('[data-testid="wall-action-advance"]').click();
  await page.locator('[data-testid="order-detail"]').waitFor({ state: 'visible' });
  const payDialog = page.locator('dialog.pay117[open]');
  await payDialog.waitFor({ state: 'visible' });
  const payOpened = await snapshot(page);
  assert.equal(orderOf(payOpened, 'pared-1').state, 'confirmado');
  assert.equal(paymentsOf(payOpened), sentinel);
  await payDialog.getByRole('button', { name: 'Cerrar' }).click();
  await payDialog.waitFor({ state: 'detached' });
  await page.locator('[data-testid="order-agenda"]').click();
  await page.locator('[data-testid="wall-board"]').waitFor({ state: 'visible' });

  // Pan en hueco al final del tablero: cambia de semana sin escribir.
  const board = page.locator('[data-testid="wall-board"]');
  await board.evaluate((el) => { el.scrollLeft = el.scrollWidth; });
  const boardBox = await board.boundingBox();
  const gapX = boardBox.x + boardBox.width / 2;
  const gapY = boardBox.y + boardBox.height - 4;
  await page.mouse.move(gapX, gapY);
  await page.mouse.down();
  await page.mouse.move(gapX - 220, gapY, { steps: 12 });
  await page.locator('[data-testid="wall-edge-indicator"]').waitFor({ state: 'visible' });
  await page.mouse.up();
  await page.waitForFunction(() => document.querySelector('[data-testid="agenda-page"]')?.getAttribute('data-anchor') === '2026-12-28');
  const afterPan = await snapshot(page);
  assert.equal(paymentsOf(afterPan), sentinel);
  await page.locator('[data-testid="wall-today"]').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="agenda-page"]')?.getAttribute('data-anchor') === '2026-12-21');

  // Captura final viva con el tablero y sus acciones.
  const liveShot = 'pared-live-acciones-1280-dia.png';
  await page.screenshot({ path: join(out, liveShot), animations: 'disabled' });
  report.push(liveShot);

  // Volver al lector de Agenda lista a 1179 sin recargar ni recrear la sesión: mismo almacén, sin escrituras.
  await page.evaluate(() => { globalThis.__pared118Sesion = 'misma'; });
  const beforeReader = await snapshot(page);
  await page.setViewportSize({ width: 1179, height: 900 });
  await page.locator('[data-testid="wall-board"]').waitFor({ state: 'detached' });
  const reader = page.locator('[data-testid="agenda-page"]');
  await reader.waitFor({ state: 'visible' });
  assert.equal(await page.evaluate(() => globalThis.__pared118Sesion), 'misma', 'el lector reutiliza la misma sesión');
  assert.equal(await reader.evaluate((el) => el.classList.contains('agPared118')), false, 'a 1179 debe volver la Agenda lista');
  assert.equal(await page.locator('#results').count(), 1, 'el lector de Agenda lista está visible');
  const afterReader = await snapshot(page);
  assert.deepEqual(afterReader, beforeReader, 'volver al lector no escribe en el mismo almacén');
  const readerPared1 = orderOf(afterReader, 'pared-1');
  assert.equal(readerPared1.deliveryDate, '2026-12-25');
  assert.equal(String(readerPared1.ruleOverrides ?? '[]'), traceAfterRemoteWrite);
  assert.equal(orderOf(afterReader, 'pared-late').deliveryDate, '2026-12-20');
  assert.deepEqual(afterReader.marks, beforeReader.marks);
  assert.ok(!afterReader.marks.some((entry) => entry.id === 'pared-done' && entry.fields.archivedAt118));
  assert.equal(paymentsOf(afterReader), sentinel);
  const readerDate = reader.locator('input[type="date"]');
  await readerDate.fill('2026-12-25');
  await page.waitForFunction(() => document.querySelector('[data-testid="agenda-page"]')?.textContent?.includes('Rosa Ficticia'));
  const readerText = (await reader.innerText()) ?? '';
  assert.ok(readerText.includes('D1-0011'), 'la lista muestra el folio del pedido con fecha 25');
  assert.ok((await overflow(page)) <= 1, 'lector Agenda lista a 1179 sin desborde');
  await setTextSize(page, 200);
  await page.waitForTimeout(150);
  const readerOver200 = await overflow(page);
  assert.ok(readerOver200 <= 1, `lector Agenda lista a 1179 al 200 %: desborde ${readerOver200}`);
  await setTextSize(page, 100);
  assert.deepEqual(await snapshot(page), beforeReader, 'leer la lista a 1179 no escribe en el almacén');
  const readerShot = 'pared-lista-lector-1179-dia.png';
  await page.screenshot({ path: join(out, readerShot), animations: 'disabled' });
  report.push(readerShot);
  await context.close();

  // 4. Clientes y marco en los mismos anchos de canon: barra única desde 851 y lista+ficha lado a lado desde 1100.
  for (const width of [850, 851, 1024, 1099, 1100, 1179, 1180, 1280]) {
    const clientContext = await browser.newContext({
      viewport: { width, height: 800 },
      reducedMotion: 'reduce',
      deviceScaleFactor: 1,
    });
    const clientPage = await clientContext.newPage();
    clientPage.setDefaultTimeout(15000);
    watch(clientPage, `clientes ${width}`, clientUrl);
    await clientPage.goto(`${clientUrl}/`, { waitUntil: 'load' });
    await clientPage.locator('[data-testid="workshop-nav"]').first().waitFor({ state: 'visible' });
    await clientPage.getByTestId('tab-clients').click();
    await clientPage.getByTestId('client-search').waitFor({ state: 'visible' });
    await assertFrame(clientPage, width, `clientes ${width}`);
    await clientPage.getByTestId('client-row').first().waitFor({ state: 'visible' });
    const split = await clientPage.locator('.k12-split').count();
    assert.equal(split, width >= 1100 ? 1 : 0, `clientes ${width}: lista y ficha lado a lado solo desde 1100`);
    const over = await overflow(clientPage);
    assert.ok(over <= 1, `clientes ${width}: desborde horizontal ${over}`);
    await clientPage.getByTestId('client-row').first().click();
    await clientPage.getByTestId('client-profile').waitFor({ state: 'visible' });
    if (width >= 1100) {
      const listBox = await clientPage.locator('.k12-lista').boundingBox();
      const fichaBox = await clientPage.locator('.k12-ficha').boundingBox();
      assert.ok(listBox && fichaBox && fichaBox.x >= listBox.x + listBox.width - 1,
        `clientes ${width}: la ficha queda a la derecha de la lista (${JSON.stringify({ listBox, fichaBox })})`);
      const listOver = await overflow(clientPage);
      assert.ok(listOver <= 1, `clientes ${width} ficha: desborde ${listOver}`);
    } else {
      assert.equal(await clientPage.locator('.k12-lista').count(), 0, `clientes ${width}: una sola columna`);
    }
    const shot = `clientes-marco-${width}.png`;
    await clientPage.screenshot({ path: join(out, shot), animations: 'disabled' });
    report.push(shot);
    await clientContext.close();
  }
} finally {
  await browser.close();
  await new Promise((done) => server.close(done));
  await new Promise((done) => clientServer.close(done));
}

assert.deepEqual(errors, [], 'errores de consola o externos');
console.log(JSON.stringify({ captures: report.length, files: report, errors }, null, 2));
