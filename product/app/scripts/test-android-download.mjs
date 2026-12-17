import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const REPO = 'IgnacioBarEsp/maca-cotizador';
const API_BASE = `https://api.github.com/repos/${REPO}/releases?per_page=100&page=`;
const DOWNLOAD_BASE = `https://github.com/${REPO}/releases/download`;
const SHA = 'a'.repeat(64);
const COMMIT = 'b'.repeat(40);
const UPLOADER = 'github-actions[bot]';
const NEXT = '2.0.0';

const PRIMARY_LABEL = 'Descargar APK para Android';
const RETRY_LABEL = 'Descargar de nuevo';
const LOADING_TEXT = 'Buscando la última versión estable…';
const NONE_TEXT = 'Todavía no hay una versión estable. Puedes seguir usando MACA aquí.';
const ERROR_TEXT = 'No pudimos comprobar la versión. Revisa tu conexión y vuelve a tocar Descargar.';
const SUCCESS_TEXT = `Descarga solicitada · Android de 64 bits · v${NEXT}`;
const PRIMARY_WIDTH = 225.23;
const WELCOME_X_360 = 67.38;
const SIDE_MARGIN = 20;
async function captureState(page, name, hover) {
  if (hover) await hover.hover();
  const dir = process.env.MACA_APK_CAPTURE_DIR;
  if (!dir) return;
  await mkdir(dir, { recursive: true });
  await page.screenshot({ path: join(dir, `${name}.png`) });
}
const tag = (v) => `produccion-v${v}`;
const apkFile = (v) => `MACA-produccion-v${v}-arm64.apk`;
const sidecarFile = (v) => `${apkFile(v)}.sha256`;
const download = (v, file) => `${DOWNLOAD_BASE}/${tag(v)}/${file}`;

function notes(v, commit = COMMIT, sha = SHA) {
  return `APK de PRODUCCIÓN arm64 firmado y verificado. Usa los servicios de producción de MACA.\n\nVersión: v${v}\nCommit: ${commit}\nSHA-256: ${sha}`;
}

function apkAsset(v, o = {}) {
  const name = apkFile(v);
  return {
    name,
    state: 'uploaded',
    size: 1024,
    browser_download_url: download(v, name),
    digest: `sha256:${SHA}`,
    uploader: { login: UPLOADER },
    ...o,
  };
}

function shaAsset(v, o = {}) {
  const name = sidecarFile(v);
  return {
    name,
    state: 'uploaded',
    size: 67 + apkFile(v).length,
    browser_download_url: download(v, name),
    uploader: { login: UPLOADER },
    ...o,
  };
}

function release(v, o = {}) {
  return {
    draft: false,
    prerelease: false,
    published_at: '2026-01-02T03:04:05Z',
    tag_name: tag(v),
    body: notes(v),
    assets: [apkAsset(v), shaAsset(v)],
    ...o,
  };
}

function canonicalPage(url) {
  if (!url.startsWith(API_BASE)) return null;
  const rest = url.slice(API_BASE.length);
  if (!/^\d+$/.test(rest)) return null;
  return Number(rest);
}

function makeApi(initialMode = 'ok') {
  const state = {
    mode: initialMode,
    requests: [],
    pending: [],
  };
  const headers = { 'access-control-allow-origin': '*' };

  async function fulfill(route, options) {
    try {
      return await route.fulfill(options);
    } catch {
      return undefined;
    }
  }

  function ok(route, pageNo) {
    return fulfill(route, {
      json: pageNo === 1 ? [release(NEXT)] : [],
      headers,
    });
  }

  function none(route, pageNo) {
    return fulfill(route, {
      json: pageNo === 1 ? [release(NEXT, { prerelease: true })] : [],
      headers,
    });
  }

  function error(route) {
    return fulfill(route, {
      status: 503,
      json: { message: 'Service Unavailable' },
      headers,
    });
  }

  state.handle = async (route, pageNo) => {
    const req = route.request();
    const kind = state.mode;
    state.requests.push({ url: req.url(), method: req.method(), page: pageNo, kind });
    if (kind === 'error') return error(route);
    if (kind === 'none') return none(route, pageNo);
    if (kind === 'defer') {
      await new Promise((resolve) => state.pending.push(resolve));
      return ok(route, pageNo);
    }
    return ok(route, pageNo);
  };

  state.release = () => {
    const pending = state.pending.splice(0);
    for (const resolve of pending) resolve();
  };

  state.setMode = (mode) => {
    state.mode = mode;
  };

  return state;
}

