// E3 J2 (#657): compradora ficticia cotiza desde el catálogo, comparte, acepta, aparta para una fecha,
// paga anticipo por transferencia con fecha/recibo, activa seguimiento público en contexto anónimo,
// avanza producción, liquida el saldo y registra recolección por otra persona con nombre y folio.
// No inicia procesos al importarse; no presiembra cotizaciones, pedidos ni pagos; toda escritura entra por la UI.
import assert from 'node:assert/strict';

const CLIENT_NAME = 'Clienta Ficticia J2';
const CLIENT_PHONE = '5500000002';
const RECEIVER_NAME = 'Persona Recoge Ficticia J2';
const REFERENCE_FILE_NAME = 'referencia-instagram-ficticia-j2.png';
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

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

function jsonArray(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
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

async function d1Counts(lab) {
  const rows = await d1All(lab, 'SELECT entity, COUNT(*) AS n FROM records WHERE deleted_at IS NULL GROUP BY entity');
  return Object.fromEntries(rows.map((row) => [row.entity, Number(row.n)]));
}

async function waitForD1(check, label, timeout = 25000) {
  const deadline = Date.now() + timeout;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      const value = await check();
      if (value) return value;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 80));
  }
  throw new Error(`D1 no reflejó ${label} a tiempo${lastError ? `: ${lastError.message}` : '.'}`);
}

async function bootAttrs(page) {
  return await page.evaluate(() => {
    const node = document.querySelector('[data-testid="gestos-boot-status"]');
    if (!node) return null;
    return Object.fromEntries(Array.from(node.attributes).map((attr) => [attr.name, attr.value]));
  });
}

async function waitBootReady(page) {
  const status = page.getByTestId('gestos-boot-status');
  await status.waitFor({ state: 'attached', timeout: 45000 });
  await page.waitForFunction(() => {
    const node = document.querySelector('[data-testid="gestos-boot-status"]');
    return node?.getAttribute('data-ready') === 'true' || Boolean(node?.getAttribute('data-error'));
  }, undefined, { timeout: 45000 });
  const attrs = await bootAttrs(page);
  assert.ok(attrs, 'Falta gestos-boot-status en la app montada.');
  assert.equal(attrs['data-error'], '', `El bootstrap de la app falló: ${attrs['data-error']}`);
  assert.equal(attrs['data-ready'], 'true', 'La app montada no llegó a data-ready=true.');
  return attrs;
}

async function waitSynced(page) {
  await waitBootReady(page);
  await page.waitForFunction(() => {
    const node = document.querySelector('[data-testid="gestos-boot-status"]');
    return node?.getAttribute('data-sync') === 'synced' && node?.getAttribute('data-pending') === '0';
  }, undefined, { timeout: 45000 });
  const attrs = await bootAttrs(page);
  assert.equal(attrs['data-error'], '', `Error de sesión tras sincronizar: ${attrs['data-error']}`);
  assert.equal(attrs['data-pending'], '0', 'Quedaron operaciones pendientes en la cola local.');
  return attrs;
}

async function clickTestId(page, testId, timeout = 20000) {
  const locator = page.getByTestId(testId);
  const deadline = Date.now() + timeout;
  let target = null;
  while (Date.now() < deadline) {
    const count = await locator.count();
    for (let index = 0; index < count; index += 1) {
      const candidate = locator.nth(index);
      if (await candidate.isVisible().catch(() => false)) {
        target = candidate;
        break;
      }
    }
    if (target !== null) break;
    await page.waitForTimeout(50);
  }
  assert.ok(target, `No se encontró visible el control ${testId}.`);
  await target.click();
}

function centsFromMoney(text) {
  const cleaned = String(text ?? '').replace(/[^\d.,-]/g, '').replace(/,/g, '');
  if (cleaned === '') return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? Math.round(value * 100) : null;
}

function centsFromAmountInput(value) {
  const cleaned = String(value ?? '').trim().replace(',', '.');
  if (cleaned === '') return null;
  const valueNumber = Number(cleaned);
  return Number.isFinite(valueNumber) ? Math.round(valueNumber * 100) : null;
}

