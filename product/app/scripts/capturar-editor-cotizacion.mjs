// Lote 4 · P-50: captura el editor de cotización en Edge a 360 × 800, en Día y en Noche, al 100 % y al 200 % de texto,
// en los tres estados de la especificación (mediano, con temporada y mostrador) y con la hoja «Nombre y clienta» y el
// aviso «Quitaste …». Revisa que nada salga de la pantalla, que ningún control mida menos de 48 y que ninguna palabra se
// parta. Datos ficticios de la fixture quote-editor; no cambia código de producto.
// Uso: node scripts/capturar-editor-cotizacion.mjs [carpeta-de-salida]
//   MACA_PLAYWRIGHT_MODULE  Playwright sin node_modules (ruta a index.mjs)
//   MACA_EDGE_BINARY        Edge (por omisión, el de Program Files (x86))
//   MACA_EDITOR_WEB         exportación web de la fixture ya hecha con EXPO_PUBLIC_VITRINA=1, para no volver a compilar
// El editor queda en Día hasta el lote 7; Noche se captura con `?tema=noche`, que solo existe en una exportación de QA
// (qaScheme). Por eso este script compila con EXPO_PUBLIC_VITRINA=1.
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

/** Cajas fuera de los 360 px y controles de menos de 48 (lo apagado a propósito no cuenta). */
async function boxProblems(page) {
  return page.evaluate(() => {
    const found = [];
    const hidden = (el) => el.closest('[aria-hidden="true"]') || Number(getComputedStyle(el).opacity) === 0;
    for (const el of document.body.querySelectorAll('*')) {
      if (hidden(el) || el.getClientRects().length === 0) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const name = el.getAttribute('aria-label') || (el.textContent || '').trim().slice(0, 30) || el.tagName.toLowerCase();
      if (rect.right > innerWidth + 1 || rect.left < -1) found.push(`${name} (se sale de la pantalla)`);
      const role = el.getAttribute('role');
      const control = role === 'button' || role === 'radio' || role === 'switch' || el.tagName === 'BUTTON' || el.tagName === 'INPUT';
      if (control && !el.closest('[aria-disabled="true"]') && (rect.width < 47.5 || rect.height < 47.5)) {
        found.push(`${name} (zona táctil ${Math.round(rect.width)} × ${Math.round(rect.height)})`);
      }
    }
    // Texto tapado por un control de su misma pieza (Edge al 200 %: el selector se montaba sobre el subtotal). Solo dentro de
    // cada renglón de receta, la identidad y la banda: lo que pasa bajo el pie fijo o bajo una hoja abierta no cuenta.
    for (const piece of document.querySelectorAll('[data-testid="renglon-receta"],[data-testid="identidad"],[data-testid="barra-mostrador"]')) {
    const controls = [...piece.querySelectorAll('[role="button"],[role="radio"],[role="switch"],input')]
      .filter((el) => !hidden(el) && el.getClientRects().length);
    for (const el of piece.querySelectorAll('*')) {
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!own || hidden(el) || el.getClientRects().length === 0 || el.closest('[role="alert"],[aria-live="polite"]')) continue;
      const a = el.getBoundingClientRect();
      for (const control of controls) {
        if (control.contains(el) || el.contains(control)) continue;
        const b = control.getBoundingClientRect();
        const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (x > 2 && y > 2) found.push(`«${el.textContent.trim().slice(0, 30)}» (tapado por ${control.getAttribute('aria-label') || control.tagName.toLowerCase()})`);
      }
    }
    }
    return [...new Set(found)];
  });
}

