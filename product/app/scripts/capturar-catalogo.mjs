// Capturas de P-54 (lote 5, #413): Catálogo · Ramos e Insumos sobre el sistema base, con datos ficticios del fixture
// `catalog-tabs`. Cuatro estados (ramos con datos, la hoja «Archivados», Insumos con lo no disponible a la vista y la hoja
// «Editar insumo» con el aviso de cuántos ramos cambian) en Día 100 %, Día 200 % y Noche 100 %: 12 tomas en
// `docs/residencia/ux/propuestas/lote5/p54-<estado>-<dia|noche>[-200].png`, más `p54-revision.json` con las cajas fuera
// de pantalla, las zonas táctiles de menos de 48 px y las palabras partidas de cada toma.
// Uso, desde product/app y sin otra compilación de Metro a la vez (comparten caché):
//   MACA_PLAYWRIGHT_MODULE=…/playwright/index.mjs node scripts/capturar-catalogo.mjs [carpeta]
import { cp, mkdir, mkdtemp, writeFile } from 'node:fs/promises';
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
const out = resolve(process.argv[2] ?? join(root, 'docs/residencia/ux/propuestas/lote5'));
const demoDir = join(root, 'docs/residencia/landing-archivo/assets/fotos');
const demoFiles = ['demo-rosas-pastel.webp', 'demo-girasoles.webp', 'demo-tulipanes.webp', 'demo-blanco-hortensia.webp', 'demo-silvestres.webp', 'demo-rosas-rojas.webp'];

/** Cajas fuera de los 360 px y controles de menos de 48 px, sin contar lo que está detrás de una hoja o en el lado inerte. */
async function boxProblems(page) {
  return page.evaluate(() => {
    const found = [];
    const hidden = (el) => el.closest('[aria-hidden="true"]') || el.closest('[inert]') || Number(getComputedStyle(el).opacity) === 0;
    for (const el of document.body.querySelectorAll('*')) {
      if (hidden(el) || el.getClientRects().length === 0) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const name = el.getAttribute('aria-label') || (el.textContent || '').trim().slice(0, 30) || el.tagName.toLowerCase();
      const slides = (() => { for (let up = el.parentElement; up; up = up.parentElement) { const o = getComputedStyle(up).overflowX; if (o === 'auto' || o === 'scroll') return true; } return false; })();
      if (!slides && (rect.right > innerWidth + 1 || rect.left < -1)) found.push(`${name} (se sale de la pantalla)`);
      const role = el.getAttribute('role');
      const control = role === 'button' || role === 'radio' || role === 'switch' || role === 'tab' || el.tagName === 'BUTTON' || el.tagName === 'INPUT';
      // Un control que el desplazamiento corta en el borde de su lista no es un control pequeño.
      const clipped = rect.top < 0 || rect.bottom > innerHeight;
      if (control && !clipped && !el.closest('[aria-disabled="true"]') && (rect.width < 47.5 || rect.height < 47.5)) {
        found.push(`${name} (zona táctil ${Math.round(rect.width)} × ${Math.round(rect.height)})`);
      }
    }
    return [...new Set(found)];
  });
}

const button = (page, name) => page.getByRole('button', { name, exact: true });
const visible = (page, name) => page.getByText(name, { exact: true }).filter({ visible: true }).first();

/** Lleva la lista de un lado al final, donde viven «Archivados (N)» o el interruptor y «Cargar desde Excel». */
async function toEnd(page, side) {
  await page.evaluate((id) => {
    const panel = document.querySelector(`[data-testid="${id}"]`);
    const scroller = panel && [...panel.querySelectorAll('div')].find((el) => el.scrollHeight > el.clientHeight + 20);
    if (scroller) { scroller.scrollTop = scroller.scrollHeight; scroller.dispatchEvent(new Event('scroll', { bubbles: true })); }
  }, `catalog-panel-${side}`);
  await page.waitForTimeout(300);
}

const STATES = {
  'ramos-datos': async (page) => {
    await visible(page, 'Rosas pastel').waitFor();
  },
  archivados: async (page) => {
    await toEnd(page, 'ramos');
    await button(page, 'Archivados (2)').click();
    await button(page, 'Restaurar Lirios de otoño').waitFor();
  },
  'insumos-no-disponibles': async (page) => {
    await page.getByRole('tab', { name: 'Insumos', exact: true }).click();
    await visible(page, 'Rosa pastel').waitFor();
    await toEnd(page, 'insumos');
    await page.getByRole('switch', { name: 'Mostrar lo que no está disponible', exact: true }).click();
    const unavailable = visible(page, 'Papel mate');
    await unavailable.waitFor();
    await unavailable.scrollIntoViewIfNeeded();
  },
  'editar-insumo': async (page) => {
    await page.getByRole('tab', { name: 'Insumos', exact: true }).click();
    await page.getByRole('button', { name: /^Rosa pastel,/ }).click();
    const price = page.getByRole('textbox', { name: 'Precio del paquete', exact: true });
    await price.fill('300');
    await page.getByText(/^Cambiar el precio ajusta \d+ ramos? del catálogo\.$/).waitFor();
  },
};