async function waitUntil(fn, { timeout = 8000, interval = 25, label = 'condition' } = {}) {
  const started = Date.now();
  let lastError = null;
  for (;;) {
    try {
      const value = await fn();
      if (value) return value;
    } catch (error) {
      lastError = error;
    }
    if (Date.now() - started >= timeout) {
      throw new Error(`Timed out waiting for ${label}${lastError ? `: ${lastError.message}` : ''}`);
    }
    await new Promise((resolve) => setTimeout(resolve, interval));
  }
}

async function addDownloadCapture(context) {
  await context.addInitScript(() => {
    window.__macaAnchorClicks = [];
    HTMLAnchorElement.prototype.click = function click() {
      window.__macaAnchorClicks.push({
        href: this.href,
        download: this.download,
        rel: this.rel,
      });
    };
  });
}

async function interceptExternal(context, localOrigin, api) {
  await context.route('**/*', async (route) => {
    const req = route.request();
    const url = req.url();
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return route.abort('blockedbyclient').catch(() => {});
    }
    if (parsed.origin === localOrigin) {
      return route.continue().catch(() => {});
    }
    const pageNo = canonicalPage(url);
    if (pageNo !== null && req.method() === 'GET') {
      return api.handle(route, pageNo);
    }
    return route.abort('blockedbyclient').catch(() => {});
  });
}

function watchErrors(page) {
  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', (error) => {
    pageErrors.push(error && error.message ? error.message : String(error));
  });
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    if (msg.location().url.startsWith(API_BASE) && text === 'Failed to load resource: the server responded with a status of 503 (Service Unavailable)') return;
    consoleErrors.push(text);
  });
  return {
    pageErrors,
    consoleErrors,
    assertNone() {
      assert.deepEqual(pageErrors, [], 'unexpected page errors');
      assert.deepEqual(consoleErrors, [], 'unexpected console errors');
    },
  };
}

async function getCaptures(page) {
  return page.evaluate(() => window.__macaAnchorClicks || []);
}

async function waitCaptures(page, count, timeout = 8000) {
  return waitUntil(async () => {
    const captures = await getCaptures(page);
    return captures.length >= count ? captures : null;
  }, { timeout, label: `${count} captured download(s)` });
}

async function waitStatusText(page, text, timeout = 8000) {
  const status = page.getByRole('status');
  const exact = page.getByText(text, { exact: true });
  await waitUntil(async () => {
    if ((await status.count()) !== 1) return false;
    if ((await exact.count()) === 0) return false;
    const visible = await exact.first().isVisible().catch(() => false);
    if (!visible) return false;
    const body = ((await status.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
    return body.includes(text.replace(/\s+/g, ' ').trim());
  }, { timeout, label: `status text: ${text}` });
}

async function waitRetry(page) {
  const candidates = [
    page.getByRole('button', { name: RETRY_LABEL, exact: true }),
    page.getByRole('link', { name: RETRY_LABEL, exact: true }),
    page.getByLabel(RETRY_LABEL, { exact: true }),
  ];
  return waitUntil(async () => {
    for (const candidate of candidates) {
      const count = await candidate.count();
      for (let i = 0; i < count; i += 1) {
        const item = candidate.nth(i);
        if (await item.isVisible().catch(() => false)) return item;
      }
    }
    return null;
  }, { label: 'accessible retry action' });
}

function assertCapture(capture) {
  const file = apkFile(NEXT);
  assert.equal(capture.href, download(NEXT, file), 'captured download href');
  assert.equal(capture.download, file, 'captured download filename');
  const rels = String(capture.rel || '').toLowerCase().split(/\s+/).filter(Boolean);
  assert.ok(rels.includes('noopener'), `download rel must include noopener: ${capture.rel}`);
  assert.ok(rels.includes('noreferrer'), `download rel must include noreferrer: ${capture.rel}`);
}

async function assertInitialStatus(page, primary) {
  const status = page.getByRole('status');
  assert.equal(await status.count(), 1, 'single status region');
  assert.equal(await status.getAttribute('role'), 'status');
  assert.equal(await status.getAttribute('aria-live'), 'polite');
  const info = await status.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return {
      role: el.getAttribute('role'),
      text: (el.textContent || '').trim(),
      height: r.height,
      top: r.top,
      display: cs.display,
    };
  });
  assert.equal(info.role, 'status');
  assert.equal(info.text, '', 'status initially empty');
  assert.ok(info.height <= 0.5, `initial status height must be zero, got ${info.height}`);
  assert.notEqual(info.display, 'none');
  const bottom = await primary.evaluate((el) => el.getBoundingClientRect().bottom);
  assert.ok(info.top >= bottom - 1, `status must sit underneath primary: status top ${info.top}, primary bottom ${bottom}`);
}