function money(cents) {
  const value = BigInt(cents);
  const sign = value < 0n ? '-' : '';
  const absolute = value < 0n ? -value : value;
  const whole = (absolute / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}$${whole}.${String(absolute % 100n).padStart(2, '0')}`;
}

function expectedAdvance(totalCents, percent) {
  return Number((BigInt(totalCents) * BigInt(percent) + 50n) / 100n);
}

function paymentState(payments, orderId, totalCents) {
  const own = payments.filter((row) => row.fields.orderId === orderId);
  const replaced = new Set(own.map((row) => row.fields.replaces).filter((id) => typeof id === 'string'));
  let paid = 0;
  let originals = 0;
  for (const row of own) {
    if (replaced.has(row.id)) continue;
    const amount = Number(row.fields.amountCents);
    paid += Number.isSafeInteger(amount) ? amount : 0;
    if (amount > 0 && !row.fields.reverses) originals += 1;
  }
  return { own, paid, balance: totalCents - paid, originals };
}

async function futureDay(page, days = 4) {
  return await page.evaluate((offset) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    const pad = (value) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }, days);
}

async function waitDraftList(page) {
  await page.getByTestId('draft-search').waitFor({ state: 'visible', timeout: 30000 });
}

async function openAgendaOrder(page, folio) {
  await clickTestId(page, 'tab-agenda');
  await page.getByTestId('agenda-page').waitFor({ state: 'visible', timeout: 20000 });
  if (!(await page.getByTestId('ag-period-3').isVisible().catch(() => false))) {
    await clickTestId(page, 'ag-menu');
  }
  await clickTestId(page, 'ag-period-3');
  const row = page.getByTestId('ag-order').filter({ hasText: folio }).first();
  await row.waitFor({ state: 'visible', timeout: 20000 });
  await row.click();
  await page.getByTestId('order-detail').waitFor({ state: 'visible', timeout: 20000 });
}

async function selectClientInBooking(page) {
  await clickTestId(page, 'book-client-open');
  const dialog = page.getByTestId('book-client-dialog');
  await dialog.waitFor({ state: 'visible', timeout: 15000 });
  await dialog.getByRole('button', { name: 'Nueva', exact: true }).click();
  await page.locator('#b118-new-name').fill(CLIENT_NAME);
  const phone = page.locator('#b118-new-phone');
  if (await phone.count() > 0) await phone.fill(CLIENT_PHONE);
  await clickTestId(page, 'book-new-client-save');
  await dialog.waitFor({ state: 'detached', timeout: 20000 });
  await page.waitForFunction((name) => {
    const node = document.querySelector('[data-testid="book-page"]');
    return node && (node.textContent ?? '').includes(name);
  }, CLIENT_NAME, { timeout: 15000 });
}

async function bookPickupWithTransfer(page, futureDayValue, expectedAdvanceCents) {
  await page.getByTestId('book-page').waitFor({ state: 'visible', timeout: 25000 });
  await page.getByTestId('book-confirm').waitFor({ state: 'visible', timeout: 20000 });

  const modern = await page.getByTestId('book-row-when').count() > 0;
  if (modern) {
    await selectClientInBooking(page);
    await clickTestId(page, 'book-row-when');
    const whenSheet = page.getByTestId('book-sheet-when');
    await whenSheet.waitFor({ state: 'visible', timeout: 15000 });
    await page.locator('[id="b.day"]').fill(futureDayValue);
    await page.waitForFunction((day) => document.querySelector('[id="b.day"]')?.value === day, futureDayValue);
    await clickTestId(page, 'book-when-done');
    await whenSheet.waitFor({ state: 'detached', timeout: 15000 });

    const deliveryRow = page.getByTestId('book-row-delivery');
    assert.match(await deliveryRow.innerText(), /Recoge en tienda/i, 'J2 debe apartarse como recolección en tienda.');

    await clickTestId(page, 'book-row-pay');
    const paySheet = page.getByTestId('book-sheet-pay');
    await paySheet.waitFor({ state: 'visible', timeout: 15000 });
    const payChoices = paySheet.getByRole('group', { name: 'Pago inicial' });
    await payChoices.getByRole('button', { name: /^Anticipo/i }).first().click();
    await page.locator('[id="b.method"]').selectOption('transferencia');
    assert.equal(await page.locator('[id="b.method"]').inputValue(), 'transferencia');
    const paidAt = await page.locator('[id="b.at"]').inputValue();
    assert.match(paidAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, 'La fecha/hora del anticipo por transferencia debe estar capturada.');
    const advanceInput = await page.locator('[id="b.amt"]').inputValue();
    assert.equal(centsFromAmountInput(advanceInput), expectedAdvanceCents, 'El anticipo sugerido debe coincidir con el porcentaje vigente.');
    await clickTestId(page, 'book-pay-done');
    await paySheet.waitFor({ state: 'detached', timeout: 15000 });
  } else {
    await page.locator('[id="b.buyer"]').fill(CLIENT_NAME);
    const channel = page.locator('[id="b.channel"]');
    if (await channel.count() > 0) {
      const values = await channel.locator('option').evaluateAll((options) => options.map((option) => option.value));
      const chosen = values.find((value) => value.toLowerCase().includes('instagram')) ?? values[0];
      if (chosen) await channel.selectOption(chosen);
    }
    await page.locator('[id="b.day"]').fill(futureDayValue);
    await page.waitForFunction((day) => document.querySelector('[id="b.day"]')?.value === day, futureDayValue);
    const pickup = page.locator('[id="b.pickup"]');
    if (await pickup.count() > 0) await pickup.fill('12:00');
    await page.locator('button.advanceBtn').first().click();
    await page.waitForFunction(() => {
      const input = document.querySelector('[id="b.amt"]');
      return input && Number(String(input.value).replace(',', '.')) > 0;
    }, undefined, { timeout: 10000 });
    assert.equal(centsFromAmountInput(await page.locator('[id="b.amt"]').inputValue()), expectedAdvanceCents, 'El anticipo sugerido debe coincidir.');
    await page.locator('[id="b.method"]').selectOption('transferencia');
    assert.equal(await page.locator('[id="b.method"]').inputValue(), 'transferencia');
    const paidAt = await page.locator('[id="b.at"]').inputValue();
    assert.match(paidAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, 'La fecha/hora del anticipo por transferencia debe estar capturada.');
  }

  await page.getByTestId('book-confirm').waitFor({ state: 'visible', timeout: 15000 });
  const confirmText = await page.getByTestId('book-confirm').innerText();
  assert.match(confirmText, /Apartar/i, 'El botón debe confirmar Apartar.');
  await page.getByTestId('book-confirm').click();
  await page.getByTestId('order-detail').waitFor({ state: 'visible', timeout: 30000 });
}

async function enableTrackingLink(page, context, lab, origin, orderId) {
  const block = page.getByTestId('track-order-block');
  if (await block.count() === 0) {
    throw new Error('Falta el bloque Seguimiento en el detalle: el build de la app no expuso EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED=true (faltante de arnés/producto).');
  }
  await block.waitFor({ state: 'attached', timeout: 20000 });
  const isOpen = await block.evaluate((node) => node.hasAttribute('open'));
  if (!isOpen) await block.locator('summary').click();
  const toggle = page.getByTestId('track-order-switch');
  await toggle.waitFor({ state: 'visible', timeout: 15000 });
  if (!(await toggle.isChecked())) await toggle.click();
  await page.waitForFunction(() => {
    const node = document.querySelector('[data-testid="track-order-block"]');
    return node && !document.querySelector('[data-testid="track-order-pending"]');
  }, undefined, { timeout: 20000 }).catch(() => undefined);

  const orderWithCode = await waitForD1(async () => {
    const row = await d1Record(lab, 'order', orderId);
    const trackCode = row.fields.trackCode117;
    const track = parseFields(row.fields.track117);
    return typeof trackCode === 'string' && trackCode.length > 0 && track.on === true ? row : null;
  }, 'trackCode117 del pedido');
  const code = orderWithCode.fields.trackCode117;

  try {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  } catch { /* El botón ofrece enlace manual si el portapapeles no está disponible. */ }
  const copy = page.getByTestId('track-order-copy');
  await copy.waitFor({ state: 'visible', timeout: 30000 });
  await copy.click();
  await page.waitForFunction(() => {
    const manual = document.querySelector('[data-testid="track-order-manual"]');
    const copied = document.querySelector('[data-testid="track-order-copied"]');
    return Boolean(manual || copied);
  }, undefined, { timeout: 15000 });
  const manual = page.getByTestId('track-order-manual');
  let link = '';
  if (await manual.count() > 0 && await manual.isVisible().catch(() => false)) {
    link = (await manual.inputValue()).trim();
  }
  if (!link) {
    link = (await page.evaluate(async () => {
      try { return await navigator.clipboard.readText(); } catch { return ''; }
    })).trim();
  }
  assert.ok(link, 'No se pudo obtener el enlace público desde Copiar enlace.');
  assert.ok(link.startsWith(`${origin}/seguimiento#acceso=`), `El enlace público debe apuntar a ${origin}/seguimiento#acceso=: ${link}`);
  const parsed = new URL(link);
  const hash = new URLSearchParams(parsed.hash.replace(/^#/, ''));
  assert.equal(hash.get('acceso'), code, 'El enlace copiado debe llevar el código emitido por el Worker.');
  return { link, code, orderWithCode };
}

async function openAnonymousPublic(context, lab, origin, link) {
  const anonymous = await context.browser().newContext({
    viewport: { width: 390, height: 800 },
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  });
  const requests = [];
  const responses = [];
  await anonymous.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (!request.url().startsWith(origin)) return route.abort();
    if (url.pathname.startsWith('/api/v1/')) {
      requests.push(url.pathname);
      if (url.pathname !== '/api/v1/public/track' && url.pathname !== '/api/v1/public/track/photo') {
        return route.abort();
      }
      const downstream = await lab.mf.dispatchFetch(url.href, {
        method: request.method(),
        headers: request.headers(),
        body: request.postDataBuffer() ?? undefined,
      });
      const bytes = Buffer.from(await downstream.arrayBuffer());
      if (url.pathname === '/api/v1/public/track') responses.push({ path: url.pathname, body: bytes.toString('utf8') });
      return route.fulfill({
        status: downstream.status,
        headers: Object.fromEntries(downstream.headers.entries()),
        body: bytes,
      });
    }
    return route.continue();
  });
  const publicPage = await anonymous.newPage();
  publicPage.setDefaultTimeout(20000);
  const logs = [];
  const errors = [];
  publicPage.on('pageerror', (error) => errors.push(error.message));
  publicPage.on('console', (message) => logs.push(message.text()));
  await publicPage.goto(link, { waitUntil: 'domcontentloaded', timeout: 30000 });
  try {
    await publicPage.getByTestId('public-track').waitFor({ state: 'visible', timeout: 20000 });
  } catch (error) {
    const body = await publicPage.locator('body').innerText().catch(() => '');
    throw new Error(`La p?gina p?blica no mont?: ${error instanceof Error ? error.message : String(error)} url=${publicPage.url()} body=${body.replace(/\s+/g, ' ').slice(0, 400)} logs=${JSON.stringify(logs.slice(-4))} errors=${JSON.stringify(errors.slice(-4))}`);
  }
  return { anonymous, publicPage, requests, responses, logs, errors };
}

