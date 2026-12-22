// Edge walkthrough of the shared dock at 200 % (#651, P-134): 360, 390 and desktop.
// Run locally from product/app with:
//   MACA_PLAYWRIGHT_MODULE=<path to playwright/index.mjs> node --test scripts/test-dock-118.mjs
// It builds a synthetic export with WorkshopFrame117Fixture and checks every destination, icon, label,
// focus ring, safe-area and reflow without hidden tabs or letter-by-letter breaks.
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { brokenWords, scaleEveryText, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';

const TABS = [
  ['tab-home', 'Cotizar'],
  ['tab-agenda', 'Agenda'],
  ['tab-clients', 'Clientes'],
  ['tab-more', 'Más'],
];

function groups(values, tolerance = 2) {
  const grouped = [];
  for (const value of [...values].sort((a, b) => a - b)) {
    const hit = grouped.find((item) => Math.abs(item.value - value) <= tolerance);
    if (hit) hit.count += 1;
    else grouped.push({ value, count: 1 });
  }
  return grouped;
}

async function inspectDock(page, width, height, label) {
  await page.getByTestId('workshop-nav').waitFor({ state: 'visible', timeout: 10000 });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(200);

  const doc = await page.evaluate(() => ({
    html: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  assert.ok(doc.html <= doc.client + 1 && doc.body <= doc.client + 1, `${label}: horizontal overflow ${JSON.stringify(doc)}`);

  assert.deepEqual(await brokenWords(page, '[data-testid="workshop-nav"]'), [], `${label}: broken word in dock`);

  const nav = await page.getByTestId('workshop-nav').boundingBox();
  assert.ok(nav, `${label}: missing dock box`);
  assert.ok(nav.x >= -0.5 && nav.y >= -0.5 && nav.x + nav.width <= width + 0.5 && nav.y + nav.height <= height + 0.5, `${label}: dock outside viewport ${JSON.stringify(nav)}`);

  const boxes = [];
  for (const [id, text] of TABS) {
    const tab = page.getByTestId(id);
    assert.equal(await tab.count(), 1, `${label}: one ${id}`);
    await tab.waitFor({ state: 'visible', timeout: 5000 });
    assert.equal(await tab.getAttribute('role'), 'button', `${label}: ${id} role`);
    assert.equal(await tab.getAttribute('aria-label'), text, `${label}: ${id} aria-label`);
    assert.equal((await tab.innerText()).trim(), text, `${label}: ${id} label text`);

    const box = await tab.boundingBox();
    assert.ok(box, `${label}: missing ${id} box`);
    assert.ok(box.width >= 47.99 && box.height >= 47.99, `${label}: ${id} below 48 target ${JSON.stringify(box)}`);
    assert.ok(box.x >= -0.5 && box.y >= -0.5 && box.x + box.width <= width + 0.5 && box.y + box.height <= height + 0.5, `${label}: ${id} outside viewport ${JSON.stringify(box)}`);
    assert.ok(box.x >= nav.x - 0.5 && box.y >= nav.y - 0.5 && box.x + box.width <= nav.x + nav.width + 0.5 && box.y + box.height <= nav.y + nav.height + 0.5, `${label}: ${id} outside dock ${JSON.stringify({ box, nav })}`);

    const content = await tab.evaluate((el) => ({
      sw: el.scrollWidth,
      cw: el.clientWidth,
      sh: el.scrollHeight,
      ch: el.clientHeight,
    }));
    assert.ok(content.sw <= content.cw + 1 && content.sh <= content.ch + 1, `${label}: ${id} clipped ${JSON.stringify(content)}`);

    const lines = await tab.evaluate((el, expected) => {
      const node = [...el.querySelectorAll('*')].flatMap((child) => [...child.childNodes])
        .find((child) => child.nodeType === Node.TEXT_NODE && child.textContent?.trim() === expected);
      if (!node) return { found: false, lines: [] };
      const range = document.createRange();
      range.selectNodeContents(node);
      const lines = [...range.getClientRects()].filter((rect) => rect.width > 0 && rect.height > 0).map((rect) => Math.round(rect.top));
      return { found: true, lines: [...new Set(lines)] };
    }, text);
    assert.equal(lines.found, true, `${label}: ${id} text node missing`);
    assert.equal(lines.lines.length, 1, `${label}: ${id} split across lines ${JSON.stringify(lines.lines)}`);

    const icon = await tab.locator('svg').first().boundingBox();
    assert.ok(icon && icon.width > 8 && icon.height > 8, `${label}: ${id} icon missing ${JSON.stringify(icon)}`);
    boxes.push({ id, ...box });
  }

  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      const a = boxes[i], b = boxes[j];
      const overlaps = a.x < b.x + b.width - 0.5 && a.x + a.width > b.x + 0.5 && a.y < b.y + b.height - 0.5 && a.y + a.height > b.y + 0.5;
      assert.ok(!overlaps, `${label}: ${a.id} overlaps ${b.id}`);
    }
  }

  const safeArea = await page.getByTestId('workshop-nav').evaluate((el) => {
    let hasRule = false;
    for (const sheet of document.styleSheets) {
      let rules;
      try { rules = sheet.cssRules; } catch { continue; }
      for (const rule of rules) {
        if (String(rule.cssText).includes('safe-area-inset-bottom')) hasRule = true;
      }
    }
    return {
      paddingBottom: getComputedStyle(el).paddingBottom,
      inline: el.style.paddingBottom,
      hasRule,
    };
  });
  assert.ok(Number.isFinite(Number.parseFloat(safeArea.paddingBottom)), `${label}: dock padding-bottom not numeric ${JSON.stringify(safeArea)}`);
  assert.ok(/safe-area-inset-bottom/.test(safeArea.inline) || safeArea.hasRule, `${label}: dock lacks safe-area bottom ${JSON.stringify(safeArea)}`);

  // Focus with keyboard: one visible ring, the tab stays navigable and activates with Enter.
  let reached = false;
  for (let i = 0; i < 45 && !reached; i += 1) {
    await page.keyboard.press('Tab');
    reached = await page.evaluate(() => {
      const active = document.activeElement;
      return Boolean(active && (active.getAttribute('data-testid') ?? '').startsWith('tab-'));
    });
  }
  assert.ok(reached, `${label}: no dock tab reached with Tab`);
  const focused = await page.evaluate(() => document.activeElement?.getAttribute('data-testid') ?? '');
  const ring = await page.evaluate(() => {
    const active = document.activeElement;
    if (!active) return false;
    const own = getComputedStyle(active);
    const outline = own.outlineStyle !== 'none' && Number.parseFloat(own.outlineWidth) > 0 && own.outlineColor !== 'rgba(0, 0, 0, 0)';
    const child = [...active.querySelectorAll('*')].some((node) => {
      const style = getComputedStyle(node);
      const rect = node.getBoundingClientRect();
      return ['Top', 'Right', 'Bottom', 'Left'].every((side) => style[`border${side}Width`] === '2px') && style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0;
    });
    return outline || child;
  });
  assert.ok(ring, `${label}: focused ${focused} has no visible ring`);
  await page.keyboard.press('Enter');
  await page.waitForFunction((id) => (document.body.dataset.actions ?? '').split(',').includes(id.replace('tab-', '')), focused, { timeout: 5000 });

  return boxes;
}

test('dock compartido al 200 % en 360, 390 y escritorio (#651, P-134)', { timeout: 360000 }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dock-118-'));
  let server, browser, origin;
  const errors = [];
  try {
    const web = await buildRouteFixture(dir, { fixture: 'WorkshopFrame117Fixture', wrapper: 'WorkshopFrame117Fixture' });
    server = await serveRouteFixture(web);
    origin = 'http://127.0.0.1:' + server.address().port;
    browser = await chromium.launch({ executablePath: edge, headless: true });

    const prepare = async (context) => {
      const page = await context.newPage();
      page.setDefaultTimeout(8000);
      page.on('pageerror', (error) => errors.push(String(error)));
      page.on('console', (message) => {
        if (message.type() === 'error' || message.type() === 'warning') errors.push(`console ${message.type()} ${message.text()}`);
      });
      await page.route('**/*', (route) => {
        const url = new URL(route.request().url());
        if (url.origin === origin) {
          if (url.pathname === '/favicon.ico') return route.fulfill({ status: 204 });
          return route.continue();
        }
        return route.abort('blockedbyclient');
      });
      return page;
    };

    const cases = [
      [360, 800],
      [390, 844],
      [1024, 900],
      [1280, 900],
    ];

    // 1) The frame fixture's explicit 200 % scale.
    const scaleContext = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 360, height: 800 } });
    const scalePage = await prepare(scaleContext);
    for (const [width, height] of cases) {
      await scalePage.setViewportSize({ width, height });
      await scalePage.goto(origin + '/?scale=2&variant=118&still=1&account=1&alerts=3');
      const boxes = await inspectDock(scalePage, width, height, `scale=2 ${width}x${height}`);
      const rows = groups(boxes.map((box) => box.y));
      const cols = groups(boxes.map((box) => box.x));
      if (width < 851) {
        assert.deepEqual(rows.map((row) => row.count), [2, 2], `scale=2 ${width}: expected 2×2 rows, got ${JSON.stringify(rows)}`);
        assert.deepEqual(cols.map((col) => col.count), [2, 2], `scale=2 ${width}: expected 2×2 cols, got ${JSON.stringify(cols)}`);
      } else {
        assert.equal(rows.length, 1, `scale=2 ${width}: desktop keeps four tabs in one row: ${JSON.stringify(rows)}`);
        assert.equal(cols.length, 4, `scale=2 ${width}: desktop keeps four destinations: ${JSON.stringify(cols)}`);
      }
    }
    await scaleContext.close();

    // 2) The phone's 200 % text size (--maca-text-scale + root font-size), as in the rest of the Edge QA.
    const textContext = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 360, height: 800 } });
    await scaleEveryText(textContext);
    const textPage = await prepare(textContext);
    for (const [width, height] of cases) {
      await textPage.setViewportSize({ width, height });
      await textPage.goto(origin + '/?variant=118&still=1&account=1&alerts=3');
      await textPage.getByTestId('workshop-nav').waitFor({ state: 'visible', timeout: 10000 });
      await setTextSize(textPage, 200);
      await textPage.waitForTimeout(350);
      const boxes = await inspectDock(textPage, width, height, `texto 200% ${width}x${height}`);
      const rows = groups(boxes.map((box) => box.y));
      const cols = groups(boxes.map((box) => box.x));
      if (width < 851) {
        assert.deepEqual(rows.map((row) => row.count), [2, 2], `texto 200% ${width}: expected 2×2 rows, got ${JSON.stringify(rows)}`);
        assert.deepEqual(cols.map((col) => col.count), [2, 2], `texto 200% ${width}: expected 2×2 cols, got ${JSON.stringify(cols)}`);
      } else {
        assert.equal(rows.length, 1, `texto 200% ${width}: desktop keeps four tabs in one row: ${JSON.stringify(rows)}`);
        assert.equal(cols.length, 4, `texto 200% ${width}: desktop keeps four destinations: ${JSON.stringify(cols)}`);
      }
    }
    await textContext.close();

    assert.deepEqual(errors, [], `unexpected browser errors:\n${errors.join('\n')}`);
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) await new Promise((done) => { try { server.close(() => done()); server.closeAllConnections?.(); } catch { done(); } });
    await rm(dir, { recursive: true, force: true });
  }
});