async function tabToPrimary(page, primary) {
  for (let i = 0; i < 20; i += 1) {
    await page.keyboard.press('Tab');
    const focused = await primary.evaluate((el) => el === document.activeElement || el.contains(document.activeElement)).catch(() => false);
    if (focused) return;
  }
  throw new Error('primary action is not reachable by Tab');
}

async function waitJakarta600(primary) {
  const page = primary.page();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await waitUntil(async () => primary.evaluate((el) => {
    if (document.fonts.status !== 'loaded') return false;
    const applied = (node) => {
      const cs = getComputedStyle(node);
      const family = cs.fontFamily || '';
      const weight = Number.parseInt(cs.fontWeight, 10) || (cs.fontWeight === 'bold' ? 700 : 400);
      const is600 = weight >= 600 || /Jakarta\s*[-_]?\s*600/i.test(family);
      return /Jakarta/i.test(family) && is600;
    };
    if (applied(el)) return true;
    for (const node of el.querySelectorAll('*')) {
      if (applied(node)) return true;
    }
    return false;
  }), { timeout: 15000, label: 'Jakarta 600 font applied' });
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}

async function measurePrimary(primary) {
  return primary.evaluate((el) => {
    const rectOf = (r) => ({
      x: r.x,
      y: r.y,
      w: r.width,
      h: r.height,
      left: r.left,
      top: r.top,
      right: r.right,
      bottom: r.bottom,
    });
    const cs = getComputedStyle(el);
    const primaryRect = rectOf(el.getBoundingClientRect());

    let wrapper = null;
    for (let parent = el.parentElement; parent; parent = parent.parentElement) {
      const pcs = getComputedStyle(parent);
      const pr = parent.getBoundingClientRect();
      const padTop = Number.parseFloat(pcs.paddingTop) || 0;
      const padBottom = Number.parseFloat(pcs.paddingBottom) || 0;
      if (
        Math.abs(padTop - 6) <= 0.6 &&
        Math.abs(padBottom - 6) <= 0.6 &&
        Math.abs(pr.left - 20) <= 1.5 &&
        Math.abs(pr.width - (window.innerWidth - 40)) <= 2
      ) {
        wrapper = parent;
        break;
      }
    }
    if (!wrapper) {
      for (let parent = el.parentElement; parent; parent = parent.parentElement) {
        const pcs = getComputedStyle(parent);
        const padTop = Number.parseFloat(pcs.paddingTop) || 0;
        const padBottom = Number.parseFloat(pcs.paddingBottom) || 0;
        if (Math.abs(padTop - 6) <= 0.6 && Math.abs(padBottom - 6) <= 0.6) {
          wrapper = parent;
          break;
        }
      }
    }

    const wcs = wrapper ? getComputedStyle(wrapper) : null;
    const wrapperRect = wrapper ? rectOf(wrapper.getBoundingClientRect()) : null;

    const textRects = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        return node.nodeValue && node.nodeValue.trim().length > 0
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_REJECT;
      },
    });
    let textNode;
    while ((textNode = walker.nextNode())) {
      const range = document.createRange();
      range.selectNodeContents(textNode);
      for (const r of range.getClientRects()) {
        if (r.width > 0 && r.height > 0) textRects.push(rectOf(r));
      }
      if (range.detach) range.detach();
    }

    const lineTops = [];
    for (const r of textRects) {
      if (!lineTops.some((top) => Math.abs(top - r.y) < 2)) lineTops.push(r.y);
    }

    const visibleIcons = [...el.querySelectorAll('svg,img,[role="img"]')].filter((node) => {
      const r = node.getBoundingClientRect();
      const s = getComputedStyle(node);
      return r.width > 0 && r.height > 0 &&
        s.display !== 'none' &&
        s.visibility !== 'hidden' &&
        Number.parseFloat(s.opacity || '1') > 0;
    }).length;

    const background = cs.backgroundColor || '';
    const alphaZero = background === 'transparent' ||
      /rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0\s*\)/.test(background);
    const bordersZero = ['borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth']
      .every((key) => (Number.parseFloat(cs[key]) || 0) === 0);

    return {
      primary: {
        ...primaryRect,
        scrollW: el.scrollWidth,
        clientW: el.clientWidth,
        scrollH: el.scrollHeight,
        clientH: el.clientHeight,
        background,
        alphaZero,
        bordersZero,
        display: cs.display,
        visibility: cs.visibility,
        opacity: cs.opacity,
        fontSize: cs.fontSize,
        fontWeight: cs.fontWeight,
        fontFamily: cs.fontFamily,
      },
      wrapper: wrapper ? {
        ...wrapperRect,
        padTop: Number.parseFloat(wcs.paddingTop) || 0,
        padBottom: Number.parseFloat(wcs.paddingBottom) || 0,
      } : null,
      text: el.textContent || '',
      textRects,
      lineCount: lineTops.length,
      iconCount: visibleIcons,
    };
  });
}

