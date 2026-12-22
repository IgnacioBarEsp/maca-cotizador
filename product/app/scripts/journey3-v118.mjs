// E3 J3 (#657): remitente ficticio a distancia captura un pedido con origen plataforma explícito,
// domicilio con referencias, zona, turno y dedicatoria; registra transferencia y liquida el saldo antes
// de salir a ruta; registra recepción con nombre, parentesco, fecha y hora; confirma entrega en la
// página pública anónima sin datos privados ni fotos/firmas. No inicia procesos al importarse.
import assert from 'node:assert/strict';

const BUYER = 'Remitente Ficticio J3';
const RECIPIENT = 'Lucia Destinataria Ficticia';
const RECEIVER_NAME = 'Elena Recibe Ficticia J3';
const RECEIVER_RELATION = 'Hermana';
const ADDRESS = 'Calle Ficticia 123, Colonia Inventada';
const ADDRESS_REFS = 'Porton azul, timbre 2, frente al parque ficticio';
const DEFAULT_ZONE = 'Zona Ficticia Centro';
const DELIVERY_JOB = 'Nota interna ficticia J3 Solo para el taller';
const CARD = 'Feliz cumpleanos, Lucia. Con carino, Remitente Ficticio J3.';
const PLATFORM_REF = 'PLT-657-J3-0001';
const PLATFORM_AMOUNT = '450.00';
const PLATFORM_AMOUNT_CENTS = 45000;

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
  const locator = page.getByTestId(testId).first();
  await locator.waitFor({ state: 'visible', timeout });
  await locator.click();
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

function shopToday() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const get = (type) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function addDays(date, days) {
  const [year, month, day] = date.split('-').map(Number);
  const value = new Date(Date.UTC(year, month - 1, day + days, 12));
  const pad = (part) => String(part).padStart(2, '0');
  return `${value.getUTCFullYear()}-${pad(value.getUTCMonth() + 1)}-${pad(value.getUTCDate())}`;
}

function weekdayOf(date) {
  return new Date(`${date}T12:00:00Z`).getUTCDay();
}

