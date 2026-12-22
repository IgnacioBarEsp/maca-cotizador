// E3 J1 (#657): florista cotiza, comparte, aparta con anticipo verificado, produce,
// consulta materiales/reglas, entrega, revisa historial de clienta y ventas por temporada.
// No inicia procesos al importarse; todo dato es ficticio y toda escritura entra por la UI montada.
//
// Supuestos de selectores (app taller ConnectedQuote117 montada por el arnés):
// - dock: tab-home / tab-agenda / tab-clients / tab-more; estado: gestos-boot-status.
// - Cotizar: home-catalog-mode, home-budget, home-start; catálogo home-card-0; presupuesto budget-800,
//   budget-offer-0; editor editor-body, editor-qty-0, editor-plus-0, editor-rule-1, editor-total,
//   editor-job-toggle/editor-job, editor-description, editor-channel/editor-channel-*, editor-client,
//   editor-photo/editor-photo-preview, editor-addLine, editor-save, editor-preview.
// - Compartir: review-dialog, review-photo-0 (se elige Sin foto: nunca la referencia privada),
//   review-ready, #public y .note para el texto/caption público, review-confirm, review-close.
// - Apartar v1.18: answer-page/answer-accept, book-page, #b.channel, book-row-when/book-sheet-when,
//   #b.day/#b.hour, book-when-done, book-row-pay/book-sheet-pay, #b.amt/#b.method/#b.at, #rulesNote,
//   book-pay-done, book-confirm. La clienta ligada a la cotización llega precargada.
// - Pedido: order-detail, order-next, order-pay, order-receipt/order-paper; pago dialog.pay117.
// - Más: more-rules, more-stock, more-supply, more-season; stock-row/stock-purchases, buy-page/buy-check,
//   sales-page/sales-from/sales-to/sales-total/sales-paid/sales-balance/sales-ranking.
// - Clientas: client-new, client-name/phone/channel/instagram/notes/save, client-row, client-profile,
//   client-order-row, client-paired-quote.
// El arnés debe haber preparado identidad y al menos un ramo activo y un insumo en el catálogo.
import assert from 'node:assert/strict';

const CLIENT_NAME = 'Clienta Ficticia J1';
const INSTAGRAM_HANDLE = 'clienta_ficticia_j1';
const MAIN_JOB = 'J1 ramo ficticio Instagram';
const MAIN_DESCRIPTION = 'Ramo ficticio inspirado en una foto de Instagram.';
const BUDGET_JOB = 'J1 presupuesto ficticio';
const SPECIAL_JOB = 'Ramo especial J1';
const BOOT_MATERIAL_ID = 'material-arranque-118';
const BOOT_SUPPLY_ID = 'insumo-arranque-118';
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

function parseFields(raw) {
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch {
      return {};
    }
  }
  return raw && typeof raw === 'object' ? raw : {};
}

async function d1All(lab, sql, ...params) {
  const prepared = lab.db.prepare(sql);
  const bound = params.length > 0 ? prepared.bind(...params) : prepared;
  const result = await bound.all();
  return result.results ?? [];
}

async function d1Record(lab, entity, id) {
  const rows = await d1All(
    lab,
    'SELECT id, entity, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields FROM records WHERE entity = ? AND id = ?',
    entity,
    id,
  );
  const row = rows[0];
  if (!row || row.deleted_at !== null) return null;
  return { ...row, fields: parseFields(row.fields) };
}

async function d1Records(lab, entity) {
  const rows = await d1All(
    lab,
    'SELECT id, entity, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields FROM records WHERE entity = ? AND deleted_at IS NULL ORDER BY seq ASC',
    entity,
  );
  return rows.map((row) => ({ ...row, fields: parseFields(row.fields) }));
}