async function measureStatus(status) {
  return status.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return {
      x: r.x,
      y: r.y,
      w: r.width,
      h: r.height,
      left: r.left,
      top: r.top,
      right: r.right,
      bottom: r.bottom,
      role: el.getAttribute('role'),
      ariaLive: el.getAttribute('aria-live'),
      text: ((el.innerText ?? el.textContent) || '').trim(),
      display: cs.display,
      visibility: cs.visibility,
    };
  });
}

const playwrightModule = process.env.MACA_PLAYWRIGHT_MODULE;
if (!playwrightModule) throw new Error('MACA_PLAYWRIGHT_MODULE is required');
const { chromium } = await import(pathToFileURL(playwrightModule).href);

test('AndroidDownload real product in Edge', { timeout: 240_000 }, async (t) => {
  let tempDir;
  let server;
  let browser;

  try {
    tempDir = await mkdtemp(join(tmpdir(), 'maca-android-download-'));
    const web = await buildRouteFixture(tempDir, {
      fixture: 'AndroidDownloadFixture',
      wrapper: 'AndroidDownloadFixture',
    });
    server = await serveRouteFixture(web);
    const address = server.address();
    assert.ok(address && typeof address === 'object', 'fixture server must be listening');
    const localOrigin = `http://127.0.0.1:${address.port}`;
    const fixtureBase = new URL('/', localOrigin);

    browser = await chromium.launch({ channel: 'msedge', headless: true });

    const fixtureHref = (options = {}) => {
      const url = new URL(fixtureBase.href);
      if (options.placement) url.searchParams.set('placement', options.placement);
      if (options.night) url.searchParams.set('night', '1');
      if (options.scale && options.scale !== 1) url.searchParams.set('scale', String(options.scale));
      return url.href;
    };

    const openScenario = async ({
      mode = 'ok',
      viewport = { width: 360, height: 800 },
      placement,
      night,
      scale,
    } = {}) => {
      const context = await browser.newContext({ viewport });
      try {
        const api = makeApi(mode);
        await addDownloadCapture(context);
        await interceptExternal(context, localOrigin, api);
        const page = await context.newPage();
        const errors = watchErrors(page);
        const response = await page.goto(fixtureHref({ placement, night, scale }), {
          waitUntil: 'domcontentloaded',
        });
        if (!response || !response.ok()) {
          throw new Error(`fixture navigation failed: ${response ? response.status() : 'no response'}`);
        }
        const primary = page.getByRole('button', { name: PRIMARY_LABEL, exact: true });
        await primary.waitFor({ state: 'visible', timeout: 10000 });
        return { context, page, api, errors, primary };
      } catch (error) {
        await context.close().catch(() => {});
        throw error;
      }
    };

    const withScenario = async (options, fn) => {
      const scenario = await openScenario(options);
      try {
        await fn(scenario);
        scenario.errors.assertNone();
      } finally {
        scenario.api.release();
        await scenario.context.close().catch(() => {});
      }
    };

    await t.test('no mount request, keyboard Tab/Enter, direct link, retry fresh request', async () => {
      await withScenario({ mode: 'ok' }, async ({ page, api, primary }) => {
        assert.equal(await primary.getAttribute('role'), 'button');
        assert.equal(await primary.getAttribute('aria-label'), PRIMARY_LABEL);
        await assertInitialStatus(page, primary);
        await page.waitForTimeout(300);
        assert.equal(api.requests.length, 0, 'no API request on mount');
        assert.equal((await getCaptures(page)).length, 0, 'no download on mount');

        await tabToPrimary(page, primary);
        await waitUntil(() => primary.evaluate((el) => { const base = el.getBoundingClientRect(); return Array.from(el.querySelectorAll('div')).some((div) => { const style = getComputedStyle(div); const rect = div.getBoundingClientRect(); return style.borderTopColor === 'rgb(180, 119, 19)' && style.borderTopWidth === '3px' && style.position === 'absolute' && Math.abs(rect.x - (base.x - 6)) <= 1; }); }), { label: 'primary descendant download indicator' });
        await captureState(page, 'keyboard');
        await page.keyboard.press('Enter');
        await waitUntil(() => api.requests.length >= 1, { label: 'API request after Enter' });
        await waitStatusText(page, SUCCESS_TEXT);
        let captures = await waitCaptures(page, 1);
        await page.waitForTimeout(150);
        assert.equal(api.requests.length, 1);
        assert.equal((await getCaptures(page)).length, 1);
        assertCapture(captures[0]);

        const retry = await waitRetry(page);
        await page.getByText(SUCCESS_TEXT, { exact: true }).click();
        await page.waitForTimeout(150);
        assert.equal(api.requests.length, 1, 'success text click must not request');
        assert.equal((await getCaptures(page)).length, 1, 'success text click must not download');
        const versionBox = await page.getByText(SUCCESS_TEXT, { exact: true }).boundingBox();
        const retryBox = await retry.boundingBox();
        assert.ok(versionBox && retryBox, 'version and retry bounding boxes');
        const overlaps = !(versionBox.x + versionBox.width <= retryBox.x || retryBox.x + retryBox.width <= versionBox.x || versionBox.y + versionBox.height <= retryBox.y || retryBox.y + retryBox.height <= versionBox.y);
        assert.equal(overlaps, false, 'retry target must not overlap version text');
        const status = page.getByRole('status');
        assert.equal(await status.getByRole('button').count(), 1, 'retry button inside status');
        const rb = await retry.boundingBox();
        assert.ok(rb && rb.width >= 48 && rb.height >= 48, 'retry target min 48x48');
        await retry.click();
        await waitUntil(() => api.requests.length >= 2, { label: 'fresh request from retry' });
        captures = await waitCaptures(page, 2);
        await waitStatusText(page, SUCCESS_TEXT);
        await captureState(page, 'success');
        const successRetryStyle = await page.getByText(RETRY_LABEL, { exact: true }).evaluate((el) => {
          const { color, textDecorationLine } = getComputedStyle(el);
          return { color, underlined: textDecorationLine.includes('underline') };
        });
        assert.equal(successRetryStyle.color, 'rgb(0, 0, 238)');
        assert.equal(successRetryStyle.underlined, true);
        assert.equal(await primary.evaluate((el) => document.activeElement === el), true);
        await page.waitForTimeout(150);
        assert.equal(api.requests.length, 2);
        const all = await getCaptures(page);
        assert.equal(all.length, 2);
        assertCapture(all[1]);
        assert.equal(await page.getByRole('status').count(), 1);
      });
    });

    await t.test('JS double tap while deferred: one request and one captured download', async () => {
      await withScenario({ mode: 'defer' }, async ({ page, api, primary }) => {
        await page.waitForTimeout(250);
        assert.equal(api.requests.length, 0);

        await primary.evaluate((el) => {
          el.click();
          el.click();
        });
        await waitUntil(() => api.requests.length >= 1, { label: 'deferred API request' });
        await waitStatusText(page, LOADING_TEXT);
        await captureState(page, 'loading');
        assert.equal(await primary.getAttribute('aria-disabled'), 'true');
        await page.waitForTimeout(200);
        assert.equal(api.requests.length, 1, 'double tap must not duplicate request');
        assert.equal((await getCaptures(page)).length, 0, 'no download while response pending');

        api.release();
        await waitCaptures(page, 1);
        await waitStatusText(page, SUCCESS_TEXT);
        await page.waitForTimeout(200);
        assert.equal(api.requests.length, 1);
        const captures = await getCaptures(page);
        assert.equal(captures.length, 1);
        assertCapture(captures[0]);
      });
    });

    await t.test('no stable version states and every tap revalidates', async () => {
      await withScenario({ mode: 'none' }, async ({ page, api, primary }) => {
        await page.waitForTimeout(150);
        assert.equal(api.requests.length, 0);
        await primary.click();
        await waitUntil(() => api.requests.length >= 1, { label: 'none lookup request' });
        await waitStatusText(page, NONE_TEXT);
        await captureState(page, 'none', primary);
        await page.waitForTimeout(150);
        assert.equal((await getCaptures(page)).length, 0);

        await primary.click();
        await waitUntil(() => api.requests.length >= 2, { label: 'second none lookup request' });
        await waitStatusText(page, NONE_TEXT);
        await page.waitForTimeout(150);
        assert.equal(api.requests.length, 2);
        assert.equal((await getCaptures(page)).length, 0);
      });
    });

    await t.test('error then recovery with fresh lookup', async () => {
      await withScenario({ mode: 'error' }, async ({ page, api, primary }) => {
        await primary.click();
        await waitUntil(() => api.requests.length >= 1, { label: 'failing lookup request' });
        await waitStatusText(page, ERROR_TEXT);
        await captureState(page, 'error');
        await page.waitForTimeout(150);
        assert.equal((await getCaptures(page)).length, 0);

        api.setMode('ok');
        await primary.click();
        await waitUntil(() => api.requests.length >= 2, { label: 'recovery lookup request' });
        const captures = await waitCaptures(page, 1);
        await waitStatusText(page, SUCCESS_TEXT);
        await page.waitForTimeout(150);
        assert.equal(api.requests.length, 2);
        assert.equal((await getCaptures(page)).length, 1);
        assertCapture(captures[0]);
      });
    });

    await t.test('exit during delayed request unmounts and never downloads', async () => {
      await withScenario({ mode: 'defer' }, async ({ page, api, primary }) => {
        await primary.click();
        await waitUntil(() => api.requests.length >= 1, { label: 'deferred request before exit' });
        await waitStatusText(page, LOADING_TEXT);

        const exit = page.getByRole('button', { name: 'Salir', exact: true });
        await exit.waitFor({ state: 'visible', timeout: 5000 });
        await exit.click();
        await waitUntil(async () => {
          const count = await primary.count();
          return count === 0 || !(await primary.first().isVisible().catch(() => false));
        }, { label: 'primary unmounted after Salir' });
        await page.getByText('Fuera', { exact: true }).first().waitFor({ state: 'visible', timeout: 5000 });

        api.release();
        await page.waitForTimeout(350);
        assert.equal(api.requests.length, 1);
        assert.equal((await getCaptures(page)).length, 0, 'late response must not download after unmount');
        assert.equal(await page.getByText(SUCCESS_TEXT, { exact: true }).count(), 0);
      });
    });

    await t.test('success keeps Salir focus and exposes retry', async () => {
      await withScenario({ mode: 'defer', placement: 'more' }, async ({ page, api, primary }) => {
        await tabToPrimary(page, primary);
        await page.keyboard.press('Enter');
        await waitStatusText(page, LOADING_TEXT);
        const exit = page.getByRole('button', { name: 'Salir', exact: true });
        await exit.focus();
        api.release();
        await waitStatusText(page, SUCCESS_TEXT);
        assert.ok(await exit.evaluate((el) => el === document.activeElement));
        const snapshot = await page.getByRole('status').ariaSnapshot();
        assert.ok(snapshot.includes(SUCCESS_TEXT));
        assert.ok(snapshot.includes(RETRY_LABEL));
      });
    });

    await t.test('night success shows visible underlined inline retry', async () => {
      await withScenario({ night: true, placement: 'more' }, async ({ page, primary }) => {
        await primary.click();
        await waitStatusText(page, SUCCESS_TEXT);
        await captureState(page, 'night-success');
        const retryText = page.getByText(RETRY_LABEL, { exact: true });
        assert.ok(await retryText.isVisible(), 'night retry text visible');
        const style = await retryText.evaluate((el) => {
          const css = getComputedStyle(el);
          return { color: css.color, fontSize: css.fontSize, inline: css.display.startsWith('inline'), underline: css.textDecorationLine.includes('underline') };
        });
        assert.equal(style.inline, true);
        assert.equal(style.color, 'rgb(193, 207, 206)');
        assert.equal(style.underline, true);
        assert.equal(style.fontSize, '14px');
      });
    });

    await t.test('geometry and capture matrix', async () => {
      const matrix = [];
      const dimensions = [
        { width: 320, height: 800 },
        { width: 360, height: 800 },
        { width: 1024, height: 900 },
        { width: 1160, height: 900 },
      ];
      for (const dim of dimensions) {
        for (const placement of ['welcome', 'more']) {
          for (const night of [false, true]) {
            matrix.push({ ...dim, placement, night, scale: 1 });
          }
        }
      }
      for (const placement of ['welcome', 'more']) {
        for (const night of [false, true]) {
          matrix.push({ width: 320, height: 800, placement, night, scale: 2 });
        }
      }

      const captureDir = process.env.MACA_APK_CAPTURE_DIR || null;
      if (captureDir) await mkdir(captureDir, { recursive: true });
      const round = (value) => Math.round(value * 100) / 100;

      await withScenario({ mode: 'ok', viewport: { width: 360, height: 800 } }, async ({ page, api }) => {
        for (const item of matrix) {
          const { width, height, placement, night, scale } = item;
          await page.setViewportSize({ width, height });
          const response = await page.goto(fixtureHref({ placement, night, scale }), {
            waitUntil: 'domcontentloaded',
          });
          assert.ok(response && response.ok(), `navigation ${width}x${height} ${placement}`);

          const primary = page.getByRole('button', { name: PRIMARY_LABEL, exact: true });
          await primary.waitFor({ state: 'visible', timeout: 10000 });
          await waitJakarta600(primary);
          await page.evaluate(() => new Promise((resolve) => {
            requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined)));
          }));

          const status = page.getByRole('status');
          assert.equal(await status.count(), 1, `single status for ${width}x${height} ${placement} scale ${scale}`);
          const metrics = await measurePrimary(primary);
          const statusMetrics = await measureStatus(status);

          const compact = {
            v: `${width}x${height}`,
            p: placement,
            n: night ? 1 : 0,
            s: scale,
            wrapper: metrics.wrapper
              ? [
                  round(metrics.wrapper.x),
                  round(metrics.wrapper.w),
                  round(metrics.wrapper.padTop),
                  round(metrics.wrapper.padBottom),
                ]
              : null,
            primary: [
              round(metrics.primary.x),
              round(metrics.primary.y),
              round(metrics.primary.w),
              round(metrics.primary.h),
            ],
            status: [round(statusMetrics.top), round(statusMetrics.h)],
            lines: metrics.lineCount,
          };
          console.log('GEOM', JSON.stringify(compact));

          const caseTag = `${width}x${height}-${placement}-${night ? 'night' : 'day'}-s${scale}`;
          if (captureDir) {
            await page.screenshot({
              path: join(captureDir, `android-download-${caseTag}.png`),
              fullPage: true,
            });
          }

          assert.equal(await primary.getAttribute('role'), 'button');
          assert.equal(await primary.getAttribute('aria-label'), PRIMARY_LABEL);
          assert.equal(statusMetrics.role, 'status');
          assert.equal(statusMetrics.ariaLive, 'polite');
          assert.notEqual(statusMetrics.display, 'none');
          assert.equal(statusMetrics.text, '', `initial status text empty for ${caseTag}`);
          assert.ok(statusMetrics.h <= 0.5, `initial status height zero for ${caseTag}, got ${statusMetrics.h}`);

          assert.ok(metrics.wrapper, `wrapper with paddingVertical 6 for ${caseTag}`);
          assert.ok(Math.abs(metrics.wrapper.x - SIDE_MARGIN) <= 1, `wrapper x=20 for ${caseTag}, got ${metrics.wrapper.x}`);
          assert.ok(Math.abs(metrics.wrapper.w - (width - SIDE_MARGIN * 2)) <= 2, `wrapper full width for ${caseTag}, got ${metrics.wrapper.w}`);
          assert.ok(Math.abs(metrics.wrapper.padTop - 6) <= 0.6, `wrapper padTop 6 for ${caseTag}`);
          assert.ok(Math.abs(metrics.wrapper.padBottom - 6) <= 0.6, `wrapper padBottom 6 for ${caseTag}`);

          const p = metrics.primary;
          assert.ok(p.h >= 48 - 0.5, `min target 48 for ${caseTag}, got ${p.h}`);
          assert.ok(p.w >= 48, `target width >= 48 for ${caseTag}`);
          assert.ok(p.left >= SIDE_MARGIN - 1 && p.right <= width - SIDE_MARGIN + 1, `primary inside margins for ${caseTag}`);
          assert.notEqual(p.display, 'none');
          assert.notEqual(p.visibility, 'hidden');
          assert.ok(Number.parseFloat(p.opacity || '1') > 0, `primary opaque for ${caseTag}`);
          assert.ok(p.alphaZero, `primary transparent background for ${caseTag}, got ${p.background}`);
          assert.ok(p.bordersZero, `primary borderless for ${caseTag}`);
          assert.equal(metrics.iconCount, 0, `no visible icon in primary for ${caseTag}`);
          assert.equal(metrics.text.trim(), PRIMARY_LABEL, `visible label for ${caseTag}`);
          assert.ok(metrics.textRects.length > 0, `label text rects for ${caseTag}`);
          assert.ok(metrics.textRects.every((r) =>
            r.left >= p.left - 1 && r.right <= p.right + 1 &&
            r.top >= p.top - 1 && r.bottom <= p.bottom + 1
          ), `label not clipped by primary for ${caseTag}`);
          assert.ok(metrics.textRects.every((r) => r.left >= 0 && r.right <= width + 1), `label within viewport for ${caseTag}`);
          assert.ok(p.scrollW <= p.clientW + 1, `primary horizontal overflow for ${caseTag}: ${p.scrollW}/${p.clientW}`);
          assert.ok(p.scrollH <= p.clientH + 1, `primary vertical overflow for ${caseTag}: ${p.scrollH}/${p.clientH}`);

          const documentWidth = await page.evaluate(() => Math.max(
            document.documentElement.scrollWidth,
            document.body ? document.body.scrollWidth : 0,
          ));
          assert.ok(documentWidth <= width + 1, `document horizontal overflow for ${caseTag}: ${documentWidth} > ${width}`);
          assert.ok(statusMetrics.top >= p.bottom - 1, `status underneath primary for ${caseTag}`);

          if (placement === 'welcome' && width <= 800) {
            const center = p.x + p.w / 2;
            assert.ok(Math.abs(center - width / 2) <= 1, `welcome centered for ${caseTag}, center ${center}`);
          } else {
            assert.ok(Math.abs(p.x - SIDE_MARGIN) <= 1, `left aligned x=20 for ${caseTag}, got ${p.x}`);
          }

          if (placement === 'welcome' && width === 360 && scale === 1) {
            assert.ok(Math.abs(p.x - WELCOME_X_360) <= 2, `360 welcome x=67.38, got ${p.x}`);
          }
          if (scale === 1) {
            assert.ok(Math.abs(p.w - PRIMARY_WIDTH) <= 2, `normal width 225.23±2 for ${caseTag}, got ${p.w}`);
          }
          if (width === 320 && scale === 2) {
            assert.ok(metrics.lineCount >= 2, `label wraps at 320 scale 2 for ${caseTag}, lines ${metrics.lineCount}`);
            assert.ok(p.h > 48 + 0.5, `wrapped height grows at 320 scale 2 for ${caseTag}, got ${p.h}`);
          }
        }
        assert.equal(api.requests.length, 0, 'geometry matrix must not request API on mount');
      });
    });
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) {
      await new Promise((resolve) => {
        try {
          server.close(() => resolve());
        } catch {
          resolve();
        }
      });
    }
    if (tempDir) await rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
});
