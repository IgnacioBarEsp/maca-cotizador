// Lote 2 · captura la vitrina del sistema base en Edge a 360 × 800: cada sección en Día y en Noche, al 100 % y al 200 % de
// texto, y arma la hoja de contactos. Datos ficticios; no cambia código de producto.
// Patrón de capturar-aspecto*.mjs (rama docs/auditoria-aspecto). Uso: node scripts/capturar-vitrina.mjs [carpeta-de-salida]
//   MACA_PLAYWRIGHT_MODULE  Playwright sin node_modules (ruta a index.mjs)
//   MACA_EDGE_BINARY        Edge (por omisión, el de Program Files (x86))
//   MACA_VITRINA_WEB        exportación web ya hecha con EXPO_PUBLIC_VITRINA=1, para no volver a compilar
// Puerto aleatorio (nunca el 8090).
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { brokenWords, scaleEveryText, setTextSize } from './large-text.mjs';
import { serveRouteFixture } from './web-route-fixture.mjs';

const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const app = resolve(import.meta.dirname, '..');
const out = resolve(process.argv[2] ?? join(app, '../../docs/residencia/ux/propuestas/lote2'));

const SECTIONS = ['tokens', 'botones', 'pie', 'campo', 'buscador', 'hoja', 'confirmacion', 'aviso', 'vacio', 'esqueleto', 'pildoras', 'guardado', 'navegacion', 'iconos', 'chips', 'lista', 'importe'];
// Variantes donde la especificación deja margen: cada una se captura con la B en Día al 100 %; la A sale en la serie base.

/**
 * Lo que `brokenWords` no ve: cajas (íconos, botones, campos) que se salen de los 360 px, y texto de un campo que no
 * cabe en él (se recorta dentro). Ignora lo oculto a propósito (`aria-hidden`, opacidad 0).
 */
async function boxProblems(page) {
  return page.evaluate(() => {
    const root = document.querySelector('[data-testid="vitrina"]');
    const outside = [];
    const clipped = [];
    const hidden = (el) => el.closest('[aria-hidden="true"]') || Number(getComputedStyle(el).opacity) === 0;
    for (const el of root.querySelectorAll('*')) {
      if (hidden(el) || el.getClientRects().length === 0) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const name = el.getAttribute('aria-label') || el.getAttribute('placeholder') || (el.textContent || '').trim().slice(0, 30) || el.tagName.toLowerCase();
      if (rect.right > innerWidth + 1 || rect.left < -1) outside.push(`${name} (se sale de la pantalla)`);
      if (el.tagName === 'INPUT') {
        const shown = el.value || el.placeholder;
        if (shown && el.scrollWidth > el.clientWidth + 1) clipped.push(`«${shown}» (recortado dentro del campo)`);
      }
    }
    return { outside: [...new Set(outside)], clipped: [...new Set(clipped)] };
  });
}

