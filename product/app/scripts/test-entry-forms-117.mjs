import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const MEDIA_DIR = process.env.MACA_WELCOME_MEDIA_DIR || '';
const CAPTURE_DIR = process.env.MACA_ENTRY_CAPTURE_DIR || '';
const EMAIL = 'persona@example.test';
const KEY = 'clave-de-prueba-117';
const waitReady = async (page, form = false) => {
  await page.getByTestId('welcome-heading').waitFor();
  await page.waitForFunction(async form => {
    const [j4, j6, c4] = await Promise.all([
      document.fonts.load('400 16px Jakarta400'),
      document.fonts.load('600 16px Jakarta600'),
      document.fonts.load('400 16px Caslon400'),
    ]);
    await document.fonts.ready;
    if (!j4.length || !j6.length || !c4.length) throw new Error('fonts not loaded');
    const h = document.querySelector('[data-testid=welcome-heading]');
    const ref = document.querySelector(form ? '[data-testid=entry-email]' : '[data-testid=welcome-body]');
    if (!h || !ref) return false;
    if (!getComputedStyle(h).fontFamily.includes('Caslon400') || !getComputedStyle(ref).fontFamily.includes('Jakarta400')) return false;
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    return true;
  }, form);
};
const actions = page => page.evaluate(() => document.body.dataset.actions || '');
const field = (page, name) => page.getByLabel(name, { exact: true });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const ctl = (page, name) => button(page, name).or(page.getByRole('link', { name, exact: true }));
const openLogin = async page => { await ctl(page, 'Iniciar sesión').click(); await field(page, 'Correo de prueba').waitFor(); await waitReady(page, true); };
const openCreate = async page => { await ctl(page, 'Crear cuenta').click(); await field(page, 'Repite la clave').waitFor(); await waitReady(page, true); };
const openForgot = async page => { await openLogin(page); await ctl(page, 'Olvidé mi clave').click(); await page.getByRole('heading', { name: 'Recuperar acceso', exact: true }).waitFor(); await waitReady(page, true); };
const fillLogin = async page => { await field(page, 'Correo de prueba').fill(EMAIL); await field(page, 'Clave de prueba').fill(KEY); };
const alertWith = async (page, text, exact = false) => {
  const a = page.getByRole('alert').filter({ hasText: text }).first();
  await a.waitFor();
  if (exact) assert.equal((await a.innerText()).replace(/\s+/g, ' ').trim(), text);
  return a;
};
const visibleAlerts = page => page.evaluate(() => [...document.querySelectorAll('[role=alert]')].map(el => {
  const r = el.getBoundingClientRect(), s = getComputedStyle(el);
  return el.innerText.trim() && r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0 ? el.innerText.replace(/\s+/g, ' ').trim() : '';
}).filter(Boolean));
const waitNoAlert = page => page.waitForFunction(() => ![...document.querySelectorAll('[role=alert]')].some(el => {
  const r = el.getBoundingClientRect(), s = getComputedStyle(el);
  return el.innerText.trim() && r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0;
}));
const shot = async (page, name, fullPage = false) => { if (CAPTURE_DIR) await page.screenshot({ path: join(CAPTURE_DIR, name), fullPage }); };

