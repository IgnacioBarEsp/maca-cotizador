// La vara medida (#214, protocolo 08): la medida del ruido dentro de la página. La comparación con la vara,
// que no necesita navegador, está en noise.mjs.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// Corre dentro de la página y no usa nada de fuera de su cuerpo: un recorrido de Playwright la pasa tal cual a
// page.evaluate(measureNoise), y measureUrls la manda como texto por el protocolo de DevTools. Es la medida de la
// ola 1 (#208): lo que se ve sin desplazar y sin la barra de pestañas de abajo. El estilo lleva la familia, el
// tamaño y el peso; noise.mjs los agrupa como los ve el ojo.
export function measureNoise() {
  const inView = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && s.visibility !== 'hidden'
      && !el.closest('[aria-hidden="true"]');
  };
  const inNav = (el) => {
    const bar = el.closest('[role="tablist"]');
    return Boolean(bar && bar.getBoundingClientRect().bottom >= innerHeight - 4);
  };
  const shown = (el) => inView(el) && !inNav(el);
  const blocks = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const el = walker.currentNode.parentElement;
    if (el && walker.currentNode.textContent.trim() && shown(el)) blocks.add(el);
  }
  const styles = new Set([...blocks].map((el) => {
    const s = getComputedStyle(el);
    return `${s.fontFamily.split(',')[0].replace(/["']/g, '').trim()} ${s.fontSize} ${s.fontWeight}`;
  }));
  const lines = new Set();
  for (const el of document.querySelectorAll('body *')) {
    if (!shown(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < innerWidth * 0.5) continue;
    const s = getComputedStyle(el);
    if (parseFloat(s.borderTopWidth) >= 0.5 && s.borderTopStyle !== 'none') lines.add(Math.round(r.top));
    if (parseFloat(s.borderBottomWidth) >= 0.5 && s.borderBottomStyle !== 'none') lines.add(Math.round(r.bottom));
    if (r.height <= 2 && s.backgroundColor !== 'rgba(0, 0, 0, 0)') lines.add(Math.round(r.top));
  }
  const actions = [...document.querySelectorAll('[role="button"],button,[role="link"],a[href],[role="switch"],[role="checkbox"],[role="radio"],input,textarea')]
    .filter((el) => shown(el) && !el.parentElement?.closest('[role="button"],button,[role="link"],a[href]'));
  const headings = [...document.querySelectorAll('[role="heading"],h1,h2,h3')].filter(shown);
  return {
    estilos: styles.size,
    lineas: lines.size,
    acciones: actions.length,
    textos: blocks.size,
    titulos: headings.length,
    listaEstilos: [...styles],
  };
}

const EDGE_CANDIDATES = [
  process.env.EDGE_PATH,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/microsoft-edge',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
].filter(Boolean);

export function findEdge() {
  return EDGE_CANDIDATES.find((candidate) => fs.existsSync(candidate)) ?? null;
}

// Una ruta local se abre como file://, conservando ?solo=… y #… para elegir la alternativa de un prototipo.
export function toUrl(target) {
  if (/^[a-z][a-z\d+.-]*:/i.test(target) && !/^[a-z]:[\\/]/i.test(target)) return target;
  const [, file, rest] = /^([^?#]*)(.*)$/.exec(target);
  return pathToFileURL(path.resolve(file)).href + rest;
}

async function waitForPort(dir, timeoutMs) {
  const file = path.join(dir, 'DevToolsActivePort');
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    if (fs.existsSync(file)) {
      const port = Number(fs.readFileSync(file, 'utf8').split(/\r?\n/)[0]);
      if (port > 0) return port;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('Edge no abrió el puerto de DevTools');
}

function connect(webSocketUrl, timeoutMs) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(webSocketUrl);
    const pending = new Map();
    const waiting = new Map();
    let next = 0;
    socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.id && pending.has(message.id)) {
        const call = pending.get(message.id);
        pending.delete(message.id);
        clearTimeout(call.timer);
        if (message.error) call.reject(new Error(`${call.method}: ${message.error.message}`));
        else call.resolve(message.result);
      } else if (message.method && waiting.has(message.method)) {
        const listeners = waiting.get(message.method);
        waiting.delete(message.method);
        for (const listener of listeners) listener(message.params);
      }
    };
    socket.onerror = () => reject(new Error('No pude conectar con Edge por DevTools'));
    socket.onopen = () => resolve({
      send(method, params = {}) {
        return new Promise((done, fail) => {
          next += 1;
          const id = next;
          const timer = setTimeout(() => { pending.delete(id); fail(new Error(`Edge no respondió ${method}`)); }, timeoutMs);
          pending.set(id, { method, resolve: done, reject: fail, timer });
          socket.send(JSON.stringify({ id, method, params }));
        });
      },
      once(method) {
        return new Promise((done, fail) => {
          const timer = setTimeout(() => fail(new Error(`Edge no terminó de cargar (${method})`)), timeoutMs);
          const listeners = waiting.get(method) ?? [];
          listeners.push((params) => { clearTimeout(timer); done(params); });
          waiting.set(method, listeners);
        });
      },
      close() { socket.close(); },
    });
  });
}

// Abre cada página en Edge sin interfaz, con el tamaño del teléfono y movimiento reducido, espera las fuentes y
// mide. Sin Edge devuelve { skip }: sin navegador no hay medida, y un SKIP nunca cuenta como PASA.
export async function measureUrls(targets, { width = 360, height = 800, settleMs = 1500, timeoutMs = 60_000, edge = findEdge() } = {}) {
  if (!edge) return { skip: 'No encontré Edge (EDGE_PATH)' };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ruido-'));
  const child = spawn(edge, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
    '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${dir}`,
    `--window-size=${width},${height}`, 'about:blank'], { stdio: 'ignore', windowsHide: true });
  let cdp;
  try {
    const port = await waitForPort(dir, timeoutMs);
    const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const page = pages.find((target) => target.type === 'page');
    if (!page) throw new Error('Edge no abrió ninguna pestaña');
    cdp = await connect(page.webSocketDebuggerUrl, timeoutMs);
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    const steps = [];
    for (const target of targets) {
      const loaded = cdp.once('Page.loadEventFired');
      const navigation = await cdp.send('Page.navigate', { url: toUrl(target) });
      if (navigation.errorText) throw new Error(`No pude abrir ${target}: ${navigation.errorText}`);
      await loaded;
      const expression = `document.fonts.ready.then(() => new Promise((r) => setTimeout(r, ${Number(settleMs)})))`
        + `.then(() => (${measureNoise.toString()})())`;
      const evaluated = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (evaluated.exceptionDetails) throw new Error(`La medida falló en ${target}: ${evaluated.exceptionDetails.text}`);
      steps.push({ file: target, ruido: evaluated.result.value });
    }
    return { steps, viewport: { width, height } };
  } finally {
    cdp?.close();
    child.kill();
    await new Promise((resolve) => { if (child.exitCode !== null) resolve(); else child.once('exit', resolve); });
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
}
