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

/**
 * Lo que `brokenWords` no ve: cajas (íconos, botones, campos) que se salen de los 360 px, y texto de un campo que no
 * cabe en él (se recorta dentro). Ignora lo oculto a propósito (`aria-hidden`, opacidad 0).
 */
async function boxProblems(page) {
  return page.evaluate(() => {
    // Toda la página, no solo la lista: también el pie fijo y lo que flota.
    const root = document.body;
    const outside = [];
    const clipped = [];
    const hidden = (el) => el.closest('[aria-hidden="true"]') || Number(getComputedStyle(el).opacity) === 0;
    for (const el of root.querySelectorAll('*')) {
      if (hidden(el) || el.getClientRects().length === 0) continue;
      const rect = el.getBoundingClientRect();
      const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      // Astra R2, Minor 9: una caja de ancho o alto 0 con texto propio esconde ese texto.
      if (rect.width === 0 || rect.height === 0) {
        if (ownText) outside.push(`${el.textContent.trim().slice(0, 30)} (caja de ${Math.round(rect.width)} × ${Math.round(rect.height)})`);
        continue;
      }
      // Astra R2, Minor 9: texto truncado con «…» o con líneas cortadas. La clienta de la agenda puede cortarse la última
      // (Fable R2, ajuste 1): se anota, no es un problema.
      if (ownText && el.tagName !== 'INPUT') {
        const style = getComputedStyle(el);
        const clamps = style.textOverflow === 'ellipsis' || (style.webkitLineClamp && style.webkitLineClamp !== 'none');
        const cut = el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1;
        if (clamps && cut) {
          const shown = `«${el.textContent.trim().slice(0, 30)}» (truncado)`;
          if (el.closest('[data-testid="agenda-quien"]')) clipped.push(shown); else outside.push(shown);
        }
      }
      const name = el.getAttribute('aria-label') || el.getAttribute('placeholder') || (el.textContent || '').trim().slice(0, 30) || el.tagName.toLowerCase();
      if (rect.right > innerWidth + 1 || rect.left < -1) outside.push(`${name} (se sale de la pantalla)`);
      const role = el.getAttribute('role');
      if ((role === 'button' || role === 'radio' || role === 'tab' || el.tagName === 'BUTTON') && !el.closest('[aria-disabled="true"]')
        && (rect.width < 47.5 || rect.height < 47.5)) outside.push(`${name} (zona táctil ${Math.round(rect.width)} × ${Math.round(rect.height)})`);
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
const checks = [];

/** Caja de un control por su nombre accesible (el último, si hay varios: el de la hoja abierta va encima). */
async function boxOf(page, label, { exact = true } = {}) {
  return page.evaluate(([wanted, whole]) => {
    const all = [...document.querySelectorAll('[aria-label]')].filter((el) => (whole ? el.getAttribute('aria-label') === wanted : el.getAttribute('aria-label').startsWith(wanted)) && el.getClientRects().length);
    const el = all.at(-1);
    if (!el) return null;
    const { x, y, width, height } = el.getBoundingClientRect();
    return { x, y, width, height };
  }, [label, exact]);
}
const overlaps = (a, b) => a && b && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const check = (name, ok, detail) => checks.push(`- ${ok ? 'PASS' : 'FAIL'} · ${name}: ${detail}`);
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

  async function openPage({ scheme = 'dia', section, large = false, motion = 'reduce', height = 800, query = '' }) {
    const context = await browser.newContext({ viewport: { width: 360, height }, colorScheme: scheme === 'noche' ? 'dark' : 'light',
      reducedMotion: motion, hasTouch: true, isMobile: true });
    await scaleEveryText(context);
    const page = await context.newPage();
    page.setDefaultTimeout(20_000);
    await page.goto(`${base}?vitrina&controles=0&tema=${scheme}&seccion=${section}${query}`);
    await page.getByTestId('vitrina').waitFor({ timeout: 60_000 });
    if (large) await setTextSize(page, 200);
    await page.waitForTimeout(500);
    return { context, page };
  }
  const shot = async (page, name, meta) => {
    await page.screenshot({ path: join(out, name + '.png') });
    index.push({ name, ...meta });
  };

  // Hojas abiertas de verdad, con velo: la hoja y la confirmación, al 100 % y al 200 %.
  for (const [section, button, name] of [['hoja', 'Abrir la hoja con velo y resorte', 'hoja-abierta'], ['confirmacion', 'Abrir la confirmación', 'confirmacion-abierta']]) {
    for (const scheme of ['dia', 'noche']) {
      for (const large of [false, true]) {
        const { context, page } = await openPage({ scheme, section, large });
        await page.getByRole('button', { name: button }).click();
        await page.waitForTimeout(800);
        const found = [...await brokenWords(page, 'body'), ...(await boxProblems(page)).outside];
        const label = `${name}-${scheme}${large ? '-200' : ''}`;
        if (found.length) problems.push(`${label}: ${found.slice(0, 6).join(', ')}`);
        await shot(page, label, { scheme, section, large, extra: 'abierta' });
        await context.close();
      }
    }
  }

  // Astra #401, Major 3: el aviso con «Deshacer» no tapa el botón del pie, al 100 % ni al 200 %.
  for (const large of [false, true]) {
    for (const scheme of ['dia', 'noche']) {
      const { context, page } = await openPage({ scheme, section: 'pie', large });
      await page.getByRole('button', { name: 'Mostrar el aviso sobre el pie' }).click();
      await page.waitForTimeout(600);
      const undo = await boxOf(page, 'Deshacer:', { exact: false });
      const toast = await page.evaluate(() => {
        const button = [...document.querySelectorAll('[aria-label^="Deshacer:"]')].at(-1);
        const { x, y, width, height } = button.parentElement.getBoundingClientRect();
        return { x, y, width, height };
      });
      const pay = await boxOf(page, 'Cobrar');
      const label = `aviso-sobre-pie-${scheme}${large ? '-200' : ''}`;
      check(`Aviso sobre el pie, ${scheme === 'dia' ? 'Día' : 'Noche'}${large ? ' al 200 %' : ''}`, Boolean(undo && pay) && !overlaps(toast, pay),
        `aviso de y=${Math.round(toast.y)} a ${Math.round(toast.y + toast.height)}; «Cobrar» de y=${Math.round(pay?.y ?? 0)} a ${Math.round((pay?.y ?? 0) + (pay?.height ?? 0))}`);
      await shot(page, label, { scheme, section: 'pie', large, extra: 'aviso abierto' });
      await context.close();
    }
  }

  // Astra #401, Major 2: mientras dice «Borrando…», ni «Cancelar», ni la ×, ni el velo, ni Escape cierran la hoja.
  {
    const { context, page } = await openPage({ section: 'confirmacion' });
    await page.getByRole('button', { name: 'Abrir la confirmación' }).click();
    await page.waitForTimeout(600);
    await page.getByRole('button', { name: 'Borrar Ramo Luna' }).last().click();
    await page.waitForTimeout(300);
    const busy = await boxOf(page, 'Borrando…');
    await page.getByRole('button', { name: 'Cancelar' }).last().click({ force: true }).catch(() => undefined);
    await page.getByRole('button', { name: 'Cerrar' }).last().click({ force: true }).catch(() => undefined);
    await page.getByTestId('velo').click({ position: { x: 180, y: 60 }, force: true }).catch(() => undefined);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    const stillOpen = await page.getByText('¿Borrar Ramo Luna?').count();
    await shot(page, 'confirmacion-borrando-dia', { scheme: 'dia', section: 'confirmacion', large: false, extra: 'borrando, tras intentar cerrar' });
    check('Confirmación con el borrado en curso', Boolean(busy) && stillOpen >= 3,
      `«Borrando…» ${busy ? 'visible' : 'ausente'}; tras «Cancelar», ×, velo y Escape la hoja ${stillOpen >= 3 ? 'sigue abierta' : 'se cerró'}`);
    await page.waitForTimeout(4500);
    // Quedan las dos confirmaciones en línea de la vitrina.
    const closed = (await page.getByText('¿Borrar Ramo Luna?').count()) === 2;
    check('Confirmación al terminar el borrado', closed, closed ? 'la hoja se cierra sola al cumplirse la promesa' : 'la hoja sigue abierta');
    await context.close();
  }

  // QA PR R4, Z: un borrado que falla lo dice debajo del botón, y la línea se quita al reintentar. Al 100 % y al 200 %.
  for (const large of [false, true]) {
    const { context, page } = await openPage({ section: 'confirmacion', large });
    const panel = page.getByTestId('confirmacion-que-falla');
    const failed = () => panel.getByTestId('borrado-fallido').count();
    const before = await failed();
    await panel.getByRole('button', { name: 'Borrar Ramo Luna' }).click();
    await page.waitForTimeout(1300);
    const after = await failed();
    await panel.scrollIntoViewIfNeeded();
    await shot(page, `confirmacion-fallo-dia${large ? '-200' : ''}`, { scheme: 'dia', section: 'confirmacion', large, extra: 'el borrado falló' });
    const line = await panel.getByTestId('borrado-fallido').evaluate((el) => {
      const button = el.parentElement.querySelector('[role="button"]').getBoundingClientRect();
      const r = el.getBoundingClientRect();
      return { below: r.top >= button.bottom - 1, text: el.textContent, cut: el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1 };
    }).catch(() => null);
    await panel.getByRole('button', { name: 'Borrar Ramo Luna' }).click();
    await page.waitForTimeout(300);
    const retrying = await failed();
    await page.waitForTimeout(1300);
    const again = await failed();
    check(`Borrado que falla (Z)${large ? ' al 200 %' : ''}`, before === 0 && after === 1 && line?.below && !line.cut && retrying === 0 && again === 1,
      `antes ${before}; al fallar ${after} («${line?.text}», ${line?.below ? 'debajo del botón' : 'fuera de lugar'}${line?.cut ? ', cortada' : ''}); al reintentar ${retrying}; al fallar otra vez ${again}`);
    await context.close();
  }

  // E14 y Astra #401, Minor 10: la hoja en tres cuadros, con movimiento normal y reducido (el de Edge, heredado).
  for (const motion of ['no-preference', 'reduce']) {
    const { context, page } = await openPage({ section: 'hoja', motion });
    const started = Date.now();
    await page.getByRole('button', { name: 'Abrir la hoja con velo y resorte' }).click();
    for (const at of [30, 150, 1350]) {
      await page.waitForTimeout(Math.max(0, at - (Date.now() - started)));
      const label = `hoja-movimiento-${motion === 'reduce' ? 'reducido' : 'normal'}-${String(at).padStart(4, '0')}ms`;
      await shot(page, label, { scheme: 'dia', section: 'hoja', large: false, extra: `${motion === 'reduce' ? 'movimiento reducido' : 'movimiento normal'}, ${at} ms después del toque` });
    }
    await context.close();
  }

  // Astra #401, Major 5: al 200 % la lupa conserva su ancho y la × queda dentro de los 360 px.
  for (const scheme of ['dia', 'noche']) {
    const { context, page } = await openPage({ scheme, section: 'buscador', large: true });
    const parts = await page.evaluate(() => {
      const clear = [...document.querySelectorAll('[aria-label="Borrar búsqueda"]')][0];
      const box = clear?.parentElement;
      const icon = box?.firstElementChild;
      const input = box?.querySelector('input');
      const r = (el) => el ? el.getBoundingClientRect() : null;
      return { icon: r(icon)?.width ?? 0, input: r(input)?.width ?? 0, clearRight: r(clear)?.right ?? 999, clearWidth: r(clear)?.width ?? 0 };
    });
    check(`Buscador al 200 %, ${scheme === 'dia' ? 'Día' : 'Noche'}`, parts.icon > 0 && parts.input > 0 && parts.clearRight <= 360 && parts.clearWidth >= 47.5,
      `lupa ${Math.round(parts.icon)} px, texto ${Math.round(parts.input)} px, × de ${Math.round(parts.clearWidth)} px que termina en x=${Math.round(parts.clearRight)}`);
    await context.close();
  }

  // Fable R2: «200 %» tiene que duplicar de verdad el texto, como `fontScale` 2 del sistema (en los prototipos solo daba
  // ×1.15–×1.54). Mide un texto de cuerpo sin tope; los topes escritos (título, importe héroe, barra) se informan aparte.
  {
    const sizes = {};
    for (const large of [false, true]) {
      const { context, page } = await openPage({ section: 'botones', large });
      sizes[large ? 200 : 100] = await page.evaluate(() => {
        const pick = (text) => {
          const el = [...document.querySelectorAll('div,span')].find((n) => n.childNodes.length === 1 && n.textContent === text);
          return el ? parseFloat(getComputedStyle(el).fontSize) : 0;
        };
        return { body: pick('Falta la fecha de entrega'), button: pick('Ver comprobante') };
      });
      await context.close();
    }
    for (const key of ['body', 'button']) {
      const ratio = sizes[200][key] / sizes[100][key];
      check(`Escala real al 200 % (${key === 'body' ? 'texto de 13' : 'botón de 16'})`, Math.abs(ratio - 2) < 0.01,
        `${sizes[100][key]} px → ${sizes[200][key]} px, ×${ratio.toFixed(2)}`);
    }
  }

  // Fable R2, ajuste 3: al 200 % ninguna etiqueta de la barra toca a su vecina (separación de 4 px o más).
  for (const large of [false, true]) {
    const { context, page } = await openPage({ section: 'navegacion', large });
    const gap = await page.evaluate(() => {
      const bar = document.querySelector('[role="tablist"]');
      const labels = [...bar.querySelectorAll('[role="tab"]')].map((tab) => {
        const text = [...tab.querySelectorAll('div,span')].find((n) => n.childNodes.length === 1 && n.childNodes[0].nodeType === 3);
        const range = document.createRange();
        range.selectNodeContents(text);
        const rects = [...range.getClientRects()];
        return { name: text.textContent, left: Math.min(...rects.map((r) => r.left)), right: Math.max(...rects.map((r) => r.right)), lines: new Set(rects.map((r) => Math.round(r.top))).size };
      });
      let least = Infinity;
      for (let i = 1; i < labels.length; i += 1) least = Math.min(least, labels[i].left - labels[i - 1].right);
      return { least, names: labels.map((l) => l.name).join(', '), lines: Math.max(...labels.map((l) => l.lines)) };
    });
    check(`Barra de navegación${large ? ' al 200 %' : ''}`, gap.least >= 4 && gap.lines === 1 && gap.names === 'Cotizar, Pedidos, Clientas, Catálogo, Ajustes',
      `${gap.names}; separación mínima ${gap.least.toFixed(1)} px; ${gap.lines} renglón`);
    await context.close();
  }

  // Fable R2, ajuste 1: con «Sin anticipo» la fila conserva el nombre de la clienta; la modalidad se quita entera. También
  // en los tamaños intermedios (Astra R2, I y Minor 9): al 140 % la clienta quedaba en 9 px.
  for (const percent of [100, 110, 120, 130, 140, 145, 150, 160, 170, 180, 190, 200]) {
    const { context, page } = await openPage({ section: 'pildoras' });
    if (percent !== 100) await setTextSize(page, percent);
    await page.waitForTimeout(300);
    const rows = await page.evaluate(() => [...document.querySelectorAll('[data-testid="agenda-quien"], [data-testid="agenda-quien-abajo"]')].map((who) => {
      const box = who.getBoundingClientRect();
      const below = who.dataset.testid === 'agenda-quien-abajo';
      const client = who.querySelector('[data-testid="agenda-clienta"]');
      const mode = who.querySelector('[data-testid="agenda-modalidad"]');
      const line = below ? who.firstElementChild : client;
      const shown = (el) => { if (!el) return 'sin'; const r = el.getBoundingClientRect(); return r.top < box.bottom - 1 ? 'visible' : 'quitada'; };
      const r = client.getBoundingClientRect();
      // Astra R2, I: la primera palabra se ve entera (dentro de la caja de la clienta, sin «…» encima y sin perder la parte
      // de abajo), nunca menos de una palabra legible.
      const text = [...client.childNodes].find((n) => n.nodeType === 3);
      const word = client.textContent.trim().split(/\s+/)[0];
      const range = document.createRange();
      range.setStart(text, 0);
      range.setEnd(text, word.length);
      const w = range.getBoundingClientRect();
      const cut = line.scrollWidth > line.clientWidth + 1;
      const ellipsis = getComputedStyle(line).textOverflow === 'ellipsis' && cut;
      const lineBox = line.getBoundingClientRect();
      const wordWhole = w.width > 0 && w.right <= lineBox.right + 0.5 - (ellipsis ? 8 : 0) && w.bottom <= Math.min(lineBox.bottom, box.bottom) + 1;
      // Renglones visibles de la fila (Fable, VEREDICTO R2: dos), contados por el centro de cada renglón de texto.
      const row = who.closest('[role="button"]');
      const centers = [];
      // La hora va centrada a la izquierda y no es un renglón propio.
      const hourBox = row.firstElementChild;
      const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (node.parentElement.closest('[aria-hidden="true"]') || !node.textContent.trim() || hourBox.contains(node)) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const rect of range.getClientRects()) {
          const rowBox = row.getBoundingClientRect();
          if (rect.width < 1 || rect.bottom > rowBox.bottom + 1 || (who.contains(node) && rect.top > box.bottom - 1)) continue;
          centers.push((rect.top + rect.bottom) / 2);
        }
      }
      const lines = [...new Set(centers)]
        .sort((a, b) => a - b).reduce((acc, c) => (acc.length && c - acc[acc.length - 1] < 12 ? acc : [...acc, c]), []).length;
      return { client: client.textContent, below, said: line.textContent, wordWhole, lines, clientCut: below ? cut : (cut || line.scrollHeight > line.clientHeight + 1 || r.bottom > box.bottom + 1), clientWidth: Math.round(r.width), mode: shown(mode) };
    }));
    // La regla: la modalidad se quita antes de cortar el nombre; el nombre, si se corta, es lo último y conserva su ancho.
    // Al 100 % la fila tiene dos renglones (Fable). Si algo no cabe, primero se va la modalidad; solo si la primera palabra
    // de la clienta tampoco cabe, la persona baja a un tercero con su modalidad («Envío · Clienta»).
    const ok = rows.length === 3 && rows.every((r) => r.wordWhole && (!r.clientCut || r.mode !== 'visible')
      && (percent !== 100 || (r.below ? r.lines === 3 && r.mode === 'visible' && / · /.test(r.said) : r.lines === 2)));
    check(`Agenda al ${percent} %: la modalidad se quita antes que el nombre`, ok,
      rows.map((r) => `«${r.below ? r.said : r.client}»${r.below ? ' en el tercer renglón' : ''} ${r.clientCut ? `cortada en ${r.clientWidth} px` : 'entera'}${r.wordWhole ? '' : ', primera palabra incompleta'}, modalidad ${r.mode}, ${r.lines} renglones`).join('; '));
    await context.close();
  }

  // Fable R2, ajuste 2: un aviso ocupa como máximo dos renglones completos, sin «…». El de muestra que pasa de 44
  // caracteres puede ocupar más, pero tampoco se corta (Astra R2, M), al 100 % ni al 200 %.
  for (const [scheme, large] of [['dia', false], ['noche', false], ['dia', true]]) {
    const { context, page } = await openPage({ scheme, section: 'aviso', large });
    const toasts = await page.evaluate(() => [...document.querySelectorAll('[aria-live="polite"]')].map((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const lines = new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
      const style = getComputedStyle(el);
      return { text: el.textContent, lines, clipped: style.textOverflow === 'ellipsis' || style.webkitLineClamp !== 'none' || el.scrollHeight > el.clientHeight + 1 };
    }));
    check(`Avisos en ${scheme === 'dia' ? 'Día' : 'Noche'}${large ? ' al 200 %' : ''}`, toasts.length > 0 && toasts.every((t) => !t.clipped && (large || t.text.length > 44 || t.lines <= 2)),
      toasts.map((t) => `«${t.text}» ${t.lines} ${t.lines > 1 ? 'renglones' : 'renglón'}${t.clipped ? ', recortado' : ''}`).join('; '));
    await context.close();
  }

  // Teclado: Enter repetido durante el guardado no dispara dos veces la acción (web y escritorio).
  {
    const { context, page } = await openPage({ section: 'botones' });
    const button = page.getByRole('button', { name: 'Registrar $480.00 en efectivo, muestra lenta' });
    await button.focus();
    for (let i = 0; i < 6; i += 1) await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    await page.waitForTimeout(300);
    const during = await page.getByText(/^Pagos anotados: \d+$/).textContent();
    await page.waitForTimeout(1800);
    await button.focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    const after = await page.getByText(/^Pagos anotados: \d+$/).textContent();
    check('Enter repetido durante el guardado', during === 'Pagos anotados: 1' && after === 'Pagos anotados: 2',
      `seis Enter seguidos → «${during}»; al terminar, otro Enter → «${after}»`);
    await context.close();
  }

  // Astra R2, F: terminado el borrado, la hoja que sale no acepta otro «Borrar» (clic a los 4,008 ms y después).
  {
    const { context, page } = await openPage({ section: 'confirmacion' });
    await page.getByRole('button', { name: 'Abrir la confirmación' }).click();
    await page.waitForTimeout(600);
    await page.evaluate(() => { window.__borrados = 0; const t = window.setTimeout; window.setTimeout = (fn, ms, ...rest) => { if (ms === 4000) window.__borrados += 1; return t(fn, ms, ...rest); }; });
    const started = Date.now();
    await page.getByRole('button', { name: 'Borrar Ramo Luna' }).last().click();
    await page.waitForTimeout(Math.max(0, 4008 - (Date.now() - started)));
    for (let i = 0; i < 3; i += 1) {
      await page.mouse.click(180, 706);
      await page.waitForTimeout(60);
    }
    await page.waitForTimeout(800);
    const deletes = await page.evaluate(() => window.__borrados);
    check('Confirmación que sale (F)', deletes === 1, `borrados programados: ${deletes} (clics en y=706 a partir de los 4,008 ms)`);
    await context.close();
  }

  // Astra R2, G: campo enfocado, texto al 200 % y 360 × 400 (teclado): el pie de la hoja se ve entero o se llega a él.
  for (const height of [400, 800]) {
    const { context, page } = await openPage({ section: 'hoja', large: true, height });
    await page.getByRole('button', { name: 'Abrir la hoja con velo y resorte' }).click();
    await page.waitForTimeout(800);
    const field = page.locator('[aria-modal="true"] input').last();
    if (await field.count()) await field.focus();
    const button = page.getByRole('button', { name: 'Registrar $480.00 en efectivo' }).last();
    await button.scrollIntoViewIfNeeded().catch(() => undefined);
    await page.waitForTimeout(300);
    const box = await button.boundingBox();
    const whole = box && box.y >= 0 && box.y + box.height <= height + 0.5 && box.x >= 0 && box.x + box.width <= 360.5;
    check(`Hoja con poco alto (G), 360 × ${height} al 200 %`, Boolean(whole),
      box ? `«Registrar $480.00 en efectivo» de y=${Math.round(box.y)} a ${Math.round(box.y + box.height)}` : 'botón no encontrado');
    await shot(page, `hoja-teclado-${height}-200`, { scheme: 'dia', section: 'hoja', large: true, extra: `360 × ${height}, campo enfocado, botón llevado a la vista` });
    await context.close();
  }

  // Astra R2, H: Enter mantenido sobre una acción síncrona cuenta una vez. Dos formas: la repetición de Edge y la de Astra
  // (cuatro pares pulsar-soltar, los tres últimos con repeat).
  {
    const { context, page } = await openPage({ section: 'botones' });
    const button = page.getByRole('button', { name: 'Sumar un ramo' });
    await button.focus();
    for (let i = 0; i < 4; i += 1) await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    await page.waitForTimeout(200);
    const held = await page.getByText(/^Ramos sumados: \d+$/).textContent();
    await button.focus();
    await page.evaluate(() => {
      const el = document.activeElement;
      for (let i = 0; i < 4; i += 1) {
        el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, repeat: i > 0 }));
        el.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
      }
    });
    await page.waitForTimeout(200);
    const pairs = await page.getByText(/^Ramos sumados: \d+$/).textContent();
    await button.focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    const again = await page.getByText(/^Ramos sumados: \d+$/).textContent();
    // Los pares sintéticos no son de confianza y Edge no los convierte en click: no deben sumar nada.
    check('Enter mantenido en una acción síncrona (H)', held === 'Ramos sumados: 1' && pairs === 'Ramos sumados: 1' && again === 'Ramos sumados: 2',
      `tecla mantenida → «${held}»; cuatro pares con repeat → «${pairs}»; otra pulsación → «${again}»`);
    await context.close();
  }

  // Astra R2, Minor 10: el fundido de 120 ms existe con la preferencia del sistema y con la de la URL.
  for (const [label, motion, query] of [['sistema', 'reduce', ''], ['URL', 'no-preference', '&reducido=1']]) {
    const { context, page } = await openPage({ section: 'hoja', motion, query });
    // Se mide dentro de la página, cuadro a cuadro, la hoja de la ventana (la última: la de la vitrina en línea se llama igual).
    const samples = await page.evaluate(() => new Promise((done) => {
      const open = [...document.querySelectorAll('[role="button"]')].find((b) => b.getAttribute('aria-label') === 'Abrir la hoja con velo y resorte');
      const panels = () => [...document.querySelectorAll('[aria-modal="true"][aria-label="Anotar pago"]')];
      const before = panels().length;
      open.click();
      const t0 = performance.now();
      const rows = [];
      const tick = () => {
        const list = panels();
        if (list.length > before) {
          let el = list.at(-1); let o = 1;
          while (el) { o *= Number(getComputedStyle(el).opacity); el = el.parentElement; }
          rows.push([Math.round(performance.now() - t0), o]);
        }
        if (performance.now() - t0 < 320) requestAnimationFrame(tick); else done(rows);
      };
      requestAnimationFrame(tick);
    }));
    const middle = samples.filter(([, o]) => o > 0.05 && o < 0.95);
    const end = samples.find(([, o]) => o >= 0.99);
    check(`Fundido reducido (${label})`, middle.length > 0 && Boolean(end) && end[0] >= 80,
      `${middle.length} cuadros intermedios; opaca a los ${end ? end[0] : '—'} ms (${samples.filter((_, i) => i % 4 === 0).map(([t, o]) => `${t}:${o.toFixed(2)}`).join(' ')})`);
    await context.close();
  }

  // Fable lote 7 R2: con teclado físico, Tab no sale de la hoja abierta.
  for (const section of ['hoja', 'confirmacion']) {
    const { context, page } = await openPage({ section });
    await page.getByRole('button', { name: section === 'hoja' ? 'Abrir la hoja con velo y resorte' : 'Abrir la confirmación' }).click();
    await page.waitForTimeout(600);
    let outside = 0;
    const visited = new Set();
    for (let i = 0; i < 16; i += 1) {
      await page.keyboard.press(i % 5 === 4 ? 'Shift+Tab' : 'Tab');
      const where = await page.evaluate(() => {
        const el = document.activeElement;
        const sheet = [...document.querySelectorAll('[aria-modal="true"]')].at(-1);
        return { inside: Boolean(sheet && el && sheet.contains(el)), name: el?.getAttribute('aria-label') || el?.tagName };
      });
      if (!where.inside) { outside += 1; visited.add(`fuera: ${where.name}`); } else visited.add(where.name);
    }
    check(`Foco dentro de la hoja (${section})`, outside === 0, `16 Tab y Shift+Tab: ${outside} fuera; recorrió ${[...visited].join(', ')}`);
    await context.close();
  }

  // Excepción medida del importe héroe: con tope 1.3× cabe; a ×2 su ancho crecería en proporción.
  {
    const { context, page } = await openPage({ section: 'tokens', large: true });
    const hero = await page.evaluate(() => {
      const el = [...document.querySelectorAll('div,span')].find((n) => n.childNodes.length === 1 && /^\$1,040\.00$/.test(n.textContent));
      if (!el) return null;
      const range = document.createRange();
      range.selectNodeContents(el);
      return { width: range.getBoundingClientRect().width, size: parseFloat(getComputedStyle(el).fontSize) };
    });
    if (hero) {
      const atTwo = hero.width * 68 / hero.size;
      notes.push(`importe héroe al 200 %: ${hero.size} px y ${Math.round(hero.width)} px de ancho; sin tope (68 px) mediría unos ${Math.round(atTwo)} px de los 320 disponibles`);
    }
    await context.close();
  }

  // E12: límites táctiles visibles de la ×, «Deshacer», el indicador y la fila «Estado».
  const touch = [];
  for (const [section, labels] of [['buscador', ['Borrar búsqueda']], ['aviso', ['Deshacer: Pago de $480.00 anotado · Saldo $0.00']], ['guardado', ['Guardado. Abrir Guardado y avisos', 'Sin conexión · 2 solo aquí. Abrir Guardado y avisos']], ['pildoras', ['Estado: En camino. Cambiar estado']]]) {
    const { context, page } = await openPage({ section });
    await page.addStyleTag({ content: '[role="button"],button{outline:2px dashed #C0392B!important;outline-offset:-2px}' });
    for (const label of labels) {
      const box = await boxOf(page, label);
      touch.push(`- ${label.split('.')[0]}: ${box ? `${Math.round(box.width)} × ${Math.round(box.height)}` : 'no encontrado'}${box && box.width >= 47.5 && box.height >= 47.5 ? ' (PASS)' : ' (FAIL)'}`);
    }
    await shot(page, `limites-${section}-dia`, { scheme: 'dia', section, large: false, extra: 'límites táctiles marcados' });
    await context.close();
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
    'Revisa cada palabra (`brokenWords`) y cada caja visible de toda la página, con el pie fijo y lo que flota (ícono, botón,',
    'campo): ninguna puede salirse de los 360 px, y todo control activo mide 48 × 48 o más.',
    '',
    ...(problems.length ? problems.map((line) => `- ${line}`) : ['- Ninguna.']),
    '',
    '## Comprobaciones de interacción (Edge)',
    '',
    ...checks,
    '',
    '## Límites táctiles (E12)',
    '',
    ...touch,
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
  for (const line of [...checks, ...touch]) console.log('  ' + line);
  for (const line of problems) console.log('  ' + line);
  for (const line of notes) console.log('  nota: ' + line);
} finally {
  await browser?.close();
  server?.close();
  if (folder) await rm(folder, { recursive: true, force: true });
}
