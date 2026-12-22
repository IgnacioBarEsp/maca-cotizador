import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const SCALE1_WIDTHS = [320, 360, 390, 768, 850, 851, 911, 912, 1024, 1160];
const SCALE2_WIDTHS = [320, 360, 1024, 1160];

function viewportHeight(width) {
  if (width < 768) return width === 390 ? 844 : 800;
  return 900;
}

function near(actual, expected, tolerance, label) {
  assert.ok(Number.isFinite(actual), `${label}: missing numeric value`);
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected} +/- ${tolerance}, got ${actual}`);
}

function boxesOverlap(a, b, tolerance = 0.5) {
  return (
    Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > tolerance &&
    Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > tolerance
  );
}

function cssAttrValue(value) {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

async function screenshotPrivate(page, path) {
  await writeFile(path, await page.screenshot({ type: 'png' }), { mode: 0o600 });
}

async function measureVisible(page) {
  const ids = await page.evaluate(() => {
    const result = [];
    for (const el of document.querySelectorAll('[data-testid]')) {
      const id = el.getAttribute('data-testid');
      if (!id) continue;
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse') continue;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      result.push(id);
    }
    return result;
  });
  const rects = {};
  for (const id of ids) {
    const box = await page.locator(`[data-testid="${cssAttrValue(id)}"]`).boundingBox();
    assert.ok(box, `visible boundingBox missing for ${id}`);
    rects[id] = { x: box.x, y: box.y, width: box.width, height: box.height };
  }
  return rects;
}

function assertBaseline({ width, scale, rects }) {
  const body = rects['home-body'];
  assert.ok(body, 'home-body visible');
  near(body.x, 20, 1, 'home-body x');
  near(body.width, width - 40, 1, 'home-body width');

  for (const id of ['workshop-header', 'workshop-nav', 'tab-home', 'home-intro', 'home-title', 'home-shortcuts', 'home-start', 'home-catalog-mode', 'home-budget', 'home-quotes', 'home-quotes-all']) {
    assert.ok(rects[id], `${id} visible`);
  }
  for (const id of ['home-catalog-head', 'home-search', 'home-filters', 'home-gallery']) {
    assert.equal(rects[id], undefined, `${id} belongs to F2, not Inicio`);
  }
  assert.ok(!Object.keys(rects).some((id) => /^home-card-\d+$/.test(id)), 'Inicio does not embed the catalog card grid');

  const shortcuts = rects['home-shortcuts'];
  const start = rects['home-start'];
  const catalog = rects['home-catalog-mode'];
  const budget = rects['home-budget'];
  assert.ok(shortcuts.height >= 48 - 0.01, 'home-shortcuts height >= 48');
  assert.ok(start.height >= 48 - 0.01, 'home-start height >= 48');
  assert.ok(catalog.height >= 48 - 0.01, 'home-catalog-mode height >= 48');
  assert.ok(budget.height >= 48 - 0.01, 'home-budget height >= 48');
  assert.ok(!boxesOverlap(start, catalog, 0.5), 'home-start and home-catalog-mode overlap');
  assert.ok(!boxesOverlap(catalog, budget, 0.5), 'home-catalog-mode and home-budget overlap');
  const verticalCards = width <= 670 || width / scale < 297.6;
  if (verticalCards) {
    near(start.x, catalog.x, 1, 'vertical home-start x');
    near(catalog.x, budget.x, 1, 'vertical home-budget x');
    assert.ok(start.y + start.height <= catalog.y + 0.5, 'home-start must sit above home-catalog-mode on phone');
    assert.ok(catalog.y + catalog.height <= budget.y + 0.5, 'home-catalog-mode must sit above home-budget on phone');
  } else {
    assert.ok(start.x + start.width <= catalog.x + 0.5, 'home-start must sit left of home-catalog-mode on wide layouts');
    assert.ok(catalog.x + catalog.width <= budget.x + 0.5, 'home-catalog-mode must sit left of home-budget on wide layouts');
  }

  const desktop = width >= 1031 && width / scale >= 912;
  if (desktop) {
    assert.ok(rects['home-aside'], 'home-aside visible on desktop');
    assert.ok(rects['home-quick'], 'home-quick visible on desktop');
  } else {
    assert.equal(rects['home-aside'], undefined, 'home-aside hidden off desktop');
    assert.equal(rects['home-quick'], undefined, 'home-quick hidden off desktop');
  }
  assert.ok(rects['home-quotes'], 'Mis cotizaciones stays in its paper panel');
}

async function assertNoOverflowOrClipping(page) {
  const result = await page.evaluate(() => {
    const root = document.documentElement;
    const body = document.body;
    const homeBody = document.querySelector('[data-testid="home-body"]');
    const selector = 'button, [role="tab"], [role="button"], input, [data-testid="home-title"], [data-testid="home-quotes"]';
    const elements = Array.from(new Set(document.querySelectorAll(selector)));
    const issues = [];
    const undersized = [];
    const isVisible = (el) => {
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse') return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };
    for (const el of elements) {
      if (!isVisible(el)) continue;
      const id = el.getAttribute('data-testid') || el.tagName.toLowerCase();
      if (el.matches('button, [role="tab"], [role="button"], input')) {
        const rect = el.getBoundingClientRect();
        if (rect.width < 47.5 || rect.height < 47.5) undersized.push({ id, w: rect.width, h: rect.height });
      }
      if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) {
        issues.push({ type: 'control-overflow', id, sw: el.scrollWidth, cw: el.clientWidth, sh: el.scrollHeight, ch: el.clientHeight });
      }
      const elRect = el.getBoundingClientRect();
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        if (!node.nodeValue || !node.nodeValue.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const textRect of range.getClientRects()) {
          if (textRect.width <= 0 || textRect.height <= 0) continue;
          if (textRect.left < elRect.left - 1 || textRect.right > elRect.right + 1 || textRect.top < elRect.top - 1 || textRect.bottom > elRect.bottom + 1) {
            issues.push({ type: 'text-outside-control', id, text: node.nodeValue.trim().slice(0, 30) });
            continue;
          }
          for (let parent = node.parentElement; parent && parent !== el; parent = parent.parentElement) {
            const style = getComputedStyle(parent);
            const clipX = style.overflowX === 'hidden' || style.overflowX === 'clip';
            const clipY = style.overflowY === 'hidden' || style.overflowY === 'clip';
            if (!clipX && !clipY) continue;
            const parentRect = parent.getBoundingClientRect();
            if (clipX && (textRect.left < parentRect.left - 1 || textRect.right > parentRect.right + 1)) {
              issues.push({ type: 'text-clipped-x', id, text: node.nodeValue.trim().slice(0, 30) });
              break;
            }
            if (clipY && (textRect.top < parentRect.top - 1 || textRect.bottom > parentRect.bottom + 1)) {
              issues.push({ type: 'text-clipped-y', id, text: node.nodeValue.trim().slice(0, 30) });
              break;
            }
          }
        }
      }
    }
    return {
      rootSW: root.scrollWidth,
      rootCW: root.clientWidth,
      bodySW: body ? body.scrollWidth : 0,
      innerW: window.innerWidth,
      homeSW: homeBody ? homeBody.scrollWidth : 0,
      homeCW: homeBody ? homeBody.clientWidth : 0,
      issues,
      undersized,
    };
  });
  assert.ok(result.rootSW <= result.rootCW + 1, `page horizontal overflow: ${result.rootSW} > ${result.rootCW}`);
  assert.ok(result.bodySW <= result.rootCW + 1, `body horizontal overflow: ${result.bodySW} > ${result.rootCW}`);
  assert.ok(result.homeSW <= result.homeCW + 1, `home-body horizontal overflow: ${result.homeSW} > ${result.homeCW}`);
  assert.deepEqual(result.issues, [], `clipped home action or text: ${JSON.stringify(result.issues)}`);
  assert.deepEqual(result.undersized, [], `undersized home targets: ${JSON.stringify(result.undersized)}`);
}

async function assertStateSpecific(page, state, rects) {
  assert.equal(rects['home-gallery'], undefined, 'home-gallery is not part of Inicio');
  assert.equal(rects['home-search'], undefined, 'home-search belongs to F2');
  const quickKeys = Object.keys(rects).filter((id) => /^home-quick-/.test(id));
  if (state === 'filled') {
    const desktop = rects['home-aside'] !== undefined;
    if (desktop) {
      assert.equal(quickKeys.length, 2, `desktop quick list count expected 2, got ${quickKeys.length}`);
      for (const id of ['home-quick-b1', 'home-quick-b2']) assert.ok(rects[id], `${id} visible`);
    } else {
      assert.equal(quickKeys.length, 0, 'mobile has no quick list');
      assert.ok(rects['home-quotes'], 'mobile shows Mis cotizaciones in its paper panel');
    }
  } else {
    assert.equal(quickKeys.length, 0, 'empty home has no quick list rows');
  }
  assert.ok(rects['home-intro'], 'home-intro visible');
}

function assertReference(rects, state) {
  for (const id of ['home-intro', 'home-title', 'home-shortcuts', 'home-start', 'home-catalog-mode', 'home-budget', 'home-quotes', 'home-follow']) {
    assert.ok(rects[id], `reference ${id} visible`);
  }
  assert.ok(rects['home-shortcuts'].y > rects['home-intro'].y, 'shortcuts below intro');
  assert.ok(rects['home-quotes'].y > rects['home-shortcuts'].y + rects['home-shortcuts'].height - 1, 'Mis cotizaciones sits below the three mode cards');
  assert.ok(rects['home-title'].height >= 30, 'question is the principal heading');
  if (state === 'filled') assert.ok(rects['home-quick'] || rects['home-quotes'], 'home list/quick responsibility visible');
}

async function verifyScroll(page, { width, height, state, rects, captureRoot, base }) {
  const candidates = state === 'filled'
    ? ['home-quick-b2', 'home-quotes-all', 'home-budget']
    : ['home-follow', 'home-quotes', 'home-start', 'home-budget'];
  const targetId = candidates.find((id) => rects[id]);
  assert.ok(targetId, 'scroll target missing');
  const headerBefore = rects['workshop-header'];
  const navBefore = rects['workshop-nav'];
  assert.ok(headerBefore && navBefore, 'header/nav boxes missing before scroll');
  const bottomNav = navBefore.y >= height / 2 && navBefore.y + navBefore.height >= height - 2;

  await page.evaluate((target) => {
    const canScrollY = (el) => {
      const style = getComputedStyle(el);
      if (!/(auto|scroll|overlay)/.test(style.overflowY)) return false;
      return el.scrollHeight > el.clientHeight + 1;
    };
    const targetEl = document.querySelector(`[data-testid="${target}"]`);
    for (let el = targetEl ? targetEl.parentElement : null; el; el = el.parentElement) {
      if (canScrollY(el)) el.scrollTop = el.scrollHeight;
    }
    const homeScroll = document.querySelector('[data-testid="home-scroll"]');
    if (homeScroll && canScrollY(homeScroll)) homeScroll.scrollTop = homeScroll.scrollHeight;
    const root = document.scrollingElement || document.documentElement;
    if (root && root.scrollHeight > root.clientHeight + 1) root.scrollTop = root.scrollHeight;
  }, targetId);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page.waitForTimeout(60);
  const headerAfter = await page.locator('[data-testid="workshop-header"]').boundingBox();
  const navAfter = await page.locator('[data-testid="workshop-nav"]').boundingBox();
  const targetAfter = await page.locator(`[data-testid="${cssAttrValue(targetId)}"]`).boundingBox();
  assert.ok(headerAfter && navAfter && targetAfter, 'boxes missing after scroll');
  if (captureRoot) await screenshotPrivate(page, join(captureRoot, `${base}-after.png`));
  for (const key of ['x', 'y', 'width', 'height']) {
    near(headerAfter[key], headerBefore[key], 1, `workshop-header ${key} moved on scroll`);
    near(navAfter[key], navBefore[key], 1, `workshop-nav ${key} moved on scroll`);
  }
  const topLimit = headerAfter.y + headerAfter.height;
  const bottomLimit = bottomNav ? navAfter.y : height;
  const tolerance = 0.75;
  const targetBottom = targetAfter.y + targetAfter.height;
  assert.ok(targetBottom <= bottomLimit + tolerance, `scroll target ${targetId} bottom ${targetBottom} exceeds limit ${bottomLimit}`);
  const available = bottomLimit - topLimit;
  if (targetAfter.height <= available + tolerance) {
    assert.ok(targetAfter.y >= topLimit - tolerance, `scroll target ${targetId} top is covered by header/nav`);
  } else {
    assert.ok(targetBottom > topLimit + tolerance, `scroll target ${targetId} is not visible below header/nav`);
  }
  assert.ok(targetAfter.x >= -tolerance && targetAfter.x + targetAfter.width <= width + tolerance, `scroll target ${targetId} is horizontally clipped`);
  assert.ok(rects['home-title'], 'title remains in measured layout');
}

export async function checkQuoteLayout(page, origin, hasMedia, captureDir) {
  const media = Boolean(hasMedia);
  const baseOrigin = String(origin).replace(/\/$/, '');
  let pageOrigin;
  try {
    pageOrigin = new URL(baseOrigin).origin;
  } catch {
    pageOrigin = new URL(String(origin)).origin;
  }
  const externalRequests = [];
  const onRequest = (request) => {
    const url = request.url();
    if (!/^https?:/i.test(url)) return;
    try {
      if (new URL(url).origin !== pageOrigin) externalRequests.push(url);
    } catch {
      externalRequests.push(url);
    }
  };
  const captureRoot = captureDir ? String(captureDir) : null;
  if (captureRoot) await mkdir(captureRoot, { recursive: true, mode: 0o700 });
  const jobs = [
    ...SCALE1_WIDTHS.map((width) => ({ width, scale: 1 })),
    ...SCALE2_WIDTHS.map((width) => ({ width, scale: 2 })),
  ];
  let referenceCount = 0;
  page.on('request', onRequest);
  try {
    for (const { width, scale } of jobs) {
      const height = viewportHeight(width);
      for (const night of [1, 0]) {
        for (const state of ['empty', 'filled']) {
          await page.setViewportSize({ width, height });
          const url = `${baseOrigin}/?scale=${scale}&night=${night}${media ? '&media=1' : ''}&state=${state}`;
          await page.goto(url, { waitUntil: 'load' });
          await page.locator('[data-testid="home-body"]').waitFor({ state: 'visible' });
          await page.evaluate(() => document.fonts.ready.then(() => undefined));
          await page.waitForTimeout(300);
          assert.deepEqual(externalRequests, [], `external request attempted: ${externalRequests.join(', ')}`);
          const rects = await measureVisible(page);
          const base = `home-w${width}-h${height}-s${scale}-n${night}-m${media ? 1 : 0}-${state}`;
          if (captureRoot) {
            await screenshotPrivate(page, join(captureRoot, `${base}-before.png`));
            const numericRects = {};
            for (const [id, rect] of Object.entries(rects)) {
              numericRects[id] = {
                x: Number(rect.x.toFixed(3)),
                y: Number(rect.y.toFixed(3)),
                width: Number(rect.width.toFixed(3)),
                height: Number(rect.height.toFixed(3)),
              };
            }
            await writeFile(join(captureRoot, `${base}-metrics.json`), JSON.stringify({ width, height, scale, night, state, media, rects: numericRects }), { mode: 0o600 });
          }
          assert.equal(await page.locator('[data-testid="home-quotes"]').count(), 1, 'Mis cotizaciones panel must not duplicate');
          assert.equal(await page.locator('[data-testid="home-quotes-all"]').count(), 1, 'Ver todas must not duplicate');
          assert.equal(await page.locator('[data-testid="home-catalog-mode"]').count(), 1, 'one Desde un ramo card');
          assertBaseline({ width, height, scale, state, rects });
          await assertNoOverflowOrClipping(page);
          if (width === 360 && scale === 1) {
            const titleLines = await page.locator('[data-testid="home-title"]').evaluate((el) => {
              const range = document.createRange();
              range.selectNodeContents(el);
              return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
            });
            assert.equal(titleLines, 2, 'the home question fits in two lines at 360 100%');
          }
          await assertStateSpecific(page, state, rects);
          const title = (await page.locator('[data-testid="home-title"]').textContent().catch(() => ''))?.trim();
          assert.ok(title && title.includes('¿Cómo quieres cotizar hoy?'), `home-title is the principal question, got ${title}`);
          if (media && width === 360 && height === 800 && scale === 1 && night === 0) {
            assertReference(rects, state);
            referenceCount += 1;
          }
          await verifyScroll(page, { width, height, state, rects, captureRoot, base });
          assert.deepEqual(externalRequests, [], `external request attempted: ${externalRequests.join(', ')}`);
        }
      }
    }
    if (media) assert.equal(referenceCount, 2, 'media/day reference must run for both empty and filled states');
  } finally {
    page.off('request', onRequest);
  }
}