const STATES = {
  mediano: async (page) => {
    await page.getByRole('radio', { name: 'Mediano', exact: true }).click();
    await page.getByRole('radio', { name: 'Mediano', exact: true, checked: true }).waitFor();
  },
  'con-temporada': async (page) => {
    const season = page.getByRole('switch', { name: 'Precios de temporada' });
    await season.click();
    await page.getByRole('switch', { name: 'Precios de temporada', checked: true }).waitFor();
  },
  mostrador: async (page) => {
    await page.getByRole('switch', { name: /^Mostrador/ }).click();
    await page.getByText('Vista de mostrador · costo y ganancia ocultos').waitFor();
  },
  // Revisión de QA del PR A: en mostrador la hoja de insumos no enseña costos (M1) y un precio rebajado pide el motivo
  // ahí mismo, sin quedarse callado (M2).
  'mostrador-agregar': async (page) => {
    await page.getByRole('switch', { name: /^Mostrador/ }).click();
    await page.getByText('Vista de mostrador · costo y ganancia ocultos').waitFor();
    await page.getByRole('button', { name: 'Agregar flor o insumo' }).click();
    await page.getByPlaceholder('Buscar flor o insumo').waitFor();
  },
  'mostrador-rebajado': async (page) => {
    await page.getByRole('switch', { name: /^Mostrador/ }).click();
    await page.getByText('Vista de mostrador · costo y ganancia ocultos').waitFor();
    await page.getByLabel('Precio de la cotización, en pesos').fill('100');
    await page.getByRole('button', { name: 'Ver para enviar' }).click();
    await page.getByText('Elige un motivo para continuar.').waitFor();
  },
  // Fable (visto bueno del lote 4): el motivo del precio fuera de mostrador, con el costo y la ganancia a la vista.
  rebajado: async (page) => {
    await page.getByLabel('Precio de la cotización, en pesos').fill('100');
    await page.getByRole('button', { name: 'Ver para enviar' }).click();
    await page.getByText('Elige un motivo para continuar.').waitFor();
    await page.getByText('Elige un motivo para continuar.').scrollIntoViewIfNeeded();
  },
  'nombre-y-clienta': async (page) => {
    await page.getByTestId('identidad').click();
    await page.getByRole('dialog').or(page.getByText('Nombre y clienta')).first().waitFor();
  },
  quitaste: async (page) => {
    await page.getByRole('button', { name: /^Quitar uno, Listón de satén/ }).click();
    await page.getByText(/^Quitaste /).first().waitFor();
  },
};

const report = [];
let failed = false;
await mkdir(out, { recursive: true });
process.env.EXPO_PUBLIC_VITRINA = '1';
const web = process.env.MACA_EDITOR_WEB ? resolve(process.env.MACA_EDITOR_WEB) : await buildRouteFixture(await mkdtemp(join(tmpdir(), 'maca-editor-p50-')), {
  fixture: 'quote-editor', wrapper: 'QuoteEditorFixture', photo,
});
const server = await serveRouteFixture(web);
const url = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ executablePath: edge, headless: true });
try {
  for (const scheme of ['dia', 'noche']) {
    for (const size of [100, 200]) {
      for (const [state, act] of Object.entries(STATES)) {
        const context = await browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
        await scaleEveryText(context);
        const page = await context.newPage();
        page.setDefaultTimeout(15_000);
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
        await page.goto(url + (scheme === 'noche' ? '/?tema=noche' : '/'));
        await page.getByRole('button', { name: /^Desde un ramo/ }).click();
        await page.getByRole('button', { name: /Ramo de rosas de muestra/ }).click();
        await page.getByRole('heading', { name: 'Ajustar la cotización' }).waitFor();
        if (size !== 100) await setTextSize(page, size);
        await act(page);
        await page.waitForTimeout(400);
        const name = `p50-${state}-${scheme}${size === 100 ? '' : '-200'}`;
        await page.screenshot({ path: join(out, name + '.png') });
        const problems = [...await boxProblems(page), ...await brokenWords(page)];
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
await writeFile(join(out, 'p50-revision.json'), JSON.stringify(report, null, 2) + '\n');
console.log(failed ? 'Hay hallazgos: revisa p50-revision.json' : 'Sin hallazgos.');
