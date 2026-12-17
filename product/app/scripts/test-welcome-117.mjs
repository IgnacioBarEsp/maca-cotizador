import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const API = 'https://api.github.com/repos/IgnacioBarEsp/maca-cotizador/releases?per_page=100&page=1';
const B = { login: 'Iniciar sesión', create: 'Crear cuenta', guest: 'Seguir sin cuenta', apk: 'Descargar APK para Android', back: 'Volver al taller' };
const ALL = { login: B.login, create: B.create, guest: B.guest, apk: B.apk }, REST = { login: B.login, create: B.create, apk: B.apk, back: B.back };
const GUEST_NOTE = 'Sin cuenta, tus datos se guardan aparte en este navegador. Las cuentas solo funcionan en este navegador.', RESTRICTED_NOTE = 'El taller requiere iniciar sesión. Las cuentas solo funcionan en este navegador.';
const MEDIA_DIR = process.env.MACA_WELCOME_MEDIA_DIR || '', CAPTURE_DIR = process.env.MACA_WELCOME_CAPTURE_DIR || '';
const norm = s => s.replace(/\s+/g, ' ').trim(), near = (a, b, m) => assert.ok(Math.abs(a - b) <= 2, `${m}: ${a} !~ ${b}`), r2 = n => Math.round(n * 100) / 100;
const rbox = b => b ? { x: r2(b.x), y: r2(b.y), width: r2(b.width), height: r2(b.height) } : null;
const actions = page => page.evaluate(() => document.body.dataset.actions || '');
const buttonNames = page => page.getByRole('button').evaluateAll(els => els.map(e => (e.getAttribute('aria-label') || e.innerText || '').replace(/\s+/g, ' ').trim()));
const assertText = async (loc, expected) => assert.equal(norm(await loc.innerText()), expected);
const waitReady = async page => {
  await page.getByTestId('welcome-heading').waitFor();
  await page.waitForFunction(async () => {
    const [j4, j6, c4] = await Promise.all([
      document.fonts.load('400 16px Jakarta400'),
      document.fonts.load('600 16px Jakarta600'),
      document.fonts.load('400 16px Caslon400'),
    ]);
    await document.fonts.ready;
    if (!j4.length || !j6.length || !c4.length) throw new Error('fonts not loaded');
    const h = document.querySelector('[data-testid=welcome-heading]');
    const b = document.querySelector('[data-testid=welcome-body]');
    if (!h || !b) return false;
    if (!getComputedStyle(h).fontFamily.includes('Caslon400') || !getComputedStyle(b).fontFamily.includes('Jakarta400')) return false;
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    return true;
  });
};
async function snap(page, keys) {
  const out = {};
  for (const id of ['welcome-group', 'welcome-logo', 'welcome-photo', 'welcome-heading', 'welcome-body', 'welcome-note']) { const l = page.getByTestId(id); if (await l.count()) out[id.slice(8)] = rbox(await l.boundingBox()); }
  for (const [k, label] of Object.entries(keys)) { const l = page.getByRole('button', { name: label, exact: true }); if (await l.count()) out[k] = rbox(await l.boundingBox()); }
  return out;
}
async function assertNotClipped(loc, name) {
  const r = await loc.evaluate(el => { const b = el.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, vw: innerWidth, vh: innerHeight, sw: el.scrollWidth, cw: el.clientWidth, sh: el.scrollHeight, ch: el.clientHeight }; });
  assert.ok(r.l >= -1 && r.r <= r.vw + 1 && r.t >= -1 && r.b <= r.vh + 1, `${name} outside viewport ${JSON.stringify(r)}`);
  assert.ok((r.cw === 0 || r.sw <= r.cw + 1) && (r.ch === 0 || r.sh <= r.ch + 1), `${name} clipped ${JSON.stringify(r)}`);
}
const shot = async (page, name, fullPage = false) => { if (CAPTURE_DIR) await page.screenshot({ path: join(CAPTURE_DIR, name), fullPage }); };