function shopDateOfInstant(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const get = (type) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function shopTimeOfInstant(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Mexico_City', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const get = (type) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('hour')}:${get('minute')}`;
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

async function ensureZone(page, lab) {
  const existing = jsonArray((await d1Record(lab, 'setting', 'global')).fields.zones);
  if (existing.length > 0 && existing[0] && typeof existing[0].name === 'string' && existing[0].name.trim()) {
    return { name: existing[0].name.trim(), id: existing[0].id ?? null, added: false };
  }
  await clickTestId(page, 'tab-more');
  await page.getByTestId('more-title').waitFor({ state: 'visible', timeout: 15000 });
  await clickTestId(page, 'more-rules');
  await page.getByTestId('rules-page').waitFor({ state: 'visible', timeout: 20000 });
  await clickTestId(page, 'rules-zone-add');
  await page.getByTestId('rules-zone0').waitFor({ state: 'visible', timeout: 15000 });
  await page.getByTestId('rules-zone0').fill(DEFAULT_ZONE);
  assert.equal(await page.getByTestId('rules-zone0').inputValue(), DEFAULT_ZONE);
  await clickTestId(page, 'rules-save');
  const saved = await waitForD1(async () => {
    const row = await d1Record(lab, 'setting', 'global');
    const zones = jsonArray(row.fields.zones);
    return zones.some((zone) => zone && zone.name === DEFAULT_ZONE) ? row : null;
  }, 'zona ficticia guardada por Reglas');
  await waitSynced(page);
  const zone = jsonArray(saved.fields.zones).find((entry) => entry && entry.name === DEFAULT_ZONE);
  return { name: DEFAULT_ZONE, id: zone?.id ?? null, added: true };
}

function chooseDeliveryPlan(settingFields, zoneName) {
  const shifts = jsonArray(settingFields.shifts);
  const noDates = jsonArray(settingFields.noDeliveryDates).filter((value) => typeof value === 'string');
  const leadHoursRaw = Number(settingFields.leadTimeHours ?? 48);
  const leadDays = Number.isFinite(leadHoursRaw) && leadHoursRaw > 0 ? Math.ceil(leadHoursRaw / 24) : 2;
  const today = shopToday();
  const start = Math.max(leadDays + 1, 4);
  for (let offset = start; offset < start + 20; offset += 1) {
    const day = addDays(today, offset);
    if (noDates.includes(day)) continue;
    const weekday = weekdayOf(day);
    const candidates = shifts.filter((shift) => shift && shift.off !== true && !shift.replacedBy
      && Array.isArray(shift.weekdays) && shift.weekdays.includes(weekday)
      && typeof shift.label === 'string' && shift.label.trim());
    if (candidates.length === 0) continue;
    const chosen = candidates.find((shift) => /turno 2/i.test(shift.label)) ?? candidates[0];
    return { day, weekday, shift: chosen, zoneName, leadDays };
  }
  throw new Error('No se encontró un día y turno ficticios que cumplan las reglas de entrega.');
}

async function fillPlatformOrder(page) {
  await page.getByTestId('platform-order').waitFor({ state: 'visible', timeout: 20000 });
  const drawer = page.getByTestId('platform-order');
  const recipe = drawer.locator('[id="p.recipe"]');
  await recipe.waitFor({ state: 'visible', timeout: 15000 });
  const optionCount = await recipe.locator('option').count();
  assert.ok(optionCount > 1, 'El catálogo de arranque debe ofrecer una receta para el pedido de plataforma.');
  await recipe.selectOption({ index: 1 });
  await page.getByTestId('platform-recipe').waitFor({ state: 'visible', timeout: 15000 });
  await drawer.locator('[id="p.amount"]').fill(PLATFORM_AMOUNT);
  assert.equal(await drawer.locator('[id="p.amount"]').inputValue(), PLATFORM_AMOUNT);
  await clickTestId(page, 'platform-continue');
  await page.getByTestId('platform-summary').waitFor({ state: 'visible', timeout: 25000 });
  await drawer.locator('[id="b.day"]').waitFor({ state: 'visible', timeout: 15000 });
}

async function enableTrackingLink(page, context, lab, origin, orderId) {
  const block = page.getByTestId('track-order-block');
  if (await block.count() === 0) {
    throw new Error('Falta el bloque Seguimiento en el detalle: el build no expuso EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED=true (faltante de arnés/producto).');
  }
  await block.waitFor({ state: 'attached', timeout: 20000 });
  const isOpen = await block.evaluate((node) => node.hasAttribute('open'));
  if (!isOpen) await block.locator('summary').click();
  const toggle = page.getByTestId('track-order-switch');
  await toggle.waitFor({ state: 'visible', timeout: 15000 });
  if (!(await toggle.isChecked())) await toggle.click();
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

function assertPublicPrivacy(env, { secrets, code }) {
  const forbiddenValues = secrets.filter((value) => typeof value === 'string' && value.trim().length >= 2);
  for (const request of env.requests) {
    assert.ok(
      request === '/api/v1/public/track' || request === '/api/v1/public/track/photo',
      `La salida anónima llamó una ruta privada: ${request}`,
    );
  }
  for (const response of env.responses) {
    for (const key of ['totalCents', 'itemsCents', 'shippingCents', 'amountCents', 'phone', 'recipientPhone', 'address', 'addressRefs', 'recipientName', 'buyer', 'cardMessage', 'trackCode117', 'track117', 'clientId', 'quoteId', 'stateHistory', 'booking117', 'receiverName', 'receiverRelation', 'shiftId', 'zoneId', 'originRef']) {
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

export async function runJourney3({ page, context, lab, origin }) {
  assert.ok(page, 'runJourney3 requiere page de Playwright.');
  assert.ok(lab?.db, 'runJourney3 requiere lab.db para verificar D1.');
  assert.ok(origin, 'runJourney3 requiere origin local.');
  assert.ok(context, 'runJourney3 requiere context de Playwright.');

  await waitSynced(page);
  await page.getByTestId('workshop-frame').waitFor({ state: 'visible', timeout: 30000 });

  const baseline = await d1Counts(lab);
  assert.equal(baseline.quote ?? 0, 0, 'El arnés no debe presembrar cotizaciones.');
  assert.equal(baseline.order ?? 0, 0, 'El arnés no debe presembrar pedidos.');
  assert.equal(baseline.payment ?? 0, 0, 'El arnés no debe presembrar pagos.');
  assert.ok((baseline.model ?? 0) > 0, 'El arnés debe preparar al menos un ramo en el catálogo.');
  assert.ok((baseline.material ?? 0) > 0, 'El arnés debe preparar al menos un insumo en el catálogo.');
  const baselineAppliedOps = Number((await d1All(lab, 'SELECT COUNT(*) AS n FROM applied_ops'))[0]?.n ?? 0);

  // 1. Configurar una zona ficticia por la UI real de Reglas si el taller aún no tiene zonas.
  const zone = await ensureZone(page, lab);
  const settingAfterZone = await d1Record(lab, 'setting', 'global');
  const plan = chooseDeliveryPlan(settingAfterZone.fields, zone.name);
  const pastDay = addDays(shopToday(), -1);
  assert.notEqual(pastDay, shopToday(), 'La fecha de recepción debe ser anterior a hoy.');
  const pastTime = '12:30';

  // 2. Abrir Agenda y capturar un pedido con origen plataforma explícito.
  await clickTestId(page, 'tab-agenda');
  await page.getByTestId('agenda-page').waitFor({ state: 'visible', timeout: 20000 });
  const platformOpen = page.getByTestId('platform-order-open');
  if (await platformOpen.count() === 0) {
    throw new Error('Falta "Pedido de plataforma" en Agenda: el build no expuso EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED=true (faltante de arnés/producto).');
  }
  await platformOpen.waitFor({ state: 'visible', timeout: 15000 });
  await platformOpen.click();
  await fillPlatformOrder(page);

  const drawer = page.getByTestId('platform-order');
  await drawer.locator('[id="b.day"]').fill(plan.day);
  await page.waitForFunction((day) => document.querySelector('[id="b.day"]')?.value === day, plan.day);
  await drawer.getByRole('button', { name: 'A domicilio', exact: true }).click();
  await drawer.locator('[id="b.shift"]').waitFor({ state: 'visible', timeout: 15000 });
  await drawer.locator('[id="b.shift"]').fill(plan.shift.label);
  assert.equal(await drawer.locator('[id="b.shift"]').inputValue(), plan.shift.label);
  await drawer.locator('[id="b.dest"]').fill(RECIPIENT);
  await drawer.locator('[id="b.addr"]').fill(ADDRESS);
  await drawer.locator('[id="b.zone"]').fill(plan.zoneName);
  await drawer.locator('[id="b.details"]').fill(ADDRESS_REFS);
  await drawer.locator('[id="b.driver"]').fill('Repartidor Ficticio J3');
  await drawer.locator('[id="b.fee"]').fill('0');
  await drawer.locator('[id="b.card"]').fill(CARD);
  await drawer.locator('[id="b.buyer"]').fill(BUYER);
  await drawer.locator('[id="b.externalId"]').fill(PLATFORM_REF);
  const jobDetails = drawer.locator('details.adjust.job');
  if (!(await jobDetails.evaluate((node) => node.hasAttribute('open')))) {
    await jobDetails.locator('summary').click();
  }
  await drawer.locator('[id="b.job"]').waitFor({ state: 'visible', timeout: 15000 });
  await drawer.locator('[id="b.job"]').fill(DELIVERY_JOB);
  assert.equal(await drawer.locator('[id="b.job"]').inputValue(), DELIVERY_JOB);
  assert.equal(await drawer.locator('[id="b.dest"]').inputValue(), RECIPIENT);
  assert.equal(await drawer.locator('[id="b.addr"]').inputValue(), ADDRESS);
  assert.equal(await drawer.locator('[id="b.zone"]').inputValue(), plan.zoneName);
  assert.equal(await drawer.locator('[id="b.card"]').inputValue(), CARD);
  assert.equal(await drawer.locator('[id="b.buyer"]').inputValue(), BUYER);
  assert.equal(await drawer.locator('[id="b.externalId"]').inputValue(), PLATFORM_REF);
  assert.equal(await drawer.locator('[id="b.job"]').count(), 1, 'El pedido externo conserva el campo real Solo para el taller (opcional).');

  // Adjunta externa: la UI real de plataforma no expone input de archivo ni Fotos de la clienta.
  // No se inventa UI; se registra la ausencia y la privacidad se verifica en la salida pública.
  const externalFileInputs = await drawer.locator('input[type="file"]').count();
  const externalAttachControls = await drawer.getByRole('button', { name: /adjuntar|foto/i }).count();
  const externalAttachmentSupported = externalFileInputs > 0 || externalAttachControls > 0;
  assert.equal(await drawer.getByText('Fotos de la clienta', { exact: false }).count(), 0, 'No debe existir una UI extra inventada de Fotos de la clienta.');

  const reasonInput = drawer.locator('[id="b.reason"]');
  if (await reasonInput.count() > 0 && await reasonInput.isVisible().catch(() => false)) {
    await reasonInput.fill('Excepcion ficticia de entrega J3');
  }
  const submit = page.getByTestId('platform-submit');
  await submit.waitFor({ state: 'visible', timeout: 15000 });
  assert.match(await submit.innerText(), /Agregar a la agenda/i, 'El botón debe agregar el pedido de plataforma a la agenda.');
  await submit.click();

  const savedPanel = page.getByTestId('platform-saved');
  await page.waitForFunction(() => {
    const saved = document.querySelector('[data-testid="platform-saved"]');
    const detail = document.querySelector('[data-testid="order-detail"]');
    return Boolean(detail) || Boolean(saved && !saved.hasAttribute('data-pending'));
  }, undefined, { timeout: 30000 });
  await waitSynced(page);

  const order = await waitForD1(async () => {
    const rows = await d1Records(lab, 'order');
    return rows.length === 1 ? rows[0] : null;
  }, 'pedido de plataforma creado');
  const folio = String(order.fields.folio ?? '');
  assert.match(folio, /^[A-Z]\d+-\d{4,9}(?:-[A-Z])?$/, `El pedido debe tener folio válido: ${folio}`);
  assert.equal(order.fields.createdBy, lab.link.uid, 'El pedido debe registrar a la sesión sintética como creadora.');
  assert.equal(order.fields.origin, 'plataforma', 'D1 debe guardar origen plataforma explícito.');
  assert.equal(order.fields.originRef, PLATFORM_REF, 'D1 debe guardar el folio de la plataforma.');
  assert.equal(order.fields.buyer, BUYER, 'D1 debe guardar quién encarga.');
  assert.equal(order.fields.quoteId, undefined, 'El pedido de plataforma no debe nacer de una cotización.');
  assert.equal(Number(order.fields.itemsCents), PLATFORM_AMOUNT_CENTS, 'D1 debe guardar el importe acordado de plataforma.');
  assert.equal(Number(order.fields.totalCents), PLATFORM_AMOUNT_CENTS, 'El total debe ser el importe más el envío ficticio en cero.');
  assert.equal(order.fields.modality, 'envio', 'El pedido J3 debe ser a domicilio.');
  assert.equal(order.fields.deliveryDate, plan.day, 'D1 debe guardar la fecha de entrega elegida.');
  assert.equal(order.fields.state, 'confirmado', 'El pedido de plataforma nace confirmado sin anticipo.');
  assert.equal(order.fields.shiftId, plan.shift.id, 'D1 debe guardar el turno elegido.');
  assert.ok(typeof order.fields.zoneId === 'string' && order.fields.zoneId.length > 0, 'D1 debe guardar la zona elegida.');
  if (zone.id) assert.equal(order.fields.zoneId, zone.id, 'La zona guardada debe ser la zona ficticia configurada.');
  assert.equal(order.fields.address, ADDRESS, 'D1 debe guardar el domicilio.');
  assert.equal(order.fields.addressRefs, ADDRESS_REFS, 'D1 debe guardar las referencias del domicilio.');
  assert.equal(order.fields.recipientName, RECIPIENT, 'D1 debe guardar el destinatario.');
  assert.equal(order.fields.cardMessage, CARD, 'D1 debe guardar la dedicatoria.');
  assert.equal(order.fields.deliveryJob117, DELIVERY_JOB, 'D1 debe guardar exacta la nota interna Solo para el taller.');
  assert.equal(order.fields.imageKeys, undefined, 'El pedido externo no debe guardar una foto adjunta inexistente en la UI.');
  assert.equal(order.fields.photoKey, undefined, 'El pedido externo no debe inventar photoKey sin adjunta externa.');
  assert.equal(await d1Records(lab, 'payment').then((rows) => rows.length), 0, 'El pedido de plataforma no debe presembrar pagos.');
  assert.equal(await d1Records(lab, 'quote').then((rows) => rows.length), 0, 'El pedido de plataforma no debe crear cotización.');

  if (await savedPanel.count() > 0 && await savedPanel.isVisible().catch(() => false)) {
    const savedText = await savedPanel.innerText();
    assert.ok(savedText.includes(folio), 'La confirmación de plataforma debe mostrar el folio del pedido.');
    assert.ok(savedText.includes(PLATFORM_REF), 'La confirmación debe mostrar el folio de la plataforma.');
    assert.ok(savedText.includes(BUYER), 'La confirmación debe mostrar al remitente.');
    assert.match(savedText, /A domicilio/, 'La confirmación debe indicar envío a domicilio.');
    assert.ok(savedText.includes(plan.day), 'La confirmación debe mostrar la fecha de entrega.');
    assert.ok(savedText.includes(money(PLATFORM_AMOUNT_CENTS)), 'La confirmación debe mostrar el total.');
  }
  if (await page.getByTestId('order-detail').count() === 0) {
    await savedPanel.getByRole('button', { name: 'Ver pedido', exact: true }).click();
  }
  await page.getByTestId('order-detail').waitFor({ state: 'visible', timeout: 20000 });

  const detailText = await page.getByTestId('order-detail').innerText();
  assert.ok(detailText.includes(folio), 'El detalle debe mostrar el folio.');
  assert.ok(detailText.includes(BUYER), 'El detalle debe mostrar al remitente.');
  assert.ok(detailText.includes(PLATFORM_REF), 'El detalle debe mostrar el folio de plataforma.');
  assert.ok(detailText.includes(ADDRESS), 'El detalle debe mostrar el domicilio.');
  assert.ok(detailText.includes(ADDRESS_REFS), 'El detalle debe mostrar las referencias.');
  assert.ok(detailText.includes(CARD), 'El detalle debe mostrar la dedicatoria.');
  assert.match(detailText, /A domicilio/, 'El detalle debe indicar envío a domicilio.');
  assert.match(detailText, /Plataforma/, 'El detalle debe indicar origen Plataforma.');

  // 3. Activar seguimiento público y abrirlo en contexto anónimo.
  const tracking = await enableTrackingLink(page, context, lab, origin, order.id);
  await waitSynced(page);
  const pub = await openAnonymousPublic(context, lab, origin, tracking.link);
  const secrets = [BUYER, RECIPIENT, RECEIVER_NAME, RECEIVER_RELATION, ADDRESS, ADDRESS_REFS, CARD, PLATFORM_REF, DELIVERY_JOB];
  try {
    assert.equal(await publicEnsureStage(pub, folio, 'Apartado'), 'Apartado', 'La página pública debe abrir en Apartado.');
    assertPublicPrivacy(pub, { secrets, code: tracking.code });
    await assertPublicVisiblePrivateAbsent(pub, secrets, tracking.code, PLATFORM_AMOUNT_CENTS);

    // 4. Avanzar por los controles visibles: preparar y listo.
    const next = page.getByTestId('order-next');
    await next.waitFor({ state: 'visible', timeout: 15000 });
    assert.match(await next.innerText(), /Empezar a preparar/i, 'El siguiente paso debe ser Empezar a preparar.');
    await clickTestId(page, 'order-next');
    await waitForD1(async () => {
      const row = await d1Record(lab, 'order', order.id);
      return row.fields.state === 'en_produccion' ? row : null;
    }, 'pedido en producción');
    await waitSynced(page);
    await publicEnsureStage(pub, folio, 'En preparación', true);
    assertPublicPrivacy(pub, { secrets, code: tracking.code });
    await assertPublicVisiblePrivateAbsent(pub, secrets, tracking.code, PLATFORM_AMOUNT_CENTS);

    await page.waitForFunction(() => (document.querySelector('[data-testid="order-next"]')?.textContent ?? '').includes('Marcar listo'), undefined, { timeout: 20000 });
    await clickTestId(page, 'order-next');
    await waitForD1(async () => {
      const row = await d1Record(lab, 'order', order.id);
      return row.fields.state === 'listo' ? row : null;
    }, 'pedido listo');
    await waitSynced(page);
    assert.equal((await d1Records(lab, 'payment')).length, 0, 'Antes de liquidar no debe existir pago.');
    const pendingPay = page.getByTestId('order-pay');
    await pendingPay.waitFor({ state: 'visible', timeout: 20000 });
    assert.match(await pendingPay.innerText(), /Cobrar|Liquidar/i, 'Con saldo pendiente la comanda debe pedir cobrar antes de salir.');
    assert.equal((await d1Record(lab, 'order', order.id)).fields.state, 'listo', 'El pedido debe seguir listo antes de cobrar el saldo.');
    await publicEnsureStage(pub, folio, 'Listo', true);
    assertPublicPrivacy(pub, { secrets, code: tracking.code });
    await assertPublicVisiblePrivateAbsent(pub, secrets, tracking.code, PLATFORM_AMOUNT_CENTS);

    // 5. Liquidar el saldo completo por transferencia antes de salir a ruta.
    await pendingPay.click();
    const payDialog = page.locator('dialog.pay117');
    await payDialog.waitFor({ state: 'visible', timeout: 15000 });
    assert.match(await payDialog.innerText(), /Liquidar pedido/, 'El diálogo debe ser Liquidar pedido.');
    assert.equal(centsFromAmountInput(await page.getByTestId('order-amount').inputValue()), PLATFORM_AMOUNT_CENTS, 'La liquidación debe proponer el total completo.');
    assert.equal(await page.getByTestId('order-amount').getAttribute('readonly'), '', 'La liquidación no debe permitir cambiar el importe del saldo.');
    await page.locator('dialog.pay117 select[name="method"]').selectOption('transferencia');
    assert.equal(await page.locator('dialog.pay117 select[name="method"]').inputValue(), 'transferencia');
    await clickTestId(page, 'order-payment-confirm');
    await payDialog.waitFor({ state: 'detached', timeout: 20000 });
    await waitSynced(page);

    const settled = await waitForD1(async () => {
      const payments = await d1Records(lab, 'payment');
      if (payments.length !== 1) return null;
      const state = paymentState(payments, order.id, PLATFORM_AMOUNT_CENTS);
      return state.paid === PLATFORM_AMOUNT_CENTS && state.balance === 0 ? payments[0] : null;
    }, 'pago de liquidación por transferencia');
    assert.equal(settled.fields.orderId, order.id, 'El pago debe pertenecer al pedido de plataforma.');
    assert.equal(Number(settled.fields.amountCents), PLATFORM_AMOUNT_CENTS, 'La liquidación debe cubrir el total completo.');
    assert.equal(settled.fields.method, 'transferencia', 'La liquidación debe ser por transferencia.');
    assert.match(String(settled.fields.effectiveDate ?? ''), /^\d{4}-\d{2}-\d{2}$/, 'La liquidación debe guardar fecha efectiva.');
    assert.equal(settled.fields.createdBy, lab.link.uid, 'La liquidación debe registrar quién la capturó.');
    const orderSettled = await d1Record(lab, 'order', order.id);
    assert.equal(orderSettled.fields.state, 'listo', 'Liquidar no debe cambiar el estado listo.');
    assert.equal(jsonArray(orderSettled.fields.stateHistory).length, 2, 'El historial debe registrar preparación y listo.');
    assert.equal(await page.getByTestId('order-pay').count(), 0, 'Sin saldo pendiente no debe ofrecerse cobrar en el pie.');

    // 6. Salir a ruta; el saldo ya está liquidado.
    await page.waitForFunction(() => (document.querySelector('[data-testid="order-next"]')?.textContent ?? '').includes('Salir a ruta'), undefined, { timeout: 20000 });
    await clickTestId(page, 'order-next');
    await waitForD1(async () => {
      const row = await d1Record(lab, 'order', order.id);
      return row.fields.state === 'en_camino' ? row : null;
    }, 'pedido en camino');
    await waitSynced(page);
    const onRoad = await d1Record(lab, 'order', order.id);
    assert.equal(jsonArray(onRoad.fields.stateHistory).length, 3, 'El historial debe registrar el avance a en camino.');
    assert.equal((await d1Records(lab, 'payment')).length, 1, 'Salir a ruta no debe duplicar pagos.');
    assert.equal(paymentState(await d1Records(lab, 'payment'), order.id, PLATFORM_AMOUNT_CENTS).balance, 0, 'El saldo debe seguir liquidado al salir.');
    await publicEnsureStage(pub, folio, 'En camino', true);
    assertPublicPrivacy(pub, { secrets, code: tracking.code });
    await assertPublicVisiblePrivateAbsent(pub, secrets, tracking.code, PLATFORM_AMOUNT_CENTS);

    // 7. Registrar recepción con nombre, parentesco, fecha y hora (sin fotos ni firmas).
    await page.waitForFunction(() => (document.querySelector('[data-testid="order-next"]')?.textContent ?? '').includes('Confirmar entrega'), undefined, { timeout: 20000 });
    await clickTestId(page, 'order-next');
    await payDialog.waitFor({ state: 'visible', timeout: 15000 });
    assert.match(await payDialog.innerText(), /Registrar entrega/);
    await page.getByTestId('delivery-name').fill(RECEIVER_NAME);
    await page.getByTestId('delivery-relation').fill(RECEIVER_RELATION);
    assert.equal(await page.getByTestId('delivery-name').inputValue(), RECEIVER_NAME);
    assert.equal(await page.getByTestId('delivery-relation').inputValue(), RECEIVER_RELATION);
    const dayInput = payDialog.locator('input[name="day"]');
    const timeInput = payDialog.locator('input[name="time"]');
    await dayInput.fill(pastDay);
    await timeInput.fill(pastTime);
    assert.equal(await dayInput.inputValue(), pastDay);
    assert.equal(await timeInput.inputValue(), pastTime);
    await clickTestId(page, 'delivery-confirm');
    await payDialog.waitFor({ state: 'detached', timeout: 20000 });
    await waitSynced(page);

    const delivered = await waitForD1(async () => {
      const row = await d1Record(lab, 'order', order.id);
      return row.fields.state === 'entregado' ? row : null;
    }, 'pedido entregado con recepción');
    assert.equal(delivered.fields.receiverName, RECEIVER_NAME, 'D1 debe guardar quién recibió el ramo.');
    assert.equal(delivered.fields.receiverRelation, RECEIVER_RELATION, 'D1 debe guardar el parentesco de quien recibió.');
    assert.equal(delivered.fields.deliveryCapturedBy, lab.link.uid, 'D1 debe guardar quién capturó la entrega.');
    assert.ok(typeof delivered.fields.deliveredAt === 'string' && delivered.fields.deliveredAt.length > 0, 'D1 debe guardar la fecha/hora efectiva de entrega.');
    assert.equal(shopDateOfInstant(delivered.fields.deliveredAt), pastDay, 'La fecha capturada de entrega debe persistir en D1.');
    assert.equal(shopTimeOfInstant(delivered.fields.deliveredAt), pastTime, 'La hora capturada de entrega debe persistir en D1.');
    assert.equal(jsonArray(delivered.fields.deliveryHistory).length, 1, 'La recepción debe quedar en el historial de entregas.');
    const deliveryEvent = jsonArray(delivered.fields.deliveryHistory)[0];
    assert.equal(deliveryEvent.receiverName, RECEIVER_NAME, 'El historial de entrega debe conservar el nombre.');
    assert.equal(deliveryEvent.receiverRelation, RECEIVER_RELATION, 'El historial de entrega debe conservar el parentesco.');
    assert.equal(jsonArray(delivered.fields.stateHistory).length, 4, 'El historial debe registrar los cuatro avances hasta entregado.');
    for (const key of Object.keys(delivered.fields)) {
      assert.ok(!/firma|signature|deliveryphoto|receiverphoto|selfie/i.test(key), `La recepción no debe guardar fotos ni firmas (${key}).`);
    }
    assert.equal((await d1Records(lab, 'payment')).length, 1, 'La entrega no debe crear ni borrar pagos.');
    assert.equal(Number(delivered.fields.totalCents), PLATFORM_AMOUNT_CENTS, 'La entrega no debe alterar el total.');
    assert.equal(await page.getByTestId('order-detail').innerText().then((text) => /entregado/i.test(text)), true, 'El detalle debe mostrar Entregado.');

    // 8. Confirmación pública de entregado, sin datos privados.
    await publicEnsureStage(pub, folio, 'Entregado', true);
    assertPublicPrivacy(pub, { secrets, code: tracking.code });
    await assertPublicVisiblePrivateAbsent(pub, secrets, tracking.code, PLATFORM_AMOUNT_CENTS);

    // 9. Recarga real y verificación de D1/IDB y comprobante final.
    const countsBeforeReload = await d1Counts(lab);
    const idsBeforeReload = {
      orders: (await d1Records(lab, 'order')).map((row) => row.id).sort(),
      payments: (await d1Records(lab, 'payment')).map((row) => row.id).sort(),
    };
    await page.reload();
    const reloadedAttrs = await waitSynced(page);
    assert.equal(reloadedAttrs['data-orders'], '1', 'Tras recarga debe haber un pedido J3.');
    assert.equal(reloadedAttrs['data-quotes'], '0', 'El pedido de plataforma no debe crear cotizaciones.');
    assert.equal(reloadedAttrs['data-pending'], '0', 'Tras recarga no debe haber operaciones pendientes.');
    const countsAfterReload = await d1Counts(lab);
    assert.equal(countsAfterReload.order, 1, 'D1 debe conservar un solo pedido tras recargar.');
    assert.equal(countsAfterReload.payment, 1, 'D1 debe conservar exactamente un pago tras recargar.');
    assert.equal(countsAfterReload.quote ?? 0, 0, 'D1 no debe tener cotizaciones por el pedido de plataforma.');
    assert.deepEqual((await d1Records(lab, 'payment')).map((row) => row.id).sort(), idsBeforeReload.payments, 'La recarga no debe duplicar pagos.');
    assert.deepEqual((await d1Records(lab, 'order')).map((row) => row.id).sort(), idsBeforeReload.orders, 'La recarga no debe duplicar pedidos.');
    assert.deepEqual(countsBeforeReload, countsAfterReload, 'La recarga no debe alterar los conteos de D1.');

    await openAgendaOrder(page, folio);
    const reloadedDetail = await page.getByTestId('order-detail').innerText();
    assert.ok(reloadedDetail.includes(folio), 'Tras recarga el detalle debe conservar el folio.');
    assert.ok(reloadedDetail.includes(RECEIVER_NAME), 'Tras recarga el detalle debe conservar quién recibió.');
    assert.ok(reloadedDetail.includes(RECEIVER_RELATION), 'Tras recarga el detalle debe conservar el parentesco.');
    assert.ok(reloadedDetail.includes(ADDRESS), 'Tras recarga el detalle debe conservar el domicilio.');
    assert.ok(reloadedDetail.includes(CARD), 'Tras recarga el detalle debe conservar la dedicatoria.');
    assert.match(reloadedDetail, /entregado/i, 'Tras recarga el pedido debe seguir entregado.');

    await clickTestId(page, 'order-receipt');
    const receipt = page.getByTestId('order-paper');
    await receipt.waitFor({ state: 'visible', timeout: 15000 });
    const receiptText = await receipt.innerText();
    assert.ok(receiptText.includes(folio), 'El recibo final debe conservar el folio.');
    assert.match(receiptText, /Pago completo/, 'El recibo final debe indicar pago completo.');
    assert.match(receiptText, /Transferencia/, 'El recibo final debe mostrar la transferencia.');
    assert.match(receiptText, /Entregado/, 'El recibo final debe mostrar el estado entregado.');
    await clickTestId(page, 'receipt-close');
    await receipt.waitFor({ state: 'detached', timeout: 15000 });

    const appliedOps = await d1All(lab, 'SELECT entity, entity_id FROM applied_ops');
    assert.ok(appliedOps.length > baselineAppliedOps, 'El Worker local debe haber aplicado nuevas operaciones en D1.');
    for (const [entity, id] of [['order', order.id], ['payment', settled.id]]) {
      assert.ok(appliedOps.some((row) => row.entity === entity && row.entity_id === id), `D1 applied_ops debe contener ${entity}:${id}.`);
    }

    return {
      journey: 'J3',
      platform: { reference: PLATFORM_REF, amountCents: PLATFORM_AMOUNT_CENTS },
      externalAttachment: { supportedByUi: externalAttachmentSupported, tested: false, privacyChecked: true },
      delivery: { day: plan.day, shiftId: plan.shift.id, shiftLabel: plan.shift.label, zoneId: order.fields.zoneId, zoneName: plan.zoneName, zoneAddedByUi: zone.added },
      order: { id: order.id, folio, state: delivered.fields.state, totalCents: PLATFORM_AMOUNT_CENTS, deliveryDate: plan.day },
      payment: { id: settled.id, amountCents: Number(settled.fields.amountCents), method: settled.fields.method, effectiveDate: settled.fields.effectiveDate },
      reception: { receiverName: RECEIVER_NAME, receiverRelation: RECEIVER_RELATION, date: pastDay, time: pastTime, photosOrSignatures: false },
      publicLink: { openedAnonymously: true, stages: ['Apartado', 'En preparación', 'Listo', 'En camino', 'Entregado'], urlClearedAccess: true, privateDataVisible: false },
      reload: { orders: countsAfterReload.order, payments: countsAfterReload.payment, quotes: countsAfterReload.quote ?? 0 },
    };
  } finally {
    await pub.anonymous.close().catch(() => undefined);
  }
}