async function d1Counts(lab) {
  const rows = await d1All(
    lab,
    'SELECT entity, COUNT(*) AS n FROM records WHERE deleted_at IS NULL GROUP BY entity',
  );
  return Object.fromEntries(rows.map((row) => [row.entity, Number(row.n)]));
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

async function returnToHome(page) {
  const direct = await visibleFirst(page, ['[data-testid="tab-home"]']);
  if (direct !== null) {
    await direct.click();
  } else {
    const back = await visibleFirst(page, ['[data-testid="frame-back"]']);
    assert.ok(back, 'No se encontró tab-home ni el botón Volver del marco para regresar a Cotizar.');
    await back.click();
  }
  await page.getByTestId('home-catalog-mode').waitFor({ state: 'visible', timeout: 20000 });
}

async function waitText(page, text, timeout = 20000) {
  const locator = (typeof text === 'string' ? page.getByText(text, { exact: false }) : page.getByText(text)).first();
  await locator.waitFor({ state: 'visible', timeout });
  return locator;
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

function publicMoney(cents) {
  return '$' + (cents / 100).toLocaleString('es-MX', {
    minimumFractionDigits: cents % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  });
}

function expectedAdvance(totalCents, percent) {
  return Number((BigInt(totalCents) * BigInt(percent) + 50n) / 100n);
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

async function chooseEditorVariant(page) {
  const sizes = page.locator('[data-testid^="editor-size-"]');
  const count = await sizes.count();
  if (count === 0) return null;
  let targetIndex = -1;
  for (let index = 0; index < count; index += 1) {
    const size = sizes.nth(index);
    const selected = (await size.getAttribute('aria-checked')) === 'true'
      || (await size.getAttribute('aria-pressed')) === 'true';
    if (!selected) {
      targetIndex = index;
      break;
    }
  }
  if (targetIndex < 0) targetIndex = count - 1;
  await sizes.nth(targetIndex).click();
  await page.waitForFunction((index) => {
    const button = document.querySelector(`[data-testid="editor-size-${index}"]`);
    return button?.getAttribute('aria-checked') === 'true'
      || button?.getAttribute('aria-pressed') === 'true';
  }, targetIndex, { timeout: 10000 });
  return { index: targetIndex, label: (await sizes.nth(targetIndex).innerText()).trim() };
}

async function visibleFirst(page, selectors) {
  for (const selector of selectors) {
    const locator = page.locator(selector);
    const count = await locator.count();
    for (let index = 0; index < count; index += 1) {
      if (await locator.nth(index).isVisible().catch(() => false)) return locator.nth(index);
    }
  }
  return null;
}

async function openEditorDetails(page) {
  const existing = await visibleFirst(page, ['[data-testid="editor-details-sheet"]', '[data-testid="editor-extra-dialog"]']);
  if (existing !== null) return existing;
  await clickTestId(page, 'editor-menu');
  await clickTestId(page, 'quote-menu-details-117');
  const sheet = page.locator('[data-testid="editor-details-sheet"], [data-testid="editor-extra-dialog"]').first();
  await sheet.waitFor({ state: 'visible', timeout: 15000 });
  return sheet;
}

async function closeEditorDetails(page) {
  const close = await visibleFirst(page, ['[data-testid="editor-details-close"]', '[data-testid="editor-extra-close"]']);
  if (close === null) return;
  await close.click();
  await page.locator('[data-testid="editor-details-sheet"], [data-testid="editor-extra-dialog"]').first()
    .waitFor({ state: 'detached', timeout: 15000 });
}

async function setEditorChannelInstagram(page) {
  await openEditorDetails(page);
  const channel = page.getByTestId('editor-channel');
  const current = (await channel.getAttribute('aria-label')) ?? '';
  if (!current.includes('Instagram')) {
    await channel.click();
    const options = page.locator('[data-testid^="editor-channel-"]');
    const count = await options.count();
    let picked = false;
    for (let index = 0; index < count; index += 1) {
      const option = options.nth(index);
      if (!(await option.isVisible().catch(() => false))) continue;
      if ((await option.innerText()).trim() !== 'Instagram') continue;
      await option.click();
      picked = true;
      break;
    }
    assert.ok(picked, 'No se encontró la opción de canal Instagram en los detalles de la cotización.');
    await page.waitForFunction(() => document.querySelector('[data-testid="editor-channel"]')?.getAttribute('aria-label') === 'Canal: Instagram');
  }
  await closeEditorDetails(page);
}

async function fillEditorJobAndDescription(page, job, description, optionName) {
  await openEditorDetails(page);
  const jobToggle = page.getByTestId('editor-job-toggle');
  const jobInput = page.getByTestId('editor-job');
  if (!(await jobInput.isVisible().catch(() => false))) await jobToggle.click();
  await jobInput.waitFor({ state: 'visible' });
  await jobInput.fill(job);
  await page.getByTestId('editor-description').fill(description);
  if (optionName !== undefined) {
    const nameInput = page.getByTestId('editor-name');
    if (await nameInput.count() > 0 && await nameInput.isVisible().catch(() => false)) {
      await nameInput.fill(optionName);
    }
  }
  await closeEditorDetails(page);
}

async function editorCostLabel(page) {
  const byTestId = page.getByTestId('editor-cost');
  if (await byTestId.count() > 0 && await byTestId.first().isVisible().catch(() => false)) {
    return (await byTestId.first().innerText()).trim();
  }
  const roll = page.locator('[data-roll="cost"]').first();
  await roll.waitFor({ state: 'attached', timeout: 15000 });
  const value = (await roll.getAttribute('data-val')) ?? (await roll.innerText());
  return String(value ?? '').trim();
}

async function chooseBookingClient(page, id) {
  await clickTestId(page, 'book-client-open');
  const dialog = page.getByTestId('book-client-dialog');
  await dialog.waitFor({ state: 'visible', timeout: 15000 });
  const row = dialog.getByTestId(`book-client-${id}`);
  await row.waitFor({ state: 'visible', timeout: 15000 });
  await row.click();
  await dialog.waitFor({ state: 'detached', timeout: 15000 });
}

async function attachPrivatePhotoFromReview(page) {
  const reviewPhoto = page.getByTestId('review-photo-0');
  await reviewPhoto.waitFor({ state: 'visible', timeout: 20000 });
  const chooserPromise = page.waitForEvent('filechooser', { timeout: 15000 });
  await reviewPhoto.selectOption('other');
  const chooser = await chooserPromise;
  await chooser.setFiles({
    name: 'referencia-instagram-ficticia-j1.png',
    mimeType: 'image/png',
    buffer: TINY_PNG,
  });
  await page.waitForFunction(() => {
    const select = document.querySelector('[data-testid="review-photo-0"]');
    return select && select.value === 'chosen';
  }, undefined, { timeout: 20000 });
  await page.getByTestId('review-ready').waitFor({ state: 'visible', timeout: 30000 });
}

async function addSupplyLine(page, materialId) {
  await clickTestId(page, 'editor-addLine');
  const dialog = page.getByTestId('supply-dialog');
  await dialog.waitFor({ state: 'visible', timeout: 15000 });
  const rowTestId = materialId ? `supply-row-${materialId}` : null;
  const rows = rowTestId ? dialog.getByTestId(rowTestId) : dialog.locator('[data-testid^="supply-row-"]');
  const count = await rows.count();
  assert.ok(count > 0, rowTestId
    ? `No se encontró la fila ${rowTestId} en el modal de receta.`
    : 'No hay flores/insumos en el catálogo para armar el ramo especial.');
  let pickedRow = false;
  for (let index = 0; index < count; index += 1) {
    const row = rows.nth(index);
    if (!(await row.isVisible().catch(() => false))) continue;
    const disabled = (await row.getAttribute('aria-disabled')) === 'true'
      || (await row.isDisabled().catch(() => false));
    if (disabled) continue;
    await row.click();
    pickedRow = true;
    break;
  }
  assert.ok(pickedRow, 'No se encontró una flor o insumo seleccionable en el modal de receta.');
  await page.waitForFunction(() => {
    const node = document.querySelector('[data-testid="supply-dialog"]');
    if (!node) return true;
    return Boolean(node.querySelector('[data-testid^="supply-presentation-"]'))
      || Boolean(node.querySelector('[data-testid="supply-rejected"]'));
  }, undefined, { timeout: 10000 });
  if (await dialog.count() > 0) {
    const rejected = dialog.getByTestId('supply-rejected');
    if (await rejected.count() > 0 && await rejected.isVisible().catch(() => false)) {
      throw new Error(`No se pudo agregar la flor o insumo: ${(await rejected.innerText()).trim()}`);
    }
    const presentations = dialog.locator('[data-testid^="supply-presentation-"]');
    const presentationCount = await presentations.count();
    let pickedPresentation = false;
    for (let index = 0; index < presentationCount; index += 1) {
      const option = presentations.nth(index);
      if (!(await option.isVisible().catch(() => false))) continue;
      const disabled = (await option.getAttribute('aria-disabled')) === 'true'
        || (await option.isDisabled().catch(() => false));
      if (disabled) continue;
      await option.click();
      pickedPresentation = true;
      break;
    }
    assert.ok(pickedPresentation, 'La presentación de la flor/insumo no se pudo elegir.');
  }
  await dialog.waitFor({ state: 'detached', timeout: 15000 });
}

async function waitDraftList(page) {
  await page.getByTestId('draft-search').waitFor({ state: 'visible', timeout: 30000 });
}

async function openDraftListFromHome(page) {
  await page.getByTestId('home-quotes-all').waitFor({ state: 'visible', timeout: 20000 });
  await page.getByTestId('home-quotes-all').click();
  await waitDraftList(page);
}

async function expectNewRecord(lab, entity, knownIds, label) {
  const rows = await d1Records(lab, entity);
  const fresh = rows.filter((row) => !knownIds.has(row.id));
  assert.equal(fresh.length, 1, `${label}: se esperaba 1 registro nuevo en D1 (${entity}) y hay ${fresh.length}.`);
  knownIds.add(fresh[0].id);
  return fresh[0];
}

async function openMoreMenu(page) {
  const moreTitle = page.getByTestId('more-title');
  if (!(await moreTitle.isVisible().catch(() => false))) {
    const subpageBack = await visibleFirst(page, ['[data-testid="rules-page"] button.back']);
    if (subpageBack !== null) await subpageBack.click();
    else await clickTestId(page, 'tab-more');
  }
  await moreTitle.waitFor({ state: 'visible', timeout: 15000 });
}

async function openAgendaOrder(page, folio) {
  await clickTestId(page, 'tab-agenda');
  await page.getByTestId('agenda-page').waitFor({ state: 'visible', timeout: 20000 });
  // En teléfono la barra de periodo vive dentro del menú plegable de Agenda (v1.18).
  if (!(await page.getByTestId('ag-period-3').isVisible().catch(() => false))) {
    await clickTestId(page, 'ag-menu');
  }
  await clickTestId(page, 'ag-period-3');
  const row = page.getByTestId('ag-order').filter({ hasText: folio }).first();
  await row.waitFor({ state: 'visible', timeout: 20000 });
  await row.click();
  await page.getByTestId('order-detail').waitFor({ state: 'visible', timeout: 20000 });
}

function assertNoPrivateCostInPublic(publicText, caption, costCents, privateImageKey) {
  assert.ok(publicText && publicText.trim().length > 0, 'La cotización compartida debe tener texto público.');
  assert.ok(publicText.includes(MAIN_DESCRIPTION), 'El texto público debe incluir la descripción para la clienta.');
  assert.ok(publicText.includes('Anticipo'), 'El texto público debe mostrar el anticipo al cliente.');
  const combined = `${publicText}\n${caption}`;
  assert.ok(
    !/costo|cuesta|ganancia|ganas|margen|proveedor|precio efectivo interno/i.test(combined),
    'El texto/caption compartido filtró vocabulario de costos internos.',
  );
  const costText = publicMoney(costCents);
  assert.ok(!combined.includes(costText), `El texto compartido incluyó el costo interno ${costText}.`);
  if (privateImageKey) {
    assert.ok(!combined.includes(privateImageKey), 'El texto compartido incluyó la clave de la foto privada.');
  }
}

/**
 * Recorrido J1 montado sobre la app taller real, Worker local y D1 real.
 * No crea procesos, no abre páginas externas y no escribe resultados por fuera de la UI.
 */
export async function runJourney1({ page, context, lab, origin }) {
  assert.ok(page, 'runJourney1 requiere page de Playwright.');
  assert.ok(lab?.db, 'runJourney1 requiere lab.db para verificar D1.');
  assert.ok(origin, 'runJourney1 requiere origin local.');
  assert.ok(context, 'runJourney1 requiere context de Playwright.');

  await waitSynced(page);
  await page.getByTestId('workshop-frame').waitFor({ state: 'visible', timeout: 30000 });

  // D1 limpio de resultados: el arnés solo pudo preparar identidad y catálogo.
  const baselineCounts = await d1Counts(lab);
  assert.equal(baselineCounts.quote ?? 0, 0, 'El arnés no debe presembrar cotizaciones.');
  assert.equal(baselineCounts.order ?? 0, 0, 'El arnés no debe presembrar pedidos.');
  assert.equal(baselineCounts.payment ?? 0, 0, 'El arnés no debe presembrar pagos.');
  assert.ok((baselineCounts.model ?? 0) > 0, 'El arnés debe preparar al menos un ramo activo en el catálogo.');
  assert.ok((baselineCounts.material ?? 0) > 0, 'El arnés debe preparar al menos una flor o insumo en el catálogo.');
  const baselineAppliedOps = Number((await d1All(lab, 'SELECT COUNT(*) AS n FROM applied_ops'))[0]?.n ?? 0);

  // 1. Clienta ficticia de Instagram con nota interna.
  await clickTestId(page, 'tab-clients');
  await page.getByTestId('client-new').waitFor({ state: 'visible', timeout: 20000 });
  await page.getByTestId('client-new').click();
  await page.getByTestId('client-name').waitFor({ state: 'visible', timeout: 15000 });
  await page.getByTestId('client-name').fill(CLIENT_NAME);
  await page.getByTestId('client-channel').selectOption('instagram');
  const instagramField = page.getByTestId('client-instagram');
  let instagramHandleStored = false;
  if (await instagramField.count() > 0 && await instagramField.isVisible().catch(() => false)) {
    await instagramField.fill(`@${INSTAGRAM_HANDLE}`);
    instagramHandleStored = true;
  }
  await page.getByTestId('client-notes').fill('Datos ficticios J1. Referencia privada de Instagram solo para prueba local.');
  await page.getByTestId('client-save').click();
  await page.getByTestId('client-profile').waitFor({ state: 'visible', timeout: 30000 });
  assert.ok((await page.getByTestId('client-profile').innerText()).includes(CLIENT_NAME), 'La ficha guardada debe mostrar a la clienta ficticia.');
  await waitSynced(page);
  const client = (await d1Records(lab, 'client')).find((row) => row.fields.name === CLIENT_NAME);
  assert.ok(client, 'La clienta ficticia debe existir en D1 tras guardarla.');
  assert.equal(client.fields.channel, 'instagram', 'La clienta debe quedar con canal Instagram.');
  assert.equal(client.fields.createdBy, lab.link.uid, 'La clienta debe registrar como autora a la sesión sintáctica.');
  if (instagramHandleStored) assert.equal(client.fields.instagramHandle117, INSTAGRAM_HANDLE, 'El usuario de Instagram ficticio debe persistir en D1.');
  const clientId = client.id;

  const knownQuoteIds = new Set((await d1Records(lab, 'quote')).map((row) => row.id));

  // 2a. Cotizar desde un ramo del catálogo, con variante, receta, precio, foto privada ficticia y clienta.
  await clickTestId(page, 'tab-home');
  await page.getByTestId('home-catalog-mode').waitFor({ state: 'visible', timeout: 20000 });
  await page.getByTestId('home-catalog-mode').click();
  await page.getByTestId('catalog-title').waitFor({ state: 'visible', timeout: 20000 });
  const firstCard = page.getByTestId('home-card-0').first();
  await firstCard.waitFor({ state: 'visible', timeout: 20000 });
  await firstCard.click();
  await page.getByTestId('editor-body').waitFor({ state: 'visible', timeout: 20000 });
  await page.getByTestId('editor-qty-0').waitFor({ state: 'visible', timeout: 15000 });
  const mainVariant = await chooseEditorVariant(page);

  const qty0 = page.getByTestId('editor-qty-0');
  const qtyBefore = await qty0.inputValue();
  await clickTestId(page, 'editor-plus-0');
  await page.waitForFunction((before) => {
    const node = document.querySelector('[data-testid="editor-qty-0"]');
    return node && node.value !== before;
  }, qtyBefore, { timeout: 10000 });
  const editedQty = (await qty0.inputValue()).trim();

  const rulesButtons = page.locator('[data-testid^="editor-rule-"]');
  const ruleCount = await rulesButtons.count();
  if (ruleCount > 1) {
    await rulesButtons.nth(1).click();
    await page.waitForFunction(() => document.querySelector('[data-testid="editor-rule-1"]')?.getAttribute('aria-pressed') === 'true', undefined, { timeout: 10000 });
  }

  await fillEditorJobAndDescription(page, MAIN_JOB, MAIN_DESCRIPTION);
  await setEditorChannelInstagram(page);

  const editorCostText = await editorCostLabel(page);
  const totalText = (await page.getByTestId('editor-total').innerText()).trim();
  const editorTotalCents = centsFromMoney(totalText);
  assert.ok(editorTotalCents && editorTotalCents > 0, `El editor debe mostrar un precio final válido (vio ${totalText}).`);
  assert.ok(!/revisar/i.test(totalText), 'El precio del ramo elegido no debe quedar por revisar.');

  await page.getByTestId('editor-save').click();
  await openDraftListFromHome(page);
  await waitSynced(page);
  const main = await expectNewRecord(lab, 'quote', knownQuoteIds, 'Cotización desde un ramo');
  assert.equal(main.fields.entry, 'modelo', 'La entrada desde catálogo debe quedar como entry=modelo.');
  assert.equal(main.fields.status, 'borrador', 'El primer guardado debe quedar como borrador.');
  assert.equal(main.fields.clientId ?? null, null, 'La clienta se elige al Apartar, no dentro del editor.');
  assert.equal(main.fields.createdBy, lab.link.uid, 'La cotización debe registrar a la sesión como autora.');
  assert.ok(main.fields.modelId, 'La cotización desde catálogo debe conservar modelId.');
  assert.equal(main.fields.finalPriceCents, editorTotalCents, 'El precio final en D1 debe coincidir con el editor.');
  assert.ok(main.fields.costCents > 0, 'El costo interno debe existir y ser positivo.');
  assert.ok(main.fields.costCents < main.fields.finalPriceCents, 'El costo interno debe ser menor al precio final para probar la privacidad al compartir.');
  assert.equal(centsFromMoney(editorCostText), main.fields.costCents, 'El costo mostrado en el editor debe coincidir con D1.');
  const mainModel = await d1Record(lab, 'model', String(main.fields.modelId));
  assert.ok(mainModel, 'El ramo elegido debe existir en D1.');
  let expectedVariantId = null;
  if (mainVariant !== null && mainVariant.index > 0) {
    const variants = jsonArray(mainModel.fields.variants);
    const variant = variants.find((entry) => entry && entry.label === mainVariant.label) ?? variants[mainVariant.index - 1];
    assert.ok(variant && typeof variant.id === 'string' && variant.id.length > 0, `No se encontró en D1 la variante elegida #${mainVariant.index} ("${mainVariant.label}").`);
    expectedVariantId = String(variant.id);
  }
  assert.equal(main.fields.variantId, expectedVariantId, 'La variante elegida debe quedar persistida en D1.');
  const mainLines = jsonArray(main.fields.lines);
  assert.ok(mainLines.length >= 1, 'La receta del ramo debe tener al menos una línea.');
  assert.equal(Number(String(mainLines[0].qty).replace(',', '.')), Number(editedQty.replace(',', '.')), 'La cantidad ajustada en la receta debe persistir en D1.');
  const mainQuoteId = main.id;

  // 2b. Cotizar por presupuesto (monto) con la oferta elegida.
  await returnToHome(page);
  await page.getByTestId('home-budget').waitFor({ state: 'visible', timeout: 20000 });
  await page.getByTestId('home-budget').click();
  await page.getByTestId('budget-input').waitFor({ state: 'visible', timeout: 15000 });
  await clickTestId(page, 'budget-800');
  const budgetOffer = page.getByTestId('budget-offer-0').first();
  await budgetOffer.waitFor({ state: 'visible', timeout: 20000 });
  await budgetOffer.click();
  await page.getByTestId('editor-body').waitFor({ state: 'visible', timeout: 20000 });
  await page.getByTestId('editor-qty-0').waitFor({ state: 'visible', timeout: 15000 });
  await chooseEditorVariant(page);
  await clickTestId(page, 'editor-plus-0');
  await fillEditorJobAndDescription(page, BUDGET_JOB, 'Opción ficticia elegida por presupuesto.');
  const budgetTotalText = (await page.getByTestId('editor-total').innerText()).trim();
  const budgetTotalCents = centsFromMoney(budgetTotalText);
  assert.ok(budgetTotalCents && budgetTotalCents > 0, 'La cotización por presupuesto debe tener precio final.');
  await page.getByTestId('editor-save').click();
  await openDraftListFromHome(page);
  await waitSynced(page);
  const budgetQuote = await expectNewRecord(lab, 'quote', knownQuoteIds, 'Cotización por presupuesto');
  assert.equal(budgetQuote.fields.entry, 'presupuesto', 'La entrada por monto debe quedar como entry=presupuesto.');
  assert.equal(budgetQuote.fields.status, 'borrador');
  assert.equal(budgetQuote.fields.budgetCents, 80000, 'El presupuesto elegido debe ser $800.00 en centavos.');
  assert.ok(budgetQuote.fields.modelId, 'La oferta por presupuesto debe conservar el ramo elegido.');
  assert.equal(budgetQuote.fields.finalPriceCents, budgetTotalCents, 'El precio final por presupuesto debe coincidir con D1.');
  assert.ok(jsonArray(budgetQuote.fields.lines).length >= 1, 'La cotización por presupuesto debe conservar receta.');
  const budgetQuoteId = budgetQuote.id;

  // 2c. Cotizar ramo especial desde cero con flores e insumos del catálogo.
  await returnToHome(page);
  await page.getByTestId('home-start').waitFor({ state: 'visible', timeout: 20000 });
  await page.getByTestId('home-start').click();
  await page.getByTestId('editor-body').waitFor({ state: 'visible', timeout: 20000 });
  await addSupplyLine(page, BOOT_MATERIAL_ID);
  await addSupplyLine(page, BOOT_SUPPLY_ID);
  await page.getByTestId('editor-qty-0').waitFor({ state: 'visible', timeout: 15000 });
  await clickTestId(page, 'editor-plus-0');
  await fillEditorJobAndDescription(
    page,
    SPECIAL_JOB,
    'Ramo especial ficticio con flores e insumos de prueba.',
    SPECIAL_JOB,
  );
  const specialTotalText = (await page.getByTestId('editor-total').innerText()).trim();
  const specialTotalCents = centsFromMoney(specialTotalText);
  assert.ok(specialTotalCents && specialTotalCents > 0, 'El ramo especial debe tener precio final tras agregar receta.');
  await page.getByTestId('editor-save').click();
  await openDraftListFromHome(page);
  await waitSynced(page);
  const specialQuote = await expectNewRecord(lab, 'quote', knownQuoteIds, 'Ramo especial');
  assert.equal(specialQuote.fields.entry, 'cero', 'La entrada desde cero debe quedar como entry=cero.');
  assert.equal(specialQuote.fields.status, 'borrador');
  assert.equal(specialQuote.fields.modelId, null, 'El ramo especial no tiene ramo de catálogo detrás.');
  assert.ok(jsonArray(specialQuote.fields.lines).length >= 2, 'El ramo especial debe conservar al menos dos líneas de receta.');
  assert.equal(specialQuote.fields.finalPriceCents, specialTotalCents, 'El precio del ramo especial debe coincidir con D1.');
  const specialQuoteId = specialQuote.id;
  assert.equal((await d1Records(lab, 'quote')).length, 3, 'Deben existir exactamente tres cotizaciones de ensayo.');

  // 3. Abrir el borrador principal, compartir sin costos privados, confirmar envío.
  const mainRow = page.getByTestId(`draft-row-${mainQuoteId}`);
  await mainRow.waitFor({ state: 'visible', timeout: 20000 });
  await mainRow.click();
  await page.getByTestId('editor-body').waitFor({ state: 'visible', timeout: 20000 });
  await openEditorDetails(page);
  assert.equal(await page.getByTestId('editor-channel').getAttribute('aria-label'), 'Canal: Instagram', 'El editor reabierto debe conservar canal Instagram.');
  const reopenedJob = page.getByTestId('editor-job');
  if (!(await reopenedJob.isVisible().catch(() => false))) {
    await page.getByTestId('editor-job-toggle').click();
  }
  await reopenedJob.waitFor({ state: 'visible', timeout: 10000 });
  assert.equal(await reopenedJob.inputValue(), MAIN_JOB, 'El editor reabierto debe conservar el nombre del encargo.');
  assert.equal(await page.getByTestId('editor-description').inputValue(), MAIN_DESCRIPTION, 'El editor reabierto debe conservar la descripción para la clienta.');
  await closeEditorDetails(page);

  await clickTestId(page, 'editor-preview');
  const reviewDialog = page.getByTestId('review-dialog');
  await reviewDialog.waitFor({ state: 'visible', timeout: 30000 });
  const reviewPhoto = page.getByTestId('review-photo-0');
  await reviewPhoto.waitFor({ state: 'visible', timeout: 20000 });
  await attachPrivatePhotoFromReview(page);
  assert.notEqual(await reviewPhoto.inputValue(), 'attached', 'La referencia privada se elige como foto nueva en la tarjeta, no como adjunto legado.');
  assert.equal(await reviewPhoto.inputValue(), 'chosen', 'La foto privada ficticia debe quedar elegida para la tarjeta.');
  await page.waitForFunction((description) => {
    const ready = document.querySelector('[data-testid="review-ready"]');
    const publicNode = document.querySelector('#public');
    return Boolean(ready) && Boolean(publicNode && (publicNode.textContent ?? '').includes(description));
  }, MAIN_DESCRIPTION, { timeout: 30000 });
  const publicText = (await page.locator('#public').textContent()) ?? '';
  const caption = (await reviewDialog.locator('.note').first().textContent()) ?? '';
  assert.ok(await page.getByTestId('review-share').isEnabled(), 'El botón de compartir tarjeta debe estar disponible.');
  await clickTestId(page, 'review-confirm');
  await page.getByTestId('review-undo').waitFor({ state: 'visible', timeout: 20000 });
  await clickTestId(page, 'review-close');
  await reviewDialog.waitFor({ state: 'detached', timeout: 20000 });
  await waitDraftList(page);
  await waitSynced(page);
  const mainSent = await d1Record(lab, 'quote', mainQuoteId);
  assert.equal(mainSent.fields.status, 'enviada', 'Tras "Ya la envié" la cotización debe quedar enviada.');
  assert.ok(typeof mainSent.fields.sent117 === 'string' && mainSent.fields.sent117.length > 0, 'D1 debe guardar la confirmación de envío.');
  assert.ok(typeof mainSent.fields.sentAt === 'string' && mainSent.fields.sentAt.length > 0, 'D1 debe guardar la fecha de envío.');
  assert.ok(typeof mainSent.fields.validUntil === 'string' && mainSent.fields.validUntil.length > 0, 'D1 debe guardar la vigencia.');
  assert.equal(mainSent.fields.shareImage, false, 'Compartir la tarjeta no debe marcar consentimiento de foto de referencia.');
  const sentImageKeys = jsonArray(mainSent.fields.imageKeys);
  assert.ok(sentImageKeys.length >= 1 && /^[0-9a-f]{32}$/.test(String(sentImageKeys[0])), 'La referencia privada ficticia debe quedar con clave en imageKeys.');
  const privateImageKey = String(sentImageKeys[0]);
  assert.ok(String(mainSent.fields.sent117 ?? '').includes(privateImageKey), 'La referencia privada debe seguir guardada en la confirmación enviada.');
  assertNoPrivateCostInPublic(publicText, caption, main.fields.costCents, privateImageKey);

  // 4. Aceptar la opción cotizada y abrir Apartar.
  const sentRow = page.getByTestId(`draft-row-${mainQuoteId}`);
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
  await page.getByTestId('book-confirm').waitFor({ state: 'visible', timeout: 15000 });
  await waitSynced(page);
  const mainAccepted = await d1Record(lab, 'quote', mainQuoteId);
  const acceptedAnswer = mainAccepted.fields.answer117 ? parseFields(mainAccepted.fields.answer117) : null;
  assert.equal(acceptedAnswer?.kind, 'accepted', 'D1 debe registrar la aceptación de la opción.');
  assert.equal((await d1Records(lab, 'order')).length, 0, 'Aceptar todavía no debe crear pedido.');

  // 5. Reglas de compra y anticipo con registro verificable (Apartar v1.18 por hojas).
  const booking = page.getByTestId('book-page');
  await chooseBookingClient(page, clientId);
  assert.ok((await booking.locator('.b118-para').innerText()).includes(CLIENT_NAME), 'Apartar debe mostrar la clienta elegida de la ficha.');
  assert.equal(await booking.locator('[id="b.channel"]').inputValue(), 'instagram', 'El canal de la clienta debe ser Instagram en Apartar.');
  const futureDay = await page.evaluate(() => {
    const date = new Date();
    date.setDate(date.getDate() + 4);
    const pad = (value) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  });

  await clickTestId(page, 'book-row-when');
  const whenSheet = page.getByTestId('book-sheet-when');
  await whenSheet.waitFor({ state: 'visible', timeout: 15000 });
  await page.locator('[id="b.day"]').fill(futureDay);
  await page.locator('[id="b.hour"]').fill('12:00');
  await page.waitForFunction((day) => {
    return document.querySelector('[id="b.day"]')?.value === day
      && document.querySelector('[id="b.hour"]')?.value === '12:00';
  }, futureDay, { timeout: 10000 });
  await clickTestId(page, 'book-when-done');
  await whenSheet.waitFor({ state: 'detached', timeout: 15000 });

  // Intento inválido: sin anticipo suficiente debe señalar reglas y no escribir pedido.
  await page.getByTestId('book-confirm').click();
  await waitText(page, 'Escribe el motivo de la excepción para continuar.', 15000);
  assert.equal((await d1Records(lab, 'order')).length, 0, 'Un intento inválido no debe crear pedido en D1.');

  await clickTestId(page, 'book-row-pay');
  const paySheet = page.getByTestId('book-sheet-pay');
  await paySheet.waitFor({ state: 'visible', timeout: 15000 });
  const rulesNote = (await paySheet.locator('#rulesNote').innerText()).trim();
  assert.match(rulesNote, /Anticipo sugerido/i, 'Las reglas deben avisar el anticipo sugerido.');
  const advanceButton = paySheet.getByRole('group', { name: 'Pago inicial' })
    .getByRole('button', { name: /Anticipo\s+\d+\s*%/ })
    .first();
  await advanceButton.waitFor({ state: 'visible', timeout: 10000 });
  await advanceButton.click();
  await page.waitForFunction(() => {
    const input = document.querySelector('[id="b.amt"]');
    return input && Number(String(input.value).replace(',', '.')) > 0;
  }, undefined, { timeout: 10000 });
  await paySheet.locator('#rulesNote').getByText('El pedido cumple las reglas de compra.', { exact: true }).waitFor({ state: 'visible', timeout: 15000 });
  const advanceInput = await page.locator('[id="b.amt"]').inputValue();
  const advanceCents = centsFromAmountInput(advanceInput);
  await page.locator('[id="b.method"]').selectOption('efectivo');
  assert.equal(await page.locator('[id="b.method"]').inputValue(), 'efectivo');
  const paidAtInput = await page.locator('[id="b.at"]').inputValue();
  assert.match(paidAtInput, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, 'La fecha/hora del anticipo debe estar capturada.');
  await clickTestId(page, 'book-pay-done');
  await paySheet.waitFor({ state: 'detached', timeout: 15000 });
  const confirmLabel = await page.getByTestId('book-confirm').innerText();
  assert.match(confirmLabel, /Apartar con/i, 'El botón debe confirmar el apartado con el anticipo.');
  await page.getByTestId('book-confirm').click();
  await page.getByTestId('order-detail').waitFor({ state: 'visible', timeout: 30000 });
  await waitSynced(page);

  const orderRows = await d1Records(lab, 'order');
  assert.equal(orderRows.length, 1, 'Debe existir exactamente un pedido tras confirmar Apartar.');
  const order = orderRows[0];
  assert.equal(order.fields.quoteId, mainQuoteId, 'El pedido debe quedar ligado a la cotización principal.');
  assert.equal(order.fields.clientId, clientId, 'El pedido debe conservar la ficha de la clienta.');
  const mainBooked = await d1Record(lab, 'quote', mainQuoteId);
  assert.equal(mainBooked.fields.clientId, clientId, 'La cotización debe quedar ligada a la ficha de la clienta elegida al Apartar.');
  assert.equal(order.fields.state, 'confirmado', 'El pedido con anticipo debe nacer confirmado.');
  assert.equal(order.fields.modality, 'recoleccion', 'El pedido J1 se recoge en tienda.');
  assert.equal(order.fields.deliveryDate, futureDay, 'La fecha del pedido debe coincidir con Apartar.');
  assert.equal(order.fields.deliveryTime, '12:00', 'La hora de recolección debe quedar guardada.');
  assert.equal(order.fields.totalCents, main.fields.finalPriceCents, 'El total del pedido debe ser el precio cotizado.');
  assert.ok(order.fields.folio && typeof order.fields.folio === 'string', 'El pedido debe tener folio.');
  assert.equal(order.fields.createdBy, lab.link.uid, 'El pedido debe registrar a la sesión como creadora.');
  const orderBooking = parseFields(order.fields.booking117);
  assert.equal(orderBooking.buyer, CLIENT_NAME, 'Apartar debe guardar el nombre de quien encarga.');
  assert.equal(orderBooking.channel, 'Instagram', 'El canal del pedido debe ser Instagram.');
  assert.equal(orderBooking.job, MAIN_JOB, 'El encargo interno debe viajar al pedido.');
  assert.ok(orderBooking.paidAt, 'El pedido debe registrar la fecha efectiva del anticipo.');
  assert.equal(orderBooking.reason, '', 'Un pedido que cumple reglas no requiere motivo de excepción.');
  const orderOverrides = jsonArray(order.fields.ruleOverrides);
  assert.equal(orderOverrides.length, 0, 'No debe quedar una excepción de reglas cuando el pedido cumple.');
  const orderHistory = jsonArray(order.fields.stateHistory);
  assert.equal(orderHistory.length, 0, 'El pedido recién apartado aún no tiene cambios de estado.');

  const setting = await d1Record(lab, 'setting', 'global');
  assert.ok(setting, 'Debe existir el ajuste global en D1.');
  const depositPercent = Number(setting.fields.depositPercent);
  const expectedAdvanceCents = expectedAdvance(order.fields.totalCents, depositPercent);
  assert.equal(advanceCents, expectedAdvanceCents, 'El anticipo debe ser el porcentaje sugerido por las reglas.');
  const paymentRows = await d1Records(lab, 'payment');
  assert.equal(paymentRows.length, 1, 'El anticipo debe crear exactamente un pago.');
  const advancePayment = paymentRows[0];
  assert.equal(advancePayment.fields.orderId, order.id, 'El pago debe apuntar al pedido.');
  assert.equal(advancePayment.fields.amountCents, expectedAdvanceCents, 'El importe del anticipo debe coincidir con el sugerido.');
  assert.equal(advancePayment.fields.method, 'efectivo', 'La forma de pago debe quedar guardada.');
  assert.equal(advancePayment.fields.createdBy, lab.link.uid, 'El pago debe registrar quién lo capturó.');
  assert.match(String(advancePayment.fields.effectiveDate ?? ''), /^\d{4}-\d{2}-\d{2}$/, 'El pago debe guardar fecha efectiva.');
  assert.equal(advancePayment.fields.reverses, null, 'El anticipo no debe ser una reversa.');
  assert.ok(order.fields.totalCents - expectedAdvanceCents > 0, 'Debe quedar saldo pendiente tras el anticipo.');
  const orderQuoteMap = await d1All(lab, 'SELECT order_id FROM order_quote WHERE quote_id = ?', mainQuoteId);
  assert.equal(orderQuoteMap[0]?.order_id, order.id, 'El vínculo cotización-pedido debe existir en D1.');
  const folioRow = await d1All(lab, 'SELECT folio FROM folios WHERE order_id = ?', order.id);
  assert.equal(folioRow[0]?.folio, order.fields.folio, 'El folio del pedido debe estar reservado en D1.');

  const orderDetail = page.getByTestId('order-detail');
  const detailText = await orderDetail.innerText();
  assert.ok(detailText.includes(CLIENT_NAME), 'El detalle debe mostrar a la clienta.');
  assert.ok(detailText.includes(order.fields.folio), 'El detalle debe mostrar el folio.');
  assert.match(detailText, /apartado/i, 'El detalle debe mostrar el pedido apartado.');
  assert.match(detailText, /Efectivo/, 'El detalle debe mostrar la forma del anticipo.');
  assert.ok(detailText.includes('Recoge en tienda'), 'El detalle debe indicar recolección en tienda.');

  // 6. Reglas, producción/materiales y compras existentes.
  await openMoreMenu(page);
  await clickTestId(page, 'more-rules');
  await page.getByTestId('rules-page').waitFor({ state: 'visible', timeout: 20000 });
  assert.equal((await page.getByTestId('rules-title').innerText()).trim(), 'Reglas y precios');
  assert.equal(await page.getByTestId('rules-advance').inputValue(), String(depositPercent), 'Reglas debe mostrar el anticipo vigente.');
  assert.ok(Number(await page.getByTestId('rules-days').inputValue()) > 0, 'Reglas debe mostrar los días de anticipación.');
  assert.equal(await page.getByTestId('rules-settle').isChecked(), Boolean(setting.fields.settleBeforeShipping), 'Reglas debe reflejar si se liquida antes de entregar.');
  await openMoreMenu(page);

  await clickTestId(page, 'more-stock');
  await page.getByTestId('stock-row').first().waitFor({ state: 'visible', timeout: 20000 });
  const orderLines = jsonArray(order.fields.lines);
  const materialIds = [...new Set(orderLines
    .filter((line) => line && line.type === 'material' && typeof line.materialId === 'string')
    .map((line) => line.materialId))];
  assert.ok(materialIds.length >= 1, 'La receta del pedido debe contener materiales del catálogo.');
  const stockIds = await page.getByTestId('stock-row').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-material-id')));
  for (const materialId of materialIds) {
    assert.ok(stockIds.includes(materialId), `Flores e insumos debe listar el material ${materialId} de la receta.`);
  }
  await clickTestId(page, 'stock-purchases');
  await page.getByTestId('buy-page').waitFor({ state: 'visible', timeout: 20000 });
  const waitBuyContent = async () => {
    await page.waitForFunction(() => {
      const node = document.querySelector('[data-testid="buy-page"]');
      if (!node || node.getAttribute('aria-busy') === 'true') return false;
      const text = node.innerText ?? node.textContent ?? '';
      return Boolean(node.querySelector('[data-testid="buy-check"]'))
        || text.includes('Tienes todo para estos pedidos.')
        || text.includes('Sin pedidos por preparar');
    }, undefined, { timeout: 20000 });
  };
  await waitBuyContent();
  await clickTestId(page, 'buy-period-3');
  await waitBuyContent();
  const buyCheck = page.getByTestId('buy-check').first();
  let purchaseMarked = false;
  if (await buyCheck.count() > 0 && await buyCheck.isVisible().catch(() => false)) {
    const shelfBefore = (await d1Record(lab, 'setting', 'global')).fields.shelf117 ?? null;
    await buyCheck.click();
    await page.waitForFunction(() => {
      const pageNode = document.querySelector('[data-testid="buy-page"]');
      const check = document.querySelector('[data-testid="buy-check"]');
      if (!pageNode || !check || check.checked !== true || pageNode.getAttribute('aria-busy') === 'true') return false;
      const statuses = Array.from(pageNode.querySelectorAll('[role="status"]'));
      return statuses.some((node) => /^[1-9]\d*\s+de\s+\d+\s+en bolsa$/i.test((node.innerText ?? node.textContent ?? '').trim()));
    }, undefined, { timeout: 20000 });
    await waitSynced(page);
    const shelfAfter = (await d1Record(lab, 'setting', 'global')).fields.shelf117 ?? null;
    assert.notEqual(shelfAfter, shelfBefore, 'Marcar compra en Compras debe persistir el ajuste en D1.');
    purchaseMarked = true;
  } else {
    await waitText(page, 'Tienes todo para estos pedidos.');
  }
  await openAgendaOrder(page, order.fields.folio);

  // 7. Producción y entrega con saldo liquidado.
  const nextButton = page.getByTestId('order-next');
  await nextButton.waitFor({ state: 'visible', timeout: 15000 });
  assert.match(await nextButton.innerText(), /Empezar a preparar/i);
  await nextButton.click();
  await page.waitForFunction(() => document.querySelector('[data-testid="order-next"]')?.textContent?.includes('Marcar listo'), undefined, { timeout: 20000 });
  await waitSynced(page);
  let orderD1 = await d1Record(lab, 'order', order.id);
  assert.equal(orderD1.fields.state, 'en_produccion', 'D1 debe registrar el pedido en producción.');
  assert.equal(jsonArray(orderD1.fields.stateHistory).length, 1, 'El historial debe registrar el primer avance.');

  await page.getByTestId('order-next').click();
  await page.waitForFunction(() => {
    const pay = document.querySelector('[data-testid="order-pay"]');
    const payText = pay?.textContent ?? '';
    return Boolean(pay)
      && payText.includes('Cobrar')
      && payText.includes('y entregar')
      && Boolean(document.querySelector('[data-testid="order-deliver-balance"]'));
  }, undefined, { timeout: 20000 });
  await waitSynced(page);
  orderD1 = await d1Record(lab, 'order', order.id);
  assert.equal(orderD1.fields.state, 'listo', 'D1 debe registrar el pedido listo.');
  assert.equal(jsonArray(orderD1.fields.stateHistory).length, 2, 'El historial debe registrar el segundo avance.');

  await page.getByTestId('order-pay').click();
  const payDialog = page.locator('dialog.pay117');
  await payDialog.waitFor({ state: 'visible', timeout: 15000 });
  assert.match(await payDialog.innerText(), /Liquidar pedido/);
  const remainingBalance = order.fields.totalCents - expectedAdvanceCents;
  const amountField = page.getByTestId('order-amount');
  assert.equal(centsFromAmountInput(await amountField.inputValue()), remainingBalance, 'La liquidación debe proponer el saldo exacto.');
  await page.locator('dialog.pay117 select[name="method"]').selectOption('transferencia');
  await clickTestId(page, 'order-payment-confirm');
  await payDialog.waitFor({ state: 'detached', timeout: 20000 });
  await waitSynced(page);
  const paymentRowsAfterSettle = await d1Records(lab, 'payment');
  assert.equal(paymentRowsAfterSettle.length, 2, 'La liquidación debe agregar un segundo pago sin tocar el anticipo.');
  const settlePayment = paymentRowsAfterSettle.find((row) => row.id !== advancePayment.id);
  assert.equal(settlePayment.fields.amountCents, remainingBalance, 'El pago de liquidación debe cubrir exactamente el saldo.');
  assert.equal(settlePayment.fields.method, 'transferencia', 'La forma del pago de liquidación debe persistir.');
  assert.equal(settlePayment.fields.createdBy, lab.link.uid, 'La liquidación debe registrar quién la capturó.');
  assert.match(String(settlePayment.fields.effectiveDate ?? ''), /^\d{4}-\d{2}-\d{2}$/, 'La liquidación debe guardar fecha efectiva.');
  assert.equal((await d1Record(lab, 'payment', advancePayment.id)).fields.amountCents, expectedAdvanceCents, 'El anticipo no debe editarse al liquidar.');
  orderD1 = await d1Record(lab, 'order', order.id);
  assert.equal(orderD1.fields.state, 'listo', 'Liquidar no debe cambiar el estado de producción.');

  await page.waitForFunction(() => document.querySelector('[data-testid="order-next"]')?.textContent?.includes('Confirmar recolección'), undefined, { timeout: 20000 });
  await page.getByTestId('order-next').click();
  await payDialog.waitFor({ state: 'visible', timeout: 15000 });
  assert.match(await payDialog.innerText(), /Registrar entrega/);
  assert.equal(await page.getByTestId('delivery-other').isChecked(), false, 'La recolección en tienda no debe marcar entrega a otra persona.');
  await clickTestId(page, 'delivery-confirm');
  await payDialog.waitFor({ state: 'detached', timeout: 20000 });
  await page.waitForFunction(() => document.querySelector('[data-testid="order-detail"]')?.textContent?.includes('Entregado'), undefined, { timeout: 20000 });
  await waitSynced(page);
  orderD1 = await d1Record(lab, 'order', order.id);
  assert.equal(orderD1.fields.state, 'entregado', 'D1 debe registrar el pedido entregado.');
  assert.equal(orderD1.fields.receiverName ?? null, null, 'La recolección por la clienta no requiere anotar a otra persona.');
  assert.equal(orderD1.fields.receiverRelation ?? null, null, 'La recolección en tienda no guarda relación de entrega.');
  assert.equal(orderD1.fields.deliveryCapturedBy, lab.link.uid, 'D1 debe guardar quién capturó la entrega.');
  assert.ok(typeof orderD1.fields.deliveredAt === 'string' && orderD1.fields.deliveredAt.length > 0, 'D1 debe guardar la fecha/hora de entrega.');
  assert.equal(jsonArray(orderD1.fields.deliveryHistory).length, 1, 'La entrega debe quedar en el historial de entregas.');
  assert.equal(jsonArray(orderD1.fields.stateHistory).length, 3, 'El historial debe registrar los tres avances hasta entregado.');
  assert.equal((await d1Records(lab, 'payment')).length, 2, 'La entrega no debe crear ni borrar pagos.');
  assert.equal(orderD1.fields.totalCents, order.fields.totalCents, 'La entrega no debe alterar el total.');

  // Comprobante con folio y pago completo.
  await clickTestId(page, 'order-receipt');
  const receipt = page.getByTestId('order-paper');
  await receipt.waitFor({ state: 'visible', timeout: 15000 });
  const receiptText = await receipt.innerText();
  assert.ok(receiptText.includes(order.fields.folio), 'El comprobante debe mostrar el folio del pedido.');
  assert.match(receiptText, /Pago completo/, 'El comprobante final debe indicar pago completo.');
  await clickTestId(page, 'receipt-close');
  await receipt.waitFor({ state: 'detached', timeout: 15000 });

  // 8. Ventas por temporada sobre la fecha de entrega del pedido.
  await openMoreMenu(page);
  await clickTestId(page, 'more-season');
  await page.getByTestId('sales-page').waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForFunction(() => {
    const pageNode = document.querySelector('[data-testid="sales-page"]');
    return pageNode && !(pageNode.textContent ?? '').includes('Cargando ventas');
  }, undefined, { timeout: 20000 });
  await page.getByTestId('sales-from').fill(futureDay);
  await page.getByTestId('sales-to').fill(futureDay);
  await page.waitForFunction((day) => {
    return document.querySelector('[data-testid="sales-from"]')?.value === day
      && document.querySelector('[data-testid="sales-to"]')?.value === day;
  }, futureDay, { timeout: 10000 });
  const salesTotal = page.getByTestId('sales-total');
  await salesTotal.waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForFunction((expected) => {
    const clean = (node) => {
      const raw = String(node?.textContent ?? '').replace(/[^\d.,-]/g, '').replace(/,/g, '');
      return raw === '' ? null : Math.round(Number(raw) * 100);
    };
    const total = clean(document.querySelector('[data-testid="sales-total"]'));
    const paid = clean(document.querySelector('[data-testid="sales-paid"]'));
    const balance = clean(document.querySelector('[data-testid="sales-balance"]'));
    return total === expected && paid === expected && balance === 0;
  }, orderD1.fields.totalCents, { timeout: 20000 });
  assert.equal(centsFromMoney(await salesTotal.innerText()), orderD1.fields.totalCents, 'Ventas por temporada debe sumar el total del pedido entregado.');
  assert.equal(centsFromMoney(await page.getByTestId('sales-paid').innerText()), orderD1.fields.totalCents, 'Ventas por temporada debe reflejar el total cobrado.');
  assert.equal(centsFromMoney(await page.getByTestId('sales-balance').innerText()), 0, 'Ventas por temporada no debe dejar saldo.');
  assert.ok(await page.getByTestId('sales-ranking').isVisible(), 'Ventas por temporada debe mostrar el ranking de ramos.');

  // 9. Historial de la clienta: pedido entregado y cotizaciones.
  await clickTestId(page, 'tab-clients');
  const savedClientRow = page.getByTestId('client-row').filter({ hasText: CLIENT_NAME }).first();
  await savedClientRow.waitFor({ state: 'visible', timeout: 20000 });
  await savedClientRow.click();
  await page.getByTestId('client-profile').waitFor({ state: 'visible', timeout: 20000 });
  const profileText = await page.getByTestId('client-profile').innerText();
  assert.ok(profileText.includes(CLIENT_NAME), 'La ficha debe mostrar el nombre de la clienta.');
  const clientOrderRows = page.getByTestId('client-order-row');
  await clientOrderRows.first().waitFor({ state: 'visible', timeout: 15000 });
  const clientOrderLabels = await clientOrderRows.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label') ?? ''));
  assert.ok(clientOrderLabels.some((label) => /Entregado/i.test(label)), `El historial de la clienta debe mostrar el pedido entregado: ${clientOrderLabels.join(' | ')}`);
  const clientOrderTexts = await clientOrderRows.allInnerTexts();
  assert.ok(clientOrderTexts.some((text) => text.includes(order.fields.folio)), 'El historial debe mostrar el folio del pedido.');
  const pairedQuoteRows = page.getByTestId('client-paired-quote');
  await pairedQuoteRows.first().waitFor({ state: 'visible', timeout: 15000 });
  const pairedQuoteTexts = await pairedQuoteRows.allInnerTexts();
  assert.ok(
    pairedQuoteTexts.some((text) => /Con pedido|Enviada/i.test(text)),
    `La ficha debe conservar la cotización enviada de la clienta: ${pairedQuoteTexts.join(' | ')}`,
  );

  // 10. Recarga real (pull desde D1/IDB) y verificación de datos persistidos.
  const countsBeforeReload = await d1Counts(lab);
  const idsBeforeReload = {
    quotes: (await d1Records(lab, 'quote')).map((row) => row.id).sort(),
    orders: (await d1Records(lab, 'order')).map((row) => row.id).sort(),
    payments: (await d1Records(lab, 'payment')).map((row) => row.id).sort(),
  };
  await page.reload();
  const reloadedAttrs = await waitSynced(page);
  assert.equal(reloadedAttrs['data-orders'], '1', 'Tras recarga debe haber un pedido en la app.');
  assert.equal(reloadedAttrs['data-pending'], '0', 'Tras recarga no debe haber operaciones pendientes.');
  const countsAfterReload = await d1Counts(lab);
  assert.equal(countsAfterReload.quote, 3, 'D1 debe conservar las tres cotizaciones tras recargar.');
  assert.equal(countsAfterReload.order, 1, 'D1 debe conservar el pedido tras recargar.');
  assert.equal(countsAfterReload.payment, 2, 'D1 debe conservar los dos pagos tras recargar.');
  assert.deepEqual((await d1Records(lab, 'quote')).map((row) => row.id).sort(), idsBeforeReload.quotes, 'La recarga no debe duplicar cotizaciones.');
  assert.deepEqual((await d1Records(lab, 'order')).map((row) => row.id).sort(), idsBeforeReload.orders, 'La recarga no debe duplicar pedidos.');
  assert.deepEqual((await d1Records(lab, 'payment')).map((row) => row.id).sort(), idsBeforeReload.payments, 'La recarga no debe duplicar pagos.');
  assert.equal(countsAfterReload.client ?? 0, 1, 'D1 debe conservar exactamente la clienta creada.');
  assert.equal(countsBeforeReload.quote, countsAfterReload.quote);
  assert.equal(countsBeforeReload.order, countsAfterReload.order);
  assert.equal(countsBeforeReload.payment, countsAfterReload.payment);

  // La lista real de Mis cotizaciones relee las tres cotizaciones emparejadas desde IDB/D1 tras recargar.
  await openMoreMenu(page);
  await clickTestId(page, 'more-quotes');
  await waitDraftList(page);
  for (const quoteId of [mainQuoteId, budgetQuoteId, specialQuoteId]) {
    await page.getByTestId(`draft-row-${quoteId}`).waitFor({ state: 'visible', timeout: 20000 });
  }
  await returnToHome(page);

  await openAgendaOrder(page, order.fields.folio);
  const reloadedDetail = await page.getByTestId('order-detail').innerText();
  assert.ok(reloadedDetail.includes(CLIENT_NAME), 'Tras recarga el pedido debe seguir mostrando a la clienta.');
  assert.ok(reloadedDetail.includes(order.fields.folio), 'Tras recarga el pedido debe seguir mostrando el folio.');
  assert.match(reloadedDetail, /entregado/i, 'Tras recarga el pedido debe seguir entregado.');

  // Verificación de operaciones aplicadas en Worker/D1.
  const appliedOps = await d1All(lab, 'SELECT entity, entity_id FROM applied_ops');
  assert.ok(appliedOps.length > baselineAppliedOps, 'Worker local debe haber aplicado nuevas operaciones en D1.');
  // El anticipo inicial viaja dentro de la operación de creación del pedido; la liquidación sí tiene su propia operación.
  for (const [entity, id] of [
    ['quote', mainQuoteId],
    ['quote', budgetQuoteId],
    ['quote', specialQuoteId],
    ['order', order.id],
    ['payment', settlePayment.id],
  ]) {
    assert.ok(
      appliedOps.some((row) => row.entity === entity && row.entity_id === id),
      `D1 applied_ops debe contener ${entity}:${id}.`,
    );
  }

  return {
    journey: 'J1',
    clientId,
    clientName: CLIENT_NAME,
    instagramHandle: instagramHandleStored ? INSTAGRAM_HANDLE : null,
    quotes: {
      catalog: { id: mainQuoteId, finalPriceCents: main.fields.finalPriceCents, costCents: main.fields.costCents, variantId: main.fields.variantId ?? null },
      budget: { id: budgetQuoteId, budgetCents: budgetQuote.fields.budgetCents, finalPriceCents: budgetQuote.fields.finalPriceCents },
      special: { id: specialQuoteId, finalPriceCents: specialQuote.fields.finalPriceCents },
    },
    order: { id: order.id, folio: order.fields.folio, totalCents: order.fields.totalCents, deliveryDate: order.fields.deliveryDate, state: orderD1.fields.state },
    payments: {
      advance: { id: advancePayment.id, amountCents: advancePayment.fields.amountCents, method: advancePayment.fields.method, createdBy: advancePayment.fields.createdBy },
      settlement: { id: settlePayment.id, amountCents: settlePayment.fields.amountCents, method: settlePayment.fields.method, createdBy: settlePayment.fields.createdBy },
    },
    materials: { ids: materialIds, purchaseMarked },
    rules: { depositPercent, settleBeforeShipping: Boolean(setting.fields.settleBeforeShipping) },
    publicShare: { checked: true, includesPrivateImage: false, includesPrivateCost: false },
    reload: { quotes: countsAfterReload.quote, orders: countsAfterReload.order, payments: countsAfterReload.payment },
  };
}