test('Welcome117', { timeout: 240_000 }, async t => {
  const tempDir = await mkdtemp(join(tmpdir(), 'maca-w117-')); let browser, server;
  try {
    const pw = process.env.MACA_PLAYWRIGHT_MODULE; assert.ok(pw, 'MACA_PLAYWRIGHT_MODULE is required');
    const { chromium } = await import(pathToFileURL(pw).href);
    const web = await buildRouteFixture(tempDir, { fixture: 'Welcome117Fixture', wrapper: 'Welcome117Fixture' });
    server = await serveRouteFixture(web); browser = await chromium.launch({ channel: 'msedge', headless: true });
    const page = await browser.newPage(), base = `http://127.0.0.1:${server.address().port}`, origin = new URL(base).origin;
    const gh = [], unexpected = [], errors = [], pageErrors = [];
    const reset = () => { gh.length = 0; unexpected.length = 0; errors.length = 0; pageErrors.length = 0; };
    const clean = () => { assert.deepEqual(pageErrors, [], 'page errors'); assert.deepEqual(errors, [], 'console errors'); assert.deepEqual(unexpected, [], 'unexpected network'); };
    if (CAPTURE_DIR) await mkdir(CAPTURE_DIR, { recursive: true });
    page.on('pageerror', e => pageErrors.push(e.message));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); else if (msg.type() === 'warning') console.log(JSON.stringify({ warning: msg.text() })); });
    await page.route('**/*', async route => {
      const url = route.request().url(), u = new URL(url);
      if (url === API) { gh.push(url); await route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: '[]' }); return; }
      if (u.origin !== origin) { unexpected.push(url); await route.abort('blockedbyclient'); return; }
      if (u.pathname === '/favicon.ico') { await route.fulfill({ status: 204, body: '' }); return; }
      if (MEDIA_DIR && (u.pathname === '/photo.webp' || u.pathname === '/flower.svg')) { const name = basename(u.pathname), body = await readFile(join(MEDIA_DIR, name)); await route.fulfill({ status: 200, headers: { 'content-type': name.endsWith('.webp') ? 'image/webp' : 'image/svg+xml' }, body }); return; }
      await route.continue();
    });

    await t.test('sample 1: 360x800 keyboard and four buttons', async () => {
      reset(); await page.setViewportSize({ width: 360, height: 800 }); await page.goto(`${base}/`, { waitUntil: 'load' }); await waitReady(page);
      await assertText(page.getByTestId('welcome-heading'), 'Tu taller'); await assertText(page.getByTestId('welcome-body'), 'Prepara una cotización, aparta un ramo y sigue cada entrega.'); await assertText(page.getByTestId('welcome-note'), GUEST_NOTE);
      const content = norm(await page.evaluate(() => [document.body.innerText, ...Array.from(document.images, i => i.alt || ''), ...Array.from(document.querySelectorAll('[aria-label]'), e => e.getAttribute('aria-label') || '')].join(' ')));
      assert.match(content, /\bMACA\b/); assert.match(content, /TALLER FLORAL/);
      const labels = Object.values(ALL), buttons = page.getByRole('button'); assert.equal(await buttons.count(), 4);
      for (const l of labels) { const b = page.getByRole('button', { name: l, exact: true }); assert.equal(await b.count(), 1, l); assert.ok(await b.isVisible(), l); const bb = await b.boundingBox(); assert.ok(bb && bb.height >= 48, `height ${l}`); }
      assert.deepEqual(await buttonNames(page), labels); assert.equal(gh.length, 0); assert.equal(unexpected.length, 0);
      const moves = ['login', 'create', 'guest', ''], expected = [];
      for (let i = 0; i < labels.length; i++) {
        const target = page.getByRole('button', { name: labels[i], exact: true });
        await page.keyboard.press('Tab');
        const focus = await target.evaluate(e => ({ active: document.activeElement === e, fv: e.matches(':focus-visible') }));
        assert.equal(focus.active, true, `active ${labels[i]}`); assert.equal(focus.fv, true, `focus-visible ${labels[i]}`);
        await target.evaluate((e, i) => new Promise((resolve, reject) => {
          const end = performance.now() + 2000;
          const check = () => {
            const p = e.parentElement, er = e.getBoundingClientRect();
            const ring = p && [...p.querySelectorAll('div')].some(d => {
              const c = getComputedStyle(d), r = d.getBoundingClientRect();
              return c.position === 'absolute' && c.borderTopWidth === '3px' && c.borderTopColor === 'rgb(180, 119, 19)' && c.display !== 'none' && c.visibility !== 'hidden' && parseFloat(c.opacity) > 0 && r.width > 0 && r.height > 0 && r.right > er.left && r.left < er.right && r.bottom > er.top && r.top < er.bottom;
            });
            if (ring) resolve(true);
            else if (performance.now() < end) requestAnimationFrame(check);
            else reject(new Error(`visible focus ring ${i}`));
          };
          check();
        }), i);
        if (i < 3) { await page.keyboard.press('Enter'); expected.push(moves[i]); await page.waitForFunction(e => (document.body.dataset.actions || '') === e, expected.join(',')); }
        else { assert.equal(gh.length, 0, 'API before APK'); const rp = page.waitForResponse(r => r.url() === API, { timeout: 10000 }); await page.keyboard.press('Enter'); const resp = await rp; assert.equal(resp.status(), 200); assert.equal(resp.headers()['access-control-allow-origin'], '*'); await page.waitForTimeout(150); assert.equal(gh.length, 1, 'one API request'); }
        assert.equal(await actions(page), expected.join(','), `actions after ${i}`);
      }
      await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); assert.equal(page.url(), `${base}/`);
      await page.waitForFunction(t => [...document.querySelectorAll('[role="status"], [aria-live="polite"]')].some(e => (e.textContent || '').trim() === t), 'Todavía no hay una versión estable. Puedes seguir usando MACA aquí.');
      const text = norm(await page.locator('body').innerText()); assert.doesNotMatch(text, /nueva versi[oó]n|[uú]ltima versi[oó]n|versi[oó]n disponible|descarga directa|descargando|release disponible|encontr[oó] (el|la) release/i); assert.equal(await page.locator('a[href*="github.com"],a[href*=".apk"]').count(), 0, 'no download link');
      const m = await snap(page, ALL); console.log(JSON.stringify({ case: '360x800-no-media', actions: await actions(page), apiRequests: gh.length, buttons: labels, ...m })); clean();
    });

    await t.test('sample 2: restricted plus replay and back', async () => {
      reset(); await page.setViewportSize({ width: 360, height: 800 }); await page.goto(`${base}/?restricted=1&replay=1`, { waitUntil: 'load' }); await waitReady(page);
      await assertText(page.getByTestId('welcome-note'), RESTRICTED_NOTE); assert.equal(await page.getByRole('button', { name: B.guest, exact: true }).count(), 0, 'guest absent');
      const labels = Object.values(REST); assert.deepEqual(await buttonNames(page), labels);
      const back = page.getByRole('button', { name: B.back, exact: true }); assert.equal(await back.count(), 1); const bb = await back.boundingBox(); assert.ok(bb && bb.height >= 48, 'back height');
      await back.click(); await page.waitForFunction(() => document.body.dataset.actions === 'back');
      assert.equal(await actions(page), 'back'); assert.equal(page.url(), `${base}/?restricted=1&replay=1`); assert.equal(gh.length, 0);
      const m = await snap(page, REST); console.log(JSON.stringify({ case: 'restricted-replay', actions: await actions(page), buttons: labels, ...m })); clean();
    });

    await t.test('sample 3: guest photo geometry day and night', async st => {
      if (!MEDIA_DIR) { st.skip('MACA_WELCOME_MEDIA_DIR not set'); return; }
      for (const [width, height] of [[320, 800], [360, 800], [1024, 900], [1160, 900]]) {
        for (const night of [false, true]) {
          reset(); await page.setViewportSize({ width, height }); await page.goto(`${base}/?media=1${night ? '&night=1' : ''}`, { waitUntil: 'load' }); await waitReady(page);
          const theme = night ? 'night' : 'day'; await assertText(page.getByTestId('welcome-note'), GUEST_NOTE); assert.equal(await page.getByRole('button', { name: B.guest, exact: true }).count(), 1);
          const m = await snap(page, ALL); console.log(JSON.stringify({ case: `${width}-${theme}`, ...m })); await shot(page, `${width}-${theme}.png`);
          const { group, logo, photo, heading, body, login, apk } = m; assert.ok(group && logo && photo && heading && body && m.note && login && m.create && m.guest && apk, 'metrics');
          for (const k of ['login', 'create', 'guest', 'apk']) assert.ok(m[k].height >= 48, `height ${k}`);
          const logoWidth = Math.min(width * 0.48, 320); near(logo.width, logoWidth, 'logo w'); near(logo.height, logoWidth / 3.02, 'logo h'); if (width <= 800) { near(photo.width, 100, 'photo w'); near(photo.height, 125, 'photo h'); } else { near(photo.width, 222, 'photo w'); near(photo.height, 277.5, 'photo h'); }
          if (width === 320) { near(group.x, 20, '320 gx'); near(group.y, 68, '320 gy'); near(group.width, 280, '320 gw'); }
          else if (width === 360) {
            near(group.x, 20, '360 gx'); near(group.y, 64.88, '360 gy'); near(group.width, 320, '360 gw'); near(group.height, 670.25, '360 gh');
            near(heading.y, 317.08, 'heading y'); near(login.x, 20, 'login x'); near(login.y, 430.23, 'login y'); near(login.width, 320, 'login w'); near(login.height, 56, 'login h'); near(apk.y, 681.13, 'apk y');
          } else {
            const gx = width === 1024 ? 37 : 105, colX = gx + 443 + 64;
            near(group.x, gx, 'desktop gx'); near(group.y, 226.77, 'desktop gy'); near(group.width, 950, 'desktop gw'); near(group.height, 458.45, 'desktop gh'); near(heading.y, 249.81, 'desktop heading y'); near(body.x, colX, 'body x'); near(body.width, 443, 'body w'); near(login.x, colX, 'login x'); near(login.width, 443, 'login w'); near(login.y, 361.58, 'login y');
          }
        await assertNotClipped(page.getByTestId('welcome-note'), 'note');
        if (night && width === 360) {
          const main = page.getByRole('main');
          assert.equal(await main.evaluate(el => el === document.activeElement), true, 'main focused');
          for (const name of [B.login, B.create, B.guest, B.apk]) {
            await page.keyboard.press('Tab');
            assert.equal(await page.getByRole('button', { name, exact: true }).evaluate(el => el === document.activeElement), true, `${name} focused`);
          }
          const apk = page.getByRole('button', { name: B.apk, exact: true });
          await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
          const marker = await apk.locator('div').first().evaluate(el => {
            const s = getComputedStyle(el), r = el.getBoundingClientRect();
            return { borderTopWidth: s.borderTopWidth, borderTopColor: s.borderTopColor, width: r.width, height: r.height };
          });
          assert.equal(marker.borderTopWidth, '3px', 'apk marker border width');
          assert.equal(marker.borderTopColor, 'rgb(239, 193, 123)', 'apk marker border color');
          assert(marker.width > 0 && marker.height > 0, 'apk marker dimensions');
          await shot(page, 'night-keyboard.png');
        }
        clean();
        }
      }
    });

    await t.test('sample 4: scale 200 percent at 320', async st => {
      if (!MEDIA_DIR) { st.skip('MACA_WELCOME_MEDIA_DIR not set'); return; }
      reset(); await page.setViewportSize({ width: 320, height: 800 }); await page.goto(`${base}/?scale=2&media=1`, { waitUntil: 'load' }); await waitReady(page);
      const overflow = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, bw: document.body.scrollWidth, iw: innerWidth }));
      assert.ok(overflow.sw <= overflow.iw + 1 && overflow.bw <= overflow.iw + 1, `horizontal overflow ${JSON.stringify(overflow)}`);
      const bouquet = await page.evaluate(() => {
        const vis = el => { const r = el.getBoundingClientRect(), c = getComputedStyle(el); return r.width > 1 && r.height > 1 && c.display !== 'none' && c.visibility !== 'hidden' && Number(c.opacity) !== 0 && el.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) !== false; };
        const imgs = Array.from(document.images).filter(i => vis(i) && /flower/i.test(i.currentSrc || i.src)).map(i => i.currentSrc || i.src);
        const styled = Array.from(document.querySelectorAll('*')).filter(el => vis(el) && /flower\.svg/i.test(`${el.getAttribute('style') || ''} ${getComputedStyle(el).backgroundImage}`)).length;
        return { imgs, styled };
      });
      assert.deepEqual(bouquet, { imgs: [], styled: 0 }, `bouquet visible ${JSON.stringify(bouquet)}`);
      const m = await snap(page, ALL); await shot(page, '320-scale2.png', true);
      for (const id of ['welcome-heading', 'welcome-body', 'welcome-note']) { const l = page.getByTestId(id); await l.scrollIntoViewIfNeeded(); assert.ok(await l.isVisible(), id); await assertNotClipped(l, id); }
      for (const label of Object.values(ALL)) {
        const b = page.getByRole('button', { name: label, exact: true }); assert.equal(await b.count(), 1, label); await b.scrollIntoViewIfNeeded();
        const v = await b.evaluate(el => { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, vw: innerWidth, vh: innerHeight, h: r.height, sw: el.scrollWidth, cw: el.clientWidth, sh: el.scrollHeight, ch: el.clientHeight, text: (el.getAttribute('aria-label') || el.innerText || '').replace(/\s+/g, ' ').trim() }; });
        assert.equal(v.text, label, `label ${label}`); assert.ok(v.h >= 48, `height ${label}`); assert.ok(v.l >= -1 && v.r <= v.vw + 1 && v.t >= -1 && v.b <= v.vh + 1, `${label} not visible ${JSON.stringify(v)}`); assert.ok((v.cw === 0 || v.sw <= v.cw + 1) && (v.ch === 0 || v.sh <= v.ch + 1), `${label} clipped ${JSON.stringify(v)}`);
      }
      console.log(JSON.stringify({ case: '320-scale2', overflow, bouquet, labels: Object.values(ALL), ...m })); clean();
    });
  } finally {
    await browser?.close();
    if (server) await new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
    await rm(tempDir, { recursive: true, force: true });
  }
});