const index = [];
const problems = [];
const notes = [];
let folder;
let server;
let browser;
try {
  await mkdir(out, { recursive: true });
  let web = process.env.MACA_VITRINA_WEB && resolve(process.env.MACA_VITRINA_WEB);
  if (!web) {
    folder = await mkdtemp(join(await realpath(tmpdir()), 'maca-vitrina-'));
    web = join(folder, 'web');
    await promisify(execFile)(process.execPath, [join(app, 'node_modules/expo/bin/cli'), 'export', '--clear', '--platform', 'web', '--output-dir', web],
      { cwd: app, windowsHide: true, maxBuffer: 1 << 26, env: { ...process.env, EXPO_NO_TELEMETRY: '1', EXPO_PUBLIC_VITRINA: '1', EXPO_PUBLIC_FIREBASE_API_KEY: 'ficticia' } });
  }
  server = await serveRouteFixture(web);
  const base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ executablePath: edge, headless: true });

  async function capture({ scheme, section, large, extra = '', name }) {
    const context = await browser.newContext({ viewport: { width: 360, height: 800 }, colorScheme: scheme === 'noche' ? 'dark' : 'light',
      reducedMotion: 'reduce', hasTouch: true, isMobile: true });
    await scaleEveryText(context);
    await context.route(/^https?:/, (route) => route.request().url().startsWith(base) ? route.continue() : route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(20_000);
    await page.goto(`${base}?vitrina&controles=0&tema=${scheme}&seccion=${section}${extra ? '&' + extra : ''}`);
    await page.getByTestId('vitrina').waitFor({ timeout: 60_000 });
    if (large) await setTextSize(page, 200);
    await page.waitForTimeout(900);
    const broken = await brokenWords(page, '[data-testid="vitrina"]');
    const boxes = await boxProblems(page);
    const found = [...broken, ...boxes.outside];
    if (found.length) problems.push(`${name}: ${found.slice(0, 6).join(', ')}`);
    if (boxes.clipped.length) notes.push(`${name}: ${boxes.clipped.slice(0, 4).join(', ')}`);
    await page.screenshot({ path: join(out, name + '.png') });
    // La vitrina desplaza por dentro: para ver el resto se alarga la ventana, siempre a 360 de ancho, y se recorta a 360.
    const extraHeight = await page.evaluate(() => {
      const scroller = document.querySelector('[data-testid="vitrina"]');
      return scroller ? Math.max(0, scroller.scrollHeight - scroller.clientHeight) : 0;
    });
    const tall = extraHeight > 4;
    if (tall) {
      const height = 800 + extraHeight;
      await page.setViewportSize({ width: 360, height });
      await page.waitForTimeout(400);
      const more = await brokenWords(page, '[data-testid="vitrina"]');
      const moreBoxes = await boxProblems(page);
      const extra = [...more, ...moreBoxes.outside].filter((line) => !found.includes(line));
      if (extra.length) problems.push(`${name}-completa: ${extra.slice(0, 6).join(', ')}`);
      await page.screenshot({ path: join(out, name + '-completa.png'), clip: { x: 0, y: 0, width: 360, height } });
    }
    await context.close();
    index.push({ name, scheme, section, large, extra, tall });
  }

  for (const section of SECTIONS) {
    for (const scheme of ['dia', 'noche']) {
      for (const large of [false, true]) {
        await capture({ scheme, section, large, name: `${section}-${scheme}${large ? '-200' : ''}` });
      }
    }
  }

  // Hojas abiertas de verdad, con velo: la hoja y la confirmación.
  for (const [section, button, name] of [['hoja', 'Abrir la hoja con velo y resorte', 'hoja-abierta'], ['confirmacion', 'Abrir la confirmación', 'confirmacion-abierta']]) {
    for (const scheme of ['dia', 'noche']) {
      const context = await browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce', hasTouch: true, isMobile: true });
      const page = await context.newPage();
      await page.goto(`${base}?vitrina&controles=0&tema=${scheme}&seccion=${section}`);
      await page.getByTestId('vitrina').waitFor({ timeout: 60_000 });
      await page.getByRole('button', { name: button }).click();
      await page.waitForTimeout(800);
      await page.screenshot({ path: join(out, `${name}-${scheme}.png`) });
      index.push({ name: `${name}-${scheme}`, scheme, section, large: false, extra: 'abierta' });
      await context.close();
    }
  }

  // Hoja de contactos: miniaturas de cada captura con su nombre, en una sola imagen.
  const cards = await Promise.all(index.map(async (item) => {
    const data = (await readFile(join(out, item.name + '.png'))).toString('base64');
    return `<figure><div class="clip"><img src="data:image/png;base64,${data}"></div><figcaption>${item.name}</figcaption></figure>`;
  }));
  const sheet = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await sheet.setContent(`<!doctype html><meta charset="utf-8"><style>
    body{margin:16px;font:13px system-ui;background:#EDE8DF;color:#2E4A63}
    h1{font:600 20px Georgia,serif;margin:0 0 12px}
    main{display:grid;grid-template-columns:repeat(8,1fr);gap:12px}
    figure{margin:0}.clip{height:356px;overflow:hidden;border:1px solid #CFC6B8;background:#fff}
    img{width:100%;display:block}figcaption{padding-top:4px;word-break:break-all}
  </style><h1>Lote 2 · sistema base · vitrina a 360 × 800 (${index.length} capturas)</h1><main>${cards.join('')}</main>`);
  await sheet.screenshot({ path: join(out, 'hoja-de-contactos.png'), fullPage: true });

  const lines = [
    '# Lote 2 · sistema base · capturas de la vitrina',
    '',
    'Edge con Playwright, 360 × 800, «Reducir movimiento» del navegador encendido para que las tomas sean estables. Cada',
    'toma es la primera pantalla; si la sección es más larga, `-completa` la muestra entera a 360 de ancho. El 200 % sigue',
    'el patrón de `large-text.mjs`. Datos ficticios. La hoja de contactos usa la primera pantalla.',
    'Se regeneran con `node scripts/capturar-vitrina.mjs` desde `product/app`.',
    '',
    '- [Hoja de contactos](hoja-de-contactos.png)',
    ...index.map((item) => `- \`${item.name}.png\`${item.tall ? ` y \`${item.name}-completa.png\`` : ''}: ${item.section}, ${item.scheme === 'dia' ? 'Día' : 'Noche'}${item.large ? ', texto al 200 %' : ''}${item.extra ? `, ${item.extra}` : ''}`),
    '',
    '## Palabras partidas o fuera de la pantalla',
    '',
    'Revisa cada palabra (`brokenWords`) y cada caja visible (ícono, botón, campo): ninguna puede salirse de los 360 px.',
    '',
    ...(problems.length ? problems.map((line) => `- ${line}`) : ['- Ninguna.']),
    '',
    '## Texto recortado dentro de un campo',
    '',
    'No se sale de la pantalla: el campo lo corta con «…». Se anota para que se vea.',
    '',
    ...(notes.length ? notes.map((line) => `- ${line}`) : ['- Ninguno.']),
    '',
  ];
  await writeFile(join(out, 'capturas.md'), lines.join('\n'));
  console.log(`${index.length} capturas en ${out}; problemas: ${problems.length}; recortes en campos: ${notes.length}`);
  for (const line of problems) console.log('  ' + line);
  for (const line of notes) console.log('  nota: ' + line);
} finally {
  await browser?.close();
  server?.close();
  if (folder) await rm(folder, { recursive: true, force: true });
}