async function publicEnsureStage(env, folio, expected, refresh = false) {
  const page = env.publicPage;
  if (refresh) {
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.getByTestId('public-track').waitFor({ state: 'visible', timeout: 20000 });
  }
  const card = page.getByTestId('track-card');
  if (!(await card.isVisible().catch(() => false))) {
    const input = page.getByTestId('track-folio');
    await input.waitFor({ state: 'visible', timeout: 20000 });
    await input.fill(folio);
    await page.getByTestId('track-submit').click();
  }
  await card.waitFor({ state: 'visible', timeout: 30000 });
  await page.waitForFunction((stage) => {
    const node = document.querySelector('[data-testid="track-stage"]');
    return node && (node.textContent ?? '').trim() === stage;
  }, expected, { timeout: 30000 });
  const heading = (await page.getByTestId('track-folio-heading').innerText()).trim();
  assert.ok(heading.includes(folio), `La página pública debe mostrar el folio ${folio}: ${heading}`);
  return (await page.getByTestId('track-stage').innerText()).trim();
}

function assertPublicPrivacy(env, { secrets, code, totalCents }) {
  const forbiddenValues = secrets.filter((value) => typeof value === 'string' && value.trim().length >= 2);
  const moneyValues = [money(totalCents), String(totalCents), `$ ${String(totalCents / 100)}`];
  for (const request of env.requests) {
    assert.ok(
      request === '/api/v1/public/track' || request === '/api/v1/public/track/photo',
      `La salida anónima llamó una ruta privada: ${request}`,
    );
  }
  for (const response of env.responses) {
    for (const key of ['totalCents', 'itemsCents', 'shippingCents', 'amountCents', 'phone', 'recipientPhone', 'address', 'addressRefs', 'recipientName', 'buyer', 'cardMessage', 'trackCode117', 'track117', 'clientId', 'quoteId', 'stateHistory', 'booking117', 'receiverName']) {
      assert.ok(!new RegExp(`"${key}"\\s*:`).test(response.body), `La respuesta pública filtró el campo privado ${key}.`);
    }
    for (const value of forbiddenValues) assert.ok(!response.body.includes(value), `La respuesta pública filtró ${value}.`);
    assert.ok(!response.body.includes(code), 'La respuesta pública no debe incluir el código de acceso.');
  }
  for (const line of [...env.logs, ...env.errors]) {
    assert.ok(!line.includes(code), 'El código de acceso no debe aparecer en consola ni errores.');
    for (const value of forbiddenValues) assert.ok(!line.includes(value), `La consola pública filtró ${value}.`);
  }
  assert.ok(!env.publicPage.url().includes(code), 'El código de acceso no debe quedar en la URL pública.');
  assert.ok(!env.publicPage.url().includes('acceso='), 'El fragmento acceso no debe permanecer en la URL pública.');
}