/** Estados que pidió Fable en su veredicto del #414: solo en Día al 100 %, para gastar poco. */
const EXTRA = {
  'archivar-deshacer': async (page) => {
    await page.getByRole('button', { name: /^Rosas pastel/ }).first().click();
    await page.getByRole('button', { name: 'Ofrecer o borrar el ramo', exact: true }).click();
    await page.getByText('Dejar de ofrecerlo en Cotizar', { exact: true }).click();
    await page.getByText('Deshacer', { exact: true }).filter({ visible: true }).first().waitFor();
  },
  'ramos-final': async (page) => {
    await toEnd(page, 'ramos');
    await button(page, 'Archivados (2)').waitFor();
  },
  'insumos-final': async (page) => {
    await page.getByRole('tab', { name: 'Insumos', exact: true }).click();
    await visible(page, 'Rosa pastel').waitFor();
    await toEnd(page, 'insumos');
    await visible(page, 'Cargar desde Excel').waitFor();
  },
  'sin-resultados': async (page) => {
    await page.getByLabel('Buscar ramo, flor o insumo', { exact: true }).fill('Girasol azul');
    await page.getByText(/^Ningún ramo del catálogo coincide/).waitFor();
  },
  'nuevo-insumo': async (page) => {
    await page.getByRole('tab', { name: 'Insumos', exact: true }).click();
    await page.getByRole('button', { name: 'Agregar flor o insumo', exact: true }).click();
    await page.getByRole('textbox', { name: 'Nombre del insumo', exact: true }).waitFor();
  },
  vacio: async (page) => {
    await page.getByText('Entrar con mi cuenta', { exact: true }).waitFor();
  },
};

const report = [];
let failed = false;
await mkdir(out, { recursive: true });
process.env.EXPO_PUBLIC_VITRINA = '1';
const web = process.env.MACA_CATALOG_WEB ? resolve(process.env.MACA_CATALOG_WEB) : await buildRouteFixture(await mkdtemp(join(tmpdir(), 'maca-catalogo-p54-')), {
  fixture: 'catalog-tabs', wrapper: 'CatalogFixture', clear: true,
  customize: async (project) => { for (const file of demoFiles) await cp(join(demoDir, file), join(project, 'public', file)); },
});
const server = await serveRouteFixture(web);
const url = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ executablePath: edge, headless: true });
try {
  const runs = [...[['dia', 100], ['dia', 200], ['noche', 100]].flatMap(([scheme, size]) => Object.entries(STATES).map(([state, act]) => [scheme, size, state, act])),
    ...Object.entries(EXTRA).map(([state, act]) => ['dia', 100, state, act])];
  // MACA_SOLO=estado1,estado2 repite solo esos estados.
  const only = process.env.MACA_SOLO?.split(',');
  for (const [scheme, size, state, act] of runs.filter(([, , state]) => !only || only.includes(state))) {
    {
      const context = await browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
      await scaleEveryText(context);
      const page = await context.newPage();
      page.setDefaultTimeout(15_000);
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
      await page.route(/^https?:/, (route) => route.request().url().startsWith(`${url}/`) ? route.continue() : route.abort());
      const query = new URLSearchParams();
      if (scheme === 'noche') query.set('tema', 'noche');
      if (state === 'vacio') query.set('vacio', '1');
      await page.goto(url + '/' + (query.size ? '?' + query : ''));
      await page.getByRole('tab', { name: 'Catálogo', exact: true }).click();
      await page.getByRole('heading', { name: 'Catálogo', exact: true }).waitFor();
      if (size !== 100) await setTextSize(page, size);
      await act(page);
      await page.waitForTimeout(500);
      await page.evaluate(() => document.fonts.ready.then(() => document.fonts.status));
      const name = `p54-${state}-${scheme}${size === 100 ? '' : '-200'}`;
      await page.screenshot({ path: join(out, name + '.png') });
      const problems = [...await boxProblems(page), ...await brokenWords(page, 'body', { slides: true })];
      report.push({ name, problems, errors });
      if (problems.length || errors.length) failed = true;
      console.log(`${problems.length || errors.length ? 'WARN' : 'PASS'} ${name}${problems.length ? ' · ' + problems.join('; ') : ''}${errors.length ? ' · errores: ' + errors.join('; ') : ''}`);
      await context.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
await writeFile(join(out, 'p54-revision.json'), JSON.stringify(report, null, 2) + '\n');
console.log(failed ? 'Hay hallazgos: revisa p54-revision.json' : 'Sin hallazgos.');
if (failed) process.exitCode = 1;
