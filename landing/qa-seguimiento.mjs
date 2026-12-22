// QA de la entrada de seguimiento desde la landing (#655).
//   node landing/qa-seguimiento.mjs
// Con navegador real (opcional pero usado en la evidencia de #655):
//   MACA_FOLIO_QA_WEB=<web construida por build-folio-qa.mjs> MACA_PLAYWRIGHT_MODULE=<playwright/index.mjs> node landing/qa-seguimiento.mjs
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { onRequest } from './functions/seguimiento.js';

const root = import.meta.dirname;
const worker = 'https://taller.test';
const requestFor = (url, method = 'GET') => new Request(url, { method });
const nextFallback = () => new Response('fallback', { status: 200 });

const index = await readFile(path.join(root, 'index.html'), 'utf8');
const landings = await readFile(path.join(root, 'landings-vistas.js'), 'utf8');
const fallback = await readFile(path.join(root, 'seguimiento.html'), 'utf8');
assert.equal((index.match(/href="\/seguimiento"/g) || []).length, 2, 'index.html debe tener dos enlaces /seguimiento');
assert.equal((landings.match(/href="\/seguimiento"/g) || []).length, 2, 'landings-vistas.js debe tener dos enlaces /seguimiento');
assert.equal(index.includes('/seguimiento.html'), false);
assert.equal(landings.includes('/seguimiento.html'), false);
assert.equal(fallback.includes('necesitas el folio y el enlace de acceso que te envió el taller'), true);
assert.equal(fallback.includes('Volver a Cómo pedir'), true);
assert.equal(fallback.includes('Escribir por WhatsApp'), true);
assert.equal(fallback.includes('Pronto podrás consultar'), false);
assert.equal(/http-equiv\s*=\s*["']?refresh/i.test(fallback), false);
assert.equal(/<script\b/i.test(fallback), false);

const redirect = await onRequest({ request: requestFor('https://landing.test/seguimiento?token=no'), env: { PAGINA_API: worker }, next: nextFallback });
assert.equal(redirect.status, 302);
assert.equal(redirect.headers.get('location'), `${worker}/seguimiento`);
assert.equal(redirect.headers.get('location').includes('?'), false);
assert.equal(redirect.headers.get('cache-control'), 'no-store');
assert.equal(redirect.headers.get('referrer-policy'), 'no-referrer');
assert.equal((await onRequest({ request: requestFor('https://landing.test/seguimiento', 'HEAD'), env: { PAGINA_API: worker }, next: nextFallback })).status, 302);
assert.equal((await onRequest({ request: requestFor('https://landing.test/seguimiento', 'POST'), env: { PAGINA_API: worker }, next: nextFallback })).status, 405);
let nextCalled = false;
const absent = await onRequest({
  request: requestFor('https://landing.test/seguimiento'),
  env: {},
  next: () => { nextCalled = true; return new Response('fallback', { status: 200 }); },
});
assert.equal(nextCalled, true);
assert.equal(absent.status, 200);
let invalidNext = false;
await onRequest({ request: requestFor('https://landing.test/seguimiento'), env: { PAGINA_API: 'http://inseguro.test' }, next: () => { invalidNext = true; return new Response('fallback'); } });
assert.equal(invalidNext, true);
const local = await onRequest({ request: requestFor('http://landing.test/seguimiento'), env: { PAGINA_API: 'http://127.0.0.1:4321/' }, next: nextFallback });
assert.equal(local.status, 302);
assert.equal(local.headers.get('location'), 'http://127.0.0.1:4321/seguimiento');
console.log('PASS entrada landing: enlaces /seguimiento, función de redirección, sin query y aviso accesible de respaldo.');

const web = process.env.MACA_FOLIO_QA_WEB;
const playwrightModule = process.env.MACA_PLAYWRIGHT_MODULE;
if (!web || !playwrightModule) {
  console.log('SKIP navegación en navegador: falta MACA_FOLIO_QA_WEB o MACA_PLAYWRIGHT_MODULE.');
  process.exit(0);
}

const { chromium } = await import(pathToFileURL(path.resolve(playwrightModule)).href);
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.ico': 'image/x-icon' };
async function fileResponse(base, relative) {
  const file = path.resolve(base, '.' + relative);
  if (!file.startsWith(base + path.sep) && file !== base) return new Response('', { status: 403 });
  try {
    const info = await stat(file);
    if (!info.isFile()) return null;
    return new Response(await readFile(file), { status: 200, headers: { 'content-type': tipos[path.extname(file)] || 'application/octet-stream' } });
  } catch {
    return null;
  }
}

const workerServer = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (req.method === 'POST' && url.pathname === '/api/v1/public/track') {
    req.resume();
    await new Promise((done) => req.on('end', done));
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
    res.end(JSON.stringify({
      brand: 'MACA D\'tallitos florales', folio: 'D3-0142', description: 'Ramo ficticio de rosas', stage: 'En preparación',
      steps: [{ label: 'Aceptada · Falta apartar', status: 'hecho' }, { label: 'Apartado', status: 'hecho' }, { label: 'En preparación', status: 'ahora' }, { label: 'Listo', status: 'pendiente' }, { label: 'En camino', status: 'pendiente' }, { label: 'Entregado', status: 'pendiente' }],
      modality: 'Envío', date: '2026-12-20', shift: 'Mañana', photo: false,
    }));
    return;
  }
  if (url.pathname.startsWith('/api/')) {
    res.writeHead(404, { 'content-type': 'application/json' }).end('{"error":"not_found"}');
    return;
  }
  const relative = url.pathname === '/seguimiento' || url.pathname === '/seguimiento/' || url.pathname === '/' ? '/index.html' : url.pathname;
  const response = await fileResponse(path.resolve(web), relative);
  if (!response) { res.writeHead(404).end(); return; }
  res.writeHead(response.status, Object.fromEntries(response.headers)).end(Buffer.from(await response.arrayBuffer()));
});
const landingServer = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (url.pathname === '/seguimiento') {
    const origin = `http://127.0.0.1:${workerServer.address().port}`;
    const response = await onRequest({
      request: new Request(`http://127.0.0.1:${landingServer.address().port}${url.pathname}`, { method: req.method }),
      env: { PAGINA_API: origin },
      next: async () => (await fileResponse(path.resolve(root), '/seguimiento.html')) ?? new Response('', { status: 404 }),
    });
    const headers = Object.fromEntries(response.headers);
    res.writeHead(response.status, headers).end(response.body ? Buffer.from(await response.arrayBuffer()) : undefined);
    return;
  }
  const relative = url.pathname === '/' ? '/index.html' : url.pathname;
  const response = await fileResponse(path.resolve(root), relative);
  if (!response) { res.writeHead(404).end(); return; }
  res.writeHead(response.status, Object.fromEntries(response.headers)).end(Buffer.from(await response.arrayBuffer()));
});
await new Promise((done) => workerServer.listen(0, '127.0.0.1', done));
await new Promise((done) => landingServer.listen(0, '127.0.0.1', done));
const workerOrigin = `http://127.0.0.1:${workerServer.address().port}`;
const landingOrigin = `http://127.0.0.1:${landingServer.address().port}`;
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const navigateFromLanding = async (chooseLink) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    const page = await context.newPage();
    page.setDefaultTimeout(25000);
    const requests = [];
    page.on('request', (request) => requests.push({ url: request.url(), method: request.method(), headers: request.headers() }));
    await context.route('**/*', (route) => route.request().url().startsWith(landingOrigin) || route.request().url().startsWith(workerOrigin) ? route.continue() : route.abort());
    await page.goto(`${landingOrigin}/?ambiente=dia`, { waitUntil: 'domcontentloaded' });
    await chooseLink(page);
    await page.getByTestId('track-access-note').waitFor();
    assert.equal(new URL(page.url()).origin, workerOrigin);
    assert.equal(new URL(page.url()).pathname, '/seguimiento');
    assert.equal(new URL(page.url()).search, '');
    assert.equal(new URL(page.url()).hash, '');
    const api = requests.filter((entry) => entry.url.includes('/api/v1/'));
    assert.deepEqual(api, []);
    assert.equal(requests.some((entry) => (entry.headers.authorization ?? '').length > 0), false);
    const pageState = await page.evaluate(() => ({
      cookie: document.cookie,
      trackMap: sessionStorage.getItem('maca-track-access-v118'),
      text: document.querySelector('[data-testid="track-access-note"]')?.textContent ?? '',
    }));
    assert.equal(pageState.cookie.includes('token'), false);
    assert.equal(pageState.trackMap, null);
    assert.match(pageState.text, /necesitas el folio y el enlace de acceso que te envió el taller/i);
    assert.equal(await page.getByTestId('track-folio').count(), 1);
    await page.getByTestId('track-folio').fill('D3-0999');
    await page.getByTestId('track-submit').click();
    await page.getByTestId('track-message').waitFor();
    assert.match(await page.getByTestId('track-message').textContent(), /abre el enlace de acceso que te envió el taller/);
    await page.waitForTimeout(150);
    assert.equal(api.length, 0, 'sin código no debe haber POST de consulta');
    const cookies = await context.cookies();
    assert.deepEqual(cookies, []);
    await context.close();
  };

  // Enlace 1: pie de la landing.
  await navigateFromLanding(async (page) => {
    const link = page.locator('a.r3-footer-seguimiento');
    await link.waitFor();
    assert.equal(await link.getAttribute('href'), '/seguimiento');
    await link.click();
  });
  // Enlace 2: Cómo pedir (landing.js lo pinta al abrir la vista).
  await navigateFromLanding(async (page) => {
    await page.locator('[data-switch-view="como-pedir"]:visible').first().click();
    const link = page.locator('#view-como-pedir.active .r3-seguimiento a, #view-como-pedir .r3-seguimiento a').first();
    await link.waitFor({ state: 'visible' });
    assert.equal(await link.getAttribute('href'), '/seguimiento');
    await link.click();
  });
  console.log('PASS navegación landing: dos enlaces llegan al /seguimiento del Worker sin sesión, sin query y sin request de API antes del código.');

  // Enlace compartido directo al Worker: sin pasar por la landing ni pedir pasos extra.
  const sharedContext = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  const sharedPage = await sharedContext.newPage();
  const code = 'B2C3D4F5G6';
  const sharedRequests = [];
  sharedPage.on('request', (request) => sharedRequests.push({ url: request.url(), method: request.method(), body: request.postData() ?? '' }));
  await sharedPage.goto(`${workerOrigin}/seguimiento#acceso=${code}&folio=D3-0142`, { waitUntil: 'load' });
  await sharedPage.getByTestId('track-card').waitFor();
  assert.equal(await sharedPage.getByTestId('track-stage').textContent(), 'En preparación');
  assert.equal(await sharedPage.getByTestId('track-access-note').count(), 0);
  assert.equal(await sharedPage.evaluate(() => location.hash), '#folio=D3-0142');
  assert.equal(sharedPage.url().includes(code), false);
  assert.equal(sharedRequests.some((entry) => entry.url.includes(code) || entry.url.includes('acceso')), false);
  assert.equal(sharedRequests.filter((entry) => entry.method === 'POST' && entry.url.endsWith('/api/v1/public/track')).length, 1);
  console.log('PASS enlace compartido directo al Worker: un solo POST con el contrato de código y sin pasos extra.');
  await sharedContext.close();
} finally {
  await browser.close().catch(() => undefined);
  landingServer.closeAllConnections?.();
  workerServer.closeAllConnections?.();
  landingServer.close();
  workerServer.close();
}
process.exit(0);