test('EntryForms117', { timeout: 240_000 }, async t => {
  const tempDir = await mkdtemp(join(tmpdir(), 'maca-e117-'));
  let browser, server;
  try {
    const pw = process.env.MACA_PLAYWRIGHT_MODULE; assert.ok(pw, 'MACA_PLAYWRIGHT_MODULE is required');
    const { chromium } = await import(pathToFileURL(pw).href);
    const web = await buildRouteFixture(tempDir, { fixture: 'EntryForms117Fixture', wrapper: 'EntryForms117Fixture' });
    server = await serveRouteFixture(web); browser = await chromium.launch({ channel: 'msedge', headless: true });
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    const base = `http://127.0.0.1:${server.address().port}`, origin = new URL(base).origin;
    const unexpected = [], errors = [], pageErrors = [];
    const reset = () => { unexpected.length = 0; errors.length = 0; pageErrors.length = 0; };
    const clean = () => { assert.deepEqual(pageErrors, [], 'page errors'); assert.deepEqual(unexpected, [], 'unexpected requests'); assert.deepEqual(errors, [], 'console errors'); };
    if (CAPTURE_DIR) await mkdir(CAPTURE_DIR, { recursive: true });
    page.on('pageerror', e => pageErrors.push(e.message));
    page.on('console', msg => { if (msg.type() === 'error' || msg.type() === 'warning') errors.push(msg.text()); });
    await page.route('**/*', async route => {
      const req = route.request(), url = req.url(), u = new URL(url);
      if (u.origin !== origin) { unexpected.push(`${req.method()} ${u.origin}${u.pathname}`); await route.abort('blockedbyclient'); return; }
      if (u.pathname === '/favicon.ico') { await route.fulfill({ status: 204, body: '' }); return; }
      if (MEDIA_DIR && (u.pathname === '/photo.webp' || u.pathname === '/flower.svg')) {
        const name = basename(u.pathname), body = await readFile(join(MEDIA_DIR, name));
        await route.fulfill({ status: 200, headers: { 'content-type': name.endsWith('.webp') ? 'image/webp' : 'image/svg+xml' }, body });
        return;
      }
      await route.continue();
    });

    await page.setViewportSize({ width: 1280, height: 900 });
    await t.test('login form', async () => {
      reset(); await page.goto(`${base}/`); await waitReady(page);
      await page.getByRole('main').focus();
      let reached = false;
      for (let i = 0; i < 8 && !reached; i++) { await page.keyboard.press('Tab'); reached = await page.evaluate(() => (document.activeElement?.innerText || '').replace(/\s+/g, ' ').trim() === 'Iniciar sesión'); }
      assert.ok(reached, 'Tab reaches Iniciar sesión'); await page.keyboard.press('Enter'); await field(page, 'Correo de prueba').waitFor();
      const email = field(page, 'Correo de prueba'), key = field(page, 'Clave de prueba'); await waitReady(page, true);
      const summary = page.getByText('Ver el catálogo del taller', { exact: true }), details = summary.locator('xpath=ancestor::details[1]');
      assert.equal(await details.evaluate(el => el.open), false); await summary.click();
      assert.equal(await details.evaluate(el => el.open), true); await details.locator(':scope > :not(summary)').first().waitFor({ state: 'visible' });
      await summary.click(); assert.equal(await details.evaluate(el => el.open), false);
      await details.locator(':scope > :not(summary)').first().waitFor({ state: 'hidden' });
      assert.equal(await email.inputValue(), ''); assert.equal(await key.inputValue(), ''); assert.equal(await key.getAttribute('type'), 'password');
      await key.fill('temporal-117'); await ctl(page, 'Mostrar').click(); assert.equal(await key.getAttribute('type'), 'text');
      await ctl(page, 'Ocultar').click(); assert.equal(await key.getAttribute('type'), 'password');
      await ctl(page, 'Volver').click(); await waitReady(page); await openLogin(page);
      assert.equal(await field(page, 'Correo de prueba').inputValue(), ''); assert.equal(await field(page, 'Clave de prueba').inputValue(), ''); assert.equal(await field(page, 'Clave de prueba').getAttribute('type'), 'password');
      await fillLogin(page); await button(page, 'Entrar').click(); await alertWith(page, 'Revisa el correo y la clave de prueba.', true);
      assert.equal(await actions(page), 'login'); assert.equal(await key.getAttribute('aria-invalid'), 'true'); assert.equal(await key.getAttribute('aria-describedby'), 'entry-error'); assert.equal(await key.evaluate(el => document.activeElement === el), true); await field(page, 'Correo de prueba').fill('otra@example.test'); await waitNoAlert(page);
      await button(page, 'Entrar').click(); await alertWith(page, 'Revisa el correo y la clave de prueba.', true); await field(page, 'Clave de prueba').fill('otra-clave-117'); await waitNoAlert(page);
      clean();
    });

    await t.test('create form', async () => {
      reset(); await page.goto(`${base}/`); await waitReady(page); await openCreate(page);
      await button(page, 'Crear cuenta y pedir acceso').click(); await alertWith(page, 'Escribe tu nombre.', true); const invalid = page.locator('input[aria-invalid="true"]'); assert.equal(await invalid.count(), 1); assert.equal(await invalid.getAttribute('aria-describedby'), 'entry-error'); assert.equal(await field(page, 'Nombre').evaluate(el => document.activeElement === el), true); assert.equal(await actions(page), '');
      await field(page, 'Nombre').fill('Persona de Prueba'); await field(page, 'Correo de prueba').fill(EMAIL); await field(page, 'Clave de prueba').fill(KEY); await field(page, 'Repite la clave').fill(`${KEY}-otra`);
      await button(page, 'Crear cuenta y pedir acceso').click(); await alertWith(page, 'Las claves no coinciden.', true); assert.equal(await actions(page), '');
      assert.equal(await field(page, 'Repite la clave').evaluate(el => document.activeElement === el), true);
      await field(page, 'Repite la clave').fill(KEY); await button(page, 'Crear cuenta y pedir acceso').click();
      await page.getByRole('heading', { name: 'Solicitud guardada', exact: true }).waitFor(); await ctl(page, 'Iniciar sesión').waitFor(); assert.equal(await actions(page), 'create'); await ctl(page, 'Seguir sin cuenta').waitFor(); assert.equal(await ctl(page, 'Iniciar sesión').evaluate(async el => { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return document.activeElement === el; }), true);
      assert.equal(await field(page, 'Repite la clave').isVisible(), false);
      await page.goto(`${base}/?restricted=1`); await waitReady(page); await ctl(page, 'Seguir sin cuenta').waitFor({ state: 'hidden' });
      await page.goto(`${base}/`); await waitReady(page); await ctl(page, 'Seguir sin cuenta').waitFor({ state: 'visible' });
      clean();
    });

    await t.test('forgot access', async () => {
      reset(); await page.goto(`${base}/`); await waitReady(page); await openLogin(page);
      await ctl(page, 'Olvidé mi clave').click(); await page.getByRole('heading', { name: 'Recuperar acceso', exact: true }).waitFor(); await waitReady(page, true);
      assert.equal(await field(page, 'Clave de prueba').isVisible(), false); assert.equal(await page.locator('input:visible').count(), 1);
      const email = field(page, 'Correo de prueba'); await email.fill('correo-invalido'); await button(page, 'Ver cómo recuperar').click(); await page.waitForTimeout(100);
      assert.equal(await actions(page), ''); assert.deepEqual(await visibleAlerts(page), ['Escribe un correo válido.']); assert.ok(await page.getByRole('heading', { name: 'Recuperar acceso', exact: true }).isVisible());
      await email.fill(EMAIL); await button(page, 'Ver cómo recuperar').click(); await alertWith(page, 'No se envió ningún mensaje'); assert.equal(await actions(page), 'forgot');
      clean();
    });

    await t.test('delayed and failing login', async () => {
      reset(); await page.goto(`${base}/?delay=1`); await waitReady(page); await openLogin(page); await fillLogin(page);
      const submit = button(page, 'Entrar'); await submit.evaluate(el => { el.click(); el.click(); });
      await alertWith(page, 'Revisa el correo y la clave de prueba.', true); assert.equal(await actions(page), 'login');
      await page.goto(`${base}/?delay=1`); await waitReady(page); await openLogin(page); await fillLogin(page);
      await button(page, 'Entrar').click(); await ctl(page, 'Volver').click(); await waitReady(page); await openCreate(page);
      await page.waitForTimeout(1500); assert.deepEqual(await visibleAlerts(page), []);
      await page.goto(`${base}/?throw=1`); await waitReady(page); await openLogin(page); await fillLogin(page);
      await button(page, 'Entrar').click(); await alertWith(page, 'No pudimos abrir'); clean();
    });

    await t.test('scale 2 at 320', async () => {
      reset(); await page.setViewportSize({ width: 320, height: 800 }); await page.goto(`${base}/?scale=2`); await waitReady(page); await openCreate(page);
      await shot(page, 'scale-create.png');
      const emailHint = page.getByTestId('entry-email-hint');
      const keyHint = page.getByTestId('entry-key-hint');
      assert.equal(await emailHint.innerText(), 'nombre@example.test');
      assert.equal(await keyHint.innerText(), 'Al menos 4 caracteres');
      for (const hint of [emailHint, keyHint]) {
        const metrics = await hint.evaluate((el) => ({
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
          scrollHeight: el.scrollHeight,
          clientHeight: el.clientHeight,
        }));
        assert.ok(metrics.scrollWidth <= metrics.clientWidth + 1);
        assert.ok(metrics.scrollHeight <= metrics.clientHeight + 1);
      }
      await keyHint.scrollIntoViewIfNeeded();
      await shot(page, 'scale-hints.png');
      const layout = await page.evaluate(() => {
        const w = window.innerWidth, sel = '[data-testid=entry-form] input:not([type=hidden]), [data-testid=entry-form] button, [data-testid=entry-form] a, [data-testid=entry-form] summary, [data-testid=entry-form] [role=button]';
        const els = [...document.querySelectorAll(sel)].filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
        const rects = els.map(el => { const r = el.getBoundingClientRect(); return { tag: el.tagName, text: (el.innerText || el.getAttribute('aria-label') || el.name || el.type || '').trim(), x: r.x, y: r.y, width: r.width, height: r.height }; });
        return { w, sw: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth), overflowing: rects.filter(r => r.x < -1 || r.x + r.width > w + 1), small: rects.filter(r => r.width < 47.5 || r.height < 47.5) };
      });
      assert.ok(layout.sw <= layout.w + 1, `horizontal overflow ${layout.sw} > ${layout.w}`); assert.deepEqual(layout.overflowing, []); assert.deepEqual(layout.small, []);
      const back = ctl(page, 'Volver'); await back.scrollIntoViewIfNeeded(); await back.click(); await page.getByTestId('welcome-body').waitFor(); await waitReady(page);
      assert.equal(await ctl(page, 'Crear cuenta').evaluate(async el => { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return document.activeElement === el; }), true);
      await openLogin(page);
      assert.equal(await emailHint.innerText(), 'nombre@example.test');
      assert.equal(await keyHint.innerText(), 'Al menos 4 caracteres');
      assert.ok(await emailHint.evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1));
      assert.ok(await keyHint.evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1));
      await ctl(page, 'Olvidé mi clave').click();
      await waitReady(page, true);
      assert.equal(await emailHint.innerText(), 'nombre@example.test');
      assert.ok(await emailHint.evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1));
      await shot(page, 'scale-forgot.png');
      clean();
    });

    await t.test('visual entry forms', async t => {
      if (!MEDIA_DIR) { t.skip('MACA_WELCOME_MEDIA_DIR is required'); return; }
      reset();
      const viewports = [[320, 800], [360, 800], [1024, 900], [1160, 900]], themes = [['day', ''], ['night', '&night=1']];
      const submits = { login: 'Entrar', create: 'Crear cuenta y pedir acceso', forgot: 'Ver cómo recuperar' }, near = (a, b) => Math.abs(a - b) <= 2;
      for (const [width, height] of viewports) for (const [theme, night] of themes) {
        await page.setViewportSize({ width, height });
        const query = `?media=1${night}`;
        await page.goto(`${base}/${query}`); await waitReady(page);
        const photo = page.getByTestId('welcome-photo');
        await photo.waitFor({ state: 'visible' }); assert.equal(await photo.isVisible(), true);
        for (const mode of ['login', 'create', 'forgot']) {
          await page.goto(`${base}/${query}`); await waitReady(page);
          if (mode === 'login') await openLogin(page); else if (mode === 'create') await openCreate(page); else await openForgot(page);
          if (width >= 1024) { await photo.waitFor({ state: 'visible' }); assert.equal(await photo.isVisible(), true); } else assert.equal(await photo.isVisible(), false);
          const inputHeights = await page.evaluate(() => [...document.querySelectorAll('[data-testid=entry-form] input:not([type=hidden])')].filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden').map(el => el.getBoundingClientRect().height));
          assert.ok(inputHeights.length > 0, `${mode} inputs found`); assert.ok(inputHeights.every(h => h >= 47.5), `${mode} input height < 48`);
          const boxes = { form: await page.getByTestId('entry-form').boundingBox(), heading: await page.getByTestId('welcome-heading').boundingBox(), email: await field(page, 'Correo de prueba').boundingBox(), submit: await button(page, submits[mode]).boundingBox() };
          for (const [k, b] of Object.entries(boxes)) assert.ok(b, `${mode} ${k} box missing`);
          console.log(JSON.stringify({ width, theme, mode, boxes }));
          if (width === 360 && mode === 'login') { assert.ok(near(boxes.heading.y, 164.78), `360 login heading y ${boxes.heading.y}`); assert.ok(near(boxes.email.y, 340.81), `360 login email y ${boxes.email.y}`); assert.ok(near(boxes.submit.y, 628.42), `360 login submit y ${boxes.submit.y}`); }
          if (width === 360 && mode === 'forgot') { assert.ok(near(boxes.email.y, 418.09), `360 forgot email y ${boxes.email.y}`); assert.ok(near(boxes.submit.y, 484.09), `360 forgot submit y ${boxes.submit.y}`); }
          if (width === 1024 && mode === 'login') { assert.ok(near(boxes.form.x, 544), `1024 login form x ${boxes.form.x}`); assert.ok(near(boxes.form.y, 215.09), `1024 login form y ${boxes.form.y}`); assert.ok(near(boxes.form.width, 443), `1024 login form width ${boxes.form.width}`); }
          await page.mouse.move(0,0);
          await page.waitForTimeout(80);
          await shot(page, `${width}-${theme}-${mode}.png`);
        }
      }
      clean();
    });
  } finally {
    await browser?.close();
    if (server) await new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
    await rm(tempDir, { recursive: true, force: true });
  }
});
