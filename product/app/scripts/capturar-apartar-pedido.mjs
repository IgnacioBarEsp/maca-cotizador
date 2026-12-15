// Lote 4 · P-52: captura «Apartar pedido» en Edge a 360 × 800, en Día y en Noche, al 100 % y al 200 % de texto, en los
// estados de la especificación (sin fecha, con anticipo, con envío y sin anticipo). Revisa que nada salga de la pantalla
// (salvo dentro de una fila que se desliza), que ningún control mida menos de 48 y que ninguna palabra se parta. Datos
// ficticios de la fixture quote-editor; no cambia código de producto.
// Uso: node scripts/capturar-apartar-pedido.mjs [carpeta-de-salida]
//   MACA_PLAYWRIGHT_MODULE  Playwright sin node_modules (ruta a index.mjs)
//   MACA_EDGE_BINARY        Edge (por omisión, el de Program Files (x86))
//   MACA_EDITOR_WEB         exportación web de la fixture ya hecha con EXPO_PUBLIC_VITRINA=1, para no volver a compilar
// Apartar queda en Día hasta el lote 7; Noche se captura con `?tema=noche`, que solo existe en una exportación de QA.
// Puerto aleatorio (nunca el 8090).
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { brokenWords, scaleEveryText, setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const app = resolve(import.meta.dirname, '..');
const root = resolve(app, '../..');
const out = resolve(process.argv[2] ?? join(root, 'docs/residencia/ux/propuestas/lote4'));
const photo = resolve(root, 'docs/residencia/landing-archivo/assets/fotos/demo-rosas-rojas.webp');

/** Cajas fuera de los 360 px, controles de menos de 48 y texto tapado por un control dentro de la barra o el documento. */
async function boxProblems(page) {
  return page.evaluate(() => {
    const found = [];
    const hidden = (el) => el.closest('[aria-hidden="true"]') || Number(getComputedStyle(el).opacity) === 0;
    for (const el of document.body.querySelectorAll('*')) {
      if (hidden(el) || el.getClientRects().length === 0) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const name = el.getAttribute('aria-label') || (el.textContent || '').trim().slice(0, 30) || el.tagName.toLowerCase();
      const slides = (() => { for (let up = el.parentElement; up; up = up.parentElement) { const o = getComputedStyle(up).overflowX; if (o === 'auto' || o === 'scroll') return true; } return false; })();
      if (!slides && (rect.right > innerWidth + 1 || rect.left < -1)) found.push(`${name} (se sale de la pantalla)`);
      const role = el.getAttribute('role');
      const control = role === 'button' || el.tagName === 'BUTTON' || el.tagName === 'INPUT';
      if (control && !el.closest('[aria-disabled="true"]') && (rect.width < 47.5 || rect.height < 47.5)) {
        found.push(`${name} (zona táctil ${Math.round(rect.width)} × ${Math.round(rect.height)})`);
      }
    }
    for (const piece of document.querySelectorAll('[data-testid="barra-tarjeta"],[data-testid="resumen-apartar"],[data-testid="cotizacion-aceptada"],[data-testid="pie-de-accion"]')) {
      const controls = [...piece.querySelectorAll('[role="button"],input')].filter((el) => !hidden(el) && el.getClientRects().length);
      for (const el of piece.querySelectorAll('*')) {
        const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        if (!own || hidden(el) || el.getClientRects().length === 0) continue;
        const a = el.getBoundingClientRect();
        for (const control of controls) {
          if (control.contains(el) || el.contains(control)) continue;
          const b = control.getBoundingClientRect();
          const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (x > 2 && y > 2) found.push(`«${el.textContent.trim().slice(0, 30)}» (tapado por ${control.getAttribute('aria-label') || control.tagName.toLowerCase()})`);
        }
      }
      // Dos textos de una misma fila se separan al menos 8 px o bajan de renglón (E13): «⋮» junto al título.
    }
    const title = document.querySelector('[data-testid="barra-tarjeta"] [role="heading"]');
    const menu = document.querySelector('[data-testid="barra-tarjeta"] [aria-label="Acciones de la cotización"]');
    if (title && menu) {
      const a = title.getBoundingClientRect();
      const b = menu.getBoundingClientRect();
      const sameRow = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0;
      if (sameRow && b.left - a.right < 7.5 && a.right <= b.left + 1) {
        // El título se centra en su espacio; lo que cuenta es su texto, no su caja.
        const range = document.createRange();
        range.selectNodeContents(title);
        const text = range.getBoundingClientRect();
        if (b.left - text.right < 7.5) found.push(`«⋮» a ${Math.round(b.left - text.right)} px del título`);
      }
    }
    return [...new Set(found)];
  });
}

const button = (page, name) => page.getByRole('button', { name, exact: true });

/** Del editor a «Apartar pedido»: la tarjeta, «Ya la mandé» en «⋮», «Ya aceptó» y «Apartar pedido» en el pie. */
async function toReserve(page) {
  await button(page, 'Ver para enviar').click();
  await page.getByPlaceholder('Buscar o crear clienta').fill('Lía');
  await page.getByRole('button', { name: /^Lía Ficticia/ }).click();
  await page.getByRole('heading', { name: 'Lista para enviar' }).waitFor();
  await button(page, 'Acciones de la cotización').click();
  await button(page, 'Ya la mandé').click();
  await page.getByRole('heading', { name: 'Por responder' }).waitFor();
  await page.waitForTimeout(800);
  await button(page, 'Ya aceptó').click();
  await page.getByRole('heading', { name: 'Aceptada' }).waitFor();
  await page.waitForTimeout(800);
  await button(page, 'Apartar pedido').click();
  await page.getByRole('heading', { name: 'Apartar pedido' }).waitFor();
}
const pick = (page, name) => page.locator(`[aria-label^="${name}"]`).first().click();

const STATES = {
  'sin-fecha': { act: async () => {} },
  'con-anticipo': { act: async (page) => { await pick(page, 'Mañana'); } },
  envio: { act: async (page) => {
    await pick(page, 'Mañana');
    await pick(page, 'A domicilio');
    await page.getByText('Turno de envío · obligatorio').scrollIntoViewIfNeeded();
  } },
  'sin-anticipo': { act: async (page) => {
    await pick(page, 'Mañana');
    await pick(page, 'Sin anticipo');
    await page.getByText('Motivo para apartar sin anticipo · obligatorio').scrollIntoViewIfNeeded();
  } },
  // Fable: con el motivo escrito el botón queda activo y dice «Apartar sin anticipo».
  'sin-anticipo-motivo': { act: async (page) => {
    await pick(page, 'Mañana');
    await pick(page, 'Sin anticipo');
    await page.getByLabel(/^Motivo para apartar sin anticipo/).fill('Clienta frecuente, paga al recoger');
    await page.getByText(/^Quedará apartado con saldo pendiente/).scrollIntoViewIfNeeded();
  } },
};

const report = [];
const fonts = [];

/** La cifra del pie y la fuente con que el navegador la dibuja de verdad (CDP), para compararla con P-50 (Fable, R3 del #408). */
async function footerFigureFont(page, where) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const marked = await page.evaluate(() => {
    const all = [...document.querySelectorAll('div, span')].filter((n) => n.children.length === 0 && /^\$[\d.,]+$/.test(n.textContent ?? ''));
    const figure = all.filter((n) => n.getBoundingClientRect().top > 600).at(-1);
    if (!figure) return null;
    figure.setAttribute('data-cifra-del-pie', '1');
    const css = getComputedStyle(figure);
    return { text: figure.textContent, family: css.fontFamily, size: css.fontSize, weight: css.fontWeight, color: css.color };
  });
  if (!marked) return { where, error: 'sin cifra en el pie' };
  const { root } = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '[data-cifra-del-pie]' });
  const text = (await cdp.send('DOM.describeNode', { nodeId, depth: 1 })).node.children?.[0];
  const target = text ? (await cdp.send('DOM.pushNodesByBackendIdsToFrontend', { backendNodeIds: [text.backendNodeId] })).nodeIds[0] : nodeId;
  const { fonts: platform } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId: target === 0 ? nodeId : target });
  await cdp.detach();
  return { where, ...marked, platform };
}
let failed = false;
await mkdir(out, { recursive: true });
process.env.EXPO_PUBLIC_VITRINA = '1';
const web = process.env.MACA_EDITOR_WEB ? resolve(process.env.MACA_EDITOR_WEB) : await buildRouteFixture(await mkdtemp(join(tmpdir(), 'maca-apartar-p52-')), {
  fixture: 'quote-editor', wrapper: 'QuoteEditorFixture', photo,
});
const server = await serveRouteFixture(web);
const url = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ executablePath: edge, headless: true });
try {
  for (const scheme of ['dia', 'noche']) {
    for (const size of [100, 200]) {
      for (const [state, { act }] of Object.entries(STATES)) {
        const context = await browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
        await scaleEveryText(context);
        const page = await context.newPage();
        page.setDefaultTimeout(15_000);
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
        const params = new URLSearchParams();
        if (scheme === 'noche') params.set('tema', 'noche');
        await page.goto(url + '/' + (params.size ? '?' + params : ''));
        await page.getByRole('button', { name: /^Desde un ramo/ }).click();
        await page.getByRole('button', { name: /Ramo de rosas de muestra/ }).click();
        await page.getByRole('heading', { name: 'Ajustar la cotización' }).waitFor();
        const probe = state === 'con-anticipo' && size === 100;
        if (probe) fonts.push(await footerFigureFont(page, 'P-51 ' + scheme));
        await toReserve(page);
        if (size !== 100) await setTextSize(page, size);
        await act(page);
        await page.waitForTimeout(500);
        // Fable (R2 del #408): la cifra del pie se captura con las fuentes de la casa ya cargadas.
        await page.evaluate(() => document.fonts.ready.then(() => document.fonts.status));
        const name = `p52-${state}-${scheme}${size === 100 ? '' : '-200'}`;
        await page.screenshot({ path: join(out, name + '.png') });
        if (probe) fonts.push(await footerFigureFont(page, 'P-52 ' + scheme));
        const problems = [...await boxProblems(page), ...await brokenWords(page, 'body', { slides: true })];
        report.push({ name, problems, errors });
        if (problems.length || errors.length) failed = true;
        console.log(`${problems.length || errors.length ? 'WARN' : 'PASS'} ${name}${problems.length ? ' · ' + problems.join('; ') : ''}${errors.length ? ' · errores: ' + errors.join('; ') : ''}`);
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
  server.close();
}
await writeFile(join(out, 'p52-revision.json'), JSON.stringify(report, null, 2) + '\n');
await writeFile(join(out, 'p52-fuente-del-pie.json'), JSON.stringify(fonts, null, 2) + '\n');
for (const f of fonts) console.log('FUENTE', f.where, f.text, f.family, f.size, f.weight, JSON.stringify(f.platform ?? f.error));
console.log(failed ? 'Hay hallazgos: revisa p52-revision.json' : 'Sin hallazgos.');
