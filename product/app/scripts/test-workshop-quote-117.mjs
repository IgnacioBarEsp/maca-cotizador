import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { serveRouteFixture } from './web-route-fixture.mjs';

const APP_ID = 'maca-w7-lab-520';
const MATERIAL_ID = 's1';
const MODEL_ID = 'b1';
const QUOTE_NAME = 'Ramo sintetico';
const QUOTE_JOB = 'Evento sintetico';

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
      createdBy: 'synthetic-author',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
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

  const material = makeRecord('material', MATERIAL_ID, {
    name: 'Rosa',
    kind: 'flor',
    recipeUnit: 'pieza',
    packagePriceCents: 300,
    unitsPerPackage: 1,
    applyFactor: true,
    active: true,
    synonyms: JSON.stringify([]),
    notes: 'synthetic-notes',
    presentations: JSON.stringify([
      {
        id: 'pack',
        label: 'Pack',
        unitsPerPackage: 2,
        packagePriceCents: 400,
        active: true,
      },
    ]),
  });

  const zinnia = process.env.MACA_BUY_TEST === '1'
    ? makeRecord('material', 's2', {
        name: 'Zinnia',
        kind: 'flor',
        recipeUnit: 'pieza',
        packagePriceCents: 350,
        unitsPerPackage: 1,
        applyFactor: process.env.MACA_ADDITIONS_TEST === '1' ? false : true,
        active: true,
        synonyms: JSON.stringify([]),
        notes: 'synthetic-notes',
        presentations: JSON.stringify([
          {
            id: 'pack',
            label: 'Pack',
            unitsPerPackage: 2,
            packagePriceCents: 450,
            active: true,
          },
        ]),
      })
    : null;

  const model = makeRecord('model', MODEL_ID, {
    name: 'Ramo',
    active: true,
    recipe: JSON.stringify([
      {
        materialId: MATERIAL_ID,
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

  return [setting, material, model, ...(zinnia ? [zinnia] : [])];
}

function syntheticPresentationRecords() {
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

  const rosaA = makeRecord('material', 'ra', {
    name: 'Rosa A',
    kind: 'flor',
    recipeUnit: 'pieza',
    packagePriceCents: 500,
    unitsPerPackage: 1,
    applyFactor: true,
    active: true,
    synonyms: JSON.stringify([]),
    notes: 'synthetic-presentations',
    presentations: JSON.stringify([
      {
        id: 'grande',
        label: 'Grande',
        recipeUnit: 'caja',
        unitsPerPackage: 10,
        packagePriceCents: 1200,
        active: true,
      },
      {
        id: 'chica',
        label: 'Chica',
        recipeUnit: 'tallo',
        unitsPerPackage: 5,
        packagePriceCents: 700,
        active: true,
      },
      {
        id: 'pendiente',
        label: 'Jumbo',
        recipeUnit: 'manojo',
        unitsPerPackage: 20,
        packagePriceCents: null,
        active: true,
      },
    ]),
  });

  const rosaB = makeRecord('material', 'rb', {
    name: 'Rosa B',
    kind: 'flor',
    recipeUnit: 'pieza',
    packagePriceCents: 450,
    unitsPerPackage: 1,
    applyFactor: true,
    active: true,
    synonyms: JSON.stringify([]),
    notes: 'synthetic-presentations',
    presentations: JSON.stringify([
      {
        id: 'sencilla',
        label: 'Sencilla',
        recipeUnit: 'pieza',
        unitsPerPackage: 10,
        packagePriceCents: 900,
        active: true,
      },
      {
        id: 'doble',
        label: 'Doble',
        recipeUnit: 'pieza',
        unitsPerPackage: 20,
        packagePriceCents: 1600,
        active: true,
      },
    ]),
  });

  const cinta = makeRecord('material', 'ci', {
    name: 'Cinta',
    kind: 'insumo',
    recipeUnit: 'pieza',
    packagePriceCents: 250,
    unitsPerPackage: 1,
    applyFactor: true,
    active: true,
    synonyms: JSON.stringify([]),
    notes: 'synthetic-presentations',
    presentations: JSON.stringify([
      {
        id: 'rollo',
        label: 'Rollo',
        recipeUnit: 'pieza',
        unitsPerPackage: 1,
        packagePriceCents: 250,
        active: true,
      },
      {
        id: 'caja-inactiva',
        label: 'Caja',
        recipeUnit: 'caja',
        unitsPerPackage: 12,
        packagePriceCents: 2400,
        active: false,
      },
    ]),
  });

  const model = makeRecord('model', MODEL_ID, {
    name: 'Ramo',
    active: true,
    recipe: JSON.stringify([
      {
        materialId: 'ra',
        presentationId: 'grande',
        measure: 'unidad',
        qty: '2',
        alternatives: [],
      },
    ]),
    variants: JSON.stringify([
      { id: 'big', label: 'Grande', multiplier: '2' },
    ]),
  });

  return [setting, rosaA, rosaB, cinta, model];
}

function syntheticPresentationStockRecords() {
  const fixtureDay = '2026-12-18';
  const countedAt = Date.parse(`${fixtureDay}T09:00:00.000Z`);
  const makeCaseRecord = (entity, id, fields, seq) => ({
    ...makeRecord(entity, id, fields),
    seq,
  });
  const setting = makeCaseRecord('setting', 'global', {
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
    shelf117: JSON.stringify({
      v: 1,
      modes: [],
      counts: [
        [countedAt, 's1|tallo|p-rojo', 300],
        [countedAt, 's1|tallo|p-azul', 200],
      ],
      bought: [],
    }),
  }, 1);

  const material = makeCaseRecord('material', MATERIAL_ID, {
    name: 'Rosa',
    kind: 'flor',
    recipeUnit: 'tallo',
    packagePriceCents: 1000,
    unitsPerPackage: 10,
    applyFactor: false,
    active: true,
    synonyms: JSON.stringify([]),
    notes: 'synthetic-presentation-stock',
    colors: JSON.stringify([
      { id: 'rojo', label: 'Rojo', hex: '#dc2626', active: true },
      { id: 'azul', label: 'Azul', hex: '#2563eb', active: true },
    ]),
    presentations: JSON.stringify([
      {
        id: 'p-rojo',
        label: 'Paquete',
        size: 'Grande',
        colorId: 'rojo',
        recipeUnit: 'tallo',
        unitsPerPackage: 10,
        packagePriceCents: 1000,
        active: true,
      },
      {
        id: 'p-azul',
        label: 'Paquete',
        size: 'Chico',
        colorId: 'azul',
        recipeUnit: 'tallo',
        unitsPerPackage: 20,
        packagePriceCents: 1800,
        active: true,
      },
    ]),
  }, 2);

  const order = makeCaseRecord('order', 'pedido-presentaciones-612', {
    quoteId: 'cotizacion-presentaciones-612',
    clientId: null,
    modelId: null,
    origin: 'mostrador',
    description: 'Pedido sintetico de presentaciones',
    folio: 'D42-0612',
    folioReview: false,
    itemsCents: 2800,
    shippingCents: 0,
    totalCents: 2800,
    state: 'confirmado',
    stateHistory: JSON.stringify([]),
    modality: 'recoleccion',
    deliveryDate: fixtureDay,
    shiftId: null,
    deliveryTime: null,
    lines: JSON.stringify([
      {
        type: 'material',
        materialId: MATERIAL_ID,
        name: 'Rosa',
        kind: 'flor',
        recipeUnit: 'tallo',
        qty: '5',
        measure: 'unidad',
        unitsPerPackage: 10,
        packagePriceCents: 1000,
        applyFactor: false,
        seasonApplied: false,
        presentationId: 'p-rojo',
        presentationLabel: 'Paquete',
      },
      {
        type: 'material',
        materialId: MATERIAL_ID,
        name: 'Rosa',
        kind: 'flor',
        recipeUnit: 'tallo',
        qty: '6',
        measure: 'unidad',
        unitsPerPackage: 20,
        packagePriceCents: 1800,
        applyFactor: false,
        seasonApplied: false,
        presentationId: 'p-azul',
        presentationLabel: 'Paquete',
      },
    ]),
  }, 3);

  return [setting, material, order];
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

function numberFromInput(value) {
  return Number(String(value).replace(',', '.').trim());
}

function testId(page, id) {
  return page.getByTestId(id);
}

async function isVisible(locator) {
  try {
    return await locator.isVisible();
  } catch {
    return false;
  }
}

async function nextPaint(page) {
  await page.evaluate(() => new Promise((resolvePaint) => {
    requestAnimationFrame(() => requestAnimationFrame(resolvePaint));
  }));
}

async function waitForPressed(page, id, expected) {
  await testId(page, id).waitFor({ state: 'visible' });
  await page.waitForFunction(([testIdValue, pressed]) => {
    const element = document.querySelector(`[data-testid="${testIdValue}"]`);
    return !!element && element.getAttribute('aria-pressed') === pressed;
  }, [id, expected]);
}

async function waitForPrice(page, expected) {
  await page.waitForFunction((value) => {
    const element = document.querySelector('[data-testid="editor-price"]');
    if (!element) return false;
    const number = Number(String(element.value).replace(',', '.').trim());
    return Number.isFinite(number) && Math.abs(number - value) < 1e-6;
  }, expected);
}

async function waitForValidPrice(page) {
  await page.waitForFunction(() => {
    const element = document.querySelector('[data-testid="editor-price"]');
    if (!element) return false;
    const number = Number(String(element.value).replace(',', '.').trim());
    return Number.isFinite(number) && number > 0;
  });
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

function presentationsZoomScope(name) {
  if (name.includes('-presentations-expanded')) return '[data-testid="supply-dialog"]';
  if (name.includes('-presentations-ramo')) return '.answer117';
  if (name.includes('-presentations-recipe')) {
    return '[data-testid="editor-body"], [data-testid="editor-recipe"]';
  }
  return null;
}

async function assertSelectorTargets(page) {
  const offenders = await page.evaluate(() => {
    const dialog = document.querySelector('[data-testid="supply-dialog"]');
    if (!dialog) return [];
    const hidden = (el) => {
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') return true;
      const rect = el.getBoundingClientRect();
      return rect.width === 0 && rect.height === 0;
    };
    const bad = [];
    for (const el of dialog.querySelectorAll('button, input, select, textarea, [role="button"]')) {
      if (hidden(el)) continue;
      const rect = el.getBoundingClientRect();
      if (rect.left < -1 || rect.right > window.innerWidth + 1 || rect.width < 48 || rect.height < 48) {
        bad.push({
          testId: el.getAttribute('data-testid'),
          label: el.getAttribute('aria-label') || (el.textContent || '').trim().slice(0, 60),
          width: rect.width,
          height: rect.height,
        });
      }
    }
    return bad;
  });
  assert.deepEqual(offenders, [], 'selector targets must be at least 48x48 inside the viewport');
}

async function assertPresentationTextLayout(page) {
  const issues = await page.evaluate(() => {
    const dialog = document.querySelector('[data-testid="supply-dialog"]');
    if (!dialog) return [];
    const clean = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
    const measureText = (element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const rect = range.getBoundingClientRect();
      const lines = Array.from(range.getClientRects()).filter((line) => line.width > 0 && line.height > 0);
      return { rect, lines };
    };
    const inside = (rect, box) => (
      rect.left >= box.left - 1 &&
      rect.right <= box.right + 1 &&
      rect.top >= box.top - 1 &&
      rect.bottom <= box.bottom + 1
    );
    const issues = [];
    for (const row of dialog.querySelectorAll('[data-testid^="supply-row-"]')) {
      const rowId = row.getAttribute('data-testid') ?? '';
      const action = Array.from(row.querySelectorAll('*')).find((element) => {
        if (element.children.length > 0) return false;
        const text = clean(element.textContent);
        return text === 'Ver presentaciones' || text === 'Ocultar presentaciones';
      });
      if (!action) continue;
      const rowBox = row.getBoundingClientRect();
      const actionBox = action.getBoundingClientRect();
      const actionText = measureText(action);
      const actionFont = Number.parseFloat(getComputedStyle(action).fontSize) || 0;
      if (!inside(actionBox, rowBox) || !inside(actionText.rect, rowBox)) {
        issues.push(`${rowId} expansion text outside row bounds`);
      }
      if (
        actionBox.width < actionFont * 2 ||
        actionText.rect.width < actionFont * 2
      ) {
        issues.push(`${rowId} expansion text collapsed width`);
      }

      const name = clean(row.getAttribute('aria-label'))
        .replace(/\s+\d+\s+presentaciones$/, '')
        .trim();
      if (!name) continue;
      const nameElement = Array.from(row.querySelectorAll('*')).find((element) => (
        element.children.length === 0 && clean(element.textContent) === name
      ));
      if (!nameElement) continue;
      const nameBox = nameElement.getBoundingClientRect();
      const nameText = measureText(nameElement);
      const nameFont = Number.parseFloat(getComputedStyle(nameElement).fontSize) || 0;
      if (!inside(nameBox, rowBox) || !inside(nameText.rect, rowBox)) {
        issues.push(`${rowId} name outside row bounds`);
      }
      if (
        nameBox.width < nameFont * 2 ||
        nameText.rect.width < nameFont * 2 ||
        nameText.lines.length > 2
      ) {
        issues.push(`${rowId} name collapsed width`);
      }
    }
    return issues;
  });
  assert.deepEqual(
    issues,
    [],
    'presentation expansion text and name must stay inside row bounds without collapsing width',
  );
}

async function capture(page, captureDir, name) {
  if (!captureDir) return;
  const presentationStockCapture = process.env.MACA_PRESENTATION_STOCK_TEST === '1'
    && name.includes('-presentation-stock-');
  const zoom = presentationStockCapture || (
    process.env.MACA_CLIENT_ZOOM === '1'
    && (name.includes('-client-') || name.includes('-stock-') || name.includes('-season-sales') || name.includes('-order-extra') || name.includes('-order-bundle') || name.includes('-dates-') || name.includes('-settings-') || name.includes('-people-') || name.includes('-page-') || name.includes('-presentations-'))
  );
  if (name.includes('-season-sales')) {
    const offenders = await page.locator('.sales117 :is(button,input)').evaluateAll((elements) => elements
      .filter((element) => {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
      })
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        return rect.width < 48 || rect.height < 48;
      })
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          tag: element.tagName,
          label: element.getAttribute('aria-label') || element.textContent?.trim() || '',
          width: rect.width,
          height: rect.height,
        };
      }));
    assert.deepEqual(offenders, []);
  }
  const presentationScope = zoom ? presentationsZoomScope(name) : null;
  let previousFontSize;
  try {
    if (zoom) {
      previousFontSize = await page.evaluate(async ({ bundle, presentationScope }) => {
        const previous = document.documentElement.style.fontSize;
        window.__macaZoomPreviousFontSize = previous;
        if (presentationScope) {
          const root = document.querySelector(presentationScope);
          if (!root) throw new Error(`presentation zoom root not found: ${presentationScope}`);
          const saved = [];
          window.__macaPresentationsZoomSaved = saved;
          const nodes = [root, ...root.querySelectorAll('*')];
          const targets = [];
          for (const el of nodes) {
            if (!(el instanceof HTMLElement)) continue;
            const hasDirectText = Array.from(el.childNodes).some(
              (node) => node.nodeType === Node.TEXT_NODE && (node.nodeValue ?? '').trim().length > 0,
            );
            if (!hasDirectText && !el.matches('input, textarea, select')) continue;
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') continue;
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 && rect.height === 0) continue;
            const fontSize = Number.parseFloat(style.fontSize);
            if (!Number.isFinite(fontSize)) continue;
            const computedLineHeight = Number.parseFloat(style.lineHeight);
            const lineHeight = Number.isFinite(computedLineHeight)
              ? computedLineHeight
              : fontSize * 1.2;
            targets.push({ el, fontSize, lineHeight });
          }
          for (const { el, fontSize, lineHeight } of targets) {
            saved.push({
              element: el,
              fontSize: el.style.getPropertyValue('font-size'),
              fontSizePriority: el.style.getPropertyPriority('font-size'),
              lineHeight: el.style.getPropertyValue('line-height'),
              lineHeightPriority: el.style.getPropertyPriority('line-height'),
            });
            el.style.setProperty('font-size', `${fontSize * 2}px`);
            el.style.setProperty('line-height', `${lineHeight * 2}px`);
          }
        }
        document.documentElement.style.fontSize = '200%';
        await document.fonts.ready;
        const active = document.activeElement;
        if (active && active.closest('.people117 dialog, .buy117 dialog, .extra117 dialog')) {
          active.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
        if (bundle) {
          const bouquet = document.querySelector('[data-testid="extra-add-bouquet"]');
          if (bouquet) bouquet.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
        if (presentationScope === '.answer117' && window.innerWidth <= 360) {
          const lineInfo = document.querySelector('.beRow .beLineInfo') ?? document.querySelector('.beLineInfo');
          if (lineInfo) lineInfo.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
        if (
          presentationScope &&
          presentationScope.includes('editor-recipe') &&
          window.innerWidth <= 360
        ) {
          const recipeRoot = document.querySelector('[data-testid="editor-recipe"]');
          if (recipeRoot) {
            const rows = Array.from(recipeRoot.querySelectorAll('[data-testid^="editor-qty-"]'))
              .map((input) => input.parentElement?.parentElement ?? input.parentElement);
            const rosaRow = rows.find((row) => {
              if (!row) return false;
              const text = String(row.innerText ?? '');
              return /\bRosa\b/.test(text)
                && /(Grande|Chica)/.test(text)
                && !/\bCinta\b/.test(text);
            });
            if (rosaRow) rosaRow.scrollIntoView({ block: 'center', behavior: 'instant' });
          }
        }
        if (presentationScope) {
          await new Promise((resolveFrame) => requestAnimationFrame(() => requestAnimationFrame(resolveFrame)));
        }
        return previous;
      }, { bundle: name.includes('-order-bundle'), presentationScope });
    }
    await page.screenshot({
      path: join(captureDir, `workshop-quote-117-${name}.png`),
      fullPage: true,
      animations: 'disabled',
    });
    if (zoom) {
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
      const offending = await page.evaluate(() => {
        const hidden = (el) => {
          const style = getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden') return true;
          const rect = el.getBoundingClientRect();
          return rect.width === 0 && rect.height === 0;
        };
        const offenders = [];
        for (const el of document.querySelectorAll('.people117 :is(input,button,select,textarea), .buy117 :is(input,button,select,summary), .sales117 :is(input,button), .extra117 :is(input,button)')) {
          let target = el;
          if (el.matches('input[type="checkbox"]')) {
            const label = el.closest('label');
            if (label && !hidden(label)) target = label;
          }
          if (hidden(target)) continue;
          const rect = target.getBoundingClientRect();
          if (rect.left < -1 || rect.right > window.innerWidth + 1 || rect.height < 48 || (el.matches('.extra117 :is(input,button)') && rect.width < 48)) {
            offenders.push(target.getAttribute('data-testid'));
          }
        }
        return offenders;
      });
      assert.deepEqual(offending, []);
      await assertSelectorTargets(page);
      if (presentationScope === '[data-testid="supply-dialog"]') {
        await assertPresentationTextLayout(page);
      }
    }
  } finally {
    if (zoom) {
      await page.evaluate((value) => {
        const previous = typeof value === 'string' ? value : window.__macaZoomPreviousFontSize;
        if (typeof previous === 'string') {
          document.documentElement.style.fontSize = previous;
        }
        delete window.__macaZoomPreviousFontSize;
        const saved = window.__macaPresentationsZoomSaved;
        if (Array.isArray(saved)) {
          for (const entry of saved) {
            const element = entry?.element;
            if (!element?.style) continue;
            if (entry.fontSize) {
              element.style.setProperty('font-size', entry.fontSize, entry.fontSizePriority || '');
            } else {
              element.style.removeProperty('font-size');
            }
            if (entry.lineHeight) {
              element.style.setProperty('line-height', entry.lineHeight, entry.lineHeightPriority || '');
            } else {
              element.style.removeProperty('line-height');
            }
          }
          delete window.__macaPresentationsZoomSaved;
        }
      }, previousFontSize);
    }
  }
}

async function seedStorage(page, entryFiles) {
  const records = process.env.MACA_PRESENTATION_STOCK_TEST === '1'
    ? syntheticPresentationStockRecords()
    : process.env.MACA_PRESENTATIONS_TEST === '1'
      ? syntheticPresentationRecords()
      : syntheticRecords();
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
        deviceId: 'test-device-520',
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

async function waitForCatalogEdit(page, trigger, label) {
  const notFound = [];
  let rejectNotFound;
  const notFoundResponse = new Promise((_, reject) => {
    rejectNotFound = reject;
  });
  notFoundResponse.catch(() => {});
  const onResponse = (response) => {
    if (response.status() !== 404) return;
    let pathname;
    try {
      pathname = new URL(response.url()).pathname;
    } catch {
      return;
    }
    if (!response.request().isNavigationRequest() && !pathname.startsWith('/api/')) return;
    notFound.push(response.url());
    rejectNotFound(new Error(`${label}: catalog edit unavailable (HTTP 404 from ${response.url()})`));
  };
  page.on('response', onResponse);
  const editOutcome = page.waitForFunction(() => {
    const edit = document.querySelector('[data-testid="bouquet-edit"]');
    if (edit) {
      const style = getComputedStyle(edit);
      const rect = edit.getBoundingClientRect();
      if (style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0) {
        return { state: 'visible' };
      }
    }
    const text = String(document.body?.innerText ?? '').replace(/\s+/g, ' ').trim();
    if (/\b404\b/.test(text) || /no encontrad[oa]|not found/i.test(text)) {
      return { state: 'not-found', text: text.slice(0, 180) };
    }
    return false;
  }, undefined, { timeout: 10_000 }).then(
    async (handle) => ({ value: await handle.jsonValue() }),
    (error) => ({ error }),
  );
  try {
    await trigger();
    const result = await Promise.race([
      editOutcome,
      notFoundResponse.then(
        () => ({ error: new Error(`${label}: catalog edit unavailable (HTTP 404)`) }),
        (error) => ({ error }),
      ),
    ]);
    if (result.error) throw result.error;
    if (result.value?.state === 'not-found') {
      throw new Error(`${label}: catalog edit unavailable (404 screen: ${result.value.text})`);
    }
    if (result.value?.state !== 'visible') {
      throw new Error(`${label}: catalog edit unavailable${notFound.length > 0 ? ` (HTTP 404 from ${notFound[0]})` : ''}`);
    }
    return testId(page, 'bouquet-edit');
  } finally {
    page.off('response', onResponse);
  }
}

async function addMaterial(page) {
  await testId(page, 'editor-addLine').click();
  await testId(page, 'supply-dialog').waitFor({ state: 'visible' });
  await testId(page, 'supply-search').fill('Rosa');
  await testId(page, 'supply-row-s1').click();
  await testId(page, 'supply-dialog').waitFor({ state: 'detached' });
}
async function waitForPhoto(page, expected, changedFrom) {
  await page.waitForFunction(({ wanted, previous }) => {
    const preview = document.querySelector('[data-testid=editor-photo-preview]');
    if (!preview) return false;
    const extract = (text) => {
      const start = text.indexOf('data:image/');
      if (start < 0) return '';
      const rest = text.slice(start);
      const end = rest.search(/["')\s]/);
      return end < 0 ? rest : rest.slice(0, end);
    };
    const nodes = [preview, ...Array.from(preview.querySelectorAll('*'))];
    for (const node of nodes) {
      const values = [
        node.getAttribute('src') || '',
        node.getAttribute('style') || '',
        getComputedStyle(node).backgroundImage || '',
      ];
      for (const value of values) {
        const url = extract(value);
        if (!url) continue;
        if (wanted !== null) {
          if (url === wanted) return true;
        } else if (url !== previous) {
          return true;
        }
      }
    }
    return false;
  }, { wanted: expected ?? null, previous: changedFrom ?? null });
}

async function readPhoto(page, previous) {
  return await page.evaluate((before) => {
    const preview = document.querySelector('[data-testid=editor-photo-preview]');
    if (!preview) return '';
    const extract = (text) => {
      const start = text.indexOf('data:image/');
      if (start < 0) return '';
      const rest = text.slice(start);
      const end = rest.search(/["')\s]/);
      return end < 0 ? rest : rest.slice(0, end);
    };
    const nodes = [preview, ...Array.from(preview.querySelectorAll('*'))];
    for (const node of nodes) {
      const values = [
        node.getAttribute('src') || '',
        node.getAttribute('style') || '',
        getComputedStyle(node).backgroundImage || '',
      ];
      for (const value of values) {
        const url = extract(value);
        if (!url) continue;
        if (before === null || url !== before) return url;
      }
    }
    return '';
  }, previous ?? null);
}

async function choosePhoto(page, color, previous, beforeSetFiles) {
  const dataUrl = await page.evaluate((fill) => {
    const canvas = document.createElement('canvas');
    canvas.width = 50;
    canvas.height = 50;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('canvas 2d unavailable');
    context.fillStyle = fill;
    context.fillRect(0, 0, 50, 50);
    return canvas.toDataURL('image/png');
  }, color);
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  if (!base64) throw new Error('synthetic photo missing');
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    testId(page, 'editor-photo').click(),
  ]);
  if (!chooser) throw new Error('file chooser unavailable');
  if (beforeSetFiles) await beforeSetFiles();
  await chooser.setFiles({
    name: 'fixture.png',
    mimeType: 'image/png',
    buffer: Buffer.from(base64, 'base64'),
  });
  await waitForPhoto(page, null, previous);
  return await readPhoto(page, previous);
}
async function waitForEnabled(page, id) {
  await page.waitForFunction((testId) => {
    const el = document.querySelector(`[data-testid="${testId}"]`);
    if (!el) return false;
    return !el.hasAttribute('disabled') && el.getAttribute('aria-disabled') !== 'true';
  }, id, { timeout: 10_000 });
}
async function saveDraft(page) {
  await testId(page, 'editor-save').click();
  await testId(page, 'draft-resume').waitFor({ state: 'visible' });
}

async function clickQuotes(page) {
  const button = page.getByRole('button', { name: 'Mis cotizaciones' });
  if (await isVisible(button.first())) {
    await button.first().click();
    return;
  }

  const tab = page.getByRole('tab', { name: 'Mis cotizaciones' });
  if (await isVisible(tab.first())) {
    await tab.first().click();
  }
}

async function runPresentationsCase(page, target, captureDir) {
  const dialog = testId(page, 'supply-dialog');
  const recipe = testId(page, 'editor-recipe');
  const rosaA = testId(page, 'supply-row-ra');
  const rosaB = testId(page, 'supply-row-rb');
  const cleanText = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
  const formatMoney = (cents) => {
    const rounded = Math.round(cents);
    const whole = Math.floor(rounded / 100);
    const fraction = rounded % 100;
    return fraction === 0 ? `$${whole}` : `$${whole}.${String(fraction).padStart(2, '0')}`;
  };
  const grandeExpected = {
    base: '$1.20 / caja · Grande',
    packageText: '$12 por paquete de 10',
    optionCostUnit: '$1.20 / caja',
    unitCents: 120,
  };
  const chicaExpected = {
    base: '$1.40 / tallo · Chica',
    packageText: '$7 por paquete de 5',
    optionCostUnit: '$1.40 / tallo',
    unitCents: 140,
  };
  const assertPresentationDetail = (actual, expected, message) => {
    const normalized = cleanText(actual);
    const packageText = expected.packageText;
    const decimalPackageText = packageText.replace(/^(\$\d+)(?!\.)/, '$1.00');
    const allowed = [
      expected.base,
      `${expected.base} · ${packageText}`,
      `${expected.base} · ${decimalPackageText}`,
    ];
    assert.ok(
      allowed.includes(normalized),
      `${message}: expected exact detail ${allowed.map((text) => JSON.stringify(text)).join(' or ')}, got ${JSON.stringify(normalized)}`,
    );
  };
  const assertRecipePresentationDetail = (actual, expected, qty, message) => {
    const normalized = cleanText(actual);
    const subtotal = formatMoney(expected.unitCents * qty);
    const allowed = [`${expected.base} · ${subtotal}`];
    assert.ok(
      allowed.includes(normalized),
      `${message}: expected exact recipe detail ${allowed.map((text) => JSON.stringify(text)).join(' or ')}, got ${JSON.stringify(normalized)}`,
    );
  };
  const recipeRowCount = () => page.locator('[data-testid^="editor-minus-"]').count();
  const isDisabledControl = (locator) => locator.evaluate((element) => (
    element.hasAttribute('disabled') ||
    element.getAttribute('aria-disabled') === 'true' ||
    element.disabled === true
  ));
  const readRecipeRows = () => recipe.evaluate((root) => {
    const clean = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
    return Array.from(root.querySelectorAll('[data-testid^="editor-qty-"]')).map((input) => {
      const row = input.parentElement?.parentElement ?? input.parentElement;
      const info = row?.firstElementChild ?? null;
      const infoTexts = info
        ? Array.from(info.children).map((child) => clean(child.innerText ?? child.textContent ?? ''))
        : [];
      return {
        qty: String(input.value ?? ''),
        text: row?.innerText ?? '',
        name: infoTexts[0] ?? '',
        detail: infoTexts.slice(1).join(' ').trim(),
      };
    });
  });
  const rosaRowsOf = (rows) => rows.filter((row) => row.text.includes('Rosa A'));
  const waitForRecipeRow = (label, expected) => page.waitForFunction(({ label, expected }) => {
    const root = document.querySelector('[data-testid="editor-recipe"]');
    if (!root) return false;
    for (const input of root.querySelectorAll('[data-testid^="editor-qty-"]')) {
      const row = input.parentElement?.parentElement ?? input.parentElement;
      if (!row || !String(row.innerText ?? '').includes(label)) continue;
      const number = Number(String(input.value).replace(',', '.').trim());
      if (Number.isFinite(number) && Math.abs(number - expected) < 1e-6) return true;
    }
    return false;
  }, { label, expected });
  const activeTestId = () => page.evaluate(() => document.activeElement?.getAttribute('data-testid') ?? null);
  const tabToTestId = async (wanted, label) => {
    for (let step = 0; step < 24; step += 1) {
      if ((await activeTestId()) === wanted) return;
      await page.keyboard.press('Tab');
      await nextPaint(page);
    }
    assert.equal(await activeTestId(), wanted, `keyboard Tab should reach ${label}`);
  };

  await testId(page, 'tab-more').click();
  await testId(page, 'more-catalog').waitFor({ state: 'visible' });
  await testId(page, 'more-catalog').click();
  const ramoCard = page.getByRole('button', { name: /^Ramo,/ }).first();
  await ramoCard.waitFor({ state: 'visible' });
  const bouquetEdit = await waitForCatalogEdit(page, () => ramoCard.click(), 'presentations ramo');
  await bouquetEdit.click();
  const ramoQty = testId(page, 'model-qty-0');
  await ramoQty.waitFor({ state: 'visible' });
  const ramoInfo = page.locator('.beRow').filter({ has: ramoQty }).locator('.beLineInfo');
  await ramoInfo.waitFor({ state: 'visible' });
  assert.equal(
    cleanText(await ramoInfo.locator('strong').innerText()),
    'Rosa A',
    'ramo row should show the material name separately from the presentation detail',
  );
  const ramoTexts = (await ramoInfo.locator('strong, small').allInnerTexts()).map(cleanText);
  const ramoDetail = ramoTexts.find((text) => text.includes('$1.20')) ?? '';
  assertPresentationDetail(ramoDetail, grandeExpected, 'ramo Grande detail');
  await assertNoHorizontalOverflow(page, 'presentations ramo');
  await capture(page, captureDir, `${target.key}-presentations-ramo`);
  await testId(page, 'model-back').click();
  const ramoDiscard = testId(page, 'model-confirm-discard');
  await ramoDiscard.waitFor({ state: 'visible' });
  await ramoDiscard.click();
  await ramoDiscard.waitFor({ state: 'detached' });
  await testId(page, 'tab-home').waitFor({ state: 'visible' });
  await testId(page, 'tab-home').click();
  await testId(page, 'home-start').waitFor({ state: 'visible' });

  await testId(page, 'home-start').click();
  await testId(page, 'editor-body').waitFor({ state: 'visible' });

  const initialRows = await recipeRowCount();
  const recipeBeforeKeyboard = await recipe.innerText();
  const addLine = testId(page, 'editor-addLine');
  await addLine.focus();
  await page.keyboard.press('Enter');
  await dialog.waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.activeElement?.getAttribute('data-testid') === 'supply-close');
  await tabToTestId('supply-search', 'supply search');
  await page.keyboard.type('Rosa');
  await rosaA.waitFor({ state: 'visible' });
  await rosaB.waitFor({ state: 'visible' });
  assert.notEqual(await rosaA.getAttribute('aria-expanded'), 'true', 'Rosa A chooser should start collapsed');
  await tabToTestId('supply-row-ra', 'Rosa A chooser');
  await page.keyboard.press('Enter');
  await testId(page, 'supply-presentations-ra').waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('[data-testid="supply-row-ra"]')?.getAttribute('aria-expanded') === 'true');
  assert.equal(await activeTestId(), 'supply-row-ra', 'keyboard expansion should keep focus on the expanded chooser row');
  await page.keyboard.press('Tab');
  await page.waitForFunction(() => document.activeElement?.getAttribute('data-testid') === 'supply-presentation-ra-grande');
  await page.keyboard.press('Tab');
  await page.waitForFunction(() => document.activeElement?.getAttribute('data-testid') === 'supply-presentation-ra-chica');
  await page.keyboard.press('Tab');
  await page.waitForFunction(() => document.activeElement?.getAttribute('data-testid') === 'supply-row-rb');
  await page.keyboard.press('Shift+Tab');
  await page.waitForFunction(() => document.activeElement?.getAttribute('data-testid') === 'supply-presentation-ra-chica');
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  await page.waitForFunction(() => document.activeElement?.getAttribute('data-testid') === 'editor-addLine');
  assert.equal(await recipeRowCount(), initialRows, 'keyboard close without choosing should keep recipe row count');
  assert.equal(
    await recipe.innerText(),
    recipeBeforeKeyboard,
    'keyboard close without choosing should keep recipe rows intact',
  );
  await testId(page, 'editor-addLine').click();
  await dialog.waitFor({ state: 'visible' });
  await testId(page, 'supply-search').fill('Cinta');
  const cintaRow = testId(page, 'supply-row-ci');
  await cintaRow.waitFor({ state: 'visible' });
  assert.equal(await cintaRow.count(), 1, 'Cinta should have one selector row');
  assert.equal(
    await page.locator('[data-testid^="supply-presentation-ci-"]').count(),
    0,
    'single priced presentation should be added directly without expanding',
  );
  await cintaRow.click();
  await dialog.waitFor({ state: 'detached' });
  assert.equal(
    await recipeRowCount(),
    initialRows + 1,
    'single active priced presentation should add one recipe row directly',
  );
  const recipeAfterDirect = await recipe.innerText();
  assert.ok(recipeAfterDirect.includes('Cinta'), 'direct add should show Cinta in recipe');
  assert.ok(recipeAfterDirect.includes('Rollo'), 'direct add should keep Rollo presentation label in recipe');

  const rowsBeforeClose = await recipeRowCount();
  const recipeBeforeClose = await recipe.innerText();

  await testId(page, 'editor-addLine').click();
  await dialog.waitFor({ state: 'visible' });
  await testId(page, 'supply-search').fill('Rosa');
  await rosaA.waitFor({ state: 'visible' });
  await rosaB.waitFor({ state: 'visible' });
  assert.equal(await dialog.count(), 1, 'selector should open as one sheet');
  assert.equal(
    await page.locator('[data-testid^="supply-row-"]').count(),
    2,
    'search should show one row per Rosa material',
  );
  assert.equal(await rosaA.count(), 1, 'Rosa A should have exactly one row');
  assert.equal(await rosaB.count(), 1, 'Rosa B should have exactly one row');
  assert.equal(
    await page.locator('[data-testid^="supply-presentation-ra-"]').count(),
    0,
    'Rosa A should start collapsed',
  );

  await dialog.evaluate((element) => {
    element.setAttribute('data-maca-presentations-sheet', 'same');
  });
  await rosaA.click();
  await testId(page, 'supply-presentations-ra').waitFor({ state: 'visible' });
  assert.equal(
    await dialog.getAttribute('data-maca-presentations-sheet'),
    'same',
    'expanding Rosa A should keep the selector in the same sheet',
  );
  assert.equal(await dialog.isVisible(), true, 'selector should stay open while expanding');

  const grande = testId(page, 'supply-presentation-ra-grande');
  const chica = testId(page, 'supply-presentation-ra-chica');
  const pendiente = testId(page, 'supply-presentation-ra-pendiente');
  await grande.waitFor({ state: 'visible' });
  await chica.waitFor({ state: 'visible' });
  await pendiente.waitFor({ state: 'visible' });
  assert.equal(
    await page.locator('[data-testid^="supply-presentation-ra-"]').count(),
    3,
    'Rosa A should show three presentation options',
  );

  for (const [label, option, unitPrice, expectedDetail] of [
    ['Grande', grande, /\$1[.,]20(?!\d)/, grandeExpected.optionCostUnit],
    ['Chica', chica, /\$1[.,]40(?!\d)/, chicaExpected.optionCostUnit],
  ]) {
    const text = await option.innerText();
    const normalized = cleanText(text);
    assert.ok(text.includes(label), `${label} presentation label should be visible`);
    assert.match(text, unitPrice, `${label} presentation should show its unit price`);
    assert.ok(
      normalized.includes(expectedDetail),
      `${label} presentation should show its exact cost / unit detail: ${JSON.stringify(normalized)}`,
    );
    assert.ok(!normalized.includes('/ pieza'), `${label} presentation should use its own real recipeUnit`);
    assert.equal(await isDisabledControl(option), false, `${label} presentation should be enabled`);
  }
  const pendingText = await pendiente.innerText();
  assert.ok(pendingText.includes('Jumbo'), 'pending presentation label should be visible');
  assert.match(pendingText, /Costo pendiente/i, 'pending presentation should explain its missing cost');
  assert.equal(await isDisabledControl(pendiente), true, 'pending presentation should be disabled');

  await assertSelectorTargets(page);
  await assertNoHorizontalOverflow(page, 'presentations expanded');
  await capture(page, captureDir, `${target.key}-presentations-expanded`);

  await testId(page, 'supply-close').click();
  await dialog.waitFor({ state: 'detached' });
  assert.equal(
    await recipeRowCount(),
    rowsBeforeClose,
    'closing selector without choosing should keep recipe row count',
  );
  assert.equal(
    await recipe.innerText(),
    recipeBeforeClose,
    'closing selector without choosing should keep recipe rows intact',
  );

  await testId(page, 'editor-addLine').click();
  await dialog.waitFor({ state: 'visible' });
  await testId(page, 'supply-search').fill('Rosa');
  await rosaA.waitFor({ state: 'visible' });
  await rosaA.click();
  await testId(page, 'supply-presentations-ra').waitFor({ state: 'visible' });
  await testId(page, 'supply-presentation-ra-grande').click();
  await dialog.waitFor({ state: 'detached' });
  await waitForRecipeRow('Grande', 1);
  assert.equal(
    await recipeRowCount(),
    rowsBeforeClose + 1,
    'choosing Grande should add one separate recipe row',
  );
  const recipeAfterGrande = await recipe.innerText();
  assert.ok(recipeAfterGrande.includes('Rosa A'), 'recipe should include Rosa A');
  assert.ok(recipeAfterGrande.includes('Grande'), 'recipe should include selected Grande label');
  assert.ok(!recipeAfterGrande.includes('Chica'), 'recipe should not include unselected Chica');
  assert.ok(!recipeAfterGrande.includes('Jumbo'), 'recipe should not include pending Jumbo');
  const rowsAfterGrande = rosaRowsOf(await readRecipeRows());
  assert.equal(rowsAfterGrande.length, 1, 'Grande should be added as one Rosa A row');
  assert.equal(rowsAfterGrande[0].name, 'Rosa A', 'Grande quote row should show the name separately');
  assertRecipePresentationDetail(rowsAfterGrande[0].detail, grandeExpected, 1, 'Grande quote row detail');
  assert.match(rowsAfterGrande[0].text, /\$1[.,]20(?!\d)/, 'Grande row should show its unit price');
  assert.equal(numberFromInput(rowsAfterGrande[0].qty), 1, 'Grande should start with its own quantity');
  await waitForValidPrice(page);

  await testId(page, 'editor-addLine').click();
  await dialog.waitFor({ state: 'visible' });
  await testId(page, 'supply-search').fill('Rosa');
  await rosaA.waitFor({ state: 'visible' });
  await rosaA.click();
  await testId(page, 'supply-presentations-ra').waitFor({ state: 'visible' });
  await testId(page, 'supply-presentation-ra-chica').click();
  await dialog.waitFor({ state: 'detached' });
  await waitForRecipeRow('Chica', 1);
  assert.equal(
    await recipeRowCount(),
    rowsBeforeClose + 2,
    'choosing Chica should add one separate recipe row for Rosa A',
  );
  const recipeAfterChica = await recipe.innerText();
  assert.ok(recipeAfterChica.includes('Grande'), 'recipe should keep Grande after adding Chica');
  assert.ok(recipeAfterChica.includes('Chica'), 'recipe should include selected Chica label');
  assert.ok(!recipeAfterChica.includes('Jumbo'), 'recipe should not include pending Jumbo');
  const rowsAfterChica = rosaRowsOf(await readRecipeRows());
  assert.equal(rowsAfterChica.length, 2, 'recipe should show two rows for Rosa A');
  const grandeRowAfterChica = rowsAfterChica.find((row) => row.text.includes('Grande'));
  const chicaRowAfterChica = rowsAfterChica.find((row) => row.text.includes('Chica'));
  assert.ok(grandeRowAfterChica, 'two-row recipe should include Grande');
  assert.ok(chicaRowAfterChica, 'two-row recipe should include Chica');
  assert.equal(grandeRowAfterChica.name, 'Rosa A', 'Grande quote row should keep the name separate after adding Chica');
  assert.equal(chicaRowAfterChica.name, 'Rosa A', 'Chica quote row should show the name separately');
  assertRecipePresentationDetail(grandeRowAfterChica.detail, grandeExpected, 1, 'Grande quote row detail after adding Chica');
  assertRecipePresentationDetail(chicaRowAfterChica.detail, chicaExpected, 1, 'Chica quote row detail');
  assert.match(grandeRowAfterChica.text, /\$1[.,]20(?!\d)/, 'Grande row should keep its unit price');
  assert.match(chicaRowAfterChica.text, /\$1[.,]40(?!\d)/, 'Chica row should show its unit price');
  assert.equal(numberFromInput(grandeRowAfterChica.qty), 1, 'Grande should stay at quantity 1 before repeating');
  assert.equal(numberFromInput(chicaRowAfterChica.qty), 1, 'Chica should start with its own quantity');
  await waitForValidPrice(page);

  await testId(page, 'editor-addLine').click();
  await dialog.waitFor({ state: 'visible' });
  await testId(page, 'supply-search').fill('Rosa');
  await rosaA.waitFor({ state: 'visible' });
  await rosaA.click();
  await testId(page, 'supply-presentations-ra').waitFor({ state: 'visible' });
  await testId(page, 'supply-presentation-ra-grande').click();
  await dialog.waitFor({ state: 'detached' });
  await waitForRecipeRow('Grande', 2);
  assert.equal(
    await recipeRowCount(),
    rowsBeforeClose + 2,
    'choosing Grande again should not add another Rosa A row',
  );
  const recipeAfterRepeatedGrande = await recipe.innerText();
  assert.ok(!recipeAfterRepeatedGrande.includes('Jumbo'), 'recipe should still omit pending Jumbo');
  const rowsAfterRepeatedGrande = rosaRowsOf(await readRecipeRows());
  assert.equal(rowsAfterRepeatedGrande.length, 2, 'repeated Grande should keep two Rosa A rows');
  const grandeRowAfterRepeat = rowsAfterRepeatedGrande.find((row) => row.text.includes('Grande'));
  const chicaRowAfterRepeat = rowsAfterRepeatedGrande.find((row) => row.text.includes('Chica'));
  assert.ok(grandeRowAfterRepeat, 'repeated add should keep Grande row');
  assert.ok(chicaRowAfterRepeat, 'repeated add should keep Chica row');
  assert.equal(grandeRowAfterRepeat.name, 'Rosa A', 'repeated Grande should keep the name separate');
  assert.equal(chicaRowAfterRepeat.name, 'Rosa A', 'repeated Grande should keep the Chica name separate');
  assertRecipePresentationDetail(grandeRowAfterRepeat.detail, grandeExpected, 2, 'Grande quote row detail after repeating Grande');
  assertRecipePresentationDetail(chicaRowAfterRepeat.detail, chicaExpected, 1, 'Chica quote row detail after repeating Grande');
  assert.match(grandeRowAfterRepeat.text, /\$1[.,]20(?!\d)/, 'Grande row should retain its unit price');
  assert.match(chicaRowAfterRepeat.text, /\$1[.,]40(?!\d)/, 'Chica row should retain its unit price');
  assert.equal(numberFromInput(grandeRowAfterRepeat.qty), 2, 'only Grande should accumulate the repeated add');
  assert.equal(numberFromInput(chicaRowAfterRepeat.qty), 1, 'Chica should stay unchanged after repeating Grande');
  assert.notEqual(
    numberFromInput(grandeRowAfterRepeat.qty),
    numberFromInput(chicaRowAfterRepeat.qty),
    'two Rosa A rows should show distinct quantities after repeating Grande',
  );
  await waitForValidPrice(page);

  await assertNoHorizontalOverflow(page, 'presentations recipe');
  await capture(page, captureDir, `${target.key}-presentations-recipe`);
}

async function runPresentationStockCase(page, target, captureDir) {
  const cleanText = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
  const grandeName = 'Rosa · Paquete · Grande · Rojo';
  const chicoName = 'Rosa · Paquete · Chico · Azul';
  const grandeLabel = `${grandeName} · tallo`;
  const chicoLabel = `${chicoName} · tallo`;
  assert.notEqual(grandeLabel, chicoLabel, 'presentation stock labels must be unambiguous');

  const waitBuyReady = async () => {
    await testId(page, 'buy-page').waitFor({ state: 'visible' });
    await page.waitForFunction(() => (
      document.querySelector('[data-testid="buy-page"]')?.getAttribute('aria-busy') === 'false'
    ));
    await testId(page, 'buy-period-3').click();
    await waitForPressed(page, 'buy-period-3', 'true');
    await testId(page, 'buy-row').first().waitFor({ state: 'attached' });
  };

  const openPurchases = async () => {
    await testId(page, 'tab-more').click();
    await testId(page, 'more-supply').waitFor({ state: 'visible' });
    await testId(page, 'more-supply').click();
    await waitBuyReady();
  };

  const openCount = async (values) => {
    await testId(page, 'buy-full').click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor({ state: 'visible' });
    const grande = page.getByRole('textbox', { name: grandeLabel, exact: true });
    const chico = page.getByRole('textbox', { name: chicoLabel, exact: true });
    await grande.waitFor({ state: 'visible' });
    await chico.waitFor({ state: 'visible' });
    assert.equal(
      await page.getByRole('textbox', { name: grandeLabel, exact: true }).count(),
      1,
      'Grande Rojo presentation must have one accessible count input',
    );
    assert.equal(
      await page.getByRole('textbox', { name: chicoLabel, exact: true }).count(),
      1,
      'Chico Azul presentation must have one accessible count input',
    );
    assert.equal(await grande.inputValue(), values.grande, 'Grande Rojo balance mismatch');
    assert.equal(await chico.inputValue(), values.chico, 'Chico Azul balance mismatch');
    return { dialog, grande, chico };
  };

  const readPurchaseRows = () => page.locator('[data-testid="buy-row"]').evaluateAll((rows) => rows.map((row) => {
    const summary = row.querySelector('summary');
    const name = summary?.querySelector('span')?.textContent ?? '';
    const need = row.querySelector('[data-testid="buy-need"]');
    return {
      name: String(name).replace(/\s+/g, ' ').trim(),
      summary: String(summary?.textContent ?? '').replace(/\s+/g, ' ').trim(),
      need: need ? String(need.textContent ?? '').replace(/\s+/g, ' ').trim() : null,
      covered: row.classList.contains('covered'),
    };
  }));

  const assertPurchasesByIdentity = async () => {
    const rows = await readPurchaseRows();
    const grandeRows = rows.filter((row) => row.name === grandeName);
    const chicoRows = rows.filter((row) => row.name === chicoName);
    assert.equal(grandeRows.length, 1, 'Compras must list one Grande Rojo identity');
    assert.equal(chicoRows.length, 1, 'Compras must list one Chico Azul identity');
    assert.equal(grandeRows[0].need, null, 'Grande Rojo should have no missing stock after counting 10');
    assert.equal(grandeRows[0].covered, true, 'Grande Rojo should be in covered purchases');
    assert.ok(grandeRows[0].summary.includes('Completo'), 'Grande Rojo should read Completo');
    assert.ok(
      grandeRows[0].summary.includes('Necesitas 5 tallos · Disponibles 10 tallos'),
      `Grande Rojo availability mismatch: ${JSON.stringify(grandeRows[0].summary)}`,
    );
    assert.equal(chicoRows[0].need, '4 tallos', 'Chico Azul must keep its own missing amount');
    assert.equal(chicoRows[0].covered, false, 'Chico Azul should remain pending');
    assert.ok(chicoRows[0].summary.includes(chicoName), 'Chico Azul missing row must show its identity');
    assert.equal(await testId(page, 'buy-need').count(), 1, 'only Chico Azul should remain missing');
    assert.equal(
      cleanText(await testId(page, 'buy-need').innerText()),
      '4 tallos',
      'the sole missing amount belongs to Chico Azul',
    );
  };

  await openPurchases();
  let count = await openCount({ grande: '3', chico: '2' });
  await assertNoHorizontalOverflow(page, 'presentation stock count');
  await capture(page, captureDir, `${target.key}-presentation-stock-count`);
  await count.grande.fill('10');
  assert.equal(await count.chico.inputValue(), '2', 'editing Grande Rojo must not change Chico Azul input');
  await testId(page, 'buy-submit').click();
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
  await page.waitForFunction(() => (
    document.querySelector('[data-testid="buy-page"]')?.getAttribute('aria-busy') === 'false'
  ));
  await testId(page, 'buy-undo').waitFor({ state: 'visible' });
  await assertPurchasesByIdentity();

  count = await openCount({ grande: '10', chico: '2' });
  await count.dialog.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await count.dialog.waitFor({ state: 'hidden' });

  const stockDetails = page.locator('details').filter({
    has: page.locator('summary', { hasText: 'Ver existencias' }),
  });
  await stockDetails.locator('summary').click();
  await stockDetails.locator('.spread').filter({ hasText: grandeName }).waitFor({ state: 'visible' });
  const stockText = cleanText(await stockDetails.innerText());
  assert.ok(stockText.includes(grandeName), 'stock detail must show Grande Rojo identity');
  assert.ok(stockText.includes('10 tallos'), 'stock detail must show updated Grande Rojo balance');
  assert.ok(stockText.includes(chicoName), 'stock detail must show Chico Azul identity');
  assert.ok(stockText.includes('2 tallos'), 'stock detail must keep Chico Azul balance');
  await capture(page, captureDir, `${target.key}-presentation-stock-purchases`);

  await page.reload({ waitUntil: 'domcontentloaded' });
  await testId(page, 'home-start').waitFor({ state: 'visible' });
  await openPurchases();
  await assertPurchasesByIdentity();
  count = await openCount({ grande: '10', chico: '2' });
  await capture(page, captureDir, `${target.key}-presentation-stock-reloaded`);
  await count.dialog.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await count.dialog.waitFor({ state: 'hidden' });
}

function selectTargets(playwright) {
  const presentationStockTest = process.env.MACA_PRESENTATION_STOCK_TEST === '1';
  const mobileViewport = process.env.MACA_CLIENT_ZOOM === '1' || presentationStockTest;
  const targets = {
    webkit: {
      key: 'webkit',
      launch: () => playwright.webkit.launch({ headless: true }),
      context: {
        viewport: mobileViewport
          ? { width: 360, height: 800 }
          : { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
    edge: {
      key: 'edge',
      launch: () => playwright.chromium.launch({ headless: true, channel: 'msedge' }),
      context: {
        viewport: presentationStockTest
          ? { width: 360, height: 800 }
          : { width: 1366, height: 850 },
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

async function runTarget({ playwright, target, origin, offOrigin, chunks, entryFiles, captureDir }) {
  let browser;
  const settingsTest = process.env.MACA_SETTINGS_TEST === '1';
  const settingsOriginAllowed = (url) => url.origin === origin && !/prod/i.test(url.hostname);
  const settingsState = {
    me: { uid: 'synthetic-author', name: 'Taller de ensayo', role: 'admin', permissions: ['catalogo', 'pedidos'] },
    accounts: [
      { uid: 'synthetic-author', name: 'Taller de ensayo', email: 'synthetic-author@example.test', emailVerified: true, role: 'admin', status: 'activa', permissions: ['catalogo', 'pedidos'], requestedAt: null },
      { uid: 'synthetic-person', name: 'Persona sintética', email: 'synthetic-person@example.test', emailVerified: false, role: 'colaboradora', status: 'pendiente', permissions: [], requestedAt: '2026-01-01T00:00:00.000Z' },
    ],
  };
  let context;
  let page;
  const pageErrors = [];
  const consoleErrors = [];
  const track = (p) => {
    const sanitize = (value) => {
      const replacements = [
        [/https?:\/\/\S+/gi, '[url]'],
        [/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[email]'],
        [/\b(?:authorization|proxy-authorization)\s*:\s*[^\r\n]+/gi, '[auth]'],
        [/\b(?:bearer|basic)\s+[A-Za-z0-9._~+/=-]+/gi, '[auth]'],
        [/\b(?:password|passwd|secret|token|api[-_]?key)\s*[:=]\s*[^\s,;]+/gi, '[auth]'],
        [/\b(?=[A-Za-z0-9._~+/=-]{24,})(?=[A-Za-z0-9._~+/=-]*\d)[A-Za-z0-9._~+/=-]{24,}/g, '[token]'],
      ];
      return replacements.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), value).slice(0, 140);
    };
    const isExpectedWebkitOffline = (text, source) => {
      if (target.key !== 'webkit' || typeof source !== 'string') return false;
      try {
        const url = new URL(source);
        if (url.origin !== origin || !url.pathname.startsWith('/api/')) return false;
      } catch {
        return false;
      }
      return text === 'Failed to load resource: The Internet connection appears to be offline.'
        || /^Failed to load resource: .*\b(?:offline|not connected to the internet)\b.*$/i.test(text);
    };
    p.on('pageerror', (error) => {
      pageErrors.push(error);
      console.error(sanitize(String(error?.name ?? 'Error')), sanitize(String(error?.message ?? '')));
    });
    if (target.key === 'webkit' || target.key === 'edge') {
      p.on('console', (message) => {
        if (message.type() !== 'error') return;
        const text = message.text();
        if (target.key === 'webkit' && text === 'Viewport argument key "interactive-widget" not recognized and ignored.') {
          console.warn('[known webkit warning] interactive-widget viewport directive ignored');
          return;
        }
        const source = message.location().url;
        const fromApi = typeof source === 'string' && source.includes('/api/');
        const expected = (fromApi && text.includes('net::ERR_INTERNET_DISCONNECTED') && /failed to load resource/i.test(text))
          || isExpectedWebkitOffline(text, source);
        if (expected) return;
        console.error(`[unexpected console error] fromApi=${fromApi} text=${JSON.stringify(sanitize(text))}`);
        consoleErrors.push(1);
      });
    }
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

      if (
        settingsTest &&
        settingsOriginAllowed(url) &&
        (url.pathname === '/api/v1/account' ||
          url.pathname === '/api/v1/accounts' ||
          url.pathname === '/api/v1/accounts/synthetic-person')
      ) {
        const headers = {
          'access-control-allow-origin': origin,
          'access-control-allow-methods': 'GET, POST, OPTIONS',
          'access-control-allow-headers': 'authorization, content-type',
          'cache-control': 'no-store',
        };
        if (request.method() === 'OPTIONS') {
          await route.fulfill({ status: 204, headers });
          return;
        }
        if (request.method() === 'GET' && url.pathname === '/api/v1/account') {
          await route.fulfill({
            status: 200,
            headers,
            contentType: 'application/json',
            body: JSON.stringify({
              ...settingsState.me,
              pending: settingsState.accounts.filter((account) => account.status === 'pendiente').length,
            }),
          });
          return;
        }
        if (request.method() === 'GET' && url.pathname === '/api/v1/accounts') {
          await route.fulfill({
            status: 200,
            headers,
            contentType: 'application/json',
            body: JSON.stringify({ accounts: settingsState.accounts }),
          });
          return;
        }
        if (request.method() === 'POST' && url.pathname === '/api/v1/accounts/synthetic-person') {
          let action;
          try {
            action = JSON.parse(request.postData() || '{}');
          } catch {
            action = null;
          }
          const account = settingsState.accounts.find((entry) => entry.uid === 'synthetic-person');
          const validRole = action && (action.role === 'admin' || action.role === 'colaboradora');
          const validPermissions = action && Array.isArray(action.permissions)
            && action.permissions.every((permission) => typeof permission === 'string');
          if (!account || !action || !['aprobar', 'cambiar', 'quitar', 'devolver', 'rechazar'].includes(action.action)) {
            await route.fulfill({ status: 400, headers, contentType: 'application/json', body: JSON.stringify({ error: 'invalid action' }) });
            return;
          }
          if (action.action === 'aprobar' || action.action === 'cambiar') {
            if (!validRole || !validPermissions) {
              await route.fulfill({ status: 400, headers, contentType: 'application/json', body: JSON.stringify({ error: 'invalid rights' }) });
              return;
            }
            account.role = action.role;
            account.permissions = [...new Set(action.permissions)];
            if (action.action === 'aprobar') account.status = 'activa';
          } else if (action.action === 'quitar') {
            account.status = 'sin_acceso';
            account.removedAt = '2026-01-02T00:00:00.000Z';
          } else if (action.action === 'devolver') {
            account.status = 'activa';
            account.removedAt = null;
          } else if (action.action === 'rechazar') {
            settingsState.accounts.splice(settingsState.accounts.indexOf(account), 1);
          }
          await route.fulfill({ status: 200, headers, contentType: 'application/json', body: '{}' });
          return;
        }
      }

      if (
        (process.env.MACA_STOCK_TEST === '1' ||
          process.env.MACA_BUY_TEST === '1' ||
          process.env.MACA_PRESENTATIONS_TEST === '1' ||
          process.env.MACA_PRESENTATION_STOCK_TEST === '1') &&
        url.pathname === '/api/v1/account'
      ) {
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
            body: JSON.stringify({
              uid: 'synthetic-author',
              name: 'Taller de ensayo',
              role: 'colaboradora',
              permissions: process.env.MACA_PRESENTATION_STOCK_TEST === '1'
                ? ['catalogo', 'pedidos']
                : process.env.MACA_PRESENTATIONS_TEST === '1'
                  ? ['catalogo']
                  : (process.env.MACA_STOCK_READONLY === '1' ? [] : (process.env.MACA_BUY_TEST === '1' ? ['catalogo', 'pedidos'] : ['catalogo'])),
              pending: 0,
            }),
          });
          return;
        }
      }

      if (url.origin !== origin) {
        await route.abort('blockedbyclient');
        return;
      }

      if (url.pathname.startsWith('/api/')) {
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
    assert.equal(await page.getByRole('button', { name: 'Seguir sin cuenta' }).count(), 0, 'guest button still visible');
    await capture(page, captureDir, `${target.key}-home`);
    if (process.env.MACA_PRESENTATION_STOCK_TEST === '1') {
      await runPresentationStockCase(page, target, captureDir);
      assert.equal(pageErrors.length, 0, 'unexpected page errors');
      assert.equal(consoleErrors.length, 0, 'unexpected console errors');
      return;
    }
    if (process.env.MACA_PRESENTATIONS_TEST === '1') {
      await runPresentationsCase(page, target, captureDir);
      assert.equal(pageErrors.length, 0, 'unexpected page errors');
      assert.equal(consoleErrors.length, 0, 'unexpected console errors');
      return;
    }
    if (settingsTest) {
      assert.equal(await page.getByRole('button', { name: 'Seguir sin cuenta' }).count(), 0, 'guest button visible under production policy');
      await testId(page, 'tab-more').click();
      await testId(page, 'more-workshopSettings').waitFor({ state: 'visible' });
      await testId(page, 'more-workshopSettings').click();
      await testId(page, 'settings-page').waitFor({ state: 'visible' });
      const guestSwitch = testId(page, 'settings-guest');
      await guestSwitch.waitFor({ state: 'visible' });
      assert.ok(await guestSwitch.isDisabled(), 'guest access toggle enabled under production policy');
      assert.equal(await page.locator('[data-testid^="settings-list-"]').count(), 0, 'deferred settings list controls rendered');
      await capture(page, captureDir, `${target.key}-settings-main`);
      await assertNoHorizontalOverflow(page, 'settings main');
      const shelf = testId(page, 'settings-shelf-mode');
      await shelf.waitFor({ state: 'visible' });
      assert.ok(await shelf.isEnabled(), 'shelf mode disabled for admin');
      const shelfOptions = await shelf.locator('option').evaluateAll((options) => options.map((option) => option.value));
      assert.ok(shelfOptions.length > 1, 'shelf mode options missing');
      const currentShelf = await shelf.inputValue();
      const nextShelf = shelfOptions.find((value) => value !== currentShelf);
      assert.ok(nextShelf, 'no alternate shelf mode');
      await shelf.selectOption(nextShelf);
      await page.waitForFunction(([selector, value]) => {
        const select = document.querySelector(selector);
        return select instanceof HTMLSelectElement && select.value === value && !select.disabled;
      }, ['[data-testid="settings-shelf-mode"]', nextShelf]);
      assert.equal(await shelf.inputValue(), nextShelf, 'shelf mode not selected');
      const appearance = testId(page, 'settings-appearance');
      await appearance.selectOption('Noche');
      await page.waitForFunction(() => document.documentElement.classList.contains('night'));

      await capture(page, captureDir, `${target.key}-settings-appearance`);
      await assertNoHorizontalOverflow(page, 'settings appearance');
      await page.getByRole('button', { name: /Volver/i }).first().click();
      await testId(page, 'more-workshopSettings').waitFor({ state: 'visible' });
      await testId(page, 'more-workshopSettings').click();
      await testId(page, 'settings-page').waitFor({ state: 'visible' });
      assert.equal(await testId(page, 'settings-shelf-mode').inputValue(), nextShelf, 'shelf mode not read back after navigation');
      await capture(page, captureDir, `${target.key}-settings-back`);
      await assertNoHorizontalOverflow(page, 'settings back');
      await page.getByRole('button', { name: 'Ver existencias y faltantes' }).click();
      await testId(page, 'buy-page').waitFor({ state: 'visible' });
      await page.waitForFunction(() => (
        document.querySelector('[data-testid="buy-page"]')?.getAttribute('aria-busy') === 'false'
      ));
      assert.equal(await testId(page, 'settings-page').count(), 0, 'settings remained visible after opening purchases');
      await capture(page, captureDir, `${target.key}-settings-purchases`);
      await assertNoHorizontalOverflow(page, 'settings purchases');
      await page.getByRole('button', { name: 'Volver', exact: true }).press('Enter');
      await testId(page, 'settings-page').waitFor({ state: 'visible' });
      await page.waitForFunction(() => (
        document.activeElement?.getAttribute('data-testid') === 'settings-stock'
      ));
      assert.equal(
        await testId(page, 'settings-page').getAttribute('data-workshop-screen'),
        'WorkshopSettings117',
        'settings route not restored after going back with keyboard',
      );
      assert.equal(await testId(page, 'buy-page').count(), 0, 'purchases remained visible after going back to settings');
      await capture(page, captureDir, `${target.key}-settings-purchases-back`);
      await assertNoHorizontalOverflow(page, 'settings purchases back');
      await page.getByRole('button', { name: /Volver/i }).first().click();
      await testId(page, 'more-people').waitFor({ state: 'visible' });
      const peopleGroup = (name) => page.getByRole('heading', { name }).locator('xpath=..');
      const peopleRow = (name) => peopleGroup(name).locator('[data-testid="people-row-synthetic-person"]');
      await testId(page, 'more-people').click();
      const pendingGroup = peopleGroup('Por aprobar');
      await pendingGroup.waitFor({ state: 'visible' });
      const pendingRow = peopleRow('Por aprobar');
      await pendingRow.waitFor({ state: 'visible' });
      assert.equal(await pendingRow.count(), 1, 'pending person missing or duplicated');
      assert.equal(await pendingGroup.getByRole('button', { name: /lote|batch|aprobar todas|rechazar todas/i }).count(), 0, 'batch UI visible under production policy');
      await capture(page, captureDir, `${target.key}-people-pending`);
      await assertNoHorizontalOverflow(page, 'people pending');
      await pendingRow.click();
      await testId(page, 'people-save').waitFor({ state: 'visible' });
      assert.ok(/Aprobar/i.test(await testId(page, 'people-save').innerText()), 'pending approve action missing');
      await capture(page, captureDir, `${target.key}-people-detail`);
      await assertNoHorizontalOverflow(page, 'people detail');
      await testId(page, 'people-save').click();
      await testId(page, 'people-save').waitFor({ state: 'hidden' });
      const activeRow = peopleRow('Con acceso');
      await activeRow.waitFor({ state: 'visible' });
      assert.equal(await activeRow.count(), 1, 'approved person missing or duplicated in Con acceso');
      await activeRow.click();
      await testId(page, 'people-save').waitFor({ state: 'visible' });
      for (const permission of ['catalogo', 'pedidos']) {
        const grant = testId(page, `people-grant-${permission}`);
        await grant.waitFor({ state: 'visible' });
        assert.ok(await grant.isEnabled(), `${permission} permission disabled`);
      }
      await page.waitForFunction(() => {
        const save = document.querySelector('[data-testid="people-save"]');
        return save instanceof HTMLButtonElement && !save.disabled;
      });
      const grant = testId(page, 'people-grant-pedidos');
      const beforePermission = await grant.isChecked();
      await grant.click();
      assert.equal(await grant.isChecked(), !beforePermission, 'permission switch did not change');
      const saveButton = testId(page, 'people-save');
      await page.waitForFunction(() => {
        const save = document.querySelector('[data-testid="people-save"]');
        return save instanceof HTMLButtonElement && !save.disabled;
      });
      await saveButton.click();
      await testId(page, 'people-save').waitFor({ state: 'hidden' });
      await activeRow.waitFor({ state: 'visible' });
      await activeRow.click();
      await testId(page, 'people-save').waitFor({ state: 'visible' });
      const persistedGrant = testId(page, 'people-grant-pedidos');
      await persistedGrant.waitFor({ state: 'visible' });
      assert.equal(await persistedGrant.isChecked(), !beforePermission, 'permission not persisted after reopening person');
      await capture(page, captureDir, `${target.key}-people-permission`);
      await assertNoHorizontalOverflow(page, 'people permission');
      if (process.env.MACA_TEST_HOLD_ACCOUNT_REMOVAL117 === '1') {
        assert.equal(await testId(page, 'people-remove').isDisabled(), true, 'people-remove should be disabled while account removal is held');
        assert.equal(await page.getByText('La opción de quitar acceso estará disponible al terminar la actualización.', { exact: true }).textContent(), 'La opción de quitar acceso estará disponible al terminar la actualización.');
        await capture(page, captureDir, `${target.key}-people-held`);
        assert.equal(pageErrors.length, 0, 'unexpected page errors');
        assert.equal(consoleErrors.length, 0, 'unexpected console errors');
        return;
      }
      await testId(page, 'people-remove').click();
      await testId(page, 'people-confirm').waitFor({ state: 'visible' });
      const dialog = page.getByRole('dialog');
      const channelLuminance = (value) => {
        const normalized = value / 255;
        return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
      };
      const luminance = (color) => 0.2126 * channelLuminance(color[0]) + 0.7152 * channelLuminance(color[1]) + 0.0722 * channelLuminance(color[2]);
      const contrast = async (locator) => {
        const colors = await locator.evaluate((element) => {
          const parse = (value) => value.match(/\d+(?:\.\d+)?/g)?.slice(0, 3).map(Number) ?? null;
          let node = element;
          let background = 'rgba(0, 0, 0, 0)';
          while (node) {
            const value = getComputedStyle(node).backgroundColor;
            if (value && value !== 'transparent' && value !== 'rgba(0, 0, 0, 0)') {
              background = value;
              break;
            }
            node = node.parentElement;
          }
          return { foreground: parse(getComputedStyle(element).color), background: parse(background) };
        });
        assert.ok(colors.foreground && colors.background, 'missing computed colors');
        const foreground = luminance(colors.foreground);
        const background = luminance(colors.background);
        return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
      };
      const contrastTargets = [
        ['heading', dialog.locator('h1,h2,h3,h4,h5,h6').first()],
        ['paragraph', dialog.locator('p').first()],
        ['cancel', dialog.getByRole('button', { name: 'Cancelar' })],
      ];
      for (const [name, locator] of contrastTargets) {
        assert.ok((await contrast(locator)) >= 4.5, `${name} contrast below 4.5`);
      }
      await capture(page, captureDir, `${target.key}-people-confirm`);
      await assertNoHorizontalOverflow(page, 'people confirm');
      await testId(page, 'people-confirm').click();
      await testId(page, 'people-save').waitFor({ state: 'hidden' });
      const inactiveRow = peopleRow('Sin acceso');
      await inactiveRow.waitFor({ state: 'visible' });
      assert.equal(await inactiveRow.count(), 1, 'removed person missing from Sin acceso');
      await capture(page, captureDir, `${target.key}-people-removed`);
      await assertNoHorizontalOverflow(page, 'people removed');
      await inactiveRow.click();
      await testId(page, 'people-save').waitFor({ state: 'visible' });
      assert.ok(/Devolver/i.test(await testId(page, 'people-save').innerText()), 'restore action missing');
      await testId(page, 'people-save').click();
      await testId(page, 'people-save').waitFor({ state: 'hidden' });
      const restoredRow = peopleRow('Con acceso');
      await restoredRow.waitFor({ state: 'visible' });
      assert.equal(await restoredRow.count(), 1, 'person missing or duplicated in Con acceso after restore');
      assert.equal(await page.locator('[data-testid="people-row-synthetic-person"]').count(), 1, 'person duplicated after restore');
      assert.equal(await peopleRow('Sin acceso').count(), 0, 'person still listed in Sin acceso after restore');
      await capture(page, captureDir, `${target.key}-people-restored`);
      await assertNoHorizontalOverflow(page, 'people restored');
      assert.equal(pageErrors.length, 0, 'unexpected page errors');
      assert.equal(consoleErrors.length, 0, 'unexpected console errors');
      return;
    }
    const datesTest = process.env.MACA_DATES_TEST === '1';
    const prefsTest = process.env.MACA_PREFS_TEST === '1';
    const dt = (id) => testId(page, id);
    if (datesTest) {
      await dt('tab-more').click();
      await dt('more-dates').click();
      await dt('dates-page').waitFor({ state: 'visible' });
      const tomorrow = await page.evaluate(() => {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        const p = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
      });
      await dt('dates-closed').fill(tomorrow);
      await dt('dates-add-closed').click();
      await dt('dates-remove-closed').first().waitFor({ state: 'visible' });
      await dt('dates-remove-closed').first().click();
      await capture(page, captureDir, `${target.key}-dates-undo`);
      await dt('dates-undo').click();
      await dt('dates-remove-closed').first().waitFor({ state: 'visible' });
      await dt('dates-annual').locator('summary').click();
      await dt('dates-add-annual').click();
      await dt('dates-annual-close').click(); await page.getByRole('dialog').waitFor({ state: 'hidden' }); assert.equal(await dt('dates-annual-name').count(), 0); await dt('dates-add-annual').click();
      await capture(page, captureDir, `${target.key}-dates-annual`);
      await dt('dates-annual-name').fill('Ensayo anual');
      await dt('dates-annual-day').fill('15/5');
      await dt('dates-annual-lead').fill('4');
      await dt('dates-annual-save').click();
      await page.getByRole('button', { name: /Ensayo anual/ }).first().waitFor({ state: 'visible' });
      await dt('dates-annual').locator('summary').click();
      await capture(page, captureDir, `${target.key}-dates-top`);
      await dt('dates-peaks-name').fill('Ensayo oferta');
      await dt('dates-peaks-from').fill('2025-01-01');
      await dt('dates-peaks-to').fill('2030-12-31');
      await dt('dates-add-peaks').click();
      await page.getByText('Ensayo oferta', { exact: true }).first().waitFor({ state: 'visible' });
      await dt('dates-promos-name').fill('Ensayo oferta');
      await dt('dates-promos-from').fill('2025-01-01');
      await dt('dates-promos-to').fill('2030-12-31');
      await dt('dates-promos-pct').fill('100');
      await dt('dates-add-promos').click();
      const promoAlert = page.getByRole('alert').filter({ hasText: 'Revisa el nombre, las fechas y el descuento, si aplica.' });
      await promoAlert.waitFor({ state: 'visible' });
      if ((await promoAlert.evaluate((el) => el === document.activeElement)) !== true) {
        throw new Error('promo alert is not focused');
      }
      if ((await dt('dates-remove-promos').count()) !== 0) {
        throw new Error('promo was added despite invalid discount');
      }
      await dt('dates-promos-pct').fill('10');
      await dt('dates-add-promos').click();
      await page.getByText('Ensayo oferta · 10 %', { exact: true }).waitFor({ state: 'visible' });
      await capture(page, captureDir, `${target.key}-dates-promo`);
      await page.reload();
      await dt('home-start').waitFor({ state: 'visible' });
      await dt('tab-more').click();
      await dt('more-dates').click();
      await dt('dates-page').waitFor({ state: 'visible' });
      await page.getByText('Ensayo oferta', { exact: true }).waitFor({ state: 'visible' });
      await page.getByText('Ensayo oferta · 10 %', { exact: true }).waitFor({ state: 'visible' });
      await dt('dates-remove-closed').waitFor({ state: 'visible' });
      await dt('workshop-alerts').click();
      await dt('dates-page').locator('button', { hasText: 'Ensayo oferta' }).waitFor({ state: 'visible' });
      await page.reload();
      await dt('home-start').waitFor({ state: 'visible' });
    }
    if (process.env.MACA_PAGE_TEST === '1') {
      // Mi página (#565, tarea 4.2): un texto, una entrada de blog y una de redes; se guardan, se reabren y l.php se rechaza.
      // Va antes de Preferencias: page.clock inyecta su script en cada marco y WebKit avisa que la vista previa
      // (iframe sandbox sin allow-scripts) lo bloquea; el aviso es de la prueba, no de la app.
      const description = 'Descripción de ensayo para la página.';
      const blogTitle = 'Entrada de ensayo';
      const redTitle = 'Publicación de ensayo';
      const redUrl = 'https://instagram.com/p/Ensayo565/?igsh=ficticio';
      const redCanonical = 'https://www.instagram.com/p/Ensayo565/';
      const linkError = 'Pega el enlace de la publicación de Instagram o Facebook que empieza con https://.';
      const openPage = async () => {
        await dt('tab-more').click();
        await dt('more-manage').click();
        await dt('mypage-page').waitFor({ state: 'visible' });
        await dt('mypage-open-ramos').waitFor({ state: 'visible' });
      };
      const back = async () => {
        await dt('mypage-page').getByRole('button', { name: 'Volver', exact: true }).first().click();
      };
      const postRow = (title) => dt('mypage-page').locator('[data-testid^="mypage-post-"]').filter({ hasText: title });
      await openPage();
      await assertNoHorizontalOverflow(page, 'mypage-home');
      await capture(page, captureDir, `${target.key}-page-home`);

      await dt('mypage-open-ramos').click();
      await dt(`mypage-ramo-edit-${MODEL_ID}`).click();
      await dt('mypage-ramo-description').fill(description);
      await capture(page, captureDir, `${target.key}-page-ramo`);
      await dt('mypage-save').click();
      await dt(`mypage-ramo-${MODEL_ID}`).waitFor({ state: 'visible' });
      await back();
      await dt('mypage-open-redes').click();

      await dt('mypage-add-blog').click();
      await dt('mypage-post-title').fill(blogTitle);
      await dt('mypage-post-text').fill('Texto de ensayo del blog.');
      await dt('mypage-save').click();
      await postRow(blogTitle).waitFor({ state: 'visible' });

      await dt('mypage-add-red').click();
      await dt('mypage-post-url').fill('https://www.facebook.com/l.php?u=https%3A%2F%2Fejemplo.test%2F');
      await dt('mypage-post-title').fill(redTitle);
      await dt('mypage-post-text').fill('Texto de ensayo de redes.');
      await dt('mypage-save').click();
      // Como v1.17: el error va junto a «Guardar cambios», recibe el foco y no ofrece «Recargar».
      const errorBox = dt('mypage-draft-error');
      await page.waitForFunction((expected) => (
        document.querySelector('[data-testid="mypage-draft-error"]')?.textContent?.trim() === expected
      ), linkError);
      await page.waitForFunction(() => document.activeElement?.getAttribute('data-testid') === 'mypage-draft-error');
      assert.equal(await errorBox.getAttribute('role'), 'alert');
      assert.equal(await dt('mypage-error').count(), 0, 'el error del enlace salió arriba');
      assert.equal(await dt('mypage-page').getByRole('button', { name: 'Recargar' }).count(), 0, 'el error del enlace ofrece Recargar');
      assert.equal(await dt('mypage-post-url').count(), 1, 'el enlace l.php cerró el borrador');
      await assertNoHorizontalOverflow(page, 'mypage-red-error');
      await capture(page, captureDir, `${target.key}-page-red-error`);
      await dt('mypage-post-url').fill(redUrl);
      await dt('mypage-save').click();
      await postRow(redTitle).waitFor({ state: 'visible' });
      assert.equal(await dt('mypage-draft-error').count(), 0, 'el error del enlace siguió visible');
      assert.match(await postRow(redTitle).innerText(), /Instagram/);
      assert.match(await postRow(blogTitle).innerText(), /Blog del taller/);
      await capture(page, captureDir, `${target.key}-page-redes`);

      await page.reload({ waitUntil: 'domcontentloaded' });
      await dt('home-start').waitFor({ state: 'visible' });
      await openPage();
      await dt('mypage-open-ramos').click();
      await dt(`mypage-ramo-edit-${MODEL_ID}`).click();
      assert.equal(await dt('mypage-ramo-description').inputValue(), description, 'la descripción no se guardó');
      await back();
      await back();
      await dt('mypage-open-redes').click();
      await postRow(blogTitle).waitFor({ state: 'visible' });
      await postRow(redTitle).locator('button').first().click();
      assert.equal(await dt('mypage-post-url').inputValue(), redCanonical, 'el enlace no quedó en su forma canónica');
      assert.equal(await dt('mypage-post-title').inputValue(), redTitle);
      await capture(page, captureDir, `${target.key}-page-reopen`);
      await back();
      await back();
      await back();
      await dt('tab-home').click();
      await dt('home-start').waitFor({ state: 'visible' });
    }
    if (prefsTest) {
      // Arranca 30 min atrás para que al final el reloj solo avance al restaurarse (nunca hacia atrás).
      await page.clock.install({ time: new Date(Date.now() - 30 * 60 * 1000) });
      await page.clock.resume();
      await page.reload({ waitUntil: 'domcontentloaded' });
      await dt('home-start').waitFor({ state: 'visible' });
      const testPin = '4826';
      const wrongPin = '0000';
      const waitHtmlClass = async (name, present) => {
        await page.waitForFunction(([className, wanted]) => (
          document.documentElement.classList.contains(className) === wanted
        ), [name, present]);
      };
      const pressPinDigits = async (pin) => {
        for (let index = 0; index < pin.length; index += 1) {
          await page.keyboard.press(pin[index]);
          if (index < pin.length - 1) {
            await page.waitForFunction((expected) => {
              const dialog = document.querySelector('[data-testid="pin-lock"]');
              const status = dialog ? dialog.querySelector('[role="status"]') : null;
              return !!status && (status.textContent || '').includes(expected);
            }, `${index + 1} de 4 dígitos`);
          }
        }
      };
      const waitPinLock = async () => {
        await dt('pin-lock').waitFor({ state: 'visible' });
        await page.waitForFunction(() => {
          const dialog = document.querySelector('[data-testid="pin-lock"]');
          const shell = document.querySelector('[data-testid="workshop-frame"]');
          return !!dialog && dialog.open && !!shell && !!shell.closest('[inert]');
        });
        await page.waitForFunction(() => (
          !!document.activeElement?.closest('[data-testid="pin-lock"]')
        ));
      };

      await dt('tab-more').click();
      await dt('more-preferences').click();
      await dt('prefs-page').waitFor({ state: 'visible' });
      assert.equal((await dt('prefs-title').innerText()).trim(), 'Preferencias');
      await capture(page, captureDir, `${target.key}-prefs`);

      await dt('prefs-appearance').selectOption({ label: 'Noche' });
      await waitHtmlClass('night', true);
      const contrast = await page.evaluate(() => {
        const parseColor = (value) => {
          const match = String(value).match(/rgba?\(([^)]+)\)/);
          if (!match) return null;
          const parts = match[1].split(/[ ,/]+/).filter(Boolean).map(Number);
          if (parts.length < 3 || parts.some((part) => !Number.isFinite(part))) return null;
          return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
        };
        const background = (element) => {
          const layers = [];
          for (let node = element; node; node = node.parentElement) {
            const color = parseColor(getComputedStyle(node).backgroundColor);
            if (!color || color.a <= 0) continue;
            layers.push(color);
            if (color.a >= 1) break;
          }
          let base = { r: 255, g: 255, b: 255 };
          for (let index = layers.length - 1; index >= 0; index -= 1) {
            const layer = layers[index];
            base = {
              r: layer.r * layer.a + base.r * (1 - layer.a),
              g: layer.g * layer.a + base.g * (1 - layer.a),
              b: layer.b * layer.a + base.b * (1 - layer.a),
            };
          }
          return base;
        };
        const channel = (value) => {
          const normalized = value / 255;
          return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
        };
        const luminance = ({ r, g, b }) => (
          0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
        );
        const ratio = (foreground, back) => {
          const a = luminance(foreground);
          const b = luminance(back);
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        };
        const measure = (id) => {
          const element = document.querySelector(`[data-testid="${id}"]`);
          if (!element) return null;
          const style = getComputedStyle(element);
          const foreground = parseColor(style.color);
          if (!foreground) return null;
          const back = background(element);
          return {
            text: (element.textContent || '').trim(),
            color: style.color,
            background: `rgb(${Math.round(back.r)}, ${Math.round(back.g)}, ${Math.round(back.b)})`,
            ratio: ratio(foreground, back),
          };
        };
        return { title: measure('prefs-title'), fine: measure('prefs-fine') };
      });
      assert.ok(contrast.title && contrast.fine, 'no se encontraron los textos de Preferencias');
      assert.equal(contrast.title.text, 'Preferencias');
      assert.equal(contrast.fine.text, 'Pestañas, ramos, pagos y entregas. El volumen depende de tu equipo.');
      assert.ok(contrast.title.ratio >= 4.5, `contraste insuficiente del título: ${JSON.stringify(contrast.title)}`);
      assert.ok(contrast.fine.ratio >= 4.5, `contraste insuficiente del texto fino: ${JSON.stringify(contrast.fine)}`);
      await capture(page, captureDir, `${target.key}-prefs-night`);
      await dt('prefs-appearance').selectOption({ label: 'Día' });
      await waitHtmlClass('night', false);

      await dt('prefs-large').check();
      await waitHtmlClass('amplio', true);
      await capture(page, captureDir, `${target.key}-prefs-large`);
      await dt('prefs-large').uncheck();
      await waitHtmlClass('amplio', false);

      await dt('prefs-reduce-motion').click();
      await waitHtmlClass('still', true);
      await dt('prefs-reduce-motion').click();
      await waitHtmlClass('still', false);

      await dt('prefs-pin').click();
      await dt('pin-create').waitFor({ state: 'visible' });
      await dt('pin-first').fill(testPin);
      await dt('pin-second').fill(testPin);
      await dt('pin-on').click();
      await dt('pin-create').waitFor({ state: 'detached' });
      await page.waitForFunction(() => (
        document.querySelector('[data-testid="prefs-pin"]')?.checked === true
      ));
      await dt('prefs-lock-now').waitFor({ state: 'visible' });
      await dt('prefs-pin').focus();
      const focusBeforeLock = await page.evaluate(() => (
        document.activeElement?.getAttribute('data-testid') ?? null
      ));
      assert.equal(focusBeforeLock, 'prefs-pin', 'el foco debe quedar en el interruptor de PIN');
      // La actividad reinicia la cuenta: 10 min, una tecla y 14 min más no bloquean.
      await page.clock.fastForward(10 * 60 * 1000);
      await nextPaint(page);
      assert.equal(await dt('pin-lock').count(), 0, 'bloqueó a los 10 minutos');
      await page.keyboard.press('Shift');
      await page.clock.fastForward(14 * 60 * 1000);
      await nextPaint(page);
      assert.equal(await dt('pin-lock').count(), 0, 'bloqueó antes de los 15 minutos desde la última actividad');
      await page.clock.fastForward(1 * 60 * 1000);
      await waitPinLock();
      await capture(page, captureDir, `${target.key}-prefs-pin-lock`);
      await page.keyboard.press('Escape');
      await nextPaint(page);
      assert.equal(await dt('pin-lock').evaluate((dialog) => dialog.open), true, 'Escape cerró el bloqueo con PIN');
      const closedByWatcher = await page.evaluate(() => {
        const dialog = document.querySelector('[data-testid="pin-lock"]');
        if (!(dialog instanceof HTMLDialogElement)) return false;
        dialog.close();
        return true;
      });
      assert.equal(closedByWatcher, true, 'no se pudo simular Atrás con el close watcher');
      await page.waitForFunction(() => {
        const dialog = document.querySelector('[data-testid="pin-lock"]');
        const shell = document.querySelector('[data-testid="workshop-frame"]');
        return !!dialog && dialog.open
          && !!shell && !!shell.closest('[inert]')
          && !!document.activeElement?.closest('[data-testid="pin-lock"]');
      });
      await pressPinDigits(wrongPin);
      await page.waitForFunction(() => (
        (document.querySelector('[data-testid="pin-error"]')?.textContent || '').trim()
          === 'El PIN no coincide. Inténtalo de nuevo.'
      ));
      await pressPinDigits(testPin);
      await dt('pin-lock').waitFor({ state: 'detached' });
      await page.waitForFunction((expected) => (
        document.activeElement?.getAttribute('data-testid') === expected
      ), focusBeforeLock);
      await nextPaint(page);
      assert.equal(await page.evaluate(() => (
        document.activeElement?.getAttribute('data-testid') ?? null
      )), focusBeforeLock, 'el foco no se mantuvo tras 2 frames');
      assert.equal(await page.evaluate(() => {
        const shell = document.querySelector('[data-testid="workshop-frame"]');
        return !!shell && !shell.closest('[inert]');
      }), true, 'el shell sigue inerte tras desbloquear');
      assert.equal(await dt('pin-lock').count(), 0);

      await page.reload({ waitUntil: 'domcontentloaded' });
      await waitPinLock();
      assert.ok((await dt('pin-lock').innerText()).includes('Ingresa tu PIN'), 'la recarga no pidió el PIN');
      await pressPinDigits(testPin);
      await dt('pin-lock').waitFor({ state: 'detached' });
      await dt('home-start').waitFor({ state: 'visible' });
      await page.waitForFunction(() => {
        const active = document.activeElement;
        if (!active || active === document.body) return false;
        return !!active.closest('[data-workshop-screen]');
      });

      await dt('tab-more').click();
      await dt('more-preferences').click();
      await dt('prefs-page').waitFor({ state: 'visible' });
      const switches = ['prefs-appearance', 'prefs-audio', 'prefs-vibration', 'prefs-reduce-motion', 'prefs-large', 'prefs-pin'];
      const reached = new Set();
      await page.evaluate(() => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      });
      for (let tries = 0; tries < 80 && reached.size < switches.length; tries += 1) {
        await page.keyboard.press('Tab');
        const focus = await page.evaluate(() => {
          const element = document.activeElement;
          if (!(element instanceof HTMLElement)) return null;
          const style = getComputedStyle(element);
          const alpha = style.outlineColor.startsWith('rgba(')
            ? Number(style.outlineColor.slice(style.outlineColor.lastIndexOf(',') + 1, -1))
            : 1;
          return {
            id: element.getAttribute('data-testid'),
            outlineStyle: style.outlineStyle,
            outlineWidth: Number.parseFloat(style.outlineWidth) || 0,
            outlineColor: style.outlineColor,
            outlineAlpha: alpha,
          };
        });
        if (!focus || !switches.includes(focus.id)) continue;
        assert.notEqual(focus.outlineStyle, 'none', `${focus.id} sin estilo de foco`);
        assert.ok(focus.outlineWidth > 0, `${focus.id} sin ancho de foco`);
        assert.ok(focus.outlineAlpha > 0 && focus.outlineColor !== 'transparent', `${focus.id} sin color de foco`);
        reached.add(focus.id);
      }
      assert.deepEqual([...reached].sort(), [...switches].sort(), 'Tab debe llegar a la apariencia y a cada interruptor');

      const audioBefore = await dt('prefs-audio').isChecked();
      await dt('prefs-audio').focus();
      await page.keyboard.press('Space');
      await page.waitForFunction((expected) => (
        document.querySelector('[data-testid="prefs-audio"]')?.checked === expected
      ), !audioBefore);
      // Interruptor nativo (checkbox con role=switch): Espacio conmuta; Enter es opcional en APG y el nativo no lo usa.
      await page.keyboard.press('Space');
      await page.waitForFunction((expected) => (
        document.querySelector('[data-testid="prefs-audio"]')?.checked === expected
      ), audioBefore);

      await dt('prefs-pin').click();
      await dt('prefs-pin-remove').waitFor({ state: 'visible' });
      await dt('prefs-pin-remove').click();
      await page.waitForFunction(() => (
        document.querySelector('[data-testid="prefs-pin"]')?.checked === false
      ));
      assert.equal(await page.evaluate(() => localStorage.getItem('maca-device-pin-v1')), null, 'el PIN no se quitó');
      assert.equal(await dt('prefs-lock-now').count(), 0);
      await dt('prefs-back').click();
      await dt('tab-home').click();
      await dt('home-start').waitFor({ state: 'visible' });
      // Restaura el reloj al tiempo real actual; el falso arrancó atrás, así que este salto es hacia adelante.
      await page.clock.setSystemTime(new Date());
    }
    if (process.env.MACA_STOCK_TEST === '1') {
      await testId(page, 'tab-more').click();
      await testId(page, 'more-stock').waitFor({ state: 'visible' });
      await capture(page, captureDir, `${target.key}-more`);
      await testId(page, 'more-stock').click();
      await testId(page, 'stock-new').click();
      await testId(page, 'stock-name').fill('Dalia de ensayo');
      await testId(page, 'stock-kind').selectOption('flor');
      await testId(page, 'stock-family').fill('Dalia');
      await testId(page, 'stock-unit').selectOption('caja');
      await testId(page, 'stock-package').click();
      await testId(page, 'stock-count').fill('3');
      await testId(page, 'stock-cost').fill('10');
      await testId(page, 'stock-apply').click();
      assert.equal(Number(await testId(page, 'stock-base').inputValue()), 3.33);
      await testId(page, 'stock-season').fill('4');
      await assertNoHorizontalOverflow(page, 'stock-form');
      await capture(page, captureDir, `${target.key}-stock-form`);
      await testId(page, 'stock-save').click();
      if (process.env.MACA_STOCK_READONLY === '1') {
        const alert = page.locator('dialog[open] [role=alert]');
        await alert.waitFor({ state: 'visible' });
        assert.match(await alert.innerText(), /No se pudo guardar/);
        assert.equal(await testId(page, 'stock-excel').isDisabled(), true);
        await page.keyboard.press('Escape');
        await page.locator('dialog[open]').waitFor({ state: 'detached' });
        assert.equal(
          await testId(page, 'stock-row').filter({ hasText: 'Dalia de ensayo' }).count(),
          0,
        );
        assert.equal(pageErrors.length, 0, 'page errors occurred');
        assert.equal(consoleErrors.length, 0, 'console errors occurred');
        return;
      }
      const stockRow = testId(page, 'stock-row').filter({ hasText: 'Dalia de ensayo' });
      await stockRow.waitFor({ state: 'visible' });
      assert.match(await stockRow.innerText(), /4[.,]00/);
      await testId(page, 'stock-search').fill('Dalia');
      await capture(page, captureDir, `${target.key}-stock-list`);
      await stockRow.click();
      await testId(page, 'stock-season').fill('8');
      await testId(page, 'stock-dismiss').click();
      assert.doesNotMatch(await stockRow.innerText(), /Se cobra a su precio/);
      assert.match(await stockRow.innerText(), /Vigente hasta/);
      await testId(page, 'stock-search').fill('');
      await testId(page, 'stock-new').click();
      await testId(page, 'stock-name').fill('Detalle de ensayo');
      await testId(page, 'stock-extra').check();
      await testId(page, 'stock-kind').selectOption('adicional');
      await testId(page, 'stock-base').fill('2');
      await testId(page, 'stock-save').click();
      const stockDetailRow = testId(page, 'stock-row').filter({ hasText: 'Detalle de ensayo' });
      await stockDetailRow.waitFor({ state: 'visible' });
      assert.match(await stockDetailRow.innerText(), /Se cobra a su precio/);
      await testId(page, 'tab-home').click();
      await page.reload({ waitUntil: 'domcontentloaded' });
      await testId(page, 'home-start').waitFor({ state: 'visible' });
      await testId(page, 'tab-more').click();
      await testId(page, 'more-stock').click();
      const stockRowAfter = testId(page, 'stock-row').filter({ hasText: 'Dalia de ensayo' });
      await stockRowAfter.waitFor({ state: 'visible' });
      assert.match(await stockRowAfter.innerText(), /4[.,]00/);
      await stockRowAfter.click();
      await testId(page, 'stock-season').fill('5');
      await testId(page, 'stock-save').click();
      await stockRowAfter.filter({ hasText: /5[.,]00/ }).waitFor({ state: 'visible' });
      assert.match(await stockRowAfter.innerText(), /5[.,]00/);
      await testId(page, 'stock-excel').click();
      const sheetText = testId(page, 'sheet-text');
      await sheetText.waitFor({ state: 'visible' });
      await sheetText.fill(['Dalia de ensayo\tcaja\t6.00', 'Jacinto de ensayo\ttallo\t2,50', 'Jacinto de ensayo\ttallo\t9'].join('\n'));
      await capture(page, captureDir, `${target.key}-stock-paste`);
      await testId(page, 'sheet-load').click();
      await testId(page, 'sheet-kind-1').waitFor({ state: 'visible' });
      await testId(page, 'sheet-kind-1').selectOption('flor');
      await testId(page, 'sheet-kind-2').selectOption('flor');
      await testId(page, 'sheet-check').click();
      const sheetError = testId(page, 'sheet-error');
      await sheetError.waitFor({ state: 'visible' });
      assert.match(await sheetError.innerText(), /[Rr]epetida|duplicad/i);
      await page.waitForFunction(() => document.activeElement?.getAttribute('data-testid') === 'sheet-name-2');
      assert.equal(await testId(page, 'sheet-apply').count(), 0);
      await testId(page, 'sheet-skip-2').check();
      await sheetError.waitFor({ state: 'hidden' });
      await testId(page, 'sheet-later').click();
      await testId(page, 'stock-excel').waitFor({ state: 'visible' });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await testId(page, 'home-start').waitFor({ state: 'visible' });
      await testId(page, 'tab-more').click();
      await testId(page, 'more-stock').waitFor({ state: 'visible' });
      await testId(page, 'more-stock').click();
      await testId(page, 'stock-excel').waitFor({ state: 'visible' });
      await testId(page, 'stock-excel').click();
      await testId(page, 'sheet-kind-2').waitFor({ state: 'visible' });
      assert.equal(await testId(page, 'sheet-kind-1').inputValue(), 'flor');
      assert.equal(await testId(page, 'sheet-kind-2').inputValue(), 'flor');
      assert.equal(await testId(page, 'sheet-skip-2').isChecked(), true);
      assert.equal(await testId(page, 'sheet-base-1').inputValue(), '2,50');
      assert.equal(await testId(page, 'sheet-name-1').getAttribute('maxlength'), '70');
      assert.equal(await testId(page, 'sheet-base-1').getAttribute('inputmode'), 'decimal');
      await capture(page, captureDir, `${target.key}-stock-review`);
      await testId(page, 'sheet-check').click();
      await testId(page, 'sheet-apply').waitFor({ state: 'visible' });
      await capture(page, captureDir, `${target.key}-stock-confirm`);
      await testId(page, 'sheet-apply').click();
      const sheetJacintoRow = testId(page, 'stock-row').filter({ hasText: 'Jacinto de ensayo' });
      const sheetDaliaRow = testId(page, 'stock-row').filter({ hasText: 'Dalia de ensayo' });
      await sheetJacintoRow.waitFor({ state: 'visible' });
      await sheetDaliaRow.waitFor({ state: 'visible' });
      await sheetJacintoRow.filter({ hasText: /2[.,]50/ }).waitFor({ state: 'visible' });
      await sheetDaliaRow.filter({ hasText: /5[.,]00/ }).waitFor({ state: 'visible' });
      await sheetDaliaRow.filter({ hasText: /18[.,]00/ }).waitFor({ state: 'visible' });
      assert.match(await sheetJacintoRow.innerText(), /2[.,]50/);
      assert.match(await sheetDaliaRow.innerText(), /5[.,]00/);
      assert.match(await sheetDaliaRow.innerText(), /18[.,]00/);
      await testId(page, 'sheet-undo').waitFor({ state: 'visible' });
      await testId(page, 'sheet-undo').click();
      await sheetJacintoRow.waitFor({ state: 'hidden' });
      await sheetDaliaRow.filter({ hasText: /10[.,]00/ }).waitFor({ state: 'visible' });
      await testId(page, 'stock-excel').click();
      await testId(page, 'sheet-skip-2').waitFor({ state: 'visible' });
      assert.equal(await testId(page, 'sheet-skip-2').isChecked(), true);
      await testId(page, 'sheet-discard').waitFor({ state: 'visible' });
      await testId(page, 'sheet-discard').click();
      await testId(page, 'sheet-confirm-discard').waitFor({ state: 'visible' });
      await testId(page, 'sheet-confirm-discard').click();
      await testId(page, 'sheet-undo').waitFor({ state: 'visible' });
      await testId(page, 'sheet-undo').click();
      await testId(page, 'stock-excel').click();
      await testId(page, 'sheet-skip-2').waitFor({ state: 'visible' });
      assert.equal(await testId(page, 'sheet-skip-2').isChecked(), true);
      await testId(page, 'sheet-check').click();
      await testId(page, 'sheet-apply').waitFor({ state: 'visible' });
      await testId(page, 'sheet-apply').click();
      await sheetJacintoRow.waitFor({ state: 'visible' });
      await sheetDaliaRow.filter({ hasText: /18[.,]00/ }).waitFor({ state: 'visible' });
      await capture(page, captureDir, `${target.key}-stock-applied`);
      await testId(page, 'tab-home').click();
      await testId(page, 'home-start').click();
      await testId(page, 'editor-addLine').click();
      await testId(page, 'supply-dialog').waitFor({ state: 'visible' });
      await testId(page, 'supply-search').fill('Dalia');
      await page.locator('[data-testid^="supply-row-"]').filter({ hasText: 'Dalia de ensayo' }).first().click();
      await testId(page, 'supply-dialog').waitFor({ state: 'detached' });
      await waitForPrice(page, 13);
      await capture(page, captureDir, `${target.key}-stock-quote`);
      if (process.env.MACA_BOUQUET_TEST === '1') {
        await choosePhoto(page, '#e53935', undefined);
        await testId(page, 'editor-menu').click();
        await testId(page, 'quote-menu-save-model-117').click();
        await testId(page, 'bouquet-use-photo').check();
        await testId(page, 'bouquet-name-new').fill('Jardín de ensayo');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true, 'bouquet-save horizontal overflow');
        await capture(page, captureDir, `${target.key}-stock-bouquet-save`);
        await testId(page, 'bouquet-save-new').click();
        await testId(page, 'bouquet-save-new').waitFor({ state: 'detached' });
        await page.reload();
        await testId(page, 'home-start').waitFor({ state: 'visible' });
        await testId(page, 'tab-more').click();
        await testId(page, 'more-catalog').click();
        const card = page.getByRole('button', { name: /^Jardín de ensayo,/ });
        await card.waitFor({ state: 'visible' });
        await page.getByRole('button', { name: 'Favorito Jardín de ensayo' }).click();
        await page.getByRole('button', { name: 'Favorito Jardín de ensayo', pressed: true }).waitFor({ state: 'visible' });
        await testId(page, 'home-favorites').click();
        const bouquetDetailEdit = await waitForCatalogEdit(page, () => card.click(), `${target.key} stock bouquet`);
        assert.equal(await bouquetDetailEdit.count(), 1, 'catalog edit missing from bouquet detail');
        const detailImg = page.getByAltText('Jardín de ensayo');
        await detailImg.waitFor({ state: 'visible' });
        await page.waitForFunction(() => {
          const img = Array.from(document.images).find((el) => el.alt === 'Jardín de ensayo');
          return !!img && img.complete && img.naturalWidth > 0;
        });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true, 'bouquet-detail horizontal overflow');
        await capture(page, captureDir, `${target.key}-stock-bouquet-detail`);
        await testId(page, 'bouquet-edit').click();
        await testId(page, 'tab-more').click();
        await testId(page, 'model-confirm-discard').waitFor({ state: 'visible' });
        await page.getByRole('dialog').getByRole('button', { name: 'Cancelar', exact: true }).click();
        await testId(page, 'model-confirm-discard').waitFor({ state: 'detached' });
        await testId(page, 'model-save').waitFor({ state: 'visible' });
        await testId(page, 'model-add-size').click();
        await testId(page, 'model-size-text').fill('Doble');
        await testId(page, 'model-size-apply').click();
        await testId(page, 'model-drop-size').click();
        await testId(page, 'model-undo').click();
        const dobleSize = testId(page, 'model-size-1');
        if ((await dobleSize.getAttribute('aria-pressed')) !== 'true') await dobleSize.click();
        await testId(page, 'model-qty-0').fill('2');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true, 'bouquet-edit horizontal overflow');
        await capture(page, captureDir, `${target.key}-stock-bouquet-edit`);
        await testId(page, 'model-save').scrollIntoViewIfNeeded();
        await capture(page, captureDir, `${target.key}-stock-bouquet-edit-fields`);
        await testId(page, 'model-save').click();
        await testId(page, 'bouquet-quote').waitFor({ state: 'visible' });
        await testId(page, 'bouquet-edit').click();
        await testId(page, 'model-rename').click();
        await testId(page, 'model-size-text').fill('Temporal');
        await testId(page, 'model-size-apply').click();
        await testId(page, 'model-save').click();
        await testId(page, 'bouquet-size-1').filter({ hasText: 'Temporal' }).waitFor({ state: 'visible' });
        await testId(page, 'bouquet-undo').click();
        await testId(page, 'bouquet-size-1').filter({ hasText: 'Doble' }).waitFor({ state: 'visible' });
        await page.reload();
        await testId(page, 'home-start').waitFor({ state: 'visible' });
        await testId(page, 'tab-more').click();
        await testId(page, 'more-catalog').click();
        await card.click();
        await testId(page, 'bouquet-size-1').click();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true, 'bouquet-size horizontal overflow');
        await capture(page, captureDir, `${target.key}-stock-bouquet-size`);
        await testId(page, 'bouquet-quote').click();
        await waitForPrice(page, 26);
      }
      assert.equal(pageErrors.length, 0, 'page errors occurred');
      assert.equal(consoleErrors.length, 0, 'console errors occurred');
      return;
    }
    const clientsTest = process.env.MACA_CLIENT_TEST === '1';
    if (clientsTest) {
      await testId(page, 'tab-clients').click();
      await testId(page, 'client-new').click();
      await testId(page, 'client-name').fill('Persona sintética');
      await testId(page, 'client-phone').fill('5512345678');
      await testId(page, 'client-notes').fill('Nota privada 533');
      await capture(page, captureDir, `${target.key}-client-form`);
      await testId(page, 'client-save').click();
      await testId(page, 'client-profile').waitFor({ state: 'visible' });
      await testId(page, 'client-edit').click();
      await testId(page, 'client-name').fill('Persona del ensayo');
      await testId(page, 'client-save').click();
      await testId(page, 'client-profile').filter({ hasText: 'Persona del ensayo' }).waitFor({ state: 'visible' });
      assert.ok((await testId(page, 'client-profile').innerText()).includes('Persona del ensayo'), 'client profile should show edited name');
      await testId(page, 'client-back').click();
      await testId(page, 'client-new').click();
      await testId(page, 'client-name').fill('Otra Persona');
      await testId(page, 'client-phone').fill('5512345678');
      assert.equal(await testId(page, 'client-save').isDisabled(), true, 'duplicate client phone should disable save');
      await testId(page, 'client-form-close').click();
      await testId(page, 'client-search').fill('Persona del');
      const clientRows = page.locator('[data-testid="client-row"], [data-testid^="client-row-"]');
      await clientRows.first().waitFor({ state: 'visible' });
      assert.equal(await clientRows.count(), 1, 'client search should show one matching client');
      await capture(page, captureDir, `${target.key}-client-list`);
      await testId(page, 'client-search').fill('5512345678');
      await clientRows.first().waitFor({ state: 'visible' });
      assert.equal(await clientRows.count(), 1, 'exact phone client search should show one matching client');
      await testId(page, 'tab-home').click();
    }
    await testId(page, 'home-start').click();
    await testId(page, 'editor-body').waitFor({ state: 'visible' });

    await testId(page, 'editor-name').fill(QUOTE_NAME);
    if (await testId(page, 'editor-job').count() === 0) {
      await testId(page, 'editor-job-toggle').click();
    }
    await testId(page, 'editor-job').waitFor({ state: 'visible' });
    await testId(page, 'editor-job').fill(QUOTE_JOB);

    if (clientsTest) {
      await testId(page, 'editor-client').click();
      const pickerRows = page.locator('[data-testid="client-row"], [data-testid^="client-row-"]').filter({ hasText: 'Persona del ensayo' });
      await pickerRows.first().waitFor({ state: 'visible' });
      await pickerRows.first().click();
      await testId(page, 'editor-client-panel').waitFor({ state: 'visible' });
      assert.ok((await testId(page, 'editor-client-panel').innerText()).includes('Persona del ensayo'), 'editor client panel should show edited client');
      await testId(page, 'editor-client').click();
      await testId(page, 'client-picker-close').click();
      assert.ok((await testId(page, 'editor-client-panel').innerText()).includes('Persona del ensayo'), 'cancelled client picker should keep edited client');
      assert.ok((await testId(page, 'editor-channel').innerText()).includes('WhatsApp'), 'editor channel should contain WhatsApp');
      await testId(page, 'editor-history').click();
      await testId(page, 'client-profile').filter({ hasText: 'Persona del ensayo' }).waitFor({ state: 'visible' });
      await testId(page, 'client-back').click();
      await testId(page, 'editor-client').click();
      await testId(page, 'client-clear').click();
      assert.ok(!(await testId(page, 'editor-client-panel').innerText()).includes('Persona del ensayo'), 'cleared client should no longer show in editor client panel');
       await testId(page, 'editor-client').click(); await testId(page, 'client-new').click(); await testId(page, 'client-name').fill('Otra ficha'); await testId(page, 'client-channel').selectOption('telefono'); await testId(page, 'client-save').click(); await testId(page, 'editor-client-panel').filter({ hasText: 'Otra ficha' }).waitFor({ state: 'visible' }); assert.ok((await testId(page, 'editor-channel').innerText()).includes('Teléfono'), 'editor channel should show Teléfono'); await testId(page, 'editor-client').click();
      await pickerRows.first().click();
      await testId(page, 'editor-client-panel').filter({ hasText: 'Persona del ensayo' }).waitFor({ state: 'visible' });
    }

    await addMaterial(page);
    if (datesTest) {
      const original = Number((await dt('editor-price').inputValue()).replace(',', '.'));
      await capture(page, captureDir, `${target.key}-dates-price`);
      if (!(await dt('editor-promo-0').isVisible())) await dt('editor-adjust').click();
      const promo = dt('editor-promo-0');
      await promo.waitFor({ state: 'visible' });
      const label = await promo.textContent();
      assert.ok(label.includes('Ensayo oferta') && label.includes('10'), 'promo label');
      await promo.click();
      await waitForPrice(page, Math.round(original * 90) / 100);
      await dt('editor-auto').click();
      await waitForPrice(page, original);
    }

    await testId(page, 'editor-price').fill('20');
    await testId(page, 'editor-price').blur();
    await waitForPrice(page, 20);
    const firstPhoto = await choosePhoto(page, '#e53935', undefined);
    if (captureDir) {
      await testId(page, 'editor-photo-preview').scrollIntoViewIfNeeded();
      await capture(page, captureDir, `${target.key}-photo`);
    }

    const [cancelChooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      testId(page, 'editor-photo').click(),
    ]);
    if (!cancelChooser) throw new Error('file chooser unavailable');
    await cancelChooser.setFiles([]);
    await nextPaint(page);
    await nextPaint(page);
    assert.ok((await readPhoto(page, null)) === firstPhoto, 'cancelled photo changed preview');
    assert.equal(await testId(page, 'editor-undo').isVisible(), false, 'cancelled photo exposed undo');

    await testId(page, 'editor-compare').click();
    await testId(page, 'second-dialog').waitFor({ state: 'visible' });
    await testId(page, 'second-row-b1').click();
    await testId(page, 'second-dialog').waitFor({ state: 'detached' });

    await waitForPressed(page, 'editor-option-1', 'true');
    await nextPaint(page);
    await waitForValidPrice(page);

    const otherPrice = numberFromInput(await testId(page, 'editor-price').inputValue());
    assert.ok(Number.isFinite(otherPrice) && otherPrice > 0, 'other price invalid');
    const stalePhoto = await choosePhoto(page, '#43a047', undefined, async () => {
      await testId(page, 'editor-option-0').click();
      await waitForPressed(page, 'editor-option-0', 'true');
    });
    assert.ok(stalePhoto === firstPhoto, 'stale photo attached');
    await waitForPhoto(page, firstPhoto);
    await waitForEnabled(page, 'editor-photo');
    await testId(page, 'editor-option-1').click();
    await waitForPressed(page, 'editor-option-1', 'true');
    await waitForEnabled(page, 'editor-photo');
    assert.ok((await readPhoto(page, null)) === '', 'stale photo preview visible');
    assert.equal(await testId(page, 'editor-photo').isEnabled(), true, 'photo control disabled');
    const secondPhoto = await choosePhoto(page, '#1e88e5', firstPhoto);

    await assertNoHorizontalOverflow(page, `${target.key} editor`);
    await capture(page, captureDir, `${target.key}-editor`);

    if (target.key === 'edge') {
      await page.evaluate(() => {
        const proto = IDBObjectStore.prototype;
        const originalAdd = proto.add;
        globalThis.__outboxAbortInvoked = false;
        proto.add = function (...args) {
          if (this.name !== 'outbox') return originalAdd.apply(this, args);
          proto.add = originalAdd;
          globalThis.__outboxAbortInvoked = true;
          const request = originalAdd.apply(this, args);
          this.transaction.abort();
          return request;
        };
      });
      await testId(page, 'editor-save').click();
      await page.getByText('Sin guardar', { exact: true }).waitFor({ state: 'visible' });
      assert.equal(await page.evaluate(() => globalThis.__outboxAbortInvoked), true, 'outbox abort flag not set');
      await waitForPressed(page, 'editor-option-1', 'true');
      await nextPaint(page);
      const abortedPrice = numberFromInput(await testId(page, 'editor-price').inputValue());
      assert.equal(abortedPrice, otherPrice, 'price changed after aborted save');
      await testId(page, 'editor-option-0').click();
      await waitForPrice(page, 20);
      await testId(page, 'editor-option-1').click();
      await waitForPrice(page, otherPrice);
    }
    await saveDraft(page);
    await assertNoHorizontalOverflow(page, `${target.key} saved`);

    await page.close();
    if (target.key === 'edge') {
      const rollbackPage = await context.newPage();
      track(rollbackPage);
      await rollbackPage.route(`${origin}/**`, async (route) => {
        const requestUrl = new URL(route.request().url());
        if (requestUrl.origin !== origin) {
          await route.continue();
          return;
        }

        if (requestUrl.pathname.startsWith('/api/')) {
          await route.abort('internetdisconnected');
          return;
        }
        const response = await route.fetch({
          url: `${offOrigin}${requestUrl.pathname}${requestUrl.search}`,
          maxRedirects: 0,
        });
        await route.fulfill({ response });
      });
      await rollbackPage.goto(`${origin}/`, { waitUntil: 'domcontentloaded' });
      await rollbackPage.getByRole('tab').first().waitFor({ state: 'visible' });
      assert.equal(await testId(rollbackPage, 'home-start').count(), 0, 'rollback still exposed home-start');
      await rollbackPage.close();
    }
    page = await context.newPage();
    track(page);

    let edgeSecret;

    if (target.key === 'edge') {
      await page.goto(`${origin}/__seed`, { waitUntil: 'domcontentloaded' });
      edgeSecret = await page.evaluate(async ({ appId, cryptoEntryUrl }) => {
        const { lockWithPassphrase } = await import(cryptoEntryUrl);
        const passphrase = crypto.randomUUID();
        await lockWithPassphrase(appId, passphrase);
        return passphrase;
      }, { appId:APP_ID, cryptoEntryUrl:'/'+String(entryFiles.crypto).replace(/^\/+/,'') });
      await page.goto(`${origin}/`, { waitUntil: 'domcontentloaded' });
      const edgePassword = page.locator('input[type=password]').first();
      await edgePassword.waitFor({ state: 'visible' });
      assert.equal(await testId(page, 'home-start').count(), 0, 'Edge lock still exposed home-start');
      assert.equal((await page.locator('body').innerText()).includes(QUOTE_JOB), false, 'Edge lock exposed QUOTE_JOB');
      await edgePassword.fill(edgeSecret);
      await edgePassword.press('Enter');
    } else {
      await page.goto(`${origin}/`, { waitUntil: 'domcontentloaded' });
    }
    await testId(page, 'home-start').waitFor({ state: 'visible' });
    const setImageQueueParked = async (parked) => {
      await page.evaluate(async ({ appId, storeEntryUrl, cryptoEntryUrl, parked }) => {
        const { IndexedDbRecordStore } = await import(storeEntryUrl);
        const { openWithDeviceKey } = await import(cryptoEntryUrl);
        const { codec } = await openWithDeviceKey(appId);
        const store = await IndexedDbRecordStore.open(appId, indexedDB, codec);
        try {
          const queue = JSON.parse(await store.getMeta('imageQueue'));
          const keys = Array.isArray(queue) ? queue : [];
          if (keys.length !== 2) {
            throw new Error(`Expected two imageQueue keys, got ${keys.length}`);
          }
          const updates = {};
          for (const key of keys) {
            const normal = `img:${key}`;
            const temp = `test-only:${normal}`;
            if (parked) {
              updates[temp] = await store.getMeta(normal);
              updates[normal] = null;
            } else {
              updates[normal] = await store.getMeta(temp);
              updates[temp] = null;
            }
          }
          await store.setMeta(updates);
        } finally {
          if (typeof store.close === 'function') {
            await store.close();
          }
        }
      }, {
        appId: APP_ID,
        storeEntryUrl: `/${String(entryFiles.store).replace(/^\/+/, '')}`,
        cryptoEntryUrl: `/${String(entryFiles.crypto).replace(/^\/+/, '')}`,
        parked,
      });
    };
    if (target.key === 'webkit') {
      await setImageQueueParked(true);
    }
    await clickQuotes(page);

    const draftRow = page.locator('[data-testid^="draft-row-"]').filter({ hasText: QUOTE_JOB });
    await draftRow.waitFor({ state: 'visible' });
    await draftRow.click();
    await testId(page, 'editor-body').waitFor({ state: 'visible' });

    if (clientsTest) {
      if (await testId(page, 'editor-client').count() === 0) {
        await testId(page, 'editor-job-toggle').click();
      }
      await testId(page, 'editor-client-panel').filter({ hasText: 'Persona del ensayo' }).waitFor({ state: 'visible' });
    }

    await testId(page, 'editor-option-0').waitFor({ state: 'visible' });
    await testId(page, 'editor-option-1').waitFor({ state: 'visible' });

    await testId(page, 'editor-option-0').click();
    await waitForPressed(page, 'editor-option-0', 'true');
    await waitForPrice(page, 20);
    if (target.key === 'webkit') {
      await testId(page, 'editor-photo-retry').waitFor({ state: 'visible' });
      await setImageQueueParked(false);
      await testId(page, 'editor-photo-retry').click();
    }
    await waitForPhoto(page, firstPhoto);

    await testId(page, 'editor-option-1').click();
    await waitForPressed(page, 'editor-option-1', 'true');
    await waitForPrice(page, otherPrice);
    await waitForPhoto(page, secondPhoto);

    const qty = testId(page, 'editor-qty-0');
    await qty.waitFor({ state: 'visible' });
    const previousQty = numberFromInput(await qty.inputValue());
    assert.ok(Number.isFinite(previousQty), 'qty invalid');

    await testId(page, 'editor-plus-0').click();
    await page.waitForFunction((before) => {
      const element = document.querySelector('[data-testid="editor-qty-0"]');
      if (!element) return false;
      const number = Number(String(element.value).replace(',', '.').trim());
      return Number.isFinite(number) && number > before;
    }, previousQty);

    await assertNoHorizontalOverflow(page, `${target.key} reopened`);
    const thirdPhoto = await choosePhoto(page, '#43a047', secondPhoto);
    await testId(page, 'editor-undo').waitFor({ state: 'visible' });
    await testId(page, 'editor-undo').waitFor({ state: 'hidden' });
    await testId(page, 'editor-noPhoto').click();
    const photoUndo = page.getByRole('button', { name: /deshacer/i });
    await photoUndo.waitFor({ state: 'visible' });
    await photoUndo.click();
    await waitForPhoto(page, thirdPhoto);
    await saveDraft(page);
    await assertNoHorizontalOverflow(page, `${target.key} resaved`);
    await capture(page, captureDir, `${target.key}-saved`);
    await testId(page, 'draft-resume').click();
    await testId(page, 'editor-preview').click();
    await testId(page, 'review-ready').waitFor({ state: 'visible' });
    const reviewPhotos = await Promise.all([
      testId(page, 'review-photo-0').inputValue(),
      testId(page, 'review-photo-1').inputValue(),
    ]);
    assert.deepEqual(reviewPhotos, ['none', 'none'], 'connected review photos should start as none');
    await capture(page, captureDir, `${target.key}-card`);
    const reviewDialog = testId(page, 'review-dialog');
    await reviewDialog.waitFor({ state: 'visible' });
    assert.ok(
      await reviewDialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
      'review dialog should not overflow horizontally',
    );
    await assertNoHorizontalOverflow(page, `${target.key} connected review`);

    if (target.key === 'edge') {
      const dataUrl = await page.evaluate(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 50;
        canvas.height = 50;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('canvas 2d unavailable');
        context.fillStyle = '#3366cc';
        context.fillRect(0, 0, 50, 50);
        return canvas.toDataURL('image/png');
      });
      const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
      if (!base64) throw new Error('synthetic photo missing');
      const [chooser] = await Promise.all([
        page.waitForEvent('filechooser'),
        testId(page, 'review-photo-0').selectOption('other'),
      ]);
      if (!chooser) throw new Error('file chooser unavailable');
      await chooser.setFiles({ name: 'fixture.png', mimeType: 'image/png', buffer: Buffer.from(base64, 'base64') });
      await page.waitForFunction((select) => select?.tagName === 'SELECT' && select.value === 'chosen', await testId(page, 'review-photo-0').elementHandle());
      await testId(page, 'review-ready').waitFor({ state: 'visible' });
      assert.equal(await testId(page, 'review-photo-0').inputValue(), 'chosen');
      await testId(page, 'review-photo-0').selectOption('none');
      await testId(page, 'review-ready').waitFor({ state: 'visible' });
      assert.equal(await testId(page, 'review-photo-0').inputValue(), 'none');
      await testId(page, 'review-photo-0').selectOption('chosen');
      await testId(page, 'review-ready').waitFor({ state: 'visible' });
      assert.equal(await testId(page, 'review-photo-0').inputValue(), 'chosen');
    }
    const initialReviewExpiry = await testId(page, 'review-expiry').inputValue();
    await testId(page, 'review-expiry').fill('2000-01-01');
    assert.equal(await testId(page, 'review-confirm').isDisabled(), true);
    assert.equal(await testId(page, 'review-share').isDisabled(), true);
    await testId(page, 'review-expiry').fill(initialReviewExpiry);
    await testId(page, 'review-ready').waitFor({ state: 'visible' });
    await testId(page, 'review-photo-0').selectOption('attached');
    await testId(page, 'review-how').selectOption({ label: 'En la tarjeta' });
    await testId(page, 'review-folio').click();
    await page.locator('#label117').filter({ hasText: /Folio D/ }).waitFor({ state: 'visible' });
    await testId(page, 'review-ready').waitFor({ state: 'visible' });
    assert.equal(await testId(page, 'review-folio').isChecked(), true);
    const selectedFolio = (await page.locator('#label117').innerText()).trim();
    assert.equal(selectedFolio, 'Folio D42-0001');
    await capture(page, captureDir, `${target.key}-selected`);

    if (target.key === 'edge') {
      if (captureDir) {
        await page.emulateMedia({ media: 'print' });
        try {
          await page.pdf({ path: join(captureDir, 'card-print.pdf') });
        } finally {
          await page.emulateMedia({ media: 'screen' });
        }
      }
      const downloadPromise = page.waitForEvent('download');
      await testId(page, 'review-download').click();
      const download = await downloadPromise;
      assert.match(download.suggestedFilename(), /\.png$/i, 'review download should be a PNG');

      await page.evaluate(() => {
        Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
        Object.defineProperty(navigator, 'share', {
          configurable: true,
          value: () => {
            window.__reviewShareAttempted = true;
            return Promise.reject(new DOMException('Share canceled', 'AbortError'));
          },
        });
      });
      await testId(page, 'review-share').click();
      await page.waitForFunction(() => window.__reviewShareAttempted === true);
      await testId(page, 'review-confirm').waitFor({ state: 'visible' });
      assert.ok(await testId(page, 'review-confirm').isVisible(), 'review confirm should remain after share cancel');
    }

    await testId(page, 'review-confirm').click();
    await testId(page, 'review-undo').waitFor({ state: 'visible' });
    await testId(page, 'review-close').click();

    const savedDraftRows = page.locator('[data-testid^="draft-row-"]').filter({ hasText: QUOTE_JOB });
    await savedDraftRows.first().waitFor({ state: 'visible' });
    const savedDraftRow = savedDraftRows.first();
    assert.match(await savedDraftRow.innerText(), /Por responder/, 'confirmed review should be pending a response');
    await savedDraftRow.click();
    await testId(page, 'answer-page').waitFor({ state: 'visible' });
    await testId(page, 'answer-share').click();
    await testId(page, 'review-ready').waitFor({ state: 'visible' });
    const savedFolio = (await page.locator('#label117').innerText()).trim();
    assert.equal(savedFolio, selectedFolio, 'reopened review should keep the same folio');
    await testId(page, 'review-close').click();
    await testId(page, 'review-dialog').waitFor({ state: 'detached' });
    await testId(page, 'answer-option-1').click();
    await testId(page, 'answer-accept').click();
    const agreement = testId(page, 'answer-agreement');
    await testId(page, 'book-page').waitFor({ state: 'visible' });
    assert.match(await page.locator('#bookTotal').innerText(), /\$15\.60/, 'accepting should show booking total of $15.60');
    await testId(page, 'book-back').click();
    await agreement.filter({ hasText: '$15.60' }).waitFor({ state: 'visible' });
    assert.match(await agreement.innerText(), /\$15\.60/);
    assert.equal(await page.locator('[data-testid^="order-"]').count(), 0, 'accepting an answer should not create an order');
    await capture(page, captureDir, `${target.key}-agreement`);
    if (process.env.MACA_BOOKING_TEST === '1') {
      await testId(page, 'book-continue').click();
      await testId(page, 'book-page').waitFor({ state: 'visible' });
      const hasHorizontalOverflow = await page.evaluate(() => {
        const root = document.documentElement;
        const body = document.body;
        return root.scrollWidth > root.clientWidth + 1 || body.scrollWidth > body.clientWidth + 1;
      });
      assert.equal(hasHorizontalOverflow, false, 'booking page should not have horizontal overflow');
      await capture(page, captureDir, `${target.key}-booking-form-top`);
      await page.locator('[id="b.buyer"]').fill('Prueba local');
      assert.equal(await page.locator('[id="b.pickup"]').inputValue(), '12:00');
      const isDelivery = target.key === 'webkit';
      const additionsTest = process.env.MACA_ADDITIONS_TEST === '1';
      if (additionsTest) {
        await testId(page, 'extra-add-bouquet').click();
        await testId(page, 'extra-same').click();
        await testId(page, 'extra-add-detail').click();
        await testId(page, 'extra-name').fill('Zinnia');
        assert.equal(Number(await testId(page, 'extra-price').inputValue()), 3.5);
        await testId(page, 'extra-name').fill('Rosa');
        assert.equal(await testId(page, 'extra-price').inputValue(), '');
        await testId(page, 'extra-name').fill('Zinnia');
        await testId(page, 'extra-qty').fill('2');
        await testId(page, 'extra-price').fill('1.25');
        await capture(page, captureDir, `${target.key}-order-extra`);
        await testId(page, 'extra-save').click();
        await testId(page, 'extra-add-detail').click();
        await testId(page, 'extra-name').fill('Zinnia');
        await testId(page, 'extra-qty').fill('1');
        await testId(page, 'extra-free').check();
        await testId(page, 'extra-save').click();
        await testId(page, 'extra-remove').first().click();
        await testId(page, 'extra-undo').click();
        assert.match(await page.locator('#bookTotal').innerText(), /\$33\.70/);
        if (target.key === 'edge') {
          await testId(page, 'extra-add-bouquet').click();
          await capture(page, captureDir, `${target.key}-order-pick`);
          await testId(page, 'extra-model').first().click();
          assert.match(await page.locator('#bookTotal').innerText(), /\$44\.10/);
        }
        await testId(page, 'extra-add-bouquet').scrollIntoViewIfNeeded();
        await capture(page, captureDir, `${target.key}-order-bundle`);
      }
      const expectedTotal = additionsTest ? (target.key === 'edge' ? '$44.10' : (isDelivery ? '$34.71' : '$33.70')) : (isDelivery ? '$16.61' : '$15.60');
      const totalPattern = additionsTest ? (target.key === 'edge' ? /\$44\.10/ : (isDelivery ? /\$34\.71/ : /\$33\.70/)) : (isDelivery ? /\$16\.61/ : /\$15\.60/);
      if (isDelivery) {
        await page.getByRole('button', { name: 'A domicilio', exact: true }).click();
        const shiftInput = page.locator('[id="b.shift"]');
        await shiftInput.scrollIntoViewIfNeeded();
        await shiftInput.click();
        await shiftInput.selectText();
        await shiftInput.press('Backspace');
        await shiftInput.pressSequentially('Turno prueba');
        await shiftInput.blur();
        assert.equal(await shiftInput.inputValue(), 'Turno prueba', 'delivery shift should stay Turno prueba after blur');
        const zoneInput = page.locator('[id="b.zone"]');
        await zoneInput.click();
        await zoneInput.selectText();
        await zoneInput.press('Backspace');
        await zoneInput.pressSequentially('Zona prueba');
        await zoneInput.blur();
        assert.equal(await zoneInput.inputValue(), 'Zona prueba', 'delivery zone should stay Zona prueba after blur');
        await page.locator('[id="b.addr"]').fill('Calle Prueba 123');
        await page.locator('[id="b.dest"]').fill('Destino prueba');
        await page.locator('[id="b.fee"]').fill('1.01');
      }
      assert.match(await page.locator('#bookTotal').innerText(), totalPattern);
      const advanceButton = page.locator('button.advanceBtn');
      const advancePercentMatch = (await advanceButton.innerText()).match(/(\d+(?:\.\d+)?)\s*%/);
      const advancePercent = advancePercentMatch ? Number(advancePercentMatch[1]) : 50;
      await advanceButton.click();
      const amountValue = await page.locator('[id="b.amt"]').inputValue();
      const totalCents = additionsTest ? (target.key === 'edge' ? 4410 : (isDelivery ? 3471 : 3370)) : (isDelivery ? 1661 : 1560);
      const expectedAmountCents = Math.round((totalCents * advancePercent) / 100);
      assert.equal(Number(amountValue), expectedAmountCents / 100, 'advance amount should be computed and numeric');
      if (isDelivery) {
        assert.equal(await page.locator('[id="b.shift"]').inputValue(), 'Turno prueba', 'delivery shift should stay Turno prueba after amount');
        assert.equal(await page.locator('[id="b.zone"]').inputValue(), 'Zona prueba', 'delivery zone should stay Zona prueba after amount');
      }
      if (datesTest) {
        const noShip = page.getByText('No hay envíos programados ese día.', { exact: true });
        if (isDelivery) await noShip.waitFor({ state: 'visible' });
        else assert.equal(await noShip.isVisible(), false);
      }
      const reasonInput = page.locator('[id="b.reason"]');
      if ((await reasonInput.count()) > 0 && (await reasonInput.isVisible())) {
        await reasonInput.fill('Prueba de entrega');
      }
      const draftRowsBeforeBack = await page.locator('[data-testid^="draft-row-"]').count();
      const buyerBeforeBack = await page.locator('[id="b.buyer"]').inputValue();
      await testId(page, 'book-back').click();
      await testId(page, 'book-continue').click();
      await page.waitForLoadState('networkidle');
      await testId(page, 'book-confirm').waitFor({ state: 'visible' });
      assert.equal(await page.locator('[id="b.buyer"]').inputValue(), buyerBeforeBack, 'back/continue should keep the buyer entered');
      assert.equal(await page.locator('[id="b.amt"]').inputValue(), amountValue, 'back/continue should keep the amount entered');
      if (isDelivery) {
        assert.equal(await page.locator('[id="b.shift"]').inputValue(), 'Turno prueba', 'back/continue should keep the delivery shift');
      }
      assert.equal(await page.locator('[data-testid^="draft-row-"]').count(), draftRowsBeforeBack, 'back/continue should not add extra operations');
      assert.equal(await testId(page, 'order-detail').count(), 0, 'back/continue should not save an extra order before confirming');
      await capture(page, captureDir, `${target.key}-booking-form`);
      const salesDay = await page.locator('[id="b.day"]').inputValue();
      await testId(page, 'book-confirm').click();
      const orderDetail = testId(page, 'order-detail');
      await orderDetail.waitFor({ state: 'visible' });
      const folioNumber = selectedFolio.replace(/^Folio /, '');
      const paidDollars = (expectedAmountCents / 100).toFixed(2);
      const balanceDollars = ((totalCents - expectedAmountCents) / 100).toFixed(2);
      const orderDetailText = (await orderDetail.innerText()).replace(/\s+/g, ' ');
      assert.ok(orderDetailText.includes(folioNumber), 'order-detail should show the folio number');
      assert.ok(orderDetailText.includes('Prueba local'), 'order-detail should show the buyer');
      if (isDelivery) {
        assert.ok(orderDetailText.includes('Turno prueba'), 'order-detail should show the delivery shift');
      } else {
        assert.ok(orderDetailText.includes('12:00'), 'order-detail should show the pickup time');
      }
      if (isDelivery) {
        const checklistChecks = orderDetail.locator('input[type="checkbox"]');
        await checklistChecks.nth(0).check();
        await checklistChecks.nth(1).check();
        assert.ok(await checklistChecks.nth(0).isChecked(), 'first checklist checkbox should be checked');
        assert.ok(await checklistChecks.nth(1).isChecked(), 'second checklist checkbox should be checked');
      }
      assert.match(orderDetailText, totalPattern, 'order-detail should show the total');
      const totalSpread = orderDetail.locator('.spread').filter({ hasText: /Total/ });
      const paidSpread = orderDetail.locator('.spread').filter({ hasText: /Recibido/ });
      const restSpread = orderDetail.locator('.spread').filter({ hasText: /Resta/ });
      const paidRegex = new RegExp('Recibido\\s*\\$' + paidDollars.replace('.', '\\.'));
      const restRegex = new RegExp('Resta\\s*\\$' + balanceDollars.replace('.', '\\.'));
      await totalSpread.filter({ hasText: totalPattern }).waitFor({ state: 'visible' });
      await paidSpread.filter({ hasText: paidRegex }).waitFor({ state: 'visible' });
      await restSpread.filter({ hasText: restRegex }).waitFor({ state: 'visible' });
      const paidRowText = (await paidSpread.first().innerText()).replace(/\s+/g, ' ');
      const restRowText = (await restSpread.first().innerText()).replace(/\s+/g, ' ');
      assert.match(paidRowText, paidRegex, 'order-detail Recibido row should show the paid amount');
      assert.doesNotMatch(paidRowText, /Resta/, 'Recibido should be in its own spread row');
      assert.match(restRowText, restRegex, 'order-detail Resta row should show the balance');
      assert.doesNotMatch(restRowText, /Recibido/, 'Resta should be in its own spread row');
      await capture(page, captureDir, `${target.key}-order-detail`);
      await testId(page, 'tab-home').click();
      await testId(page, 'home-start').waitFor({ state: 'visible' });
      await clickQuotes(page);
      const quoteRow = page.locator('[data-testid^="draft-row-"]').filter({ hasText: QUOTE_JOB });
      await quoteRow.first().waitFor({ state: 'visible' });
      let orderRow = quoteRow.first();
      const rowText = await orderRow.innerText();
      assert.match(rowText, /Con pedido/, 'saved booking should mark the quote as having an order');
      assert.doesNotMatch(rowText, /Falta apartar/, 'saved booking should not still require picking');
      if (target.key === 'edge') {
        await page.reload({ waitUntil: 'domcontentloaded' });
        const edgePassword = page.locator('input[type=password]').first();
        await edgePassword.waitFor({ state: 'visible' });
        assert.equal(await testId(page, 'home-start').count(), 0, 'Edge lock still exposed home-start after reload');
        assert.equal((await page.locator('body').innerText()).includes(QUOTE_JOB), false, 'Edge lock exposed QUOTE_JOB after reload');
        await edgePassword.fill(edgeSecret);
        await edgePassword.press('Enter');
        await testId(page, 'home-start').waitFor({ state: 'visible' });
        await clickQuotes(page);
        await quoteRow.first().waitFor({ state: 'visible' });
        assert.match(await quoteRow.first().innerText(), /Con pedido/);
        orderRow = quoteRow.first();
      }
      await orderRow.click();
      await orderDetail.waitFor({ state: 'visible' });
      assert.ok((await orderDetail.innerText()).replace(/\s+/g, ' ').includes(folioNumber), 'reopened order-detail should show the same folio');
      const paymentSummary = orderDetail.locator('details > summary').filter({ hasText: /\$/ });
      await paymentSummary.first().waitFor({ state: 'visible' });
      assert.match((await paymentSummary.first().innerText()).replace(/\s+/g, ' '), new RegExp('\\$' + paidDollars.replace('.', '\\.')), 'payment summary should show its amount');
      await paymentSummary.first().click();
      const voidPayment = orderDetail.getByRole('button', { name: /^Anular pago de/ });
      await voidPayment.waitFor({ state: 'visible' });
      await voidPayment.click();
      // #550: el motivo es obligatorio y no viene elegido; sin él, «Confirmar anulación» queda deshabilitado.
      const voidConfirm = page.getByRole('button', { name: 'Confirmar anulación', exact: true });
      assert.equal(await voidConfirm.isDisabled(), true, 'void confirm should wait for a reason');
      await page.getByTestId('order-void-reason').selectOption({ index: 1 });
      await voidConfirm.click();
      const zeroPaidSpread = orderDetail.locator('.spread').filter({ hasText: /Recibido\s*\$0(?![.\d])/ });
      await zeroPaidSpread.waitFor({ state: 'visible' });
      const fullBalanceRegex = new RegExp('Resta\\s*\\$' + expectedTotal.replace('$', '').replace('.', '\\.'));
      await orderDetail.locator('.spread').filter({ hasText: fullBalanceRegex }).waitFor({ state: 'visible' });
      assert.match((await orderDetail.locator('.spread').filter({ hasText: fullBalanceRegex }).innerText()).replace(/\s+/g, ' '), totalPattern, 'undoing payment should restore the full balance');
      assert.equal(await orderDetail.getByRole('button', { name: /^Anular pago de/ }).count(), 0, 'voided payment should not expose Anular pago');
      await testId(page, 'order-agenda').click();
      await testId(page, 'ag-period-3').click();
      const agSearch = testId(page, 'ag-search');
      if (!(await agSearch.isVisible())) {
        await page.locator('.agLens').click();
      }
      await agSearch.waitFor({ state: 'visible' });
      await agSearch.fill(folioNumber);
      const agOrder = testId(page, 'ag-order');
      await agOrder.first().waitFor({ state: 'visible' });
      assert.equal(await agOrder.count(), 1, 'agenda search should show exactly one order for the folio');
      assert.ok(!(await agOrder.first().innerText()).includes('Calle Prueba 123'), 'agenda row should not show Calle Prueba 123');
      await capture(page, captureDir, `${target.key}-order-agenda`);
      await agOrder.first().click();
      await orderDetail.waitFor({ state: 'visible' });
      await testId(page, 'order-pay').click();
      const orderAmount = testId(page, 'order-amount');
      await orderAmount.waitFor({ state: 'visible' });
      const fullAmountNumber = totalCents / 100;
      await page.waitForFunction(({ selector, amount }) => {
        const el = document.querySelector(selector);
        if (!el) return false;
        const raw = 'value' in el ? el.value : el.textContent;
        return Number(String(raw).replace(/[^\d.]/g, '')) === amount;
      }, { selector: '[data-testid="order-amount"]', amount: fullAmountNumber });
      const invalidAmount = (fullAmountNumber + 1).toFixed(2);
      await orderAmount.fill(invalidAmount);
      await testId(page, 'order-payment-confirm').click();
      await orderAmount.waitFor({ state: 'visible' });
      assert.equal(await orderAmount.inputValue(), invalidAmount, 'over-balance amount should stay in the payment modal');
      await zeroPaidSpread.waitFor({ state: 'visible' });
      await orderAmount.fill(fullAmountNumber.toFixed(2));
      await capture(page, captureDir, `${target.key}-order-payment-modal`);
      await testId(page, 'order-payment-confirm').click();
      const zeroRestSpread = orderDetail.locator('.spread').filter({ hasText: /Resta\s*\$0(?![.\d])/ });
      await zeroRestSpread.waitFor({ state: 'visible' });
      if (process.env.MACA_BUY_TEST === '1') {
        await testId(page, 'tab-more').click();
        if (process.env.MACA_SALES_TEST === '1') {
          await testId(page, 'more-season').click();
          await testId(page, 'sales-days-7').click();
          await testId(page, 'sales-empty').waitFor({ state: 'visible' });
          await testId(page, 'sales-from').fill('2099-01-01');
          await testId(page, 'sales-invalid').waitFor({ state: 'visible' });
          await testId(page, 'sales-from').fill(salesDay);
          await testId(page, 'sales-to').fill(salesDay);
          await testId(page, 'sales-total').waitFor({ state: 'visible' });
          assert.equal(await testId(page, 'sales-total').innerText(), expectedTotal);
          assert.equal(await testId(page, 'sales-paid').innerText(), expectedTotal);
          assert.equal(await testId(page, 'sales-balance').innerText(), '$0');
          const ranking = await testId(page, 'sales-ranking').innerText();
          assert.ok(ranking.includes(additionsTest ? '$31.20' : '$15.60'));
          if (additionsTest && target.key === 'edge') {
            assert.ok(ranking.includes('$10.40'), 'ranking should include $10.40');
          }
          assert.ok(ranking.includes('Ramo a medida'));
          await capture(page, captureDir, `${target.key}-season-sales`);
          await testId(page, 'sales-back').click();
        }
        await testId(page, 'more-supply').click();
        await testId(page, 'buy-page').waitFor({ state: 'visible' });
        await testId(page, 'buy-period-3').click();
        const buyCheck = testId(page, 'buy-check').first();
        await buyCheck.waitFor({ state: 'visible' });
        await buyCheck.click();
        await page.waitForFunction(() => document.querySelector('[data-testid="buy-check"]')?.checked === true);
        assert.equal(await buyCheck.isChecked(), true, 'buy checkbox should be checked');
        const buySummary = await testId(page, 'buy-row').first().locator('summary').first().innerText();
        assert.ok(buySummary.includes(additionsTest ? (target.key === 'edge' ? '8 piezas' : '6 piezas') : '3 piezas'), 'summary should contain expected piezas');
        if (additionsTest) {
          assert.ok(buySummary.includes('Rosa'), 'summary should contain Rosa');
          const secondBuySummary = await testId(page, 'buy-row').nth(1).locator('summary').first().innerText();
          assert.ok(secondBuySummary.includes('Zinnia'), 'second summary should contain Zinnia');
          assert.ok(secondBuySummary.includes('3 piezas'), 'second summary should contain 3 piezas');
        }
        await testId(page, 'buy-row').first().locator('summary').first().click();
        await capture(page, captureDir, `${target.key}-stock-buy-list`);
        await testId(page, 'buy-full').click();
        await page.getByRole('dialog').waitFor({ state: 'visible' });
        await page.locator('[data-testid="buy-count"]:visible').nth(1).waitFor({ state: 'visible' });
        assert.equal(await page.locator('[data-testid="buy-count"]:visible').count(), 2);
        await testId(page, 'buy-search').fill('Rosa');
        await page.locator('[data-testid="buy-count"]:visible').nth(1).waitFor({ state: 'hidden' });
        assert.equal(await page.locator('[data-testid="buy-count"]:visible').count(), 1);
        await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click();
        await page.getByRole('dialog').waitFor({ state: 'hidden' });
        await testId(page, 'buy-edit').first().click();
        await page.getByRole('dialog').waitFor({ state: 'visible' });
        assert.equal(await testId(page, 'buy-search').count(), 0);
        await testId(page, 'buy-count').first().fill('99');
        await capture(page, captureDir, `${target.key}-stock-buy-count`);
        await testId(page, 'buy-submit').first().click();
        await page.getByRole('dialog').waitFor({ state: 'hidden' });
        await testId(page, 'buy-undo').waitFor({ state: 'visible' });
        await testId(page, 'buy-undo').click();
        await testId(page, 'buy-check').first().waitFor({ state: 'visible' });
        await page.waitForFunction(() => document.querySelector('[data-testid="buy-check"]')?.checked === true);
        if (target.key === 'edge') {
          await page.reload({ waitUntil: 'domcontentloaded' });
          const edgePassword = page.locator('input[type=password]').first();
          await edgePassword.waitFor({ state: 'visible' });
          assert.equal(await testId(page, 'home-start').count(), 0, 'Edge lock still exposed home-start after reload');
          assert.equal((await page.locator('body').innerText()).includes(QUOTE_JOB), false, 'Edge lock exposed QUOTE_JOB after reload');
          await edgePassword.fill(edgeSecret);
          await edgePassword.press('Enter');
        } else {
          await page.reload();
        }
        await testId(page, 'home-start').waitFor({ state: 'visible' });
        await testId(page, 'tab-more').click();
        await testId(page, 'more-supply').click();
        await testId(page, 'buy-page').waitFor({ state: 'visible' });
        await testId(page, 'buy-period-3').click();
        await testId(page, 'buy-check').first().waitFor({ state: 'visible' });
        assert.equal(await testId(page, 'buy-check').first().isChecked(), true, 'buy checkbox mark should remain after reload');
        await page.locator('[data-testid=buy-order]:visible').first().click();
        await orderDetail.waitFor({ state: 'visible' });
        await zeroRestSpread.waitFor({ state: 'visible' });
      }
      const orderNext = testId(page, 'order-next');
      const nextLabels = ['Empezar a preparar', 'Marcar listo'];
      if (isDelivery) nextLabels.push('Salir a ruta');
      nextLabels.push(isDelivery ? 'Confirmar entrega' : 'Confirmar recolección');
      for (const label of nextLabels) {
        await orderNext.waitFor({ state: 'visible' });
        await page.getByRole('button', { name: label, exact: true }).click();
      }
      if (isDelivery) {
        await testId(page, 'delivery-name').waitFor({ state: 'visible' });
        await testId(page, 'delivery-relation').waitFor({ state: 'visible' });
        await testId(page, 'delivery-name').fill('Prueba local');
        await testId(page, 'delivery-relation').fill('Cliente');
      }
      if (isDelivery) {
        const dayField = page.locator('input[name="day"]');
        const initialDay = await dayField.inputValue();
        const futureDay = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
        await dayField.fill(futureDay);
        await testId(page, 'delivery-confirm').click();
        await page.locator('dialog[open]').waitFor({ state: 'visible' });
        await dayField.fill(initialDay);
      }
      await testId(page, 'delivery-confirm').click();
      await orderNext.waitFor({ state: 'hidden' });
      await orderDetail.filter({ hasText: /Entregado/ }).waitFor({ state: 'visible' });
      await testId(page, 'order-receipt').click();
      const orderPaper = testId(page, 'order-paper');
      await orderPaper.waitFor({ state: 'visible' });
      const paperText = (await orderPaper.innerText()).replace(/\s+/g, ' ');
      assert.ok(paperText.includes(folioNumber), 'order receipt should show the folio');
      assert.ok(paperText.includes('Pago completo'), 'order receipt should show Pago completo');
      assert.match(paperText, totalPattern, 'order receipt should show the exact total');
      if (additionsTest) {
        assert.ok(paperText.includes('Regalo'), 'order receipt should show Regalo');
        assert.ok(paperText.includes('2 × Zinnia'), 'order receipt should show 2 × Zinnia');
        assert.ok(paperText.includes('$2.50'), 'order receipt should show $2.50');
        if (target.key === 'edge') {
          assert.ok(paperText.includes('$10.40'), 'order receipt should show $10.40');
        }
      }
      assert.ok(!paperText.includes('Prueba local'), 'order receipt should not show the buyer');
      assert.ok(!paperText.includes(QUOTE_JOB), 'order receipt should not show the quote job');
      assert.ok(!paperText.includes('Calle Prueba 123'), 'order receipt should not show the private address');
      await capture(page, captureDir, `${target.key}-order-receipt`);
      await testId(page, 'receipt-close').click();
      if (clientsTest) {
        assert.ok(!paperText.includes('Persona del ensayo'), 'order receipt should not show the edited client');
        assert.ok(!paperText.includes('Nota privada 533'), 'order receipt should not show the client note');
        await testId(page, 'tab-clients').click();
        const completedClientRows = page.locator('[data-testid="client-row"], [data-testid^="client-row-"]').filter({ hasText: 'Persona del ensayo' });
        await completedClientRows.first().waitFor({ state: 'visible' });
        await completedClientRows.first().click();
        await testId(page, 'client-profile').waitFor({ state: 'visible' });
        const clientProfileText = (await testId(page, 'client-profile').innerText()).replace(/\s+/g, ' ');
        assert.ok(clientProfileText.includes(folioNumber), 'client profile should show the order folio');
        assert.ok(clientProfileText.includes('Persona del ensayo'), 'client profile should show the edited client');
        assert.ok(!clientProfileText.includes('Todavía no hay cotizaciones.'), 'client profile should show quote history');
        await testId(page, 'client-profile').filter({ hasText: 'Cotizaciones · 1' }).waitFor({ state: 'visible' });
        await capture(page, captureDir, `${target.key}-client-profile`);
      }
      await testId(page, 'tab-home').click();
      await testId(page, 'home-start').waitFor({ state: 'visible' });
      await clickQuotes(page);
      await quoteRow.first().waitFor({ state: 'visible' });
      assert.equal(await quoteRow.count(), 1, 'completed order should not duplicate quote rows');
      assert.match(await quoteRow.first().innerText(), /Con pedido/);
      if (clientsTest) {
        assert.ok((await quoteRow.first().innerText()).includes('Persona del ensayo'), 'quote row should include Persona del ensayo');
        assert.ok(!(await quoteRow.first().innerText()).includes('Sin cliente'), 'quote row should exclude Sin cliente');
        await testId(page, 'tab-clients').click();
        await testId(page, 'client-row').filter({ hasText: 'Persona del ensayo' }).first().click();
        await testId(page, 'client-contact').click();
        const contactDialog = page.getByRole('dialog');
        await contactDialog.waitFor({ state: 'visible' });
        assert.ok((await contactDialog.innerText()).includes('Prueba de contacto'), 'contact dialog should show contact test text');
        await contactDialog.getByRole('button', { name: 'Llamada', exact: true }).click();
        await page.getByRole('status').filter({ hasText: 'Llamada simulada' }).waitFor({ state: 'visible' });
        await contactDialog.waitFor({ state: 'hidden' });
        await testId(page, 'client-start').click();
        await testId(page, 'client-blank').click();
        await testId(page, 'editor-body').waitFor({ state: 'visible' });
        if (await testId(page, 'editor-client').count() === 0) {
          await testId(page, 'editor-job-toggle').click();
        }
        await testId(page, 'editor-client-panel').waitFor({ state: 'visible' });
        assert.ok((await testId(page, 'editor-client-panel').innerText()).includes('Persona del ensayo'), 'editor client panel should show Persona del ensayo');
      }
      assert.equal(pageErrors.length, 0, 'page errors occurred');
      assert.equal(consoleErrors.length, 0, 'console errors occurred');
      return;
    }
    await testId(page, 'answer-back').click();
    const acceptedDraftRow = page.locator('[data-testid^="draft-row-"]').filter({ hasText: QUOTE_JOB }).first();
    await acceptedDraftRow.waitFor({ state: 'visible' });
    assert.match(await acceptedDraftRow.innerText(), /Falta apartar/, 'accepted answer should require picking');
    if (target.key === 'edge') {
      assert.match(await acceptedDraftRow.innerText(), /\$15\.60/);
      await page.reload({ waitUntil: 'domcontentloaded' });
      const edgePassword = page.locator('input[type=password]').first();
      await edgePassword.waitFor({ state: 'visible' });
      assert.equal(await testId(page, 'home-start').count(), 0, 'Edge lock still exposed home-start after reload');
      assert.equal((await page.locator('body').innerText()).includes(QUOTE_JOB), false, 'Edge lock exposed QUOTE_JOB after reload');
      await edgePassword.fill(edgeSecret);
      await edgePassword.press('Enter');
      await testId(page, 'home-start').waitFor({ state: 'visible' });
      await clickQuotes(page);
      await acceptedDraftRow.waitFor({ state: 'visible' });
      assert.match(await acceptedDraftRow.innerText(), /\$15\.60/);
      assert.match(await acceptedDraftRow.innerText(), /Falta apartar/);
    }
    await acceptedDraftRow.click();
    await testId(page, 'answer-page').waitFor({ state: 'visible' });
    await agreement.filter({ hasText: '$15.60' }).waitFor({ state: 'visible' });
    assert.match(await agreement.innerText(), /\$15\.60/);
    await testId(page, 'answer-option-0').click();
    const answerPhoto = page.locator('[data-testid="answer-page"] img.photo');
    await answerPhoto.waitFor({ state: 'visible' });
    assert.ok(await answerPhoto.evaluate(async (img) => { await img.decode(); return img.naturalWidth > 0; }));
    await agreement.filter({ hasText: '$15.60' }).waitFor({ state: 'visible' });
    assert.match(await agreement.innerText(), /\$15\.60/);
    await testId(page, 'answer-change').click();
    await capture(page, captureDir, `${target.key}-change`);
    await testId(page, 'answer-confirm-change').waitFor({ state: 'visible' });
    await testId(page, 'answer-confirm-change').click();
    const changedAgreement = agreement.filter({ hasText: '$20' });
    await changedAgreement.waitFor({ state: 'visible' });
    assert.match(await changedAgreement.innerText(), /\$20/);
    await testId(page, 'answer-undo').click();
    await agreement.filter({ hasText: '$15.60' }).waitFor({ state: 'visible' });
    assert.match(await agreement.innerText(), /\$15\.60/);
    await testId(page, 'answer-correct').click();
    await testId(page, 'answer-decline').click();
    await testId(page, 'answer-undo').click();
    await testId(page, 'answer-option-1').waitFor({ state: 'visible' });
    await testId(page, 'answer-wait').click();
    const answerBack = testId(page, 'answer-back');
    const waitingDraftRow = page.locator('[data-testid^="draft-row-"]').filter({ hasText: QUOTE_JOB }).first();
    await answerBack.or(waitingDraftRow).waitFor({ state: 'visible' });
    if (await answerBack.isVisible()) {
      await answerBack.click();
    }
    await waitingDraftRow.waitFor({ state: 'visible' });
    await waitingDraftRow.click();
    await testId(page, 'answer-page').waitFor({ state: 'visible' });
    await testId(page, 'answer-share').click();
    await testId(page, 'review-ready').waitFor({ state: 'visible' });
    await testId(page, 'review-undo').click();
    await testId(page, 'review-dialog').waitFor({ state: 'detached' });

    await testId(page, 'draft-filter-1').click();
    await page.waitForFunction((job) => {
      const hasJob = (el) => (el.textContent ?? '').includes(job);
      const row = Array.from(document.querySelectorAll('[data-testid^="draft-row-"]')).some(hasJob);
      const resume = Array.from(document.querySelectorAll('[data-testid="draft-resume"]')).some((el) => {
        const container = el.closest('[data-testid^="draft-row-"], tr, li') ?? el;
        return hasJob(el) || hasJob(container);
      });
      return row || resume;
    }, QUOTE_JOB);

    assert.equal(pageErrors.length, 0, 'page errors occurred');
    assert.equal(consoleErrors.length, 0, 'console errors occurred');
  } catch (error) {
    if (page && captureDir) {
      try {
        await capture(page, captureDir, `${target.key}-failure`);
      } catch {
        // keep original failure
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
  let offHandle;
  try {
    serverHandle = await serveRouteFixture(resolve(entryDist));
    const origin = await resolveLocalOrigin(serverHandle);
    offHandle = await serveRouteFixture(resolve(process.env.MACA_ENTRY_OFF_DIST));
    const offOrigin = await resolveLocalOrigin(offHandle);

    for (const target of targets) {
      await runTarget({
        playwright,
        target,
        origin,
        offOrigin,
        chunks,
        entryFiles,
        captureDir,
      });
    }
  } finally {
    await closeLocalHandle(serverHandle);
    await closeLocalHandle(offHandle);
  }
}

await main();