async function assertPublicVisiblePrivateAbsent(env, secrets, code, totalCents) {
  const text = await env.publicPage.locator('body').innerText();
  for (const value of secrets) {
    if (typeof value !== 'string' || value.trim().length < 2) continue;
    assert.ok(!text.includes(value), `La página pública mostró un dato privado (${value}).`);
  }
  assert.ok(!text.includes(code), 'La página pública no debe mostrar el código de acceso.');
  assert.ok(!/\$\s?\d/.test(text), 'La página pública no debe mostrar importes de dinero.');
  assert.ok(!/\b(saldo|pagado|anticipo|transferencia|abono|resta|total)\b/i.test(text), 'La página pública no debe mostrar vocabulario de dinero.');
  assert.ok(!text.includes(money(totalCents)), 'La página pública no debe mostrar el total del pedido.');
}

export async function runJourney2({ page, context, lab, origin }) {
  assert.ok(page, 'runJourney2 requiere page de Playwright.');
  assert.ok(lab?.db, 'runJourney2 requiere lab.db para verificar D1.');
  assert.ok(origin, 'runJourney2 requiere origin local.');
  assert.ok(context, 'runJourney2 requiere context de Playwright.');

  await waitSynced(page);
  await page.getByTestId('workshop-frame').waitFor({ state: 'visible', timeout: 30000 });

  const baseline = await d1Counts(lab);
  assert.equal(baseline.quote ?? 0, 0, 'El arnés no debe presembrar cotizaciones.');
  assert.equal(baseline.order ?? 0, 0, 'El arnés no debe presembrar pedidos.');
  assert.equal(baseline.payment ?? 0, 0, 'El arnés no debe presembrar pagos.');
  assert.ok((baseline.model ?? 0) > 0, 'El arnés debe preparar al menos un ramo en el catálogo.');
  assert.ok((baseline.material ?? 0) > 0, 'El arnés debe preparar al menos un insumo en el catálogo.');
  const setting = await d1Record(lab, 'setting', 'global');
  const depositPercent = Number(setting.fields.depositPercent ?? 50);
  const baselineAppliedOps = Number((await d1All(lab, 'SELECT COUNT(*) AS n FROM applied_ops'))[0]?.n ?? 0);

  // 1. Cotizar desde un ramo del catálogo y confirmar envío por la UI real.
  await clickTestId(page, 'tab-home');
  await page.getByTestId('home-catalog-mode').waitFor({ state: 'visible', timeout: 20000 });
  await page.getByTestId('home-catalog-mode').click();
  await page.getByTestId('catalog-title').waitFor({ state: 'visible', timeout: 20000 });
  const firstCard = page.getByTestId('home-card-0').first();
  await firstCard.waitFor({ state: 'visible', timeout: 20000 });
  await firstCard.click();
  await page.getByTestId('editor-body').waitFor({ state: 'visible', timeout: 20000 });
  await page.getByTestId('editor-total').waitFor({ state: 'visible', timeout: 15000 });
  const editorTotal = centsFromMoney(await page.getByTestId('editor-total').innerText());
  assert.ok(editorTotal && editorTotal > 0, 'La cotización J2 debe tener precio final.');

  // Referencia ficticia privada por la vía real del editor (mismo manejo de archivo/expectación que J1).
  await clickTestId(page, 'editor-menu');
  await clickTestId(page, 'quote-menu-details-117');
  await page.getByTestId('editor-details-sheet').waitFor({ state: 'visible', timeout: 15000 });
  const chooserPromise = page.waitForEvent('filechooser', { timeout: 15000 });
  await clickTestId(page, 'editor-photo');
  const chooser = await chooserPromise;
  await chooser.setFiles({
    name: REFERENCE_FILE_NAME,
    mimeType: 'image/png',
    buffer: TINY_PNG,
  });
  await page.getByTestId('editor-photo-preview').waitFor({ state: 'visible', timeout: 15000 });
  await clickTestId(page, 'editor-details-close');
  await page.getByTestId('editor-details-sheet').waitFor({ state: 'detached', timeout: 15000 });

  await clickTestId(page, 'editor-preview');
  const reviewDialog = page.getByTestId('review-dialog');
  await reviewDialog.waitFor({ state: 'visible', timeout: 30000 });
  await page.getByTestId('review-ready').waitFor({ state: 'visible', timeout: 30000 });
  const reviewPhoto = page.getByTestId('review-photo-0');
  await reviewPhoto.waitFor({ state: 'visible', timeout: 20000 });
  assert.notEqual(await reviewPhoto.inputValue(), 'attached', 'La referencia privada no debe ir adjunta por defecto en la tarjeta compartida.');
  await reviewPhoto.selectOption('none');
  assert.equal(await reviewPhoto.inputValue(), 'none', 'La tarjeta compartida debe salir sin la foto privada.');
  await page.waitForFunction(() => {
    const ready = document.querySelector('[data-testid="review-ready"]');
    const pub = document.querySelector('#public');
    return Boolean(ready) && Boolean(pub && (pub.textContent ?? '').trim().length > 0);
  }, undefined, { timeout: 30000 });
  const publicTextJ2 = (await page.locator('#public').textContent()) ?? '';
  const captionJ2 = (await reviewDialog.locator('.note').first().textContent()) ?? '';
  assert.ok(publicTextJ2.trim().length > 0, 'La cotización compartida debe tener texto público.');
  for (const leaked of [REFERENCE_FILE_NAME, 'Foto adjunta', 'referencia-instagram-ficticia-j2']) {
    assert.ok(!`${publicTextJ2}\n${captionJ2}`.includes(leaked), `La tarjeta compartida no debe exponer la referencia privada (${leaked}).`);
  }
  assert.ok(await page.getByTestId('review-share').isEnabled(), 'El botón Compartir debe estar disponible.');
  await clickTestId(page, 'review-confirm');
  await page.getByTestId('review-undo').waitFor({ state: 'visible', timeout: 20000 });
  await clickTestId(page, 'review-close');
  await reviewDialog.waitFor({ state: 'detached', timeout: 20000 });
  await waitDraftList(page);
  await waitSynced(page);

  const quote = await waitForD1(async () => {
    const rows = await d1Records(lab, 'quote');
    return rows.length === 1 ? rows[0] : null;
  }, 'cotización J2 enviada');
  assert.equal(quote.fields.createdBy, lab.link.uid, 'La cotización debe registrar a la sesión sintética como autora.');
  assert.equal(quote.fields.status, 'enviada', 'Tras "Ya la envié" la cotización debe quedar enviada.');
  assert.ok(typeof quote.fields.sent117 === 'string' && quote.fields.sent117.length > 0, 'D1 debe guardar la confirmación de envío.');
  assert.equal(quote.fields.shareImage, false, 'Compartir la tarjeta no debe marcar consentimiento de foto de referencia.');
  const quoteImageKeys = jsonArray(quote.fields.imageKeys);
  assert.ok(quoteImageKeys.length >= 1 && /^[0-9a-f]{32}$/.test(String(quoteImageKeys[0])), 'La referencia privada ficticia debe quedar con clave en imageKeys.');
  const privateImageKey = String(quoteImageKeys[0]);
  assert.ok(String(quote.fields.draft117 ?? '').includes(privateImageKey), 'La referencia privada debe seguir guardada en el borrador canónico tras enviar.');
  const totalCents = Number(quote.fields.finalPriceCents);
  assert.ok(Number.isSafeInteger(totalCents) && totalCents > 0, 'El total de la cotización debe ser válido.');
  assert.equal(totalCents, editorTotal, 'El total cotizado debe coincidir con el editor.');
  const expectedAdvanceCents = expectedAdvance(totalCents, depositPercent);
  assert.ok(depositPercent > 0 && depositPercent < 100, 'J2 necesita anticipo parcial para liquidar saldo después.');
  assert.ok(expectedAdvanceCents > 0 && expectedAdvanceCents < totalCents, 'El anticipo debe dejar saldo pendiente.');

  // 2. Aceptar la cotización y abrir Apartar; la clienta se crea en la hoja real de Apartar.
  const sentRow = page.getByTestId(`draft-row-${quote.id}`);
  await sentRow.waitFor({ state: 'visible', timeout: 20000 });
  await sentRow.click();
  const answerPage = page.getByTestId('answer-page');
  if (!(await answerPage.isVisible().catch(() => false))) {
    await page.getByTestId('sent-scene-118').waitFor({ state: 'visible', timeout: 20000 });
    await clickTestId(page, 'editor-menu');
    await page.getByTestId('sent-scene-menu').waitFor({ state: 'visible', timeout: 15000 });
    await clickTestId(page, 'sent-scene-answer');
  }
  await answerPage.waitFor({ state: 'visible', timeout: 20000 });
  assert.ok((await answerPage.innerText()).includes('Por responder'), 'La respuesta debe iniciar en Por responder.');
  await clickTestId(page, 'answer-accept');
  await page.getByTestId('book-page').waitFor({ state: 'visible', timeout: 25000 });
  await page.getByTestId('book-confirm').waitFor({ state: 'visible', timeout: 20000 });
  await waitSynced(page);
  const accepted = await d1Record(lab, 'quote', quote.id);
  const acceptedAnswer = parseFields(accepted.fields.answer117);
  assert.equal(acceptedAnswer.kind, 'accepted', 'D1 debe registrar la aceptación de la opción.');
  assert.equal((await d1Records(lab, 'order')).length, 0, 'Aceptar todavía no debe crear pedido.');

  // 3. Apartar para una fecha futura con anticipo por transferencia y fecha efectiva.
  const futureDayValue = await futureDay(page, 4);
  await bookPickupWithTransfer(page, futureDayValue, expectedAdvanceCents);
  await waitSynced(page);

  const order = await waitForD1(async () => {
    const rows = await d1Records(lab, 'order');
    return rows.length === 1 ? rows[0] : null;
  }, 'pedido J2 apartado');
  const folio = String(order.fields.folio ?? '');
  assert.match(folio, /^[A-Z]\d+-\d{4,9}(?:-[A-Z])?$/, `El pedido debe tener folio válido: ${folio}`);
  assert.equal(order.fields.quoteId, quote.id, 'El pedido debe quedar ligado a la cotización J2.');
  assert.equal(order.fields.origin, 'propio', 'El pedido J2 debe tener origen propio.');
  assert.equal(order.fields.modality, 'recoleccion', 'El pedido J2 debe ser recolección en tienda.');
  assert.equal(order.fields.deliveryDate, futureDayValue, 'La fecha de entrega debe coincidir con Apartar.');
  assert.equal(Number(order.fields.totalCents), totalCents, 'El total del pedido debe ser el precio cotizado.');
  assert.equal(order.fields.state, 'confirmado', 'Con anticipo el pedido debe nacer confirmado.');
  assert.equal(order.fields.createdBy, lab.link.uid, 'El pedido debe registrar a la sesión sintética como creadora.');
  const orderBooking = parseFields(order.fields.booking117);
  assert.equal(orderBooking.buyer, CLIENT_NAME, 'Apartar debe guardar el nombre ficticio de la clienta.');
  assert.ok(jsonArray(order.fields.imageKeys).includes(privateImageKey), 'La referencia privada debe viajar privatizada al pedido sin publicarse.');

  const firstPayment = await waitForD1(async () => {
    const payments = await d1Records(lab, 'payment');
    if (payments.length !== 1) return null;
    const state = paymentState(payments, order.id, totalCents);
    return state.own.length === 1 ? payments[0] : null;
  }, 'anticipo de transferencia');
  assert.equal(firstPayment.fields.orderId, order.id, 'El anticipo debe pertenecer al pedido J2.');
  assert.equal(Number(firstPayment.fields.amountCents), expectedAdvanceCents, 'El anticipo debe ser el sugerido por las reglas.');
  assert.equal(firstPayment.fields.method, 'transferencia', 'El anticipo debe ser por transferencia.');
  assert.match(String(firstPayment.fields.effectiveDate ?? ''), /^\d{4}-\d{2}-\d{2}$/, 'El anticipo debe guardar fecha efectiva.');
  assert.equal(firstPayment.fields.createdBy, lab.link.uid, 'El anticipo debe registrar quién lo capturó.');
  assert.equal((await d1Record(lab, 'quote', quote.id)).fields.sent117, quote.fields.sent117, 'Apartar no debe alterar el envío.');

  const detailText = await page.getByTestId('order-detail').innerText();
  assert.ok(detailText.includes(folio), 'El detalle debe mostrar el folio del pedido.');
  assert.ok(detailText.includes(CLIENT_NAME), 'El detalle debe mostrar a la clienta ficticia.');
  assert.match(detailText, /Transferencia/, 'El detalle debe mostrar el anticipo por transferencia.');

  // 4. Recibo con folio, transferencia, fecha efectiva y saldo.
  await clickTestId(page, 'order-receipt');
  const receipt = page.getByTestId('order-paper');
  await receipt.waitFor({ state: 'visible', timeout: 15000 });
  const receiptText = await receipt.innerText();
  assert.ok(receiptText.includes(folio), 'El comprobante debe mostrar el folio.');
  assert.match(receiptText, /Transferencia/, 'El comprobante debe mostrar Transferencia.');
  assert.ok(receiptText.includes(firstPayment.fields.effectiveDate), 'El comprobante debe mostrar la fecha efectiva de la transferencia.');
  assert.match(receiptText, /Saldo pendiente/i, 'El comprobante debe mostrar el saldo pendiente.');
  assert.ok(receiptText.includes(money(totalCents - expectedAdvanceCents)), 'El comprobante debe mostrar el saldo exacto.');
  await clickTestId(page, 'receipt-close');
  await receipt.waitFor({ state: 'detached', timeout: 15000 });

  // 5. Activar seguimiento y abrir el enlace público en un contexto anónimo real.
  const tracking = await enableTrackingLink(page, context, lab, origin, order.id);
  await waitSynced(page);
  const pub = await openAnonymousPublic(context, lab, origin, tracking.link);
  const secrets = [CLIENT_NAME, CLIENT_PHONE, RECEIVER_NAME, firstPayment.fields.effectiveDate, privateImageKey, REFERENCE_FILE_NAME];
  try {
    assert.equal(await publicEnsureStage(pub, folio, 'Apartado'), 'Apartado', 'La página pública debe abrir en Apartado.');
    assertPublicPrivacy(pub, { secrets, code: tracking.code, totalCents });
    await assertPublicVisiblePrivateAbsent(pub, secrets, tracking.code, totalCents);

    // 6. Producción: preparar y marcar listo por los controles visibles del detalle.
    const nextButton = page.getByTestId('order-next');
    await nextButton.waitFor({ state: 'visible', timeout: 15000 });
    assert.match(await nextButton.innerText(), /Empezar a preparar/i, 'El siguiente paso debe ser Empezar a preparar.');
    await nextButton.click();
    await waitForD1(async () => {
      const row = await d1Record(lab, 'order', order.id);
      return row.fields.state === 'en_produccion' ? row : null;
    }, 'pedido en producción');
    await waitSynced(page);
    await publicEnsureStage(pub, folio, 'En preparación', true);
    assertPublicPrivacy(pub, { secrets, code: tracking.code, totalCents });
    await assertPublicVisiblePrivateAbsent(pub, secrets, tracking.code, totalCents);

    await page.waitForFunction(() => (document.querySelector('[data-testid="order-next"]')?.textContent ?? '').includes('Marcar listo'), undefined, { timeout: 20000 });
    await page.getByTestId('order-next').click();
    await waitForD1(async () => {
      const row = await d1Record(lab, 'order', order.id);
      return row.fields.state === 'listo' ? row : null;
    }, 'pedido listo');
    await waitSynced(page);
    await publicEnsureStage(pub, folio, 'Listo para recoger', true);
    assertPublicPrivacy(pub, { secrets, code: tracking.code, totalCents });
    await assertPublicVisiblePrivateAbsent(pub, secrets, tracking.code, totalCents);

    // 7. Liquidar el saldo exacto por transferencia antes de entregar.
    const payButton = page.getByTestId('order-pay');
    await payButton.waitFor({ state: 'visible', timeout: 20000 });
    const payLabel = await payButton.innerText();
    assert.match(payLabel, /Liquidar|Cobrar/i, 'Con saldo pendiente el botón principal debe cobrar el saldo.');
    await payButton.click();
    const payDialog = page.locator('dialog.pay117');
    await payDialog.waitFor({ state: 'visible', timeout: 15000 });
    assert.match(await payDialog.innerText(), /Liquidar pedido/, 'El diálogo debe ser Liquidar pedido.');
    assert.equal(centsFromAmountInput(await page.getByTestId('order-amount').inputValue()), totalCents - expectedAdvanceCents, 'La liquidación debe proponer el saldo exacto.');
    assert.equal(await page.getByTestId('order-amount').getAttribute('readonly'), '', 'La liquidación no debe permitir cambiar el importe del saldo.');
    await page.locator('dialog.pay117 select[name="method"]').selectOption('transferencia');
    assert.equal(await page.locator('dialog.pay117 select[name="method"]').inputValue(), 'transferencia');
    await clickTestId(page, 'order-payment-confirm');
    await payDialog.waitFor({ state: 'detached', timeout: 20000 });
    await waitSynced(page);

    const afterSettle = await waitForD1(async () => {
      const payments = await d1Records(lab, 'payment');
      if (payments.length !== 2) return null;
      const state = paymentState(payments, order.id, totalCents);
      return state.paid === totalCents && state.balance === 0 ? { payments, state } : null;
    }, 'saldo liquidado sin duplicados');
    const settlePayment = afterSettle.payments.find((row) => row.id !== firstPayment.id);
    assert.ok(settlePayment, 'La liquidación debe agregar un pago nuevo.');
    assert.equal(Number(settlePayment.fields.amountCents), totalCents - expectedAdvanceCents, 'La liquidación debe cubrir exactamente el saldo.');
    assert.equal(settlePayment.fields.method, 'transferencia', 'La liquidación debe ser por transferencia.');
    assert.equal(settlePayment.fields.createdBy, lab.link.uid, 'La liquidación debe registrar quién la capturó.');
    assert.match(String(settlePayment.fields.effectiveDate ?? ''), /^\d{4}-\d{2}-\d{2}$/, 'La liquidación debe guardar fecha efectiva.');
    assert.equal((await d1Record(lab, 'payment', firstPayment.id)).fields.amountCents, expectedAdvanceCents, 'El anticipo no debe editarse al liquidar.');
    const orderAfterSettle = await d1Record(lab, 'order', order.id);
    assert.equal(orderAfterSettle.fields.state, 'listo', 'Liquidar no debe cambiar el estado listo.');
    assert.equal(orderAfterSettle.fields.createdBy, lab.link.uid, 'El pedido conserva su autor.');

    // 8. Recolección por otra persona con nombre y folio (sin fotos ni firmas).
    await page.waitForFunction(() => (document.querySelector('[data-testid="order-next"]')?.textContent ?? '').includes('Confirmar recolección'), undefined, { timeout: 20000 });
    await page.getByTestId('order-next').click();
    await payDialog.waitFor({ state: 'visible', timeout: 15000 });
    assert.match(await payDialog.innerText(), /Registrar entrega/);
    const other = page.getByTestId('delivery-other');
    if (await other.count() === 0) {
      throw new Error('El formulario de entrega de este build no ofrece "Recoge otra persona" (faltante de producto para J2).');
    }
    await other.check();
    await page.getByTestId('delivery-name').fill(RECEIVER_NAME);
    assert.equal(await page.getByTestId('delivery-name').inputValue(), RECEIVER_NAME);
    const deliverDay = await page.locator('dialog.pay117 input[name="day"]').inputValue();
    const deliverTime = await page.locator('dialog.pay117 input[name="time"]').inputValue();
    assert.match(deliverDay, /^\d{4}-\d{2}-\d{2}$/, 'La fecha de recolección debe estar capturada.');
    assert.match(deliverTime, /^\d{2}:\d{2}$/, 'La hora de recolección debe estar capturada.');
    await clickTestId(page, 'delivery-confirm');
    await payDialog.waitFor({ state: 'detached', timeout: 20000 });
    await waitSynced(page);

    const delivered = await waitForD1(async () => {
      const row = await d1Record(lab, 'order', order.id);
      return row.fields.state === 'entregado' ? row : null;
    }, 'pedido recogido por otra persona');
    assert.equal(delivered.fields.receiverName, RECEIVER_NAME, 'D1 debe guardar quién recogió el ramo.');
    assert.equal(delivered.fields.pickupByOther, true, 'D1 debe marcar que recogió otra persona.');
    assert.equal(delivered.fields.deliveryCapturedBy, lab.link.uid, 'D1 debe guardar quién capturó la entrega.');
    assert.match(String(delivered.fields.deliveredAt ?? ''), /^\d{4}-\d{2}-\d{2}T/, 'D1 debe guardar la fecha/hora efectiva de la recolección.');
    assert.equal(jsonArray(delivered.fields.deliveryHistory).length, 1, 'La recolección debe quedar en el historial de entregas.');
    assert.equal(jsonArray(delivered.fields.stateHistory).length, 3, 'El historial debe registrar los tres avances hasta entregado.');
    for (const key of Object.keys(delivered.fields)) {
      assert.ok(!/firma|signature|deliveryphoto|receiverphoto|selfie/i.test(key), `La recolección no debe guardar fotos ni firmas (${key}).`);
    }
    assert.equal((await d1Records(lab, 'payment')).length, 2, 'La recolección no debe crear ni borrar pagos.');
    assert.equal(Number(delivered.fields.totalCents), totalCents, 'La recolección no debe alterar el total.');

    await page.waitForFunction(() => (document.querySelector('[data-testid="order-detail"]')?.textContent ?? '').includes('Entregado'), undefined, { timeout: 20000 });
    const deliveredDetail = await page.getByTestId('order-detail').innerText();
    assert.ok(deliveredDetail.includes(RECEIVER_NAME), 'El detalle entregado debe mostrar a quien recogió.');
    assert.ok(deliveredDetail.includes(folio), 'El detalle entregado debe conservar el folio.');

    await publicEnsureStage(pub, folio, 'Recogido', true);
    assertPublicPrivacy(pub, { secrets, code: tracking.code, totalCents });
    await assertPublicVisiblePrivateAbsent(pub, secrets, tracking.code, totalCents);

    // 9. Recarga real y verificación de D1/IDB sin duplicar dinero ni pedido.
    const countsBeforeReload = await d1Counts(lab);
    const idsBeforeReload = {
      quotes: (await d1Records(lab, 'quote')).map((row) => row.id).sort(),
      orders: (await d1Records(lab, 'order')).map((row) => row.id).sort(),
      payments: (await d1Records(lab, 'payment')).map((row) => row.id).sort(),
    };
    await page.reload();
    const reloadedAttrs = await waitSynced(page);
    assert.equal(reloadedAttrs['data-orders'], '1', 'Tras recarga debe haber un pedido J2.');
    assert.equal(reloadedAttrs['data-quotes'], '1', 'Tras recarga debe persistir la cotización J2.');
    assert.equal(reloadedAttrs['data-pending'], '0', 'Tras recarga no debe haber operaciones pendientes.');
    const countsAfterReload = await d1Counts(lab);
    assert.equal(countsAfterReload.order, 1, 'D1 debe conservar un solo pedido tras recargar.');
    assert.equal(countsAfterReload.payment, 2, 'D1 debe conservar exactamente dos pagos tras recargar.');
    assert.equal(countsAfterReload.quote, 1, 'D1 debe conservar la cotización J2.');
    assert.deepEqual((await d1Records(lab, 'payment')).map((row) => row.id).sort(), idsBeforeReload.payments, 'La recarga no debe duplicar pagos.');
    assert.deepEqual((await d1Records(lab, 'order')).map((row) => row.id).sort(), idsBeforeReload.orders, 'La recarga no debe duplicar pedidos.');
    assert.deepEqual((await d1Records(lab, 'quote')).map((row) => row.id).sort(), idsBeforeReload.quotes, 'La recarga no debe duplicar cotizaciones.');
    assert.deepEqual(countsBeforeReload, countsAfterReload, 'La recarga no debe alterar los conteos de D1.');

    await openAgendaOrder(page, folio);
    const reloadedDetail = await page.getByTestId('order-detail').innerText();
    assert.ok(reloadedDetail.includes(folio), 'Tras recarga el detalle debe conservar el folio.');
    assert.ok(reloadedDetail.includes(RECEIVER_NAME), 'Tras recarga el detalle debe conservar a quien recogió.');
    assert.match(reloadedDetail, /entregado/i, 'Tras recarga el pedido debe seguir entregado.');
    assert.match(reloadedDetail, /Recolecci[oó]n en tienda/i, 'Tras recarga el detalle debe conservar la recolección en tienda.');

    await clickTestId(page, 'order-receipt');
    const finalReceipt = page.getByTestId('order-paper');
    await finalReceipt.waitFor({ state: 'visible', timeout: 15000 });
    const finalReceiptText = await finalReceipt.innerText();
    assert.ok(finalReceiptText.includes(folio), 'El recibo final debe conservar el folio.');
    assert.match(finalReceiptText, /Pago completo/, 'El recibo final debe indicar pago completo.');
    await clickTestId(page, 'receipt-close');
    await finalReceipt.waitFor({ state: 'detached', timeout: 15000 });

    const appliedOps = await d1All(lab, 'SELECT entity, entity_id FROM applied_ops');
    assert.ok(appliedOps.length > baselineAppliedOps, 'El Worker local debe haber aplicado nuevas operaciones en D1.');
    for (const [entity, id] of [['quote', quote.id], ['order', order.id], ['payment', settlePayment.id]]) {
      assert.ok(appliedOps.some((row) => row.entity === entity && row.entity_id === id), `D1 applied_ops debe contener ${entity}:${id}.`);
    }
    // El anticipo inicial viaja en la misma operación de creación del pedido; queda en change_log y en records.
    const changeLog = await d1All(lab, 'SELECT entity, entity_id, kind FROM change_log');
    for (const id of [firstPayment.id, settlePayment.id]) {
      assert.ok(changeLog.some((row) => row.entity === 'payment' && row.entity_id === id && row.kind === 'append'), `D1 change_log debe registrar payment:${id}.`);
    }

    return {
      journey: 'J2',
      clientName: CLIENT_NAME,
      privateReference: { uploadedViaEditor: true, defaultReviewExcluded: true, sharedExplicitly: false, keyPersistedPrivately: true },
      quote: { id: quote.id, finalPriceCents: totalCents },
      order: { id: order.id, folio, state: delivered.fields.state, totalCents, deliveryDate: futureDayValue },
      payments: {
        advance: { id: firstPayment.id, amountCents: Number(firstPayment.fields.amountCents), method: firstPayment.fields.method, effectiveDate: firstPayment.fields.effectiveDate },
        settlement: { id: settlePayment.id, amountCents: Number(settlePayment.fields.amountCents), method: settlePayment.fields.method, effectiveDate: settlePayment.fields.effectiveDate },
      },
      pickup: { receiverName: RECEIVER_NAME, pickupByOther: true },
      publicLink: { openedAnonymously: true, stages: ['Apartado', 'En preparación', 'Listo para recoger', 'Recogido'], urlClearedAccess: true, privateDataVisible: false },
      reload: { order: countsAfterReload.order, payments: countsAfterReload.payment, quote: countsAfterReload.quote },
    };
  } finally {
    await pub.anonymous.close().catch(() => undefined);
  }
}
