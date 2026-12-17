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
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${label}: expected ${expected} +/- ${tolerance}, got ${actual}`
  );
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

async function writePrivate(path, data) {
  await writeFile(path, data, { mode: 0o600 });
}

async function screenshotPrivate(page, path) {
  await writePrivate(path, await page.screenshot({ type: 'png' }));
}

async function measureVisible(page) {
  const ids = await page.evaluate(() => {
    const result = [];
    for (const el of document.querySelectorAll('[data-testid]')) {
      const id = el.getAttribute('data-testid');
      if (!id) continue;
      const style = getComputedStyle(el);
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        style.visibility === 'collapse'
      ) {
        continue;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      result.push(id);
    }
    return result;
  });

  const rects = {};
  for (const id of ids) {
    const box = await page
      .locator(`[data-testid="${cssAttrValue(id)}"]`)
      .boundingBox();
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

  for (const id of [
    'workshop-header',
    'workshop-nav',
    'tab-home',
    'home-shortcuts',
    'home-start',
    'home-budget',
    'home-search'
  ]) {
    assert.ok(rects[id], `${id} visible`);
  }

  const shortcuts = rects['home-shortcuts'];
  const start = rects['home-start'];
  const budget = rects['home-budget'];
  const search = rects['home-search'];

  assert.ok(shortcuts.height >= 48 - 0.01, 'home-shortcuts height >= 48');
  assert.ok(start.height >= 48 - 0.01, 'home-start height >= 48');
  assert.ok(budget.height >= 48 - 0.01, 'home-budget height >= 48');
  assert.ok(!boxesOverlap(start, budget, 0.5), 'home-start and home-budget overlap');
  assert.ok(search.height >= 48 - 0.01, 'home-search height >= 48');

  const desktop = width >= 1031 && width / scale >= 912;
  if (desktop) {
    assert.ok(rects['home-aside'], 'home-aside visible on desktop');
    assert.equal(rects['home-summary'], undefined, 'home-summary visible on desktop');
  } else {
    assert.ok(rects['home-summary'], 'home-summary visible off desktop');
    assert.equal(rects['home-aside'], undefined, 'home-aside visible off desktop');
  }
}

async function assertNoOverflowOrClipping(page) {
  const result = await page.evaluate(() => {
    const root = document.documentElement;
    const body = document.body;
    const homeBody = document.querySelector('[data-testid="home-body"]');

    const pageInfo = {
      rootSW: root.scrollWidth,
      rootCW: root.clientWidth,
      bodySW: body ? body.scrollWidth : 0,
      innerW: window.innerWidth
    };
    const homeInfo = homeBody
      ? { sw: homeBody.scrollWidth, cw: homeBody.clientWidth }
      : null;

    const selector =
      'button, [role="tab"], [role="button"], [data-testid="workshop-nav"] a, [data-testid="tab-home"]';
    const elements = Array.from(new Set(document.querySelectorAll(selector)));
    const issues = [];

    const isVisible = (el) => {
      const style = getComputedStyle(el);
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        style.visibility === 'collapse'
      ) {
        return false;
      }
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };

    for (const el of elements) {
      if (!isVisible(el)) continue;
      const id = el.getAttribute('data-testid') || '';

      if (
        el.scrollWidth > el.clientWidth + 1 ||
        el.scrollHeight > el.clientHeight + 1
      ) {
        issues.push({
          type: 'control-overflow',
          id,
          sw: el.scrollWidth,
          cw: el.clientWidth,
          sh: el.scrollHeight,
          ch: el.clientHeight
        });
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

          if (
            textRect.left < elRect.left - 1 ||
            textRect.right > elRect.right + 1 ||
            textRect.top < elRect.top - 1 ||
            textRect.bottom > elRect.bottom + 1
          ) {
            issues.push({ type: 'text-outside-control', id });
            continue;
          }

          for (let parent = node.parentElement; parent && parent !== el; parent = parent.parentElement) {
            const style = getComputedStyle(parent);
            const clipX = style.overflowX === 'hidden' || style.overflowX === 'clip';
            const clipY = style.overflowY === 'hidden' || style.overflowY === 'clip';
            if (!clipX && !clipY) continue;

            const parentRect = parent.getBoundingClientRect();
            if (
              clipX &&
              (textRect.left < parentRect.left - 1 ||
                textRect.right > parentRect.right + 1)
            ) {
              issues.push({ type: 'text-clipped-x', id });
              break;
            }
            if (
              clipY &&
              (textRect.top < parentRect.top - 1 ||
                textRect.bottom > parentRect.bottom + 1)
            ) {
              issues.push({ type: 'text-clipped-y', id });
              break;
            }
          }
        }
      }
    }

    return { pageInfo, homeInfo, issues };
  });

  assert.ok(
    result.pageInfo.rootSW <= result.pageInfo.rootCW + 1,
    `page horizontal overflow: ${result.pageInfo.rootSW} > ${result.pageInfo.rootCW}`
  );
  assert.ok(
    result.pageInfo.bodySW <= result.pageInfo.rootCW + 1,
    `body horizontal overflow: ${result.pageInfo.bodySW} > ${result.pageInfo.rootCW}`
  );
  assert.ok(result.homeInfo, 'home-body missing for overflow check');
  assert.ok(
    result.homeInfo.sw <= result.homeInfo.cw + 1,
    `home-body horizontal overflow: ${result.homeInfo.sw} > ${result.homeInfo.cw}`
  );
  assert.deepEqual(
    result.issues,
    [],
    `clipped action or tab text: ${JSON.stringify(result.issues)}`
  );
}

async function assertStateSpecific(page, state, rects) {
  const cardKeys = Object.keys(rects).filter((id) => /^home-card-\d+$/.test(id));

  if (state === 'empty') {
    assert.ok(rects['home-empty'], 'home-empty visible in empty state');
    assert.equal(cardKeys.length, 0, 'no bouquet cards in empty state');
    return;
  }

  assert.ok(rects['home-gallery'], 'home-gallery visible in filled state');
  assert.ok(rects['home-filters'], 'home-filters visible in filled state');
  assert.equal(cardKeys.length, 2, `filled card count expected 2, got ${cardKeys.length}`);

  const indexes = cardKeys
    .map((id) => Number(id.slice('home-card-'.length)))
    .sort((a, b) => a - b);
  assert.deepEqual(indexes, [0, 1], 'filled card indexes');

  const favorite = page.getByRole('button', {
    name: 'Favorito Aurora',
    exact: true
  });
  const options = page.getByRole('button', {
    name: 'Opciones de Aurora',
    exact: true
  });

  assert.equal(await favorite.count(), 1, 'exact Favorito Aurora control count');
  assert.equal(await options.count(), 1, 'exact Opciones de Aurora control count');

  const favoriteBox = await favorite.boundingBox();
  const optionsBox = await options.boundingBox();
  assert.ok(favoriteBox && optionsBox, 'Favorite Aurora and options controls visible');
  assert.ok(
    !boxesOverlap(favoriteBox, optionsBox, 0.5),
    'Favorite Aurora and options controls overlap'
  );
}

function assertReference(rects, state) {
  for (const id of [
    'home-intro',
    'home-shortcuts',
    'home-start',
    'home-budget',
    'home-summary',
    'home-follow',
    'home-catalog-head',
    'home-search'
  ]) {
    assert.ok(rects[id], `reference ${id} visible`);
  }

  near(rects['home-intro'].y, 75, 2, 'reference home-intro y');
  near(rects['home-intro'].height, 93.11, 2, 'reference home-intro height');
  near(rects['home-shortcuts'].y, 180.11, 2, 'reference home-shortcuts y');
  near(rects['home-shortcuts'].height, 98, 2, 'reference home-shortcuts height');
  near(rects['home-start'].width, 154, 2, 'reference home-start width');
  near(rects['home-budget'].x, 186, 2, 'reference home-budget x');
  near(rects['home-summary'].y, 278.11, 2, 'reference home-summary y');
  near(rects['home-follow'].y, 326.11, 2, 'reference home-follow y');
  near(rects['home-catalog-head'].y, 392.11, 2, 'reference home-catalog-head y');
  near(rects['home-search'].y, 423.81, 2, 'reference home-search y');

  if (state === 'empty') {
    assert.ok(rects['home-empty'], 'reference home-empty visible');
    near(rects['home-empty'].y, 472.81, 2, 'reference home-empty y');
  } else {
    assert.ok(rects['home-filters'], 'reference home-filters visible');
    near(rects['home-filters'].y, 474.81, 2, 'reference home-filters y');
  }
}

async function verifyScroll(page, { width, height, state, rects, captureRoot, base }) {
  const cardKeys = Object.keys(rects)
    .filter((id) => /^home-card-\d+$/.test(id))
    .sort(
      (a, b) =>
        Number(a.slice('home-card-'.length)) - Number(b.slice('home-card-'.length))
    );

  let targetId;
  if (state === 'filled') {
    assert.ok(cardKeys.length > 0, 'filled scroll target card missing');
    targetId = cardKeys[cardKeys.length - 1];
  } else {
    const candidates = [
      'home-clear',
      'home-empty',
      'home-follow',
      'home-start',
      'home-budget'
    ].filter((id) => rects[id]);
    assert.ok(candidates.length > 0, 'empty scroll target missing');
    candidates.sort(
      (a, b) =>
        rects[b].y + rects[b].height - (rects[a].y + rects[a].height)
    );
    targetId = candidates[0];
  }

  const headerBefore = rects['workshop-header'];
  const navBefore = rects['workshop-nav'];
  assert.ok(headerBefore && navBefore, 'header/nav boxes missing before scroll');
  const bottomNav =
    navBefore.y >= height / 2 && navBefore.y + navBefore.height >= height - 2;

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
    if (homeScroll && canScrollY(homeScroll)) {
      homeScroll.scrollTop = homeScroll.scrollHeight;
    }

    const root = document.scrollingElement || document.documentElement;
    if (root && root.scrollHeight > root.clientHeight + 1) {
      root.scrollTop = root.scrollHeight;
    }
  }, targetId);

  await page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      })
  );
  await page.waitForTimeout(60);

  const headerAfter = await page
    .locator('[data-testid="workshop-header"]')
    .boundingBox();
  const navAfter = await page.locator('[data-testid="workshop-nav"]').boundingBox();
  const targetAfter = await page
    .locator(`[data-testid="${cssAttrValue(targetId)}"]`)
    .boundingBox();
  assert.ok(headerAfter && navAfter && targetAfter, 'boxes missing after scroll');

  if (captureRoot) {
    await screenshotPrivate(page, join(captureRoot, `${base}-after.png`));
  }

  for (const key of ['x', 'y', 'width', 'height']) {
    near(headerAfter[key], headerBefore[key], 1, `workshop-header ${key} moved on scroll`);
    near(navAfter[key], navBefore[key], 1, `workshop-nav ${key} moved on scroll`);
  }

  const topLimit = headerAfter.y + headerAfter.height;
  const bottomLimit = bottomNav ? navAfter.y : height;
  const tolerance = 0.75;
  const targetBottom = targetAfter.y + targetAfter.height;

  assert.ok(
    targetBottom <= bottomLimit + tolerance,
    `scroll target ${targetId} bottom ${targetBottom} exceeds limit ${bottomLimit}`
  );

  const available = bottomLimit - topLimit;
  if (targetAfter.height <= available + tolerance) {
    assert.ok(
      targetAfter.y >= topLimit - tolerance,
      `scroll target ${targetId} top is covered by header/nav`
    );
  } else {
    assert.ok(
      targetBottom > topLimit + tolerance,
      `scroll target ${targetId} is not visible below header/nav`
    );
  }

  assert.ok(
    targetAfter.x >= -tolerance && targetAfter.x + targetAfter.width <= width + tolerance,
    `scroll target ${targetId} is horizontally clipped`
  );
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
  if (captureRoot) {
    await mkdir(captureRoot, { recursive: true, mode: 0o700 });
  }

  const jobs = [
    ...SCALE1_WIDTHS.map((width) => ({ width, scale: 1 })),
    ...SCALE2_WIDTHS.map((width) => ({ width, scale: 2 }))
  ];

  let referenceCount = 0;
  page.on('request', onRequest);

  try {
    for (const { width, scale } of jobs) {
      const height = viewportHeight(width);

      for (const night of [1, 0]) {
        for (const state of ['empty', 'filled']) {
          await page.setViewportSize({ width, height });

          const url =
            `${baseOrigin}/?scale=${scale}&night=${night}` +
            `${media ? '&media=1' : ''}&state=${state}`;

          await page.goto(url, { waitUntil: 'load' });
          await page
            .locator('[data-testid="home-body"]')
            .waitFor({ state: 'visible' });
          await page.evaluate(() => document.fonts.ready.then(() => undefined));
          await page.waitForTimeout(300);

          assert.deepEqual(
            externalRequests,
            [],
            `external request attempted: ${externalRequests.join(', ')}`
          );

          const rects = await measureVisible(page);
          const base =
            `home-w${width}-h${height}-s${scale}-n${night}` +
            `-m${media ? 1 : 0}-${state}`;

          if (captureRoot) {
            await screenshotPrivate(
              page,
              join(captureRoot, `${base}-before.png`)
            );

            const numericRects = {};
            for (const [id, rect] of Object.entries(rects)) {
              numericRects[id] = {
                x: Number(rect.x.toFixed(3)),
                y: Number(rect.y.toFixed(3)),
                width: Number(rect.width.toFixed(3)),
                height: Number(rect.height.toFixed(3))
              };
            }

            const metrics = {
              width,
              height,
              scale,
              night,
              state,
              media,
              rects: numericRects
            };

            await writePrivate(
              join(captureRoot, `${base}-metrics.json`),
              JSON.stringify(metrics)
            );
          }

          assertBaseline({ width, height, scale, state, rects });
          await assertNoOverflowOrClipping(page);
          await assertStateSpecific(page, state, rects);

          if (
            media &&
            width === 360 &&
            height === 800 &&
            scale === 1 &&
            night === 0
          ) {
            assertReference(rects, state);
            referenceCount += 1;
          }

          await verifyScroll(page, {
            width,
            height,
            state,
            rects,
            captureRoot,
            base
          });

          assert.deepEqual(
            externalRequests,
            [],
            `external request attempted: ${externalRequests.join(', ')}`
          );
        }
      }
    }

    if (media) {
      assert.equal(
        referenceCount,
        2,
        'media/day reference must run for both empty and filled states'
      );
    }
  } finally {
    page.off('request', onRequest);
  }
}
